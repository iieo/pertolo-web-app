import { defineConfig } from '@playwright/test';

/**
 * Leak Sweep (`e2e/leak/`): zwei Kanarien-Mandanten je privatem Bereich (Bet, Werwolf,
 * Murderi), alle Seiten, Routen und Server Actions mit jeder Persona. Läuft gegen einen
 * Produktions-Build (`pnpm build && pnpm start`) mit migrierter Wegwerf-DB. Das Global Setup
 * prüft die DB-Adresse, seedet und meldet die Personas an. Kein Browser nötig.
 *
 * - `E2E_BASE_URL`: laufende App (Default http://localhost:3199).
 * - `LEAK_WORKERS`: Parallelität (Default 4).
 */
export default defineConfig({
  testDir: './e2e/leak',
  testMatch: '**/*.spec.ts',
  outputDir: './test-results/leak/output',
  globalSetup: './e2e/leak/global-setup.ts',
  fullyParallel: true,
  workers: Number(process.env.LEAK_WORKERS ?? 4),
  forbidOnly: Boolean(process.env.CI),
  // Ein Leck reproduziert sich bei jedem Versuch; Wiederholungen würden nur Fehler kaschieren.
  retries: 0,
  timeout: 120_000,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
});
