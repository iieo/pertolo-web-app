import { describe, expect, it } from 'vitest';

import { applyMove } from '../../core';
import { seededRandom } from '../../kit/random';
import { playRandomGames } from '../../testing';
import { otherSeat, type Seat } from '../../types';
import engine, {
  type BombMove,
  type BombSide,
  type BombState,
  clockDigits,
  holder,
  LEVELS,
  type ManualSide,
} from './engine';
import {
  type Action,
  type Chapters,
  CIPHER_COLORS,
  type Facts,
  KINDS,
  makeChapters,
  makeFacts,
  makePuzzle,
  mazeOf,
  mazePath,
  type Puzzle,
  shiftText,
  type Sign,
  signOrder,
  sumOf,
  valveAims,
  wireToCut,
} from './modules';

/** What two people do who talk well: only the bomb of one view and the manual of the other. */
function advise(puzzle: Puzzle, manual: Chapters, facts: Facts, mistakes: number): Action {
  switch (puzzle.kind) {
    case 'wires':
      return { kind: 'wires', wire: wireToCut(manual.wires, puzzle.wires, facts) };
    case 'signs':
      return { kind: 'signs', sign: signOrder(manual.signs, puzzle.signs)[puzzle.pressed.length]! };
    case 'lamp':
      return {
        kind: 'lamp',
        channel: manual.lamp.table.find((row) => row.pattern === puzzle.pattern)!.channel,
      };
    case 'button':
      if (puzzle.strip) return { kind: 'button', press: 'release' };
      return {
        kind: 'button',
        press: manual.button.tap[puzzle.color].includes(puzzle.word) ? 'tap' : 'hold',
      };
    case 'maze':
      return {
        kind: 'maze',
        go: mazePath(mazeOf(manual.maze, puzzle.marks), puzzle.at, puzzle.goal)[0]!,
      };
    case 'echo':
      return {
        kind: 'echo',
        color: manual.echo.tables[mistakes]![puzzle.sequence[puzzle.entered]!],
      };
    case 'scale': {
      const weigh = (signs: Sign[]) =>
        signs.reduce((sum, sign) => sum + manual.scale.weights[sign]!, 0);
      const goal = weigh(puzzle.left);
      for (let mask = 1; mask < 32; mask++) {
        const stones = [0, 1, 2, 3, 4].filter((i) => mask & (1 << i));
        if (weigh(stones.map((i) => puzzle.stones[i]!)) === goal) return { kind: 'scale', stones };
      }
      throw new Error('The scale has no answer');
    }
    case 'valves':
      return {
        kind: 'valves',
        ways: valveAims(
          manual.valves,
          puzzle.valves.map((valve) => valve.color),
          facts,
        ),
      };
    case 'cipher': {
      const clear = shiftText(puzzle.code, manual.cipher.shifts[puzzle.lamp]);
      return { kind: 'cipher', option: puzzle.options.indexOf(clear) };
    }
    case 'sum':
      return { kind: 'sum', value: sumOf(manual.sum, puzzle.values, facts) };
  }
}

function start(level: string, seed: number, bomber: Seat = 0, sharing = 'split') {
  const random = seededRandom(seed);
  const ctx = { random, now: 1_000_000 };
  const state = engine.setup({ level, sharing }, bomber, ctx);
  return { state, ctx };
}

function act(state: BombState, move: BombMove, ctx: { random: () => number; now: number }) {
  const result = applyMove(engine, state, holder(state), move, ctx);
  if (!result.ok) throw new Error(result.error);
  return result.state as BombState;
}

