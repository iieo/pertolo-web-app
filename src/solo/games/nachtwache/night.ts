import { createRandom, type SavableRandom } from '../../kit/random';
import {
  BELL,
  BUILDINGS,
  CELLS,
  COLS,
  DOG,
  GENTLE,
  HELPER_HP,
  LANTERN,
  LAST_WATCH,
  REPAIR,
  ROWS,
  STEP_RULES,
  THORNS,
  THROW,
  TORCH,
  TOWER,
  TRAP,
  type WolfKind,
  WOLVES,
} from './data';
import {
  buildingAt,
  cellAt,
  cellDistance,
  cellOfNode,
  colOf,
  distance,
  fireCell,
  gateNode,
  helperAt,
  houseAt,
  isFree,
  isSolid,
  lanternRadius,
  type Light,
  lightOf,
  nodeAt,
  nodeOfCell,
  nodeX,
  nodeY,
  rowOf,
  storeCell,
  type Way,
  type Ways,
  waysFor,
} from './field';
import type { Building, FxKind, Helper, House, Night, Run, Wolf } from './types';

/** What follows from the world and is never saved. */
interface Sight {
  light: Light;
  ground: string;
  ways: Map<Way, Ways>;
  tick: number;
}
const sights = new WeakMap<Night, Sight>();

/** Light and ways, looked at again ten times a second. */
export function sightOf(run: Run): Sight {
  const night = run.night!;
  let sight = sights.get(night);
  if (sight && (sight.tick === night.ticks || night.ticks % 6 !== 0)) return sight;
  const light = lightOf(run);
  const ground =
    light.key +
    run.buildings.map((b) => `${b.at}${b.kind}${Math.ceil(b.hp / 8)}${b.on}`).join() +
    run.houses.map((h) => (h.hp > 0 ? 1 : 0)).join('') +
    run.helpers.map((h) => `${h.at}${h.hp > 0}`).join() +
    (run.oil > 0);
  if (sight && sight.ground === ground) {
    sight.light = light;
    sight.tick = night.ticks;
  } else {
    sight = { light, ground, ways: new Map(), tick: night.ticks };
    sights.set(night, sight);
  }
  return sight;
}

function ways(run: Run, way: Way): Ways {
  const sight = sightOf(run);
  let found = sight.ways.get(way);
  if (!found) sight.ways.set(way, (found = waysFor(run, sight.light, way)));
  return found;
}

export const wolfNode = (w: Wolf) => nodeAt(w.x, w.y);
export const isLit = (run: Run, x: number, y: number) => sightOf(run).light.burn[nodeAt(x, y)]! > 0;
const has = (run: Run, id: Run['finds'][number]) => run.finds.includes(id);
export const isBoss = (kind: WolfKind) =>
  kind === 'giant' || kind === 'mist' || kind === 'werewolf';
/** Can be hit and caught. */
export const isThere = (w: Wolf) => w.state !== 'flee' && w.state !== 'gone' && !w.under;

export function maxCharges(run: Run): number {
  return TORCH.max + (has(run, 'fourth') ? 1 : 0) + run.omen.torches;
}
export const chargeTime = (run: Run) => TORCH.wait * (has(run, 'throwing') ? 0.7 : 1);
export const bellTime = (run: Run) => BELL.wait * (has(run, 'clapper') ? 0.65 : 1);
export const dogRest = (run: Run) =>
  DOG.rest *
  (has(run, 'broth') ? 0.5 : 1) *
  (run.helpers.some((h) => h.who === 'hanna' && h.hp > 0) ? 0.6 : 1);

function fx(night: Night, kind: FxKind, x: number, y: number) {
  night.fx.push({ id: night.nextId++, kind, x, y, age: 0 });
  if (night.fx.length > 40) night.fx.shift();
}

export function startNight(run: Run): void {
  const random = createRandom(run.rng);
  const fire = fireCell(run.tiles);
  const dogs = Math.max(0, 1 + (has(run, 'seconddog') ? 1 : 0) + run.omen.dogs);
  const worms: number[] = [];
  if (has(run, 'glowworms')) {
    const free = Array.from({ length: CELLS }, (_, c) => c).filter((c) => isFree(run, c));
    for (let i = 0; i < 6 && free.length > 0; i++)
      worms.push(nodeOfCell(free.splice(Math.floor(random() * free.length), 1)[0]!));
  }
  for (const b of run.buildings) {
    b.on = b.kind === 'lantern';
    b.wait = b.glow = b.shots = 0;
    b.uses = b.kind === 'trap' ? TRAP.uses[b.level - 1]! : 0;
  }
  for (const h of run.helpers) {
    h.hp = helperHp(run, h);
    h.wait = h.calm = 0;
  }
  run.night = {
    t: 0,
    clock: 0,
    ticks: 0,
    wave: 0,
    coming: [],
    wolves: [],
    shots: [],
    torches: [],
    dogs: Array.from({ length: dogs }, (_, i) => ({
      x: colOf(fire) + (i ? 0.7 : -0.7),
      y: rowOf(fire) + 0.2,
      state: 'home' as const,
      tx: 0,
      ty: 0,
      wolf: 0,
      wait: 0,
    })),
    charges: maxCharges(run),
    charge: 0,
    bell: 0,
    haste: 0,
    freeLight: 0,
    repair: 0,
    oilPart: 0,
    worms,
    saved: [],
    fx: [],
    nextId: 1,
    scared: 0,
    houseLoss: 0,
    over: 0,
  };
  run.phase = 'night';
  run.rng = random.state();
}

