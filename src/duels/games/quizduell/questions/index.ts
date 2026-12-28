import { culture } from './culture';
import { food } from './food';
import { geography } from './geography';
import { history } from './history';
import { nature } from './nature';
import type { Question } from './question';
import { science } from './science';
import { sport } from './sport';
import { stage } from './stage';

export const CATEGORIES = [
  'geography',
  'nature',
  'history',
  'science',
  'culture',
  'stage',
  'sport',
  'food',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const QUESTIONS: Record<Category, readonly Question[]> = {
  geography,
  nature,
  history,
  science,
  culture,
  stage,
  sport,
  food,
};

/** One number per question over all categories, for the list of questions people already had. */
export function questionId(category: Category, index: number): number {
  return CATEGORIES.indexOf(category) * 100 + index;
}
