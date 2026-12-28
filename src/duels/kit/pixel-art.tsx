/** Small drawings made of whole pixels. Shared by the word games. */

export interface PixelArt {
  width: number;
  height: number;
  /** One path per colour. */
  paths: readonly (readonly [string, string])[];
}

export type Palette = Readonly<Record<string, string>>;

export class PixelGrid {
  readonly cells: (string | null)[];

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.cells = new Array<string | null>(width * height).fill(null);
  }

  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.cells[y * this.width + x] ?? null;
  }

  set(x: number, y: number, color: string | null) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.cells[y * this.width + x] = color;
  }

  rect(x: number, y: number, width: number, height: number, color: string | null) {
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) this.set(col, row, color);
    }
  }

  /** Filled ellipse inside the given box. */
  oval(x: number, y: number, width: number, height: number, color: string) {
    const rx = width / 2;
    const ry = height / 2;
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const dx = (col + 0.5 - rx) / rx;
        const dy = (row + 0.5 - ry) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x + col, y + row, color);
      }
    }
  }

  /** Characters that are missing in the palette stay transparent. */
  sprite(rows: readonly string[], palette: Palette, x = 0, y = 0) {
    rows.forEach((row, dy) =>
      [...row].forEach((char, dx) => {
        const color = palette[char];
        if (color) this.set(x + dx, y + dy, color);
      }),
    );
  }

  /** Draws a line around everything that is there, on the free pixels next to it. */
  outline(color: string) {
    const free: [number, number][] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
          free.push([x, y]);
        }
      }
    }
    free.forEach(([x, y]) => this.set(x, y, color));
  }

  toArt(): PixelArt {
    const paths = new Map<string, string>();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; ) {
        const color = this.get(x, y);
        let end = x + 1;
        while (end < this.width && this.get(end, y) === color) end++;
        if (color) {
          paths.set(color, `${paths.get(color) ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`);
        }
        x = end;
      }
    }
    return { width: this.width, height: this.height, paths: [...paths] };
  }
}

export function PixelPaths({ art }: { art: PixelArt }) {
  return art.paths.map(([color, d]) => <path key={color} d={d} fill={color} />);
}

/** Decorative: whatever it shows must also be said in text next to it. */
export function PixelImage({ art, className }: { art: PixelArt; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${art.width} ${art.height}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <PixelPaths art={art} />
    </svg>
  );
}
