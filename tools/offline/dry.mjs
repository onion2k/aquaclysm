// The page keeps itself, in a real headless browser in dry mode (no liquid, no GPU), with service workers allowed for
// this tool alone (every other tool's browser blocks them: tools/browser.mjs). What Node's stand-ins could not say:
//
//   1. a release shipped under a sub-path (`/games/sluice/`) and served gzipped, as Netlify serves it, is registered by the
//      page (`?worker`), comes to `ready` with the version `ship` returned, and keeps exactly `sluice-<version>` with every file in it;
//   2. with the network cut (the server stopped, so a request that the worker does not answer is refused) the page reloads:
//      the title comes up, a level is started by a real key, the clock moves, the tuning panel opens (a module fetched late),
//      a navigation with another query loads level two, no request failed, no page error, and every same-origin response
//      was the worker's (`response.fromServiceWorker()`); and every listed file fetched through the worker is its hash, which
//      is what a response kept with the network's own (gzip) headers has to be able to do;
//   3. a second release with one byte changed is served: one load later the old release is still the one running and the
//      new one waits; the next load takes it at the title and reloads once, and the page then runs the new version with one
//      `sluice-` cache left;
//   4. a game being played is never reloaded: a third release is brought to waiting while a level is played (an update asked for
//      from the page), and a launch straight into play that finds one waiting; neither reloads, the clock goes on and
//      the state says waiting.
//
//   node tools/offline/dry.mjs
//   node tools/offline/dry.mjs --at https://aqua.ooer.com/    the reading half of 1 and 2 against an address that is already served:
//                                                              no shipping and no server of ours, the network cut by Playwright's offline mode
//
// Each section says how many things it reached and fails on an empty run. Timings and bytes are said, not gated.
import '../steady.mjs';
import { open } from '../browser.mjs';
import { serve } from '../../serve.mjs';
import { ship } from '../ship.mjs';
import { cpSync, mkdirSync, mkdtempSync, rmSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const at = args.includes('--at') ? args[args.indexOf('--at') + 1] : null;
if (args.includes('--at') && !/^https?:\/\//.test(at ?? '')) {
  console.error('--at wants an address: node tools/offline/dry.mjs --at https://example.test/games/sluice/');
  process.exit(2);
}

let failed = 0;
let ran = 0;
const check = (name, ok, detail = '') => {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const reached = (name, n, least) => check(`${name}: reached enough to mean something`, n >= least, `${n}, at least ${least}`);
const said = (line) => console.log(`    ${line}`);
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// What the page is told of every request, from the moment it is asked.
function track(page, origin) {
  const t = { failed: [], seen: [], navigations: 0, errors: [] };
  page.on('requestfailed', (r) => t.failed.push(`${r.method()} ${r.url()} ${r.failure()?.errorText ?? ''}`));
  page.on('response', (r) => {
    if (r.url().startsWith(origin)) t.seen.push({ url: r.url(), status: r.status(), worker: r.fromServiceWorker() });
  });
  page.on('framenavigated', (f) => f === page.mainFrame() && t.navigations++);
  page.on('pageerror', (e) => t.errors.push(e.message));
  return t;
}

// The list the worker keeps, as the page can read it from the worker's own file, and the scope it is under.
const listOf = (page) =>
  page.evaluate(async () => {
    const text = await (await fetch(new URL('sw.js', location.href), { cache: 'no-store' })).text();
    const head = text.match(/^const SHIP = (.*);\n/);
    const ship = JSON.parse(head[1]);
    return { version: ship.version, files: ship.files, scope: new URL('./', location.href).href };
  });

// What the caches hold.
const cachesOf = (page) =>
  page.evaluate(async () => {
    const names = await caches.keys();
    const kept = {};
    for (const n of names) kept[n] = (await (await caches.open(n)).keys()).map((r) => r.url);
    return kept;
  });

const stateOf = (page) => page.evaluate(() => (window.sluice ? window.sluice.offline : null));
const until = async (page, fn, arg, ms = 30000) => {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms, polling: 100 });
    return true;
  } catch {
    return false;
  }
};

// Every listed file, fetched in the page (so through the worker, when there is one) and hashed: how many are what they were shipped as.
const hashed = (page, list) =>
  page.evaluate(async (files) => {
    let good = 0;
    const wrong = [];
    for (const [path, hash] of Object.entries(files)) {
      try {
        const bytes = await (await fetch(new URL(path, location.href))).arrayBuffer();
        const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
        if (sum === hash) good++;
        else wrong.push(path);
      } catch (e) {
        wrong.push(`${path} ${e.message}`);
      }
    }
    return { good, wrong };
  }, list.files);

