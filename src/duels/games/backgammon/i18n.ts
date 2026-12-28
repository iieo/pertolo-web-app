import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring alle 15 Steine einmal um das Brett in dein Heimfeld und dann vom Brett. Wer das zuerst schafft, gewinnt.',
    steps: [
      'Würfle. Jeder Würfel ist ein Zug mit einem Stein, bei einer 5 und einer 3 also einmal fünf und einmal drei Felder. Das darf auch derselbe Stein sein. Bei einem Pasch ziehst du viermal.',
      'Die kleinen Pfeile am Rand zeigen, in welche Richtung du läufst. Ihr lauft gegeneinander.',
      'Tipp auf einen Stein. Die hellen Punkte zeigen, wohin er darf. Felder mit zwei oder mehr fremden Steinen sind gesperrt.',
      'Steht dort nur ein einzelner fremder Stein, wirfst du ihn. Er muss auf die Leiste in der Mitte und ganz von vorn beginnen.',
      'Sind alle deine Steine in deinem Heimfeld, also in den letzten sechs Feldern vor deiner Ablage, darfst du sie hinauswürfeln.',
    ],
    win: 'Wer zuerst alle 15 Steine in der eigenen Ablage hat.',
    details: [
      {
        title: 'Wer beginnt',
        text: 'Am Anfang wird für beide ein Würfel geworfen. Der höhere beginnt und zieht gleich mit diesen beiden Zahlen.',
      },
      {
        title: 'Geworfene Steine',
        text: 'Solange du einen Stein auf der Leiste hast, darfst du nichts anderes ziehen. Er kommt am Anfang deines Weges wieder herein: mit einer 1 auf das erste Feld, mit einer 6 auf das sechste. Sind die Felder deiner Zahlen gesperrt, setzt du aus.',
      },
      {
        title: 'Beide Würfel benutzen',
        text: 'Wenn es irgendwie geht, musst du beide Zahlen ziehen, bei einem Pasch alle vier. Geht nur eine von beiden, muss es die höhere sein, falls sie möglich ist. Das Spiel zeigt dir nur Züge, die erlaubt sind.',
      },
      {
        title: 'Hinauswürfeln',
        text: 'Mit einer 4 nimmst du einen Stein vom vierten Feld vor deiner Ablage. Ist deine Zahl höher als dein hinterster Stein, nimmst du den hintersten heraus. Wirst du noch einmal geworfen, muss der Stein erst wieder ins Heimfeld.',
      },
      {
        title: 'Zurücknehmen',
        text: 'Mit Zurück nimmst du deine Züge wieder zurück, bis du auf Fertig tippst. Nur der letzte Stein beendet das Spiel sofort.',
      },
      {
        title: 'Gammon und Backgammon',
        text: 'Spielt ihr um mehrere Punkte, bringt ein Sieg einen Punkt. Hat die andere Person noch keinen Stein draußen, ist das ein Gammon und zählt zwei. Steht außerdem noch einer ihrer Steine auf der Leiste oder in deinem Heimfeld, ist es ein Backgammon und zählt drei. Das könnt ihr in den Einstellungen ausschalten. Den Verdopplungswürfel gibt es hier nicht.',
      },
    ],
    options: {
      target: {
        label: 'Punkte zum Sieg',
        description: 'Bei 1 ist nach einem Spiel Schluss.',
        values: { '1': '1', '3': '3', '5': '5', '7': '7' },
      },
      gammon: {
        label: 'Gammon und Backgammon',
        description: 'Ein hoher Sieg zählt zwei oder drei Punkte.',
        values: { yes: 'Zählen mehr', no: 'Immer 1' },
      },
    },
    errors: {
      barFirst: 'Erst muss dein Stein von der Leiste ins Spiel.',
      notAllowed: 'So darfst du gerade nicht ziehen.',
      mustMove: 'Du kannst noch ziehen, also musst du auch.',
    },
  },
  en: {
    goal: 'Bring all 15 checkers once around the board into your home and then off the board. Whoever does that first wins.',
    steps: [
      'Roll. Each die is one move with one checker, so a 5 and a 3 mean five points and three points. It may be the same checker. With a double you move four times.',
      'The small arrows on the edge show which way you go. You move in opposite directions.',
      'Tap a checker. The bright dots show where it may go. Points with two or more checkers of the other person are blocked.',
      'If there is just a single checker of the other person, you hit it. It goes to the bar in the middle and has to start all over.',
      'Once all your checkers are in your home, which is the last six points before your tray, you may bear them off.',
    ],
    win: 'Whoever has all 15 checkers in their own tray first.',
    details: [
      {
        title: 'Who begins',
        text: 'At the start one die is thrown for each of you. The higher one begins and plays both of these numbers.',
      },
      {
        title: 'Checkers on the bar',
        text: 'As long as you have a checker on the bar, you can’t move anything else. It comes back in at the start of your way: with a 1 on the first point, with a 6 on the sixth. If the points of your numbers are blocked, you miss the turn.',
      },
      {
        title: 'Using both dice',
        text: 'If there is any way to do it, you have to play both numbers, or all four with a double. If only one of them works, it has to be the higher one if possible. The game only shows moves that are allowed.',
      },
      {
        title: 'Bearing off',
        text: 'With a 4 you take a checker off the fourth point before your tray. If your number is higher than your farthest checker, you take the farthest one off. If you get hit again, that checker has to come home first.',
      },
      {
        title: 'Taking back',
        text: 'Undo takes your moves back until you tap Done. Only the very last checker ends the game at once.',
      },
      {
        title: 'Gammon and backgammon',
        text: 'If you play for several points, a win brings one point. If the other person has not borne off a single checker, that is a gammon and counts two. If one of their checkers is also still on the bar or in your home, it is a backgammon and counts three. You can switch this off in the settings. There is no doubling cube here.',
      },
    ],
    options: {
      target: {
        label: 'Points to win',
        description: 'With 1 it is over after one game.',
        values: { '1': '1', '3': '3', '5': '5', '7': '7' },
      },
      gammon: {
        label: 'Gammon and backgammon',
        description: 'A big win counts two or three points.',
        values: { yes: 'Count more', no: 'Always 1' },
      },
    },
    errors: {
      barFirst: 'Your checker on the bar has to come in first.',
      notAllowed: 'You can’t move like that right now.',
      mustMove: 'You can still move, so you have to.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Backgammon-Brett',
    dice: 'Deine Würfel',
    point: (n: number) => `Feld ${n}`,
    bar: (name: string) => `Leiste, ${name}`,
    tray: (name: string) => `Ablage von ${name}`,
    checkers: (n: number, name: string) =>
      n === 1 ? `1 Stein von ${name}` : `${n} Steine von ${name}`,
    empty: 'leer',
    movable: 'kann ziehen',
    target: 'Ziel',
    roll: 'Würfeln',
    undo: 'Zurück',
    done: 'Fertig',
    skip: 'Weiter',
    nextGame: 'Nächstes Spiel',
    opening: (names: readonly [string, string], [a, b]: readonly [number, number], first: string) =>
      `${names[0]} ${a}, ${names[1]} ${b}. ${first} beginnt.`,
    rolled: (name: string, dice: string) => `${name}: ${dice}.`,
    and: ' und ',
    double: (n: number) => `Pasch ${n}`,
    pick: 'Tipp auf einen Stein.',
    enterFirst: 'Erst den Stein von der Leiste.',
    noMove: 'Kein Zug möglich.',
    allDone: 'Alles gezogen.',
    kinds: {
      single: 'gewinnt das Spiel',
      gammon: 'gewinnt mit Gammon',
      backgammon: 'gewinnt mit Backgammon',
    },
    gameWon: (name: string, kind: string, points: number | null) =>
      `${name} ${kind}${points === null ? '' : points === 1 ? ': 1 Punkt' : `: ${points} Punkte`}.`,
  },
  en: {
    board: 'Backgammon board',
    dice: 'Your dice',
    point: (n: number) => `Point ${n}`,
    bar: (name: string) => `Bar, ${name}`,
    tray: (name: string) => `${name}’s tray`,
    checkers: (n: number, name: string) =>
      n === 1 ? `1 checker of ${name}` : `${n} checkers of ${name}`,
    empty: 'empty',
    movable: 'can move',
    target: 'target',
    roll: 'Roll',
    undo: 'Undo',
    done: 'Done',
    skip: 'Continue',
    nextGame: 'Next game',
    opening: (names: readonly [string, string], [a, b]: readonly [number, number], first: string) =>
      `${names[0]} ${a}, ${names[1]} ${b}. ${first} begins.`,
    rolled: (name: string, dice: string) => `${name}: ${dice}.`,
    and: ' and ',
    double: (n: number) => `double ${n}`,
    pick: 'Tap a checker.',
    enterFirst: 'The checker on the bar goes first.',
    noMove: 'No move possible.',
    allDone: 'All moves made.',
    kinds: {
      single: 'wins the game',
      gammon: 'wins with a gammon',
      backgammon: 'wins with a backgammon',
    },
    gameWon: (name: string, kind: string, points: number | null) =>
      `${name} ${kind}${points === null ? '' : points === 1 ? ': 1 point' : `: ${points} points`}.`,
  },
};
