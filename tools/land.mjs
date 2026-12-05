// What a change waits for before it lands: the quick check, and then the checks that hold the
// files it touched (tools/touched.js says which), the ones with the real liquid on the GPU. It
// says how long each took. The full check, on the CPU adapter, is run only when the user asks.
//
//   node tools/land.mjs               what has changed since origin/main, committed or not, checked
//   node tools/land.mjs --list        says what would run and which file asked for it, and runs nothing
//   node tools/land.mjs --against ref what has changed since that commit, not origin/main
//   node tools/land.mjs --all         every check, whatever has changed
//   node tools/land.mjs file ...      as if those files had changed
//   node tools/land.mjs --check       checks the map itself, in Node: the quick check runs this
//
// One run at a time on a machine: a second waits for the first, since two starve each other.
//
// It exits non-zero when anything fails. A quick check that fails stops it there; after that
// every check asked for is run, so one run says everything that is wrong.
import './steady.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SOFT, catalogue, liquidKinds, needs } from './touched.js';
import { EVERY } from '../src/levels/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const FLAGS = ['--list', '--all', '--check', '--against'];
const named = argv.filter((a, i) => !FLAGS.includes(a) && argv[i - 1] !== '--against');

if (flag('--check')) process.exit(checkMap());

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const lines = (s) => s.split('\n').filter(Boolean);

// What has changed: everything that differs from where this work left `against`, committed,
// staged or not, and every new file git has not been told to ignore.
function changed(against) {
  const base = git('merge-base', 'HEAD', against);
  return { base, files: [...new Set([...lines(git('diff', '--name-only', '--no-renames', base)), ...lines(git('ls-files', '--others', '--exclude-standard'))])].sort() };
}

const all = catalogue();
let files = named;
let from = 'the files named';
if (flag('--all')) from = 'every check asked for';
else if (!named.length) {
  const against = value('--against') ?? 'origin/main';
  const c = changed(against);
  files = c.files;
  from = `${files.length} file${files.length === 1 ? '' : 's'} changed since ${against} (${c.base.slice(0, 7)})`;
}
// `--all` is every check but the first-time player's, which a level's own file asks for (tools/touched.js says why).
const asked = flag('--all') ? { runs: Object.keys(all).filter((n) => !n.startsWith('novice:')), why: new Map(), rule: new Map(), unknown: [] } : needs(files);

console.log(`-- ${from}`);
for (const f of files) console.log(`   ${f}   (${asked.rule.get(f)})`);
if (asked.unknown.length) console.log(`   NOT KNOWN to tools/touched.js, so every check is run: ${asked.unknown.join(', ')}`);
console.log(`-- what runs: the quick check${asked.runs.length ? `, then ${asked.runs.join(', ')}` : ', and nothing more'}`);
for (const n of asked.runs) {
  const by = asked.why.get(n);
  console.log(`   ${n}   ${all[n].env ? `${Object.entries(all[n].env).map(([k, v]) => `${k}=${v}`).join(' ')} ` : ''}node ${all[n].file} ${all[n].args.join(' ')}${by ? `   (for ${by.slice(0, 3).join(', ')}${by.length > 3 ? ` and ${by.length - 3} more` : ''})` : ''}`);
}
if (flag('--list')) process.exit(0);

// One landing run at a time on this machine. Two at once, with a builder's plays beside them, failed
// checks that were right (2026-11-15: the scales' thaw came level in 88 seconds for 60, and level
// three's pilot missed a jump, both green when run alone): on the GPU at four times speed a starved
// page falls behind its own liquid. A second run waits here, before anything is timed.
const { softSlot } = await import('./browser.mjs');
await softSlot({ dir: join(tmpdir(), 'sluice-land'), slots: 1, say: () => console.log('-- another landing run has this machine: waiting for it to finish') });

const took = [];
// Each check is handed the environment it names, and `SLUICE_GL` empty where it names none: a landing run begun with it set (to play
// something on WebGL2 by hand) would otherwise put every check on that liquid.
const run = (name, cmd, args, env = {}) => {
  console.log(`\n== ${name}`);
  const t = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env: { ...process.env, SLUICE_GL: '', ...env } });
  const ok = r.status === 0;
  took.push({ name, ok, s: (Date.now() - t) / 1000 });
  return ok;
};
const span = (s) => (s < 90 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);

if (run('the quick check', 'npm', ['run', '-s', 'check'])) for (const n of asked.runs) run(n, process.execPath, [all[n].file, ...all[n].args], all[n].env);

console.log('\n-- what it took');
for (const t of took) console.log(`   ${t.ok ? 'ok  ' : 'FAIL'} ${span(t.s).padStart(12)}   ${t.name}`);
const bad = took.filter((t) => !t.ok);
const left = took[0].ok ? 0 : asked.runs.length;
console.log(`   ${span(took.reduce((a, t) => a + t.s, 0))} in all`);
console.log(bad.length ? `\nFAILED: ${bad.map((t) => t.name).join(', ')}${left ? `; ${left} not run` : ''}` : '\nall held: this may land.');
process.exit(bad.length ? 1 : 0);

