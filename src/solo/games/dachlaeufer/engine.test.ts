import { describe, expect, it } from 'vitest';

import { simulate } from '../../testing';
import { DT, findWay, PLAIN, play, playHuman } from './bot';
import { Course } from './course';
import {
  DISTRICT,
  DISTRICTS,
  type GameEvent,
  heightOn,
  hitBy,
  type Input,
  metres,
  newRunner,
  NO_INPUT,
  type Runner,
  type Skills,
  speedAt,
  step,
} from './engine';
import { CATS, type Piece, PIECES, WELCOME } from './pieces';
import { gameTexts } from './i18n';
import { createRandom } from '../../kit/random';

const PLACES = [0, 3000, 9000, 20_000, 45_000, 96_000];

function standAt(course: Course, x: number, skills = PLAIN): Runner {
  const s = course.surfaces.findLast((one) => one.kind === 'roof' && one.x0 <= x && one.x1 >= x)!;
  return newRunner(x, heightOn(s, x), skills);
}

/** One piece of its own for a single rule. */
const only = (make: Piece['make'], from = 0) =>
  new Course(5, from, false, [{ id: 'test', from: 0, weight: 1, make }]);

function run(
  course: Course,
  input: (time: number, runner: Runner) => Partial<Input>,
  seconds: number,
  skills: Skills = PLAIN,
) {
  const runner = standAt(course, course.from + 10, skills);
  const events: GameEvent[] = [];
  let now: Partial<Input> = {};
  simulate(
    runner,
    (world, dt) => step(world, course, skills, { ...NO_INPUT, ...now }, dt, (e) => events.push(e)),
    seconds,
    (world, time) => {
      now = input(time, world);
      return world.dead !== null;
    },
  );
  return { runner, events, kinds: events.map((e) => e.kind) };
}

describe('pieces', () => {
  for (const piece of [...PIECES, WELCOME]) {
    it(`${piece.id} can be passed at every speed, deciding only every 100 ms`, () => {
      const failed: string[] = [];
      PLACES.forEach((from, place) => {
        for (let seed = 1; seed <= 6; seed++) {
          const course = new Course(seed * 31 + place, from, false, [piece]);
          course.reach(from + 3000);
          const { x } = course.pieces[0]!;
          for (const phase of [0, 1, 2, 3, 4, 5]) {
            const start = standAt(course, x - 60 + (phase * speedAt(from)) / 60);
            if (!findWay(start, course, course.pieces[1]!.x + 20, 6))
              failed.push(`${from}/${seed}/${phase}`);
          }
        }
      });
      expect(failed).toEqual([]);
    });
  }

  it('every cat can be reached without the double jump, and running past it is safe', () => {
    const cat = PIECES.find((piece) => piece.id === 'cat')!;
    for (const from of PLACES) {
      const course = new Course(3, from, false, [cat]);
      const start = standAt(course, course.pieces[0]!.x - 40);
      const goal = course.pieces[1]!.x;
      expect(findWay(start, course, goal, 3, (runner) => runner.cats.length > 0)).not.toBeNull();
      expect(findWay(start, course, goal, 3)).toEqual([]);
    }
  });
});

