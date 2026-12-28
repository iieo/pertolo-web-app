import { describe, expect, test } from 'vitest';

import {
  ABSENT_GRACE_MS,
  applyAction,
  applyTimeout,
  computeWinner,
  EngineAction,
  EngineGame,
  isOverdue,
  JUDGE_PAUSE_MS,
  NIGHT_STEPS,
  RESULT_LIMIT_MS,
  startGame,
  STEP_LIMIT_MS,
  stepActors,
  stepDeadline,
  targetsFor,
  witchVictims,
  WOLVES_LIMIT_MS,
} from './engine';
import {
  emptyRoles,
  MAX_PLAYERS,
  MIN_PLAYERS,
  presetFor,
  Role,
  ROLE_INFO,
  roleCounts,
  RolesConfig,
  rolesFor,
  ROLES,
  rolesToList,
  roleTotal,
  StoredRoles,
  validateRoles,
  withDeadSeeRoles,
} from './roles';
import { toVillageScene } from './scene';
import { buildNotJoinedView, buildView, ViewSource } from './view';

let now = 1_000_000;

function deal(roles: Role[]): EngineGame {
  now = 1_000_000;
  return startGame(
    roles.map((_, i) => ({ id: `p${i}`, seat: i + 1, role: null, alive: true })),
    roles,
    now,
  );
}

function act(game: EngineGame, actorId: string, action: EngineAction, isHost = false) {
  now += 1000;
  const result = applyAction(game, { actorId, isHost, now }, action);
  if (!result.ok) throw new Error(`${action.type} by ${actorId}: ${result.error}`);
  return result.game;
}

function errorOf(game: EngineGame, actorId: string, action: EngineAction, isHost = false) {
  const result = applyAction(game, { actorId, isHost, now }, action);
  return result.ok ? null : result.error;
}

function readyAll(game: EngineGame) {
  return game.players.reduce((g, p) => act(g, p.id, { type: 'ready' }), game);
}

/** Lets the time run out until the night reaches `step` or is over. */
function until(game: EngineGame, step: string | null) {
  let g = game;
  while (g.state.phase === 'night' && g.state.night?.step !== step) {
    now = stepDeadline(g)!;
    g = applyTimeout(g, now, [])!;
  }
  return g;
}

function voteAll(game: EngineGame, targetOf: (id: string) => string | null) {
  let g = game.state.phase === 'day' ? act(game, 'p0', { type: 'startVote' }, true) : game;
  for (const p of g.players.filter((x) => x.alive)) {
    if (g.state.phase !== 'vote') break;
    if (errorOf(g, p.id, { type: 'vote', targetId: null })) continue;
    const wanted = targetOf(p.id);
    g = act(g, p.id, { type: 'vote', targetId: wanted === p.id ? null : wanted });
  }
  return g;
}

const alive = (g: EngineGame, id: string) => g.players.find((p) => p.id === id)!.alive;

describe('roles', () => {
  test('every preset is valid and has villagers or fewer specials than players', () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      expect(validateRoles(presetFor(n), n)).toBeNull();
    }
  });

  test('villagers follow the group size, own selections stay', () => {
    const custom = { ...emptyRoles(), werewolf: 2, seer: 1, villager: 9 };
    expect(rolesFor(custom, true, 7)).toMatchObject({ werewolf: 2, seer: 1, villager: 4 });
    expect(rolesFor(custom, true, 3).villager).toBe(0);
    expect(rolesFor(custom, false, 7)).toEqual(presetFor(7));
  });
});

