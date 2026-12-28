import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Schlag den Puck ins Tor der anderen Person und lass ihn nicht in dein eigenes.',
    steps: [
      'Legt das Handy flach zwischen euch. Jede Person sitzt an einem Ende und spielt auf ihrer Hälfte.',
      'Leg einen Finger auf deine Hälfte. Dein Schläger folgt ihm überall hin, aber nie über die Mittellinie.',
      'Triff den Puck mit Schwung. Er prallt von den Banden ab und wird mit der Zeit langsamer.',
      'Fällt ein Tor, liegt der Puck danach vor der Person, die es kassiert hat. Es geht sofort weiter.',
    ],
    win: 'Wer zuerst sieben Tore hat. In den Einstellungen gehen auch drei oder zehn.',
    details: [
      {
        title: 'Am Computer',
        text: 'Person 1 spielt mit den Tasten W, A, S und D, Person 2 mit den Pfeiltasten. Liegt der Tisch quer, spielt Person 1 links, sonst unten. Ihr könnt den Schläger auch mit gedrückter Maus ziehen.',
      },
      {
        title: 'Eigentore',
        text: 'Ein Eigentor zählt für die andere Person.',
      },
      {
        title: 'Puck an der Bande',
        text: 'Drückst du den Puck gegen eine Bande, weicht dein Schläger ein Stück zurück. So bleibt der Puck nie stecken.',
      },
      {
        title: 'Pause',
        text: 'Öffnet die Regeln, dann hält das Spiel an. Danach geht es mit einem kurzen Moment Ruhe weiter.',
      },
      {
        title: 'Länge',
        text: 'In den Einstellungen könnt ihr auch bis drei oder bis zehn Tore spielen.',
      },
    ],
    options: {
      goals: { label: 'Tore zum Sieg', values: { '3': '3', '7': '7', '10': '10' } },
    },
  },
  en: {
    goal: 'Hit the puck into the goal of the other person and keep it out of yours.',
    steps: [
      'Put the phone flat between you. Each of you sits at one end and plays on that half.',
      'Put a finger on your half. Your paddle follows it everywhere, but never across the middle line.',
      'Hit the puck with a swing. It bounces off the sides and gets slower over time.',
      'After a goal the puck lies in front of the person who let it in. Play goes on at once.',
    ],
    win: 'Whoever gets seven goals first. In the settings you can choose three or ten instead.',
    details: [
      {
        title: 'On a computer',
        text: 'Person 1 plays with the keys W, A, S and D, person 2 with the arrow keys. If the table lies on its side, person 1 plays on the left, otherwise at the bottom. You can also drag a paddle with the mouse button held down.',
      },
      {
        title: 'Own goals',
        text: 'An own goal counts for the other person.',
      },
      {
        title: 'Puck at the side',
        text: 'If you press the puck against a side, your paddle gives way a little. That is why the puck never gets stuck.',
      },
      {
        title: 'Break',
        text: 'Open the rules and the game stops. It goes on after a short moment of rest.',
      },
      {
        title: 'Length',
        text: 'In the settings you can also play to three or to ten goals.',
      },
    ],
    options: {
      goals: { label: 'Goals to win', values: { '3': '3', '7': '7', '10': '10' } },
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    start: (n: number) => `Wer zuerst ${n} Tore hat, gewinnt`,
    goal: (name: string) => `Tor für ${name}!`,
    keys: (a: string, b: string) => `${a}: W A S D. ${b}: Pfeiltasten.`,
  },
  en: {
    start: (n: number) => `First to ${n} goals wins`,
    goal: (name: string) => `Goal for ${name}!`,
    keys: (a: string, b: string) => `${a}: W A S D. ${b}: arrow keys.`,
  },
};
