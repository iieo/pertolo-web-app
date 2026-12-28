import { createRandom, pick, randomInt, type SavableRandom, shuffled } from '../../kit/random';
import {
  BOSSES,
  type BuildingKind,
  BUILDINGS,
  BASE_KINDS,
  CELLS,
  COLS,
  EVENTS,
  type EventId,
  type ExtraKind,
  type FindId,
  GENTLE,
  HELPER_HP,
  type HelperId,
  HOUSE_HP,
  LAST_NIGHT,
  MORNING_OIL,
  MORNING_WOOD,
  NIGHTS,
  openedBy,
  PLACES,
  ROWS,
  SIDES,
  START_OIL,
  START_WOOD,
  STEP_RULES,
  WAVE_PAUSE,
  WOLF_KINDS,
  type WolfKind,
  WOLVES,
} from './data';
import {
  buildingAt,
  cellDistance,
  colOf,
  drawMap,
  fireCell,
  houseAt,
  isFree,
  newBuilding,
  rowOf,
} from './field';
import { isBoss, startNight, stepNight } from './night';
import type { Building, Feature, Gate, Hunt, Omen, Plan, Run, Suspect } from './types';

export type { Run } from './types';

const NO_OMEN: Omen = {
  oil: 1,
  torches: 0,
  dogs: 0,
  fast: false,
  asleep: false,
  noFire: false,
};

// A new game

/** Where the first game asks for a lantern and a tower. */
export const LESSON_CELLS: Partial<Record<number, BuildingKind>> = { 17: 'lantern', 22: 'tower' };

export interface Start {
  seed: number;
  endless?: boolean;
  step?: number;
  /** Nights survived in all games before. */
  nights?: number;
  extras?: readonly ExtraKind[];
  helper?: HelperId;
  first?: boolean;
}

export function startRun({
  seed,
  endless = false,
  step = 1,
  nights = 0,
  extras = [],
  helper = 'jette',
  first = false,
}: Start): Run {
  const random = createRandom(seed);
  const place = first ? 'clearing' : pick(random, PLACES);
  let tiles = drawMap(place, random, first);
  if (first) tiles = [...tiles].map((t, at) => (at in LESSON_CELLS ? '.' : t)).join('');
  const max = HOUSE_HP - (step >= STEP_RULES.weakHouses ? 3 : 0) - (place === 'hamlet' ? 2 : 0);
  const run: Run = {
    seed,
    rng: 0,
    endless,
    step,
    lesson: first ? 1 : 0,
    place,
    tiles,
    extras: extras.slice(0, 2),
    nights,
    day: 1,
    phase: 'build',
    wood: START_WOOD,
    oil: START_OIL,
    houses: [...tiles].flatMap((t, at) => (t === 'H' ? [{ at, hp: max, max }] : [])),
    buildings: [],
    helpers: [],
    finds: [],
    offerFinds: [],
    offerHelpers: [],
    event: null,
    usedEvents: [],
    omen: { ...NO_OMEN },
    owed: null,
    plan: { gates: [], waves: [] },
    met: [],
    hunt: newHunt(random),
    night: null,
    stats: { scared: 0, bosses: 0, torches: 0, quiet: 0, points: 0 },
  };
  welcome(run, helper);
  run.plan = first ? firstPlan() : planNight(run, random);
  run.rng = random.state();
  return run;
}

/** A helper takes the free field nearest to the fire, if possible not behind a roof, but always in its light. */
function welcome(run: Run, who: HelperId): void {
  const fire = fireCell(run.tiles);
  // The board is turned in landscape, so the house in front may be below or to the right.
  const far = (c: number) =>
    cellDistance(c, fire) + (houseAt(run, c + COLS) || houseAt(run, c + 1) ? 0.45 : 0);
  const at = Array.from({ length: CELLS }, (_, c) => c)
    .filter((c) => isFree(run, c))
    .sort((a, b) => far(a) - far(b) || b - a)[0];
  if (at !== undefined) run.helpers.push({ who, at, hp: HELPER_HP, wait: 0, calm: 0 });
}

