/** Pins per ball, frame by frame. The last frame may have three balls. */
export type Frames = readonly (readonly number[])[];

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** Is this frame finished? */
export function isDone(frame: readonly number[], isLast: boolean): boolean {
  const [a = 0, b = 0] = frame;
  if (!isLast) return a === 10 || frame.length === 2;
  if (frame.length < 2) return false;
  return a === 10 || a + b === 10 ? frame.length === 3 : true;
}

/** Are all ten pins set up again for the next ball of this frame? */
export function freshPins(frame: readonly number[]): boolean {
  const [a = 0, b = 0, c] = frame;
  if (c !== undefined || frame.length === 0) return frame.length === 0;
  if (frame.length === 1) return a === 10;
  return a === 10 ? b === 10 : a + b === 10;
}

/**
 * Points after every frame, null while balls are missing. A strike counts 10 plus the next two
 * balls, a spare 10 plus the next one. The last frame simply counts its balls.
 */
export function running(frames: Frames, length: number): (number | null)[] {
  const result: (number | null)[] = [];
  let total: number | null = 0;
  for (let i = 0; i < length; i++) {
    const frame = frames[i] ?? [];
    let points: number | null = null;
    if (i === length - 1) {
      if (isDone(frame, true)) points = sum(frame);
    } else if (isDone(frame, false)) {
      const next = frames.slice(i + 1).flat();
      const bonus = frame[0] === 10 ? 2 : sum(frame) === 10 ? 1 : 0;
      if (next.length >= bonus) points = sum(frame) + sum(next.slice(0, bonus));
    }
    total = total === null || points === null ? null : total + points;
    result.push(total);
  }
  return result;
}

/** All pins so far with every bonus that is known. */
export function points(frames: Frames, length: number): number {
  return frames.reduce((total, frame, i) => {
    if (i === length - 1 || !isDone(frame, false)) return total + sum(frame);
    const next = frames.slice(i + 1).flat();
    const bonus = frame[0] === 10 ? 2 : sum(frame) === 10 ? 1 : 0;
    return total + sum(frame) + sum(next.slice(0, bonus));
  }, 0);
}

/** What is written into the small fields: X, /, a dash or the number. */
export function marks(frame: readonly number[]): string[] {
  let left = 10;
  let open = false;
  return frame.map((pins) => {
    if (!open && pins === 10) return 'X';
    if (open && pins === left) {
      left = 10;
      open = false;
      return '/';
    }
    if (open) {
      left = 10;
      open = false;
    } else {
      left = 10 - pins;
      open = true;
    }
    return pins === 0 ? '-' : String(pins);
  });
}
