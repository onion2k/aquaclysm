// Imported first by every tool, so that a tool which has printed its last line also exits.
//
// Node 23.4 can hang for ever in `process.exit()`: if V8's background compiler (Maglev) is in the
// middle of a job on another thread, the main thread waits to join that thread while that thread
// waits on the main one. Under load it took one run in thirty of tools/jet.mjs (4 of 120, twelve at
// once), and it once held the full check at tools/kinds/mural.mjs for half an hour. With Maglev off
// it took none of 480. The tools lose nothing by it: the slower compiler and the optimiser are left.
//
//   node tools/steady.mjs    says which tools do not import this first, and fails if any
import v8 from 'node:v8';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, relative, dirname } from 'node:path';

v8.setFlagsFromString('--no-maglev');

// Every file a person or a script runs with `node`: the tools, the kinds' checks, the wander's. A
// file under tools/ that the page loads (a made-up level, a made-up kind) is not one, and must not
// import this: the page has no `node:v8`, and the level would never load. Those are the files some
// tool hands to the page by name, as `from: 'tools/…'` or as a kind's, picture's or effect's file.
const all = (root) => {
  const mjs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /\.m?js$/.test(e.name)).map((e) => join(dir, e.name));
  const dirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => join(dir, e.name));
  return [...mjs(root), ...dirs(root).flatMap((d) => [...mjs(d), ...dirs(d).flatMap(mjs)])];
};
export function forThePage(root = dirname(fileURLToPath(import.meta.url))) {
  const named = new Set();
  for (const f of all(root)) for (const m of readFileSync(f, 'utf8').matchAll(/\b[a-z]+:\s*'(tools\/[^']+\.m?js)'/g)) named.add(join(root, '..', m[1]));
  return named;
}
export function tools(root = dirname(fileURLToPath(import.meta.url))) {
  const page = forThePage(root);
  return all(root).filter((f) => f.endsWith('.mjs') && !f.endsWith('steady.mjs') && !f.includes(join(root, 'plays')) && !page.has(f));
}

// What a tool's first import must be, from where it is.
export const line = (file, root = dirname(fileURLToPath(import.meta.url))) => {
  const rel = relative(dirname(file), join(root, 'steady.mjs')).replace(/\\/g, '/');
  return `import '${rel.startsWith('.') ? rel : `./${rel}`}';`;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const missing = tools().filter((f) => readFileSync(f, 'utf8').split('\n').find((l) => /^import\b/.test(l)) !== line(f));
  for (const f of missing) console.log(`FAIL ${relative(process.cwd(), f)} does not begin its imports with ${line(f)}`);
  // And the other way: a file the page is handed must not import this, or the page cannot load it.
  const wrong = [...forThePage()].filter((f) => /steady\.mjs'/.test(readFileSync(f, 'utf8')));
  for (const f of wrong) console.log(`FAIL ${relative(process.cwd(), f)} is loaded by the page and imports steady.mjs, which the page cannot`);
  missing.push(...wrong);
  console.log(missing.length ? `\n${missing.length} tools could hang as they exit` : `every tool (${tools().length}) turns the background compiler off before anything else`);
  process.exitCode = missing.length ? 1 : 0;
}
