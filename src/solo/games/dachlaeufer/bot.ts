import type { Course } from './course';
import { type Input, NO_INPUT, type Runner, type Skills, speedAt, step } from './engine';

/** Finds a safe way ahead. Only tests use it, it proves that every course can be run. */

export type Action = { kind: 'jump'; hold: number } | { kind: 'slide' } | { kind: 'wait' };

export const DT = 1 / 60;
const HOLDS = [2, 9, 24];
export const PLAIN: Skills = { double: false, umbrella: false, charm: false, magnet: false };

const copy = (run: Runner): Runner => ({ ...run, taken: [], cats: [...run.cats] });

/** Plays one action until the runner stands again. Returns the frames it took, null when it ends badly. */
export function play(run: Runner, course: Course, action: Action, wait: number): number | null {
  let frames = 0;
  if (action.kind === 'wait') {
    for (; frames < wait; frames++) {
      step(run, course, PLAIN, NO_INPUT, DT);
      if (run.dead) return null;
      if (!run.ground) break;
    }
  } else {
    const input: Input = {
      press: action.kind === 'jump',
      held: true,
      slide: action.kind === 'slide',
    };
    step(run, course, PLAIN, input, DT);
    frames++;
  }
  const hold = action.kind === 'jump' ? action.hold : 0;
  while (!run.dead && (!run.ground || run.slide > 0)) {
    step(run, course, PLAIN, { press: false, held: frames < hold, slide: false }, DT);
    if (++frames > 600) return null;
  }
  return run.dead ? null : frames;
}

/**
 * Searches from a standing runner to a standing runner behind `goal`. Decisions are only made every
 * `grid` frames, so a way that is found forgives an early or late finger.
 */
export function findWay(
  from: Runner,
  course: Course,
  goal: number,
  grid: number,
  done: (run: Runner) => boolean = (run) => run.x >= goal,
): { action: Action; x: number }[] | null {
  const seen = new Set<string>();
  const stack: { run: Runner; way: { action: Action; x: number }[] }[] = [
    { run: copy(from), way: [] },
  ];
  while (stack.length > 0) {
    const { run, way } = stack.pop()!;
    if (done(run)) return way;
    if (run.x >= goal) continue;
    const key = `${Math.round(run.x * 4)}|${Math.round(run.h)}|${run.loose}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const options: Action[] = [
      ...HOLDS.map((hold): Action => ({ kind: 'jump', hold })),
      { kind: 'slide' },
      { kind: 'wait' },
    ];
    for (const action of options) {
      const next = copy(run);
      if (play(next, course, action, grid) === null) continue;
      stack.push({
        run: next,
        way: action.kind === 'wait' ? way : [...way, { action, x: run.x }],
      });
    }
  }
  return null;
}

/** Plays like a person: aims for the middle of the time window and misses it by `spread` frames. */
export function playHuman(
  run: Runner,
  course: Course,
  skills: Skills,
  { spread, lapse, until }: { spread: number; lapse: number; until: number },
  random: () => number,
): Runner {
  const noise = () => (random() + random() + random() + random() - 2) * 1.73 * spread;
  /** Quiet roof behind the next piece, only there every way goes on. */
  const ahead = (from: Runner) => {
    course.reach(from.x + 2400);
    return course.pieces.find((piece) => piece.x > from.x + 200)!.x + 18;
  };
  const act = (action: Action) => {
    let frames = 0;
    const slide = action.kind === 'slide';
    const hold = action.kind === 'jump' ? action.hold : 0;
    do {
      const press = frames === 0 && action.kind === 'jump';
      step(run, course, skills, { press, held: frames < hold, slide: slide && frames === 0 }, DT);
      frames++;
      if (run.taken.length > 40) run.taken = run.taken.slice(-20);
    } while (!run.dead && (!run.ground || run.slide > 0) && frames < 600);
  };
  const idle = (frames: number) => {
    for (let i = 0; i < frames && !run.dead; i++) step(run, course, skills, NO_INPUT, DT);
  };
  while (!run.dead && run.x < until) {
    if (!run.ground) {
      idle(1);
      continue;
    }
    const way = findWay(run, course, ahead(run), 5) ?? findWay(run, course, ahead(run), 1);
    if (way === null || way.length === 0) {
      idle(way === null ? 1 : 10);
      continue;
    }
    if ((way[0]!.x - run.x) * 60 > 34 * speedAt(run.x)) {
      idle(12);
      continue;
    }
    // The kind of jump with the widest window.
    const kind = way[0]!.action;
    const options: Action[] =
      kind.kind === 'jump' ? HOLDS.map((hold): Action => ({ kind: 'jump', hold })) : [kind];
    let action = kind;
    let [a, b] = [0, -1];
    for (const option of options) {
      const walk = copy(run);
      let from = -1;
      for (let d = 0; d < 48; d += 2) {
        const test = copy(walk);
        const fine =
          play(test, course, option, 1) !== null && findWay(test, course, ahead(run), 6) !== null;
        if (fine && from < 0) from = d;
        if (fine && d - from > b - a) [a, b, action] = [from, d, option];
        if (!fine) from = -1;
        if (play(walk, course, { kind: 'wait' }, 2) === null) break;
      }
    }
    const aim = Math.round((a + b) / 2 + noise() + (random() < lapse ? 14 : 0));
    idle(Math.max(0, aim));
    if (!run.dead && run.ground) act(action);
  }
  return run;
}