describe('night', () => {
  test('the next role is only called once the seer has read the result', () => {
    let g = readyAll(deal(['seer', 'werewolf', 'villager', 'villager', 'villager']));
    expect(g.state.night?.step).toBe('seer');
    g = act(g, 'p0', { type: 'see', targetId: 'p1' });
    expect(g.state.night?.step).toBe('seer');
    expect(errorOf(g, 'p0', { type: 'see', targetId: 'p2' })).toBe('NOT_YOUR_TURN');
    expect(errorOf(g, 'p1', { type: 'sleep' })).toBe('NOT_YOUR_TURN');
    g = act(g, 'p0', { type: 'sleep' });
    expect(g.state.night?.step).toBe('werewolves');
  });

  test('an unread result ends by itself', () => {
    let g = readyAll(deal(['seer', 'werewolf', 'villager', 'villager', 'villager']));
    g = act(g, 'p0', { type: 'see', targetId: 'p1' });
    expect(applyTimeout(g, now + RESULT_LIMIT_MS - 1, [])).toBeNull();
    expect(applyTimeout(g, now + RESULT_LIMIT_MS, [])?.state.night?.step).toBe('werewolves');
  });

  test('a fox without luck still reads the result, although the power is gone', () => {
    let g = readyAll(deal(['fox', 'villager', 'villager', 'werewolf', 'villager', 'villager']));
    g = act(g, 'p0', { type: 'fox', targetId: 'p1' });
    expect(g.state.foxLost).toBe(true);
    expect(g.state.night?.resultFor).toBe('p0');
    g = act(g, 'p0', { type: 'sleep' });
    expect(g.state.night?.step).toBe('werewolves');
  });

  test('a missing player holds the night up for 30 s, a slow one for 75 s', () => {
    const g = readyAll(deal(['seer', 'werewolf', 'villager', 'villager', 'villager']));
    const start = g.state.stepStartedAt;
    expect(isOverdue(g, start + ABSENT_GRACE_MS - 1, ['p0'])).toBe(false);
    expect(isOverdue(g, start + ABSENT_GRACE_MS, ['p0'])).toBe(true);
    expect(isOverdue(g, start + ABSENT_GRACE_MS, ['p2'])).toBe(false);
    expect(isOverdue(g, start + STEP_LIMIT_MS, [])).toBe(true);
  });

  test('the other wolves decide without an absent one', () => {
    let g = readyAll(deal(['werewolf', 'werewolf', 'villager', 'villager', 'villager']));
    g = act(g, 'p0', { type: 'wolfPick', targetId: 'p3' });
    expect(g.state.phase).toBe('night');
    const late = g.state.stepStartedAt + ABSENT_GRACE_MS;
    expect(applyTimeout(g, late, [])).toBeNull();
    expect(alive(applyTimeout(g, late, ['p1'])!, 'p3')).toBe(false);
  });

  test('wolves who never agree still take one of their picks, without picks nobody dies', () => {
    const base = readyAll(deal(['werewolf', 'werewolf', 'villager', 'villager', 'villager']));
    const late = base.state.stepStartedAt + WOLVES_LIMIT_MS + 5000;
    let g = act(base, 'p0', { type: 'wolfPick', targetId: 'p2' });
    g = act(g, 'p1', { type: 'wolfPick', targetId: 'p3' });
    const dead = applyTimeout(g, late, [])!.players.filter((p) => !p.alive);
    expect(dead).toHaveLength(1);
    expect(['p2', 'p3']).toContain(dead[0]?.id);
    expect(applyTimeout(base, late, [])!.players.every((p) => p.alive)).toBe(true);
  });

  test('after the cub died a timeout after the first victim still allows the second', () => {
    let g = readyAll(
      deal(['werewolf', 'werewolf', 'wolf_cub', ...Array<Role>(6).fill('villager')]),
    );
    g = until(g, null);
    g = voteAll(g, () => 'p2');
    g = act(g, 'p0', { type: 'continue' }, true);
    expect(g.state.night?.wolfKills).toBe(2);
    g = act(g, 'p0', { type: 'wolfPick', targetId: 'p3' });
    g = applyTimeout(g, now + WOLVES_LIMIT_MS, [])!;
    expect(g.state.night?.wolfTargets).toEqual(['p3']);
  });

  test('groups of three and four get a first night without a victim', () => {
    for (const n of [3, 4]) {
      let g = readyAll(deal(rolesToList(presetFor(n))));
      while (g.state.phase === 'night') {
        expect(g.state.night?.step).not.toBe('werewolves');
        now = stepDeadline(g)!;
        g = applyTimeout(g, now, [])!;
      }
      expect(g.state.phase).toBe('day');
      expect(g.players.every((p) => p.alive)).toBe(true);
    }
  });

  test('a witch without potions is still called, without a turn', () => {
    let g = readyAll(deal(['witch', 'werewolf', 'villager', 'villager', 'villager', 'villager']));
    g = act(g, 'p1', { type: 'wolfPick', targetId: 'p2' });
    g = act(g, 'p0', { type: 'witch', healId: 'p2', poisonId: 'p3' });
    g = act(
      voteAll(g, () => null),
      'p0',
      { type: 'continue' },
      true,
    );
    g = act(g, 'p1', { type: 'wolfPick', targetId: 'p4' });
    expect(g.state.night?.step).toBe('witch');
    expect(stepActors(g, 'witch')).toEqual([]);
    expect(errorOf(g, 'p0', { type: 'witch', healId: null, poisonId: null })).toBe('NOT_YOUR_TURN');
    g = applyTimeout(g, stepDeadline(g)!, [])!;
    expect(g.state.phase).toBe('day');
  });

  test('an infected seer is still called, so the infection stays secret', () => {
    let g = readyAll(
      deal(['seer', 'infect_father', 'villager', 'villager', 'villager', 'villager']),
    );
    g = act(g, 'p0', { type: 'see', targetId: 'p2' });
    g = act(g, 'p0', { type: 'sleep' });
    g = act(g, 'p1', { type: 'wolfPick', targetId: 'p0' });
    g = act(g, 'p1', { type: 'infect', targetId: 'p0' });
    expect(g.players[0]).toMatchObject({ role: 'werewolf', alive: true });
    g = act(
      voteAll(g, () => null),
      'p0',
      { type: 'continue' },
      true,
    );
    expect(g.state.night?.step).toBe('seer');
    expect(stepActors(g, 'seer')).toEqual([]);
  });
});

