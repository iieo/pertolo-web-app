# Pixel kit

3D scenes in pixel art with matching buttons, panels and fonts. All pictures are drawn by code, there are no image files.

| Folder    | Content                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `art/`    | Pure TypeScript that paints pixels: palette, people, trees, walls, ground. No three.js, testable.     |
| `engine/` | The three.js stage: atlas, light, shadows, water, glow, quality. Loaded only when a scene appears.    |
| `props/`  | Functions that put something into a stage: houses, trees, lanterns, balls, ships.                     |
| `scenes/` | Whole scenes, each one a lazily loaded module with `createScene`.                                     |
| `ui/`     | Fonts, colours, `PixelRoot`, `PixelPanel`, `PixelButton`, `PixelTitle`, `NamePlate`, `PixelDialogue`. |

Import from `@/components/pixel`. That file never pulls three.js into the page. Do not import `engine/`, `props/` or `scenes/*.ts` values from a page, only through `load`.

## Village

```tsx
<PixelRoot className="relative h-dvh overflow-hidden touch-manipulation select-none">
  <VillageScene
    label="Dorfplatz"
    players={[
      { id: 'a', name: 'Anna', alive: true, asleep: false, voted: true, highlighted: false },
    ]}
    daylight={night ? 0 : 1}
    inset={{ top: 84, bottom: 226 }}
    onSelect={(id) => vote(id)}
    describe={(p) => `${p.name}${p.voted ? ', hat abgestimmt' : ''}`}
  />
</PixelRoot>
```

- `daylight`: 0 night, 0.3 dusk, 0.55 sunset, 1 day. Changes run over about 2.6 seconds.
- `inset`: the area that your controls cover. The circle moves into the rest. Reserve at least 360 by 440 pixels for 12 players.
- `seed` decides the figure, the name is the default. The same seed gives the same figure on every device as long as the group is the same.
- `tone` colours a highlighted player: `honey`, `berry` or `sky`. `figure: 'wolf'` shows a wolf. Never pass it to players who must not know.
- With `onSelect` every living player is a real button. `disabled` turns it off for one player.
- `pace`: `lively` about 20 frames a second, `quiet` about 8, `still` only after a change. A still picture is identical on every device. `covered` stops drawing while something lies on top.
- Large groups on small screens get no name plates because they would overlap. Only highlighted players keep theirs. If a finger could hit the neighbour, the figures are no buttons either. Always offer a list as well.
- `PixelPerson` draws the same figure as a flat picture. Pass `look` from `looksFor(seeds)` to match a group.

## Arena

```tsx
<ArenaScene
  board={board}
  things={[{ id: 'ball', kind: 'ball', x: 0, z: 3, size: [0.42, 0.42, 0.42] }]}
  view="table"
  daylight={1}
  drive={drive}
  onPointer={aim}
/>
```

- The middle of the board is 0, 0. x runs to the right, z towards the viewer, one unit is 16 texels.
- `surface`: grass, green, dirt, cobble, sand, planks, stone, ice, water. On water put things at `y: -0.3`.
- `view`: `table`, `lane` (long and flat), `top` (boards with a grid), `side` (towers). `framing` overrides pitch, yaw, height and target. Turn a long board with `yaw: Math.PI / 2` in landscape.
- Built-in kinds: ball, stone, pin, block, hole, flag, ship, peg.
- Turn based games change `things`, the scene glides there. For own physics pass `drive(dt, set)` and call `set(id, pose)`, React does not render for that. `smooth={false}` turns gliding off.
- Keep `board` and `drive` stable (constant, `useMemo`, `useCallback`). A changed board rebuilds the scene.
- `onPick(id)` reports things with `pickable: true`. `onPointer` gives points on the ground for aiming.

The canvas is hidden from assistive technology. Every action needs a real control next to it, for example sliders and a button for aim and power, and a text for the result.

## Without WebGL

`PixelStage` shows a painted sky and `onStatus` reports `fallback`. While a scene loads for longer than a moment, the text from the context `StageLoadingHint` (`loading-hint.ts`) is shown, if a parent sets one. The village then draws flat figures at the same places, the arena a flat plan as SVG. Both stay playable. A lost context gets one new try. With reduced motion the scene stands still and is drawn only after changes. Every still picture shows the same moment, on every device and after every change, so it never tells what happened before. The prop `still` of `PixelStage` and `ArenaScene` does the same, for example for a setting of the game. It can change at any time, the scene is not built again.

## Adding a prop

A prop is a function `(stage, x, z, ...)`. Two ways:

```ts
// Upright picture that always faces the camera: people, plants, animals
const art = stage.art.add('crab', () => paintCrab());
stage.sprites.push({ x, z, art });

// Solid from boxes, drums, balls and quads
stage.solids((s) => {
  s.move(x, 0, z);
  s.box(0, 0, 0, 2, 1, 1, { front: stage.art.add('beam', () => tiles.beam()) });
});
```

- Paint with `Pixels` and the ramps in `art/palette.ts`, 16 texels per unit, and finish sprites with `outline`.
- Alpha `SOLID` is normal, `SHINE` glows at night.
- Keys of `art.add` must differ when the picture differs. Paint with exactly the values in the key, not with unrounded ones. The atlas has 1024 by 1024 texels.
- Something that moves as a whole: `const m = stage.mover((s) => …)`, then `stage.move(m, { x, y, z, turn, lean, roll }, visible)`. All movers together cost one draw call. `ArenaScene` uses this for everything in `live`.
- `stage.lamps` and `stage.glows` add light, `stage.pickable` makes something tappable, `stage.onFrame` moves it.
- Put a soft `shadow` below sprites.

Own arena things for one game live in their own module:

```ts
// my-scene.ts
import { arenaScene } from '@/components/pixel/scenes/arena';
export const createScene = arenaScene({ whale: (s, stage, shape) => { /* s.box(...) */ } });

// in the component, outside of the function
const load = () => import('./my-scene');
<ArenaScene load={load} ... />
```

Other scenes: write a module with `createScene` (see `scenes/types.ts`) and pass it to `PixelStage`.

## Budget

- Lazily loaded: about 152 KB gzipped, 140 of it three.js. Import three.js names only inside `engine/`.
- At most 40 draw calls, 5000 triangles, 8 lamps. `onStats` reports the numbers.
- 60 frames on normal phones. The stage lowers its resolution in four steps when it is slower, and settles at 30 frames.
- `stage.setFrameLimit(fps)` saves battery in long scenes, 0 stands still. `stage.setCovered(true)` stops while something lies on top.
- One stage per page. It sleeps when it is hidden or scrolled away.

## Offline

The scene chunks are not named in the HTML. `public/sw.js` therefore has to follow the `static/chunks/...` paths inside the stored scripts (`findReferences`). This finds all chunks of the kit. Keep that when the worker changes. The fonts are preloaded and named in the HTML. If a chunk is missing offline, the fallback appears and the game stays playable.

## Fonts

Jersey 10 (titles, buttons, digits) and Alegreya Sans under the SIL Open Font License, see `ui/fonts/OFL.txt`.
