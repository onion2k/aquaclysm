// What is shipped, and the worker that keeps it on a device, in Node (plans/installed.md, part 2).
//
// A release is a folder made by tools/ship.mjs: the page, the manifest, the icons, the picture,
// every module of src/ but the worker's own, and sw.js, which is the list with its hashes followed
// by src/worker.js. This holds, with no browser:
//   - the folder holds the list and sw.js and nothing else of the repo (not CLAUDE.md, plans/,
//     tools/, recordings/), every module but the worker, and every hash is its bytes';
//   - the version is the same for the same tree and another for one byte changed, and a folder
//     that is not ship's own is refused by name and left as it was;
//   - the manifest's members, its addresses relative, and each icon the size it says;
//   - the real worker, run in node:vm with stand-ins for self, caches and fetch, under a scope
//     with a sub-path: install keeps all or nothing, activate deletes its own kind's old caches and
//     no other, fetch answers what it should from where it should and nothing else, and the two
//     messages are answered and rubbish is ignored.
// Everything shipped is shipped from a temporary copy of the tree, never by editing the repo.
//
//   node tools/offline.mjs
import './steady.mjs';
import vm from 'node:vm';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { webcrypto, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ship } from './ship.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
// A check that reached nothing is a failure, not silence.
const reached = (name, n, least) => check(`${name}: reached enough to mean something`, n >= least, `${n}, at least ${least}`);