describe('day and vote', () => {
  const day = () =>
    until(readyAll(deal(['werewolf', 'villager', 'villager', 'hunter', 'villager'])), null);

  test('a tie and a vote without votes send nobody away', () => {
    const tie = voteAll(day(), (id) =>
      id === 'p0' ? 'p1' : id === 'p1' ? 'p0' : id === 'p2' ? 'p0' : id === 'p3' ? 'p1' : null,
    );
    expect(tie.state.voteResult).toMatchObject({ eliminatedId: null, abstained: 1 });
    expect(tie.state.voteResult?.ballots).toMatchObject({ p0: 'p1', p4: null });
    const none = act(
      act(day(), 'p0', { type: 'startVote' }, true),
      'p0',
      { type: 'endVote' },
      true,
    );
    expect(none.state.voteResult).toMatchObject({ eliminatedId: null, tally: {} });
  });

  test('a vote only stops waiting for absent players, and only with half of the votes', () => {
    let g = act(day(), 'p0', { type: 'startVote' }, true);
    const late = g.state.stepStartedAt + ABSENT_GRACE_MS;
    g = act(g, 'p0', { type: 'vote', targetId: 'p1' });
    g = act(g, 'p1', { type: 'vote', targetId: 'p0' });
    expect(isOverdue(g, late, ['p2', 'p3', 'p4'])).toBe(false);
    g = act(g, 'p2', { type: 'vote', targetId: 'p0' });
    expect(isOverdue(g, late, ['p3'])).toBe(false);
    expect(applyTimeout(g, late, ['p3', 'p4'])?.state.winner).toBe('village');
  });

  test('the hunter shoots, or the game goes on without him', () => {
    const g = voteAll(day(), () => 'p3');
    expect(g.state.pendingHunters).toEqual(['p3']);
    expect(errorOf(g, 'p0', { type: 'continue' }, true)).toBe('HUNTER_PENDING');
    expect(act(g, 'p3', { type: 'hunterShot', targetId: 'p0' }).state.winner).toBe('village');
    expect(applyTimeout(g, stepDeadline(g)!, [])?.state.pendingHunters).toEqual([]);
  });

  test('nobody is told that a dead person cannot vote, or that it was poison', () => {
    let g = readyAll(
      deal(['grumpy_grandma', 'witch', 'villager', 'villager', 'villager', 'villager', 'werewolf']),
    );
    g = act(g, 'p6', { type: 'wolfPick', targetId: 'p2' });
    g = act(g, 'p1', { type: 'witch', healId: null, poisonId: 'p3' });
    g = act(g, 'p0', { type: 'silence', targetId: 'p3' });
    const { game } = buildView(source(g, emptyRoles()), 'p0');
    expect(game?.morning?.silencedId).toBeNull();
    expect(game?.announcement.map((d) => d.cause)).toEqual(['wolves', 'wolves']);
  });

  test('everybody knows whether a second vote is still possible, only the judge gets the button', () => {
    let g = readyAll(deal(['stuttering_judge', 'villager', 'villager', 'villager', 'werewolf']));
    g = act(g, 'p4', { type: 'wolfPick', targetId: 'p1' });
    g = act(g, 'p0', { type: 'startVote' }, true);
    g = voteAll(g, () => null);
    const seen = (id: string) => buildView(source(g, emptyRoles()), id).game!;
    expect([seen('p0').judgeAvailable, seen('p2').judgeAvailable]).toEqual([true, false]);
    expect([seen('p0').judgeCanStillAct, seen('p2').judgeCanStillAct]).toEqual([true, true]);
    g = act(g, 'p0', { type: 'judge' });
    g = voteAll(g, () => null);
    expect(seen('p2').judgeCanStillAct).toBe(false);
  });

  test('the elder survives one attack and is told so', () => {
    let g = readyAll(deal(['elder', 'villager', 'villager', 'villager', 'werewolf']));
    g = act(g, 'p4', { type: 'wolfPick', targetId: 'p0' });
    expect(g.players[0]!.alive).toBe(true);
    expect(buildView(source(g, emptyRoles()), 'p0').game?.me?.elderHit).toBe(true);
    expect(buildView(source(g, emptyRoles()), 'p1').game?.me?.elderHit).toBeNull();
  });

  test('lovers die together and win together from different sides', () => {
    let g = readyAll(deal(['cupid', 'werewolf', 'villager', 'villager', 'villager']));
    g = act(g, 'p0', { type: 'cupid', targetIds: ['p1', 'p2'] });
    for (const p of g.players) p.alive = p.id === 'p1' || p.id === 'p2';
    expect(computeWinner(g)).toBe('lovers');
    let h = readyAll(deal(['cupid', 'werewolf', 'villager', 'villager', 'villager', 'villager']));
    h = act(h, 'p0', { type: 'cupid', targetIds: ['p2', 'p3'] });
    h = act(h, 'p1', { type: 'wolfPick', targetId: 'p2' });
    expect([alive(h, 'p2'), alive(h, 'p3')]).toEqual([false, false]);
  });
});

