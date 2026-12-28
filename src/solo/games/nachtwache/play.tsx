'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { BookOpen } from 'lucide-react';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { PlayLayout } from '../../kit/layout';
import { playSound } from '../../kit/settings';
import { useGameLoop } from '../../kit/use-game-loop';
import { useSnapshot } from '../../kit/use-snapshot';
import { Fields, type Inset, Screen, VillagePicture } from './board';
import { VillageBook } from './book';
import { Morning } from './choices';
import { type BuildingKind, BUILDINGS, LAST_NIGHT, REPAIR, UNLOCKS } from './data';
import { DayPanel, type Choice } from './day-panel';
import {
  act,
  costOf,
  type DayAction,
  LESSON_CELLS,
  nightsOf,
  placeName,
  pointsOf,
  preview,
  step as stepRun,
} from './engine';
import {
  buildingAt,
  cellAt,
  colOf,
  helperAt,
  houseAt,
  isFree,
  isSolid,
  lightOf,
  nodeOfCell,
  rowOf,
} from './field';
import { type GameTexts, gameTexts } from './i18n';
import {
  bellTime,
  chargeTime,
  dawnAt,
  dogRest,
  isBoss,
  isThere,
  maxCharges,
  nearest,
  nightAct,
  oilUse,
} from './night';
import { type Hud, NightPanel, NightStatus } from './night-panel';
import type { Marks } from './overlay';
import { Sprite } from './picture';
import { asChosen, type Progress, remember } from './save';
import type { FxKind, Run } from './types';
import type { Plane } from './view';

const WIDE = '(orientation: landscape) and (min-width: 640px)';
/** Time to find the picture again after a pause. */
const BREATH = 1.3;

