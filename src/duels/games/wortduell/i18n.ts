import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Mark } from '../../kit/words/letters';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Du denkst dir ein geheimes Wort mit fünf Buchstaben aus, die andere Person auch. Finde ihres heraus, bevor sie deins hat.',
    steps: [
      'Gebt beide euer geheimes Wort ein. Fällt dir keins ein, tipp auf „Ideen“.',
      'Rate abwechselnd das Wort der anderen Person: fünf Buchstaben, dann „Raten“.',
      'Grün mit Haken: Der Buchstabe steht genau richtig. Gelb mit Pfeilen: Er kommt vor, aber an einer anderen Stelle. Grau mit Strich: Er kommt nicht vor.',
      'Nutz die Hinweise für den nächsten Versuch. Auf einem Handy gebt ihr es nach jedem Versuch weiter.',
    ],
    win: 'Wer das Wort der anderen Person mit weniger Versuchen findet. Schafft ihr es mit gleich vielen Versuchen oder beide gar nicht, ist es unentschieden.',
    details: [
      {
        title: 'Gleich viele Versuche',
        text: 'Wer mit dem Geheimwort als Letztes fertig ist, rät zuerst. Findet diese Person das Wort, hat die andere noch genau einen Versuch.',
      },
      {
        title: 'Doppelte Buchstaben',
        text: 'Jeder Buchstabe des Geheimworts zählt nur einmal. Rätst du HALLE und das Wort hat nur ein L, wird höchstens ein L markiert, das andere bleibt grau.',
      },
      {
        title: 'Ä, Ö, Ü und ß',
        text: 'Ä, Ö und Ü sind eigene Buchstaben mit eigener Taste. Statt ß schreibst du SS, zum Beispiel SPASS.',
      },
      {
        title: 'Welche Wörter gelten?',
        text: 'Geheimwörter müssen echte Wörter in der eingestellten Sprache sein, keine Namen. Steht dein Wort nicht in unserer Liste, fragen wir nach und du entscheidest ehrlich. Beim Raten ist jede Folge aus fünf Buchstaben erlaubt, auch Quatsch.',
      },
    ],
    options: {
      language: { label: 'Sprache der Wörter', values: { de: 'Deutsch', en: 'Englisch' } },
      tries: { label: 'Versuche', values: { '6': '6', '8': '8', '10': '10' } },
    },
    errors: {
      wrongLetters: 'Diese Buchstaben gibt es in der Sprache des Spiels nicht.',
      unknownWord: 'Dieses Wort kennen wir nicht. Bestätige erst, dass es ein echtes Wort ist.',
      alreadyGuessed: 'Dieses Wort hast du schon probiert.',
    },
  },
  en: {
    goal: 'You think of a secret word with five letters, and so does the other person. Find theirs before they find yours.',
    steps: [
      'Both of you enter your secret word. Can’t think of one? Tap “Ideas”.',
      'Take turns guessing the other person’s word: five letters, then “Guess”.',
      'Green with a tick: the letter is in exactly the right place. Yellow with arrows: it is in the word, but somewhere else. Grey with a line: it isn’t in the word.',
      'Use the clues for your next try. On one phone, pass it on after every try.',
    ],
    win: 'Whoever finds the other person’s word in fewer tries. The same number of tries, or neither of you finding it, makes it a draw.',
    details: [
      {
        title: 'The same number of tries',
        text: 'Whoever finishes their secret word last guesses first. If that person finds the word, the other one gets exactly one more try.',
      },
      {
        title: 'Double letters',
        text: 'Every letter of the secret word counts only once. If you guess HELLO and the word has only one L, at most one L is marked and the other one stays grey.',
      },
      {
        title: 'Letters and accents',
        text: 'English words use A to Z without accents. In German words Ä, Ö and Ü are letters with their own key, and ß is written as SS.',
      },
      {
        title: 'Which words count?',
        text: 'Secret words must be real words in the chosen language, no names. If your word isn’t on our list we ask, and you decide honestly. When guessing, any five letters are allowed, even nonsense.',
      },
    ],
    options: {
      language: { label: 'Language of the words', values: { de: 'German', en: 'English' } },
      tries: { label: 'Tries', values: { '6': '6', '8': '8', '10': '10' } },
    },
    errors: {
      wrongLetters: 'The language of this game doesn’t have these letters.',
      unknownWord: 'We don’t know this word. Please confirm that it is a real one.',
      alreadyGuessed: 'You have already tried this word.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    keyboard: 'Tastatur',
    remove: 'Löschen',
    guess: 'Raten',
    done: 'Fertig',
    marks: {
      right: 'richtige Stelle',
      elsewhere: 'andere Stelle',
      absent: 'kommt nicht vor',
    } as Record<Mark, string>,
    setTitle: { de: 'Dein geheimes Wort auf Deutsch', en: 'Dein geheimes Wort auf Englisch' },
    setNote: { de: 'Fünf Buchstaben, kein Name, SS statt ß', en: 'Fünf Buchstaben, kein Name' },
    ideas: 'Ideen',
    otherIdeas: 'Andere Ideen',
    unknown: (word: string) =>
      `${word} steht nicht in unserer Liste. Ist das wirklich ein echtes Wort und richtig geschrieben?`,
    yesReal: 'Ja, das gibt es',
    change: 'Ändern',
    saved: (word: string) => `Dein Wort: ${word}`,
    yourGuesses: (name: string) => `Wort von ${name}`,
    theirGuesses: (name: string) => `${name} rät`,
    entry: (word: string) => (word === '' ? 'Noch keine Buchstaben' : `Eingabe: ${word}`),
    noGuess: 'Noch kein Versuch',
    row: (n: number, word: string, marks: string) => `Versuch ${n}: ${word}. ${marks}`,
    statusSet: 'Denk dir ein Wort aus',
    statusStart: (name: string) => `Rate das Wort von ${name}`,
    statusLast: (name: string) => `${name} hat dein Wort. Letzter Versuch!`,
    summary: (word: string, right: number, elsewhere: number) =>
      right === WORD_SIZE
        ? `${word} ist richtig!`
        : `${word}: ${right} richtig, ${elsewhere} an anderer Stelle`,
    theySaid: (name: string, word: string) => `${name} riet ${word}. Du bist dran`,
    wonBy: (name: string, tries: number) => `${name} hat das Wort im ${tries}. Versuch erraten`,
    bothSolved: (tries: number) => `Ihr habt beide im ${tries}. Versuch richtig geraten`,
    noneSolved: 'Niemand hat das Wort erraten',
  },
  en: {
    keyboard: 'Keyboard',
    remove: 'Delete',
    guess: 'Guess',
    done: 'Done',
    marks: {
      right: 'right place',
      elsewhere: 'other place',
      absent: 'not in the word',
    } as Record<Mark, string>,
    setTitle: { de: 'Your secret word in German', en: 'Your secret word in English' },
    setNote: { de: 'Five letters, no names, SS instead of ß', en: 'Five letters, no names' },
    ideas: 'Ideas',
    otherIdeas: 'Other ideas',
    unknown: (word: string) =>
      `${word} isn’t on our list. Is it really a real word, and spelled correctly?`,
    yesReal: 'Yes, it’s real',
    change: 'Change it',
    saved: (word: string) => `Your word: ${word}`,
    yourGuesses: (name: string) => `${name}’s word`,
    theirGuesses: (name: string) => `${name}`,
    entry: (word: string) => (word === '' ? 'No letters yet' : `Entered: ${word}`),
    noGuess: 'No tries yet',
    row: (n: number, word: string, marks: string) => `Try ${n}: ${word}. ${marks}`,
    statusSet: 'Think of a word',
    statusStart: (name: string) => `Guess ${name}’s word`,
    statusLast: (name: string) => `${name} has your word. Last try!`,
    summary: (word: string, right: number, elsewhere: number) =>
      right === WORD_SIZE ? `${word} is right!` : `${word}: ${right} right, ${elsewhere} elsewhere`,
    theySaid: (name: string, word: string) => `${name} tried ${word}. Your turn`,
    wonBy: (name: string, tries: number) => `${name} got the word on try ${tries}`,
    bothSolved: (tries: number) => `You both got it on try ${tries}`,
    noneSolved: 'Nobody got the word',
  },
};

const WORD_SIZE = 5;