export function helperHp(run: Run, h: Helper): number {
  return HELPER_HP * (has(run, 'lullaby') && byHouse(run, h.at) ? 2 : 1);
}
const byHouse = (run: Run, cell: number) =>
  run.houses.some((h) => h.hp > 0 && cellDistance(h.at, cell) < 1.5);

/** The sun rises after this many seconds on the clock. */
export function dawnAt(run: Run): number {
  const boss = run.plan.waves.some((w) => w.units.some((u) => isBoss(u.kind)));
  return (run.plan.waves.at(-1)?.at ?? 0) + (run.day === 1 ? 22 : LAST_WATCH) + (boss ? 22 : 0);
}

function courageOf(run: Run, kind: WolfKind): number {
  let k = 1;
  if (run.step >= STEP_RULES.braver) k *= 1.1;
  if (run.day > 7) k *= 1 + (run.day - 7) * 0.09;
  if (isBoss(kind)) {
    if (run.step >= STEP_RULES.strongBosses) k *= 1.25;
    k *= GENTLE[run.step]?.boss ?? 1;
    if (kind === 'werewolf' && run.hunt.accused !== null)
      k *=
        run.hunt.accused !== run.hunt.wolf
          ? 1.15
          : Math.min(0.78, 0.5 + (run.hunt.accusedOn % 7 || 7) * 0.04);
  }
  return WOLVES[kind].courage * k;
}

/** The werewolf starts between the houses unless he was found out. */
export const wolfInside = (run: Run) => run.hunt.accused !== run.hunt.wolf;

function appear(run: Run, kind: WolfKind, x: number, y: number): Wolf {
  const night = run.night!;
  const max = courageOf(run, kind);
  const wolf: Wolf = {
    id: night.nextId++,
    kind,
    x,
    y,
    hp: max,
    max,
    state: 'run',
    wait: 0,
    to: -1,
    goal: -1,
    held: 0,
    slow: 0,
    boost: 0,
    under: kind === 'digger',
    seen: false,
    loot: 0,
    trick: kind === 'howler' ? 5 : 6,
    tricks: 0,
    left: x > COLS / 2,
    hurt: 9,
  };
  night.wolves.push(wolf);
  if (isBoss(kind)) fx(night, 'boss', x, y);
  return wolf;
}

// Harm

function scare(run: Run, w: Wolf): void {
  const night = run.night!;
  if (w.state === 'flee') return;
  w.state = 'flee';
  w.hp = 0;
  w.under = false;
  w.held = 0;
  w.to = -1;
  night.scared++;
  run.stats.scared++;
  if (isBoss(w.kind)) run.stats.bosses++;
  // The werewolf counts his tricks in `loot`, only the thief carries oil.
  if (w.kind === 'thief') {
    run.oil += w.loot;
    w.loot = 0;
  }
  fx(night, 'scare', w.x, w.y);
  if (has(run, 'collector') && run.stats.scared % 4 === 0) run.oil += 2;
  if (has(run, 'panic'))
    for (const o of night.wolves)
      if (o !== w && isThere(o) && distance(o.x, o.y, w.x, w.y) < 1.7) hurt(run, o, 3);
}

export function hurt(run: Run, w: Wolf, amount: number, stone = false): void {
  if (!isThere(w) || amount <= 0) return;
  const spec = WOLVES[w.kind];
  if (stone && spec.armor) amount = Math.max(0.6, amount - spec.armor);
  if (w.kind === 'pack') {
    const mates = run.night!.wolves.some(
      (o) => o !== w && o.kind === 'pack' && isThere(o) && distance(o.x, o.y, w.x, w.y) < 1.7,
    );
    amount *= mates ? 0.6 : 1.8;
  }
  if (w.kind === 'mist' && !isLit(run, w.x, w.y)) amount *= 0.5;
  if (isBoss(w.kind) && has(run, 'silver')) amount *= 1.3;
  w.hp -= amount;
  if (amount >= 0.5) w.hurt = 0;
  if (w.hp <= 0) scare(run, w);
}

/** Spoils what a wolf was about to do. */
function spoil(w: Wolf, rest: number): void {
  if (w.state !== 'wind') return;
  w.state = 'rest';
  w.wait = rest;
  w.goal = -1;
  if (w.tricks % 2 === 1) {
    w.tricks++;
    w.trick = 6;
  }
}

/** The big ones break loose sooner and are not kept from their tricks. */
function hold(w: Wolf, seconds: number): void {
  w.held = Math.max(w.held, isBoss(w.kind) ? seconds * 0.4 : seconds);
  if (!isBoss(w.kind)) spoil(w, 0.2);
}

function breakDown(run: Run, b: Building): void {
  run.buildings.splice(run.buildings.indexOf(b), 1);
  fx(run.night!, 'break', colOf(b.at), rowOf(b.at));
}

function hitHouse(run: Run, h: House, amount: number): void {
  const night = run.night!;
  if (h.hp <= 0) return;
  const before = h.hp;
  h.hp = Math.max(0, h.hp - amount);
  night.houseLoss += before - h.hp;
  const x = colOf(h.at);
  const y = rowOf(h.at);
  if (h.hp <= 0) fx(night, 'dark', x, y);
  if (has(run, 'lastlight') && h.hp < h.max / 3 && night.saved.length === 0) {
    night.saved.push(h.at);
    fx(night, 'fire', x, y);
    for (const w of night.wolves)
      if (distance(w.x, w.y, x, y) < 1.7) {
        hurt(run, w, 12);
        hold(w, 1.5);
      }
  }
}

