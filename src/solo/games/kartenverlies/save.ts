import { z } from 'zod';

import { dayKey, dayKeySchema } from '../../kit/daily';
import { seedOf, seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { CARDS } from './data/cards';
import { EVENTS } from './data/events';
import { FOES } from './data/foes';
import { RELICS } from './data/relics';
import { type HeroId, STATUSES } from './data/types';
import { DEPTHS, HERO_IDS, type Phase, type Run, scoreOf, startRun } from './engine';

export type { Run } from './engine';
import { RELAXED } from './fight';

const known = (list: object) => z.string().refine((id) => Object.hasOwn(list, id));
const card = known(CARDS);
const relic = known(RELICS);
const foe = known(FOES);
const event = known(EVENTS);
const hero = z.enum(HERO_IDS as [HeroId, ...HeroId[]]);
const int = (max: number, min = 0) => z.number().int().min(min).max(max);
const depth = int(DEPTHS, RELAXED);

export const HINTS = ['map', 'reward', 'camp', 'trader', 'unrest', 'foe'] as const;
export type Hint = (typeof HINTS)[number];

/** More than runs can be parked. */
const PAID = 20;

const progressSchema = z.object({
  /** Choice on the start screen. */
  hero,
  depth,
  /** Highest step that may be chosen, by hero. */
  open: z.object({ runa: int(DEPTHS), odo: int(DEPTHS), nela: int(DEPTHS) }),
  wins: z.object({ runa: int(99999), odo: int(99999), nela: int(99999) }),
  runs: int(99999),
  /** Bosses beaten in the best run. */
  bosses: int(3),
  sparks: int(999999),
  seen: z.object({
    cards: z.array(card).max(400),
    relics: z.array(relic).max(200),
    foes: z.array(foe).max(200),
    events: z.array(event).max(200),
  }),
  /** The first fight was explained. */
  taught: z.boolean(),
  hints: z.array(z.enum(HINTS)).max(HINTS.length),
  daily: z.object({ day: dayKeySchema, score: int(99999) }).nullable(),
  /** Vaults of the day that have given their sparks. Missing in older saves. */
  paid: z.array(dayKeySchema).max(PAID).optional(),
});
export type Progress = z.infer<typeof progressSchema>;

const ref = z.object({ c: card, u: z.boolean() });
const st = z.partialRecord(z.enum(STATUSES), int(999, 1));
const unit = { hp: int(9999), max: int(9999, 1), guard: int(9999), st };
const pile = z.array(int(399)).max(800);
const fight = z
  .object({
    kind: z.enum(['fight', 'elite', 'boss']),
    depth,
    turn: int(9999),
    breath: int(99),
    light: int(10),
    unrest: int(20),
    me: z.object(unit),
    foes: z
      .array(
        z
          .object({
            ...unit,
            id: foe,
            key: int(99999),
            move: z.string().max(20),
            same: int(9999),
            step: int(99999),
            half: z.boolean(),
          })
          .refine((f) => Object.hasOwn(FOES[f.id]?.moves ?? {}, f.move)),
      )
      .max(3),
    cards: z.array(ref).min(1).max(400),
    draw: pile,
    hand: z.array(int(399)).max(10),
    discard: pile,
    gone: pile,
    powers: pile,
    relics: z.array(relic).max(100),
    counts: z.record(z.string().max(60), int(999999)),
    played: int(9999),
    hurt: z.boolean(),
    gold: int(99999),
    revived: z.boolean(),
    keys: int(99999),
    rng: seedSchema,
    over: z.enum(['won', 'lost']).nullable(),
  })
  .refine((f) =>
    [f.draw, f.hand, f.discard, f.gone, f.powers].every((p) => p.every((i) => i < f.cards.length)),
  );

const why = z.enum(['improve', 'remove', 'change']);
const stock = z.object({
  cards: z.array(z.object({ card: ref, price: int(999) }).nullable()).max(8),
  relics: z.array(z.object({ id: relic, price: int(999) }).nullable()).max(5),
  soup: z.boolean(),
  removed: z.boolean(),
});
const relics = z.array(relic).max(100);
const phase: z.ZodType<Phase> = z.discriminatedUnion('k', [
  z.object({ k: z.literal('map') }),
  z.object({ k: z.literal('fight'), fight, bonus: z.boolean() }),
  z.object({
    k: z.literal('reward'),
    gold: int(9999),
    got: relics,
    relics,
    cards: z.array(ref).max(6),
    boss: z.boolean(),
    healed: int(999),
  }),
  z.object({
    k: z.literal('event'),
    id: event,
    done: z
      .object({
        choice: int(5),
        won: z.boolean(),
        got: relics,
        improved: z.array(card).max(10),
      })
      .nullable(),
  }),
  z.object({ k: z.literal('camp') }),
  z.object({ k: z.literal('trader'), stock }),
  z.object({ k: z.literal('pick'), why, from: z.enum(['gift', 'camp', 'trader']) }),
  z.object({ k: z.literal('changed'), from: ref, to: ref }),
  z.object({ k: z.literal('over'), won: z.boolean() }),
]);

const runSchema: z.ZodType<Run> = z
  .object({
    seed: seedSchema,
    hero,
    depth,
    wave: int(20),
    daily: dayKeySchema.nullable(),
    lesson: z.boolean(),
    chapter: int(2),
    map: z
      .array(
        z.object({
          row: int(20),
          col: z.number().min(0).max(8),
          kind: z.enum(['fight', 'elite', 'event', 'camp', 'trader', 'boss']),
          next: z.array(int(60)).max(8),
        }),
      )
      .min(1)
      .max(60),
    path: z.array(int(60)).max(20),
    hp: int(9999),
    max: int(9999, 1),
    gold: int(9999),
    deck: z.array(ref).min(1).max(300),
    relics,
    removed: int(99),
    events: z.array(event).max(60),
    phase,
    todo: z
      .array(
        z.discriminatedUnion('k', [
          z.object({ k: z.literal('pick'), why }),
          z.object({ k: z.literal('choose'), rare: z.boolean() }),
          z.object({ k: z.literal('fight'), foes: z.array(foe).min(1).max(3) }),
          z.object({ k: z.literal('trader'), stock }),
        ]),
      )
      .max(10),
    stats: z.object({
      rooms: int(999),
      fights: int(999),
      elites: int(999),
      bosses: int(999),
      turns: int(99999),
    }),
    by: z.array(foe).max(3),
  })
  .refine(
    (run) =>
      run.path.every((i) => i < run.map.length) &&
      run.map.every((room) => room.next.every((i) => i < run.map.length)),
  );

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({
    hero: 'runa',
    depth: RELAXED,
    open: { runa: 0, odo: 0, nela: 0 },
    wins: { runa: 0, odo: 0, nela: 0 },
    runs: 0,
    bosses: 0,
    sparks: 0,
    seen: { cards: [], relics: [], foes: [], events: [] },
    taught: false,
    hints: [],
    daily: null,
  }),
  run: runSchema,
  slotOf: (run) => (run.daily ? `daily-${run.daily}` : 'free'),
  isBegun: (run) => run.path.length > 0,
};
export default save;

