// Keeps the one-phone games playable without internet. Only public pages are stored, always fetched
// without cookies. Murderi, Bet, Werewolf and the online rooms of the duels need the server and fall
// back to /offline.html.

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
  '/duels',
  '/duels/schiffe-versenken',
  '/duels/vier-gewinnt',
  '/duels/kaesekaestchen',
  '/duels/ultimate-tic-tac-toe',
  '/duels/muehle',
  '/duels/dame',
  '/duels/schach',
  '/duels/reversi',
  '/duels/mauerlauf',
  '/duels/gomoku',
  '/duels/hex',
  '/duels/mancala',
  '/duels/pentago',
  '/duels/isola',
  '/duels/inselreich',
  '/duels/kniffel',
  '/duels/maexchen',
  '/duels/backgammon',
  '/duels/mau-mau',
  '/duels/schwimmen',
  '/duels/kartenduell',
  '/duels/memory-duell',
  '/duels/wortduell',
  '/duels/galgenmaennchen',
  '/duels/mastermind',
  '/duels/stadt-land-fluss',
  '/duels/quizduell',
  '/duels/wer-bin-ich',
  '/duels/schaetzduell',
  '/duels/zwei-wahrheiten',
  '/duels/montagsmaler',
  '/duels/kennst-du-mich',
  '/duels/minigolf',
  '/duels/billard',
  '/duels/curling',
  '/duels/bowling',
  '/duels/artillerie',
  '/duels/darts',
  '/duels/elfmeter',
  '/duels/turmbau',
  '/duels/reaktionsduell',
  '/duels/air-hockey',
  '/duels/seeschlacht',
  '/duels/bombe',
  '/duels/fluchtraum',
  '/solo',
  '/solo/leuchtturm',
  '/solo/nachtwache',
  '/solo/tiefseetaucher',
  '/solo/dachlaeufer',
  '/solo/kartenverlies',
  '/solo/schmuggler',
  '/solo/inselgaertner',
  '/solo/dorffall',
  '/solo/tagesraetsel',
  '/solo/angelsee',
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
    if (!page || page.build !== build) return true;
    // Duels and solo games have no content from the database, they only change with a new build.
    if (build && /^\/(duels|solo)(\/|$)/.test(path)) return false;
    return Date.now() - page.savedAt > MAX_AGE_MS;
  };
  const isComplete = () => PAGES.every((path) => state[path]);

  const queue = PAGES.filter(isStale);
  if (queue.length > 0) {
    if (!isComplete()) await broadcast('saving');
    const references = new Map();
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let path = queue.shift(); path; path = queue.shift()) {
          try {
            const assets = await savePage(cache, path, references);
            state[path] = { savedAt: Date.now(), build, assets };
            // After every page, so an interrupted save goes on where it stopped.
            await cache.put(STATE_KEY, Response.json(state));
          } catch {
            // The previous copy stays, the next visit tries again.
          }
        }
      }),
    );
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
async function savePage(cache, path, references) {
  const response = await download(path);
  if (!response.headers.get('content-type')?.startsWith('text/html')) throw new Error('Not HTML');
  const html = await response.clone().text();
  if (html.includes('name="offline-copy" content="no"')) throw new Error('Page opted out');

  const assets = new Set([...findAssets(path, html), ...(EXTRA_ASSETS[path] ?? [])]);
  // Grows while it runs: scripts loaded later by import() are only named inside other scripts.
  let batch = [...assets];
  while (batch.length > 0) {
    const found = await Promise.all(batch.map((asset) => saveAsset(cache, asset, references)));
    batch = [...new Set(found.flat())].filter((asset) => !assets.has(asset));
    for (const asset of batch) assets.add(asset);
  }
  await cache.put(path, response);
  return [...assets];
}

/** Stores one file and returns the files it names itself. `references` remembers them per save. */
async function saveAsset(cache, asset, references) {
  const isHashed = asset.startsWith('/_next/static/');
  let response = isHashed ? await cache.match(asset) : undefined;
  if (!response) {
    response = await download(asset);
    await cache.put(asset, response.clone());
  }
  if (!isHashed || !/\.(js|css)$/.test(asset)) return [];
  if (!references.has(asset)) references.set(asset, findReferences(asset, await response.text()));
  return references.get(asset);
}

/** Turbopack writes the paths of lazy chunks and imported files as "static/…" into the script. */
function findReferences(asset, text) {
  if (asset.endsWith('.css')) {
    return [...text.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
      .map((match) => new URL(match[1], new URL(asset, self.location.origin)))
      .filter((url) => url.pathname.startsWith('/_next/static/'))
      .map((url) => url.pathname);
  }
  return [...text.matchAll(/["'/](static\/(?:chunks|media)\/[\w./~%-]+\.\w+)/g)].map(
    (match) => `/_next/${match[1]}`,
  );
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