// The night that comes

function firstPlan(): Plan {
  return {
    gates: [{ side: 'n', at: 2 }],
    waves: [
      { at: 3, units: [{ kind: 'grey', gate: 0 }] },
      { at: 20, units: Array.from({ length: 2 }, () => ({ kind: 'grey' as const, gate: 0 })) },
    ],
  };
}

export const bossOf = (day: number) =>
  day % 7 === 3 ? BOSSES[0]! : day % 7 === 5 ? BOSSES[1]! : day % 7 === 0 ? BOSSES[2]! : null;

function budgetOf(run: Run): number {
  const known = NIGHTS[Math.min(run.day, NIGHTS.length) - 1]!.budget;
  let budget = run.day > 7 ? 50 * 1.14 ** (run.day - 7) * (bossOf(run.day) ? 0.8 : 1) : known;
  if (run.finds.includes('tracks')) budget *= 0.88;
  budget *= GENTLE[run.step]?.budget ?? 1;
  return budget;
}

export function planNight(run: Run, random: SavableRandom): Plan {
  const shape = NIGHTS[Math.min(run.day, NIGHTS.length) - 1]!;
  const sides = Math.min(
    4,
    shape.sides + (run.step >= STEP_RULES.moreSides && run.day > 1 ? 1 : 0),
  );
  const gates: Gate[] = shuffled(random, SIDES)
    .slice(0, sides)
    .map((side) => {
      const long = side === 'n' || side === 's' ? COLS : ROWS;
      return { side, at: 1 + randomInt(random, long - 2) };
    });
  const waves: Plan['waves'] = Array.from({ length: shape.waves }, (_, i) => ({
    at: 3 + i * WAVE_PAUSE,
    units: [],
  }));

  // Two to four kinds share a night, new faces first, so every game meets them in another order.
  const allowed = WOLF_KINDS.filter((k) => !isBoss(k) && WOLVES[k].from <= run.day);
  const fresh = shuffled(
    random,
    allowed.filter((k) => !run.met.includes(k) && k !== 'grey'),
  );
  const old = shuffled(
    random,
    allowed.filter((k) => run.met.includes(k) || k === 'grey'),
  );
  const amount = Math.min(1 + Math.ceil(run.day / 2), 4);
  const kinds = [...fresh.slice(0, run.day === 1 ? 0 : 2), ...old].slice(0, amount);
  let left = budgetOf(run);
  for (let tries = 0; left > 0.9 && tries < 200; tries++) {
    const kind = pick(random, kinds);
    const spec = WOLVES[kind];
    const cost = spec.price * spec.group;
    if (cost > left + 1) {
      if (kinds.every((k) => WOLVES[k].price * WOLVES[k].group > left + 1)) break;
      continue;
    }
    if (
      kind === 'howler' &&
      waves.some((w) => w.units.filter((u) => u.kind === 'howler').length > 1)
    )
      continue;
    left -= cost;
    // Later waves are bigger.
    const wave = Math.floor(Math.sqrt(random()) * shape.waves);
    const gate = randomInt(random, gates.length);
    for (let i = 0; i < spec.group; i++) waves[wave]!.units.push({ kind, gate });
  }
  const boss = bossOf(run.day);
  if (boss) waves.at(-1)!.units.unshift({ kind: boss, gate: randomInt(random, gates.length) });
  return {
    gates,
    waves: waves.map((w) => (w.units.length ? w : { ...w, units: [{ kind: 'grey', gate: 0 }] })),
  };
}

// The hunt for the werewolf

export const FEATURES: readonly Feature[] = ['hat', 'glasses', 'beard', 'fair', 'warm'];
export const SUSPECT_NAMES = 24;

