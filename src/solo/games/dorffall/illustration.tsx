import { PixelPerson } from '@/components/pixel/PixelPerson';

import { PEOPLE, PLACES } from './cast';
import { PlaceIcon } from './parts';

/** Two people who both claim to have been at the inn. */
export function Illustration() {
  return (
    <span aria-hidden className="flex size-full items-end justify-around bg-[#3a2a3f] px-1">
      {[8, 9].map((i) => (
        <span key={i} className="flex flex-col items-center gap-1">
          <span className="relative bg-(--px-parchment) p-1 after:absolute after:-bottom-1 after:left-1/2 after:size-2 after:-translate-x-1/2 after:rotate-45 after:bg-(--px-parchment)">
            <PlaceIcon place={PLACES[i === 8 ? 1 : 3]!} />
          </span>
          <PixelPerson seed={PEOPLE[i]!.figure} scale={1.3} />
        </span>
      ))}
    </span>
  );
}