function hitCell(run: Run, cell: number, amount: number, by: Wolf): void {
  if (cell < 0) return;
  const house = houseAt(run, cell);
  if (house) return hitHouse(run, house, amount);
  const b = buildingAt(run, cell);
  if (b && isSolid(b)) {
    b.hp -= amount;
    if (b.kind === 'fence') {
      if (has(run, 'brambles')) hurt(run, by, 2.5);
      if (b.level > 2) hurt(run, by, 2);
    }
    if (b.hp <= 0) breakDown(run, b);
    return;
  }
  const h = helperAt(run, cell);
  if (h) h.hp = Math.max(0, h.hp - amount);
}

// Wolves

function chooseNext(run: Run, w: Wolf): void {
  const node = wolfNode(w);
  if (w.kind === 'thief' && w.loot > 0) {
    const home = ways(run, 'home').next[node]!;
    w.to = home < 0 ? node : home;
    w.goal = -1;
    return;
  }
  const way: Way = w.under ? 'digger' : w.kind === 'digger' ? 'dug' : w.kind;
  const next = ways(run, way).next[node]!;
  if (next < 0) {
    w.wait = 0.3;
    w.state = 'rest';
    return;
  }
  const cell = cellOfNode(next);
  const b = cell < 0 ? undefined : buildingAt(run, cell);
  const house = cell < 0 ? undefined : houseAt(run, cell);
  const store = cell >= 0 && cell === storeCell(run.tiles);
  const block = cell >= 0 && !w.under && (isSolid(b) || helperAt(run, cell));
  if (w.kind === 'jumper' && b?.kind === 'fence' && w.state !== 'leap') {
    w.state = 'wind';
    w.goal = next;
    w.wait = WOLVES.jumper.wind;
    return;
  }
  if (house || store || (block && b?.kind !== 'fence') || (block && w.kind !== 'jumper')) {
    if (w.under) {
      w.under = false;
      fx(run.night!, 'dig', w.x, w.y);
    }
    w.state = 'wind';
    w.goal = next;
    w.wait = WOLVES[w.kind].wind;
    w.left = nodeX(next) < w.x;
    if (w.kind === 'howler') w.wait = 0.8;
    return;
  }
  w.to = next;
}

function bite(run: Run, w: Wolf): void {
  const night = run.night!;
  const cell = cellOfNode(w.goal);
  const x = nodeX(w.goal);
  const y = nodeY(w.goal);
  w.state = 'rest';
  w.wait = 0.5;
  w.goal = -1;
  const b = cell < 0 ? undefined : buildingAt(run, cell);
  if (w.kind === 'jumper' && b?.kind === 'fence') {
    w.state = 'leap';
    w.to = nodeOfCell(cell);
    return;
  }
  if (w.kind === 'thief' && cell === storeCell(run.tiles)) {
    w.loot = Math.min(6, Math.floor(run.oil));
    run.oil -= w.loot;
    if (w.loot === 0) w.loot = 0.01;
    fx(night, 'steal', x, y);
    return;
  }
  if (w.kind === 'shadow' && b?.kind === 'lantern') {
    putOut(run, b, 3);
    return;
  }
  fx(night, 'bite', (x + w.x) / 2, (y + w.y) / 2);
  hitCell(run, cell, WOLVES[w.kind].bite, w);
}

function putOut(run: Run, b: Building, lock: number): void {
  b.on = false;
  b.glow = 0;
  b.wait = lock;
  fx(run.night!, 'out', colOf(b.at), rowOf(b.at));
}

function trap(run: Run, w: Wolf): void {
  if (w.under || w.state === 'leap') return;
  const cell = cellOfNode(wolfNode(w));
  const b = cell < 0 ? undefined : buildingAt(run, cell);
  if (b?.kind !== 'trap' || b.uses <= 0 || distance(w.x, w.y, colOf(cell), rowOf(cell)) > 0.35)
    return;
  b.uses--;
  if (b.uses === 0) b.wait = 12;
  fx(run.night!, 'snap', w.x, w.y);
  const dark = !isLit(run, w.x, w.y);
  hold(w, TRAP.hold[b.level - 1]! + (has(run, 'glue') ? 2 : 0));
  hurt(run, w, TRAP.damage[b.level - 1]! * (has(run, 'wire') && dark ? 2 : 1));
}

