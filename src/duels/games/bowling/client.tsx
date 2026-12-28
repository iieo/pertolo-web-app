'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { Illustration } from './art';
import Board from './board';
import engine, { frameOf, totalOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'bowling',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [totalOf(view, 0), totalOf(view, 1)],
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roll') return t.rolling(names[view.turn]);
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    const { news } = view;
    if (news) {
      const text = news.what === 'pins' ? t.pins(news.pins) : t[news.what];
      return `${text} ${turn}`;
    }
    const at = frameOf(view, view.turn);
    return `${t.round(at + 1, (view.frames[view.turn][at]?.length ?? 0) + 1)}. ${turn}`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
