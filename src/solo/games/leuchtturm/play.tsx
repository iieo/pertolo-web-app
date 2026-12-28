'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react';

import { panelClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { useAnimationLoop } from '@/duels/kit/use-animation';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { PlayLayout } from '../../kit/layout';
import { Stars } from '../../kit/level-select';
import { playSound } from '../../kit/settings';
import { T } from './art';
import { cargoOf, describe } from './describe';
import {
  type Dir,
  hint as findHint,
  type Move,
  moveFor,
  NUDGE_AFTER,
  parseLevel,
  replay,
  shine,
  solutions,
  starsFor,
} from './engine';
import { gameTexts } from './i18n';
import { LEVELS } from './levels';
import { addStars, isOpen, type Progress, type Run, startLevel } from './save';
import { type Placement, SeaPainter } from './scene';

/** Largest field in px. More only makes the texels coarse. */
const MAX_FIELD = 92;
const WIN_MS = 1500;
/** Pictures per second of the calm sea. Running light uses every frame. */
const SEA_RATE = 12;

interface Area {
  /** The whole screen and the free place for the board, in px. */
  screen: { w: number; h: number };
  board: { x: number; y: number; w: number; h: number };
  dpr: number;
}

export default function Play({
  locale,
  run,
  setRun,
  progress,
  setProgress,
  paused,
  calm,
  finish,
}: PlayProps<Progress, Run>) {
  const t = gameTexts[locale];
  const spec = LEVELS[run.level - 1]!;
  const level = useMemo(() => parseLevel(spec), [spec]);
  const { config, turns } = useMemo(() => replay(level, run.moves), [level, run.moves]);
  const light = useMemo(() => shine(level, config), [level, config]);
  const [hinted, setHinted] = useState<Move | null>(null);
  const [spoken, setSpoken] = useState('');

  const holder = useRef<HTMLDivElement>(null);
  const area = useArea(holder);
  const layout = area && place(area, level.w, level.h);
  const flip = layout?.placement.flip ?? false;

  /** Name of a field as people see it: columns are letters, rows are numbers. */
  const nameOf = (at: number) => {
    const x = at % level.w;
    const y = Math.floor(at / level.w);
    const [col, row] = flip ? [y, x] : [x, y];
    return `${String.fromCharCode(65 + col)}${row + 1}`;
  };
  const dirName = (dir: Dir) => t.dirs[flip ? ((dir ^ 1) as Dir) : dir];
  const bends = (lean: number) => t.dirs[lean === 1 ? 3 : 1];

  const solved = light.solved;
  const [nudge, setNudge] = useState(false);
  /** Seconds since more ships than ever had light. */
  const idle = useRef(0);
  const most = useRef(light.lit.size);
  const calmDown = () => {
    idle.current = 0;
    setNudge(false);
  };
  useEffect(() => {
    if (paused || solved || nudge) return;
    const timer = setInterval(() => {
      if (document.hidden || ++idle.current < NUDGE_AFTER) return;
      setNudge(true);
      setSpoken(t.nudge);
    }, 1000);
    return () => clearInterval(timer);
  }, [paused, solved, nudge, t]);

  const move = (next: Move) => {
    if (solved || paused) return;
    setHinted(null);
    const after = shine(level, replay(level, [...run.moves, next]).config);
    if (after.lit.size > most.current) {
      most.current = after.lit.size;
      calmDown();
    }
    playSound(
      after.awake.size > light.awake.size
        ? 'bad'
        : after.lit.size > light.lit.size
          ? 'good'
          : 'flip',
    );
    setSpoken(
      [t.lightLong(after.lit.size, level.ships.length), after.awake.size > 0 && t.whale]
        .filter(Boolean)
        .join('. '),
    );
    setRun((old) => ({ ...old, moves: [...old.moves, next] }));
  };

  useEffect(() => {
    if (!solved) return;
    const stars = starsFor(level.par, turns, run.hinted);
    const after = addStars(progress, run.level, stars);
    setProgress((old) => addStars(old, run.level, stars));
    const following = run.level + 1;
    const last = run.level === LEVELS.length;
    finish(
      {
        title: t.won,
        outcome: 'won',
        extra: <Stars count={stars} size={40} locale={locale} />,
        text: last
          ? t.allDone
          : stars === 3
            ? t.perfect
            : turns <= level.par
              ? t.hinted
              : t.better(level.par),
        score: turns,
        board: `level-${run.level}`,
        again: startLevel(run.level),
        next:
          !last && isOpen(after, following)
            ? { label: t.level(following), run: startLevel(following) }
            : undefined,
      },
      calm ? 700 : WIN_MS,
    );
    // Only the moment of the solution counts, `finish` ignores later calls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  const showHint = () => {
    const next = findHint(level, config, solutions(level).found);
    if (next === null) return;
    const piece = level.pieces[Math.floor(next / 8)]!;
    setHinted(next);
    calmDown();
    setSpoken(
      piece.kind === 'raft'
        ? t.hintRaft(nameOf(piece.docks[next % 8]!))
        : piece.kind === 'lamp'
          ? t.hintLamp(nameOf(piece.at))
          : t.hintMirror(nameOf(piece.at)),
    );
    if (!run.hinted) setRun((old) => ({ ...old, hinted: true }));
  };

  const spots = level.pieces.flatMap((piece, i) => {
    const wanted = hinted !== null && Math.floor(hinted / 8) === i;
    if (piece.kind !== 'raft') {
      const tile = level.tiles[piece.at]!;
      const half = tile.kind === 'mirror' && tile.half;
      const label =
        piece.kind === 'lamp'
          ? t.lamp(nameOf(piece.at), dirName(config[i] as Dir))
          : t.mirror(nameOf(piece.at), half, bends(config[i]!));
      return [{ at: piece.at, label, wanted, act: () => move(moveFor(level, config, i)) }];
    }
    return piece.docks.map((at, dock) => {
      const here = config[i] === dock;
      // With only two places a tap on the raft itself can mean just one thing.
      const target = here && piece.docks.length === 2 ? 1 - dock : dock;
      return {
        at,
        label: !here
          ? t.dock(nameOf(at), nameOf(piece.docks[config[i]!]!))
          : target === dock
            ? t.raftHere(nameOf(at), cargoOf(level, i, t))
            : t.raftGo(nameOf(at), cargoOf(level, i, t), nameOf(piece.docks[target]!)),
        wanted: wanted && hinted! % 8 === dock,
        act: () =>
          target === config[i] ? setSpoken(t.raftHelp) : move(moveFor(level, config, i, target)),
      };
    });
  });
  const cell = layout?.cell ?? 0;
  const position = (at: number) => {
    const x = at % level.w;
    const y = Math.floor(at / level.w);
    return { left: (flip ? y : x) * cell, top: (flip ? x : y) * cell, width: cell, height: cell };
  };
  spots.sort((a, b) => {
    const [p, q] = [position(a.at), position(b.at)];
    return p.top - q.top || p.left - q.left;
  });

  const buttons = useRef(new Map<number, HTMLButtonElement>());
  /** Where the keyboard goes on after the start and after a dialog. */
  const [stand, setStand] = useState<number | null>(null);
  const home = stand ?? spots[0]?.at;
  const ready = layout !== null;
  useEffect(() => {
    // The pieces only appear once the screen is measured, too late for the kit.
    if (!ready || !document.activeElement?.matches('body, main')) return;
    holder.current?.querySelector<HTMLElement>('[data-game-focus]')?.focus({ preventScroll: true });
  }, [ready]);
  /** Arrow keys go to the nearest piece in that direction. Without one the key does nothing. */
  const onKeyDown = (e: React.KeyboardEvent, at: number) => {
    const arrow = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key);
    if (arrow < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const from = position(at);
    let best: { at: number; way: number } | null = null;
    for (const spot of spots) {
      const to = position(spot.at);
      const dx = to.left - from.left;
      const dy = to.top - from.top;
      const [ahead, aside] = [
        [dx, dy],
        [dy, dx],
        [-dx, dy],
        [-dy, dx],
      ][arrow] as [number, number];
      if (ahead <= 0) continue;
      const way = ahead + Math.abs(aside) * 2.5;
      if (!best || way < best.way) best = { at: spot.at, way };
    }
    if (!best) return;
    e.preventDefault();
    buttons.current.get(best.at)?.focus();
  };

  const teach = run.moves.length === 0 || light.awake.size > 0 ? t.teach[run.level] : undefined;
  const message =
    hinted !== null || spoken === t.raftHelp
      ? spoken
      : nudge
        ? t.nudge
        : light.awake.size > 0
          ? t.whale
          : teach;

  return (
    <PlayLayout
      scene={
        layout && (
          <Sea
            key={run.level}
            level={level}
            config={config}
            light={light}
            placement={layout.placement}
            texel={layout.cell / T}
            offset={layout.offset}
            calm={calm}
            paused={paused}
          />
        )
      }
      status={
        <div className={cn(panelClass, 'flex flex-col gap-1 px-3 py-2')}>
          <div className="flex items-baseline justify-between gap-3 duel-wide:flex-wrap">
            <h1 className={cn(titleClass, 'text-xl leading-tight')}>{t.level(run.level)}</h1>
            <p className="flex gap-4 text-base leading-tight font-bold tabular-nums">
              <span>
                <span aria-hidden>
                  {t.light} {light.lit.size}/{level.ships.length}
                </span>
                <span className="sr-only">{t.lightLong(light.lit.size, level.ships.length)}</span>
              </span>
              <span>
                <span aria-hidden>
                  {t.turns} {turns}/{level.par}
                </span>
                <span className="sr-only">{t.turnsLong(turns, level.par)}</span>
              </span>
            </p>
          </div>
          <p className="min-h-[2lh] text-base leading-snug text-pretty text-(--px-on-wood-soft)">
            {message ?? t.chapters[Math.floor((run.level - 1) / 10)]!.title}
          </p>
        </div>
      }
      controls={
        <div className="grid grid-cols-3 gap-2 duel-wide:grid-cols-1">
          <ActionButton
            variant="plain"
            aria-disabled={turns === 0 || solved}
            onClick={() => {
              if (turns === 0 || solved) return;
              setHinted(null);
              setSpoken('');
              playSound('flip');
              setRun((old) => ({ ...old, moves: old.moves.slice(0, -1) }));
            }}
            className="gap-2 px-2 aria-disabled:opacity-60"
          >
            <Undo2 size={20} aria-hidden />
            {t.undo}
          </ActionButton>
          <ActionButton
            variant="plain"
            aria-label={t.resetLong}
            aria-disabled={(turns === 0 && !run.hinted) || solved}
            onClick={() => {
              if ((turns === 0 && !run.hinted) || solved) return;
              setHinted(null);
              setSpoken('');
              playSound('flip');
              setRun(startLevel(run.level));
            }}
            className="gap-2 px-2 aria-disabled:opacity-60"
          >
            <RotateCcw size={20} aria-hidden />
            {t.reset}
          </ActionButton>
          <ActionButton
            variant="plain"
            aria-disabled={solved}
            onClick={() => !solved && showHint()}
            className={cn('gap-2 px-2', nudge && 'ring-4 ring-(--px-honey)')}
          >
            <Lightbulb size={20} aria-hidden />
            {t.hint}
          </ActionButton>
        </div>
      }
    >
      <div ref={holder} className="absolute inset-0">
        {layout && (
          <div
            role="group"
            aria-label={t.board}
            className="absolute"
            style={{
              left: layout.inner.x,
              top: layout.inner.y,
              width: layout.inner.w,
              height: layout.inner.h,
            }}
          >
            {spots.map((spot) => (
              <button
                key={spot.at}
                ref={(element) => {
                  if (element) buttons.current.set(spot.at, element);
                  else buttons.current.delete(spot.at);
                }}
                type="button"
                data-game-focus={spot.at === home ? '' : undefined}
                aria-label={spot.label}
                onFocus={() => setStand(spot.at)}
                onClick={spot.act}
                onKeyDown={(e) => onKeyDown(e, spot.at)}
                style={position(spot.at)}
                className={cn(
                  'absolute cursor-pointer hover:bg-white/10 focus-visible:z-10 focus-visible:outline-4 focus-visible:-outline-offset-2 focus-visible:outline-(--px-moon)',
                  spot.wanted && 'ring-4 ring-(--px-honey) ring-inset motion-safe:animate-pulse',
                )}
              />
            ))}
          </div>
        )}
      </div>
      <div className="sr-only">
        {describe(level, config, light, t, nameOf, dirName, flip).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </PlayLayout>
  );
}

/** Measures the free place inside the screen again whenever one of them changes. */
function useArea(ref: React.RefObject<HTMLElement | null>): Area | null {
  const [area, setArea] = useState<Area | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      setArea({
        screen: { w: window.innerWidth, h: window.innerHeight },
        board: { x: box.left, y: box.top, w: box.width, h: box.height },
        dpr: window.devicePixelRatio || 1,
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref]);
  return area;
}

function place({ screen, board, dpr }: Area, cols: number, rows: number) {
  const size = (w: number, h: number) => Math.min(board.w / w, board.h / h, MAX_FIELD);
  const flip = size(rows, cols) > size(cols, rows) * 1.05;
  const [w, h] = flip ? [rows, cols] : [cols, rows];
  const free = size(w, h);
  // Whole device pixels per texel keep the picture even, unless the fields get too small to tap.
  const whole = (Math.floor((free * dpr) / T) * T) / dpr;
  const cell = whole >= Math.min(44, free) ? whole : free;
  const texel = cell / T;
  const inner = {
    x: Math.round((board.w - w * cell) / 2),
    y: Math.round((board.h - h * cell) / 2),
    w: w * cell,
    h: h * cell,
  };
  const x = Math.ceil((board.x + inner.x) / texel);
  const y = Math.ceil((board.y + inner.y) / texel);
  const offset = { x: board.x + inner.x - x * texel, y: board.y + inner.y - y * texel };
  const placement: Placement = {
    x,
    y,
    w: Math.ceil((screen.w - offset.x) / texel),
    h: Math.ceil((screen.h - offset.y) / texel),
    flip,
  };
  return { cell, inner, placement, offset };
}

function Sea({
  level,
  config,
  light,
  placement,
  texel,
  offset,
  calm,
  paused,
}: {
  level: ReturnType<typeof parseLevel>;
  config: readonly number[];
  light: ReturnType<typeof shine>;
  placement: Placement;
  texel: number;
  offset: { x: number; y: number };
  calm: boolean;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<SeaPainter | null>(null);
  const time = useRef(0);
  const waited = useRef(0);

  const paint = useCallback(
    () => painter.current?.paint(time.current, config, light),
    [config, light],
  );
  const { x, y, w, h, flip } = placement;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (context) painter.current = new SeaPainter(context, level);
  }, [level]);
  useEffect(() => {
    painter.current?.resize({ x, y, w, h, flip });
  }, [x, y, w, h, flip, level]);
  useEffect(() => {
    painter.current?.show(light, calm);
  }, [light, calm]);
  useEffect(paint, [paint, x, y, w, h, flip]);

  useAnimationLoop((dt) => {
    time.current += dt;
    waited.current += dt;
    if (!painter.current?.running && waited.current < 1 / SEA_RATE) return;
    waited.current = 0;
    paint();
  }, !calm && !paused);

  return (
    <canvas
      ref={canvas}
      width={w}
      height={h}
      aria-hidden
      className="absolute max-w-none [image-rendering:pixelated]"
      style={{ left: offset.x, top: offset.y, width: w * texel, height: h * texel }}
    />
  );
}
