// Keeping a play at a stage and beginning it again there, checked in Node, before any page is opened:
// a game kept and read back as the page reads it (tools/kept/page.js) and put back with `restore` is
// the same game, and stays the same for a hundred steps of both; the particles read back are the
// particles kept, bit for bit; a digest of the level moves when the level does and only then; and
// `node tools/play.mjs --from` refuses a stage the play has no beat at by name, with the stages it has,
// says how to keep when nothing is kept, and says plainly that a kept state is stale. And the plays
// are of the shape tools/beats.js runs, each beat at a stage of its level. In the quick check:
//
//   node tools/kept/check.mjs
import '../steady.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildLevel, seedParticles, TILE } from '../../src/level.js';
import { createGame, step, snapshot, restore, PROBES } from '../../src/game.js';
import { T } from '../../src/tuning.js';
import { toPlain } from '../wander/plain.js';
import { readKept, toBase64, fromBase64 } from './page.js';
import { digestOf, fileName, levelChanges, planFrom, sayLevelChanges } from './keep.js';
import { loadPlay } from '../beats.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const root = fileURLToPath(new URL('../../', import.meta.url));

// The controls for step k of a made-up run: walk, burn, drift, so that the parts have work to do.
const controls = (k) => ({ right: k % 300 < 120, left: k % 300 > 220, jet: k % 40 < 14 });
// Made-up readings, the same for both games at the same step: every box reads a little water, more
// as the run goes on, so that what fills fills and what counts counts.
const readings = (k) => {
  const s = new Float32Array(PROBES * 4);
  for (let i = 0; i < PROBES; i++) s[i * 4] = (k * 7 + i * 131) % 3000;
  return s;
};
const stepOn = (g, k) => {
  const s = readings(k);
  step(g, controls(k), s, s, T.step);
};
const text = (g) => toPlain(snapshot(g));

for (const id of ['one', 'two']) {
  const level = buildLevel(id);
  const g = createGame(level);
  // Set down somewhere with something to do, and run on for twenty seconds of the game.
  const thin = level.parts.find((p) => p.kind === 'ice') ?? level.parts.find((p) => p.kind === 'valve');
  if (thin) Object.assign(g.player, { x: (thin.x + 2) * TILE, y: (thin.y - 2) * TILE });
  let k = 0;
  for (; k < 1200; k++) stepOn(g, k);
  // Kept as the page keeps it, as text through a file, and read back as the page reads it.
  const kept = JSON.parse(JSON.stringify({ snapshot: toPlain({ snapshot: snapshot(g), level: g.level }), particles: toBase64(new Float32Array(6)), sensors: [], seen: [], splits: [], log: [] }));
  const back = readKept(kept, level);
  // Put back as the page puts it back: a fresh game of the level, restored.
  const h = createGame(level);
  restore(h, back.snapshot);
  const same0 = text(h) === text(g);
  // What a part shares with the level (a raft's `rest`) is the level's own again once read back, as
  // it was in the page, and not a copy that restore would put in every part.
  const shared = g.parts.findIndex((p) => p.rest);
  if (shared >= 0) check(`level ${id}: what a part shares with the level is the level's own once read back`, back.snapshot.parts[shared].rest === h.parts[shared].rest && h.parts[shared].rest === createGame(level).parts[shared].rest);
  let apart = -1;
  for (let n = 0; n < 100 && apart < 0; n++, k++) {
    stepOn(g, k);
    stepOn(h, k);
    if (text(h) !== text(g)) apart = n + 1;
  }
  const moved = g.time > 20 && (g.parts.some((p) => p.out !== createGame(level).parts.find((q) => q.id === p.id).out) || g.kit.size > 0 || g.player.x !== level.start.x);
  check(`level ${id}: a game kept and put back is the same game`, same0 && moved, `at ${g.time.toFixed(1)}s of the game, player at ${Math.round(g.player.x)},${Math.round(g.player.y)}`);
  check(`level ${id}: and stepped a hundred steps beside the game it was kept from, it stays the same`, same0 && apart < 0, apart < 0 ? `${g.time.toFixed(1)}s` : `apart after ${apart} steps`);
}

{
  // The particles of a level as laid, and the same with every float made odd: negative zero, the
  // smallest and the largest, a fraction no decimal writes exactly. Taken from a view into a larger
  // buffer, as a copy off the GPU might be.
  const laid = seedParticles(buildLevel('two'), 1);
  const big = new Float32Array(laid.length + 12);
  big.set(laid, 6);
  const view = big.subarray(6, 6 + laid.length);
  view[0] = -0;
  view[1] = 1.401298464324817e-45;
  view[2] = 3.4028234663852886e38;
  view[3] = 1 / 3;
  const kept = JSON.parse(JSON.stringify({ particles: toBase64(view) }));
  const back = new Float32Array(fromBase64(kept.particles).buffer);
  const a = new Uint32Array(view.slice().buffer);
  const b = new Uint32Array(back.buffer);
  const same = a.length === b.length && a.every((v, i) => v === b[i]);
  check('the particles read back are the particles kept, bit for bit', same, `${laid.length / 6} particles, ${kept.particles.length} characters`);
}

{
  const level = buildLevel('two');
  const again = buildLevel('two');
  const moved = buildLevel('two');
  moved.parts[0] = { ...moved.parts[0], x: moved.parts[0].x + 1 };
  const cut = buildLevel('two');
  cut.tiles = cut.tiles.slice();
  cut.tiles[cut.tiles.length - 1] ^= 1;
  check("a level's digest is the same built twice", digestOf(level) === digestOf(again), digestOf(level));
  check('and moves when a part moves, or a tile changes', digestOf(moved) !== digestOf(level) && digestOf(cut) !== digestOf(level));
}

