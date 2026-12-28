import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Lass deine Steine über das Eis gleiten. Am Ende einer Runde sollen sie näher an der Mitte des Hauses liegen als die der anderen Person. Das Haus sind die bunten Ringe.',
    steps: [
      'Zieh oder tipp auf das Eis, um zu zielen. Stell dann die Kraft ein und wähl, ob der Stein nach links oder rechts dreht. Dann drückst du auf „Werfen“.',
      'Der Stein gleitet einen leichten Bogen. Er wird langsamer und dreht am Ende am stärksten. So kommst du um andere Steine herum.',
      'Ihr werft abwechselnd, jede Person acht Steine pro Runde. Du darfst andere Steine anstoßen und aus dem Haus schieben.',
      'Nach 16 Steinen wird gezählt. Nur wer den Stein hat, der am nächsten an der Mitte liegt, bekommt Punkte: einen für jeden Stein im Haus, der näher liegt als der beste Stein der anderen Person.',
    ],
    win: 'Wer nach allen Runden mehr Punkte hat.',
    details: [
      {
        title: 'Der letzte Stein',
        text: 'Wer den letzten Stein der Runde wirft, hat einen Vorteil. Wer Punkte holt, fängt in der nächsten Runde an, die andere Person hat dann den letzten Stein. Bringt eine Runde keine Punkte, bleibt die Reihenfolge.',
      },
      {
        title: 'Steine vor dem Haus sind erst geschützt',
        text: 'Ein Stein der anderen Person, der zwischen der roten Linie und dem Haus liegt, darf mit den ersten vier Steinen der Runde nicht vom Eis geschossen werden. Passiert es doch, liegt alles wieder wie vorher und der geworfene Stein ist weg. Verschieben ist erlaubt.',
      },
      {
        title: 'Wann ein Stein weg ist',
        text: 'Er muss ganz über die rote Linie kommen, außer er hat einen anderen Stein berührt. Er ist auch weg, wenn er den Rand berührt oder ganz hinter das Haus rutscht.',
      },
      {
        title: 'Im Haus',
        text: 'Ein Stein zählt schon, wenn er den äußeren Ring nur berührt. Helle Ringe um die Steine zeigen, welche gerade zählen würden. Die Zahl in Zentimetern ist der Abstand eures besten Steins zur Mitte.',
      },
      {
        title: 'Gleichstand',
        text: 'Steht es nach der letzten Runde gleich, gibt es bis zu zwei Runden extra. Ist es dann noch gleich, endet das Spiel unentschieden.',
      },
      {
        title: 'Was hier anders ist',
        text: 'Auf richtigen Bahnen wischt ein Team vor dem Stein, damit er weiter gleitet. Das gibt es hier nicht. Die Bahn ist kürzer und die Steine sind größer, damit man auf dem Handy alles sieht.',
      },
    ],
    options: {
      ends: { label: 'Runden', values: { '2': '2', '4': '4', '6': '6' } },
    },
    errors: {
      stillSliding: 'Der Stein gleitet noch.',
      aimForward: 'Ziel nach vorn, zum Haus.',
    },
  },
  en: {
    goal: 'Let your stones glide over the ice. At the end of a round they should lie closer to the middle of the house than the ones of the other person. The house is the coloured rings.',
    steps: [
      'Drag or tap on the ice to aim. Then set the power and choose if the stone turns left or right. Then press “Throw”.',
      'The stone glides in a slight curve. It slows down and turns most at the end. That is how you get around other stones.',
      'You take turns, eight stones each per round. You may hit other stones and push them out of the house.',
      'After 16 stones you count. Only the person with the stone nearest to the middle gets points: one for every stone in the house that lies closer than the best stone of the other person.',
    ],
    win: 'Whoever has more points after all rounds.',
    details: [
      {
        title: 'The last stone',
        text: 'Whoever throws the last stone of a round has an advantage. Whoever scores starts the next round, so the other person has the last stone then. If a round brings no points, the order stays the same.',
      },
      {
        title: 'Stones before the house are safe at first',
        text: 'A stone of the other person that lies between the red line and the house may not be shot off the ice with the first four stones of the round. If it happens, everything goes back to its place and the thrown stone is gone. Pushing it around is fine.',
      },
      {
        title: 'When a stone is gone',
        text: 'It has to get all the way over the red line, unless it touched another stone. It is also gone when it touches the side or slides completely past the house.',
      },
      {
        title: 'In the house',
        text: 'A stone counts as soon as it touches the outer ring. Bright rings around the stones show which ones would count right now. The number in centimetres is how far your best stone is from the middle.',
      },
      {
        title: 'Tie',
        text: 'If you are level after the last round, there are up to two extra rounds. If you are still level then, the game is a draw.',
      },
      {
        title: 'What is different here',
        text: 'On real ice a team sweeps in front of the stone to make it glide further. There is no sweeping here. The sheet is shorter and the stones are bigger, so that you can see everything on a phone.',
      },
    ],
    options: {
      ends: { label: 'Rounds', values: { '2': '2', '4': '4', '6': '6' } },
    },
    errors: {
      stillSliding: 'The stone is still gliding.',
      aimForward: 'Aim forward, towards the house.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    direction: 'Richtung',
    moreLeft: 'Etwas weiter nach links',
    moreRight: 'Etwas weiter nach rechts',
    angle: (n: number) =>
      n === 0 ? 'geradeaus' : `${Math.abs(n)} Grad nach ${n < 0 ? 'links' : 'rechts'}`,
    power: 'Kraft',
    softer: 'Etwas schwächer',
    harder: 'Etwas stärker',
    reach: {
      short: 'zu kurz',
      guard: 'bis vor das Haus',
      house: 'bis ins Haus',
      through: 'durch das Haus',
      hard: 'zum Wegschießen',
    },
    curl: 'Drehung',
    left: 'Dreht nach links',
    right: 'Dreht nach rechts',
    throw: 'Werfen',
    skip: 'Tipp auf das Eis, um nicht zu warten',
    wait: 'Gleich bist du wieder dran',
    stonesLeft: (n: number) => (n === 1 ? 'noch 1 Stein' : `noch ${n} Steine`),
    best: (cm: number) => `bester Stein ${cm} cm von der Mitte`,
    end: (n: number, of: number) => (n > of ? `Extrarunde ${n - of}` : `Runde ${n} von ${of}`),
    gliding: (name: string) => `${name} wirft`,
    lastStone: (name: string) => `${name} hat den letzten Stein.`,
    news: {
      guardHit: 'Der Stein war noch geschützt. Alles liegt wieder wie vorher.',
      lost: 'Der Stein ist raus.',
    },
    points: (name: string, n: number) =>
      n === 1 ? `${name} holt 1 Punkt.` : `${name} holt ${n} Punkte.`,
    noPoints: 'Kein Stein im Haus, keine Punkte.',
    next: 'Nächste Runde',
    extra: 'Gleichstand: Extrarunde',
    table: 'Punkte pro Runde',
    round: 'Runde',
    total: 'Zusammen',
  },
  en: {
    direction: 'Direction',
    moreLeft: 'A little more to the left',
    moreRight: 'A little more to the right',
    angle: (n: number) =>
      n === 0 ? 'straight ahead' : `${Math.abs(n)} degrees to the ${n < 0 ? 'left' : 'right'}`,
    power: 'Power',
    softer: 'A little softer',
    harder: 'A little harder',
    reach: {
      short: 'too short',
      guard: 'up to the house',
      house: 'into the house',
      through: 'through the house',
      hard: 'to hit stones away',
    },
    curl: 'Turn',
    left: 'Turns left',
    right: 'Turns right',
    throw: 'Throw',
    skip: 'Tap the ice to skip ahead',
    wait: 'Your turn is coming up',
    stonesLeft: (n: number) => (n === 1 ? '1 stone left' : `${n} stones left`),
    best: (cm: number) => `best stone ${cm} cm from the middle`,
    end: (n: number, of: number) => (n > of ? `Extra round ${n - of}` : `Round ${n} of ${of}`),
    gliding: (name: string) => `${name} throws`,
    lastStone: (name: string) => `${name} has the last stone.`,
    news: {
      guardHit: 'That stone was still safe. Everything is back in its place.',
      lost: 'The stone is out.',
    },
    points: (name: string, n: number) =>
      n === 1 ? `${name} gets 1 point.` : `${name} gets ${n} points.`,
    noPoints: 'No stone in the house, no points.',
    next: 'Next round',
    extra: 'Tie: extra round',
    table: 'Points per round',
    round: 'Round',
    total: 'Total',
  },
};
