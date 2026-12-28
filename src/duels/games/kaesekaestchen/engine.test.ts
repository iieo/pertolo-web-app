import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, {
  boxesOfLine,
  lineCount,
  lineIndex,
  linePlace,
  linesOfBox,
  scoreOf,
} from './engine';

test.each([4, 5, 7])('lines and boxes fit together on size %i', (size) => {
  for (let line = 0; line < lineCount(size); line++) {
    expect(lineIndex(size, linePlace(size, line))).toBe(line);
    const boxes = boxesOfLine(size, line);
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) expect(linesOfBox(size, box)).toContain(line);
  }
  const sides = Array.from({ length: size * size }, (_, box) => linesOfBox(size, box)).flat();
  expect(new Set(sides).size).toBe(lineCount(size));
});

describe('drawing', () => {
  test('the fourth side gives the box and another turn', () => {
    const [top, bottom, left, right] = linesOfBox(5, 0) as [number, number, number, number];
    const game = startGame(engine)
      .play(0, { type: 'draw', line: top })
      .play(1, { type: 'draw', line: bottom })
      .play(0, { type: 'draw', line: left });
    expect(game.active()).toEqual([1]);
    game.play(1, { type: 'draw', line: right });
    expect(game.state.boxes[0]).toBe(1);
    expect(game.state.closed).toEqual([0]);
    expect(game.active()).toEqual([1]);
    game.play(1, { type: 'draw', line: 20 });
    expect(game.active()).toEqual([0]);
  });

  test('one line can close two boxes', () => {
    const shared = linesOfBox(5, 0)[3]!;
    const others = [...linesOfBox(5, 0), ...linesOfBox(5, 1)].filter((line) => line !== shared);
    const game = startGame(engine);
    others.forEach((line, i) => game.play((i % 2) as 0 | 1, { type: 'draw', line }));
    game.play(0, { type: 'draw', line: shared });
    expect(scoreOf(game.state.boxes)).toEqual([2, 0]);
    expect(game.active()).toEqual([0]);
  });

  test('refuses wrong lines', () => {
    const game = startGame(engine, { options: { size: '4' } }).play(0, { type: 'draw', line: 3 });
    expect(game.refuse(1, { type: 'draw', line: 3 })).toBe('lineTaken');
    expect(game.refuse(1, { type: 'draw', line: lineCount(4) })).toBe('INVALID_MOVE');
    expect(game.refuse(1, { type: 'draw', line: -1 })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'draw', line: 4 })).toBe('NOT_YOUR_TURN');
  });
});

test('equal boxes are a draw', () => {
  const start = startGame(engine, { options: { size: '4' } }).state;
  const last = linesOfBox(4, 15)[3]!;
  const game = startGame(engine, {
    state: {
      ...start,
      lines: start.lines.map((_, line) => line !== last),
      boxes: start.boxes.map((_, box) => (box === 15 ? null : box < 7 ? 0 : 1)),
    },
  }).play(0, { type: 'draw', line: last });
  expect(game.result()).toEqual({ winner: 'draw', score: [8, 8] });
});

test('random games end cleanly with every box taken', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ view, random }) => ({ type: 'draw', line: randomInt(random, view.lines.length) }),
    check: (state) => {
      state.boxes.forEach((owner, box) => {
        expect(owner !== null).toBe(linesOfBox(state.size, box).every((line) => state.lines[line]));
      });
    },
  });
  expect(summary.longest).toBe(lineCount(7));
  expect(summary.results['0']).toBeGreaterThan(10);
  expect(summary.results['1']).toBeGreaterThan(10);
});
