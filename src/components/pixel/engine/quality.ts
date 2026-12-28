/** Watches the time between frames and says when the picture should get smaller. */
export class Quality {
  /** Share of the full inner resolution. */
  static readonly STEPS = [1, 0.8, 0.64, 0.5] as const;
  level: number;
  /** Weak devices run steadily at 30 instead of jumping between 35 and 55. */
  half = false;
  private sum = 0;
  private count = 0;
  private skip = 30;

  constructor(level = 0) {
    this.level = Math.min(level, Quality.STEPS.length - 1);
  }

  get scale(): number {
    return Quality.STEPS[this.level as 0];
  }

  /** Forget the running measurement, for example after a pause or while something is built. */
  rest(frames = 20): void {
    this.sum = this.count = 0;
    this.skip = frames;
  }

  /** Milliseconds since the last drawn frame. True when the size has to change. */
  measure(ms: number): boolean {
    if (this.half || ms > 400) return false;
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    this.sum += ms;
    if (++this.count < 45) return false;
    const mean = this.sum / this.count;
    this.sum = this.count = 0;
    if (mean < 21) return false;
    if (this.level < Quality.STEPS.length - 1) {
      this.level++;
      this.skip = 12;
      return true;
    }
    if (mean > 24) this.half = true;
    return false;
  }
}
