import { createRandom, type SavableRandom } from '../../kit/random';
import {
  BAIT_PRICE,
  BAITS,
  type BaitId,
  FISH_IDS,
  fishOf,
  type FishId,
  GEAR,
  PRICE,
  type Reach,
} from './data';
import {
  bite,
  type Bite,
  calmHand,
  chances,
  type Fight,
  isAround,
  maxReach,
  openPlaces,
  startFight,
  stepFight,
} from './engine';
import save, {
  castOff,
  buyBait,
  buyGear,
  goTo,
  land,
  lose,
  momentOf,
  type Progress,
  spotOf,
  told,
  tooBig,
  wait,
} from './save';

/** Players made of rules, only for tests: is every fish reachable, and is the money right? */

const DT = 1 / 60;

/** `late` seconds pass before the hand follows. `deaf` never lets go. */
export function playFight(
  caught: Bite,
  levels: Progress['levels'],
  late: number,
  deaf = false,
): Fight {
  const f = startFight(caught, levels);
  const wishes: boolean[] = [];
  while (!f.over && f.time < 180) {
    wishes.push(deaf || f.phase !== 'run');
    stepFight(f, wishes[Math.max(0, wishes.length - 1 - Math.round(late / DT))]!, DT);
  }
  return f;
}
export const relaxedFight = (caught: Bite, levels: Progress['levels']): Fight => {
  const f = startFight(caught, levels);
  while (!f.over && f.time < 180) stepFight(f, calmHand(f), DT);
  return f;
};

export interface Page {
  cast: number;
  minutes: number;
  kinds: number;
  coins: number;
  bought: string[];
}

/** Reads the notebook and goes after missing fish, or fishes anywhere without looking. */
export function playYears(
  seed: number,
  { plan = true, most = 900, late = 0.35 } = {},
): { diary: Page[]; progress: Progress; earned: number; lost: number } {
  const random = createRandom(seed);
  let p: Progress = { ...save.newProgress(), seed };
  const diary: Page[] = [];
  let minutes = 0;
  let earned = 0;
  let lost = 0;
  while (p.casts < most && p.known.length < FISH_IDS.length) {
    p = plan ? hunt(p, seed) : stroll(p, random);
    const caught = bite(spotOf(p, seed), random);
    p = castOff(p, seed);
    const fight = playFight(caught, p.levels, late);
    minutes += (caught.wait + fight.time + 9) / 60;
    const before = p.coins;
    if (fight.over === 'landed') p = told(land(p, seed, caught, null).progress);
    else {
      lost++;
      p = lose(p, seed);
    }
    earned += p.coins - before;
    const bought: string[] = [];
    for (;;) {
      const next = shop(p);
      if (next === p) break;
      bought.push(`${p.coins - next.coins}`);
      p = next;
    }
    diary.push({ cast: p.casts, minutes, kinds: p.known.length, coins: p.coins, bought });
  }
  return { diary, progress: p, earned, lost };
}

function shop(p: Progress): Progress {
  const offers = [
    ...GEAR.filter((g) => p.levels[g] < PRICE[g].length).map((g) => ({
      cost: PRICE[g][p.levels[g]]! * (g === 'rod' ? 0.6 : g === 'line' ? 0.8 : 1),
      real: PRICE[g][p.levels[g]]!,
      go: () => buyGear(p, g),
    })),
    ...BAITS.filter((b) => !p.baits.includes(b)).map((b) => ({
      cost: BAIT_PRICE[b] * 0.7,
      real: BAIT_PRICE[b],
      go: () => buyBait(p, b),
    })),
  ].sort((a, b) => a.cost - b.cost);
  const best = offers[0];
  return best && best.real <= p.coins ? best.go() : p;
}

function stroll(p: Progress, random: SavableRandom): Progress {
  if (random() > 0.25) return p;
  const open = openPlaces(p.known.length);
  const at = goTo(p, open[Math.floor(random() * open.length)]!);
  return {
    ...at,
    bait: at.baits[Math.floor(random() * at.baits.length)]!,
    reach: Math.floor(random() * (maxReach(at.levels) + 1)) as Reach,
  };
}

/** The best chance for a new kind now. When there is none, it waits a little. */
function hunt(old: Progress, seed: number): Progress {
  let p = old;
  for (let i = 0; i < 70; i++) {
    let best: { value: number; p: Progress } = { value: 0, p };
    for (const place of openPlaces(p.known.length)) {
      const moment = momentOf(p, seed);
      const missing = FISH_IDS.some(
        (id: FishId) =>
          !p.known.includes(id) && !tooBig(p, id) && isAround(fishOf(id), place, moment),
      );
      if (!missing) continue;
      for (const bait of p.baits as BaitId[])
        for (let reach = 0; reach <= maxReach(p.levels); reach++) {
          const next: Progress = { ...goTo(p, place), bait, reach: reach as Reach };
          const value = chances(spotOf(next, seed))
            .filter((c) => !p.known.includes(c.fish.id as FishId))
            .reduce((sum, c) => sum + c.share, 0);
          if (value > best.value) best = { value, p: next };
        }
    }
    if (best.value > (i < 8 ? 0.2 : 0.06)) return best.p;
    p = wait(p);
  }
  return old;
}