// ─── Random games ───────────────────────────────────────────────────────────

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const chance = (p: number) => Math.random() < p;

function randomRoles(n: number): RolesConfig {
  for (;;) {
    const roles = emptyRoles();
    roles.werewolf = 1;
    const order = [...ROLES].sort(() => Math.random() - 0.5);
    for (const role of order) {
      const { max, group } = ROLE_INFO[role];
      const add = group ?? 1;
      if (max === null || !chance(0.7) || roleTotal(roles) + add > n) continue;
      roles[role] = add;
      if (validateRoles({ ...roles, villager: n - roleTotal(roles) }, n)) roles[role] = 0;
    }
    roles.villager = n - roleTotal(roles);
    if (!validateRoles(roles, n)) return roles;
  }
}

function randomNightAction(g: EngineGame, actorId: string): EngineAction {
  const step = g.state.night!.step;
  const targets = targetsFor(g, step, actorId);
  const one = pick(targets);
  const two = [...targets].sort(() => Math.random() - 0.5).slice(0, 2) as [string, string];
  switch (step) {
    case 'cupid':
      return { type: 'cupid', targetIds: two };
    case 'detective':
      return { type: 'detect', targetIds: two };
    case 'piper':
      return { type: 'charm', targetIds: two };
    case 'wild_child':
      return { type: 'wildChild', targetId: one };
    case 'wanderer':
      return { type: 'wander', targetId: one };
    case 'protector':
      return { type: 'protect', targetId: one };
    case 'priest':
      return { type: 'bless', targetId: chance(0.5) ? null : one };
    case 'seer':
      return { type: 'see', targetId: one };
    case 'wolf_seer':
      return { type: 'wolfSee', targetId: one };
    case 'fox':
      return { type: 'fox', targetId: one };
    case 'werewolves':
      return { type: 'wolfPick', targetId: targets[0]! };
    case 'infect_father':
      return { type: 'infect', targetId: chance(0.5) ? null : one };
    case 'big_bad_wolf':
      return { type: 'bigBadWolf', targetId: one };
    case 'white_werewolf': {
      const pass = errorOf(g, actorId, { type: 'whiteWolf', targetId: null }) === null;
      return { type: 'whiteWolf', targetId: pass && chance(0.5) ? null : one };
    }
    case 'serial_killer':
      return { type: 'serialKill', targetId: one };
    case 'grumpy_grandma':
      return { type: 'silence', targetId: one };
    case 'witch': {
      const victims = witchVictims(g);
      return {
        type: 'witch',
        healId: g.state.witchHeal && victims.length > 0 && chance(0.5) ? pick(victims) : null,
        poisonId: g.state.witchPoison && chance(0.3) ? one : null,
      };
    }
  }
}

