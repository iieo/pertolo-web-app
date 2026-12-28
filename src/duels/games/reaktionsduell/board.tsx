'use client';

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { cn } from '@/lib/utils';
import { otherSeat, type Seat, SEATS } from '../../types';
import { INK, PANEL, SIGN_COLORS } from './colors';
import { type ReactionMove, type ReactionView, SLOW_MS } from './engine';
import { boardTexts } from './i18n';
import { SignArt } from './sign-art';
import { DECOY_MS, type Sign } from './signs';

type Props = BoardProps<ReactionView, ReactionMove>;

/** A tap right after a round was still meant for that round. */
const SETTLE_MS = 700;
const KEYS = { a: 0, l: 1 } as const;

export default function Board({
  view,
  views,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
  clock,
}: Props) {
  const local = mode === 'local' && views !== undefined;
  const { phase, round } = view;

  /** When the picture with the sign was handed to the display, on the clock of touch events. */
  const shownAt = useRef<number | null>(null);
  const settledAt = useRef(0);

  useLayoutEffect(() => {
    // Not in 'grace': after a guess of the other person a tap in time is still measured
    if (phase === 'ready' || phase === 'wait') shownAt.current = null;
    if (phase !== 'go') return;
    const id = requestAnimationFrame((now) => {
      shownAt.current = now;
    });
    playSound('good');
    return () => cancelAnimationFrame(id);
  }, [phase, round]);

  useEffect(() => {
    settledAt.current = performance.now() + (round > 1 ? SETTLE_MS : 0);
  }, [round]);

  const decoy = useDecoy(view, clock);

  const press = (who: Seat, at: number) => {
    const own = views?.[who] ?? view;
    if (!isActive) return;
    if (phase === 'ready') {
      if (own.ready[who] || performance.now() < settledAt.current) return;
      playSound('place');
      onMove({ type: 'ready' }, who);
    } else if (phase === 'wait') {
      onMove({ type: 'early' }, who);
    } else if ((phase === 'go' || phase === 'grace') && !own.tapped[who]) {
      const shown = shownAt.current;
      const ms = shown === null ? -1 : Math.round(at - shown);
      onMove(ms < 0 ? { type: 'early' } : { type: 'tap', ms: Math.min(SLOW_MS, ms) }, who);
    }
  };

  // Whoever does not tap at all must not keep the round open
  const giveUp = useEffectEvent(() => {
    for (const who of local ? SEATS : [seat]) {
      if (!(views?.[who] ?? view).tapped[who]) {
        onMove({ type: 'slow' }, who);
        break;
      }
    }
  });
  const open = phase === 'go' && isActive;
  const { tapped } = view;
  useEffect(() => {
    if (!open) return;
    const since = shownAt.current ?? performance.now();
    const id = setTimeout(giveUp, Math.max(20, since + SLOW_MS + 50 - performance.now()));
    return () => clearTimeout(id);
  }, [open, tapped]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (local) {
      const who = KEYS[e.key.toLowerCase() as keyof typeof KEYS];
      if (who === undefined) return;
      e.preventDefault();
      press(who, e.timeStamp);
    } else if (e.key === ' ' && !(e.target as Element).closest?.('button, a, input, dialog')) {
      e.preventDefault();
      press(seat, e.timeStamp);
    }
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const half = (who: Seat, turned: boolean) => (
    <Half
      key={who}
      who={who}
      view={views?.[who] ?? view}
      names={names}
      locale={locale}
      decoy={decoy}
      turned={turned}
      hint={local ? (who === 0 ? 'A' : 'L') : null}
      showName={local}
      onPress={(at) => press(who, at)}
    />
  );

  if (!local) return <div className="flex h-full w-full">{half(seat, false)}</div>;
  return (
    <div className="flex h-full w-full flex-col-reverse gap-2 duel-wide:flex-row">
      {half(0, false)}
      {half(1, true)}
    </div>
  );
}

/** The wrong sign that shows right now, if any. */
function useDecoy(view: ReactionView, clock: () => number): Sign | null {
  const [shown, setShown] = useState<{ key: number; sign: Sign } | null>(null);
  const { phase, waitSince, decoys } = view;
  const waiting = phase === 'wait';
  const now = useCallback(() => clock() - waitSince, [clock, waitSince]);
  useEffect(() => {
    if (!waiting) return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = now();
      const current = decoys.find(({ at }) => time >= at && time < at + DECOY_MS);
      setShown(current ? { key: waitSince, sign: current.sign } : null);
      if (current) playSound('flip');
      const next = current
        ? current.at + DECOY_MS
        : (decoys.find(({ at }) => at > time)?.at ?? null);
      if (next !== null) id = setTimeout(tick, Math.max(10, next - time));
    };
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [decoys, now, waitSince, waiting]);
  return waiting && shown?.key === waitSince ? shown.sign : null;
}

function Half({
  who,
  view,
  names,
  locale,
  decoy,
  turned,
  hint,
  showName,
  onPress,
}: {
  who: Seat;
  view: ReactionView;
  names: readonly [string, string];
  locale: Props['locale'];
  decoy: Sign | null;
  turned: boolean;
  hint: string | null;
  showName: boolean;
  onPress: (at: number) => void;
}) {
  const t = boardTexts[locale];
  const { phase, last } = view;
  const other = names[otherSeat(who)];
  const done = view.tapped[who];
  const big = phase === 'go' && !done ? view.sign : decoy;
  const between = phase === 'ready' || phase === 'over';
  const ground = big ? SIGN_COLORS[big].ground : between ? PANEL.ready : PANEL.wait;

  let verdict: string | null = null;
  let time: number | null = null;
  if (between && last) {
    time = last.early[who] ? null : last.times[who];
    if (last.early[who]) verdict = t.early;
    else if (last.reason === 'early') verdict = t.lucky(other);
    else if (last.reason === 'same') verdict = t.same;
    else if (last.reason === 'slow') verdict = last.times[who] === null ? t.slow : t.late(other);
    else verdict = last.winner === who ? t.faster : t.slower;
  }

  const headline = big
    ? t.signs[big]
    : phase === 'go'
      ? view.ownTime === null
        ? t.slow
        : t.ms(view.ownTime)
      : phase === 'grace' || phase === 'wait'
        ? t.wait
        : null;

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0) onPress(e.timeStamp);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) onPress(e.timeStamp);
      }}
      // Screen readers send a click without a pointer before it
      onClick={(e) => {
        if (e.detail === 0) onPress(e.timeStamp);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'relative min-h-0 min-w-0 flex-1 touch-none text-white select-none focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-white',
        turned && 'rotate-180 duel-wide:rotate-0',
      )}
      style={{
        backgroundColor: ground,
        // Planks while nothing is going on, plain colour while it counts
        backgroundImage: between
          ? `repeating-linear-gradient(${PANEL.readyLine}66 0 3px, transparent 3px 45px, ${INK}99 45px 48px)`
          : undefined,
        boxShadow: `inset 0 0 0 4px ${INK}, inset 0 0 0 8px ${SEAT_COLORS[who]}`,
      }}
    >
      <span className="absolute inset-3 flex flex-col items-center justify-center gap-2 overflow-hidden text-center">
        {showName && (
          <span className="flex max-w-full items-center gap-2 text-base font-semibold">
            <SeatMark seat={who} size={16} />
            <span className="truncate">{names[who]}</span>
          </span>
        )}
        {between ? (
          <>
            {verdict && (
              <span className="text-2xl leading-tight font-bold">
                {time !== null && <span className="tabular-nums">{t.ms(time)}. </span>}
                {verdict}
              </span>
            )}
            {phase === 'ready' && (
              <>
                <span className="flex items-center gap-3">
                  <SignArt sign={view.sign} className="size-14 shrink-0" />
                  <span className="flex flex-col text-left leading-tight">
                    <span className="text-base">{t.waitFor}</span>
                    <span className="text-2xl font-bold">{t.signs[view.sign]}</span>
                  </span>
                </span>
                <span className="text-lg leading-tight font-semibold">
                  {view.ready[who] ? `${t.isReady}. ${t.waitOther(other)}` : t.tapReady}
                </span>
                {hint && (
                  <span className="hidden text-base [@media(hover:hover)]:block">
                    {t.key(hint)}
                  </span>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {big && <SignArt sign={big} className="min-h-0 w-full max-w-64 flex-1 max-h-64" />}
            <span className="text-4xl leading-none font-bold tabular-nums">{headline}</span>
            {!big && phase !== 'go' && (
              <span className="flex items-center gap-2 text-lg">
                <SignArt sign={view.sign} className="size-9" />
                {t.signs[view.sign]}
              </span>
            )}
          </>
        )}
      </span>
    </button>
  );
}

/** Two halves: one waits, one has just seen the sign. */
export function Illustration() {
  const box = (x: number, seat: Seat, ground: string) => (
    <g>
      <rect x={x} width="46" height="40" fill={INK} />
      <rect x={x + 1} y="1" width="44" height="38" fill={SEAT_COLORS[seat]} />
      <rect x={x + 2} y="2" width="42" height="36" fill={ground} />
    </g>
  );
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-80">
      <svg viewBox="0 0 96 40" shapeRendering="crispEdges" className="block w-full">
        {box(0, 0, SIGN_COLORS.star.ground)}
        {box(50, 1, SIGN_COLORS.star.ground)}
      </svg>
      <SignArt sign="star" className="absolute top-[15%] left-[9%] w-[30%]" />
      <SignArt sign="star" className="absolute top-[15%] left-[61%] w-[30%]" />
    </div>
  );
}