/** Tricks of the howler and the three big ones. Returns true while he is busy with one. */
function trick(run: Run, w: Wolf, dt: number, random: SavableRandom): boolean {
  const night = run.night!;
  w.trick -= dt;
  if (w.kind === 'howler') {
    if (w.trick > 0) return false;
    if (w.tricks % 2 === 0) {
      // Head up first, then the howl.
      w.tricks++;
      w.trick = WOLVES.howler.wind;
      w.state = 'wind';
      w.goal = -1;
      w.wait = 9;
      return true;
    }
    w.tricks++;
    w.trick = 6;
    w.state = 'rest';
    w.wait = 0.4;
    fx(night, 'howl', w.x, w.y);
    for (const o of night.wolves)
      if (o !== w && isThere(o) && distance(o.x, o.y, w.x, w.y) < 4) {
        o.boost = 4;
        o.hp = Math.min(o.max, o.hp + 4);
      }
    return true;
  }
  if (w.trick > 0) return false;
  if (w.tricks % 2 === 0) {
    const near = run.buildings.some(
      (b) => isSolid(b) && distance(colOf(b.at), rowOf(b.at), w.x, w.y) < 1.6,
    );
    const home = run.houses.some(
      (h) => h.hp > 0 && distance(colOf(h.at), rowOf(h.at), w.x, w.y) < 1.6,
    );
    if (w.kind === 'giant' && !near && !home) return false;
    w.goal = -1;
    if (w.kind === 'werewolf') {
      const reach = [
        ...run.houses.filter((h) => h.hp > 0).map((h) => h.at),
        ...run.buildings.filter(isSolid).map((b) => b.at),
      ].filter((c) => {
        const d = distance(colOf(c), rowOf(c), w.x, w.y);
        return d > 1.2 && d < 3.6;
      });
      if (reach.length === 0) {
        w.trick = 2;
        return false;
      }
      w.goal = nodeOfCell(reach[Math.floor(random() * reach.length)]!);
      w.left = nodeX(w.goal) < w.x;
    }
    w.tricks++;
    w.trick = WOLVES[w.kind].wind;
    w.state = 'wind';
    w.wait = 9;
    return true;
  }
  w.tricks++;
  w.state = 'rest';
  w.wait = 0.8;
  if (w.kind === 'giant') {
    w.trick = 5.5;
    fx(night, 'stomp', w.x, w.y);
    stomp(run, w, w.x, w.y, 1.6, 11, 4);
  } else if (w.kind === 'mist') {
    w.trick = 9;
    fx(night, 'mist', w.x, w.y);
    for (const b of run.buildings)
      if (b.kind === 'lantern' && b.on && distance(colOf(b.at), rowOf(b.at), w.x, w.y) < 3)
        putOut(run, b, 2);
    for (let i = 0; i < 2; i++) appear(run, 'pup', w.x + (i ? 0.4 : -0.4), w.y);
  } else {
    w.trick = 7;
    const x = nodeX(w.goal);
    const y = nodeY(w.goal);
    const from = nodeAt(w.x, w.y);
    // He lands on the free side next to it.
    let best = from;
    let far = 1e9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const c = cellAt(x + i, y + j);
        if (c < 0 || !passable(run, c)) continue;
        const d = distance(x + i, y + j, w.x, w.y);
        if (d < far) {
          far = d;
          best = nodeOfCell(c);
        }
      }
    w.x = nodeX(best);
    w.y = nodeY(best);
    w.to = -1;
    w.goal = -1;
    fx(night, 'stomp', x, y);
    stomp(run, w, x, y, 0.9, 10, 5);
  }
  return true;
}

function passable(run: Run, cell: number): boolean {
  const tile = run.tiles[cell];
  return (tile === '.' || tile === 'm') && !isSolid(buildingAt(run, cell)) && !helperAt(run, cell);
}

function stomp(run: Run, w: Wolf, x: number, y: number, reach: number, wood: number, home: number) {
  for (const b of [...run.buildings])
    if (isSolid(b) && distance(colOf(b.at), rowOf(b.at), x, y) <= reach)
      hitCell(run, b.at, wood, w);
  for (const h of run.houses)
    if (distance(colOf(h.at), rowOf(h.at), x, y) <= reach) hitHouse(run, h, home);
  for (const h of run.helpers)
    if (h.hp > 0 && distance(colOf(h.at), rowOf(h.at), x, y) <= reach)
      h.hp = Math.max(0, h.hp - wood);
}

/** At two thirds and one third the werewolf slips away into the darkest corner. */
function slip(run: Run, w: Wolf, random: SavableRandom): boolean {
  const mark = w.seen ? 0.33 : 0.66;
  if (w.kind !== 'werewolf' || w.hp > w.max * mark || w.loot > 1) return false;
  if (w.seen) w.loot = 2;
  w.seen = true;
  fx(run.night!, 'vanish', w.x, w.y);
  const { burn } = sightOf(run).light;
  const dark = Array.from({ length: CELLS }, (_, c) => c).filter(
    (c) =>
      passable(run, c) && burn[nodeOfCell(c)] === 0 && distance(colOf(c), rowOf(c), w.x, w.y) > 2,
  );
  const spots = dark.length > 0 ? dark : [0, COLS - 1].filter((c) => passable(run, c));
  const spot = spots.length > 0 ? spots[Math.floor(random() * spots.length)]! : -1;
  if (spot >= 0) {
    w.x = colOf(spot);
    w.y = rowOf(spot);
  }
  w.state = 'gone';
  w.wait = 2.6;
  w.to = w.goal = -1;
  w.tricks = 0;
  w.trick = 5;
  return true;
}

