import { createRandom, pick } from '../../kit/random';
import { STEP } from '../../kit/use-game-loop';
import { BUILDINGS, CELLS, THROW, TOWER, WOLVES } from './data';
import {
  act,
  canAccuse,
  canChoose,
  costOf,
  type DayAction,
  fitting,
  kindsOf,
  step,
} from './engine';
import {
  buildingAt,
  cellDistance,
  cellOfNode,
  colOf,
  distance,
  gateNode,
  houseAt,
  isFree,
  isSolid,
  lanternRadius,
  lightOf,
  nodeX,
  nodeY,
  rowOf,
  waysFor,
} from './field';
import { isBoss, isLit, isThere, nightAct, towerRange } from './night';
import type { Run } from './types';

/** Players for the balance. Only tests import this file. */
export type BotName = 'idle' | 'simple' | 'good';

/** How much courage a grey wolf would lose on his way from every gate, by towers, people and traps. */
export function worth(run: Run): number {
  const ways = waysFor(run, lightOf(run), 'grey');
  const { burn } = lightOf(run);
  let sum = 0;
  let least = 1e9;
  for (const gate of run.plan.gates) {
    let node = gateNode(gate.side, gate.at);
    let loss = 0;
    for (let i = 0; i < 40 && node >= 0; i++) {
      const x = nodeX(node);
      const y = nodeY(node);
      const next = ways.next[node]!;
      const to = next < 0 ? -1 : cellOfNode(next);
      const wall = to < 0 ? undefined : buildingAt(run, to);
      const home = to >= 0 && houseAt(run, to);
      const { bite, wind, speed } = WOLVES.grey;
      let time = 1 / speed;
      if (isSolid(wall)) time += Math.min(9, (wall!.hp / bite) * (wind + 0.5));
      if (home) time += 5;
      let power = 0;
      if (burn[node]! > 0) {
        for (const b of run.buildings)
          if (
            b.kind === 'tower' &&
            distance(colOf(b.at), rowOf(b.at), x, y) <= towerRange(run, b.level)
          )
            power += TOWER.damage[b.level - 1]! / TOWER.wait[b.level - 1]!;
        for (const h of run.helpers)
          if (distance(colOf(h.at), rowOf(h.at), x, y) <= THROW[h.who].range)
            power += THROW[h.who].damage / THROW[h.who].wait;
      }
      loss += time * power;
      const here = cellOfNode(node);
      if (here >= 0 && buildingAt(run, here)?.kind === 'trap') loss += 14;
      if (home) break;
      node = next;
    }
    sum += Math.sqrt(loss);
    least = Math.min(least, Math.sqrt(loss));
  }
  return sum + least * 2;
}

function buildWell(run: Run): Run {
  for (let i = 0; i < 14; i++) {
    const lamps = run.buildings.filter((b) => b.kind === 'lantern').length;
    const maxLamps = 2 + Math.floor(run.day / 2);
    const now = worth(run);
    let best: { run: Run; gain: number } | null = null;
    const look = (action: DayAction, cost: number) => {
      const next = act(run, action);
      if (!next) return;
      const gain = (worth(next) - now) / cost;
      if (gain > 0.01 && (!best || gain > best.gain)) best = { run: next, gain };
    };
    for (let at = 0; at < CELLS; at++) {
      if (!isFree(run, at)) continue;
      if (run.houses.every((h) => cellDistance(h.at, at) > 3)) continue;
      for (const kind of ['lantern', 'tower', 'trap', 'fence'] as const) {
        if (kind === 'lantern' && lamps >= maxLamps) continue;
        look({ type: 'build', kind, at }, costOf(run, kind));
      }
    }
    for (const b of run.buildings)
      if (b.level < 3 && b.kind !== 'lantern')
        look({ type: 'improve', at: b.at }, costOf(run, b.kind, b.level + 1));
    if (!best) break;
    run = (best as { run: Run }).run;
  }
  for (const h of run.helpers) {
    let best = worth(run);
    for (let at = 0; at < CELLS; at++) {
      const next = act(run, { type: 'move', who: h.who, at });
      if (!next) continue;
      const value = worth(next);
      if (value > best) {
        best = value;
        run = next;
      }
    }
  }
  return run;
}

function buildSimply(run: Run, random: () => number): Run {
  for (let i = 0; i < 12; i++) {
    const house = pick(random, run.houses);
    const lamps = run.buildings.filter((b) => b.kind === 'lantern').length;
    const kind =
      lamps < Math.min(4, run.day + 1) && i % 2 === 0 ? 'lantern' : pick(random, kindsOf(run));
    const spots = Array.from({ length: CELLS }, (_, c) => c).filter(
      (c) => isFree(run, c) && cellDistance(c, house.at) < 2.3,
    );
    if (spots.length === 0) continue;
    run = act(run, { type: 'build', kind, at: pick(random, spots) }) ?? run;
  }
  return run;
}

