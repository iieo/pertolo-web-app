import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loginAllPersonas } from './auth';
import { PERSONA_STATE_FILE } from './fixtures';
import { send } from './http';
import { REPO_ROOT } from './inventory';
import { assertLocalDatabase } from './local-db';

/**
 * Prüft, dass nur eine lokale Wegwerf-DB im Spiel ist, seedet die Kanarien-Mandanten und meldet
 * alle Personas einmal an. Die Cookies landen in `test-results/leak/personas.json`
 * (gitignored); die Specs lesen sie von dort. `LEAK_SKIP_SEED=true` überspringt den Seed.
 */
async function waitForApp(): Promise<void> {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    const ready = await send({ path: '/impressum' })
      .then((response) => response.status < 500)
      .catch(() => false);
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error('Die App antwortet nicht. Läuft `pnpm start` mit der Leak-Umgebung?');
}

export default async function globalSetup(): Promise<void> {
  assertLocalDatabase();
  if (process.env.LEAK_SKIP_SEED !== 'true') {
    execFileSync('pnpm', ['exec', 'tsx', 'e2e/leak/seed.ts'], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
      env: process.env,
    });
  }
  await waitForApp();
  const personas = await loginAllPersonas();
  const file = join(REPO_ROOT, PERSONA_STATE_FILE);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(personas), { mode: 0o600 });
}