function stepWolf(run: Run, w: Wolf, dt: number, random: SavableRandom): void {
  const night = run.night!;
  const spec = WOLVES[w.kind];
  w.hurt = Math.min(9, w.hurt + dt);
  w.boost = Math.max(0, w.boost - dt);
  w.slow = Math.max(0, w.slow - dt);
  if (w.state === 'flee') {
    const dx = w.x < COLS / 2 - 0.5 ? -1 : 1;
    const dy = w.y < ROWS / 2 - 0.5 ? -1 : 1;
    const side = Math.min(w.x + 1, COLS - w.x);
    const up = Math.min(w.y + 1, ROWS - w.y);
    if (side < up) w.x += dx * 2.4 * dt;
    else w.y += dy * 2.4 * dt;
    if (side < up) w.left = dx < 0;
    return;
  }
  if (w.state === 'gone') {
    w.wait -= dt;
    if (w.wait <= 0) {
      w.state = 'run';
      fx(night, 'boss', w.x, w.y);
    }
    return;
  }
  const node = wolfNode(w);
  const burn = sightOf(run).light.burn[node]!;
  if (burn > 0 && !w.under) hurt(run, w, burn * dt);
  if (!isThere(w) && !w.under) return;
  if (burn > 0 && w.under && cellOfNode(node) >= 0 && passable(run, cellOfNode(node))) {
    w.under = false;
    w.state = 'rest';
    w.wait = 0.7;
    fx(night, 'dig', w.x, w.y);
  }
  if (burn > 0 && !w.under && has(run, 'firstlight') && w.kind !== 'werewolf' && !w.seen) {
    w.seen = true;
    hold(w, 1.3);
  }
  if (slip(run, w, random)) return;
  if (w.held > 0) {
    w.held -= dt;
    return;
  }
  if (w.kind === 'howler' || isBoss(w.kind)) {
    const quiet =
      w.kind === 'howler' &&
      night.wolves.every((o) => o === w || !isThere(o) || o.kind === 'howler');
    // A howl that has begun is finished, also when nobody is left to hear it.
    if ((!quiet || w.tricks % 2 === 1) && w.state !== 'leap' && trick(run, w, dt, random)) return;
    if (w.tricks % 2 === 1) return;
    // The howler stays behind as long as others do the work.
    if (w.kind === 'howler' && !quiet && cellOfNode(node) >= 0 && burn === 0 && night.t > 0) {
      const edge = Math.min(w.x, w.y, COLS - 1 - w.x, ROWS - 1 - w.y);
      if (edge >= 0.9) return;
    }
  }
  if (w.state === 'wind' || w.state === 'rest') {
    w.wait -= dt;
    if (w.wait > 0) return;
    if (w.state === 'wind') return bite(run, w);
    w.state = 'run';
    w.to = -1;
  }
  if (w.to < 0) {
    chooseNext(run, w);
    if (w.to < 0) return;
  }
  const cell = cellOfNode(node);
  const under = cell < 0 ? undefined : buildingAt(run, cell);
  let speed = spec.speed * (w.boost > 0 ? 1.4 : 1) * (w.slow > 0 ? 0.6 : 1);
  if (w.loot > 0 && w.kind === 'thief') speed *= 1.35;
  if (w.state === 'leap') speed = 2.4;
  else if (!w.under) {
    if (burn > 0) speed *= 0.85;
    if (under?.kind === 'thorns') {
      speed *= THORNS.slow[under.level - 1]!;
      hurt(run, w, THORNS.damage[under.level - 1]! * dt);
      if (!isThere(w)) return;
    }
    if (
      has(run, 'scent') &&
      cell >= 0 &&
      run.buildings.some((b) => b.kind === 'fence' && cellDistance(b.at, cell) < 1.5)
    )
      speed *= 0.7;
    if (
      has(run, 'ashes') &&
      night.torches.some((t) => t.flight <= 0 && t.ash > 0 && distance(t.x, t.y, w.x, w.y) < 1.5)
    )
      speed *= 0.5;
  }
  const tx = nodeX(w.to);
  const ty = nodeY(w.to);
  const d = distance(w.x, w.y, tx, ty);
  const go = speed * dt;
  if (Math.abs(tx - w.x) > 0.05) w.left = tx < w.x;
  if (d > go) {
    w.x += ((tx - w.x) / d) * go;
    w.y += ((ty - w.y) / d) * go;
    trap(run, w);
    return;
  }
  w.x = tx;
  w.y = ty;
  w.to = -1;
  if (w.kind === 'thief' && w.loot > 0 && cellOfNode(nodeAt(tx, ty)) < 0) {
    w.loot = 0;
    w.state = 'flee';
    return;
  }
  trap(run, w);
  if (!isThere(w) && !w.under) return;
  if (w.state === 'leap') {
    // Over the fence and on, unless another wall follows at once.
    const on = buildingAt(run, cellOfNode(nodeAt(w.x, w.y)));
    if (!isSolid(on)) w.state = 'run';
  }
  chooseNext(run, w);
}

// The village

function aim(run: Run, x: number, y: number, range: number, eyes: number): Wolf[] {
  const list: { w: Wolf; far: number }[] = [];
  for (const w of run.night!.wolves) {
    if (!isThere(w)) continue;
    const d = distance(w.x, w.y, x, y);
    if (d > range || (d > eyes && !isLit(run, w.x, w.y))) continue;
    list.push({ w, far: ways(run, w.kind === 'digger' ? 'dug' : w.kind).far[wolfNode(w)]! });
  }
  return list.sort((a, b) => a.far - b.far || a.w.id - b.w.id).map((e) => e.w);
}

export function towerRange(run: Pick<Run, 'finds'>, level: number): number {
  return TOWER.range[level - 1]! + (run.finds.includes('farsight') ? 0.8 : 0);
}
export function helperRange(run: Run, h: Helper): number {
  return THROW[h.who].range + (has(run, 'lullaby') && byHouse(run, h.at) ? 1 : 0);
}

const beside = (run: Run, cell: number, who: Helper['who']) =>
  run.helpers.some((h) => h.who === who && h.hp > 0 && cellDistance(h.at, cell) < 1.5);

