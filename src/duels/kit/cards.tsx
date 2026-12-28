'use client';

import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { boxPath, pixelPath } from './pixel-path';
import { type Card, type Rank, rankOf, type Suit, suitOf } from './deck';

const RED = '#A81E32';
const BLACK = '#241A30';
const PAPER = '#FFFBEF';

/** Symbols on a field of 12 by 12 squares, drawn 24 by 24. */
const SUIT_ROWS: Record<Suit, readonly string[]> = {
  hearts: [
    '............',
    '.###....###.',
    '#####..#####',
    '############',
    '############',
    '############',
    '.##########.',
    '..########..',
    '...######...',
    '....####....',
    '.....##.....',
    '............',
  ],
  diamonds: [
    '.....##.....',
    '....####....',
    '....####....',
    '...######...',
    '..########..',
    '.##########.',
    '.##########.',
    '..########..',
    '...######...',
    '....####....',
    '....####....',
    '.....##.....',
  ],
  spades: [
    '.....##.....',
    '....####....',
    '...######...',
    '..########..',
    '.##########.',
    '############',
    '############',
    '############',
    '.####..####.',
    '.....##.....',
    '....####....',
    '...######...',
  ],
  clubs: [
    '....####....',
    '...######...',
    '...######...',
    '...######...',
    '.##########.',
    '############',
    '############',
    '############',
    '.####..####.',
    '.....##.....',
    '....####....',
    '...######...',
  ],
};

const SUIT_PATHS: Record<Suit, string> = {
  hearts: pixelPath(SUIT_ROWS.hearts, '#', 2),
  diamonds: pixelPath(SUIT_ROWS.diamonds, '#', 2),
  spades: pixelPath(SUIT_ROWS.spades, '#', 2),
  clubs: pixelPath(SUIT_ROWS.clubs, '#', 2),
};

/** Head pieces of the court cards, 12 squares wide. */
const COURT_ROWS: Partial<Record<Rank, readonly string[]>> = {
  K: ['#....##....#', '##..####..##', '############', '############', '############'],
  Q: ['.....##.....', '#..#.##.#..#', '##.######.##', '############', '.##########.'],
  J: ['.........###', '...######.##', '..########..', '.##########.', '############'],
};

export const SUIT_NAMES: Record<Locale, Record<Suit, string>> = {
  de: { hearts: 'Herz', diamonds: 'Karo', spades: 'Pik', clubs: 'Kreuz' },
  en: { hearts: 'hearts', diamonds: 'diamonds', spades: 'spades', clubs: 'clubs' },
};