// The map, checked with made-up changes and made-up levels, and against the full check's own
// list: a tool the full check runs that the map could never ask for would be a check small
// changes never meet.
function checkMap() {
  let failed = 0;
  const check = (name, ok, detail = '') => {
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
  };
  const made = { kinds: ['rime', 'ice', 'routing'], levels: ['one', 'two', 'three'], has: { rime: new Set(['two']), flap: new Set(['three']), gem: new Set(['one', 'three']) } };
  const runs = (...f) => needs(f, made).runs;
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // Everything: every check but the first-time player's, which only a level's own file asks for.
  const every = Object.keys(catalogue(made)).filter((n) => !n.startsWith('novice:'));

  console.log('-- what a change asks for');
  check('words ask for nothing beyond the quick check', same(runs('README.md', 'CLAUDE.md', 'plans/great.md'), []));
  check("a level asks for its own play and no other level's", runs('src/levels/three.js').includes('play:three') && !runs('src/levels/three.js').some((n) => n.startsWith('play:') && n !== 'play:three'), runs('src/levels/three.js').join(' '));
  check("a level asks what a first-time player would find in it, and in no other level, and nothing else asks that of any", runs('src/levels/three.js').filter((n) => n.startsWith('novice:')).join() === 'novice:three' && ![...runs('src/game.js'), ...runs('tools/plays/two.mjs'), ...runs('src/never-heard-of.js')].some((n) => n.startsWith('novice:')), runs('src/levels/three.js').join(' '));
  check('a play asks for itself alone', same(runs('tools/plays/two.mjs'), ['play:two']), runs('tools/plays/two.mjs').join(' '));
  check('a kind asks for its check on the liquid and the play of each level that has one', same(runs('src/parts/rime.js'), ['kind:rime', 'play:two']), runs('src/parts/rime.js').join(' '));
  check("a kind checked at another's rig asks for that one", same(runs('src/pictures/flap.js'), ['kind:routing', 'play:three']), runs('src/pictures/flap.js').join(' '));
  check('a kind with no check on the liquid asks for the plays that have it', same(runs('src/effects/gem.js'), ['play:one', 'play:three']), runs('src/effects/gem.js').join(' '));
  check('the light asks for the lighting check and for no play', runs('src/post.js').includes('lens') && !runs('src/post.js').some((n) => n.startsWith('play:')), runs('src/post.js').join(' '));
  check('a menu asks for every page tool, the help one among them', ['house', 'settings', 'phone', 'pad', 'help', 'kept', 'pilot', 'panel', 'hear'].every((n) => runs('src/shell.js').includes(n)), runs('src/shell.js').join(' '));
  check('the heart of the game asks for everything', same(runs('src/game.js'), every) && same(runs('src/liquid.js'), every) && same(runs('tools/browser.mjs'), every));
  const stray = needs(['src/never-heard-of.js', 'README.md'], made);
  check('a file the map does not know asks for everything, and is named', same(stray.runs, every) && same(stray.unknown, ['src/never-heard-of.js']), stray.unknown.join(' '));
  check('the colours of the liquids ask for the mixing check, and the vessels that want one for the kinds and the plays', runs('src/palette.js').includes('mixing') && runs('tools/mixing.mjs').join() === 'mixing' && ['kind:rime', 'play:two', 'mixing'].every((n) => runs('src/parts/liquids.js').includes(n)), runs('src/parts/liquids.js').join(' '));
  check('the recorder asks for every page tool and one play, and its checks in Node for nothing more', same(runs('src/record.js'), ['house', 'settings', 'phone', 'pad', 'kept', 'watch', 'offline', 'pilot', 'panel', 'hear', 'fault', 'help', 'hints', 'story', 'play:one']) && same(runs('tools/watch.mjs', 'tools/watch/find.js', 'tools/watch/check.mjs', 'tools/watch/corpus/v1.json'), []), runs('src/record.js').join(' '));
  check('the worker, the tool that ships it, the page that keeps itself and its check in a page ask for the page check of the release alone', ['src/worker.js', 'src/offline.js', 'tools/ship.mjs', 'tools/offline/dry.mjs'].every((f) => same(runs(f), ['offline'])), runs('src/worker.js', 'src/offline.js').join(' '));
  check("the release's check in Node and netlify.toml ask for nothing beyond the quick check", same(runs('tools/offline.mjs', 'netlify.toml'), []), runs('tools/offline.mjs', 'netlify.toml').join(' '));
  check("a page, the shell's wiring and what every check is run with ask for the release's page check", ['index.html', 'src/main.js', 'serve.mjs', 'tools/browser.mjs', 'package.json'].every((f) => runs(f).includes('offline')), runs('index.html').join(' '));
  check('the rule of a fault asks for its own check, the front of house and a phone, and its check asks for itself on both liquids', same(runs('src/fault.js'), ['house', 'phone', 'fault']) && same(runs('tools/fault.mjs'), ['fault', 'gl:fault']) && runs('index.html').includes('fault') && runs('src/hud.js').includes('fault'), runs('src/fault.js').join(' '));
  check("the recording's check in a page asks for itself alone", same(runs('tools/watch/dry.mjs'), ['watch']), runs('tools/watch/dry.mjs').join(' '));
  const gl = Object.keys(catalogue(made)).filter((n) => n.startsWith('gl:'));
  const realGL = Object.keys(catalogue()).filter((n) => n.startsWith('gl:'));
  check('the liquid on WebGL2 asks for every check of it, and no other', same(runs('src/liquidgl.js'), gl) && gl.length >= 5, runs('src/liquidgl.js').join(' '));
  check('and they are its bench twice, its water held to WebGPU\'s, its lost context, its picture and four plays', same(realGL, ['gl:liquid', 'gl:liquid:half', 'gl:same', 'gl:fault', 'gl:lens', 'gl:pictures', 'gl:play:one', 'gl:play:seven', 'gl:play:twelve', 'gl:play:fourteen']), realGL.join(' '));
  check('a check on WebGL2 says so by its flag or by SLUICE_GL, and the rest name no environment', realGL.every((n) => { const c = catalogue()[n]; return c.args.some((a) => a.startsWith('--gl') || a === '--same') || c.file === 'tools/same.mjs' || c.env?.SLUICE_GL === '1'; }) && Object.entries(catalogue()).every(([n, c]) => n.startsWith('gl:') || !c.env), realGL.join(' '));
  check('the tool that holds the two liquids to each other asks for itself alone, and the bench and the fault check for theirs on both', same(runs('tools/same.mjs'), ['gl:same']) && same(runs('tools/liquid.mjs'), ['liquid', 'gl:liquid', 'gl:liquid:half']) && same(runs('tools/fault.mjs'), ['fault', 'gl:fault']), runs('tools/fault.mjs').join(' '));
  check('the heart of the game asks for the checks on WebGL2 with the rest', gl.every((n) => runs('src/game.js').includes(n)));
  check('the post pass on WebGL2 asks for what the one on WebGPU asks for and for the lens check on WebGL2, and so does what both read, and the lens check for both; each pass, and the check, asks for the two pictures held alike', ['src/postgl.js', 'src/postlook.js'].every((f) => same(runs(f), ['house', 'phone', 'panel', 'lens', 'tall', 'mixing', 'gl:lens', 'gl:pictures']) && same(runs(f).filter((n) => n !== 'gl:lens'), runs('src/post.js'))) && !runs('src/post.js').includes('gl:lens') && runs('src/post.js').includes('gl:pictures') && !runs('src/draw.js').includes('gl:pictures') && same(runs('tools/lens.mjs'), ['lens', 'gl:lens', 'gl:pictures']), runs('src/postgl.js').join(' '));
  check('the tool every play runs in asks for every play, and those on WebGL2', same(runs('tools/play.mjs'), ['play:one', 'play:two', 'play:three', 'gl:play:one']), runs('tools/play.mjs').join(' '));
  check('what several files ask for is asked once, in the order of the list', same(runs('tools/plays/two.mjs', 'src/parts/rime.js', 'tools/plays/two.mjs'), ['kind:rime', 'play:two']));

  console.log('-- the list of checks');
  const real = catalogue();
  const full = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.full;
  const inFull = [...full.matchAll(/node (tools\/[\w/]+\.mjs)/g)].map((m) => m[1]);
  const files = new Set(Object.values(real).map((c) => c.file));
  const missing = inFull.filter((f) => !files.has(f));
  check('every tool the full check runs can be asked for here', inFull.length >= 10 && missing.length === 0, missing.join(' ') || `${inFull.length} tools`);
  check("and every kind's check on the liquid, as the full check runs them", full.includes('tools/kinds/*/liquid.mjs') && liquidKinds().length >= 7 && liquidKinds().every((k) => real[`kind:${k}`]), liquidKinds().join(' '));
  check('every level in the registry has a play that can be asked for', EVERY.every((l) => real[`play:${l.id}`]), EVERY.map((l) => l.id).join(' '));
  const onGpu = (n) => Boolean(real[n]?.args.includes('--gpu'));
  check('the liquid checks run on the GPU, but for the ones not steady there', ['liquid', 'lens', ...EVERY.map((l) => `play:${l.id}`), ...liquidKinds().filter((k) => !SOFT.includes(k)).map((k) => `kind:${k}`)].every(onGpu) && SOFT.every((k) => real[`kind:${k}`] && !onGpu(`kind:${k}`)), `on the CPU adapter: ${SOFT.join(', ') || 'none'}`);

  console.log(failed ? `\n${failed} FAILED` : '\nall held');
  return failed ? 1 : 0;
}
