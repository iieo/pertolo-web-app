'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { GameState, Category } from './types';

type GameContextType = {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  categories: Category[];
  error: string | null;
  setError: (error: string | null) => void;
  setPlayerCount: (count: number) => void;
  startGame: () => void;
  nextPlayer: () => void;
  finishGame: () => void;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

type GameProviderProps = {
  children: ReactNode;
  categories: Category[];
};

function pickRandom<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}

export const GameProvider = ({ children, categories }: GameProviderProps) => {
  const [gameState, setGameState] = useState<GameState>({
    phase: 'setup',
    players: ['Player 1', 'Player 2', 'Player 3'],
    imposters: new Set(),
    selectedCategoryId: null,
    imposterCount: 1,
    currentPlayerIndex: 0,
    selectedWord: null,
    showCategoryToImposter: false,
  });

  const [error, setError] = useState<string | null>(null);

  const setPlayerCount = (count: number) => {
    if (count < 3) return;

    // Create array of "Player 1", "Player 2", etc.
    const newPlayers = Array.from({ length: count }, (_, i) => `Player ${i + 1}`);

    setGameState((prev) => ({
      ...prev,
      players: newPlayers,
      // Reset imposters count if it exceeds new player count
      imposterCount:
        prev.imposterCount >= count ? Math.max(1, Math.floor(count / 2) - 1) : prev.imposterCount,
    }));
  };

  const startGame = () => {
    if (gameState.players.length < 3) {
      setError('Need at least 3 players');
      return;
    }

    if (gameState.imposterCount >= gameState.players.length) {
      setError('Number of imposters must be less than total players');
      return;
    }

    const category = gameState.selectedCategoryId
      ? categories.find((c) => c.id === gameState.selectedCategoryId)
      : pickRandom(categories);
    if (!category) {
      setError('No categories available');
      return;
    }

    const word = pickRandom(category.words);
    if (!word) {
      setError('No words found for this category');
      return;
    }

    const imposterIndices = new Set<number>();
    while (imposterIndices.size < gameState.imposterCount) {
      imposterIndices.add(Math.floor(Math.random() * gameState.players.length));
    }

    setError(null);
    setGameState((prev) => ({
      ...prev,
      phase: 'reveal',
      imposters: imposterIndices,
      selectedWord: word,
      currentPlayerIndex: 0,
      selectedCategoryId: category.id,
    }));
  };

  const nextPlayer = () => {
    if (gameState.currentPlayerIndex < gameState.players.length - 1) {
      setGameState((prev) => ({
        ...prev,
        currentPlayerIndex: prev.currentPlayerIndex + 1,
      }));
    } else {
      setGameState((prev) => ({
        ...prev,
        phase: 'playing',
      }));
    }
  };

  const finishGame = () => {
    setGameState((prev) => ({
      phase: 'setup',
      players: prev.players,
      imposters: new Set(),
      selectedCategoryId: prev.selectedCategoryId,
      imposterCount: prev.imposterCount,
      currentPlayerIndex: 0,
      selectedWord: null,
      showCategoryToImposter: prev.showCategoryToImposter,
    }));
    setError(null);
  };

  return (
    <GameContext.Provider
      value={{
        gameState,
        setGameState,
        categories,
        error,
        setError,
        setPlayerCount,
        startGame,
        nextPlayer,
        finishGame,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
