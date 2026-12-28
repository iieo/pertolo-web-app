import { otherSeat, type Locale, type Seat } from '../../types';
import type { CardId } from './cards';
import type { ClashEvent, ClashView } from './engine';
import { boardTexts, CARD_TEXTS } from './i18n';

/** What people should see right now: the running turn, or the turn before when it just began. */
export function currentEvents(view: ClashView): { mover: Seat; events: readonly ClashEvent[] } {
  return view.log.length > 0
    ? { mover: view.turn, events: view.log }
    : { mover: otherSeat(view.turn), events: view.before };
}

export function eventLines(
  view: ClashView,
  names: readonly [string, string],
  locale: Locale,
): string[] {
  const t = boardTexts[locale];
  const { mover, events } = currentEvents(view);
  if (events.length === 0) return [];
  const list = (cards: readonly CardId[]) =>
    cards.map((card) => CARD_TEXTS[locale][card].name).join(', ');

  const played = events.flatMap((event) => (event.type === 'play' ? [event.card] : []));
  const beaten = events.flatMap((event) =>
    event.type === 'hit' && event.defeated ? [event.card] : [],
  );
  const lines = [
    played.length > 0 ? t.plays(names[mover], list(played)) : t.playsNothing(names[mover]),
  ];
  for (const seat of [0, 1] as const) {
    const hits = events.flatMap((event) =>
      event.type === 'reef' && event.seat === seat && event.by !== 'storm' ? [event.damage] : [],
    );
    if (hits.length > 0) {
      lines.push(
        t.reefHit(
          names[seat],
          hits.reduce((sum, damage) => sum + damage, 0),
        ),
      );
    }
    const healed = events.reduce(
      (sum, event) => (event.type === 'heal' && event.seat === seat ? sum + event.amount : sum),
      0,
    );
    if (healed > 0) lines.push(t.healed(names[seat], healed));
  }
  if (beaten.length > 0) lines.push(t.beaten(list(beaten)));
  for (const event of events) {
    if (event.type === 'reef' && event.by === 'storm') lines.push(t.stormHit(event.damage));
  }
  return lines;
}
