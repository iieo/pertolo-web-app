'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'ultimate-tic-tac-toe',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, seat }) => {
    if (view.winner !== null) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    return view.next === null ? t.turnFree(turn) : t.turnBoard(turn, t.places[view.next]!);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
