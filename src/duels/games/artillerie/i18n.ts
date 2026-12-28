import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Weapon } from './shot';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ihr sitzt in zwei U-Booten am Meeresgrund. Triff das andere Boot, bis es sinkt.',
    steps: [
      'Schau oben auf die Strömung. Sie drückt jeden Schuss zur Seite und ändert sich bei jedem Zug.',
      'Stell Winkel und Kraft ein, oder zieh von deinem Boot aus in das Wasser.',
      'Such dir eine Waffe aus und drück auf Feuer. Danach ist die andere Person dran.',
      'Die gepunktete Spur zeigt deinen letzten Schuss. Ändere nur ein wenig und taste dich heran.',
      'Je näher am Boot es knallt, desto größer der Schaden. Jede Explosion reißt ein Loch in den Sand.',
    ],
    win: 'Wer das andere Boot zuerst auf 0 bringt. Nach dem letzten Schuss gewinnt, wer mehr übrig hat.',
    details: [
      {
        title: 'Waffen',
        text: 'Torpedo: bis 40 Schaden, beliebig oft. Bombe: großer Knall, bis 55 Schaden, zweimal. Dreier: teilt sich am höchsten Punkt in drei kleine mit je bis zu 25 Schaden, zweimal. Bohrer: gräbt sich durch dünnen Sand und explodiert erst dahinter, bis 40 Schaden, zweimal.',
      },
      {
        title: 'Winkel und Kraft',
        text: '0 Grad schießt flach zum anderen Boot, 90 Grad gerade nach oben. Der Schuss sinkt immer gleich schnell. Bei 45 Grad kommt er am weitesten, steile Schüsse kommen über den Hügel.',
      },
      {
        title: 'Strömung',
        text: 'Die Pfeile zeigen, wohin sie drückt, die Zahl wie stark. Schwach geht bis 2, stark bis 5.',
      },
      {
        title: 'Eigene Treffer',
        text: 'Explodiert es neben dir, nimmst auch du Schaden. Sinken beide Boote zugleich, endet das Spiel unentschieden.',
      },
      {
        title: 'Schüsse über dem Wasser',
        text: 'Fliegt ein Schuss oben aus dem Bild, zeigt ein Pfeil, wo er ist. Er kommt wieder herunter. Zur Seite hinaus ist er weg.',
      },
    ],
    options: {
      current: { label: 'Strömung', values: { light: 'Schwach', strong: 'Stark' } },
      shots: { label: 'Schüsse pro Person', values: { '8': '8', '12': '12' } },
    },
    errors: { noAmmo: 'Diese Waffe ist aufgebraucht.' },
  },
  en: {
    goal: 'You sit in two submarines on the sea floor. Hit the other one until it sinks.',
    steps: [
      'Look at the current at the top. It pushes every shot sideways and changes with every turn.',
      'Set angle and power, or drag from your submarine into the water.',
      'Pick a weapon and press Fire. Then it’s the other person’s turn.',
      'The dotted trail shows your last shot. Change just a little and work your way closer.',
      'The closer to the hull it blows up, the more damage. Every blast tears a hole into the sand.',
    ],
    win: 'Whoever brings the other submarine down to 0 first. After the last shot, more hull left wins.',
    details: [
      {
        title: 'Weapons',
        text: 'Torpedo: up to 40 damage, as often as you like. Bomb: a big bang, up to 55 damage, twice. Triple: splits into three small ones at the highest point, up to 25 damage each, twice. Drill: digs through thin sand and blows up behind it, up to 40 damage, twice.',
      },
      {
        title: 'Angle and power',
        text: '0 degrees shoots flat towards the other submarine, 90 degrees straight up. The shot always sinks at the same rate. At 45 degrees it gets farthest, steep shots clear the hill.',
      },
      {
        title: 'Current',
        text: 'The arrows show where it pushes, the number how strongly. Light goes up to 2, strong up to 5.',
      },
      {
        title: 'Hitting yourself',
        text: 'If it blows up next to you, you take damage too. If both sink at once, the game is a draw.',
      },
      {
        title: 'Shots above the water',
        text: 'If a shot leaves the picture at the top, an arrow shows where it is. It comes back down. Out to the side it is gone.',
      },
    ],
    options: {
      current: { label: 'Current', values: { light: 'Light', strong: 'Strong' } },
      shots: { label: 'Shots each', values: { '8': '8', '12': '12' } },
    },
    errors: { noAmmo: 'You have used up this weapon.' },
  },
};

