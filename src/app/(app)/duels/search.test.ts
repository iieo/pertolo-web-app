import { describe, expect, it } from 'vitest';

import { DUELS } from '@/duels/catalog';

import { matchesSearch } from './search';

const find = (query: string, locale: 'de' | 'en' = 'de') =>
  DUELS.filter((duel) => matchesSearch(duel, query, locale)).map((duel) => duel.slug);

describe('search on the overview', () => {
  it.each(['mühle', 'muehle', 'Muhle', 'MÜHLE', ' mühle ', 'mu\u0308hle'])('finds %s', (query) => {
    expect(find(query)).toEqual(['muehle']);
  });

  it.each(['tic tac', 'tictactoe', 'Tic-Tac-Toe'])('ignores dashes and spaces: %s', (query) => {
    expect(find(query)).toEqual(['ultimate-tic-tac-toe']);
  });

  it('finds other names, groups and titles of the other language', () => {
    expect(find('4 gewinnt')).toEqual(['vier-gewinnt']);
    expect(find('elfmeterschiessen')).toEqual(['elfmeter']);
    expect(find('chess')).toEqual(['schach']);
    expect(find('Geschick')).toEqual(
      expect.arrayContaining(DUELS.filter((d) => d.group === 'skill').map((d) => d.slug)),
    );
  });

  it('shows everything without a query and nothing for nonsense', () => {
    expect(find('  ')).toHaveLength(DUELS.length);
    expect(find('zzz')).toEqual([]);
    expect(find('?')).toEqual([]);
  });
});
