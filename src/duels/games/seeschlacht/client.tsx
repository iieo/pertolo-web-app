'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine, { type Fighter } from './engine';
import texts, { seaTexts } from './i18n';
import { Illustration } from './illustration';

const alive = (team: readonly Fighter[]) => team.filter((f) => f.life > 0).length;

const game = defineDuel({
  slug: 'seeschlacht',
  engine,
  Board,
  texts,
  Illustration,
  surface: '#221a2c',
  // Whoever chooses first has seen nothing new. Whoever chooses second watches the round.
  skipReview: (view) => view.phase === 'pick' || view.chosen !== null,
  scores: (view) => {
    if (!view.own || view.enemy.length === 0) return null;
    const own = alive(view.own);
    const enemy = alive(view.enemy);
    return view.ownSeat === 0 ? [own, enemy] : [enemy, own];
  },
  status: ({ view, seat, isActive, names, locale, mode }) => {
    const { status } = seaTexts[locale];
    if (!isActive) return null;
    if (view.phase === 'pick') return status.pick;
    if (view.mustReplace) return status.replace;
    if (mode === 'online' && view.otherReady) return status.otherReady(names[otherSeat(seat)]);
    return status.choose(view.round);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
