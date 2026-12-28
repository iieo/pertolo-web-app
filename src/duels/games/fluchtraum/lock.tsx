'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Delete } from 'lucide-react';

import { cn } from '@/lib/utils';

import { useSecondsLeft } from '../../kit/countdown';
import { ActionButton } from '../../kit/ui';
import type { Locale } from '../../types';
import { LighthouseIcon, ObjectIcon, ShapeIcon, TurnIcon } from './art';
import { BRASS, INK, LCD, LCD_TEXT, PAINT, SOLVED, STEEL } from './colors';
import type { LockView } from './engine';
import {
  type Color,
  COLORS,
  type Exhibit,
  type LockKind,
  type ObjectId,
  OBJECTS,
  type Turn,
  TURNS,
} from './exhibits';
import { Bulb, Swatch } from './exhibit';
import { type RoomTexts, roomTexts } from './i18n';
import { words, type Words } from './words';

/** Exhibits that are drawn as part of the lock, because people press them. */
export const PART_OF_LOCK = new Set<Exhibit['type']>([
  'gears',
  'cases',
  'bells',
  'chart',
  'valves',
]);

export const isColor = (id: string): id is Color => COLORS.some((color) => color === id);
const isObject = (id: string): id is ObjectId => OBJECTS.some((object) => object === id);
const isTurn = (id: string): id is Turn => TURNS.some((turn) => turn === id);

export function nameOf(option: string, w: Words): string {
  if (isColor(option)) return w.colors[option];
  if (isObject(option)) return w.objects[option];
  if (isTurn(option)) return w.turns[option];
  return option === 'on' || option === 'off' ? w.onOff[option] : option;
}

function Face({ option, w, small }: { option: string; w: Words; small?: boolean }) {
  return (
    <>
      {isColor(option) && <Swatch color={option} size={small ? 18 : 26} />}
      {isObject(option) && <ObjectIcon id={option} size={small ? 22 : 33} />}
      {isTurn(option) && <TurnIcon turn={option} size={small ? 22 : 33} />}
      <span className={cn('leading-tight', small ? 'text-xs' : 'text-sm')}>
        {nameOf(option, w)}
      </span>
    </>
  );
}

const key =
  'flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 border-3 p-1 text-center font-bold shadow-[0_3px_0_#221a2c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current active:translate-y-0.5 active:shadow-none ';
const keyStyle = { borderColor: INK, background: '#fffcf2' };

/** Answer in words and pictures: in an open lock and in the last hint. */
export function Answer({
  answer,
  kind,
  puzzle,
  locale,
}: {
  answer: readonly string[];
  kind: LockKind;
  puzzle: string;
  locale: Locale;
}) {
  const w = words[locale];
  if (kind === 'code') {
    return <p className="text-3xl font-bold tracking-[0.3em]">{answer.join('')}</p>;
  }
  return (
    <ol className={cn('grid gap-2', kind === 'switches' ? 'w-fit grid-cols-3' : 'grid-cols-3')}>
      {answer.map((option, i) => (
        <li key={i} className="flex min-w-0 items-center gap-1.5 font-bold">
          <span className="text-sm">{i + 1}.</span>
          {puzzle === 'valves' ? (
            w.openShut[option === 'on' ? 'on' : 'off']
          ) : (
            <Face option={option} w={w} small />
          )}
        </li>
      ))}
    </ol>
  );
}

