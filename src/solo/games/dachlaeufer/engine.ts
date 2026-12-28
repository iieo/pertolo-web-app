import type { Course, Hazard, Surface, HazardKind } from './course';

/** One texel of the picture is one unit. The runner is 21 units high, 16 units are one metre. */
export const METRE = 16;
export const DISTRICT = 350 * METRE;
export const DISTRICTS = 6;

const START_SPEED = 88;
const TOP_SPEED = 172;
/** Units after which about two thirds of the speed are gained. */
const SPEED_WAY = 15_000;
/** Very long runs keep getting a little faster. The tests prove every piece up to here. */
const MORE_SPEED = 24;

const JUMP = 235;
const SECOND_JUMP = 205;
const RISE = 640;
const FALL = 900;
/** A short tap ends the rise here, so holding decides the height. */
const CUT = 95;
const MIN_RISE = 0.05;
const BOUNCE = 330;
const DIVE = -430;
const GLIDE = -42;
const GLIDE_TIME = 1.1;

export const COYOTE = 0.1;
export const BUFFER = 0.14;
const SLIDE = 0.5;
const SLIDE_MAX = 0.95;
/** Feet this far below an edge still get pulled up. */
const LEDGE = 12;
export const LOOSE_TIME = 0.42;
const RESCUE = 1.25;

const HALF = 4;
export const TALL = 21;
export const LOW = 10;

export const speedAt = (x: number) =>
  TOP_SPEED -
  (TOP_SPEED - START_SPEED) * Math.exp(-Math.max(0, x) / SPEED_WAY) +
  Math.min(MORE_SPEED, Math.max(0, x) / 4000);

export const districtAt = (x: number) => Math.floor(Math.max(0, x) / DISTRICT);

export interface Skills {
  double: boolean;
  umbrella: boolean;
  charm: boolean;
  magnet: boolean;
}

export type Death = 'fall' | 'wall' | 'hit';

/** Everything that changes. The course itself only depends on seed and place. */
export interface Runner {
  x: number;
  h: number;
  vy: number;
  ground: boolean;
  /** Time since the runner left the ground, or since the jump. */
  air: number;
  coyote: number;
  buffer: number;
  rising: boolean;
  doubled: boolean;
  glide: number;
  /** Time left and time spent sliding. */
  slide: number;
  slid: number;
  diving: boolean;
  /** The last loose roof that was touched and where. */
  loose: number;
  looseAt: number;
  rescue: number;
  safe: number;
  charm: boolean;
  dead: Death | null;
  /** Lanterns and cats that are taken, only the ones still near. */
  taken: number[];
  lanterns: number;
  cats: number[];
  jumps: number;
  slides: number;
  bounces: number;
  highs: number;
  lessons: number;
}

export interface Input {
  /** Set for one step when the finger goes down. */
  press: boolean;
  held: boolean;
  /** Set for one step by a swipe, or as long as the slide button is down. */
  slide: boolean;
}

export type GameEvent =
  | { kind: 'jump' | 'double' | 'land' | 'slide' | 'bounce' | 'rescue' | 'dead' | 'crack' }
  | { kind: 'lantern'; x: number; h: number }
  | { kind: 'cat'; cat: number };

export const NO_INPUT: Input = { press: false, held: false, slide: false };

export function newRunner(x: number, h: number, skills: Skills): Runner {
  return {
    x,
    h,
    vy: 0,
    ground: true,
    air: 0,
    coyote: 0,
    buffer: 0,
    rising: false,
    doubled: false,
    glide: 0,
    slide: 0,
    slid: 0,
    diving: false,
    loose: -1,
    looseAt: 0,
    rescue: 0,
    safe: 0,
    charm: skills.charm,
    dead: null,
    taken: [],
    lanterns: 0,
    cats: [],
    jumps: 0,
    slides: 0,
    bounces: 0,
    highs: 0,
    lessons: 0,
  };
}

export const heightOn = (s: Surface, x: number) =>
  s.x1 === s.x0
    ? s.h0
    : s.h0 + (s.h1 - s.h0) * Math.min(1, Math.max(0, (x - s.x0) / (s.x1 - s.x0)));

/** How far a loose roof has sunk, null while it still holds. */
export function sunk(run: Runner, s: Surface): number | null {
  if (s.kind !== 'loose' || run.loose !== s.id) return null;
  const time = (run.x - run.looseAt) / speedAt(run.x) - LOOSE_TIME;
  return time <= 0 ? null : time * time * 420;
}

/** Things that move only depend on the runner's place, so every course can be proven. */
export function placeOf(hazard: Hazard, x: number): { x: number; lo: number; hi: number } {
  const { lo, hi } = hazard;
  if (hazard.kind === 'barrel') {
    const at = hazard.x + 0.5 * Math.min(hazard.x - x, hazard.reach);
    return { x: at, lo, hi };
  }
  if (hazard.kind === 'crow') {
    const at = hazard.x + 0.35 * (hazard.x - x);
    return { x: at, lo, hi };
  }
  return { x: hazard.x, lo, hi };
}

