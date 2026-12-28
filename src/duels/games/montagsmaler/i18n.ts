import type { DuelTexts } from '../../kit/define';
import { onlineOnly, onlineText } from '../../online';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ihr spielt zusammen. Eine Person malt ein Wort, die andere errät es, bevor die Zeit um ist.',
    steps: [
      'Wer malt, sucht sich heimlich eines von drei Wörtern aus. Auf einem Handy schaut die andere Person dabei weg.',
      'Mit Losmalen startet die Zeit. Jetzt schauen beide auf das Bild. Buchstaben, Zahlen und Tipps sind verboten.',
      'Auf einem Handy ratet ihr laut. Ist das Wort gefallen, tippt die malende Person auf Erraten.' +
        onlineText('Auf zwei Handys wird das Wort getippt.'),
      'Danach tauscht ihr die Rollen.',
    ],
    win: 'Ihr beide zusammen, wenn ihr von 6 Wörtern mindestens 4 erratet oder von 10 Wörtern mindestens 7.',
    details: [
      {
        title: 'Wort vergessen?',
        text: 'Auf einem Handy ist das Wort beim Malen versteckt. Dreh das Handy kurz zu dir und tipp auf Wort zeigen. Es verschwindet von selbst wieder.',
      },
      ...onlineOnly({
        title: 'Getippte Wörter',
        text: 'Groß und klein, Umlaute, Artikel und kleine Tippfehler sind egal. Die Wörter gelten auf Deutsch und auf Englisch.',
      }),
      ...onlineOnly({
        title: 'Fast richtig',
        text: 'Auf zwei Handys sieht die malende Person jeden Versuch. Passt einer gut genug, tippt sie auf Zählt.',
      }),
      {
        title: 'Ohne Finger malen',
        text: 'Auf der Tastatur bewegst du den Stift mit den Pfeiltasten. Die Leertaste setzt ihn auf und hebt ihn wieder ab.',
      },
    ],
    options: {
      rounds: { label: 'Wörter', values: { '6': '6', '10': '10' } },
      time: { label: 'Sekunden pro Wort', values: { '60': '60', '90': '90', '120': '120' } },
    },
    errors: {
      empty: 'Schreib erst ein Wort.',
      full: 'Das Blatt ist voll. Nimm einen Strich zurück oder fang neu an.',
    },
  },
  en: {
    goal: 'You play together. One person draws a word, the other one guesses it before the time is up.',
    steps: [
      'Whoever draws secretly picks one of three words. On one phone the other person looks away.',
      'Tap Start drawing and the time runs. Now you both look at the picture. No letters, numbers or hints.',
      'On one phone, guess out loud. Once the word is said, the person drawing taps Guessed.' +
        onlineText('On two phones the word is typed.'),
      'Then you swap roles.',
    ],
    win: 'Both of you together, if you guess at least 4 out of 6 words or at least 7 out of 10.',
    details: [
      {
        title: 'Forgot the word?',
        text: 'On one phone the word is hidden while you draw. Turn the phone towards you for a moment and tap Show word. It disappears again on its own.',
      },
      ...onlineOnly({
        title: 'Typed words',
        text: 'Capitals, accents, articles and small typing errors don’t matter. Words count in English and in German.',
      }),
      ...onlineOnly({
        title: 'Almost right',
        text: 'On two phones the person drawing sees every guess. If one is good enough, they tap Counts.',
      }),
      {
        title: 'Drawing without a finger',
        text: 'On a keyboard, move the pen with the arrow keys. The space bar puts it down and lifts it again.',
      },
    ],
    options: {
      rounds: { label: 'Words', values: { '6': '6', '10': '10' } },
      time: { label: 'Seconds per word', values: { '60': '60', '90': '90', '120': '120' } },
    },
    errors: {
      empty: 'Write a word first.',
      full: 'The sheet is full. Undo a line or start again.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    chooseLocal: (name: string, other: string) => `${name} wählt, ${other} schaut weg`,
    chooseYou: 'Such dir ein Wort aus',
    chooseTitle: 'Was willst du malen?',
    remember: 'Merk es dir gut. Gleich dürfen beide aufs Handy schauen.',
    swap: 'Andere Wörter',
    start: 'Losmalen',
    pickFirst: 'Tipp auf ein Wort',
    waitWord: (name: string) => `${name} sucht sich ein Wort aus. Gleich geht es los.`,
    drawing: (name: string, other: string) => `${name} malt, ${other} rät`,
    drawYou: 'Mal los',
    guessYou: (name: string) => `${name} malt. Was ist das?`,
    round: (n: number, of: number) => `Wort ${n} von ${of}`,
    hits: (n: number, needed: number) => `${n} erraten, ${needed} braucht ihr`,
    showWord: 'Wort zeigen',
    guessed: 'Erraten',
    counts: 'Zählt',
    noGuess: 'Noch kein Versuch',
    guessLabel: 'Dein Tipp',
    send: 'Raten',
    wrong: (guess: string) => `${guess} ist es nicht`,
    sheetOf: (name: string) => `Zeichnung von ${name}`,
    sheetYours: 'Blatt zum Malen. Pfeiltasten bewegen den Stift, die Leertaste setzt ihn auf.',
    tools: 'Stifte',
    inks: ['Schwarz', 'Rot', 'Gelb', 'Grün', 'Blau', 'Braun', 'Radierer'],
    sizes: ['Dünn', 'Mittel', 'Dick'],
    undo: 'Strich zurück',
    sheetFull: 'Das Blatt ist voll',
    clear: 'Alles weg',
    solved: 'Erraten',
    timeUp: 'Die Zeit ist um',
    wordWas: 'Das Wort war',
    next: 'Nächstes Wort',
    finish: 'Zum Ergebnis',
    overview: 'Alle Wörter',
    notSolved: 'nicht erraten',
    solvedShort: 'erraten',
    result: (n: number, of: number, needed: number) =>
      `${n} von ${of} erraten, ${needed} waren nötig.`,
  },
  en: {
    chooseLocal: (name: string, other: string) => `${name} picks, ${other} looks away`,
    chooseYou: 'Pick a word',
    chooseTitle: 'What do you want to draw?',
    remember: 'Remember it well. In a moment you can both look at the phone.',
    swap: 'Other words',
    start: 'Start drawing',
    pickFirst: 'Tap a word',
    waitWord: (name: string) => `${name} is picking a word. It starts in a moment.`,
    drawing: (name: string, other: string) => `${name} draws, ${other} guesses`,
    drawYou: 'Draw!',
    guessYou: (name: string) => `${name} is drawing. What is it?`,
    round: (n: number, of: number) => `Word ${n} of ${of}`,
    hits: (n: number, needed: number) => `${n} guessed, you need ${needed}`,
    showWord: 'Show word',
    guessed: 'Guessed',
    counts: 'Counts',
    noGuess: 'No guess yet',
    guessLabel: 'Your guess',
    send: 'Guess',
    wrong: (guess: string) => `It’s not ${guess}`,
    sheetOf: (name: string) => `${name}’s drawing`,
    sheetYours: 'Sheet to draw on. Arrow keys move the pen, the space bar puts it down.',
    tools: 'Pens',
    inks: ['Black', 'Red', 'Yellow', 'Green', 'Blue', 'Brown', 'Eraser'],
    sizes: ['Thin', 'Medium', 'Thick'],
    undo: 'Undo line',
    sheetFull: 'The sheet is full',
    clear: 'Clear all',
    solved: 'Guessed',
    timeUp: 'Time is up',
    wordWas: 'The word was',
    next: 'Next word',
    finish: 'See the result',
    overview: 'All words',
    notSolved: 'not guessed',
    solvedShort: 'guessed',
    result: (n: number, of: number, needed: number) =>
      `${n} of ${of} guessed, ${needed} were needed.`,
  },
} satisfies Record<Locale, unknown>;
