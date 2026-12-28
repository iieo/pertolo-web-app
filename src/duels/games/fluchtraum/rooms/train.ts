import { pick, randomInt, shuffled } from '../../../kit/random';
import {
  type CaseClue,
  code,
  type Color,
  COLORS,
  type Exhibit,
  type ObjectId,
  OBJECTS,
  SEGMENTS,
  type Statement,
  type TrainRow,
  TURNS,
} from '../exhibits';
import type { RoomDef } from './types';
import { arrangements, singleOut } from './unique';

/** Objects with an easy rhyme in both languages that fits no other object. */
export const RHYMES: ObjectId[] = [
  'clock',
  'moon',
  'star',
  'fish',
  'crown',
  'lamp',
  'candle',
  'anchor',
  'heart',
];
const CASES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const CASE_COLORS: Color[] = ['red', 'blue', 'yellow', 'green'];

type Trip = Omit<Extract<Exhibit, { type: 'trip' }>, 'type'>;
export const fits = (row: TrainRow, trip: Trip) =>
  row.from === trip.from &&
  row.to === trip.to &&
  row.leaves >= trip.after &&
  row.arrives <= trip.before;

function timetable(random: () => number): { rows: TrainRow[]; trip: Trip; no: string } {
  for (;;) {
    const stations = shuffled(random, OBJECTS).slice(0, 4);
    const numbers = new Set<string>();
    while (numbers.size < 10) numbers.add(String(1000 + randomInt(random, 9000)));
    const [from, to] = stations as [ObjectId, ObjectId];
    // Half of the trains run between the right stations, only the times tell them apart.
    const rows = [...numbers].map((no, i): TrainRow => {
      const [a, b] = i < 5 ? [from, to] : (shuffled(random, stations) as [ObjectId, ObjectId]);
      const leaves = (72 + randomInt(random, 140)) * 5;
      return { no, from: a, to: b, leaves, arrives: leaves + (6 + randomInt(random, 30)) * 5 };
    });
    const target = rows[0]!;
    const trip: Trip = {
      from,
      to,
      after: Math.floor((target.leaves - randomInt(random, 40)) / 30) * 30,
      before: Math.ceil((target.arrives + randomInt(random, 40)) / 30) * 30,
    };
    // Without any one of the four lines on the ticket another train would fit too.
    const loose: Trip[] = [
      { ...trip, after: 0 },
      { ...trip, before: Infinity },
    ];
    const fitting = (t: Trip) => rows.filter((r) => fits(r, t)).length;
    const inTime = rows.filter((r) => r.leaves >= trip.after && r.arrives <= trip.before);
    if (
      fitting(trip) === 1 &&
      loose.every((t) => fitting(t) > 1) &&
      inTime.some((r) => r.from !== from && r.to === to) &&
      inTime.some((r) => r.from === from && r.to !== to)
    ) {
      return {
        rows: [...rows].sort((x, y) => x.leaves - y.leaves || x.arrives - y.arrives),
        trip,
        no: target.no,
      };
    }
  }
}

export type Case = Extract<Exhibit, { type: 'cases' }>['items'][number];
export function caseHolds(clue: CaseClue, item: Case): boolean {
  switch (clue.is) {
    case 'color':
      return item.color === clue.color;
    case 'notColor':
      return item.color !== clue.color;
    case 'sticker':
      return item.sticker === clue.object;
    case 'notSticker':
      return item.sticker !== clue.object;
    case 'belts':
      return item.belts === clue.n;
  }
}

function luggage(random: () => number) {
  for (;;) {
    const stickers = shuffled(random, OBJECTS).slice(0, 4);
    const kinds = shuffled(
      random,
      CASE_COLORS.flatMap((color) =>
        stickers.flatMap((sticker) => [1, 2, 3].map((belts) => ({ color, sticker, belts }))),
      ),
    );
    const cases = CASES.map((id, i): Case => ({ id, ...kinds[i]! }));
    const owned = shuffled(random, cases).slice(0, 3);
    const clues = owned.map((item) =>
      singleOut(
        random,
        cases,
        [
          { is: 'color', color: item.color },
          { is: 'sticker', object: item.sticker },
          { is: 'belts', n: item.belts },
          ...CASE_COLORS.map((color): CaseClue => ({ is: 'notColor', color })),
          ...stickers.map((object): CaseClue => ({ is: 'notSticker', object })),
        ].filter((clue): clue is CaseClue => caseHolds(clue as CaseClue, item)),
        caseHolds,
      ),
    );
    if (clues.every((list) => list && list.length >= 2 && list.length <= 3)) {
      return { cases, owned, clues: clues as CaseClue[][] };
    }
  }
}

export function wagonHolds(clue: Statement, order: readonly Color[]): boolean {
  switch (clue.say) {
    case 'behind':
      return order.indexOf(clue.x) === order.indexOf(clue.y) + 1;
    case 'after':
      return order.indexOf(clue.x) > order.indexOf(clue.y);
    case 'first':
      return order[0] === clue.x;
    case 'last':
      return order.at(-1) === clue.x;
    case 'inside':
      return order[0] !== clue.x && order.at(-1) !== clue.x;
    case 'apart':
      return Math.abs(order.indexOf(clue.x) - order.indexOf(clue.y)) === clue.n + 1;
    default:
      throw new Error(`Not about wagons: ${clue.say}`);
  }
}

