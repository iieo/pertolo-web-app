'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import { Illustration } from './art';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'billard',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roll') return t.rolling(names[view.turn]);
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.isBreak) return t.breakNow(turn);
    const { news } = view;
    if (!news) return turn;
    const text =
      news.what === 'groups' ? t.news.groups(names[news.seat], t[news.group]) : t.news[news.what];
    return `${text} ${turn}`;
  },
  resultDetail: ({ view, names, locale }) =>
    view.end &&
    boardTexts[locale].end[view.end.why](names[view.end.winner], names[otherSeat(view.end.winner)]),
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
