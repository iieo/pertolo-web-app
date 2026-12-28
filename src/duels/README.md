# Duels: games for exactly two people

Every game runs on one phone (also offline) and, if switched on, on two phones. The rules live in a
pure engine that runs in the browser and on the server. Everything around the board (setup,
explanation, names, turn display, handover, result, rematch, reload, online room) comes from `kit/`.

Read these two games first, they show every pattern:

- `games/vier-gewinnt`: open board, several rounds, animation in a CSS module
- `games/schiffe-versenken`: secrets, both act at once, dragging, second board

## Files of a game

Work only in `src/duels/games/<slug>/`. Page, catalog entry, `engines.ts`, service worker and room
page already exist for all 45 slugs. `engines.ts` loads every engine on its own, so a broken game does
not stop the others online.

| File             | Content                                                             |
| ---------------- | ------------------------------------------------------------------- |
| `engine.ts`      | default export `DuelEngine`, types for State, Move and View         |
| `engine.test.ts` | rules, edge cases, `playRandomGames`                                |
| `i18n.ts`        | default export `Record<Locale, DuelTexts>`, plus texts of the board |
| `board.tsx`      | default export, gets `BoardProps<View, Move>`                       |
| `client.tsx`     | `defineDuel({...})` and the default export, keep its shape          |

Sentences about two phones go through `onlineText` or `onlineOnly` from `../../online`, so nobody reads
about them while online play is off.

More files are fine. `engine.ts` must not import React or a client component. Import from `../../kit`
and `../../types` with relative paths.

A game shows up on `/duels` when `ready: true` is set in `catalog.ts` (not your job while building).
You can always open `/duels/<slug>` directly.

## Engine

`types.ts` has the full contract. The rules that matter most:

- Never mutate. All randomness from `ctx.random`, all time from `ctx.now` (ms).
- The state is plain JSON, below 60 KB. No Map, Set, Date, NaN or class. `undefined` keys vanish.
- `moveSchema`: `z.strictObject` / `z.discriminatedUnion` with bounds on every number, string and
  array. This is the security border for online play. A move may have at most 8 KB.
- `active` is empty exactly when `result` is not null. The host checks turn, schema and game over
  before it calls `move`, so the engine only checks the rules.
- `move` returns `{ ok: false, error: 'someKey' }` for illegal moves. Put `someKey` into `errors` of
  the texts. `'INVALID_MOVE'` has a default text.
- Never let a turn end in a dead end: if a seat has no legal move, pass or finish in the engine.
- Raise `version` when you change the shape of State after release.
- Helpers: `kit/random.ts` (`randomInt`, `pick`, `shuffled`, `rollDie`), `kit/deck.ts` (cards as
  strings such as `hearts-A`), `kit/physics.ts`.

Options are strings: `options: [{ key: 'bestOf', values: ['1', '3'], default: '1' }]`, read them in
`setup(options, starter, ctx, seen)`. Every value needs a label in `texts.options`. An option with the
values `de` and `en` and `byLocale: true` starts with the language of the texts.

### Content that must not repeat

Questions, words and tasks carry a number that never changes its meaning: only append to a list.

- The engine draws: use `drawIds(ctx.random, ids, count, seen)` in `setup`. `seen` holds the numbers
  this phone had lately, online those of the host. Call `addSeen(slug, ids)` in the board when the
  content becomes visible.
- The board makes suggestions: `drawIdeas(slug, total, count)` in an event or a state initialiser.

`seen` comes from a phone. The server cuts it to 300 numbers from 0 to 999 and `drawIds` always keeps a
wider choice, so nobody can pick the next question with it. Never use it as anything but a wish.

### Secrets

Set in the catalog as `privacy: 'handover'`. `view(state, seat)` builds a new object and leaves out
everything the seat must not know. Do not send a hidden value with a flag. Watch for indirect leaks:
the order of a deck, a count that gives something away, a move log, `result`. After the end the view
may show everything.

On one phone the kit shows a cover before the other person looks. After a move that ends the turn,
people see their own view (`isActive` false) with a button to pass the phone. `skipReview` in
`client.tsx` goes straight to the cover when there is nothing to look at. The board mounts again after
every cover, so whatever the next person must learn ("Mia shoots at C4: hit") has to be in the view.

When the app goes to the background while somebody sees their secrets on one phone, the kit lays the
same cover over the board (`kit/use-veil.ts`). The board stays mounted below, so typed text survives.
This is a best effort: iOS may take the picture for the app switcher before the page hears about it.

### Both at the same time

Return both seats from `active` and drop a seat once it is done. On one phone the kit lets one person
finish and then asks for the other. Online both act at once: a move must stay valid when the other
person was faster, and `view` should say that the other one is done without saying what they did.

`passAnytime` in the catalog (escape room) adds a button to pass the phone while both are active.

### Shared screen

