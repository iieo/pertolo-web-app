'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board from './board';
import { Illustration } from './card';
import engine, { pairsOf } from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'memory-duell',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => [pairsOf(view.owner, 0), pairsOf(view.owner, 1)],
  status: ({ view, names, locale, mode, seat }) => {
    if (view.owner.every((who) => who !== null)) return null;
    const t = boardTexts[locale];
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.last?.pair) return t.pair(names[view.last.seat], t.animals[view.last.animal]!);
    if (view.last) return `${t.noPair} ${turn}`;
    const [first] = view.open;
    const animal = first === undefined ? null : view.cards[first];
    return typeof animal === 'number' ? t.second(t.animals[animal]!) : turn;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
