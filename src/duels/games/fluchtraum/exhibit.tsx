'use client';

import { Fragment } from 'react';

import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { FlagPicture, ObjectIcon, SegmentDigit, TurnIcon, WayIcon } from './art';
import {
  BRASS,
  DARK,
  INK,
  LCD,
  LCD_TEXT,
  LIGHT,
  PAINT,
  PAPER,
  PAPER_DARK,
  STEEL,
  STEEL_DARK,
} from './colors';
import { describe, time } from './describe';
import type { Color, Exhibit } from './exhibits';
import { words } from './words';

export function Swatch({ color, size = 18 }: { color: Color; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 border-2"
      style={{ width: size, height: size, background: PAINT[color].fill, borderColor: INK }}
    />
  );
}

export function Bulb({ on, size = 40 }: { on: boolean; size?: number }) {
  return (
    <span
      aria-hidden
      className="flex items-center justify-center border-3"
      style={{ width: size, height: size, borderColor: INK, background: on ? LIGHT : DARK }}
    >
      {!on && <span className="size-2" style={{ background: INK }} />}
    </span>
  );
}

/** Four flashes, short or long. */
function Blink({ pattern }: { pattern: string }) {
  return (
    <span aria-hidden className="flex h-5 items-center gap-1.5">
      {[...pattern].map((sign, i) => (
        <span
          key={i}
          className="h-2.5 border"
          style={{ width: sign === 's' ? 9 : 24, background: LIGHT, borderColor: INK }}
        />
      ))}
    </span>
  );
}

function ClockFace({ hour, minute }: { hour: number; minute: number }) {
  const hand = (turn: number, length: number) => {
    const angle = turn * Math.PI * 2;
    return { x2: 22 + Math.sin(angle) * length, y2: 22 - Math.cos(angle) * length };
  };
  return (
    <svg aria-hidden viewBox="0 0 44 44" className="w-full max-w-28">
      <circle cx={22} cy={22} r={21} fill={BRASS} stroke={INK} strokeWidth={2} />
      <circle cx={22} cy={22} r={17.5} fill={PAPER} stroke={INK} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x={21.25}
          y={5.5}
          width={1.5}
          height={i % 3 ? 2 : 4}
          fill={INK}
          transform={`rotate(${i * 30} 22 22)`}
        />
      ))}
      <line
        x1={22}
        y1={22}
        {...hand((hour % 12) / 12 + minute / 720, 8.5)}
        stroke={INK}
        strokeWidth={3.4}
      />
      <line x1={22} y1={22} {...hand(minute / 60, 14.5)} stroke="#a63148" strokeWidth={1.7} />
      <rect x={20.5} y={20.5} width={3} height={3} fill={INK} />
    </svg>
  );
}

const card = 'flex items-center gap-2 border-2 px-2 py-1.5 font-semibold';
const cardStyle = { borderColor: INK, background: '#fffcf2' };

/** Exhibits that say everything in sentences. */
const SPOKEN = new Set<Exhibit['type']>([
  'riddles',
  'acrostics',
  'valveRules',
  'statements',
  'dates',
  'passengers',
]);

