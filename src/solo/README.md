# Solo games

Games for one person on one phone. Everything runs in the browser and works offline. The kit does
the start screen with the explanation, saving, pause, result and settings. You build the rules and
the picture.

Read `games/leuchtturm` first. It shows engine, solver, levels, own start screen part, canvas scene,
keyboard and screen reader texts.

## Files of a game

Work only in `src/solo/games/<slug>/`. Catalog entry, picture, page, service worker and leak manifest
already exist for all ten games.

| File             | Content                                                                    |
| ---------------- | -------------------------------------------------------------------------- |
| `i18n.ts`        | default export `Record<Locale, SoloTexts>`, plus the texts of the game     |
| `save.ts`        | default export `SaveRules`, named export `newRun`, types `Progress`, `Run` |
| `engine.ts`      | pure rules, no React, no `Math.random`, no `Date`                          |
| `engine.test.ts` | rules, edge cases, random play                                             |
| `play.tsx`       | default export, gets `PlayProps<Progress, Run>`                            |
| `client.tsx`     | `defineSolo({...})` and the default export, keep its shape                 |

`catalog.test.ts` checks `i18n.ts` and `save.ts` of every game, so keep their names and exports. The
game shows up on `/solo` with `ready: true` in `catalog.ts` (not your job while building).
`/solo/<slug>` always works.

## Contract

`kit/define.ts` describes every field. Two kinds of data:

- **Progress** stays for ever: unlocked things, coins, stars, streak. `setProgress((old) => new)`.
- **Run** is the game going on right now. It is saved, and "Weiterspielen" brings it back.

```tsx
export default function Play({ locale, run, setRun, finish, paused, calm }: PlayProps<Progress, Run>) {
  const act = (action: Action) => {
    const next = apply(run, action);
    setRun(next);
    if (next.over) {
      finish({ title: t.won, outcome: 'won', score: next.points, lines: [...] }, calm ? 0 : 900);
    }
  };
  return (
    <PlayLayout scene={<Sky />} status={...} controls={...}>
      board
    </PlayLayout>
  );
}
```

- `finish` stores the best value, deletes the run and shows the result after the delay. Call
  `setProgress` before it. Only the first call counts. `next` in the result is the main button (next
  level), `again` is the run for "Noch mal" or a function `({ seed, today }) => run` that makes one
  from a fresh seed, `board` keeps separate best values.
- `paused` is true while a dialog, the result or another app is in front. Stop time and input then.
- `calm` is the setting "Ruhiges Bild" or the system setting for less motion. No shaking, no moving
  backgrounds, results at once. The game itself has to stay playable.
- `newRun({ progress, seed, today, locale })` is pure. All chance comes from `seed`.
- `startLabel` gets `today`, which is null until the page runs in the browser.
- `Home` is your own part of the start screen (levels, shop, collection, puzzle of the day). It begins
  runs with `open` and `startNew`, see "Several runs". With `homeStarts` there is no extra "Neues
  Spiel" button.
- `realtime: true` gives a pause button (also Escape) and pauses when the app goes to the background.
- `countdown: true` counts 3, 2, 1 after every pause and when a begun run is continued. `paused` stays
  true meanwhile, so draw the first picture and set the right values on mount, not in the loop.
- `data-game-focus` on one element of the game (with `tabIndex={-1}` if it is no button) gets the focus
  at the start and after every dialog. Without it the kit focuses the whole game area, so the keyboard
  never starts from the top of the page.
- `keepRun: false` is for rounds of a minute or two. Quitting then asks first.

## Several runs

A game can keep several unfinished runs, for example the puzzle of the day beside the endless game.
Two optional functions in `save.ts` are enough, the kit keeps the runs:

- `slotOf(run)` names the place of a run, for example `'daily-2025-03-01'` or `'free'`. One run per
  place. Without it a game has one place.
- `isBegun(run)` says whether losing the run would hurt. Runs that are not begun are dropped silently.

`Home` then uses `saved(run)` (the unfinished run in the same place, or null), `open(run)` (goes on
there, or starts this run) and `startNew(run)` (from the beginning). When a start costs a begun run the
kit asks first, always in the same words. Never build a question of your own. The kit keeps at most 12 waiting runs and drops
the oldest.

The same place open in two tabs belongs to the one that opened it last. In the other one `setRun`,
`setProgress` and `finish` do nothing from then on, `paused` is true and the kit shows the way out.

## Kit

| Import                      | What                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `kit/layout`                | `PlayLayout` (scene, status, controls, game), `playAreaClass`                                                                        |
| `kit/level-select`          | `LevelGroup`, `Stars`                                                                                                                |
| `kit/random`                | `createRandom(seed)` with `.state()` for saving, `seedSchema`, `seedOf('slug', today)`, `freshSeed`, `pick`, `randomInt`, `shuffled` |
| `kit/daily`                 | `dayKey`, `dayNumber`, `shiftDay`, `weekdayOf`, `formatDay`, `useToday`, `streakSchema`, `addDay`, `currentStreak`                   |
| `kit/entry`                 | `EntryButton`, one wooden row of the start screen                                                                                    |
| `kit/use-game-loop`         | `useGameLoop` with fixed steps                                                                                                       |
| `kit/use-snapshot`          | `useSnapshot` for worlds that live outside of React                                                                                  |
| `kit/settings`              | `playSound(name)`                                                                                                                    |
| `@/duels/kit/look`          | `panelClass` (wood), `sheetClass` (parchment), `titleClass`, `titleOnNightClass`                                                     |
| `@/duels/kit/ui`            | `ActionButton`                                                                                                                       |
| `@/duels/kit/dialog`        | `SheetDialog`                                                                                                                        |
| `@/duels/kit/use-grid-nav`  | arrow keys on boards made of buttons                                                                                                 |
| `@/duels/kit/use-animation` | `usePlayback`, `useAnimationLoop`                                                                                                    |
| `@/components/pixel/art/*`  | `Pixels`, colour ramps `R`, `INK`, noise, for your own pixel art                                                                     |

