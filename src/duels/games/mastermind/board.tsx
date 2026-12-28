'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { NextButton } from '../../kit/next-button';
import { ActionButton } from '../../kit/ui';
import { BOARD } from './colors';
import {
  type CodeMove,
  type CodeView,
  compareCodes,
  MAX_TRIES,
  randomCode,
  type Try,
} from './engine';
import { Gem, Peg } from './gems';
import type { Locale } from '../../types';
import { boardTexts } from './i18n';
import styles from './board.module.css';

type Slots = readonly (number | null)[];
type Texts = (typeof boardTexts)[Locale];

const controlsClass =
  'flex w-full max-w-lg flex-col gap-2 duel-wide:w-[min(17rem,34vw)] lg:duel-wide:w-80';
const focusClass = 'focus-visible:outline-3 focus-visible:outline-white';

export default function Board(props: BoardProps<CodeView, CodeMove>) {
  const { view, isActive } = props;
  if (view.phase === 'set' && (isActive || props.pending)) {
    return <SetCode key={view.finished.length} {...props} />;
  }
  return <Cracking key={view.finished.length} {...props} />;
}

function useSlots(length: number, repeats: boolean) {
  const empty: Slots = Array.from({ length }, () => null);
  const [slots, setSlots] = useState<Slots>(empty);
  const full = slots.every((slot) => slot !== null);
  return {
    slots,
    code: full ? slots.filter((slot) => slot !== null) : null,
    isUsed: (gem: number) => full || (!repeats && slots.includes(gem)),
    add: (gem: number) => {
      const at = slots.indexOf(null);
      if (at < 0 || (!repeats && slots.includes(gem))) return;
      playSound('place');
      setSlots(slots.map((slot, i) => (i === at ? gem : slot)));
    },
    clear: (at: number) => setSlots(slots.map((slot, i) => (i === at ? null : slot))),
    fill: (code: Slots) => setSlots(code),
    reset: () => setSlots(empty),
  };
}

function SetCode({ view, isActive, locale, onMove }: BoardProps<CodeView, CodeMove>) {
  const t = boardTexts[locale];
  const input = useSlots(view.length, view.repeats);
  const submit = () => {
    if (!input.code || !isActive) return;
    playSound('good');
    onMove({ type: 'set', code: input.code });
  };
  return (
    <BoardLayout
      controls={
        <div className={controlsClass}>
          <PaletteRow
            colors={view.colors}
            t={t}
            isBlocked={(gem) => !isActive || input.isUsed(gem)}
            onPick={input.add}
          />
          <div className="grid grid-cols-2 gap-2">
            <ActionButton variant="plain" onClick={() => input.fill(randomCode(view, Math.random))}>
              {t.random}
            </ActionButton>
            <ActionButton disabled={!input.code || !isActive} onClick={submit}>
              {t.done}
            </ActionButton>
          </div>
        </div>
      }
    >
      <div className="m-auto flex w-full max-w-md flex-col items-center gap-4 text-center">
        <h2 className="text-xl leading-tight font-bold">{t.yourCode}</h2>
        <div
          className="w-full max-w-80 p-3"
          style={{
            backgroundColor: BOARD.wood,
            boxShadow: `inset 0 3px 0 ${BOARD.woodLight}, inset 0 -4px 0 ${BOARD.woodDark}, 0 0 0 2px ${BOARD.outline}`,
          }}
        >
          <SlotButtons slots={input.slots} t={t} label={t.yourCode} onClear={input.clear} />
        </div>
        <p className="text-base leading-snug text-balance">{t.setHint(view.repeats)}</p>
      </div>
    </BoardLayout>
  );
}

