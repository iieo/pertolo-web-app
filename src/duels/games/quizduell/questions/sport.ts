import { q, type Question } from './question';

export const sport: readonly Question[] = [
  q(
    'Wie viele Personen eines Teams stehen beim Fußball zu Beginn auf dem Feld?',
    'How many players of one team start on the pitch in football (soccer)?',
    ['11', '9', '10', '12'],
  ),
  q('Wie viele Ringe hat das olympische Zeichen?', 'How many rings are in the Olympic symbol?', [
    '5',
    '4',
    '6',
    '7',
  ]),
  q(
    'Welche Schachfigur darf über andere springen?',
    'Which chess piece may jump over others?',
    ['Springer', 'Läufer', 'Turm', 'Dame'],
    ['Knight', 'Bishop', 'Rook', 'Queen'],
  ),
  q(
    'In welcher Sportart gibt es Aufschlag, Einstand und Tiebreak?',
    'Which sport has a serve, deuce and a tie-break?',
    ['Tennis', 'Handball', 'Golf', 'Curling'],
  ),
  q('Wie viele Felder hat ein Schachbrett?', 'How many squares does a chessboard have?', [
    '64',
    '49',
    '81',
    '100',
  ]),
  q(
    'Wie lang ist ein Marathon ungefähr?',
    'About how long is a marathon?',
    ['42 Kilometer', '36 Kilometer', '50 Kilometer', '30 Kilometer'],
    ['42 kilometres', '36 kilometres', '50 kilometres', '30 kilometres'],
  ),
  q(
    'Welche Farbe trägt der Führende bei der Tour de France?',
    'Which colour does the leader of the Tour de France wear?',
    ['Gelb', 'Grün', 'Rot', 'Blau'],
    ['Yellow', 'Green', 'Red', 'Blue'],
  ),
  q(
    'In welchem Land fanden die Olympischen Spiele der Antike statt?',
    'In which country were the ancient Olympic Games held?',
    ['Griechenland', 'Italien', 'Ägypten', 'Türkei'],
    ['Greece', 'Italy', 'Egypt', 'Turkey'],
  ),
  q(
    'Wie viele Punkte bringt ein Treffer auf die Mitte beim Darts?',
    'How many points is the centre of the bullseye worth in darts?',
    ['50', '25', '60', '100'],
  ),
  q('Wie viele Pins stehen beim Bowling?', 'How many pins are there in ten-pin bowling?', [
    '10',
    '9',
    '12',
    '8',
  ]),
  q(
    'In welchem Kampfsport gewinnt ein sauberer Wurf auf den Rücken sofort?',
    'In which martial art does a clean throw onto the back win at once?',
    ['Judo', 'Boxen', 'Fechten', 'Taekwondo'],
    ['Judo', 'Boxing', 'Fencing', 'Taekwondo'],
  ),
  q(
    'Wie heißt es im Schach, wenn der König angegriffen ist und nicht entkommen kann?',
    'What is it called in chess when the king is attacked and cannot escape?',
    ['Schachmatt', 'Patt', 'Remis', 'Rochade'],
    ['Checkmate', 'Stalemate', 'Draw', 'Castling'],
  ),
  q(
    'In welcher Sportart spielt man mit einem Puck?',
    'Which sport is played with a puck?',
    ['Eishockey', 'Lacrosse', 'Polo', 'Rugby'],
    ['Ice hockey', 'Lacrosse', 'Polo', 'Rugby'],
  ),
  q(
    'Wie viele Personen eines Teams stehen beim Hallenvolleyball auf dem Feld?',
    'How many players of one team are on court in indoor volleyball?',
    ['6', '5', '7', '8'],
  ),
  q(
    'Welche Farbe zeigt der Schiedsrichter im Fußball bei einem Platzverweis?',
    'Which card means a player is sent off in football (soccer)?',
    ['Rot', 'Gelb', 'Blau', 'Grün'],
    ['Red', 'Yellow', 'Blue', 'Green'],
  ),
  q(
    'Wie viele Minuten dauert ein Fußballspiel ohne Nachspielzeit?',
    'How many minutes does a football (soccer) match last without added time?',
    ['90', '80', '100', '60'],
  ),
  q(
    'Welche drei Sportarten gehören zum üblichen Triathlon?',
    'Which three sports make up a standard triathlon?',
    [
      'Schwimmen, Rad, Laufen',
      'Rudern, Rad, Laufen',
      'Schwimmen, Reiten, Laufen',
      'Klettern, Rad, Laufen',
    ],
    ['Swim, cycle, run', 'Row, cycle, run', 'Swim, horse riding, run', 'Climb, cycle, run'],
  ),
  q(
    'Wie viele Karten hat ein übliches Kartenspiel für Poker ohne Joker?',
    'How many cards are in a standard poker deck without jokers?',
    ['52', '48', '54', '56'],
  ),
  q(
    'In welcher Sportart wischt man mit Besen vor einem Stein?',
    'In which sport do players sweep in front of a stone?',
    ['Curling', 'Boule', 'Krocket', 'Kricket'],
    ['Curling', 'Boules', 'Croquet', 'Cricket'],
  ),
  q(
    'Auf welchem Tier reitet man beim klassischen Polo?',
    'Which animal do players ride in classic polo?',
    ['Pferd', 'Esel', 'Elefant', 'Kamel'],
    ['Horse', 'Donkey', 'Elephant', 'Camel'],
  ),
  q(
    'In welchem Spiel kauft man Straßen und kommt ins Gefängnis?',
    'In which game do you buy streets and go to jail?',
    ['Monopoly', 'Risiko', 'Scrabble', 'Cluedo'],
    ['Monopoly', 'Risk', 'Scrabble', 'Cluedo'],
  ),
  q(
    'Welche Farbe hat die Kugel, die beim 8-Ball-Billard zuletzt fällt?',
    'Which colour is the ball that has to be potted last in eight-ball pool?',
    ['Schwarz', 'Weiß', 'Rot', 'Gelb'],
    ['Black', 'White', 'Red', 'Yellow'],
  ),
  q(
    'Wie lang ist eine Bahn im olympischen Schwimmbecken?',
    'How long is one lane of an Olympic swimming pool?',
    ['50 Meter', '25 Meter', '100 Meter', '75 Meter'],
    ['50 metres', '25 metres', '100 metres', '75 metres'],
  ),
  q(
    'Aus welchem Land stammt das Sumo-Ringen?',
    'Which country does sumo wrestling come from?',
    ['Japan', 'China', 'Korea', 'Mongolei'],
    ['Japan', 'China', 'Korea', 'Mongolia'],
  ),
  q(
    'Wie nennt man beim Golf ein Loch, das man mit einem Schlag weniger als vorgesehen schafft?',
    'What is one stroke under par on a hole called in golf?',
    ['Birdie', 'Eagle', 'Bogey', 'Albatros'],
    ['Birdie', 'Eagle', 'Bogey', 'Albatross'],
  ),
  q(
    'Was ergeben zwei gegenüberliegende Seiten eines üblichen Würfels zusammen?',
    'What do opposite sides of a standard die add up to?',
    ['7', '6', '8', '5'],
  ),
  q(
    'Welcher Boxer nannte sich „der Größte“ und hieß früher Cassius Clay?',
    'Which boxer called himself “the Greatest” and was born Cassius Clay?',
    ['Muhammad Ali', 'Mike Tyson', 'Joe Frazier', 'George Foreman'],
  ),
  q(
    'In welcher Stadt wird das Turnier von Wimbledon gespielt?',
    'In which city is the Wimbledon tournament played?',
    ['London', 'Oxford', 'Liverpool', 'Dublin'],
  ),
  q(
    'Wie viele Steine hat jede Person zu Beginn beim Damespiel auf 8 mal 8 Feldern?',
    'How many pieces does each player start with in draughts (checkers) on an 8 by 8 board?',
    ['12', '8', '10', '16'],
  ),
  q(
    'Wie viele Personen eines Teams stehen beim Basketball auf dem Feld?',
    'How many players of one team are on court in basketball?',
    ['5', '6', '4', '7'],
  ),
  q(
    'Was fliegt beim Badminton über das Netz?',
    'What flies over the net in badminton?',
    ['Ein Federball', 'Ein Tennisball', 'Ein Puck', 'Ein Frisbee'],
    ['A shuttlecock', 'A tennis ball', 'A puck', 'A frisbee'],
  ),
];
