import type { Locale } from '../../types';

export interface Word {
  de: string;
  en: string;
  /** Other names for the same thing, in both languages. They count as right too. */
  also: readonly string[];
}

/** German, English, then other names. The position is the number of the word. */
const LIST = `
Apfel/Apple
Birne/Pear
Banane/Banana
Kirsche/Cherry
Erdbeere/Strawberry
Ananas/Pineapple
Weintrauben/Grapes/Trauben/Traube
Wassermelone/Watermelon/Melone/Melon
Zitrone/Lemon
Karotte/Carrot/Möhre/Mohrrübe/Rübe
Mais/Corn/Maiskolben/Sweetcorn
Pilz/Mushroom/Fliegenpilz/Toadstool
Kürbis/Pumpkin
Brokkoli/Broccoli
Tomate/Tomato
Brot/Bread/Brotlaib/Loaf
Brezel/Pretzel/Breze
Käse/Cheese
Pizza/Pizza/Pizzastück
Hamburger/Burger/Cheeseburger
Pommes/Chips/Fries/Pommes frites/French fries
Spiegelei/Fried egg/Ei/Egg
Eis/Ice cream/Eiswaffel/Eiscreme/Eistüte/Ice cream cone
Torte/Cake/Kuchen/Geburtstagstorte/Geburtstagskuchen/Birthday cake
Muffin/Muffin/Cupcake
Lutscher/Lollipop/Lolli
Popcorn/Popcorn
Nudeln/Pasta/Spaghetti/Noodles
Suppe/Soup/Suppenteller
Honig/Honey/Honigglas
Kaffeetasse/Coffee cup/Tasse/Cup/Becher/Mug/Kaffee/Coffee
Teekanne/Teapot/Kanne/Pot
Flasche/Bottle
Gabel/Fork
Löffel/Spoon
Messer/Knife
Pfanne/Frying pan/Bratpfanne/Pan
Kochtopf/Saucepan/Topf
Hund/Dog
Katze/Cat
Maus/Mouse
Hase/Rabbit/Kaninchen/Bunny/Hare/Osterhase
Igel/Hedgehog
Fuchs/Fox
Bär/Bear/Teddybär
Elefant/Elephant
Giraffe/Giraffe
Löwe/Lion
Affe/Monkey/Ape/Schimpanse
Krokodil/Crocodile/Alligator
Schlange/Snake
Schildkröte/Turtle/Tortoise
Frosch/Frog/Kröte/Toad
Fisch/Fish
Hai/Shark/Haifisch
Wal/Whale/Walfisch
Delfin/Dolphin
Krake/Octopus/Tintenfisch/Oktopus/Squid
Krabbe/Crab/Krebs
Seestern/Starfish
Pinguin/Penguin
Eule/Owl/Uhu
Ente/Duck/Quietscheente/Badeente/Rubber duck
Schwan/Swan
Huhn/Chicken/Henne/Hen
Hahn/Rooster/Cock/Gockel
Papagei/Parrot
Flamingo/Flamingo
Pfau/Peacock
Schwein/Pig/Sau
Kuh/Cow
Schaf/Sheep/Lamm/Lamb
Pferd/Horse
Zebra/Zebra
Kamel/Camel/Dromedar
Känguru/Kangaroo
Schnecke/Snail/Slug
Schmetterling/Butterfly/Falter
Biene/Bee/Wespe/Wasp/Hummel
Marienkäfer/Ladybird/Ladybug/Käfer/Beetle
Spinne/Spider
Spinnennetz/Spider web/Cobweb/Netz/Web
Ameise/Ant
Raupe/Caterpillar
Fledermaus/Bat
Dinosaurier/Dinosaur/Dino
Drache/Dragon/Drachen
Einhorn/Unicorn
Baum/Tree
Tannenbaum/Christmas tree/Weihnachtsbaum/Tanne/Christbaum/Fir tree
Palme/Palm tree/Palm
Kaktus/Cactus
Blume/Flower/Blüte
Sonnenblume/Sunflower
Rose/Rose
Tulpe/Tulip
Kleeblatt/Clover/Klee/Shamrock
Blatt/Leaf
Berg/Mountain/Berge/Gebirge/Mountains
Vulkan/Volcano
Insel/Island
Wasserfall/Waterfall
Fluss/River/Bach/Stream
Welle/Wave/Wellen/Waves
Sonne/Sun
Mond/Moon/Halbmond/Crescent
Stern/Star
Wolke/Cloud
Regen/Rain/Regenwolke
Regenbogen/Rainbow
Blitz/Lightning/Gewitter/Thunderstorm
Schneemann/Snowman
Schneeflocke/Snowflake
Feuer/Fire/Lagerfeuer/Campfire/Flamme/Flame
Planet/Planet/Saturn
Haus/House
Burg/Castle/Schloss/Ritterburg
Kirche/Church
Leuchtturm/Lighthouse
Windmühle/Windmill/Mühle/Mill
Zelt/Tent
Iglu/Igloo
Brücke/Bridge
Pyramide/Pyramid
Eiffelturm/Eiffel Tower
Hochhaus/Skyscraper/Wolkenkratzer
Baumhaus/Tree house
Vogelhaus/Birdhouse/Vogelhäuschen/Nistkasten/Nesting box
Gartenzaun/Fence/Zaun/Garden fence
Brunnen/Well/Ziehbrunnen/Fountain
Treppe/Stairs/Stufen/Staircase
Tür/Door
Fenster/Window
Leiter/Ladder
Stuhl/Chair
Tisch/Table
Sofa/Sofa/Couch
Bett/Bed
Badewanne/Bathtub/Wanne/Bath
Dusche/Shower
Toilette/Toilet/Klo/WC
Spiegel/Mirror
Lampe/Lamp/Stehlampe
Glühbirne/Light bulb/Bulb
Kerze/Candle
Laterne/Lantern/Straßenlaterne/Street lamp
Taschenlampe/Torch/Flashlight
Uhr/Clock/Wanduhr/Armbanduhr/Watch
Wecker/Alarm clock
Sanduhr/Hourglass
Fernseher/Television/TV/Fernsehen
Telefon/Telephone/Phone/Handy/Mobile phone/Smartphone
Computer/Computer/Laptop/PC
Kamera/Camera/Fotoapparat
Kopfhörer/Headphones
Mikrofon/Microphone/Mikro
Buch/Book
Brief/Letter/Briefumschlag/Envelope/Umschlag
Bleistift/Pencil/Stift/Pen
Pinsel/Paintbrush/Brush
Schere/Scissors
Hammer/Hammer
Säge/Saw
Schraube/Screw
Nagel/Nail
Zange/Pliers/Kneifzange
Axt/Axe/Beil/Hatchet
Schaufel/Shovel/Spaten/Spade
Gießkanne/Watering can
Besen/Broom
Eimer/Bucket/Pail
Schlüssel/Key
Vorhängeschloss/Padlock/Lock/Schloss
Schatzkiste/Treasure chest/Schatztruhe/Truhe/Treasure
Schatzkarte/Treasure map/Landkarte/Karte/Map
Geschenk/Present/Gift
Luftballon/Balloon/Ballon
Regenschirm/Umbrella/Schirm
Brille/Glasses/Sonnenbrille/Sunglasses/Spectacles
Hut/Hat/Zylinder/Top hat
Mütze/Beanie/Woolly hat/Bobble hat/Cap
Krone/Crown
Schuh/Shoe/Turnschuh/Trainer/Sneaker
Stiefel/Boot/Gummistiefel/Wellington boot
Socke/Sock/Strumpf/Stocking
Hose/Trousers/Pants/Jeans
Kleid/Dress
Handschuh/Glove/Handschuhe/Gloves/Fäustling/Mitten
Krawatte/Tie/Schlips/Necktie
Rucksack/Backpack/Schulranzen
Koffer/Suitcase
Ring/Ring/Ehering/Wedding ring
Diamant/Diamond/Edelstein/Gem
Herz/Heart
Auge/Eye
Nase/Nose
Ohr/Ear
Mund/Mouth/Lippen/Lips
Hand/Hand
Fuß/Foot
Zahn/Tooth
Knochen/Bone
Skelett/Skeleton
Gespenst/Ghost/Geist
Hexe/Witch
Pirat/Pirate
Ritter/Knight
König/King
Meerjungfrau/Mermaid
Clown/Clown
Roboter/Robot
Außerirdischer/Alien/Marsmensch
Vampir/Vampire/Dracula
Engel/Angel
Weihnachtsmann/Father Christmas/Santa/Santa Claus/Nikolaus
Vogelscheuche/Scarecrow
Auto/Car
Bus/Bus
Lastwagen/Lorry/LKW/Truck/Laster
Traktor/Tractor/Trecker
Feuerwehrauto/Fire engine/Feuerwehr/Fire truck
Zug/Train/Eisenbahn/Lokomotive/Dampflok/Locomotive/Steam train
Fahrrad/Bicycle/Rad/Bike
Roller/Scooter/Tretroller
Flugzeug/Aeroplane/Flieger/Airplane/Plane
Hubschrauber/Helicopter/Helikopter
Heißluftballon/Hot air balloon
Fallschirm/Parachute
Rakete/Rocket
Ufo/UFO/Untertasse/Flying saucer
Segelboot/Sailing boat/Segelschiff/Boot/Boat/Schiff/Ship/Sailboat
U-Boot/Submarine/Unterseeboot
Anker/Anchor
Schlitten/Sledge/Sled/Sleigh
Ampel/Traffic light/Traffic lights
Fußball/Football/Ball/Soccer ball
Tor/Goal/Fußballtor
Tennisschläger/Tennis racket/Schläger/Racket
Schlittschuh/Ice skate/Schlittschuhe/Ice skates
Angel/Fishing rod/Angelrute
Hängematte/Hammock
Schaukel/Swing
Rutsche/Slide/Rutschbahn
Karussell/Merry-go-round/Carousel
Riesenrad/Ferris wheel/Big wheel
Papierdrachen/Kite/Lenkdrachen/Flugdrachen/Drachen
Würfel/Dice/Die/Cube
Pokal/Trophy/Siegerpokal
Gitarre/Guitar
Klavier/Piano/Flügel
Trommel/Drum/Schlagzeug/Drums
Trompete/Trumpet
Geige/Violin/Violine/Fiddle
Flagge/Flag/Fahne
Zielscheibe/Target/Dartscheibe/Dartboard/Bullseye
Magnet/Magnet
Lupe/Magnifying glass
Fernglas/Binoculars
Kompass/Compass
Zauberstab/Magic wand/Wand
Strand/Beach
Vogelnest/Bird’s nest/Nest
Briefkasten/Letterbox/Mailbox/Postbox
Seifenblasen/Soap bubbles/Seifenblase/Bubbles
Sandburg/Sandcastle
`;

export const WORDS: readonly Word[] = LIST.trim()
  .split('\n')
  .map((line) => {
    const [de = '', en = '', ...also] = line.split('/');
    return { de, en, also };
  });

export const wordIn = (id: number, locale: Locale): string => WORDS[id]?.[locale] ?? '';
