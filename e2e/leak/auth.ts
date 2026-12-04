import {
  LEAK_PASSWORD,
  PERSONAS,
  betUserOf,
  gameCookie,
  type PersonaName,
  type PersonaState,
} from './fixtures';
import { baseUrl, cookieHeader, cookiePairs, send } from './http';

/**
 * Anmeldung der Bet-Personas über denselben Endpunkt wie das Login-Formular
 * (`/api/auth/sign-in/email`), nur ohne Browser. Werwolf- und Murderi-Personas bekommen das
 * Cookie, das der Browser nach dem Beitritt hätte; die Tokens kommen aus dem Seed.
 */

async function signIn(email: string): Promise<PersonaState> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await send({
      method: 'POST',
      path: '/api/auth/sign-in/email',
      headers: { 'content-type': 'application/json', origin: baseUrl().origin },
      body: JSON.stringify({ email, password: LEAK_PASSWORD }),
    });
    // better-auth erlaubt drei Anmeldungen je 10 s und IP.
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 11_000));
      continue;
    }
    const jar = cookiePairs(response.setCookies);
    const { token } = JSON.parse(response.body || '{}') as { token?: string };
    if (response.status !== 200 || token === undefined || jar.size === 0) {
      throw new Error(`Login ${email} fehlgeschlagen (Status ${response.status}). Seed gelaufen?`);
    }
    return { cookie: cookieHeader(jar), sessionToken: token };
  }
  throw new Error(`Login ${email}: Rate-Limit nach fünf Versuchen.`);
}

export async function loginAllPersonas(): Promise<Record<PersonaName, PersonaState>> {
  const states = {} as Record<PersonaName, PersonaState>;
  for (const persona of PERSONAS) {
    const user = betUserOf(persona);
    states[persona] =
      user === undefined ? { cookie: gameCookie(persona) } : await signIn(user.email);
  }
  return states;
}
