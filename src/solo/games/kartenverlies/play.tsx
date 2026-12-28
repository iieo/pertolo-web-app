'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { PixelStage } from '@/components/pixel';
import { panelClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import type { PlayProps } from '../../kit/define';
import { playAreaClass } from '../../kit/layout';
import { playSound } from '../../kit/settings';
import { coachOf } from './coach';
import { foeDef } from './data/foes';
import { type Action, apply, DEPTHS, HERO_IDS, scoreOf } from './engine';
import { copyFight, type Fight } from './fight';
import { RELAXED } from './fight';
import { FightView, type Fx } from './fight-view';
import { FlatScene } from './flat-scene';
import { gameTexts } from './i18n';
import { MapView } from './map-view';
import { chapterName, Room } from './rooms';
import {
  addRun,
  addSeen,
  asChosen,
  type Hint,
  joined,
  newSparks,
  type Progress,
  type Run,
  waveOf,
} from './save';
import { GameSheet, type Sheet } from './sheets';
import { focusRing, Icon } from './ui';
import { useKeptFocus } from './use-kept-focus';
import { viewOf } from './view';

const loadScene = () => import('./scene');
const STEP = 620;
/** Every vault lies deeper and is darker. */
const DUSK = [0.3, 0.2, 0.12];

interface Film {
  frames: { fight: Fight; acting: number | null }[];
  at: number;
}

const change = (id: number, a: Fight, b: Fight): Fx => {
  const foes: Fx['foes'] = {};
  for (const foe of a.foes) {
    const after = b.foes.find((f) => f.key === foe.key);
    const life = foe.hp - (after?.hp ?? 0);
    const guard = foe.guard - (after?.guard ?? 0);
    if (life || guard > 0) foes[foe.key] = { life, guard };
  }
  return { id, foes, life: a.me.hp - b.me.hp, guard: a.me.guard - b.me.guard };
};

/** One short line about a played card for screen readers: who was hit, otherwise the guard. */
function newsOf(a: Fight, b: Fight, locale: Locale): string {
  const t = gameTexts[locale];
  if (b.over === 'won') return t.won;
  const hits = a.foes.flatMap((foe) => {
    const after = b.foes.find((f) => f.key === foe.key);
    const name = foeDef(foe.id).name[locale];
    if (!after) return [t.falls(name)];
    return after.hp < foe.hp ? [t.lifeLeft(name, after.hp)] : [];
  });
  if (a.me.hp > b.me.hp) hits.push(t.lostLife(a.me.hp - b.me.hp));
  return hits.length || b.me.guard === a.me.guard ? hits.join(', ') : t.guardNow(b.me.guard);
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
  const root = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 });
  const [film, setFilm] = useState<Film | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [news, setNews] = useState('');
  const fxId = useRef(0);
  const ended = useRef(false);

  const { phase } = run;
  const real = phase.k === 'fight' ? phase.fight : null;
  const frame = film?.frames[film.at];
  const fight = frame?.fight ?? real;
  const busy = film !== null;
  useKeptFocus(root, run, busy);
  useEffect(() => {
    const wanted = asChosen(run, progress);
    if (wanted !== run) setRun(wanted);
  }, [run, progress, setRun]);

  const say = useCallback((a: Fight, b: Fight) => {
    const next = change(++fxId.current, a, b);
    if (!next.life && !Object.keys(next.foes).length) return;
    setFx(next);
    playSound(next.life > 0 ? 'bad' : 'hit');
  }, []);
  useEffect(() => {
    if (!fx) return;
    const timer = setTimeout(() => setFx(null), 900);
    return () => clearTimeout(timer);
  }, [fx]);

  const act = useCallback(
    (action: Action) => {
      const frames: Film['frames'] = [];
      const next = apply(run, action, (f, acting) => frames.push({ fight: copyFight(f), acting }));
      if (!next) return;
      const before = run.phase.k === 'fight' ? run.phase.fight : null;
      const after = next.phase.k === 'fight' ? next.phase.fight : null;
      setRun(next);
      setTarget(null);
      if (action.k === 'end' && before) {
        const lost = before.me.hp - (after?.me.hp ?? 0);
        setNews(`${lost > 0 ? t.lostLife(lost) : ''} ${after ? t.yourTurn : ''}`);
        if (!calm && frames.length) {
          setFilm({ frames, at: 0 });
          say(before, frames[0]!.fight);
        } else if (after) say(before, after);
      } else if (before && after) say(before, after);
      if (action.k === 'play' && before && after) setNews(newsOf(before, after, locale));
      if (action.k === 'play') playSound(after?.over === 'won' ? 'good' : 'place');
      if (action.k === 'takeCard' || action.k === 'takeRelic' || action.k === 'pick')
        playSound('good');
    },
    [run, setRun, calm, say, t, locale],
  );

  useEffect(() => {
    if (!film || paused) return;
    const timer = setTimeout(() => {
      const next = film.at + 1;
      const now = film.frames[film.at]!.fight;
      const then = film.frames[next];
      if (then) {
        say(now, then.fight);
        setFilm({ ...film, at: next });
      } else setFilm(null);
    }, STEP);
    return () => clearTimeout(timer);
  }, [film, paused, say]);

  // The last blow stays on the screen for a moment.
  useEffect(() => {
    if (!real?.over || busy || paused) return;
    const timer = setTimeout(() => act({ k: 'claim' }), calm ? 500 : 1100);
    return () => clearTimeout(timer);
  }, [real?.over, busy, paused, act, calm]);

  useEffect(() => setProgress((old) => addSeen(old, run)), [run, setProgress]);
  const learn = useCallback(
    (hint: Hint) =>
      setProgress((old) =>
        old.hints.includes(hint) ? old : { ...old, hints: [...old.hints, hint] },
      ),
    [setProgress],
  );
  // A hint counts as read once people have left the place it belongs to.
  const hinted = useRef<{ hint: Hint; key: string } | null>(null);
  const place = `${phase.k}:${run.path.length}:${real?.turn ?? 0}`;
  const wanted: Hint | null =
    phase.k === 'map' || phase.k === 'camp' || phase.k === 'trader'
      ? phase.k
      : phase.k === 'reward' && phase.cards.length
        ? 'reward'
        : real && !(run.lesson && run.stats.fights === 0)
          ? real.unrest === 1
            ? 'unrest'
            : real.turn === 1
              ? 'foe'
              : null
          : null;
  useEffect(() => {
    const last = hinted.current;
    if (last && last.key !== place) learn(last.hint);
    hinted.current = wanted ? { hint: wanted, key: place } : null;
  }, [place, wanted, learn]);
  const hint = wanted && !progress.hints.includes(wanted) ? t.hints[wanted] : null;

  useEffect(() => {
    if (run.stats.fights > 0 && !progress.taught) setProgress((old) => ({ ...old, taught: true }));
  }, [run.stats.fights, progress.taught, setProgress]);

  useEffect(() => {
    if (phase.k !== 'over' || busy || ended.current) return;
    ended.current = true;
    const { won } = phase;
    const strongest = run.by.find((id) => foeDef(id).kind !== 'moth');
    const next = addRun(progress, run);
    setProgress((old) => addRun(old, run));
    const news = [
      ...HERO_IDS.filter((id) => !joined(progress, id) && joined(next, id)).map((id) =>
        t.newHero(t.heroes[id].name),
      ),
      waveOf(next.sparks) > waveOf(progress.sparks) && t.newWave,
      next.open[run.hero] > progress.open[run.hero] &&
        run.depth < DEPTHS &&
        t.newDepth(next.open[run.hero]),
      won && run.depth === RELAXED && !progress.wins[run.hero] && t.tryNormal,
    ].filter(Boolean);
    finish(
      {
        title: won ? t.overWon : t.overLost,
        text: won
          ? t.overWonText
          : [
              t.overLostText(
                [...new Set(run.by.map((id) => foeDef(id).name[locale]))].join(', '),
                chapterName(run, locale),
              ),
              strongest && foeDef(strongest).tip[locale],
            ].join(' '),
        outcome: won ? 'won' : 'lost',
        score: scoreOf(run),
        board: run.daily ? 'daily' : run.hero,
        lines: [
          { label: t.statRooms, value: String(run.stats.rooms) },
          { label: t.statFoes, value: String(run.stats.elites + run.stats.bosses) },
          { label: t.statTurns, value: String(run.stats.turns) },
          { label: t.statSparks, value: `+${newSparks(progress, run)}` },
        ],
        extra: news.length > 0 && <p className="text-center font-bold">{news.join(' ')}</p>,
        ...(run.daily ? { again: null } : {}),
      },
      300,
    );
  }, [phase, busy, run, progress, setProgress, finish, t, locale]);

  // The picture puts people exactly where the signs of the page are.
  useEffect(() => {
    const outer = root.current;
    const inner = spot.current;
    if (!outer || !inner) return;
    const read = () => {
      const a = outer.getBoundingClientRect();
      const b = inner.getBoundingClientRect();
      const next = {
        left: Math.round(b.left - a.left),
        top: Math.round(b.top - a.top),
        right: Math.round(a.right - b.right),
        bottom: Math.round(a.bottom - b.bottom),
        width: Math.round(b.width),
        height: Math.round(b.height),
      };
      setBox((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(outer);
    watch.observe(inner);
    return () => watch.disconnect();
  }, [phase.k]);

  const view = useMemo(
    () =>
      viewOf(run, fight, {
        acting: frame?.acting ?? null,
        hurt: fx ? Object.keys(fx.foes).map(Number) : [],
        heroHurt: !!fx && fx.life > 0,
        target,
      }),
    [run, fight, frame, fx, target],
  );
  const onTarget = useCallback((key: number | null) => setTarget(key), []);
  const coach = fight && !busy ? coachOf(run, fight, progress, t, target !== null) : null;

  const showsScene = phase.k !== 'map' && phase.k !== 'over';
  return (
    <div ref={root} className="absolute inset-0 overflow-hidden text-(--px-on-wood)">
      <div
        aria-hidden="true"
        className={cn('absolute inset-0', phase.k === 'map' && 'brightness-50')}
      >
        {box.width > 0 && (
          <PixelStage
            load={loadScene}
            state={view}
            daylight={DUSK[run.chapter]}
            inset={box}
            still={calm || paused}
            fallback={<FlatScene view={view} box={box} still={calm || paused} />}
          />
        )}
      </div>
      <p role="status" className="sr-only">
        {news}
      </p>
      <div
        className={cn(
          playAreaClass,
          'absolute inset-0 duel-wide:max-lg:pt-[max(0.75rem,env(safe-area-inset-top))] duel-wide:max-lg:pl-[calc(env(safe-area-inset-left)+7rem)]',
        )}
      >
        {fight && phase.k !== 'over' ? (
          <div className="relative size-full">
            <FightView
              key={`${run.chapter}-${run.path.length}`}
              fight={fight}
              locale={locale}
              busy={busy}
              acting={frame?.acting ?? null}
              fx={fx}
              coach={coach}
              sceneRef={spot}
              size={box}
              onPlay={(card, key) => act({ k: 'play', card, target: key })}
              onEnd={() => act({ k: 'end' })}
              onSheet={setSheet}
              onTarget={onTarget}
              onSkip={() => setFilm(null)}
              asleep={paused || sheet !== null}
            />
          </div>
        ) : (
          <div className="mx-auto grid size-full max-w-5xl grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-2">
            <div className="flex items-stretch gap-2 duel-wide:max-lg:mr-36">
              <button
                type="button"
                onClick={() => setSheet({ k: 'relics' })}
                aria-label={`${t.life} ${run.hp} / ${run.max}, ${t.keepsakes}: ${run.relics.length}`}
                className={cn(topClass, 'flex-1')}
              >
                <Icon name="life" />
                {run.hp}/{run.max}
                <Icon name="grandLantern" className="ml-auto" />
                {run.relics.length}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSheet({ k: 'cards', title: t.deckOf(run.deck.length), cards: run.deck })
                }
                aria-label={t.deckOf(run.deck.length)}
                className={topClass}
              >
                <Icon name="cards" />
                {run.deck.length}
              </button>
              <span
                role="img"
                aria-label={`${t.coins}: ${run.gold}`}
                className={cn(topClass, 'cursor-default')}
              >
                <Icon name="gold" />
                {run.gold}
              </span>
            </div>
            {showsScene ? (
              <div className="grid min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-2 duel-wide:max-lg:grid-rows-1">
                <div
                  ref={spot}
                  className="min-h-0 duel-wide:max-lg:absolute duel-wide:max-lg:inset-y-0 duel-wide:max-lg:left-0 duel-wide:max-lg:w-100"
                />
                <Room run={run} locale={locale} hint={hint} act={act} />
              </div>
            ) : (
              <div ref={spot} className="relative min-h-0">
                {phase.k === 'map' && (
                  <MapView
                    run={run}
                    locale={locale}
                    hint={hint}
                    onGo={(room) => act({ k: 'go', room })}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <GameSheet
        sheet={sheet}
        close={() => setSheet(null)}
        locale={locale}
        fight={real}
        relics={run.relics}
        hp={run.hp}
        max={run.max}
      />
    </div>
  );
}

const topClass = cn(
  panelClass,
  focusRing,
  'flex min-h-11 cursor-pointer items-center gap-1 px-2.5 py-0 text-lg font-bold [--step:2px]',
);
