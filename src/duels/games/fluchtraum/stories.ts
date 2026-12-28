import type { Locale } from '../../types';
import type { RoomId } from './rooms';
import type { Side } from './rooms/types';

export interface Story {
  title: string;
  /** What happened, for both. */
  intro: string;
  /** Where this person is. */
  place: Record<Side, string>;
  things: Record<string, { name: string; text: string }>;
  puzzles: Record<string, { name: string; hints: readonly [string, string] }>;
  end: string;
}

export const stories: Record<Locale, Record<RoomId, Story>> = {
  de: {
    lighthouse: {
      title: 'Der dunkle Leuchtturm',
      intro:
        'Sturm! Das Licht im Leuchtturm ist aus, und ein Schiff hält auf die Felsen zu. Ihr seid getrennt: Die Treppe ist verschüttet, nur durch das Sprachrohr könnt ihr reden. Bringt die Lampe wieder zum Leuchten.',
      place: { a: 'oben im Lampenraum', b: 'unten beim Wärter' },
      things: {
        window: {
          name: 'Buntes Fenster',
          text: 'Ein Fenster aus buntem Glas, voll mit Vögeln, Fischen, Sternen und Ankern. Der Wärter hat sie wohl alle gezählt.',
        },
        shutter: {
          name: 'Fensterladen',
          text: 'Der eiserne Laden zum Meer ist verriegelt. An ihm hängen vier nummerierte Flaggen, darunter sind vier Farbräder. Flagge 1 gehört zum Rad ganz links.',
        },
        shelf: {
          name: 'Regal',
          text: 'Zwölf Figuren stehen auf Druckplatten. An der Wand steht: „Drei Verse, drei Figuren, in der richtigen Reihenfolge.“',
        },
        drive: {
          name: 'Uhrwerk der Lampe',
          text: 'Hier wird die Lampe aufgezogen. Vier Stellen, und für jede steht eine kleine Rechnung da. Jede Farbe steht für eine Zahl.',
        },
        telescope: {
          name: 'Fernrohr',
          text: 'Durch den offenen Laden siehst du ein Boot, das Kurse blinkt: drei Fahrten hintereinander. Es fährt am Leuchtturm los, und jede Fahrt beginnt dort, wo die letzte endet.',
        },
        valveRules: {
          name: 'Zettel vom Wärter',
          text: 'Unter den Figuren lag die Anweisung, wie das Öl zur Lampe kommt. Halte dich an die Reihenfolge.',
        },
        ship: {
          name: 'Schiff im Sturm',
          text: 'Da ist es! Das Schiff blinkt seinen Namen, vier Buchstaben, immer wieder.',
        },
        lamp: {
          name: 'Große Lampe',
          text: 'Sie brennt! Jetzt muss sie dem Schiff mit vier Farben antworten, von links nach rechts. Jedes Schiff hat seine eigene Antwort.',
        },
        chest: {
          name: 'Werkzeugkiste',
          text: 'In den Deckel sind vier Zeichen geritzt, darunter ist ein Schloss mit vier Ziffern. Eine Ziffer für jedes Zeichen.',
        },
        chart: {
          name: 'Seekarte',
          text: 'Eine Karte mit zwölf Inseln auf einem Raster. Der Leuchtturm ist eingezeichnet. Drück die drei Inseln, an denen das Boot nach jeder Fahrt anhält. Inseln, an denen es nur vorbeifährt, zählen nicht.',
        },
        valves: {
          name: 'Ölventile',
          text: 'Neun Ventile in drei Reihen. Stell sie richtig ein, dann zieh am Hebel.',
        },
        flagbook: {
          name: 'Flaggenbuch',
          text: 'Aus der Kiste: ein Buch, in dem zu jeder Flagge eine Farbe steht.',
        },
        poem: {
          name: 'Verse in der Schublade',
          text: 'Unter der Seekarte sprang eine Schublade auf. Darin liegen drei Rätselverse.',
        },
        gauges: {
          name: 'Druckanzeigen',
          text: 'Das Öl läuft, und die vier bunten Anzeigen sind angesprungen.',
        },
        alphabet: {
          name: 'Blinkalphabet',
          text: 'An dieser Küste besteht jeder Buchstabe aus vier Blinkzeichen, kurz oder lang. Mit Morsen hat das nichts zu tun.',
        },
        ships: {
          name: 'Schiffsliste',
          text: 'Alle Schiffe dieser Küste und die Farben, mit denen man ihnen antwortet. Die Reihenfolge zählt.',
        },
      },
      puzzles: {
        chest: {
          name: 'Werkzeugkiste',
          hints: [
            'Die Zeichen auf der Kiste gibt es oben noch einmal, und zwar aus Glas.',
            'Zählt im bunten Fenster, wie oft jedes Zeichen vorkommt. Die Anzahlen kommen in der Reihenfolge auf das Schloss, in der die Zeichen auf der Kiste stehen.',
          ],
        },
        shutter: {
          name: 'Fensterladen',
          hints: [
            'In der Werkzeugkiste lag ein Buch über Flaggen.',
            'Zu jeder Flagge gehört eine Farbe. Das erste Rad bekommt die Farbe der Flagge Nummer 1, das zweite die der Nummer 2 und so weiter, egal wo die Flaggen hängen.',
          ],
        },
        course: {
          name: 'Seekarte',
          hints: [
            'Das Fernrohr oben zeigt Fahrten, die Karte unten zeigt Inseln.',
            'Beginnt am Leuchtturm auf der Karte und fahrt die erste Strecke. Dort liegt die erste Insel. Von ihr aus geht die zweite Strecke los, dann die dritte.',
          ],
        },
        shelf: {
          name: 'Regal',
          hints: [
            'Unten liegen drei Verse. Jeder beschreibt eine Figur aus dem Regal.',
            'Lest die Verse vor und ratet zusammen. Drückt die drei Figuren in der Reihenfolge der Verse.',
          ],
        },
        valves: {
          name: 'Ölventile',
          hints: [
            'Unter den Figuren oben lag ein Zettel mit drei Anweisungen.',
            'Geht die drei Anweisungen nacheinander durch und schreibt nach jeder auf, welche Ventile offen sind. „Umdrehen“ gilt für offene und geschlossene.',
          ],
        },
        drive: {
          name: 'Uhrwerk der Lampe',
          hints: [
            'Die Farben in den Rechnungen findet ihr unten auf den Anzeigen wieder.',
            'Setzt für jede Farbe den Wert ihrer Anzeige ein. Jede Rechnung ergibt eine Ziffer, von links nach rechts.',
          ],
        },
        lamp: {
          name: 'Antwort an das Schiff',
          hints: [
            'Das Schiff blinkt seinen Namen. Das Blinkalphabet liegt unten.',
            'Übersetzt die vier Blinkfolgen in Buchstaben. In der Schiffsliste stehen neben diesem Namen die vier Farben für die Lampe.',
          ],
        },
      },
      end: 'Die Lampe leuchtet, das Schiff dreht ab. Alle an Bord winken.',
    },
    workshop: {
      title: 'Die stehende Uhr',
      intro:
        'In der Werkstatt der alten Uhrmacherin ist die Zeit stehen geblieben, und die Türen sind zu. Ihr seid getrennt: Vorn ist der Laden, hinten die Werkstatt, dazwischen eine dicke Wand mit einem Spalt zum Reden. Setzt die große Turmuhr in Gang, dann gehen die Türen auf.',
      place: { a: 'vorn im Laden', b: 'hinten in der Werkstatt' },
      things: {
        slips: {
          name: 'Notizzettel',
          text: 'Auf der Theke liegt eine Kundenkarte mit einem Zeichen. Daneben hängen Zettel, die sagen, wie falsch jede Uhr geht.',
        },
        register: {
          name: 'Kasse',
          text: '„Öffnet nur zur richtigen Zeit“, steht auf der Kasse. Vier Ziffern: zwei für die Stunde, zwei für die Minuten. Gezählt wird bis zwölf, also zum Beispiel 0815.',
        },
        cabinet: {
          name: 'Schrank',
          text: 'In die Tür sind zwölf Bilder eingelassen, die sich drücken lassen. Dazu ein Schild: „Drei Sätze, drei Bilder. Der Anfang zählt.“',
        },
        tower: {
          name: 'Turmuhr',
          text: 'Das große Uhrwerk. Sechs Ziffern bringen es in Gang. Über jeder Stelle ist etwas eingraviert, das es bei euch im Haus gibt.',
        },
        gearPlan: {
          name: 'Bauplan',
          text: 'In der Kasse lag der Plan für ein Räderwerk mit vier Achsen.',
        },
        roll: {
          name: 'Notenwalze',
          text: 'Das Räderwerk hat eine Walze herausgeschoben. Fünf Löcher, gespielt wird von links nach rechts. Oben liegen die hohen Töne, unten die tiefen.',
        },
        calendar: {
          name: 'Wandkalender',
          text: 'Hinter der Schranktür hängt ein Kalender. Voller Kreis: Vollmond. Leerer Kreis: Neumond.',
        },
        mirror: {
          name: 'Spiegel',
          text: 'Im Spiegel siehst du neun Lämpchen, drei Reihen mit je drei.',
        },
        clocks: {
          name: 'Wanduhren',
          text: 'Fünf Uhren an der Wand, jede mit einem Zeichen und jede mit einer anderen Zeit. Richtig geht keine.',
        },
        gears: {
          name: 'Räderwerk',
          text: 'Vier leere Achsen, von 1 bis 4, und sechs Zahnräder zur Auswahl. Jedes gibt es nur einmal. Setz sie in der Reihenfolge der Achsen ein.',
        },
        bells: {
          name: 'Glockenspiel',
          text: 'Fünf Glocken, jede mit einem Zeichen. Große Glocken klingen tief, kleine klingen hoch. Spiel die richtigen fünf Töne, eine Glocke darf mehrmals drankommen.',
        },
        desk: {
          name: 'Schreibtisch',
          text: 'Im Tagebuch auf dem Tisch stehen zwei Tage. Das Schloss darunter hat vier Ziffern: zwei für den ersten Tag, zwei für den zweiten, zum Beispiel 0317.',
        },
        panel: {
          name: 'Lampenbrett',
          text: 'Ein Brett mit neun Lampen, drei Reihen mit je drei. Daneben klebt ein Zettel: „Stell die Lampen so ein, wie sie wirklich sind, nicht wie der Spiegel sie zeigt.“',
        },
        letters: {
          name: 'Seltsame Briefe',
          text: 'Unter dem Glockenspiel lagen drei kurze Briefe. Die Sätze klingen unsinnig. Vielleicht kommt es gar nicht auf den Inhalt an.',
        },
      },
      puzzles: {
        register: {
          name: 'Kasse',
          hints: [
            'Auf der Kundenkarte ist ein Zeichen. Es gehört zu einer der Uhren hinten.',
            'Lest die Uhr mit diesem Zeichen ab. Geht sie vor, zieht ihr die Minuten vom Zettel ab. Geht sie nach, zählt ihr sie dazu.',
          ],
        },
        gears: {
          name: 'Räderwerk',
          hints: [
            'Der Bauplan aus der Kasse beschreibt die Räder, hinten stehen die Zahlen der Zähne.',
            'Schreibt die sechs Zahlen auf. Sucht zuerst Paare, die zu „mehr als“ oder „doppelt“ passen, und streicht dann, was nicht geht.',
          ],
        },
        bells: {
          name: 'Glockenspiel',
          hints: [
            'Vorn ist eine Walze mit fünf Löchern aufgetaucht.',
            'Die oberste Zeile ist der höchste Ton, also die kleinste Glocke. Die unterste Zeile ist die größte. Lest die Löcher von links nach rechts.',
          ],
        },
        cabinet: {
          name: 'Schrank',
          hints: [
            'Hört nicht darauf, was die Sätze sagen. „Der Anfang zählt.“',
            'Nehmt von jedem Wort nur den ersten Buchstaben. Jeder Satz ergibt ein Bild auf dem Schrank.',
          ],
        },
        desk: {
          name: 'Schreibtisch',
          hints: [
            'Das Tagebuch nennt zwei Tage, und vorn hängt jetzt ein Kalender.',
            'Sucht beide Tage im Kalender. Der erste Tag ergibt die ersten zwei Ziffern, der zweite die letzten zwei. Einstellige Tage bekommen eine 0 davor.',
          ],
        },
        panel: {
          name: 'Lampenbrett',
          hints: [
            'Vorn zeigt ein Spiegel, welche Lampen brennen sollen.',
            'Der Spiegel vertauscht links und rechts. In jeder Reihe tauschen also die linke und die rechte Lampe, die mittlere bleibt.',
          ],
        },
        tower: {
          name: 'Turmuhr',
          hints: [
            'Jedes Schloss, das ihr geöffnet habt, hat innen eine Ziffer.',
            'Schaut euch alle offenen Schlösser auf beiden Seiten noch einmal an. Setzt ihre Ziffern in der Reihenfolge ein, die über der Turmuhr steht.',
          ],
        },
      },
      end: 'Die Turmuhr schlägt, die Türen springen auf. Draußen ist es genau so spät, wie es sein soll.',
    },
    train: {
      title: 'Der Nachtzug',
      intro:
        'Ihr wacht im Nachtzug auf, und niemand fährt ihn. Er rollt rückwärts auf eine kaputte Brücke zu. Ihr seid getrennt: Eine Person ist in der Lok, die andere im Gepäckwagen. Zum Glück gibt es ein Bordtelefon. Haltet den Zug an.',
      place: { a: 'vorn in der Lok', b: 'hinten im Gepäckwagen' },
      things: {
        ticket: {
          name: 'Fahrkarte',
          text: 'Unter dem Sitz klemmt eine Fahrkarte. Daneben will der Bordcomputer die vierstellige Nummer dieses Zuges wissen.',
        },
        points: {
          name: 'Weichen',
          text: 'Sechs Hebel für sechs Weichen. Draußen kommt ihr nacheinander an sechs Zeichen vorbei, zu jedem gehört ein Hebel. Daneben klebt ein Zettel: „Rollt der Zug rückwärts? Dann links und rechts vertauschen. Die Reihenfolge der Zeichen bleibt.“',
        },
        passengers: {
          name: 'Beschwerden',
          text: 'Auf dem Bildschirm: Drei Leute wollen ihren Koffer zurück. Gebt sie in dieser Reihenfolge heraus.',
        },
        telegram: {
          name: 'Funkspruch',
          text: 'Aus dem Funkgerät kommen vier Wörter. Dahinter: „Falsch verstanden! Aber es reimt sich.“',
        },
        display: {
          name: 'Kaputte Anzeige',
          text: 'Vier Ziffern leuchten, aber bei jeder fehlen Striche. Vielleicht sieht jemand anderes den Rest.',
        },
        shunting: {
          name: 'Rangierbuch',
          text: 'Im Rangierbuch steht, in welcher Reihenfolge die sechs bunten Wagen hängen sollen. „Vorn“ ist bei der Lok. Die zweite Hälfte der Seite ist abgerissen.',
        },
        brake: {
          name: 'Notbremse',
          text: 'Die Notbremse! Vier Ziffern. Auf dem Schild steht: „Nummern der beleuchteten Wagen, von vorn nach hinten.“',
        },
        windows: {
          name: 'Außenspiegel',
          text: 'Im Spiegel siehst du die sechs Wagen hinter dir. Der erste ist gleich hinter der Lok. In vieren brennt Licht, aber Farben und Nummern sind im Dunkeln nicht zu erkennen.',
        },
        timetable: {
          name: 'Fahrplan',
          text: 'An der Wand hängt der Fahrplan. Die Bahnhöfe haben Zeichen statt Namen.',
        },
        cases: {
          name: 'Gepäckregal',
          text: 'Zehn Koffer mit Buchstaben. Drück drei davon in der richtigen Reihenfolge, dann klappt das Regal zur Seite.',
        },
        buttons: {
          name: 'Tastenfeld',
          text: 'Zwölf Tasten mit Bildern an der Tür zum nächsten Abteil. Darüber blinkt: „Funkspruch wiederholen.“',
        },
        routeMap: {
          name: 'Gleisplan',
          text: 'Hinter dem Regal: ein Plan, auf dem steht, wohin die Weiche an jedem Zeichen führen muss. „Gilt für Züge, die vorwärts fahren.“',
        },
        glass: {
          name: 'Beschlagene Scheibe',
          text: 'Auf der Scheibe leuchten Teile von vier Ziffern. Als ob die andere Hälfte fehlt.',
        },
        wagons: {
          name: 'Kupplungspult',
          text: 'Ein Pult mit sechs bunten Wagen. Drück sie in der richtigen Reihenfolge, zuerst den vordersten. Daran klemmt eine halbe Seite aus dem Rangierbuch.',
        },
        numbers: {
          name: 'Wagennummern',
          text: 'Die Wagen hängen jetzt so, wie ihr es am Pult eingestellt habt. Und eine Liste ist aufgegangen: Jeder Wagen hat eine Nummer.',
        },
      },
      puzzles: {
        ticket: {
          name: 'Zugnummer',
          hints: [
            'Die Fahrkarte beschreibt die Reise, der Fahrplan hinten kennt alle Züge.',
            'Sucht im Fahrplan Züge mit dem richtigen Start und Ziel. Dann vergleicht die Zeiten: nicht zu früh los und nicht zu spät an. Nur ein Zug passt.',
          ],
        },
        cases: {
          name: 'Gepäckregal',
          hints: [
            'Die Beschwerden in der Lok beschreiben drei Koffer.',
            'Geht für jede Person die Koffer durch und streicht alles, was nicht passt. Drückt die drei Koffer in der Reihenfolge der Personen.',
          ],
        },
        points: {
          name: 'Weichen',
          hints: [
            'Der Gleisplan im Gepäckwagen kennt die Richtung für jedes Zeichen.',
            'Schlagt jedes der sechs Zeichen nach. Weil der Zug rückwärts rollt, wird aus links rechts und aus rechts links. Geradeaus bleibt.',
          ],
        },
        buttons: {
          name: 'Tastenfeld',
          hints: [
            'Die Wörter aus dem Funk sind falsch, aber sie klingen fast richtig.',
            'Sucht zu jedem Wort die Taste, deren Bild sich darauf reimt. Drückt sie in der Reihenfolge des Funkspruchs.',
          ],
        },
        display: {
          name: 'Kaputte Anzeige',
          hints: [
            'Beide sehen vier halbe Ziffern. Zusammen werden sie ganz.',
            'Zeichnet für jede Stelle beide Hälften übereinander, wie bei einem Taschenrechner. Lest dann die vier Ziffern.',
          ],
        },
        wagons: {
          name: 'Kupplungspult',
          hints: [
            'Die eine Hälfte der Regeln steht im Rangierbuch in der Lok, die andere klemmt am Kupplungspult.',
            'Malt sechs Kästchen, links ist vorn. Fangt mit den Wagen an, die direkt zusammenhängen oder einen festen Abstand haben, und probiert, wo sie hinpassen.',
          ],
        },
        brake: {
          name: 'Notbremse',
          hints: [
            'Der Außenspiegel zeigt, wo Licht brennt. Welche Farbe dort fährt, wisst ihr vom Kupplungspult.',
            'Geht die Wagen von vorn nach hinten durch. Brennt Licht, schaut nach, welche Farbe dort hängt und welche Nummer diese Farbe hat.',
          ],
        },
      },
      end: 'Die Bremsen kreischen. Eine Handbreit vor der Brücke bleibt der Zug stehen.',
    },
  },
  en: {
    lighthouse: {
      title: 'The Dark Lighthouse',
      intro:
        'A storm! The light in the lighthouse is out, and a ship is heading for the rocks. You are separated: the stairs are blocked, and you can only talk through the speaking tube. Get the lamp to shine again.',
      place: { a: 'up in the lamp room', b: 'down in the keeper’s room' },
      things: {
        window: {
          name: 'Stained window',
          text: 'A window of coloured glass, full of birds, fish, stars and anchors. The keeper must have counted them all.',
        },
        shutter: {
          name: 'Shutter',
          text: 'The iron shutter to the sea is locked. Four numbered flags hang on it, and below are four colour wheels. Flag 1 belongs to the wheel on the far left.',
        },
        shelf: {
          name: 'Shelf',
          text: 'Twelve figures stand on pressure plates. The wall says: “Three verses, three figures, in the right order.”',
        },
        drive: {
          name: 'Lamp clockwork',
          text: 'This winds up the lamp. Four digits, and for each there is a small sum. Every colour stands for a number.',
        },
        telescope: {
          name: 'Telescope',
          text: 'Through the open shutter you see a boat signalling its course: three trips in a row. It starts at the lighthouse, and each trip begins where the last one ended.',
        },
        valveRules: {
          name: 'Keeper’s note',
          text: 'Under the figures lay instructions for getting the oil to the lamp. Keep to the order.',
        },
        ship: {
          name: 'Ship in the storm',
          text: 'There it is! The ship flashes its name, four letters, over and over.',
        },
        lamp: {
          name: 'Great lamp',
          text: 'It burns! Now it has to answer the ship with four colours, from left to right. Every ship has its own answer.',
        },
        chest: {
          name: 'Toolbox',
          text: 'Four signs are scratched into the lid, below is a lock with four digits. One digit for each sign.',
        },
        chart: {
          name: 'Sea chart',
          text: 'A chart with twelve islands on a grid. The lighthouse is marked. Press the three islands where the boat stops at the end of each trip. Islands it only passes do not count.',
        },
        valves: {
          name: 'Oil valves',
          text: 'Nine valves in three rows. Set them correctly, then pull the lever.',
        },
        flagbook: {
          name: 'Book of flags',
          text: 'From the toolbox: a book that gives a colour for every flag.',
        },
        poem: {
          name: 'Verses in the drawer',
          text: 'A drawer popped open below the sea chart. It holds three riddles.',
        },
        gauges: {
          name: 'Pressure gauges',
          text: 'The oil is flowing, and the four coloured gauges have come to life.',
        },
        alphabet: {
          name: 'Flash alphabet',
          text: 'On this coast every letter is made of four flashes, short or long. It has nothing to do with Morse code.',
        },
        ships: {
          name: 'List of ships',
          text: 'All ships of this coast and the colours used to answer them. The order matters.',
        },
      },
      puzzles: {
        chest: {
          name: 'Toolbox',
          hints: [
            'The signs on the toolbox appear again upstairs, made of glass.',
            'Count how often each sign appears in the stained window. Enter the numbers in the order in which the signs stand on the toolbox.',
          ],
        },
        shutter: {
          name: 'Shutter',
          hints: [
            'There was a book about flags in the toolbox.',
            'Every flag has a colour. The first wheel gets the colour of flag number 1, the second that of number 2 and so on, no matter where the flags hang.',
          ],
        },
        course: {
          name: 'Sea chart',
          hints: [
            'The telescope upstairs shows trips, the chart downstairs shows islands.',
            'Start at the lighthouse on the chart and follow the first trip. That is the first island. The second trip starts there, then the third.',
          ],
        },
        shelf: {
          name: 'Shelf',
          hints: [
            'There are three verses downstairs. Each describes a figure on the shelf.',
            'Read the verses aloud and guess together. Press the three figures in the order of the verses.',
          ],
        },
        valves: {
          name: 'Oil valves',
          hints: [
            'Under the figures upstairs lay a note with three instructions.',
            'Follow the three instructions one by one and write down after each which valves are open. “Turn over” applies to open and closed ones.',
          ],
        },
        drive: {
          name: 'Lamp clockwork',
          hints: [
            'You find the colours of the sums on the gauges downstairs.',
            'Put in the value of the gauge for each colour. Every sum gives one digit, from left to right.',
          ],
        },
        lamp: {
          name: 'Answer to the ship',
          hints: [
            'The ship flashes its name. The flash alphabet is downstairs.',
            'Translate the four flash patterns into letters. Next to that name, the list of ships has the four colours for the lamp.',
          ],
        },
      },
      end: 'The lamp shines, the ship turns away. Everyone on board is waving.',
    },
    workshop: {
      title: 'The Stopped Clock',
      intro:
        'Time has stopped in the old clockmaker’s workshop, and the doors are shut. You are separated: the shop is at the front, the workshop at the back, with a thick wall in between and a gap to talk through. Start the big tower clock and the doors will open.',
      place: { a: 'in the shop at the front', b: 'in the workshop at the back' },
      things: {
        slips: {
          name: 'Repair slips',
          text: 'A customer card with a sign lies on the counter. Next to it hang slips that say how wrong each clock is.',
        },
        register: {
          name: 'Till',
          text: 'The till says “Opens only at the right time”. Four digits: two for the hour, two for the minutes. It counts up to twelve, so for example 0815.',
        },
        cabinet: {
          name: 'Cabinet',
          text: 'Twelve pictures are set into the door, and they can be pressed. There is a sign: “Three sentences, three pictures. The beginning counts.”',
        },
        tower: {
          name: 'Tower clock',
          text: 'The great clockwork. Six digits start it. Above each digit something is engraved that you have around here.',
        },
        gearPlan: {
          name: 'Plan',
          text: 'In the till was the plan for a gear train with four axles.',
        },
        roll: {
          name: 'Music roll',
          text: 'The gear train has pushed out a roll. Five holes, played from left to right. High notes are at the top, low ones at the bottom.',
        },
        calendar: {
          name: 'Wall calendar',
          text: 'A calendar hangs behind the cabinet door. Filled circle: full moon. Empty circle: new moon.',
        },
        mirror: {
          name: 'Mirror',
          text: 'In the mirror you see nine little lamps, three rows of three.',
        },
        clocks: {
          name: 'Wall clocks',
          text: 'Five clocks on the wall, each with a sign and each with a different time. None of them is right.',
        },
        gears: {
          name: 'Gear train',
          text: 'Four empty axles, from 1 to 4, and six gears to choose from. There is only one of each. Put them in, in the order of the axles.',
        },
        bells: {
          name: 'Chimes',
          text: 'Five bells, each with a sign. Big bells sound low, small ones sound high. Play the right five notes, a bell may come up more than once.',
        },
        desk: {
          name: 'Desk',
          text: 'The diary on the desk names two days. The lock below has four digits: two for the first day, two for the second, for example 0317.',
        },
        panel: {
          name: 'Lamp board',
          text: 'A board with nine lamps, three rows of three. A note says: “Set the lamps the way they really are, not the way the mirror shows them.”',
        },
        letters: {
          name: 'Strange letters',
          text: 'Three short letters lay under the chimes. The sentences sound silly. Perhaps it is not about what they say.',
        },
      },
      puzzles: {
        register: {
          name: 'Till',
          hints: [
            'There is a sign on the customer card. It belongs to one of the clocks at the back.',
            'Read the clock with that sign. If it runs fast, subtract the minutes on the slip. If it runs slow, add them.',
          ],
        },
        gears: {
          name: 'Gear train',
          hints: [
            'The plan from the till describes the gears, the numbers of teeth are at the back.',
            'Write down the six numbers. First look for pairs that fit “more than” or “twice”, then cross out what is not possible.',
          ],
        },
        bells: {
          name: 'Chimes',
          hints: [
            'A roll with five holes has turned up at the front.',
            'The top line is the highest note, so the smallest bell. The bottom line is the biggest. Read the holes from left to right.',
          ],
        },
        cabinet: {
          name: 'Cabinet',
          hints: [
            'Do not listen to what the sentences say. “The beginning counts.”',
            'Take only the first letter of every word. Each sentence spells a picture on the cabinet.',
          ],
        },
        desk: {
          name: 'Desk',
          hints: [
            'The diary names two days, and there is a calendar at the front now.',
            'Find both days in the calendar. The first day gives the first two digits, the second day the last two. Put a 0 in front of single digits.',
          ],
        },
        panel: {
          name: 'Lamp board',
          hints: [
            'A mirror at the front shows which lamps should be on.',
            'The mirror swaps left and right. So in every row the left and the right lamp change places, the middle one stays.',
          ],
        },
        tower: {
          name: 'Tower clock',
          hints: [
            'Every lock you have opened has a digit inside.',
            'Look at all open locks on both sides again. Enter their digits in the order shown above the tower clock.',
          ],
        },
      },
      end: 'The tower clock strikes, the doors fly open. Outside it is exactly as late as it should be.',
    },
    train: {
      title: 'The Night Train',
      intro:
        'You wake up on the night train, and nobody is driving it. It is rolling backwards towards a broken bridge. You are separated: one of you is in the engine, the other in the luggage van. Luckily there is an onboard phone. Stop the train.',
      place: { a: 'in the engine at the front', b: 'in the luggage van at the back' },
      things: {
        ticket: {
          name: 'Ticket',
          text: 'A ticket is stuck under the seat. Next to it the computer wants the four-digit number of this train.',
        },
        points: {
          name: 'Switch levers',
          text: 'Six levers for six switches. Outside you pass six signs, one after the other, with one lever for each. A note says: “Is the train rolling backwards? Then swap left and right. The order of the signs stays.”',
        },
        passengers: {
          name: 'Complaints',
          text: 'On the screen: three people want their suitcase back. Hand them out in this order.',
        },
        telegram: {
          name: 'Radio message',
          text: 'Four words come from the radio. Then: “Misheard! But it rhymes.”',
        },
        display: {
          name: 'Broken display',
          text: 'Four digits glow, but each has strokes missing. Perhaps someone else can see the rest.',
        },
        shunting: {
          name: 'Shunting book',
          text: 'The shunting book says in which order the six coloured wagons should be. “Front” is next to the engine. The second half of the page is torn off.',
        },
        brake: {
          name: 'Emergency brake',
          text: 'The emergency brake! Four digits. The sign says: “Numbers of the lit wagons, from front to back.”',
        },
        windows: {
          name: 'Wing mirror',
          text: 'In the mirror you see the six wagons behind you. The first one is directly behind the engine. Lights are on in four of them, but colours and numbers cannot be made out in the dark.',
        },
        timetable: {
          name: 'Timetable',
          text: 'The timetable hangs on the wall. The stations have signs instead of names.',
        },
        cases: {
          name: 'Luggage rack',
          text: 'Ten suitcases with letters. Press three of them in the right order, and the rack folds aside.',
        },
        buttons: {
          name: 'Keypad',
          text: 'Twelve picture keys on the door to the next compartment. Above them it flashes: “Repeat radio message.”',
        },
        routeMap: {
          name: 'Route map',
          text: 'Behind the rack: a map that says where the switch at every sign has to lead. “For trains going forwards.”',
        },
        glass: {
          name: 'Misty pane',
          text: 'Parts of four digits glow on the pane. As if the other half were missing.',
        },
        wagons: {
          name: 'Coupling desk',
          text: 'A desk with six coloured wagons. Press them in the right order, the front one first. Half a page of the shunting book is stuck to it.',
        },
        numbers: {
          name: 'Wagon numbers',
          text: 'The wagons are now in the order you set at the desk. And a list has opened: every wagon has a number.',
        },
      },
      puzzles: {
        ticket: {
          name: 'Train number',
          hints: [
            'The ticket describes the journey, the timetable at the back knows all trains.',
            'Look for trains with the right start and destination. Then compare the times: not leaving too early and not arriving too late. Only one train fits.',
          ],
        },
        cases: {
          name: 'Luggage rack',
          hints: [
            'The complaints in the engine describe three suitcases.',
            'For each person go through the suitcases and cross out everything that does not fit. Press the three suitcases in the order of the people.',
          ],
        },
        points: {
          name: 'Switches',
          hints: [
            'The route map in the luggage van knows the direction for every sign.',
            'Look up each of the six signs. As the train rolls backwards, left becomes right and right becomes left. Straight on stays.',
          ],
        },
        buttons: {
          name: 'Keypad',
          hints: [
            'The words from the radio are wrong, but they sound almost right.',
            'For every word find the key whose picture rhymes with it. Press them in the order of the message.',
          ],
        },
        display: {
          name: 'Broken display',
          hints: [
            'Both of you see four half digits. Together they are complete.',
            'For each digit draw both halves on top of each other, like on a calculator. Then read the four digits.',
          ],
        },
        wagons: {
          name: 'Coupling desk',
          hints: [
            'One half of the rules is in the shunting book in the engine, the other half is stuck to the coupling desk.',
            'Draw six boxes, left is the front. Start with wagons that are coupled directly or have a fixed distance, and try where they fit.',
          ],
        },
        brake: {
          name: 'Emergency brake',
          hints: [
            'The wing mirror shows where lights are on. The coupling desk tells you which colour is there.',
            'Go through the wagons from front to back. Where there is light, look up which colour is there and which number that colour has.',
          ],
        },
      },
      end: 'The brakes screech. A hand’s breadth before the bridge the train stands still.',
    },
  },
};
