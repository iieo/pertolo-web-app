import { describe, expect, it } from 'vitest';

import { type Claim, holds, Solver } from './engine';
import { PEOPLE, PLACES } from './cast';
import { makeCase, RECIPES } from './generate';
import { countedDay } from '../../kit/daily';
import { emptySave, readSave, savedRun, withRun, writeSave } from '../../kit/save';
import { checkSave, testSeeds } from '../../testing';
import { dossierOf } from './dossier';
import save, {
  complete,
  dailyRun,
  endlessRun,
  mayHint,
  newRun,
  type Run,
  shiftRun,
  storyRun,
} from './save';
import { solveStory, STORY } from './story';
import { hourName } from './tell';

/** Second solver that simply tries every evening, to check the fast one. */
function slowly(setup: ReturnType<typeof makeCase>): string[] {
  const { people, hours, places, claims } = setup;
  const found: string[] = [];
  const cells = people * hours;
  for (let culprit = 0; culprit < people; culprit++) {
    for (let way = 0; way < places ** cells; way++) {
      let rest = way;
      const evening = Array.from({ length: people }, () =>
        Array.from({ length: hours }, () => {
          const place = rest % places;
          rest = Math.floor(rest / places);
          return place;
        }),
      );
      if (!evening.every((row, i) => (row[setup.hour] === setup.place) === (i === culprit)))
        continue;
      if (claims.every((c) => c.by === culprit || holds(c, evening, culprit))) {
        found.push(`${culprit} ${JSON.stringify(evening)}`);
      }
    }
  }
  return found;
}

it('agrees with trying everything', () => {
  for (let seed = 0; seed < 40; seed++) {
    const it = makeCase(seed, 1 + (seed % 3));
    expect(slowly(it)).toEqual([`${it.culprit} ${JSON.stringify(it.evening)}`]);
  }
});

describe.each(RECIPES.map((recipe, i) => [i + 1, recipe] as const))('level %i', (level, recipe) => {
  it('makes fair cases with exactly one solution', () => {
    const chains: number[] = [];
    const culprits = new Array<number>(recipe.people).fill(0);
    let slowest = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const start = performance.now();
      const it = makeCase(seed, level);
      slowest = Math.max(slowest, performance.now() - start);
      const solver = new Solver(it);
      expect(solver.possible()).toEqual([it.culprit]);
      expect(solver.count(it.culprit)).toBe(1);
      expect(solver.evening(it.culprit)).toEqual(it.evening);
      culprits[it.culprit]!++;
      it.claims.forEach((claim: Claim) => {
        if (claim.by !== it.culprit) expect(holds(claim, it.evening, it.culprit)).toBe(true);
      });
      // The culprit lies about the hour of the crime.
      expect(it.claims.some((c) => c.by === it.culprit && !holds(c, it.evening, it.culprit))).toBe(
        true,
      );
      const lengths: number[] = [];
      for (let who = 0; who < it.people; who++) {
        expect(it.claims.some((claim) => claim.by === who)).toBe(true);
        const against = solver.contradiction(who);
        if (who === it.culprit) expect(against).toEqual([]);
        else {
          lengths.push(against.length);
          expect(solver.count(who, against)).toBe(0);
          for (const i of against) {
            expect(it.claims[i]!.by).not.toBe(who);
            expect(
              solver.count(
                who,
                against.filter((k) => k !== i),
              ),
            ).toBeGreaterThan(0);
          }
        }
      }
      chains.push(Math.max(...lengths));
      expect(it.claims.length).toBeLessThanOrEqual(recipe.claims);
    }
    expect(Math.max(...chains)).toBeLessThanOrEqual(recipe.chain[1]);
    expect(Math.min(...chains)).toBeGreaterThanOrEqual(recipe.chain[0]);
    // Nobody is guilty much more often than the others.
    expect(Math.max(...culprits)).toBeLessThan((60 / recipe.people) * 2.2);
    if (process.env.SHOW)
      process.stderr.write(`${level} slowest ${slowest.toFixed(0)} culprits ${culprits}\n`);
  });
});