function useWide(): boolean {
  return useSyncExternalStore(
    (change) => {
      const list = window.matchMedia(WIDE);
      list.addEventListener('change', change);
      return () => list.removeEventListener('change', change);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

const SOUNDS: Partial<Record<FxKind, Parameters<typeof playSound>[0]>> = {
  scare: 'flip',
  bell: 'good',
  fire: 'hit',
  snap: 'hit',
  break: 'miss',
  stomp: 'bad',
  dark: 'bad',
  steal: 'bad',
  boss: 'bad',
  repair: 'place',
};

function labelsOf(run: Run, t: GameTexts): string[] {
  const { burn } = lightOf(run);
  return Array.from(run.tiles, (tile, at) => {
    const b = buildingAt(run, at);
    const h = helperAt(run, at);
    const house = houseAt(run, at);
    const wolf = run.night?.wolves.find(
      (w) => isThere(w) && cellAt(Math.round(w.x), Math.round(w.y)) === at,
    );
    const what = b
      ? `${t.buildings[b.kind].name}, ${t.level(b.level)}`
      : h
        ? t.helpers[h.who].name
        : house
          ? house.hp <= 0
            ? t.houseDark
            : house.hp < house.max
              ? t.houseHurt(Math.ceil(house.hp), house.max)
              : t.houseIntact
          : tile === 'F'
            ? t.fire.name
            : tile === 'S'
              ? t.stores.name
              : tile === 'r'
                ? t.rock
                : tile === 'w'
                  ? t.water
                  : tile === 't'
                    ? t.tree
                    : tile === 'm'
                      ? t.mist
                      : t.free;
    const light = burn[nodeOfCell(at)]! > 0 ? t.lit : t.dark;
    return `${placeName(at)}: ${wolf ? `${t.wolves[wolf.kind].name}, ` : ''}${what}, ${light}`;
  });
}

export default function Play(props: PlayProps<Progress, Run>) {
  const { locale, run, setRun, progress, setProgress, paused, calm, finish } = props;
  const t = gameTexts[locale];
  const flip = useWide();
  const [screen] = useState(() => new Screen());
  const [plane, setPlane] = useState<Plane | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [inset, setInset] = useState<Inset>({ top: 0, right: 0, bottom: 0, left: 0 });
  const area = useRef<HTMLDivElement>(null);

  const [tool, setTool] = useState<BuildingKind | null>(run.lesson === 2 ? 'tower' : 'lantern');
  const [choice, setChoice] = useState<Choice>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [book, setBook] = useState(false);

  useEffect(() => {
    const wanted = asChosen(run, progress);
    if (wanted !== run) setRun(wanted);
  }, [run, progress, setRun]);

  const isNight = run.phase === 'night';
  const world = useRef<Run>(run);
  const clock = useRef({ time: 0, hud: 0, labels: 0, breath: BREATH, seen: 0, ended: false });
  const [hud, setHud] = useState<Hud | null>(null);
  const [nightLabels, setNightLabels] = useState<string[] | null>(null);
  const [armed, setArmed] = useState<'torch' | 'dog'>('torch');
  const [speed, setSpeed] = useState<1 | 2>(1);

  // The board lies in the part of the screen that is free of panels.
  useLayoutEffect(() => {
    const box = area.current;
    if (!box) return;
    const read = () => {
      const r = box.getBoundingClientRect();
      setOffset({ x: r.left, y: r.top, width: r.width, height: r.height });
      setInset({
        top: Math.round(r.top),
        left: Math.round(r.left),
        right: Math.round(window.innerWidth - r.right),
        bottom: Math.round(window.innerHeight - r.bottom),
      });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(box);
    window.addEventListener('resize', read);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', read);
    };
  }, []);

  const marks = useMemo((): Marks => {
    const wanted =
      run.phase === 'build' && (run.lesson === 1 || run.lesson === 2)
        ? Number(
            Object.entries(LESSON_CELLS).find(
              ([, kind]) => kind === (run.lesson === 1 ? 'lantern' : 'tower'),
            )?.[0] ?? -1,
          )
        : -1;
    const chosen =
      run.phase !== 'build' || !choice
        ? -1
        : choice.type === 'helper'
          ? (run.helpers.find((h) => h.who === choice.who)?.at ?? -1)
          : choice.at;
    return { wanted, chosen, building: run.phase === 'build' };
  }, [choice, run]);

  const paint = useCallback(() => {
    screen.paint(world.current, marks, clock.current.time, calm);
  }, [calm, marks, screen]);

  useEffect(() => {
    // The night runs in its own copy, React only gets it back in the morning.
    world.current = run.phase === 'night' ? structuredClone(run) : run;
    // Only a night that was already running needs a moment to find the picture again.
    clock.current.breath = run.night && run.night.clock > 0 ? BREATH : 0;
    clock.current.ended = false;
    clock.current.seen = run.night?.nextId ?? 0;
  }, [run]);
  useEffect(() => {
    if (!paused && (world.current.night?.clock ?? 0) > 0) clock.current.breath = BREATH;
  }, [paused]);
  useEffect(paint, [paint, plane, run]);

  useSnapshot(props, () => (isNight ? structuredClone(world.current) : run));

  const over = (end: Run) => {
    const won = end.phase === 'won';
    const nights = nightsOf(end);
    // Nights before this one were counted in their mornings.
    const next = remember(progress, end, won ? 1 : 0);
    setProgress((old) => remember(old, end, won ? 1 : 0));
    const opened = UNLOCKS.filter((u) => u.nights > end.nights && u.nights <= next.nights);
    const wolf = t.names[end.hunt.suspects[end.hunt.wolf]!.name]!;
    const right = end.hunt.accused === end.hunt.wolf;
    finish(
      {
        title: won ? t.won : t.lost,
        text: won
          ? `${t.wonText} ${right ? t.wonRight(wolf) : t.wonWas(wolf)}`
          : end.endless
            ? t.lostEndless(end.day)
            : `${t.lostText(end.day)} ${end.oil <= 0 ? t.lostOil : t.lostBites}`,
        outcome: won ? 'won' : 'lost',
        score: pointsOf(end),
        board: end.endless ? 'endless' : 'main',
        lines: [
          { label: t.lineNights, value: String(nights) },
          { label: t.lineWolves, value: String(end.stats.scared) },
          { label: t.lineQuiet, value: String(end.stats.quiet) },
        ],
        extra: opened.length > 0 && (
          <div className="border-l-[6px] border-(--px-leaf) pl-3 text-left text-lg leading-snug">
            <strong>{t.newThings}</strong>
            <ul>
              {opened.map(({ nights: n, gives }) => (
                <li key={n}>
                  {gives.kind === 'building'
                    ? t.unlockBuilding(t.buildings[gives.id].name)
                    : gives.kind === 'helper'
                      ? t.unlockHelper(t.helpers[gives.id].name)
                      : t.unlockFinds(gives.ids.map((id) => t.finds[id].name).join(', '))}
                </li>
              ))}
            </ul>
          </div>
        ),
      },
      won ? 1400 : 900,
    );
  };

  const teach = (w: Run) => {
    const { night } = w;
    if (!night) return;
    if (w.lesson === 4 && (night.t > 14 || w.buildings.some((b) => b.shots > 0))) w.lesson = 5;
    else if (w.lesson === 5 && w.stats.torches > 0) w.lesson = 6;
    else if (w.lesson === 6 && w.buildings.some((b) => b.kind === 'lantern' && !b.on)) w.lesson = 0;
    else if (
      w.lesson === 7 &&
      (night.t > 40 || (night.bell > 0 && night.dogs.some((d) => d.state !== 'home')))
    )
      w.lesson = 0;
  };

  const readHud = (w: Run): Hud => {
    const night = w.night!;
    const perSecond = oilUse(w);
    const waiting = night.dogs.filter((d) => d.state === 'rest').map((d) => d.wait / dogRest(w));
    return {
      wood: w.wood,
      oil: Math.ceil(w.oil),
      lasts: perSecond > 0 ? Math.floor(w.oil / perSecond) : null,
      lamps: w.buildings.filter((b) => b.kind === 'lantern').length,
      charges: night.charges,
      max: maxCharges(w),
      charge: Math.floor((night.charge / chargeTime(w)) * 10) / 10,
      dogs: night.dogs.filter((d) => d.state === 'home').length,
      dogCount: night.dogs.length,
      dogRest: waiting.length > 0 ? Math.ceil((1 - Math.min(...waiting)) * 10) / 10 : 0,
      bell: Math.ceil(night.bell),
      bellPart: Math.ceil((1 - night.bell / bellTime(w)) * 10) / 10,
      dawn: Math.min(1, Math.round((night.clock / dawnAt(w)) * 50) / 50),
      lesson: w.lesson,
      homes: w.houses.filter((h) => h.hp > 0).length,
    };
  };

  /** Sounds and short messages for what has just happened. */
  const listen = (w: Run) => {
    const c = clock.current;
    for (const f of w.night?.fx ?? []) {
      if (f.id < c.seen) continue;
      const sound = SOUNDS[f.kind];
      if (sound) playSound(sound);
      if (f.kind === 'boss') {
        const boss = w.night!.wolves.find((x) => isBoss(x.kind));
        if (boss) setMessage(t.bossComes[boss.kind as 'giant']);
      } else if (f.kind === 'wave') setMessage(t.waveComes);
      else if (f.kind === 'dark') setMessage(t.houseDark);
    }
    c.seen = w.night?.nextId ?? c.seen;
  };

  useGameLoop({
    running: isNight && !paused && plane !== null,
    step: (dt) => {
      const c = clock.current;
      if (c.breath > 0) {
        c.breath -= dt;
        return;
      }
      for (let i = 0; i < speed && world.current.phase === 'night'; i++) {
        const oil = world.current.oil;
        stepRun(world.current, dt);
        if (oil > 0 && world.current.oil <= 0 && world.current.night) setMessage(t.oilOut);
      }
    },
    draw: (_, dt) => {
      const c = clock.current;
      const w = world.current;
      c.time += dt;
      if (c.ended) return;
      if (w.phase !== 'night') {
        c.ended = true;
        setMessage(null);
        setArmed('torch');
        setNightLabels(null);
        setHud(null);
        setChoice(null);
        if (w.phase === 'lost') {
          // The last picture stays behind the result.
          const end = structuredClone(w);
          over(end);
          setRun(end);
          return;
        }
        const morning = structuredClone(w);
        setRun(morning);
        if (w.phase === 'won') over(morning);
        else setProgress((old) => remember(old, morning, 1));
        return;
      }
      teach(w);
      listen(w);
      paint();
      c.hud -= dt;
      if (c.hud <= 0) {
        c.hud = 0.12;
        const next = readHud(w);
        setHud((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      }
      c.labels -= dt;
      if (c.labels <= 0) {
        c.labels = 0.7;
        const next = labelsOf(w, t);
        setNightLabels((old) => (old && old.join() === next.join() ? old : next));
      }
    },
  });

  const doDay = (action: DayAction): boolean => {
    const next = act(run, action);
    if (!next) return false;
    setRun(next);
    setMessage(null);
    playSound(action.type === 'find' || action.type === 'helper' ? 'good' : 'place');
    return true;
  };

  const tapDay = (at: number) => {
    const helper = helperAt(run, at);
    if (choice?.type === 'helper' && isFree(run, at)) {
      doDay({ type: 'move', who: choice.who, at });
      setChoice(null);
      return;
    }
    if (helper) return setChoice({ type: 'helper', who: helper.who });
    if (buildingAt(run, at) || houseAt(run, at) || 'FS'.includes(run.tiles[at]!)) {
      setMessage(null);
      return setChoice({ type: 'field', at });
    }
    setChoice(null);
    if (!isFree(run, at)) return setMessage(t.full);
    if (!tool) return setMessage(t.choose);
    if (doDay({ type: 'build', kind: tool, at })) {
      if (run.lesson === 1 && tool === 'lantern') setTool('tower');
      return;
    }
    setMessage(t.noWood(Math.max(1, costOf(run, tool) - run.wood)));
    playSound('miss');
  };

  const tapNight = (x: number, y: number, cell = -1) => {
    const w = world.current;
    const { night } = w;
    if (!night || clock.current.breath > 0) return;
    const wolf = nearest(w, x, y, 0.95);
    if (armed === 'dog') {
      if (nightAct(w, { type: 'dog', x: wolf?.x ?? x, y: wolf?.y ?? y })) {
        setMessage(null);
        setArmed('torch');
      } else setMessage(t.dogAway);
      return;
    }
    const exact = cellAt(Math.round(x), Math.round(y));
    // The buttons at the edge reach a little beyond the board.
    const at = exact < 0 ? cell : exact;
    const b = at < 0 ? undefined : buildingAt(w, at);
    const house = at < 0 ? undefined : houseAt(w, at);
    const near = wolf ? Math.hypot(wolf.x - x, wolf.y - y) : 9;
    const here = at < 0 ? 9 : Math.hypot(colOf(at) - x, rowOf(at) - y);
    if (here <= near) {
      if (b?.kind === 'lantern' && nightAct(w, { type: 'lantern', at })) return playSound('flip');
      const full = b && BUILDINGS[b.kind].hp[b.level - 1]!;
      const broken =
        (b?.kind === 'trap' && b.uses === 0) ||
        (b && isSolid(b) && b.hp < full! - 0.5) ||
        (house && house.hp > 0 && house.hp < house.max);
      if (broken && night.repair <= 0) {
        if (nightAct(w, { type: 'repair', at })) return setMessage(t.repaired);
        if (w.wood < REPAIR.wood) return setMessage(t.needWood);
      }
      // A tap on something half broken is never meant to burn a torch.
      if (broken || b?.kind === 'lantern') return;
    }
    if (!nightAct(w, { type: 'torch', x: wolf?.x ?? x, y: wolf?.y ?? y })) setMessage(t.noCharge);
    else setMessage(null);
  };

  const tapRef = useRef<(tool: 'torch' | 'dog' | 'bell') => void>(() => {});
  const use = (what: 'torch' | 'dog' | 'bell') => {
    if (!plane) return;
    if (what === 'bell') {
      if (nightAct(world.current, { type: 'bell' })) setMessage(null);
      return;
    }
    setArmed(what);
    setMessage(what === 'dog' ? t.hintDog : t.hintTorch);
  };
  useEffect(() => {
    tapRef.current = use;
  });
  useEffect(() => {
    if (!isNight || paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const what = ({ '1': 'torch', '2': 'dog', '3': 'bell' } as const)[e.key as '1'];
      if (what) tapRef.current(what);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isNight, paused]);

  const dayLabels = useMemo(() => labelsOf(run, t), [run, t]);
  const building = run.phase === 'build';
  const tonight = useMemo(() => preview(run), [run]);
  const perSecond = isNight ? 0 : oilUse(run);
  const light = perSecond > 0 ? Math.floor(run.oil / perSecond) : Infinity;
  const length = Math.round(dawnAt(run));
  const plan = `${t.tonight}: ${t.wolfCount(
    run.plan.waves.reduce((sum, w) => sum + w.units.length, 0),
  )} (${tonight.kinds.map((k) => t.wolves[k].name).join(', ')}).${light < length ? ` ${t.oilPlan(light, length)}` : ''}${run.owed ? ` ${t.owed(run.owed.wood)}` : ''}`;

  let line = message;
  if (building && !line) line = run.lesson >= 1 && run.lesson <= 3 ? t.lessons[run.lesson]! : plan;
  if (isNight && hud && hud.lesson >= 4) line = message ?? t.lessons[hud.lesson]!;

  const last = !run.endless && LAST_NIGHT;
  const dayTitle =
    isNight || run.phase === 'lost'
      ? last
        ? t.nightOf(run.day, last)
        : t.night(run.day)
      : t.day(run.day);

  return (
    <PlayLayout
      scene={
        <VillagePicture
          run={run}
          flip={flip}
          screen={screen}
          inset={inset}
          daylight={isNight || run.phase === 'lost' ? 0 : building ? 0.8 : 0.5}
          calm={calm}
          onPlane={setPlane}
        />
      }
      status={
        isNight && hud ? (
          <NightStatus title={dayTitle} hud={hud} t={t} />
        ) : (
          <div
            className={cn(
              panelClass,
              'flex min-h-13 items-center gap-3 px-3 py-1 duel-wide:gap-2 duel-wide:px-2',
            )}
          >
            <span className={cn(titleClass, 'text-lg whitespace-nowrap')}>{dayTitle}</span>
            <Stock name="wood" value={run.wood} label={t.wood} />
            <Stock name="oil" value={Math.ceil(run.oil)} label={t.oil} />
            <button
              type="button"
              onClick={() => setBook(true)}
              disabled={!building}
              aria-label={t.book}
              className="ml-auto flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 text-base font-bold focus-visible:outline-3 focus-visible:outline-(--px-moon) disabled:opacity-40"
            >
              <BookOpen size={24} strokeWidth={2.5} aria-hidden />
              <span className="max-[430px]:hidden duel-wide:hidden">{t.book}</span>
            </button>
          </div>
        )
      }
      controls={
        isNight ? (
          <NightPanel
            hud={hud}
            line={line}
            t={t}
            armed={armed}
            speed={speed}
            onUse={use}
            onSpeed={() => setSpeed(speed === 1 ? 2 : 1)}
          />
        ) : (
          <DayPanel
            run={run}
            t={t}
            line={line ?? ''}
            tool={tool}
            choice={choice}
            idle={!building}
            onTool={(kind) => {
              setTool(kind);
              setChoice(null);
              setMessage(`${t.buildings[kind].name}: ${t.buildings[kind].text}`);
            }}
            onAct={doDay}
            onClose={() => setChoice(null)}
            onNight={() => {
              setChoice(null);
              doDay({ type: 'night' });
            }}
          />
        )
      }
    >
      <div
        ref={area}
        className="absolute inset-0"
        onClick={(e) => {
          // Wolves are already in reach at the edge of the forest, where no field is.
          if (!isNight || !plane || e.detail === 0) return;
          const p = plane.board(e.clientX, e.clientY);
          tapNight(p.x, p.y);
        }}
      >
        {(building || isNight) && (
          <Fields
            plane={plane}
            offset={offset}
            room={offset}
            label={t.boardLabel}
            labels={(isNight && nightLabels) || dayLabels}
            onField={(x, y, cell) => (isNight ? tapNight(x, y, cell) : tapDay(cell))}
          />
        )}
        {(run.phase === 'find' || run.phase === 'helper' || run.phase === 'event') && (
          <div className="absolute inset-x-0 top-0 -bottom-[11.25rem] z-10 flex items-center duel-wide:bottom-0">
            <Morning run={run} t={t} locale={locale} onAct={doDay} />
          </div>
        )}
      </div>
      <VillageBook
        open={book}
        onOpenChange={setBook}
        run={run}
        t={t}
        locale={locale}
        onAct={doDay}
      />
    </PlayLayout>
  );
}

export function Stock({
  name,
  value,
  label,
}: {
  name: 'wood' | 'oil';
  value: number;
  label: string;
}) {
  return (
    <span className="flex shrink-0 items-center gap-1 text-lg font-bold tabular-nums">
      <Sprite name={name} className="shrink-0" />
      <span className="sr-only">{label}: </span>
      {value}
    </span>
  );
}
