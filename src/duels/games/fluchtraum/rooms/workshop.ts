import { pick, randomInt, shuffled } from '../../../kit/random';
import { code, type DateClue, type ObjectId, OBJECTS, type Statement, switches } from '../exhibits';
import type { RoomDef } from './types';
import { arrangements, singleOut } from './unique';

/** Without the objects whose name has an umlaut or is too long for a sentence. */
export const ACROSTICS: ObjectId[] = [
  'clock',
  'moon',
  'star',
  'fish',
  'anchor',
  'crown',
  'lamp',
  'bird',
  'candle',
  'tree',
  'heart',
];
const GEARS = ['A', 'B', 'C', 'D', 'E', 'F'];
const TEETH = [6, 8, 10, 12, 14, 16, 20];

type Placed = readonly { id: string; teeth: number }[];

export function gearHolds(clue: Statement, gears: Placed): boolean {
  const at = (axle: number) => gears[axle - 1]!.teeth;
  switch (clue.say) {
    case 'more':
      return at(clue.a) === at(clue.b) + clue.n;
    case 'double':
      return at(clue.a) === at(clue.b) * 2;
    case 'biggest':
      return gears.every((gear) => gear.teeth <= at(clue.a));
    case 'smallest':
      return gears.every((gear) => gear.teeth >= at(clue.a));
    case 'notTeeth':
      return at(clue.a) !== clue.n;
    default:
      throw new Error(`Not about gears: ${clue.say}`);
  }
}

function gearStatements(random: () => number, all: Placed) {
  const candidates = arrangements(all, 4);
  for (;;) {
    const truth = pick(random, candidates);
    const pool: Statement[] = [];
    for (let a = 1; a <= 4; a++) {
      pool.push({ say: 'biggest', a }, { say: 'smallest', a });
      for (const { teeth } of all) pool.push({ say: 'notTeeth', a, n: teeth });
      for (let b = 1; b <= 4; b++) {
        if (a === b) continue;
        pool.push({ say: 'double', a, b });
        const n = truth[a - 1]!.teeth - truth[b - 1]!.teeth;
        if (n > 0) pool.push({ say: 'more', a, b, n });
      }
    }
    const clues = singleOut(
      random,
      candidates,
      pool.filter((clue) => gearHolds(clue, truth)),
      gearHolds,
    );
    if (clues && clues.length >= 3 && clues.length <= 5) return { truth, clues };
  }
}

export function dayOf(
  clue: DateClue,
  { first, full, fresh }: { first: number; full: number; fresh: number },
): number {
  if (clue.say === 'nth') return 1 + ((clue.weekday - first + 7) % 7) + (clue.nth - 1) * 7;
  return clue.say === 'afterFull' ? full + clue.n : fresh - clue.n;
}

const two = (n: number) => [...String(n).padStart(2, '0')];

