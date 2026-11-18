// The dev server's end of a recording, in Node with no browser: what `POST /recordings` keeps and
// what it refuses. A good recording is written to `<folder>/<id>.json` over the last of that id, a
// body that is too long, not JSON, rubbish or named for a path is refused with its reason and
// nothing written, a folder that already holds 500 recordings takes no new one, and a server
// started with no folder (as every tool starts it) answers 204 and writes nothing. The endpoint is
// reachable by whoever reaches the server, so each of these is a thing a stranger could try.
//
//   node tools/watch/server.mjs
import '../steady.mjs';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../../serve.mjs';
import { buildLevel } from '../../src/level.js';
import { createGame, step, PROBES } from '../../src/game.js';
import { T } from '../../src/tuning.js';
import { createRecording } from '../../src/record.js';
import { cleanRecording } from '../bound.js';

let failed = 0;
let ran = 0;
const check = (name, ok, detail = '') => {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const ID = '2026-11-15T14-03-22-k3f9';
const FACTS = { input: 'keys', view: [1280, 720], liquid: 'dry', quality: 1 };
const zero = new Float32Array(PROBES * 4);

// A recording made by the real recorder: level one, stood and then walked right, some dozens of steps.
function made(id = ID, steps = 90) {
  const rec = createRecording({ id, began: 1000, facts: FACTS });
  const g = createGame(buildLevel('one'));
  rec.begin(g, 1000);
  for (let n = 0; n < steps; n++) {
    const input = n < 30 ? {} : { right: true };
    step(g, input, zero, zero, T.step);
    rec.sample(g, input);
  }
  rec.end('menu', 5000);
  return JSON.parse(JSON.stringify(rec.finish()));
}

// A folder of its own for each part of the check, with a parent that must stay as it was.
const made_dirs = [];
const fresh = () => {
  const parent = mkdtempSync(join(tmpdir(), 'sluice-watch-server-'));
  made_dirs.push(parent);
  return { parent, dir: join(parent, 'recordings') };
};
const json = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);
const all = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : []);

// The checkout's own recordings/, where `node serve.mjs` keeps a player's sessions: this check never
// writes there, and it may well hold some, so it is held to being as it was found.
const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const REAL = join(ROOT, 'recordings');
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const realBefore = existsSync(REAL) ? readdirSync(REAL).sort() : [];
const servers = [];
const start = async (recordings) => {
  const server = await serve(0, { recordings });
  servers.push(server);
  const base = `http://localhost:${server.address().port}`;
  const post = async (body, path = '/recordings') => {
    const res = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    const text = await res.text();
    let said = null;
    try {
      said = JSON.parse(text);
    } catch {}
    return { status: res.status, said, text };
  };
  return { base, post, get: (path) => fetch(base + path) };
};

