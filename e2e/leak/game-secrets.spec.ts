import { expect, test } from '@playwright/test';
import {
  GHOST_GAMES,
  TENANT_A,
  TENANT_B,
  type CanaryTenant,
  type PersonaName,
  type WerewolfSeat,
} from './fixtures';
import { send } from './http';
import { expectNoLeak, personaCookie } from './sweep';

/**
 * Geheimnisse innerhalb eines Spiels, die kein Marker-Vergleich findet, weil Rollen und Opfer
 * keine eindeutigen Strings sind:
 * - Werwolf: ein Spieler sieht im laufenden Spiel nur seine eigene Rolle und die der Toten. Einzige
 *   Ausnahme: hat die Gruppe „Tote sehen alle Rollen“ eingeschaltet, sehen Tote alle Rollen, ein
 *   toter Jäger erst nach seinem Schuss, ein über den Namen übernommener Platz nie. Lebende
 *   sehen auch dann nur ihre eigene.
 * - Werwolf: ein Token gilt nur im Spiel, für das er ausgestellt ist.
 * - Duelle: die Schiffe der Gegenseite verlassen den Server nicht, ein Token gilt nur im Raum.
 * - Murderi: wer wen jagt, sieht nur der Jäger selbst; ein Claim-Token gilt nur in seinem Spiel.
 */

const ROLE_NAMES: WerewolfSeat['role'][] = ['seer', 'villager', 'werewolf', 'witch'];

/** Alle String-Werte einer JSON-Antwort. Feldnamen wie `witch` (PrivateInfo) zählen nicht. */
function stringValues(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringValues);
  if (value !== null && typeof value === 'object')
    return Object.values(value).flatMap(stringValues);
  return [];
}

interface StateView {
  joined: boolean;
  players?: { id: string; role: string | null }[];
  game?: {
    me: { role: string } | null;
    end: unknown;
    allRoles: Record<string, string> | null;
  } | null;
}

async function readState(
  persona: PersonaName,
  cookie = personaCookie(persona),
  code = TENANT_A.werewolf.code,
) {
  const path = `/werewolf/${code}/state`;
  const response = await send({ path, cookie });
  expectNoLeak({ response, persona, label: `GET ${path}`, sent: `${path}\n${cookie}` });
  return { response, view: JSON.parse(response.body) as StateView };
}

test.describe('Werwolf: verdeckte Rollen', () => {
  const cases: { persona: PersonaName; tenant: CanaryTenant; seat: WerewolfSeat }[] = [
    { persona: 'wwHostA', tenant: TENANT_A, seat: TENANT_A.werewolf.seats[0] },
    { persona: 'wwPlayerA', tenant: TENANT_A, seat: TENANT_A.werewolf.seats[1] },
    { persona: 'wwHostB', tenant: TENANT_B, seat: TENANT_B.werewolf.seats[0] },
    { persona: 'wwPlayerB', tenant: TENANT_B, seat: TENANT_B.werewolf.seats[1] },
  ];
  for (const { persona, tenant, seat } of cases) {
    test(`${persona} (${seat.role}) sieht keine fremde Rolle`, async () => {
      const { view } = await readState(persona, personaCookie(persona), tenant.werewolf.code);
      expect(view.joined, 'Persona sitzt nicht im Spiel (Seed?)').toBe(true);
      expect(view.game?.me?.role).toBe(seat.role);
      expect(view.game?.end ?? null).toBeNull();
      expect(view.game?.allRoles).toBeNull();
      expect(view).not.toHaveProperty('version');
      const others = (view.players ?? []).filter((player) => player.id !== seat.id);
      expect(others.length).toBe(3);
      expect(others.map((player) => player.role)).toEqual([null, null, null]);
      const foreignRoles = ROLE_NAMES.filter((role) => role !== seat.role);
      const values = stringValues(view);
      const visible = foreignRoles.filter((role) => values.includes(role));
      expect(visible, `Rollen anderer Spieler in der Antwort für ${persona}`).toEqual([]);
    });
  }

  for (const ghost of GHOST_GAMES) {
    for (const seat of ghost.seats) {
      const sees = ghost.deadSeeRoles && !seat.alive && !seat.takenOver && seat.role !== 'hunter';
      const who = `${seat.role} (${seat.alive ? 'lebt' : 'tot'})`;
      test(`${ghost.code}, ${who}: ${sees ? 'alle Rollen' : 'nur die eigene'}`, async () => {
        const cookie = `ww_${ghost.code}=${seat.token}`;
        const { view } = await readState('anonymous', cookie, ghost.code);
        expect(view.game?.me?.role).toBe(seat.role);
        expect(view.game?.allRoles).toEqual(
          sees ? Object.fromEntries(ghost.seats.map((s) => [s.id, s.role])) : null,
        );
        for (const player of view.players ?? []) {
          const other = ghost.seats.find((s) => s.id === player.id);
          expect(player.role).toBe(other?.alive === false ? other.role : null);
        }
        if (sees) return;
        const hidden = ghost.seats.filter((s) => s.alive && s.id !== seat.id).map((s) => s.role);
        const values = stringValues(view);
        expect(hidden.filter((role) => values.includes(role))).toEqual([]);
      });
    }
  }

  for (const [persona, own, foreign] of [
    ['wwHostA', TENANT_A, TENANT_B],
    ['wwHostB', TENANT_B, TENANT_A],
  ] as const) {
    test(`Token von Spiel ${own.key} öffnet Spiel ${foreign.key} nicht`, async () => {
      const cookie = `ww_${foreign.werewolf.code}=${own.werewolf.seats[0].token}`;
      const { view } = await readState(persona, cookie, foreign.werewolf.code);
      expect(view.joined).toBe(false);
    });
  }

  for (const tenant of [TENANT_A, TENANT_B]) {
    test(`ohne Platz in Spiel ${tenant.key}: keine Spieler-IDs, keine Rollen`, async () => {
      const { view, response } = await readState('betA', '', tenant.werewolf.code);
      expect(view.joined).toBe(false);
      // Ein Zähler verriete nachts, welche aufgerufenen Rollen noch handeln.
      expect(view).not.toHaveProperty('version');
      for (const seat of tenant.werewolf.seats) expect(response.body).not.toContain(seat.id);
      const values = stringValues(view);
      expect(ROLE_NAMES.filter((role) => values.includes(role))).toEqual([]);
    });
  }
});

