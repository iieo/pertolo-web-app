'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine, { regionsOf, troopsOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'inselreich',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [regionsOf(view.owners, 0), regionsOf(view.owners, 1)],
  status: ({ view, seat, names, locale, mode }) => {
    if (view.phase === 'over') return null;
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    return `${turn}. ${boardTexts[locale].round(view.round, view.rounds)}.`;
  },
  resultDetail: ({ view, names, locale }) =>
    boardTexts[locale].result(names[0], troopsOf(view, 0), names[1], troopsOf(view, 1)),
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
