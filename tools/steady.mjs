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

// Every file a person or a script runs with `node`: the tools, the kinds' checks, the wander's.
export function tools(root = dirname(fileURLToPath(import.meta.url))) {
  const mjs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.mjs')).map((e) => join(dir, e.name));
  const dirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => join(dir, e.name));
  return [...mjs(root), ...dirs(root).flatMap((d) => [...mjs(d), ...dirs(d).flatMap(mjs)])].filter((f) => !f.endsWith('steady.mjs') && !f.includes(`${join(root, 'plays')}`));
}

// What a tool's first import must be, from where it is.
export const line = (file, root = dirname(fileURLToPath(import.meta.url))) => {
  const rel = relative(dirname(file), join(root, 'steady.mjs')).replace(/\\/g, '/');
  return `import '${rel.startsWith('.') ? rel : `./${rel}`}';`;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const missing = tools().filter((f) => readFileSync(f, 'utf8').split('\n').find((l) => /^import\b/.test(l)) !== line(f));
  for (const f of missing) console.log(`FAIL ${relative(process.cwd(), f)} does not begin its imports with ${line(f)}`);
  console.log(missing.length ? `\n${missing.length} tools could hang as they exit` : `every tool (${tools().length}) turns the background compiler off before anything else`);
  process.exitCode = missing.length ? 1 : 0;
}