function shunting(random: () => number) {
  const candidates = arrangements(COLORS, COLORS.length);
  for (;;) {
    const truth = pick(random, candidates);
    const pool: Statement[] = [];
    for (const x of COLORS) {
      pool.push({ say: 'inside', x });
      if (random() < 0.3) pool.push({ say: 'first', x }, { say: 'last', x });
      for (const y of COLORS) {
        if (x === y) continue;
        pool.push({ say: 'after', x, y });
        if (random() < 0.5) pool.push({ say: 'behind', x, y });
        const n = Math.abs(truth.indexOf(x) - truth.indexOf(y)) - 1;
        if (x < y && n > 0) pool.push({ say: 'apart', x, y, n });
      }
    }
    const clues = singleOut(
      random,
      candidates,
      pool.filter((clue) => wagonHolds(clue, truth)),
      wagonHolds,
    );
    if (clues && clues.length >= 4 && clues.length <= 6) return { truth, clues };
  }
}

/** Every segment of the digit goes to one side, both sides get some. */
function halves(random: () => number, digits: readonly number[]) {
  return digits.map((digit) => {
    const segments = shuffled(random, [...SEGMENTS[digit]!]);
    const cut = Math.max(1, Math.min(segments.length - 1, Math.round(segments.length / 2)));
    return [segments.slice(0, cut).sort().join(''), segments.slice(cut).sort().join('')] as const;
  });
}

const train: RoomDef = {
  puzzles: [
    { id: 'ticket', lock: code(4), needs: [] },
    {
      id: 'cases',
      lock: { kind: 'sequence', slots: 3, options: CASES, unique: true },
      needs: ['ticket'],
    },
    { id: 'points', lock: { kind: 'dials', slots: 6, options: TURNS }, needs: ['cases'] },
    {
      id: 'buttons',
      lock: { kind: 'sequence', slots: 4, options: OBJECTS, unique: true },
      needs: ['points'],
    },
    { id: 'display', lock: code(4), needs: ['buttons'] },
    {
      id: 'wagons',
      lock: { kind: 'sequence', slots: 6, options: COLORS, unique: true },
      needs: ['display'],
    },
    { id: 'brake', lock: code(4), needs: ['wagons'] },
  ],
  things: [
    { id: 'ticket', side: 'a', lock: 'ticket' },
    { id: 'points', side: 'a', lock: 'points' },
    { id: 'passengers', side: 'a', after: 'ticket' },
    { id: 'telegram', side: 'a', after: 'points' },
    { id: 'display', side: 'a', after: 'buttons', lock: 'display' },
    { id: 'shunting', side: 'a', after: 'display' },
    { id: 'brake', side: 'a', lock: 'brake' },
    { id: 'windows', side: 'a', after: 'wagons' },
    { id: 'timetable', side: 'b' },
    { id: 'cases', side: 'b', lock: 'cases' },
    { id: 'buttons', side: 'b', lock: 'buttons' },
    { id: 'routeMap', side: 'b', after: 'cases' },
    { id: 'glass', side: 'b', after: 'buttons' },
    { id: 'wagons', side: 'b', after: 'display', lock: 'wagons' },
    { id: 'numbers', side: 'b', after: 'wagons' },
  ],

  build: (random) => {
    const { rows, trip, no } = timetable(random);
    const { cases, owned, clues } = luggage(random);

    const landmarks = shuffled(random, OBJECTS).slice(0, 6);
    const turns = landmarks.map((object, i) => ({
      object,
      turn: i < 3 ? TURNS[i]! : pick(random, TURNS),
    }));
    const passed = shuffled(random, turns);
    const swap = { left: 'right', right: 'left', straight: 'straight' } as const;

    const rhymes = shuffled(random, RHYMES).slice(0, 4);
    const digits = shuffled(random, [0, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const split = halves(random, digits);

    const { truth, clues: orders } = shunting(random);
    const painted = shuffled(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const numbers = COLORS.map((color, i) => ({ color, digit: painted[i]! }));
    let lit: boolean[];
    do lit = shuffled(random, [true, true, true, true, false, false]);
    while (lit.join().includes('true,true,true,true'));
    const half = Math.ceil(orders.length / 2);

    return {
      answers: {
        ticket: [...no],
        cases: owned.map((item) => item.id),
        points: passed.map(({ turn }) => swap[turn]),
        buttons: rhymes,
        display: digits.map(String),
        wagons: truth,
        brake: truth
          .filter((_, i) => lit[i])
          .map((color) => String(numbers.find((n) => n.color === color)!.digit)),
      },
      exhibits: {
        ticket: { type: 'trip', ...trip },
        timetable: { type: 'timetable', rows },
        passengers: { type: 'passengers', items: clues },
        cases: { type: 'cases', items: cases },
        points: { type: 'objects', items: passed.map(({ object }) => object) },
        routeMap: { type: 'turns', rows: turns },
        telegram: { type: 'rhymes', items: rhymes },
        display: { type: 'segments', digits: split.map(([a]) => a) },
        glass: { type: 'segments', digits: split.map(([, b]) => b) },
        shunting: { type: 'statements', items: orders.slice(0, half) },
        wagons: { type: 'statements', items: orders.slice(half) },
        numbers: { type: 'numbers', items: shuffled(random, numbers) },
        windows: { type: 'windows', lit },
      },
    };
  },
};

export default train;