// The first half: the page reached `ready` and keeps exactly its release's cache.
async function holdsRelease(tool, list, label) {
  const { page } = tool;
  const ok = await until(page, () => window.sluice?.offline.state === 'ready' && window.sluice.offline.version, null);
  const now = await stateOf(page);
  check(`${label}: the page reaches ready with a version`, ok && now.state === 'ready' && /^[0-9a-f]{16}$/.test(now.version), JSON.stringify(now));
  check(`${label}: the version is the release's`, now.version === list.version, `${now.version} and ${list.version}`);
  check(`${label}: the browser was asked to keep the storage, and said true, false or nothing`, now.kept === true || now.kept === false || now.kept === null, String(now.kept));
  const kept = await cachesOf(page);
  const names = Object.keys(kept);
  const want = new Set(Object.keys(list.files).map((f) => new URL(f, list.scope).href));
  const got = new Set(kept[`sluice-${list.version}`] ?? []);
  const missing = [...want].filter((u) => !got.has(u));
  const extra = [...got].filter((u) => !want.has(u));
  check(`${label}: exactly one cache, sluice-<version>, and no other sluice- cache`, names.filter((n) => n.startsWith('sluice-')).join() === `sluice-${list.version}`, names.join());
  check(`${label}: the cache holds every listed file and nothing else`, want.size >= 100 && missing.length === 0 && extra.length === 0, `${got.size} of ${want.size}${missing.length ? ', missing ' + missing.slice(0, 3).join(' ') : ''}${extra.length ? ', extra ' + extra.slice(0, 3).join(' ') : ''}`);
  reached(`${label} (the release)`, got.size, 100);
  return now;
}