Never change `src/solo/kit`, `src/duels/kit` or `src/components/pixel` while building a game, others use
them at the same time. Report what is missing.

## Saving

- The schema in `save.ts` is the border to old and broken data. Give every number, text and list
  limits. Data that does not fit is dropped: a broken run costs the run, broken progress starts anew
  and leaves a copy in localStorage.
- Seeds and random states use `seedSchema` from `kit/random`. A smaller limit loses most runs. Never
  count a seed up, take a fresh one.
- Plain JSON only: no Map, Set, Date, NaN. Keep it small, best below 50 KB. `undefined` vanishes.
- Changed the schema after release? Raise `version` and write `migrate`, otherwise people lose their
  progress. Before the release just change it.
- `setRun` writes to localStorage every time. Fine for turns, never do it in every frame.
- Save things so that a reload cannot be used to try again: keep `random.state()` in the run.

## Real time

Keep the world in a ref and change it in place in a pure `step(world, input, dt)` of the engine. Draw
with canvas or a 3D scene. React state is only for what changes now and then (points, hearts).

```tsx
const world = useRef<World | null>(null);
const [hud, setHud] = useState(() => hudOf(run));
useEffect(() => {
  world.current = load(run);
  // Only once per session, the kit mounts Play again for every new run.
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
useSnapshot(props, () => (world.current ? save(world.current) : run));
useGameLoop({
  running: !paused,
  step: (dt) => world.current && step(world.current, input.current, dt),
  draw: () => { ... },
});
```

`useSnapshot` lets the kit save on pause, quit, back, reload and when the app goes to the background. Steps
are always 1/60 s, so `simulate` in tests plays exactly like the phone. A frame counts for 0.05 s at
most: on a phone that is too slow the game gets slower, it never jumps.

Set `countdown: true`, so people get a moment after a pause. Do not build an own one.

## Pictures

- Look: cosy pixel art at night, wood, parchment, lantern light. Colours come from the ramps in
  `@/components/pixel/art/palette`. No emojis, no chips.
- Flat: paint a `Pixels`, show it with `drawPixels` from `@/components/pixel/PixelBackdrop`, or write into
  an `ImageData` like `leuchtturm/scene.ts`. One texel size per screen, whole device pixels per
  texel, `[image-rendering:pixelated]`.
- 3D: `PixelStage` with `load={loadScene}` and `const loadScene = () => import('./scene')` outside of the
  component. See `src/components/pixel/README.md`. Only the scene file may import three.js, never
  `play.tsx`, or every page gets 700 KB heavier. At most 40 draw calls. Always give a `fallback`, and
  the game has to be playable with it. While it loads the stage says so by itself. `PixelStage` follows only the system setting for less motion, so
  hold wandering parts of your `state` still yourself when `calm` is set.
- The scene is decoration with `aria-hidden`. Things to press are real buttons above it.

## Screen

- Never scrolls. Has to work at 360x640, 390x844, 844x390 and 1280x800. `duel-wide:` is the Tailwind
  variant for low, wide screens. `PlayLayout` moves status and controls beside the board there.
- Targets at least 44 px, text at least 16 px, contrast AA, visible focus.
- Everything by keyboard. Real buttons with names that say what is there. One `role="status"` line
  for what just happened. Never show something by colour alone.
- Take back or ask before anything that costs progress.

## Texts

Every text in German and English. German uses "du". Short sentences, no dashes as punctuation, no
emojis. 3 to 5 steps, special cases go into `details`. Teach inside the game: one new thing at a time,
one sentence at the moment it is needed.

## Tests

`testing.ts` has the helpers:

- `playRandomRuns({ start, act, isOver, schema, check })` plays whole random games, finds dead ends,
  endless games, changed input and states that would not survive a reload
- `playScript(state, apply, actions)` for scripted games
- `simulate(world, step, seconds, each)` for real time
- `checkSave(rules, { progress, run })` with a run from the middle of a game
- `testSeeds()` gives the smallest, the largest and 200 random seeds. `catalog.test.ts` checks `newRun`
  with them, do the same for runs that your `Home` makes

Balance is part of the rules: let a simple bot play and check that it neither always wins nor always
loses.

`pnpm test:solo` runs everything, `pnpm vitest run src/solo/games/<slug>` only your game.

## Checklist

1. Start, play to the end, "Noch mal", quit and continue, reload in the middle: nothing is lost
2. Pause, another app in front, rules open: nothing moves
3. All four sizes, both languages, calm picture, keyboard only
4. First minute without reading: is it clear what to do?
5. `prettier`, `eslint`, `pnpm types`, tests, no console errors
