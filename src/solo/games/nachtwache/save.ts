import { z } from 'zod';

import { seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import {
  BUILDING_KINDS,
  CELLS,
  EVENTS,
  EXTRA_KINDS,
  FINDS,
  HELPERS,
  openedBy,
  PLACES,
  SIDES,
  STEPS,
  WOLF_KINDS,
  UNLOCKS,
} from './data';
import { startRun, SUSPECT_NAMES } from './engine';
import { NODES } from './field';
import { FX_KINDS, type Run } from './types';

export type { Run };

const whole = (max: number, min = 0) => z.number().int().min(min).max(max);
const real = (max = 1e5, min = -1e5) => z.number().min(min).max(max);
const place = real(20, -20);
const cell = whole(CELLS - 1);
const node = whole(NODES - 1, -1);

const progressSchema = z.object({
  /** Nights survived in all games, opens new things. */
  nights: whole(1e6),
  /** Highest difficulty that was won. */
  won: whole(STEPS),
  taught: z.boolean(),
  met: z.array(z.enum(WOLF_KINDS)).max(WOLF_KINDS.length),
  /** Choices for the next game. */
  step: whole(STEPS, 1),
  endless: z.boolean(),
  helper: z.enum(HELPERS),
  extras: z.array(z.enum(EXTRA_KINDS)).max(2),
});
export type Progress = z.infer<typeof progressSchema>;

const building = z.object({
  at: cell,
  kind: z.enum(BUILDING_KINDS),
  level: whole(3, 1),
  hp: real(200),
  paid: whole(100),
  fresh: whole(100),
  on: z.boolean(),
  uses: whole(1e5),
  wait: real(),
  glow: real(),
  shots: whole(1e6),
});

const wolf = z.object({
  id: whole(1e7),
  kind: z.enum(WOLF_KINDS),
  x: place,
  y: place,
  hp: real(),
  max: real(1e5, 0),
  state: z.enum(['run', 'wind', 'rest', 'flee', 'gone', 'leap']),
  wait: real(),
  to: node,
  goal: node,
  held: real(),
  slow: real(),
  boost: real(),
  under: z.boolean(),
  seen: z.boolean(),
  loot: real(100, 0),
  trick: real(),
  tricks: whole(1e5),
  left: z.boolean(),
  hurt: real(),
});

const unit = z.object({ kind: z.enum(WOLF_KINDS), gate: whole(3) });

const night = z.object({
  t: real(1e4, 0),
  clock: real(1e4, 0),
  ticks: whole(1e6),
  wave: whole(20),
  coming: z.array(unit.extend({ wait: real() })).max(400),
  wolves: z.array(wolf).max(400),
  shots: z
    .array(
      z.object({
        x: place,
        y: place,
        wolf: whole(1e7),
        damage: real(1000, 0),
        splash: z.boolean(),
        slow: z.boolean(),
      }),
    )
    .max(400),
  torches: z
    .array(z.object({ x: place, y: place, flight: real(), left: real(), ash: real() }))
    .max(60),
  dogs: z
    .array(
      z.object({
        x: place,
        y: place,
        state: z.enum(['home', 'go', 'hold', 'back', 'rest']),
        tx: place,
        ty: place,
        wolf: whole(1e7),
        wait: real(),
      }),
    )
    .max(4),
  charges: whole(20),
  charge: real(),
  bell: real(),
  haste: real(),
  freeLight: real(),
  repair: real(),
  oilPart: real(),
  worms: z.array(whole(NODES - 1)).max(10),
  saved: z.array(cell).max(10),
  fx: z
    .array(z.object({ id: whole(1e7), kind: z.enum(FX_KINDS), x: place, y: place, age: real() }))
    .max(60),
  nextId: whole(1e7),
  scared: whole(1e6),
  houseLoss: real(),
  over: real(),
});

const feature = z.enum(['hat', 'glasses', 'beard', 'fair', 'warm']);

const runSchema: z.ZodType<Run> = z
  .object({
    seed: seedSchema,
    rng: seedSchema,
    endless: z.boolean(),
    step: whole(STEPS, 1),
    lesson: whole(50),
    place: z.enum(PLACES),
    tiles: z.string().regex(new RegExp(`^(?=.*F)(?=.*S)(?=.*H)[.rwtmFSH]{${CELLS}}$`)),
    extras: z.array(z.enum(EXTRA_KINDS)).max(2),
    nights: whole(1e6),
    day: whole(9999, 1),
    phase: z.enum(['find', 'helper', 'event', 'build', 'night', 'won', 'lost']),
    wood: whole(1e6),
    oil: real(1e6, 0),
    houses: z
      .array(z.object({ at: cell, hp: real(100, 0), max: whole(100, 1) }))
      .min(1)
      .max(6),
    buildings: z.array(building).max(CELLS),
    helpers: z
      .array(
        z.object({ who: z.enum(HELPERS), at: cell, hp: real(100, 0), wait: real(), calm: real() }),
      )
      .max(HELPERS.length),
    finds: z.array(z.enum(FINDS)).max(FINDS.length),
    offerFinds: z.array(z.enum(FINDS)).max(3),
    offerHelpers: z.array(z.enum(HELPERS)).max(3),
    event: z
      .object({
        id: z.enum(EVENTS),
        chosen: whole(1, -1),
        lucky: z.boolean(),
        at: cell.optional(),
      })
      .nullable(),
    usedEvents: z.array(z.enum(EVENTS)).max(EVENTS.length + 4),
    omen: z.object({
      oil: real(5, 0),
      torches: whole(9),
      dogs: whole(2, -2),
      fast: z.boolean(),
      asleep: z.boolean(),
      noFire: z.boolean(),
    }),
    owed: z.object({ day: whole(9999), wood: whole(100) }).nullable(),
    plan: z.object({
      gates: z
        .array(z.object({ side: z.enum(SIDES), at: whole(9) }))
        .min(1)
        .max(4),
      waves: z
        .array(z.object({ at: real(1e4, 0), units: z.array(unit).min(0).max(400) }))
        .min(1)
        .max(8),
    }),
    met: z.array(z.enum(WOLF_KINDS)).max(WOLF_KINDS.length),
    hunt: z.object({
      suspects: z
        .array(
          z.object({
            name: whole(SUSPECT_NAMES - 1),
            hat: z.boolean(),
            glasses: z.boolean(),
            beard: z.boolean(),
            fair: z.boolean(),
            warm: z.boolean(),
            look: whole(999),
          }),
        )
        .length(6),
      wolf: whole(5),
      clues: z.array(feature).length(4),
      found: whole(4),
      accused: whole(5).nullable(),
      accusedOn: whole(9999),
    }),
    night: night.nullable(),
    stats: z.object({
      scared: whole(1e6),
      bosses: whole(1e4),
      torches: whole(1e6),
      quiet: whole(1e4),
      points: whole(1e8),
    }),
  })
  .refine((run) => (run.phase === 'night') === (run.night !== null) || run.phase === 'lost')
  .refine((run) => run.phase !== 'event' || run.event !== null)
  .refine((run) =>
    run.plan.waves.every((w) => w.units.every((u) => u.gate < run.plan.gates.length)),
  );

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({
    nights: 0,
    won: 0,
    taught: false,
    met: [],
    step: 1,
    endless: false,
    helper: 'jette',
    extras: [],
  }),
  run: runSchema,
  isBegun: (run) => isBegun(run),
};