const tmp = mkdtempSync(join(tmpdir(), 'sluice-offline-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const walk = (dir, base = dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name), base) : [join(dir, e.name).slice(base.length + 1).replace(/\\/g, '/')]));

// A copy of the tree with what must stay out put in beside what goes in.
const copyTree = (to) => {
  mkdirSync(to, { recursive: true });
  for (const f of ['index.html', 'manifest.json', 'icons', 'art', 'src', 'CLAUDE.md', 'README.md', 'package.json', 'serve.mjs', 'netlify.toml'])
    if (existsSync(join(REPO, f))) cpSync(join(REPO, f), join(to, f), { recursive: true });
  for (const f of ['plans/installed.md', 'recordings/a.json', 'tools/offline.mjs', 'src/.DS_Store', 'icons/.DS_Store', '.DS_Store', 'src/notes.txt']) {
    mkdirSync(join(to, f, '..'), { recursive: true });
    writeFileSync(join(to, f), 'not for shipping');
  }
};

// ---- what is shipped
const tree = join(tmp, 'tree');
copyTree(tree);
const out1 = join(tmp, 'out1');
let made;
try {
  made = await ship(out1, { from: tree });
} catch (e) {
  check('a tree is shipped', false, e.message);
}
let SHIPPED;
let version;
if (made) {
  const sw = readFileSync(join(out1, 'sw.js'), 'utf8');
  const head = sw.match(/^const SHIP = (.*);\n/);
  SHIPPED = head && JSON.parse(head[1]);
  version = SHIPPED?.version;
  const worker = readFileSync(join(REPO, 'src/worker.js'), 'utf8');
  check('sw.js is the list as a constant, then src/worker.js as it is', Boolean(SHIPPED) && sw === head[0] + worker);
  const written = walk(out1).sort();
  const listed = Object.keys(SHIPPED?.files ?? {}).sort();
  check('the folder holds the list and sw.js and nothing else', JSON.stringify(written) === JSON.stringify([...listed, 'sw.js'].sort()), `${written.length} files`);
  check('sw.js is not in its own list', !listed.includes('sw.js'));
  const bad = written.filter((f) => /^(CLAUDE\.md|README\.md|plans|tools|recordings|package\.json|serve\.mjs|netlify\.toml)(\/|$)|(^|\/)\.DS_Store$|^src\/worker\.js$|^src\/notes\.txt$/.test(f));
  check('none of CLAUDE.md, plans, tools, recordings, package.json, serve.mjs, netlify.toml, .DS_Store or the worker source is in it', bad.length === 0, bad.join(', '));
  const wantSrc = walk(join(tree, 'src')).filter((f) => f.endsWith('.js') && f !== 'worker.js').map((f) => `src/${f}`);
  const missing = wantSrc.filter((f) => !listed.includes(f));
  check('every module of src/ but the worker is in it', wantSrc.length >= 100 && missing.length === 0, missing.join(', ') || `${wantSrc.length} modules`);
  const others = ['index.html', 'manifest.json', ...walk(join(tree, 'icons')).filter((f) => f !== '.DS_Store').map((f) => `icons/${f}`), ...walk(join(tree, 'art')).map((f) => `art/${f}`)];
  const lost = others.filter((f) => !listed.includes(f));
  check('the page, the manifest, every icon and the picture are in it', others.length >= 6 && lost.length === 0, lost.join(', ') || `${others.length} files`);
  const hashes = listed.filter((f) => createHash('sha256').update(readFileSync(join(out1, f))).digest('hex') !== SHIPPED.files[f]);
  check("every file's hash in the list is its bytes'", listed.length >= 100 && hashes.length === 0, hashes.join(', ') || `${listed.length} files`);
  check('the result says the version, the count and the bytes', made.version === version && made.count === written.length && made.bytes === written.reduce((n, f) => n + statSync(join(out1, f)).size, 0), `${made.version}, ${made.count} files, ${made.bytes} bytes`);

  // The version.
  const out2 = join(tmp, 'out2');
  const again = await ship(out2, { from: tree });
  check('the same tree shipped twice has the same version and the same sw.js', again.version === version && readFileSync(join(out2, 'sw.js'), 'utf8') === sw, again.version);
  const other = join(tmp, 'tree2');
  copyTree(other);
  const f = join(other, 'src/camera.js');
  const bytes = readFileSync(f);
  bytes[bytes.length - 1] ^= 1;
  writeFileSync(f, bytes);
  const changed = await ship(join(tmp, 'out3'), { from: other });
  check('one byte of one file changed gives another version, and another sw.js', changed.version !== version && readFileSync(join(tmp, 'out3/sw.js'), 'utf8') !== sw, `${version} then ${changed.version}`);

  // A folder that is not ship's own.
  const not = join(tmp, 'mine');
  mkdirSync(not);
  writeFileSync(join(not, 'notes.txt'), 'mine');
  let refused = '';
  try {
    await ship(not, { from: tree });
  } catch (e) {
    refused = e.message;
  }
  check('a folder that is not ship\'s own is refused by name and left as it was', refused.includes(not) && readdirSync(not).join() === 'notes.txt' && readFileSync(join(not, 'notes.txt'), 'utf8') === 'mine', refused);
  const empty = join(tmp, 'empty');
  mkdirSync(empty);
  let emptyOk = true;
  try {
    await ship(empty, { from: tree });
  } catch {
    emptyOk = false;
  }
  check('an empty folder, a missing one and one ship wrote are shipped into', emptyOk && (await ship(out1, { from: tree })).version === version);
  const sub = join(tmp, 'a/b/c');
  check('a folder several levels down that is missing is made', (await ship(sub, { from: tree })).count === made.count);
}

// ---- the manifest
{
  const manifest = JSON.parse(readFileSync(join(REPO, 'manifest.json'), 'utf8'));
  const missing = ['name', 'short_name', 'start_url', 'scope', 'display', 'icons'].filter((k) => !manifest[k]);
  check('the manifest has name, short_name, start_url, scope, display and icons', missing.length === 0, missing.join(', '));
  const addresses = [manifest.id, manifest.start_url, manifest.scope, ...(manifest.icons ?? []).map((i) => i.src)].filter((a) => a !== undefined);
  check('no address in it begins with /', addresses.length >= 5 && addresses.every((a) => !String(a).startsWith('/')), addresses.join(' '));
  const icons = manifest.icons ?? [];
  const has = (s, p) => icons.some((i) => i.sizes === s && (i.purpose ?? 'any').split(' ').includes(p));
  check('it has an icon of 192x192, one of 512x512 and a maskable one', has('192x192', 'any') && has('512x512', 'any') && has('512x512', 'maskable'));
  let sizes = 0;
  for (const i of icons) {
    const file = join(REPO, i.src);
    const png = existsSync(file) ? readFileSync(file) : null;
    const [w, h] = i.sizes.split('x').map(Number);
    const isPng = png && png.subarray(1, 4).toString() === 'PNG';
    const listed = Boolean(SHIPPED?.files[i.src]);
    if (isPng) sizes++;
    check(`${i.src} exists, is in the list, and is ${i.sizes}`, Boolean(isPng) && png.readUInt32BE(16) === w && png.readUInt32BE(20) === h && listed, isPng ? `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}` : 'no PNG');
  }
  reached('the manifest', sizes, 3);
}

// ---- the real worker
const SCOPE = 'https://example.test/games/sluice/';
const worker = await (async () => {
  if (!made) return null;
  const sw = readFileSync(join(out1, 'sw.js'), 'utf8');
  const bytesOf = (f) => readFileSync(join(out1, f));
  return { sw, bytesOf };
})();

if (worker) {
  const { sw, bytesOf } = worker;
  const files = Object.keys(SHIPPED.files);
  const own = `sluice-${version}`;
  const urlOf = (f) => SCOPE + f;

  // A world: the network is a map from address to [status, bytes]; the caches are maps of maps.
  const world = ({ net = {}, caches: kept = {} } = {}) => {
    const w = { listeners: {}, fetched: [], skipped: 0, claimed: 0, cachesMap: new Map(), net: new Map() };
    for (const f of files) w.net.set(urlOf(f), [200, bytesOf(f)]);
    for (const [u, v] of Object.entries(net)) v === null ? w.net.delete(u) : w.net.set(u, v);
    for (const [name, entries] of Object.entries(kept)) w.cachesMap.set(name, new Map(entries));
    const key = (r) => (typeof r === 'string' ? r : r.url);
    w.fetch = async (input, init) => {
      const u = key(input);
      w.fetched.push({ url: u, init });
      const hit = w.net.get(u);
      if (hit === 'throw') throw new TypeError('network down');
      if (!hit) return new Response('missing', { status: 404 });
      return new Response(hit[1], { status: hit[0] });
    };
    w.caches = {
      keys: async () => [...w.cachesMap.keys()],
      delete: async (n) => w.cachesMap.delete(n),
      has: async (n) => w.cachesMap.has(n),
      open: async (n) => {
        if (!w.cachesMap.has(n)) w.cachesMap.set(n, new Map());
        const m = w.cachesMap.get(n);
        return {
          put: async (r, res) => void m.set(key(r), Buffer.from(await res.arrayBuffer())),
          match: async (r) => (m.has(key(r)) ? new Response(m.get(key(r))) : undefined),
          delete: async (r) => m.delete(key(r)),
          keys: async () => [...m.keys()],
        };
      },
    };
    const self = {
      registration: { scope: SCOPE },
      location: new URL(SCOPE + 'sw.js'),
      addEventListener: (t, fn) => (w.listeners[t] = fn),
      skipWaiting: () => void w.skipped++,
      clients: { claim: () => void w.claimed++ },
    };
    const context = { self, caches: w.caches, fetch: w.fetch, crypto: webcrypto, Request, Response, URL, console };
    vm.runInNewContext(sw, context, { filename: 'sw.js' });
    w.run = async (type, event) => {
      let p;
      event.waitUntil = (x) => void (p = x);
      w.listeners[type]?.(event);
      await p;
    };
    w.install = () => w.run('install', {});
    w.activate = () => w.run('activate', {});
    w.ask = async (url, { method = 'GET', mode = 'cors' } = {}) => {
      w.asked = (w.asked ?? 0) + 1;
      let answer;
      let called = 0;
      w.listeners.fetch({ request: { url, method, mode }, respondWith: (p) => void (called++, (answer = p)) });
      return called ? { answered: true, res: await answer } : { answered: false };
    };
    return w;
  };
  const rejects = async (p) => {
    try {
      await p;
      return false;
    } catch {
      return true;
    }
  };
  const ownKept = (w) => w.cachesMap.get(own);

  console.log('-- the worker: install');
  let w = world();
  await w.install();
  const kept = ownKept(w);
  check('install keeps every listed file in a cache named sluice-<version>', Boolean(kept) && kept.size === files.length && files.every((f) => kept.has(urlOf(f))), `${kept?.size} of ${files.length}`);
  check('every file was fetched past the HTTP cache, relative to the scope', w.fetched.length === files.length && w.fetched.every((r) => r.init?.cache === 'reload' && r.url.startsWith(SCOPE)));
  check('install does not take over by itself', w.skipped === 0 && w.claimed === 0);
  reached('install', files.length, 100);

  const broken = {
    'one fetch fails': { [urlOf('src/game.js')]: 'throw' },
    'one file is a 404': { [urlOf('src/game.js')]: [404, Buffer.from('nope')] },
    'one file has the wrong hash': { [urlOf('src/game.js')]: [200, Buffer.from('not the file')] },
    'one file is missing from the network': { [urlOf('index.html')]: null },
  };
  for (const [what, net] of Object.entries(broken)) {
    const b = world({ net });
    const rejected = await rejects(b.install());
    check(`install rejects when ${what}, and leaves no cache of its version`, rejected && !b.cachesMap.has(own), `rejected ${rejected}, caches ${[...b.cachesMap.keys()].join(',') || 'none'}`);
  }
  {
    const b = world({ net: { [urlOf('src/game.js')]: [404, Buffer.from('nope')] }, caches: { 'sluice-old': [['x', Buffer.from('1')]] } });
    await rejects(b.install());
    check('a failed install leaves the old cache as it was', b.cachesMap.has('sluice-old') && b.cachesMap.get('sluice-old').size === 1);
  }

  console.log('-- the worker: activate');
  w = world({ caches: { 'sluice-0000000000000000': [['x', Buffer.from('1')]], 'sluice-ffffffffffffffff': [], 'other-cache': [['y', Buffer.from('2')]] } });
  await w.install();
  await w.activate();
  const names = [...w.cachesMap.keys()].sort();
  check('activate deletes every older sluice- cache', !names.includes('sluice-0000000000000000') && !names.includes('sluice-ffffffffffffffff'), names.join(' '));
  check('activate leaves a cache of another name and its own', names.includes('other-cache') && names.includes(own) && w.cachesMap.get('other-cache').size === 1, names.join(' '));
  check('activate does not claim the pages', w.claimed === 0 && w.skipped === 0);
  reached('activate', names.length, 2);

  console.log('-- the worker: fetch');
  const live = world();
  await live.install();
  // The network now says something else of the module, so that a cached answer is told from one.
  live.net.set(urlOf('src/main.js'), [200, Buffer.from('FROM THE NETWORK')]);
  live.net.set(urlOf('src/camera.js'), [200, Buffer.from('FROM THE NETWORK')]);
  const text = async (r) => Buffer.from(await r.res.arrayBuffer()).toString();
  const index = bytesOf('index.html').toString();
  const before = live.fetched.length;
  let r = await live.ask(urlOf('') + '?level=two&dry', { mode: 'navigate' });
  check('a navigation with a query is answered with the kept index.html, with no network', r.answered && (await text(r)) === index && live.fetched.length === before);
  r = await live.ask(urlOf('src/ghost.js'), { mode: 'navigate' });
  check('a navigation anywhere in the scope is the kept index.html', r.answered && (await text(r)) === index);
  r = await live.ask(urlOf(''));
  check("the scope's root is the kept index.html", r.answered && (await text(r)) === index);
  r = await live.ask(urlOf('src/main.js') + '?v=3');
  check('a listed module with a query is answered from the cache', r.answered && (await text(r)) === bytesOf('src/main.js').toString() && live.fetched.length === before);
  r = await live.ask(urlOf('icons/icon-192.png'));
  check('a listed file without a query is answered from the cache', r.answered && Buffer.compare(Buffer.from(await r.res.arrayBuffer()), bytesOf('icons/icon-192.png')) === 0);
  await (await live.caches.open(own)).delete(urlOf('src/camera.js'));
  r = await live.ask(urlOf('src/camera.js'));
  check('a listed file the cache has lost is answered from the network', r.answered && (await text(r)) === 'FROM THE NETWORK');
  r = await live.ask(urlOf('recordings'), { method: 'POST' });
  check('a POST to recordings is not answered', !r.answered);
  r = await live.ask(urlOf('src/main.js'), { method: 'POST' });
  check('a POST to a listed file is not answered', !r.answered);
  r = await live.ask('https://other.test/games/sluice/src/main.js');
  check('a file of another origin is not answered', !r.answered);
  r = await live.ask('https://other.test/games/sluice/', { mode: 'navigate' });
  check('a navigation of another origin is not answered', !r.answered);
  r = await live.ask(urlOf('CLAUDE.md'));
  check('a path that is not listed is not answered', !r.answered);
  r = await live.ask(urlOf('sw.js'));
  check('sw.js is not answered by itself', !r.answered);
  r = await live.ask('https://example.test/games/other/src/main.js');
  check('a path outside the scope is not answered', !r.answered);
  r = await live.ask('https://example.test/games/sluice-x/index.html', { mode: 'navigate' });
  check('a navigation to a folder that only begins like the scope is not answered', !r.answered);
  r = await live.ask('https://example.test/src/main.js');
  check('a listed name at the origin root, outside the scope, is not answered', !r.answered);
  reached('fetch', live.asked, 15);

  console.log('-- the worker: messages');
  const message = (w2, data, extra = {}) => {
    let threw = false;
    try {
      w2.listeners.message({ data, ...extra });
    } catch {
      threw = true;
    }
    return threw;
  };
  w = world();
  await w.install();
  check('{ sluice: "take" } calls skipWaiting', !message(w, { sluice: 'take' }) && w.skipped === 1);
  const got = [];
  const port = { postMessage: (m) => got.push(['port', m]) };
  const source = { postMessage: (m) => got.push(['source', m]) };
  message(w, { sluice: 'version' }, { ports: [port], source });
  check('{ sluice: "version" } is answered on the port when there is one', got.length === 1 && got[0][0] === 'port' && got[0][1].sluice === 'version' && got[0][1].version === version && w.skipped === 1, JSON.stringify(got));
  got.length = 0;
  message(w, { sluice: 'version' }, { ports: [], source });
  check('and on the source when there is not', got.length === 1 && got[0][0] === 'source' && got[0][1].version === version, JSON.stringify(got));
  check('with neither, nothing throws', !message(w, { sluice: 'version' }, {}));
  const rubbish = [undefined, null, 0, 5, 'take', '', true, [], ['take'], {}, { sluice: 'nope' }, { sluice: {} }, { sluice: null }, { sluice: ['take'] }, { take: 1 }, () => 1, Symbol('x'), new Date(0)];
  const skippedBefore = w.skipped;
  got.length = 0;
  const threw = rubbish.filter((d) => message(w, d, { ports: [port], source }));
  check('rubbish of every shape is ignored without throwing, answered with nothing and takes nothing', threw.length === 0 && got.length === 0 && w.skipped === skippedBefore, `${rubbish.length} shapes`);
  reached('messages', rubbish.length, 10);
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
