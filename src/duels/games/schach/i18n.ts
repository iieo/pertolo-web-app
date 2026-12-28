import type { DuelTexts } from '../../kit/define';
import type { Locale, Seat } from '../../types';
import type { LastMove, Reason } from './engine';
import { type Kind, type Promotion, type Side, squareName } from './rules';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Greif den König der anderen Person so an, dass er nicht mehr entkommen kann. Das ist Schachmatt.',
    steps: [
      'Weiß beginnt, dann zieht ihr abwechselnd eine Figur. Tipp eine deiner Figuren an, und Punkte zeigen, wohin sie darf.',
      'Ziehst du auf ein Feld mit einer gegnerischen Figur, ist sie geschlagen und kommt vom Brett.',
      'Der Turm zieht gerade, der Läufer schräg, die Dame beides, alle beliebig weit. Der König geht ein Feld in jede Richtung. Der Springer macht zwei Felder geradeaus und eins zur Seite und darf über andere springen.',
      'Der Bauer geht ein Feld nach vorn, vom Start aus auch zwei. Er schlägt nur schräg nach vorn. Ganz hinten verwandelt er sich in eine stärkere Figur.',
      'Wird dein König angegriffen, steht er im Schach. Dann musst du ihn sofort retten. Du darfst ihn auch nie selbst in Gefahr bringen.',
    ],
    win: 'Wer den gegnerischen König matt setzt. Du gewinnst auch, wenn die andere Person aufgibt oder ihre Zeit abläuft.',
    details: [
      {
        title: 'Rochade',
        text: 'König und Turm dürfen einmal im Spiel zusammen ziehen. Tipp den König an und dann das Feld zwei Schritte weiter, der Turm springt auf die andere Seite. Das geht nur, wenn beide noch nie gezogen haben, zwischen ihnen alles frei ist und der König weder im Schach steht noch über ein angegriffenes Feld zieht oder auf einem landet.',
      },
      {
        title: 'En passant',
        text: 'Zieht ein Bauer vom Start zwei Felder und landet direkt neben deinem Bauern, darfst du ihn schlagen, als wäre er nur ein Feld gegangen. Das geht nur im nächsten Zug.',
      },
      {
        title: 'Umwandlung',
        text: 'Erreicht dein Bauer die letzte Reihe, wählst du Dame, Turm, Läufer oder Springer.',
      },
      {
        title: 'Unentschieden',
        text: 'Man sagt auch Remis. Es ist unentschieden, wenn jemand nicht im Schach steht, aber keinen erlaubten Zug hat (Patt). Ebenso, wenn dieselbe Stellung zum dritten Mal entsteht, wenn 50 Züge lang niemand etwas schlägt oder einen Bauern zieht, oder wenn die Figuren zum Mattsetzen nicht mehr reichen. Das Spiel erkennt das alles von selbst.',
      },
      {
        title: 'Remis anbieten und aufgeben',
        text: 'Beides geht, wenn du dran bist. Nach dem Angebot machst du noch deinen Zug. Die andere Person kann dann annehmen. Zieht sie einfach weiter, ist es abgelehnt.',
      },
      {
        title: 'Uhr',
        text: 'Jede Person hat für das ganze Spiel die gewählte Zeit. Die Uhr läuft nur für die Person, die dran ist, und startet nach dem ersten Zug von Weiß. Wer keine Zeit mehr hat, verliert. Hat die andere Person nur noch den König, ist es unentschieden.',
      },
    ],
    options: {
      clock: {
        label: 'Uhr',
        description: 'Minuten pro Person für das ganze Spiel.',
        values: { '0': 'Ohne', '5': '5', '10': '10', '20': '20' },
      },
      board: {
        label: 'Brett auf einem Handy',
        description: 'Es kann sich nach jedem Zug zur nächsten Person drehen.',
        values: { fixed: 'Bleibt', turn: 'Dreht sich' },
      },
    },
    errors: {
      pickOwn: 'Tipp zuerst auf eine deiner Figuren.',
      whiteTurn: 'Weiß ist dran. Tipp auf eine weiße Figur.',
      blackTurn: 'Schwarz ist dran. Tipp auf eine schwarze Figur.',
      inCheck: 'Dein König steht im Schach. Rette ihn zuerst.',
      cannotHelp: 'Dein König steht im Schach. Diese Figur kann ihn nicht retten.',
      exposesKing: 'Das geht nicht, dein König stünde dann im Schach.',
      stuck: 'Diese Figur kann gerade nicht ziehen.',
      notThere: 'Dorthin kann diese Figur nicht.',
      choosePromotion: 'Wähle eine Figur für deinen Bauern.',
      offerOpen: 'Es gibt schon ein Angebot.',
      INVALID_MOVE: 'Dieser Zug geht nicht.',
    },
  },
  en: {
    goal: 'Attack the other person’s king so that it cannot escape any more. That is checkmate.',
    steps: [
      'White begins, then you take turns moving one piece. Tap one of your pieces and dots show where it may go.',
      'If you move to a square with an opposing piece, that piece is captured and leaves the board.',
      'The rook moves straight, the bishop diagonally, the queen both, all as far as they like. The king goes one square in any direction. The knight goes two squares straight and one to the side and may jump over others.',
      'The pawn goes one square forward, or two from its start. It captures only diagonally forward. At the far end it turns into a stronger piece.',
      'If your king is attacked, it is in check. Then you must save it at once. You may never put it in danger yourself either.',
    ],
    win: 'Whoever checkmates the opposing king. You also win if the other person resigns or runs out of time.',
    details: [
      {
        title: 'Castling',
        text: 'Once per game, king and rook may move together. Tap the king and then the square two steps away, and the rook jumps to its other side. This only works if neither has moved before, everything between them is free, and the king is not in check, does not cross an attacked square and does not land on one.',
      },
      {
        title: 'En passant',
        text: 'If a pawn moves two squares from its start and lands right next to your pawn, you may capture it as if it had gone only one square. This is only possible on the very next move.',
      },
      {
        title: 'Promotion',
        text: 'When your pawn reaches the last row, you choose a queen, rook, bishop or knight.',
      },
      {
        title: 'Draw',
        text: 'The game is a draw if somebody is not in check but has no legal move (stalemate). It is also a draw when the same position comes up for the third time, when nobody captures or moves a pawn for 50 moves, or when there are not enough pieces left for checkmate. The game notices all of this by itself.',
      },
      {
        title: 'Offering a draw and resigning',
        text: 'You can do both when it is your turn. After the offer you still make your move. Then the other person can accept. If they simply move, the offer is declined.',
      },
      {
        title: 'Clock',
        text: 'Each person has the chosen time for the whole game. The clock only runs for the person whose turn it is and starts after White’s first move. Whoever runs out of time loses. If the other person has only the king left, it is a draw.',
      },
    ],
    options: {
      clock: {
        label: 'Clock',
        description: 'Minutes per person for the whole game.',
        values: { '0': 'None', '5': '5', '10': '10', '20': '20' },
      },
      board: {
        label: 'Board on one phone',
        description: 'It can turn to the next person after every move.',
        values: { fixed: 'Stays', turn: 'Turns' },
      },
    },
    errors: {
      pickOwn: 'Tap one of your pieces first.',
      whiteTurn: 'It is White’s turn. Tap a white piece.',
      blackTurn: 'It is Black’s turn. Tap a black piece.',
      inCheck: 'Your king is in check. Save it first.',
      cannotHelp: 'Your king is in check. This piece cannot save it.',
      exposesKing: 'Not possible, your king would be in check.',
      stuck: 'This piece cannot move right now.',
      notThere: 'This piece cannot go there.',
      choosePromotion: 'Choose a piece for your pawn.',
      offerOpen: 'There is already an offer.',
      INVALID_MOVE: 'This move is not possible.',
    },
  },
};

