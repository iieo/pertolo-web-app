import { describe as suite, expect, it } from 'vitest';

import { applyMove } from '../../core';
import { seededRandom } from '../../kit/random';
import { containsValue, playRandomGames } from '../../testing';
import { type Locale, otherSeat, type Seat } from '../../types';
import { describe } from './describe';
import engine, { HINTS, type RoomState, type RoomView } from './engine';
import { answersOf, type Exhibit, SEGMENTS } from './exhibits';
import { ROOM_IDS, type RoomId, ROOMS } from './rooms';
import { gearHolds, dayOf, ACROSTICS } from './rooms/workshop';
import { valvesOpen } from './rooms/lighthouse';
import { caseHolds, fits, RHYMES, wagonHolds } from './rooms/train';
import { arrangements } from './rooms/unique';
import { stories } from './stories';
import { words } from './words';

type Seen = <T extends Exhibit['type']>(id: string, type: T) => Extract<Exhibit, { type: T }>;

const only = <T>(list: T[]): T => {
  expect(list).toHaveLength(1);
  return list[0]!;
};

const wagonClues = (see: Seen) => [
  ...see('shunting', 'statements').items,
  ...see('wagons', 'statements').items,
];

/**
 * How two people solve each puzzle. `see` throws when a thing is not visible to anybody yet, so a
 * solution can only use clues that are really there.
 */
const SOLUTIONS: Record<
  RoomId,
  Record<string, (see: Seen, seals: Map<string, number>) => string[]>
> = {
  lighthouse: {
    chest: (see) => {
      const glass = see('window', 'counts').items;
      return see('chest', 'objects').items.map((o) =>
        String(glass.filter((other) => other === o).length),
      );
    },
    shutter: (see) => {
      const book = see('flagbook', 'flagColors').rows;
      return [...see('shutter', 'flags').items]
        .sort((x, y) => x.n - y.n)
        .map(({ flag }) => book.find((row) => row.flag === flag)!.color);
    },
    course: (see) => {
      const { size, cells, start } = see('chart', 'chart');
      const step = { up: -size, down: size, left: -1, right: 1 };
      let at = start;
      return see('telescope', 'legs').legs.map((leg) => {
        for (const { way, n } of leg) at += step[way] * n;
        return cells[at]!;
      });
    },
    shelf: (see) => see('poem', 'riddles').items,
    valves: (see) =>
      valvesOpen(see('valves', 'valves').items, see('valveRules', 'valveRules').rules).map(
        (open) => (open ? 'on' : 'off'),
      ),
    drive: (see) => {
      const value = (color: string) =>
        see('gauges', 'gauges').items.find((g) => g.color === color)!.value;
      return see('drive', 'formulas').items.map(({ a, op, b }) =>
        String(op === 'plus' ? value(a) + value(b) : value(a) - value(b)),
      );
    },
    lamp: (see) => {
      const letters = see('alphabet', 'alphabet').rows;
      const name = see('ship', 'blinks')
        .patterns.map((p) => letters.find((row) => row.pattern === p)!.letter)
        .join('');
      return only(see('ships', 'ships').rows.filter((row) => row.name === name)).colors;
    },
  },
  workshop: {
    register: (see) => {
      const { card, items } = see('slips', 'slips');
      const shown = see('clocks', 'clocks').items.find((c) => c.object === card)!;
      const { fast } = items.find((slip) => slip.object === card)!;
      const right = (shown.hour * 60 + shown.minute - fast + 1440) % 720;
      const hour = Math.floor(right / 60) || 12;
      return [...`${String(hour).padStart(2, '0')}${String(right % 60).padStart(2, '0')}`];
    },
    gears: (see) => {
      const clues = see('gearPlan', 'statements').items;
      return only(
        arrangements(see('gears', 'gears').items, 4).filter((four) =>
          clues.every((clue) => gearHolds(clue, four)),
        ),
      ).map((gear) => gear.id);
    },
    bells: (see) => {
      const small = [...see('bells', 'bells').items].sort((x, y) => x.size - y.size);
      return see('roll', 'roll').notes.map((row) => small[row]!.object);
    },
    cabinet: (see) => see('letters', 'acrostics').items,
    desk: (see) => {
      const calendar = see('calendar', 'calendar');
      return see('desk', 'dates').items.flatMap((date) => {
        const day = dayOf(date, calendar);
        expect(day).toBeGreaterThan(0);
        expect(day).toBeLessThanOrEqual(calendar.days);
        return [...String(day).padStart(2, '0')];
      });
    },
    panel: (see) => {
      const { on } = see('mirror', 'lights');
      return [2, 1, 0, 5, 4, 3, 8, 7, 6].map((i) => (on[i] ? 'on' : 'off'));
    },
    tower: (see, seals) => see('tower', 'places').items.map((id) => String(seals.get(id))),
  },
  train: {
    ticket: (see) => {
      const trip = see('ticket', 'trip');
      return [...only(see('timetable', 'timetable').rows.filter((row) => fits(row, trip))).no];
    },
    cases: (see) =>
      see('passengers', 'passengers').items.map(
        (clues) =>
          only(
            see('cases', 'cases').items.filter((item) =>
              clues.every((clue) => caseHolds(clue, item)),
            ),
          ).id,
      ),
    points: (see) => {
      const map = see('routeMap', 'turns').rows;
      const swap = { left: 'right', right: 'left', straight: 'straight' };
      return see('points', 'objects').items.map(
        (o) => swap[map.find((row) => row.object === o)!.turn],
      );
    },
    buttons: (see) => see('telegram', 'rhymes').items,
    display: (see) => {
      const other = see('glass', 'segments').digits;
      return see('display', 'segments').digits.map((half, i) => {
        const all = [...half, ...other[i]!].sort().join('');
        return String(
          only(
            SEGMENTS.filter((s) => [...s].sort().join('') === all).map((s) => SEGMENTS.indexOf(s)),
          ),
        );
      });
    },
    wagons: (see) => {
      const clues = wagonClues(see);
      return only(
        arrangements(['red', 'blue', 'yellow', 'green', 'white', 'violet'] as const, 6).filter(
          (order) => clues.every((clue) => wagonHolds(clue, order)),
        ),
      );
    },
    brake: (see) => {
      const numbers = see('numbers', 'numbers').items;
      const order = arrangements(
        ['red', 'blue', 'yellow', 'green', 'white', 'violet'] as const,
        6,
      ).filter((o) => wagonClues(see).every((c) => wagonHolds(c, o)))[0]!;
      const { lit } = see('windows', 'windows');
      return order
        .filter((_, i) => lit[i])
        .map((color) => String(numbers.find((n) => n.color === color)!.digit));
    },
  },
};