function Picture({
  exhibit,
  locale,
  thingName,
}: {
  exhibit: Exhibit;
  locale: Locale;
  thingName: (id: string) => string;
}) {
  const w = words[locale];
  switch (exhibit.type) {
    case 'counts':
      return (
        <div
          className="grid grid-cols-6 gap-1 border-3 p-1"
          style={{ background: INK, borderColor: INK }}
        >
          {exhibit.items.map((object, i) => {
            const { fill, text } =
              PAINT[(['blue', 'violet', 'green', 'red'] as const)[(i * 7) % 4]!];
            return (
              <span
                key={i}
                className="flex aspect-square items-center justify-center"
                style={{ background: fill, color: text }}
              >
                <ObjectIcon id={object} size={33} className="size-3/4" />
              </span>
            );
          })}
        </div>
      );
    case 'objects':
      return (
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
          {exhibit.items.map((object, i) => (
            <li key={i} className={card} style={cardStyle}>
              <ObjectIcon id={object} />
              {w.objects[object]}
            </li>
          ))}
        </ol>
      );
    case 'flags':
      return (
        <ul className="grid grid-cols-4 gap-2">
          {exhibit.items.map(({ flag, n }) => (
            <li key={flag} className="flex flex-col items-center gap-1 text-center font-bold">
              <FlagPicture flag={flag} />
              <span className="text-lg leading-none">{n}</span>
              <span className="text-xs leading-tight">{w.flags[flag]}</span>
            </li>
          ))}
        </ul>
      );
    case 'flagColors':
      return (
        <ul className="grid grid-cols-2 gap-2">
          {exhibit.rows.map(({ flag, color }) => (
            <li key={flag} className={cn(card, 'px-1.5')} style={cardStyle}>
              <FlagPicture flag={flag} />
              <span className="min-w-0 text-sm leading-tight">
                {w.flags[flag]}
                <span className="mt-1 flex items-center gap-1 font-bold">
                  <Swatch color={color} /> {w.colors[color]}
                </span>
              </span>
            </li>
          ))}
        </ul>
      );
    case 'legs':
      return (
        <ol className="flex flex-col gap-2">
          {exhibit.legs.map((leg, i) => (
            <li key={i} className={card} style={cardStyle}>
              <span className="text-lg font-bold">{i + 1}.</span>
              <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {leg.map(({ way, n }) => (
                  <span key={way} className="flex items-center gap-2">
                    <WayIcon way={way} />
                    {w.leg(way, n)}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      );
    case 'rhymes':
      return (
        <ol className="flex flex-col gap-2 p-3" style={{ background: LCD, color: LCD_TEXT }}>
          {exhibit.items.map((object, i) => (
            <li key={object} className="font-mono text-2xl font-bold">
              {i + 1}. {w.rhymes[object]}
            </li>
          ))}
        </ol>
      );
    case 'gauges':
      return (
        <ul className="grid grid-cols-4 gap-2 text-center font-bold">
          {exhibit.items.map(({ color, value }) => (
            <li
              key={color}
              className="flex flex-col items-center border-3 py-2"
              style={{
                background: PAINT[color].fill,
                color: PAINT[color].text,
                borderColor: INK,
              }}
            >
              <span className="text-3xl leading-tight">{value}</span>
              <span className="text-sm">{w.colors[color]}</span>
            </li>
          ))}
        </ul>
      );
    case 'formulas':
      return (
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2">
          {exhibit.items.map(({ a, op, b }, i) => (
            <li key={i} className={card} style={cardStyle}>
              <span className="mr-1 text-lg font-bold">{i + 1}.</span>
              <Swatch color={a} /> {w.colors[a]}
              <span className="text-xl leading-none font-bold">{op === 'plus' ? '+' : '−'}</span>
              <Swatch color={b} /> {w.colors[b]}
            </li>
          ))}
        </ol>
      );
    case 'blinks':
      return (
        <ol className="flex flex-col gap-2 p-3" style={{ background: '#1e2850', color: PAPER }}>
          {exhibit.patterns.map((pattern, i) => (
            <li key={i} className="flex items-center gap-4 text-lg font-bold">
              {i + 1}. <Blink pattern={pattern} />
            </li>
          ))}
        </ol>
      );
    case 'alphabet':
      return (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-1">
          {exhibit.rows.map(({ letter, pattern }) => (
            <li key={letter} className={cn(card, 'gap-3 py-1 text-lg')} style={cardStyle}>
              <span className="w-4 font-bold">{letter}</span>
              <Blink pattern={pattern} />
            </li>
          ))}
        </ul>
      );
    case 'ships':
      return (
        <ul className="flex flex-col gap-1">
          {exhibit.rows.map(({ name, colors }) => (
            <li key={name} className="grid grid-cols-[3.5rem_repeat(4,1fr)] gap-1 font-bold">
              <span className="self-center">{name}</span>
              {colors.map((color, i) => (
                <span
                  key={i}
                  className="border-2 py-1 text-center text-sm"
                  style={{
                    background: PAINT[color].fill,
                    color: PAINT[color].text,
                    borderColor: INK,
                  }}
                >
                  {w.colors[color]}
                </span>
              ))}
            </li>
          ))}
        </ul>
      );
    case 'clocks':
      return (
        <ul className="grid grid-cols-3 gap-3">
          {exhibit.items.map(({ object, hour, minute }) => (
            <li key={object} className="flex flex-col items-center gap-1 font-bold">
              <ClockFace hour={hour} minute={minute} />
              <span className="flex items-center gap-1 text-sm">
                <ObjectIcon id={object} size={16} /> {w.objects[object]}
              </span>
            </li>
          ))}
        </ul>
      );
    case 'slips':
      return (
        <div className="flex flex-col gap-3">
          <p className={cn(card, 'text-lg')} style={{ ...cardStyle, background: LIGHT }}>
            <ObjectIcon id={exhibit.card} size={33} />
            {w.card(w.objects[exhibit.card])}
          </p>
          <ul className="flex flex-col gap-1">
            {exhibit.items.map(({ object, fast }) => (
              <li key={object} className={card} style={cardStyle}>
                <ObjectIcon id={object} />
                {w.slip(w.objects[object], fast)}
              </li>
            ))}
          </ul>
        </div>
      );
    case 'roll':
      return (
        <svg
          aria-hidden
          viewBox="0 0 60 56"
          shapeRendering="crispEdges"
          className="mx-auto w-full max-w-72 border-3"
          style={{ borderColor: INK, background: '#fffcf2' }}
        >
          {Array.from({ length: exhibit.rows }, (_, row) => (
            <rect key={row} x={0} y={7 + row * 10} width={60} height={1} fill={PAPER_DARK} />
          ))}
          {exhibit.notes.map((row, i) => (
            <rect key={i} x={5 + i * 11} y={4 + row * 10} width={7} height={7} fill={INK} />
          ))}
        </svg>
      );
    case 'calendar':
      return (
        <div className="grid grid-cols-7 gap-1 text-center text-sm font-bold">
          {w.weekdays.map((day) => (
            <span key={day}>{day.slice(0, 2)}</span>
          ))}
          {Array.from({ length: exhibit.days }, (_, i) => {
            const day = i + 1;
            const moon = day === exhibit.full ? LIGHT : day === exhibit.fresh ? PAPER : null;
            return (
              <span
                key={day}
                className="flex min-h-9 flex-col items-center justify-center border-2 leading-none"
                style={{ ...cardStyle, gridColumnStart: i === 0 ? exhibit.first + 1 : undefined }}
              >
                {day}
                {moon && (
                  <span
                    className="mt-0.5 size-3 rounded-full border-2"
                    style={{ background: moon, borderColor: INK }}
                  />
                )}
              </span>
            );
          })}
          <span className="col-span-7 mt-1 flex justify-center gap-5">
            {[
              [w.full, LIGHT],
              [w.fresh, PAPER],
            ].map(([name, fill]) => (
              <span key={name} className="flex items-center gap-1.5">
                <span
                  className="size-3 rounded-full border-2"
                  style={{ background: fill, borderColor: INK }}
                />
                {name}
              </span>
            ))}
          </span>
        </div>
      );
    case 'lights':
      return (
        <div
          className="mx-auto grid w-fit grid-cols-3 gap-3 border-4 p-4"
          style={{ background: '#aecbd8', borderColor: BRASS }}
        >
          {exhibit.on.map((on, i) => (
            <Bulb key={i} on={on} />
          ))}
        </div>
      );
    case 'places':
      return (
        <ol className="grid grid-cols-2 gap-2">
          {exhibit.items.map((id, i) => (
            <li key={id} className={cn(card, 'text-sm leading-tight')} style={cardStyle}>
              <span className="text-lg font-bold">{i + 1}.</span>
              {thingName(id)}
            </li>
          ))}
        </ol>
      );
    case 'timetable':
      return (
        <div
          className="-mx-1 grid grid-cols-[auto_1fr_1fr_auto_auto] gap-y-1 text-sm font-semibold"
          style={{ background: STEEL, color: PAPER }}
        >
          {[w.no, w.from, w.to, w.leaves, w.arrives].map((head) => (
            <span key={head} className="px-1.5 py-1 font-bold" style={{ background: INK }}>
              {head}
            </span>
          ))}
          {exhibit.rows.map(({ no, from, to, leaves, arrives }) => (
            <Fragment key={no}>
              <span className="px-1.5 py-1 font-bold tabular-nums">{no}</span>
              {[from, to].map((object, i) => (
                <span key={i} className="flex min-w-0 items-center gap-1 px-1.5 py-1">
                  <ObjectIcon id={object} size={13} className="max-[380px]:hidden" />
                  {w.objects[object]}
                </span>
              ))}
              <span className="px-1.5 py-1 text-right tabular-nums">{time(leaves)}</span>
              <span className="px-1.5 py-1 text-right tabular-nums">{time(arrives)}</span>
            </Fragment>
          ))}
        </div>
      );
    case 'trip':
      return (
        <dl
          className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 border-3 p-3 font-bold"
          style={{ background: '#f8d26c', borderColor: INK }}
        >
          {(['from', 'to'] as const).map((key) => (
            <Fragment key={key}>
              <dt>{w[key]}</dt>
              <dd className="flex items-center gap-2 text-lg">
                <ObjectIcon id={exhibit[key]} /> {w.objects[exhibit[key]]}
              </dd>
            </Fragment>
          ))}
          <dt>{w.trip.after}</dt>
          <dd className="text-lg">{time(exhibit.after)}</dd>
          <dt>{w.trip.before}</dt>
          <dd className="text-lg">{time(exhibit.before)}</dd>
        </dl>
      );
    case 'turns':
      return (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-2">
          {exhibit.rows.map(({ object, turn }) => (
            <li key={object} className={card} style={cardStyle}>
              <ObjectIcon id={object} />
              <span className="flex-1">{w.objects[object]}</span>
              <TurnIcon turn={turn} /> {w.turns[turn]}
            </li>
          ))}
        </ul>
      );
    case 'segments':
      return (
        <div className="flex justify-center gap-5 p-4" style={{ background: STEEL_DARK }}>
          {exhibit.digits.map((digit, i) => (
            <SegmentDigit key={i} on={digit} lit="#ff8a70" off="#3a3648" />
          ))}
        </div>
      );
    case 'numbers':
      return (
        <ul className="grid grid-cols-3 gap-2 text-center font-bold">
          {exhibit.items.map(({ color, digit }) => (
            <li
              key={color}
              className="border-3 py-1"
              style={{ background: PAINT[color].fill, color: PAINT[color].text, borderColor: INK }}
            >
              <span className="block text-2xl leading-tight">{digit}</span>
              {w.colors[color]}
            </li>
          ))}
        </ul>
      );
    case 'windows':
      return (
        <ol className="grid grid-cols-6 gap-1 p-2" style={{ background: '#12182c', color: PAPER }}>
          {exhibit.lit.map((lit, i) => (
            <li key={i} className="flex flex-col items-center gap-1 font-bold">
              <span
                aria-hidden
                className="flex h-12 w-full items-center justify-center gap-1 border-2"
                style={{ background: STEEL, borderColor: INK }}
              >
                {[0, 1].map((n) => (
                  <span
                    key={n}
                    className="h-5 w-2.5"
                    style={{ background: lit ? LIGHT : '#1b1928' }}
                  />
                ))}
              </span>
              {i + 1}
            </li>
          ))}
        </ol>
      );
    default:
      return null;
  }
}

/** What a thing shows: the picture, and the same in words for screen readers. */
export function ExhibitView({
  exhibit,
  locale,
  thingName,
}: {
  exhibit: Exhibit;
  locale: Locale;
  thingName: (id: string) => string;
}) {
  const lines = describe(exhibit, words[locale], thingName);
  if (SPOKEN.has(exhibit.type)) {
    return (
      <ul className="flex flex-col gap-2">
        {lines.map((line) => (
          <li key={line} className={cn(card, 'text-base font-medium')} style={cardStyle}>
            {line}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <>
      <div aria-hidden>
        <Picture exhibit={exhibit} locale={locale} thingName={thingName} />
      </div>
      <ul className="sr-only">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}
