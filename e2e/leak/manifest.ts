/**
 * Klassifizierung jeder Route, jeder Seite und jeder Server-Action-Datei. Der Ratchet
 * (`inventory.test.ts`) schlägt fehl, wenn etwas Neues hier fehlt oder ein Eintrag nicht mehr
 * existiert. Die Klasse entscheidet, welche Wächter statisch erwartet werden.
 *
 * - `public`: Spiele mit Seed-Inhalten, Legal-Seiten, öffentliche API. Keine privaten Daten.
 * - `auth`: Anmeldung und Registrierung (better-auth).
 * - `bet-user`: Bet-Bereich. Seiten liegen hinter der Middleware (`/bet/*`), die nur prüft, ob
 *   ein Sitzungs-Cookie existiert. Jede Action prüft die Sitzung deshalb selbst.
 * - `werewolf-game`: ein Werwolf-Spiel. Berechtigung ist das Cookie `ww_<Code>` mit dem
 *   Spieler-Token, der Spielcode allein erlaubt nur Beitritt und die Lobby-Ansicht.
 * - `murderi-game`: ein Murderi-Spiel. Berechtigung ist das Claim-Cookie `murderi_<Code>`,
 *   der Spielcode allein zeigt nur die Namensliste.
 * - `duel-room`: ein Online-Spiel zu zweit. Berechtigung ist das Cookie `duel_<Code>` mit dem
 *   Platz-Token, der Code allein zeigt nur Spiel, Name des Gastgebers und ob noch Platz ist.
 */

export type SurfaceClass =
  | 'public'
  | 'auth'
  | 'bet-user'
  | 'werewolf-game'
  | 'murderi-game'
  | 'duel-room';

export const ROUTE_CLASSES: Record<string, SurfaceClass> = {
  'src/app/(app)/duels/room/[code]/state/route.ts': 'duel-room',
  'src/app/(app)/murderi/game/[gameId]/resume/route.ts': 'murderi-game',
  'src/app/(app)/werewolf/[gameId]/state/route.ts': 'werewolf-game',
  'src/app/api/auth/[...all]/route.ts': 'auth',
  'src/app/api/docs/route.ts': 'public',
  'src/app/api/random-word/route.ts': 'public',
};