/** Six people, four clues. Every clue clears somebody, after the last one only the wolf is left. */
export function newHunt(random: SavableRandom): Hunt {
  const clues = shuffled(random, FEATURES).slice(0, 4);
  const names = shuffled(
    random,
    Array.from({ length: SUSPECT_NAMES }, (_, i) => i),
  );
  const make = (i: number): Suspect => ({
    name: names[i]!,
    hat: random() < 0.5,
    glasses: random() < 0.5,
    beard: random() < 0.5,
    fair: random() < 0.5,
    warm: random() < 0.5,
    look: randomInt(random, 1000),
  });
  const wolf = make(0);
  // Who is cleared by which clue: two, one, one, one.
  const people = [0, 0, 1, 2, 3].map((by, i) => {
    const s = make(i + 1);
    clues.forEach((f, k) => {
      if (k < by) s[f] = wolf[f];
      else if (k === by) s[f] = !wolf[f];
    });
    return s;
  });
  const order = shuffled(random, [wolf, ...people]);
  return {
    suspects: order,
    wolf: order.indexOf(wolf),
    clues,
    found: 0,
    accused: null,
    accusedOn: 0,
  };
}

/** Who still fits all clues found so far. */
export function fitting(hunt: Hunt): number[] {
  const wolf = hunt.suspects[hunt.wolf]!;
  return hunt.suspects.flatMap((s, i) =>
    hunt.clues.slice(0, hunt.found).every((f) => s[f] === wolf[f]) ? [i] : [],
  );
}

/** The clue reader needs the sign of the wolf, never who he is. */
export const signs = (hunt: Hunt) =>
  hunt.clues
    .slice(0, hunt.found)
    .map((feature) => ({ feature, yes: hunt.suspects[hunt.wolf]![feature] }));

export const canAccuse = (run: Run) =>
  run.phase === 'build' && run.hunt.accused === null && run.hunt.found > 0;

// Day

export const kindsOf = (run: Run): BuildingKind[] => [...BASE_KINDS, ...run.extras];

export function costOf(run: Pick<Run, 'finds'>, kind: BuildingKind, level = 1): number {
  const cut = (kind === 'trap' || kind === 'thorns') && run.finds.includes('scrap') ? 1 : 0;
  return Math.max(1, BUILDINGS[kind].cost[level - 1]! - cut);
}

/** What comes back when it is taken down: all of today, half of the rest. */
export const refundOf = (b: Building) => b.fresh + Math.floor((b.paid - b.fresh) / 2);

export type DayAction =
  | { type: 'find'; id: FindId }
  | { type: 'helper'; who: HelperId }
  | { type: 'choose'; option: 0 | 1 }
  | { type: 'go' }
  | { type: 'build'; kind: BuildingKind; at: number }
  | { type: 'improve'; at: number }
  | { type: 'remove'; at: number }
  | { type: 'mend'; at: number }
  | { type: 'move'; who: HelperId; at: number }
  | { type: 'accuse'; suspect: number }
  | { type: 'lesson'; to: number }
  | { type: 'night' };

export const mendCost = (missing: number) => Math.ceil(missing / 4);

/** Everything that happens by day. Returns null when it is not allowed, never changes its input. */
export function act(old: Run, action: DayAction): Run | null {
  const run = structuredClone(old);
  const random = createRandom(run.rng);
  if (!perform(run, action, random)) return null;
  // The night has moved the generator on by itself.
  if (action.type !== 'night') run.rng = random.state();
  return run;
}

