import { createRandom, seedOf, shuffled } from '../../kit/random';
import { greedyBot, type Kind, type Plan, playOut, scoreOf } from './engine';

export interface IslandLevel {
  id: string;
  name: { de: string; en: string };
  plan: Plan;
  /** Points for one, two and three stars, measured with bots. */
  goals: readonly [number, number, number];
  /** Stars needed on the islands before. */
  needs: number;
}

const base = { seasons: 4, perSeason: 7, start: 12, grow: 7, rocks: 2, springs: 1, stretch: 0 };

export const ISLANDS: readonly IslandLevel[] = [
  {
    id: 'a',
    name: { de: 'Krümel', en: 'Crumb' },
    needs: 0,
    goals: [60, 76, 90],
    plan: {
      ...base,
      seasons: 3,
      perSeason: 6,
      start: 10,
      grow: 6,
      rocks: 0,
      springs: 0,
      kinds: ['tree', 'flowers', 'house'],
    },
  },
  {
    id: 'b',
    name: { de: 'Honigbucht', en: 'Honey Cove' },
    needs: 1,
    goals: [72, 92, 104],
    plan: {
      ...base,
      seasons: 3,
      rocks: 1,
      springs: 0,
      kinds: ['tree', 'flowers', 'house', 'hive'],
    },
  },
  {
    id: 'c',
    name: { de: 'Quellgrund', en: 'Springwell' },
    needs: 2,
    goals: [105, 130, 146],
    plan: { ...base, rocks: 2, springs: 2, start: 13, kinds: ['tree', 'flowers', 'house', 'pond'] },
  },
  {
    id: 'd',
    name: { de: 'Goldähre', en: 'Golden Ear' },
    needs: 4,
    goals: [78, 102, 118],
    plan: { ...base, rocks: 1, springs: 1, kinds: ['tree', 'flowers', 'field', 'mill'] },
  },
  {
    id: 'e',
    name: { de: 'Lange Bank', en: 'Long Bank' },
    needs: 6,
    goals: [95, 124, 138],
    plan: { ...base, stretch: 0.6, kinds: ['tree', 'flowers', 'hive', 'house', 'pond'] },
  },
  {
    id: 'f',
    name: { de: 'Laternenfels', en: 'Lantern Rock' },
    needs: 8,
    goals: [98, 122, 137],
    plan: {
      ...base,
      rocks: 3,
      springs: 0,
      start: 13,
      kinds: ['lantern', 'tree', 'flowers', 'house', 'field'],
    },
  },
  {
    id: 'g',
    name: { de: 'Summerland', en: 'Humming Land' },
    needs: 10,
    goals: [95, 120, 132],
    plan: { ...base, kinds: ['hive', 'flowers', 'field', 'mill', 'lantern'] },
  },
  {
    id: 'h',
    name: { de: 'Seeblick', en: 'Lakeview' },
    needs: 12,
    goals: [95, 124, 138],
    plan: {
      ...base,
      rocks: 2,
      springs: 3,
      start: 14,
      stretch: 0.3,
      kinds: ['pond', 'house', 'tree', 'lantern', 'flowers', 'hive'],
    },
  },
  {
    id: 'i',
    name: { de: 'Windwinkel', en: 'Windy Nook' },
    needs: 15,
    goals: [92, 124, 136],
    plan: {
      ...base,
      seasons: 5,
      start: 11,
      grow: 6,
      perSeason: 6,
      kinds: ['mill', 'field', 'house', 'pond', 'tree', 'flowers'],
    },
  },
  {
    id: 'j',
    name: { de: 'Abendstern', en: 'Evening Star' },
    needs: 18,
    goals: [88, 120, 134],
    plan: {
      ...base,
      seasons: 5,
      start: 13,
      grow: 6,
      perSeason: 6,
      rocks: 3,
      springs: 2,
      kinds: ['tree', 'flowers', 'hive', 'house', 'pond', 'field', 'mill', 'lantern'],
    },
  },
];

const EXTRAS: readonly Kind[] = ['hive', 'pond', 'field', 'mill', 'lantern'];

/** Every day another mix. Fields and mill only come together. */
export function dailyPlan(seed: number): Plan {
  const random = createRandom(seedOf('daily', seed));
  const picked = shuffled(random, EXTRAS).slice(0, 2);
  if (picked.includes('mill') !== picked.includes('field'))
    picked.push(picked.includes('mill') ? 'field' : 'mill');
  return {
    ...base,
    rocks: picked.includes('pond') ? 2 : 1,
    springs: picked.includes('pond') ? 2 : 1,
    stretch: random() * 0.6,
    kinds: ['tree', 'flowers', 'house', ...picked],
  };
}

/** What a neighbour who always takes the most points reaches, and a bit more or less. */
export function goalsFor(seed: number, plan: Plan): readonly [number, number, number] {
  const scores = [1, 2, 3].map((n) => scoreOf(playOut(seed, plan, greedyBot, n)));
  const middle = scores.sort((a, b) => a - b)[1]!;
  return [Math.round(middle * 0.75), middle, Math.round(middle * 1.08)];
}

export const starsFor = (score: number, goals: readonly number[]): number =>
  goals.filter((goal) => score >= goal).length;
