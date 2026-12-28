'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './scale';

const game = defineDuel({
  slug: 'schaetzduell',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: () => true,
  scores: (view) => view.score,
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    if (view.phase === 'reveal') return t.question(view.round + 1, view.rounds);
    if (view.phase !== 'guess') return null;
    if (mode === 'local') return t.guessLocal(names[seat], names[otherSeat(seat)]);
    if (view.own !== null) return null;
    return view.otherDone ? t.otherDone(names[otherSeat(seat)]) : t.guessYou;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
