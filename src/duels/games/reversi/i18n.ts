import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Hab am Ende mehr Steine auf dem Brett als die andere Person. Jeder Stein hat zwei Seiten, eine für jede Farbe.',
    steps: [
      'Setz deinen Stein so, dass gegnerische Steine in einer geraden Reihe zwischen ihm und einem anderen deiner Steine liegen. Schräg geht auch.',
      'Alle eingeschlossenen Steine drehen sich um und gehören jetzt dir. Das klappt auch in mehrere Richtungen auf einmal.',
      'Du musst immer mindestens einen Stein umdrehen. Helle Punkte zeigen, wo das geht.',
      'Kannst du nirgends setzen, setzt du automatisch aus.',
    ],
    win: 'Wer die meisten Steine hat, wenn niemand mehr setzen kann. Bei gleich vielen ist es unentschieden.',
    details: [
      {
        title: 'Nur neu Eingeschlossenes',
        text: 'Es drehen sich nur Steine um, die dein gerade gesetzter Stein einschließt. Umgedrehte Steine lösen nichts Weiteres aus.',
      },
      {
        title: 'Lücken',
        text: 'Zwischen deinen beiden Steinen darf kein Feld leer sein.',
      },
      {
        title: 'Die Zahlen neben euren Namen',
        text: 'So viele Steine liegen gerade mit eurer Farbe nach oben. Bis zum Schluss kann sich das noch oft drehen.',
      },
      {
        title: 'Tipp',
        text: 'Ein Stein in der Ecke kann nie mehr umgedreht werden.',
      },
    ],
    errors: {
      occupied: 'Dieses Feld ist besetzt.',
      noFlip: 'Hier würdest du keinen Stein umdrehen.',
    },
  },
  en: {
    goal: 'Have more discs on the board than the other person at the end. Every disc has two sides, one for each colour.',
    steps: [
      'Place your disc so that opposing discs lie in a straight row between it and another disc of yours. Diagonal rows count too.',
      'All trapped discs turn over and belong to you. This also works in several directions at once.',
      'You always have to turn over at least one disc. Light dots show where that is possible.',
      'If you cannot place anywhere, your turn is skipped automatically.',
    ],
    win: 'Whoever has the most discs when nobody can place any more. The same number is a draw.',
    details: [
      {
        title: 'Only what you trap now',
        text: 'Only discs trapped by the disc you have just placed turn over. Turned discs do not set off anything else.',
      },
      {
        title: 'Gaps',
        text: 'No square between your two discs may be empty.',
      },
      {
        title: 'The numbers next to your names',
        text: 'That is how many discs show your colour right now. It can still change a lot before the end.',
      },
      {
        title: 'Tip',
        text: 'A disc in the corner can never be turned over again.',
      },
    ],
    errors: {
      occupied: 'This square is taken.',
      noFlip: 'You would not turn over any disc here.',
    },
  },
};

export default texts;

export const squareName = (at: number) => `${'abcdefgh'[at % 8]}${8 - Math.floor(at / 8)}`;

export const boardTexts = {
  de: {
    board: 'Reversibrett',
    empty: 'frei',
    canPlace: (n: number) => `möglicher Zug, dreht ${n} um`,
    last: (name: string, at: string, n: number) => `${name}: ${at}, ${n} umgedreht.`,
    passed: (who: string | null, again: string | null) =>
      `${who === null ? 'Du kannst' : `${who} kann`} nicht setzen und setzt aus. ${again === null ? 'Du bist' : `${again} ist`} nochmal dran.`,
    passedShort: (name: string) => `${name} setzt aus`,
  },
  en: {
    board: 'Reversi board',
    empty: 'free',
    canPlace: (n: number) => `possible move, turns over ${n}`,
    last: (name: string, at: string, n: number) => `${name}: ${at}, turned over ${n}.`,
    passed: (who: string | null, again: string | null) =>
      `${who ?? 'You'} cannot place and ${who === null ? 'are' : 'is'} skipped. ${
        again === null ? 'It is your turn again.' : `${again} goes again.`
      }`,
    passedShort: (name: string) => `${name} is skipped`,
  },
};
