'use client';

import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { panelClass, sheetClass, titleOnNightClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { playSound } from '../../kit/settings';
import { useGameLoop } from '../../kit/use-game-loop';
import { useSnapshot } from '../../kit/use-snapshot';
import { lookAround, readChart, writeChart } from './chart';
import { BOAT_X, zoneAt } from './data';
import {
  type Dive as World,
  type DiveEvent,
  homeward,
  lampOf,
  roomOf,
  saveDive,
  sonar,
  startDive,
  step,
  tankOf,
  usedOf,
  wayHome,
} from './engine';
import { gameTexts } from './i18n';
import { SeaPainter, type Signs, type View } from './painter';
import {
  dayRule,
  type Lesson,
  noteDoor,
  noteFind,
  noteHorn,
  type Progress,
  type Run,
  seaOf,
  startOf,
  teach,
} from './save';
import { distances } from './world';

/** Finger way for full speed, and the smallest one that counts. */
const FULL = 46;
const DEAD = 7;

interface Message {
  text: string;
  extra?: string;
  left: number;
  weight: number;
  lesson: boolean;
}

export interface Ending {
  over: 'home' | 'drowned' | 'bell';
  cargo: World['cargo'];
  deepest: number;
}

type Props = Pick<
  PlayProps<Progress, Run>,
  'locale' | 'paused' | 'calm' | 'registerSnapshot' | 'setRun'
> & {
  run: Run;
  progress: Progress;
  /** Newest values, also between two pictures of React. */
  latest: RefObject<{ progress: Progress; run: Run }>;
  change: (change: (old: Progress) => Progress) => void;
  onEnd: (ending: Ending) => void;
};

export default function Dive(props: Props) {
  const { locale, run, progress, latest, change, setRun, paused, calm, onEnd } = props;
  const t = gameTexts[locale];
  const daily = run.day !== null;
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => holder.current?.focus({ preventScroll: true }), []);
  const painter = useRef<SeaPainter | null>(null);

  const [world] = useState<World>(() => startDive(startOf(progress, run), run.dive));
  const home = useRef<Uint16Array | null>(null);
  const wayMap = useCallback(
    () => (home.current ??= distances(world.tiles, BOAT_X, 1, false)),
    [world],
  );
  const chart = useRef<Uint8Array | null>(null);
  const signs = useRef<Signs>({ sonar: null, home: null });
  const input = useRef({ x: 0, y: 0, flash: false });
  const keys = useRef(new Set<string>());
  const ended = useRef(false);

  const airBar = useRef<HTMLSpanElement>(null);
  const airNotch = useRef<HTMLSpanElement>(null);
  const airText = useRef<HTMLSpanElement>(null);
  const depthText = useRef<HTMLSpanElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);

  const [hud, setHud] = useState({ used: usedOf(world.cargo), flashes: world.flashes });
  // The loop moves both, but it stands still during the countdown.
  const [first] = useState(() => {
    const tank = tankOf(world.levels);
    const need = wayHome(world, distances(world.tiles, BOAT_X, 1, false));
    return { air: (world.air / tank) * 100, notch: Math.min(98, (need / tank) * 100) };
  });
  const [message, setMessage] = useState<Message | null>(null);
  const [short, setShort] = useState(false);
  const current = useRef<Message | null>(null);
  const queue = useRef<Message[]>([]);

  const showMessage = useCallback((next: Message | null) => {
    current.current = next;
    setMessage(next);
  }, []);
  const say = useCallback(
    (text: string, weight = 1, seconds = 2.4, extra?: string, lesson = false) => {
      const next: Message = { text, extra, left: seconds, weight, lesson };
      const now = current.current;
      if (now?.text === text || queue.current.some((m) => m.text === text)) return;
      if (!now || weight > now.weight || (weight === now.weight && weight === 1)) {
        // A lesson that is pushed aside comes back afterwards.
        if (now?.lesson && now.left > 1.5) queue.current.unshift(now);
        showMessage(next);
      } else if (queue.current.length < 4) queue.current.push(next);
    },
    [showMessage],
  );

  useSnapshot(props, () =>
    ended.current ? latest.current.run : { ...latest.current.run, dive: saveDive(world) },
  );

  const keepChart = useCallback(() => {
    if (!chart.current) return;
    const text = writeChart(chart.current);
    change((old) => (old.chart === text ? old : { ...old, chart: text }));
  }, [change]);
  useEffect(() => {
    if (!daily) chart.current = readChart(latest.current.progress.chart);
  }, [daily, latest]);

  useEffect(() => {
    const element = holder.current;
    const target = canvas.current;
    const context = target?.getContext('2d', { alpha: false });
    if (!element || !target || !context) return;
    painter.current = new SeaPainter(context, seaOf(run.sea), world.levels);
    const measure = () => {
      const { view, texel } = viewOf(element.clientWidth, element.clientHeight);
      target.width = view.w * view.fine;
      target.height = view.h * view.fine;
      target.style.width = `${view.w * texel}px`;
      target.style.height = `${view.h * texel}px`;
      painter.current!.resize(view);
      painter.current!.jump();
      painter.current!.paint(world, 0, 0, calm, signs.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [world, calm, run.sea]);

  useEffect(() => {
    if (!paused) return;
    input.current = { x: 0, y: 0, flash: false };
    keys.current.clear();
    if (stick.current) stick.current.style.opacity = '0';
    keepChart();
  }, [paused, keepChart]);

  // Teaching

  const taught = (lesson: Lesson) => latest.current.progress.taught.includes(lesson);
  /** Says something once in a lifetime. */
  const lesson = (id: Exclude<Lesson, 'intro'>, seconds = 6, extra?: string) => {
    if (taught(id)) return;
    change((old) => teach(old, id));
    say(t.lessons[id], 2, seconds, extra, true);
  };

  /** Writes to the run without losing where the diver is. */
  const keep = (next: (old: Run) => Run) =>
    setRun((old) => ({ ...next(old), dive: saveDive(world) }));

  const onEvent = (event: DiveEvent) => {
    painter.current?.show(event, world, calm);
    switch (event.kind) {
      case 'take':
        playSound('place');
        if (event.swapped.length > 0) say(t.swapped(event.item));
        else if (world.known.has(event.item)) say(t.took(event.item), 1, 1.4);
        break;
      case 'full':
        say(t.full);
        lesson('full');
        break;
      case 'find': {
        if (daily) break;
        playSound('good');
        const { pay } = noteFind(latest.current.progress, event.id);
        const id = event.id;
        change((old) => noteFind(old, id).progress);
        keep((old) => ({ ...old, finds: [...old.finds, id], extra: old.extra + pay }));
        say(t.newFind(id), 1, 2.8, pay > 0 ? `+${t.coins(pay)}` : undefined);
        break;
      }
      case 'relic':
        // The find that follows writes it down and pays.
        break;
      case 'horn': {
        playSound('win');
        const { pay, progress: next } = noteHorn(latest.current.progress, event.index);
        change((old) => noteHorn(old, event.index).progress);
        keep((old) => ({ ...old, horns: [...old.horns, event.index], extra: old.extra + pay }));
        say(t.hornFound(next.horns.length), 3, 4, `+${t.coins(pay)}`);
        break;
      }
      case 'door':
        playSound('hit');
        home.current = null;
        if (!daily) change((old) => noteDoor(old, event.index));
        say(world.sea.doors[event.index]!.kind === 6 ? t.gateOpen : t.doorOpen, 2, 3);
        break;
      case 'needs':
        say(t.needs[event.what], 3, 4);
        break;
      case 'hurt':
        playSound('hit');
        say(t.hurt(event.by), 3, 2.6);
        break;
      case 'warn':
        playSound('flip');
        if (world.levels.flash > 0) lesson('flash');
        break;
      case 'ink':
        playSound('miss');
        say(event.lost ? t.ink : t.inkOnly, 3, 3);
        break;
      case 'flash':
        playSound('roll');
        break;
      case 'breathe':
        say(t.breathing, 2);
        break;
      case 'bell':
        playSound('win');
        say(t.bellRings, 4, 8);
        break;
      case 'over':
        break;
    }
  };

  const zone = useRef(-1);
  const warned = useRef(false);

  /** Everything that needs words, a few times a second. */
  const notice = () => {
    const d = world;
    const map = wayMap();
    const need = wayHome(d, map);
    const under = d.y > 2;
    const tight = under && d.air < need + 1.5;
    if (tight !== warned.current) {
      warned.current = tight;
      setShort(tight);
      if (tight) {
        playSound('miss');
        say(t.turnBack, 3, 4);
      }
    }
    const early = d.levels.tank === 0 && !daily && latest.current.progress.dives < 2;
    signs.current = {
      home:
        under && !d.breathing && (tight || (early && d.air < need + 6)) ? homeward(d, map) : null,
      sonar: null,
    };
    const aim = sonar(d);
    if (aim)
      signs.current.sonar = { angle: Math.atan2(aim.y - d.y, aim.x - d.x), story: aim.story };

    if (airNotch.current)
      airNotch.current.style.left = `${Math.min(98, (need / tankOf(d.levels)) * 100)}%`;
    if (chart.current) lookAround(chart.current, d.x, d.y, 5 + lampOf(d.levels) * 0.4);

    const here = zoneAt(d.y);
    if (here !== zone.current) {
      if (zone.current >= 0 && here > zone.current) say(t.zoneIn(t.zones[here]!), 2, 2.4);
      zone.current = here;
      if (here > 0 && here < 4 && !daily) lesson(`zone${here}` as Lesson as 'zone1', 7);
    }
    if (d.pressure > 0) lesson('pressure');
    if (aim) lesson('sonar');
    if (d.sea.pockets.some((p, i) => d.pockets[i]! > 0 && Math.hypot(p.x - d.x, p.y - d.y) < 6))
      lesson('pocket');
    if (d.sea.vents.some((v) => Math.hypot(v.x - d.x, v.y - d.y) < 9)) lesson('zone4', 7);
    for (const l of d.loot) {
      if (l.how === 'lie' || d.gone.has(l.id) || Math.hypot(l.x - d.x, l.y - d.y) > 5) continue;
      lesson(l.how === 'clam' ? 'clam' : 'chest');
    }
    if (d.hold?.what === 'bell') say(t.bellNear, 3, 1.5);
    if (daily || taught('home')) return;
    if (!taught('steer')) {
      if (d.y > 5) change((old) => teach(old, 'steer'));
      else if (d.time > 0.2) say(t.lessons.steer, 1, 4, t.steerKeys, true);
    } else if (!taught('collect')) {
      if (d.cargo.length > 0) change((old) => teach(old, 'collect'));
      else say(t.lessons.collect, 1, 5, undefined, true);
    } else if (!taught('air')) {
      if (d.cargo.length > 1 || d.air < 34) lesson('air', 7);
    } else if (d.air < need + 8) lesson('home', 6);
  };

  const ticks = useRef(0);
  const quiet = useRef(0);
  useGameLoop({
    running: !paused,
    step: (dt) => {
      if (ended.current) return;
      const now = current.current;
      if (now) {
        now.left -= dt;
        if (now.left <= 0) showMessage(queue.current.shift() ?? null);
      }
      if (keys.current.size > 0) {
        const has = (...names: string[]) => names.some((name) => keys.current.has(name));
        input.current.x = Number(has('arrowright', 'd')) - Number(has('arrowleft', 'a'));
        input.current.y = Number(has('arrowdown', 's')) - Number(has('arrowup', 'w'));
      }
      step(world, input.current, dt, onEvent);
      input.current.flash = false;
      if (++ticks.current % 10 === 0) notice();
      quiet.current += dt;
      if (quiet.current > 15) {
        quiet.current = 0;
        keepChart();
      }
      const used = usedOf(world.cargo);
      if (used !== hud.used || world.flashes !== hud.flashes)
        setHud({ used, flashes: world.flashes });
      if (world.over) {
        ended.current = true;
        keepChart();
        if (world.over === 'drowned') say(t.rescued, 5, 9);
        onEnd({ over: world.over, cargo: world.cargo, deepest: world.deepest });
      }
    },
    draw: (rest, dt) => {
      painter.current?.paint(world, ended.current ? 0 : rest, dt, calm, signs.current);
      const share = Math.max(0, world.air / tankOf(world.levels));
      if (airBar.current) airBar.current.style.width = `${(share * 100).toFixed(1)}%`;
      const seconds = String(Math.ceil(world.air));
      if (airText.current && airText.current.textContent !== seconds)
        airText.current.textContent = seconds;
      const depth = t.metres(Math.max(0, world.y - 1));
      if (depthText.current && depthText.current.textContent !== depth)
        depthText.current.textContent = depth;
    },
  });

  // Keyboard

  const fireFlash = () => {
    if (world.levels.flash > 0) input.current.flash = true;
  };
  const live = !paused;
  const canFlash = world.levels.flash > 0;
  useEffect(() => {
    if (!live) return;
    const pressed = keys.current;
    const known = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      const down = e.type === 'keydown';
      if (key === ' ') {
        if ((e.target as HTMLElement).closest?.('button, a')) return;
        e.preventDefault();
        if (down && !e.repeat && canFlash) input.current.flash = true;
        return;
      }
      if (!known.includes(key)) return;
      e.preventDefault();
      if (down) pressed.add(key);
      else {
        pressed.delete(key);
        if (pressed.size === 0) input.current.x = input.current.y = 0;
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [live, canFlash]);

  // One finger anywhere: where it goes down is the middle of the stick.

  const finger = useRef<{ id: number; x: number; y: number; moved: boolean; at: number } | null>(
    null,
  );
  const showStick = (x: number, y: number, dx: number, dy: number) => {
    if (!stick.current || !knob.current) return;
    stick.current.style.opacity = '1';
    stick.current.style.transform = `translate(${x}px, ${y}px)`;
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const fingerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || finger.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    finger.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      at: performance.now(),
    };
  };
  const fingerMove = (e: React.PointerEvent) => {
    const at = finger.current;
    if (!at || at.id !== e.pointerId || paused) return;
    let dx = e.clientX - at.x;
    let dy = e.clientY - at.y;
    const far = Math.hypot(dx, dy);
    if (far > DEAD) at.moved = true;
    if (!at.moved) return;
    if (far > FULL) {
      // The stick follows, so turning round needs only a short way.
      at.x += dx * (1 - FULL / far);
      at.y += dy * (1 - FULL / far);
      dx *= FULL / far;
      dy *= FULL / far;
    }
    const power = Math.min(1, Math.max(0, (Math.hypot(dx, dy) - DEAD / 2) / (FULL * 0.7)));
    const long = Math.max(1, Math.hypot(dx, dy));
    input.current.x = (dx / long) * power;
    input.current.y = (dy / long) * power;
    const box = holder.current!.getBoundingClientRect();
    showStick(at.x - box.left, at.y - box.top, dx, dy);
  };
  const fingerUp = (e: React.PointerEvent) => {
    const at = finger.current;
    if (at?.id !== e.pointerId) return;
    finger.current = null;
    input.current.x = input.current.y = 0;
    if (stick.current) stick.current.style.opacity = '0';
    if (!at.moved && e.type === 'pointerup' && performance.now() - at.at < 350) fireFlash();
  };

  const room = roomOf(world.levels);
  const rule = run.day !== null ? t.dayRules[dayRule(run.day)] : null;
  useEffect(() => {
    if (rule && world.time < 0.1) say(rule, 2, 5);
  }, [rule, say, world]);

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
        onContextMenu={(e) => e.preventDefault()}
      />
      <div ref={stick} aria-hidden className="pointer-events-none absolute top-0 left-0 opacity-0">
        <div className="absolute -top-12 -left-12 size-24 border-3 border-(--px-moon)/45" />
        <div
          ref={knob}
          className="absolute -top-5 -left-5 size-10 border-3 border-(--px-ink) bg-(--px-moon)/80"
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+3.5rem)] flex flex-col items-center gap-2 px-3 duel-wide:top-[calc(env(safe-area-inset-top)+0.6rem)]">
        <div className="flex w-full max-w-sm flex-col gap-1 duel-wide:max-w-md">
          <div className={cn(titleOnNightClass, 'flex items-end gap-2 text-2xl leading-none')}>
            <span className="text-lg">{t.air}</span>
            <span
              aria-hidden
              className="relative h-6 flex-1 border-3 border-(--px-ink) bg-(--px-night)"
            >
              <span
                ref={airBar}
                className={cn(
                  'absolute inset-y-0 left-0',
                  short
                    ? 'bg-[repeating-linear-gradient(135deg,#ff8f6b_0_6px,#c4453f_6px_12px)]'
                    : 'bg-(--px-moon)',
                )}
                style={{ width: `${first.air}%` }}
              />
              <span
                ref={airNotch}
                className="absolute -inset-y-1.5 w-1 border-x border-(--px-ink) bg-(--px-honey)"
                style={{ left: `${first.notch}%` }}
              />
            </span>
            <span ref={airText} className="min-w-10 text-right">
              {Math.ceil(world.air)}
            </span>
          </div>
          <div
            className={cn(
              titleOnNightClass,
              'flex items-baseline justify-between gap-4 text-xl leading-none',
            )}
          >
            <span>
              <span className="sr-only">{t.depth} </span>
              <span ref={depthText}>{t.metres(Math.max(0, world.y - 1))}</span>
            </span>
            <span>
              {t.net} {t.netState(hud.used, room)}
            </span>
          </div>
        </div>
        <p
          role="status"
          className={cn(
            message && (message.lesson ? sheetClass : panelClass),
            'max-w-sm text-center text-lg leading-snug font-bold text-balance',
            message && 'px-4 py-2.5',
          )}
        >
          {message?.text}
          {message?.extra && <span className="block text-base font-normal">{message.extra}</span>}
        </p>
      </div>

      {canFlash && (
        <ActionButton
          variant="plain"
          disabled={hud.flashes === 0}
          aria-label={t.flashes(hud.flashes)}
          className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] min-h-14 min-w-28 text-xl"
          onClick={fireFlash}
        >
          {t.flash} {hud.flashes}
        </ActionButton>
      )}
    </div>
  );
}

/** Whole device pixels per texel, and enough sea around the diver on every screen. */
function viewOf(width: number, height: number): { view: View; texel: number } {
  const dpr = window.devicePixelRatio || 1;
  const dots = Math.max(1, Math.floor(Math.min((width * dpr) / 172, (height * dpr) / 176)));
  const texel = dots / dpr;
  const fine = dots % 2 === 0 ? 2 : dots % 3 === 0 ? 3 : 1;
  return {
    texel,
    view: { w: Math.ceil(width / texel), h: Math.ceil(height / texel), fine },
  };
}
