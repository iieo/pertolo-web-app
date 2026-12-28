'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { Illustration } from './art';
import Board from './board';
import engine, { counts } from './engine';
import texts, { boardTexts, squareName } from './i18n';

const game = defineDuel({
  slug: 'reversi',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => counts(view.cells),
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    const { last, passed, turn, over } = view;
    if (over || last === null) return null;
    const me = mode === 'online' ? seat : null;
    const move = t.last(names[last.seat], squareName(last.at), last.flipped.length);
    if (passed !== null) {
      const who = (s: typeof seat) => (s === me ? null : names[s]);
      return `${move} ${t.passed(who(passed), who(turn))}`;
    }
    return `${move} ${defaultStatus([turn], names, locale, me)}.`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