const RANK_NAMES: Record<Locale, Partial<Record<Rank, string>>> = {
  de: { J: 'Bube', Q: 'Dame', K: 'König', A: 'Ass' },
  en: { J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace' },
};

/** What stands in the corner: German decks use B, D, K, A. */
const RANK_SIGNS: Record<Locale, Partial<Record<Rank, string>>> = {
  de: { J: 'B', Q: 'D', K: 'K', A: 'A' },
  en: {},
};

/** "Herz Ass" or "Ace of hearts". */
export function cardName(card: Card, locale: Locale): string {
  const rank = RANK_NAMES[locale][rankOf(card)] ?? rankOf(card);
  const suit = SUIT_NAMES[locale][suitOf(card)];
  return locale === 'de' ? `${suit} ${rank}` : `${rank} of ${suit}`;
}

export function suitColor(suit: Suit): string {
  return suit === 'hearts' || suit === 'diamonds' ? RED : BLACK;
}

export function SuitIcon({ suit, size = 24, fill }: { suit: Suit; size?: number; fill?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      <path d={SUIT_PATHS[suit]} fill={fill ?? suitColor(suit)} />
    </svg>
  );
}

const CARD_EDGE = boxPath(0, 0, 80, 112, 3);
const CARD_PAPER = boxPath(2.5, 2.5, 75, 107, 2.5);

function CardFace({ card, locale }: { card: Card; locale: Locale }) {
  const suit = suitOf(card);
  const rank = rankOf(card);
  const color = suitColor(suit);
  const sign = RANK_SIGNS[locale][rank] ?? rank;
  const court = COURT_ROWS[rank];
  const corner = (
    <>
      <text
        x="7"
        y="26"
        fontSize="27"
        fontWeight="700"
        letterSpacing={sign.length > 1 ? -2 : 0}
        fill={color}
        style={{ fontSizeAdjust: 'none' }}
      >
        {sign}
      </text>
      <path d={SUIT_PATHS[suit]} fill={color} transform="translate(7 31) scale(0.7)" />
    </>
  );
  return (
    <svg
      aria-hidden
      viewBox="0 0 80 112"
      width="100%"
      height="100%"
      shapeRendering="crispEdges"
      className="block"
    >
      <path d={CARD_EDGE} fill={BLACK} />
      <path d={CARD_PAPER} fill={PAPER} />
      {corner}
      <g transform="rotate(180 40 56)">{corner}</g>
      {court ? (
        <g>
          <path d={boxPath(25, 33, 32, 46, 2)} fill={color} />
          <path d={pixelPath(court, '#', 2, 29, 40)} fill={PAPER} />
          <path d={SUIT_PATHS[suit]} fill={PAPER} transform="translate(32 54) scale(0.75)" />
        </g>
      ) : (
        <path d={SUIT_PATHS[suit]} fill={color} transform="translate(26 42) scale(1.25)" />
      )}
    </svg>
  );
}

const BACK_ROWS = [
  '.....#.....',
  '....#.#....',
  '...#...#...',
  '..#..#..#..',
  '.#..###..#.',
  '..#..#..#..',
  '...#...#...',
  '....#.#....',
  '.....#.....',
];
const BACK = pixelPath(BACK_ROWS, '#', 5, 12.5, 11) + pixelPath(BACK_ROWS, '#', 5, 12.5, 56);

function BackFace({ color }: { color: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 80 112"
      width="100%"
      height="100%"
      shapeRendering="crispEdges"
      className="block"
    >
      <path d={CARD_EDGE} fill={BLACK} />
      <path d={CARD_PAPER} fill={PAPER} />
      <path d={boxPath(6, 6, 68, 100, 2.5)} fill={color} />
      <path d={BACK} fill={PAPER} />
    </svg>
  );
}

/**
 * One playing card, 5 to 7. `card` null shows the back. Width comes from `width` (any CSS length).
 * With `onClick` it is a button; `selected` lifts it and adds a frame. Use `playable={false}` for
 * cards that can't be played: they are dimmed but stay focusable and readable.
 */
export function PlayingCard({
  card,
  width = '4rem',
  selected = false,
  playable = true,
  disabled = false,
  backColor = '#5B3A6E',
  label,
  onClick,
  locale,
  className,
}: {
  card: Card | null;
  width?: string;
  selected?: boolean;
  playable?: boolean;
  disabled?: boolean;
  backColor?: string;
  /** Overrides the spoken name, for example "Stapel, 12 Karten". */
  label?: string;
  onClick?: () => void;
  locale: Locale;
  className?: string;
}) {
  const name =
    label ?? (card ? cardName(card, locale) : locale === 'de' ? 'Verdeckte Karte' : 'Hidden card');
  const box = cn(
    'block aspect-5/7 shrink-0 overflow-visible transition-transform duration-150 motion-reduce:transition-none',
    selected && '-translate-y-3 outline-4 outline-white outline-solid',
    !playable && 'brightness-60',
    className,
  );
  const face = card ? <CardFace card={card} locale={locale} /> : <BackFace color={backColor} />;
  if (!onClick) {
    return (
      <span role="img" aria-label={name} className={box} style={{ width }}>
        {face}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={selected}
      aria-disabled={!playable || undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        box,
        'touch-manipulation focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white',
      )}
      style={{ width }}
    >
      {face}
    </button>
  );
}
