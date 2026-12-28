'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { useLocale } from '../../kit/locale';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine from './engine';
import texts, { boardTexts } from './i18n';

function LocalIllustration() {
  return <Illustration locale={useLocale()} />;
}

const game = defineDuel({
  slug: 'stadt-land-fluss',
  engine,
  Board,
  texts,
  Illustration: LocalIllustration,
  scores: (view) => view.points,
  // On one phone there is nothing to see before the other person has written or judged as well.
  skipReview: () => true,
  status: ({ view, seat, isActive, names, locale }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    switch (view.phase) {
      case 'choose':
        return isActive ? t.statusChoose : t.statusChoosing(names[view.chooser]);
      case 'write':
        if (view.done) return t.statusWaitWrite(other);
        return view.deadline === null ? t.statusReady : t.statusWrite;
      case 'vote':
        return view.votes[seat] === null ? t.statusJudge : t.statusWaitJudge(other);
      default:
        return null;
    }
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
