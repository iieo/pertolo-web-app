'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board, { Illustration } from './board';
import engine, { scoreOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'kaesekaestchen',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => scoreOf(view.boxes),
  status: ({ view, names, locale, mode, isActive, seat }) => {
    if (view.closed.length === 0) return null;
    const t = boardTexts[locale];
    return mode === 'online' && isActive && view.turn === seat
      ? t.youAgain(view.closed.length)
      : t.again(names[view.turn], view.closed.length);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
