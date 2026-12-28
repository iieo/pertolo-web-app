import { COLORS } from './colors';

const tile = (width: number, height: number, shapes: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" shape-rendering="crispEdges">${shapes}</svg>`,
  )}")`;

const WOOD = tile(
  96,
  32,
  `<path fill="${COLORS.wood}" d="M0 0h96v32H0z"/><path fill="${COLORS.woodLight}" d="M0 0h96v4H0zM60 20h20v4H60z"/><path fill="${COLORS.woodDark}" d="M0 28h96v4H0zM16 12h28v4H16z"/>`,
);

/** Cloth with small pixel waves. */
const CLOTH = tile(
  64,
  48,
  `<path fill="${COLORS.cloth}" d="M0 0h64v48H0z"/><path fill="${COLORS.clothLight}" d="M8 12h4V8h8v4h4v4h-4v-4h-8v4H8zM40 36h4v-4h8v4h4v4h-4v-4h-8v4h-4z"/><path fill="${COLORS.clothDark}" d="M8 16h4v4H8zM20 16h4v4h-4zM40 40h4v4h-4zM52 40h4v4h-4z"/>`,
);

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

function Ring({ lost }: { lost: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges">
      <path
        fillRule="evenodd"
        fill={COLORS.outline}
        d="M3 0h6v1h2v2h1v6h-1v2H9v1H3v-1H1V9H0V3h1V1h2zM5 4v1H4v2h1v1h2V7h1V5H7V4z"
      />
      <path
        fillRule="evenodd"
        fill={lost ? COLORS.lost : COLORS.ring}
        d="M3 1h6v1h1v1h1v6h-1v1H9v1H3v-1H2V9H1V3h1V2h1zM4 3v1H3v4h1v1h4V8h1V4H8V3z"
      />
      {!lost && <path fill={COLORS.ringLight} d="M5 1h2v2H5zM5 9h2v2H5zM1 5h2v2H1zM9 5h2v2H9z" />}
    </svg>
  );
}

function Waves() {
  return (
    <svg aria-hidden viewBox="0 0 24 12" width="48" height="24" shapeRendering="crispEdges">
      <path
        fill={COLORS.foam}
        d="M0 4h2V2h4v2h2v2h2V4h2V2h4v2h2v2h2V4h2V2h2v2h-2v2h-2v2h-2V6h-2V4h-4v2h-2v2H8V6H6V4H2v2H0zM0 9h4v2H0zM10 9h4v2h-4zM20 9h4v2h-4z"
      />
    </svg>
  );
}

/** Life rings that are left, or waves for a person without any. */
export function Lives({ left, start, label }: { left: number; start: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex items-center gap-1">
      {left > 0 ? (
        Array.from({ length: start }, (_, i) => <Ring key={i} lost={i >= left} />)
      ) : (
        <Waves />
      )}
    </span>
  );
}