/** Oil that all burning lanterns need per second at the moment, by day the most of the coming night. */
export function oilUse(run: Run): number {
  const { night } = run;
  if (night && night.freeLight > 0) return 0;
  let oil = 0;
  for (const b of run.buildings) {
    if (b.kind !== 'lantern' || !b.on) continue;
    let burn = LANTERN.oil[b.level - 1]! * run.omen.oil;
    if (has(run, 'mirrorplate')) burn *= 1.35;
    if (beside(run, b.at, 'jette')) burn *= 0.5;
    if (night && has(run, 'thrift')) {
      const reach = lanternRadius(run, b.level) + 0.5;
      const x = colOf(b.at);
      const y = rowOf(b.at);
      if (!night.wolves.some((w) => isThere(w) && distance(w.x, w.y, x, y) <= reach)) burn *= 0.4;
    }
    oil += burn;
  }
  return oil;
}

function stepBuildings(run: Run, dt: number): void {
  const night = run.night!;
  const haste = night.haste > 0 ? 2 : 1;
  const near = (cell: number, who: Helper['who']) => beside(run, cell, who);
  for (const b of run.buildings) {
    const x = colOf(b.at);
    const y = rowOf(b.at);
    b.wait = Math.max(0, b.wait - dt * (b.kind === 'tower' ? haste : 1));
    b.glow = Math.max(0, b.glow - dt);
    if (near(b.at, 'bruno') || (b.kind === 'fence' && has(run, 'willow'))) {
      const max = BUILDINGS[b.kind].hp[b.level - 1]!;
      if (b.hp < max) b.hp = Math.min(max, b.hp + dt * (near(b.at, 'bruno') ? 1.5 : 1.2));
    }
    if (b.kind === 'lantern') {
      if (!b.on && b.wait > 0 && b.wait - dt <= 0 && near(b.at, 'jette')) b.on = true;
    } else if (b.kind === 'trap') {
      if (b.uses === 0 && b.wait === 0 && has(run, 'spring')) b.uses = TRAP.uses[b.level - 1]!;
    } else if (b.kind === 'tower' && b.wait === 0) {
      const targets = aim(run, x, y, towerRange(run, b.level), has(run, 'cateyes') ? 1.5 : 0);
      if (targets.length === 0) continue;
      // Towers remember in `uses` when they threw last.
      const rested = has(run, 'patience') && night.t - b.uses > 5;
      b.uses = Math.floor(night.t);
      b.wait = TOWER.wait[b.level - 1]! * (run.omen.fast ? 0.75 : 1);
      for (const w of targets.slice(0, b.level > 2 ? 2 : 1)) {
        b.shots++;
        night.shots.push({
          x,
          y: y - 0.5,
          wolf: w.id,
          damage: TOWER.damage[b.level - 1]! * (rested ? 3 : 1),
          splash: has(run, 'volley') && b.shots % 4 === 0,
          slow: false,
        });
      }
    }
  }
  const oil = run.oil > 0 ? oilUse(run) : 0;
  if (oil > 0) {
    night.oilPart += oil * dt;
    if (night.oilPart >= 0.1) {
      run.oil = Math.max(0, Math.round((run.oil - night.oilPart) * 1000) / 1000);
      night.oilPart = 0;
    }
  }
  for (const h of run.helpers) {
    if (h.hp <= 0) continue;
    const x = colOf(h.at);
    const y = rowOf(h.at);
    h.wait = Math.max(0, h.wait - dt * haste);
    h.calm = Math.max(0, h.calm - dt);
    if (has(run, 'whistle') && h.calm === 0) {
      const w = night.wolves.find(
        (o) => o.state === 'wind' && !isBoss(o.kind) && distance(o.x, o.y, x, y) < 1.8,
      );
      if (w) {
        h.calm = 7;
        hold(w, 1.2);
        hurt(run, w, 2);
        fx(night, 'bark', x, y);
      }
    }
    if (run.omen.asleep || h.who === 'ilse' || h.wait > 0) continue;
    const eyes = h.who === 'veit' ? 2.3 : 0;
    const targets = aim(run, x, y, helperRange(run, h), eyes);
    if (targets.length === 0) continue;
    h.wait =
      THROW[h.who].wait *
      (has(run, 'soup') ? 0.7 : 1) *
      (run.omen.fast ? 0.65 : 1) *
      (near(h.at, 'ilse') ? 0.7 : 1);
    for (const w of targets.slice(0, h.who === 'nuri' ? 2 : 1))
      night.shots.push({
        x,
        y: y - 0.3,
        wolf: w.id,
        damage: THROW[h.who].damage,
        splash: false,
        slow: h.who === 'salka',
      });
  }
}

function stepShots(run: Run, dt: number): void {
  const night = run.night!;
  night.shots = night.shots.filter((s) => {
    const w = night.wolves.find((o) => o.id === s.wolf);
    if (!w || !isThere(w)) return false;
    const d = distance(s.x, s.y, w.x, w.y);
    const go = 9 * dt;
    if (d > go) {
      s.x += ((w.x - s.x) / d) * go;
      s.y += ((w.y - s.y) / d) * go;
      return true;
    }
    if (s.slow) w.slow = 2;
    if (s.splash) {
      for (const o of night.wolves)
        if (o !== w && isThere(o) && distance(o.x, o.y, w.x, w.y) < 1.3)
          hurt(run, o, s.damage, true);
    }
    fx(night, 'hit', w.x, w.y);
    hurt(run, w, s.damage, true);
    return false;
  });
}