describe('whole courses', () => {
  it('can be run for 4 km', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const course = new Course(seed * 977, 0, seed === 1);
      let runner = standAt(course, 10);
      while (runner.x < 64_000) {
        course.reach(runner.x + 3000);
        const goal = course.pieces.find((piece) => piece.x > runner.x + 700)!.x + 18;
        const way = findWay(runner, course, goal, 6);
        expect(way, `seed ${seed} at ${Math.round(runner.x)}`).not.toBeNull();
        const next = { ...runner };
        for (const { action, x } of way!) {
          while (next.x < x - 0.01) step(next, course, PLAIN, NO_INPUT, DT);
          play(next, course, action, 1);
        }
        while (next.x < goal || !next.ground) step(next, course, PLAIN, NO_INPUT, DT);
        expect(next.dead).toBeNull();
        runner = { ...next, taken: [] };
      }
    }
  });

  it('is the same for one seed however it is built', () => {
    const a = new Course(77);
    const b = new Course(77);
    a.reach(30_000);
    for (let x = 0; x <= 30_000; x += 137) b.reach(x);
    expect(b.surfaces.slice(0, 200)).toEqual(a.surfaces.slice(0, 200));
    expect(b.pickups.slice(0, 200)).toEqual(a.pickups.slice(0, 200));
    expect(new Course(78).surfaces.slice(0, 40)).not.toEqual(a.surfaces.slice(0, 40));
  });

  it('shows every piece and every cat sooner or later, lists stay sorted', () => {
    const pieces = new Set<string>();
    const cats = new Set<number>();
    let lanterns = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const course = new Course(seed);
      course.reach(DISTRICT * 9);
      course.pieces.forEach((piece) => pieces.add(piece.id));
      course.pickups.forEach((item) => item.cat !== undefined && cats.add(item.cat));
      lanterns += course.pickups.length;
      for (const list of [course.surfaces.map((s) => s.x0), course.hazards.map((s) => s.x)])
        expect([...list].sort((a, b) => a - b)).toEqual(list);
    }
    expect([...pieces].sort()).toEqual(PIECES.map((piece) => piece.id).sort());
    expect(cats.size).toBe(CATS);
    const per100 = lanterns / 30 / ((DISTRICT * 9) / 1600);
    expect(per100).toBeGreaterThan(8);
    expect(per100).toBeLessThan(30);
  });
});

describe('fair fingers', () => {
  it('holding jumps higher than tapping', () => {
    const flat = only((b) => b.run(3));
    const top = (hold: number) => {
      let best = 0;
      run(
        flat,
        (time, runner) => {
          best = Math.max(best, runner.h);
          return { press: time < 0.01, held: time < hold };
        },
        1,
      );
      return best;
    };
    expect(top(0.03)).toBeGreaterThan(14);
    expect(top(0.03)).toBeLessThan(24);
    expect(top(1)).toBeGreaterThan(40);
  });

  it('forgives a jump just behind the edge', () => {
    const course = only((b) => b.gap(0.45));
    const edge = course.surfaces.find((s, i) => course.surfaces[i + 1]!.x0 > s.x1 + 5)!.x1;
    const jump = (late: number) =>
      run(
        course,
        (_, runner) => ({ press: Math.abs(runner.x - edge - late) < 0.8, held: true }),
        3.2,
      );
    expect(jump(5).kinds).toContain('jump');
    expect(jump(16).kinds).not.toContain('jump');
  });

  it('remembers a tap just before landing', () => {
    const flat = only((b) => b.run(3));
    const { runner } = run(
      flat,
      (time) => ({
        press: time < 0.01 || Math.abs(time - 0.58) < 0.005,
        held: time > 0.5 || time < 0.4,
      }),
      1,
    );
    expect(runner.jumps).toBe(2);
  });

  it('nobody stands up below a washing line, and a tap there waits', () => {
    const course = only((b) => b.over(20));
    const line = course.hazards[0]!;
    const { runner, kinds } = run(
      course,
      (_, r) => ({
        slide: Math.abs(r.x - line.x + 48) < 0.8,
        press: Math.abs(r.x - line.x + 4) < 0.8,
        held: true,
      }),
      (line.x + 60) / speedAt(0),
    );
    expect(runner.dead).toBeNull();
    expect(kinds).toContain('slide');
  });

  it('a swipe in the air dives and slides on', () => {
    const flat = only((b) => b.run(3));
    const { runner, kinds } = run(
      flat,
      (time) => ({
        press: time < 0.01,
        held: true,
        slide: Math.abs(time - 0.12) < 0.005,
      }),
      0.4,
    );
    expect(kinds).toEqual(['jump', 'slide']);
    expect(runner.slide).toBeGreaterThan(0);
  });
});

