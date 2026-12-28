'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'elfmeter',
  engine,
  Board,
  texts,
  Illustration,
  // Not a word about the end yet, the kick is still on its way
  status: ({ view, locale }) =>
    view.phase === 'finale' ? boardTexts[locale].kick(view.kicks.length) : null,
  resultDetail: ({ view, locale }) => boardTexts[locale].after(view.kicks.length),
  // There is nothing to look at after the first choice, and the second one shows the kick
  skipReview: (view) => view.phase === 'choose',
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
