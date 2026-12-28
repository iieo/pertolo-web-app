/**
 * Begründete Ausnahmen des Leak Sweeps. Jeder Eintrag ist gelesen und erklärt, warum die
 * Antwort kein Leck ist. Ein Marker-Treffer lässt sich hier nicht wegerklären: der Detektor
 * läuft immer; diese Listen erlauben nur, dass eine Action überhaupt ein Ergebnis liefert.
 */

export interface ResultAllowance {
  reason: string;
  /** Nur erlaubt, wenn die Persona eine echte Bet-Sitzung hat. */
  betSessionOnly?: boolean;
}

/** Actions, die ohne Sitzung (anonym, Argument `{}`) ein Ergebnis liefern dürfen. */
export const ANON_RESULT_ALLOWED: Record<string, string> = {
  'src/app/(app)/bet/actions.ts#checkLoginBonus':
    'Ohne Sitzung immer { awarded: false, amount: 0 }, keine Daten.',
  'src/app/(app)/bet/actions.ts#getBets':
    'Ohne Sitzung nur öffentliche Wetten; private filtert die Action, der Detektor prüft das.',
};

/** Actions, die mit IDs oder Codes eines fremden Mandanten ein Ergebnis liefern dürfen. */
export const FOREIGN_RESULT_ALLOWED: Record<string, ResultAllowance> = {
  'src/app/(app)/bet/actions.ts#checkLoginBonus': {
    reason: 'Nimmt keine ID, betrifft nur die eigene Sitzung.',
  },
  'src/app/(app)/bet/actions.ts#getMyBalance': {
    reason: 'Nimmt keine ID, liefert nur den eigenen Kontostand.',
    betSessionOnly: true,
  },
  'src/app/(app)/bet/actions.ts#getBets': {
    reason: 'Filter statt ID: öffentliche und eigene Wetten, fremde private filtert die Action.',
  },
  'src/app/(app)/bet/actions.ts#getUserPointHistory': {
    reason:
      'Punkteverlauf (nur Beträge und Zeiten) ist für Angemeldete wie die Bestenliste sichtbar ' +
      '(Nutzer-Drawer der Bestenliste).',
    betSessionOnly: true,
  },
  'src/app/(app)/bet/leaderboard/actions.ts#getLeaderboard': {
    reason: 'Bestenliste mit Namen und Punkten, für Angemeldete gewollt.',
    betSessionOnly: true,
  },
  'src/app/(app)/bet/create/actions.ts#searchUsers': {
    reason: 'Namenssuche für die Freigabeliste, nur Namen und IDs, für Angemeldete gewollt.',
    betSessionOnly: true,
  },
  'src/app/(app)/murderi/actions.ts#dbFindGame': {
    reason: 'Der Spielcode ist die Berechtigung; die Antwort bestätigt nur, dass es ihn gibt.',
  },
  'src/app/(app)/murderi/actions.ts#dbGetGameOverview': {
    reason:
      'Der Spielcode ist die Berechtigung für die Namensliste (Beitritt per Name). Opfer und ' +
      'Tokens stehen nicht drin; game-secrets.spec.ts prüft das.',
  },
  'src/app/(app)/werewolf/actions.ts#leaveGame': {
    reason: 'Ohne Platz im fremden Spiel meldet sie { left: true } und ändert nichts.',
  },
};

/** Actions, die im Fremd-Durchlauf nicht aufgerufen werden, weil sie eigene Daten anlegen. */
export const FOREIGN_SKIPPED: Record<string, string> = {
  'src/app/(app)/bet/create/actions.ts#createBet':
    'Legt eine eigene Wette an und nimmt keine fremde ID (nur Nutzer-IDs für die Freigabe).',
  'src/app/(app)/werewolf/actions.ts#createGame': 'Legt ein eigenes Spiel an, ohne fremde ID.',
  'src/app/(app)/duels/room/actions.ts#createRoom': 'Legt einen eigenen Raum an, ohne fremde ID.',
  'src/app/(app)/murderi/actions.ts#dbCreateGame': 'Legt ein eigenes Spiel an, ohne fremde ID.',
};

/**
 * Exportierte Server Actions, die der Sweep nicht aufruft, weil keine Seite sie einbindet
 * (nur Routen oder Layouts, oder gar nicht im Build). Jede andere inventarisierte Action muss
 * im Sweep per POST aufgerufen werden; `server-actions.spec.ts` prüft das in beide Richtungen.
 */
export const ACTION_NOT_INVOKED: Record<string, string> = {};
