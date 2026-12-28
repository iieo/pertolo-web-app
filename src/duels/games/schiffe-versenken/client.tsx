'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine, { type SeaView, shipCells } from './engine';
import texts, { boardTexts, cellName } from './i18n';
import { Illustration } from './sea';

function lastShot(sea: SeaView) {
  const shot = sea.fresh.length > 0 ? sea.shots[sea.shots.length - 1] : undefined;
  if (!shot) return null;
  const sunk = sea.ships.some((ship) => ship.sunk && shipCells(ship).includes(shot.cell));
  return { at: cellName(shot.cell), key: !shot.hit ? 'miss' : sunk ? 'sunk' : 'hit' } as const;
}

const game = defineDuel({
  slug: 'schiffe-versenken',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: (view) => view.phase === 'place',
  status: ({ view, seat, isActive, names, locale }) => {
    const t = boardTexts[locale];
    if (view.phase !== 'shoot') return null;
    const mine = lastShot(view.enemy);
    if (mine) {
      const text = t.yourShot(mine.at, t[mine.key]);
      return isActive ? `${text}. ${t.again}` : text;
    }
    const theirs = lastShot(view.own);
    if (!theirs) return isActive ? t.shootNow : null;
    return t.theirShot(names[otherSeat(seat)], theirs.at, t[theirs.key]);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
