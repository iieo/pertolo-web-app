'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine, { totalTries } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'mastermind',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => (view.finished.length > 0 ? totalTries(view.finished) : null),
  skipReview: (view) => view.phase === 'guess',
  status: ({ view, isActive, names, locale }) => {
    const t = boardTexts[locale];
    const guesser = otherSeat(view.setter);
    if (view.phase === 'over') return null;
    if (view.phase === 'set') {
      return isActive ? t.statusSet(names[guesser]) : t.statusSetting(names[view.setter]);
    }
    const done = view.finished.at(-1);
    if (view.phase === 'roundOver' && done) {
      return done.solved
        ? t.statusSolved(names[done.guesser], done.tries)
        : t.statusFailed(names[done.guesser]);
    }
    const last = view.tries.at(-1);
    if (last) return t.statusAnswer(last.exact, last.partial);
    if (!isActive) return t.statusWatch(names[guesser]);
    const lastRound = view.finished.length === view.rounds * 2 - 1;
    return lastRound
      ? t.statusBeat(names[view.setter], totalTries(view.finished)[view.setter])
      : t.statusGuess;
  },
  resultDetail: ({ view, names, locale }) => {
    const [a, b] = totalTries(view.finished);
    return boardTexts[locale].detail(names[0], a, names[1], b);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
