import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Outcome, Risk } from './engine';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Elfmeterschießen: Ihr schießt und haltet abwechselnd. Wer am Ende mehr Tore hat, gewinnt.',
    steps: [
      'Eine Person schießt, die andere steht im Tor. Beide entscheiden heimlich.',
      'Beim Schießen: Tipp auf ein Feld im Tor und wähl sicher oder scharf.',
      'Im Tor: Tipp auf das Feld, in das du springst.',
      'Haben beide gewählt, seht ihr den Schuss. Danach tauscht ihr die Rollen.',
    ],
    win: 'Nach fünf Schüssen pro Person hat gewonnen, wer mehr Tore hat. In den Einstellungen gehen auch drei Schüsse. Steht es gleich, geht es paarweise weiter, bis nur eine Person trifft.',
    details: [
      {
        title: 'Sicherer Schuss',
        text: 'Springt die andere Person zur falschen Seite, ist er immer drin. Stimmt die Seite, aber nicht die Höhe, geht er in 6 von 10 Fällen rein. Springt sie genau in das Feld, hält sie ihn immer.',
      },
      {
        title: 'Scharfer Schuss',
        text: 'Einer von 10 geht immer am Tor vorbei. Dafür sind es 9 von 10 Toren bei der falschen Seite, 7 von 10 bei der falschen Höhe und sogar 4 von 10, wenn die andere Person genau richtig springt.',
      },
      {
        title: 'Links und rechts',
        text: 'Es zählt immer das Bild: Links ist links auf dem Display, auch wenn du im Tor stehst.',
      },
      {
        title: 'Früher Schluss',
        text: 'Kann eine Person nicht mehr aufholen, ist sofort Schluss.',
      },
      {
        title: 'Ein Handy',
        text: 'Wer gewählt hat, gibt das Handy weiter. Nach dem Schuss wählt dieselbe Person gleich noch einmal, so geht das Handy nur einmal pro Schuss hin und her.',
      },
    ],
    options: { kicks: { label: 'Schüsse pro Person', values: { '3': '3', '5': '5' } } },
  },
  en: {
    goal: 'A penalty shootout: you take turns shooting and saving. More goals at the end wins.',
    steps: [
      'One person shoots, the other one is in goal. Both decide in secret.',
      'Shooting: tap a field in the goal and choose a safe or a hard shot.',
      'In goal: tap the field you want to dive into.',
      'Once both have chosen, you see the kick. Then you swap roles.',
    ],
    win: 'After five kicks each, more goals wins. In the settings you can choose three kicks instead. If it’s level, you go on in pairs until only one of you scores.',
    details: [
      {
        title: 'Safe shot',
        text: 'If the other person dives to the wrong side, it always goes in. With the right side but the wrong height it goes in 6 times out of 10. If they dive into exactly that field, they always save it.',
      },
      {
        title: 'Hard shot',
        text: '1 in 10 always misses the goal. In return it’s 9 goals out of 10 for the wrong side, 7 out of 10 for the wrong height and even 4 out of 10 when the other person dives exactly right.',
      },
      {
        title: 'Left and right',
        text: 'The picture counts: left is left on the screen, even when you are in goal.',
      },
      {
        title: 'Early end',
        text: 'As soon as one person can’t catch up any more, it’s over.',
      },
      {
        title: 'One phone',
        text: 'Whoever has chosen passes the phone. After the kick the same person chooses again right away, so the phone changes hands only once per kick.',
      },
    ],
    options: { kicks: { label: 'Kicks each', values: { '3': '3', '5': '5' } } },
  },
};

export default texts;

const de = {
  columns: ['Links', 'Mitte', 'Rechts'],
  rows: ['oben', 'unten'],
  goal: 'Tor',
  risks: { safe: 'Sicher', hard: 'Scharf' } satisfies Record<Risk, string>,
  risk: 'Schuss',
  shoots: (name: string) => `${name} schießt. Wohin?`,
  keeps: (name: string) => `${name} hält. Wohin springen?`,
  youShoot: 'Du schießt. Wohin?',
  youKeep: 'Du hältst. Wohin springst du?',
  chosen: 'Gewählt. Jetzt die andere Person.',
  odds: { otherSide: 'Falsche Seite', otherHeight: 'Falsche Höhe', exact: 'Genau dort' },
  oddsTitle: 'Tore von 10 Schüssen, je nachdem, wohin gesprungen wird',
  oddsShort: 'Tore, je nach Sprung im Tor:',
  shoot: 'Schießen',
  dive: 'Springen',
  pick: 'Feld im Tor antippen',
  next: 'Weiter',
  skip: 'Überspringen',
  outcome: { goal: 'Tor!', saved: 'Gehalten!', wide: 'Vorbei!' } satisfies Record<Outcome, string>,
  story: (shooter: string, shot: string, risk: Risk, keeper: string, dive: string) =>
    `${shooter}: ${shot}, ${risk === 'safe' ? 'sicher' : 'scharf'}. ${keeper}: ${dive}.`,
  taken: (name: string, goals: number, kicks: number) => `${name}: ${goals} Tore aus ${kicks}`,
  sudden: 'Gleichstand. Ab jetzt entscheidet jedes Paar.',
  kick: (n: number) => `Schuss ${n}`,
  after: (n: number) => `Entschieden nach ${n} Schüssen.`,
};

export const boardTexts: Record<Locale, typeof de> = {
  de,
  en: {
    columns: ['Left', 'Middle', 'Right'],
    rows: ['high', 'low'],
    goal: 'Goal',
    risks: { safe: 'Safe', hard: 'Hard' },
    risk: 'Shot',
    shoots: (name) => `${name} shoots. Where to?`,
    keeps: (name) => `${name} is in goal. Dive where?`,
    youShoot: 'You shoot. Where to?',
    youKeep: 'You are in goal. Dive where?',
    chosen: 'Chosen. Now the other person.',
    odds: { otherSide: 'Wrong side', otherHeight: 'Wrong height', exact: 'Exactly there' },
    oddsTitle: 'Goals out of 10 kicks, depending on the dive',
    oddsShort: 'Goals, depending on the dive:',
    shoot: 'Shoot',
    dive: 'Dive',
    pick: 'Tap a field in the goal',
    next: 'Next',
    skip: 'Skip',
    outcome: { goal: 'Goal!', saved: 'Saved!', wide: 'Missed!' },
    story: (shooter, shot, risk, keeper, dive) =>
      `${shooter}: ${shot}, ${risk === 'safe' ? 'safe' : 'hard'}. ${keeper}: ${dive}.`,
    taken: (name, goals, kicks) => `${name}: ${goals} goals from ${kicks}`,
    sudden: 'Level. From now on every pair can decide it.',
    kick: (n) => `Kick ${n}`,
    after: (n) => `Decided after ${n} kicks.`,
  },
};