export default texts;

const de = {
  weapons: {
    torpedo: 'Torpedo',
    heavy: 'Bombe',
    triple: 'Dreier',
    drill: 'Bohrer',
  } satisfies Record<Weapon, string>,
  weapon: 'Waffe',
  stock: (left: number | null) => (left === null ? 'beliebig oft' : `noch ${left}`),
  angle: 'Winkel',
  power: 'Kraft',
  less: (what: string) => `${what} weniger`,
  more: (what: string) => `${what} mehr`,
  degrees: (n: number) => `${n}°`,
  fire: 'Feuer',
  skip: 'Überspringen',
  flying: 'Der Schuss ist unterwegs',
  hull: (name: string, hp: number) => `Boot von ${name}: ${hp} von 100`,
  current: (n: number) =>
    n === 0 ? 'Keine Strömung' : `Strömung ${Math.abs(n)} nach ${n > 0 ? 'rechts' : 'links'}`,
  still: 'Still',
  sea: 'Meeresgrund mit zwei U-Booten. Ziehen zielt.',
  memory: (angle: number, power: number, current: string) =>
    `Letzter Schuss: ${angle}°, Kraft ${power}, ${current}`,
  shotsLeft: (n: number) => (n === 1 ? 'Dein letzter Schuss' : `Noch ${n} Schüsse`),
  hit: (name: string, n: number) => `Treffer! ${n} Schaden bei ${name}`,
  self: (n: number) => `Eigener Schaden: ${n}`,
  short: 'Daneben, zu kurz',
  far: 'Daneben, zu weit',
  gone: 'Weg. Der Schuss ist aus dem Bild geflogen',
  noShots: 'Alle Schüsse sind weg.',
  sunk: (name: string) => `Das Boot von ${name} ist gesunken.`,
  bothSunk: 'Beide Boote sind gesunken.',
};

export const boardTexts: Record<Locale, typeof de> = {
  de,
  en: {
    weapons: { torpedo: 'Torpedo', heavy: 'Bomb', triple: 'Triple', drill: 'Drill' },
    weapon: 'Weapon',
    stock: (left) => (left === null ? 'no limit' : `${left} left`),
    angle: 'Angle',
    power: 'Power',
    less: (what) => `Less ${what.toLowerCase()}`,
    more: (what) => `More ${what.toLowerCase()}`,
    degrees: (n) => `${n}°`,
    fire: 'Fire',
    skip: 'Skip',
    flying: 'The shot is on its way',
    hull: (name, hp) => `${name}’s submarine: ${hp} of 100`,
    current: (n) =>
      n === 0 ? 'No current' : `Current ${Math.abs(n)} to the ${n > 0 ? 'right' : 'left'}`,
    still: 'Still',
    sea: 'Sea floor with two submarines. Drag to aim.',
    memory: (angle, power, current) =>
      `Last shot: ${angle}°, power ${power}, ${current.toLowerCase()}`,
    shotsLeft: (n) => (n === 1 ? 'Your last shot' : `${n} shots left`),
    hit: (name, n) => `Hit! ${n} damage to ${name}`,
    self: (n) => `Own damage: ${n}`,
    short: 'Missed, too short',
    far: 'Missed, too far',
    gone: 'Gone. The shot left the picture',
    noShots: 'All shots are used up.',
    sunk: (name) => `${name}’s submarine has sunk.`,
    bothSunk: 'Both submarines have sunk.',
  },
};
