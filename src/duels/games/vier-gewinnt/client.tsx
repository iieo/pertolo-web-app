'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine, { COLS } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'vier-gewinnt',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => (view.bestOf > 1 ? view.wins : null),
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roundOver') {
      return view.roundWinner === 'draw' || view.roundWinner === null
        ? t.roundDraw
        : t.roundWon(names[view.roundWinner]);
    }
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.last === null) return turn;
    const mover = view.cells[view.last];
    if (mover === null || mover === undefined) return turn;
    return t.lastMove(names[mover], (view.last % COLS) + 1, turn);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
