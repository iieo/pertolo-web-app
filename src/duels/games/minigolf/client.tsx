'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine, { total } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'minigolf',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [total(view.cards[0]), total(view.cards[1])],
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'roll') return t.rolling(names[view.turn]);
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    const { news } = view;
    if (news?.what === 'cup') return `${t.cup(names[news.seat], news.strokes)}. ${turn}`;
    if (news?.what === 'limit') return `${t.limit(names[news.seat])}. ${turn}`;
    if (news?.what === 'water') return `${t.water}. ${turn}`;
    return t.aim(view.at + 1, view.strokes + 1, turn);
  },
  resultDetail: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    const [a, b] = [total(view.cards[0]), total(view.cards[1])];
    if (a === b) return t.even(a);
    return a < b ? t.score(names[0], a, names[1], b) : t.score(names[1], b, names[0], a);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