function PaletteRow({
  colors,
  t,
  isBlocked,
  onPick,
}: {
  colors: number;
  t: Texts;
  isBlocked: (gem: number) => boolean;
  onPick: (gem: number) => void;
}) {
  return (
    <div
      role="group"
      aria-label={t.palette}
      className={cn(
        'grid gap-0.5',
        colors === 6 ? 'grid-cols-6 duel-wide:grid-cols-3' : 'grid-cols-8 duel-wide:grid-cols-4',
      )}
    >
      {Array.from({ length: colors }, (_, gem) => (
        <button
          key={gem}
          type="button"
          aria-label={t.gems[gem]}
          aria-disabled={isBlocked(gem)}
          onClick={() => !isBlocked(gem) && onPick(gem)}
          className={cn(
            'flex min-h-12 touch-manipulation items-center justify-center p-1 transition-opacity active:translate-y-0.5 motion-reduce:transition-none motion-reduce:active:translate-y-0',
            focusClass,
            isBlocked(gem) && 'opacity-35',
          )}
        >
          <Gem index={gem} className="w-full max-w-11 lg:max-w-14" />
        </button>
      ))}
    </div>
  );
}

function SlotButtons({
  slots,
  t,
  label,
  onClear,
}: {
  slots: Slots;
  t: Texts;
  label: string;
  onClear: (at: number) => void;
}) {
  const next = slots.indexOf(null);
  return (
    <div role="group" aria-label={label} className="flex">
      {slots.map((gem, at) => (
        <button
          key={at}
          type="button"
          aria-label={t.slot(at + 1, gem === null ? t.empty : (t.gems[gem] ?? ''))}
          aria-disabled={gem === null}
          onClick={() => gem !== null && onClear(at)}
          className={cn('aspect-square min-w-0 flex-1 touch-manipulation', focusClass)}
        >
          <Hole gem={gem} marked={at === next} />
        </button>
      ))}
    </div>
  );
}

function Hole({ gem, marked = false }: { gem: number | null; marked?: boolean }) {
  return (
    <span className="flex size-full items-center justify-center p-[6%]">
      {gem === null ? (
        <span
          className="block size-[62%]"
          style={{
            backgroundColor: BOARD.hole,
            boxShadow: `0 0 0 2px ${marked ? BOARD.text : BOARD.holeEdge}`,
          }}
        />
      ) : (
        <Gem index={gem} className="size-full" />
      )}
    </span>
  );
}

function Pegs({ length, answer }: { length: number; answer: Try | null }) {
  return (
    <span className="grid h-full shrink-0 grid-flow-col grid-rows-2 content-center">
      {Array.from({ length }, (_, i) => {
        const kind = !answer
          ? 'none'
          : i < answer.exact
            ? 'exact'
            : i < answer.exact + answer.partial
              ? 'partial'
              : 'none';
        return <Peg key={i} kind={kind} className="h-full max-h-[1.6em] min-h-0 w-auto" />;
      })}
    </span>
  );
}

