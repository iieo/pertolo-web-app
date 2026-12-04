import { request as httpRequest } from 'node:http';

/**
 * Schlanker HTTP-Client für den Sweep. Bewusst `node:http` statt Playwrights
 * APIRequestContext: Cookies gehen nur genau so raus, wie die Persona sie hat, und
 * Weiterleitungen werden nie verfolgt. So sieht jede Prüfung die Antwort genau dieses einen
 * Requests, auch die Location und Set-Cookie einer Weiterleitung.
 */

export interface LeakResponse {
  status: number;
  headers: Record<string, string>;
  setCookies: string[];
  body: string;
}

const MAX_BODY_BYTES = 4_000_000;

function bodyText(raw: Buffer): string {
  return raw.subarray(0, MAX_BODY_BYTES).toString('utf8');
}

export function baseUrl(): URL {
  return new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3199');
}

export async function send({
  method = 'GET',
  path,
  cookie,
  headers = {},
  body,
}: {
  method?: string;
  path: string;
  cookie?: string;
  headers?: Record<string, string>;
  body?: string;
}): Promise<LeakResponse> {
  const base = baseUrl();
  const requestHeaders: Record<string, string> = { ...headers, host: base.host };
  if (cookie !== undefined && cookie.length > 0) requestHeaders.cookie = cookie;
  if (body !== undefined) requestHeaders['content-length'] = String(Buffer.byteLength(body));

  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port: Number(base.port),
        method,
        path,
        headers: requestHeaders,
        timeout: 60_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });
        res.on('end', () => {
          const flat: Record<string, string> = {};
          for (const [name, value] of Object.entries(res.headers)) {
            if (value !== undefined) flat[name] = Array.isArray(value) ? value.join(', ') : value;
          }
          resolve({
            status: res.statusCode ?? 0,
            headers: flat,
            setCookies: res.headers['set-cookie'] ?? [],
            body: bodyText(Buffer.concat(chunks)),
          });
        });
        res.on('error', reject);
      },
    );
    req.on('timeout', () => req.destroy(new Error(`Timeout: ${method} ${path}`)));
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

/** `name=value` aller Set-Cookie-Header, gelöschte (leere) Cookies fallen weg. */
export function cookiePairs(setCookies: string[]): Map<string, string> {
  const pairs = new Map<string, string>();
  for (const header of setCookies) {
    const [pair = ''] = header.split(';');
    const index = pair.indexOf('=');
    if (index <= 0) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (value.length === 0) {
      pairs.delete(name);
    } else {
      pairs.set(name, value);
    }
  }
  return pairs;
}

export function cookieHeader(pairs: Map<string, string>): string {
  return [...pairs].map(([name, value]) => `${name}=${value}`).join('; ');
}
