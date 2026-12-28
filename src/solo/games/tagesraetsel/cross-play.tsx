'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, List, SpellCheck } from 'lucide-react';

import { SheetDialog } from '@/duels/kit/dialog';
import { titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { dayNumber } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { KIT_TEXTS } from '../../kit/i18n';
import { playSound } from '../../kit/settings';
import { crosswordOf, type Entry } from './crossword';
import { gameTexts } from './i18n';
import { Keyboard, PuzzleLayout } from './parts';
import type { Done } from './play';
import type { CrossRun, Progress } from './save';
import { lettersOf } from './word';

type Props = Omit<PlayProps<Progress, CrossRun>, 'finish' | 'setRun' | 'registerSnapshot'> & {
  setRun: (next: CrossRun) => void;
  done: Done;
};

export function CrossPlay({ locale, run, setRun, paused, done }: Props) {
  const t = gameTexts[locale];
  const cross = useMemo(() => crosswordOf(run.lang, dayNumber(run.day)), [run.lang, run.day]);
  const { size, solution, entries, numbers } = cross;
  const [active, setActive] = useState(0);
  const [cell, setCell] = useState(
    () => entries[0]!.cells.find((at) => run.letters[at] === ' ') ?? entries[0]!.cells[0]!,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [wrong, setWrong] = useState<readonly number[]>([]);
  const [listOpen, setListOpen] = useState(false);
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const entry = entries[active]!;
  useEffect(() => {
    const now = document.activeElement;
    if (now instanceof HTMLElement && now.matches('[data-cell]')) cells.current.get(cell)?.focus();
  }, [cell]);
  const over = run.letters === solution;

  const go = (index: number, at?: number) => {
    const next = entries[index]!;
    setActive(index);
    setCell(at ?? next.cells.find((c) => run.letters[c] === ' ') ?? next.cells[0]!);
  };
  const step = (by: number) => go((active + by + entries.length) % entries.length);
  const crossing = (at: number) =>
    entries.findIndex(
      (other) => other !== entry && other.across !== entry.across && other.cells.includes(at),
    );

  const select = (at: number) => {
    const other = crossing(at);
    if (at === cell && other >= 0) return setActive(other);
    if (!entry.cells.includes(at)) {
      // Prefer the word that starts here, people tap its number.
      const starting = entries.findIndex((e) => e.cells[0] === at);
      setActive(starting >= 0 ? starting : entries.findIndex((e) => e.cells.includes(at)));
    }
    setCell(at);
  };

  const write = (at: number, letter: string, extra: Partial<CrossRun> = {}): CrossRun => {
    const next = {
      ...run,
      ...extra,
      letters: run.letters.slice(0, at) + letter + run.letters.slice(at + 1),
    };
    setRun(next);
    setWrong(wrong.filter((c) => c !== at));
    setMessage(null);
    return next;
  };
  const after = (next: CrossRun) => {
    if (next.letters === solution) {
      return done({
        run: next,
        mark: String(next.shown.length),
        title: t.crossWon,
        text: t.finished(next.shown.length),
      });
    }
    playSound('flip');
    if (!next.letters.includes(' ')) setMessage(t.crossFull);
  };

  const type = (letters: string) => {
    if (over || paused) return;
    let at = cell;
    let next = run;
    for (const letter of letters) {
      if (!run.shown.includes(at)) {
        next = {
          ...next,
          letters: next.letters.slice(0, at) + letter + next.letters.slice(at + 1),
        };
      }
      const here = entry.cells.indexOf(at);
      at = entry.cells[here + 1] ?? at;
    }
    setRun(next);
    setWrong(wrong.filter((c) => c !== cell));
    setMessage(null);
    after(next);
    const full = entry.cells.every((c) => next.letters[c] !== ' ');
    // At the end of a finished word the next one with gaps comes up.
    if (full && entry.cells.at(-1) === cell) {
      for (let i = 1; i < entries.length; i++) {
        const index = (active + i) % entries.length;
        const gap = entries[index]!.cells.find((c) => next.letters[c] === ' ');
        if (gap !== undefined) return go(index, gap);
      }
    }
    setCell(at);
  };
  const erase = () => {
    if (over || paused) return;
    const here = entry.cells.indexOf(cell);
    const at = run.letters[cell] === ' ' ? (entry.cells[here - 1] ?? cell) : cell;
    if (!run.shown.includes(at)) write(at, ' ');
    setCell(at);
  };
  const reveal = () => {
    if (over || paused) return;
    const open = (c: number) => run.letters[c] !== solution[c];
    const at = open(cell) ? cell : entry.cells.find(open);
    if (at === undefined) return setMessage(t.wordGood);
    const next = write(at, solution[at]!, { shown: [...run.shown, at] });
    setCell(at);
    after(next);
  };
  const verify = () => {
    const bad = [...run.letters].flatMap((letter, at) =>
      letter !== ' ' && letter !== solution[at] ? [at] : [],
    );
    setWrong(bad);
    playSound(bad.length ? 'bad' : 'good');
    setMessage(bad.length ? t.verifyBad(bad.length) : t.verifyGood);
  };

  const move = (dx: number, dy: number) => {
    let x = cell % size;
    let y = Math.floor(cell / size);
    for (;;) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      const at = y * size + x;
      if (solution[at] === '.') continue;
      const fits = (e: Entry) => e.cells.includes(at) && e.across === (dx !== 0);
      const index = entries.findIndex(fits);
      setActive(index >= 0 ? index : entries.findIndex((e) => e.cells.includes(at)));
      setCell(at);
      return;
    }
  };

  const actions = useRef({ type, erase, move, step });
  useEffect(() => {
    actions.current = { type, erase, move, step };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const a = actions.current;
      const onButton =
        e.target instanceof HTMLElement && e.target.closest('button:not([data-cell]), a');
      const letters = lettersOf(e.key);
      if (letters) a.type(letters);
      else if (e.key === 'Backspace' || e.key === 'Delete') a.erase();
      else if (e.key === 'ArrowLeft') a.move(-1, 0);
      else if (e.key === 'ArrowRight') a.move(1, 0);
      else if (e.key === 'ArrowUp') a.move(0, -1);
      else if (e.key === 'ArrowDown') a.move(0, 1);
      else if (e.key === 'Enter' && !onButton) a.step(e.shiftKey ? -1 : 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const nameOf = (e: Entry) => `${e.number} ${e.across ? t.across : t.down}`;

  return (
    <PuzzleLayout
      title={t.cross}
      bar={
        <div className="grid w-full grid-cols-3 gap-2">
          <BarButton
            icon={<List size={20} aria-hidden />}
            label={t.allClues}
            onClick={() => setListOpen(true)}
          >
            {t.clues}
          </BarButton>
          <BarButton icon={<Eye size={20} aria-hidden />} label={t.reveal} onClick={reveal}>
            {t.show}
          </BarButton>
          <BarButton icon={<SpellCheck size={20} aria-hidden />} onClick={verify}>
            {t.verify}
          </BarButton>
        </div>
      }
      message={
        <p role="status">
          {message ??
            (/[^. ]/.test(run.letters)
              ? t.filled(
                  [...run.letters].filter((l) => !'. '.includes(l)).length,
                  [...solution].filter((l) => l !== '.').length,
                )
              : t.crossHow)}
        </p>
      }
      controls={
        <div className="flex flex-col gap-2">
          <div className="flex items-stretch bg-(--px-parchment) text-(--px-ink)">
            <ClueStep label={t.clueBefore} onClick={() => step(-1)}>
              <ChevronLeft size={24} strokeWidth={3} aria-hidden />
            </ClueStep>
            <p
              aria-live="polite"
              className="flex min-h-14 flex-1 flex-col justify-center py-1 text-center text-lg leading-tight"
            >
              <span className="text-base font-bold">
                {nameOf(entry)}, {t.letters(entry.cells.length)}
              </span>
              <span className="text-balance">{entry.clue}</span>
            </p>
            <ClueStep label={t.clueNext} onClick={() => step(1)}>
              <ChevronRight size={24} strokeWidth={3} aria-hidden />
            </ClueStep>
          </div>
          <Keyboard lang={run.lang} locale={locale} onKey={type} onDelete={erase} />
        </div>
      }
    >
      <div className="absolute inset-0 grid place-items-center">
        <div
          role="group"
          aria-label={t.board}
          className="grid aspect-square max-w-136 gap-[3px] [@media(max-height:37.5rem)_and_(orientation:portrait)]:gap-px"
          style={{
            width: `min(100cqw, 100cqh, ${size * 5}rem)`,
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          }}
        >
          {[...solution].map((right, at) => {
            if (right === '.') return <span key={at} aria-hidden className="bg-[#1c1420]/45" />;
            const letter = run.letters[at]!;
            const bad = wrong.includes(at);
            const selected = at === cell;
            const place = t.cellName(Math.floor(at / size) + 1, (at % size) + 1);
            return (
              <button
                key={at}
                data-cell
                data-game-focus={selected ? '' : undefined}
                ref={(element) => {
                  if (element) cells.current.set(at, element);
                  else cells.current.delete(at);
                }}
                type="button"
                tabIndex={selected ? 0 : -1}
                aria-current={selected || undefined}
                aria-label={[
                  place,
                  letter === ' ' ? t.empty : letter,
                  bad && t.wrong,
                  ...entries.filter((e) => e.cells[0] === at).map(nameOf),
                ]
                  .filter(Boolean)
                  .join(', ')}
                onClick={() => select(at)}
                className={cn(
                  titleClass,
                  'relative flex min-w-0 cursor-pointer items-center justify-center border-2 border-(--px-wood-dark) pt-[8%] text-[clamp(1.3rem,8cqmin,2.4rem)] leading-none text-(--px-ink) focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-(--px-moon)',
                  selected
                    ? 'border-(--px-ink) bg-(--px-honey)'
                    : entry.cells.includes(at)
                      ? 'bg-[#eccf8e]'
                      : 'bg-(--px-parchment-light)',
                  run.shown.includes(at) && 'text-[#1f4f86]',
                  bad && 'text-[#8f1f38] line-through decoration-4',
                )}
              >
                {numbers[at] !== undefined && (
                  <span
                    aria-hidden
                    className="absolute top-0.5 left-1 font-(family-name:--px-font-text) text-[0.8rem] leading-none font-bold no-underline"
                  >
                    {numbers[at]}
                  </span>
                )}
                {letter}
              </button>
            );
          })}
        </div>
      </div>
      <SheetDialog
        open={listOpen}
        onOpenChange={setListOpen}
        title={t.allClues}
        locale={locale}
        footer={
          <ActionButton onClick={() => setListOpen(false)}>{KIT_TEXTS[locale].gotIt}</ActionButton>
        }
      >
        {[true, false].map((across) => (
          <section key={String(across)} className="mb-3">
            <h2 className={cn(titleClass, 'text-xl first-letter:uppercase')}>
              {across ? t.across : t.down}
            </h2>
            <ul>
              {entries.map((e, index) =>
                e.across !== across ? null : (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => {
                        go(index);
                        setListOpen(false);
                      }}
                      className="grid min-h-11 w-full cursor-pointer grid-cols-[1.75rem_1fr] items-center py-1 text-left text-lg leading-snug focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-(--px-ink)"
                    >
                      <b>{e.number}</b>
                      <span>
                        {e.clue}{' '}
                        <span className="font-bold whitespace-nowrap">
                          {e.cells
                            .map((c) => (run.letters[c] === ' ' ? '_' : run.letters[c]))
                            .join(' ')}
                        </span>
                      </span>
                    </button>
                  </li>
                ),
              )}
            </ul>
          </section>
        ))}
      </SheetDialog>
    </PuzzleLayout>
  );
}

function ClueStep({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      className="flex w-11 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-(--px-ink)"
    >
      {children}
    </button>
  );
}

function BarButton({
  icon,
  label,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  label?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <ActionButton
      variant="plain"
      aria-label={label}
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      className="min-h-11 min-w-0 gap-1.5 px-1 text-base"
    >
      {icon}
      {children}
    </ActionButton>
  );
}
