import type { WordLanguage } from '../../kit/words/letters';

export interface Idea {
  text: string;
  hint: string;
}

const list = (rows: string): Idea[] =>
  rows
    .trim()
    .split('\n')
    .map((row) => {
      const [text = '', hint = ''] = row.split(' | ');
      return { text, hint };
    });

/** For people who can't think of a word. Always word and hint in the same language. */
export const IDEAS: Record<WordLanguage, readonly Idea[]> = {
  de: list(`
Leuchtturm | Zeigt Schiffen den Weg
Regenschirm | Hilft bei schlechtem Wetter
Schildkröte | Trägt ihr Haus mit sich
Eichhörnchen | Vergisst, wo die Nüsse sind
Kaffeepause | Kurz mal nichts tun
Taschenlampe | Macht Licht in der Hand
Schneemann | Schmilzt im Frühling
Fahrradklingel | Kling, kling
Flugzeug | Fliegt ohne zu flattern
Bibliothek | Hier ist es leise
Erdbeereis | Rot, kalt und süß
Schmetterling | War früher eine Raupe
Hängematte | Schaukelt im Garten
Zahnbürste | Jeden Morgen und jeden Abend
Kuckucksuhr | Ruft jede Stunde
Wassermelone | Außen grün, innen rot
Pfannkuchen | Wird in der Luft gewendet
Regenbogen | Braucht Sonne und Regen
Handschuh | Hat fünf Finger, aber keine Hand
Sandburg | Die nächste Welle kommt bestimmt
Glühwürmchen | Leuchtet in der Nacht
Rucksack | Reist auf dem Rücken mit
Geburtstag | Einmal im Jahr
Trampolin | Hier geht es auf und ab
Vogelscheuche | Steht allein im Feld
Schatzkarte | Ein Kreuz zeigt die Stelle
Kopfkissen | Weich und immer im Bett
Seepferdchen | Ein Tier und ein Abzeichen
Drehorgel | Musik mit Kurbel
Achterbahn | Bitte gut festhalten
Gewitter | Erst hell, dann laut
Zitrone | Macht den Mund ganz klein
Pinguin | Trägt immer Frack
Maulwurf | Gräbt im Dunkeln
Kaugummi | Bloß nicht unter den Tisch
Gießkanne | Regen zum Tragen
Lagerfeuer | Knistert und wärmt
Popcorn | Gehört zum Kino
Fernglas | Holt alles näher heran
Tintenfisch | Hat acht Arme und mehr
Weltreise | Einmal rundherum
Rolltreppe | Stehen und trotzdem ankommen
Käsekuchen | Kein Belag fürs Brot
Fledermaus | Schläft mit dem Kopf nach unten
Notizbuch | Damit nichts vergessen wird
Alles in Butter | Wenn es gut läuft
Übung macht den Meister | Spruch
Gute Reise | Sagt man am Bahnhof
`),
  en: list(`
Lighthouse | Shows ships the way
Umbrella | Handy in bad weather
Tortoise | Carries its home around
Squirrel | Forgets where the nuts are
Coffee break | Doing nothing for a moment
Flashlight | Light in your hand
Snowman | Gone by spring
Bicycle bell | Ring, ring
Aeroplane | Flies without flapping
Library | It’s quiet in here
Strawberry | Red with little seeds outside
Butterfly | Used to be a caterpillar
Hammock | Swings in the garden
Toothbrush | Every morning, every night
Cuckoo clock | Calls every hour
Watermelon | Green outside, red inside
Pancake | Gets flipped in the air
Rainbow | Needs sun and rain
Glove | Five fingers but no hand
Sandcastle | The next wave is coming
Firefly | Glows at night
Backpack | Travels behind you
Birthday | Once a year
Trampoline | Up and down
Scarecrow | Stands alone in a field
Treasure map | X marks the spot
Pillow | Soft and always in bed
Seahorse | A very small steed
Roller coaster | Hold on tight
Thunderstorm | First bright, then loud
Lemon | Makes you pull a face
Penguin | Always wears a tailcoat
Chewing gum | Not under the table, please
Watering can | Rain you can carry
Campfire | Crackles and keeps you warm
Popcorn | Belongs to the cinema
Binoculars | Brings things closer
Octopus | Eight arms
World tour | All the way round
Escalator | Stand still and still arrive
Cheesecake | Not for sandwiches
Notebook | So nothing is forgotten
Practice makes perfect | Saying
Better late than never | Saying
Piece of cake | When it’s easy
Break a leg | Good luck on stage
Once in a blue moon | Very rarely
Have a good trip | Said at the station
`),
};
