'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine, { canSwap } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'hex',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, seat, isActive }) => {
    if (view.winner !== null || view.stones !== 1) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.swapped) return t.swapped(names[otherSeat(view.turn)], turn);
    return canSwap(view) && (mode === 'local' || isActive) ? t.orSwap(turn) : null;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
