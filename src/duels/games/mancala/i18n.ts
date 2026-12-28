import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Sammle mehr Steine in deinem Lager als die andere Person in ihrem.',
    steps: [
      'Jede Person hat sechs Mulden und an deren Ende ein großes Lager. Deine Seite trägt dein Zeichen.',
      'Tipp auf eine deiner Mulden. Du nimmst alle Steine heraus und legst sie einzeln in die nächsten Felder, immer in Richtung der Pfeile. Auch in dein Lager kommt ein Stein, das fremde Lager lässt du aus.',
      'Fällt dein letzter Stein in dein Lager, bist du gleich noch einmal dran.',
      'Fällt dein letzter Stein in eine leere Mulde auf deiner Seite, fängst du ihn und alle Steine in der Mulde gegenüber. Sie kommen in dein Lager.',
    ],
    win: 'Wer am Ende mehr Steine im Lager hat. Schluss ist, sobald eine Seite leer ist.',
    details: [
      {
        title: 'Das Ende',
        text: 'Sind nach einem Zug alle sechs Mulden einer Person leer, ist das Spiel vorbei. Die andere Person legt alle Steine, die noch auf ihrer Seite liegen, in ihr eigenes Lager. Haben beide gleich viele, ist es unentschieden.',
      },
      {
        title: 'Nichts gegenüber',
        text: 'Ist die Mulde gegenüber leer, fängst du nichts. Dein Stein bleibt liegen.',
      },
      {
        title: 'Einmal ganz herum',
        text: 'Mit 13 Steinen kommst du bis zu der Mulde, in der du angefangen hast. Sie ist dann leer, also fängst du dort auch.',
      },
      {
        title: 'Diese Regeln',
        text: 'Mancala ist eine große Familie von Spielen. Ihr spielt hier Kalaha, die bekannteste Form.',
      },
    ],
    options: {
      stones: { label: 'Steine pro Mulde', values: { '3': '3', '4': '4', '6': '6' } },
    },
    errors: { emptyPit: 'In dieser Mulde liegt kein Stein.' },
  },
  en: {
    goal: 'Collect more stones in your store than the other person has in theirs.',
    steps: [
      'Each of you has six pits with a large store at the end. Your side carries your mark.',
      'Tap one of your pits. You take out all stones and drop them one by one into the next places, always the way the arrows point. Your own store gets a stone too, but you leave out the other store.',
      'If your last stone falls into your store, you go again right away.',
      'If your last stone falls into an empty pit on your side, you capture it and all stones in the pit across. They go into your store.',
    ],
    win: 'Whoever has more stones in their store at the end. It is over as soon as one side is empty.',
    details: [
      {
        title: 'The end',
        text: 'If all six pits of one person are empty after a move, the game is over. The other person puts all stones that are left on their side into their own store. With equal stores it is a draw.',
      },
      {
        title: 'Nothing across',
        text: 'If the pit across is empty, you capture nothing. Your stone stays where it is.',
      },
      {
        title: 'Once around',
        text: 'With 13 stones you get back to the pit you began in. It is empty by then, so you capture there too.',
      },
      {
        title: 'These rules',
        text: 'Mancala is a large family of games. You are playing Kalah here, the best known one.',
      },
    ],
    options: {
      stones: { label: 'Stones per pit', values: { '3': '3', '4': '4', '6': '6' } },
    },
    errors: { emptyPit: 'There are no stones in this pit.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Mancala-Brett',
    pit: (n: number, name: string) => `Mulde ${n} von ${name}`,
    stones: (n: number) => (n === 1 ? '1 Stein' : `${n} Steine`),
    lands: (where: string) => `letzter Stein: ${where}`,
    store: (name: string) => `Lager von ${name}`,
    again: (name: string) => `Letzter Stein im Lager: ${name} ist noch einmal dran.`,
    captured: (name: string, n: number) => `${name} fängt ${n} Steine.`,
    swept: (name: string, n: number) =>
      n === 1 ? `${name} bekommt den letzten Stein.` : `${name} bekommt die letzten ${n} Steine.`,
  },
  en: {
    board: 'Mancala board',
    pit: (n: number, name: string) => `Pit ${n} of ${name}`,
    stones: (n: number) => (n === 1 ? '1 stone' : `${n} stones`),
    lands: (where: string) => `last stone: ${where}`,
    store: (name: string) => `${name}’s store`,
    again: (name: string) => `Last stone in the store: ${name} goes again.`,
    captured: (name: string, n: number) => `${name} captures ${n} stones.`,
    swept: (name: string, n: number) =>
      n === 1 ? `${name} gets the last stone.` : `${name} gets the last ${n} stones.`,
  },
};
