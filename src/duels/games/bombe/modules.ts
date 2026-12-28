import { pick, randomInt, shuffled } from '../../kit/random';

/**
 * Every module has two halves: a chapter of the manual, written new for every game, and a puzzle on
 * the bomb. `judge` works out the answer from both when somebody acts. The answer itself is never
 * stored, so it cannot get out.
 */

type Random = () => number;

export const COLORS = ['red', 'blue', 'yellow', 'green', 'white'] as const;
export type Color = (typeof COLORS)[number];

export const SIGNS = [
  'anchor',
  'spiral',
  'fish',
  'bone',
  'shell',
  'moon',
  'eye',
  'key',
  'crown',
  'drop',
  'star',
  'hook',
] as const;
export type Sign = (typeof SIGNS)[number];

export const WORDS = ['go', 'stop', 'now', 'never'] as const;
export type Word = (typeof WORDS)[number];

export const SHAPES = ['circle', 'triangle', 'square'] as const;
export type Shape = (typeof SHAPES)[number];

/** Printed on the outside of the bomb. */
export interface Facts {
  /** Letter, digit, letter, digit. */
  serial: string;
  batteries: number;
}

export type FactRule = { if: 'even' | 'odd' } | { if: 'batteries'; more: number };

export type WireRule =
  | FactRule
  | { if: 'none' | 'one' | 'several' | 'first' | 'last'; color: Color }
  | { if: 'length'; count: number };
export type WireCut = { cut: 'nth'; n: number } | { cut: 'last' } | { cut: 'lastOf'; color: Color };

export const MAZE = 5;
export type Way = 'up' | 'right' | 'down' | 'left';
export const WAYS: readonly Way[] = ['up', 'right', 'down', 'left'];

export interface MazePlan {
  /** Two marked cells. They tell which plan is the right one. */
  marks: [number, number];
  /** Per cell: is there a passage to the right, is there one below. */
  right: boolean[];
  down: boolean[];
}

export interface Chapters {
  wires: { rules: (WireRule & WireCut)[]; otherwise: WireCut };
  signs: { columns: Sign[][] };
  lamp: { table: { pattern: string; channel: number }[] };
  button: { tap: Record<ButtonColor, Word[]>; release: Record<ButtonColor, number> };
  maze: { plans: MazePlan[] };
  /** One table for no, one and two mistakes: which colour to press for which colour. */
  echo: { tables: Record<EchoColor, EchoColor>[] };
  scale: { weights: Partial<Record<Sign, number>> };
  valves: { aims: Record<ValveColor, number>; turnIf: FactRule };
  cipher: { shifts: Record<CipherColor, number> };
  sum: {
    first: Shape;
    times: number;
    plus: Shape;
    minus: Shape;
    extra: number;
    extraIf: FactRule;
  };
}
export type Kind = keyof Chapters;
export const KINDS: readonly Kind[] = [
  'wires',
  'signs',
  'lamp',
  'button',
  'maze',
  'echo',
  'scale',
  'valves',
  'cipher',
  'sum',
];

export const BUTTON_COLORS = ['red', 'blue', 'yellow', 'white'] as const;
export type ButtonColor = (typeof BUTTON_COLORS)[number];
export const ECHO_COLORS = ['red', 'blue', 'yellow', 'green'] as const;
export type EchoColor = (typeof ECHO_COLORS)[number];
export const VALVE_COLORS = ['red', 'blue', 'yellow', 'green'] as const;
export type ValveColor = (typeof VALVE_COLORS)[number];
export const CIPHER_COLORS = ['red', 'blue', 'yellow', 'green'] as const;
export type CipherColor = (typeof CIPHER_COLORS)[number];

