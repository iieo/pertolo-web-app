import { type PixelArt, PixelGrid, PixelImage } from '../../kit/pixel-art';
import { BOARD, GEM_COLORS } from './colors';

/** One shape per colour, so nobody has to tell colours apart. */
const SHAPES: readonly (readonly string[])[] = [
  // circle
  [
    '....####....',
    '..########..',
    '.##########.',
    '.##########.',
    '############',
    '############',
    '############',
    '############',
    '.##########.',
    '.##########.',
    '..########..',
    '....####....',
  ],
  // square
  [
    '............',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '.##########.',
    '............',
  ],
  // triangle
  [
    '.....##.....',
    '.....##.....',
    '....####....',
    '....####....',
    '...######...',
    '...######...',
    '..########..',
    '..########..',
    '.##########.',
    '.##########.',
    '############',
    '############',
  ],
  // diamond
  [
    '.....##.....',
    '....####....',
    '...######...',
    '..########..',
    '.##########.',
    '############',
    '############',
    '.##########.',
    '..########..',
    '...######...',
    '....####....',
    '.....##.....',
  ],
  // star
  [
    '.....##.....',
    '.....##.....',
    '....####....',
    '############',
    '############',
    '.##########.',
    '..########..',
    '..########..',
    '.##########.',
    '.####..####.',
    '###......###',
    '##........##',
  ],
  // cross
  [
    '....####....',
    '....####....',
    '....####....',
    '....####....',
    '############',
    '############',
    '############',
    '############',
    '....####....',
    '....####....',
    '....####....',
    '....####....',
  ],
  // moon
  [
    '....#####...',
    '..######....',
    '.######.....',
    '.#####......',
    '#####.......',
    '#####.......',
    '#####.......',
    '#####......#',
    '.#####....##',
    '.##########.',
    '..########..',
    '....####....',
  ],
  // heart
  [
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
];

function drawGem(index: number): PixelArt {
  const rows = SHAPES[index] ?? [];
  const [face, light, dark] = GEM_COLORS[index] ?? GEM_COLORS[0]!;
  const grid = new PixelGrid(14, 14);
  const filled = (x: number, y: number) => rows[y]?.[x] === '#';
  rows.forEach((row, y) =>
    [...row].forEach((_, x) => {
      if (!filled(x, y)) return;
      const lit = !filled(x, y - 1) || !filled(x - 1, y);
      const shaded = !filled(x, y + 1) || !filled(x + 1, y);
      grid.set(x + 1, y + 1, shaded ? dark : lit ? light : face);
    }),
  );
  grid.outline(BOARD.outline);
  return grid.toArt();
}

const GEMS = GEM_COLORS.map((_, index) => drawGem(index));

export function Gem({ index, className }: { index: number; className?: string }) {
  const art = GEMS[index];
  return art ? <PixelImage art={art} className={className} /> : null;
}

function drawPeg(rows: readonly string[]) {
  const grid = new PixelGrid(8, 8);
  grid.sprite(rows, { X: BOARD.exact, D: BOARD.exactDark, O: BOARD.partial, K: BOARD.outline });
  return grid.toArt();
}

const PEGS = {
  exact: drawPeg([
    '........',
    '.XXXXXX.',
    '.XXXXXX.',
    '.XXXXXX.',
    '.XXXXXX.',
    '.XXXXXX.',
    '.DDDDDD.',
    '........',
  ]),
  partial: drawPeg([
    '........',
    '..OOOO..',
    '.OO..OO.',
    '.O....O.',
    '.O....O.',
    '.OO..OO.',
    '..OOOO..',
    '........',
  ]),
  none: drawPeg([
    '........',
    '........',
    '........',
    '...KK...',
    '...KK...',
    '........',
    '........',
    '........',
  ]),
};

/** Full brass square: right place. Open ring: right colour, other place. Small dot: nothing. */
export function Peg({ kind, className }: { kind: keyof typeof PEGS; className?: string }) {
  return <PixelImage art={PEGS[kind]} className={className} />;
}
