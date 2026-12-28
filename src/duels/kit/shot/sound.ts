/** Short knocks whose loudness follows the impact. The sounds of the kit have one loudness only. */

export type KnockKind = 'ball' | 'wall' | 'stone' | 'pin' | 'puck' | 'splash' | 'cup' | 'strike';

export interface Knock {
  time: number;
  kind: KnockKind;
  /** 0 to 1. */
  strength: number;
}

const KNOCKS: Record<
  KnockKind,
  { wave: OscillatorType; from: number; to: number; length: number; loud: number }
> = {
  ball: { wave: 'triangle', from: 1900, to: 1500, length: 0.045, loud: 0.5 },
  wall: { wave: 'triangle', from: 210, to: 120, length: 0.09, loud: 0.5 },
  stone: { wave: 'triangle', from: 620, to: 430, length: 0.13, loud: 0.55 },
  pin: { wave: 'square', from: 980, to: 620, length: 0.06, loud: 0.22 },
  puck: { wave: 'square', from: 760, to: 520, length: 0.045, loud: 0.2 },
  splash: { wave: 'sine', from: 520, to: 110, length: 0.42, loud: 0.45 },
  cup: { wave: 'sine', from: 330, to: 640, length: 0.18, loud: 0.5 },
  strike: { wave: 'triangle', from: 300, to: 170, length: 0.07, loud: 0.5 },
};

let context: AudioContext | null = null;

/** `on` comes from `useSound` of the kit. */
export function knock(on: boolean, kind: KnockKind, strength: number) {
  if (!on || strength <= 0.02) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    const { wave, from, to, length, loud } = KNOCKS[kind];
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(Math.min(1, 0.15 + strength * 0.85) * loud * 0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  } catch {
    // No sound is never a reason to stop a game.
  }
}
