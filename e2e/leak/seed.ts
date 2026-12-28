import { hashPassword } from 'better-auth/crypto';
import { inArray } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import {
  GHOST_GAMES,
  LEAK_PASSWORD,
  LOW_USER,
  PUBLIC_BET,
  PUBLIC_OWNER,
  TENANTS,
  type CanaryTenant,
  type GhostGame,
} from './fixtures';
import { assertLocalDatabase } from './local-db';

/**
 * Seed der Kanarien-Mandanten für den Leak Sweep. Idempotent: alle festen IDs, Spielcodes und
 * Testnutzer werden vorher gelöscht. Läuft nur gegen eine lokale Wegwerf-DB (siehe
 * `local-db.ts`); die DB-Module werden erst nach dieser Prüfung geladen.
 */

async function main(): Promise<void> {
  assertLocalDatabase();
  const { client, db } = await import('@/db');
  const schema = await import('@/db/schema');
  const { startGame } = await import('@/app/(app)/werewolf/lib/engine');
  const { default: ships, randomFleet } = await import('@/duels/games/schiffe-versenken/engine');

  const users = [...TENANTS.map((tenant) => tenant.bet.user), LOW_USER];
  const userIds = [...users.map((user) => user.id), PUBLIC_OWNER.id];
  const betIds = [...TENANTS.map((tenant) => tenant.bet.privateBetId), PUBLIC_BET.id];
  const inOneMonth = new Date(Date.now() + 30 * 24 * 60 * 60_000);
  const passwordHash = await hashPassword(LEAK_PASSWORD);

  try {
    await db.transaction(async (tx) => {
      await tx.delete(schema.betsTable).where(inArray(schema.betsTable.id, betIds));
      await tx.delete(schema.wagersTable).where(inArray(schema.wagersTable.userId, userIds));
      await tx
        .delete(schema.pointTransactionsTable)
        .where(inArray(schema.pointTransactionsTable.userId, userIds));
      await tx
        .delete(schema.betAccessControlTable)
        .where(inArray(schema.betAccessControlTable.userId, userIds));
      // Wetten, die ein früherer Lauf über die Actions angelegt hat.
      await tx.delete(schema.betsTable).where(inArray(schema.betsTable.ownerId, userIds));
      await tx.delete(schema.usersTable).where(inArray(schema.usersTable.id, userIds));
      await tx
        .delete(schema.werewolfGamesTable)
        .where(
          inArray(schema.werewolfGamesTable.id, [
            ...TENANTS.map((tenant) => tenant.werewolf.code),
            ...GHOST_GAMES.map((g) => g.code),
          ]),
        );
      await tx.delete(schema.murderiOrdersTable).where(
        inArray(
          schema.murderiOrdersTable.gameId,
          TENANTS.map((tenant) => tenant.murderi.code),
        ),
      );

      await tx.delete(schema.duelRoomsTable).where(
        inArray(
          schema.duelRoomsTable.code,
          TENANTS.map((tenant) => tenant.duel.code),
        ),
      );

      for (const user of [...users, { ...PUBLIC_OWNER, spareSessionToken: '' }]) {
        await tx.insert(schema.usersTable).values({
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: true,
        });
        await tx.insert(schema.accountsTable).values({
          id: `${user.id}-acc`,
          accountId: user.id,
          providerId: 'credential',
          userId: user.id,
          password: passwordHash,
        });
        await tx.insert(schema.userProfilesTable).values({
          userId: user.id,
          pointsBalance: 10_000,
          // Kein Login-Bonus während des Sweeps: die Balance bleibt stabil.
          lastLoginBonusAt: new Date(),
        });
        await tx.insert(schema.pointTransactionsTable).values({
          userId: user.id,
          amount: 10_000,
          type: 'signup_bonus',
          description: 'Willkommensbonus',
        });
        if (user.spareSessionToken.length > 0) {
          await tx.insert(schema.sessionsTable).values({
            id: `${user.id}-spare`,
            token: user.spareSessionToken,
            userId: user.id,
            expiresAt: inOneMonth,
          });
        }
      }

      await tx.insert(schema.betsTable).values({
        id: PUBLIC_BET.id,
        title: PUBLIC_BET.title,
        ownerId: PUBLIC_OWNER.id,
        visibility: 'public',
      });
      await tx.insert(schema.betOptionsTable).values(
        PUBLIC_BET.optionIds.map((id, index) => ({
          id,
          betId: PUBLIC_BET.id,
          label: PUBLIC_BET.optionLabels[index] ?? '',
        })),
      );

      for (const ghost of GHOST_GAMES) await seedGhostGame(tx, schema, ghost, startGame);

      for (const tenant of TENANTS) {
        await seedTenant(tx, schema, tenant, startGame);

        const { code, seats } = tenant.duel;
        const hash = (token: string) => createHash('sha256').update(token).digest('hex');
        const options = { fleet: 'small', again: 'yes' };
        const waiting = ships.setup(options, 0, { random: Math.random, now: Date.now() });
        await tx.insert(schema.duelRoomsTable).values({
          code,
          slug: 'schiffe-versenken',
          options,
          status: 'playing',
          version: 3,
          engineVersion: ships.version ?? 1,
          state: {
            ...waiting,
            phase: 'shoot',
            ships: [randomFleet('small', Math.random), randomFleet('small', Math.random)],
          },
          name0: seats[0].name,
          name1: seats[1].name,
          tokenHash0: hash(seats[0].token),
          tokenHash1: hash(seats[1].token),
        });
      }
    });
    console.log('Leak-Seed fertig.');
  } finally {
    await client.end({ timeout: 5 });
  }
}

