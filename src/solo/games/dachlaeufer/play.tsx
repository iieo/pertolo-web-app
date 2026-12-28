'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { panelClass, sheetClass, titleOnNightClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { playSound } from '../../kit/settings';
import { useGameLoop } from '../../kit/use-game-loop';
import { useSnapshot } from '../../kit/use-snapshot';
import { Course } from './course';
import {
  DISTRICT,
  districtAt,
  DISTRICTS,
  type GameEvent,
  hitBy,
  metres,
  newRunner,
  step,
} from './engine';
import { gameTexts } from './i18n';
import { countsOf, missionAt, valueOf } from './missions';
import { RoofPainter, type View } from './painter';
import { book, type Progress, type Run } from './save';
import { backToLesson, lessonsOf, newsAhead, passLesson, type World } from './teach';
import { outfitOf } from './wardrobe';

const SWIPE = 20;
const touchClass =
  'pointer-events-auto min-h-16 flex-1 touch-none text-xl select-none duel-wide:w-36 duel-wide:flex-none';

export default function Play(props: PlayProps<Progress, Run>) {
  const { locale, run, progress, setProgress, paused, calm, finish } = props;
  const t = gameTexts[locale];
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<RoofPainter | null>(null);
  const metreText = useRef<HTMLSpanElement>(null);
  const lanternText = useRef<HTMLSpanElement>(null);

  // The world changes in place, only the kit's snapshot turns it back into a run.
  const [world] = useState<World>(() => {
    const from = run.from * DISTRICT;
    const course = new Course(run.seed, from, run.welcome);
    course.reach((run.runner?.x ?? from) + 1200);
    return {
      course,
      runner: run.runner ? structuredClone(run.runner) : newRunner(from, 0, run.skills),
      lessons: lessonsOf(course),
    };
  });
  const input = useRef({ press: false, held: false, slide: false, slideOnce: false });
  const seen = useRef(new Set(run.welcome ? [...progress.seen, 'over'] : progress.seen));
  const done = useRef(new Set<number>());
  const ending = useRef(false);
  const lastPlace = useRef(districtAt(world.runner.x));
  const messageLeft = useRef(0);
  const retry = useRef(0);

  const [message, setMessage] = useState('');
  const [lesson, setLesson] = useState<number | null>(null);

  const say = useCallback((text: string, seconds = 2.6) => {
    messageLeft.current = seconds;
    setMessage(text);
  }, []);

  useSnapshot(props, () => ({ ...run, runner: structuredClone(world.runner) }));

  useEffect(() => {
    const element = holder.current;
    const context = canvas.current?.getContext('2d', { alpha: false });
    if (!element || !context) return;
    painter.current = new RoofPainter(context, outfitOf(progress.outfit));
    const measure = () => {
      const { view, texel } = viewOf(element.clientWidth, element.clientHeight);
      const target = canvas.current!;
      target.width = view.w * view.fine;
      target.height = view.h * view.fine;
      target.style.width = `${view.w * texel}px`;
      target.style.height = `${view.h * texel}px`;
      painter.current!.resize(view);
      painter.current!.paint(world.runner, world.course, 0, 0, calm);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
    // Clothes can't change during a run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, calm]);

  useEffect(() => {
    if (paused) input.current = { press: false, held: false, slide: false, slideOnce: false };
  }, [paused]);

  const onEvent = (event: GameEvent) => {
    painter.current?.show(event, world.runner, calm);
    switch (event.kind) {
      case 'jump':
      case 'double':
        return playSound('flip');
      case 'bounce':
        return playSound('good');
      case 'lantern':
        return playSound('place');
      case 'cat': {
        playSound('good');
        return say(t.catFound(t.catNames[event.cat] ?? ''));
      }
      case 'rescue':
        playSound('hit');
        return say(t.rescued);
      case 'dead':
        return playSound('hit');
    }
  };

  const over = () => {
    const { runner } = world;
    const outcome = book(progress, run, runner);
    const death = runner.dead!;
    const tip = death === 'hit' ? t.hitTips[hitBy(runner, world.course) ?? 'over'] : t.tips[death];
    setProgress((old) => {
      const booked = book(old, run, runner).progress;
      return { ...booked, seen: [...new Set([...booked.seen, ...seen.current])] };
    });
    const place = districtAt(runner.x);
    const lines = [{ label: t.collected, value: String(runner.lanterns) }];
    if (outcome.bonus > 0) lines.push({ label: t.bonus, value: `+${outcome.bonus}` });
    if (outcome.newCats.length > 0)
      lines.push({
        label: t.newCats,
        value: outcome.newCats.map((cat) => t.catNames[cat]).join(', '),
      });
    finish(
      {
        title: t.over[death],
        outcome: 'lost',
        score: outcome.metres,
        board: run.day ? `daily-${run.day}` : undefined,
        text: outcome.metres < 150 ? tip : t.reached(placeName(place)),
        lines,
        extra: outcome.missions.length > 0 && (
          <ul className="text-lg leading-snug font-bold">
            {outcome.missions.map((mission, i) => (
              <li key={i}>{t.missionDone(t.mission(mission, t.districts))}</li>
            ))}
          </ul>
        ),
        again: ({ seed }) => ({
          ...run,
          runner: null,
          welcome: false,
          seed: run.day ? run.seed : seed,
        }),
      },
      calm ? 500 : 1000,
    );
  };

  const placeName = (place: number) =>
    `${t.districts[place % DISTRICTS]}${place >= DISTRICTS ? ` ${t.again}` : ''}`;

  /** Things that need words, a few times per second at most. */
  const lookAround = () => {
    const { runner, course } = world;
    const place = districtAt(runner.x);
    if (place !== lastPlace.current) {
      lastPlace.current = place;
      say(placeName(place), 2.2);
      return;
    }
    if (messageLeft.current > 0.4) return;
    if (runner.x > world.lessons.end) {
      const news = newsAhead(runner, course, seen.current);
      if (news) {
        seen.current.add(news);
        return say(t.news[news], 3);
      }
    }
    const counts = countsOf(runner, metres(runner, run.from * DISTRICT), place, run.day !== null);
    for (const active of progress.missions) {
      const mission = missionAt(active.n);
      if (mission.what === 'daily' || done.current.has(active.n)) continue;
      if (valueOf(active, counts) < mission.goal) continue;
      done.current.add(active.n);
      playSound('good');
      return say(t.missionDone(t.mission(mission, t.districts)));
    }
  };

  const ticks = useRef(0);
  const frozen = useRef(false);
  useGameLoop({
    running: !paused,
    step: (dt) => {
      const { runner, course, lessons } = world;
      if (messageLeft.current > 0) {
        messageLeft.current -= dt;
        if (messageLeft.current <= 0) setMessage('');
      }
      const now = input.current;
      const stop = lessons.list[runner.lessons];
      frozen.current = false;
      if (stop && !runner.dead && runner.x >= stop.x) {
        const ready = stop.needs === 'jump' ? now.press : now.slide || now.slideOnce;
        if (!ready) {
          frozen.current = true;
          now.press = now.slideOnce = false;
          if (lesson !== runner.lessons) setLesson(runner.lessons);
          return;
        }
        passLesson(world);
        setLesson(null);
        if (runner.lessons === lessons.list.length) say(t.lessonDone, 3.5);
      }
      if (runner.dead && runner.x < lessons.end) {
        // The first roofs are for learning, a fall there costs nothing.
        retry.current += dt;
        step(runner, course, run.skills, { press: false, held: false, slide: false }, dt);
        if (retry.current > 0.6) {
          retry.current = 0;
          backToLesson(world, run.skills);
          say(t.lessonAgain, 1.5);
        }
        return;
      }
      step(
        runner,
        course,
        run.skills,
        { press: now.press, held: now.held, slide: now.slide || now.slideOnce },
        dt,
        onEvent,
      );
      now.press = now.slideOnce = false;
      if (runner.dead) {
        if (!ending.current && runner.x >= lessons.end) {
          ending.current = true;
          over();
        }
        return;
      }
      if (++ticks.current % 12 === 0) lookAround();
    },
    draw: (rest, dt) => {
      const { runner, course } = world;
      const still = frozen.current;
      painter.current?.paint(runner, course, still || runner.dead ? 0 : rest, still ? 0 : dt, calm);
      const way = t.metres(metres(runner, run.from * DISTRICT));
      if (metreText.current && metreText.current.textContent !== way)
        metreText.current.textContent = way;
      const lanterns = String(runner.lanterns);
      if (lanternText.current && lanternText.current.textContent !== lanterns)
        lanternText.current.textContent = lanterns;
    },
  });

  const live = !paused;
  useEffect(() => {
    if (!live) return;
    const jumps = [' ', 'ArrowUp', 'w', 'W'];
    const slides = ['ArrowDown', 's', 'S'];
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const onControl = (e.target as HTMLElement).closest?.('button, a');
      if (onControl && e.key === ' ') return;
      const down = e.type === 'keydown';
      if (jumps.includes(e.key)) {
        e.preventDefault();
        if (down && !e.repeat) input.current.press = true;
        input.current.held = down;
      } else if (slides.includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) input.current.slide = down;
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [live]);

  const finger = useRef<{ id: number; y: number; swiped: boolean } | null>(null);
  const fingerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    finger.current = { id: e.pointerId, y: e.clientY, swiped: false };
    input.current.press = true;
    input.current.held = true;
  };
  const fingerMove = (e: React.PointerEvent) => {
    const at = finger.current;
    if (!at || at.id !== e.pointerId || at.swiped) return;
    if (e.clientY < at.y) at.y = e.clientY;
    if (e.clientY - at.y > SWIPE) {
      at.swiped = true;
      input.current.slideOnce = true;
      input.current.held = false;
      input.current.press = false;
    }
  };
  const fingerUp = (e: React.PointerEvent) => {
    if (finger.current?.id !== e.pointerId) return;
    finger.current = null;
    input.current.held = false;
  };

  const shown = lesson !== null ? t.lessons[lesson] : message;
  return (
    <div
      ref={holder}
      tabIndex={-1}
      data-game-focus
      role="group"
      aria-label={t.area}
      className="absolute inset-0 touch-none overflow-hidden outline-none"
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
      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+3.5rem)] flex flex-col items-center gap-3 px-3 duel-wide:top-[calc(env(safe-area-inset-top)+0.5rem)]">
        <div className={cn(titleOnNightClass, 'flex items-baseline gap-5 text-3xl leading-none')}>
          <span ref={metreText}>{t.metres(metres(world.runner, run.from * DISTRICT))}</span>
          <span className="flex items-baseline gap-2 text-2xl">
            <span
              aria-hidden
              className="inline-block h-3.5 w-2.5 border-2 border-(--px-ink) bg-(--px-honey)"
            />
            <span className="sr-only">{t.lanternWord}</span>
            <span ref={lanternText}>{world.runner.lanterns}</span>
          </span>
        </div>
        <p
          role="status"
          className={cn(
            shown && (lesson !== null ? sheetClass : panelClass),
            'max-w-sm text-center text-lg leading-snug font-bold text-balance',
            shown && 'px-4 py-3',
          )}
        >
          {shown}
          {lesson !== null && (
            <span className="hidden text-base font-normal [@media(hover:hover)]:block">
              {t.lessonKeys[lesson]}
            </span>
          )}
        </p>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between gap-3 pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        <ActionButton
          variant="plain"
          className={touchClass}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            input.current.slide = true;
            input.current.slideOnce = true;
          }}
          onPointerUp={() => void (input.current.slide = false)}
          onPointerCancel={() => void (input.current.slide = false)}
          // A click without a finger comes from the keyboard or a screen reader.
          onClick={(e) => e.detail === 0 && void (input.current.slideOnce = true)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {t.slide}
        </ActionButton>
        <ActionButton
          variant="plain"
          className={touchClass}
          onPointerDown={fingerDown}
          onPointerMove={fingerMove}
          onPointerUp={fingerUp}
          onPointerCancel={fingerUp}
          onClick={(e) => e.detail === 0 && void (input.current.press = true)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {t.jump}
        </ActionButton>
      </div>
    </div>
  );
}

/** Whole device pixels per texel, and enough roof ahead on every screen. */
function viewOf(width: number, height: number): { view: View; texel: number } {
  const dpr = window.devicePixelRatio || 1;
  const dots = Math.max(1, Math.floor(Math.min((width * dpr) / 184, (height * dpr) / 190)));
  const texel = dots / dpr;
  const fine = dots % 2 === 0 ? 2 : dots % 3 === 0 ? 3 : 1;
  const w = Math.ceil(width / texel);
  const h = Math.ceil(height / texel);
  const wide = width > height;
  return {
    texel,
    view: {
      w,
      h,
      fine,
      ground: Math.round(h * (wide ? 0.62 : 0.6)),
      column: Math.round(Math.min(74, w * 0.23)),
    },
  };
}
