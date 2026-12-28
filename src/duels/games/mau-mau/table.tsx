'use client';

import { SuitIcon } from '../../kit/cards';
import type { Suit } from '../../kit/deck';
import { COLORS } from './colors';

const tile = (size: string, shapes: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} shape-rendering="crispEdges">${shapes}</svg>`,
  )}")`;

const WOOD = tile(
  'width="96" height="32"',
  `<path fill="${COLORS.wood}" d="M0 0h96v32H0z"/><path fill="${COLORS.woodLight}" d="M0 0h96v4H0z"/><path fill="${COLORS.woodDark}" d="M0 28h96v4H0zM16 12h28v4H16z"/><path fill="${COLORS.woodLight}" d="M60 20h20v4H60z"/>`,
);

const CLOTH = tile(
  'width="32" height="32"',
  `<path fill="${COLORS.cloth}" d="M0 0h32v32H0z"/><path fill="${COLORS.clothLight}" d="M4 4h4v4H4zM20 20h4v4h-4z"/><path fill="${COLORS.clothDark}" d="M20 4h4v4h-4zM4 20h4v4H4z"/>`,
);

/** Wooden table top with a cloth on it. The pixels keep their size, the cloth grows. */
export function TableTop() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 border-4 p-2"
      style={{ borderColor: COLORS.outline, backgroundImage: WOOD }}
    >
      <div
        className="h-full border-4"
        style={{ borderColor: COLORS.brassDark, backgroundImage: CLOTH }}
      />
    </div>
  );
}

/** Parchment sign on the table: the wished suit or the cards that have to be drawn. */
export function Sign({ suit, text }: { suit?: Suit; text?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 22 28" shapeRendering="crispEdges" className="block w-full">
      <path d="M2 1h18v1h1v24h-1v1H2v-1H1V2h1z" fill={COLORS.outline} />
      <path d="M2 2h18v24H2z" fill={COLORS.parchment} />
      <path d="M2 23h18v3H2zM18 2h2v21h-2z" fill={COLORS.parchmentDark} />
      <path d="M10 0h2v4h-2z" fill={COLORS.outline} />
      <path d="M10 1h2v2h-2z" fill={COLORS.brass} />
      {suit && (
        <g transform="translate(4 7)" shapeRendering="auto">
          <SuitIcon suit={suit} size={13} />
        </g>
      )}
      {text && (
        <text
          x="10.5"
          y="18"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill={COLORS.red}
          shapeRendering="auto"
        >
          {text}
        </text>
      )}
    </svg>
  );
}
