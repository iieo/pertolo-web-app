import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Sorg dafür, dass die andere Figur keinen Schritt mehr machen kann.',
    steps: [
      'Zieh deine Figur einen Stein weiter, gerade oder schräg. Die erlaubten Steine leuchten.',
      'Nimm danach irgendeinen freien Stein weg. Er versinkt und kommt nicht wieder.',
      'Dann ist die andere Person dran. Ins Wasser und auf den Stein der anderen Figur darf niemand.',
      'Der Platz wird immer enger. Halt dir Wege offen und schneide der anderen Figur ihre ab.',
    ],
    win: 'Wer noch ziehen kann. Bist du dran und kommst nicht mehr weg, hast du verloren.',
    details: [
      {
        title: 'Welche Steine darf ich wegnehmen?',
        text: 'Jeden, auf dem keine Figur steht. Auch den Stein, von dem du gerade kommst, und auch die beiden Startsteine.',
      },
      {
        title: 'Beide sitzen fest',
        text: 'Hast du dich selbst eingesperrt, die andere Person aber im selben Zug auch, dann hast du gewonnen. Sie wäre als Nächste dran.',
      },
      {
        title: 'Unentschieden',
        text: 'Gibt es nicht. In jedem Zug verschwindet ein Stein, also sitzt irgendwann jemand fest.',
      },
    ],
    options: {
      board: { label: 'Insel', values: { small: 'Klein', classic: 'Groß' } },
    },
    errors: {
      tooFar: 'Du kommst nur auf einen freien Stein direkt neben deiner Figur.',
      removeFirst: 'Nimm erst noch einen Stein weg.',
      moveFirst: 'Zieh zuerst deine Figur.',
      occupied: 'Hier steht eine Figur.',
      gone: 'Dieser Stein ist schon weg.',
    },
  },
  en: {
    goal: 'Make sure the other islander cannot take another step.',
    steps: [
      'Move your islander one stone further, straight or diagonally. The stones you may use are lit.',
      'Then take away any free stone. It sinks and never comes back.',
      'Now it is the other person’s turn. Nobody may step into the water or onto the stone of the other islander.',
      'Space gets tighter and tighter. Keep your own ways open and cut off those of the other islander.',
    ],
    win: 'Whoever can still move. If it is your turn and you are stuck, you lose.',
    details: [
      {
        title: 'Which stones may I take?',
        text: 'Any stone without an islander on it. That includes the stone you just came from and both starting stones.',
      },
      {
        title: 'Both are stuck',
        text: 'If you locked yourself in but the other person too in the same turn, you win. They would have to move next.',
      },
      {
        title: 'Draw',
        text: 'There is none. A stone disappears every turn, so sooner or later somebody is stuck.',
      },
    ],
    options: {
      board: { label: 'Island', values: { small: 'Small', classic: 'Large' } },
    },
    errors: {
      tooFar: 'You can only step on a free stone right next to your islander.',
      removeFirst: 'Take away a stone first.',
      moveFirst: 'Move your islander first.',
      occupied: 'There is an islander here.',
      gone: 'This stone is already gone.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Insel',
    place: (row: number, col: number) => `Reihe ${row}, Spalte ${col}`,
    stone: 'Stein',
    water: 'Wasser',
    reachable: 'erreichbar',
    figure: (name: string) => `Figur von ${name}`,
    removed: (place: string) => `Zuletzt versunken: ${place}`,
    statusMove: (turn: string) => `${turn}: Figur ziehen`,
    statusRemove: (turn: string) => `${turn}: einen Stein wegnehmen`,
    stuck: (name: string) => `${name} kann keinen Schritt mehr machen.`,
    youStuck: 'Du kannst keinen Schritt mehr machen.',
  },
  en: {
    board: 'Island',
    place: (row: number, col: number) => `Row ${row}, column ${col}`,
    stone: 'stone',
    water: 'water',
    reachable: 'within reach',
    figure: (name: string) => `islander of ${name}`,
    removed: (place: string) => `Sank last: ${place}`,
    statusMove: (turn: string) => `${turn}: move your islander`,
    statusRemove: (turn: string) => `${turn}: take away a stone`,
    stuck: (name: string) => `${name} cannot take another step.`,
    youStuck: 'You cannot take another step.',
  },
};
