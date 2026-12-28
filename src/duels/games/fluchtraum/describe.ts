import type { Exhibit } from './exhibits';
import type { Words } from './words';

export const time = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

export const blinks = (pattern: string, w: Words) =>
  [...pattern].map((sign) => (sign === 's' ? w.short : w.long)).join(' ');

/**
 * Everything a thing shows, in words. Read out by screen readers next to the picture, and used to
 * test that the rooms can be solved by what people really see.
 */
export function describe(
  exhibit: Exhibit,
  w: Words,
  /** Names of the things in this room, by id. */
  thingName: (id: string) => string,
): string[] {
  switch (exhibit.type) {
    case 'counts': {
      const kinds = [...new Set(exhibit.items)].sort();
      return kinds.map(
        (kind) => `${exhibit.items.filter((o) => o === kind).length} ${w.many[kind]}`,
      );
    }
    case 'objects':
      return exhibit.items.map((object, i) => `${i + 1}. ${w.objects[object]}`);
    case 'flags':
      return exhibit.items.map(({ flag, n }) => `${n}: ${w.flags[flag]}`);
    case 'flagColors':
      return exhibit.rows.map(({ flag, color }) => `${w.flags[flag]}: ${w.colors[color]}`);
    case 'chart':
      return Array.from({ length: exhibit.size }, (_, row) => {
        const cells = exhibit.cells
          .slice(row * exhibit.size, (row + 1) * exhibit.size)
          .map((cell, col) =>
            row * exhibit.size + col === exhibit.start ? w.start : cell ? w.objects[cell] : w.empty,
          );
        return `${w.row(row + 1)}: ${cells.join(', ')}`;
      });
    case 'legs':
      return exhibit.legs.map(
        (leg, i) => `${i + 1}. ${leg.map(({ way, n }) => w.leg(way, n)).join(', ')}`,
      );
    case 'riddles':
      return exhibit.items.map((object, i) => `${i + 1}. ${w.riddles[object]}`);
    case 'acrostics':
      return exhibit.items.map((object, i) => `${i + 1}. ${w.acrostics[object]}`);
    case 'rhymes':
      return exhibit.items.map((object, i) => `${i + 1}. ${w.rhymes[object]}`);
    case 'valves':
      return exhibit.items.map(({ color, shape }, i) =>
        w.valve(i + 1, w.colors[color], w.shapes[shape]),
      );
    case 'valveRules':
      return exhibit.rules.map((rule, i) => `${i + 1}. ${w.valveRule(rule)}`);
    case 'gauges':
      return exhibit.items.map(({ color, value }) => `${w.colors[color]}: ${value}`);
    case 'formulas':
      return exhibit.items.map(
        ({ a, op, b }, i) => `${i + 1}. ${w.colors[a]} ${op === 'plus' ? '+' : '−'} ${w.colors[b]}`,
      );
    case 'blinks':
      return exhibit.patterns.map((pattern, i) => `${i + 1}. ${blinks(pattern, w)}`);
    case 'alphabet':
      return exhibit.rows.map(({ letter, pattern }) => `${letter}: ${blinks(pattern, w)}`);
    case 'ships':
      return exhibit.rows.map(
        ({ name, colors }) => `${name}: ${colors.map((color) => w.colors[color]).join(', ')}`,
      );
    case 'clocks':
      return exhibit.items.map(({ object, hour, minute }) =>
        w.clock(w.objects[object], time(hour * 60 + minute)),
      );
    case 'slips':
      return [
        w.card(w.objects[exhibit.card]),
        ...exhibit.items.map(({ object, fast }) => w.slip(w.objects[object], fast)),
      ];
    case 'gears':
      return exhibit.items.map(({ id, teeth }) => w.gear(id, teeth));
    case 'statements':
      return exhibit.items.map((statement) => w.statement(statement));
    case 'roll':
      return exhibit.notes.map((row, i) => w.note(i + 1, row + 1, exhibit.rows));
    case 'bells':
      return exhibit.items.map(({ object, size }) =>
        w.bell(w.objects[object], size, exhibit.items.length),
      );
    case 'calendar':
      return [
        w.month(exhibit.days, w.weekdays[exhibit.first]!),
        `${w.full}: ${exhibit.full}.`,
        `${w.fresh}: ${exhibit.fresh}.`,
      ];
    case 'dates':
      return exhibit.items.map((date, i) => `${w.day(i + 1)}: ${w.date(date)}`);
    case 'lights':
      return exhibit.on.map((on, i) => w.lamp(Math.floor(i / 3) + 1, (i % 3) + 1, on));
    case 'places':
      return exhibit.items.map((id, i) => `${i + 1}. ${thingName(id)}`);
    case 'timetable':
      return exhibit.rows.map(
        (row) =>
          `${w.no} ${row.no}: ${w.from} ${w.objects[row.from]}, ${w.to} ${w.objects[row.to]}, ${w.leaves} ${time(row.leaves)}, ${w.arrives} ${time(row.arrives)}`,
      );
    case 'trip':
      return [
        `${w.from}: ${w.objects[exhibit.from]}`,
        `${w.to}: ${w.objects[exhibit.to]}`,
        `${w.trip.after}: ${time(exhibit.after)}`,
        `${w.trip.before}: ${time(exhibit.before)}`,
      ];
    case 'cases':
      return exhibit.items.map(({ id, color, sticker, belts }) =>
        w.suitcase(id, w.colors[color], w.objects[sticker], belts),
      );
    case 'passengers':
      return exhibit.items.map(
        (clues, i) => `${w.passenger(i + 1)}${w.list(clues.map((clue) => w.caseClue(clue)))}.`,
      );
    case 'turns':
      return exhibit.rows.map(({ object, turn }) => `${w.objects[object]}: ${w.turns[turn]}`);
    case 'segments':
      return exhibit.digits.map((digit, i) =>
        w.segments(i + 1, [...digit].map((segment) => w.segment[segment]).join(', ')),
      );
    case 'numbers':
      return exhibit.items.map(({ color, digit }) => `${w.colors[color]}: ${digit}`);
    case 'windows':
      return exhibit.lit.map((lit, i) => w.window(i + 1, lit));
  }
}
