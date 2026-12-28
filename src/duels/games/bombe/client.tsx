'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board from './board';
import { formatTime } from './bomb';
import engine from './engine';
import texts, { bombTexts } from './i18n';
import { Illustration } from './illustration';

const game = defineDuel({
  slug: 'bombe',
  engine,
  Board,
  texts,
  Illustration,
  status: ({ view, locale }) => {
    const { status } = bombTexts[locale];
    if (view.phase === 'ready') return status.ready;
    if (view.phase === 'paused') return status.paused;
    return status.running(view.solved, view.total, view.mistakes);
  },
  resultDetail: ({ view, locale }) => {
    const { result } = bombTexts[locale];
    if (view.phase === 'won') return result.won(formatTime(view.left), view.mistakes);
    return result[view.lostBy ?? 'time'](view.solved, view.total);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
