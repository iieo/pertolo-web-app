import type { Course } from './course';
import { newRunner, type Runner, type Skills, speedAt } from './engine';
import type { New } from './i18n';

/** The three stops of the first run: where the world waits, and what sets it going again. */
export interface Lesson {
  x: number;
  needs: 'jump' | 'slide';
  /** Where to begin again after a fall. */
  from: number;
}

export function lessonsOf(course: Course): { list: Lesson[]; end: number } {
  if (!course.welcome) return { list: [], end: 0 };
  course.reach(3000);
  const list: Lesson[] = [];
  const roofs = course.surfaces.filter((s) => s.kind === 'roof');
  for (let i = 0; list.length < 2; i++) {
    const edge = roofs[i]!.x1;
    if (roofs[i + 1]!.x0 > edge + 5) list.push({ x: edge - 9, needs: 'jump', from: edge - 110 });
  }
  const line = course.hazards[0]!;
  list.push({ x: line.x - 34, needs: 'slide', from: line.x - 130 });
  return { list, end: line.x + 60 };
}

export interface World {
  runner: Runner;
  course: Course;
  lessons: { list: Lesson[]; end: number };
}

export function passLesson(world: World) {
  world.runner.lessons++;
}

/** Back in front of the lesson that went wrong. Lanterns stay. */
export function backToLesson(world: World, skills: Skills) {
  const { runner, lessons } = world;
  const last = Math.max(0, runner.lessons - 1);
  world.runner = {
    ...newRunner(lessons.list[last]!.from, 0, skills),
    lanterns: runner.lanterns,
    taken: runner.taken,
    lessons: last,
  };
}

/** The next thing ahead that nobody has explained yet. */
export function newsAhead(run: Runner, course: Course, seen: ReadonlySet<string>): New | null {
  const to = run.x + speedAt(run.x) * 1.7;
  for (let i = course.firstHazard(run.x + 20); i < course.hazards.length; i++) {
    const hazard = course.hazards[i]!;
    if (hazard.x > to) break;
    if (!seen.has(hazard.kind)) return hazard.kind;
  }
  for (let i = course.firstSurface(run.x); i < course.surfaces.length; i++) {
    const s = course.surfaces[i]!;
    if (s.x0 > to) break;
    if (s.x0 > run.x + 20 && s.kind !== 'roof' && !seen.has(s.kind)) return s.kind;
  }
  for (let i = course.firstPickup(run.x + 20); i < course.pickups.length; i++) {
    const item = course.pickups[i]!;
    if (item.x > to) break;
    if (item.cat !== undefined && !seen.has('cat')) return 'cat';
  }
  return null;
}
