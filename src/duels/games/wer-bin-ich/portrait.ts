import { PixelGrid } from '../../kit/pixel-art';
import { CLOTH, FACES, HAIR, SKIN, SWEATER } from './colors';
import { PEOPLE, type Person } from './people';

export const PORTRAIT_SIZE = 24;

/** Both halves of the face at once. */
function mirrored(grid: PixelGrid, points: readonly (readonly [number, number])[], color: string) {
  for (const [x, y] of points) {
    grid.set(x, y, color);
    grid.set(PORTRAIT_SIZE - 1 - x, y, color);
  }
}

function drawBody(grid: PixelGrid, person: Person) {
  const [cloth, shade] = SWEATER[person.sweater];
  grid.rect(6, 18, 12, 1, cloth);
  grid.rect(4, 19, 16, 1, cloth);
  grid.rect(3, 20, 18, 4, cloth);
  grid.rect(5, 22, 1, 2, shade);
  grid.rect(18, 22, 1, 2, shade);
  grid.rect(9, 18, 6, 2, shade);
}

function drawHairBehind(grid: PixelGrid, person: Person) {
  if (!person.hair) return;
  const [hair, light] = HAIR[person.hair];
  const long = person.traits.includes('long');
  const curly = person.traits.includes('curly');
  const bottom = long ? 21 : curly ? 12 : 10;
  if (curly) {
    grid.rect(4, 5, 16, bottom - 5, hair);
    for (let y = 5; y < bottom; y += 4) {
      grid.rect(3, y, 1, 2, hair);
      grid.rect(20, y, 1, 2, hair);
      mirrored(
        grid,
        [
          [4, y + 1],
          [5, y + 3],
        ],
        light,
      );
    }
  } else {
    grid.rect(5, 5, 14, bottom - 5, hair);
    if (long)
      mirrored(
        grid,
        [
          [5, 13],
          [5, 14],
          [5, 15],
          [6, 17],
          [6, 18],
        ],
        light,
      );
  }
}

function drawHead(grid: PixelGrid, person: Person) {
  const [skin, shade] = SKIN[person.skin]!;
  // With long hair the throat has to show, or the hair below the chin looks like a beard.
  if (person.traits.includes('long') && !person.traits.includes('beard')) {
    grid.rect(9, 16, 6, 5, skin);
    grid.rect(9, 16, 6, 2, shade);
  } else {
    grid.rect(10, 16, 4, 3, shade);
  }
  grid.rect(6, 10, 12, 3, skin);
  mirrored(grid, [[6, 12]], shade);
  grid.rect(7, 5, 10, 11, skin);
  grid.rect(8, 4, 8, 13, skin);
}

function drawFace(grid: PixelGrid, person: Person) {
  const [skin, shade] = SKIN[person.skin]!;
  const has = (trait: Person['traits'][number]) => person.traits.includes(trait);
  const [hair, light] = HAIR[person.hair ?? 'black'];

  if (has('beard')) {
    grid.rect(7, 12, 1, 4, hair);
    grid.rect(16, 12, 1, 4, hair);
    grid.rect(8, 13, 8, 5, hair);
    grid.rect(9, 18, 6, 1, hair);
    grid.rect(10, 12, 4, 1, skin);
    if (has('long'))
      mirrored(
        grid,
        [13, 14, 15, 16, 17].map((y) => [7, y] as const),
        FACES.outline,
      );
    mirrored(
      grid,
      [
        [9, 16],
        [11, 17],
      ],
      light,
    );
  }
  mirrored(
    grid,
    [
      [8, 8],
      [9, 8],
    ],
    person.hair === null || person.hair === 'blond' ? shade : hair,
  );
  mirrored(
    grid,
    [
      [9, 10],
      [9, 11],
    ],
    FACES.outline,
  );
  grid.rect(11, 12, 2, 1, shade);

  if (has('laugh')) {
    grid.rect(9, 14, 6, 1, FACES.white);
    grid.rect(9, 15, 6, 1, FACES.mouth);
    mirrored(grid, [[9, 15]], has('beard') ? hair : skin);
  } else {
    grid.rect(10, 15, 4, 1, has('beard') ? '#e08a7a' : FACES.mouth);
  }
  if (person.old && !has('beard'))
    mirrored(
      grid,
      [
        [7, 14],
        [8, 16],
      ],
      shade,
    );
  if (has('freckles'))
    mirrored(
      grid,
      [
        [7, 13],
        [9, 13],
        [8, 14],
      ],
      person.skin > 2 ? '#4f2a18' : '#a8542c',
    );
  if (has('glasses')) {
    for (const x of [6, 13]) {
      grid.rect(x, 8, 5, 5, FACES.outline);
      grid.rect(x + 1, 9, 3, 3, FACES.lens);
    }
    mirrored(
      grid,
      [
        [8, 10],
        [8, 11],
        [11, 10],
      ],
      FACES.outline,
    );
  }
}