export default texts;

const KINDS_DE: Record<Kind, string> = {
  p: 'Bauer',
  n: 'Springer',
  b: 'Läufer',
  r: 'Turm',
  q: 'Dame',
  k: 'König',
};
const KINDS_EN: Record<Kind, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

/** `null` stands for "you". */
type Who = string | null;
type Names = readonly [string, string];

export const boardTexts = {
  de: {
    board: 'Schachbrett',
    side: { w: 'Weiß', b: 'Schwarz' } satisfies Record<Side, string>,
    kinds: KINDS_DE,
    piece: (side: Side, kind: Kind) => `${KINDS_DE[kind]}, ${side === 'w' ? 'weiß' : 'schwarz'}`,
    empty: 'frei',
    selected: 'ausgewählt',
    canGo: 'möglicher Zug',
    canCapture: 'möglicher Zug, schlägt',
    inCheck: 'im Schach',
    begins: (who: Who) =>
      who === null ? 'Du spielst Weiß und beginnst.' : `${who} spielt Weiß und beginnt.`,
    move: (name: string, m: LastMove) => {
      if (m.castled) return `${name}: ${m.to > m.from ? 'kurze' : 'lange'} Rochade.`;
      const way = m.captured === null ? 'nach' : `schlägt ${KINDS_DE[m.captured]} auf`;
      const becomes = m.promotion ? `, wird ${KINDS_DE[m.promotion]}` : '';
      return `${name}: ${KINDS_DE[m.kind]} ${way} ${squareName(m.to)}${becomes}.`;
    },
    check: 'Schach!',
    offered: (name: string) => `${name} bietet Remis an.`,
    offerStands: (who: Who) =>
      who === null
        ? 'Du bietest Remis an. Mach jetzt deinen Zug.'
        : `${who} bietet Remis an und macht jetzt noch einen Zug.`,
    drawSoon: (n: number) =>
      n === 1 ? 'Unentschieden nach diesem Zug.' : `Unentschieden in ${n} Zügen.`,
    offer: 'Remis anbieten',
    accept: 'Remis annehmen',
    resign: 'Aufgeben',
    resignSure: 'Ja, aufgeben',
    keepPlaying: 'Weiter spielen',
    promote: 'Dein Bauer wird zu',
    cancel: 'Zurück',
    clock: (name: string) => `Uhr von ${name}`,
    taken: (name: string, list: string) => `${name} hat geschlagen: ${list}`,
    reason: (reason: Reason, names: Names, winner: Seat | 'draw') => {
      const lost = winner === 'draw' ? '' : names[winner === 0 ? 1 : 0];
      return {
        mate: `Schachmatt. Der König von ${lost} kann nicht mehr entkommen.`,
        stalemate: 'Patt: kein erlaubter Zug, aber auch kein Schach.',
        repetition: 'Dieselbe Stellung ist zum dritten Mal entstanden.',
        quiet: '50 Züge lang wurde nichts geschlagen und kein Bauer gezogen.',
        material: 'Mit diesen Figuren kann niemand mehr matt setzen.',
        time: `Die Zeit von ${lost} ist abgelaufen.`,
        timeDraw: 'Die Zeit ist um, aber mit dem König allein kann man nicht gewinnen.',
        resigned: `${lost} hat aufgegeben.`,
        agreed: 'Ihr habt euch auf Remis geeinigt.',
      }[reason];
    },
  },
  en: {
    board: 'Chess board',
    side: { w: 'White', b: 'Black' } satisfies Record<Side, string>,
    kinds: KINDS_EN,
    piece: (side: Side, kind: Kind) => `${side === 'w' ? 'white' : 'black'} ${KINDS_EN[kind]}`,
    empty: 'free',
    selected: 'selected',
    canGo: 'possible move',
    canCapture: 'possible move, captures',
    inCheck: 'in check',
    begins: (who: Who) =>
      who === null ? 'You play White and begin.' : `${who} plays White and begins.`,
    move: (name: string, m: LastMove) => {
      if (m.castled) return `${name}: castles ${m.to > m.from ? 'kingside' : 'queenside'}.`;
      const way = m.captured === null ? 'to' : `takes ${KINDS_EN[m.captured]} on`;
      const becomes = m.promotion ? `, becomes a ${KINDS_EN[m.promotion]}` : '';
      return `${name}: ${KINDS_EN[m.kind]} ${way} ${squareName(m.to)}${becomes}.`;
    },
    check: 'Check!',
    offered: (name: string) => `${name} offers a draw.`,
    offerStands: (who: Who) =>
      who === null
        ? 'You offer a draw. Now make your move.'
        : `${who} offers a draw and still makes a move.`,
    drawSoon: (n: number) => (n === 1 ? 'Draw after this move.' : `Draw in ${n} moves.`),
    offer: 'Offer draw',
    accept: 'Accept draw',
    resign: 'Resign',
    resignSure: 'Yes, resign',
    keepPlaying: 'Keep playing',
    promote: 'Your pawn becomes a',
    cancel: 'Back',
    clock: (name: string) => `Clock of ${name}`,
    taken: (name: string, list: string) => `${name} has captured: ${list}`,
    reason: (reason: Reason, names: Names, winner: Seat | 'draw') => {
      const lost = winner === 'draw' ? '' : names[winner === 0 ? 1 : 0];
      return {
        mate: `Checkmate. The king of ${lost} cannot escape any more.`,
        stalemate: 'Stalemate: no legal move, but no check either.',
        repetition: 'The same position came up for the third time.',
        quiet: 'Nothing was captured and no pawn moved for 50 moves.',
        material: 'Nobody can give checkmate with these pieces.',
        time: `${lost} ran out of time.`,
        timeDraw: 'Time is up, but nobody can win with only a king.',
        resigned: `${lost} resigned.`,
        agreed: 'You agreed on a draw.',
      }[reason];
    },
  },
};

export const PROMOTIONS: readonly Promotion[] = ['q', 'r', 'b', 'n'];
