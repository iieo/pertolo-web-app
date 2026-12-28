import { describe, expect, it } from 'vitest';

import {
  type Config,
  hint,
  type LevelSpec,
  moveFor,
  nearest,
  parseLevel,
  replay,
  shine,
  solutions,
  starsFor,
  startConfig,
} from './engine';
import { CHAPTER_SIZE, LEVELS } from './levels';

const board = (map: string[], rafts?: LevelSpec['rafts']) => parseLevel({ par: 0, map, rafts });
const light = (map: string[], config?: Config) => {
  const level = board(map);
  return shine(level, config ?? startConfig(level));
};

/** Tries every state of every piece without the shortcuts of the solver. */
function bruteForce(spec: LevelSpec): number {
  const level = parseLevel(spec);
  const start = startConfig(level);
  let best = Infinity;
  const config = [...start];
  const walk = (i: number, turns: number) => {
    if (turns >= best) return;
    if (i === level.pieces.length) {
      if (shine(level, config).solved) best = turns;
      return;
    }
    const piece = level.pieces[i]!;
    for (let state = 0; state < piece.states; state++) {
      config[i] = state;
      const cost =
        piece.kind === 'raft'
          ? Number(state !== start[i])
          : (state - start[i]! + piece.states) % piece.states;
      walk(i + 1, turns + cost);
    }
  };
  walk(0, 0);
  return best;
}

describe('light', () => {
  it('bends at both kinds of mirrors, from every side', () => {
    expect(light(['>.Z', '..s', '...']).solved).toBe(false);
    expect(light(['>.N', '..s', '...']).solved).toBe(true);
    expect(light(['..s', '...', '>.Z']).solved).toBe(true);
    expect(light(['s.Z', '...', '..^']).solved).toBe(false);
    expect(light(['s.N', '...', '..^']).solved).toBe(true);
  });

  it('passes ships and stops at rocks and lighthouses', () => {
    expect(light(['>s.s']).lit.size).toBe(2);
    expect(light(['>s#s']).lit.size).toBe(1);
    expect(light(['>s^s']).lit.size).toBe(1);
  });

  it('is divided by a half mirror', () => {
    expect(light(['>.Xs', '....', '..s.']).solved).toBe(true);
  });

  it('takes the colour of glass and only passes glass of that colour', () => {
    expect(light(['>1r']).solved).toBe(true);
    expect(light(['>.r']).solved).toBe(false);
    expect(light(['>1s']).solved).toBe(true);
    expect(light(['>1g']).solved).toBe(false);
    expect(light(['>11r']).solved).toBe(true);
    expect(light(['>12s']).solved).toBe(false);
  });

  it('wakes whales, and then nothing is solved', () => {
    const result = light(['>ws']);
    expect(result.awake.size).toBe(1);
    expect(result.solved).toBe(false);
  });

  it('ends even when it runs in a circle', () => {
    expect(light(['>XN', '.NZ']).rays.length).toBeLessThan(40);
    expect(light(['NZ', 'ZN']).rays).toEqual([]);
  });
});

describe('turns', () => {
  it('moves rafts to any place on the rope for one turn', () => {
    const level = board(
      ['....', '>...', '....', '.n..', '....', '.s..'],
      [
        [
          [1, 3],
          [1, 1],
        ],
      ],
    );
    expect(shine(level, startConfig(level)).solved).toBe(false);
    const { config, turns } = replay(level, [moveFor(level, startConfig(level), 0, 1)]);
    expect(turns).toBe(1);
    expect(shine(level, config).solved).toBe(true);
  });

  it('ignores moves that are not possible', () => {
    const level = board(['>.Z', '...', '..s']);
    expect(replay(level, [1, 7, 999, 0, 0]).turns).toBe(1);
  });

  it('gives stars', () => {
    expect(starsFor(4, 4, false)).toBe(3);
    expect(starsFor(4, 4, true)).toBe(2);
    expect(starsFor(4, 6, false)).toBe(2);
    expect(starsFor(4, 7, false)).toBe(1);
    expect(starsFor(1, 3, false)).toBe(2);
  });
});

describe('levels', () => {
  it('come in six full chapters that fit on a phone', () => {
    expect(LEVELS).toHaveLength(6 * CHAPTER_SIZE);
    for (const { map } of LEVELS) {
      expect(map[0]!.length).toBeLessThanOrEqual(7);
      expect(map.length).toBeLessThanOrEqual(9);
    }
    expect(new Set(LEVELS.map((level) => level.map.join('/'))).size).toBe(LEVELS.length);
  });

  it.each(LEVELS.map((spec, i) => [i + 1, spec] as const))(
    'level %i can be solved in exactly par turns by following the hints',
    (_, spec) => {
      const level = parseLevel(spec);
      const { found } = solutions(level);
      const start = startConfig(level);
      expect(level.ships.length).toBeGreaterThan(0);
      expect(shine(level, start).solved).toBe(false);
      expect(nearest(level, start, found)?.turns).toBe(spec.par);

      const moves: number[] = [];
      for (let i = 0; i < spec.par; i++) {
        const { config } = replay(level, moves);
        expect(shine(level, config).solved).toBe(false);
        moves.push(hint(level, config, found)!);
      }
      const end = replay(level, moves);
      expect(end.turns).toBe(spec.par);
      expect(shine(level, end.config).solved).toBe(true);
    },
  );

  it('has the same par when every state is tried one by one', () => {
    for (const spec of LEVELS) {
      const states = parseLevel(spec).pieces.reduce((n, piece) => n * piece.states, 1);
      if (states <= 20_000) expect(bruteForce(spec)).toBe(spec.par);
    }
  });

  it('gets harder within every chapter and from chapter to chapter', () => {
    const chapters = Array.from({ length: 6 }, (_, i) =>
      LEVELS.slice(i * CHAPTER_SIZE, (i + 1) * CHAPTER_SIZE).map((level) => level.par),
    );
    const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
    for (const pars of chapters) expect(sum(pars.slice(5))).toBeGreaterThan(sum(pars.slice(0, 5)));
    expect(sum(chapters[5]!)).toBeGreaterThan(sum(chapters[0]!));
  });

  it('can be solved from any position, so nobody gets stuck', () => {
    for (const spec of LEVELS) {
      const level = parseLevel(spec);
      const { found } = solutions(level);
      const mixed = level.pieces.map((piece, i) => (i * 7 + 1) % piece.states);
      expect(nearest(level, mixed, found)).not.toBeNull();
    }
  });
});
