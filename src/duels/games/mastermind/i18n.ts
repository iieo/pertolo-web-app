import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Eine Person legt einen geheimen Code aus bunten Steinen, die andere knackt ihn mit möglichst wenig Versuchen. Dann tauscht ihr.',
    steps: [
      'Die erste Person legt heimlich ihren Code. Jede Farbe hat auch eine eigene Form.',
      'Die andere Person legt einen Versuch und drückt auf „Prüfen“.',
      'Neben dem Versuch steht die Antwort. Volles Quadrat: Ein Stein stimmt mit Farbe und Platz. Offener Ring: Eine Farbe stimmt, liegt aber am falschen Platz.',
      'Die Antwort verrät nur, wie viele Steine stimmen, nicht welche. Mit den Hinweisen legst du den nächsten Versuch, höchstens zehn.',
      'Danach tauscht ihr. Wer gerade geknackt hat, legt den nächsten Code.',
    ],
    win: 'Wer für seine Codes zusammen weniger Versuche braucht. Bei gleich vielen ist es unentschieden.',
    details: [
      {
        title: 'Nicht geknackt',
        text: 'Ist der Code nach zehn Versuchen nicht geknackt, zählt das als elf Versuche.',
      },
      {
        title: 'Wie genau gezählt wird',
        text: 'Jeder Stein des Codes gibt höchstens ein Zeichen, volle Quadrate zuerst. Liegt eine Farbe im Versuch zweimal, im Code aber nur einmal, gibt es dafür nur ein Zeichen.',
      },
      {
        title: 'Farben mehrfach',
        text: 'Steht die Einstellung auf Nein, kommt jede Farbe im Code und in den Versuchen höchstens einmal vor. Mit Ja darf eine Farbe auch mehrmals liegen, das ist schwerer.',
      },
      {
        title: 'Zahl neben dem Namen',
        text: 'Das sind die Versuche für die Codes, die schon fertig sind.',
      },
    ],
    options: {
      length: { label: 'Steine im Code', values: { '4': '4', '5': '5' } },
      colors: { label: 'Farben', values: { '6': '6', '8': '8' } },
      repeats: { label: 'Farben mehrfach', values: { no: 'Nein', yes: 'Ja' } },
      rounds: { label: 'Codes pro Person', values: { '1': '1', '2': '2', '3': '3' } },
    },
    errors: {
      noRepeats: 'Jede Farbe darf nur einmal vorkommen.',
      alreadyTried: 'Genau diesen Versuch hattest du schon.',
    },
  },
  en: {
    goal: 'One person makes a secret code of coloured stones, the other cracks it in as few tries as possible. Then you swap.',
    steps: [
      'The first person secretly makes their code. Every colour also has its own shape.',
      'The other person places a try and presses “Check”.',
      'The answer is next to the try. Solid square: one stone has the right colour and the right place. Open ring: one colour is right, but it’s in the wrong place.',
      'The answer only tells you how many stones are right, not which ones. Use it for your next try. You have ten at most.',
      'Then you swap. Whoever has just been cracking makes the next code.',
    ],
    win: 'Whoever needs fewer tries for all their codes together. The same number is a draw.',
    details: [
      {
        title: 'Not cracked',
        text: 'If the code isn’t cracked after ten tries, that counts as eleven tries.',
      },
      {
        title: 'How exactly it is counted',
        text: 'Every stone of the code gives one mark at most, solid squares first. If a colour is in the try twice but in the code only once, there is only one mark for it.',
      },
      {
        title: 'Repeated colours',
        text: 'With No, every colour appears at most once in the code and in the tries. With Yes, a colour may appear several times, which is harder.',
      },
      {
        title: 'The number next to the name',
        text: 'These are the tries for the codes that are already done.',
      },
    ],
    options: {
      length: { label: 'Stones in the code', values: { '4': '4', '5': '5' } },
      colors: { label: 'Colours', values: { '6': '6', '8': '8' } },
      repeats: { label: 'Repeated colours', values: { no: 'No', yes: 'Yes' } },
      rounds: { label: 'Codes per person', values: { '1': '1', '2': '2', '3': '3' } },
    },
    errors: {
      noRepeats: 'Every colour can only be used once.',
      alreadyTried: 'You have already tried exactly this.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    gems: [
      'Roter Kreis',
      'Blaues Quadrat',
      'Grünes Dreieck',
      'Gelbe Raute',
      'Lila Stern',
      'Oranges Kreuz',
      'Weißer Mond',
      'Türkises Herz',
    ],
    palette: 'Steine',
    empty: 'leer',
    slot: (n: number, gem: string) => `Platz ${n}, ${gem}`,
    current: 'Dein Versuch',
    yourCode: 'Dein geheimer Code',
    code: 'Der Code',
    tries: 'Versuche',
    row: (n: number, gems: string, exact: number, partial: number) =>
      `Versuch ${n}: ${gems}. ${exact} am richtigen Platz, ${partial} am falschen Platz`,
    check: 'Prüfen',
    done: 'Fertig',
    random: 'Zufällig',
    next: 'Jetzt legst du einen Code',
    setHint: (repeats: boolean) =>
      repeats
        ? 'Tipp auf Steine. Farben dürfen mehrfach vorkommen. Ein Tipp auf einen Platz leert ihn wieder.'
        : 'Tipp auf Steine. Jede Farbe nur einmal. Ein Tipp auf einen Platz leert ihn wieder.',
    legendExact: 'Farbe und Platz stimmen',
    legendPartial: 'Nur die Farbe stimmt',
    statusSet: (other: string) => `Leg einen Code für ${other}`,
    statusSetting: (name: string) => `${name} legt einen Code`,
    statusGuess: 'Leg deinen ersten Versuch',
    statusBeat: (name: string, n: number) =>
      `${name} steht bei ${n} Versuchen. Schaffst du weniger?`,
    statusWatch: (name: string) => `${name} knackt deinen Code`,
    statusAnswer: (exact: number, partial: number) =>
      exact + partial === 0
        ? 'Keine dieser Farben kommt vor'
        : `${exact} am richtigen Platz, ${partial} am falschen Platz`,
    statusSolved: (name: string, n: number) =>
      n === 1 ? `${name} hat ihn beim ersten Versuch!` : `Geknackt! ${name} brauchte ${n} Versuche`,
    statusFailed: (name: string) => `Nicht geknackt. Das zählt für ${name} als 11 Versuche`,
    detail: (a: string, x: number, b: string, y: number) => `Versuche: ${a} ${x}, ${b} ${y}.`,
  },
  en: {
    gems: [
      'Red circle',
      'Blue square',
      'Green triangle',
      'Yellow diamond',
      'Purple star',
      'Orange cross',
      'White moon',
      'Teal heart',
    ],
    palette: 'Stones',
    empty: 'empty',
    slot: (n: number, gem: string) => `Place ${n}, ${gem}`,
    current: 'Your try',
    yourCode: 'Your secret code',
    code: 'The code',
    tries: 'Tries',
    row: (n: number, gems: string, exact: number, partial: number) =>
      `Try ${n}: ${gems}. ${exact} in the right place, ${partial} in the wrong place`,
    check: 'Check',
    done: 'Done',
    random: 'Random',
    next: 'Now you make a code',
    setHint: (repeats: boolean) =>
      repeats
        ? 'Tap stones. Colours may appear more than once. Tap a place to empty it.'
        : 'Tap stones. Every colour only once. Tap a place to empty it.',
    legendExact: 'Colour and place are right',
    legendPartial: 'Only the colour is right',
    statusSet: (other: string) => `Make a code for ${other}`,
    statusSetting: (name: string) => `${name} is making a code`,
    statusGuess: 'Place your first try',
    statusBeat: (name: string, n: number) =>
      `${name} is at ${n} ${n === 1 ? 'try' : 'tries'}. Can you do better?`,
    statusWatch: (name: string) => `${name} is cracking your code`,
    statusAnswer: (exact: number, partial: number) =>
      exact + partial === 0
        ? 'None of these colours is in it'
        : `${exact} in the right place, ${partial} in the wrong place`,
    statusSolved: (name: string, n: number) =>
      n === 1 ? `${name} got it on the first try!` : `Cracked! ${name} needed ${n} tries`,
    statusFailed: (name: string) => `Not cracked. That counts as 11 tries for ${name}`,
    detail: (a: string, x: number, b: string, y: number) => `Tries: ${a} ${x}, ${b} ${y}.`,
  },
};