function perform(run: Run, action: DayAction, random: SavableRandom): boolean {
  if (action.type === 'lesson') {
    run.lesson = action.to;
    return true;
  }
  if (action.type === 'find') {
    if (run.phase !== 'find' || !run.offerFinds.includes(action.id)) return false;
    gain(run, action.id);
    run.offerFinds = [];
    run.phase = run.offerHelpers.length > 0 ? 'helper' : run.event ? 'event' : 'build';
    return true;
  }
  if (action.type === 'helper') {
    if (run.phase !== 'helper' || !run.offerHelpers.includes(action.who)) return false;
    welcome(run, action.who);
    run.offerHelpers = [];
    run.phase = run.event ? 'event' : 'build';
    return true;
  }
  if (action.type === 'choose') {
    if (run.phase !== 'event' || !run.event || run.event.chosen >= 0) return false;
    if (!canChoose(run, run.event.id, action.option)) return false;
    decide(run, action.option, random);
    run.event.chosen = action.option;
    return true;
  }
  if (action.type === 'go') {
    if (run.phase !== 'event' || !run.event || run.event.chosen < 0) return false;
    run.event = null;
    run.phase = 'build';
    return true;
  }
  if (run.phase !== 'build') return false;
  switch (action.type) {
    case 'build': {
      const cost = costOf(run, action.kind);
      if (!kindsOf(run).includes(action.kind) || !isFree(run, action.at) || run.wood < cost)
        return false;
      run.wood -= cost;
      run.buildings.push({ ...newBuilding(action.kind, action.at), paid: cost, fresh: cost });
      if (run.lesson === 1 && action.kind === 'lantern') run.lesson = 2;
      else if (run.lesson === 2 && action.kind === 'tower') run.lesson = 3;
      return true;
    }
    case 'improve': {
      const b = buildingAt(run, action.at);
      if (!b || b.level >= 3) return false;
      const cost = costOf(run, b.kind, b.level + 1);
      if (run.wood < cost) return false;
      run.wood -= cost;
      b.paid += cost;
      b.fresh += cost;
      improve(b);
      return true;
    }
    case 'remove': {
      const b = buildingAt(run, action.at);
      if (!b) return false;
      run.wood += refundOf(b);
      run.buildings.splice(run.buildings.indexOf(b), 1);
      return true;
    }
    case 'mend': {
      const house = run.houses.find((h) => h.at === action.at);
      if (!house || house.hp >= house.max) return false;
      const cost = mendCost(house.max - house.hp);
      if (run.wood < cost) return false;
      run.wood -= cost;
      house.hp = house.max;
      return true;
    }
    case 'move': {
      const h = run.helpers.find((x) => x.who === action.who);
      if (!h || !isFree(run, action.at)) return false;
      h.at = action.at;
      return true;
    }
    case 'accuse': {
      if (!canAccuse(run) || !run.hunt.suspects[action.suspect]) return false;
      run.hunt.accused = action.suspect;
      run.hunt.accusedOn = run.day;
      return true;
    }
    case 'night':
      startNight(run);
      if (run.lesson > 0) run.lesson = run.day === 1 ? 4 : 7;
      return true;
  }
}

function improve(b: Building): void {
  const before = BUILDINGS[b.kind].hp[b.level - 1]!;
  b.level++;
  b.hp += BUILDINGS[b.kind].hp[b.level - 1]! - before;
}

/** Things that work once, the rest is looked up when it is needed. */
function gain(run: Run, id: FindId): void {
  run.finds.push(id);
  if (id === 'whaleoil') run.oil += 22;
  if (id === 'timber') run.wood += 13;
  if (id === 'shutters')
    for (const h of run.houses) {
      h.max += 6;
      if (h.hp > 0) h.hp += 6;
    }
}

// Morning