/** What is on the bomb, including how far it is solved. */
export type Puzzle =
  | { kind: 'wires'; wires: Color[]; cut: boolean[] }
  | { kind: 'signs'; signs: Sign[]; pressed: number[] }
  | { kind: 'lamp'; pattern: string; channels: number[] }
  | { kind: 'button'; color: ButtonColor; word: Word; strip: ButtonColor | null }
  | { kind: 'maze'; marks: [number, number]; at: number; goal: number }
  | { kind: 'echo'; sequence: EchoColor[]; round: number; entered: number }
  | { kind: 'scale'; left: Sign[]; stones: Sign[] }
  | { kind: 'valves'; valves: { color: ValveColor; way: number }[] }
  | { kind: 'cipher'; code: string; lamp: CipherColor; options: string[] }
  | { kind: 'sum'; values: Record<Shape, number> };
export type PuzzleOf<K extends Kind> = Extract<Puzzle, { kind: K }>;

export type Action =
  | { kind: 'wires'; wire: number }
  | { kind: 'signs'; sign: number }
  | { kind: 'lamp'; channel: number }
  | { kind: 'button'; press: 'tap' | 'hold' | 'release' }
  | { kind: 'maze'; go: Way }
  | { kind: 'echo'; color: EchoColor }
  | { kind: 'scale'; stones: number[] }
  | { kind: 'valves'; ways: number[] }
  | { kind: 'cipher'; option: number }
  | { kind: 'sum'; value: number };

export const ECHO_ROUNDS = 3;

export function makeFacts(random: Random): Facts {
  const letter = () => pick(random, [...'ABCDEFGHKLMNPRSTUVWXZ']);
  const digit = () => String(1 + randomInt(random, 9));
  return {
    serial: `${letter()}${digit()}${letter()}${digit()}`,
    batteries: randomInt(random, 5),
  };
}

export function holds(rule: FactRule, facts: Facts): boolean {
  if (rule.if === 'batteries') return facts.batteries > rule.more;
  const even = Number(facts.serial.at(-1)) % 2 === 0;
  return rule.if === 'even' ? even : !even;
}

function factRule(random: Random): FactRule {
  const kind = randomInt(random, 3);
  if (kind === 0) return { if: 'even' };
  if (kind === 1) return { if: 'odd' };
  return { if: 'batteries', more: 1 + randomInt(random, 2) };
}

// Wires

function wireHolds(rule: WireRule, wires: readonly Color[], facts: Facts): boolean {
  switch (rule.if) {
    case 'even':
    case 'odd':
    case 'batteries':
      return holds(rule, facts);
    case 'length':
      return wires.length === rule.count;
    case 'first':
      return wires[0] === rule.color;
    case 'last':
      return wires.at(-1) === rule.color;
    default: {
      const count = wires.filter((color) => color === rule.color).length;
      return rule.if === 'none' ? count === 0 : rule.if === 'one' ? count === 1 : count > 1;
    }
  }
}

function wireRules(random: Random): Chapters['wires'] {
  const cut = (rule: WireRule | null, i: number): WireCut => {
    const sure = rule && 'color' in rule && rule.if !== 'none' ? rule.color : null;
    if (sure && random() < 0.4) return { cut: 'lastOf', color: sure };
    return random() < 0.25
      ? { cut: 'last' }
      : { cut: 'nth', n: 1 + ((i + randomInt(random, 2)) % 4) };
  };
  const colors = shuffled(random, COLORS);
  const conditions = shuffled<WireRule>(random, [
    { if: 'none', color: colors[0]! },
    { if: 'several', color: colors[1]! },
    { if: 'last', color: colors[2]! },
    { if: 'one', color: colors[3]! },
    { if: 'first', color: colors[4]! },
    { if: 'length', count: 4 + randomInt(random, 3) },
    factRule(random),
  ]).slice(0, 4);
  return {
    rules: conditions.map((rule, i) => ({ ...rule, ...cut(rule, i) })),
    otherwise: cut(null, 1),
  };
}

