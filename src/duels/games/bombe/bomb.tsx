'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { useSecondsLeft } from '../../kit/countdown';
import { titleClass } from '../../kit/look';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useReducedMotion } from '../../kit/use-animation';
import type { Locale } from '../../types';
import { ArrowIcon, KindIcon, ShapeIcon, SignIcon } from './art';
import css from './bombe.module.css';
import {
  BRASS,
  DANGER,
  INK,
  LAMP_OFF,
  LCD,
  LCD_TEXT,
  PAINT,
  PARCHMENT,
  SOLVED,
  STEEL,
  STEEL_DARK,
  STEEL_LIGHT,
  TEXT_ON_PARCHMENT,
} from './colors';
import { type BombSide, type BombView, MAX_MISTAKES } from './engine';
import { bombTexts, type BombTexts } from './i18n';
import { Blinks, Paint } from './manual';
import {
  type Action,
  ECHO_COLORS,
  MAZE,
  neighbour,
  type Puzzle,
  type PuzzleOf,
  WAYS,
} from './modules';

const keyClass =
  'flex min-h-11 min-w-11 touch-manipulation items-center justify-center border-3 font-bold focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-white disabled:opacity-45';
const parchmentKey = {
  borderColor: INK,
  backgroundColor: PARCHMENT,
  color: TEXT_ON_PARCHMENT,
} as const;

export function formatTime(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Time left and the lamps for mistakes. Both people see it. */
export function Clock({ view, clock, t }: { view: BombView; clock: () => number; t: BombTexts }) {
  const seconds = useSecondsLeft(view.end, clock);
  const ms = view.end === null ? view.left : seconds === null ? null : seconds * 1000;
  const urgent = view.end !== null && seconds !== null && seconds <= 30;
  return (
    <div className="flex items-center gap-2">
      <span
        role="timer"
        className={cn(
          titleClass,
          'min-w-[5.2rem] border-2 px-2 py-0.5 text-center text-2xl leading-tight tabular-nums',
        )}
        style={{
          borderColor: INK,
          backgroundColor: LCD,
          color: urgent ? '#ff9a8f' : LCD_TEXT,
        }}
      >
        {ms === null ? '' : formatTime(ms)}
      </span>
      <span className="flex gap-1" role="img" aria-label={t.mistakes(view.mistakes)}>
        {Array.from({ length: MAX_MISTAKES }, (_, i) => (
          <svg key={i} width={18} height={18} viewBox="0 0 9 9" shapeRendering="crispEdges">
            <path d="M2 0h5v1h1v1h1v5h-1v1h-1v1H2v-1H1v-1H0V2h1V1h1z" fill={INK} />
            <path d="M2 1h5v1h1v5h-1v1H2v-1H1V2h1z" fill={i < view.mistakes ? DANGER : LAMP_OFF} />
            {i < view.mistakes && (
              <path
                d="M2 2h1v1h1v1h1v-1h1v-1h1v1h-1v1h-1v1h1v1h1v1h-1v-1h-1v-1h-1v1h-1v1h-1v-1h1v-1h1v-1h-1v-1h-1z"
                fill="#fff"
              />
            )}
          </svg>
        ))}
      </span>
    </div>
  );
}

export function Bomb({
  view,
  clock,
  locale,
  disabled,
  onAct,
}: {
  view: BombSide;
  clock: () => number;
  locale: Locale;
  disabled: boolean;
  onAct: (module: number, action: Action) => void;
}) {
  const t = bombTexts[locale];
  const [chosen, setChosen] = useState(0);
  const module_ = view.modules[chosen];
  const { last } = view;
  if (!module_ || !view.facts) return null;
  const isLast = last?.module === chosen;
  return (
    <section
      aria-label={t.bomb}
      className="flex h-full min-h-0 w-full flex-col gap-1.5 border-4 p-1.5 text-white"
      style={{ borderColor: INK, backgroundColor: STEEL }}
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <Clock view={view} clock={clock} t={t} />
        <dl className="flex items-center gap-3 text-xs leading-tight">
          <div>
            <dt>{t.serial}</dt>
            <dd className="font-mono text-base leading-none font-bold tracking-wider">
              {view.facts.serial}
            </dd>
          </div>
          <div>
            <dt>{t.batteries}</dt>
            <dd className="text-base leading-none font-bold">{view.facts.batteries}</dd>
          </div>
        </dl>
      </header>
      <div
        role="group"
        aria-label={t.bomb}
        className="grid shrink-0 gap-1"
        style={{ gridTemplateColumns: `repeat(${view.modules.length}, minmax(0, 1fr))` }}
      >
        {view.modules.map((m, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === chosen}
            aria-label={`${t.kinds[m.puzzle.kind]}, ${m.solved ? t.solved : t.open}`}
            onClick={() => setChosen(i)}
            className="relative flex h-11 touch-manipulation items-center justify-center border-3 focus-visible:outline-3 focus-visible:outline-white"
            style={{
              borderColor: i === chosen ? BRASS : INK,
              backgroundColor: m.solved ? SOLVED : STEEL_DARK,
              color: m.solved ? INK : '#ffffff',
            }}
          >
            {m.solved ? <Tick /> : <KindIcon kind={m.puzzle.kind} />}
          </button>
        ))}
      </div>
      <div
        key={isLast ? `${chosen}-${last.count}` : chosen}
        className={cn(
          'relative flex min-h-0 flex-1 flex-col border-3 p-1.5',
          isLast && (last.outcome === 'mistake' ? css.shake : css.glow),
        )}
        style={{ borderColor: INK, backgroundColor: STEEL_DARK }}
      >
        {module_.solved ? (
          <div className={cn('flex min-h-0 flex-1 items-center justify-center', css.face)}>
            <div className="flex flex-col items-center gap-2 text-lg font-bold">
              <span style={{ color: SOLVED }}>
                <Tick size={44} />
              </span>
              <span className={css.hint}>
                {t.kinds[module_.puzzle.kind]}, {t.solved}
              </span>
            </div>
          </div>
        ) : (
          <Face
            key={chosen}
            puzzle={module_.puzzle}
            t={t}
            disabled={disabled}
            onAct={(action) => onAct(chosen, action)}
          />
        )}
      </div>
    </section>
  );
}

