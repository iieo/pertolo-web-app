'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { PixelStage } from '@/components/pixel/PixelStage';
import { bigButtonClass, buttonClass, panelClass, sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { useToday } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { PlayLayout } from '../../kit/layout';
import { createRandom, seedOf } from '../../kit/random';
import { playSound } from '../../kit/settings';
import { useGameLoop } from '../../kit/use-game-loop';
import { BAIT_PRICE, FISH_IDS, fishOf, LETTERS, type Reach, trophySize } from './data';
import {
  type Bite,
  bite,
  calmHand,
  chances,
  type Fight,
  maxReach,
  momentAt,
  nextPart,
  type Phase,
  startFight,
  stepFight,
} from './engine';
import { gameTexts, type Texts } from './i18n';
import { BaitIcon, FishPicture } from './icons';
import { createEye, JUMP } from './pose';
import {
  goTo,
  castOff,
  land,
  type Lesson,
  letterIsNew,
  lose,
  momentOf,
  openLetters,
  type Outcome,
  priceOf,
  type Progress,
  readLetters,
  type Run,
  spotOf,
  teach,
  tipOf,
  told,
  untold,
  wait as waitOn,
  waitSeason,
} from './save';
import { daylightOf } from './scenery';
import { GameSheet, type Tab, Villager } from './sheets';
import { FlatLake, WeatherLayer } from './water';

const load = () => import('./scene');

type Mode = 'idle' | 'wait' | 'bite' | 'fight' | 'jump' | 'card';
/** Seconds the float stays under. Long enough for everybody. */
const PATIENCE = 8;
const FLY = 0.75;
const TABS = ['places', 'book', 'letters', 'shop'] as const;

export default function Play({
  locale,
  run,
  progress,
  setProgress,
  paused,
  calm,
  finish,
}: PlayProps<Progress, Run>) {
  const t = gameTexts[locale];
  const today = useToday();
  const latest = useRef(progress);
  useEffect(() => {
    latest.current = progress;
  }, [progress]);
  const change = useCallback(
    (next: (old: Progress) => Progress) => {
      latest.current = next(latest.current);
      setProgress(next);
    },
    [setProgress],
  );

  const spot = spotOf(progress, run.seed);
  const { moment, reach } = spot;
  const [eye] = useState(() => createEye(reach));
  const [mode, setMode] = useState<Mode>('idle');
  const [phase, setPhase] = useState<Phase>('rest');
  const [tab, setTab] = useState<Tab | null>(null);
  const [note, setNote] = useState('');
  const [holding, setHolding] = useState(false);
  const [lost, setLost] = useState(0);
  const [caught, setCaught] = useState<{ bite: Bite; outcome: Outcome } | null>(null);

  // The world between two pictures of React.
  const now = useRef({
    mode: 'idle' as Mode,
    age: 0,
    hold: false,
    bite: null as Bite | null,
    fight: null as Fight | null,
    shown: 0,
    dropped: false,
  });
  const enter = (next: Mode) => {
    now.current.mode = next;
    now.current.age = 0;
    setMode(next);
    eye.set({ mode: next === 'card' ? 'idle' : next, age: 0, reach, pulling: false });
    eye.show();
  };
  const hold = (on: boolean) => {
    if (now.current.hold === on) return;
    now.current.hold = on;
    setHolding(on);
  };

  const relaxed = progress.hand === 'calm';
  const cast = () => {
    const p = latest.current;
    const random = createRandom(seedOf('cast', String(run.seed), String(p.casts)));
    now.current.bite = bite(spotOf(p, run.seed), random);
    change((old) => teach(castOff(old, run.seed), 'cast'));
    setNote(t.waiting);
    playSound('roll');
    enter('wait');
  };
  const strike = () => {
    const { bite: on } = now.current;
    if (!on) return;
    now.current.fight = startFight(on, latest.current.levels);
    change((old) => teach(old, 'strike'));
    hold(false);
    setPhase('rest');
    setNote(relaxed ? t.calmRest : t.rest);
    playSound('flip');
    enter('fight');
    eye.set({ fish: on.fish, size: on.size, left: 1, tension: 0.3 });
  };
  /** Says the new time when the last cast has brought it. */
  const passed = (before: number, text: string) => {
    const p = latest.current;
    const [a, b] = [momentAt(p.seed ?? run.seed, before), momentOf(p, run.seed)];
    setNote(a.time === b.time ? text : `${text} ${t.waited(b.time, b.sky)}`.trim());
  };
  const escape = (text: string) => {
    const before = latest.current.clock;
    change((old) => lose(old, run.seed));
    hold(false);
    playSound('miss');
    passed(before, text);
    enter('idle');
  };
  const landed = () => {
    const on = now.current.bite!;
    const result = land(latest.current, run.seed, on, today);
    change(() => teach(result.progress, 'reel'));
    setCaught({ bite: on, outcome: result.outcome });
    setLost(0);
    hold(false);
    playSound('good');
    setNote('');
    enter(calm ? 'card' : 'jump');
  };

  /** The end of the story and the full notebook, as soon as the last fish swims again. */
  const celebrate = () => {
    const p = latest.current;
    const { elder, full } = untold(p);
    if (!elder && !full) return;
    change(told);
    const best = Math.max(...Object.values(p.caught).map((c) => c?.best ?? 0));
    finish({
      title: elder ? t.endTitle : t.fullTitle,
      text: elder ? (full ? `${t.endText} ${t.fullTitle}. ${t.fullText}` : t.endText) : t.fullText,
      outcome: 'won',
      lines: [
        { label: t.statKinds, value: t.bookCount(p.known.length, FISH_IDS.length) },
        { label: t.statBiggest, value: t.cm(best) },
        { label: t.statLetters, value: t.bookCount(p.done.length, LETTERS.length) },
      ],
      next: { label: t.goOnFishing, run },
      again: null,
    });
  };
  const release = () => {
    setCaught(null);
    passed(latest.current.clock - 1, '');
    enter('idle');
    celebrate();
  };
  // Whoever left with the last fish in the hand hears the end now.
  useEffect(() => {
    celebrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const primary = () => {
    if (paused || tab) return;
    if (mode === 'idle') cast();
    else if (mode === 'bite') strike();
    else if (mode === 'card') release();
  };

  // Real time only while a line is in the water.
  const tensionBar = useRef<HTMLSpanElement>(null);
  const nearBar = useRef<HTMLSpanElement>(null);
  useGameLoop({
    running: !paused && (mode === 'wait' || mode === 'bite' || mode === 'fight' || mode === 'jump'),
    step: (dt) => {
      const n = now.current;
      n.age += dt;
      if (n.dropped) hold(false);
      n.dropped = false;
      if (n.mode === 'wait' && n.age > FLY + n.bite!.wait) {
        playSound('hit');
        setNote(t.bite);
        enter('bite');
        eye.set({ fish: n.bite!.fish, size: n.bite!.size });
      } else if (n.mode === 'bite') {
        if (relaxed && n.age > 1) strike();
        else if (n.age > PATIENCE) escape(t.missed);
      } else if (n.mode === 'fight') {
        const f = n.fight!;
        const before = f.phase;
        stepFight(f, relaxed ? calmHand(f) : n.hold, dt);
        if (f.phase !== before) {
          setPhase(f.phase);
          if (!relaxed) setNote(t[f.phase]);
          else if (f.phase !== 'warn') setNote(f.phase === 'run' ? t.calmRun : t.calmRest);
          if (f.phase === 'warn' && !relaxed) playSound('flip');
        }
        if (f.over === 'landed') landed();
        else if (f.over === 'gone') {
          setLost((old) => old + 1);
          escape(t.gone);
        }
      } else if (n.mode === 'jump' && n.age > JUMP) enter('card');
    },
    draw: () => {
      const n = now.current;
      const f = n.fight;
      eye.set({ age: n.age });
      if (n.mode === 'fight' && f) {
        eye.set({ left: f.left, tension: f.tension, pulling: f.phase === 'run' });
        if (tensionBar.current)
          tensionBar.current.style.width = `${Math.min(100, (f.tension / f.limit) * 80)}%`;
        if (nearBar.current) nearBar.current.style.width = `${(1 - f.left) * 100}%`;
      }
      // A still picture follows in slow steps.
      if (calm && n.age - n.shown > 0.3) {
        n.shown = n.age;
        eye.show();
      }
      if (n.age < n.shown) n.shown = 0;
    },
  });
  useEffect(() => {
    if (mode !== 'idle') return;
    eye.set({ reach });
    eye.show();
  }, [reach, mode, eye]);
  // Whoever leaves the game in the middle of a fight lets go.
  useEffect(() => {
    if (paused) {
      now.current.dropped = true;
    }
  }, [paused]);

  // One big button for everything, it keeps the focus.
  const main = useRef<HTMLButtonElement>(null);
  const pressed = useRef<Mode>('idle');
  const pull = () => {
    if (paused || relaxed || now.current.mode !== 'fight') return;
    if (progress.hand === 'tap') hold(!now.current.hold);
    else hold(true);
  };
  const letGo = () => {
    if (progress.hand === 'hold') hold(false);
  };
  const act = useRef({ primary, pull, letGo });
  useEffect(() => {
    act.current = { primary, pull, letGo };
  });
  const listens = !paused && tab === null;
  useEffect(() => {
    if (!listens) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.altKey || e.ctrlKey || e.metaKey) return;
      const other = (e.target as HTMLElement).closest?.('button, a, input');
      if (other && other !== main.current) return;
      e.preventDefault();
      if (e.type === 'keyup') act.current.letGo();
      else if (!e.repeat) {
        if (now.current.mode === 'fight') act.current.pull();
        else act.current.primary();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [listens]);

  // The free part of the picture
  const controls = useRef<HTMLDivElement>(null);
  const [inset, setInset] = useState({ top: 110, right: 0, bottom: 250, left: 0 });
  useEffect(() => {
    const box = controls.current;
    if (!box) return;
    const read = () => {
      const r = box.getBoundingClientRect();
      const wide = r.left > window.innerWidth / 2;
      setInset(
        wide
          ? { top: 20, right: Math.round(window.innerWidth - r.left), bottom: 0, left: 0 }
          : { top: 110, right: 0, bottom: Math.round(window.innerHeight - r.top), left: 0 },
      );
    };
    read();
    const sized = new ResizeObserver(read);
    sized.observe(box);
    window.addEventListener('resize', read);
    return () => {
      sized.disconnect();
      window.removeEventListener('resize', read);
    };
  }, []);

  const { place } = progress;
  const { season, time, sky } = moment;
  const scene = { place, season, eye };

  const around = chances(spot);
  const missing = around.filter(({ fish }) => !progress.known.includes(fish.id as never)).length;
  const fresh = openLetters(progress).filter((i) => letterIsNew(progress, i)).length;
  const newPlace = progress.casts > 0 && !hasSeenAll(progress);
  const lesson = lessonFor(progress, fresh, newPlace);
  const open = (next: Tab) => {
    playSound('flip');
    setTab(next);
    if (next === 'letters') change((old) => teach(readLetters(old), 'letters'));
    if (next === 'places') change((old) => teach(old, 'place'));
    if (next === 'shop') change((old) => teach(old, 'shop'));
  };
  const close = () => setTab(null);

  const idle = mode === 'idle';
  const fighting = mode === 'fight';
  const waiting = mode === 'wait' || mode === 'jump';
  const label = {
    idle: t.cast,
    wait: t.waiting,
    bite: t.strike,
    fight: relaxed
      ? t.hauling
      : progress.hand === 'tap'
        ? holding
          ? t.haulStop
          : t.haulStart
        : holding
          ? t.hauling
          : t.haul,
    jump: t.landed,
    card: t.release,
  }[mode];
  const lessonText = lesson && !(lesson === 'reel' && relaxed) ? t.lessons[lesson] : '';
  const tip = idle ? tipOf(progress, run.seed) : null;
  const message =
    mode === 'bite' && !progress.lessons.includes('strike')
      ? t.lessons.strike
      : fighting && !progress.lessons.includes('reel') && !relaxed && phase === 'rest'
        ? t.lessons.reel
        : note ||
          (idle
            ? lessonText ||
              (tip && t.tips[tip]) ||
              (progress.full ? t.allKnown : t.here(around.length, missing))
            : '');

  const state = (
    <div className={cn(panelClass, 'px-3 py-2 text-base leading-snug')}>
      <div className="flex justify-between gap-3">
        <p className={cn(titleClass, 'text-xl leading-tight')}>{t.places[place]}</p>
        <p className="shrink-0 font-bold text-(--px-honey)">{t.coins(progress.coins)}</p>
      </div>
      <p>{t.now(time, sky, season, moment.day)}</p>
    </div>
  );

  return (
    <PlayLayout
      scene={
        <>
          <PixelStage
            load={load}
            state={scene}
            daylight={daylightOf(time, sky)}
            inset={inset}
            still={calm}
            fallback={
              <FlatLake
                eye={eye}
                place={place}
                season={season}
                time={time}
                sky={sky}
                calm={calm}
                inset={inset}
              />
            }
          />
          <WeatherLayer sky={sky} calm={calm} />
        </>
      }
      status={<div className="duel-wide:hidden">{state}</div>}
      controls={
        <div ref={controls} className="flex flex-col gap-2">
          <div className="grid">
            <div
              className={cn('col-start-1 row-start-1 flex flex-col gap-2', !idle && 'invisible')}
            >
              <div className="flex gap-2 duel-wide:flex-col">
                <button
                  type="button"
                  aria-label={`${t.baitLabel}: ${t.baits[progress.bait]}`}
                  onClick={() => open('bait')}
                  className={cn(
                    toolClass,
                    'flex min-w-0 flex-1 items-center gap-1.5 px-1.5 text-left',
                  )}
                >
                  <BaitIcon bait={progress.bait} />
                  <span className="min-w-0 wrap-break-word">{t.baits[progress.bait]}</span>
                </button>
                <div
                  role="group"
                  aria-label={t.reachLabel}
                  className="grid flex-[1.75] grid-cols-3 gap-1"
                >
                  {([0, 1, 2] as const).map((r: Reach) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={reach === r}
                      aria-disabled={r > maxReach(progress.levels)}
                      onClick={() => {
                        if (r > maxReach(progress.levels)) return setNote(t.needLine);
                        playSound('place');
                        change((old) => ({ ...old, reach: r }));
                      }}
                      className={cn(
                        toolClass,
                        'px-0.5',
                        reach === r && 'border-(--px-honey) underline underline-offset-4',
                        r > maxReach(progress.levels) && 'text-(--px-on-wood-soft) border-dashed',
                      )}
                    >
                      {t.reach[r]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div
              className={cn(
                'col-start-1 row-start-1 flex flex-col justify-center gap-1',
                !fighting && 'invisible',
              )}
              aria-hidden
            >
              <Bar name={t.tension} bar={tensionBar} mark hot={phase !== 'rest'} />
              <Bar name={t.near} bar={nearBar} />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              ref={main}
              data-game-focus
              aria-disabled={waiting || (fighting && relaxed)}
              aria-pressed={fighting && progress.hand === 'tap' ? holding : undefined}
              onPointerDown={(e) => {
                pressed.current = now.current.mode;
                if (e.button !== 0 || now.current.mode !== 'fight') return;
                e.currentTarget.setPointerCapture(e.pointerId);
                pull();
              }}
              onPointerUp={letGo}
              onPointerCancel={letGo}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                // Without a pointer: a screen reader or a switch.
                if (e.detail === 0) {
                  if (now.current.mode === 'fight') hold(!now.current.hold);
                  else primary();
                } else if (
                  pressed.current === now.current.mode ||
                  (pressed.current === 'wait' && now.current.mode === 'bite')
                )
                  primary();
              }}
              className={cn(
                waiting
                  ? toolClass
                  : cn(buttonClass.primary, bigButtonClass, 'duel-wide:px-1 duel-wide:text-xl'),
                'min-h-16 min-w-0 flex-1 touch-none text-2xl leading-tight select-none',
              )}
            >
              {label}
            </button>
            {idle && (
              <ActionButton
                variant="plain"
                className="min-h-16 shrink-0 text-lg duel-wide:px-2 lg:duel-wide:px-4"
                onClick={() => {
                  playSound('roll');
                  const next = momentAt(progress.seed ?? run.seed, nextPart(latest.current.clock));
                  change((old) => teach(waitOn(old), 'time'));
                  setNote(t.waited(next.time, next.sky));
                }}
              >
                {t.wait}
              </ActionButton>
            )}
          </div>
          <div
            className={cn('grid grid-cols-4 gap-1.5 duel-wide:grid-cols-2', !idle && 'invisible')}
          >
            {TABS.map((one) => {
              const news = (one === 'letters' && fresh > 0) || (one === 'places' && newPlace);
              return (
                <button
                  key={one}
                  type="button"
                  aria-label={
                    one === 'letters' && fresh > 0
                      ? `${t.tabs.letters}, ${t.lettersNew(fresh)}`
                      : undefined
                  }
                  onClick={() => open(one)}
                  className={cn(toolClass, 'relative px-1')}
                >
                  {t.tabs[one]}
                  {news && (
                    <span
                      aria-hidden
                      className="absolute top-1 right-1 size-0 border-x-[6px] border-b-[8px] border-x-transparent border-b-(--px-honey)"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      <div
        className={cn(
          'absolute inset-0 flex touch-none flex-col items-center gap-2 select-none',
          // The row above the button is empty now.
          mode === 'card' && '-bottom-14 duel-wide:bottom-0',
        )}
        onPointerDown={(e) => {
          if (e.button !== 0 || now.current.mode !== 'fight') return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pull();
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        <div className="hidden w-full max-w-sm duel-wide:block">{state}</div>
        <p
          role="status"
          className={cn(
            sheetClass,
            'max-w-md px-3 py-1.5 text-center text-lg leading-snug font-bold',
            mode === 'card' ? 'sr-only' : !message && 'invisible',
          )}
        >
          {message}
        </p>
        {idle && lost >= 2 && progress.hand !== 'calm' && (
          <div className={cn(panelClass, 'flex max-w-md flex-col gap-2 text-base')}>
            <p>{t.tryCalm}</p>
            <ActionButton
              variant="plain"
              onClick={() => {
                change((old) => ({ ...old, hand: 'calm' }));
                setNote(t.handWhat.calm);
                main.current?.focus();
              }}
            >
              {t.tryCalmGo}
            </ActionButton>
          </div>
        )}
        {mode === 'card' && caught && <Card t={t} {...caught} read={progress.read} />}
      </div>
      <GameSheet
        tab={tab}
        t={t}
        locale={locale}
        progress={progress}
        seed={run.seed}
        today={today}
        change={change}
        onClose={close}
        onPlace={(next) => {
          change((old) => goTo(old, next));
          setNote('');
          close();
        }}
        onSeason={() => {
          change(waitSeason);
          const p = latest.current;
          const m = momentOf(p, run.seed);
          setNote(t.now(m.time, m.sky, m.season, m.day));
          close();
        }}
        onBait={(bait) => {
          change((old) => ({ ...old, bait }));
          setNote('');
          close();
        }}
      />
    </PlayLayout>
  );
}

const toolClass =
  'min-h-12 cursor-pointer border-3 border-(--px-ink) bg-(--px-wood-dark) text-base leading-tight font-bold text-(--px-on-wood) focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon)';

const hasSeenAll = (p: Progress) =>
  !(['reeds', 'brook', 'cliff', 'isle'] as const).some(
    (place) => goTo(p, place) !== p && !p.seen.includes(place),
  );

/** The next thing worth saying, each one once and only when it helps. */
function lessonFor(p: Progress, fresh: number, newPlace: boolean): Lesson | null {
  const open = (one: Lesson) => !p.lessons.includes(one);
  if (open('cast')) return 'cast';
  if (p.known.length === 0) return null;
  if (fresh > 0 && open('letters')) return 'letters';
  const price = Math.min(BAIT_PRICE.maggot, priceOf(p, 'float') ?? Infinity);
  if (p.coins >= price && open('shop')) return 'shop';
  if (p.casts >= 5 && open('time')) return 'time';
  if (newPlace && open('place')) return 'place';
  return null;
}

function Bar({
  name,
  bar,
  mark = false,
  hot = false,
}: {
  name: string;
  bar: React.RefObject<HTMLSpanElement | null>;
  mark?: boolean;
  hot?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-base leading-none font-bold text-(--px-on-wood) [text-shadow:0_1px_3px_#000,0_0_6px_#000]">
        {name}
      </span>
      <span className="relative block h-5 min-w-0 flex-1 border-3 border-(--px-ink) bg-(--px-wood-dark)">
        <span
          ref={bar}
          className={cn('block h-full', hot ? 'bg-[#ec8172]' : 'bg-(--px-honey)')}
          style={{ width: mark ? '24%' : 0 }}
        />
        {mark && <span className="absolute inset-y-[-5px] left-[80%] w-1 bg-(--px-moon)" />}
      </span>
    </div>
  );
}

function Card({
  t,
  bite: on,
  outcome,
  read,
}: {
  t: Texts;
  bite: Bite;
  outcome: Outcome;
  read: readonly number[];
}) {
  const f = fishOf(on.fish);
  const lines = [
    outcome.record !== null && t.record(outcome.record),
    on.size >= trophySize(on.fish) && t.trophy,
    outcome.board && t.boardDone,
    ...outcome.places.map((place) => t.opened(place)),
  ].filter((x): x is string => Boolean(x));
  const letter = outcome.letters[0];
  const low = window.innerHeight < 700;
  const smallText = low ? 'text-base' : 'text-lg';
  return (
    <section
      role="status"
      className={cn(
        sheetClass,
        'pointer-events-auto flex max-h-full min-h-0 w-full max-w-md touch-pan-y flex-col duel-wide:max-w-xl overflow-y-auto motion-safe:animate-[duel-rise_200ms_ease-out]',
        low ? 'gap-0.5' : 'gap-1',
      )}
    >
      <div className={cn('flex', low ? 'items-center gap-3' : 'flex-col gap-1')}>
        <div className="flex shrink-0 justify-center">
          <FishPicture id={on.fish} scale={low ? 1.5 : 3} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={cn(titleClass, 'leading-tight', low ? 'text-xl' : 'text-center text-2xl')}>
            {t.fish[on.fish].name}
          </h2>
          <p className="flex flex-wrap justify-between gap-x-3 text-lg leading-tight font-bold">
            <span>{t.cm(on.size)}</span>
            <span>{t.earned(outcome.pay)}</span>
          </p>
        </div>
      </div>
      {(low && lines.length > 0 ? [lines.join('. ')] : lines).map((line) => (
        <p key={line} className={cn(smallText, 'leading-snug font-bold')}>
          {line}
        </p>
      ))}
      {outcome.isNew && (
        <p className={cn(smallText, 'leading-snug')}>
          <span className="font-bold">{t.newKind}. </span>
          {t.fish[on.fish].text}
        </p>
      )}
      {letter !== undefined && (
        <div className="flex items-center gap-3 border-t-3 border-(--px-parchment-dark) pt-2">
          <Villager who={LETTERS[letter]!.from} scale={1} />
          <div className="min-w-0 text-base leading-snug">
            {outcome.letters.map((i) => (
              <p key={i}>
                <span className="font-bold">{t.thanks(t.first[LETTERS[i]!.from])}: </span>
                {!read.includes(i) && `${t.wish(LETTERS[i]!.wish)}. `}
                {t.letters[i]![1]}
              </p>
            ))}
            {outcome.gifts.map((g) => (
              <p key={g} className="font-bold">
                {t.gift(g)}
              </p>
            ))}
          </div>
        </div>
      )}
      {f.legend && !outcome.isNew && <p className="text-base">{t.legend}</p>}
    </section>
  );
}
