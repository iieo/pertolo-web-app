import { COLORS } from './colors';
import {
  CHANCE,
  FIVE_KIND,
  FOUR_KIND,
  FULL_HOUSE,
  LARGE_STRAIGHT,
  SMALL_STRAIGHT,
  THREE_KIND,
} from './engine';

/** Left, middle and right (or top, middle, bottom) pip on a die of 14 x 14 pixels. */
const PLACE = { a: 3, b: 6, c: 9 } as const;

/** Column and row of every pip. */
const PIPS: readonly (readonly string[])[] = [
  ['bb'],
  ['aa', 'cc'],
  ['aa', 'bb', 'cc'],
  ['aa', 'ca', 'ac', 'cc'],
  ['aa', 'ca', 'bb', 'ac', 'cc'],
  ['aa', 'ca', 'ab', 'cb', 'ac', 'cc'],
];

/** Heights of the five bars that stand for a combination. */
const BARS: Record<number, readonly number[]> = {
  [THREE_KIND]: [5, 5, 5, 0, 0],
  [FOUR_KIND]: [5, 5, 5, 5, 0],
  [FULL_HOUSE]: [3, 3, 7, 7, 7],
  [SMALL_STRAIGHT]: [2, 4, 6, 8, 0],
  [LARGE_STRAIGHT]: [1, 3, 5, 7, 9],
  [FIVE_KIND]: [7, 7, 7, 7, 7],
};

/** Small pixel picture of a field: a die face, or five bars for the five dice. */
export function FieldIcon({ field, x, y }: { field: number; x?: number; y?: number }) {
  const pips = PIPS[field];
  const bars = BARS[field];
  return (
    <svg
      aria-hidden
      x={x}
      y={y}
      viewBox={pips ? '0 0 14 14' : '0 0 11 11'}
      width="22"
      height="22"
      shapeRendering="crispEdges"
      className="shrink-0"
    >
      {pips && (
        <>
          <path d="M1 0H13V1H14V13H13V14H1V13H0V1H1Z" fill={COLORS.outline} />
          <path d="M1 1H13V13H1Z" fill="#FFF9E8" />
          <path d="M1 12H13V13H1Z" fill={COLORS.paperShade} />
          {pips.map((pip) => (
            <rect
              key={pip}
              x={PLACE[pip[0] as 'a']}
              y={PLACE[pip[1] as 'a']}
              width="2"
              height="2"
              fill={COLORS.ink}
            />
          ))}
        </>
      )}
      {bars?.map((height, i) => (
        <rect
          key={i}
          x={i * 2 + 1}
          y={10 - Math.max(1, height)}
          width="1"
          height={Math.max(1, height)}
          fill={height === 0 ? COLORS.line : COLORS.ink}
        />
      ))}
      {field === CHANCE && (
        <path d="M3 1H8V2H9V5H8V6H7V7H6V8H5V5H7V3H4V4H2V2H3ZM5 9H6V10H5Z" fill={COLORS.ink} />
      )}
    </svg>
  );
}

/** Five dice that make a full house, and the line of the sheet they score on. */
export function Illustration() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 124 76"
      shapeRendering="crispEdges"
      className="block h-auto w-full"
    >
      {[3, 3, 5, 5, 5].map((value, i) => (
        <FieldIcon key={i} field={value - 1} x={1 + i * 25} y={4} />
      ))}
      <path d="M8 34H116V74H8Z" fill={COLORS.outline} />
      <path d="M10 36H114V72H10Z" fill={COLORS.paper} />
      <path d="M10 36H114V54H10Z" fill={COLORS.lantern} />
      <path d="M10 54H114V55H10ZM76 36H77V72H76Z" fill={COLORS.line} />
      <g transform="translate(16 38)">
        <Bars field={FULL_HOUSE} />
      </g>
      <g transform="translate(16 56)">
        <Bars field={SMALL_STRAIGHT} />
      </g>
      {[
        [49, '25'],
        [67, '30'],
      ].map(([y, points]) => (
        <text
          key={points}
          x="95"
          y={y}
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill={COLORS.ink}
          shapeRendering="auto"
        >
          {points}
        </text>
      ))}
    </svg>
  );
}

function Bars({ field }: { field: number }) {
  return BARS[field]!.map((height, i) => (
    <rect
      key={i}
      x={i * 8}
      y={14 - Math.max(1, height) * 1.5}
      width="5"
      height={Math.max(1, height) * 1.5}
      fill={height === 0 ? COLORS.line : COLORS.ink}
    />
  ));
}
