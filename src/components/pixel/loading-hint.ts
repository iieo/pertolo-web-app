import { createContext } from 'react';

/**
 * Short text that people see when a scene takes longer than a moment to load. Only shown where a
 * parent sets it, because `PixelStage` does not know the language.
 */
export const StageLoadingHint = createContext<string | null>(null);
