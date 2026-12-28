'use client';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import { Countdown } from '../../kit/countdown';
import type { BoardProps } from '../../kit/define';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton, textFieldClass } from '../../kit/ui';
import {
  Centered,
  Paper,
  PaperButton,
  Pixels,
  riseClass,
  toneClass,
  Verdict,
  WoodSign,
} from '../../kit/paper/paper';
import { addSeen, avoidList } from '../../kit/seen';
import { useReview } from '../../kit/use-review';
import { useTapGuard } from '../../kit/use-tap-guard';
import { INKS, OUTLINE } from './colors';
import { MAX_GUESS, type Drawn, type SketchMove, type SketchView } from './engine';
import { boardTexts } from './i18n';
import { Sheet, type SheetHandle, THICKNESS } from './sheet';
import { difference, ERASER, isFull, type Stroke, withoutLast } from './strokes';
import { wordIn } from './words';

type Props = BoardProps<SketchView, SketchMove>;

const SEEN = 'montagsmaler';
/** Online the drawing travels in pieces, this often. */
const SEND_MS = 700;

export default function Board(props: Props) {
  const { view, seat, mode, onMove } = props;
  const last = view.history.length - 1;
  const review = useReview({
    mode,
    solution: last >= 0 ? last : null,
    showing: view.phase === 'reveal',
    busy: view.phase === 'draw' || view.phase === 'over',
    onNext: (round) => onMove({ type: 'next', round, avoid: avoidList(SEEN) }),
  });

  if (review.open) {
    return <Solution key={last} {...props} drawn={view.history[last]!} onClose={review.close} />;
  }
  if (view.phase === 'over') return <Overview {...props} />;
  if (view.phase === 'word') {
    return view.choices ? <Choose key={view.round} {...props} /> : <Waiting {...props} />;
  }
  if (seat === view.drawer) return <Draw key={view.round} {...props} />;
  return <Guess key={view.round} {...props} />;
}

const hitsOf = (view: SketchView) => view.history.filter((drawn) => drawn.guessed).length;

function Progress({ view, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <p className="shrink-0 text-center text-base leading-tight">
      <span className="font-bold">{t.round(view.round + 1, view.rounds)}</span>{' '}
      <span className="whitespace-nowrap">({t.hits(hitsOf(view), view.needed)})</span>
    </p>
  );
}

function Choose(props: Props) {
  const { view, isActive, pending, locale, mode, onMove } = props;
  const t = boardTexts[locale];
  const ready = useTapGuard();
  const [picked, setPicked] = useState<number | null>(null);
  const word = view.choices?.find((id) => id === picked) ?? null;
  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-2xl flex-col gap-2 duel-wide:w-44">
          <ActionButton
            variant="plain"
            disabled={!isActive || pending}
            onClick={() => {
              playSound('flip');
              addSeen(SEEN, view.choices ?? []);
              onMove({ type: 'swap', round: view.round, avoid: avoidList(SEEN) });
            }}
          >
            {t.swap}
          </ActionButton>
          <ActionButton
            disabled={!isActive || pending || word === null}
            onClick={() => {
              if (word === null) return;
              playSound('place');
              addSeen(SEEN, [word]);
              onMove({ type: 'start', round: view.round, word });
            }}
          >
            {word === null ? t.pickFirst : t.start}
          </ActionButton>
        </div>
      }
    >
      <Centered>
        <Progress {...props} />
        <WoodSign className="shrink-0 text-center text-xl leading-snug font-bold duel-wide:py-2">
          {t.chooseTitle}
        </WoodSign>
        <div className={cn('flex min-h-0 flex-col gap-2 overflow-y-auto p-1', riseClass)}>
          {(view.choices ?? []).map((id) => (
            <PaperButton
              key={id}
              aria-pressed={picked === id}
              tone={picked === id ? 'right' : 'plain'}
              className="flex min-h-14 shrink-0 items-center justify-between gap-3 text-xl duel-wide:min-h-12"
              onClick={() => {
                if (!ready) return;
                playSound('place');
                setPicked(id);
              }}
            >
              <span className="min-w-0 wrap-break-word">{wordIn(id, locale)}</span>
              {picked === id && <Verdict right />}
            </PaperButton>
          ))}
        </div>
        {mode === 'local' && (
          <p className="shrink-0 text-center text-base leading-snug text-balance">{t.remember}</p>
        )}
      </Centered>
    </BoardLayout>
  );
}

function Waiting(props: Props) {
  const { view, names, locale } = props;
  return (
    <Centered>
      <Progress {...props} />
      <Paper className="text-center text-lg leading-snug font-semibold text-balance">
        {boardTexts[locale].waitWord(names[view.drawer])}
      </Paper>
    </Centered>
  );
}

const UNDO = [
  '...#.....',
  '..##.....',
  '.######..',
  '..##...#.',
  '...#...#.',
  '.......#.',
  '..#####..',
];
const BIN = ['..###..', '#######', '.......', '.#####.', '.#.#.#.', '.#.#.#.', '.#####.'];
const RUBBER = ['...####', '..#oooo', '.#oooo#', '#ppoo#.', '#pp##..', '####...'];