export const PAGE_CLASSES: Record<string, SurfaceClass> = {
  'src/app/(app)/(legal)/datenschutz/page.tsx': 'public',
  'src/app/(app)/(legal)/impressum/page.tsx': 'public',
  'src/app/(app)/200-questions/page.tsx': 'public',
  'src/app/(app)/bco-trainer/page.tsx': 'public',
  'src/app/(app)/bet/[betId]/page.tsx': 'bet-user',
  'src/app/(app)/bet/create/page.tsx': 'bet-user',
  'src/app/(app)/bet/leaderboard/page.tsx': 'bet-user',
  'src/app/(app)/bet/login/page.tsx': 'auth',
  'src/app/(app)/bet/page.tsx': 'bet-user',
  'src/app/(app)/bet/profile/page.tsx': 'bet-user',
  'src/app/(app)/bet/register/page.tsx': 'auth',
  'src/app/(app)/bluff/page.tsx': 'public',
  'src/app/(app)/codenames/page.tsx': 'public',
  'src/app/(app)/drink/page.tsx': 'public',
  'src/app/(app)/duels/air-hockey/page.tsx': 'public',
  'src/app/(app)/duels/artillerie/page.tsx': 'public',
  'src/app/(app)/duels/backgammon/page.tsx': 'public',
  'src/app/(app)/duels/billard/page.tsx': 'public',
  'src/app/(app)/duels/bombe/page.tsx': 'public',
  'src/app/(app)/duels/bowling/page.tsx': 'public',
  'src/app/(app)/duels/curling/page.tsx': 'public',
  'src/app/(app)/duels/dame/page.tsx': 'public',
  'src/app/(app)/duels/darts/page.tsx': 'public',
  'src/app/(app)/duels/elfmeter/page.tsx': 'public',
  'src/app/(app)/duels/fluchtraum/page.tsx': 'public',
  'src/app/(app)/duels/galgenmaennchen/page.tsx': 'public',
  'src/app/(app)/duels/gomoku/page.tsx': 'public',
  'src/app/(app)/duels/hex/page.tsx': 'public',
  'src/app/(app)/duels/inselreich/page.tsx': 'public',
  'src/app/(app)/duels/isola/page.tsx': 'public',
  'src/app/(app)/duels/kaesekaestchen/page.tsx': 'public',
  'src/app/(app)/duels/kartenduell/page.tsx': 'public',
  'src/app/(app)/duels/kennst-du-mich/page.tsx': 'public',
  'src/app/(app)/duels/kniffel/page.tsx': 'public',
  'src/app/(app)/duels/maexchen/page.tsx': 'public',
  'src/app/(app)/duels/mancala/page.tsx': 'public',
  'src/app/(app)/duels/mastermind/page.tsx': 'public',
  'src/app/(app)/duels/mau-mau/page.tsx': 'public',
  'src/app/(app)/duels/mauerlauf/page.tsx': 'public',
  'src/app/(app)/duels/memory-duell/page.tsx': 'public',
  'src/app/(app)/duels/minigolf/page.tsx': 'public',
  'src/app/(app)/duels/montagsmaler/page.tsx': 'public',
  'src/app/(app)/duels/muehle/page.tsx': 'public',
  'src/app/(app)/duels/pentago/page.tsx': 'public',
  'src/app/(app)/duels/quizduell/page.tsx': 'public',
  'src/app/(app)/duels/reaktionsduell/page.tsx': 'public',
  'src/app/(app)/duels/reversi/page.tsx': 'public',
  'src/app/(app)/duels/schach/page.tsx': 'public',
  'src/app/(app)/duels/schaetzduell/page.tsx': 'public',
  'src/app/(app)/duels/schiffe-versenken/page.tsx': 'public',
  'src/app/(app)/duels/schwimmen/page.tsx': 'public',
  'src/app/(app)/duels/seeschlacht/page.tsx': 'public',
  'src/app/(app)/duels/stadt-land-fluss/page.tsx': 'public',
  'src/app/(app)/duels/turmbau/page.tsx': 'public',
  'src/app/(app)/duels/ultimate-tic-tac-toe/page.tsx': 'public',
  'src/app/(app)/duels/vier-gewinnt/page.tsx': 'public',
  'src/app/(app)/duels/wer-bin-ich/page.tsx': 'public',
  'src/app/(app)/duels/wortduell/page.tsx': 'public',
  'src/app/(app)/duels/zwei-wahrheiten/page.tsx': 'public',
  'src/app/(app)/duels/page.tsx': 'public',
  'src/app/(app)/duels/room/[code]/page.tsx': 'duel-room',
  'src/app/(app)/group-games/page.tsx': 'public',
  'src/app/(app)/heads-up/page.tsx': 'public',
  'src/app/(app)/hot-potato/page.tsx': 'public',
  'src/app/(app)/hot-takes/page.tsx': 'public',
  'src/app/(app)/imposter/page.tsx': 'public',
  'src/app/(app)/most-likely-to/page.tsx': 'public',
  'src/app/(app)/murderi/create/page.tsx': 'public',
  'src/app/(app)/murderi/game/[gameId]/[player]/page.tsx': 'murderi-game',
  'src/app/(app)/murderi/game/[gameId]/page.tsx': 'murderi-game',
  'src/app/(app)/murderi/game/[gameId]/share/page.tsx': 'murderi-game',
  'src/app/(app)/murderi/page.tsx': 'public',
  'src/app/(app)/never-have-i-ever/page.tsx': 'public',
  'src/app/(app)/quiz/page.tsx': 'public',
  'src/app/(app)/solo/angelsee/page.tsx': 'public',
  'src/app/(app)/solo/dachlaeufer/page.tsx': 'public',
  'src/app/(app)/solo/dorffall/page.tsx': 'public',
  'src/app/(app)/solo/inselgaertner/page.tsx': 'public',
  'src/app/(app)/solo/kartenverlies/page.tsx': 'public',
  'src/app/(app)/solo/leuchtturm/page.tsx': 'public',
  'src/app/(app)/solo/nachtwache/page.tsx': 'public',
  'src/app/(app)/solo/page.tsx': 'public',
  'src/app/(app)/solo/schmuggler/page.tsx': 'public',
  'src/app/(app)/solo/tagesraetsel/page.tsx': 'public',
  'src/app/(app)/solo/tiefseetaucher/page.tsx': 'public',
  'src/app/(app)/spin-the-bottle/page.tsx': 'public',
  'src/app/(app)/tiefenrausch/page.tsx': 'public',
  'src/app/(app)/wavelength/page.tsx': 'public',
  'src/app/(app)/werewolf/[gameId]/page.tsx': 'werewolf-game',
  'src/app/(app)/werewolf/page.tsx': 'public',
  'src/app/(app)/would-you-rather/page.tsx': 'public',
  'src/app/page.tsx': 'public',
};

