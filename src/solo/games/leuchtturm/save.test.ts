import { expect, it } from 'vitest';

import { checkSave, playRandomRuns } from '../../testing';
import { cargoOf, describe as inWords } from './describe';
import { moveFor, parseLevel, replay, shine, startConfig } from './engine';
import { gameTexts } from './i18n';
import { LEVELS } from './levels';
import save, { addStars, isOpen, nextLevel, type Run, startLevel } from './save';

it('keeps stars and turns', () => {
  checkSave(save, {
    progress: { stars: { 1: 3, 2: 1 } },
    run: { level: 60, moves: [1, 8, 23], hinted: true },
  });
});

it('lets people skip two levels, not more', () => {
  const none = save.newProgress();
  expect([1, 2, 3, 4].map((level) => isOpen(none, level))).toEqual([true, true, true, false]);
  expect(isOpen(addStars(none, 3, 1), 4)).toBe(true);
  expect(isOpen(addStars(none, 3, 1), 5)).toBe(false);
});

it('never takes stars away and suggests what is missing', () => {
  const three = addStars(save.newProgress(), 1, 3);
  expect(addStars(three, 1, 1).stars[1]).toBe(3);
  expect(nextLevel(three)).toBe(2);
  const all = LEVELS.reduce((old, _, i) => addStars(old, i + 1, i === 6 ? 2 : 3), three);
  expect(nextLevel(all)).toBe(7);
});

it('survives random play in every level', () => {
  playRandomRuns<Run>({
    games: LEVELS.length,
    start: startLevel,
    schema: save.run,
    isOver: (run) => {
      const level = parseLevel(LEVELS[run.level - 1]!);
      return run.moves.length >= 60 || shine(level, replay(level, run.moves).config).solved;
    },
    act: (run, random) => {
      const level = parseLevel(LEVELS[run.level - 1]!);
      const { config, turns } = replay(level, run.moves);
      expect(turns).toBe(run.moves.length);
      const piece = Math.floor(random() * level.pieces.length);
      const dock = Math.floor(random() * level.pieces[piece]!.states);
      if (level.pieces[piece]!.kind === 'raft' && dock === config[piece]) return null;
      return { ...run, moves: [...run.moves, moveFor(level, config, piece, dock)] };
    },
  });
});

it('has texts without dashes', () => {
  for (const t of Object.values(gameTexts)) {
    const words = [
      ...t.chapters.flatMap((chapter) => Object.values(chapter)),
      ...Object.values(t.teach),
      ...Object.values(t).filter((value) => typeof value === 'string'),
    ];
    for (const text of words) expect(text).not.toMatch(/[\u2013\u2014]| - /);
  }
});

it('names the cargo and the places of every raft', () => {
  for (const t of Object.values(gameTexts)) {
    for (const spec of LEVELS) {
      const level = parseLevel(spec);
      const config = startConfig(level).map((now, i) =>
        level.pieces[i]!.kind === 'raft' ? level.pieces[i]!.states - 1 : now,
      );
      const name = (at: number) => `F${at};`;
      const text = inWords(level, config, shine(level, config), t, name, () => '', false).join(' ');
      level.pieces.forEach(({ kind, docks }, i) => {
        if (kind !== 'raft') return;
        expect(cargoOf(level, i, t)).not.toBe('');
        expect(text).toContain(`${name(docks.at(-1)!)}, `);
        for (const at of docks) expect(text).toContain(name(at));
      });
    }
  }
});