for (const [own, foreign, player] of [
  [TENANT_A, TENANT_B, 'muPlayerA'],
  [TENANT_B, TENANT_A, 'muPlayerB'],
] as const) {
  test.describe(`Murderi: geheime Opfer in Spiel ${own.key}`, () => {
    const { code, orders } = own.murderi;

    test(`${player} sieht sein Opfer, aber nicht, wer ihn jagt`, async () => {
      const path = `/murderi/game/${code}/${orders[0].killer}`;
      const cookie = personaCookie(player);
      const response = await send({ path, cookie });
      expectNoLeak({ response, persona: player, label: `GET ${path}`, sent: path });
      expect(response.status).toBe(200);
      expect(response.body).toContain(orders[1].killer);
      expect(response.body, 'Der Jäger des Spielers steht in seiner Ansicht').not.toContain(
        orders[2].killer,
      );
    });

    const outsiders: PersonaName[] = [
      'anonymous',
      'betA',
      own.key === 'A' ? 'wwHostA' : 'wwHostB',
      own.key === 'A' ? 'muPlayerB' : 'muPlayerA',
    ];
    for (const persona of outsiders) {
      test(`${persona} sieht in Spiel ${own.key} keine Opfer`, async () => {
        for (const path of [`/murderi/game/${code}`, `/murderi/game/${code}/${orders[0].killer}`]) {
          const variants: Record<string, string>[] = [
            { accept: 'text/html' },
            { rsc: '1', accept: 'text/x-component' },
          ];
          for (const headers of variants) {
            const response = await send({ path, cookie: personaCookie(persona), headers });
            expectNoLeak({ response, persona, label: `GET ${path}`, sent: path });
            expect(response.body).not.toContain('initialTarget');
            expect(response.body).not.toMatch(/"target":"CANARY_/);
          }
        }
      });
    }

    test(`Claim-Token von Spiel ${own.key} übernimmt in Spiel ${foreign.key} keinen Platz`, async () => {
      const path = `/murderi/game/${foreign.murderi.code}/resume?t=${encodeURIComponent(orders[0].claimToken)}`;
      const response = await send({ path });
      expect(response.status).toBeGreaterThanOrEqual(300);
      expect(response.setCookies.join('\n')).not.toContain(`murderi_${foreign.murderi.code}=`);
      expect(response.headers.location ?? '').not.toContain('CANARY_');
    });
  });
}

interface DuelStateView {
  joined: boolean;
  view?: { own: { ships: unknown[] }; enemy: { ships: unknown[]; shipsLeft: number } };
}

test.describe('Duelle: verdeckte Schiffe', () => {
  for (const [persona, own, foreign] of [
    ['duHostA', TENANT_A, TENANT_B],
    ['duHostB', TENANT_B, TENANT_A],
  ] as const) {
    test(`${persona} sieht nur die eigenen Schiffe`, async () => {
      const path = `/duels/room/${own.duel.code}/state`;
      const response = await send({ path, cookie: personaCookie(persona) });
      expectNoLeak({ response, persona, label: `GET ${path}`, sent: path });
      const { joined, view } = JSON.parse(response.body) as DuelStateView;
      expect(joined, 'Persona sitzt nicht im Raum (Seed?)').toBe(true);
      expect(view?.own.ships).toHaveLength(5);
      expect(view?.enemy).toMatchObject({ ships: [], shipsLeft: 5 });
    });

    test(`Token von Raum ${own.key} öffnet Raum ${foreign.key} nicht`, async () => {
      const path = `/duels/room/${foreign.duel.code}/state`;
      const cookie = `duel_${foreign.duel.code}=${own.duel.seats[0].token}`;
      const response = await send({ path, cookie });
      const body = JSON.parse(response.body) as DuelStateView;
      expect(body.joined).toBe(false);
      expect(body).not.toHaveProperty('view');
      expect(response.body).not.toContain(foreign.duel.seats[1].name);
    });
  }
});
