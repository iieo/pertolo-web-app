'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat, type Locale } from '../../types';
import Board from './board';
import engine, { RANKS, rankOf, type Reveal } from './engine';
import texts, { boardTexts } from './i18n';
import { Illustration } from './scene';

function revealText(reveal: Reveal, names: readonly [string, string], locale: Locale) {
  const t = boardTexts[locale];
  const roller = names[reveal.roller];
  const lost = t.lost(names[reveal.loser], reveal.lost);
  if (!reveal.dice) return `${t.trusted(roller)} ${lost}`;
  const text = reveal.loser === reveal.roller ? t.lied : t.told;
  return `${text(roller, RANKS[reveal.claim]!, RANKS[rankOf(reveal.dice)]!)} ${lost}`;
}

const game = defineDuel({
  slug: 'maexchen',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => view.lives,
  skipReview: (view) => view.phase === 'answer',
  resultDetail: ({ view, names, locale }) => view.reveal && revealText(view.reveal, names, locale),
  status: ({ view, seat, isActive, names, locale, mode }) => {
    const t = boardTexts[locale];
    const other = names[otherSeat(seat)];
    if (view.phase === 'over') return null;
    if (view.phase === 'answer' && view.claim !== null) {
      const rank = RANKS[view.claim]!;
      return isActive ? t.claims(other, rank) : t.waitAnswer(other, rank);
    }
    // The person with the cup already knows how the last round ended.
    if (view.reveal && (view.phase === 'roll' || !isActive)) {
      return revealText(view.reveal, names, locale);
    }
    if (!isActive) return view.phase === 'roll' ? t.waitRoll(other) : t.waitAnnounce(other);
    return defaultStatus([seat], names, locale, mode === 'online' ? seat : null);
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
