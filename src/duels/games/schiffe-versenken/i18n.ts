import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Versteck deine Schiffe und versenk alle Schiffe der anderen Person.',
    steps: [
      'Stell deine Schiffe auf. Zieh sie an ihren Platz und tipp sie an, um sie zu drehen. Oder lass sie mischen.',
      'Schiffe dürfen sich nicht berühren, auch nicht an den Ecken.',
      'Wenn du dran bist, wähl ein Feld im gegnerischen Meer und drück auf Feuer.',
      'Getroffen? Dann schießt du gleich noch einmal. Daneben? Dann ist die andere Person dran.',
      'Auf einem Handy gebt ihr es nach jedem Fehlschuss weiter. So bleibt alles geheim.',
    ],
    win: 'Wer zuerst alle Schiffe der anderen Person versenkt hat.',
    details: [
      {
        title: 'Versenkte Schiffe',
        text: 'Ist ein Schiff versenkt, siehst du es ganz. Die Felder ringsherum sind dann sicher leer und werden mit einem Punkt markiert.',
      },
      {
        title: 'Kleine und große Flotte',
        text: 'Klein: fünf Schiffe mit 5, 4, 3, 3 und 2 Feldern. Groß: zehn Schiffe, dazu noch eins mit 4, eins mit 3 und drei mit 2 Feldern.',
      },
      {
        title: 'Nur ein Schuss pro Zug',
        text: 'Steht „Nach einem Treffer noch mal“ auf Nein, wechselt ihr nach jedem Schuss, auch nach einem Treffer.',
      },
    ],
    options: {
      fleet: { label: 'Flotte', values: { small: 'Klein', large: 'Groß' } },
      again: { label: 'Nach einem Treffer noch mal', values: { yes: 'Ja', no: 'Nein' } },
    },
    errors: {
      known: 'Dieses Feld kennst du schon.',
      misplaced: 'Die Schiffe dürfen sich nicht berühren.',
      wrongFleet: 'Diese Flotte passt nicht zum Spiel.',
    },
  },
  en: {
    goal: 'Hide your ships and sink all the ships of the other person.',
    steps: [
      'Place your ships. Drag them where you want them and tap one to turn it. Or let them be shuffled.',
      'Ships may not touch each other, not even at the corners.',
      'On your turn, pick a square in the enemy sea and press Fire.',
      'A hit? You shoot again right away. A miss? Then it’s the other person’s turn.',
      'On one phone, pass it on after every miss. That way everything stays secret.',
    ],
    win: 'Whoever sinks all the ships of the other person first.',
    details: [
      {
        title: 'Sunk ships',
        text: 'Once a ship is sunk you see all of it. The squares around it are empty for sure and are marked with a dot.',
      },
      {
        title: 'Small and large fleet',
        text: 'Small: five ships with 5, 4, 3, 3 and 2 squares. Large: ten ships, that is one more with 4, one more with 3 and three more with 2 squares.',
      },
      {
        title: 'Only one shot per turn',
        text: 'If “Shoot again after a hit” is set to No, you take turns after every shot, even after a hit.',
      },
    ],
    options: {
      fleet: { label: 'Fleet', values: { small: 'Small', large: 'Large' } },
      again: { label: 'Shoot again after a hit', values: { yes: 'Yes', no: 'No' } },
    },
    errors: {
      known: 'You already know this square.',
      misplaced: 'Ships may not touch each other.',
      wrongFleet: 'This fleet doesn’t fit the game.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    enemySea: (name: string) => `Meer von ${name}`,
    ownSea: 'Dein Meer',
    left: (n: number) => (n === 1 ? 'Noch 1 Schiff' : `Noch ${n} Schiffe`),
    shuffle: 'Mischen',
    done: 'Fertig',
    fire: 'Feuer',
    pickFirst: 'Feld wählen',
    place: 'Zieh deine Schiffe, tippen dreht sie',
    misplaced: 'Die rot gestreiften Schiffe berühren etwas',
    placeWait: 'Deine Schiffe stehen',
    ship: (length: number, at: string, vertical: boolean) =>
      `Schiff mit ${length} Feldern ab ${at}, ${vertical ? 'senkrecht' : 'waagerecht'}. Pfeiltasten verschieben, Eingabe dreht.`,
    hit: 'Treffer',
    miss: 'Daneben',
    sunk: 'Versenkt',
    unknown: 'unbekannt',
    empty: 'sicher leer',
    yourShot: (at: string, what: string) => `${at}: ${what}`,
    theirShot: (name: string, at: string, what: string) => `${name} schießt auf ${at}: ${what}`,
    shootNow: 'Wähl ein Feld',
    again: 'Noch ein Schuss',
  },
  en: {
    enemySea: (name: string) => `${name}’s sea`,
    ownSea: 'Your sea',
    left: (n: number) => (n === 1 ? '1 ship left' : `${n} ships left`),
    shuffle: 'Shuffle',
    done: 'Done',
    fire: 'Fire',
    pickFirst: 'Pick a square',
    place: 'Drag your ships, tap to turn them',
    misplaced: 'The ships with red stripes touch something',
    placeWait: 'Your ships are ready',
    ship: (length: number, at: string, vertical: boolean) =>
      `Ship with ${length} squares from ${at}, ${vertical ? 'upright' : 'flat'}. Arrow keys move it, Enter turns it.`,
    hit: 'Hit',
    miss: 'Miss',
    sunk: 'Sunk',
    unknown: 'unknown',
    empty: 'empty for sure',
    yourShot: (at: string, what: string) => `${at}: ${what}`,
    theirShot: (name: string, at: string, what: string) => `${name} fires at ${at}: ${what}`,
    shootNow: 'Pick a square',
    again: 'One more shot',
  },
};

/** "C4": letters across, numbers down. */
export function cellName(cell: number): string {
  return `${String.fromCharCode(65 + (cell % 10))}${Math.floor(cell / 10) + 1}`;
}
