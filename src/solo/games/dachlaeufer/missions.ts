import type { Runner } from './engine';

/** `once` counts within one run, `total` adds up over all runs. */
export type Counter =
  | 'metres'
  | 'lanterns'
  | 'jumps'
  | 'slides'
  | 'bounces'
  | 'highs'
  | 'cats'
  | 'place'
  | 'daily';

export interface Mission {
  what: Counter;
  span: 'once' | 'total';
  goal: number;
  pay: number;
}

const m = (what: Counter, span: Mission['span'], goal: number, pay: number): Mission => ({
  what,
  span,
  goal,
  pay,
});

const LIST: readonly Mission[] = [
  m('metres', 'once', 100, 15),
  m('lanterns', 'total', 40, 15),
  m('slides', 'total', 12, 15),
  m('jumps', 'total', 60, 20),
  m('metres', 'once', 250, 25),
  m('highs', 'total', 3, 20),
  m('daily', 'total', 1, 25),
  m('lanterns', 'once', 30, 25),
  m('place', 'once', 1, 30),
  m('cats', 'total', 2, 30),
  m('metres', 'total', 2000, 35),
  m('slides', 'once', 10, 30),
  m('bounces', 'total', 3, 30),
  m('jumps', 'once', 50, 30),
  m('metres', 'once', 500, 40),
  m('lanterns', 'once', 60, 40),
  m('place', 'once', 2, 45),
  m('highs', 'once', 2, 35),
  m('daily', 'total', 3, 45),
  m('metres', 'total', 5000, 50),
  m('cats', 'total', 4, 45),
  m('slides', 'total', 120, 45),
  m('bounces', 'once', 3, 45),
  m('metres', 'once', 800, 60),
  m('place', 'once', 3, 60),
  m('lanterns', 'total', 600, 60),
  m('jumps', 'once', 120, 55),
  m('highs', 'total', 20, 55),
  m('lanterns', 'once', 120, 65),
  m('place', 'once', 4, 75),
  m('metres', 'once', 1300, 80),
  m('cats', 'once', 2, 60),
  m('daily', 'total', 7, 80),
  m('place', 'once', 5, 90),
  m('metres', 'total', 20_000, 90),
  m('metres', 'once', 2100, 120),
];

/** After the list they go on, always a bit bigger. */
export function missionAt(n: number): Mission {
  if (n < LIST.length) return LIST[n]!;
  const round = Math.floor((n - LIST.length) / 6) + 1;
  return [
    m('metres', 'total', 10_000 + round * 5000, 90),
    m('lanterns', 'once', Math.min(400, 120 + round * 20), 90),
    m('cats', 'total', 4 + round, 80),
    m('slides', 'total', 100 + round * 50, 80),
    m('metres', 'once', Math.min(4000, 1500 + round * 200), 110),
    m('daily', 'total', 5 + round, 100),
  ][(n - LIST.length) % 6]!;
}

export const PER_RANK = 3;
export const rankOf = (done: number) => Math.floor(done / PER_RANK) + 1;

export interface Active {
  n: number;
  value: number;
}

export const FIRST_MISSIONS: readonly Active[] = [0, 1, 2].map((n) => ({ n, value: 0 }));

/** What one run is worth for every counter. */
export function countsOf(
  run: Runner,
  metres: number,
  place: number,
  daily: boolean,
): Record<Counter, number> {
  return {
    metres,
    lanterns: run.lanterns,
    jumps: run.jumps,
    slides: run.slides,
    bounces: run.bounces,
    highs: run.highs,
    cats: run.cats.length,
    place,
    daily: daily ? 1 : 0,
  };
}

export const valueOf = (active: Active, counts: Record<Counter, number>) => {
  const mission = missionAt(active.n);
  const now = counts[mission.what];
  return Math.min(mission.goal, mission.span === 'total' ? active.value + now : now);
};
