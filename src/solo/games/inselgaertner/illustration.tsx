import { type Island, type Kind, SIDES } from './engine';
import { FlatIsland } from './parts';

const RING: readonly (Kind | null)[] = [
  'house',
  'tree',
  'pond',
  'tree',
  'flowers',
  null,
  'lantern',
];
const cells = [[0, 0], ...SIDES].map(([q, r]) => ({
  q: q!,
  r: r!,
  ground: 'grass' as const,
  season: 0,
}));
const island: Island = { cells, around: [] };
const UNIT = 19;
const spots = cells.map(({ q, r }) => ({
  x: 48 + Math.sqrt(3) * (q + r / 2) * UNIT,
  y: 48 + 1.5 * r * UNIT,
}));

/** A house with everything it likes around it. */
export function Illustration() {
  return (
    <span
      aria-hidden
      className="relative flex size-full items-center justify-center overflow-hidden bg-[#2b7390]"
    >
      <span className="relative block size-24">
        <FlatIsland
          island={island}
          board={RING}
          season={0}
          spots={spots}
          size={{ x: Math.sqrt(3) * UNIT, y: 1.5 * UNIT }}
        />
      </span>
    </span>
  );
}