function touched(run: Runner, course: Course, tall: number): Hazard | null {
  for (let i = course.firstHazard(run.x - 60); i < course.hazards.length; i++) {
    const hazard = course.hazards[i]!;
    if (hazard.x > run.x + 60) break;
    const at = placeOf(hazard, run.x);
    if (
      Math.abs(at.x - run.x) < hazard.w / 2 + HALF - 2 &&
      run.h < at.hi - 1 &&
      run.h + tall > at.lo + 1
    )
      return hazard;
  }
  return null;
}

export const heightOf = (run: Runner) => (run.slide > 0 ? LOW : TALL);

/** What the runner is caught on right now. */
export const hitBy = (run: Runner, course: Course): HazardKind | null =>
  touched(run, course, heightOf(run))?.kind ?? null;

/** Advances the runner in place. `emit` gets what the picture and the sound should show. */
export function step(
  run: Runner,
  course: Course,
  skills: Skills,
  input: Input,
  dt: number,
  emit?: (event: GameEvent) => void,
): void {
  if (run.dead) {
    run.vy = Math.max(-360, run.vy - FALL * dt);
    run.h += run.vy * dt;
    return;
  }
  const x0 = run.x;
  const h0 = run.h;
  run.x += speedAt(run.x) * dt;
  course.reach(run.x + 900);

  if (input.press) run.buffer = BUFFER;
  else run.buffer = Math.max(0, run.buffer - dt);
  run.safe = Math.max(0, run.safe - dt);

  if (run.rescue > 0) {
    fly(run, course, dt);
    collect(run, course, skills, emit);
    return;
  }

  const wasAir = run.air;
  if (run.ground) run.air = 0;
  else {
    run.air += dt;
    run.coyote = Math.max(0, run.coyote - dt);
  }

  // A held button slides once, not for ever.
  if (!input.slide && run.slide <= 0) run.slid = 0;
  if (input.slide && run.slide <= 0 && run.slid === 0 && run.ground) {
    run.slide = SLIDE;
    run.slides++;
    emit?.({ kind: 'slide' });
  } else if (input.slide && !run.ground && !run.diving) {
    run.diving = true;
    run.rising = false;
    run.vy = Math.min(run.vy, DIVE);
  }
  if (run.slide > 0) {
    run.slid += dt;
    run.slide -= dt;
    if (input.slide && run.slid < SLIDE_MAX) run.slide = Math.max(run.slide, 0.05);
    // Nobody stands up into a washing line.
    if (run.slide <= 0 && touched({ ...run, slide: 0 }, course, TALL)) run.slide = 0.03;
  }

  if (run.buffer > 0) {
    const mayStand = run.slide <= 0 || !touched(run, course, TALL + 6);
    if ((run.ground || run.coyote > 0) && mayStand) {
      leap(run, JUMP);
      run.jumps++;
      emit?.({ kind: 'jump' });
    } else if (!run.ground && run.coyote <= 0 && skills.double && !run.doubled) {
      leap(run, SECOND_JUMP);
      run.doubled = true;
      run.jumps++;
      emit?.({ kind: 'double' });
    }
  }

  if (!run.ground) {
    if (run.rising && !input.held && run.air > MIN_RISE) {
      run.vy = Math.min(run.vy, CUT);
      run.rising = false;
    }
    if (run.vy <= 0) run.rising = false;
    run.vy -= (run.vy > 0 ? RISE : FALL) * dt;
    if (skills.umbrella && input.held && run.vy < GLIDE && run.glide < GLIDE_TIME && !run.diving) {
      run.glide += dt;
      run.vy = GLIDE;
    }
    run.vy = Math.max(run.vy, -520);
    run.h += run.vy * dt;
  }

  move(run, course, x0, h0, wasAir, emit);
  if (run.dead === null && run.safe <= 0 && touched(run, course, heightOf(run))) {
    end(run, course, 'hit', emit);
  }
  if (run.dead === null && run.h < course.floorAt(run.x) - 70) end(run, course, 'fall', emit);
  collect(run, course, skills, emit);
}

function leap(run: Runner, power: number) {
  run.vy = power;
  run.ground = false;
  run.rising = true;
  run.air = 0;
  run.coyote = 0;
  run.buffer = 0;
  run.slide = 0;
  run.diving = false;
}

