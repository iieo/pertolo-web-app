'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board from './board';
import engine, { isOver, MAX_ROLLS, total } from './engine';
import { Illustration } from './icons';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'kniffel',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [total(view, 0), total(view, 1)],
  status: ({ view, names, locale, mode, seat }) => {
    if (isOver(view)) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.rolls > 0) return `${turn}. ${t.rollsLeft(MAX_ROLLS - view.rolls)}`;
    if (!view.last) return turn;
    const { seat: mover, field, points, extra } = view.last;
    return `${t.entered(names[mover], t.fields[field]!.name, points, extra)} ${turn}`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
