'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { SEATS } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

const game = defineDuel({
  slug: 'reaktionsduell',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.wins,
  status: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    if (view.phase === 'wait' || view.phase === 'grace') return t.statusWait;
    if (view.phase === 'go') return t.statusNow;
    if (view.phase !== 'ready') return null;
    const { last } = view;
    if (!last) return t.statusReady(view.round);
    return last.winner === null ? t.roundNone : t.roundWon(names[last.winner]);
  },
  resultDetail: ({ view, names, locale }) => {
    const t = boardTexts[locale];
    const list = SEATS.flatMap((seat) => {
      const best = view.best[seat];
      return best === null ? [] : [`${names[seat]} ${t.ms(best)}`];
    });
    return list.length > 0 ? t.best(list.join(', ')) : null;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
