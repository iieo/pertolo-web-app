'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine, { storeOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'mancala',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [view.board[storeOf(0)]!, view.board[storeOf(1)]!],
  status: ({ view, names, locale, mode, seat }) => {
    const { last } = view;
    if (view.over) return null;
    const t = boardTexts[locale];
    if (last?.again) return t.again(names[last.seat]);
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    return last?.captured ? `${t.captured(names[last.seat], last.captured.count)} ${turn}` : turn;
  },
  resultDetail: ({ view, names, locale }) => {
    const swept = view.last?.swept;
    if (!swept) return null;
    const owner = swept[0] > 0 ? 0 : 1;
    return boardTexts[locale].swept(names[owner], swept[owner]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
