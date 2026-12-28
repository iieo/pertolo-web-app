'use client';

import { useEffect, useRef, useState } from 'react';

import type { Pixels } from '@/components/pixel/art/pixels';
import { ActionButton } from '@/duels/kit/ui';
import { sheetClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { sheetOf } from './art/canvas';
import { FOE_FRAMES, paintFoe } from './art/foes';
import { paintPortrait } from './art/heroes';
import { paintIcon } from './art/icons';
import { cardDef } from './data/cards';
import type { CardRef, CardType, HeroId } from './data/types';
import { costOf, type Fight, type Foe } from './fight';
import { gameTexts } from './i18n';
import { gistOf, nameOf, partsOf } from './text';
import { WORDS } from './words';

export const focusRing = 'focus-visible:outline-3 focus-visible:outline-offset-2';

/** A painted picture. Decoration, the text next to it says the same. */
function Picture({
  id,
  paint,
  frames = 1,
  scale,
  className,
}: {
  id: string;
  paint: () => Pixels;
  frames?: number;
  scale: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const sheet = sheetOf(id, paint);
    canvas.width = sheet.width / frames;
    canvas.height = sheet.height;
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
    // The painter belongs to the id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, frames, scale]);
  return (
    <canvas
      ref={ref}
      width={1}
      height={1}
      aria-hidden="true"
      className={cn('shrink-0 [image-rendering:pixelated]', className)}
    />
  );
}
export const Icon = ({
  name,
  scale = 1,
  className,
}: {
  name: string;
  scale?: number;
  className?: string;
}) => (
  <Picture id={`icon:${name}`} paint={() => paintIcon(name)} scale={scale} className={className} />
);
export const FoePicture = ({
  id,
  scale = 1,
  className,
}: {
  id: string;
  scale?: number;
  className?: string;
}) => (
  <Picture
    id={`foe:${id}`}
    paint={() => paintFoe(id)}
    frames={FOE_FRAMES}
    scale={scale}
    className={className}
  />
);
export const HeroPicture = ({
  id,
  scale = 1,
  className,
}: {
  id: HeroId;
  scale?: number;
  className?: string;
}) => (
  <Picture id={`face:${id}`} paint={() => paintPortrait(id)} scale={scale} className={className} />
);

/** Card and enemy texts: words that can be looked up are bold, changed numbers have an arrow. */
export function RichText({ text, locale }: { text: string; locale: Locale }) {
  return (
    <>
      {partsOf(text).map((part, i) => {
        if (typeof part === 'string') return part;
        if ('word' in part) return <b key={i}>{WORDS[part.word].name[locale]}</b>;
        const up = part.now > part.base;
        return (
          <b key={i} className={up ? 'text-[#1f5a2c]' : 'text-[#9a1f33]'}>
            {part.now}
            <span aria-hidden="true">{up ? '\u2191' : '\u2193'}</span>
          </b>
        );
      })}
    </>
  );
}

const FACES: Record<CardType, string> = {
  attack: '[--face:#e9b8a2]',
  skill: '[--face:#b9d0d6]',
  power: '[--face:#ecd088]',
  burden: '[--face:#9d93a6]',
};
export const cardFace = (ref: CardRef) => FACES[cardDef(ref.c).type];

/** Breath in the corner of a card. */
export function Cost({ card, short = false }: { card: CardRef; short?: boolean }) {
  const cost = costOf(card);
  if (cost === null) return null;
  return (
    <span
      className={cn(
        'flex size-6 items-center justify-center bg-[#1d4a63] text-base leading-none font-bold text-white',
        short && 'text-[#ffb9a8] underline',
      )}
    >
      {cost}
    </span>
  );
}

/** A card as a tile: picture, breath and its first numbers. Its text stands somewhere else. */
export function CardTile({
  card,
  locale,
  label,
  fight,
  target,
  tall = false,
  dim = false,
  short = false,
  selected = false,
  glows = false,
  className,
  ...props
}: {
  card: CardRef;
  locale: Locale;
  label: string;
  fight?: Fight;
  target?: Foe;
  tall?: boolean;
  dim?: boolean;
  short?: boolean;
  selected?: boolean;
  /** The lesson points at it. */
  glows?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const gist = gistOf(card, fight, target).slice(0, tall ? 3 : 1);
  return (
    <button
      type="button"
      aria-label={label}
      lang={locale}
      className={cn(
        sheetClass,
        cardFace(card),
        focusRing,
        'flex min-w-0 cursor-pointer flex-col items-center p-1 [--step:2px]',
        tall ? 'justify-between pb-1.5' : 'justify-end',
        dim && 'brightness-[0.68]',
        selected && 'z-10 -translate-y-1.5 [--line:var(--px-honey)] [--step:3px]',
        glows && '-translate-y-1.5 [--line:var(--px-honey)] [--step:4px]',
        className,
      )}
      {...props}
    >
      <span className="absolute top-0.5 left-0.5">
        <Cost card={card} short={short} />
      </span>
      {card.u && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-1 text-base leading-none font-bold"
        >
          +
        </span>
      )}
      <Icon name={card.c} scale={tall ? 2 : 1.4} className={tall ? 'mt-5' : 'mt-0.5 ml-5'} />
      <span className="flex flex-col items-start">
        {gist.map((g, i) => (
          <span key={i} className="flex items-center gap-0.5 text-base leading-[1.15rem] font-bold">
            <Icon name={g.icon} scale={0.8} />
            {g.text}
          </span>
        ))}
      </span>
    </button>
  );
}

/** Name, breath and kind in one line, the text below. */
export function CardFacts({
  card,
  locale,
  text,
  extra,
}: {
  card: CardRef;
  locale: Locale;
  text: string;
  extra?: React.ReactNode;
}) {
  const t = gameTexts[locale];
  return (
    <span className="block min-w-0 text-left">
      {/* The kind of card drops out of sight when the name needs the whole line. */}
      <span className="flex max-h-6 flex-wrap items-center gap-x-2 overflow-hidden leading-6">
        <Cost card={card} />
        <span className="max-w-[calc(100%-2.25rem)] truncate font-bold">
          {nameOf(card, locale)}
        </span>
        <span className="ml-auto shrink-0">{extra ?? t.types[cardDef(card.c).type]}</span>
      </span>
      <span className="mt-0.5 block leading-[1.3rem]">
        <RichText text={text} locale={locale} />
      </span>
    </span>
  );
}

/** Pages of tiles, so nothing ever has to scroll. */
export function CardGrid({
  cards,
  locale,
  label,
  selected,
  onSelect,
  may,
  rows = 4,
}: {
  cards: readonly CardRef[];
  locale: Locale;
  label: (card: CardRef) => string;
  selected: number | null;
  onSelect: (index: number) => void;
  may?: (card: CardRef) => boolean;
  rows?: number;
}) {
  const t = gameTexts[locale];
  const size = rows * 5;
  const pages = Math.max(1, Math.ceil(cards.length / size));
  const [page, setPage] = useState(0);
  const now = Math.min(page, pages - 1);
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1.5">
        {cards.slice(now * size, (now + 1) * size).map((card, i) => {
          const index = now * size + i;
          return (
            <CardTile
              key={index}
              card={card}
              locale={locale}
              label={label(card)}
              className="h-[3.9rem]"
              disabled={may && !may(card)}
              dim={may && !may(card)}
              aria-pressed={selected === index}
              selected={selected === index}
              onClick={() => onSelect(index)}
            />
          );
        })}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between gap-2">
          <ActionButton
            variant="plain"
            aria-label={t.prevPage}
            disabled={now === 0}
            onClick={() => setPage(now - 1)}
          >
            {'\u2190'}
          </ActionButton>
          <span>{t.pages(now + 1, pages)}</span>
          <ActionButton
            variant="plain"
            aria-label={t.nextPage}
            disabled={now === pages - 1}
            onClick={() => setPage(now + 1)}
          >
            {'\u2192'}
          </ActionButton>
        </div>
      )}
    </div>
  );
}

export function Bar({
  value,
  max,
  loss = 0,
  withMax = false,
  className,
}: {
  value: number;
  max: number;
  loss?: number;
  withMax?: boolean;
  className?: string;
}) {
  const part = (n: number) => `${Math.max(0, Math.min(100, (n / max) * 100))}%`;
  return (
    <span className={cn('relative block h-5 w-full bg-[#140f22] ring-2 ring-[#140f22]', className)}>
      <span className="absolute inset-y-0 left-0 bg-[#b4364b]" style={{ width: part(value) }} />
      {loss > 0 && (
        <span
          className="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,#fff_0_3px,#b4364b_3px_6px)]"
          style={{ left: part(value - loss), width: part(Math.min(loss, value)) }}
        />
      )}
      <span className="absolute inset-0 flex items-center justify-center text-base leading-none font-bold text-white [text-shadow:0_0_3px_#000,0_0_3px_#000]">
        <span className={cn(loss > 0 && 'bg-[#140f22]/75 px-1')}>
          {value}
          {withMax && ` / ${max}`}
        </span>
      </span>
    </span>
  );
}