/** One fixed step of the night, with everything the morning brings. Changes the run in place. */
export function step(run: Run, dt: number): void {
  if (!stepNight(run, dt)) return;
  const night = run.night!;
  const random = createRandom(run.rng);
  run.night = null;
  // The second night still has something to teach.
  run.lesson = run.lesson > 0 && run.day === 1 ? 7 : 0;
  for (const wave of run.plan.waves)
    for (const u of wave.units) if (!run.met.includes(u.kind)) run.met.push(u.kind);
  if (night.houseLoss === 0) {
    run.stats.quiet++;
    if (run.finds.includes('markings')) run.wood += 6;
  }
  run.stats.points += pointsFor(run);
  if (run.day >= LAST_NIGHT && !run.endless) {
    run.phase = 'won';
    run.rng = random.state();
    return;
  }
  run.day++;
  run.omen = { ...NO_OMEN };
  const gentle = GENTLE[run.step];
  run.wood += MORNING_WOOD + (run.finds.includes('saw') ? 3 : 0) + (gentle?.wood ?? 0);
  run.oil +=
    MORNING_OIL +
    (run.finds.includes('oilmill') ? 5 : 0) -
    (run.step >= STEP_RULES.lessOil ? 2 : 0);
  run.oil = Math.round(run.oil);
  if (run.owed && run.owed.day <= run.day) {
    run.wood += run.owed.wood;
    run.owed = null;
  }
  const help =
    (gentle?.heal ?? 0) +
    (run.finds.includes('carpenter') ? 4 : 0) +
    (run.helpers.some((h) => h.who === 'ilse') ? 2 : 0);
  for (const h of run.houses) if (h.hp > 0) h.hp = Math.min(h.max, h.hp + help);
  for (const h of run.helpers) h.hp = HELPER_HP;
  for (const b of run.buildings) {
    b.hp = Math.min(BUILDINGS[b.kind].hp[b.level - 1]!, b.hp + 6);
    b.fresh = 0;
  }

  if (run.day % 7 === 1) run.hunt = newHunt(random);
  else if (run.day % 7 >= 4 || run.day % 7 === 0) run.hunt.found = Math.min(4, run.hunt.found + 1);

  const opened = openedBy(run.nights + run.day - 1);
  run.offerFinds = shuffled(random, findsLeft(run)).slice(0, 3);
  if (bossOf(run.day - 1))
    run.offerHelpers = shuffled(
      random,
      opened.helpers.filter((who) => run.helpers.every((h) => h.who !== who)),
    ).slice(0, 2);
  const events = EVENTS.filter((e) => !run.usedEvents.includes(e) && fits(run, e));
  if (events.length < 4) run.usedEvents = [];
  if (events.length > 0) {
    const id = pick(random, events);
    run.event = { id, chosen: -1, lucky: random() < 0.55 };
    run.usedEvents.push(id);
  }
  run.plan = planNight(run, random);
  run.phase =
    run.offerFinds.length > 0
      ? 'find'
      : run.offerHelpers.length > 0
        ? 'helper'
        : run.event
          ? 'event'
          : 'build';
  run.rng = random.state();
}

function pointsFor(run: Run): number {
  const homes = run.houses.reduce((sum, h) => sum + h.hp, 0);
  return Math.round((60 + run.day * 20 + homes) * (1 + (run.step - 1) * 0.25));
}
/** Everything survived so far, plus what the wolves lost in a night that went wrong. */
export const pointsOf = (run: Run) => run.stats.points + run.stats.scared * 2;
/** The night in which the werewolf of this week comes. */
export const huntNight = (run: Run) => Math.ceil(run.day / 7) * 7;
export const nightsOf = (run: Run) => (run.phase === 'won' ? run.day : run.day - 1);

// Events

function fits(run: Run, id: EventId): boolean {
  if (id === 'stranger') return freeHelpers(run).length > 0;
  if (id === 'smith') return run.buildings.some((b) => b.level < 3);
  if (id === 'storm') return run.buildings.some((b) => b.kind === 'fence');
  if (id === 'sleepless') return run.helpers.length > 0;
  if (id === 'ravens') return run.day > 2;
  if (id === 'well') return findsLeft(run).length > 0;
  // The wood comes back in two days, so these have to exist.
  if (id === 'neighbour') return run.endless || run.day + 2 <= LAST_NIGHT;
  return true;
}

/** These only pay in a morning, and after the last night none follows. */
const MORNING_FINDS: readonly FindId[] = ['oilmill', 'saw', 'carpenter', 'markings'];
const findsLeft = (run: Run) =>
  openedBy(run.nights + run.day - 1).finds.filter(
    (f) =>
      !run.finds.includes(f) && (run.endless || run.day < LAST_NIGHT || !MORNING_FINDS.includes(f)),
  );

const freeHelpers = (run: Run) =>
  openedBy(run.nights + run.day - 1).helpers.filter((who) =>
    run.helpers.every((h) => h.who !== who),
  );

