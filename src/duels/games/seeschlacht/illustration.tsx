import { BeastPicture, TypeIcon } from './art';
import { SEA_DEEP, WOOD_LIGHT } from './colors';
import { Arrow } from './guide';

/** Two animals face to face, in between who is strong against whom. */
export function Illustration() {
  return (
    <div
      aria-hidden
      className="flex aspect-square w-full flex-col justify-between border-4 p-1.5 text-white"
      style={{ borderColor: WOOD_LIGHT, backgroundColor: SEA_DEEP }}
    >
      <BeastPicture id="shark" className="w-[62%] self-start" />
      <span className="flex items-center justify-center gap-1">
        <TypeIcon type="jaw" size={16} />
        <Arrow size={8} />
        <TypeIcon type="shell" size={16} />
      </span>
      <BeastPicture id="crab" flip className="w-[62%] self-end" />
    </div>
  );
}
