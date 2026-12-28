import { DRINK_TASK_KINDS, DrinkTaskKind, TaskContent } from '@/types/task';

import type { DrinkTask } from './types';

const MAX_ROUNDS = 30;
const MAX_SECONDS = 600;

function trimmed(value: string | undefined) {
  return value?.trim() || null;
}

function positiveInt(value: unknown, max: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.min(Math.round(value), max)
    : null;
}

function taskKind(kind: unknown): DrinkTaskKind {
  return (DRINK_TASK_KINDS as readonly unknown[]).includes(kind) ? (kind as DrinkTaskKind) : 'task';
}

// Fact tasks need answer buttons, which the tap-to-advance screen does not have.
export function toDrinkTask(categoryId: string, content: TaskContent): DrinkTask | null {
  switch (content.type) {
    case 'default': {
      const text = content.content.trim();
      if (!text) return null;
      let kind = taskKind(content.kind);
      const rounds = positiveInt(content.rounds, MAX_ROUNDS);
      const seconds = positiveInt(content.seconds, MAX_SECONDS);
      // Without their parameter these kinds have nothing special to show.
      if ((kind === 'rule' || kind === 'curse') && rounds === null) kind = 'task';
      if (kind === 'timer' && seconds === null) kind = 'task';
      return {
        categoryId,
        content: text,
        contentEn: trimmed(content.contentEn),
        kind,
        rounds,
        seconds,
        endContent: trimmed(content.endContent),
        endContentEn: trimmed(content.endContentEn),
      };
    }
    case 'challenge': {
      const text = content.challenge.trim();
      if (!text) return null;
      return {
        categoryId,
        content: text,
        contentEn: null,
        kind: 'task',
        rounds: null,
        seconds: null,
        endContent: null,
        endContentEn: null,
      };
    }
    case 'fact':
      return null;
  }
}