describe('bombe', () => {
  it.each(Object.keys(LEVELS))('is always solvable from bomb plus manual: %s', (level) => {
    for (let seed = 1; seed <= 300; seed++) {
      const begin = start(level, seed, (seed % 2) as Seat);
      const { ctx } = begin;
      let state = act(begin.state, { type: 'start' }, ctx);
      for (let steps = 0; state.phase === 'running'; steps++) {
        expect(steps).toBeLessThan(200);
        ctx.now += 200;
        const bomb = engine.view(state, state.bomber) as BombSide;
        const { chapters } = engine.view(state, otherSeat(state.bomber)) as ManualSide;
        const at = bomb.modules.findIndex((m) => !m.solved);
        const { puzzle } = bomb.modules[at]!;
        if (puzzle.kind === 'button' && puzzle.strip) {
          const digit = chapters!.button.release[puzzle.strip];
          while (clockDigits(state.end!, ctx.now)[0] !== digit) ctx.now += 100;
        }
        const action = advise(puzzle, chapters!, bomb.facts!, bomb.mistakes);
        state = act(state, { type: 'act', module: at, action }, ctx);
      }
      expect(state).toMatchObject({ phase: 'won', mistakes: 0 });
    }
  });

  it('gives every rule of the wires a turn, and the wire always exists', () => {
    const cut = new Set<number>();
    for (let seed = 1; seed <= 600; seed++) {
      const random = seededRandom(seed);
      const facts = makeFacts(random);
      const chapters = makeChapters(random);
      const puzzle = makePuzzle('wires', random, chapters, facts);
      if (puzzle.kind !== 'wires') throw new Error('wrong kind');
      const wire = wireToCut(chapters.wires, puzzle.wires, facts);
      expect(puzzle.wires[wire]).toBeDefined();
      cut.add(wire);
    }
    expect([...cut].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('offers exactly one right answer in the cipher', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const random = seededRandom(seed);
      const chapters = makeChapters(random);
      const puzzle = makePuzzle('cipher', random, chapters, makeFacts(random));
      if (puzzle.kind !== 'cipher') throw new Error('wrong kind');
      expect(new Set(puzzle.options).size).toBe(CIPHER_COLORS.length);
      expect(puzzle.options).toContain(shiftText(puzzle.code, chapters.cipher.shifts[puzzle.lamp]));
    }
    expect(shiftText('AZB', 2)).toBe('CBD');
    expect(shiftText('AZB', -2)).toBe('YXZ');
  });

  it('shows each person only their half, and before the start nothing', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const begin = start('hard', seed);
      const waiting = JSON.stringify([0, 1].map((s) => engine.view(begin.state, s as Seat)));
      expect(waiting).not.toContain('"wires"');
      expect(waiting).not.toContain(begin.state.facts.serial);

      const state = act(begin.state, { type: 'start' }, begin.ctx);
      const bomb = engine.view(state, 0);
      const manual = engine.view(state, 1);
      expect(Object.keys(bomb)).not.toContain('chapters');
      expect(Object.keys(manual)).not.toContain('modules');
      expect(Object.keys(manual)).not.toContain('facts');
      expect(JSON.stringify(manual)).not.toContain(state.facts.serial);

      // Another manual must not change what the person at the bomb gets, and the other way round.
      const chapters = makeChapters(seededRandom(seed + 999));
      expect(engine.view({ ...state, chapters }, 0)).toEqual(bomb);
      const modules = begin.state.modules.map((m) => ({ ...m, puzzle: state.modules[0]!.puzzle }));
      expect(engine.view({ ...state, modules, facts: makeFacts(Math.random) }, 1)).toEqual(manual);
    }
  });

  it('ends after the third mistake', () => {
    const { state: ready, ctx } = start('hard', 5);
    let state = act(ready, { type: 'start' }, ctx);
    const at = state.modules.findIndex((m) => m.puzzle.kind === 'sum');
    expect(at).toBeGreaterThanOrEqual(0);
    for (let i = 1; i <= 3; i++) {
      state = act(state, { type: 'act', module: at, action: { kind: 'sum', value: 0 } }, ctx);
      expect(state.mistakes).toBe(i);
    }
    expect(state).toMatchObject({ phase: 'lost', lostBy: 'mistakes' });
    expect(engine.result(state)).toEqual({ team: 'lost' });
    expect(engine.active(state)).toEqual([]);
  });

  it('ends when the time is up', () => {
    const { state: ready, ctx } = start('easy', 1);
    expect(engine.deadline!(ready)).toBeNull();
    const state = act(ready, { type: 'start' }, ctx);
    expect(engine.deadline!(state)).toBe(ctx.now + LEVELS.easy.seconds * 1000);
    const over = engine.expire!(state, ctx);
    expect(over).toMatchObject({ phase: 'lost', lostBy: 'time' });
  });

  it('stops the clock while one phone changes hands', () => {
    const { state: ready, ctx } = start('easy', 1, 1, 'pass');
    let state = act(ready, { type: 'start' }, ctx);
    const total = state.end! - ctx.now;
    ctx.now += 30_000;
    state = act(state, { type: 'pass' }, ctx);
    expect(state).toMatchObject({ phase: 'paused', shown: 'manual', left: total - 30_000 });
    expect(engine.deadline!(state)).toBeNull();
    const sum = { type: 'act', module: 0, action: { kind: 'sum', value: 1 } } as const;
    expect(engine.active(state)).toEqual([0]);
    ctx.now += 500_000;
    state = act(state, { type: 'resume' }, ctx);
    expect(state.end! - ctx.now).toBe(total - 30_000);
    expect(applyMove(engine, state, 0, sum, ctx).ok).toBe(false);
    expect(engine.active(act(act(state, { type: 'pass' }, ctx), { type: 'resume' }, ctx))).toEqual([
      1,
    ]);
  });

  it('cannot be paused in the split game', () => {
    const { state, ctx } = start('easy', 1);
    const running = act(state, { type: 'start' }, ctx);
    expect(applyMove(engine, running, 0, { type: 'pass' }, ctx).ok).toBe(false);
    expect(applyMove(engine, running, 1, { type: 'start' }, ctx).ok).toBe(false);
  });

  it('forgives a slow connection when the button is let go', () => {
    expect(clockDigits(60_000, 0)).toEqual([0, 1]);
    expect(clockDigits(60_000, 900)).toEqual([0, 1]);
    expect(clockDigits(60_000, 1500)).toEqual([9, 0]);
  });

  it('survives random play', () => {
    const random = seededRandom(3);
    playRandomGames(engine, {
      games: 20,
      maxMoves: 600,
      move: ({ state, view }) => {
        if (state.phase === 'ready') return { type: 'start' };
        if (state.phase === 'paused') return { type: 'resume' };
        if (state.sharing === 'pass' && (state.shown === 'manual' || random() < 0.1))
          return { type: 'pass' };
        const at = (view as BombSide).modules.findIndex((m) => !m.solved);
        const { puzzle } = state.modules[at]!;
        if (random() < 0.05) return { type: 'act', module: at, action: { kind: 'sum', value: 3 } };
        return {
          type: 'act',
          module: at,
          action: advise(puzzle, state.chapters, state.facts, state.mistakes),
        };
      },
    });
  });

  it('has a chapter for every module', () => {
    expect(Object.keys(makeChapters(seededRandom(1))).sort()).toEqual([...KINDS].sort());
    expect(KINDS.length).toBeGreaterThanOrEqual(8);
  });
});
