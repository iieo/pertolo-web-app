import type { Status, Text } from './data/types';
import { BRIGHT, CRACK, DARK, LIGHT_SHIFT, MAX_MASONRY, WEARY } from './fight';

export type WordId =
  | Status
  | 'light'
  | 'bright'
  | 'dark'
  | 'unrest'
  | 'guard'
  | 'breath'
  | 'gone'
  | 'keep'
  | 'chain';

const percent = (n: number) => Math.round(Math.abs(1 - n) * 100);

/** Name and explanation of everything people can look up. The numbers come from the engine. */
export const WORDS: Record<WordId, { name: Text; text: Text }> = {
  light: {
    name: { de: 'Licht', en: 'Light' },
    text: {
      de: `Deine Laterne, von 0 bis 10. Sie verliert 1 pro Runde. Ab ${BRIGHT} ist es hell, bis ${DARK} ist es dunkel.`,
      en: `Your lantern, from 0 to 10. It loses 1 every turn. From ${BRIGHT} it is bright, up to ${DARK} it is dark.`,
    },
  },
  bright: {
    name: { de: 'Hell', en: 'Bright' },
    text: {
      de: `Ab ${BRIGHT} Licht. Jeder Treffer macht ${LIGHT_SHIFT} Schaden mehr, deine und die der Gegner. Endest du eine Runde im Hellen, steigt die Unruhe.`,
      en: `From ${BRIGHT} light. Every hit deals ${LIGHT_SHIFT} more damage, yours and theirs. If you end a turn in bright light, the unrest grows.`,
    },
  },
  dark: {
    name: { de: 'Dunkel', en: 'Dark' },
    text: {
      de: `Bis ${DARK} Licht. Jeder Treffer macht ${LIGHT_SHIFT} Schaden weniger, deine und die der Gegner.`,
      en: `Up to ${DARK} light. Every hit deals ${LIGHT_SHIFT} less damage, yours and theirs.`,
    },
  },
  unrest: {
    name: { de: 'Unruhe', en: 'Unrest' },
    text: {
      de: `Steigt um 1, wenn du eine Runde im Hellen beendest. Ist die Anzeige voll, kommt eine Lichtmotte. Ist kein Platz frei, bekommen alle Gegner 1 Stärke.`,
      en: `Grows by 1 when you end a turn in bright light. When the count is full, a light moth arrives. If there is no room, all enemies get 1 might.`,
    },
  },
  guard: {
    name: { de: 'Schutz', en: 'Guard' },
    text: {
      de: 'Fängt Schaden ab. Verfällt zu Beginn der nächsten eigenen Runde.',
      en: 'Stops damage. Expires at the start of the owner’s next turn.',
    },
  },
  breath: {
    name: { de: 'Atem', en: 'Breath' },
    text: {
      de: 'Damit bezahlst du Karten. Du bekommst jede Runde 3 neu, mit manchen Fundstücken mehr. Der Rest verfällt.',
      en: 'You pay for cards with it. You get 3 anew every turn, more with some keepsakes. The rest is lost.',
    },
  },
  gone: {
    name: { de: 'Verlöscht', en: 'Burns out' },
    text: {
      de: 'Nach dem Ausspielen ist die Karte bis zum Ende des Kampfs weg.',
      en: 'Once played, the card is gone until the end of the fight.',
    },
  },
  keep: {
    name: { de: 'Bleibt', en: 'Stays' },
    text: {
      de: 'Die Karte bleibt am Rundenende auf deiner Hand.',
      en: 'The card stays in your hand at the end of the turn.',
    },
  },
  chain: {
    name: { de: 'Kette', en: 'Chain' },
    text: {
      de: 'Wirkt nur, wenn du in dieser Runde schon so viele andere Karten gespielt hast.',
      en: 'Only works if you have already played that many other cards this turn.',
    },
  },
  might: {
    name: { de: 'Stärke', en: 'Might' },
    text: {
      de: 'Jeder Treffer macht so viel mehr Schaden.',
      en: 'Every hit deals that much more damage.',
    },
  },
  footing: {
    name: { de: 'Halt', en: 'Footing' },
    text: {
      de: 'Jedes Mal, wenn du Schutz bekommst, so viel mehr.',
      en: 'Every time you gain guard, that much more.',
    },
  },
  masonry: {
    name: { de: 'Mauerwerk', en: 'Masonry' },
    text: {
      de: `Gibt am Ende der eigenen Runde so viel Schutz. Jeder Treffer, der Leben kostet, bricht 1 ab. Höchstens ${MAX_MASONRY}.`,
      en: `Gives that much guard at the end of the owner’s turn. Every hit that costs life breaks off 1. At most ${MAX_MASONRY}.`,
    },
  },
  thorns: {
    name: { de: 'Dornen', en: 'Thorns' },
    text: {
      de: 'Wer zuschlägt, bekommt pro Treffer so viel Schaden zurück.',
      en: 'Whoever hits takes that much damage back per hit.',
    },
  },
  veil: {
    name: { de: 'Schleier', en: 'Veil' },
    text: {
      de: 'Halbiert den nächsten Treffer. Jeder Treffer verbraucht 1.',
      en: 'Halves the next hit. Every hit uses up 1.',
    },
  },
  firm: {
    name: { de: 'Standkraft', en: 'Firmness' },
    text: {
      de: 'Dein Schutz bleibt zu Beginn der nächsten Runde erhalten. Hält so viele Runden.',
      en: 'You keep your guard at the start of the next turn. Lasts that many turns.',
    },
  },
  echo: {
    name: { de: 'Echo', en: 'Echo' },
    text: {
      de: 'Deine nächste Karte wirkt zweimal. Jede Karte verbraucht 1.',
      en: 'Your next card works twice. Every card uses up 1.',
    },
  },
  mend: {
    name: { de: 'Nachwachsen', en: 'Regrowth' },
    text: { de: 'Heilt jede Runde so viel Leben.', en: 'Heals that much life every turn.' },
  },
  rage: {
    name: { de: 'Wut', en: 'Rage' },
    text: {
      de: 'Bekommt jede Runde so viel Stärke dazu.',
      en: 'Gains that much might every turn.',
    },
  },
  burn: {
    name: { de: 'Glut', en: 'Embers' },
    text: {
      de: 'Kostet jede Runde so viel Leben, Schutz hilft nicht. Danach 1 weniger. Bei Gegnern, bevor sie handeln, bei dir am Rundenende.',
      en: 'Costs that much life every turn, guard does not help. Then 1 less. For enemies before they act, for you at the end of the turn.',
    },
  },
  crack: {
    name: { de: 'Riss', en: 'Crack' },
    text: {
      de: `Treffer machen ${percent(CRACK)} Prozent mehr Schaden. Hält so viele Runden.`,
      en: `Hits deal ${percent(CRACK)} percent more damage. Lasts that many turns.`,
    },
  },
  weary: {
    name: { de: 'Müdigkeit', en: 'Fatigue' },
    text: {
      de: `Eigene Treffer machen ${percent(WEARY)} Prozent weniger Schaden. Hält so viele Runden.`,
      en: `The owner’s hits deal ${percent(WEARY)} percent less damage. Lasts that many turns.`,
    },
  },
  brittle: {
    name: { de: 'Sprödheit', en: 'Brittleness' },
    text: {
      de: `Du bekommst ${percent(WEARY)} Prozent weniger Schutz. Hält so viele Runden.`,
      en: `You gain ${percent(WEARY)} percent less guard. Lasts that many turns.`,
    },
  },
  dazzle: {
    name: { de: 'Blendung', en: 'Glare' },
    text: {
      de: 'Der nächste eigene Treffer ist halbiert. Jeder Treffer verbraucht 1.',
      en: 'The owner’s next hit is halved. Every hit uses up 1.',
    },
  },
};
