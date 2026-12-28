'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat, SEATS } from '../../types';
import { Illustration } from './art';
import Board from './board';
import engine, { legalRoutes, QUIET_LIMIT } from './engine';
import texts, { boardTexts, squareName } from './i18n';

const DRAW_WARNING = 10;

const game = defineDuel({
  slug: 'dame',
  engine,
  Board,
  texts,
  Illustration,
  scores: ({ cells }) => {
    const [a, b] = SEATS.map((seat) => cells.filter((piece) => piece?.seat === seat).length);
    return [a ?? 0, b ?? 0];
  },
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    const { last, turn } = view;
    if (view.winner !== null) return null;
    const parts: string[] = [];
    if (last) {
      const from = squareName(last.path[0]!);
      const to = squareName(last.path[last.path.length - 1]!);
      const taken = last.captures.length;
      parts.push(
        `${t.last(names[last.seat], from, to)}${taken > 0 ? t.took(taken) : ''}${last.crowned ? t.crowned : ''}.`,
      );
    }
    const me = mode === 'online' ? seat : null;
    const mustCapture = (legalRoutes(view, turn)[0]?.captures.length ?? 0) > 0;
    if (mustCapture) parts.push(t.capture(me === turn ? null : names[turn]));
    else parts.push(`${defaultStatus([turn], names, locale, me)}.`);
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
