import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Roll die Kugel die Bahn hinunter und wirf möglichst viele Kegel um.',
    steps: [
      'Zieh die Kugel an ihren Platz und tipp dorthin, wo sie hinrollen soll. Stell Drall und Kraft ein und drück auf „Rollen“.',
      'In jeder Runde stehen zehn Kegel. Du hast zwei Würfe, um alle umzuwerfen. Danach ist die andere Person dran.',
      'Fallen alle zehn beim ersten Wurf, ist das ein Strike. Dann zählen deine nächsten zwei Würfe doppelt: einmal normal und einmal für den Strike.',
      'Räumst du mit dem zweiten Wurf den Rest ab, ist das ein Spare. Dann zählt dein nächster Wurf doppelt.',
    ],
    win: 'Wer nach allen Runden mehr Punkte hat.',
    details: [
      {
        title: 'Die Tafel lesen',
        text: 'X heißt Strike, ein Schrägstrich heißt Spare, ein Strich heißt nichts getroffen. Die Zahl darunter ist die Summe bis zu dieser Runde. Sie erscheint erst, wenn alle Würfe da sind, die noch dazu zählen. Oben beim Namen steht, was du schon sicher hast.',
      },
      {
        title: 'Die letzte Runde',
        text: 'Wirfst du in der letzten Runde einen Strike oder Spare, darfst du insgesamt dreimal rollen. Es zählen einfach alle Kegel, die dabei fallen.',
      },
      {
        title: 'Drall',
        text: 'Vorn ist die Bahn geölt, dort rollt die Kugel geradeaus. Auf dem letzten Stück greift der Drall und zieht sie zur Seite. Am meisten fällt, wenn die Kugel schräg knapp neben den vordersten Kegel trifft.',
      },
      {
        title: 'Kein Wurf ist ganz gleich',
        text: 'Wie bei einer echten Hand weicht jeder Wurf zufällig ein kleines bisschen ab. Mit viel Kraft wird die Abweichung größer.',
      },
      {
        title: 'Rinne',
        text: 'Rollt die Kugel in die Rinne, trifft sie nichts mehr. Kegel, die nur wackeln oder ein Stück rutschen, bleiben stehen und kommen an ihren Platz zurück.',
      },
      {
        title: 'Langes Spiel',
        text: 'Normal sind es fünf Runden. In den Einstellungen könnt ihr auch zehn wählen, wie auf einer echten Bowlingbahn.',
      },
    ],
    options: { frames: { label: 'Runden', values: { '5': '5', '10': '10' } } },
    errors: {
      stillRolling: 'Die Kugel rollt noch.',
      aimForward: 'Ziel nach vorn, zu den Kegeln.',
    },
  },
  en: {
    goal: 'Roll the ball down the lane and knock over as many pins as you can.',
    steps: [
      'Drag the ball into place and tap where it should roll. Set spin and power and press “Roll”.',
      'There are ten pins in every round. You have two balls to knock them all down. Then the other person is up.',
      'If all ten fall with the first ball, that is a strike. Your next two balls then count twice: once as usual and once for the strike.',
      'If you clear the rest with your second ball, that is a spare. Your next ball then counts twice.',
    ],
    win: 'Whoever has more points after all rounds.',
    details: [
      {
        title: 'Reading the sheet',
        text: 'X means strike, a slash means spare, a dash means nothing was hit. The number below is the sum up to this round. It only appears when all balls that still count for it have been rolled. Next to your name you see what you have for sure.',
      },
      {
        title: 'The last round',
        text: 'If you roll a strike or a spare in the last round, you get three balls in all. Every pin that falls simply counts.',
      },
      {
        title: 'Spin',
        text: 'The front of the lane is oiled and the ball rolls straight there. On the last part the spin grips and pulls it to the side. Most pins fall when the ball hits at an angle, just beside the front pin.',
      },
      {
        title: 'No two balls are the same',
        text: 'Like with a real hand, every ball is off by a tiny random bit. More power makes it a little more.',
      },
      {
        title: 'Gutter',
        text: 'If the ball rolls into the gutter, it hits nothing any more. Pins that only wobble or slide a bit stay up and go back to their place.',
      },
      {
        title: 'Long game',
        text: 'You normally play five rounds. You can also choose ten in the settings, like in a real bowling alley.',
      },
    ],
    options: { frames: { label: 'Rounds', values: { '5': '5', '10': '10' } } },
    errors: {
      stillRolling: 'The ball is still rolling.',
      aimForward: 'Aim forward, towards the pins.',
    },
  },
};

export default texts;

const degreesDe = (n: number) =>
  n === 0 ? 'geradeaus' : `${Math.abs(n)} Grad nach ${n < 0 ? 'links' : 'rechts'}`;
const degreesEn = (n: number) =>
  n === 0 ? 'straight ahead' : `${Math.abs(n)} degrees to the ${n < 0 ? 'left' : 'right'}`;

export const boardTexts = {
  de: {
    place: 'Platz',
    placed: (n: number) =>
      n === 0 ? 'Mitte' : `${Math.abs(n)} Prozent nach ${n < 0 ? 'links' : 'rechts'}`,
    direction: 'Richtung',
    angle: degreesDe,
    spin: 'Drall',
    spun: (n: number) =>
      n === 0 ? 'kein Drall' : `${Math.abs(n)} Prozent nach ${n < 0 ? 'links' : 'rechts'}`,
    side: (n: number) => (n === 0 ? '0' : `${Math.abs(n)} ${n < 0 ? 'links' : 'rechts'}`),
    power: 'Kraft',
    percent: (n: number) => `${n} Prozent`,
    roll: 'Rollen',
    skip: 'Tipp auf die Bahn, um nicht zu warten',
    wait: 'Gleich bist du wieder dran',
    round: (n: number, ball: number) => `Runde ${n}, Wurf ${ball}`,
    rolling: (name: string) => `${name} rollt`,
    strike: 'Strike!',
    spare: 'Spare!',
    gutter: 'Rinne.',
    pins: (n: number) => (n === 0 ? 'Daneben.' : n === 1 ? '1 Kegel.' : `${n} Kegel.`),
    sheet: (name: string) => `Tafel von ${name}`,
    roundShort: 'Runde',
    marks: { X: 'Strike', '/': 'Spare', '-': 'nichts' } as Record<string, string>,
  },
  en: {
    place: 'Place',
    placed: (n: number) =>
      n === 0 ? 'middle' : `${Math.abs(n)} percent to the ${n < 0 ? 'left' : 'right'}`,
    direction: 'Direction',
    angle: degreesEn,
    spin: 'Spin',
    spun: (n: number) =>
      n === 0 ? 'no spin' : `${Math.abs(n)} percent to the ${n < 0 ? 'left' : 'right'}`,
    side: (n: number) => (n === 0 ? '0' : `${Math.abs(n)} ${n < 0 ? 'left' : 'right'}`),
    power: 'Power',
    percent: (n: number) => `${n} percent`,
    roll: 'Roll',
    skip: 'Tap the lane to skip ahead',
    wait: 'Your turn is coming up',
    round: (n: number, ball: number) => `Round ${n}, ball ${ball}`,
    rolling: (name: string) => `${name} rolls`,
    strike: 'Strike!',
    spare: 'Spare!',
    gutter: 'Gutter ball.',
    pins: (n: number) => (n === 0 ? 'Missed.' : n === 1 ? '1 pin.' : `${n} pins.`),
    sheet: (name: string) => `Sheet of ${name}`,
    roundShort: 'Round',
    marks: { X: 'strike', '/': 'spare', '-': 'nothing' } as Record<string, string>,
  },
};
