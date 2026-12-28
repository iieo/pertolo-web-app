'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './illustration';

const game = defineDuel({
  slug: 'montagsmaler',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: () => true,
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    const name = names[view.drawer];
    const draws = seat === view.drawer;
    if (view.phase === 'word') {
      if (mode === 'local') return t.chooseLocal(name, names[otherSeat(seat)]);
      return draws ? t.chooseYou : null;
    }
    if (view.phase === 'draw') {
      if (mode === 'local') return t.drawing(name, names[otherSeat(seat)]);
      return draws ? t.drawYou : t.guessYou(name);
    }
    if (view.phase === 'reveal') return t.round(view.round + 1, view.rounds);
    return null;
  },
  resultDetail: ({ view, locale }) =>
    boardTexts[locale].result(
      view.history.filter((drawn) => drawn.guessed).length,
      view.rounds,
      view.needed,
    ),
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
