'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import Board, { Illustration } from './board';
import engine from './engine';
import texts from './i18n';

const game = defineDuel({ slug: 'gomoku', engine, Board, texts, Illustration });

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