describe('ends and helpers', () => {
  it('ends in a gap, at a wall and at a line', () => {
    const wait = () => ({});
    expect(
      run(
        only((b) => b.gap(0.4)),
        wait,
        9,
      ).runner.dead,
    ).toBe('fall');
    expect(
      run(
        only((b) => b.block(27)),
        wait,
        9,
      ).runner.dead,
    ).toBe('wall');
    expect(
      run(
        only((b) => b.over(15)),
        wait,
        9,
      ).runner.dead,
    ).toBe('hit');
  });

  it('the charm saves once from every kind of end and sets down safely', () => {
    const makers: Piece['make'][] = [
      (b) => b.gap(0.5),
      (b) => b.block(27),
      (b) => b.over(15),
      (b) => (b.run(0.6), b.crow(), b.run(0.5)),
    ];
    for (const make of makers) {
      for (const from of PLACES) {
        const course = only((b) => (make(b), b.run(2)), from);
        const { kinds, runner } = run(course, () => ({}), 30, { ...PLAIN, charm: true });
        expect(kinds.filter((kind) => kind === 'rescue')).toHaveLength(1);
        expect(kinds.at(-1)).toBe('dead');
        expect(runner.x - from).toBeGreaterThan(course.pieces[1]!.x - from + 30);
      }
    }
  });

  it('the second jump needs its skill and works once', () => {
    const flat = only((b) => b.run(3));
    const twice = (skills: Skills) =>
      run(
        flat,
        (time) => ({ press: [0, 0.25, 0.45].some((t) => Math.abs(t - time) < 0.005), held: true }),
        0.6,
        skills,
      ).kinds;
    expect(twice({ ...PLAIN, double: true })).toEqual(['jump', 'double']);
    expect(twice(PLAIN)).toEqual(['jump']);
  });

  it('the umbrella makes a jump longer', () => {
    const flat = only((b) => b.run(3));
    const air = (skills: Skills) => {
      let last = 0;
      run(
        flat,
        (time, r) => {
          if (!r.ground) last = time;
          return { press: time < 0.01, held: true };
        },
        2,
        skills,
      );
      return last;
    };
    expect(air({ ...PLAIN, umbrella: true })).toBeGreaterThan(air(PLAIN) + 0.3);
  });

  it('nobody passes a gap by doing nothing for long', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { runner } = run(new Course(seed), () => ({}), 60);
      expect(metres(runner)).toBeLessThan(150);
    }
  });
});

describe('balance', () => {
  // With 11 courses each and no early end the medians are about 140, 310 and 760 metres.
  it('better players come clearly further, beginners get past the start', () => {
    const median = (spread: number, lapse: number) => {
      const ways = Array.from({ length: 9 }, (_, i) => {
        const course = new Course(4000 + i);
        const person = { spread, lapse, until: 9600 };
        return metres(playHuman(standAt(course, 10), course, PLAIN, person, createRandom(i + 1)));
      });
      return ways.sort((a, b) => a - b)[4]!;
    };
    const beginner = median(5, 0.06);
    const good = median(2, 0.005);
    expect(beginner).toBeGreaterThan(50);
    expect(beginner).toBeLessThan(450);
    expect(good).toBeGreaterThan(beginner * 1.5);
  }, 120_000);
});

it('knows what the runner was caught on', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    const from = (seed % DISTRICTS) * DISTRICT;
    const course = new Course(seed, from);
    course.reach(from + 4000);
    for (const hazard of course.hazards) {
      const runner = newRunner(hazard.x, hazard.lo, PLAIN);
      expect(hitBy(runner, course)).not.toBeNull();
      kinds.add(hitBy(runner, course)!);
    }
  }
  expect([...kinds].sort()).toEqual(['barrel', 'crow', 'icicle', 'over']);
  for (const t of Object.values(gameTexts)) {
    expect(t.hitTips.barrel).toMatch(/Spring|Jump/);
    expect(t.hitTips.icicle).toMatch(/Spring|Jump/);
  }
});
