'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './illustration';

const game = defineDuel({
  slug: 'quizduell',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: () => true,
  scores: (view) => view.scoreBefore,
  status: ({ view, seat, isActive, names, locale, mode }) => {
    const t = boardTexts[locale];
    if (view.phase === 'reveal') return t.solution;
    if (view.phase === 'choose') {
      return mode === 'online' && isActive ? t.chooseYou : t.choose(names[view.chooser]);
    }
    if (view.phase !== 'answer') return null;
    if (mode === 'local') return t.answerLocal(names[seat], names[otherSeat(seat)]);
    if (view.otherDone) return t.otherDone(names[otherSeat(seat)]);
    return view.question ? t.answerYou : null;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