`sharedScreen: true` in the catalog: both play at once on one phone, no cover. The board gets
`views` for both seats and calls `onMove(move, seat)`. Online it gets only `view` and `seat` as usual.
Draw both cases (`mode`).

### Time limits

Keep the end in the state: `deadline(state)` returns it, `expire(state, ctx)` ends the phase. Show it
with `<Countdown deadline clock={clock} />`. On one phone the time stands still while the cover, the
rules or another app is in front, but not between two turns of the same screen. If each person gets
their own time, let them begin it with a move `{ type: 'start' }`. Never trust a time that comes from
a phone, except for reaction times (bounded in the schema).

### Shots with physics

The move is the input as a vector (`dx`, `dy`, `power`), never a result. Normalise the vector in the
engine. The engine runs `simulate(world)` and stores the start positions, the input and the end state.
The board runs the same `simulate(world, { record: true })` and plays it with `usePlayback`, then
shows the end state of the engine. Put the function that builds the world into `engine.ts` (or a file
next to it) and use it in both. Use no `Math.sin`, `cos`, `atan2` or `pow` in there: the last digit may
differ between browsers. `simulate` has `afterStep` (pot a ball: `body.out = true`), `onEvent` (walls,
posts, bodies), `posts`, and `force` for slope, current or curl. `force` does not move a body at rest.

## Board

`BoardProps`: `view`, `seat`, `isActive`, `names`, `locale`, `mode`, `onMove`, `pending`, `clock`,
`views`. The screen never scrolls. The board fills the space it gets and works at 360x640, 390x844,
844x390 and 1280x800.

```tsx
<BoardLayout controls={<ActionButton onClick={…}>Würfeln</ActionButton>}>
  <BoardFrame ratio={1}>…absolute or SVG content…</BoardFrame>
</BoardLayout>
```

| From `kit/`                               | What for                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `board-frame` `BoardLayout`               | board plus `controls` / `aside`: below in portrait, beside in landscape  |
| `board-frame` `BoardFrame`                | fixed `ratio`, as large as possible, `maxWidth`; `1cqw` = 1 % of width   |
| `board-frame` `useSize(ref)`              | size in px for canvas                                                    |
| `ui` `ActionButton`, `textFieldClass`     | buttons (`primary`, `plain`) and text fields                             |
| `look`                                    | all chrome styles, see "Look"                                            |
| `dialog` `SheetDialog`                    | parchment dialog with a fixed footer, native `<dialog>`                  |
| `choice` `Choice`                         | a setting with a few values on wood, radio group                         |
| `picture` `DuelPicture`                   | the small pixel sign of a game, painted in `pictures.ts`                 |
| `pixel-path`                              | `pixelPath` (rows of text), `coinPath`, `boxPath` for stepped SVG shapes |
| `seats` `SeatMark`, `SeatShape`           | disc and diamond of the two people, `SEAT_COLORS`, `SEAT_DARK`           |
| `use-grid-nav` `useGridNav(rows, cols)`   | arrow keys on a grid of buttons, one tab stop                            |
| `use-press` `usePress`                    | many small places: press previews, slide corrects, let go or confirm     |
| `use-press` `useArrowFocus`               | arrow keys for places that form no plain grid                            |
| `use-press` `useCellSize`                 | cell size in px, to decide whether a second tap has to confirm           |
| `piece` `Piece`, `Corners`, `grainPath`   | pixel pieces of both seats, brackets for the last move, wood grain       |
| `use-aim` `useAim({...})`                 | drag to aim (`pull` or `push`), also by keyboard                         |
| `use-animation` `useAnimationLoop`        | real-time games, `dt` in seconds                                         |
| `use-animation` `usePlayback`             | replay of a shot, `skip` on tap, reduced motion jumps to the end         |
| `use-animation` `useReducedMotion`        | for your own animations                                                  |
| `dice` `Die`                              | die, with `onClick` a toggle to keep it, `rollKey` makes it tumble       |
| `cards` `PlayingCard`, `SuitIcon`         | card, `card={null}` is the back                                          |
| `countdown` `Countdown`, `useSecondsLeft` | remaining time                                                           |
| `board-signals` `useHold(busy)`           | names, scores and status wait until your animation is over               |
| `board-signals` `useSpoken(text)`         | text read out by the status line instead of a live region of your own    |
| `draw` `drawIds`, `seen`                  | content that does not repeat, see above                                  |
| `use-review`, `use-tap-guard`             | keep a solution open until both have read it, ignore double taps         |
| `shot/`                                   | aiming games: `useShot`, sliders, `ShotScene` with a flat fallback       |
| `paper/`                                  | paper, wooden sign and answer buttons for quiz games                     |
| `words/`                                  | letters, keyboard and tiles for word games                               |
| `motion`, `pixels`, `pixel-art`           | moving pieces, pictures from rows of text                                |
| `sound` `playSound(name)`                 | place, flip, roll, hit, miss, good, bad, win; silent when switched off   |

