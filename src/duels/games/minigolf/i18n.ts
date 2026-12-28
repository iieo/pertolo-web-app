import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bringt den Ball auf jeder Bahn mit möglichst wenigen Schlägen ins Loch.',
    steps: [
      'Zieh auf der Bahn mit dem Finger nach hinten, wie bei einer Schleuder. Der Ball rollt in die andere Richtung. Je länger du ziehst, desto fester schlägst du.',
      'Lass los, dann wird geschlagen. Genauer geht es mit den Reglern und dem Knopf unter der Bahn.',
      'Du spielst weiter, bis der Ball im Loch ist. Danach spielt die andere Person dieselbe Bahn.',
      'Jeder Schlag zählt einen Punkt. Landet der Ball im Wasser, kommt ein Punkt dazu und du schlägst noch einmal von der alten Stelle.',
    ],
    win: 'Wer nach allen Bahnen weniger Schläge gebraucht hat.',
    details: [
      {
        title: 'Höchstens sechs Schläge',
        text: 'Ist der Ball nach sechs Schlägen nicht im Loch, zählt die Bahn sieben Punkte und ihr macht weiter. Der Punkt für das Wasser zählt dabei wie ein Schlag.',
      },
      {
        title: 'Par',
        text: 'Par ist die Zahl der Schläge, mit der man die Bahn gut schaffen kann. Sie steht nur zum Vergleich auf der Karte.',
      },
      {
        title: 'Zu schnell',
        text: 'Ein sehr schneller Ball springt über das Loch. Ziel also nicht nur gut, sondern auch mit Gefühl.',
      },
      {
        title: 'Hindernisse',
        text: 'Hellgrüne Pfeile zeigen, wohin der Boden den Ball zieht. Sand bremst stark. Rote Pilze stoßen den Ball weg. Rohre führen auf die andere Seite der Mauer. Die gestreifte Schranke bewegt sich nur, solange der Ball rollt.',
      },
      {
        title: 'Doch nicht schlagen',
        text: 'Zieh den Finger zurück zum Anfang und lass dann los.',
      },
    ],
    options: { holes: { label: 'Bahnen', values: { '5': '5', '9': '9' } } },
    errors: {
      stillRolling: 'Der Ball rollt noch.',
      noDirection: 'Ziel erst in eine Richtung.',
    },
  },
  en: {
    goal: 'Get the ball into the cup on every hole with as few strokes as you can.',
    steps: [
      'Pull back on the lane with your finger, like a slingshot. The ball rolls the other way. The further you pull, the harder you hit.',
      'Let go to putt. For more precision use the sliders and the button below the lane.',
      'You keep playing until the ball is in the cup. Then the other person plays the same hole.',
      'Every stroke is one point. If the ball lands in the water, you get one more point and putt again from the old spot.',
    ],
    win: 'Whoever needed fewer strokes after all holes.',
    details: [
      {
        title: 'Six strokes at most',
        text: 'If the ball is not in the cup after six strokes, the hole counts seven points and you move on. The point for the water counts like a stroke here.',
      },
      {
        title: 'Par',
        text: 'Par is the number of strokes that is a good result for the hole. It is only on the card to compare.',
      },
      {
        title: 'Too fast',
        text: 'A very fast ball jumps over the cup. So aim well, but gently.',
      },
      {
        title: 'Obstacles',
        text: 'Light green arrows show where the ground pulls the ball. Sand slows it down a lot. Red bumpers push it away. Pipes lead to the other side of the wall. The striped gate only moves while the ball is rolling.',
      },
      {
        title: 'Changed your mind',
        text: 'Move your finger back to where you started and let go.',
      },
    ],
    options: { holes: { label: 'Holes', values: { '5': '5', '9': '9' } } },
    errors: {
      stillRolling: 'The ball is still rolling.',
      noDirection: 'Aim somewhere first.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    direction: 'Richtung',
    power: 'Kraft',
    shoot: 'Schlagen',
    moreLeft: 'Etwas weiter nach links',
    moreRight: 'Etwas weiter nach rechts',
    angle: (n: number) =>
      n === 0 ? 'geradeaus' : `${Math.abs(n)} Grad nach ${n < 0 ? 'links' : 'rechts'}`,
    percent: (n: number) => `${n} Prozent`,
    skip: 'Tipp auf die Bahn, um nicht zu warten',
    wait: 'Gleich bist du wieder dran',
    card: 'Punktekarte',
    hole: 'Bahn',
    total: 'Summe',
    aim: (hole: number, stroke: number, turn: string) => `Bahn ${hole}, Schlag ${stroke}. ${turn}`,
    rolling: (name: string) => `${name} hat geschlagen`,
    cup: (name: string, n: number) =>
      n === 1 ? `Ass! ${name} locht mit einem Schlag ein` : `${name} locht nach ${n} Schlägen ein`,
    limit: (name: string) => `${name} bekommt 7 Punkte`,
    water: 'Platsch! Ein Punkt mehr',
    score: (winner: string, a: number, loser: string, b: number) =>
      `${winner} braucht nur ${a} Schläge, ${loser} braucht ${b}.`,
    even: (n: number) => `Ihr braucht beide ${n} Schläge.`,
  },
  en: {
    direction: 'Direction',
    power: 'Power',
    shoot: 'Putt',
    moreLeft: 'A little more to the left',
    moreRight: 'A little more to the right',
    angle: (n: number) =>
      n === 0 ? 'straight ahead' : `${Math.abs(n)} degrees to the ${n < 0 ? 'left' : 'right'}`,
    percent: (n: number) => `${n} percent`,
    skip: 'Tap the lane to skip ahead',
    wait: 'Your turn is coming up',
    card: 'Score card',
    hole: 'Hole',
    total: 'Total',
    aim: (hole: number, stroke: number, turn: string) => `Hole ${hole}, stroke ${stroke}. ${turn}`,
    rolling: (name: string) => `${name} has putted`,
    cup: (name: string, n: number) =>
      n === 1 ? `Hole in one for ${name}!` : `${name} holes out after ${n} strokes`,
    limit: (name: string) => `${name} gets 7 points`,
    water: 'Splash! One more point',
    score: (winner: string, a: number, loser: string, b: number) =>
      `${winner} needs only ${a} strokes, ${loser} needs ${b}.`,
    even: (n: number) => `You both need ${n} strokes.`,
  },
};
