import type { Config, Dir, Level, Shine } from './engine';
import type { GameTexts } from './i18n';

/** What a raft carries, in words. */
export function cargoOf(level: Level, piece: number, t: GameTexts): string {
  const tile = level.cargo.get(piece);
  if (tile?.kind === 'glass') return t.cargo.glass[tile.color];
  return tile?.kind === 'mirror' ? t.cargo.mirror(tile.half, t.dirs[tile.lean === 1 ? 3 : 1]) : '';
}

/** The board in words for screen readers: what stands where and how the light runs. */
export function describe(
  level: Level,
  config: Config,
  light: Shine,
  t: GameTexts,
  nameOf: (at: number) => string,
  dirName: (dir: Dir) => string,
  flip: boolean,
): string[] {
  const c = t.chart;
  const [cols, rows] = flip ? [level.h, level.w] : [level.w, level.h];
  const lines = [c.size(String.fromCharCode(64 + cols), rows)];
  const rocks: string[] = [];
  level.tiles.forEach((tile, at) => {
    const name = nameOf(at);
    if (tile?.kind === 'ship') lines.push(c.ship(name, t.colors[tile.wants], light.lit.has(at)));
    else if (tile?.kind === 'whale') lines.push(c.whale(name, light.awake.has(at)));
    else if (tile?.kind === 'glass') lines.push(c.glass(name, t.glass[tile.color]));
    else if (tile?.kind === 'rock') rocks.push(name);
    else if (tile?.kind === 'mirror' && tile.piece < 0) {
      lines.push(c.fixed(name, tile.half, t.dirs[tile.lean === 1 ? 3 : 1]));
    }
  });
  level.pieces.forEach(({ kind, docks }, i) => {
    if (kind !== 'raft') return;
    const free = docks.filter((_, dock) => dock !== config[i]).map(nameOf);
    lines.push(c.raft(nameOf(docks[config[i]!]!), cargoOf(level, i, t), free.join(', ')));
  });
  if (rocks.length > 0) lines.push(c.rocks(rocks.join(', ')));

  const path = new Set<string>();
  for (const ray of light.rays) {
    if (ray.from === null) path.add(c.lamp(nameOf(ray.at), dirName(ray.to!)));
    else if (ray.to === null) path.add(c.end(nameOf(ray.at)));
    else if (ray.to !== ray.from) path.add(c.bend(nameOf(ray.at), dirName(ray.to)));
  }
  lines.push(`${c.path}: ${[...path].join(' ')}`);
  return lines;
}