export default save;

/** The extra buildings of the next game: the chosen ones, and the first two until somebody chooses. */
export function extrasOf(progress: Pick<Progress, 'nights' | 'extras'>) {
  const open = openedBy(progress.nights).extras;
  const chosen = progress.extras.filter((id) => open.includes(id));
  if (open.length > 2 && chosen.length > 0) return chosen;
  // In the order they were opened, so nobody loses what they have been playing with.
  const order = UNLOCKS.map(({ gives }) => (gives.kind === 'building' ? gives.id : null));
  return [...open].sort((a, b) => order.indexOf(a) - order.indexOf(b)).slice(0, 2);
}

export const isBegun = (run: Run) =>
  run.day > 1 || run.phase !== 'build' || run.buildings.length > 0;

/** Whoever quits before building anything and chooses something else gets what was chosen last. */
export function asChosen(run: Run, progress: Progress): Run {
  if (isBegun(run)) return run;
  const next = newRun({ progress, seed: run.seed });
  const key = (r: Run) =>
    JSON.stringify([r.step, r.endless, r.extras, r.helpers.map((h) => h.who)]);
  return key(next) === key(run) ? run : next;
}

export function newRun({
  progress,
  seed,
}: {
  progress: Progress;
  seed: number;
  today?: DayKey;
}): Run {
  const open = openedBy(progress.nights);
  return startRun({
    seed,
    endless: progress.endless && progress.won > 0,
    step: Math.min(progress.step, progress.won + 1),
    nights: progress.nights,
    extras: extrasOf(progress),
    helper: open.helpers.includes(progress.helper) ? progress.helper : 'jette',
    first: !progress.taught,
  });
}

/** What stays after a game. */
export function remember(progress: Progress, run: Run, nights: number): Progress {
  return {
    ...progress,
    nights: progress.nights + nights,
    won: run.phase === 'won' ? Math.max(progress.won, run.step) : progress.won,
    taught: true,
    met: WOLF_KINDS.filter((k) => progress.met.includes(k) || run.met.includes(k)),
  };
}
