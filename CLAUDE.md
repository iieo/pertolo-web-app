# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
pnpm dev          # Start dev server with Turbopack (http://localhost:3000)
pnpm build        # Production build
pnpm lint         # ESLint
pnpm types        # TypeScript type check
pnpm format       # Prettier (write)
pnpm format:check # Prettier (check only)

# Database
pnpm db:generate  # Generate Drizzle migration files
pnpm db:migrate   # Run migrations
pnpm db:studio    # Open Drizzle Studio UI

# Local DB (Docker)
docker compose -f devops/docker/docker-compose.db.local.yml up -d
```

Requires `DATABASE_URL` in `.env`. Copy `.env.example` to get started.

## Architecture

**Pertolo** is a Next.js 16 App Router application hosting multiple party/drinking games.

### Route groups

- `src/app/(app)/` — all game pages, grouped under a shared layout
  - `drink/` — drink task game: players enter names, pick a category, cycle through tasks
  - `imposter/` — impostor word game: one player gets a different word
  - `bco-trainer/` — sheet music / note trainer using `abcjs`
  - `tiefenrausch/`: idle game in German only. The page just frames the plain HTML/JS game in `public/tiefenrausch/` (no build step, classic scripts, save in localStorage `tiefengluehen-v1`), which is exempt from the design rules, ESLint and Prettier
  - `duels/`: 45 games for two, see "Duels" below
  - `solo/`: games for one person, see "Solo games" below
  - Offline: `public/sw.js` stores the one-phone games for play without internet. A new game that needs no server while playing goes into its `PAGES` list and must get all its content with the page, not through Server Actions. Server-bound games (`bet`, `murderi`, `werewolf`, the online rooms of `duels`) are named in `src/components/offline.tsx`. The service worker only runs in production builds
  - `(legal)/` — impressum / datenschutz static pages
- `src/app/api/` — REST API routes (docs served via Swagger)

### State management pattern

Each game uses a **React Context + Provider** co-located with its route:

- `game-provider.tsx` holds all game state and exports a `useXxxGame()` hook
- `actions.ts` files are Next.js Server Actions (`'use server'`) that call the database directly — no API layer for most game data
- Phase-based game flow managed in context state (e.g. `setup → reveal → playing`)

### Database

- **Drizzle ORM** with **PostgreSQL** (`postgres` driver)
- Schema: `src/db/schema.ts` — tables for drink categories/tasks and impostor words/categories
- DB instance exported from `src/db/index.ts` as `db`
- Config at `src/db/drizzle.config.ts`

### Duels

Games for exactly two people, on one phone (offline) or on two phones. Guide for building one: `src/duels/README.md`.

- `src/duels/games/<slug>/`: pure engine (`engine.ts`, contract in `src/duels/types.ts`), board, texts and client. The same engine runs in the browser and on the server
- `src/duels/kit/`: setup, turn display, handover cover, result, online match, and helpers for boards. The look is central in `kit/look.ts`, `kit/look.module.css` and `kit/seats.tsx`
- Look: cosy pixel art (night, wood, parchment, lantern light, fonts and colours from `src/components/pixel`). This replaces the plain style of the other games here. Still no emojis and no chips; the pixel font is only for titles, buttons and scores. The explanation is the centre of every setup screen and always reachable in a game through "Regeln"
- `src/duels/catalog.ts`: all games. `ready: false` hides the tile on `/duels`
- A new game needs: catalog entry, game folder, page in `src/app/(app)/duels/<slug>/`, entries in `engines.ts`, `room/[code]/game-clients.tsx`, `PAGES` in `public/sw.js` and `e2e/leak/manifest.ts`. `catalog.test.ts` checks this
- Online rooms (`src/app/(app)/duels/room/`, `src/duels/server/`, tables `duel_rooms` and `duel_limits`) are off until `LIVE` in `src/duels/online.ts` is true, which needs the migration in production first. `NEXT_PUBLIC_DUELS_ONLINE=1` switches them on for tests. Only `engine.view(state, seat)` may leave the server, never the state
- `pnpm test:duels` runs all engine tests
- Exceptions from the design rules below: a cover screen between turns in games with secrets, and a turn display with controls on game screens

### Solo games

Games for one person on one phone, always offline. Guide for building one: `src/solo/README.md`.

- `src/solo/games/<slug>/`: pure engine with tests, texts, save rules, `play.tsx` and `client.tsx` (`defineSolo`, contract in `src/solo/kit/define.ts`)
- `src/solo/kit/`: start screen with the explanation, game shell, pause, result, level select, saving, daily seed, game loop. The look comes from `src/duels/kit` (look, dialog, buttons) and `src/components/pixel`
- Saves lie in localStorage under `solo-<slug>` and are checked with zod. Never change what an existing schema accepts without raising `version` and writing `migrate`, people would lose their progress
- `src/solo/catalog.ts`: all games. `ready: false` hides the tile on `/solo`, the page itself works
- A new game needs: catalog entry, picture in `kit/pictures.ts`, game folder, page in `src/app/(app)/solo/<slug>/`, `PAGES` in `public/sw.js` and `e2e/leak/manifest.ts`. `catalog.test.ts` checks this
- `leuchtturm`: `levels.ts` holds the finished levels, the tests prove `par` with the solver
- `pnpm test:solo` runs all solo tests
- Same exceptions from the design rules below as the duels: pixel look, state and controls on game screens

### Utilities

- `src/util/types.ts` — `Result<T>` discriminated union used as return type for server actions (`{ success: true, data }` | `{ success: false, error }`)
- `src/util/tasks.ts` — player name replacement in task content strings
- `src/components/ui/` — shadcn/ui components (Radix UI primitives + Tailwind)

### Styling

Tailwind CSS v4 with `tailwindcss-animate` and `tailwind-merge`. Component variants use `class-variance-authority`. Dark theme throughout (`bg-black` root). Older games (bluff, imposter) still use gradient backgrounds; new games follow the design rules below.

## Design rules

Reference implementations: `src/app/(app)/200-questions/` and `src/app/(app)/would-you-rather/`.

New games are built on the shared kit in `src/components/game/`. It covers the setup screen (`SetupScreen`, `CategoryGrid`, `CategoryTile`, `SegmentedControl`, `LanguageToggle`, `StartButton`, `RulesLink`), `GameShell` with Quit, `EndScreen` and `PageShell`, plus the palette, the locale store, fullscreen, shuffle, `useTapGuard` and `useThemeColor`. Extend the kit instead of copying it into a game folder.

- **No emojis.** Nowhere: not in UI, content, buttons or headings.
- **No chips.** No chips, badges, pills, tags or rounded labels anywhere, not for categories, status, counts or selections. Use plain text or full tiles instead.
- **Plain and reduced.** Every element must earn its place. No decorative icons, glows or gradients. Use more space and let a page scroll rather than cramming it.
- **Spacing** follows a fixed scale: 4, 8, 16, 24, 32, 48, 64, 96 px.
- **One font**, hierarchy through size and weight only.
- **Color:** neutral chrome (black, white, grays) plus one accent for actions. Bold, solid, full-bleed colors are used as content backgrounds (one color per question or card, colored setup tiles), always with AA contrast for the text on them.
- **Game screens show only the content.** No progress, no counters, no hints, no next button. Tap anywhere to advance, with a short double-tap guard. The only controls are the Quit button and the fullscreen toggle in the header. Game screens never scroll (`h-dvh overflow-hidden`, `touch-manipulation`, `select-none`).
- **Flow:** setup, then the game directly, then an end screen. No handover or "pass the phone" interstitial screens.
- **Setup screen:** colorful category tiles, Mixed as default (all categories except sexual, exclusive with single picks, multi-select allowed), DE/EN toggle, rules link, one Start button.
- **Fullscreen and mobile:** never enter fullscreen automatically. `GameShell` shows a toggle icon (enter and exit, webkit fallback, hidden where unsupported), `appleWebApp` metadata and `viewportFit: 'cover'`, respect safe-area insets, sync the `theme-color` meta to the current background. Mobile first, works at phone width with no horizontal scroll.
- **i18n:** every game supports German and English. All UI strings live in the game's `i18n.ts`, content is stored in both languages in the DB, and the locale is persisted in localStorage with the browser language as fallback.
- **Content:** questions come in random order (Fisher-Yates per round). Content lives in seed files per category under `src/db/seed/<game>/` and is synced to the DB by an idempotent seed script.
- **Accessibility:** aria-labels on tap areas, visible focus, respect `prefers-reduced-motion`.
