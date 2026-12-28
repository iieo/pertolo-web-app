/** Things with a picture and a name. Answers are always such ids, so both people may use another language. */
export const OBJECTS = [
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
  'key',
] as const;
export type ObjectId = (typeof OBJECTS)[number];

export const COLORS = ['red', 'blue', 'yellow', 'green', 'white', 'violet'] as const;
export type Color = (typeof COLORS)[number];

export const FLAGS = ['cross', 'stripes', 'dot', 'halves', 'checks', 'frame'] as const;
export type Flag = (typeof FLAGS)[number];

export const SHAPES = ['round', 'square', 'pointed'] as const;
export type ShapeId = (typeof SHAPES)[number];

export type Way = 'up' | 'right' | 'down' | 'left';
export const TURNS = ['left', 'straight', 'right'] as const;
export type Turn = (typeof TURNS)[number];

export type Statement =
  // Gears on four axles, counted from 1.
  | { say: 'more'; a: number; b: number; n: number }
  | { say: 'double'; a: number; b: number }
  | { say: 'biggest' | 'smallest'; a: number }
  | { say: 'notTeeth'; a: number; n: number }
  // Wagons of a train.
  | { say: 'behind' | 'after'; x: Color; y: Color }
  | { say: 'first' | 'last' | 'inside'; x: Color }
  | { say: 'apart'; x: Color; y: Color; n: number };

export type CaseClue =
  | { is: 'color' | 'notColor'; color: Color }
  | { is: 'sticker' | 'notSticker'; object: ObjectId }
  | { is: 'belts'; n: number };

export type DateClue =
  | { say: 'nth'; nth: number; weekday: number }
  | { say: 'afterFull' | 'beforeNew'; n: number };

export type ValveRule =
  | { say: 'open'; color: Color }
  | { say: 'flip'; shape: ShapeId }
  | { say: 'close'; row: number };

/** What can be seen on a thing, as plain data. Words come from the language of the person looking. */
export type Exhibit =
  | { type: 'counts'; items: ObjectId[] }
  | { type: 'objects'; items: ObjectId[] }
  | { type: 'flags'; items: { flag: Flag; n: number }[] }
  | { type: 'flagColors'; rows: { flag: Flag; color: Color }[] }
  | { type: 'chart'; size: number; cells: (ObjectId | null)[]; start: number }
  | { type: 'legs'; legs: { way: Way; n: number }[][] }
  | { type: 'riddles'; items: ObjectId[] }
  | { type: 'acrostics'; items: ObjectId[] }
  | { type: 'rhymes'; items: ObjectId[] }
  | { type: 'valves'; items: { color: Color; shape: ShapeId }[] }
  | { type: 'valveRules'; rules: ValveRule[] }
  | { type: 'gauges'; items: { color: Color; value: number }[] }
  | { type: 'formulas'; items: { a: Color; op: 'plus' | 'minus'; b: Color }[] }
  | { type: 'blinks'; patterns: string[] }
  | { type: 'alphabet'; rows: { letter: string; pattern: string }[] }
  | { type: 'ships'; rows: { name: string; colors: Color[] }[] }
  | { type: 'clocks'; items: { object: ObjectId; hour: number; minute: number }[] }
  | { type: 'slips'; card: ObjectId; items: { object: ObjectId; fast: number }[] }
  | { type: 'gears'; items: { id: string; teeth: number }[] }
  | { type: 'statements'; items: Statement[] }
  | { type: 'roll'; rows: number; notes: number[] }
  | { type: 'bells'; items: { object: ObjectId; size: number }[] }
  | { type: 'calendar'; days: number; first: number; full: number; fresh: number }
  | { type: 'dates'; items: DateClue[] }
  | { type: 'lights'; on: boolean[] }
  | { type: 'places'; items: string[] }
  | { type: 'timetable'; rows: TrainRow[] }
  | { type: 'trip'; from: ObjectId; to: ObjectId; after: number; before: number }
  | { type: 'cases'; items: { id: string; color: Color; sticker: ObjectId; belts: number }[] }
  | { type: 'passengers'; items: CaseClue[][] }
  | { type: 'turns'; rows: { object: ObjectId; turn: Turn }[] }
  | { type: 'segments'; digits: string[] }
  | { type: 'numbers'; items: { color: Color; digit: number }[] }
  | { type: 'windows'; lit: boolean[] };

export interface TrainRow {
  no: string;
  from: ObjectId;
  to: ObjectId;
  leaves: number;
  arrives: number;
}

export type LockKind =
  /** Digits typed one after the other. */
  | 'code'
  /** Pictures pressed one after the other. */
  | 'sequence'
  /** Every place has its own wheel. */
  | 'dials'
  /** On or off. */
  | 'switches';

export interface LockShape {
  kind: LockKind;
  slots: number;
  options: readonly string[];
  /** Every option at most once. */
  unique?: boolean;
}

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
export const code = (slots: number): LockShape => ({ kind: 'code', slots, options: DIGITS });
export const switches = (slots: number): LockShape => ({
  kind: 'switches',
  slots,
  options: ['off', 'on'],
});

/** How many answers there are, to make sure nobody gets through by trying. */
export function answersOf({ slots, options, unique }: LockShape): number {
  let n = 1;
  for (let i = 0; i < slots; i++) n *= options.length - (unique ? i : 0);
  return n;
}

/** Segments of a digital digit: a top, b and c right, d bottom, e and f left, g middle. */
export const SEGMENTS: readonly string[] = [
  'abcdef',
  'bc',
  'abged',
  'abgcd',
  'fgbc',
  'afgcd',
  'afgecd',
  'abc',
  'abcdefg',
  'abcdfg',
];
