// The release: a folder made from the tree, which is all that is published and all that a device keeps.
//
// The repo is served whole by the dev server and, until this, was published whole: CLAUDE.md, plans/
// and tools/ were on the live site. A release is the page, the manifest, the icons, the picture, every
// module of src/ but the worker's own source, and sw.js, and nothing else. sw.js is `const SHIP =
// <the list, each file by its sha-256, and a version over them all>;` and then src/worker.js as it is,
// so the worker's bytes change whenever any shipped file does, which is what makes a browser fetch it
// as a new worker and the worker fetch the files again. The list is read from the tree each time: a
// new level or module is in the next release unasked. Without this a device would keep a half of one
// release and a half of another, or keep nothing and fail offline.
//
//   node tools/ship.mjs [folder]    writes the release (dist at the repo root if no folder is said)
//
// Only Node APIs that Node 20 has are used, as Netlify's build runs this. The folder is emptied first
// only if it is missing, empty, or one this wrote (its sw.js begins with the constant): any other
// is refused by name, so a mistyped folder is never wiped.
import './steady.mjs';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const MARK = 'const SHIP = ';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Every file under a folder, as paths with / from it, in no order.
const walk = (dir, base = dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name), base) : [join(dir, e.name).slice(base.length + 1).split('\\').join('/')]));

// What goes in a release, from a tree: the paths, sorted.
export function listShipped(from = REPO) {
  const found = ['index.html', 'manifest.json'];
  for (const f of walk(join(from, 'icons'))) found.push(`icons/${f}`);
  for (const f of walk(join(from, 'art'))) found.push(`art/${f}`);
  for (const f of walk(join(from, 'src'))) if (f.endsWith('.js') && f !== 'worker.js') found.push(`src/${f}`);
  return found.filter((f) => f.split('/').pop() !== '.DS_Store').sort();
}

// Whether a folder may be written over: missing, empty, or one this wrote.
function mayEmpty(to) {
  if (!existsSync(to)) return true;
  if (!statSync(to).isDirectory()) return false;
  if (!readdirSync(to).length) return true;
  const sw = join(to, 'sw.js');
  if (!existsSync(sw)) return false;
  const fd = openSync(sw, 'r');
  const head = Buffer.alloc(MARK.length);
  readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  return head.toString() === MARK;
}

export async function ship(to, { from = REPO } = {}) {
  from = resolve(from);
  to = resolve(to);
  if (!mayEmpty(to)) throw new Error(`ship: ${to} is not empty and is not a folder ship wrote, so it is left as it is`);
  for (const need of ['index.html', 'manifest.json', 'src/worker.js']) if (!existsSync(join(from, need))) throw new Error(`ship: ${join(from, need)} is not there`);
  const paths = listShipped(from);
  const bytes = new Map(paths.map((p) => [p, readFileSync(join(from, p))]));
  const files = Object.fromEntries(paths.map((p) => [p, sha(bytes.get(p))]));
  const all = createHash('sha256');
  for (const p of paths) all.update(p).update('\0').update(bytes.get(p)).update('\0');
  const version = all.digest('hex').slice(0, 16);
  const sw = Buffer.concat([Buffer.from(`${MARK}${JSON.stringify({ version, files })};\n`), readFileSync(join(from, 'src/worker.js'))]);
  rmSync(to, { recursive: true, force: true });
  for (const p of paths) {
    mkdirSync(dirname(join(to, p)), { recursive: true });
    writeFileSync(join(to, p), bytes.get(p));
  }
  writeFileSync(join(to, 'sw.js'), sw);
  return { version, count: paths.length + 1, bytes: [...bytes.values()].reduce((n, b) => n + b.length, 0) + sw.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const to = process.argv[2] ?? join(REPO, 'dist');
  const began = Date.now();
  try {
    const r = await ship(to);
    console.log(`shipped ${r.count} files, ${r.bytes} bytes, version ${r.version}, to ${to} in ${Date.now() - began} ms`);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
