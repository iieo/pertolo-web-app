import type { DuelTexts } from '../../kit/define';
import { onlineOnly, onlineText } from '../../online';
import type { Locale } from '../../types';
import type { Sign } from './signs';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Reagier schneller als die andere Person, aber tipp nie zu früh.',
    steps: [
      'Jede Person nimmt eine Hälfte vom Display.' +
        onlineText('Spielt ihr auf zwei Handys, hat jede ihr eigenes.'),
      'Vor jeder Runde seht ihr euer Zeichen, zum Beispiel einen Stern. Tippt beide, wenn ihr bereit seid.',
      'Jetzt warten. Irgendwann taucht euer Zeichen groß auf, manchmal kommen vorher falsche.',
      'Tipp sofort, wenn das richtige Zeichen da ist. Wer schneller war, gewinnt die Runde.',
      'Wer zu früh oder bei einem falschen Zeichen tippt, verliert die Runde.',
    ],
    win: 'Wer zuerst fünf Runden gewonnen hat. In den Einstellungen gehen auch drei oder sieben.',
    details: [
      {
        title: 'So wird gemessen',
        text: 'Gezählt wird die Zeit vom Bild mit dem Zeichen bis zu deiner Berührung, in Millisekunden. Die Zeit kommt vom Handy selbst und nicht vom Internet. Display und Touch brauchen auch ein bisschen, deshalb sind die Zahlen etwas höher als deine echte Reaktion.',
      },
      ...onlineOnly({
        title: 'Auf zwei Handys',
        text: 'Jedes Handy misst für sich. Der Server verrät das Zeichen erst, wenn es so weit ist. Es kann bei euch darum bis zu zwei Sekunden versetzt erscheinen, das ändert an der Messung nichts. Der Server vergleicht die beiden Zeiten. Ob ein Handy ehrlich misst, kann er nicht prüfen.',
      }),
      {
        title: 'Zu früh',
        text: 'Unter 100 Millisekunden schafft es kein Mensch. So ein Treffer war geraten und zählt als zu früh. Tippt ihr beide im selben Moment zu früh, zählt die Runde für niemanden.',
      },
      {
        title: 'Gleich schnell',
        text: 'Liegen eure Zeiten weniger als 5 Millisekunden auseinander, zählt die Runde für niemanden. Wer nach 3 Sekunden nicht getippt hat, war zu langsam.',
      },
      {
        title: 'Tastatur',
        text:
          'Auf einem Gerät mit Tastatur spielt ihr mit den Tasten A und L.' +
          onlineText('Auf zwei Geräten nimmst du die Leertaste.'),
      },
    ],
    options: {
      target: { label: 'Gewonnene Runden', values: { '3': '3', '5': '5', '7': '7' } },
      signs: { label: 'Falsche Zeichen', values: { tricky: 'Ja', plain: 'Nein' } },
    },
    errors: { tooLate: 'Die Runde ist schon vorbei.' },
  },
  en: {
    goal: 'React faster than the other person, but never tap too early.',
    steps: [
      'Each person takes one half of the screen.' +
        onlineText('On two phones each of you has your own.'),
      'Before every round you see your sign, for example a star. Both tap when you are ready.',
      'Now wait. At some point your sign pops up in large, sometimes wrong ones come first.',
      'Tap at once when the right sign is there. Whoever was faster wins the round.',
      'Tapping too early or on a wrong sign loses the round.',
    ],
    win: 'Whoever wins five rounds first. In the settings you can choose three or seven instead.',
    details: [
      {
        title: 'How it is measured',
        text: 'What counts is the time from the picture with the sign to your touch, in milliseconds. The time comes from the phone itself, not from the internet. Screen and touch take a moment too, so the numbers are a little higher than your real reaction.',
      },
      ...onlineOnly({
        title: 'On two phones',
        text: 'Each phone measures on its own. The server gives away the sign only when it is time. That is why it can show up as much as two seconds apart on your phones, which doesn’t change the measurement. The server compares both times. It can’t check whether a phone measures honestly.',
      }),
      {
        title: 'Too early',
        text: 'Nobody can do it in less than 100 milliseconds. Such a tap was a guess and counts as too early. If both of you tap too early in the same moment, the round counts for nobody.',
      },
      {
        title: 'Same time',
        text: 'If your times are less than 5 milliseconds apart, the round counts for nobody. Whoever hasn’t tapped after 3 seconds was too slow.',
      },
      {
        title: 'Keyboard',
        text:
          'On one device with a keyboard you play with the keys A and L.' +
          onlineText('On two devices you use the space bar.'),
      },
    ],
    options: {
      target: { label: 'Rounds to win', values: { '3': '3', '5': '5', '7': '7' } },
      signs: { label: 'Wrong signs', values: { tricky: 'Yes', plain: 'No' } },
    },
    errors: { tooLate: 'The round is already over.' },
  },
};

export default texts;

const de = {
  signs: {
    star: 'Stern',
    heart: 'Herz',
    moon: 'Mond',
    leaf: 'Blatt',
    drop: 'Tropfen',
    flame: 'Flamme',
  } satisfies Record<Sign, string>,
  waitFor: 'Dein Zeichen',
  tapReady: 'Tippen, wenn du bereit bist',
  isReady: 'Bereit',
  waitOther: (name: string) => `Warte auf ${name}`,
  wait: 'Warten …',
  early: 'Zu früh',
  slow: 'Zu langsam',
  same: 'Gleich schnell',
  faster: 'Schneller',
  slower: 'Langsamer',
  lucky: (name: string) => `${name} war zu früh`,
  late: (name: string) => `${name} war zu langsam`,
  ms: (n: number) => `${n} ms`,
  key: (key: string) => `Taste ${key}`,
  statusReady: (round: number) => `Runde ${round}: Tippt beide, wenn ihr bereit seid`,
  statusWait: 'Warten auf das richtige Zeichen',
  statusNow: 'Jetzt!',
  roundWon: (name: string) => `Runde für ${name}`,
  roundNone: 'Die Runde zählt für niemanden',
  best: (list: string) => `Beste Zeit: ${list}.`,
  half: (name: string) => `Hälfte von ${name}`,
};

export const boardTexts: Record<Locale, typeof de> = {
  de,
  en: {
    signs: {
      star: 'Star',
      heart: 'Heart',
      moon: 'Moon',
      leaf: 'Leaf',
      drop: 'Drop',
      flame: 'Flame',
    },
    waitFor: 'Your sign',
    tapReady: 'Tap when you are ready',
    isReady: 'Ready',
    waitOther: (name) => `Waiting for ${name}`,
    wait: 'Wait …',
    early: 'Too early',
    slow: 'Too slow',
    same: 'Same time',
    faster: 'Faster',
    slower: 'Slower',
    lucky: (name) => `${name} was too early`,
    late: (name) => `${name} was too slow`,
    ms: (n) => `${n} ms`,
    key: (key) => `Key ${key}`,
    statusReady: (round) => `Round ${round}: both tap when you are ready`,
    statusWait: 'Waiting for the right sign',
    statusNow: 'Now!',
    roundWon: (name) => `Round goes to ${name}`,
    roundNone: 'The round counts for nobody',
    best: (list) => `Best time: ${list}.`,
    half: (name) => `${name}’s half`,
  },
};