/** Sparks needed for every wave of new cards and keepsakes. */
export const WAVES = [12, 30, 52, 78, 108, 142, 180];
export const waveOf = (sparks: number) => WAVES.filter((n) => sparks >= n).length;

/** A hero joins after a boss, or after enough tries. */
export const JOIN: Record<HeroId, { bosses: number; runs: number }> = {
  runa: { bosses: 0, runs: 0 },
  odo: { bosses: 1, runs: 3 },
  nela: { bosses: 2, runs: 6 },
};
export const joined = (p: Pick<Progress, 'bosses' | 'runs'>, id: HeroId) =>
  p.bosses >= JOIN[id].bosses || p.runs >= JOIN[id].runs;

export function newRun({
  progress,
  seed,
}: {
  progress: Progress;
  seed: number;
  today?: DayKey;
}): Run {
  const id = joined(progress, progress.hero) ? progress.hero : 'runa';
  return startRun({
    seed,
    hero: id,
    depth: Math.min(progress.depth, progress.open[id]),
    wave: waveOf(progress.sparks),
    lesson: !progress.taught,
  });
}

/** Whoever quits before the first room and chooses something else gets what was chosen last. */
export function asChosen(run: Run, progress: Progress): Run {
  if (run.daily || run.path.length > 0) return run;
  const next = newRun({ progress, seed: run.seed });
  const same = next.hero === run.hero && next.depth === run.depth && next.wave === run.wave;
  return same ? run : next;
}

