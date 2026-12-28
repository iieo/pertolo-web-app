'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './illustration';

const game = defineDuel({
  slug: 'zwei-wahrheiten',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: (view) => view.phase === 'write',
  scores: (view) => view.scoreBefore,
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    if (view.phase === 'reveal' || view.guessed) return t.solution;
    if (view.phase === 'guess') return t.round(view.round + 1, view.rounds);
    if (view.phase !== 'write') return null;
    if (mode === 'local') return t.writeLocal(names[seat], other);
    if (view.own) return null;
    return view.otherDone ? t.otherWrote(other) : t.writeYou;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
