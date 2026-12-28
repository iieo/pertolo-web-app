import type {
  AnyDuelEngine,
  DuelOptions,
  DuelResult,
  EngineContext,
  Locale,
  MoveResult,
  Seat,
} from './types';

/** What both hosts share: the phone in local mode and the server in online mode. */

export const MAX_NAME_LENGTH = 20;

export function normalizeName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= MAX_NAME_LENGTH ? name : null;
}

/** Keeps two people with the same name apart. */
export function distinctName(name: string, taken: string): string {
  if (name.toLowerCase() !== taken.toLowerCase()) return name;
  return `${name.slice(0, MAX_NAME_LENGTH - 2)} 2`;
}

/** Unknown keys are dropped, unknown values fall back to the default. */
export function normalizeOptions(engine: AnyDuelEngine, raw: unknown): DuelOptions {
  const input = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(
    (engine.options ?? []).map((option) => {
      const value = Object.hasOwn(input, option.key) ? input[option.key] : undefined;
      const known = typeof value === 'string' && option.values.includes(value);
      return [option.key, known ? value : option.default];
    }),
  );
}

/** What the setup screen shows until people choose something. */
export function defaultOptions(engine: AnyDuelEngine, locale: Locale): DuelOptions {
  const languages = (engine.options ?? []).filter((option) => option.byLocale);
  return normalizeOptions(engine, Object.fromEntries(languages.map(({ key }) => [key, locale])));
}

export function engineVersion(engine: AnyDuelEngine): number {
  return engine.version ?? 1;
}

/** Applies every time limit that has passed. Returns the same object when nothing was due. */
export function expireDue(engine: AnyDuelEngine, state: unknown, ctx: EngineContext): unknown {
  let current = state;
  for (let i = 0; i < 20 && engine.deadline && engine.expire; i++) {
    const deadline = engine.deadline(current);
    if (deadline === null || ctx.now < deadline || engine.result(current)) break;
    current = engine.expire(current, ctx);
  }
  return current;
}

export function applyMove(
  engine: AnyDuelEngine,
  state: unknown,
  seat: Seat,
  rawMove: unknown,
  ctx: EngineContext,
): MoveResult<unknown> {
  if (engine.result(state)) return { ok: false, error: 'GAME_OVER' };
  if (!engine.active(state).includes(seat)) return { ok: false, error: 'NOT_YOUR_TURN' };
  const parsed = engine.moveSchema.safeParse(rawMove);
  if (!parsed.success) return { ok: false, error: 'INVALID_MOVE' };
  return engine.move(state, seat, parsed.data, ctx);
}

/** Running score over several games. In co-op games `wins` counts won and lost games. */
export interface Series {
  wins: readonly [number, number];
  draws: number;
}

export const EMPTY_SERIES: Series = { wins: [0, 0], draws: 0 };

export function addToSeries(series: Series, result: DuelResult): Series {
  const [a, b] = series.wins;
  if ('team' in result) {
    return { ...series, wins: result.team === 'won' ? [a + 1, b] : [a, b + 1] };
  }
  if (result.winner === 'draw') return { ...series, draws: series.draws + 1 };
  return { ...series, wins: result.winner === 0 ? [a + 1, b] : [a, b + 1] };
}
