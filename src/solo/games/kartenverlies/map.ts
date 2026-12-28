import { createRandom, pick, seedOf, shuffled } from '../../kit/random';

export const ROWS = 7;
export const COLS = 4;
export type RoomKind = 'fight' | 'elite' | 'event' | 'camp' | 'trader' | 'boss';
export interface Room {
  row: number;
  col: number;
  kind: RoomKind;
  next: number[];
}

const ALONE: readonly RoomKind[] = ['elite', 'camp', 'trader'];

/** Paths never cross, every room can be reached and leads to the boss. */
export function makeMap(seed: number, chapter: number): Room[] {
  for (let attempt = 0; ; attempt++) {
    const random = createRandom(seedOf(seed, 'map', chapter, attempt));
    const steps: number[][] = [];
    const starts = shuffled(random, [0, 1, 2, 3]).slice(0, 3);
    const walkers = [...starts, Math.floor(random() * COLS)];
    for (let row = 0; row < ROWS; row++) steps.push([]);
    const links = new Set<string>();
    for (const from of walkers) {
      let col = from;
      for (let row = 0; row < ROWS; row++) {
        if (!steps[row]!.includes(col)) steps[row]!.push(col);
        if (row === ROWS - 1) break;
        const free = [col - 1, col, col + 1].filter(
          (to) =>
            to >= 0 &&
            to < COLS &&
            !(to > col && links.has(`${row}:${col + 1}:${col}`)) &&
            !(to < col && links.has(`${row}:${col - 1}:${col}`)),
        );
        const to = pick(random, free);
        links.add(`${row}:${col}:${to}`);
        col = to;
      }
    }
    const rooms: Room[] = [];
    const index = new Map<string, number>();
    steps.forEach((cols, row) => {
      for (const col of cols.sort((a, b) => a - b)) {
        index.set(`${row}:${col}`, rooms.length);
        rooms.push({ row, col, kind: 'fight', next: [] });
      }
    });
    const boss = rooms.push({ row: ROWS, col: 1.5, kind: 'boss', next: [] }) - 1;
    for (const link of links) {
      const [row, col, to] = link.split(':').map(Number) as [number, number, number];
      rooms[index.get(`${row}:${col}`)!]!.next.push(index.get(`${row + 1}:${to}`)!);
    }
    for (const room of rooms) {
      if (room.row === ROWS - 1) room.next = [boss];
      room.next.sort((a, b) => a - b);
    }
    rooms.forEach((room, i) => {
      if (room.row === 0 || room.row >= ROWS) return;
      if (room.row === ROWS - 1) return void (room.kind = 'camp');
      const before = rooms.filter((r) => r.next.includes(i)).map((r) => r.kind);
      const weights: [RoomKind, number][] = [
        ['fight', 44],
        ['event', 26],
        ['elite', room.row >= 2 ? 15 : 0],
        ['camp', room.row >= 2 && room.row <= 4 ? 11 : 0],
        ['trader', room.row >= 1 ? 13 : 0],
      ];
      const open = weights.filter(
        ([kind, w]) => w > 0 && !(ALONE.includes(kind) && before.includes(kind)),
      );
      let n = random() * open.reduce((sum, [, w]) => sum + w, 0);
      room.kind = open.find(([, w]) => (n -= w) < 0)?.[0] ?? 'fight';
    });
    const amount = (kind: RoomKind) => rooms.filter((r) => r.kind === kind).length;
    const good =
      amount('trader') >= 1 &&
      amount('trader') <= 3 &&
      amount('elite') >= 2 &&
      amount('elite') <= 5 &&
      amount('event') >= 3 &&
      amount('camp') >= steps[ROWS - 1]!.length + 1 &&
      rooms.every((r) => r.row === ROWS || r.next.length > 0);
    if (good || attempt > 200) return rooms;
  }
}