function move(
  run: Runner,
  course: Course,
  x0: number,
  h0: number,
  wasAir: number,
  emit?: (event: GameEvent) => void,
) {
  let best: Surface | null = null;
  let bestHeight = -Infinity;
  for (let i = course.firstSurface(run.x - 40); i < course.surfaces.length; i++) {
    const s = course.surfaces[i]!;
    if (s.x0 > run.x + 20) break;
    if (s.x1 < run.x - 3) continue;
    const sinking = sunk(run, s);
    if (sinking !== null && sinking > 4) continue;
    const solid = s.kind !== 'thin' && s.kind !== 'rope';
    // The front of a wall. Only the step in which the runner reaches it counts.
    if (solid && x0 + HALF < s.x0 && run.x + HALF >= s.x0) {
      const missing = s.h0 - run.h;
      if (missing > 0 && missing <= LEDGE && run.vy <= 60) {
        run.h = s.h0;
        run.vy = Math.min(0, run.vy);
        best = s;
        bestHeight = s.h0;
        continue;
      }
      if (missing > LEDGE && run.safe <= 0) {
        if (s.kind !== 'block' || run.h + heightOf(run) > s.floor + 1) {
          end(run, course, missing > 30 ? 'fall' : 'wall', emit);
          return;
        }
      } else if (missing > 0) {
        // Rising along the edge: over it, never into it.
        run.h = s.h0 + 0.01;
      }
    }
    if (run.x < s.x0 - HALF || run.x > s.x1 + 3) continue;
    const now = heightOn(s, run.x);
    const before = heightOn(s, x0);
    const stands = run.ground && Math.abs(now - h0) < 6;
    const lands = !run.ground && run.vy <= 0 && h0 >= before - 2.5 && run.h <= now;
    if ((stands || lands) && now > bestHeight) {
      best = s;
      bestHeight = now;
    }
  }
  if (best) {
    const landed = !run.ground;
    run.h = bestHeight;
    if (best.kind === 'awning') {
      leap(run, BOUNCE);
      run.rising = false;
      run.doubled = false;
      run.glide = 0;
      run.bounces++;
      emit?.({ kind: 'bounce' });
      return;
    }
    run.ground = true;
    run.vy = 0;
    run.doubled = false;
    run.glide = 0;
    if (best.kind === 'loose' && run.loose !== best.id) {
      run.loose = best.id;
      run.looseAt = run.x;
      emit?.({ kind: 'crack' });
    }
    if (landed) {
      if (best.kind === 'thin' || best.kind === 'rope') run.highs++;
      if (run.diving) {
        run.slide = SLIDE;
        run.slid = 0;
        run.slides++;
        emit?.({ kind: 'slide' });
      } else if (wasAir > 0.12) emit?.({ kind: 'land' });
    }
    run.diving = false;
  } else if (run.ground) {
    run.ground = false;
    run.air = 0;
    run.coyote = COYOTE;
    run.slide = 0;
    run.vy = 0;
  }
}

function end(run: Runner, course: Course, death: Death, emit?: (event: GameEvent) => void) {
  if (run.charm) {
    run.charm = false;
    run.rescue = RESCUE;
    run.ground = false;
    run.slide = 0;
    run.diving = false;
    run.rising = false;
    emit?.({ kind: 'rescue' });
    return;
  }
  run.dead = death;
  run.ground = false;
  run.slide = 0;
  run.vy = death === 'fall' ? run.vy : 130;
  emit?.({ kind: 'dead' });
}

/** The charm lifts the runner up and sets him down on the next good roof. */
function fly(run: Runner, course: Course, dt: number) {
  run.rescue -= dt;
  const goal = course.topBetween(run.x - 10, run.x + 110) + 34;
  run.h += (goal - run.h) * Math.min(1, dt * 7);
  run.vy = 0;
  // Never let go over a gap.
  if (run.rescue <= 0 && !course.solidBetween(run.x, run.x + 50)) run.rescue = 0.02;
  if (run.rescue <= 0) {
    run.rescue = 0;
    run.safe = 0.9;
    run.coyote = 0;
    run.doubled = false;
  }
}

function collect(run: Runner, course: Course, skills: Skills, emit?: (event: GameEvent) => void) {
  const reach = skills.magnet ? 30 : 9;
  const middle = run.h + heightOf(run) / 2;
  for (let i = course.firstPickup(run.x - 34); i < course.pickups.length; i++) {
    const item = course.pickups[i]!;
    if (item.x > run.x + 34) break;
    if (run.taken.includes(item.id)) continue;
    const wide = item.cat === undefined ? reach : 10;
    if (Math.abs(item.x - run.x) > wide || Math.abs(item.h - middle) > wide + 5) continue;
    run.taken.push(item.id);
    if (run.taken.length > 60) run.taken.shift();
    if (item.cat === undefined) {
      run.lanterns++;
      emit?.({ kind: 'lantern', x: item.x, h: item.h });
    } else {
      run.cats.push(item.cat);
      emit?.({ kind: 'cat', cat: item.cat });
    }
  }
}

/** Height above the start of a full jump after `time` seconds. */
export function jumpHeight(time: number, power = JUMP): number {
  const top = power / RISE;
  if (time <= top) return power * time - (RISE / 2) * time * time;
  return (power * power) / (2 * RISE) - (FALL / 2) * (time - top) ** 2;
}

export const metres = (run: { x: number }, from = 0) =>
  Math.max(0, Math.floor((run.x - from) / METRE));