### Look

Cosy pixel art at night: dark calm surface, wood and parchment, honey and green, lantern light. The
layout loads the fonts and colours (`PixelRoot`), use the `--px-*` variables of
`src/components/pixel` for your own drawings.

- `panelClass` is wood with light text, `sheetClass` is parchment with dark text. Set no `text-white`
  on parchment and no `text-white/60` at all, use `--px-on-wood-soft` or `--px-moon-soft`.
- `titleClass` is the pixel font. Only for titles, buttons, scores and short signs. Words on tiles,
  questions and everything longer stay in the body font.
- `nameFieldClass`, `textFieldClass`, `choiceClass`, `textButtonClass`, `bigButtonClass` for the rest.
  Size and spacing utilities (`w-full`, `min-h-16`, `flex-1`, `text-xl`) win over them.
- Boards: stepped shapes instead of curves, `shapeRendering="crispEdges"`, a dark outline
  (`#241A30`), three tones per material. The surface behind the board stays plain, no scenery.
- A sign for the overview: 24 by 24 texels in `kit/pictures.ts`, one entry per slug.
- 3D (`ArenaScene`) suits aiming games. For grids with small cells it loses: at 360x640 the sea of
  Schiffe versenken had rows of 27 px instead of 34 and cells that no longer lie under the buttons.

Rules for boards:

- Do not build your own names, turn display, result, quit, rules or rematch. The kit has them. Extra
  status text goes into `status` in `client.tsx`: one line, also read out loud. Do not add a second
  `role="status"` for the same thing, use `useSpoken`.
- Do not style chrome yourself. Buttons, panels and fields come from the kit, because the look gets
  swapped there. The board itself is yours: SVG, CSS or canvas.
- In `mode === 'local'` an open game is always shown for the person whose turn it is. Never write
  "you" there. Online "you" is right.
- Colour is never the only sign. Use the seat shapes or patterns too.
- Real `<button>`s with an `aria-label` that says place and content. Cells that cannot be chosen get
  `aria-disabled`, not `disabled`. A canvas needs buttons or keyboard control on top of it.
- Focus ring: write `focus-visible:outline-4 focus-visible:outline-white` and no `outline-none` next to
  it. In Tailwind 4 `outline-none` also sets the style of the later outline to `none`, so the ring
  stays invisible.
- Mark the last move, show legal moves where that helps. Small targets (below about 40 px): first tap
  selects, a button or second tap confirms.
- Animations never block. CSS animations inside `@media (prefers-reduced-motion: no-preference)` or
  with `motion-safe:`. Put keyframes into a CSS module of your game, not into `globals.css`.
- React compiler rules apply: no refs, `Date.now()` or `Math.random()` while rendering.
- `duel-wide:` is a Tailwind variant for wide, low screens (side by side layout).

`client.tsx` options besides engine, Board and texts: `Illustration` (small drawing next to the
explanation, `aria-hidden`), `status`, `scores`, `resultDetail`, `skipReview`, `surface`.

## Files and offline

Everything has to work without internet. No request while playing, no CDN. `public/sw.js` stores each
page with all files named in its HTML, and follows from there: chunks loaded later by `import()` (for
example three.js) and files a script or stylesheet imports. So load heavy things lazily, and
`import` pictures instead of naming a path in `/public`, which the service worker cannot find.

## Texts

German and English. `goal`, three to five short `steps`, `win` ("Gewonnen hat: Wer …"), `details` for
special cases. Talk to people as "du" and "ihr". Short sentences. No emojis and no dashes as
punctuation. Long content (words, questions) goes into its own file and must be correct.

## Tests

```ts
const summary = playRandomGames(engine, {
  move: ({ state, view, seat, random }) => …, // random move, illegal ones are tried again
  secrets: (state, seat) => […], // values that must not appear in the view of this seat
  scramble: (state, seat, random) => …, // other secrets, the view must stay the same
});
```

It checks: every game ends, nothing is mutated, the state survives JSON and stays small, `active` and
`result` agree, the schema is strict, views keep secrets. `startGame(engine, { options })` gives
`play`, `refuse`, `view`, `active` and `result` for scripted games. Both are in `testing.ts`.

```sh
corepack pnpm exec vitest run src/duels/games/<slug>
corepack pnpm test:duels
```

## Checklist

1. Rules complete, including draw, pass and every special case. Tests green, also `types` and `lint`.
2. Played to the end in the browser on one phone, with reload in the middle and rematch.
3. Played online with two browsers, if the game has online mode.
4. Looked at screenshots at all four sizes, at the start, in the middle and at the end.
5. Keyboard, visible focus, reduced motion, German and English.
6. Secrets: the answer of `/duels/room/<code>/state` contains nothing the seat must not know.
