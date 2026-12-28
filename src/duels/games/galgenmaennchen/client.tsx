'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'galgenmaennchen',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.points,
  skipReview: (view) => view.phase === 'guess',
  status: ({ view, isActive, names, locale }) => {
    const t = boardTexts[locale];
    const guesser = otherSeat(view.setter);
    if (view.phase === 'set') {
      return isActive
        ? t.statusSet(names[guesser], Math.floor(view.finished.length / 2) + 1, view.words)
        : t.statusSetting(names[view.setter]);
    }
    if (view.phase === 'roundOver') {
      const word = view.finished.at(-1)!;
      return word.points > 0
        ? t.statusSolved(names[guesser], word.points)
        : t.statusSunk(word.text);
    }
    if (view.phase === 'over') return null;
    const last = view.letters.at(-1);
    if (!last) return isActive ? t.statusGuess : t.statusWatch(names[guesser]);
    return last.hit
      ? t.statusHit(last.letter)
      : t.statusMiss(last.letter, view.lives - view.mistakes);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
