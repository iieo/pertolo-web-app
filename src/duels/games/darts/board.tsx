'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SEAT_FG } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useAnimationLoop, usePlayback } from '../../kit/use-animation';
import { drawCrosshair, drawDart, MM, paintBoard, paintMark, SIZE, toPixel } from './art';
import {
  bedAt,
  bedCenter,
  type BoardNumber,
  checkout,
  NUMBERS,
  type Ring,
  splitBed,
  type Target,
  wedgeAt,
} from './beds';
import { C } from './colors';
import {
  type Dart,
  DARTS_PER_TURN,
  type DartsMove,
  type DartsState,
  MAX_HOLD,
  swayAt,
} from './engine';
import { bedName, bedShort, boardTexts } from './i18n';

const RINGS: readonly Ring[] = ['S', 'D', 'T'];
const FLIGHT_S = 0.24;
/** Nobody aims and throws faster than this. In ms. */
const MIN_HOLD = 250;

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<DartsState, DartsMove>) {
  const t = boardTexts[locale];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [target, setTarget] = useState<Target>('T20');
  /** Start of the hold on the clock of the page, null while people still choose. */
  const [hold, setHold] = useState<number | null>(null);
  const held = useRef(0);
  const flight = useRef(1);
  /** The finger that throws comes up again as a click. That click must not start the next hold. */
  const thrownByPress = useRef(false);

  if (hold !== null && !isActive) setHold(null);
  const aiming = isActive && hold !== null;

  const shown = useMemo<{ seat: 0 | 1; darts: readonly Dart[]; done: boolean }>(
    () =>
      view.darts.length === 0 && view.last
        ? { ...view.last, done: true }
        : { seat: view.turn, darts: view.darts, done: false },
    [view],
  );

  const pictures = useRef<{ board: HTMLCanvasElement; marks: Map<Target, HTMLCanvasElement> }>(
    null,
  );

  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    pictures.current ??= { board: paintBoard(), marks: new Map() };
    const { board, marks } = pictures.current;
    ctx.drawImage(board, 0, 0);
    if (isActive) {
      let mark = marks.get(target);
      if (!mark) marks.set(target, (mark = paintMark(target)));
      ctx.globalAlpha = aiming ? 0.5 : 0.85;
      ctx.drawImage(mark, 0, 0);
      ctx.globalAlpha = 1;
    }
    shown.darts.forEach((dart, i) => {
      const flying = i === shown.darts.length - 1 ? 1 - flight.current : 0;
      drawDart(
        ctx,
        shown.seat,
        toPixel(dart.x) + Math.round(flying * 10),
        toPixel(dart.y) + Math.round(flying * flying * 110),
        flying,
      );
    });
    if (aiming) {
      const center = bedCenter(target);
      const offset = swayAt(view.sway, view.hand, held.current);
      drawCrosshair(ctx, toPixel(center.x + offset.x), toPixel(center.y + offset.y));
    }
  }, [aiming, isActive, shown, target, view.hand, view.sway]);

  usePlayback({
    playKey: view.thrown,
    duration: FLIGHT_S,
    onFrame: (time) => {
      flight.current = time / FLIGHT_S;
      draw();
    },
    onDone: () => {
      const dart = shown.darts[shown.darts.length - 1];
      if (dart)
        playSound(view.last?.bust && shown.done ? 'bad' : dart.points === 0 ? 'miss' : 'place');
    },
  });

  useEffect(draw, [draw]);
  useAnimationLoop(() => {
    if (hold === null) return;
    held.current = Math.min(MAX_HOLD, Math.max(0, Math.round(performance.now() - hold)));
    draw();
  }, aiming);

  const release = () => {
    // The second half of a double tap on the button that starts the aiming
    if (held.current < MIN_HOLD) return;
    // What the last picture showed is what counts
    const move: DartsMove = { type: 'throw', target, held: held.current };
    setHold(null);
    flight.current = 0;
    onMove(move);
  };
  const take = () => {
    held.current = 0;
    setHold(performance.now());
  };

  const chooseAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const mm = (part: number) => (part - 0.5) * SIZE * MM;
    const x = mm((e.clientX - box.left) / box.width);
    const y = mm((e.clientY - box.top) / box.height);
    const bed = bedAt(x, y);
    setTarget(bed === 'M' ? `D${NUMBERS[wedgeAt(x, y)]!}` : bed);
  };

  const { ring, number } = splitBed(target);
  const bull = number === 25;
  const setRing = (next: Ring) => {
    const value = (bull ? 20 : number) as BoardNumber;
    setTarget(bull && next !== 'T' ? `${next}25` : `${next}${value}`);
  };
  const step = (by: number) => {
    const index = bull ? 0 : NUMBERS.indexOf(number as BoardNumber) + by;
    setTarget(`${ring}${NUMBERS[(index + 20) % 20]!}`);
  };

  const way = isActive
    ? checkout(view.rest[view.turn], DARTS_PER_TURN - view.darts.length, view.doubleOut)
    : null;
  const slot = (i: number) => shown.darts[i];
  const points = shown.darts.reduce((sum, dart) => sum + dart.points, 0);

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-md flex-col gap-2 duel-wide:w-56 lg:duel-wide:w-72">
          <div className="flex min-h-9 items-center justify-between gap-2 duel-wide:flex-col duel-wide:items-stretch">
            <ol aria-label={t.dartsOf(names[shown.seat])} className="flex gap-1.5">
              {Array.from({ length: DARTS_PER_TURN }, (_, i) => {
                const dart = slot(i);
                return (
                  <li
                    key={i}
                    className="flex h-9 w-12 items-center justify-center border-2 text-lg font-bold tabular-nums duel-wide:flex-1"
                    style={
                      dart
                        ? {
                            backgroundColor: SEAT_COLORS[shown.seat],
                            borderColor: C.ink,
                            color: SEAT_FG,
                          }
                        : { borderColor: '#ffffff80' }
                    }
                  >
                    <span aria-hidden>{dart ? bedShort(dart.bed) : ''}</span>
                    {dart && (
                      <span className="sr-only">
                        {t.hit(bedName(dart.bed, locale), dart.points)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="text-right text-base leading-tight font-semibold tabular-nums duel-wide:text-left">
              {way
                ? t.way(way.map(bedShort).join(' '))
                : shown.done && view.last?.bust
                  ? t.bustShort
                  : shown.darts.length > 0
                    ? t.sum(points)
                    : t.dart(DARTS_PER_TURN)}
            </p>
          </div>
          {(isActive || view.winner === null) && (
            <>
              <div className="flex gap-1.5 duel-wide:flex-wrap">
                <ActionButton
                  variant="plain"
                  className="min-h-11 w-11 shrink-0 px-0 duel-wide:w-auto duel-wide:flex-1"
                  aria-label={t.left}
                  disabled={!isActive || aiming}
                  onClick={() => step(-1)}
                >
                  <Arrow back />
                </ActionButton>
                <div
                  role="group"
                  aria-label={t.ring}
                  className="flex min-w-0 flex-1 gap-1.5 duel-wide:-order-1 duel-wide:basis-full"
                >
                  {RINGS.map((key, i) => (
                    <ActionButton
                      key={key}
                      variant={!bull && ring === key ? 'primary' : 'plain'}
                      className="min-h-11 flex-1 px-0"
                      aria-label={`${i + 1}x, ${[t.single, t.double, t.triple][i]}`}
                      aria-pressed={!bull && ring === key}
                      disabled={!isActive || aiming}
                      onClick={() => setRing(key)}
                    >
                      {i + 1}x
                    </ActionButton>
                  ))}
                  <ActionButton
                    variant={bull ? 'primary' : 'plain'}
                    className="min-h-11 flex-1 px-0"
                    aria-label={target === 'S25' ? t.bull : t.redBull}
                    aria-pressed={bull}
                    disabled={!isActive || aiming}
                    onClick={() => setTarget(target === 'D25' ? 'S25' : 'D25')}
                  >
                    {target === 'S25' ? '25' : '50'}
                  </ActionButton>
                </div>
                <ActionButton
                  variant="plain"
                  className="min-h-11 w-11 shrink-0 px-0 duel-wide:w-auto duel-wide:flex-1"
                  aria-label={t.right}
                  disabled={!isActive || aiming}
                  onClick={() => step(1)}
                >
                  <Arrow />
                </ActionButton>
              </div>
              <ActionButton
                className="w-full touch-manipulation text-lg"
                disabled={!isActive}
                onPointerDown={(e) => {
                  thrownByPress.current = false;
                  if (!aiming || e.button !== 0) return;
                  thrownByPress.current = true;
                  release();
                }}
                onClick={() => {
                  if (thrownByPress.current) {
                    thrownByPress.current = false;
                    return;
                  }
                  if (aiming) release();
                  else take();
                }}
              >
                {aiming ? t.throwNow : t.aim(bedName(target, locale))}
              </ActionButton>
            </>
          )}
        </div>
      }
    >
      <BoardFrame maxWidth={760}>
        <canvas
          ref={canvas}
          width={SIZE}
          height={SIZE}
          role="img"
          aria-label={t.board}
          className="absolute inset-0 h-full w-full touch-none [image-rendering:pixelated]"
          onPointerDown={(e) => {
            if (!isActive || e.button !== 0) return;
            if (aiming) return release();
            e.currentTarget.setPointerCapture(e.pointerId);
            chooseAt(e);
          }}
          onPointerMove={(e) => {
            if (isActive && !aiming && e.currentTarget.hasPointerCapture(e.pointerId)) chooseAt(e);
          }}
        />
      </BoardFrame>
    </BoardLayout>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 9 9"
      width="22"
      height="22"
      shapeRendering="crispEdges"
      style={back ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        fill="currentColor"
        d="M2 0h2v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1z"
      />
    </svg>
  );
}

/** The top of the board with two darts, painted with the same pictures as the game. */
export function Illustration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(paintBoard(), 0, 0);
    ctx.drawImage(paintMark('T20'), 0, 0);
    const place = (seat: 0 | 1, bed: Target, dx = 0) => {
      const { x, y } = bedCenter(bed);
      drawDart(ctx, seat, toPixel(x + dx), toPixel(y), 0);
    };
    place(1, 'S5');
    place(0, 'D1');
    drawCrosshair(ctx, toPixel(8), toPixel(-92));
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={SIZE}
      height={SIZE}
      className="mx-auto block w-full max-w-72 [image-rendering:pixelated]"
    />
  );
}
