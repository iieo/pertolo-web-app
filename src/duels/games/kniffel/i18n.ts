import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Würfle Kombinationen und füll dein Punkteblatt. Am Ende zählt, wer mehr Punkte hat.',
    steps: [
      'Du bist dran und wirfst alle fünf Würfel.',
      'Tipp die Würfel an, die du behalten willst, und wirf die anderen noch einmal. Du hast bis zu drei Würfe.',
      'Such dir dann ein freies Feld im Blatt aus. Dort steht schon, wie viele Punkte es bringt.',
      'Jedes Feld zählt nur einmal. Passt nichts, trägst du irgendwo eine Null ein.',
      'Danach ist die andere Person dran. Nach 13 Runden sind beide Blätter voll.',
    ],
    win: 'Wer am Ende mehr Punkte hat. Bei gleich vielen Punkten ist es unentschieden.',
    details: [
      {
        title: 'Linke Hälfte',
        text: 'Einser bis Sechser: Hier zählen nur die Würfel mit dieser Zahl. Drei Vierer bringen bei den Vierern 12 Punkte. Kommst du links auf 63 Punkte oder mehr, gibt es 35 Punkte dazu. Das klappt zum Beispiel mit drei Würfeln von jeder Zahl.',
      },
      {
        title: 'Dreierpasch und Viererpasch',
        text: 'Drei oder vier gleiche Würfel. Es zählen die Augen aller fünf Würfel zusammen.',
      },
      {
        title: 'Full House',
        text: 'Drei gleiche und zwei gleiche, zum Beispiel 3 3 5 5 5. Das bringt 25 Punkte.',
      },
      {
        title: 'Straßen',
        text: 'Kleine Straße: vier Zahlen hintereinander, 30 Punkte. Große Straße: fünf Zahlen hintereinander, 40 Punkte.',
      },
      {
        title: 'Kniffel und Chance',
        text: 'Kniffel: fünf gleiche Würfel, 50 Punkte. Chance: Hier passt alles, es zählen die Augen aller Würfel.',
      },
      {
        title: 'Weitere Kniffel',
        text: 'Hast du schon 50 Punkte im Feld Kniffel und wirfst wieder fünf gleiche, bekommst du 50 Punkte extra. Du trägst den Wurf ganz normal in ein freies Feld ein. Ist das Feld Kniffel und auch das Feld dieser Zahl schon belegt, ist der Wurf ein Joker: Er zählt dann auch als Full House, kleine oder große Straße. Wer das nicht mag, schaltet es in den Einstellungen aus.',
      },
    ],
    options: {
      extra: {
        label: 'Weitere Kniffel',
        description: 'Jeder weitere Kniffel bringt 50 Punkte extra und kann ein Joker sein.',
        values: { yes: 'Zählen extra', no: 'Ohne Extra' },
      },
    },
    errors: {
      noRolls: 'Du hast schon dreimal gewürfelt. Such dir ein Feld aus.',
      keepAll: 'Du behältst alle Würfel. Trag die Punkte ein oder gib einen Würfel frei.',
      rollFirst: 'Erst würfeln, dann eintragen.',
      taken: 'In diesem Feld steht schon etwas.',
    },
  },
  en: {
    goal: 'Roll combinations and fill your score sheet. In the end the higher total counts.',
    steps: [
      'On your turn you roll all five dice.',
      'Tap the dice you want to keep and roll the others again. You have up to three rolls.',
      'Then pick a free field on the sheet. It already shows how many points it brings.',
      'Every field counts only once. If nothing fits, you enter a zero somewhere.',
      'Then the other person rolls. After 13 rounds both sheets are full.',
    ],
    win: 'Whoever has more points at the end. With equal points it is a draw.',
    details: [
      {
        title: 'Left half',
        text: 'Ones to sixes: only dice with that number count. Three fours bring 12 points in the fours. If you reach 63 points or more on the left, you get 35 extra. Three dice of every number would do it, for example.',
      },
      {
        title: 'Three and four of a kind',
        text: 'Three or four equal dice. The pips of all five dice are added up.',
      },
      {
        title: 'Full house',
        text: 'Three equal dice and two equal dice, for example 3 3 5 5 5. That brings 25 points.',
      },
      {
        title: 'Straights',
        text: 'Small straight: four numbers in a row, 30 points. Large straight: five numbers in a row, 40 points.',
      },
      {
        title: 'Five of a kind and chance',
        text: 'Five of a kind: five equal dice, 50 points. Chance: anything fits, the pips of all dice are added up.',
      },
      {
        title: 'Another five of a kind',
        text: 'If your field for five of a kind already has 50 points and you roll five equal dice again, you get 50 points extra. You enter the roll in a free field as usual. If that field and the field of this number are both taken, the roll is a joker: it then also counts as full house, small or large straight. If you don’t like that, switch it off in the settings.',
      },
    ],
    options: {
      extra: {
        label: 'More fives of a kind',
        description: 'Every further five of a kind brings 50 extra points and can be a joker.',
        values: { yes: 'Count extra', no: 'No extra' },
      },
    },
    errors: {
      noRolls: 'You have rolled three times. Pick a field.',
      keepAll: 'You are keeping all dice. Enter the points or let go of a die.',
      rollFirst: 'Roll first, then enter points.',
      taken: 'This field is already taken.',
    },
  },
};