function Slots({ value, slots, w, t }: { value: string[]; slots: number; w: Words; t: RoomTexts }) {
  return (
    <ol
      aria-label={t.entered}
      className="grid flex-1 gap-1"
      style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: slots }, (_, i) => {
        const option = value[i];
        return (
          <li
            key={i}
            className="flex h-14 min-w-0 flex-col items-center justify-center overflow-hidden border-2 text-center font-bold"
            style={{ background: LCD, color: LCD_TEXT, borderColor: INK }}
          >
            {option === undefined ? (
              <span aria-label={t.empty}>_</span>
            ) : isObject(option) ? (
              <>
                <ObjectIcon id={option} size={22} />
                <span className="text-xs">{w.objects[option]}</span>
              </>
            ) : isColor(option) ? (
              <>
                <Swatch color={option} />
                <span className="text-xs">{w.colors[option]}</span>
              </>
            ) : (
              <span className="text-2xl">{option}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface KeysProps {
  lock: LockView;
  exhibit: Exhibit | null;
  value: string[];
  onChange: (value: string[]) => void;
  w: Words;
  t: RoomTexts;
}

function PressKeys({ lock, exhibit, value, onChange, w, t }: KeysProps) {
  const full = value.length >= lock.slots;
  const press = (option: string) => !full && onChange([...value, option]);
  const isOff = (option: string) => full || (!!lock.unique && value.includes(option));
  const keyFor = (
    option: string,
    face: React.ReactNode,
    props?: React.ComponentProps<'button'>,
  ) => (
    <button
      key={option}
      type="button"
      aria-disabled={isOff(option)}
      onClick={() => !isOff(option) && press(option)}
      style={keyStyle}
      {...props}
      className={cn(key, lock.unique && value.includes(option) && 'opacity-45', props?.className)}
    >
      {face}
    </button>
  );

  let keys: React.ReactNode;
  if (exhibit?.type === 'chart') {
    keys = (
      <div
        className="grid gap-0.5 border-3 p-0.5"
        style={{
          gridTemplateColumns: `repeat(${exhibit.size}, minmax(0, 1fr))`,
          background: '#5b859a',
          borderColor: INK,
        }}
      >
        {exhibit.cells.map((object, i) => {
          const place = w.place(Math.floor(i / exhibit.size) + 1, (i % exhibit.size) + 1);
          if (object) {
            return keyFor(object, <ObjectIcon id={object} size={33} />, {
              'aria-label': `${w.objects[object]}, ${place}`,
              title: w.objects[object],
              className: 'aspect-square min-h-11 border-2 shadow-none',
              style: { borderColor: INK, background: '#ecd4a3' },
            });
          }
          const start = i === exhibit.start;
          return (
            <span
              key={i}
              role="img"
              aria-label={`${start ? w.start : w.empty}, ${place}`}
              className="flex aspect-square min-h-11 items-center justify-center"
              style={{ background: start ? '#fffcf2' : '#b6d2cc', color: '#a63148' }}
            >
              {start && <LighthouseIcon size={33} />}
            </span>
          );
        })}
      </div>
    );
  } else if (exhibit?.type === 'gears') {
    keys = (
      <div className="grid grid-cols-3 gap-2">
        {exhibit.items.map(({ id, teeth }) =>
          keyFor(
            id,
            <>
              <span className="text-xl leading-none">{id}</span>
              <span className="text-sm">{w.teeth(teeth)}</span>
            </>,
          ),
        )}
      </div>
    );
  } else if (exhibit?.type === 'cases') {
    keys = (
      <div className="grid grid-cols-2 gap-2">
        {exhibit.items.map(({ id, color, sticker, belts }) =>
          keyFor(
            id,
            <>
              <span className="text-2xl">{id}</span>
              <span className="flex min-w-0 flex-col items-start text-sm leading-tight">
                <span>{w.colors[color]}</span>
                <span className="flex items-center gap-1">
                  <ObjectIcon id={sticker} size={14} /> {w.objects[sticker]}
                </span>
                <span>{w.belts(belts)}</span>
              </span>
            </>,
            {
              'aria-label': w.suitcase(id, w.colors[color], w.objects[sticker], belts),
              className: 'flex-row justify-start gap-2 px-2',
              style: { borderColor: INK, background: PAINT[color].fill, color: PAINT[color].text },
            },
          ),
        )}
      </div>
    );
  } else if (exhibit?.type === 'bells') {
    keys = (
      <div className="grid grid-cols-5 items-end gap-1">
        {exhibit.items.map(({ object, size }) =>
          keyFor(
            object,
            <>
              <svg
                aria-hidden
                viewBox="0 0 11 11"
                shapeRendering="crispEdges"
                style={{ width: `${32 + size * 13}%` }}
              >
                <path
                  d="M5 0h1v1h1v1h1v5h1v1h1v2H1V8h1V7h1V2h1V1h1zM5 10h1v1H5z"
                  fill={BRASS}
                  stroke={INK}
                  strokeWidth={0.5}
                />
              </svg>
              <ObjectIcon id={object} size={16} />
              <span className="text-xs leading-tight wrap-anywhere">{w.objects[object]}</span>
            </>,
            { 'aria-label': w.bell(w.objects[object], size, exhibit.items.length) },
          ),
        )}
      </div>
    );
  } else {
    keys = (
      <div
        className={cn(
          'grid gap-2',
          lock.kind === 'code' ? 'grid-cols-5' : 'grid-cols-3 sm:grid-cols-4',
        )}
      >
        {lock.options.map((option) =>
          keyFor(
            option,
            lock.kind === 'code' ? (
              <span className="text-2xl leading-none">{option}</span>
            ) : (
              <Face option={option} w={w} />
            ),
          ),
        )}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3"
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const typed = lock.options.find((option) => option === e.key.toUpperCase());
        if (typed && !isOff(typed)) press(typed);
        else if (e.key === 'Backspace') onChange(value.slice(0, -1));
        else return;
        e.preventDefault();
      }}
    >
      {keys}
      <div className="flex items-center gap-2">
        <Slots value={value} slots={lock.slots} w={w} t={t} />
        <button
          type="button"
          aria-label={t.undo}
          aria-disabled={value.length === 0}
          onClick={() => onChange(value.slice(0, -1))}
          className={cn(key, 'size-12 shrink-0', value.length === 0 && 'opacity-45')}
          style={keyStyle}
        >
          <Delete aria-hidden size={22} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

function Dials({ lock, exhibit, value, onChange, w, t }: KeysProps) {
  const turn = (slot: number, by: number) => {
    const at = lock.options.indexOf(value[slot]!);
    const next = lock.options[(at + by + lock.options.length) % lock.options.length]!;
    onChange(value.map((option, i) => (i === slot ? next : option)));
  };
  const signs = exhibit?.type === 'objects' ? exhibit.items : null;
  return (
    <div className={cn('grid gap-2', lock.slots > 4 ? 'grid-cols-3' : 'grid-cols-4')}>
      {value.map((option, slot) => {
        const sign = signs?.[slot];
        const label = `${t.dial(slot + 1)}${sign ? `, ${w.objects[sign]}` : ''}`;
        const paint = isColor(option) ? PAINT[option] : { fill: '#fffcf2', text: INK };
        return (
          <div key={slot} role="group" aria-label={label} className="flex min-w-0 flex-col">
            {sign && (
              <span className="mb-1 flex items-center justify-center gap-1 text-sm font-bold">
                {slot + 1}. <ObjectIcon id={sign} size={16} /> {w.objects[sign]}
              </span>
            )}
            {([-1, 1] as const).map((by) => (
              <button
                key={by}
                type="button"
                aria-label={by < 0 ? t.previous : t.next}
                onClick={() => turn(slot, by)}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center border-3 text-white focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current',
                  by > 0 && 'order-last',
                )}
                style={{ background: STEEL, borderColor: INK }}
              >
                {by < 0 ? (
                  <ChevronUp aria-hidden strokeWidth={3} />
                ) : (
                  <ChevronDown aria-hidden strokeWidth={3} />
                )}
              </button>
            ))}
            <span
              aria-live="polite"
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 border-x-3 text-sm font-bold"
              style={{ background: paint.fill, color: paint.text, borderColor: INK }}
            >
              {isTurn(option) && <TurnIcon turn={option} />}
              {nameOf(option, w)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Switches({ exhibit, value, onChange, w }: KeysProps) {
  const valves = exhibit?.type === 'valves' ? exhibit.items : null;
  return (
    <div className="mx-auto grid w-full max-w-sm grid-cols-3 gap-2">
      {value.map((option, i) => {
        const on = option === 'on';
        const valve = valves?.[i];
        const row = Math.floor(i / 3) + 1;
        const state = valve ? w.openShut[on ? 'on' : 'off'] : w.onOff[on ? 'on' : 'off'];
        return (
          <button
            key={i}
            type="button"
            aria-pressed={on}
            aria-label={
              valve
                ? w.valve(i + 1, w.colors[valve.color], w.shapes[valve.shape])
                : w.lampAt(row, (i % 3) + 1)
            }
            onClick={() => onChange(value.map((v, at) => (at === i ? (on ? 'off' : 'on') : v)))}
            className={key}
            style={{ borderColor: INK, background: on ? '#ffdf7a' : '#cfc5b4' }}
          >
            {valve ? (
              <>
                <span
                  className="flex size-11 items-center justify-center border-2"
                  style={{
                    borderColor: INK,
                    background: '#5e5d70',
                    color: PAINT[valve.color].fill,
                  }}
                >
                  <ShapeIcon shape={valve.shape} size={33} />
                </span>
                <span className="text-xs leading-tight">
                  {w.colors[valve.color]}, {w.shapes[valve.shape]}
                </span>
              </>
            ) : (
              <Bulb on={on} size={34} />
            )}
            <span className="text-sm leading-none uppercase">{state}</span>
          </button>
        );
      })}
    </div>
  );
}

const startOf = (lock: LockView) =>
  lock.kind === 'dials' || lock.kind === 'switches'
    ? Array.from({ length: lock.slots }, () => lock.options[0]!)
    : [];

export function Lock({
  lock,
  exhibit,
  locale,
  clock,
  pending,
  onTry,
}: {
  lock: LockView;
  exhibit: Exhibit | null;
  locale: Locale;
  clock: () => number;
  pending: boolean;
  onTry: (answer: string[]) => void;
}) {
  const t = roomTexts[locale];
  const w = words[locale];
  const [value, setValue] = useState(() => startOf(lock));
  const jam = useSecondsLeft(lock.jammedUntil || null, clock) ?? 0;

  if (lock.answer) {
    return (
      <div className="flex flex-col gap-3 border-3 p-3" style={{ borderColor: SOLVED }}>
        <p className="font-bold" style={{ color: SOLVED }}>
          {t.isOpen}
        </p>
        <Answer answer={lock.answer} puzzle={lock.puzzle} kind={lock.kind} locale={locale} />
        {lock.seal !== null && (
          <p className="flex items-center gap-3 font-bold">
            <span
              className="flex size-12 items-center justify-center border-3 text-3xl"
              style={{ background: BRASS, borderColor: INK }}
            >
              {lock.seal}
            </span>
            {t.seal}
          </p>
        )}
      </div>
    );
  }

  const props = { lock, exhibit, value, onChange: setValue, w, t };
  return (
    <div className="flex flex-col gap-3">
      {lock.kind === 'dials' ? (
        <Dials {...props} />
      ) : lock.kind === 'switches' ? (
        <Switches {...props} />
      ) : (
        <PressKeys {...props} />
      )}
      <ActionButton
        disabled={pending || jam > 0 || value.length < lock.slots}
        onClick={() => onTry(value)}
      >
        {jam > 0 ? t.jammed(jam) : t.tryLock}
      </ActionButton>
    </div>
  );
}
