import { SEAT_COLORS, SEAT_DARK, SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import { ANIMALS } from './animals';
import { COLORS } from './colors';

const FRAME = 'M3 0H27V1H29V3H30V27H29V29H27V30H3V29H1V27H0V3H1V1H3Z';
const FACE = 'M3 1H27V2H28V3H29V27H28V28H27V29H3V28H2V27H1V3H2V2H3Z';

/** Waves on the back, drawn once. */
const WAVES = [6, 12, 18, 24]
  .flatMap((y, row) =>
    [0, 1, 2, 3].map((i) => {
      const x = 3 + i * 7 - (row % 2) * 3;
      return x < 3 || x > 24 ? '' : `M${x} ${y}h1v-1h2v1h1v1h-1v-1h-2v1h-1z`;
    }),
  )
  .join('');

export function CardBack() {
  return (
    <svg aria-hidden viewBox="0 0 30 30" shapeRendering="crispEdges" className="h-full w-full">
      <path d={FRAME} fill={COLORS.outline} />
      <path d={FACE} fill={COLORS.backLight} />
      <path d="M2 4H28V28H27V29H3V28H2Z" fill={COLORS.backDark} />
      <path d="M2 3H28V27H2Z" fill={COLORS.back} />
      <path d={WAVES} fill={COLORS.backLight} />
    </svg>
  );
}

export function CardFace({
  animal,
  owner = null,
  mark = false,
}: {
  animal: number;
  /** Found cards lie on the colour of the finder and carry their mark. */
  owner?: Seat | null;
  mark?: boolean;
}) {
  return (
    <svg aria-hidden viewBox="0 0 30 30" shapeRendering="crispEdges" className="h-full w-full">
      <path d={FRAME} fill={mark ? '#FFFFFF' : COLORS.outline} />
      <path d={FACE} fill={owner === null ? COLORS.paperShade : SEAT_DARK[owner]} />
      <path
        d="M3 2H27V3H28V26H27V27H3V26H2V3H3Z"
        fill={owner === null ? COLORS.paperLight : SEAT_COLORS[owner]}
      />
      <g transform="translate(3 3)" opacity={owner === null ? 1 : 0.55}>
        {ANIMALS[animal]!.map(({ color, path }) => (
          <path key={color} d={path} fill={color} />
        ))}
      </g>
      {owner !== null && (
        <g transform="translate(23.5 23.5)">
          <SeatShape seat={owner} r={5} fill={COLORS.outline} />
          <SeatShape seat={owner} r={3} fill={COLORS.paperLight} />
        </g>
      )}
    </svg>
  );
}

export function Illustration() {
  const cards = [null, 1, null, 3, null, 1, null, null];
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {cards.map((animal, i) => (
        <div key={i} className="aspect-square">
          {animal === null ? <CardBack /> : <CardFace animal={animal} mark={animal === 1} />}
        </div>
      ))}
    </div>
  );
}
