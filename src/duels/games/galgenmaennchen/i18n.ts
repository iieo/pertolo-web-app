import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Eine Person denkt sich ein Wort aus, die andere errät es Buchstabe für Buchstabe, bevor das Boot der Ente sinkt.',
    steps: [
      'Die erste Person gibt heimlich ein Wort oder einen kurzen Spruch ein. Ein Tipp dazu ist freiwillig.',
      'Die andere Person sieht für jeden Buchstaben ein leeres Feld und tippt auf Buchstaben.',
      'Kommt der Buchstabe vor, erscheint er überall, wo er hingehört. Kommt er nicht vor, läuft Wasser ins Boot.',
      'Ist das Wort erraten, gibt es einen Punkt für jeden Fehler, der noch erlaubt war. Sinkt das Boot, gibt es nichts.',
      'Danach tauscht ihr. Wer gerade geraten hat, denkt sich das nächste Wort aus.',
    ],
    win: 'Wer am Ende mehr Punkte hat. Ihr ratet beide gleich viele Wörter, bei gleichen Punkten ist es unentschieden.',
    details: [
      {
        title: 'Punkte an einem Beispiel',
        text: 'Erlaubt sind 8 Fehler. Du errätst das Wort mit 3 falschen Buchstaben: Das sind 5 Punkte. Beim 8. Fehler sinkt das Boot und du bekommst 0 Punkte.',
      },
      {
        title: 'Was darf man eingeben?',
        text: 'Mindestens drei Buchstaben, höchstens 24 Zeichen mit Leerzeichen, und kein einzelnes Wort über 16 Zeichen. Bindestrich und Apostroph sind erlaubt und von Anfang an zu sehen. Zahlen gehen nicht.',
      },
      {
        title: 'Ä, Ö, Ü und ß',
        text: 'Ä, Ö und Ü sind eigene Buchstaben mit eigener Taste. Aus ß wird SS. Andere Akzente fallen weg, aus é wird E.',
      },
      {
        title: 'Und die Ente?',
        text: 'Der geht es gut. Enten können schwimmen.',
      },
    ],
    options: {
      language: { label: 'Sprache der Wörter', values: { de: 'Deutsch', en: 'Englisch' } },
      words: { label: 'Wörter pro Person', values: { '1': '1', '2': '2', '3': '3' } },
      lives: { label: 'Fehler, bis das Boot sinkt', values: { '6': '6', '8': '8', '10': '10' } },
    },
    errors: {
      badSigns: 'Nur Buchstaben, Leerzeichen, Bindestrich und Apostroph.',
      tooLong: 'Höchstens 24 Zeichen.',
      longWord: 'Ein einzelnes Wort darf höchstens 16 Zeichen haben.',
      tooShort: 'Mindestens drei Buchstaben, und nicht nur derselbe.',
      letterKnown: 'Diesen Buchstaben hattest du schon.',
    },
  },
  en: {
    goal: 'One person thinks of a word, the other guesses it letter by letter before the duck’s boat sinks.',
    steps: [
      'The first person secretly enters a word or a short saying. Adding a hint is up to them.',
      'The other person sees an empty square for every letter and taps letters.',
      'If the letter is in the word, it appears everywhere it belongs. If not, water gets into the boat.',
      'Once the word is found, you get one point for every mistake you still had left. If the boat sinks, you get nothing.',
      'Then you swap. Whoever has just been guessing thinks of the next word.',
    ],
    win: 'Whoever has more points in the end. Both of you guess the same number of words. Equal points are a draw.',
    details: [
      {
        title: 'Points, for example',
        text: 'Say 8 mistakes are allowed. You find the word with 3 wrong letters: that is 5 points. With the 8th mistake the boat sinks and you get 0 points.',
      },
      {
        title: 'What can you enter?',
        text: 'At least three letters, at most 24 characters including spaces, and no single word longer than 16. Hyphens and apostrophes are fine and visible from the start. Numbers don’t work.',
      },
      {
        title: 'Accents',
        text: 'In English words accents are dropped, so é becomes E. In German words Ä, Ö and Ü are letters with their own key, and ß becomes SS.',
      },
      {
        title: 'What about the duck?',
        text: 'It’s fine. Ducks can swim.',
      },
    ],
    options: {
      language: { label: 'Language of the words', values: { de: 'German', en: 'English' } },
      words: { label: 'Words per person', values: { '1': '1', '2': '2', '3': '3' } },
      lives: { label: 'Mistakes until the boat sinks', values: { '6': '6', '8': '8', '10': '10' } },
    },
    errors: {
      badSigns: 'Only letters, spaces, hyphens and apostrophes.',
      tooLong: 'At most 24 characters.',
      longWord: 'A single word can have at most 16 characters.',
      tooShort: 'At least three letters, and not all the same.',
      letterKnown: 'You’ve already had this letter.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    wordLabel: { de: 'Wort oder Spruch auf Deutsch', en: 'Wort oder Spruch auf Englisch' },
    hintLabel: 'Tipp, wenn du magst',
    idea: 'Idee',
    done: 'Fertig',
    preview: 'So wird es erraten',
    keyboard: 'Buchstaben',
    hit: 'kommt vor',
    miss: 'kommt nicht vor',
    hint: (text: string) => `Tipp: ${text}`,
    left: (n: number) =>
      n === 1 ? 'Noch 1 Fehler, dann sinkt das Boot' : `Noch ${n} Fehler erlaubt`,
    sunk: 'Das Boot ist gesunken',
    saved: 'Das Boot schwimmt noch',
    hidden: 'leer',
    space: 'Leerzeichen',
    word: 'Gesuchtes Wort',
    next: 'Jetzt denkst du dir ein Wort aus',
    statusSet: (other: string, n: number, all: number) =>
      `Denk dir ein Wort für ${other} aus (${n} von ${all})`,
    statusSetting: (name: string) => `${name} denkt sich ein Wort aus`,
    statusGuess: 'Tipp auf einen Buchstaben',
    statusHit: (letter: string) => `${letter} kommt vor`,
    statusMiss: (letter: string, n: number) => `${letter} kommt nicht vor. Noch ${n} Fehler`,
    statusWatch: (name: string) => `${name} rät dein Wort`,
    statusSolved: (name: string, points: number) =>
      points === 1 ? `Erraten! 1 Punkt für ${name}` : `Erraten! ${points} Punkte für ${name}`,
    statusSunk: (word: string) => `Gesunken. Gesucht war ${word}`,
  },
  en: {
    wordLabel: { de: 'Word or saying in German', en: 'Word or saying in English' },
    hintLabel: 'A hint, if you like',
    idea: 'Idea',
    done: 'Done',
    preview: 'This is what has to be guessed',
    keyboard: 'Letters',
    hit: 'in the word',
    miss: 'not in the word',
    hint: (text: string) => `Hint: ${text}`,
    left: (n: number) => (n === 1 ? '1 more mistake and the boat sinks' : `${n} mistakes left`),
    sunk: 'The boat has sunk',
    saved: 'The boat is still afloat',
    hidden: 'empty',
    space: 'space',
    word: 'Word to guess',
    next: 'Now you think of a word',
    statusSet: (other: string, n: number, all: number) =>
      `Think of a word for ${other} (${n} of ${all})`,
    statusSetting: (name: string) => `${name} is thinking of a word`,
    statusGuess: 'Tap a letter',
    statusHit: (letter: string) => `${letter} is in the word`,
    statusMiss: (letter: string, n: number) =>
      `No ${letter}. ${n === 1 ? '1 mistake' : `${n} mistakes`} left`,
    statusWatch: (name: string) => `${name} is guessing your word`,
    statusSolved: (name: string, points: number) =>
      points === 1 ? `Got it! 1 point for ${name}` : `Got it! ${points} points for ${name}`,
    statusSunk: (word: string) => `Sunk. The word was ${word}`,
  },
};