function Tick({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges">
      <path
        d="M9 2h2v2h-1v1H9v1H8v1H7v1H6v1H4V8H3V7H2V6H1V5h2v1h1v1h1V6h1V5h1V4h1V3h1z"
        fill="currentColor"
      />
    </svg>
  );
}

interface FaceProps<P extends Puzzle> {
  puzzle: P;
  t: BombTexts;
  disabled: boolean;
  onAct: (action: Action) => void;
}

function Face(props: FaceProps<Puzzle>) {
  const { puzzle, t } = props;
  const hint =
    puzzle.kind === 'echo'
      ? t.on.echo(puzzle.round, puzzle.sequence.length)
      : puzzle.kind === 'button' && puzzle.strip
        ? t.on.strip(t.colors[puzzle.strip])
        : t.on[puzzle.kind as Exclude<typeof puzzle.kind, 'echo'>];
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-1.5', css.face)}>
      <p
        className={cn(
          'shrink-0 text-center text-sm leading-tight font-semibold',
          // On low screens the buttons need the room. These two say something the buttons do not.
          !(puzzle.kind === 'echo' || (puzzle.kind === 'button' && puzzle.strip)) && css.hint,
        )}
      >
        {hint}
      </p>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className={cn('m-auto flex w-full flex-col items-center', css.controls)}>
          <Controls {...props} />
        </div>
      </div>
    </div>
  );
}

function Controls({ puzzle, ...rest }: FaceProps<Puzzle>) {
  switch (puzzle.kind) {
    case 'wires':
      return <Wires puzzle={puzzle} {...rest} />;
    case 'signs':
      return <Signs puzzle={puzzle} {...rest} />;
    case 'lamp':
      return <Lamp puzzle={puzzle} {...rest} />;
    case 'button':
      return <BigButton puzzle={puzzle} {...rest} />;
    case 'maze':
      return <Maze puzzle={puzzle} {...rest} />;
    case 'echo':
      return <Echo puzzle={puzzle} {...rest} />;
    case 'scale':
      return <Scale puzzle={puzzle} {...rest} />;
    case 'valves':
      return <Valves puzzle={puzzle} {...rest} />;
    case 'cipher':
      return <Cipher puzzle={puzzle} {...rest} />;
    case 'sum':
      return <Sum puzzle={puzzle} {...rest} />;
  }
}

