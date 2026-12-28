import type { DuelTexts } from '../../kit/define';
import { onlineOnly } from '../../online';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ihr baut zusammen einen Turm. Wer ihn umwirft, verliert die Runde.',
    steps: [
      'Der Kran schwenkt mit einem Stein hin und her. Tippt abwechselnd, damit er loslässt.',
      'Der Stein muss gut auf dem Turm liegen. Jeder Stein zählt, auch die von der anderen Person.',
      'Das kleine Gewicht zeigt den Schwerpunkt an der schwächsten Stelle. Es muss über dem grünen Streifen bleiben.',
      'Liegt es zu weit am Rand, setzt den nächsten Stein auf die andere Seite.',
    ],
    win: 'Wer den Turm kippt oder daneben wirft, verliert die Runde. Wer am Ende mehr Runden gewonnen hat, gewinnt.',
    details: [
      {
        title: 'Warum der Turm kippt',
        text: 'An jeder Fuge zählt alles, was darüber liegt. Der gemeinsame Schwerpunkt davon muss über der Fläche sein, auf der sich die zwei Steine berühren. Sonst kippt der Turm genau an dieser Stelle. Breite Steine wiegen mehr.',
      },
      {
        title: 'Schwanken',
        text: 'Ein schiefer Turm schwankt stärker, ein hoher auch. Der Stein fällt senkrecht, der Turm bewegt sich in dieser Zeit weiter.',
      },
      {
        title: 'Es wird schwerer',
        text: 'Mit jedem Stein wird der Kran etwas schneller und die Steine werden schmaler.',
      },
      {
        title: 'Fertiger Turm',
        text: 'Stehen 30 Steine, ist der Turm fertig. Diese Runde zählt für niemanden. Haben am Ende beide gleich viele Runden, steht es unentschieden.',
      },
      ...onlineOnly({
        title: 'Auf zwei Handys',
        text: 'Dein Handy meldet, wann du getippt hast. Daraus rechnet der Server aus, wo der Stein landet. Die Verbindung macht deinen Tipp also nicht langsamer.',
      }),
    ],
    options: { bestOf: { label: 'Runden', values: { '1': '1', '3': '3', '5': '5' } } },
  },
  en: {
    goal: 'You build a tower together. Whoever topples it loses the round.',
    steps: [
      'The crane swings a block from side to side. Take turns tapping to let it go.',
      'The block has to sit well on the tower. Every block counts, also the ones of the other person.',
      'The small weight shows the centre of mass at the weakest joint. It has to stay above the green strip.',
      'If it gets close to the edge, put the next block on the other side.',
    ],
    win: 'Whoever topples the tower or misses it loses the round. Whoever has won more rounds at the end wins.',
    details: [
      {
        title: 'Why the tower falls',
        text: 'At every joint, everything above it counts. The shared centre of mass has to be above the area where the two blocks touch. If not, the tower topples at exactly that joint. Wide blocks weigh more.',
      },
      {
        title: 'Swaying',
        text: 'A crooked tower sways more, a high one too. The block falls straight down while the tower keeps moving.',
      },
      {
        title: 'It gets harder',
        text: 'With every block the crane gets a little faster and the blocks get narrower.',
      },
      {
        title: 'Finished tower',
        text: 'With 30 blocks the tower is finished. That round counts for nobody. If you both have the same number of rounds at the end, it’s a draw.',
      },
      ...onlineOnly({
        title: 'On two phones',
        text: 'Your phone reports when you tapped. From that the server works out where the block lands. So a slow connection does not delay your tap.',
      }),
    ],
    options: { bestOf: { label: 'Rounds', values: { '1': '1', '3': '3', '5': '5' } } },
  },
};

export default texts;

const de = {
  drop: 'Loslassen',
  next: 'Nächste Runde',
  skip: 'Überspringen',
  blocks: (n: number) => (n === 1 ? '1 Stein' : `${n} Steine`),
  steady: 'Der Turm steht sicher',
  shaky: 'Der Turm wird schief',
  danger: 'Der Turm kippt fast',
  heavy: { left: 'Schwerpunkt links', right: 'Schwerpunkt rechts' },
  tower: 'Turm von der Seite',
  toppled: 'Umgekippt!',
  toppledWhy: (side: 'left' | 'right', block: number) =>
    block === 1
      ? `Der Schwerpunkt lag zu weit ${side === 'left' ? 'links' : 'rechts'}, schon beim ersten Stein.`
      : `Der Schwerpunkt lag zu weit ${side === 'left' ? 'links' : 'rechts'}. Gekippt ist es unter Stein ${block}.`,
  missed: 'Daneben!',
  missedWhy: 'Der Stein hat den Turm nicht berührt.',
  full: 'Fertig!',
  fullWhy: 'Alle Steine stehen. Diese Runde zählt für niemanden.',
  roundOver: (n: number) => `Runde ${n} ist vorbei`,
  building: (n: number, turn: string) => `Runde ${n}. ${turn}`,
};

export const boardTexts: Record<Locale, typeof de> = {
  de,
  en: {
    drop: 'Let go',
    next: 'Next round',
    skip: 'Skip',
    blocks: (n) => (n === 1 ? '1 block' : `${n} blocks`),
    steady: 'The tower stands firm',
    shaky: 'The tower is getting crooked',
    danger: 'The tower is about to fall',
    heavy: { left: 'Weight to the left', right: 'Weight to the right' },
    tower: 'Tower from the side',
    toppled: 'Toppled!',
    toppledWhy: (side, block) =>
      block === 1
        ? `The weight was too far to the ${side}, right at the first block.`
        : `The weight was too far to the ${side}. It gave way below block ${block}.`,
    missed: 'Missed!',
    missedWhy: 'The block did not touch the tower.',
    full: 'Finished!',
    fullWhy: 'All blocks are standing. This round counts for nobody.',
    roundOver: (n) => `Round ${n} is over`,
    building: (n, turn) => `Round ${n}. ${turn}`,
  },
};