const workshop: RoomDef = {
  puzzles: [
    { id: 'register', lock: code(4), needs: [] },
    {
      id: 'gears',
      lock: { kind: 'sequence', slots: 4, options: GEARS, unique: true },
      needs: ['register'],
    },
    // The options are the five bells of this game, see `build`.
    { id: 'bells', lock: { kind: 'sequence', slots: 5, options: OBJECTS }, needs: ['gears'] },
    {
      id: 'cabinet',
      lock: { kind: 'sequence', slots: 3, options: OBJECTS, unique: true },
      needs: ['bells'],
    },
    { id: 'desk', lock: code(4), needs: ['cabinet'] },
    { id: 'panel', lock: switches(9), needs: ['desk'] },
    { id: 'tower', lock: code(6), needs: ['panel'] },
  ],
  things: [
    { id: 'slips', side: 'a' },
    { id: 'register', side: 'a', lock: 'register' },
    { id: 'cabinet', side: 'a', lock: 'cabinet' },
    { id: 'tower', side: 'a', lock: 'tower' },
    { id: 'gearPlan', side: 'a', after: 'register' },
    { id: 'roll', side: 'a', after: 'gears' },
    { id: 'calendar', side: 'a', after: 'cabinet' },
    { id: 'mirror', side: 'a', after: 'desk' },
    { id: 'clocks', side: 'b' },
    { id: 'gears', side: 'b', lock: 'gears' },
    { id: 'bells', side: 'b', lock: 'bells' },
    { id: 'desk', side: 'b', lock: 'desk' },
    { id: 'panel', side: 'b', lock: 'panel' },
    { id: 'letters', side: 'b', after: 'bells' },
  ],

  build: (random) => {
    const names = shuffled(random, OBJECTS).slice(0, 5);
    const offsets = shuffled(random, [5, 10, 15, 20, 25, 35, 40, 50]);
    const slips = names.map((object, i) => ({
      object,
      fast: offsets[i]! * (random() < 0.5 ? 1 : -1),
    }));
    const chosen = randomInt(random, 5);
    const shown = (time: number) => (time + 720) % 720;
    // No two clocks agree, and none of them shows the solution.
    let right: number;
    let times: number[];
    do {
      times = names.map(() => randomInt(random, 144) * 5);
      right = shown(times[chosen]! - slips[chosen]!.fast);
    } while (new Set([...times, right]).size < 6);
    const clocks = names.map((object, i) => ({
      object,
      hour: Math.floor(times[i]! / 60) || 12,
      minute: times[i]! % 60,
    }));
    const teeth = shuffled(random, TEETH);
    const gears = GEARS.map((id, i) => ({ id, teeth: teeth[i]! }));
    const { truth, clues } = gearStatements(random, gears);

    const sizes = shuffled(random, [1, 2, 3, 4, 5]);
    const bells = shuffled(random, OBJECTS)
      .slice(0, 5)
      .map((object, i) => ({ object, size: sizes[i]! }));
    let notes: number[];
    do notes = Array.from({ length: 5 }, () => randomInt(random, 5));
    while (new Set(notes).size < 4);

    const letters = shuffled(random, ACROSTICS).slice(0, 3);

    const first = randomInt(random, 7);
    const full = 10 + randomInt(random, 6);
    const calendar = { days: 30, first, full, fresh: full + 14 };
    const dates: DateClue[] = shuffled(random, [
      { say: 'nth', nth: 2 + randomInt(random, 2), weekday: randomInt(random, 7) } as const,
      random() < 0.5
        ? ({ say: 'afterFull', n: 2 + randomInt(random, 6) } as const)
        : ({ say: 'beforeNew', n: 2 + randomInt(random, 6) } as const),
    ]);

    let lights: boolean[];
    const mirrored = (on: readonly boolean[]) => on.map((_, i) => on[i + 2 - 2 * (i % 3)]!);
    do lights = Array.from({ length: 9 }, () => random() < 0.5);
    while (
      lights.filter(Boolean).length < 4 ||
      lights.filter(Boolean).length > 5 ||
      mirrored(lights).filter((on, i) => on !== lights[i]).length < 4
    );

    const digits = shuffled(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const seals = Object.fromEntries(
      ['register', 'gears', 'bells', 'cabinet', 'desk', 'panel'].map((id, i) => [id, digits[i]!]),
    );
    const order = shuffled(random, Object.keys(seals));

    return {
      answers: {
        register: [...two(Math.floor(right / 60) || 12), ...two(right % 60)],
        gears: truth.map((gear) => gear.id),
        bells: notes.map((row) => bells.find((bell) => bell.size === row + 1)!.object),
        cabinet: letters,
        desk: dates.flatMap((clue) => two(dayOf(clue, calendar))),
        panel: mirrored(lights).map((on) => (on ? 'on' : 'off')),
        tower: order.map((id) => String(seals[id])),
      },
      exhibits: {
        slips: { type: 'slips', card: names[chosen]!, items: shuffled(random, slips) },
        clocks: { type: 'clocks', items: clocks },
        gearPlan: { type: 'statements', items: clues },
        gears: { type: 'gears', items: gears },
        // Row 0 is the highest note, so the smallest bell.
        roll: { type: 'roll', rows: 5, notes },
        bells: { type: 'bells', items: bells },
        letters: { type: 'acrostics', items: letters },
        calendar: { type: 'calendar', ...calendar },
        desk: { type: 'dates', items: dates },
        mirror: { type: 'lights', on: lights },
        tower: { type: 'places', items: order },
      },
      seals,
    };
  },
};

export default workshop;
