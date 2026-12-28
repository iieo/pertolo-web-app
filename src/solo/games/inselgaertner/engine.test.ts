import { describe, expect, it } from 'vitest';

import { countedDay } from '../../kit/daily';
import { emptySave, readSave, savedRun, withRun, writeSave } from '../../kit/save';
import { checkSave, testSeeds } from '../../testing';
import {
  type Board,
  changes,
  greedyBot,
  isFree,
  type Kind,
  KINDS,
  makeIsland,
  plannerBot,
  play,
  playOut,
  pointsAt,
  progressOf,
  randomBot,
  replay,
  scoreOf,
  SIDES,
  startGame,
  stepsOf,
  totalOf,
  type Wish,
} from './engine';
import { GUESTS, wishText } from './i18n';
import { dailyPlan, ISLANDS } from './islands';
import save, {
  complete,
  dailyRun,
  freeRun,
  gameOf,
  goalsOf,
  GOALS,
  isOpen,
  islandRun,
  newRun,
  type Run,
  starSum,
} from './save';

/** One field in the middle and six around it. */
const flower = (middle: Kind, ring: (Kind | null)[], grounds: string[] = []) => {
  const cells = [[0, 0], ...SIDES].map(([q, r], i) => ({
    q: q!,
    r: r!,
    season: 0,
    ground: (grounds[i] ?? 'grass') as 'grass' | 'rock' | 'spring',
  }));
  const around = cells.map((a) =>
    SIDES.map(([dq, dr]) => cells.findIndex((b) => b.q === a.q + dq && b.r === a.r + dr)),
  );
  const board: Board = [middle, ...Array.from({ length: 6 }, (_, i) => ring[i] ?? null)];
  return { island: { cells, around }, board };
};
const worth = (middle: Kind, ring: (Kind | null)[], grounds?: string[]) => {
  const { island, board } = flower(middle, ring, grounds);
  return pointsAt(island, board, 0);
};

describe('points', () => {
  it('every kind follows its rule', () => {
    expect(worth('tree', ['tree', 'tree', 'house'])).toBe(2);
    expect(worth('flowers', ['tree', 'tree', 'house', 'flowers'])).toBe(2);
    expect(worth('hive', ['flowers', 'flowers', 'hive'])).toBe(2);
    expect(worth('house', ['tree', 'flowers', 'pond'])).toBe(9);
    expect(worth('house', ['tree', 'tree', 'house'])).toBe(1);
    expect(worth('pond', ['pond', null, null], ['grass', 'grass', 'rock', 'spring'])).toBe(5);
    expect(worth('field', ['field', null, null, 'field'])).toBe(5);
    expect(worth('field', ['field', 'field'])).toBe(2);
    expect(worth('mill', ['field', 'field', 'tree'])).toBe(3);
    expect(worth('lantern', ['tree', 'tree', 'tree'])).toBe(3);
    expect(worth('lantern', Array<Kind>(6).fill('tree'))).toBe(10);
  });

  it('the preview is exactly what the score changes by', () => {
    for (let seed = 0; seed < 30; seed++) {
      let game = startGame(seed, ISLANDS[9]!.plan);
      while (!game.over) {
        const at = game.island.cells.findIndex((_, i) => isFree(game, i));
        const by = changes(game.island, game.board, at, game.hand[0]!).reduce(
          (s, c) => s + c.by,
          0,
        );
        const next = play(game, { type: 'place', slot: 0, at })!;
        const before = totalOf(game.island, game.board);
        expect(totalOf(next.island, next.board) - before).toBe(by);
        game = next;
      }
    }
  });
});

