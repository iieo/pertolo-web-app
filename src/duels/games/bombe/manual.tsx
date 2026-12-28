'use client';

import { useState } from 'react';

import type { Locale } from '../../types';
import { ArrowIcon, KindIcon, SignIcon } from './art';
import { INK, PAINT, PARCHMENT, PARCHMENT_DARK, TEXT_ON_PARCHMENT } from './colors';
import { bombTexts, type BombTexts } from './i18n';
import {
  BUTTON_COLORS,
  type Chapters,
  CIPHER_COLORS,
  type Color,
  ECHO_COLORS,
  isOpen,
  type Kind,
  KINDS,
  MAZE,
  type MazePlan,
  type Sign,
  VALVE_COLORS,
  WAYS,
} from './modules';

const linkClass =
  'min-h-11 shrink-0 touch-manipulation px-2 text-sm font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-current';

/** The booklet: a list of chapters, one chapter open at a time. */
export function Manual({
  chapters,
  locale,
  onTurn,
}: {
  chapters: Chapters;
  locale: Locale;
  /** Only when both halves are on one screen. */
  onTurn?: () => void;
}) {
  const t = bombTexts[locale];
  const [open, setOpen] = useState<Kind | null>(null);
  return (
    <section
      aria-label={t.manual}
      className="flex h-full min-h-0 w-full flex-col border-4"
      style={{ borderColor: INK, backgroundColor: PARCHMENT, color: TEXT_ON_PARCHMENT }}
    >
      <header
        className="flex min-h-11 shrink-0 items-center justify-between gap-2 border-b-2 pl-3"
        style={{ borderColor: PARCHMENT_DARK }}
      >
        <h2 className="flex min-w-0 items-center gap-2 text-lg leading-tight font-bold">
          {open && <KindIcon kind={open} />}
          <span className="truncate">{open ? t.kinds[open] : t.manual}</span>
        </h2>
        {open ? (
          <button type="button" className={linkClass} onClick={() => setOpen(null)}>
            {t.back}
          </button>
        ) : (
          onTurn && (
            <button type="button" className={linkClass} onClick={onTurn}>
              {t.turnAround}
            </button>
          )
        )}
      </header>
      {/* A new key puts every chapter at its top. */}
      <div key={open} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
        {open ? (
          <Chapter kind={open} chapters={chapters} t={t} />
        ) : (
          <>
            {!onTurn && <p className="mb-2 text-sm font-medium">{t.contentsHint}</p>}
            <ul className="grid grid-cols-2 gap-1.5">
              {KINDS.map((kind) => (
                <li key={kind}>
                  <button
                    type="button"
                    onClick={() => setOpen(kind)}
                    className="flex min-h-11 w-full touch-manipulation items-center gap-1 border-2 px-1 text-left text-[0.8125rem] leading-tight font-bold focus-visible:outline-3 focus-visible:outline-current"
                    style={{ borderColor: TEXT_ON_PARCHMENT }}
                  >
                    <KindIcon kind={kind} />
                    <span className="min-w-0 leading-tight hyphens-auto wrap-break-word">
                      {t.kinds[kind]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** Colour with its name, so that nobody has to tell colours apart. */
export function Paint({ color, t }: { color: Color; t: BombTexts }) {
  return (
    <span
      className="inline-flex min-w-14 items-center justify-center border-2 px-1.5 text-sm font-bold"
      style={{ borderColor: INK, backgroundColor: PAINT[color].fill, color: PAINT[color].text }}
    >
      {t.colors[color]}
    </span>
  );
}

function Chapter({ kind, chapters, t }: { kind: Kind; chapters: Chapters; t: BombTexts }) {
  const { book } = t;
  return (
    <div className="flex flex-col gap-2 text-[0.9375rem] leading-snug font-medium">
      {kind !== 'button' && <p>{book[kind]}</p>}
      {kind === 'wires' && (
        <ol className="flex flex-col gap-1.5">
          {[...chapters.wires.rules, null].map((rule, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-bold">{i + 1}.</span>
              <span>
                <strong>{rule ? book.if(rule, t.colors) : book.otherwise}</strong>{' '}
                {book.cut(rule ?? chapters.wires.otherwise, t.colors)}
              </span>
            </li>
          ))}
        </ol>
      )}
      {kind === 'signs' && (
        <div className="grid grid-cols-4 gap-2">
          {chapters.signs.columns.map((column, i) => (
            <ol
              key={i}
              aria-label={book.column(i + 1)}
              className="flex flex-col items-center gap-1.5 border-2 py-1.5"
              style={{ borderColor: PARCHMENT_DARK }}
            >
              {column.map((sign) => (
                <li key={sign}>
                  <span className="sr-only">{t.signs[sign]}</span>
                  <SignIcon sign={sign} size={33} />
                </li>
              ))}
            </ol>
          ))}
        </div>
      )}
      {kind === 'lamp' && (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-x-4 gap-y-1">
          {chapters.lamp.table.map(({ pattern, channel }) => (
            <li key={pattern} className="flex min-h-7 items-center justify-between gap-2">
              <Blinks pattern={pattern} t={t} />
              <strong className="tabular-nums">{channel}</strong>
            </li>
          ))}
        </ul>
      )}
      {kind === 'button' && (
        <>
          <p>{book.button}</p>
          <Pairs
            items={BUTTON_COLORS.map((color) => [
              color,
              chapters.button.tap[color].map((word) => t.words[word]).join(', '),
            ])}
            t={t}
          />
          <p className="font-bold">{book.holdFor}</p>
          <p>{book.releaseTitle}</p>
          <Pairs
            items={BUTTON_COLORS.map((color) => [
              color,
              book.releaseAt(chapters.button.release[color]),
            ])}
            t={t}
          />
        </>
      )}
      {kind === 'maze' && (
        <div className="flex flex-wrap justify-around gap-3">
          {chapters.maze.plans.map((plan, i) => (
            <Plan key={i} plan={plan} label={book.plan(i + 1)} />
          ))}
        </div>
      )}
      {kind === 'echo' && (
        <table className="w-full border-separate border-spacing-y-1 text-center text-sm">
          <thead>
            <tr>
              <th scope="col">{book.lights}</th>
              {chapters.echo.tables.map((_, i) => (
                <th key={i} scope="col">
                  {book.echoTitle(i)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ECHO_COLORS.map((color) => (
              <tr key={color}>
                <th scope="row">
                  <Paint color={color} t={t} />
                </th>
                {chapters.echo.tables.map((table, i) => (
                  <td key={i}>
                    <span className="sr-only">{book.press}: </span>
                    <Paint color={table[color]} t={t} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {kind === 'scale' && (
        <ul className="grid grid-cols-3 gap-2">
          {(Object.entries(chapters.scale.weights) as [Sign, number][]).map(([sign, weight]) => (
            <li key={sign} className="flex items-center justify-center gap-2">
              <span className="sr-only">{t.signs[sign]}</span>
              <SignIcon sign={sign} size={33} />
              <strong className="text-xl tabular-nums">{weight}</strong>
            </li>
          ))}
        </ul>
      )}
      {kind === 'valves' && (
        <>
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-1.5">
            {VALVE_COLORS.map((color) => {
              const way = WAYS[chapters.valves.aims[color]]!;
              return (
                <li key={color} className="flex items-center gap-2">
                  <Paint color={color} t={t} />
                  <ArrowIcon way={way} />
                  {t.ways[way]}
                </li>
              );
            })}
          </ul>
          <p>{book.turnIf(t.fact(chapters.valves.turnIf))}</p>
        </>
      )}
      {kind === 'cipher' && (
        <>
          <Pairs
            items={CIPHER_COLORS.map((color) => {
              const by = chapters.cipher.shifts[color];
              return [color, by > 0 ? book.forward(by) : book.backward(-by)];
            })}
            t={t}
          />
          <p className="font-mono text-base tracking-[0.12em] break-all">
            ABCDEFGHIJKLMNOPQRSTUVWXYZ
          </p>
        </>
      )}
      {kind === 'sum' && (
        <ol className="flex flex-col gap-1">
          {book
            .sumSteps({
              first: t.shapes[chapters.sum.first],
              times: chapters.sum.times,
              plus: t.shapes[chapters.sum.plus],
              minus: t.shapes[chapters.sum.minus],
              extra: chapters.sum.extra,
              fact: t.fact(chapters.sum.extraIf),
            })
            .map((step, i) => (
              <li key={i} className="flex gap-2">
                <span className="font-bold">{i + 1}.</span>
                {step}
              </li>
            ))}
        </ol>
      )}
    </div>
  );
}

function Pairs({ items, t }: { items: [Color, string][]; t: BombTexts }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-1.5">
      {items.map(([color, text]) => (
        <li key={color} className="flex items-center gap-2">
          <Paint color={color} t={t} />
          {text}
        </li>
      ))}
    </ul>
  );
}

export function Blinks({ pattern, t }: { pattern: string; t: BombTexts }) {
  return (
    <span className="flex items-center gap-1">
      <span className="sr-only">
        {[...pattern].map((sign) => (sign === 's' ? t.on.short : t.on.long)).join(' ')}
      </span>
      {[...pattern].map((sign, i) => (
        <span
          key={i}
          aria-hidden
          className="h-2.5"
          style={{ width: sign === 's' ? 10 : 24, backgroundColor: 'currentColor' }}
        />
      ))}
    </span>
  );
}

function Plan({ plan, label }: { plan: MazePlan; label: string }) {
  const cell = 20;
  const size = MAZE * cell;
  const walls: string[] = [];
  for (let i = 0; i < MAZE * MAZE; i++) {
    const x = (i % MAZE) * cell;
    const y = Math.floor(i / MAZE) * cell;
    if (i % MAZE < MAZE - 1 && !isOpen(plan, i, 'right')) walls.push(`M${x + cell} ${y}v${cell}`);
    if (i < MAZE * (MAZE - 1) && !isOpen(plan, i, 'down')) walls.push(`M${x} ${y + cell}h${cell}`);
  }
  return (
    <figure className="flex w-[8.5rem] flex-col items-center gap-1">
      <svg
        role="img"
        aria-label={label}
        viewBox={`-3 -3 ${size + 6} ${size + 6}`}
        className="w-full"
      >
        {Array.from({ length: MAZE * MAZE }, (_, i) => (
          <rect
            key={i}
            x={(i % MAZE) * cell + 8}
            y={Math.floor(i / MAZE) * cell + 8}
            width={4}
            height={4}
            fill="#8a7a66"
          />
        ))}
        {plan.marks.map((mark) => (
          <rect
            key={mark}
            x={(mark % MAZE) * cell + 5}
            y={Math.floor(mark / MAZE) * cell + 5}
            width={10}
            height={10}
            fill="none"
            stroke="#b8323c"
            strokeWidth={3}
          />
        ))}
        <path
          d={walls.join('')}
          stroke={TEXT_ON_PARCHMENT}
          strokeWidth={4}
          strokeLinecap="square"
          fill="none"
        />
        <rect
          x={-1}
          y={-1}
          width={size + 2}
          height={size + 2}
          fill="none"
          stroke={TEXT_ON_PARCHMENT}
          strokeWidth={4}
        />
      </svg>
      <figcaption className="text-sm font-bold">{label}</figcaption>
    </figure>
  );
}
