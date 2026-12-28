'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board from './board';
import engine from './engine';
import texts, { roomTexts } from './i18n';
import { Illustration } from './illustration';
import { stories } from './stories';

const game = defineDuel({
  slug: 'fluchtraum',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, locale }) => {
    const { status } = roomTexts[locale];
    const { last } = view;
    const news =
      last && status[last.outcome](stories[locale][view.room].puzzles[last.puzzle]!.name);
    const progress = status.progress(view.solved.length, view.total);
    return news ? `${news} ${progress}` : progress;
  },
  resultDetail: ({ view, locale }) =>
    `${stories[locale][view.room].end} ${roomTexts[locale].result(view.minutes ?? 1, view.hintsTaken, view.mistakes)}`,
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