describe('written cases', () => {
  it.each(STORY.map((story, i) => [story.title.en, i] as const))(
    '%s has one solution',
    (_, index) => {
      const story = solveStory(index);
      const solver = new Solver(story);
      expect(solver.possible()).toEqual([story.culprit]);
      expect(solver.count(story.culprit)).toBe(1);
      expect(
        story.claims.some((c) => c.by === story.culprit && !holds(c, story.evening, story.culprit)),
      ).toBe(true);
      for (const claim of story.claims) {
        if (claim.by !== story.culprit)
          expect(holds(claim, story.evening, story.culprit)).toBe(true);
      }
    },
  );

  it.each(STORY.map((story, i) => [story.title.en, i] as const))(
    '%s is solved by what the player can read, checked without the solver',
    (_, index) => {
      const { claims, words, suspects, spots, hours, place, hour, culprit } = dossierOf(
        storyRun(index),
        'de',
      );
      expect(words).toHaveLength(claims.length);
      const people = suspects.map((__, i) => i);
      for (const { by } of claims) expect(by === null || people.includes(by)).toBe(true);
      const ways = (who: number) => {
        const trusted = claims.filter((claim) => claim.by !== who);
        const trace = trusted.find((claim) => claim.kind === 'trace');
        let [all, away] = [1, 1];
        for (let h = 0; h < hours; h++) {
          const now = trusted.filter((c) => c.kind !== 'trace' && (!('hour' in c) || c.hour === h));
          let [fits, elsewhere] = [0, 0];
          for (let way = 0; way < spots.length ** people.length; way++) {
            const spot = people.map((i) => Math.floor(way / spots.length ** i) % spots.length);
            if (h === hour && !spot.every((s, i) => (s === place) === (i === who))) continue;
            const evening = spot.map((s) => Array.from({ length: hours }, () => s));
            if (!now.every((claim) => holds(claim, evening, who))) continue;
            fits++;
            if (trace?.kind === 'trace' && spot[who] !== trace.place) elsewhere++;
          }
          all *= fits;
          away *= elsewhere;
        }
        return trace ? all - away : all;
      };
      expect(people.filter((who) => ways(who) > 0)).toEqual([culprit]);
    },
  );

  it.each(['de', 'en'] as const)(
    '%s words name the hour, place and person of the claim',
    (locale) => {
      for (const story of STORY) {
        for (const [claim, de, en] of story.said) {
          const text = (locale === 'de' ? de : en).toLowerCase();
          if ('hour' in claim) expect(text).toContain(hourName(story.from, claim.hour, locale));
          if ('place' in claim) {
            const place = PLACES[story.scenes[claim.place]!]!;
            expect(text).toContain(place.at[locale].split(' ').at(-1)!.toLowerCase());
          }
          if ('who' in claim)
            expect(text).toContain(PEOPLE[story.cast[claim.who]!]!.name.toLowerCase());
        }
      }
    },
  );
});

describe('runs and progress', () => {
  it('saves survive a reload and stay small', () => {
    const run = {
      ...endlessRun(99, 13),
      cells: Array.from({ length: 18 }, () => ({ was: 1, not: [0, 2, 3, 4] })),
      heard: [0, 1, 2, 3, 4, 5],
      found: Array.from({ length: 30 }, () => [1, 2, 3, 4, 5]),
    };
    checkSave(save, { progress: save.newProgress(), run });
    expect(JSON.stringify(run).length).toBeLessThan(5000);
  });

  it('starts with the story, then the day, then the rest', () => {
    const today = '2026-12-28';
    let progress = save.newProgress();
    for (const index of [0, 1, 2]) {
      const run = newRun({ progress, seed: 1, today });
      expect(run).toMatchObject({ mode: 'story', index });
      progress = complete(progress, run, today);
    }
    const day = newRun({ progress, seed: 1, today });
    expect(day).toMatchObject({ mode: 'daily', day: today, level: 1 });
    progress = complete(progress, day, today);
    expect(progress.streak.count).toBe(1);
    expect(newRun({ progress, seed: 1, today })).toMatchObject({ mode: 'story', index: 3 });
    for (let i = 3; i < STORY.length; i++) progress = complete(progress, storyRun(i), today);
    expect(newRun({ progress, seed: 1, today }).mode).toBe('endless');
  });

  it('keeps the night shift between two cases', () => {
    const run = { ...endlessRun(7, 4, 2), wrong: [1] };
    const progress = complete(save.newProgress(), run, '2026-12-28');
    checkSave(save, { progress, run });
    const next = endlessRun(run.seed, 5, 2);
    expect(shiftRun(progress, 123)).toEqual(next);
    expect(shiftRun({ ...progress, shift: undefined }, 123)).toEqual(endlessRun(123));
  });

  it('still counts for its day when it is opened in time and reloaded after midnight', () => {
    const [day, next] = ['2026-12-28', '2026-12-29'];
    const reload = (run: Run) => {
      const text = writeSave(save, withRun(save, emptySave(save), run));
      return readSave(save, text).data.run!;
    };
    for (const start of [dailyRun(day)]) {
      const streak = { last: '2026-12-27', count: 3, best: 3 };
      const progress = { ...save.newProgress(), streak };
      const after = (run: Run) =>
        complete(progress, reload(run), countedDay(reload(run), streak, next));
      expect(after({ ...start, onTime: true }).streak).toEqual({ last: day, count: 4, best: 4 });
      expect(after(start).streak).toEqual(streak);
    }
  });

  it('gives one hint per case in the night shift, elsewhere as many as you like', () => {
    expect(mayHint(endlessRun(7))).toBe(true);
    expect(mayHint({ ...endlessRun(7), hints: [1] })).toBe(false);
    expect(mayHint({ ...storyRun(0), hints: [1] })).toBe(true);
  });

  it('every day of two years is fair and gets harder until Sunday', () => {
    const sizes = new Array<number>(8).fill(0);
    let day = '2026-12-28';
    for (let i = 0; i < 730; i++) {
      const run = dailyRun(day);
      const made = makeCase(run.seed, run.level, run.index, run.crime);
      expect(new Solver(made).possible()).toEqual([made.culprit]);
      sizes[run.level]! += made.claims.length;
      day = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    }
    expect(sizes[7]).toBeGreaterThan(sizes[1]! * 1.8);
  });

  it('keeps an unfinished case when another one is opened', () => {
    const open = { ...dailyRun('2026-12-28'), heard: [1] };
    const before = withRun(save, emptySave(save), open);
    const data = withRun(save, before, storyRun(0));
    expect(savedRun(save, data, dailyRun('2026-12-28'))).toEqual(open);
    expect(withRun(save, data, open).parked).toEqual([]);
  });

  it('saves endless cases of every seed', () => {
    for (const seed of testSeeds()) {
      const run = endlessRun(seed, 3, 2);
      checkSave(save, { progress: save.newProgress(), run });
    }
  });
});
