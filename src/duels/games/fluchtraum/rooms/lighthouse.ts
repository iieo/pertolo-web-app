import { pick, randomInt, shuffled } from '../../../kit/random';
import {
  code,
  type Color,
  COLORS,
  type Exhibit,
  FLAGS,
  type ObjectId,
  OBJECTS,
  SHAPES,
  switches,
  type ValveRule,
  type Way,
} from '../exhibits';
import type { RoomDef } from './types';

const WINDOW: ObjectId[] = ['bird', 'fish', 'star', 'anchor'];
const RIDDLES: ObjectId[] = [
  'clock',
  'moon',
  'star',
  'fish',
  'anchor',
  'crown',
  'candle',
  'tree',
  'key',
  'heart',
];
const CHART = 5;
const VALVE_COLORS: Color[] = ['red', 'blue', 'yellow'];
const GAUGE_COLORS: Color[] = ['red', 'blue', 'yellow', 'green'];
const SHIPS = [
  'MIRA',
  'NORA',
  'ALMA',
  'STEN',
  'LENA',
  'IRMA',
  'ROSA',
  'MILO',
  'NILS',
  'TARO',
  'MONA',
  'LISA',
];

function course(random: () => number) {
  const spots = shuffled(random, [...Array(CHART * CHART).keys()]);
  const start = spots[12]!;
  const cells: (ObjectId | null)[] = Array.from({ length: CHART * CHART }, () => null);
  OBJECTS.forEach((object, i) => (cells[spots[i]!] = object));
  const stops = shuffled(random, spots.slice(0, 12)).slice(0, 3);
  let at = start;
  const legs = stops.map((stop) => {
    const dx = (stop % CHART) - (at % CHART);
    const dy = Math.floor(stop / CHART) - Math.floor(at / CHART);
    at = stop;
    const parts: { way: Way; n: number }[] = [];
    if (dy !== 0) parts.push({ way: dy < 0 ? 'up' : 'down', n: Math.abs(dy) });
    if (dx !== 0) parts.push({ way: dx < 0 ? 'left' : 'right', n: Math.abs(dx) });
    return random() < 0.5 ? parts : parts.reverse();
  });
  return { cells, start, legs, answer: stops.map((stop) => cells[stop]!) };
}

/** Rules one after the other, a later one overrules an earlier one. */
export function valvesOpen(
  valves: readonly { color: Color; shape: string }[],
  rules: readonly ValveRule[],
): boolean[] {
  let open = valves.map(() => false);
  for (const rule of rules) {
    open = open.map((was, i) => {
      if (rule.say === 'open') return was || valves[i]!.color === rule.color;
      if (rule.say === 'flip') return valves[i]!.shape === rule.shape ? !was : was;
      return Math.floor(i / 3) === rule.row ? false : was;
    });
  }
  return open;
}

type Sum = Extract<Exhibit, { type: 'formulas' }>['items'][number];

/** Four sums with four different pairs. Every colour is needed, every result is one digit. */
function sums(random: () => number, gauges: readonly { color: Color; value: number }[]) {
  const pairs = gauges.flatMap((x, i) =>
    gauges.slice(i + 1).map((y) => {
      const [big, small] = x.value > y.value ? [x, y] : [y, x];
      const plus = big.value + small.value <= 9 && random() < 0.6;
      const [a, b] = plus && random() < 0.5 ? [small, big] : [big, small];
      const sum: Sum = { a: a.color, op: plus ? 'plus' : 'minus', b: b.color };
      return { sum, result: plus ? a.value + b.value : a.value - b.value };
    }),
  );
  // Four of the six pairs always touch all four colours.
  const chosen = shuffled(random, pairs).slice(0, 4);
  return { formulas: chosen.map(({ sum }) => sum), results: chosen.map(({ result }) => result) };
}