function look(state: RoomState): {
  views: [RoomView, RoomView];
  see: Seen;
  seals: Map<string, number>;
} {
  const views: [RoomView, RoomView] = [engine.view(state, 0), engine.view(state, 1)];
  const things = views.flatMap((view) => view.things);
  const seals = new Map(
    things.flatMap((t) => (t.lock?.seal ? [[t.lock.puzzle, t.lock.seal] as const] : [])),
  );
  const see = ((id: string, type: string) => {
    const exhibit = things.find((thing) => thing.id === id)?.exhibit;
    if (exhibit?.type !== type) throw new Error(`Nobody can see ${id} yet`);
    return exhibit;
  }) as Seen;
  return { views, see, seals };
}

suite.each(ROOM_IDS)('room %s', (room) => {
  const { puzzles, things } = ROOMS[room];

  it('can be solved from the clues both people see, in every game', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const ctx = { random: seededRandom(seed), now: 0 };
      let state = engine.setup({ room }, (seed % 2) as Seat, ctx);
      for (const puzzle of puzzles) {
        const { views, see, seals } = look(state);
        const answer = SOLUTIONS[room][puzzle.id]!(see, seals);
        const seat = views.findIndex((v) =>
          v.things.some((t) => t.lock?.puzzle === puzzle.id),
        ) as Seat;
        const result = applyMove(
          engine,
          state,
          seat,
          { type: 'try', puzzle: puzzle.id, answer },
          ctx,
        );
        if (!result.ok) throw new Error(`${puzzle.id}: ${result.error}`);
        state = result.state as RoomState;
        expect(state.last).toMatchObject({ puzzle: puzzle.id, outcome: 'solved' });
      }
      expect(engine.result(state)).toEqual({ team: 'won' });
    }
  });

  it('needs both people for every puzzle, and trying does not help', () => {
    for (const puzzle of puzzles) expect(answersOf(puzzle.lock)).toBeGreaterThanOrEqual(360);
    expect(puzzles.length).toBeGreaterThanOrEqual(6);
    // Whatever one person sees, the clue of the other one is needed: no side solves alone.
    for (let seed = 1; seed <= 20; seed++) {
      const ctx = { random: seededRandom(seed), now: 0 };
      let state = engine.setup({ room }, 0, ctx);
      for (const puzzle of puzzles) {
        for (const seat of [0, 1] as const) {
          const mine = engine.view(state, seat).things;
          const see = ((id: string) => {
            const exhibit = mine.find((t) => t.id === id)?.exhibit;
            if (!exhibit) throw new Error('hidden');
            return exhibit;
          }) as Seen;
          const seals = new Map(
            mine.flatMap((t) => (t.lock?.seal ? [[t.lock.puzzle, t.lock.seal] as const] : [])),
          );
          let alone: string[] | null = null;
          try {
            alone = SOLUTIONS[room][puzzle.id]!(see, seals);
          } catch {
            // As it should be.
          }
          const hasLock = mine.some((t) => t.lock?.puzzle === puzzle.id);
          if (alone && hasLock) expect(alone).not.toEqual(state.built.answers[puzzle.id]);
        }
        state = { ...state, solved: [...state.solved, puzzle.id] };
      }
    }
  });

  it('keeps the other side and all answers out of the view', () => {
    const random = seededRandom(4);
    const state = engine.setup({ room }, 0, { random, now: 0 });
    for (let n = 0; n <= puzzles.length - 1; n++) {
      const now = { ...state, solved: puzzles.slice(0, n).map((p) => p.id) };
      const other = ROOMS[room].build(seededRandom(99));
      for (const seat of [0, 1] as const) {
        const side = seat === now.a ? 'a' : 'b';
        const view = engine.view(now, seat);
        expect(JSON.stringify(view)).not.toContain('built');
        for (const thing of view.things) {
          expect(things.find((t) => t.id === thing.id)!.side).toBe(side);
        }
        // Other content on the far side and in what is still locked changes nothing here.
        const visible = new Set(view.things.map((t) => t.id));
        const exhibits = { ...other.exhibits };
        for (const id of visible) {
          if (now.built.exhibits[id]) exhibits[id] = now.built.exhibits[id];
        }
        const answers = { ...other.answers };
        const seals = { ...other.seals };
        for (const id of now.solved) {
          answers[id] = now.built.answers[id]!;
          if (now.built.seals) seals[id] = now.built.seals[id]!;
        }
        expect(engine.view({ ...now, built: { answers, exhibits, seals } }, seat)).toEqual(view);
      }
    }
  });

  it('has names, texts and hints for everything in both languages', () => {
    const built = ROOMS[room].build(seededRandom(1));
    for (const locale of ['de', 'en'] as Locale[]) {
      const story = stories[locale][room];
      expect(Object.keys(story.things).sort()).toEqual(things.map((t) => t.id).sort());
      expect(Object.keys(story.puzzles).sort()).toEqual(puzzles.map((p) => p.id).sort());
      for (const exhibit of Object.values(built.exhibits)) {
        const lines = describe(exhibit, words[locale], (id) => story.things[id]!.name);
        expect(lines.length).toBeGreaterThan(0);
        expect(lines.join(' ')).not.toMatch(/undefined|\[object| [–—-] /);
      }
      expect(JSON.stringify(story)).not.toMatch(/[–—]| - /);
    }
  });

  it('survives random play', () => {
    const summary = playRandomGames(engine, {
      games: 6,
      options: [{ room }],
      move: ({ state, seat, random }) => {
        const open = puzzles.filter((p) => !state.solved.includes(p.id));
        const next = open[0]!;
        if (random() < 0.1) return { type: 'hint', puzzle: next.id };
        const thing = things.find((t) => t.lock === next.id)!;
        if ((seat === state.a ? 'a' : 'b') !== thing.side) return null;
        return { type: 'try', puzzle: next.id, answer: state.built.answers[next.id]! };
      },
    });
    expect(Object.keys(summary.results)).toEqual(['won']);
  });
});