function Draw(props: Props) {
  const { view, isActive, pending, names, seat, locale, mode, clock, onMove } = props;
  const t = boardTexts[locale];
  const sheet = useRef<SheetHandle>(null);
  const [strokes, setStrokes] = useState<Stroke[]>(view.strokes);
  /** What "clear" took away, so that undo can bring it back. */
  const [cleared, setCleared] = useState<Stroke[] | null>(null);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(1);
  const [visible, setVisible] = useState(false);
  const full = isFull(strokes);

  const send = (mine: readonly Stroke[]) => {
    const missing = difference(view.strokes, mine);
    if (missing) onMove({ type: 'paint', round: view.round, ...missing });
  };
  const sendLater = useEffectEvent(() => {
    if (isActive && !pending) send((mode === 'online' && sheet.current?.current()) || strokes);
  });
  useEffect(() => {
    const timer = setInterval(() => sendLater(), mode === 'online' ? SEND_MS : 200);
    return () => clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), 2500);
    return () => clearTimeout(timer);
  }, [visible]);

  const word = view.word === null ? '' : wordIn(view.word, locale);
  const guess = view.guesses.at(-1);
  const cell =
    'flex min-h-11 w-full touch-manipulation items-center justify-center focus-visible:outline-4 focus-visible:outline-offset-1 focus-visible:outline-white disabled:opacity-50';

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-60">
          <div
            role="group"
            aria-label={t.tools}
            className="grid grid-cols-6 gap-1.5 duel-wide:grid-cols-4"
          >
            {INKS.map((ink, i) => (
              <button
                key={ink}
                type="button"
                aria-label={t.inks[i]}
                aria-pressed={color === i}
                className={cn(toneClass('plain'), cell)}
                style={{
                  backgroundColor: i === ERASER ? undefined : ink,
                  boxShadow:
                    color === i
                      ? `inset 0 0 0 3px ${OUTLINE}, 0 0 0 3px #fff`
                      : '0 0 0 1px #a89bb0',
                }}
                onClick={() => setColor(i)}
              >
                {i === ERASER && (
                  <Pixels
                    rows={RUBBER}
                    colors={{ '#': OUTLINE, o: '#d98a8a', p: '#fff8e0' }}
                    className="h-6 w-7"
                  />
                )}
              </button>
            ))}
            {THICKNESS.map((thickness, i) => (
              <button
                key={thickness}
                type="button"
                aria-label={t.sizes[i]}
                aria-pressed={size === i}
                className={cn(toneClass('plain'), cell)}
                style={{
                  boxShadow:
                    size === i ? `inset 0 0 0 3px ${OUTLINE}, 0 0 0 3px #fff` : '0 0 0 1px #a89bb0',
                }}
                onClick={() => setSize(i)}
              >
                <span
                  aria-hidden
                  className="block w-7"
                  style={{ height: 3 + i * 5, backgroundColor: OUTLINE }}
                />
              </button>
            ))}
            <button
              type="button"
              aria-label={t.undo}
              disabled={strokes.length === 0 && !cleared}
              className={cn(toneClass('plain'), cell)}
              onClick={() => {
                playSound('flip');
                if (strokes.length === 0 && cleared) setStrokes(cleared);
                else setStrokes(withoutLast(strokes));
                setCleared(null);
              }}
            >
              <Pixels rows={UNDO} colors={{ '#': OUTLINE }} className="h-6 w-8" />
            </button>
            <button
              type="button"
              aria-label={t.clear}
              disabled={strokes.length === 0}
              className={cn(toneClass('plain'), cell)}
              onClick={() => {
                playSound('flip');
                setCleared(strokes);
                setStrokes([]);
              }}
            >
              <Pixels rows={BIN} colors={{ '#': OUTLINE }} className="size-6" />
            </button>
          </div>
          {mode === 'local' ? (
            <div className="flex items-center gap-2">
              <ActionButton
                variant="plain"
                className="min-w-0 flex-1 px-1 wrap-anywhere"
                aria-live="polite"
                onClick={() => setVisible(!visible)}
              >
                {visible ? word : t.showWord}
              </ActionButton>
              <ActionButton
                className="min-w-0 flex-1 px-1"
                onClick={() => {
                  send(strokes);
                  onMove({ type: 'guessed', round: view.round });
                }}
              >
                {t.guessed}
              </ActionButton>
            </div>
          ) : (
            <div className="flex min-h-12 items-center gap-2">
              <p
                aria-live="polite"
                className="min-w-0 flex-1 text-base leading-tight wrap-anywhere"
              >
                {guess ? (
                  <>
                    {names[seat === 0 ? 1 : 0]}: <strong className="font-bold">{guess}</strong>
                  </>
                ) : (
                  t.noGuess
                )}
              </p>
              {guess && (
                <ActionButton
                  variant="plain"
                  className="shrink-0 px-3"
                  disabled={pending}
                  onClick={() => onMove({ type: 'guessed', round: view.round })}
                >
                  {t.counts}
                </ActionButton>
              )}
            </div>
          )}
        </div>
      }
    >
      <div className="flex min-h-0 w-full flex-col gap-1">
        <div className="flex min-h-8 shrink-0 items-center justify-between gap-3 px-1">
          <p className="min-w-0 text-lg leading-tight font-bold wrap-anywhere">
            {full ? t.sheetFull : mode === 'online' ? word : t.round(view.round + 1, view.rounds)}
          </p>
          <Countdown deadline={view.deadline} clock={clock} />
        </div>
        <BoardFrame ratio={4 / 3}>
          <Sheet
            ref={sheet}
            strokes={strokes}
            label={t.sheetYours}
            pen={{
              color,
              size,
              full,
              onStroke: (pieces) => {
                setCleared(null);
                setStrokes([...strokes, ...pieces]);
              },
            }}
          />
        </BoardFrame>
      </div>
    </BoardLayout>
  );
}