export function wireToCut(chapter: Chapters['wires'], wires: readonly Color[], facts: Facts) {
  const rule = chapter.rules.find((r) => wireHolds(r, wires, facts)) ?? chapter.otherwise;
  if (rule.cut === 'nth') return rule.n - 1;
  return rule.cut === 'last' ? wires.length - 1 : wires.lastIndexOf(rule.color);
}

// Signs

function signColumns(random: Random): Chapters['signs'] {
  for (;;) {
    const columns = Array.from({ length: 4 }, () => shuffled(random, SIGNS).slice(0, 5));
    const clear = columns.every((a, i) =>
      columns.every((b, j) => i === j || a.filter((sign) => b.includes(sign)).length < 4),
    );
    if (clear) return { columns };
  }
}

export function signOrder(chapter: Chapters['signs'], signs: readonly Sign[]): number[] {
  const column = chapter.columns.find((c) => signs.every((sign) => c.includes(sign)))!;
  return column.filter((sign) => signs.includes(sign)).map((sign) => signs.indexOf(sign));
}

// Maze

function mazePlan(random: Random, marks: [number, number]): MazePlan {
  const cells = MAZE * MAZE;
  const right = Array.from({ length: cells }, () => false);
  const down = Array.from({ length: cells }, () => false);
  const seen = new Set([0]);
  const trail = [0];
  while (trail.length > 0) {
    const cell = trail.at(-1)!;
    const next = WAYS.map((way) => neighbour(cell, way)).filter(
      (n): n is number => n !== null && !seen.has(n),
    );
    if (next.length === 0) {
      trail.pop();
      continue;
    }
    const to = pick(random, next);
    if (Math.abs(to - cell) === 1) right[Math.min(to, cell)] = true;
    else down[Math.min(to, cell)] = true;
    seen.add(to);
    trail.push(to);
  }
  return { marks, right, down };
}

export function neighbour(cell: number, way: Way): number | null {
  const row = Math.floor(cell / MAZE);
  const col = cell % MAZE;
  if (way === 'up') return row > 0 ? cell - MAZE : null;
  if (way === 'down') return row < MAZE - 1 ? cell + MAZE : null;
  if (way === 'left') return col > 0 ? cell - 1 : null;
  return col < MAZE - 1 ? cell + 1 : null;
}

export function isOpen(plan: MazePlan, cell: number, way: Way): boolean {
  const to = neighbour(cell, way);
  if (to === null) return false;
  return (way === 'left' || way === 'right' ? plan.right : plan.down)[Math.min(cell, to)]!;
}

/** Shortest way through a plan. */
export function mazePath(plan: MazePlan, from: number, to: number): Way[] {
  const queue: { cell: number; path: Way[] }[] = [{ cell: from, path: [] }];
  const seen = new Set([from]);
  for (const { cell, path } of queue) {
    if (cell === to) return path;
    for (const way of WAYS) {
      const next = neighbour(cell, way);
      if (next === null || seen.has(next) || !isOpen(plan, cell, way)) continue;
      seen.add(next);
      queue.push({ cell: next, path: [...path, way] });
    }
  }
  throw new Error('The maze is not connected');
}

export function mazeOf(chapter: Chapters['maze'], marks: readonly number[]): MazePlan {
  return chapter.plans.find((plan) => plan.marks.every((mark) => marks.includes(mark)))!;
}

// Letters and numbers

export function shiftText(text: string, by: number): string {
  return [...text]
    .map((letter) => String.fromCharCode(65 + ((letter.charCodeAt(0) - 65 + by + 26) % 26)))
    .join('');
}

export function sumOf(chapter: Chapters['sum'], values: Record<Shape, number>, facts: Facts) {
  const extra = holds(chapter.extraIf, facts) ? chapter.extra : 0;
  return (
    values[chapter.first] * chapter.times +
    values[chapter.plus] +
    10 -
    values[chapter.minus] +
    extra
  );
}

