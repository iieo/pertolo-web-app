// Keeps the one-phone games playable without internet. Only public pages are stored, always fetched
// without cookies. Murderi, Bet and Werewolf need the server and fall back to /offline.html.

const CACHE = 'pertolo-offline-v1';
const STATE_KEY = '/__offline/state';
const FALLBACK = '/offline.html';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const SLOW_NETWORK_MS = 4000;
const DOWNLOAD_TIMEOUT_MS = 30000;

const PAGES = [
  '/',
  '/200-questions',
  '/would-you-rather',
  '/heads-up',
  '/hot-takes',
  '/hot-potato',
  '/most-likely-to',
  '/never-have-i-ever',
  '/codenames',
  '/bluff',
  '/drink',
  '/imposter',
  '/spin-the-bottle',
  '/wavelength',
  '/quiz',
  '/tiefenrausch',
  '/tiefenrausch/index.html',
  '/bco-trainer',
];

const EXTRA_ASSETS = { '/quiz': ['/quiz/goal.png', '/quiz/player.png', '/quiz/wall.png'] };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(FALLBACK, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('pertolo-offline-') && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'save') return;
  const build = typeof event.data.build === 'string' ? event.data.build : '';
  event.waitUntil(save(build));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(respondToNavigation(request, url.pathname));
  } else if (request.headers.has('RSC')) {
    if (PAGES.includes(url.pathname)) event.respondWith(respondToRsc(request, url.pathname));
  } else if (url.pathname.startsWith('/_next/static/')) {
    // File names contain a content hash, so a stored copy never goes stale.
    event.respondWith(stored(url.pathname).then((hit) => hit ?? fetch(request)));
  } else if (url.pathname.startsWith('/tiefenrausch/') || url.pathname.startsWith('/quiz/')) {
    event.respondWith(networkFirst(request, url.pathname));
  }
});

async function stored(pathname) {
  const cache = await caches.open(CACHE);
  return cache.match(pathname);
}

/** Network first. The stored copy steps in when the network fails, stalls or the server breaks. */
async function networkFirst(request, pathname) {
  const hit = await stored(pathname);
  if (!hit) return fetch(request);
  try {
    const response = await withTimeout(fetch(request));
    return response.status >= 500 ? hit : response;
  } catch {
    return hit;
  }
}

async function respondToNavigation(request, pathname) {
  try {
    return PAGES.includes(pathname) ? await networkFirst(request, pathname) : await fetch(request);
  } catch {
    return (await stored(FALLBACK)) ?? Response.error();
  }
}

// On an error the Next.js router falls back to a full navigation, which serves the stored page.
async function respondToRsc(request, pathname) {
  if (!(await stored(pathname))) return fetch(request);
  try {
    return await withTimeout(fetch(request));
  } catch {
    return Response.error();
  }
}

function withTimeout(promise) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Network too slow')), SLOW_NETWORK_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

let saving = null;

function save(build) {
  saving ??= saveStalePages(build).finally(() => {
    saving = null;
  });
  return saving;
}

async function saveStalePages(build) {
  const cache = await caches.open(CACHE);
  const state = await readState(cache);
  const isStale = (path) => {
    const page = state[path];
    return !page || page.build !== build || Date.now() - page.savedAt > MAX_AGE_MS;
  };
  const isComplete = () => PAGES.every((path) => state[path]);

  const queue = PAGES.filter(isStale);
  if (queue.length > 0) {
    if (!isComplete()) await broadcast('saving');
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let path = queue.shift(); path; path = queue.shift()) {
          try {
            const assets = await savePage(cache, path);
            state[path] = { savedAt: Date.now(), build, assets };
          } catch {
            // The previous copy stays, the next visit tries again.
          }
        }
      }),
    );
    await cache.put(STATE_KEY, Response.json(state));
    await removeUnused(cache, state);
  }
  await broadcast(isComplete() ? 'ready' : 'incomplete');
}

async function readState(cache) {
  try {
    const response = await cache.match(STATE_KEY);
    return response ? await response.json() : {};
  } catch {
    return {};
  }
}

/** Stores a page only together with all its files, so an offline page never lacks a script. */
async function savePage(cache, path) {
  const response = await download(path);
  if (!response.headers.get('content-type')?.startsWith('text/html')) throw new Error('Not HTML');
  const html = await response.clone().text();
  if (html.includes('name="offline-copy" content="no"')) throw new Error('Page opted out');

  const assets = [...new Set([...findAssets(path, html), ...(EXTRA_ASSETS[path] ?? [])])];
  const files = await Promise.all(
    assets.map(async (asset) => {
      if (asset.startsWith('/_next/static/') && (await cache.match(asset))) return null;
      return [asset, await download(asset)];
    }),
  );
  for (const file of files) if (file) await cache.put(file[0], file[1]);
  await cache.put(path, response);
  return assets;
}

function findAssets(path, html) {
  if (path.endsWith('.html')) {
    return [...html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css))"/g)].map(
      (match) => new URL(match[1], new URL(path, self.location.origin)).pathname,
    );
  }
  return html.match(/\/_next\/static\/[\w./~%-]+\.\w+/g) ?? [];
}

/** Buffers the body and drops headers such as Vary, which would keep the cache from matching. */
async function download(path) {
  const response = await fetch(path, {
    credentials: 'omit',
    cache: 'no-cache',
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });
  if (!response.ok || response.redirected) throw new Error(`Cannot store ${path}`);
  return new Response(await response.arrayBuffer(), {
    headers: { 'Content-Type': response.headers.get('content-type') ?? '' },
  });
}

async function removeUnused(cache, state) {
  const used = new Set([STATE_KEY, FALLBACK]);
  for (const path of PAGES) {
    if (!state[path]) continue;
    used.add(path);
    for (const asset of state[path].assets) used.add(asset);
  }
  for (const request of await cache.keys()) {
    if (!used.has(new URL(request.url).pathname)) await cache.delete(request);
  }
}

async function broadcast(status) {
  const clients = await self.clients.matchAll({ type: 'window' });
  for (const client of clients) client.postMessage({ type: 'offline-status', status });
}
