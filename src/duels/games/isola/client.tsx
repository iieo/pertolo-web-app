'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'isola',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, seat, isActive }) => {
    if (view.winner !== null || (mode === 'online' && !isActive)) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    return view.step === 'move' ? t.statusMove(turn) : t.statusRemove(turn);
  },
  resultDetail: ({ view, names, locale, mode, seat }) => {
    if (view.winner === null) return null;
    const loser = otherSeat(view.winner);
    const t = boardTexts[locale];
    return mode === 'online' && loser === seat ? t.youStuck : t.stuck(names[loser]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