function Cracking({ view, isActive, locale, onMove }: BoardProps<CodeView, CodeMove>) {
  const t = boardTexts[locale];
  const input = useSlots(view.length, view.repeats);
  const guessing = view.phase === 'guess' && isActive;
  const { code } = input;
  const units = 0.7 + view.length + Math.ceil(view.length / 2) * 0.5 + 0.2;

  const submit = () => {
    if (!code || !guessing) return;
    playSound('flip');
    onMove({ type: 'guess', code });
    // A refused repetition keeps its stones, so one of them can be changed.
    if (!view.tries.some((old) => old.code.join() === code.join())) input.reset();
  };

  return (
    <BoardLayout
      controls={
        guessing ? (
          <div className={controlsClass}>
            <PaletteRow colors={view.colors} t={t} isBlocked={input.isUsed} onPick={input.add} />
            <ActionButton disabled={!code} onClick={submit}>
              {t.check}
            </ActionButton>
          </div>
        ) : view.phase === 'roundOver' && isActive ? (
          <div className={controlsClass}>
            <NextButton onClick={() => onMove({ type: 'next' })}>{t.next}</NextButton>
          </div>
        ) : null
      }
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
        {view.code ? (
          <div className="flex items-center justify-center gap-3">
            <span className="text-base font-semibold">{t.code}</span>
            <span
              role="img"
              aria-label={view.code.map((gem) => t.gems[gem]).join(', ')}
              className="flex gap-1"
            >
              {view.code.map((gem, i) => (
                <Gem key={i} index={gem} className="size-9" />
              ))}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-x-4 text-sm leading-6">
            <span className="flex items-center gap-1">
              <Peg kind="exact" className="size-4" />
              {t.legendExact}
            </span>
            <span className="flex items-center gap-1">
              <Peg kind="partial" className="size-4" />
              {t.legendPartial}
            </span>
          </div>
        )}
        <BoardFrame ratio={units / MAX_TRIES} maxWidth={560}>
          <ol
            aria-label={t.tries}
            className="flex size-full flex-col"
            style={{
              fontSize: `${45 / units}cqw`,
              backgroundColor: BOARD.wood,
              boxShadow: `0 0 0 2px ${BOARD.outline}, 0 0 0 4px ${BOARD.woodLight}, 0 0 0 6px ${BOARD.outline}`,
            }}
          >
            {Array.from({ length: MAX_TRIES }, (_, i) => {
              const old = view.tries[i];
              const current = guessing && i === view.tries.length;
              return (
                <li
                  key={i}
                  aria-hidden={!old && !current}
                  className={cn(
                    'flex min-h-0 flex-1 items-center',
                    i === view.tries.length - 1 && styles.fresh,
                  )}
                  style={{
                    backgroundColor: current ? BOARD.rowNow : BOARD.row,
                    borderBottom: i < MAX_TRIES - 1 ? `2px solid ${BOARD.woodDark}` : undefined,
                    color: BOARD.text,
                  }}
                >
                  <span
                    aria-hidden
                    className="w-[1.55em] shrink-0 text-center leading-none font-bold tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    {current ? (
                      <SlotButtons
                        slots={input.slots}
                        t={t}
                        label={t.current}
                        onClear={input.clear}
                      />
                    ) : (
                      <div
                        role={old ? 'img' : undefined}
                        aria-label={
                          old &&
                          t.row(
                            i + 1,
                            old.code.map((gem) => t.gems[gem]).join(', '),
                            old.exact,
                            old.partial,
                          )
                        }
                        className="flex"
                      >
                        {Array.from({ length: view.length }, (__, at) => (
                          <span key={at} className="aspect-square min-w-0 flex-1">
                            <Hole gem={old?.code[at] ?? null} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Pegs length={view.length} answer={old ?? null} />
                  <span className="w-[0.4em] shrink-0" />
                </li>
              );
            })}
          </ol>
        </BoardFrame>
      </div>
    </BoardLayout>
  );
}

export function Illustration() {
  const rows = [
    [0, 1, 2, 3],
    [0, 4, 1, 5],
    [0, 4, 3, 1],
  ].map((code): Try => ({ code, ...compareCodes(code, [0, 4, 3, 1]) }));
  return (
    <div aria-hidden className="w-full [container-type:inline-size]">
      <div
        className="flex flex-col"
        style={{ backgroundColor: BOARD.row, boxShadow: `0 0 0 3px ${BOARD.outline}` }}
      >
        {rows.map((row) => (
          <div
            key={row.code.join()}
            className="flex items-center gap-[2cqw] px-[3cqw] py-[2cqw]"
            style={{ borderBottom: `2px solid ${BOARD.woodDark}` }}
          >
            <div className="flex min-w-0 flex-1">
              {row.code.map((gem) => (
                <span key={gem} className="aspect-square min-w-0 flex-1">
                  <Hole gem={gem} />
                </span>
              ))}
            </div>
            <span className="grid w-[20cqw] shrink-0 grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <Peg
                  key={i}
                  kind={i < row.exact ? 'exact' : i < row.exact + row.partial ? 'partial' : 'none'}
                />
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
