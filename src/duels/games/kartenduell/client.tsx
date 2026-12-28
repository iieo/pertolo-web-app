'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import { otherSeat } from '../../types';
import Board, { Illustration } from './board';
import engine, { PICKS, STORM_ROUND } from './engine';
import texts, { boardTexts, CARD_TEXTS } from './i18n';

const game = defineDuel({
  slug: 'kartenduell',
  engine,
  Board,
  texts,
  Illustration,
  skipReview: (view) =>
    view.phase === 'draft' || (view.before.length === 0 && view.log.length === 0),
  status: ({ view, seat, names, locale, mode }) => {
    const t = boardTexts[locale];
    if (view.phase !== 'battle') {
      return view.phase === 'draft' && view.picks.length === PICKS ? t.draftDone : null;
    }
    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    const note = view.round === STORM_ROUND - 1 ? t.stormSoon : t.round(view.round);
    return `${turn}. ${note}.`;
  },
  resultDetail: ({ view, seat, names, locale }) =>
    view.otherPicks
      ? boardTexts[locale].decks(
          names[otherSeat(seat)],
          view.otherPicks.map((card) => CARD_TEXTS[locale][card].name).join(', '),
        )
      : null,
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}