export const ACTION_FILE_CLASSES: Record<string, SurfaceClass> = {
  'src/app/(app)/bet/[betId]/actions.ts': 'bet-user',
  'src/app/(app)/bet/actions.ts': 'bet-user',
  'src/app/(app)/bet/create/actions.ts': 'bet-user',
  'src/app/(app)/bet/leaderboard/actions.ts': 'bet-user',
  'src/app/(app)/bet/register/actions.ts': 'auth',
  'src/app/(app)/duels/room/actions.ts': 'duel-room',
  'src/app/(app)/hot-takes/actions.ts': 'public',
  'src/app/(app)/murderi/actions.ts': 'murderi-game',
  'src/app/(app)/werewolf/actions.ts': 'werewolf-game',
  'src/app/(app)/would-you-rather/actions.ts': 'public',
};

/** Funktionsnamen, die als Wächter einer Klasse zählen. `public` und `auth` brauchen keinen. */
export const GUARDS: Record<SurfaceClass, RegExp[]> = {
  public: [],
  auth: [],
  'bet-user': [/^getSession$/, /^requireSession$/],
  'werewolf-game': [/^readToken$/],
  'murderi-game': [/^getClaimToken$/, /^getPlayerByToken$/],
  'duel-room': [/^readSeatToken$/],
};

/** Exporte ohne Wächter, mit Begründung (gelesen). */
export const ACTION_GUARD_EXCEPTIONS: Record<string, string> = {
  'src/app/(app)/werewolf/actions.ts#createGame':
    'Legt ein neues Spiel an; der Aufrufer wird Host über ein neues Cookie, liest nichts Fremdes.',
  'src/app/(app)/duels/room/actions.ts#createRoom':
    'Legt einen neuen Raum an; der Aufrufer bekommt ein neues Cookie, liest nichts Fremdes.',
  'src/app/(app)/murderi/actions.ts#dbCreateGame':
    'Legt ein neues Spiel mit eigenen Namen an, liest nichts Fremdes.',
  'src/app/(app)/murderi/actions.ts#dbFindGame':
    'Meldet nur, ob ein Spielcode existiert (keine Namen, keine Opfer).',
};

/** Einzelne Exporte, die eine andere Klasse haben als ihre Datei. */
export const ACTION_EXPORT_CLASSES: Record<string, SurfaceClass> = {};

/** Routen ohne statischen Wächter, mit Begründung (gelesen). */
export const ROUTE_GUARD_EXCEPTIONS: Record<string, string> = {
  'src/app/api/auth/[...all]/route.ts': 'better-auth selbst (Sitzung, CSRF, Rate-Limit).',
};