function Guess(props: Props) {
  const { view, isActive, names, locale, clock, onMove } = props;
  const t = boardTexts[locale];
  const id = useId();
  const [text, setText] = useState('');
  const wrong = view.guesses.at(-1);

  return (
    <BoardLayout
      controls={
        <form
          className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-56"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isActive || text.trim() === '') return;
            onMove({ type: 'guess', round: view.round, text });
            setText('');
          }}
        >
          <p aria-live="polite" className="min-h-6 text-base leading-tight wrap-anywhere">
            {wrong ? t.wrong(wrong) : ''}
          </p>
          <div className="flex gap-2 duel-wide:flex-col">
            <label htmlFor={id} className="sr-only">
              {t.guessLabel}
            </label>
            <input
              id={id}
              value={text}
              maxLength={MAX_GUESS}
              placeholder={t.guessLabel}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              onChange={(event) => setText(event.target.value)}
              className={cn(textFieldClass, 'min-w-0 flex-1 duel-wide:flex-none')}
            />
            <ActionButton type="submit" className="shrink-0 px-4" disabled={text.trim() === ''}>
              {t.send}
            </ActionButton>
          </div>
        </form>
      }
    >
      <div className="flex min-h-0 w-full flex-col gap-1">
        <div className="flex min-h-8 shrink-0 items-center justify-between gap-3 px-1">
          <p className="min-w-0 text-lg leading-tight font-bold">
            {t.round(view.round + 1, view.rounds)}
          </p>
          <Countdown deadline={view.deadline} clock={clock} />
        </div>
        <BoardFrame ratio={4 / 3}>
          <Sheet strokes={view.strokes} label={t.sheetOf(names[view.drawer])} />
        </BoardFrame>
      </div>
    </BoardLayout>
  );
}

function Solution(props: Props & { drawn: Drawn; onClose: () => void }) {
  const { view, names, locale, pending, drawn, onClose } = props;
  const t = boardTexts[locale];
  useEffect(() => playSound(drawn.guessed ? 'good' : 'bad'), [drawn.guessed]);
  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-xl duel-wide:w-44"
          disabled={pending}
          onClick={onClose}
        >
          {view.history.length >= view.rounds ? t.finish : t.next}
        </ActionButton>
      }
    >
      <div className="flex min-h-0 w-full flex-col justify-center gap-2">
        <WoodSign
          aria-live="polite"
          className="mx-auto w-full max-w-xl shrink-0 text-center leading-snug duel-wide:py-1.5"
        >
          <p className="flex items-center justify-center gap-2 text-base">
            <Verdict right={drawn.guessed} />
            {drawn.guessed ? t.solved : t.timeUp}. {t.wordWas}
          </p>
          <p className="text-2xl font-bold wrap-break-word">{wordIn(drawn.word, locale)}</p>
        </WoodSign>
        <BoardFrame ratio={4 / 3}>
          <Sheet strokes={view.strokes} label={t.sheetOf(names[drawn.drawer])} />
        </BoardFrame>
        <p className="shrink-0 text-center text-base">{t.hits(hitsOf(view), view.needed)}</p>
      </div>
    </BoardLayout>
  );
}

function Overview({ view, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="min-h-0 overflow-y-auto" tabIndex={0} role="region" aria-label={t.overview}>
        <ul className="flex flex-col gap-2">
          {view.history.map((drawn, i) => (
            <li key={i} className="flex items-center gap-3 text-base leading-snug">
              <SeatMark seat={drawn.drawer} size={16} fill={SEAT_DARK[drawn.drawer]} />
              <span className="sr-only">{t.sheetOf(names[drawn.drawer])}</span>
              <strong className="min-w-0 flex-1 font-bold wrap-break-word">
                {wordIn(drawn.word, locale)}
              </strong>
              <span>{drawn.guessed ? t.solvedShort : t.notSolved}</span>
              <Verdict right={drawn.guessed} />
            </li>
          ))}
        </ul>
      </Paper>
    </Centered>
  );
}
