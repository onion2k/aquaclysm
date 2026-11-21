// The page's side of the service worker (`src/worker.js`): it registers it, says what the worker is doing,
// and takes a new release at the next launch. No page and no browser global of its own: it is handed the
// browser's `navigator.serviceWorker`, the page's address, a `reload`, `navigator.storage` and a question
// ("is the shell still on the title?"), so it runs in Node. `src/main.js` hands them in and publishes what it says.
//
//   - It registers `sw.js` beside the page, scoped to the page's folder, only where the address is `https:`
//     or says `?worker` (for the page check alone). The dev server and every tool are `http://localhost`,
//     so none runs behind a worker, and the state is `none`.
//   - A release is taken at the next launch: a worker found waiting as the page loads, behind a worker that
//     already controls the page, with the shell still on the title, is told to take over, and the page is
//     reloaded once when control changes. One that comes to wait later, or while a level is played, waits for
//     the next launch. A game being played is never reloaded. A first install never reloads.
//   - It asks the browser once to keep the storage, so that the save and the cache are not the first thrown out.
//   - Nothing here throws into the page: no service workers, a registration refused, a worker that never
//     answers, a message that cannot be posted.
//
// It says `{ state, version, kept }`: `state` is `none`, `installing`, `ready`, `waiting` or `refused`;
// `version` is what the active worker answered to `{ sluice: 'version' }` (a string of 16 hex digits, or null);
// `kept` is what `persist()` answered, or null.

// A version is only ever 16 hex digits (tools/ship.mjs); whatever else a message says is not one.
const VERSION = /^[0-9a-f]{16}$/;

// Whether a page at this address may run behind a worker: https, or `?worker`. And where the worker and its scope are.
export function workerFor(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && !url.searchParams.has('worker')) return null;
  return { script: new URL('sw.js', url).href, scope: new URL('./', url).href };
}

const safe = (fn, otherwise = undefined) => {
  try {
    return fn();
  } catch {
    return otherwise;
  }
};

export function createOffline({ container, address, reload, storage, onTitle }) {
  const where = container && typeof container.register === 'function' ? workerFor(address) : null;
  let fixed = where ? null : 'none';
  let registration = null;
  let version = null;
  let kept = null;
  let taking = false;
  let reloaded = false;

  const live = () => {
    if (fixed) return fixed;
    const r = registration;
    if (!r) return 'installing';
    if (r.waiting && r.active) return 'waiting';
    return r.active ? 'ready' : 'installing';
  };

  const ask = () => {
    const active = registration?.active;
    if (active) safe(() => active.postMessage({ sluice: 'version' }));
  };

  // What a worker says is read as if anyone had written it.
  const heard = (event) => {
    const data = event && event.data;
    if (!data || typeof data !== 'object' || data.sluice !== 'version') return;
    if (typeof data.version === 'string' && VERSION.test(data.version)) version = data.version;
  };

  const watch = (worker) => {
    if (!worker || typeof worker.addEventListener !== 'function') return;
    safe(() =>
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') ask();
      }),
    );
  };

  // The release that waits is taken once, and the page reloads once when the new worker has control, if the shell is still on the title.
  const take = () => {
    const waiting = registration?.waiting;
    if (taking || !waiting || !registration.active || !container.controller || !safe(onTitle, false)) return;
    taking = true;
    const changed = () => {
      if (reloaded || !safe(onTitle, false)) return;
      reloaded = true;
      safe(reload);
    };
    safe(() => container.addEventListener('controllerchange', changed));
    try {
      waiting.postMessage({ sluice: 'take' });
    } catch {
      // The message did not go: nothing will change hands, and the next launch asks again.
      safe(() => container.removeEventListener('controllerchange', changed));
    }
  };

  const start = async () => {
    if (!where) return;
    safe(() => container.addEventListener('message', heard));
    try {
      registration = await container.register(where.script, { scope: where.scope, updateViaCache: 'none' });
      if (!registration || typeof registration !== 'object') throw new Error('no registration');
    } catch {
      fixed = 'refused';
      return;
    }
    watch(registration.installing);
    safe(() =>
      registration.addEventListener('updatefound', () => {
        watch(registration.installing);
      }),
    );
    ask();
    take();
    if (storage && typeof storage.persist === 'function') {
      try {
        const answer = await storage.persist();
        kept = typeof answer === 'boolean' ? answer : null;
      } catch {
        kept = null;
      }
    }
  };

  // Registration is begun at once and never waited for: `done` is there for a tool to wait on, and never rejects.
  const done = start().catch(() => {
    fixed = 'refused';
  });

  return {
    get state() {
      return live();
    },
    get version() {
      return version;
    },
    get kept() {
      return kept;
    },
    done,
  };
}