function stepTorches(run: Run, dt: number): void {
  const night = run.night!;
  const max = maxCharges(run);
  if (night.charges < max) {
    night.charge += dt;
    if (night.charge >= chargeTime(run)) {
      night.charge = 0;
      night.charges++;
    }
  }
  for (const t of night.torches) {
    if (t.flight > 0) {
      t.flight -= dt;
      if (t.flight > 0) continue;
      t.flight = 0;
      fx(night, 'fire', t.x, t.y);
      const reach = TORCH.reach + (has(run, 'widefire') ? 0.8 : 0);
      for (const w of night.wolves) {
        if (!isThere(w) || distance(w.x, w.y, t.x, t.y) > reach) continue;
        // Fire breaks what somebody is about to do. That is how the big ones are stopped.
        spoil(w, isBoss(w.kind) ? 1.6 : 1);
        hurt(run, w, TORCH.damage);
      }
      if (has(run, 'sparks'))
        for (const b of run.buildings)
          if (b.kind === 'lantern' && distance(colOf(b.at), rowOf(b.at), t.x, t.y) < 2.3)
            b.glow = Math.max(b.glow, 8);
    } else {
      t.left = Math.max(0, t.left - dt);
      t.ash = Math.max(0, t.ash - dt);
    }
  }
  night.torches = night.torches.filter((t) => t.flight > 0 || t.left > 0 || t.ash > 0);
}

function stepDogs(run: Run, dt: number): void {
  const night = run.night!;
  const fire = fireCell(run.tiles);
  night.dogs.forEach((dog, i) => {
    const home = { x: colOf(fire) + (i ? 0.7 : -0.7), y: rowOf(fire) + 0.2 };
    const walk = (x: number, y: number) => {
      const d = distance(dog.x, dog.y, x, y);
      const go = DOG.speed * dt;
      if (d <= go) {
        dog.x = x;
        dog.y = y;
        return true;
      }
      dog.x += ((x - dog.x) / d) * go;
      dog.y += ((y - dog.y) / d) * go;
      return false;
    };
    if (dog.state === 'go') {
      const w = night.wolves.find((o) => o.id === dog.wolf && isThere(o));
      if (w) {
        dog.tx = w.x;
        dog.ty = w.y;
      }
      if (!walk(dog.tx, dog.ty)) return;
      const catchable = w ?? nearest(run, dog.x, dog.y, 1.4);
      if (has(run, 'bark')) {
        fx(night, 'bark', dog.x, dog.y);
        for (const o of night.wolves)
          if (isThere(o) && distance(o.x, o.y, dog.x, dog.y) < 1.7) hurt(run, o, 5);
      }
      if (catchable && isThere(catchable)) {
        dog.state = 'hold';
        dog.wolf = catchable.id;
        dog.wait = DOG.hold;
        hold(catchable, DOG.hold);
        fx(night, 'bark', dog.x, dog.y);
      } else dog.state = 'back';
    } else if (dog.state === 'hold') {
      dog.wait -= dt;
      const w = night.wolves.find((o) => o.id === dog.wolf);
      if (w && isThere(w)) hurt(run, w, DOG.damage * dt);
      if (dog.wait <= 0 || !w || !isThere(w)) dog.state = 'back';
    } else if (dog.state === 'back') {
      if (walk(home.x, home.y)) {
        dog.state = 'rest';
        dog.wait = dogRest(run);
      }
    } else if (dog.state === 'rest') {
      dog.wait -= dt;
      if (dog.wait <= 0) dog.state = 'home';
    }
  });
}

/** The nearest wolf that can be hit, within `reach` fields. */
export function nearest(run: Run, x: number, y: number, reach: number): Wolf | undefined {
  let best: Wolf | undefined;
  let far = reach;
  for (const w of run.night!.wolves) {
    if (!isThere(w)) continue;
    const d = distance(w.x, w.y, x, y);
    if (d <= far) {
      far = d;
      best = w;
    }
  }
  return best;
}

/** One fixed step of the night. Changes the run in place, true when the sun is up. */
export function stepNight(run: Run, dt: number): boolean {
  const { night } = run;
  if (!night || run.phase !== 'night') return false;
  const random = createRandom(run.rng);
  night.t += dt;
  night.clock += dt;
  night.ticks++;
  night.bell = Math.max(0, night.bell - dt);
  night.haste = Math.max(0, night.haste - dt);
  night.freeLight = Math.max(0, night.freeLight - dt);
  night.repair = Math.max(0, night.repair - dt);
  for (const f of night.fx) f.age += dt;
  if (night.fx[0] && night.fx[0].age > 1.6) night.fx.shift();

  const { waves, gates } = run.plan;
  const calm = night.coming.length === 0 && night.wolves.every((w) => w.state === 'flee');
  const next = waves[night.wave];
  // Nobody has to wait for long when a wave is over early.
  if (next && calm && next.at - night.clock > 3.5) night.clock = next.at - 3.5;
  if (next && night.clock >= next.at) {
    const count = new Map<number, number>();
    for (const u of next.units) {
      const n = count.get(u.gate) ?? 0;
      count.set(u.gate, n + 1);
      night.coming.push({ kind: u.kind, gate: u.gate, wait: n * 0.85 });
    }
    night.wave++;
    const gate = gates[next.units[0]?.gate ?? 0]!;
    const node = gateNode(gate.side, gate.at);
    fx(night, 'wave', nodeX(node), nodeY(node));
  }
  night.coming = night.coming.filter((c) => {
    c.wait -= dt;
    if (c.wait > 0) return true;
    if (c.kind === 'werewolf' && wolfInside(run)) {
      const spot = [
        fireCell(run.tiles) + COLS,
        fireCell(run.tiles) - COLS,
        fireCell(run.tiles) + 1,
        fireCell(run.tiles) - 1,
      ].find((cell) => passable(run, cell));
      if (spot !== undefined) {
        appear(run, c.kind, colOf(spot), rowOf(spot));
        return false;
      }
    }
    const node = gateNode(gates[c.gate]!.side, gates[c.gate]!.at);
    appear(run, c.kind, nodeX(node), nodeY(node));
    return false;
  });

  for (const w of [...night.wolves]) stepWolf(run, w, dt, random);
  night.wolves = night.wolves.filter(
    (w) => w.state !== 'flee' || (w.x > -1.9 && w.x < COLS + 0.9 && w.y > -1.9 && w.y < ROWS + 0.9),
  );
  stepBuildings(run, dt);
  stepShots(run, dt);
  stepTorches(run, dt);
  stepDogs(run, dt);
  run.rng = random.state();

  if (run.houses.every((h) => h.hp <= 0)) {
    night.over += dt;
    if (night.over > 1.2) run.phase = 'lost';
    return false;
  }
  const done = night.wave >= waves.length && night.coming.length === 0;
  const dawn = night.clock >= dawnAt(run);
  if (dawn)
    for (const w of night.wolves) {
      w.state = 'flee';
      w.under = false;
    }
  if (done && night.wolves.every((w) => w.state === 'flee')) {
    night.over += dt;
    return night.over > 1.6;
  }
  night.over = 0;
  return false;
}