const lighthouse: RoomDef = {
  puzzles: [
    { id: 'chest', lock: code(4), needs: [] },
    { id: 'shutter', lock: { kind: 'dials', slots: 4, options: COLORS }, needs: ['chest'] },
    {
      id: 'course',
      lock: { kind: 'sequence', slots: 3, options: OBJECTS, unique: true },
      needs: ['shutter'],
    },
    {
      id: 'shelf',
      lock: { kind: 'sequence', slots: 3, options: OBJECTS, unique: true },
      needs: ['course'],
    },
    { id: 'valves', lock: switches(9), needs: ['shelf'] },
    { id: 'drive', lock: code(4), needs: ['valves'] },
    { id: 'lamp', lock: { kind: 'dials', slots: 4, options: COLORS }, needs: ['drive'] },
  ],
  things: [
    { id: 'window', side: 'a' },
    { id: 'shutter', side: 'a', lock: 'shutter' },
    { id: 'shelf', side: 'a', lock: 'shelf' },
    { id: 'drive', side: 'a', lock: 'drive' },
    { id: 'telescope', side: 'a', after: 'shutter' },
    { id: 'valveRules', side: 'a', after: 'shelf' },
    { id: 'ship', side: 'a', after: 'drive' },
    { id: 'lamp', side: 'a', after: 'drive', lock: 'lamp' },
    { id: 'chest', side: 'b', lock: 'chest' },
    { id: 'chart', side: 'b', lock: 'course' },
    { id: 'valves', side: 'b', lock: 'valves' },
    { id: 'flagbook', side: 'b', after: 'chest' },
    { id: 'poem', side: 'b', after: 'course' },
    { id: 'gauges', side: 'b', after: 'valves' },
    { id: 'alphabet', side: 'b', after: 'drive' },
    { id: 'ships', side: 'b', after: 'drive' },
  ],

  build: (random) => {
    const counts = Object.fromEntries(
      shuffled(random, [2, 3, 4, 5, 6, 7, 8])
        .slice(0, 4)
        .map((n, i) => [WINDOW[i], n]),
    ) as Record<ObjectId, number>;
    const engraved = shuffled(random, WINDOW);

    const flagColors = shuffled(random, COLORS);
    const flagbook = FLAGS.map((flag, i) => ({ flag, color: flagColors[i]! }));
    const numbers = shuffled(random, [1, 2, 3, 4]);
    const flags = shuffled(random, FLAGS)
      .slice(0, 4)
      .map((flag, i) => ({ flag, n: numbers[i]! }));

    const { cells, start, legs, answer: stops } = course(random);
    const riddles = shuffled(random, RIDDLES).slice(0, 3);

    const valves = shuffled(
      random,
      VALVE_COLORS.flatMap((color) => SHAPES.map((shape) => ({ color, shape }))),
    );
    const rules: ValveRule[] = [
      { say: 'open', color: pick(random, VALVE_COLORS) },
      { say: 'flip', shape: pick(random, SHAPES) },
      { say: 'close', row: randomInt(random, 3) },
    ];

    const values = shuffled(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const gauges = GAUGE_COLORS.map((color, i) => ({ color, value: values[i]! }));
    const { formulas, results } = sums(random, gauges);

    const patterns = shuffled(
      random,
      Array.from({ length: 16 }, (_, i) =>
        [8, 4, 2, 1].map((bit) => (i & bit ? 'l' : 's')).join(''),
      ),
    );
    const letters = [...'AEILMNORST'].map((letter, i) => ({ letter, pattern: patterns[i]! }));
    const ships = shuffled(random, SHIPS)
      .slice(0, 8)
      .map((name) => ({ name, colors: Array.from({ length: 4 }, () => pick(random, COLORS)) }));
    const ship = pick(random, ships);

    return {
      answers: {
        chest: engraved.map((object) => String(counts[object])),
        shutter: [...flags]
          .sort((x, y) => x.n - y.n)
          .map(({ flag }) => flagbook.find((row) => row.flag === flag)!.color),
        course: stops,
        shelf: riddles,
        valves: valvesOpen(valves, rules).map((open) => (open ? 'on' : 'off')),
        drive: results.map(String),
        lamp: ship.colors,
      },
      exhibits: {
        window: {
          type: 'counts',
          items: shuffled(
            random,
            WINDOW.flatMap((object) => Array.from({ length: counts[object] }, () => object)),
          ),
        },
        chest: { type: 'objects', items: engraved },
        shutter: { type: 'flags', items: flags },
        flagbook: { type: 'flagColors', rows: flagbook },
        telescope: { type: 'legs', legs },
        chart: { type: 'chart', size: CHART, cells, start },
        poem: { type: 'riddles', items: riddles },
        valveRules: { type: 'valveRules', rules },
        valves: { type: 'valves', items: valves },
        gauges: { type: 'gauges', items: shuffled(random, gauges) },
        drive: { type: 'formulas', items: formulas },
        ship: {
          type: 'blinks',
          patterns: [...ship.name].map((c) => letters.find((row) => row.letter === c)!.pattern),
        },
        alphabet: { type: 'alphabet', rows: letters },
        ships: { type: 'ships', rows: ships },
      },
    };
  },
};

export default lighthouse;
