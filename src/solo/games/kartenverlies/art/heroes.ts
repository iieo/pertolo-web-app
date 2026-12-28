import { type Look, paintPerson, PERSON_H, PERSON_W } from '@/components/pixel/art/people';
import { type Pixels, strip } from '@/components/pixel/art/pixels';

import type { HeroId } from '../data/types';
import { Brush, shade } from './brush';

const LOOKS: Record<HeroId, Look> = {
  runa: {
    skin: 0,
    hair: 2,
    style: 'braids',
    hat: 'none',
    outfit: 'coat',
    main: 'berry',
    second: 'honey',
    beard: false,
    glasses: false,
  },
  odo: {
    skin: 1,
    hair: 1,
    style: 'short',
    hat: 'cap',
    outfit: 'apron',
    main: 'tileBlue',
    second: 'timber',
    beard: true,
    glasses: false,
  },
  nela: {
    skin: 2,
    hair: 0,
    style: 'bob',
    hat: 'hood',
    outfit: 'vest',
    main: 'plum',
    second: 'iron',
    beard: false,
    glasses: false,
  },
};

/** Room for the stick with the lantern to the right of the person. */
export const HERO_W = PERSON_W + 14;
export const HERO_H = PERSON_H + 2;
/** Middle of the lantern, from the lower left corner. */
export const LANTERN = { x: PERSON_W + 7, y: 17 };

export function paintHero(id: HeroId, lit = true): Pixels {
  const person = paintPerson(LOOKS[id], 'front', 'stand');
  return strip(
    [0, 1].map((f) => {
      const p = new Brush(HERO_W, HERO_H);
      const x = LANTERN.x;
      const y = HERO_H - LANTERN.y + f;
      p.stroke([PERSON_W - 7, HERO_H - 14, x, y - 10], 'timber', 3, 2);
      p.rect(x, y - 8, 1, 4, shade('iron', 3));
      p.block(x - 4, y - 4, 9, 2, 'brass', 3).block(x - 4, y + 5, 9, 2, 'brass', 3);
      if (lit) p.glow(x - 3, y - 2, 7, 7, 'honey', 4).glow(x - 1, y - 1, 3, 5, 'honey', 5);
      else p.rect(x - 3, y - 2, 7, 7, shade('iron', 1));
      p.ink();
      for (let j = 0; j < PERSON_H; j++) {
        for (let i = 0; i < PERSON_W; i++) {
          const a = person.alpha(i + f * PERSON_W, j);
          if (a) p.set(i, j + 2, person.at(i + f * PERSON_W, j), a);
        }
      }
      return p;
    }),
  );
}
export function paintPortrait(id: HeroId): Pixels {
  const both = paintHero(id);
  const p = new Brush(HERO_W, HERO_H);
  p.blit(both, 0, 0);
  return p;
}
