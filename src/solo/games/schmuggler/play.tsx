'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { panelClass, titleOnNightClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { Stars } from '../../kit/level-select';
import { playSound } from '../../kit/settings';
import { useGameLoop } from '../../kit/use-game-loop';
import { useSnapshot } from '../../kit/use-snapshot';
import { type GameEvent, isHidden, type Level, medalsOf, mirrored, newWorld, step } from './engine';
import { TIME_GOALS } from './goals';
import { gameTexts } from './i18n';
import { chapterOf, levelOf } from './levels';
import { NightPainter, type View } from './painter';
import { route } from './route';
import { countsOf, restart, sailTo, type Sea, steerAlong, tenthsOf, waitBack } from './sea';
import {
  addResult,
  addTrip,
  isDone,
  LEVELS,
  maskOf,
  nextLevel,
  type Progress,
  type Run,
  startLevel,
} from './save';

/** Pixels until a finger steers instead of tapping, and until full speed. */
const DEAD = 9;
const FULL = 42;

export default function Play(props: PlayProps<Progress, Run>) {
  const { run } = props;
  return <Night key={`${run.level}-${run.trip?.leg ?? 'x'}`} {...props} />;
}

function Night(props: PlayProps<Progress, Run>) {
  const { locale, run, setRun, progress, setProgress, paused, calm, finish } = props;
  const t = gameTexts[locale];
  const { trip } = run;
  const goal = TIME_GOALS[run.level - 1]!;
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const timeText = useRef<HTMLSpanElement>(null);
  const painter = useRef<NightPainter | null>(null);
  const scale = useRef({ texel: 1, turned: false });

  const [sea] = useState<Sea>(() => {
    const level = trip ? mirrored(levelOf(run.level)) : levelOf(run.level);
    const world =
      run.world && run.world.state === 'play' ? structuredClone(run.world) : newWorld(level);
    return {
      level,
      world,
      path: [],
      tries: run.tries,
      lost: trip?.time ?? 0,
      back: 0,
    };
  });
  const { level } = sea;

  const input = useRef({ x: 0, y: 0, decoy: false });
  const keys = useRef(new Set<string>());
  const finger = useRef<{ id: number; x: number; y: number; steers: boolean } | null>(null);
  const [crates, setCrates] = useState(sea.world.crates);
  const [decoys, setDecoys] = useState(sea.world.decoys);
  const hint = trip ? undefined : t.hints[run.level];
  const [message, setMessage] = useState<{ text: string; tone: 'calm' | 'loud'; hint?: boolean }>({
    text: run.world && run.world.began !== null ? '' : (hint ?? ''),
    tone: 'calm',
    hint: true,
  });
  const messageLeft = useRef(hint ? 9 : 0);
  const wasHidden = useRef(false);
  const over = useRef(false);

  const say = useCallback((text: string, seconds = 1.8, tone: 'calm' | 'loud' = 'calm') => {
    messageLeft.current = seconds;
    setMessage({ text, tone });
  }, []);

  useSnapshot(props, () => {
    const { tries, lost } = countsOf(sea);
    return {
      ...run,
      tries,
      trip: trip && { ...trip, time: lost },
      world: sea.world.state === 'play' ? structuredClone(sea.world) : null,
    };
  });

  useEffect(() => {
    const element = holder.current;
    const context = canvas.current?.getContext('2d', { alpha: false });
    if (!element || !context) return;
    painter.current = new NightPainter(context);
    const measure = () => {
      const { view, texel } = viewOf(element.clientWidth, element.clientHeight, level);
      const target = canvas.current!;
      target.width = view.w;
      target.height = view.h;
      target.style.width = `${view.w * texel}px`;
      target.style.height = `${view.h * texel}px`;
      scale.current = { texel, turned: view.turned };
      painter.current!.open(level, chapterOf(run.level), view);
      painter.current!.paint(sea.world, 0, calm, null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [level, sea, calm, run.level]);

  const letGo = useCallback(() => {
    input.current = { x: 0, y: 0, decoy: false };
    keys.current.clear();
    finger.current = null;
    if (stick.current) stick.current.hidden = true;
  }, []);
  useEffect(() => {
    if (paused) letGo();
  }, [paused, letGo]);

  const again = useCallback(() => {
    if (over.current) return;
    input.current.decoy = false;
    restart(sea);
    setCrates(0);
    setDecoys(sea.world.decoys);
    messageLeft.current = 0;
    setMessage({ text: '', tone: 'calm' });
  }, [sea]);

  const onEvent = (event: GameEvent) => {
    const { world } = sea;
    const ring = painter.current;
    switch (event) {
      case 'crate':
        playSound('good');
        ring?.ring(world.x, world.y, 'loud', 14);
        setCrates(world.crates);
        return say(
          world.crates === (1 << level.crates.length) - 1 && level.crates.length > 1
            ? t.allCrates
            : t.gotCrate,
        );
      case 'bell':
        playSound('good');
        return ring?.ring(world.x, world.y, 'loud', 110);
      case 'winch':
        playSound('roll');
        ring?.ring(world.x, world.y, 'calm', 24);
        return say(t.chainDown);
      case 'decoy':
        playSound('place');
        setDecoys(world.decoys);
        return say(t.decoyOut);
      case 'spotted':
        playSound('miss');
        return say(t.spotted, 3, 'loud');
      case 'lost':
        return say(t.lost, 1.2);
      case 'caught':
        playSound('hit');
        ring?.ring(world.x, world.y, 'loud', 50);
        letGo();
        return say(t.caught, 1.6, 'loud');
      case 'won':
        return arrive();
    }
  };

  const arrive = () => {
    const { world } = sea;
    over.current = true;
    letGo();
    const time = Math.max(1, tenthsOf(world));
    const medals = medalsOf(level, world, goal);
    if (trip) {
      const total = sea.lost + time;
      if (trip.leg < 2) {
        playSound('good');
        const leg = trip.leg + 1;
        setRun({
          level: trip.levels[leg]!,
          world: null,
          tries: sea.tries,
          trip: { ...trip, leg, time: total },
        });
        return;
      }
      setProgress((old) => addTrip(old, trip.day, total));
      finish({
        title: t.tripWon,
        outcome: 'won',
        score: total,
        board: `daily-${trip.day}`,
        lines: [{ label: t.triesLabel, value: String(sea.tries) }],
        again: {
          ...run,
          level: trip.levels[0]!,
          world: null,
          tries: 1,
          trip: { ...trip, leg: 0, time: 0 },
        },
      });
      return;
    }
    const mask = maskOf(medals);
    const kept = (progress.stars[run.level] ?? 0) | mask;
    const best = Math.min(time, progress.times[run.level] ?? time);
    setProgress((old) => addResult(old, run.level, medals, time));
    const last = run.level === LEVELS;
    const left = nextLevel(addResult(progress, run.level, medals, time));
    const allDone = isDone(progress, left);
    const following = last && !allDone ? left : run.level + 1;
    const rows = [
      { on: kept & 1, now: mask & 1, label: t.starTime(goal) },
      { on: kept & 2, now: mask & 2, label: t.starUnseen },
      { on: kept & 4, now: mask & 4, label: t.starCargo },
    ];
    finish(
      {
        title: mask === 7 ? t.wonAll : t.won,
        outcome: 'won',
        text: last && allDone ? t.finale : undefined,
        extra: (
          <ul className="flex flex-col gap-2 text-lg leading-snug">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center gap-3">
                <Stars count={row.on ? 1 : 0} of={1} size={27} />
                <span className="flex-1 font-bold">{row.label}</span>
                <span className="text-base">{row.on ? t.has : t.misses}</span>
              </li>
            ))}
          </ul>
        ),
        lines: [
          { label: t.timeLabel, value: t.time(time) },
          { label: t.bestLabel, value: t.time(best) },
        ],
        next:
          last && allDone ? undefined : { label: t.play(following), run: startLevel(following) },
        again: startLevel(run.level),
      },
      calm ? 300 : 700,
    );
  };

  const shownTime = () => tenthsOf(sea.world) + (trip ? sea.lost : 0);

  const steer = () => {
    const pressed = keys.current;
    let x = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0);
    let y = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0);
    if (x === 0 && y === 0) [x, y] = [input.current.x, input.current.y];
    if (x === 0 && y === 0) return steerAlong(sea);
    sailTo(sea, []);
    return scale.current.turned ? { x: y, y: -x } : { x, y };
  };

  useGameLoop({
    running: !paused,
    step: (dt) => {
      if (messageLeft.current > 0) {
        messageLeft.current -= dt;
        // Once the boat is moving, the hint should not cover the goal for long.
        if (sea.world.began !== null) messageLeft.current = Math.min(messageLeft.current, 3);
        if (messageLeft.current <= 0) setMessage({ text: '', tone: 'calm' });
      }
      if (sea.world.state === 'caught') {
        input.current.decoy = false;
        if (waitBack(sea, dt) > (calm ? 0.6 : 0.85)) {
          restart(sea);
          setCrates(0);
          setDecoys(sea.world.decoys);
        }
        return;
      }
      if (over.current) return;
      step(level, sea.world, { ...steer(), decoy: input.current.decoy }, dt, onEvent);
      input.current.decoy = false;
      const hidden = isHidden(level, sea.world.x, sea.world.y, sea.world.time);
      if (hidden && !wasHidden.current && messageLeft.current <= 0) say(t.hiddenNow, 1.4);
      wasHidden.current = hidden;
    },
    draw: (_, dt) => {
      painter.current?.paint(sea.world, dt, calm, sea.path.at(-1) ?? null);
      const time = t.time(shownTime());
      if (timeText.current && timeText.current.textContent !== time)
        timeText.current.textContent = time;
    },
  });

  const live = !paused;
  useEffect(() => {
    if (!live) return;
    const names: Record<string, string> = {
      ArrowUp: 'up',
      w: 'up',
      ArrowDown: 'down',
      s: 'down',
      ArrowLeft: 'left',
      a: 'left',
      ArrowRight: 'right',
      d: 'right',
    };
    const nameOf = (key: string) => names[key] ?? names[key.toLowerCase()];
    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const name = nameOf(e.key);
      if (name) {
        e.preventDefault();
        keys.current.add(name);
        return;
      }
      if (e.repeat) return;
      if (e.key === 'r' || e.key === 'R') again();
      if (e.key === ' ' && !(e.target as HTMLElement).closest?.('button, a')) {
        e.preventDefault();
        input.current.decoy = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      const name = nameOf(e.key);
      if (name) keys.current.delete(name);
    };
    const { current: held } = keys;
    const clear = () => held.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [live, again]);

  const placeStick = (x: number, y: number, dx: number, dy: number) => {
    const element = stick.current;
    const box = holder.current?.getBoundingClientRect();
    if (!element || !box) return;
    element.hidden = false;
    element.style.transform = `translate(${x - box.left}px, ${y - box.top}px)`;
    (element.lastElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const fingerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || finger.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, steers: false };
  };
  const fingerMove = (e: React.PointerEvent) => {
    const at = finger.current;
    if (!at || at.id !== e.pointerId) return;
    let [dx, dy] = [e.clientX - at.x, e.clientY - at.y];
    const d = Math.hypot(dx, dy);
    if (!at.steers && d < DEAD) return;
    at.steers = true;
    if (d > FULL) {
      // The middle follows, so turning round always takes the same short way.
      at.x += dx - (dx / d) * FULL;
      at.y += dy - (dy / d) * FULL;
      [dx, dy] = [(dx / d) * FULL, (dy / d) * FULL];
    }
    const force = Math.min(1, (d / FULL) * 1.35);
    input.current.x = d > 4 ? (dx / Math.max(1, Math.min(d, FULL))) * force : 0;
    input.current.y = d > 4 ? (dy / Math.max(1, Math.min(d, FULL))) * force : 0;
    placeStick(at.x, at.y, dx, dy);
  };
  const fingerUp = (e: React.PointerEvent) => {
    const at = finger.current;
    if (!at || at.id !== e.pointerId) return;
    const tapped = !at.steers && e.type === 'pointerup';
    finger.current = null;
    input.current.x = input.current.y = 0;
    if (stick.current) stick.current.hidden = true;
    const box = holder.current?.getBoundingClientRect();
    if (!tapped || !box || !painter.current || sea.world.state !== 'play') return;
    const { texel } = scale.current;
    const to = painter.current.place((e.clientX - box.left) / texel, (e.clientY - box.top) / texel);
    sailTo(sea, route(level, sea.world, to, sea.world.open));
  };

  const onBoard = [0, 1, 2, 3].filter((i) => crates & (1 << i)).length;
  return (
    <div
      ref={holder}
      tabIndex={-1}
      data-game-focus
      role="group"
      aria-label={t.area}
      className="absolute inset-0 touch-none overflow-hidden outline-none select-none"
    >
      <canvas
        ref={canvas}
        aria-hidden
        className="absolute top-0 left-0 [image-rendering:pixelated]"
      />
      <div
        className="absolute inset-0"
        onPointerDown={fingerDown}
        onPointerMove={fingerMove}
        onPointerUp={fingerUp}
        onPointerCancel={fingerUp}
      />
      <div ref={stick} hidden aria-hidden className="pointer-events-none absolute top-0 left-0">
        <div className="absolute -top-10 -left-10 size-20 border-3 border-(--px-parchment)/60" />
        <div className="absolute -top-4 -left-4 size-8 border-3 border-(--px-ink) bg-(--px-parchment)" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+3.25rem)] flex flex-col items-center gap-1 px-3 text-center duel-wide:right-auto duel-wide:left-[max(0.75rem,env(safe-area-inset-left))] duel-wide:w-32 duel-wide:items-start duel-wide:px-0 duel-wide:text-left">
        <h2 className={cn(titleOnNightClass, 'text-xl leading-tight')}>
          {trip ? t.tripTitle(trip.leg + 1) : t.title(run.level, t.names[run.level - 1]!)}
        </h2>
        <p
          className={cn(
            titleOnNightClass,
            'flex gap-x-5 font-sans text-lg leading-tight font-bold tabular-nums duel-wide:flex-col',
          )}
        >
          <span ref={timeText}>{t.time(shownTime())}</span>
          {level.crates.length > 0 && !trip && (
            <span>{t.crates(onBoard, level.crates.length)}</span>
          )}
        </p>
      </div>
      <p
        role="status"
        className={cn(
          'pointer-events-none absolute top-[calc(env(safe-area-inset-top)+7rem)] left-1/2 w-max max-w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 text-center text-lg leading-snug font-bold text-balance duel-wide:top-3',
          message.text && panelClass,
          message.text && 'px-4 py-2.5',
          // On short phones the goal lies right below the title.
          message.text &&
            '[@media(max-height:700px)_and_(orientation:portrait)]:top-[calc(env(safe-area-inset-top)+6.25rem)] [@media(max-height:700px)_and_(orientation:portrait)]:px-2 [@media(max-height:700px)_and_(orientation:portrait)]:py-1 [@media(max-height:700px)_and_(orientation:portrait)]:text-base',
          message.tone === 'loud' && message.text && 'bg-(--px-berry-dark,#74203c)',
        )}
      >
        {message.text}
        {message.hint && message.text && run.level === 1 && (
          <span className="hidden font-normal [@media(hover:hover)]:block">{t.hintKeys}</span>
        )}
      </p>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between gap-3 pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        <ActionButton
          variant="plain"
          className="pointer-events-auto min-h-12 px-4 duel-wide:max-w-32"
          onClick={() => {
            again();
            holder.current?.focus({ preventScroll: true });
          }}
        >
          {t.restart}
        </ActionButton>
        {level.decoys > 0 && (
          <ActionButton
            className="pointer-events-auto min-h-12 px-4 aria-disabled:opacity-60 duel-wide:max-w-32"
            aria-disabled={decoys === 0}
            onClick={() => {
              input.current.decoy = true;
            }}
          >
            {decoys > 0 ? t.decoy(decoys) : t.decoyNone}
          </ActionButton>
        )}
      </div>
    </div>
  );
}

/** Whole device pixels per texel, the map in the middle of what the texts leave free. */
function viewOf(width: number, height: number, level: Level): { view: View; texel: number } {
  const dpr = window.devicePixelRatio || 1;
  const turned = width > height;
  const [cols, rows] = turned ? [level.h, level.w] : [level.w, level.h];
  const low = height < 560;
  const [top, bottom] = turned && low ? [4, 4] : [104, 72];
  const side = turned && low ? 132 : 4;
  const room = Math.min((width - side * 2) / cols, (height - top - bottom) / rows);
  const dots = Math.max(1, Math.floor((room * dpr) / 16));
  const texel = dots / dpr;
  const [w, h] = [Math.ceil(width / texel), Math.ceil(height / texel)];
  const free = height - top - bottom;
  return {
    texel,
    view: {
      w,
      h,
      turned,
      x: Math.round((width / texel - cols * 16) / 2),
      y: Math.round((top + (free - rows * 16 * texel) * (turned ? 0.5 : 0.85)) / texel),
    },
  };
}