describe('islands', () => {
  it('always leave room for every tile and are in one piece', () => {
    const plans = [
      ...ISLANDS.map((level) => level.plan),
      ...Array.from({ length: 40 }, (_, i) => dailyPlan(i)),
    ];
    for (const plan of plans) {
      for (let seed = 0; seed < 40; seed++) {
        const island = makeIsland(seed, plan);
        expect(island.cells).toHaveLength(plan.start + plan.grow * (plan.seasons - 1));
        for (let season = 0; season < plan.seasons; season++) {
          const room = island.cells.filter(
            (c) => c.season <= season && c.ground === 'grass',
          ).length;
          expect(room).toBeGreaterThan(plan.perSeason * (season + 1));
        }
        const seen = new Set([0]);
        for (const i of seen) island.around[i]!.forEach((j) => j >= 0 && seen.add(j));
        expect(seen.size).toBe(island.cells.length);
      }
    }
  });

  it('the same moves always give the same game, and wrong ones change nothing', () => {
    const { plan } = ISLANDS[4]!;
    const game = startGame(7, plan);
    const moves = [
      { type: 'swap' as const },
      { type: 'swap' as const },
      {
        type: 'place' as const,
        slot: 0,
        at: game.island.cells.findIndex((_, i) => isFree(game, i)),
      },
    ];
    expect(replay(7, plan, moves)).toEqual(replay(7, plan, moves));
    expect(replay(7, plan, moves).step).toBe(1);
    expect(play(game, { type: 'place', slot: 0, at: 999 })).toBeNull();
    expect(
      play(game, { type: 'place', slot: 5, at: moves[2]!.type === 'place' ? 0 : 0 }),
    ).toBeNull();
  });

  it('thinking clearly beats luck, planning beats taking', () => {
    for (const { plan, goals } of ISLANDS) {
      const mean = (bot: typeof randomBot, n: number) => {
        let sum = 0;
        for (let seed = 0; seed < n; seed++) sum += scoreOf(playOut(seed, plan, bot));
        return sum / n;
      };
      const luck = mean(randomBot, 30);
      const greedy = mean(greedyBot, 30);
      expect(greedy).toBeGreaterThan(luck * 1.5);
      expect(goals[0]).toBeGreaterThan(luck * 1.1);
      expect(goals[1]).toBeLessThan(greedy * 1.1);
    }
    const { plan } = ISLANDS[1]!;
    const total = (bot: typeof randomBot) =>
      Array.from({ length: 10 }, (_, s) => scoreOf(playOut(s, plan, bot))).reduce((a, b) => a + b);
    expect(total(plannerBot)).toBeGreaterThan(total(greedyBot));
  }, 60_000);

  it('the first star of every island is within reach of simple play', () => {
    for (const { plan, goals } of ISLANDS) {
      const wins = Array.from({ length: 40 }, (_, seed) =>
        scoreOf(playOut(seed, plan, greedyBot)),
      ).filter((score) => score >= goals[0]).length;
      expect(wins).toBeGreaterThanOrEqual(30);
    }
  }, 60_000);

  it('only wishes for things that the island has', () => {
    const { plan } = ISLANDS.find((island) => !island.plan.kinds.includes('tree'))!;
    for (let seed = 1; seed <= 100; seed++) {
      let game = startGame(seed, plan);
      while (!game.over) {
        for (const { wish } of game.wishes) {
          expect(plan.kinds).toContain(wish.kind);
          if (wish.type === 'beside') expect(plan.kinds).toContain(wish.beside);
        }
        game = play(
          game,
          greedyBot(game, () => 0.5),
        )!;
      }
    }
  }, 60_000);

  it('every wish has a sentence, starts open and can be reached', () => {
    const texts = new Set<string>();
    for (const { plan } of ISLANDS) {
      for (let seed = 0; seed < 25; seed++) {
        let game = startGame(seed, plan);
        let season = -1;
        const random = () => 0.5;
        while (!game.over) {
          if (game.season !== season) {
            season = game.season;
            expect(game.wishes).toHaveLength(2);
            for (const { wish, done } of game.wishes) {
              const { have, need } = progressOf(game.island, game.board, wish as Wish);
              expect(done || have < need).toBe(true);
              for (const locale of ['de', 'en'] as const) texts.add(wishText(wish, locale));
            }
          }
          game = play(game, greedyBot(game, random))!;
        }
        expect(game.step).toBe(stepsOf(plan));
      }
    }
    for (const text of texts) expect(text).not.toMatch(/undefined|NaN|[–—]/);
    expect(KINDS.length).toBe(8);
  }, 60_000);
});

describe('runs and progress', () => {
  const today = '2026-12-28';
  const finished = (run: ReturnType<typeof islandRun>) => {
    const game = playOut(
      run.seed,
      run.mode === 'island' ? ISLANDS[run.island]!.plan : dailyPlan(run.seed),
      greedyBot,
    );
    return { run, game };
  };

  it('saves survive a reload', () => {
    const run = {
      ...islandRun(3, 5),
      moves: ['swap' as const, [1, 4] as [number, number]],
      undo: true,
    };
    checkSave(save, { progress: save.newProgress(), run });
    expect(gameOf(run).drawn).toBeGreaterThan(3);
  });

  it('opens the islands one after another, and the last one can be reached', () => {
    let progress = save.newProgress();
    ISLANDS.forEach((_, i) => {
      expect(isOpen(progress, i)).toBe(true);
      expect(isOpen(progress, i + 1 < ISLANDS.length ? i + 1 : 0)).toBe(i + 1 === ISLANDS.length);
      progress = { ...progress, stars: [...progress.stars, 2] };
    });
    expect(starSum(progress)).toBe(20);
  });

  it('counts the day once and keeps the best result', () => {
    const { run, game } = finished(dailyRun(today));
    const once = complete(save.newProgress(), run, game, today);
    expect(once.days[today]).toBe(scoreOf(game));
    expect(once.streak.count).toBe(1);
    expect(complete(once, run, startGame(run.seed, dailyPlan(run.seed)), today).days).toEqual(
      once.days,
    );
    expect(goalsOf(run)[1]).toBeGreaterThan(goalsOf(run)[0]);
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
        complete(progress, reload(run), finished(run).game, countedDay(reload(run), streak, next));
      expect(after({ ...start, onTime: true }).streak).toEqual({ last: day, count: 4, best: 4 });
      expect(after(start).streak).toEqual(streak);
    }
  });

  it('puts begun islands aside and finds them again', () => {
    const begun = { ...islandRun(0, 9), moves: [[0, 0] as [number, number]] };
    const data = withRun(save, withRun(save, emptySave(save), begun), freeRun(3));
    expect(savedRun(save, data, islandRun(0, 77))).toEqual(begun);
    expect(savedRun(save, data, islandRun(1, 77))).toBeNull();
  });

  it('saves free islands of every seed', () => {
    for (const seed of testSeeds()) {
      checkSave(save, { progress: save.newProgress(), run: freeRun(seed) });
    }
  });

  it('starts somewhere sensible', () => {
    const progress = save.newProgress();
    expect(newRun({ progress, seed: 1, today })).toMatchObject({ mode: 'island', island: 0 });
    const all = { ...progress, stars: ISLANDS.map(() => 3) };
    expect(newRun({ progress: all, seed: 1, today }).mode).toBe('daily');
    expect(newRun({ progress: { ...all, days: { [today]: 50 } }, seed: 1, today }).mode).toBe(
      'free',
    );
  });

  it('every goal for life has a visitor in both languages', () => {
    for (const goal of GOALS) {
      expect(GUESTS[goal].de.name).toBeTruthy();
      expect(GUESTS[goal].en.name).toBeTruthy();
    }
  });
});
