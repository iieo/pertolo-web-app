import type { Run } from './engine';
import { type Fight, isBright } from './fight';
import type { Coach } from './fight-view';
import type { GameTexts } from './i18n';
import type { Progress } from './save';

const holds = (f: Fight, id: string) => f.hand.some((i) => f.cards[i]!.c === id);

/** The line above the hand. The lesson follows what people really do, not a fixed script. */
export function coachOf(
  run: Run,
  fight: Fight,
  progress: Progress,
  t: GameTexts,
  aiming: boolean,
): Coach | null {
  if (run.lesson && run.stats.fights === 0) {
    const l = t.lesson;
    if (fight.turn === 1) {
      if (fight.breath === 0) return { text: l.end, end: true };
      if (fight.played === 0)
        return aiming ? { text: l.target, foe: true } : { text: l.strike, cards: ['strike'] };
      if (fight.me.guard === 0 && holds(fight, 'cover')) return { text: l.cover, cards: ['cover'] };
      return { text: l.spark, cards: ['spark', 'strike', 'cover'] };
    }
    if (fight.turn === 2) {
      if (isBright(fight)) return { text: l.bright };
      if (holds(fight, 'wick')) return { text: l.light, cards: ['wick'] };
    }
    return { text: l.free };
  }
  if (fight.unrest === 1 && !progress.hints.includes('unrest')) return { text: t.hints.unrest };
  if (fight.turn === 1 && !progress.hints.includes('foe')) return { text: t.hints.foe };
  return null;
}