// The second half: the network is cut already, and the page is loaded again, then played.
async function holdsOffline(tool, list, label, t) {
  const { page, origin } = tool;
  // `story=0`: a press at the title starts the level, and not a page of the story before it.
  const url = (q) => `${origin}?${q}&story=0`;
  let things = 0;
  // Something the worker does not answer must be refused, or "the network is cut" says nothing.
  const probe = await page.evaluate((u) => fetch(new URL('probe-not-in-the-release.txt', u)).then(() => 'reached', () => 'refused'), origin);
  check(`${label}: the network is cut (a file that is not in the release is refused)`, probe === 'refused', probe);
  // The probe was meant to be refused, and the console says so: it is not one of the loads below.
  t.failed.length = t.seen.length = t.errors.length = tool.errors.length = 0;
  const began = Date.now();
  await page.goto(url('dry&worker&hold=0&quality=2'));
  await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
  const cached = Date.now() - began;
  said(`seconds to window.sluice from the worker's cache: ${(cached / 1000).toFixed(2)}`);
  check(`${label}: the title comes up with no network`, (await page.evaluate(() => sluice.shell.state)) === 'title');
  things++;
  const now = await stateOf(page);
  check(`${label}: it is ready, the same version`, now.state === 'ready' && now.version === list.version, JSON.stringify(now));
  things++;
  await page.keyboard.press('Space');
  const playing = await until(page, () => sluice.shell.state === 'playing', null, 10000);
  const t0 = await page.evaluate(() => sluice.game.time);
  await pause(1500);
  const t1 = await page.evaluate(() => sluice.game.time);
  check(`${label}: a real press starts the level and the game's clock moves`, playing && t1 > t0 + 0.5, `${t0.toFixed(2)} to ${t1.toFixed(2)}`);
  things++;
  await page.keyboard.press('Backquote');
  const panel = await page.waitForSelector('#sluice-panel', { timeout: 10000 }).then(() => true, () => false);
  check(`${label}: the tuning panel opens (src/panel.js, fetched late)`, panel && t.seen.some((r) => r.url.endsWith('/src/panel.js') && r.status === 200 && r.worker), panel ? '' : 'no panel');
  things++;
  await page.goto(url('level=two&dry&worker&hold=0&quality=2'));
  await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
  check(`${label}: a navigation with ?level=two loads level two`, (await page.evaluate(() => sluice.level.id)) === 'two', await page.evaluate(() => sluice.level.id));
  await page.keyboard.press('Space');
  const two = await until(page, () => sluice.shell.state === 'playing' && sluice.level.id === 'two', null, 10000);
  const l0 = await page.evaluate(() => sluice.game.time);
  await pause(1000);
  check(`${label}: and plays`, two && (await page.evaluate(() => sluice.game.time)) > l0 + 0.3);
  things++;
  // The liquid with no network (plans/webgl.md part 8): this browser has no GPU, so no WebGPU adapter, and WebGL2 on the CPU, which the
  // page falls back to. Its liquid and its post pass are modules fetched late, and come from the worker. On the CPU the game's clock goes
  // at about a fifteenth of real speed, so it is asked only to move.
  await page.goto(url('play&worker&hold=0&curtain=0&quality=2'));
  await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  const w0 = await page.evaluate(() => ({ backend: sluice.backend, state: sluice.shell.state, t: sluice.game.time, particles: sluice.particles }));
  await pause(1500);
  const w1 = await page.evaluate(() => sluice.game.time);
  const late = ['src/liquidgl.js', 'src/postgl.js'].map((f) => t.seen.some((r) => r.url.endsWith('/' + f) && r.status === 200 && r.worker));
  check(
    `${label}: with no WebGPU and no network the liquid is WebGL2's and plays, its two modules fetched late from the worker`,
    w0.backend === 'webgl2' && w0.state === 'playing' && w0.particles > 0 && w1 > w0.t && late.every(Boolean),
    `${JSON.stringify(w0)}, then ${w1.toFixed(2)}; liquidgl ${late[0]}, postgl ${late[1]}`,
  );
  things++;
  // The liquid on the CPU starves the page, and what is asked of it next fetches every file: it is asked of a dry page.
  await page.goto(url('dry&worker&hold=0&quality=2'));
  await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
  const mine = t.seen.filter((r) => !r.url.includes('probe-not-in-the-release'));
  const other = mine.filter((r) => !r.worker);
  check(`${label}: every same-origin response of these loads was the worker's`, mine.length >= 100 && other.length === 0, `${mine.length - other.length} of ${mine.length}${other.length ? ', not: ' + other.slice(0, 3).map((r) => r.url).join(' ') : ''}`);
  const bad = mine.filter((r) => r.status !== 200);
  check(`${label}: and every one was a 200`, bad.length === 0, bad.slice(0, 3).map((r) => `${r.status} ${r.url}`).join(' '));
  check(`${label}: no request failed, no page error`, t.failed.length === 0 && t.errors.length === 0 && tool.errors.length === 0, [...t.failed, ...t.errors, ...tool.errors].slice(0, 3).join(' | '));
  const h = await hashed(page, list);
  check(`${label}: every listed file fetched through the worker is its shipped hash (what a response kept with the network's headers must be able to do)`, h.good === Object.keys(list.files).length && h.wrong.length === 0, `${h.good} of ${Object.keys(list.files).length}${h.wrong.length ? ', wrong: ' + h.wrong.slice(0, 3).join(' ') : ''}`);
  things += mine.length;
  reached(`${label} (the offline play)`, things, 100);
  return { cached };
}

console.log(at ? `-- reading ${at}` : '-- a release served gzipped, from a sub-path');
const scratch = mkdtempSync(join(tmpdir(), 'sluice-offline-dry-'));
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
let tool;