function source(g: EngineGame, roles: StoredRoles): ViewSource {
  return {
    game: {
      id: 'ABCD',
      status: g.state.phase === 'end' ? 'finished' : 'playing',
      updatedAt: new Date(now),
      hostPlayerId: 'p0',
      rolesConfig: roles,
      rolesCustom: true,
      state: g.state,
    },
    players: g.players.map((p) => ({
      id: p.id,
      name: `Name ${p.id}`,
      seat: p.seat,
      role: p.role,
      isAlive: p.alive,
      lastSeenAt: new Date(now),
    })),
    now,
  };
}

const SECRETS = /decoyUntil|resultFor|infectedId|wolfPicks|protectedId/;

/** Plain checks, because vitest assertions are too slow for this many views. */
function checkViews(g: EngineGame, roles: RolesConfig) {
  const src = source(g, roles);
  const open = source(g, withDeadSeeRoles(roles, true));
  const s = g.state;
  let first: string | undefined;
  const ensure = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`leak: ${what} in ${JSON.stringify(s)}`);
  };
  for (const me of g.players) {
    const view = buildView(src, me.id);
    const game = view.game!;
    const body = JSON.stringify(view);
    const { figures, ...scene } = toVillageScene(view);
    // Same picture for everybody: a phone on the table tells the neighbours nothing.
    const drawn = JSON.stringify([scene, figures.map((f) => ({ ...f, isMe: false }))]);
    first ??= drawn;
    ensure(drawn === first, 'scene differs between players');
    ensure(
      s.phase === 'end' || !ROLES.some((role) => drawn.includes(`"${role}"`)),
      'role in scene',
    );
    ensure(!SECRETS.test(body), 'internal field');
    if (s.phase === 'end') continue;
    for (const p of view.players) {
      ensure(!p.alive || p.idiotRevealed || p.role === null, 'role of a living player');
    }
    ensure(game.end === null, 'end');
    ensure(game.allRoles === null, 'all roles without the setting');
    const told = buildView(open, me.id).game!.allRoles;
    const waits = s.pendingHunters.includes(me.id);
    ensure(!(me.alive || waits) || told === null, 'all roles for somebody still playing');
    ensure(me.alive || waits || told !== null, 'no roles for the dead');
    ensure(!me.alive || me.id === 'p0' || game.nightStep === null, 'night step');
    if (s.phase === 'night' && s.night!.resultFor !== me.id) {
      const acts = !s.night!.resultFor && stepActors(g, s.night!.step).some((p) => p.id === me.id);
      ensure(acts === (game.turn !== null), 'turn');
    }
    ensure(s.phase !== 'vote' || !body.includes('voterIds'), 'open ballots');
    const lover = s.lovers?.includes(me.id) ? s.lovers.find((id) => id !== me.id) : null;
    ensure((game.me?.loverId ?? null) === lover, 'lover');
  }
}