suite('fluchtraum', () => {
  const ctx = { random: seededRandom(8), now: 0 };
  const start = () => engine.setup({ room: 'lighthouse' }, 0, ctx);

  it('jams the lock after a wrong answer, longer every time', () => {
    const right = start();
    const wrong = right.built.answers.chest!.map((d) => String((Number(d) + 1) % 10));
    const move = { type: 'try', puzzle: 'chest', answer: wrong } as const;
    const first = applyMove(engine, right, 1, move, ctx);
    if (!first.ok) throw new Error(first.error);
    expect(applyMove(engine, first.state, 1, move, { ...ctx, now: 4_999 })).toEqual({
      ok: false,
      error: 'JAMMED',
    });
    const second = applyMove(engine, first.state, 1, move, { ...ctx, now: 5_000 });
    if (!second.ok) throw new Error(second.error);
    expect((second.state as RoomState).jams.chest).toEqual({ fails: 2, until: 15_000 });
  });

  it('gives hints in steps, the answer only with the last one', () => {
    let state = start();
    for (let n = 1; n <= HINTS; n++) {
      const result = applyMove(engine, state, 0, { type: 'hint', puzzle: 'chest' }, ctx);
      if (!result.ok) throw new Error(result.error);
      state = result.state as RoomState;
      const { answer } = engine.view(state, 0).hints[0]!;
      expect(answer).toEqual(n === HINTS ? state.built.answers.chest : null);
    }
    expect(applyMove(engine, state, 0, { type: 'hint', puzzle: 'chest' }, ctx).ok).toBe(false);
    expect(applyMove(engine, state, 0, { type: 'hint', puzzle: 'lamp' }, ctx).ok).toBe(false);
  });

  it('only lets the person in front of a lock open it', () => {
    const state = start();
    const move = { type: 'try', puzzle: 'chest', answer: state.built.answers.chest! } as const;
    expect(applyMove(engine, state, otherSeat(1), move, ctx).ok).toBe(false);
    expect(applyMove(engine, state, 1, move, ctx).ok).toBe(true);
    const bad = { ...move, answer: ['1', '2', '3', 'x'] };
    expect(applyMove(engine, state, 1, bad, ctx).ok).toBe(false);
  });

  it('spells the pictures with the first letters, in both languages', () => {
    for (const locale of ['de', 'en'] as const) {
      for (const object of ACROSTICS) {
        const sentence = words[locale].acrostics[object]!;
        const letters = sentence.split(/\s+/).map((word) => word[0]!.toUpperCase());
        expect(letters.join('')).toBe(words[locale].objects[object].toUpperCase());
      }
      for (const object of RHYMES) expect(words[locale].rhymes[object]).toBeTruthy();
      const rhymes = Object.values(words[locale].rhymes);
      expect(new Set(rhymes).size).toBe(rhymes.length);
      expect(containsValue(rhymes, words[locale].objects.fish.toUpperCase())).toBe(false);
    }
  });
});

suite('fair clues', () => {
  it('has no two clocks alike and none that shows the solution', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { exhibits, answers } = ROOMS.workshop.build(seededRandom(seed));
      const { items } = exhibits.clocks as Extract<Exhibit, { type: 'clocks' }>;
      const shown = items.map(({ hour, minute }) =>
        [hour, minute].map((n) => String(n).padStart(2, '0')).join(''),
      );
      expect(new Set([...shown, answers.register!.join('')]).size).toBe(6);
    }
  });

  it('needs all four gauges', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { exhibits } = ROOMS.lighthouse.build(seededRandom(seed));
      const { items } = exhibits.drive as Extract<Exhibit, { type: 'formulas' }>;
      expect(new Set(items.flatMap(({ a, b }) => [a, b])).size).toBe(4);
    }
  });
});
