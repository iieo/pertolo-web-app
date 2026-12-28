'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'wortduell',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: (view) => view.own.length === 0,
  status: ({ view, seat, isActive, names, locale }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    if (view.phase === 'set') return isActive ? t.statusSet : null;
    if (view.phase === 'over') return null;
    if (isActive) {
      if (view.lastChance) return t.statusLast(other);
      const last = view.other.at(-1);
      return last ? t.theySaid(other, last.word) : t.statusStart(other);
    }
    const last = view.own.at(-1);
    if (!last) return null;
    const count = (mark: string) => last.marks.filter((m) => m === mark).length;
    return t.summary(last.word, count('right'), count('elsewhere'));
  },
  resultDetail: ({ view, seat, result, names, locale }) => {
    const t = boardTexts[locale];
    if (!('winner' in result)) return null;
    if (result.winner !== 'draw') {
      const tries = result.winner === seat ? view.own.length : view.other.length;
      return t.wonBy(names[result.winner], tries);
    }
    const solved = view.own.at(-1)?.word === view.otherWord;
    return solved ? t.bothSolved(view.own.length) : t.noneSolved;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