/** Plays to the end. `lazy` is how often somebody does not act, so that the time limits decide. */
function playRandom(roles: RolesConfig, lazy: number) {
  let g = deal(rolesToList(roles).sort(() => Math.random() - 0.5));
  for (let turn = 0; g.state.phase !== 'end'; turn++) {
    if (turn > 5000) throw new Error(`no end: ${JSON.stringify({ roles, state: g.state })}`);
    checkViews(g, roles);
    const s = g.state;
    if (s.phase === 'reveal') {
      g = readyAll(g);
    } else if (s.phase === 'night') {
      const night = s.night!;
      if (night.resultFor && !chance(lazy)) {
        g = act(g, night.resultFor, { type: 'sleep' });
        continue;
      }
      const actors = stepActors(g, night.step);
      if (night.resultFor || actors.length === 0 || chance(lazy)) {
        now = stepDeadline(g)!;
        g = applyTimeout(g, now, [])!;
        continue;
      }
      const { round } = s;
      for (const a of actors) {
        const same = g.state.phase === 'night' && g.state.round === round;
        if (!same || g.state.night!.step !== night.step) break;
        g = act(g, a.id, randomNightAction(g, a.id));
        if (g.state.night?.resultFor) break;
      }
    } else if (s.pendingHunters.length > 0) {
      const id = s.pendingHunters[0]!;
      if (chance(lazy)) g = applyTimeout(g, (now = stepDeadline(g)!), [])!;
      else g = act(g, id, { type: 'hunterShot', targetId: pick(targetsFor(g, 'hunter', id)) });
    } else if (s.phase === 'day') {
      g = act(g, 'p0', { type: 'startVote' }, true);
    } else if (s.phase === 'vote') {
      g = voteAll(g, (id) => (chance(lazy) ? null : pick(targetsFor(g, 'vote', id))));
    } else {
      const judge = g.players.find((p) => p.alive && p.role === 'stuttering_judge');
      if (judge && !s.judgeUsed && chance(0.2)) g = act(g, judge.id, { type: 'judge' });
      else {
        now += JUDGE_PAUSE_MS;
        g = act(g, 'p0', { type: 'continue' }, true);
      }
    }
  }
  return g;
}