function Wires({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'wires'>>) {
  return (
    <div className="flex w-full max-w-md justify-center gap-1">
      {puzzle.wires.map((color, i) => {
        const cut = puzzle.cut[i]!;
        return (
          <button
            key={i}
            type="button"
            disabled={disabled || cut}
            aria-label={`${t.on.wire(i + 1, t.colors[color])}${cut ? `, ${t.on.cut}` : ''}`}
            onClick={() => onAct({ kind: 'wires', wire: i })}
            className="flex min-w-0 max-w-16 flex-1 touch-manipulation flex-col items-center gap-1 pb-0.5 focus-visible:outline-3 focus-visible:outline-white"
          >
            <svg
              aria-hidden
              viewBox="0 0 12 30"
              shapeRendering="crispEdges"
              className="h-[clamp(4.75rem,45cqh,11rem)]"
              preserveAspectRatio="xMidYMid meet"
            >
              <path d="M1 0h10v4H1zM1 26h10v4H1z" fill={STEEL_LIGHT} />
              <path d={cut ? 'M3 4h6v8H3zM3 19h6v7H3z' : 'M3 4h6v22H3z'} fill={INK} />
              <path d={cut ? 'M4 4h4v7H4zM4 20h4v6H4z' : 'M4 4h4v22H4z'} fill={PAINT[color].fill} />
              {cut && <path d="M5 11h2v2H5zM5 18h2v2H5z" fill={BRASS} />}
            </svg>
            <span className="text-xs leading-none font-bold">{t.colors[color]}</span>
          </button>
        );
      })}
    </div>
  );
}

function Signs({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'signs'>>) {
  return (
    <div className="grid w-full max-w-80 grid-cols-4 gap-1.5">
      {puzzle.signs.map((sign, i) => {
        const pressed = puzzle.pressed.includes(i);
        return (
          <button
            key={sign}
            type="button"
            disabled={disabled || pressed}
            aria-label={`${t.signs[sign]}${pressed ? `, ${t.on.pressed}` : ''}`}
            onClick={() => onAct({ kind: 'signs', sign: i })}
            className={cn(keyClass, 'aspect-square flex-col disabled:opacity-100')}
            style={pressed ? { ...parchmentKey, backgroundColor: SOLVED } : parchmentKey}
          >
            <SignIcon sign={sign} />
            {pressed && (
              <span className="text-xs leading-none">{puzzle.pressed.indexOf(i) + 1}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const SHORT = 250;
const LONG = 850;
const GAP = 400;
const PAUSE = 1700;

/** Which blink is on right now, or null while the lamp is dark. */
function useSteps(steps: readonly { on: boolean; ms: number }[], running: boolean): number {
  const [at, setAt] = useState(0);
  const index = at % steps.length;
  const { ms } = steps[index]!;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setAt(index + 1), ms);
    return () => clearTimeout(timer);
  }, [index, ms, running]);
  return index;
}

function Lamp({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'lamp'>>) {
  const reduced = useReducedMotion();
  const steps = [...puzzle.pattern].flatMap((sign, i) => [
    { on: true, ms: sign === 's' ? SHORT : LONG },
    { on: false, ms: i === puzzle.pattern.length - 1 ? PAUSE : GAP },
  ]);
  const lit = steps[useSteps(steps, !reduced)]!.on;
  return (
    <div className="flex w-full max-w-sm items-center gap-3">
      {reduced ? (
        <Blinks pattern={puzzle.pattern} t={t} />
      ) : (
        <span className="flex flex-col items-center">
          <span className="sr-only">
            <Blinks pattern={puzzle.pattern} t={t} />
          </span>
          <svg
            aria-hidden
            viewBox="0 0 14 16"
            shapeRendering="crispEdges"
            className="w-[clamp(2.75rem,20cqw,4.8rem)]"
          >
            <path d="M4 0h6v1h2v2h1v6h-1v2h-2v1H4v-1H2V9H1V3h1V1h2z" fill={INK} />
            <path
              d="M4 1h6v1h1v1h1v6h-1v1h-1v1H4v-1H3V9H2V3h1V2h1z"
              fill={lit ? '#ffe28a' : LAMP_OFF}
            />
            {lit && <path d="M4 3h3v1H5v2H4z" fill="#fff" />}
            <path d="M4 12h6v3H4z" fill={STEEL_LIGHT} />
            <path d="M4 13h6v1H4zM5 15h4v1H5z" fill={INK} />
          </svg>
        </span>
      )}
      <div className="grid min-w-0 flex-1 grid-cols-4 gap-1.5">
        {puzzle.channels.map((channel) => (
          <button
            key={channel}
            type="button"
            disabled={disabled}
            aria-label={t.on.channel(channel)}
            onClick={() => onAct({ kind: 'lamp', channel })}
            className={cn(keyClass, 'min-w-0 text-lg tabular-nums')}
            style={parchmentKey}
          >
            {channel}
          </button>
        ))}
      </div>
    </div>
  );
}

function BigButton({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'button'>>) {
  const { fill, text } = PAINT[puzzle.color];
  const held = puzzle.strip !== null;
  return (
    <div className="flex items-center gap-4">
      <span className="flex items-center gap-2">
        <span className="flex flex-col items-center gap-1 text-sm font-bold">
          <span className="relative flex size-24 items-center justify-center">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              shapeRendering="crispEdges"
              className="absolute inset-0 size-full"
            >
              <path
                d="M8 0h8v1h3v2h2v2h2v3h1v8h-1v3h-2v2h-2v2h-3v1H8v-1H5v-2H3v-2H1v-3H0V8h1V5h2V3h2V1h3z"
                fill={INK}
              />
              <path
                d="M8 2h8v1h2v1h2v2h1v2h1v7h-1v2h-1v2h-2v1h-2v1H8v-1H6v-1H4v-2H3v-2H2V8h1V6h1V4h2V3h2z"
                fill={fill}
                transform={held ? 'translate(0 1)' : undefined}
              />
              {!held && <path d="M8 3h7v1H8zM6 4h2v1H6zM4 6h1v3H4z" fill="#fff" opacity={0.6} />}
            </svg>
            <span className="relative text-lg font-bold" style={{ color: text }}>
              {t.words[puzzle.word]}
            </span>
          </span>
          {t.colors[puzzle.color]}
        </span>
        {puzzle.strip && (
          <span
            aria-hidden
            className="h-24 w-5 border-3"
            style={{ borderColor: INK, backgroundColor: PAINT[puzzle.strip].fill }}
          />
        )}
      </span>
      <div className="flex flex-col gap-2">
        {held ? (
          <ActionButton
            disabled={disabled}
            onClick={() => onAct({ kind: 'button', press: 'release' })}
          >
            {t.on.release}
          </ActionButton>
        ) : (
          (['tap', 'hold'] as const).map((press) => (
            <ActionButton
              key={press}
              variant="plain"
              disabled={disabled}
              onClick={() => onAct({ kind: 'button', press })}
            >
              {t.on[press]}
            </ActionButton>
          ))
        )}
      </div>
    </div>
  );
}

const PAD = {
  up: 'col-start-2',
  left: 'col-start-1 row-start-2',
  right: 'col-start-3 row-start-2',
  down: 'col-start-2 row-start-3',
};

function Maze({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'maze'>>) {
  const at = (cell: number) => ({ x: (cell % MAZE) * 20, y: Math.floor(cell / MAZE) * 20 });
  const place = (cell: number) => `${(cell % MAZE) + 1}/${Math.floor(cell / MAZE) + 1}`;
  const you = at(puzzle.at);
  const goal = at(puzzle.goal);
  return (
    <div className="flex items-center gap-3">
      <svg
        role="img"
        aria-label={[
          `${t.on.you} ${place(puzzle.at)}`,
          `${t.on.goal} ${place(puzzle.goal)}`,
          ...puzzle.marks.map((mark) => `${t.on.mark} ${place(mark)}`),
        ].join(', ')}
        viewBox="-2 -2 104 104"
        shapeRendering="crispEdges"
        className="size-[clamp(6rem,min(40cqw,75cqh),14rem)] shrink-0"
      >
        <rect x={-2} y={-2} width={104} height={104} fill={INK} />
        <rect width={100} height={100} fill={LCD} />
        {Array.from({ length: MAZE * MAZE }, (_, i) => (
          <rect key={i} x={at(i).x + 8} y={at(i).y + 8} width={4} height={4} fill="#6b8a70" />
        ))}
        {puzzle.marks.map((mark) => (
          <rect
            key={mark}
            x={at(mark).x + 2}
            y={at(mark).y + 2}
            width={16}
            height={16}
            fill="none"
            stroke="#ff8a80"
            strokeWidth={3}
          />
        ))}
        <path
          d={`M${goal.x + 5} ${goal.y + 3}h2v14h-2zM${goal.x + 7} ${goal.y + 3}h8v7h-8z`}
          fill={BRASS}
        />
        <rect x={you.x + 5} y={you.y + 5} width={10} height={10} fill="#ffffff" />
      </svg>
      <div className="grid grid-cols-3 gap-1">
        {WAYS.map((way) => (
          <button
            key={way}
            type="button"
            disabled={disabled || neighbour(puzzle.at, way) === null}
            aria-label={t.ways[way]}
            onClick={() => {
              playSound('place');
              onAct({ kind: 'maze', go: way });
            }}
            className={cn(keyClass, 'size-11', PAD[way])}
            style={parchmentKey}
          >
            <ArrowIcon way={way} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Echo({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'echo'>>) {
  const reduced = useReducedMotion();
  const shown = puzzle.sequence.slice(0, puzzle.round);
  const steps = shown.flatMap((_, i) => [
    { on: true, ms: 750 },
    { on: false, ms: i === shown.length - 1 ? 1500 : 250 },
  ]);
  const index = useSteps(steps, !reduced);
  const lit = steps[index]!.on ? shown[Math.floor(index / 2)]! : null;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <div className="flex min-h-11 items-center justify-center gap-1">
        {reduced ? (
          shown.map((color, i) => <Paint key={i} color={color} t={t} />)
        ) : (
          <>
            <span className="sr-only">{shown.map((color) => t.colors[color]).join(', ')}</span>
            <span
              aria-hidden
              className="flex h-11 w-36 items-center justify-center border-3 text-lg font-bold"
              style={{
                borderColor: INK,
                backgroundColor: lit ? PAINT[lit].fill : LAMP_OFF,
                color: lit ? PAINT[lit].text : 'transparent',
              }}
            >
              {lit ? t.colors[lit] : ''}
            </span>
          </>
        )}
      </div>
      <div className="grid w-full grid-cols-4 gap-1.5">
        {ECHO_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            disabled={disabled}
            onClick={() => {
              playSound('place');
              onAct({ kind: 'echo', color });
            }}
            className={cn(keyClass, 'min-h-14')}
            style={{
              borderColor: INK,
              backgroundColor: PAINT[color].fill,
              color: PAINT[color].text,
            }}
          >
            {t.colors[color]}
          </button>
        ))}
      </div>
      <span aria-hidden className="flex gap-1">
        {shown.map((_, i) => (
          <span
            key={i}
            className="size-2.5"
            style={{ backgroundColor: i < puzzle.entered ? SOLVED : LAMP_OFF }}
          />
        ))}
      </span>
    </div>
  );
}

function Scale({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'scale'>>) {
  const [stones, setStones] = useState<number[]>([]);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-sm font-semibold">
        {t.on.left}:
        {puzzle.left.map((sign) => (
          <span key={sign} className="p-1" style={{ color: BRASS }}>
            <span className="sr-only">{t.signs[sign]}</span>
            <SignIcon sign={sign} size={33} />
          </span>
        ))}
        <ActionButton
          className="ml-2 px-3"
          disabled={disabled || stones.length === 0}
          onClick={() => onAct({ kind: 'scale', stones })}
        >
          {t.on.weigh}
        </ActionButton>
      </div>
      <div className="grid w-full grid-cols-5 gap-1.5">
        {puzzle.stones.map((sign, i) => {
          const on = stones.includes(i);
          return (
            <button
              key={sign}
              type="button"
              disabled={disabled}
              aria-pressed={on}
              aria-label={t.signs[sign]}
              onClick={() => setStones(on ? stones.filter((s) => s !== i) : [...stones, i])}
              className={cn(keyClass, 'min-h-16')}
              style={on ? { ...parchmentKey, backgroundColor: BRASS } : parchmentKey}
            >
              <span className={cn('flex', on && '-translate-y-1')}>
                <SignIcon sign={sign} size={33} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Valves({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'valves'>>) {
  const [ways, setWays] = useState(() => puzzle.valves.map((valve) => valve.way));
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <div className="grid w-full grid-cols-4 gap-2">
        {puzzle.valves.map(({ color }, i) => (
          <button
            key={i}
            type="button"
            disabled={disabled}
            aria-label={t.on.valve(i + 1, t.colors[color], t.ways[WAYS[ways[i]!]!])}
            onClick={() => {
              playSound('place');
              setWays(ways.map((way, j) => (j === i ? (way + 1) % 4 : way)));
            }}
            className={cn(keyClass, 'min-h-18 flex-col gap-0.5 text-sm')}
            style={{
              borderColor: INK,
              backgroundColor: PAINT[color].fill,
              color: PAINT[color].text,
            }}
          >
            <ArrowIcon way={WAYS[ways[i]!]!} size={33} />
            {t.colors[color]}
          </button>
        ))}
      </div>
      <ActionButton disabled={disabled} onClick={() => onAct({ kind: 'valves', ways })}>
        {t.on.check}
      </ActionButton>
    </div>
  );
}

function Cipher({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'cipher'>>) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <div className="flex items-center gap-3">
        <span
          className="border-3 px-3 font-mono text-3xl leading-tight font-bold tracking-[0.2em]"
          style={{ borderColor: INK, backgroundColor: LCD, color: LCD_TEXT }}
        >
          {puzzle.code}
        </span>
        <span className="sr-only">{t.on.lampColor('')}</span>
        <Paint color={puzzle.lamp} t={t} />
      </div>
      <div className="grid w-full grid-cols-2 gap-1.5">
        {puzzle.options.map((option, i) => (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() => onAct({ kind: 'cipher', option: i })}
            className={cn(keyClass, 'font-mono text-xl tracking-[0.15em]')}
            style={parchmentKey}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function Sum({ puzzle, t, disabled, onAct }: FaceProps<PuzzleOf<'sum'>>) {
  const [value, setValue] = useState('');
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-1">
        {(['circle', 'triangle', 'square'] as const).map((shape) => (
          <span key={shape} className="relative flex size-8 items-end justify-center pb-0.5">
            <span className="absolute inset-0" style={{ color: BRASS }}>
              <ShapeIcon shape={shape} size={32} />
            </span>
            <span className="sr-only">{t.shapes[shape]}</span>
            <span className="relative text-lg leading-none font-bold" style={{ color: INK }}>
              {puzzle.values[shape]}
            </span>
          </span>
        ))}
        <output
          className="w-11 border-3 text-center font-mono text-2xl leading-snug font-bold"
          style={{ borderColor: INK, backgroundColor: LCD, color: LCD_TEXT }}
        >
          {value || '?'}
        </output>
        <ActionButton
          className="px-2"
          disabled={disabled || value === ''}
          onClick={() => {
            setValue('');
            onAct({ kind: 'sum', value: Number(value) });
          }}
        >
          {t.on.check}
        </ActionButton>
      </div>
      <div className="grid w-full grid-cols-6 gap-1">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled || value.length > 1}
            onClick={() => setValue(value === '0' ? digit : value + digit)}
            className={cn(keyClass, 'min-w-0 text-lg')}
            style={parchmentKey}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || value === ''}
          onClick={() => setValue('')}
          className={cn(keyClass, 'col-span-2 min-w-0 text-sm')}
          style={parchmentKey}
        >
          {t.on.clear}
        </button>
      </div>
    </div>
  );
}