/** What the first option takes. The second one is always free. */
export const PRICES: Partial<Record<EventId, { wood?: number; oil?: number }>> = {
  pedlar: { wood: 6 },
  charcoal: { oil: 6 },
  wounded: { oil: 4 },
  feast: { oil: 5 },
  well: { oil: 5 },
  eclipse: { wood: 5 },
  neighbour: { wood: 7 },
  sleepless: { wood: 4 },
};

export function canChoose(run: Run, id: EventId, option: 0 | 1): boolean {
  if (option === 1) return true;
  const price = PRICES[id];
  return run.wood >= (price?.wood ?? 0) && run.oil >= (price?.oil ?? 0);
}

function decide(run: Run, option: 0 | 1, random: SavableRandom): void {
  const { id, lucky } = run.event!;
  const { omen } = run;
  if (option === 0) {
    run.wood -= PRICES[id]?.wood ?? 0;
    run.oil -= PRICES[id]?.oil ?? 0;
  }
  const yes = option === 0;
  switch (id) {
    case 'pedlar':
      if (yes) run.oil += 13;
      break;
    case 'charcoal':
      if (yes) run.wood += 9;
      break;
    case 'storm':
      if (yes) {
        for (const b of run.buildings) if (b.kind === 'fence') b.hp = Math.ceil(b.hp / 2);
      } else omen.oil = 1.5;
      break;
    case 'wounded':
      if (yes) omen.dogs = 1;
      break;
    case 'stranger':
      if (!yes) break;
      if (lucky) welcome(run, pick(random, freeHelpers(run)));
      else run.oil = Math.max(0, run.oil - 7);
      break;
    case 'children':
      if (yes) omen.torches = 2;
      else for (const h of run.houses) if (h.hp > 0) h.hp = Math.min(h.max, h.hp + 3);
      break;
    case 'feast':
      if (yes) omen.fast = true;
      else run.wood += 4;
      break;
    case 'well':
      if (!yes) break;
      {
        const rest = findsLeft(run);
        if (rest.length > 0) gain(run, pick(random, rest));
      }
      break;
    case 'oldtree':
      if (yes) {
        run.wood += 10;
        const wave = run.plan.waves[Math.max(0, run.plan.waves.length - 2)]!;
        for (let i = 0; i < 4; i++) wave.units.push({ kind: 'pack', gate: 0 });
      }
      break;
    case 'trail':
      if (yes) {
        omen.dogs = -1;
        for (const wave of run.plan.waves)
          wave.units = wave.units.filter((u, i) => isBoss(u.kind) || i % 4 !== 3);
      }
      break;
    case 'smith':
      if (yes) {
        const some = run.buildings.filter((b) => b.level < 3);
        if (some.length > 0) {
          const b = pick(random, some);
          improve(b);
          if (run.event) run.event.at = b.at;
        }
      } else run.wood += 4;
      break;
    case 'beekeeper':
      if (yes) omen.oil = 0.5;
      else run.oil += 6;
      break;
    case 'ravens':
      if (yes) for (const wave of run.plan.waves) for (const u of wave.units) u.gate = 0;
      if (yes) run.plan.gates = run.plan.gates.slice(0, 1);
      break;
    case 'eclipse':
      if (!yes) omen.noFire = true;
      break;
    case 'neighbour':
      if (yes) run.owed = { day: run.day + 2, wood: 15 };
      break;
    case 'sleepless':
      if (!yes) omen.asleep = true;
      break;
  }
}

/** Wolves of the coming night by gate, for the preview. */
export function preview(run: Run): { kinds: WolfKind[]; gates: { gate: Gate; count: number }[] } {
  const units = run.plan.waves.flatMap((w) => w.units);
  return {
    kinds: WOLF_KINDS.filter((k) => units.some((u) => u.kind === k)),
    gates: run.plan.gates.map((gate, i) => ({
      gate,
      count: units.filter((u) => u.gate === i && u.kind !== 'werewolf').length,
    })),
  };
}

export const placeName = (cell: number) =>
  `${String.fromCharCode(65 + colOf(cell))}${rowOf(cell) + 1}`;
