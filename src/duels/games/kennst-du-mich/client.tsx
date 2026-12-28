'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { otherSeat } from '../../types';
import Board from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './illustration';

const game = defineDuel({
  slug: 'kennst-du-mich',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: () => true,
  scores: (view) => view.scoreBefore,
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    const local = mode === 'local';
    if (view.phase === 'reveal') return t.solution;
    if (view.phase !== 'play') return null;
    if (view.task === 'answer') return local ? t.answerLocal(names[seat], other) : t.answerYou;
    if (view.task === 'guess') return local ? t.guessLocal(names[seat], other) : t.guessYou(other);
    if (view.task === 'judge') return local ? t.judge(names[seat]) : t.judgeYou;
    return null;
  },
  resultDetail: ({ view, locale }) => {
    const all = view.solved.flat();
    return boardTexts[locale].together(all.filter((item) => item.right).length, all.length);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
