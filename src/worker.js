// The service worker: it keeps one release of the game on the device, so that the game starts and
// plays with no network, and it takes a new release in whole or not at all.
//
// It is a classic script with no imports, and reads one constant that tools/ship.mjs writes in front of
// it, `SHIP = { version, files: { '<path>': '<sha-256>' } }`: every file of the release, and the
// version over them all. Without it the game could not start offline; without the hashes a torn
// download would be kept as the game; and without one cache for one release a module graph could be
// half one version and half another, which does not run.
//
//   install   fetches every file past the HTTP cache, holds each to its hash, and keeps them in
//             `sluice-<version>`: one wrong or missing and nothing is kept, and the old worker goes on.
//             It does not take over: the page says when (message `take`).
//   activate  deletes every older `sluice-` cache and no other.
//   fetch     answers a GET of its own origin inside its scope: a navigation, with the kept page; a
//             listed file, from the cache (the query ignored). Anything else it does not touch.
//   message   `{ sluice: 'take' }` takes over; `{ sluice: 'version' }` is answered with the version.

const CACHE = `sluice-${SHIP.version}`;
const SCOPE = new URL(self.registration.scope);
const where = (path) => new URL(path, SCOPE).href;
const listed = (path) => Object.prototype.hasOwnProperty.call(SHIP.files, path);

const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

// Every file, fetched anew and held to its hash, and only then put away.
async function keep() {
  try {
    const got = await Promise.all(
      Object.keys(SHIP.files).map(async (path) => {
        const res = await fetch(where(path), { cache: 'reload' });
        if (!res.ok) throw new Error(`${path}: ${res.status}`);
        const bytes = await res.arrayBuffer();
        if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== SHIP.files[path]) throw new Error(`${path}: not the file that was shipped`);
        return [path, new Response(bytes, { status: 200, headers: res.headers })];
      }),
    );
    const cache = await caches.open(CACHE);
    for (const [path, res] of got) await cache.put(where(path), res);
  } catch (e) {
    await caches.delete(CACHE);
    throw e;
  }
}

// What a request is, in the release's own paths: its file, or null for one that is not ours to answer.
function ours(request) {
  if (request.method !== 'GET') return null;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return null;
  const path = url.pathname.slice(SCOPE.pathname.length);
  if (request.mode === 'navigate' || path === '') return 'index.html';
  return listed(path) ? path : null;
}

self.addEventListener('install', (event) => event.waitUntil(keep()));

self.addEventListener('activate', (event) =>
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('sluice-') && n !== CACHE).map((n) => caches.delete(n))))),
);

self.addEventListener('fetch', (event) => {
  const path = ours(event.request);
  if (path === null) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(where(path)))
      .then((kept) => kept ?? fetch(event.request)),
  );
});

self.addEventListener('message', (event) => {
  const said = event.data && typeof event.data === 'object' ? event.data.sluice : undefined;
  if (said === 'take') self.skipWaiting();
  else if (said === 'version') {
    const to = event.ports && event.ports[0] ? event.ports[0] : event.source;
    if (to && typeof to.postMessage === 'function') to.postMessage({ sluice: 'version', version: SHIP.version });
  }
});