export default texts;

export interface FieldText {
  name: string;
  hint: string;
}

const numbersDe = ['Einser', 'Zweier', 'Dreier', 'Vierer', 'Fünfer', 'Sechser'];
const numbersEn = ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes'];

const field = (name: string, hint: string): FieldText => ({ name, hint });

export const boardTexts = {
  de: {
    fields: [
      ...numbersDe.map((name, i) => field(name, `Alle Würfel mit ${i + 1} zählen`)),
      field('Dreierpasch', 'Drei gleiche, alle Augen zählen'),
      field('Viererpasch', 'Vier gleiche, alle Augen zählen'),
      field('Full House', 'Drei gleiche und zwei gleiche: 25'),
      field('Kl. Straße', 'Vier Zahlen hintereinander: 30'),
      field('Gr. Straße', 'Fünf Zahlen hintereinander: 40'),
      field('Kniffel', 'Fünf gleiche: 50'),
      field('Chance', 'Alle Augen zählen'),
    ],
    sheet: 'Punkteblatt',
    dice: 'Würfel',
    bonus: 'Bonus ab 63',
    bonusLabel: (name: string, sum: number, reached: boolean) =>
      reached ? `${name}: 35 Punkte Bonus` : `${name}: ${sum} von 63 Punkten für den Bonus`,
    extras: 'Weitere',
    extrasLabel: (name: string, points: number) => `${name}: ${points} Punkte für weitere Kniffel`,
    free: 'frei',
    possible: (points: number) => (points === 1 ? '1 Punkt möglich' : `${points} Punkte möglich`),
    roll: 'Würfeln',
    rollAgain: (left: number) => `Würfeln (noch ${left})`,
    pickField: 'Feld aussuchen',
    enter: (points: number) => `Eintragen: ${points}`,
    keepHint: 'Tipp auf Würfel, die du behalten willst.',
    fieldHint: 'Such dir jetzt ein Feld aus.',
    startHint: 'Würfle los.',
    extraHint: 'Noch ein Kniffel: 50 Punkte extra!',
    entered: (name: string, fieldName: string, points: number, extra: boolean) =>
      `${name}: ${fieldName}, ${points}${extra ? ' plus 50 extra' : ''}.`,
    rollsLeft: (left: number) =>
      left === 0 ? 'Kein Wurf übrig.' : left === 1 ? 'Noch ein Wurf.' : `Noch ${left} Würfe.`,
  },
  en: {
    fields: [
      ...numbersEn.map((name, i) => field(name, `All dice showing ${i + 1} count`)),
      field('3 of a kind', 'Three equal dice, all pips count'),
      field('4 of a kind', 'Four equal dice, all pips count'),
      field('Full house', 'Three equal and two equal dice: 25'),
      field('Sm. straight', 'Four numbers in a row: 30'),
      field('Lg. straight', 'Five numbers in a row: 40'),
      field('5 of a kind', 'Five equal dice: 50'),
      field('Chance', 'All pips count'),
    ],
    sheet: 'Score sheet',
    dice: 'Dice',
    bonus: 'Bonus at 63',
    bonusLabel: (name: string, sum: number, reached: boolean) =>
      reached ? `${name}: 35 bonus points` : `${name}: ${sum} of 63 points for the bonus`,
    extras: 'Extra',
    extrasLabel: (name: string, points: number) =>
      `${name}: ${points} points for more fives of a kind`,
    free: 'free',
    possible: (points: number) => (points === 1 ? '1 point possible' : `${points} points possible`),
    roll: 'Roll',
    rollAgain: (left: number) => `Roll (${left} left)`,
    pickField: 'Pick a field',
    enter: (points: number) => `Enter: ${points}`,
    keepHint: 'Tap the dice you want to keep.',
    fieldHint: 'Now pick a field.',
    startHint: 'Roll the dice.',
    extraHint: 'Another five of a kind: 50 points extra!',
    entered: (name: string, fieldName: string, points: number, extra: boolean) =>
      `${name}: ${fieldName}, ${points}${extra ? ' plus 50 extra' : ''}.`,
    rollsLeft: (left: number) =>
      left === 0 ? 'No rolls left.' : left === 1 ? 'One roll left.' : `${left} rolls left.`,
  },
};
