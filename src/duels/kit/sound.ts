import { useSyncExternalStore } from 'react';

const KEY = 'duels-sound';

type SoundName = 'place' | 'flip' | 'roll' | 'hit' | 'miss' | 'good' | 'bad' | 'win';

/** Frequency, start and length in seconds, loudness. */
type Note = readonly [number, number, number, number];

const SOUNDS: Record<SoundName, { wave: OscillatorType; notes: readonly Note[] }> = {
  place: { wave: 'sine', notes: [[220, 0, 0.09, 0.5]] },
  flip: { wave: 'triangle', notes: [[520, 0, 0.05, 0.25]] },
  roll: {
    wave: 'square',
    notes: [
      [180, 0, 0.03, 0.12],
      [240, 0.07, 0.03, 0.12],
      [200, 0.15, 0.03, 0.12],
      [260, 0.24, 0.04, 0.12],
    ],
  },
  hit: {
    wave: 'sawtooth',
    notes: [
      [140, 0, 0.18, 0.35],
      [70, 0.04, 0.3, 0.35],
    ],
  },
  miss: { wave: 'sine', notes: [[330, 0, 0.16, 0.25]] },
  good: {
    wave: 'triangle',
    notes: [
      [523, 0, 0.1, 0.35],
      [784, 0.1, 0.16, 0.35],
    ],
  },
  bad: {
    wave: 'triangle',
    notes: [
      [294, 0, 0.12, 0.35],
      [208, 0.12, 0.2, 0.35],
    ],
  },
  win: {
    wave: 'triangle',
    notes: [
      [523, 0, 0.12, 0.35],
      [659, 0.12, 0.12, 0.35],
      [784, 0.24, 0.12, 0.35],
      [1047, 0.36, 0.3, 0.35],
    ],
  },
};

let context: AudioContext | null = null;
let chosen: boolean | null = null;
const listeners = new Set<() => void>();

// Off by default: these games are made for planes and trains.
function isOn(): boolean {
  if (chosen === null) {
    try {
      chosen = localStorage.getItem(KEY) === 'on';
    } catch {
      chosen = false;
    }
  }
  return chosen;
}

export function setSound(on: boolean) {
  chosen = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {}
  listeners.forEach((listener) => listener());
  if (on) playSound('good');
}

export function useSound(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    isOn,
    () => false,
  );
}

/** Does nothing while the sound is off. Call it in handlers and effects. */
export function playSound(name: SoundName) {
  if (!isOn()) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    const { wave, notes } = SOUNDS[name];
    for (const [frequency, start, length, loudness] of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const from = context.currentTime + start;
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(loudness * 0.4, from + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(from);
      oscillator.stop(from + length + 0.02);
    }
  } catch {
    // No sound is never a reason to stop a game.
  }
}
