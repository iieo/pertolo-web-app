import { describe, expect, test } from 'vitest';

import { pick, randomInt, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat, type Seat } from '../../types';
import { CARD_IDS, cardDef, type CardId } from './cards';
import engine, {
  type ClashMove,
  type ClashState,
  energyOf,
  HAND_LIMIT,
  LANES,
  PICKS,
  START_REEF,
  stormOf,
  targetsOf,
  type Unit,
} from './engine';
import { CARD_TEXTS } from './i18n';
import { SPRITES } from './sprites';

function unit(card: CardId, rest: Partial<Unit> = {}): Unit {
  const def = cardDef(card);
  if (def.kind !== 'animal') throw new Error('Not an animal');
  return {
    card,
    attack: def.attack,
    health: def.health,
    maxHealth: def.health,
    resting: false,
    stunned: false,
    ...rest,
  };
}

interface Setup {
  own?: (Unit | null)[];
  enemy?: (Unit | null)[];
  hand?: CardId[];
  otherHand?: CardId[];
  deck?: CardId[];
  otherDeck?: CardId[];
  discard?: CardId[];
  energy?: number;
  reefs?: [number, number];
  round?: number;
}

/** Seat 0 is on turn and also began the game. */
function battle(setup: Setup = {}) {
  const { state } = startGame(engine);
  const lanes = (units: (Unit | null)[] = []) =>
    Array.from({ length: LANES }, (_, i) => units[i] ?? null);
  const [a, b] = setup.reefs ?? [START_REEF, START_REEF];
  return startGame<ClashState, ClashMove, ReturnType<typeof engine.view>>(engine, {
    state: {
      ...state,
      phase: 'battle',
      picks: [
        ['hermit', 'ray', 'whale', 'clam', 'flyer', 'shark'],
        ['hermit', 'ray', 'whale', 'clam', 'flyer', 'shark'],
      ],
      round: setup.round ?? 4,
      turn: 0,
      sides: [
        {
          reef: a,
          energy: setup.energy ?? 8,
          deck: setup.deck ?? ['hermit', 'hermit', 'hermit'],
          discard: setup.discard ?? [],
          hand: setup.hand ?? [],
          lanes: lanes(setup.own),
        },
        {
          reef: b,
          energy: 0,
          deck: setup.otherDeck ?? ['ray', 'ray', 'ray'],
          discard: [],
          hand: setup.otherHand ?? [],
          lanes: lanes(setup.enemy),
        },
      ],
    },
  });
}

const END = { type: 'end' } as const;
const lane = (game: ReturnType<typeof battle>, seat: Seat, i: number) =>
  game.state.sides[seat].lanes[i];

describe('cards', () => {
  test('there are 24 with a text and a picture of their own', () => {
    expect(CARD_IDS).toHaveLength(24);
    for (const id of CARD_IDS) {
      expect(CARD_TEXTS.de[id].text).not.toBe('');
      expect(CARD_TEXTS.en[id].text).not.toBe('');
      expect(SPRITES[id].length).toBeLessThanOrEqual(16);
      expect(SPRITES[id].every((row) => row.length === 16)).toBe(true);
    }
    expect(new Set(CARD_IDS.map((id) => SPRITES[id].join())).size).toBe(24);
  });
});

describe('draft', () => {
  test('both get the same offers and may choose in any order', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0, 1]);
    expect(game.view(0).offer).toEqual(game.view(1).offer);
    for (let i = 0; i < PICKS; i++)
      game.play(1, { type: 'pick', card: game.view(1).offer![i % 3]! });
    expect(game.active()).toEqual([0]);
    expect(game.view(1).offer).toBeNull();
    expect(game.refuse(1, { type: 'pick', card: 'whale' })).toBeTruthy();
    for (let i = 0; i < PICKS; i++) game.play(0, { type: 'pick', card: game.view(0).offer![0]! });
    expect(game.view(0).phase).toBe('battle');
    expect(game.active()).toEqual([0]);
  });

  test('no card is offered twice, and only offered cards can be taken', () => {
    const game = startGame(engine);
    const all = game.state.offers.flat();
    expect(new Set(all).size).toBe(all.length);
    const other = CARD_IDS.find((id) => !game.view(0).offer!.includes(id))!;
    expect(game.refuse(0, { type: 'pick', card: other })).toBe('INVALID_MOVE');
    expect(game.refuse(0, END)).toBe('INVALID_MOVE');
  });

  test.each([0, 1] as const)(
    'starter %i begins with 3 cards plus one, the other has 5',
    (starter) => {
      const game = startGame(engine, { starter });
      for (const seat of [0, 1] as const) {
        while (game.view(seat).offer) {
          game.play(seat, { type: 'pick', card: game.view(seat).offer![0]! });
        }
      }
      expect(game.active()).toEqual([starter]);
      expect(game.view(starter).hand).toHaveLength(4);
      expect(game.view(otherSeat(starter)).hand).toHaveLength(5);
      expect(game.view(starter).sides[starter]).toMatchObject({ energy: 2, reef: 18, deck: 8 });
    },
  );
});

