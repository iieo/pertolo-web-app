'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'turmbau',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => (view.bestOf > 1 ? view.wins : null),
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase !== 'play') return t.roundOver(view.round + 1);
    if (view.bestOf === 1) return null;
    return t.building(
      view.round + 1,
      defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null),
    );
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