type Db = typeof import('@/db').db;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Schema = typeof import('@/db/schema');
type StartGame = typeof import('@/app/(app)/werewolf/lib/engine').startGame;

async function seedGhostGame(
  tx: Tx,
  schema: Schema,
  ghost: GhostGame,
  startGame: StartGame,
): Promise<void> {
  // Weit in der Zukunft, sonst liefe die Zeit des Jägers während des Laufs ab.
  const later = Date.now() + 24 * 60 * 60_000;
  const { state } = startGame(
    ghost.seats.map((seat) => ({ id: seat.id, seat: seat.seat, role: null, alive: true })),
    ghost.seats.map((seat) => seat.role),
    later,
  );
  const dead = ghost.seats.filter((seat) => !seat.alive);
  const { emptyRoles, withDeadSeeRoles } = await import('@/app/(app)/werewolf/lib/roles');
  await tx.insert(schema.werewolfGamesTable).values({
    id: ghost.code,
    status: 'playing',
    hostPlayerId: ghost.seats[0]?.id,
    rolesConfig: withDeadSeeRoles(emptyRoles(), ghost.deadSeeRoles),
    state: {
      ...state,
      phase: 'day',
      round: 1,
      takenOverIds: ghost.seats.filter((seat) => seat.takenOver).map((seat) => seat.id),
      pendingHunters: dead.filter((seat) => seat.role === 'hunter').map((seat) => seat.id),
      announcement: dead.map((seat) => ({ playerId: seat.id, role: seat.role, cause: 'wolves' })),
    },
  });
  await tx.insert(schema.werewolfPlayersTable).values(
    ghost.seats.map(({ id, name, token, seat, role, alive }) => ({
      id,
      name,
      token,
      seat,
      role,
      gameId: ghost.code,
      isAlive: alive,
      lastSeenAt: new Date(),
    })),
  );
}

async function seedTenant(
  tx: Tx,
  schema: Schema,
  tenant: CanaryTenant,
  startGame: StartGame,
): Promise<void> {
  const { bet, werewolf, murderi } = tenant;

  await tx.insert(schema.betsTable).values({
    id: bet.privateBetId,
    title: bet.privateBetTitle,
    description: bet.privateBetDescription,
    ownerId: bet.user.id,
    visibility: 'private',
  });
  await tx.insert(schema.betOptionsTable).values(
    bet.optionIds.map((id, index) => ({
      id,
      betId: bet.privateBetId,
      label: bet.optionLabels[index] ?? '',
      totalPoints: index === 0 ? 100 : 0,
    })),
  );
  await tx.insert(schema.wagersTable).values({
    id: bet.wagerId,
    betId: bet.privateBetId,
    optionId: bet.optionIds[0],
    userId: bet.user.id,
    amount: 100,
    purchaseOdds: 1,
  });

  // Läuft schon (Phase reveal): jede Rolle ist verdeckt, keiner ist tot.
  const now = Date.now();
  const engine = startGame(
    werewolf.seats.map((seat) => ({ id: seat.id, seat: seat.seat, role: null, alive: true })),
    werewolf.seats.map((seat) => seat.role),
    now,
  );
  await tx.insert(schema.werewolfGamesTable).values({
    id: werewolf.code,
    status: 'playing',
    hostPlayerId: werewolf.seats[0].id,
    state: engine.state,
  });
  await tx.insert(schema.werewolfPlayersTable).values(
    werewolf.seats.map((seat) => ({
      id: seat.id,
      gameId: werewolf.code,
      token: seat.token,
      name: seat.name,
      seat: seat.seat,
      role: seat.role,
      isAlive: true,
      lastSeenAt: new Date(now),
    })),
  );

  await tx.insert(schema.murderiOrdersTable).values(
    murderi.orders.map((order, index) => ({
      id: order.id,
      gameId: murderi.code,
      killer: order.killer,
      victim: murderi.orders[(index + 1) % murderi.orders.length]?.killer ?? null,
      claimToken: order.claimToken,
    })),
  );
}

main()
  .then(() => {
    process.exitCode = 0;
  })
  .catch((error: unknown) => {
    console.error(`Leak-Seed fehlgeschlagen: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
