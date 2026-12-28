'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import { Illustration } from './art';
import Board from './board';
import engine, { canJump, QUIET_LIMIT } from './engine';
import texts, { boardTexts, pointName } from './i18n';

const DRAW_WARNING = 10;

const game = defineDuel({
  slug: 'muehle',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, names, locale, mode, isActive }) => {
    const t = boardTexts[locale];
    if (view.winner !== null) return null;
    const who = mode === 'online' && isActive ? null : names[view.turn];
    if (view.taking) return t.take(who);
    const parts: string[] = [];
    if (view.last) {
      const { seat, from, to, taken } = view.last;
      const text =
        from === null
          ? t.placed(names[seat], pointName(to))
          : t.moved(names[seat], pointName(from), pointName(to));
      parts.push(`${text}${taken === null ? '' : t.took(pointName(taken))}.`);
    }
    if (view.hand[view.turn] > 0) parts.push(t.place(who, view.hand[view.turn]));
    else parts.push(canJump(view, view.turn) ? t.jump(who) : t.move(who));
    const rest = QUIET_LIMIT - view.quiet;
    if (rest <= DRAW_WARNING) parts.push(t.drawSoon(rest));
    return parts.join(' ');
  },
  resultDetail: ({ view, names, locale }) => {
    if (view.reason === null || view.winner === null) return null;
    const loser = view.winner === 'draw' ? '' : names[otherSeat(view.winner)];
    return boardTexts[locale].reason[view.reason](loser);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
