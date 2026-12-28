'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'pentago',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, seat, isActive }) => {
    if (view.winner !== null || (mode === 'online' && !isActive)) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    return view.step === 'place' ? t.statusPlace(turn) : t.statusTurn(turn);
  },
  resultDetail: ({ view, names, locale }) => {
    if (view.winner === null) return null;
    if (view.winner !== 'draw') {
      // After a twist it is the other person's turn. If they win, the twist finished their row.
      const gift = view.turned !== null && view.winner === view.turn;
      return gift
        ? boardTexts[locale].gift(names[otherSeat(view.winner)], names[view.winner])
        : null;
    }
    return view.line.length > 0 ? boardTexts[locale].bothFive : boardTexts[locale].full;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