describe('the dead see all roles', () => {
  const roles: Role[] = ['werewolf', 'hunter', 'seer', 'villager', 'villager', 'villager'];
  const config = { ...emptyRoles(), werewolf: 1, hunter: 1, seer: 1, villager: 3 };
  const seen = (g: EngineGame, id: string, on: boolean) =>
    buildView(source(g, withDeadSeeRoles(config, on)), id).game!.allRoles;

  test('only the dead, only with the setting, the hunter only after his shot', () => {
    let g = until(readyAll(deal(roles)), 'werewolves');
    g = until(act(g, 'p0', { type: 'wolfPick', targetId: 'p3' }), null);
    g = voteAll(g, () => 'p1');
    expect(g.state.pendingHunters).toEqual(['p1']);
    for (const p of g.players) expect(seen(g, p.id, false)).toBeNull();
    expect(seen(g, 'p3', true)).toEqual(Object.fromEntries(roles.map((r, i) => [`p${i}`, r])));
    for (const id of ['p0', 'p1', 'p2', 'p4', 'p5']) expect(seen(g, id, true)).toBeNull();

    g = act(g, 'p1', { type: 'hunterShot', targetId: 'p4' });
    for (const id of ['p1', 'p3', 'p4']) expect(seen(g, id, true)).not.toBeNull();
    for (const id of ['p0', 'p2', 'p5']) expect(seen(g, id, true)).toBeNull();
    // The other phones and the picture must not carry it either.
    const view = buildView(source(g, withDeadSeeRoles(config, true)), 'p3');
    expect(view.players.filter((p) => p.alive).map((p) => p.role)).toEqual([null, null, null]);
    expect(JSON.stringify(toVillageScene(view))).not.toContain('seer');
  });

  test('a seat taken over by name gets nothing, the others keep it', () => {
    let g = until(readyAll(deal(roles)), 'werewolves');
    g = until(act(g, 'p0', { type: 'wolfPick', targetId: 'p3' }), null);
    expect(seen(g, 'p3', true)).not.toBeNull();
    g.state.takenOverIds = ['p3'];
    expect(seen(g, 'p3', true)).toBeNull();
    g = voteAll(g, () => 'p4');
    expect(seen(g, 'p4', true)).not.toBeNull();
    expect(seen(g, 'p3', true)).toBeNull();
  });

  test('is off without the field and survives a changed group and new roles', () => {
    expect(buildView(source(deal(roles), config), 'p0').game!.allRoles).toBeNull();
    const on = withDeadSeeRoles(config, true);
    for (const custom of [true, false]) {
      expect(rolesFor(on, custom, 9).deadSeeRoles).toBe(true);
      expect(rolesFor(config, custom, 9)).not.toHaveProperty('deadSeeRoles');
    }
    expect(withDeadSeeRoles(on, false)).toEqual(config);
    expect(roleCounts(on)).toEqual(config);
    expect(buildView(source(deal(roles), on), 'p0').game!.rolesInPlay).toEqual(config);
  });
});

test('names to come back only in a running game that somebody still plays', () => {
  const src = source(readyAll(deal(['werewolf', 'seer', 'villager'])), emptyRoles());
  const HOUR = 60 * 60_000;
  const names = (hours: number, status: ViewSource['game']['status'] = 'playing') =>
    buildNotJoinedView({ ...src, game: { ...src.game, status }, now: src.now + hours * HOUR })
      .rejoinableNames.length;
  expect(names(0)).toBe(0);
  expect(names(1)).toBe(3);
  expect(names(13)).toBe(0);
  expect(names(1, 'finished')).toBe(0);
  expect(names(1, 'lobby')).toBe(0);
});

test('no answer changes for the others while the night goes on', () => {
  const roles: Role[] = ['seer', 'werewolf', 'werewolf', ...Array(5).fill('villager')];
  let g = readyAll(deal(roles));
  const bodies = (game: EngineGame) => {
    const src = { ...source(game, emptyRoles()), now: 5_000_000 };
    src.game.updatedAt = new Date(now);
    src.game.hostPlayerId = 'p7';
    return ['p3', null].map((id) =>
      JSON.stringify(id ? buildView(src, id) : buildNotJoinedView(src)),
    );
  };
  const first = bodies(g);
  g = act(g, 'p0', { type: 'see', targetId: 'p1' });
  expect(bodies(g)).toEqual(first);
  g = act(g, 'p0', { type: 'sleep' });
  g = act(g, 'p1', { type: 'wolfPick', targetId: 'p4' });
  expect(bodies(g)).toEqual(first);
});

