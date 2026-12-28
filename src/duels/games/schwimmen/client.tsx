'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts, eventText, pointsText } from './i18n';

const game = defineDuel({
  slug: 'schwimmen',
  engine,
  Board,
  texts,
  Illustration,
  // A fresh deal says nothing about a turn, so there is nothing to look at.
  skipReview: (view) => view.phase === 'play' && view.log.length === 0,
  status: ({ view, seat, names, locale }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roundOver' && view.end) {
      const { loser, fire } = view.end;
      if (loser === null) return t.tie;
      const lost = view.lives[loser] === 0 ? t.nowSwims(names[loser]) : t.loses(names[loser]);
      return fire ? `${t.fire(names[otherSeat(loser)])} ${lost}` : lost;
    }
    const last = view.log[view.log.length - 1];
    if (!last) return view.round > 0 ? t.newRound(names[view.turn]) : null;
    if (last.seat === seat) return eventText(last, names[seat], locale);
    return view.knocked === otherSeat(seat) ? t.knocked(names[otherSeat(seat)]) : null;
  },
  resultDetail: ({ view, names, locale }) => {
    if (!view.end || view.end.loser === null) return null;
    const { values, loser } = view.end;
    const text = (value: number) => pointsText(value, locale);
    return boardTexts[locale].goesUnder(
      names[loser],
      text(values[loser]),
      text(values[otherSeat(loser)]),
    );
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