describe('playing cards', () => {
  test('costs pearls and needs a free lane', () => {
    const game = battle({ hand: ['whale', 'hermit'], energy: 6, own: [unit('ray')] });
    expect(game.refuse(0, { type: 'play', index: 0, lane: 0 })).toBe('laneTaken');
    expect(game.refuse(0, { type: 'play', index: 0 })).toBe('laneTaken');
    expect(game.refuse(0, { type: 'play', index: 5, lane: 1 })).toBe('INVALID_MOVE');
    game.play(0, { type: 'play', index: 0, lane: 1 });
    expect(lane(game, 0, 1)).toMatchObject({ card: 'whale', resting: true });
    expect(game.view(0).sides[0].energy).toBe(0);
    expect(game.refuse(0, { type: 'play', index: 0, lane: 2 })).toBe('energy');
  });

  test('is only possible on the own turn', () => {
    const game = battle({ otherHand: ['hermit'] });
    expect(game.refuse(1, { type: 'play', index: 0, lane: 0 })).toBeTruthy();
    expect(game.refuse(1, END)).toBeTruthy();
  });

  test('tricks need their target', () => {
    const game = battle({ hand: ['wave', 'coral', 'bottle'] });
    expect(game.refuse(0, { type: 'play', index: 0, lane: 0 })).toBe('noTarget');
    expect(game.refuse(0, { type: 'play', index: 1, lane: 0 })).toBe('noTarget');
    expect(game.refuse(0, { type: 'play', index: 2, lane: 0 })).toBe('noTarget');
    game.play(0, { type: 'play', index: 2 });
    expect(game.view(0).hand).toEqual(['wave', 'coral', 'hermit', 'hermit']);
  });
});

describe('attack', () => {
  test('hits the animal opposite, otherwise the reef, and nobody hits back', () => {
    const game = battle({
      own: [unit('ray'), unit('swordfish')],
      enemy: [unit('hermit')],
    }).play(0, END);
    expect(lane(game, 1, 0)?.health).toBe(2);
    expect(lane(game, 0, 0)?.health).toBe(5);
    expect(game.state.sides[1].reef).toBe(START_REEF - 4);
  });

  test('new animals rest for one turn, quick ones do not', () => {
    const game = battle({ hand: ['whale', 'shark'], energy: 11 });
    game.play(0, { type: 'play', index: 0, lane: 0 }).play(0, { type: 'play', index: 0, lane: 1 });
    game.play(0, END);
    expect(game.state.sides[1].reef).toBe(START_REEF - 4);
    game.play(1, END).play(0, END);
    expect(game.state.sides[1].reef).toBe(START_REEF - 4 - 9);
  });

  test('leftover damage is lost, except for the swordfish', () => {
    const weak = () => unit('hermit', { health: 1 });
    const game = battle({
      own: [unit('whale'), unit('swordfish')],
      enemy: [weak(), weak()],
    }).play(0, END);
    expect(game.state.sides[1].lanes.slice(0, 2)).toEqual([null, null]);
    expect(game.state.sides[1].reef).toBe(START_REEF - 3);
    expect(game.state.sides[1].discard).toEqual(['hermit', 'hermit']);
  });

  test('the flying fish leaps over animals', () => {
    const game = battle({ own: [unit('flyer')], enemy: [unit('hermit')] }).play(0, END);
    expect(lane(game, 1, 0)?.health).toBe(4);
    expect(game.state.sides[1].reef).toBe(START_REEF - 3);
  });

  test('a shell takes one damage, poison needs at least one', () => {
    const game = battle({
      own: [unit('jelly'), unit('jelly'), unit('otter')],
      enemy: [unit('whale'), unit('turtle'), unit('lobster')],
    }).play(0, END);
    expect(lane(game, 1, 0)).toBeNull();
    expect(lane(game, 1, 1)?.health).toBe(6);
    expect(lane(game, 1, 2)?.health).toBe(2);
  });

  test('the octopus also hits the neighbours, but no empty lanes next to it', () => {
    const game = battle({ own: [null, unit('octopus')], enemy: [unit('ray')] }).play(0, END);
    expect(lane(game, 1, 0)?.health).toBe(3);
    expect(game.state.sides[1].reef).toBe(START_REEF - 2);
  });

  test('the anglerfish grows', () => {
    const game = battle({
      own: [unit('angler')],
      enemy: [unit('hermit', { health: 1 })],
    }).play(0, END);
    expect(lane(game, 0, 0)).toMatchObject({ attack: 4, health: 7, maxHealth: 7 });
  });

  test('the pufferfish strikes when it is defeated', () => {
    const game = battle({
      own: [unit('swordfish')],
      enemy: [unit('puffer')],
    }).play(0, END);
    expect(lane(game, 1, 0)).toBeNull();
    expect(lane(game, 0, 0)?.health).toBe(1);
  });

  test('an octopus that falls to the last strike does not reach the neighbours any more', () => {
    const game = battle({
      own: [null, unit('octopus', { health: 3 })],
      enemy: [unit('ray'), unit('puffer', { health: 1 }), unit('ray')],
    }).play(0, END);
    expect(lane(game, 0, 1)).toBeNull();
    expect(lane(game, 1, 1)).toBeNull();
    expect([lane(game, 1, 0)?.health, lane(game, 1, 2)?.health]).toEqual([5, 5]);
  });

  test('a clam never attacks, not even with coral', () => {
    const game = battle({ own: [unit('clam')], hand: ['coral'] });
    game.play(0, { type: 'play', index: 0, lane: 0 });
    expect(lane(game, 0, 0)).toMatchObject({ attack: 0, health: 9, maxHealth: 9 });
    expect(game.play(0, END).state.sides[1].reef).toBe(START_REEF);
  });

  test('two pufferfish can take each other along', () => {
    const game = battle({
      own: [unit('puffer', { attack: 3 })],
      enemy: [unit('puffer')],
    }).play(0, END);
    expect(lane(game, 0, 0)).toBeNull();
    expect(lane(game, 1, 0)).toBeNull();
  });
});

