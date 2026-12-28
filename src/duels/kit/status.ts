import type { Locale, Seat } from '../types';
import type { DuelClient, StatusArgs } from './define';
import { KIT_TEXTS } from './i18n';

export function defaultStatus(
  active: readonly Seat[],
  names: readonly [string, string],
  locale: Locale,
  me: Seat | null,
): string {
  const t = KIT_TEXTS[locale];
  const [first] = active;
  if (first === undefined) return '';
  if (me === null) return active.length === 2 ? t.bothTurn : t.isTurn(names[first]);
  if (!active.includes(me)) return t.waitFor(names[first]);
  return t.yourTurn;
}

export function statusText(
  game: DuelClient,
  args: StatusArgs<unknown>,
  active: readonly Seat[],
): string {
  const me = args.mode === 'online' ? args.seat : null;
  return game.status?.(args) ?? defaultStatus(active, args.names, args.locale, me);
}

export function errorText(game: DuelClient, locale: Locale, error: string): string {
  const t = KIT_TEXTS[locale];
  return game.texts[locale].errors?.[error] ?? t.errors[error] ?? t.invalidMove;
}