try {
  if (at) {
    // A live address: nothing shipped, nothing served. The page is let load with the network, then the network is cut.
    const address = at.endsWith('/') ? at : at.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
    tool = await open({ mode: 'dry', address, title: true, query: 'worker', workers: true });
    const t = track(tool.page, tool.origin);
    said(`seconds to window.sluice from the network: ${(tool.loaded / 1000).toFixed(2)}`);
    const list = await listOf(tool.page);
    await holdsRelease(tool, list, 'live, online');
    await tool.page.context().setOffline(true);
    said('the network was cut by Playwright\'s offline mode (there is no server of ours to stop)');
    await holdsOffline(tool, list, 'live, offline', t);
  } else {
    // ---- one: a release under a sub-path, served gzipped
    const folder = join(scratch, 'games/sluice');
    const first = await ship(folder);
    const gz = { requests: [], gzipped: 0 };
    const start = async (port) => {
      const server = await serve(port, { root: scratch, compress: true });
      server.on('request', (req, res) => {
        // The headers are what the server was told to write, read as it writes them.
        let said = {};
        const write = res.writeHead;
        res.writeHead = function (status, headers) {
          said = headers ?? {};
          return write.apply(this, arguments);
        };
        res.on('finish', () => {
          gz.requests.push({ url: req.url, bytes: Number(said['content-length'] ?? 0), gzip: said['content-encoding'] === 'gzip' });
          if (said['content-encoding'] === 'gzip') gz.gzipped++;
        });
      });
      return server;
    };
    let server = await start(0);
    const port = server.address().port;
    const address = `http://localhost:${port}/games/sluice/`;
    tool = await open({ mode: 'dry', address, title: true, query: 'worker', workers: true });
    const { page } = tool;
    const t = track(page, `http://localhost:${port}`);
    const list = await listOf(page);
    check('the release read back from sw.js is the one ship returned', list.version === first.version && list.scope === address, `${list.version}, ${list.scope}`);
    await holdsRelease(tool, list, 'first visit');
    const fetched = gz.requests.filter((r) => !r.url.includes('recordings'));
    const times = new Map();
    for (const r of fetched) times.set(r.url, (times.get(r.url) ?? 0) + 1);
    check('the responses were gzipped, as the live site\'s are', gz.gzipped >= 90, `${gz.gzipped} of ${fetched.length}`);
    said(`seconds to window.sluice from the network: ${(tool.loaded / 1000).toFixed(2)}`);
    said(`bytes a first visit fetched: ${fetched.reduce((n, r) => n + r.bytes, 0)} as sent (gzipped where text), ${fetched.length} requests for ${times.size} files, ${[...times.values()].filter((n) => n >= 2).length} of them twice (the page's load and the worker's own)`);
    // The kept responses, as the browser holds them.
    const headers = await page.evaluate(async (v) => {
      const cache = await caches.open(`sluice-${v}`);
      const r = await cache.match(new URL('src/main.js', location.href));
      const bytes = (await r.arrayBuffer()).byteLength;
      return { encoding: r.headers.get('content-encoding'), length: r.headers.get('content-length'), bytes };
    }, list.version);
    said(`a kept module's headers: content-encoding ${headers.encoding}, content-length ${headers.length}, body ${headers.bytes} bytes`);

    // ---- two: the network cut
    await new Promise((done) => {
      server.closeAllConnections();
      server.close(done);
    });
    said('the network was cut by stopping the server (Playwright\'s offline mode is not used here)');
    // The page was not controlled when it first loaded (no claim); this reload is the first the worker answers.
    const { cached } = await holdsOffline(tool, list, 'network cut', t);
    void cached;

    // ---- three: a second release, one byte changed
    const tree = (name, module) => {
      const to = join(scratch, name);
      mkdirSync(to, { recursive: true });
      for (const f of ['index.html', 'manifest.json', 'icons', 'art', 'src']) cpSync(join(REPO, f), join(to, f), { recursive: true });
      appendFileSync(join(to, module), '\n');
      return to;
    };
    const second = await ship(folder, { from: tree('t2', 'src/camera.js') });
    server = await start(port);
    check('a second release is another version', second.version !== first.version, `${first.version} then ${second.version}`);
    t.navigations = 0;
    await page.goto(address + '?dry&worker&hold=0&quality=2&story=0');
    await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await until(page, () => window.sluice.offline.version, null, 10000);
    let n = await stateOf(page);
    check('load one after the second release is served: the old version is the one running', n.version === first.version, JSON.stringify(n));
    const waiting = await until(page, () => window.sluice.offline.state === 'waiting', null, 30000);
    n = await stateOf(page);
    check('and the new one comes to waiting, not taken (it came after the page loaded)', waiting && n.state === 'waiting' && n.version === first.version && t.navigations === 1, `${JSON.stringify(n)}, ${t.navigations} navigation(s)`);
    check('the old release\'s cache is still there, beside the new one\'s', (await cachesOf(page)) && Object.keys(await cachesOf(page)).sort().join() === [`sluice-${first.version}`, `sluice-${second.version}`].sort().join(), Object.keys(await cachesOf(page)).join());
    t.navigations = 0;
    await page.goto(address + '?dry&worker&hold=0&quality=2&story=0').catch(() => {});
    const took = await until(page, (v) => window.sluice?.offline.version === v, second.version, 30000);
    await until(page, (v) => window.sluice?.offline.state === 'ready' && window.sluice.offline.version === v, second.version, 30000);
    await pause(2000);
    n = await stateOf(page);
    check('load two finds it waiting at the title, takes it and reloads: the page runs the new version', took && n.version === second.version && n.state === 'ready', JSON.stringify(n));
    check('and reloaded once and no more (the load, and one reload)', t.navigations === 2, `${t.navigations} navigations`);
    let kept = Object.keys(await cachesOf(page));
    check('and exactly one sluice- cache is left, the new one\'s', kept.length === 1 && kept[0] === `sluice-${second.version}`, kept.join());
    const listTwo = await listOf(page);
    const h2 = await hashed(page, listTwo);
    check('every file the page now gets is the second release\'s', listTwo.version === second.version && h2.wrong.length === 0, `${h2.good} files, ${listTwo.version}`);
    reached('a new release (files served by the new worker)', h2.good, 100);

    // ---- four: a game being played is never reloaded
    const marker = await page.evaluate(() => (window.__doc = Math.random()));
    await page.keyboard.press('Space');
    await until(page, () => sluice.shell.state === 'playing', null, 10000);
    const third = await ship(folder, { from: tree('t3', 'src/fx.js') });
    t.navigations = 0;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    const seen = await until(page, () => window.sluice.offline.state === 'waiting', null, 30000);
    const c0 = await page.evaluate(() => sluice.game.time);
    await pause(3000);
    n = await stateOf(page);
    const c1 = await page.evaluate(() => sluice.game.time);
    check('a release brought to waiting while a level is played is left waiting: the same document, no reload, the clock goes on', seen && n.state === 'waiting' && n.version === second.version && t.navigations === 0 && (await page.evaluate(() => window.__doc)) === marker && c1 > c0 + 1, `${JSON.stringify(n)}, ${t.navigations} navigations, clock ${c0.toFixed(1)} to ${c1.toFixed(1)}`);
    check('and the third version is in a cache beside the second', Object.keys(await cachesOf(page)).sort().join() === [`sluice-${second.version}`, `sluice-${third.version}`].sort().join());
    // A launch straight into play, with one waiting: it is not taken either.
    t.navigations = 0;
    await page.goto(address + '?dry&worker&play&hold=0&quality=2&story=0');
    await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    const p0 = await page.evaluate(() => (window.__doc = Math.random(), sluice.game.time));
    await pause(3500);
    n = await stateOf(page);
    const p1 = await page.evaluate(() => ({ time: sluice.game.time, shell: sluice.shell.state, same: window.__doc !== undefined }));
    check('a launch into play that finds one waiting does not take it, and is not reloaded', n.state === 'waiting' && n.version === second.version && t.navigations === 1 && p1.same && p1.shell === 'playing' && p1.time > p0 + 1, `${JSON.stringify(n)}, ${t.navigations} navigation(s)`);
    // And a launch at the title does take it: the same third release, to hold that the above is the playing's doing and not a worker that never takes.
    t.navigations = 0;
    await page.goto(address + '?dry&worker&hold=0&quality=2&story=0').catch(() => {});
    const later = await until(page, (v) => window.sluice?.offline.version === v && window.sluice.offline.state === 'ready', third.version, 30000);
    await pause(1500);
    kept = Object.keys(await cachesOf(page));
    check('the next launch at the title takes the third, once', later && t.navigations === 2 && kept.length === 1 && kept[0] === `sluice-${third.version}`, `${t.navigations} navigations, ${kept.join()}`);
    reached('a game being played (frames of its clock seen while a release waited)', Math.floor((c1 - c0) * 60), 60);
    check('no page error through any of it', t.errors.length === 0 && tool.errors.length === 0, [...t.errors, ...tool.errors].slice(0, 3).join(' | '));
    // ---- five: every other tool's browser runs behind no worker, even when the address asks for one
    const plain = await open({ mode: 'dry', address, title: true });
    const asked = await open({ mode: 'dry', address, title: true, query: 'worker' });
    let blocked = 0;
    for (const [name, other] of [['an address that says nothing', plain], ['an address that says ?worker', asked]]) {
      await pause(1500);
      const s = await other.page.evaluate(async () => ({ regs: (await navigator.serviceWorker?.getRegistrations())?.length ?? 0, offline: window.sluice.offline.state, controller: !!navigator.serviceWorker?.controller }));
      check(`a tool opened without asking for workers has none, at ${name}`, s.regs === 0 && !s.controller && (s.offline === 'none' || s.offline === 'refused'), JSON.stringify(s));
      blocked++;
    }
    reached('a tool with workers blocked', blocked, 2);
    await plain.close();
    await asked.close();
    server.closeAllConnections();
    server.close();
  }
} catch (e) {
  check('the check ran to its end', false, e.stack ?? e.message);
} finally {
  await tool?.close().catch(() => {});
}

check('the check ran something', ran >= 10, `${ran} lines`);
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