describe('effects', () => {
  test('arriving: draw, heal, hit and stun', () => {
    const game = battle({
      hand: ['shrimp', 'dolphin', 'moray', 'ray'],
      energy: 11,
      reefs: [10, START_REEF],
      enemy: [null, null, unit('ray'), unit('whale')],
    });
    game.play(0, { type: 'play', index: 0, lane: 0 });
    expect(game.view(0).hand).toEqual(['dolphin', 'moray', 'ray', 'hermit']);
    game.play(0, { type: 'play', index: 0, lane: 1 });
    expect(game.state.sides[0].reef).toBe(13);
    game.play(0, { type: 'play', index: 0, lane: 2 });
    expect(lane(game, 1, 2)?.health).toBe(2);
    game.play(0, { type: 'play', index: 0, lane: 3 });
    expect(lane(game, 1, 3)?.stunned).toBe(true);
    game.play(0, END).play(1, END);
    expect(lane(game, 0, 3)?.health).toBe(5);
    expect(lane(game, 1, 3)?.stunned).toBe(false);
    game.play(0, END).play(1, END);
    expect(lane(game, 0, 3)).toBeNull();
  });

  test('tricks: whirlpool, storm tide, wave and coral', () => {
    const game = battle({
      hand: ['whirl', 'flood', 'wave', 'coral'],
      energy: 13,
      own: [unit('hermit')],
      enemy: [unit('hermit'), unit('turtle'), unit('ray')],
    });
    game.play(0, { type: 'play', index: 0, lane: 0 });
    expect(lane(game, 1, 0)).toBeNull();
    game.play(0, { type: 'play', index: 0 });
    expect(lane(game, 1, 1)?.health).toBe(5);
    expect(lane(game, 1, 2)?.health).toBe(3);
    game.play(0, { type: 'play', index: 0, lane: 1 });
    expect(game.view(1).hand).toEqual(['turtle']);
    game.play(0, { type: 'play', index: 0, lane: 0 });
    expect(lane(game, 0, 0)).toMatchObject({ attack: 2, health: 6, maxHealth: 6 });
    expect(game.state.sides[0].discard).toEqual(['whirl', 'flood', 'wave', 'coral']);
  });

  test('the wave puts the animal on the discard pile when the hand is full', () => {
    const game = battle({
      hand: ['wave'],
      enemy: [unit('whale')],
      otherHand: Array.from({ length: HAND_LIMIT }, () => 'hermit' as const),
    }).play(0, { type: 'play', index: 0, lane: 0 });
    expect(game.view(1).hand).toHaveLength(HAND_LIMIT);
    expect(game.state.sides[1].discard).toEqual(['whale']);
  });

  test('starfish and clam work when the own turn begins', () => {
    const game = battle({
      reefs: [START_REEF, 10],
      enemy: [unit('starfish', { health: 1 }), unit('clam')],
    }).play(0, END);
    expect(lane(game, 1, 0)?.health).toBe(5);
    expect(game.state.sides[1].reef).toBe(12);
  });

  test('a reef never heals above its start', () => {
    const game = battle({ hand: ['dolphin'], reefs: [17, 5] });
    game.play(0, { type: 'play', index: 0, lane: 0 });
    expect(game.state.sides[0].reef).toBe(START_REEF);
  });
});

