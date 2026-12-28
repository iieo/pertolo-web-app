'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts, suitName, turnText } from './i18n';

const game = defineDuel({
  slug: 'mau-mau',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => (view.target > 1 ? view.wins : null),
  // A fresh deal says nothing about a turn, so there is nothing to look at.
  skipReview: (view) => view.phase === 'play' && view.log.length === 0,
  status: ({ view, seat, names, locale }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roundOver') {
      return view.roundWinner === null ? null : t.roundWon(names[view.roundWinner]);
    }
    if (view.log.length === 0) return view.round > 0 ? t.newRound(names[view.turn]) : null;
    if (view.wish) return t.wish(suitName(view.wish, locale));
    const last = view.log[view.log.length - 1]!.seat;
    if (last !== seat) return null;
    return turnText(
      names[last],
      view.log.filter((event) => event.seat === last),
      locale,
    );
  },
  resultDetail: ({ view, locale, result }) =>
    'winner' in result && result.winner !== 'draw'
      ? boardTexts[locale].leftOver(view.counts[otherSeat(result.winner)])
      : null,
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