// What people do at night

export type NightAction =
  | { type: 'lantern'; at: number }
  | { type: 'torch'; x: number; y: number }
  | { type: 'dog'; x: number; y: number }
  | { type: 'bell' }
  | { type: 'repair'; at: number };

/** Changes the run in place. False when it is not possible right now. */
export function nightAct(run: Run, action: NightAction): boolean {
  const { night } = run;
  if (!night || run.phase !== 'night') return false;
  switch (action.type) {
    case 'lantern': {
      const b = buildingAt(run, action.at);
      if (b?.kind !== 'lantern' || b.wait > 0) return false;
      if (!b.on && run.oil <= 0) return false;
      b.on = !b.on;
      const x = colOf(b.at);
      const y = rowOf(b.at);
      if (b.on) {
        // Lanterns remember in `uses` when they may flash again.
        if (has(run, 'moths') && night.t >= b.uses) {
          b.uses = Math.floor(night.t) + 6;
          for (const w of night.wolves)
            if (isThere(w) && distance(w.x, w.y, x, y) <= lanternRadius(run, b.level) + 0.4)
              hurt(run, w, 4);
        }
      } else if (has(run, 'afterglow')) b.glow = Math.max(b.glow, 4);
      return true;
    }
    case 'torch': {
      const { x, y } = action;
      if (night.charges <= 0 || !(x >= -1.4 && y >= -1.4 && x <= COLS + 0.4 && y <= ROWS + 0.4))
        return false;
      night.charges--;
      run.stats.torches++;
      night.torches.push({
        x,
        y,
        flight: TORCH.flight,
        left: TORCH.burns + (has(run, 'longburn') ? 5 : 0),
        ash: has(run, 'ashes') ? 9 : 0,
      });
      return true;
    }
    case 'dog': {
      const dog =
        night.dogs.find((d) => d.state === 'home') ?? night.dogs.find((d) => d.state === 'back');
      if (!dog || dog.state === 'back') return false;
      const { x, y } = action;
      if (!(x >= -1.4 && y >= -1.4 && x <= COLS + 0.4 && y <= ROWS + 0.4)) return false;
      dog.state = 'go';
      dog.tx = x;
      dog.ty = y;
      dog.wolf = nearest(run, x, y, 1.5)?.id ?? 0;
      return true;
    }
    case 'bell': {
      if (night.bell > 0) return false;
      night.bell = bellTime(run);
      night.haste = BELL.haste;
      const fire = fireCell(run.tiles);
      fx(night, 'bell', colOf(fire), rowOf(fire));
      for (const w of night.wolves) {
        if (!isThere(w)) continue;
        hold(w, BELL.freeze);
        hurt(run, w, BELL.damage + (has(run, 'bigbell') ? 5 : 0));
      }
      if (has(run, 'wakeup')) night.freeLight = 7;
      if (has(run, 'tremor'))
        for (const b of run.buildings) if (b.kind === 'trap') b.uses = TRAP.uses[b.level - 1]!;
      if (has(run, 'relay')) {
        night.charges = Math.min(maxCharges(run), night.charges + 1);
        for (const d of night.dogs) if (d.state === 'rest') d.state = 'home';
      }
      return true;
    }
    case 'repair': {
      if (night.repair > 0) return false;
      const b = buildingAt(run, action.at);
      const house = houseAt(run, action.at);
      if (b?.kind === 'trap') {
        if (b.uses > 0) return false;
        b.uses = TRAP.uses[b.level - 1]!;
        b.wait = 0;
      } else if (house && house.hp > 0 && house.hp < house.max && run.wood >= REPAIR.wood) {
        house.hp = Math.min(house.max, house.hp + REPAIR.house);
        run.wood -= REPAIR.wood;
      } else if (
        b &&
        isSolid(b) &&
        run.wood >= REPAIR.wood &&
        b.hp < BUILDINGS[b.kind].hp[b.level - 1]!
      ) {
        b.hp = Math.min(BUILDINGS[b.kind].hp[b.level - 1]!, b.hp + REPAIR.building);
        run.wood -= REPAIR.wood;
      } else return false;
      night.repair = REPAIR.wait;
      fx(night, 'repair', colOf(action.at), rowOf(action.at));
      return true;
    }
  }
}