describe('turns', () => {
  test('pearls grow every round up to eight', () => {
    expect([1, 2, 7, 8, 20].map(energyOf)).toEqual([2, 3, 8, 8, 8]);
    const game = battle({ round: 4 }).play(0, END);
    expect(game.view(1).sides[1].energy).toBe(5);
    game.play(1, END);
    expect(game.view(0)).toMatchObject({ round: 5 });
    expect(game.view(0).sides[0].energy).toBe(6);
  });

  test('one card is drawn, but never more than seven', () => {
    const full = Array.from({ length: HAND_LIMIT }, () => 'ray' as const);
    const game = battle({ otherHand: full }).play(0, END);
    expect(game.view(1).hand).toHaveLength(HAND_LIMIT);
    expect(game.view(1).sides[1].deck).toBe(3);
    game.play(1, END);
    expect(game.view(0).hand).toEqual(['hermit']);
  });

  test('an empty deck is made from the discard pile', () => {
    const game = battle({ hand: ['bottle'], deck: [], discard: ['whale', 'ray', 'flyer'] });
    game.play(0, { type: 'play', index: 0 });
    expect(game.view(0).hand).toHaveLength(2);
    expect(game.view(0).hand).not.toContain('bottle');
    expect(game.view(0).sides[0]).toMatchObject({ deck: 1, discard: 1 });
  });

  test('the storm grows from round 8 on', () => {
    expect([1, 7, 8, 9, 12].map(stormOf)).toEqual([0, 0, 1, 2, 5]);
    const game = battle({ round: 7 }).play(0, END);
    expect(game.state.sides[1].reef).toBe(START_REEF);
    game.play(1, END);
    expect(game.state.sides[0].reef).toBe(START_REEF - 1);
    game.play(0, END).play(1, END);
    expect(game.state.sides.map((side) => side.reef)).toEqual([START_REEF - 3, START_REEF - 1]);
  });

  test('the game ends with the attack or with the storm', () => {
    const attack = battle({ own: [unit('whale')], reefs: [3, 5] }).play(0, END);
    expect(attack.result()).toEqual({ winner: 0, score: [3, 0] });
    expect(attack.active()).toEqual([]);
    const storm = battle({ round: 9, reefs: [9, 2] }).play(0, END);
    expect(storm.result()).toEqual({ winner: 0, score: [9, 0] });
    expect(storm.view(0).otherPicks).toHaveLength(PICKS);
  });
});

test('random games end and never show hidden cards', () => {
  const summary = playRandomGames(engine, {
    games: 60,
    move: ({ view, seat, random }) => {
      if (view.phase === 'draft') {
        return view.offer ? { type: 'pick', card: pick(random, view.offer) } : null;
      }
      if (view.hand.length === 0 || random() < 0.25) return { type: 'end' };
      const index = randomInt(random, view.hand.length);
      const targets = targetsOf(
        view.hand[index]!,
        view.sides[seat].lanes,
        view.sides[otherSeat(seat)].lanes,
      );
      if (targets === null) return { type: 'play', index };
      return targets.length > 0
        ? { type: 'play', index, lane: pick(random, targets) }
        : { type: 'end' };
    },
    scramble: (state, seat, random) => {
      if (state.phase === 'over') return null;
      const other = otherSeat(seat);
      const sides = structuredClone(state.sides);
      const picks = structuredClone(state.picks);
      const hidden = shuffled(random, [...sides[other].hand, ...sides[other].deck]);
      const change = (card: CardId) => (card === 'whale' ? 'shark' : 'whale');
      sides[other].hand = hidden.splice(0, sides[other].hand.length).map(change);
      sides[other].deck = hidden.map(change);
      sides[seat].deck = shuffled(random, sides[seat].deck);
      sides[seat].discard = shuffled(random, sides[seat].discard);
      picks[other] = state.phase === 'draft' ? [] : picks[other].map(change);
      return { ...state, sides, picks };
    },
  });
  expect(summary.results['0']).toBeGreaterThan(10);
  expect(summary.results['1']).toBeGreaterThan(10);
});
