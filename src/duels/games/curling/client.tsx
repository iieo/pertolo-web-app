'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import { Illustration } from './art';
import Board from './board';
import engine, { totalOf, turnOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'curling',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [totalOf(view, 0), totalOf(view, 1)],
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    const turn = turnOf(view);
    if (view.phase === 'over') return null;
    if (view.phase === 'roll') return t.gliding(names[turn]);
    if (view.phase === 'endOver') {
      const [a, b] = view.scores[view.scores.length - 1]!;
      return a + b === 0 ? t.noPoints : t.points(names[a > b ? 0 : 1], a + b);
    }
    const now = defaultStatus([turn], names, locale, mode === 'online' ? seat : null);
    const end = t.end(view.scores.length + 1, view.ends);
    if (view.thrown === 0) return `${end}. ${t.lastStone(names[otherSeat(view.first)])} ${now}`;
    return view.news ? `${t.news[view.news.what]} ${now}` : `${end}. ${now}`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