/** The same vault for everybody on this day, with everything unlocked and one gift. */
export function dailyRun(today: DayKey): Run {
  const s = seedOf('kartenverlies', today);
  return startRun({
    seed: s,
    hero: HERO_IDS[s % HERO_IDS.length]!,
    depth: (s >>> 8) % 3,
    wave: WAVES.length,
    daily: today,
  });
}

export const sparksOf = (run: Run) =>
  run.stats.rooms + run.stats.bosses * 5 + (run.phase.k === 'over' && run.phase.won ? 10 : 0);

/** Every vault of the day gives its sparks once, no matter how often it is played. */
export const newSparks = (old: Progress, run: Run) =>
  run.daily && (old.paid?.includes(run.daily) || old.daily?.day === run.daily) ? 0 : sparksOf(run);

/** The best of the latest day. An old vault finished late does not push today's out. */
function dailyAfter(old: Progress['daily'], run: Run, today: DayKey): Progress['daily'] {
  if (!run.daily || (old && run.daily < old.day && old.day <= today)) return old;
  const before = old?.day === run.daily ? old.score : 0;
  return { day: run.daily, score: Math.max(scoreOf(run), before) };
}

/** What stays when a run is over. */
export function addRun(old: Progress, run: Run, today: DayKey = dayKey()): Progress {
  const won = run.phase.k === 'over' && run.phase.won;
  const opens = won && !run.daily;
  const open = { ...old.open };
  // After a relaxed win this is 0, so it opens no depth.
  if (opens) open[run.hero] = Math.max(open[run.hero], Math.min(DEPTHS, run.depth + 1));
  return {
    ...old,
    open,
    wins: won ? { ...old.wins, [run.hero]: old.wins[run.hero] + 1 } : old.wins,
    runs: old.runs + 1,
    bosses: Math.max(old.bosses, run.stats.bosses),
    sparks: old.sparks + newSparks(old, run),
    daily: dailyAfter(old.daily, run, today),
    ...(run.daily && {
      paid: [...(old.paid ?? []).filter((d) => d !== run.daily), run.daily].slice(-PAID),
    }),
  };
}

const union = <T>(old: readonly T[], more: readonly T[]): T[] => {
  const extra = [...new Set(more)].filter((x) => !old.includes(x));
  return extra.length ? [...old, ...extra] : (old as T[]);
};

/** Fills the collection book with everything that was on the screen. Same object if nothing is new. */
export function addSeen(old: Progress, run: Run): Progress {
  const { phase } = run;
  const cards = run.deck.map((x) => x.c);
  let relicIds = run.relics;
  let foes: string[] = [];
  if (phase.k === 'fight') {
    foes = phase.fight.foes.map((f) => f.id);
    cards.push(...phase.fight.cards.map((x) => x.c));
  }
  if (phase.k === 'reward') {
    cards.push(...phase.cards.map((x) => x.c));
    relicIds = [...relicIds, ...phase.relics];
  }
  if (phase.k === 'trader') {
    cards.push(...phase.stock.cards.flatMap((x) => (x ? [x.card.c] : [])));
    relicIds = [...relicIds, ...phase.stock.relics.flatMap((x) => (x ? [x.id] : []))];
  }
  const seen = {
    cards: union(old.seen.cards, cards),
    relics: union(old.seen.relics, relicIds),
    foes: union(old.seen.foes, foes),
    events: union(old.seen.events, run.events),
  };
  const same = (Object.keys(seen) as (keyof typeof seen)[]).every((k) => seen[k] === old.seen[k]);
  return same ? old : { ...old, seen };
}
