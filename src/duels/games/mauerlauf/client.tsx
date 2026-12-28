'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { Illustration } from './art';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'mauerlauf',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.left,
  status: ({ view, seat, names, locale, mode }) => {
    const { last, turn, winner } = view;
    if (last === null || winner !== null) return null;
    const t = boardTexts[locale];
    const move = (last.type === 'wall' ? t.built : t.stepped)(names[last.seat]);
    return `${move} ${defaultStatus([turn], names, locale, mode === 'online' ? seat : null)}.`;
  },
  resultDetail: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    if (view.winner === null) return null;
    return view.winner === 'draw' ? t.repeated : t.arrived(names[view.winner]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