export function valveAims(
  chapter: Chapters['valves'],
  colors: readonly ValveColor[],
  facts: Facts,
): number[] {
  const turn = holds(chapter.turnIf, facts) ? 1 : 0;
  return colors.map((color) => (chapter.aims[color] + turn) % 4);
}

export function makeChapters(random: Random): Chapters {
  const digits = shuffled(random, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const patterns = shuffled(
    random,
    Array.from({ length: 16 }, (_, i) => [8, 4, 2, 1].map((bit) => (i & bit ? 'l' : 's')).join('')),
  );
  const channels = shuffled(random, [12, 17, 21, 24, 35, 38, 43, 49, 56, 61, 67, 72, 84, 88, 93]);
  const marks = shuffled(
    random,
    Array.from({ length: MAZE * MAZE }, (_, i) => i),
  );
  const weights = shuffled(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const shapes = shuffled(random, SHAPES);
  const by = <K extends string, V>(keys: readonly K[], value: (key: K, i: number) => V) =>
    Object.fromEntries(keys.map((key, i) => [key, value(key, i)])) as Record<K, V>;
  const shifts = shuffled(random, [-4, -3, -2, -1, 1, 2, 3, 4]);

  return {
    wires: wireRules(random),
    signs: signColumns(random),
    lamp: {
      table: patterns.slice(0, 8).map((pattern, i) => ({ pattern, channel: channels[i]! })),
    },
    button: {
      tap: by(BUTTON_COLORS, () => shuffled(random, WORDS).slice(0, 1 + randomInt(random, 2))),
      release: by(BUTTON_COLORS, (_, i) => digits[i]!),
    },
    maze: {
      plans: [0, 1, 2].map((i) => mazePlan(random, [marks[i * 2]!, marks[i * 2 + 1]!])),
    },
    echo: {
      tables: [0, 1, 2].map(() => {
        const to = shuffled(random, ECHO_COLORS);
        return by(ECHO_COLORS, (_, i) => to[i]!);
      }),
    },
    scale: {
      weights: by(shuffled(random, SIGNS).slice(0, 9), (_, i) => weights[i]!),
    },
    valves: {
      aims: by(VALVE_COLORS, () => randomInt(random, 4)),
      turnIf: factRule(random),
    },
    cipher: { shifts: by(CIPHER_COLORS, (_, i) => shifts[i]!) },
    sum: {
      first: shapes[0]!,
      times: 2 + randomInt(random, 2),
      plus: shapes[1]!,
      minus: shapes[2]!,
      extra: 3 + randomInt(random, 6),
      extraIf: factRule(random),
    },
  };
}

function wiresPuzzle(random: Random, chapter: Chapters['wires'], facts: Facts): Puzzle {
  // Aim for one of the rules, otherwise most bombs would end up at the last one.
  const wanted = randomInt(random, chapter.rules.length + 1);
  let wires: Color[] = [];
  for (let i = 0; i < 120; i++) {
    wires = Array.from({ length: 4 + randomInt(random, 3) }, () => pick(random, COLORS));
    const at = chapter.rules.findIndex((rule) => wireHolds(rule, wires, facts));
    if ((at < 0 ? chapter.rules.length : at) === wanted) break;
  }
  return { kind: 'wires', wires, cut: wires.map(() => false) };
}

function scalePuzzle(random: Random, { weights }: Chapters['scale']): Puzzle {
  const known = Object.keys(weights) as Sign[];
  const weigh = (signs: readonly Sign[]) => signs.reduce((sum, sign) => sum + weights[sign]!, 0);
  for (;;) {
    const signs = shuffled(random, known);
    const left = signs.slice(0, 2);
    const stones = signs.slice(2, 7);
    const answers = subsets(stones).filter((set) => weigh(set) === weigh(left)).length;
    if (answers > 0 && answers < 3 && !stones.some((stone) => weigh([stone]) === weigh(left))) {
      return { kind: 'scale', left, stones };
    }
  }
}

function subsets<T>(items: readonly T[]): T[][] {
  return Array.from({ length: 2 ** items.length }, (_, mask) =>
    items.filter((_, i) => mask & (1 << i)),
  );
}

export function makePuzzle(kind: Kind, random: Random, chapters: Chapters, facts: Facts): Puzzle {
  switch (kind) {
    case 'wires':
      return wiresPuzzle(random, chapters.wires, facts);
    case 'signs': {
      const column = pick(random, chapters.signs.columns);
      return { kind, signs: shuffled(random, column).slice(0, 4), pressed: [] };
    }
    case 'lamp': {
      const { table } = chapters.lamp;
      return {
        kind,
        pattern: pick(random, table).pattern,
        channels: table.map((entry) => entry.channel).sort((a, b) => a - b),
      };
    }
    case 'button':
      return { kind, color: pick(random, BUTTON_COLORS), word: pick(random, WORDS), strip: null };
    case 'maze': {
      const plan = pick(random, chapters.maze.plans);
      for (;;) {
        const at = randomInt(random, MAZE * MAZE);
        const goal = randomInt(random, MAZE * MAZE);
        const steps = mazePath(plan, at, goal).length;
        if (steps >= 5 && steps <= 11) {
          return { kind, marks: [...plan.marks], at, goal };
        }
      }
    }
    case 'echo':
      return {
        kind,
        sequence: Array.from({ length: ECHO_ROUNDS }, () => pick(random, ECHO_COLORS)),
        round: 1,
        entered: 0,
      };
    case 'scale':
      return scalePuzzle(random, chapters.scale);
    case 'valves': {
      const colors = shuffled(random, [...VALVE_COLORS, pick(random, VALVE_COLORS)]).slice(0, 4);
      const aims = valveAims(chapters.valves, colors, facts);
      const valves = colors.map((color) => ({ color, way: randomInt(random, 4) }));
      if (valves.every((valve, i) => valve.way === aims[i])) {
        valves[0]!.way = (valves[0]!.way + 1) % 4;
      }
      return { kind, valves };
    }
    case 'cipher': {
      const letters = Array.from({ length: 3 }, () =>
        pick(random, [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']),
      );
      const code = letters.join('');
      const { shifts } = chapters.cipher;
      return {
        kind,
        code,
        lamp: pick(random, CIPHER_COLORS),
        options: shuffled(
          random,
          CIPHER_COLORS.map((color) => shiftText(code, shifts[color])),
        ),
      };
    }
    case 'sum':
      return {
        kind,
        values: {
          circle: 1 + randomInt(random, 9),
          triangle: 1 + randomInt(random, 9),
          square: 1 + randomInt(random, 9),
        },
      };
  }
}

export type Verdict = { puzzle: Puzzle; outcome: 'solved' | 'mistake' | 'ok' } | null;

export interface JudgeContext {
  facts: Facts;
  mistakes: number;
  random: Random;
  /** Last digits the clock shows around now. More than one, because the way to the server takes time. */
  digits: readonly number[];
}

/** Checks one action with chapter and puzzle. Null when it makes no sense at all. */
export function judge(
  chapters: Chapters,
  puzzle: Puzzle,
  action: Action,
  { facts, mistakes, random, digits }: JudgeContext,
): Verdict {
  const answer = (right: boolean, next: Puzzle = puzzle): Verdict => ({
    puzzle: next,
    outcome: right ? 'solved' : 'mistake',
  });

  if (puzzle.kind === 'wires' && action.kind === 'wires') {
    if (puzzle.cut[action.wire] !== false) return null;
    const cut = puzzle.cut.map((was, i) => was || i === action.wire);
    return answer(wireToCut(chapters.wires, puzzle.wires, facts) === action.wire, {
      ...puzzle,
      cut,
    });
  }
  if (puzzle.kind === 'signs' && action.kind === 'signs') {
    if (action.sign >= puzzle.signs.length || puzzle.pressed.includes(action.sign)) return null;
    const order = signOrder(chapters.signs, puzzle.signs);
    if (order[puzzle.pressed.length] !== action.sign) return answer(false);
    const pressed = [...puzzle.pressed, action.sign];
    const done = pressed.length === order.length;
    return { puzzle: { ...puzzle, pressed }, outcome: done ? 'solved' : 'ok' };
  }
  if (puzzle.kind === 'lamp' && action.kind === 'lamp') {
    if (!puzzle.channels.includes(action.channel)) return null;
    const entry = chapters.lamp.table.find((e) => e.pattern === puzzle.pattern);
    return answer(entry?.channel === action.channel);
  }
  if (puzzle.kind === 'button' && action.kind === 'button') {
    const { tap, release } = chapters.button;
    const shouldTap = tap[puzzle.color].includes(puzzle.word);
    if (action.press === 'release') {
      if (!puzzle.strip) return null;
      return answer(digits.includes(release[puzzle.strip]), { ...puzzle, strip: null });
    }
    if (puzzle.strip) return null;
    if (action.press === 'tap') return answer(shouldTap);
    if (shouldTap) return answer(false);
    return { puzzle: { ...puzzle, strip: pick(random, BUTTON_COLORS) }, outcome: 'ok' };
  }
  if (puzzle.kind === 'maze' && action.kind === 'maze') {
    const to = neighbour(puzzle.at, action.go);
    if (to === null) return null;
    if (!isOpen(mazeOf(chapters.maze, puzzle.marks), puzzle.at, action.go)) return answer(false);
    return { puzzle: { ...puzzle, at: to }, outcome: to === puzzle.goal ? 'solved' : 'ok' };
  }
  if (puzzle.kind === 'echo' && action.kind === 'echo') {
    const shown = puzzle.sequence[puzzle.entered]!;
    const table = chapters.echo.tables[Math.min(mistakes, chapters.echo.tables.length - 1)]!;
    if (table[shown] !== action.color) return answer(false, { ...puzzle, entered: 0 });
    const entered = puzzle.entered + 1;
    if (entered < puzzle.round) return { puzzle: { ...puzzle, entered }, outcome: 'ok' };
    if (puzzle.round === puzzle.sequence.length) return answer(true, { ...puzzle, entered });
    return { puzzle: { ...puzzle, round: puzzle.round + 1, entered: 0 }, outcome: 'ok' };
  }
  if (puzzle.kind === 'scale' && action.kind === 'scale') {
    const chosen = new Set(action.stones);
    if (chosen.size === 0 || [...chosen].some((i) => i >= puzzle.stones.length)) return null;
    const { weights } = chapters.scale;
    const weigh = (signs: readonly Sign[]) => signs.reduce((sum, sign) => sum + weights[sign]!, 0);
    return answer(weigh([...chosen].map((i) => puzzle.stones[i]!)) === weigh(puzzle.left));
  }
  if (puzzle.kind === 'valves' && action.kind === 'valves') {
    if (action.ways.length !== puzzle.valves.length) return null;
    const colors = puzzle.valves.map((valve) => valve.color);
    const aims = valveAims(chapters.valves, colors, facts);
    const valves = puzzle.valves.map((valve, i) => ({ ...valve, way: action.ways[i]! }));
    return answer(
      aims.every((aim, i) => aim === action.ways[i]),
      { ...puzzle, valves },
    );
  }
  if (puzzle.kind === 'cipher' && action.kind === 'cipher') {
    const right = shiftText(puzzle.code, chapters.cipher.shifts[puzzle.lamp]);
    return puzzle.options[action.option] === undefined
      ? null
      : answer(puzzle.options[action.option] === right);
  }
  if (puzzle.kind === 'sum' && action.kind === 'sum') {
    return answer(sumOf(chapters.sum, puzzle.values, facts) === action.value);
  }
  return null;
}
