'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { bedName, boardTexts } from './i18n';

const game = defineDuel({
  slug: 'darts',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.rest,
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    const dart = view.darts[view.darts.length - 1];
    if (dart) return `${names[view.turn]}: ${t.hit(bedName(dart.bed, locale), dart.points)}`;
    if (!view.last) return turn;
    const { seat: before, points, bust } = view.last;
    return `${bust ? t.bust(names[before]) : t.turnDone(names[before], points)}. ${turn}`;
  },
  resultDetail: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    return `${view.outOfRounds ? `${t.out} ` : ''}${t.best(names, view.bestTurn)}`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
