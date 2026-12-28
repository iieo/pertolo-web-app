'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Lightbulb, PencilLine, Undo2 } from 'lucide-react';

import { titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { PlayProps } from '../../kit/define';
import { playSound } from '../../kit/settings';
import { gameTexts } from './i18n';
import { PuzzleLayout } from './parts';
import type { Done } from './play';
import { MAX_STEPS, type Progress, type SudokuRun } from './save';
import { candidatesOf, nextPlacement, parseDigits, PEERS, reasonOf } from './sudoku';

type Props = Omit<PlayProps<Progress, SudokuRun>, 'finish' | 'setRun' | 'registerSnapshot'> & {
  setRun: (next: SudokuRun) => void;
  done: Done;
};
type Change = [cell: number, digit: number, notes: number];

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

export function SudokuPlay({ locale, run, setRun, progress, setProgress, paused, done }: Props) {
  const t = gameTexts[locale];
  const digits = useMemo(() => parseDigits(run.digits), [run.digits]);
  const [cell, setCell] = useState(() => {
    const free = run.givens.indexOf('0', 36);
    return free < 0 ? 40 : free;
  });
  const [noting, setNoting] = useState(false);
  const [hint, setHint] = useState<{ cell: number; digit: number; text: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const cells = useRef(new Map<number, HTMLButtonElement>());

  const left = digits.filter((digit) => !digit).length;
  const isWrong = (at: number) => digits[at]! > 0 && digits[at] !== Number(run.solution[at]);
  const mistakes = digits.filter((_, at) => isWrong(at)).length;
  const over = left === 0 && mistakes === 0;
  const isFixed = (at: number) => run.givens[at] !== '0';

  const change = (next: SudokuRun, touched: readonly number[]) => {
    const step = touched.map((at): Change => [at, digits[at]!, run.notes[at]!]);
    setHint(null);
    setMessage(null);
    setRun({ ...next, steps: [...run.steps, step].slice(-MAX_STEPS) });
  };

  const place = (at: number, digit: number, extra: Partial<SudokuRun> = {}) => {
    const bit = 1 << (digit - 1);
    const peers = PEERS[at]!.filter((peer) => run.notes[peer]! & bit);
    const notes = run.notes.map((mask, i) =>
      i === at ? 0 : peers.includes(i) ? mask & ~bit : mask,
    );
    const next = {
      ...run,
      ...extra,
      notes,
      digits: run.digits.slice(0, at) + digit + run.digits.slice(at + 1),
    };
    change(next, [at, ...peers]);
    if (next.digits === run.solution) {
      done({
        run: next,
        mark: String(next.hints),
        title: t.sudokuWon,
        text: t.finished(next.hints),
      });
      return;
    }
    const full = !next.digits.includes('0');
    const bad = progress.check && String(digit) !== run.solution[at];
    playSound(bad || full ? 'bad' : 'flip');
    if (full) {
      setMessage(t.fullWrong([...next.digits].filter((d, i) => d !== run.solution[i]).length));
    }
  };

  const enter = (digit: number) => {
    if (over || paused || isFixed(cell)) return;
    if (noting) {
      if (digits[cell]) return;
      change(
        {
          ...run,
          notes: run.notes.map((mask, i) => (i === cell ? mask ^ (1 << (digit - 1)) : mask)),
        },
        [cell],
      );
      return playSound('flip');
    }
    if (digits[cell] === digit) return clear();
    place(cell, digit);
  };
  const clear = () => {
    if (over || paused || isFixed(cell) || (!digits[cell] && !run.notes[cell])) return;
    change(
      {
        ...run,
        digits: `${run.digits.slice(0, cell)}0${run.digits.slice(cell + 1)}`,
        notes: run.notes.map((mask, i) => (i === cell ? 0 : mask)),
      },
      [cell],
    );
    playSound('flip');
  };
  const undo = () => {
    const step = run.steps.at(-1);
    if (!step || over || paused) return;
    const back = [...digits];
    const notes = [...run.notes];
    for (const [at, digit, mask] of step) [back[at], notes[at]] = [digit, mask];
    setHint(null);
    setMessage(null);
    setCell(step[0]![0]);
    setRun({ ...run, digits: back.join(''), notes, steps: run.steps.slice(0, -1) });
    playSound('flip');
  };
  const showHint = () => {
    if (over || paused) return;
    if (hint?.digit) return place(hint.cell, hint.digit);
    const hints = Math.min(999, run.hints + 1);
    const wrong = digits.findIndex((_, at) => isWrong(at));
    if (wrong >= 0) {
      if (hint?.cell === wrong) return;
      setCell(wrong);
      setHint({ cell: wrong, digit: 0, text: t.hintWrong });
      return setRun({ ...run, hints });
    }
    const next = nextPlacement(digits, candidatesOf(digits));
    if (!next) return;
    setCell(next.cell);
    setHint({
      cell: next.cell,
      digit: next.digit,
      text: [t.hintVia[next.via], t.hintPlace[reasonOf(digits, next)](next.digit), t.hintAgain]
        .filter(Boolean)
        .join(' '),
    });
    setRun({ ...run, hints });
  };

  const actions = useRef({ enter, clear, undo });
  useEffect(() => {
    actions.current = { enter, clear, undo };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') actions.current.undo();
      else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (/^[1-9]$/.test(e.key)) actions.current.enter(Number(e.key));
      else if (['Backspace', 'Delete', '0'].includes(e.key)) actions.current.clear();
      else if (e.key === 'n') setNoting((on) => !on);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const walk = (e: React.KeyboardEvent, at: number) => {
    const arrow = ARROWS[e.key];
    if (!arrow || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const row = Math.floor(at / 9) + arrow[0];
    const col = (at % 9) + arrow[1];
    if (row < 0 || col < 0 || row > 8 || col > 8) return;
    cells.current.get(row * 9 + col)?.focus();
  };

  const nameOf = (at: number) => t.cellName(Math.floor(at / 9) + 1, (at % 9) + 1);
  const chosen = digits[cell]!;
  const label = (at: number) => {
    const notes = noteDigits(run.notes[at]!);
    return [
      nameOf(at),
      digits[at] || (notes.length ? t.noteList(notes.join(' ')) : t.empty),
      isFixed(at) && t.fixed,
      progress.check && isWrong(at) && t.wrong,
    ]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <PuzzleLayout
      title={`${t.sudoku}, ${t.levels[run.level]!.toLocaleLowerCase(locale)}`}
      aside={
        <button
          type="button"
          role="switch"
          aria-checked={progress.check}
          onClick={() => setProgress((old) => ({ ...old, check: !old.check }))}
          className="-my-2 flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold focus-visible:outline-3 focus-visible:outline-(--px-moon)"
        >
          {t.checkLabel}
          <span
            aria-hidden
            className={cn(
              'flex h-5 w-9 border-2 border-(--px-on-wood) p-0.5',
              progress.check ? 'justify-end bg-(--px-leaf)' : 'bg-(--px-wood-dark)',
            )}
          >
            <span className="size-3 bg-(--px-on-wood)" />
          </span>
        </button>
      }
      message={
        <p role="status" className="line-clamp-5">
          {message ??
            (hint && (
              <>
                <span className="sr-only">{nameOf(hint.cell)}: </span>
                {hint.text}
              </>
            )) ??
            (noting
              ? t.notesHelp
              : run.steps.length === 0
                ? t.sudokuHow
                : left > 0
                  ? t.leftOver(left)
                  : '')}
        </p>
      }
      controls={
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-9 gap-1 duel-wide:grid-cols-5 duel-wide:gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
              const missing = 9 - digits.filter((d) => d === digit).length;
              return (
                <button
                  key={digit}
                  type="button"
                  onClick={() => enter(digit)}
                  aria-label={missing > 0 ? t.digitLeft(digit, missing) : t.digitDone(digit)}
                  className={cn(
                    titleClass,
                    'flex h-13 cursor-pointer items-center justify-center border-3 border-(--px-wood-dark) bg-(--px-parchment) text-3xl leading-none text-(--px-ink) focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon) active:translate-y-0.5 duel-wide:h-12',
                    noting && 'bg-(--px-honey)',
                    missing <= 0 && 'bg-(--px-wood) text-(--px-on-wood-soft)',
                  )}
                >
                  {digit}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-1.5 duel-wide:grid-cols-2">
            <Tool
              onClick={undo}
              disabled={run.steps.length === 0}
              icon={<Undo2 size={20} aria-hidden />}
            >
              {t.undo}
            </Tool>
            <Tool
              onClick={clear}
              disabled={isFixed(cell) || (!digits[cell] && !run.notes[cell])}
              icon={<Eraser size={20} aria-hidden />}
            >
              {t.erase}
            </Tool>
            <Tool
              onClick={() => setNoting(!noting)}
              pressed={noting}
              icon={<PencilLine size={20} aria-hidden />}
            >
              {t.notes}
            </Tool>
            <Tool onClick={showHint} icon={<Lightbulb size={20} aria-hidden />}>
              {t.hint}
            </Tool>
          </div>
        </div>
      }
    >
      <div className="absolute inset-0 grid place-items-center">
        <div
          role="group"
          aria-label={t.board}
          className="grid aspect-square max-w-152 grid-cols-9 border-3 border-(--px-ink) bg-(--px-ink) shadow-[0_6px_0_rgb(0_0_0/0.35)]"
          style={{ width: 'min(100cqw, 100cqh)' }}
        >
          {digits.map((digit, at) => {
            const row = Math.floor(at / 9);
            const col = at % 9;
            const wrong = progress.check && isWrong(at);
            const selected = at === cell;
            return (
              <button
                key={at}
                ref={(element) => {
                  if (element) cells.current.set(at, element);
                  else cells.current.delete(at);
                }}
                type="button"
                data-game-focus={selected ? '' : undefined}
                tabIndex={selected ? 0 : -1}
                aria-label={label(at)}
                aria-current={selected || undefined}
                onFocus={() => setCell(at)}
                onClick={() => setCell(at)}
                onKeyDown={(e) => walk(e, at)}
                className={cn(
                  'relative flex min-w-0 cursor-pointer items-center justify-center border-t border-l border-[#b99b6b] text-[clamp(1.25rem,7cqmin,2.4rem)] leading-none focus-visible:z-10',
                  col % 3 === 0 && 'border-l-3 border-l-(--px-ink)',
                  row % 3 === 0 && 'border-t-3 border-t-(--px-ink)',
                  col === 0 && 'border-l-0',
                  row === 0 && 'border-t-0',
                  isFixed(at) ? 'font-bold text-(--px-ink)' : 'font-bold text-[#1f4f86]',
                  selected
                    ? 'bg-(--px-honey) focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-(--px-ink)'
                    : chosen > 0 && digit === chosen
                      ? 'bg-[#e3bd74]'
                      : PEERS[cell]!.includes(at)
                        ? 'bg-[#f0d9a8]'
                        : 'bg-(--px-parchment-light)',
                  hint?.cell === at && 'ring-4 ring-(--px-leaf) ring-inset',
                  wrong && 'text-[#8f1f38] line-through decoration-3',
                )}
              >
                {digit > 0
                  ? digit
                  : run.notes[at]! > 0 && (
                      <span
                        aria-hidden
                        className="grid size-full grid-cols-3 grid-rows-3 p-px text-[clamp(0.625rem,3.3cqmin,1.05rem)] leading-none font-bold text-[#5a3d35]"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span key={n} className="flex items-center justify-center">
                            {run.notes[at]! & (1 << (n - 1)) ? n : ''}
                          </span>
                        ))}
                      </span>
                    )}
              </button>
            );
          })}
        </div>
      </div>
    </PuzzleLayout>
  );
}

const noteDigits = (mask: number) =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => mask & (1 << (n - 1)));

function Tool({
  icon,
  pressed,
  disabled,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <ActionButton
      variant={pressed ? 'primary' : 'plain'}
      aria-pressed={pressed}
      aria-disabled={disabled}
      onClick={onClick}
      className="min-w-0 flex-col gap-0.5 px-1 text-base aria-disabled:opacity-60 duel-wide:flex-row duel-wide:gap-2"
    >
      {icon}
      {children}
    </ActionButton>
  );
}