function drawHairInFront(grid: PixelGrid, person: Person) {
  if (!person.hair) {
    if (!person.headwear) mirrored(grid, [[9, 5]], '#fff3d6');
    return;
  }
  const [hair, light] = HAIR[person.hair];
  if (person.traits.includes('curly')) {
    grid.rect(6, 2, 12, 4, hair);
    grid.rect(4, 3, 16, 3, hair);
    grid.rect(8, 1, 3, 1, hair);
    grid.rect(13, 1, 3, 1, hair);
    mirrored(
      grid,
      [
        [7, 6],
        [8, 6],
        [10, 6],
      ],
      hair,
    );
    mirrored(
      grid,
      [
        [6, 4],
        [9, 2],
        [10, 4],
        [8, 5],
      ],
      light,
    );
    return;
  }
  grid.rect(7, 2, 10, 1, hair);
  grid.rect(6, 3, 12, 3, hair);
  grid.rect(6, 6, 6, 1, hair);
  grid.rect(6, 7, 2, 1, hair);
  grid.rect(16, 6, 2, 2, hair);
  grid.rect(8, 3, 4, 1, light);
}

function drawHeadwear(grid: PixelGrid, person: Person, at: number) {
  const [cloth, shade] = CLOTH[at % CLOTH.length]!;
  switch (person.headwear) {
    case 'hat':
      grid.rect(7, 1, 10, 5, cloth);
      grid.rect(7, 4, 10, 1, shade);
      grid.rect(2, 6, 20, 1, cloth);
      grid.rect(3, 7, 18, 1, shade);
      return;
    case 'cap':
      grid.rect(7, 2, 10, 1, cloth);
      grid.rect(6, 3, 12, 4, cloth);
      grid.rect(11, 1, 2, 1, shade);
      grid.rect(11, 3, 2, 2, FACES.white);
      grid.rect(5, 6, 14, 1, shade);
      grid.rect(4, 7, 16, 1, shade);
      return;
    case 'beanie':
      grid.rect(10, 0, 4, 2, shade);
      grid.rect(7, 2, 10, 1, cloth);
      grid.rect(5, 3, 14, 3, cloth);
      grid.rect(5, 6, 14, 2, shade);
      for (let x = 6; x < 19; x += 2) grid.rect(x, 6, 1, 2, cloth);
      return;
    case 'turban':
      grid.rect(7, 0, 10, 1, cloth);
      grid.rect(5, 1, 14, 1, cloth);
      grid.rect(4, 2, 16, 5, cloth);
      grid.rect(5, 7, 4, 1, cloth);
      grid.rect(15, 7, 4, 1, cloth);
      for (let i = 0; i < 5; i++)
        mirrored(
          grid,
          [
            [5 + i, 6 - i],
            [8 + i, 6 - i],
          ],
          shade,
        );
      return;
    case 'headscarf':
      grid.rect(7, 1, 10, 1, cloth);
      grid.rect(5, 2, 14, 4, cloth);
      grid.rect(4, 5, 3, 13, cloth);
      grid.rect(17, 5, 3, 13, cloth);
      grid.rect(7, 6, 2, 1, cloth);
      grid.rect(15, 6, 2, 1, cloth);
      grid.rect(5, 16, 14, 4, cloth);
      grid.rect(7, 20, 10, 1, cloth);
      grid.rect(7, 18, 9, 1, shade);
      mirrored(
        grid,
        [
          [6, 8],
          [6, 9],
          [5, 12],
          [5, 13],
          [6, 15],
          [7, 16],
        ],
        shade,
      );
      return;
  }
}

function drawScarf(grid: PixelGrid) {
  grid.rect(6, 17, 12, 3, FACES.scarf);
  grid.rect(13, 20, 4, 4, FACES.scarf);
  for (const x of [7, 10, 13, 16]) grid.rect(x, 17, 1, 3, FACES.scarfDark);
  grid.rect(13, 21, 4, 1, FACES.scarfDark);
  grid.rect(13, 23, 4, 1, FACES.scarfDark);
}

export function drawPortrait(person: Person, at: number) {
  const grid = new PixelGrid(PORTRAIT_SIZE, PORTRAIT_SIZE);
  drawBody(grid, person);
  drawHairBehind(grid, person);
  drawHead(grid, person);
  drawFace(grid, person);
  drawHairInFront(grid, person);
  drawHeadwear(grid, person, at);
  if (person.traits.includes('scarf')) drawScarf(grid);
  if (person.traits.includes('earrings')) {
    grid.rect(5, 13, 1, 3, FACES.gold);
    grid.rect(18, 13, 1, 3, FACES.gold);
    mirrored(
      grid,
      [
        [4, 14],
        [6, 14],
      ],
      FACES.gold,
    );
    mirrored(grid, [[5, 14]], FACES.outline);
  }
  grid.outline(FACES.outline);
  for (let y = 0; y < PORTRAIT_SIZE; y++) {
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      if (!grid.get(x, y)) grid.set(x, y, y > 17 ? FACES.wallDark : FACES.wall);
    }
  }
  return grid.toArt();
}

export const PORTRAITS = PEOPLE.map(drawPortrait);
