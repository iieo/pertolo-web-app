'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { Illustration } from './art';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'air-hockey',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.goals,
  status: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    return view.last === null ? t.start(view.target) : t.goal(names[view.last]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