// The plays, and `--from`, with kept states made up in a folder of their own.
const dir = mkdtempSync(join(tmpdir(), 'sluice-kept-'));
try {
  const plays = {};
  for (const id of ['one', 'two']) {
    const stages = buildLevel(id).stages.map((s) => s.name);
    const play = await loadPlay(id, stages);
    plays[id] = play;
    check(`level ${id}'s play is beats, each at a stage of the level`, !play.refused && play.beats.length > 1 && play.stages[0] === 'start', play.refused ?? play.stages.map((s) => `"${s}"`).join(', '));
  }
  const level = buildLevel('two');
  const run = (...args) => spawnSync(process.execPath, ['tools/play.mjs', '--level', 'two', '--kept', dir, ...args], { cwd: root, encoding: 'utf8', timeout: 60000 });
  const stages = plays.two.stages;
  const digest = digestOf(level);
  const unknown = planFrom({ id: 'two', from: 'the moon', stages, dir, digest });
  check('--from a stage the play has no beat at is refused by name, with the stages it has', /"the moon"/.test(unknown.refused ?? '') && stages.every((s) => unknown.refused.includes(`"${s}"`)), unknown.refused);
  const none = planFrom({ id: 'two', from: 'gate open', stages, dir, digest });
  check('--from a stage with nothing kept says how to keep it', /nothing is kept/.test(none.refused ?? '') && none.refused.includes('--keep'), none.refused);
  mkdirSync(join(dir, 'two'), { recursive: true });
  const write = (stage, digest, built = null) =>
    writeFileSync(join(dir, 'two', fileName(stage)), JSON.stringify({ level: 'two', stage, beat: stages.indexOf(stage), at: 40, digest, built: built ? toPlain({ tiles: built.tiles, parts: built.parts }) : undefined, keptAt: '2026-11-13T00:00:00.000Z' }));
  // Kept from the level as it was before a builder moved its valve, changed its bucket's need, took a
  // gem away and laid three tiles: the level now is level two as it is.
  const then = buildLevel('two');
  const valve = then.parts.findIndex((p) => p.kind === 'valve');
  const bucket = then.parts.findIndex((p) => p.kind === 'bucket');
  then.parts = then.parts.map((p, i) => (i === valve ? { ...p, x: p.x - 3 } : i === bucket ? { ...p, need: 1234 } : p));
  then.parts.push({ kind: 'gem', id: 'gemGoneSince', x: 100, y: 100 });
  then.tiles = then.tiles.slice();
  for (const k of [3000, 3001, 3180]) then.tiles[k] ^= 1;
  write('gate open', digestOf(then), then);
  const vid = level.parts[valve].id;
  const bid = level.parts[bucket].id;
  const stale = planFrom({ id: 'two', from: 'gate open', stages, dir, digest, level });
  const said = stale.refused ?? '';
  check('a kept state from the level as it was is stale, and refused', !!stale.refused && /^STALE/.test(said) && said.includes('--stale'), said);
  check('and says which part moved, by id, and where from and to', said.includes(`"${vid}" moved (x ${level.parts[valve].x - 3} to ${level.parts[valve].x})`));
  check("and which part's number changed, and from what to what", said.includes(`"${bid}" changed (need 1234 to `));
  check('and which part is gone, and how many tiles changed', said.includes('"gemGoneSince" is gone') && said.includes('3 tiles changed, between tiles 120,16 and 121,17'));
  const named = stale.changes;
  check('and nothing else: the other parts are the same', named?.parts.length === 3 && !named.order && named.tiles === 3, JSON.stringify(named?.parts.map((p) => `${p.id} ${p.how}`)));
  const begun = planFrom({ id: 'two', from: 'gate open', stages, dir, digest, level, stale: true });
  check('with --stale it is begun from all the same, saying the same', !begun.refused && begun.at === 1 && begun.say.length === 1 && /^STALE/.test(begun.say[0]) && begun.say[0].includes(`"${vid}" moved`), begun.refused);
  const added = buildLevel('two');
  added.parts = [...added.parts, { kind: 'gem', id: 'gemNew', x: 9, y: 9 }];
  const more = levelChanges(level, added);
  check('a part in the level now that was not kept is new', sayLevelChanges(more) === 'the gem "gemNew" is new', sayLevelChanges(more));
  // The tool itself, which stops before a page is opened.
  const stopped = run('--from', 'gate open');
  check('node tools/play.mjs --from a stale state stops before a page is opened, and says what moved', stopped.status === 1 && stopped.stdout.includes('STALE') && stopped.stdout.includes(`"${vid}" moved`) && !stopped.stdout.includes('the page opened'), stopped.stdout.trim().split('\n').at(-1).slice(0, 300));
  write('gate open', digest, level);
  const fresh = planFrom({ id: 'two', from: 'gate open', stages, dir, digest, level });
  check('and one from the level as it is now is not stale', !fresh.refused && fresh.say.length === 0);
  // And the tool itself, which refuses both before it opens a browser.
  const moon = run('--from', 'the moon');
  check('node tools/play.mjs --from "the moon" is refused, by name, before a page is opened', moon.status === 1 && moon.stdout.includes('"the moon"') && moon.stdout.includes('"the twin burner held"') && !moon.stdout.includes('the page opened'), moon.stdout.trim().split('\n').at(-1));
  const empty = run('--from', 'the magnet held');
  check('and --from a stage with nothing kept says how to keep', empty.status === 1 && empty.stdout.includes('--keep') && !empty.stdout.includes('the page opened'), empty.stdout.trim().split('\n').at(-1));
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(failed ? `\n${failed} failed` : '\nkeeping and beginning again hold');
process.exit(failed ? 1 : 0);
