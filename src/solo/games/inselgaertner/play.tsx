'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, Undo2 } from 'lucide-react';

import { PixelStage, type StageStatus } from '@/components/pixel/PixelStage';
import { panelClass, sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { countedDay, dayKey, useOnTime } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { playAreaClass } from '../../kit/layout';
import { Stars } from '../../kit/level-select';
import { freshSeed } from '../../kit/random';
import { playSound } from '../../kit/settings';
import {
  changes,
  type Game,
  isFree,
  type Move,
  play,
  pointsAt,
  progressOf,
  scoreOf,
  totalOf,
  WISH_POINTS,
} from './engine';
import { gameTexts, GUESTS, nameOf, ruleOf, wishText } from './i18n';
import { ISLANDS, starsFor } from './islands';
import { FlatIsland, flatSpots, Guest, KindIcon, type Spot } from './parts';
import {
  complete,
  dailyRun,
  freeRun,
  gameOf,
  goalsOf,
  isOpen,
  islandRun,
  type Progress,
  reached,
  type Run,
} from './save';

const DUSK = 0.62;
const loadScene = () => import('./scene');
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export default function Play(props: PlayProps<Progress, Run>) {
  const { run } = props;
  return <Garden key={`${run.mode} ${run.island} ${run.seed}`} {...props} />;
}

function Garden({
  locale,
  run,
  setRun,
  progress,
  setProgress,
  finish,
  calm,
  paused,
}: PlayProps<Progress, Run>) {
  const t = gameTexts[locale];
  const game = useMemo(() => gameOf(run), [run]);
  const goals = useMemo(
    () => goalsOf(run),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the goals never change within a run
    [run.mode, run.island, run.seed],
  );
  const { island, board, season, plan, hand, wishes } = game;
  const [slot, setSlot] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [focused, setFocused] = useState(0);
  const [status, setStatus] = useState<StageStatus>('loading');
  const [anchors, setAnchors] = useState<Record<string, Spot> | null>(null);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0, right: 0, bottom: 0 });
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const [outer, inner] = [root.current, field.current];
    if (!outer || !inner) return;
    const measure = () => {
      const a = outer.getBoundingClientRect();
      const b = inner.getBoundingClientRect();
      const next = {
        x: b.left - a.left,
        y: b.top - a.top,
        w: b.width,
        h: b.height,
        right: a.right - b.right,
        bottom: a.bottom - b.bottom,
      };
      setBox((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(outer);
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);

  const ready = box.w > 0;
  useEffect(() => {
    // The fields only appear once the screen is measured, too late for the kit.
    if (!ready || !document.activeElement?.matches('body, main')) return;
    field.current?.querySelector<HTMLElement>('[data-game-focus]')?.focus({ preventScroll: true });
  }, [ready]);

  const score = scoreOf(game);
  const kind = hand[slot]!;
  const free = at !== null && isFree(game, at);
  const effects = free ? changes(island, board, at, kind) : [];
  const gain = effects.reduce((sum, effect) => sum + effect.by, 0);

  const scene = useMemo(
    () => ({
      island,
      board,
      season,
      ghost: free && at !== null ? { at, kind } : null,
      asked: free ? null : at,
      guests: progress.goals,
    }),
    [island, board, season, free, at, kind, progress.goals],
  );

  const inScene = status === 'ready' && anchors !== null;
  const flat = useMemo(() => flatSpots(island, season, box), [island, season, box]);
  const spots = inScene
    ? island.cells.map((_, i) => ({ x: anchors[i]!.x - box.x, y: anchors[i]!.y - box.y }))
    : flat.spots;
  const size = inScene ? anchors.size! : flat.size;

  /** Fields in reading order, so that a name like "row 2, field 3" fits what one sees. */
  const names = useMemo(() => {
    const seen = island.cells.flatMap((cell, i) => (cell.season <= season ? [i] : []));
    const rows = [...new Set(seen.map((i) => island.cells[i]!.r))].sort((a, b) => a - b);
    return new Map(
      rows.flatMap((r, row) =>
        seen
          .filter((i) => island.cells[i]!.r === r)
          .sort((a, b) => island.cells[a]!.q - island.cells[b]!.q)
          .map((i, n) => [i, { row: row + 1, n: n + 1 }] as const),
      ),
    );
  }, [island, season]);

  useOnTime(run, setRun);
  const end = (over: Game) => {
    const today = dayKey();
    const counted = countedDay(run, progress.streak);
    const after = complete(progress, run, over, counted);
    setProgress((old) => complete(old, run, over, counted));
    const points = scoreOf(over);
    const stars = starsFor(points, goals);
    const missing = goals[stars] === undefined ? 0 : goals[stars] - points;
    const visitors = reached(over, after.streak.count).filter(
      (goal) => !progress.goals.includes(goal),
    );
    const open = ISLANDS.findIndex((_, i) => isOpen(after, i) && !after.stars[i]);
    const next =
      run.mode === 'island' && open >= 0
        ? { label: t.next(ISLANDS[open]!.name[locale]), run: islandRun(open, freshSeed()) }
        : run.mode !== 'daily' && after.days[today] === undefined
          ? { label: t.daily, run: dailyRun(today) }
          : undefined;
    finish(
      {
        title: t.done,
        outcome: 'won',
        score: points,
        board: run.mode === 'island' ? `island-${ISLANDS[run.island]!.id}` : run.mode,
        text: missing === 0 ? undefined : missing === 1 ? t.toNextOne : t.toNext(missing),
        lines: [
          { label: t.tiles, value: String(totalOf(over.island, over.board)) },
          { label: t.fromWishes, value: String(over.granted * WISH_POINTS) },
        ],
        extra: (
          <div className="flex flex-col gap-3">
            <Stars count={stars} size={36} locale={locale} />
            {visitors.map((goal) => (
              <p key={goal} className="flex items-center gap-3 text-lg leading-snug">
                <Guest goal={goal} here locale={locale} />
                {t.visitor(GUESTS[goal][locale].name)}
              </p>
            ))}
          </div>
        ),
        next,
        again:
          run.mode === 'island'
            ? ({ seed }) => islandRun(run.island, seed)
            : run.mode === 'free'
              ? ({ seed }) => freeRun(seed)
              : { ...run, moves: [], undo: false },
      },
      calm ? 400 : 1600,
    );
  };

  const doMove = (move: Move) => {
    const next = play(game, move);
    if (!next) return;
    setRun((old) => ({
      ...old,
      moves: [...old.moves, move.type === 'swap' ? 'swap' : [move.slot, move.at]],
      undo: move.type === 'place',
    }));
    setAt(null);
    if (move.type === 'swap') {
      playSound('flip');
      return setMessage(t.swapped);
    }
    const granted = next.granted > game.granted;
    playSound(granted ? 'good' : 'flip');
    const parts = [t.gained(nameOf(game.hand[move.slot]!, locale), scoreOf(next) - score)];
    if (granted) parts.push(t.granted);
    if (next.season > season) parts.push(t.newSeason(t.seasons[next.season]!));
    setMessage(parts.join(' '));
    if (next.over) end(next);
  };

  const press = (i: number) => {
    if (game.over) return;
    setFocused(i);
    if (i === at && isFree(game, i)) return doMove({ type: 'place', slot, at: i });
    setMessage('');
    setAt(i === at ? null : i);
  };
  const pickSlot = (i: number) => {
    setSlot(i);
    setMessage('');
  };
  const undo = () => {
    if (!run.undo || game.over) return;
    setRun((old) => ({ ...old, moves: old.moves.slice(0, -1), undo: false }));
    setAt(null);
    setMessage(t.undone);
  };

  const keys = (event: React.KeyboardEvent) => {
    if (paused || game.over || event.metaKey || event.ctrlKey || event.altKey) return;
    const n = Number(event.key);
    if (n >= 1 && n <= hand.length) return pickSlot(n - 1);
    if (event.key.toLowerCase() === 'z') return undo();
    const way = ARROWS[event.key];
    if (!way) return;
    event.preventDefault();
    const from = spots[focused]!;
    let best = -1;
    let least = Infinity;
    for (const i of names.keys()) {
      const dx = spots[i]!.x - from.x;
      const dy = spots[i]!.y - from.y;
      const ahead = dx * way[0] + dy * way[1];
      const aside = Math.abs(dx * way[1]) + Math.abs(dy * way[0]);
      if (ahead < 4 || ahead < aside * 0.55) continue;
      if (ahead + aside * 1.6 < least) [least, best] = [ahead + aside * 1.6, i];
    }
    if (best < 0) return;
    setFocused(best);
    setAt(best);
    setMessage('');
    cells.current[best]?.focus();
  };

  const describe = (i: number) => {
    const { row, n } = names.get(i)!;
    const there = board[i];
    const { ground } = island.cells[i]!;
    const what = there
      ? t.worth(nameOf(there, locale), pointsAt(island, board, i))
      : ground !== 'grass'
        ? t.bare[ground]
        : t.newField(changes(island, board, i, kind).reduce((sum, { by }) => sum + by, 0));
    return t.cell(row, n, what);
  };

  const inSeason = game.over ? 0 : plan.perSeason - (game.step % plan.perSeason);
  const stars = starsFor(score, goals);
  const goal = goals[stars];
  const askedKind = at !== null && !free ? board[at] : null;

  let info: React.ReactNode;
  if (free) {
    const names = effects.slice(1).map((e) => `${nameOf(board[e.at]!, locale)} ${t.signed(e.by)}`);
    info = (
      <>
        <strong>{t.here(gain)}</strong>
        {effects.length > 1 && (
          <>
            <br />
            {[`${nameOf(kind, locale)} ${t.signed(effects[0]!.by)}`, ...names].join(', ')}
          </>
        )}
      </>
    );
  } else if (askedKind && at !== null) {
    info = (
      <>
        <strong>{t.worth(nameOf(askedKind, locale), pointsAt(island, board, at))}</strong>
        <br />
        {ruleOf(askedKind, locale)}
      </>
    );
  } else if (at !== null && island.cells[at]!.ground !== 'grass') {
    info = t.bare[island.cells[at]!.ground as 'rock' | 'spring'];
  } else {
    info = (
      <>
        <strong>{nameOf(kind, locale)}</strong>
        <br />
        {ruleOf(kind, locale)} {game.step === 0 && t.pick}
      </>
    );
  }

  const small =
    'flex-col gap-0.5 min-h-16 min-w-0 px-1 text-base leading-none aria-disabled:opacity-60';
  return (
    <div ref={root} className="absolute inset-0 overflow-hidden bg-[#1b4d70]" onKeyDown={keys}>
      {box.w > 0 && (
        <PixelStage
          load={loadScene}
          state={scene}
          daylight={DUSK}
          still={calm || paused}
          inset={{ top: box.y, left: box.x, right: box.right, bottom: box.bottom }}
          onAnchors={setAnchors}
          onStatus={setStatus}
          fallback={<span className="absolute inset-0 bg-[#1b4d70]" />}
        />
      )}
      <div
        className={cn(
          playAreaClass,
          'absolute inset-0 grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 duel-wide:grid-cols-[13rem_minmax(0,1fr)_13rem] duel-wide:grid-rows-1 lg:duel-wide:grid-cols-[17rem_minmax(0,1fr)_17rem]',
        )}
      >
        <section
          className={cn(
            panelClass,
            'relative z-10 mx-auto w-full max-w-2xl px-3 py-2 duel-wide:self-start',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h1 className={cn(titleClass, 'text-xl leading-tight')}>{t.seasons[season]}</h1>
            <p className="text-base">{t.left(inSeason)}</p>
            <p className="flex items-center gap-2 text-lg font-bold">
              <Stars count={stars} locale={locale} />
              {goal === undefined ? t.allStars(score) : t.goal(score, goal)}
            </p>
          </div>
          <h2 className="sr-only">{t.wishes}</h2>
          <ul className="mt-1 flex flex-col gap-0.5">
            {wishes.map(({ wish, done }, i) => {
              const { have, need } = progressOf(island, board, wish);
              return (
                <li key={i} className="flex items-center gap-2 text-base leading-snug">
                  <KindIcon kind={wish.kind} size={20} />
                  <span className={cn('min-w-0 flex-1', done && 'line-through')}>
                    {wishText(wish, locale)}
                  </span>
                  {done ? (
                    <Check size={20} strokeWidth={3} role="img" aria-label={t.wishDone} />
                  ) : (
                    <span className="font-bold tabular-nums">{`${have}/${need}`}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div
          ref={field}
          role="group"
          aria-label={t.island}
          className="relative -mx-3 min-h-0 min-w-0 duel-wide:mx-0"
          onPointerLeave={(event) => event.pointerType === 'mouse' && setAt(null)}
        >
          {!inScene && box.w > 0 && (
            <FlatIsland
              island={island}
              board={free && at !== null ? board.map((k, i) => (i === at ? kind : k)) : board}
              season={season}
              spots={spots}
              size={size}
            />
          )}
          {box.w > 0 &&
            [...names.keys()].map((i) => {
              const effect = effects.find((e) => e.at === i);
              return (
                <button
                  key={i}
                  ref={(node) => {
                    cells.current[i] = node;
                  }}
                  type="button"
                  data-game-focus={i === focused ? '' : undefined}
                  tabIndex={i === focused ? 0 : -1}
                  aria-label={describe(i)}
                  aria-pressed={i === at}
                  onClick={() => press(i)}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'mouse' || game.over) return;
                    setAt(i);
                    setMessage('');
                  }}
                  style={{
                    left: spots[i]!.x - size.x / 2,
                    top: spots[i]!.y - size.y / 2,
                    width: size.x,
                    height: size.y,
                  }}
                  className="absolute flex cursor-pointer items-center justify-center focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-(--px-moon)"
                >
                  {effect && (
                    <span
                      className={cn(
                        'border-2 border-(--px-ink) px-1 text-base leading-tight font-bold text-(--px-ink)',
                        effect.by < 0 ? 'bg-[#fbb99d]' : 'bg-(--px-honey)',
                      )}
                    >
                      {t.signed(effect.by)}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        <section className="relative z-10 mx-auto w-full max-w-2xl duel-wide:self-end">
          <div
            className={cn(
              sheetClass,
              'mb-2 flex min-h-[5.25rem] items-center gap-2 px-3 py-2 text-base leading-snug',
            )}
          >
            <p role="status" className="min-w-0 flex-1">
              {message || info}
            </p>
            {free && (
              <ActionButton
                onClick={() => {
                  // This button disappears, the keyboard goes on at the field.
                  setFocused(at!);
                  cells.current[at!]?.focus({ preventScroll: true });
                  doMove({ type: 'place', slot, at: at! });
                }}
                className="min-h-12 px-3 text-lg"
              >
                {t.plant}
              </ActionButton>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5 duel-wide:grid-cols-6">
            <div
              role="group"
              aria-label={t.hand}
              className="col-span-3 grid grid-cols-3 gap-1.5 duel-wide:col-span-6"
            >
              {hand.map((k, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === slot}
                  aria-label={nameOf(k, locale)}
                  onClick={() => pickSlot(i)}
                  className={cn(
                    'flex min-h-16 cursor-pointer items-center justify-center border-3 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon)',
                    i === slot
                      ? 'border-(--px-ink) bg-(--px-honey)'
                      : 'border-(--px-parchment-dark) bg-(--px-parchment)',
                  )}
                >
                  <KindIcon kind={k} size={i === slot ? 44 : 36} />
                </button>
              ))}
            </div>
            <ActionButton
              variant="plain"
              onClick={undo}
              aria-disabled={!run.undo || game.over}
              className={cn(small, 'duel-wide:col-span-3 duel-wide:min-h-12')}
            >
              <Undo2 size={20} aria-hidden />
              {t.undo}
            </ActionButton>
            <ActionButton
              variant="plain"
              onClick={() => doMove({ type: 'swap' })}
              aria-disabled={game.swapped || game.over}
              className={cn(small, 'duel-wide:col-span-3 duel-wide:min-h-12')}
            >
              <RefreshCw size={20} aria-hidden />
              {t.swap}
            </ActionButton>
          </div>
        </section>
      </div>
    </div>
  );
}
