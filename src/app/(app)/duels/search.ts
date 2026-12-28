import { DUEL_GROUPS, type DuelInfo, type DuelSlug } from '@/duels/catalog';
import type { Locale } from '@/duels/types';

/** Other names people type. Never shown. */
const OTHER_NAMES: Partial<Record<DuelSlug, string>> = {
  'vier-gewinnt': '4 gewinnt, 4 in a row',
  kaesekaestchen: 'Kästchen, Käsekasten',
  'ultimate-tic-tac-toe': 'Drei gewinnt, 3 gewinnt',
  dame: 'Draughts',
  gomoku: 'Fünf in einer Reihe, 5 gewinnt, five in a row',
  mancala: 'Kalaha, Kalah, Bohnenspiel',
  inselreich: 'Welt erobern, Strategie, strategy',
  maexchen: 'Meiern, Lügenmax, 21',
  schwimmen: '31, Knack, Einunddreißig',
  montagsmaler: 'Zeichnen, Malen, draw',
  'wer-bin-ich': 'Personen raten',
  billard: 'Poolbillard, billiards, 8 ball',
  elfmeter: 'Fußball, football, soccer',
  artillerie: 'U-Boot, submarine',
  fluchtraum: 'Escape Room, Rätsel',
};

const joined = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '');

/** "Mühle" is found as "mühle", "muhle" and "muehle", "Tic-Tac-Toe" also without the dashes. */
function spellings(text: string): string[] {
  const lower = text.normalize('NFC').toLowerCase().replaceAll('ß', 'ss');
  const written = lower.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
  const bare = lower.normalize('NFD').replace(/\p{Mn}/gu, '');
  return [joined(written), joined(bare)];
}

export function matchesSearch(duel: DuelInfo, query: string, locale: Locale): boolean {
  const wanted = spellings(query);
  if (wanted[0] === '') return query.trim() === '';
  const group = DUEL_GROUPS.find(({ key }) => key === duel.group);
  return [
    duel.title.de,
    duel.title.en,
    duel.description[locale],
    ...(group ? [group.title[locale]] : []),
    ...(OTHER_NAMES[duel.slug as DuelSlug]?.split(', ') ?? []),
  ].some((text) => spellings(text).some((spelling, i) => spelling.includes(wanted[i]!)));
}