export function playDay(run: Run, bot: BotName, random: () => number): Run {
  for (let i = 0; i < 9 && run.phase !== 'build'; i++) {
    let action: DayAction;
    if (run.phase === 'find') action = { type: 'find', id: pick(random, run.offerFinds) };
    else if (run.phase === 'helper')
      action = { type: 'helper', who: pick(random, run.offerHelpers) };
    else if (run.event!.chosen >= 0) action = { type: 'go' };
    else {
      const option = random() < 0.5 && canChoose(run, run.event!.id, 0) ? 0 : 1;
      action = { type: 'choose', option };
    }
    run = act(run, action)!;
  }
  if (bot === 'good') {
    const left = fitting(run.hunt);
    if (canAccuse(run) && left.length === 1) run = act(run, { type: 'accuse', suspect: left[0]! })!;
    for (const h of run.houses)
      if (h.hp < h.max * 0.7) run = act(run, { type: 'mend', at: h.at }) ?? run;
    run = buildWell(run);
  } else if (bot === 'simple') run = buildSimply(run, random);
  return act(run, { type: 'night' })!;
}

/** One decision, called a few times per second. */
export function watch(run: Run, bot: BotName): void {
  const night = run.night;
  if (!night || bot === 'idle') return;
  const wolves = night.wolves.filter(isThere);
  const homes = run.houses.filter((h) => h.hp > 0);
  const near = (x: number, y: number) =>
    Math.min(...homes.map((h) => distance(colOf(h.at), rowOf(h.at), x, y)), 99);
  const sorted = [...wolves].sort((a, b) => near(a.x, a.y) - near(b.x, b.y));
  if (bot === 'simple') {
    if (night.ticks % 120 !== 0) return;
    const w = sorted[0];
    if (w && near(w.x, w.y) < 1.6) nightAct(run, { type: 'torch', x: w.x, y: w.y });
    return;
  }
  for (const b of run.buildings) {
    if (b.kind !== 'lantern' || b.wait > 0) continue;
    const reach = lanternRadius(run, b.level) + 1.2;
    const wanted = wolves.some((w) => distance(w.x, w.y, colOf(b.at), rowOf(b.at)) < reach);
    if (wanted !== b.on && nightAct(run, { type: 'lantern', at: b.at })) return;
  }
  const big = wolves.find((w) => w.tricks % 2 === 1 && w.trick < 1.3);
  if (big && night.charges > 0) {
    nightAct(run, { type: 'torch', x: big.x, y: big.y });
    return;
  }
  const biting = sorted.filter((w) => w.state === 'wind' && near(w.x, w.y) < 1.5);
  const boss = wolves.some((w) => isBoss(w.kind));
  if (night.bell === 0 && (biting.length >= 2 || wolves.length >= 5)) {
    nightAct(run, { type: 'bell' });
    return;
  }
  const flying = (x: number, y: number) =>
    night.torches.some((t) => (t.flight > 0 || t.left > 2) && distance(t.x, t.y, x, y) < 1.2);
  if (night.charges > (boss ? 1 : 0)) {
    const target = biting[0] ?? sorted.find((w) => near(w.x, w.y) < 2.3 && !isLit(run, w.x, w.y));
    if (target && !flying(target.x, target.y)) {
      nightAct(run, { type: 'torch', x: target.x, y: target.y });
      return;
    }
  }
  const prey =
    sorted.find((w) => w.held <= 0 && near(w.x, w.y) < 2.6) ??
    sorted.find((w) => w.kind === 'howler');
  if (prey && night.dogs.some((d) => d.state === 'home')) {
    nightAct(run, { type: 'dog', x: prey.x, y: prey.y });
    return;
  }
  if (night.repair === 0 && run.wood > 0) {
    const trap = run.buildings.find((b) => b.kind === 'trap' && b.uses === 0);
    const weak = homes.find((h) => h.hp < h.max * 0.6);
    const wall = run.buildings.find(
      (b) => isSolid(b) && b.hp < BUILDINGS[b.kind].hp[b.level - 1]! * 0.5,
    );
    const at = weak?.at ?? trap?.at ?? wall?.at;
    if (at !== undefined) nightAct(run, { type: 'repair', at });
  }
}

export function playNight(run: Run, bot: BotName, each?: (run: Run) => void): Run {
  const world = structuredClone(run);
  for (let i = 0; i < 60 * 240 && world.phase === 'night'; i++) {
    if (i % 24 === 0) watch(world, bot);
    step(world, STEP);
    each?.(world);
  }
  if (world.phase === 'night') throw new Error('The night never ends');
  return world;
}

export function playRun(run: Run, bot: BotName, maxDay = 99): Run {
  const random = createRandom(run.seed ^ 0x5bd1e995);
  while (run.phase !== 'won' && run.phase !== 'lost' && run.day <= maxDay)
    run = playNight(playDay(run, bot, random), bot);
  return run;
}
