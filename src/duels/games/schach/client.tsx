'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { Illustration } from './art';
import Board from './board';
import engine, { QUIET_LIMIT, turnOf } from './engine';
import texts, { boardTexts } from './i18n';

const DRAW_WARNING = 10;

const game = defineDuel({
  slug: 'schach',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    if (view.winner !== null) return null;
    const turn = turnOf(view);
    const me = mode === 'online' ? seat : null;
    const who = turn === me ? null : names[turn];
    if (view.offer === turn) return t.offerStands(who);
    if (!view.last) return t.begins(who);
    const parts = [t.move(names[view.last.seat], view.last)];
    if (view.check) parts.push(t.check);
    if (view.offer !== null) parts.push(t.offered(names[view.offer]));
    parts.push(`${defaultStatus([turn], names, locale, me)}.`);
    const rest = QUIET_LIMIT - view.quiet;
    if (rest <= DRAW_WARNING) parts.push(t.drawSoon(rest));
    return parts.join(' ');
  },
  resultDetail: ({ view, names, locale }) =>
    view.reason === null || view.winner === null
      ? null
      : boardTexts[locale].reason(view.reason, names, view.winner),
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
