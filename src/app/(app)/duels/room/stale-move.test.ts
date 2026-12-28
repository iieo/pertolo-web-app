import { describe, expect, test } from 'vitest';

import { applyMove } from '@/duels/core';
import mauMau from '@/duels/games/mau-mau/engine';
import { startGame } from '@/duels/testing';

import { cameTooLate } from './stale-move';

describe('a refused move', () => {
  test('that came too late is no error', () => {
    for (const error of ['NOT_YOUR_TURN', 'INVALID_MOVE', 'GAME_OVER']) {
      expect(cameTooLate(4, 5, error)).toBe(true);
    }
  });

  test('stays an error with the current version', () => {
    for (const error of ['NOT_YOUR_TURN', 'INVALID_MOVE', 'wrongLetters']) {
      expect(cameTooLate(5, 5, error)).toBe(false);
    }
  });

  test('keeps what the game itself has to say', () => {
    expect(cameTooLate(4, 5, 'wrongLetters')).toBe(false);
  });

  test('both tap on the next round in Mau-Mau', () => {
    const { state } = startGame(mauMau);
    const ctx = { random: Math.random, now: 0 };
    const over = { ...state, phase: 'roundOver' as const, roundWinner: 0 as const };
    const first = applyMove(mauMau, over, 0, { type: 'next' }, ctx);
    if (!first.ok) throw new Error(first.error);
    for (const seat of [0, 1] as const) {
      const second = applyMove(mauMau, first.state, seat, { type: 'next' }, ctx);
      expect(!second.ok && cameTooLate(1, 2, second.error)).toBe(true);
    }
  });
});