try {
  const { parent, dir } = fresh();
  const s = await start(dir);
  const good = made();

  // A good recording is kept.
  const first = await s.post(good);
  check('a good recording is kept: 200 and { kept: true }', first.status === 200 && first.said?.kept === true, `${first.status} ${first.text}`);
  check('it is a file named by its id, and the only one', json(dir).join() === `${ID}.json`, json(dir).join());
  const back = cleanRecording(JSON.parse(readFileSync(join(dir, `${ID}.json`), 'utf8')));
  check('the file reads back through cleanRecording, not refused, and is the recording posted', !back.refused && JSON.stringify(back.recording) === JSON.stringify(cleanRecording(good).recording), back.refused);
  check('no temporary file is left in the folder', all(dir).join() === `${ID}.json`, all(dir).join());

  // The same id again is written over.
  const longer = made(ID, 150);
  const second = await s.post(longer);
  const now = cleanRecording(JSON.parse(readFileSync(join(dir, `${ID}.json`), 'utf8'))).recording;
  check('the same id again overwrites: still one file, with the newer content', second.status === 200 && json(dir).length === 1 && now.runs[0].samples.length > good.runs[0].samples.length, `${good.runs[0].samples.length} then ${now.runs[0].samples.length} characters`);

  // What is in the file is the cleaned recording, not the body.
  const extra = made('2026-11-15T15-00-00-abcd');
  extra.secret = 'x'.repeat(50);
  extra.facts.userAgent = 'somebody';
  extra.runs[0].note = 'also';
  const third = await s.post(extra);
  const file = readFileSync(join(dir, '2026-11-15T15-00-00-abcd.json'), 'utf8');
  check('extra keys in the body are not in the file', third.status === 200 && !/secret|userAgent|somebody|also/.test(file));

  // Refusals write nothing.
  const before = all(dir).join();
  const notJson = await s.post('{ this is not json');
  check('a body that is not JSON is 400', notJson.status === 400 && typeof notJson.said?.refused === 'string', `${notJson.status} ${notJson.text}`);
  const badVersion = { ...made('2026-11-15T16-00-00-zzzz'), v: 2 };
  const rubbish = await s.post(badVersion);
  check('rubbish (a bad version) is 400, with the refusal and its sentence', rubbish.status === 400 && /version/.test(rubbish.said?.refused ?? ''), rubbish.text);
  check('and neither wrote anything', all(dir).join() === before && !existsSync(join(dir, '2026-11-15T16-00-00-zzzz.json')), all(dir).join());

  // An id that is a path.
  const climb = { ...made(), id: '../../x' };
  const climbed = await s.post(climb);
  const climbDeep = await s.post({ ...made(), id: '../../../../../../../../tmp/sluice-watch-escape' });
  check('an id with a path in it is refused: 400', climbed.status === 400 && climbDeep.status === 400 && /id/.test(climbed.said?.refused ?? ''), `${climbed.status} ${climbDeep.status} ${climbed.text}`);
  check('and nothing is written outside the folder, in its parent or above it', all(parent).join() === 'recordings' && !existsSync(join(dirname(parent), 'x.json')) && !existsSync(join(dirname(parent), 'x')) && !existsSync('/tmp/sluice-watch-escape.json') && all(dir).join() === before, all(parent).join());

  // A request path that is not /recordings does not reach the endpoint.
  const elsewhere = await s.post(good, '/recordings/../../x.json');
  check('a post to any other path writes nothing', elsewhere.status !== 200 && all(dir).join() === before, `${elsewhere.status}`);

  // Too long.
  const huge = `{"v":1,"pad":"${'x'.repeat(4 * 1024 * 1024 + 10)}"}`;
  let big = null;
  try {
    big = await s.post(huge);
  } catch (e) {
    big = { status: `threw ${e.cause?.code ?? e.message}` };
  }
  check('a body over 4 MB is 413', big.status === 413, `${big.status} ${big.text ?? ''}`);
  check('and nothing is written', all(dir).join() === before);
  // And the server is still there for the next.
  const after = await s.post(made('2026-11-15T17-00-00-aaaa'));
  check('and the server goes on taking recordings after it', after.status === 200, `${after.status}`);

  // The folder is made when it is first needed, and not before.
  const lone = fresh();
  const t = await start(lone.dir);
  await t.post('{ no');
  await t.post({ ...good, v: 0 });
  check('a folder that is not there is not made by a refusal', !existsSync(lone.dir));
  const made1 = await t.post(good);
  check('and is made for the first recording kept', made1.status === 200 && json(lone.dir).join() === `${ID}.json`, `${made1.status}`);

  // The folder is full.
  const full = fresh();
  mkdirSync(full.dir);
  const small = JSON.stringify(cleanRecording({ ...good, runs: [] }).recording);
  for (let i = 0; i < 500; i++) writeFileSync(join(full.dir, `2026-11-15T10-00-00-${String(i).padStart(4, '0')}.json`), small);
  const u = await start(full.dir);
  const over = await u.post(good);
  check('the 501st different id is refused: 507 and its reason', over.status === 507 && typeof over.said?.refused === 'string', `${over.status} ${over.text}`);
  check('and nothing is written: 500 files, and not that one', json(full.dir).length === 500 && !existsSync(join(full.dir, `${ID}.json`)), `${json(full.dir).length} files`);
  const known = { ...good, id: '2026-11-15T10-00-00-0042' };
  const again = await u.post(known);
  const rewritten = cleanRecording(JSON.parse(readFileSync(join(full.dir, '2026-11-15T10-00-00-0042.json'), 'utf8'))).recording;
  check('an id already there is still kept when the folder is full', again.status === 200 && json(full.dir).length === 500 && rewritten.runs.length === 1, `${again.status}`);

  // A server with no folder.
  const bare = fresh();
  const n = await start(null);
  const none = await n.post(good);
  check('a server with no folder answers 204 and says nothing', none.status === 204 && none.text === '', `${none.status}`);
  check('and writes nothing anywhere', all(bare.parent).length === 0 && same(all(REAL), realBefore), `${all(REAL).length} files in the checkout's own recordings/, ${realBefore.length} before`);

  // What is served.
  const home = await s.get('/');
  const text = await home.text();
  check('GET / still serves the page', home.status === 200 && /<html/i.test(text) && home.headers.get('content-type') === 'text/html');
  const peek = await s.get(`/recordings/${ID}.json`);
  check('GET /recordings/<id>.json serves nothing of the folder kept (it is outside the served root, so it is a 404 as any other file not there)', peek.status === 404, `${peek.status}`);
  // A folder inside what is served, as `node serve.mjs` keeps its own: what a player did is posted
  // there and never handed back out, to a tunnel's passers-by or anyone else.
  const inside = join(ROOT, 'tmp', `watch-server-${process.pid}`);
  made_dirs.push(inside);
  const w = await start(inside);
  const keptIn = await w.post(good);
  const out = await w.get(`/tmp/watch-server-${process.pid}/${ID}.json`);
  check('a folder inside what is served keeps a recording and serves none of it back', keptIn.status === 200 && json(inside).length === 1 && out.status === 404, `post ${keptIn.status}, get ${out.status}`);
  const beside = await w.get('/package.json');
  check('and still serves what is beside it', beside.status === 200, `${beside.status}`);
  const list = await s.get('/recordings');
  check('GET /recordings is not the endpoint: a 404, as before', list.status === 404, `${list.status}`);
} finally {
  for (const server of servers) {
    server.closeAllConnections?.();
    server.close();
  }
  for (const d of made_dirs) rmSync(d, { recursive: true, force: true });
}

check('at least 12 checks ran', ran >= 12, `${ran}`);
console.log(failed ? `\n${failed} FAILED` : `\nwatch server: all ${ran} held`);
process.exit(failed ? 1 : 0);
