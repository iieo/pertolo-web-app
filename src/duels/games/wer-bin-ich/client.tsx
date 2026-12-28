'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts, QUESTION_TEXTS } from './i18n';
import { PEOPLE } from './people';

const game = defineDuel({
  slug: 'wer-bin-ich',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: (view) =>
    view.phase === 'pick' || (view.asked.length === 0 && view.lastGuess === null),
  status: ({ view, seat, isActive, names, locale }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    if (view.phase === 'over') return null;
    if (view.phase === 'pick') {
      return view.mine === null ? t.statusPick : t.statusPicking(other);
    }
    const last = view.asked.at(-1);
    const answer = last && t.statusAnswer(QUESTION_TEXTS[locale][last.question][1], last.answer);
    if (view.phase === 'flip' && view.turn === seat) return answer ?? null;
    if (isActive) return view.again && answer ? `${answer} ${t.statusAgain(other)}` : t.statusAsk;
    if (view.lastGuess?.seat === seat) {
      return t.statusWrong(PEOPLE[view.lastGuess.person]?.name ?? '');
    }
    return answer ?? t.statusOther(other);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
