import { afterEach, describe, expect, it, vi } from 'vitest';
import { box, GroundPainter, LAND } from './art/ground';
import { looksFor, lookFrom, paintPerson, paintWolf, PERSON_H, PERSON_W } from './art/people';
import { Pixels, SHINE, SOLID } from './art/pixels';
import { Atlas, ATLAS } from './engine/atlas';
import { Quality } from './engine/quality';
import { PERSON_TALL, planSeats, PLATE_HEIGHT } from './scenes/seats';

const NAMES = [
  'Anna',
  'Ben',
  'Clara',
  'David',
  'Emma',
  'Finn',
  'Greta',
  'Hugo',
  'Ida',
  'Jonas',
  'Karla',
  'Leo',
];

describe('seats', () => {
  const areas = [
    [390, 534],
    [390, 620],
    [360, 440],
    [594, 366],
    [928, 776],
    [768, 900],
  ] as const;
  for (const [w, h] of areas) {
    for (let n = 5; n <= 12; n++) {
      it(`${n} people fit into ${w}x${h} without covering each other`, () => {
        const { seats, unit } = planSeats(n, w, h);
        expect(seats).toHaveLength(n);
        for (const s of seats) {
          expect(s.px).toBeGreaterThan(20);
          expect(s.px).toBeLessThan(w - 20);
          expect(s.py - PERSON_TALL * unit).toBeGreaterThanOrEqual(-1);
          expect(s.py + PLATE_HEIGHT).toBeLessThanOrEqual(h + 1);
        }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const dx = Math.abs(seats[i]!.px - seats[j]!.px);
            const dy = Math.abs(seats[i]!.py - seats[j]!.py);
            expect(dx >= 40 || dy >= PLATE_HEIGHT + unit).toBe(true);
          }
        }
      });
    }
  }

  it('gives an answer for absurd sizes', () => {
    for (const s of planSeats(12, 60, 60).seats)
      expect(Number.isFinite(s.x + s.z + s.px + s.py)).toBe(true);
    expect(planSeats(0, 300, 300).seats).toHaveLength(1);
  });
});

describe('people', () => {
  it('look the same for the same seed', () => {
    expect(lookFrom('Anna')).toEqual(lookFrom('Anna'));
    expect(looksFor(NAMES)).toEqual(looksFor(NAMES));
  });

  it('are all different in a group', () => {
    expect(new Set(looksFor(NAMES).map((l) => JSON.stringify(l))).size).toBe(NAMES.length);
    const pictures = looksFor(NAMES).map((l) => paintPerson(l, 'front', 'stand').data.join());
    expect(new Set(pictures).size).toBe(NAMES.length);
  });

  it('paint every pose and side', () => {
    const look = lookFrom(7);
    for (const view of ['front', 'back'] as const) {
      for (const pose of ['stand', 'vote', 'sleep'] as const) {
        const p = paintPerson(look, view, pose);
        expect([p.w, p.h]).toEqual([PERSON_W * 2, PERSON_H]);
        expect(p.data.some((v, i) => i % 4 === 3 && (v === SOLID || v === SHINE))).toBe(true);
      }
    }
    expect(paintWolf().data.some((v) => v > 0)).toBe(true);
  });
});

describe('ground', () => {
  it('marks water and land', () => {
    const p = new GroundPainter({
      width: 6,
      depth: 4,
      base: 'grass',
      layers: [{ kind: 'water', inside: box(0, 0, 3, 2), rough: 0 }],
    });
    while (!p.work(50));
    const alpha = (x: number, y: number) => p.data[(y * p.w + x) * 4 + 3]!;
    expect(alpha(1, 1)).toBe(LAND);
    expect(alpha(p.w / 2, p.h / 2)).toBeLessThan(LAND);
  });
});

describe('atlas', () => {
  afterEach(() => vi.restoreAllMocks());

  it('paints once per key and never lets pictures overlap', () => {
    const atlas = new Atlas();
    const paint = vi.fn(() => new Pixels(20, 30));
    const first = atlas.add('a', paint);
    expect(atlas.add('a', paint)).toBe(first);
    expect(paint).toHaveBeenCalledTimes(1);
    const all = [first];
    for (let i = 0; i < 60; i++)
      all.push(atlas.add(`k${i}`, () => new Pixels(8 + ((i * 7) % 60), 8 + ((i * 13) % 50))));
    all.forEach((a, i) => {
      expect(a.x + a.w).toBeLessThanOrEqual(ATLAS);
      for (const b of all.slice(i + 1)) {
        expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(
          true,
        );
      }
    });
  });

  it('survives being full', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const atlas = new Atlas();
    for (let i = 0; i < 6; i++) atlas.add(`big${i}`, () => new Pixels(900, 300));
    expect(warn).toHaveBeenCalled();
    atlas.tidy();
    expect(atlas.add('small', () => new Pixels(4, 4)).w).toBe(4);
  });
});

describe('quality', () => {
  const run = (q: Quality, ms: number, frames: number) => {
    for (let i = 0; i < frames; i++) q.measure(ms);
  };

  it('stays at full size on fast devices', () => {
    const q = new Quality();
    run(q, 16.7, 600);
    expect([q.level, q.half]).toEqual([0, false]);
  });

  it('gets smaller step by step and then settles at 30 frames', () => {
    const q = new Quality();
    run(q, 40, 100);
    expect(q.level).toBe(1);
    run(q, 40, 600);
    expect([q.level, q.half]).toEqual([3, true]);
  });

  it('ignores pauses', () => {
    const q = new Quality();
    run(q, 5000, 200);
    expect(q.level).toBe(0);
  });
});