test('the night waits for the judge only while everybody knows he may act', () => {
  const at = (g: EngineGame) => buildView(source(g, emptyRoles()), 'p2').game!.nightFrom;
  const roles: Role[] = ['werewolf', 'stuttering_judge', 'villager', 'villager', 'villager'];
  const vote = (r: Role[], target: string | null) =>
    voteAll(until(readyAll(deal(r)), null), () => target);

  let g = vote(roles, null);
  expect(errorOf(g, 'p0', { type: 'continue' }, true)).toBe('TOO_EARLY');
  expect(at(g)).toBe(g.state.stepStartedAt + JUDGE_PAUSE_MS);
  const later = applyAction(
    g,
    { actorId: 'p0', isHost: true, now: g.state.stepStartedAt + JUDGE_PAUSE_MS },
    { type: 'continue' },
  );
  expect(later.ok).toBe(true);
  g = voteAll(act(g, 'p1', { type: 'judge' }), () => null);
  expect(at(g)).toBeNull();
  expect(errorOf(g, 'p0', { type: 'continue' }, true)).toBeNull();

  g = vote(roles, 'p1');
  expect(errorOf(g, 'p0', { type: 'continue' }, true)).toBeNull();
  g = vote(['werewolf', 'villager', 'villager', 'villager', 'villager'], null);
  expect(errorOf(g, 'p0', { type: 'continue' }, true)).toBeNull();
});

test('the pack hears about a new member once, at its next call', () => {
  const roles: Role[] = ['werewolf', 'infect_father', 'villager', ...Array(5).fill('seer')];
  const news = (g: EngineGame, id: string) => {
    const turn = buildView(source(g, emptyRoles()), id).game!.turn;
    return turn?.kind === 'werewolves' ? turn.newPackIds : null;
  };
  const nextPack = (game: EngineGame) => {
    const g = voteAll(until(game, null), () => null);
    return until(act(g, 'p0', { type: 'continue' }, true), 'werewolves');
  };
  let g = until(readyAll(deal(roles)), 'werewolves');
  expect(news(g, 'p0')).toEqual([]);
  g = act(g, 'p0', { type: 'wolfPick', targetId: 'p2' });
  g = act(g, 'p1', { type: 'wolfPick', targetId: 'p2' });
  g = act(g, 'p1', { type: 'infect', targetId: 'p2' });
  g = nextPack(g);
  expect(news(g, 'p0')).toEqual(['p2']);
  expect(news(g, 'p2')).toEqual([]);
  expect(news(g, 'p3')).toBeNull();
  expect(news(nextPack(g), 'p0')).toEqual([]);

  const old = structuredClone(g);
  delete (old.state as { knownPackIds?: unknown }).knownPackIds;
  expect(news(old, 'p0')).toEqual([]);
});

describe('random full games', () => {
  test.each([0, 0.1, 0.5])(
    'always end, never leak (%f of the turns missed)',
    (lazy) => {
      const winners = new Set<string>();
      for (let i = 0; i < 180; i++) {
        const n = MIN_PLAYERS + (i % (MAX_PLAYERS - MIN_PLAYERS + 1));
        const g = playRandom(i % 3 === 0 ? presetFor(n) : randomRoles(n), lazy);
        expect(g.state.winner).not.toBeNull();
        winners.add(g.state.winner!);
        checkViews(g, presetFor(n));
      }
      expect(winners.size).toBeGreaterThan(4);
    },
    120_000,
  );

  test('every night step comes up somewhere', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      let g = readyAll(deal(rolesToList(randomRoles(16))));
      while (g.state.phase === 'night') {
        seen.add(g.state.night!.step);
        g = applyTimeout(g, (now = stepDeadline(g)!), [])!;
      }
    }
    expect(NIGHT_STEPS.filter((s) => !seen.has(s) && s !== 'white_werewolf')).toEqual([]);
  });
});
