'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'artillerie',
  engine,
  Board,
  texts,
  Illustration,
  // Nothing about the damage here: the shot is still flying when this line changes
  status: ({ view, locale }) => (view.phase === 'finale' ? boardTexts[locale].flying : null),
  resultDetail: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    const [a, b] = view.hp;
    if (a === 0 && b === 0) return t.bothSunk;
    if (a > 0 && b > 0) return t.noShots;
    return t.sunk(names[a === 0 ? 0 : 1]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
