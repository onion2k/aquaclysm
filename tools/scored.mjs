// A scored level poured by the tool and judged (plans/downpour.md, where it was the referee of two builds; plans/novice.md): on the GPU, by hand, about ten minutes.
//   node tools/scored.mjs --level <id> [--best "tx,ty;tx,ty"] [--partial "tx,ty;…"] [--pours 3] [--plays 5] [--no-still] [--no-plays]
// The level's blocks are set and its valves opened by the tool, nobody in the way, three times each way, and the vessel read 40 s on: with the best placement it
// reads 0.9 or more, with no block under 0.1, and with a placement a player might well make between 0.15 and 0.85 (a level whose play says no `partial` is not
// asked that). Nothing waits to come back and the tank is not filled again; every particle is counted from 30 s to ten minutes after a pour of the best; the
// level's own play is run five times at speed 4 and once at real speed; and its proof. The placements are the play's: `export const placements = { best, partial }`
// in tools/plays/<id>.mjs, each place the top-left tile of a block, and (6) that every thing the player does costs something when it is left undone (`placements.acts`), `best` the first group of the block's `plan`; `--best` and `--partial` stand in for them. A
// placement that is more than blocks says the rest in `placements.put` (a lever thrown, a crate on its plate), set by the tool as the blocks are.
import './steady.mjs';
import { spawnSync } from 'node:child_process';
import { openLab } from './kinds/lab.js';
import { buildLevel, sources } from '../src/level.js';
import { count, table } from './water/count.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const has = (name) => process.argv.includes(name);
const id = arg('--level', 'downpour');
const pours = Number(arg('--pours', '3'));
const plays = Number(arg('--plays', '5'));
const places = (text) => text.split(';').filter(Boolean).map((p) => p.split(',').map(Number));
const play = await import(`./plays/${id}.mjs`);
const best = arg('--best') !== null ? places(arg('--best')) : play.placements?.best;
const partial = arg('--partial') !== null ? places(arg('--partial')) : (play.placements?.partial ?? null);
// What else a placement sets before the valves are opened, as a stage's `put` says it: `placements.put = { best: { <id>: { field: value } }, partial: { … } }` (a lever
// thrown, a flap swung, a crate stood on its plate). Nothing set, the pour with no block is the level as it begins.
const puts = { none: {}, best: play.placements?.put?.best ?? {}, partial: play.placements?.put?.partial ?? {} };
// A level whose water is a store of ice has no valve to open: `placements.melt = ['<ice id>', …]` names the stores the tool melts whole, at the moment it opens the
// valves, in every pour (the player's flame is what melts them in play; the tool's is all of it at once, as the proof's `work` does).
const melts = play.placements?.melt ?? [];
// and `placements.settle` seconds of the game, if the level says them, are waited after the melt and before the valves are opened (a basin that fills before its gate opens).
const settle = play.placements?.settle ?? 0;
const rooms = play.rooms ?? [];
const level = buildLevel(id);
const names = sources(level).map((s) => s.id);
const vessel = level.score?.part;
const block = level.parts.find((p) => p.kind === 'block');

let failed = 0;
const verdict = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `   (${detail})` : ''}`);
};

console.log(`== the scored level "${id}", poured and judged, at ${new Date().toTimeString().slice(0, 8)}`);
verdict('the level says it is scored by a part, and its spilled water is lost', !!vessel && level.spilled === 'lost', `score by ${vessel}, spilled ${level.spilled}`);
verdict('it has a block part, and a best placement to pour', !!block && Array.isArray(best), `best ${JSON.stringify(best)}, partial ${JSON.stringify(partial)}`);
if (block && best) verdict("`best` is the first group of the block's plan", JSON.stringify(block.plan[0]) === JSON.stringify(best), JSON.stringify(block.plan[0]));
if (block && best) verdict('no placement asks for more blocks than the player has', best.length <= block.count && (partial ?? []).length <= block.count, `${block.count} in hand`);
if (!vessel || !block || !best) process.exit(1);

const lab = await openLab({ level: id, mode: 'gpu', speed: 4 });
const until = (t) => lab.page.waitForFunction((to) => sluice.game.time >= to, t, { polling: 'raf', timeout: 400000 });
// One pour: the game begun again, the blocks set and every valve opened by the tool, and the vessel and every particle read at each mark.
async function pour(set, marks, put = {}) {
  const melted = melts;
  await lab.read(() => sluice.restart());
  await lab.page.waitForFunction(() => sluice.game.time < 1, null, { polling: 'raf', timeout: 60000 });
  await until(0.5);
  const laid = (await lab.census()).filter((p) => p[4] > 0).length;
  let began = await lab.read(([set, put, melts, settle]) => {
    const g = sluice.game;
    const b = g.level.parts.find((p) => p.kind === 'block');
    for (const [tx, ty] of set) g.byId[b.id].set.push({ tx, ty, at: g.time, armed: true });
    for (const [id, fields] of Object.entries(put)) Object.assign(g.byId[id], fields);
    if (!settle) for (const p of g.level.parts) if (p.kind === 'valve') Object.assign(g.byId[p.id], { open: true, out: 1, spin: 1 });
    // the same as `meltAll` in src/parts/icefield.js: every cell stops being ice, and the field is stamped into the mask at the next step
    for (const id of melts) {
      const f = g.byId[id].f;
      for (let i = 0; i < f.cells.length; i++) if (f.cells[i]) { f.cells[i] = 0; f.heat[i] = 0; f.left--; f.stamp++; }
    }
    return g.time;
  }, [set, put, melted, settle]);
  if (settle) {
    await until(began + settle);
    began = await lab.read(() => {
      const g = sluice.game;
      for (const p of g.level.parts) if (p.kind === 'valve') Object.assign(g.byId[p.id], { open: true, out: 1, spin: 1 });
      return g.time;
    });
  }
  const read = [];
  for (const t of marks) {
    await until(began + t);
    const { at, all } = await lab.censusAt();
    const out = await lab.read((v) => sluice.game.byId[v].out, vessel);
    const c = count(all, rooms, names);
    const tank = c.rooms.filter((r) => /tank/i.test(r.name)).reduce((n, r) => n + r.total, 0);
    read.push({ t: at - began, out, laid, alive: all.filter((p) => p[4] > 0).length, waiting: c.waiting, gone: c.gone, tank, c, at });
  }
  return read;
}
const said = (list) => list.map((r) => r.out.toFixed(3)).join(', ');

try {
  const results = { best: [], none: [], partial: [] };
  for (const [name, set] of [['none', []], ...(partial ? [['partial', partial]] : []), ['best', best]])
    for (let i = 0; i < pours; i++) {
      const [r] = await pour(set, [40], puts[name]);
      results[name].push(r);
      console.log(`   pour ${name} ${i + 1}: the vessel ${r.out.toFixed(3)} at ${r.t.toFixed(1)} s; laid ${r.laid}, alive ${r.alive}, waiting ${r.waiting}, gone ${r.gone}, in the tank ${r.tank}`);
    }
  verdict(`1. with best set the vessel reads 0.9 or more, ${pours} pours of ${pours}`, results.best.every((r) => r.out >= 0.9), said(results.best));
  verdict(`2. with no block it reads under 0.1, ${pours} of ${pours}`, results.none.every((r) => r.out < 0.1), said(results.none));
  if (partial) verdict(`3. with partial set it reads between 0.15 and 0.85, ${pours} of ${pours}`, results.partial.every((r) => r.out >= 0.15 && r.out <= 0.85), said(results.partial));
  else console.log('   3. the play says no partial placement: a gradual score is not asked');
  // 6. Every thing the player does costs something when it is left undone: each block of the best alone left out, and each act besides blocks (`placements.acts`, lists of
  // the ids of `put.best` done together; all of `put.best` as one if the play says none) left as the level begins. Each must read 0.1 or more under the best.
  const bestMean = results.best.reduce((n, r) => n + r.out, 0) / results.best.length;
  const acts = [
    ...best.map((b) => ({ say: `the block at ${b.join(', ')}`, set: best.filter((x) => x !== b), put: puts.best })),
    ...(play.placements?.acts ?? (Object.keys(puts.best).length ? [Object.keys(puts.best)] : [])).map((ids) => ({
      say: `${ids.join(' and ')} as the level begins`,
      set: best,
      put: Object.fromEntries(Object.entries(puts.best).filter(([id]) => !ids.includes(id))),
    })),
  ];
  const costs = [];
  for (const a of acts) {
    const [r] = await pour(a.set, [40], a.put);
    costs.push({ say: a.say, out: r.out, cost: bestMean - r.out });
    console.log(`   undone: ${a.say}: the vessel ${r.out.toFixed(3)}, a cost of ${(bestMean - r.out).toFixed(3)}`);
  }
  const free = costs.filter((c) => c.cost < 0.1);
  verdict(`6. every thing the player does costs 0.1 or more when it is left undone (${costs.length} of them)`, !free.length, free.length ? `costs nothing or little: ${free.map((c) => `${c.say} (${c.cost.toFixed(3)})`).join('; ')}` : costs.map((c) => c.cost.toFixed(2)).join(', '));
  const every = [...results.best, ...results.none, ...results.partial];
  verdict('4. nothing waits to come back, in any pour', every.every((r) => r.waiting === 0), `${Math.max(...every.map((r) => r.waiting))} at the most`);
  verdict('4. and the tank is not filled again: under a twentieth of what was laid is in it 40 s on', every.every((r) => r.tank < r.laid / 20), `${Math.max(...every.map((r) => r.tank))} at the most of ${every[0].laid}; ${rooms.some((r) => /tank/i.test(r.name)) ? 'by the box the play names for the tank' : 'the play names no box for the tank: NOT COUNTED'}`);
  if (!has('--no-still')) {
    const marks = await pour(best, [30, 60, 300, 600], puts.best);
    for (const m of marks) console.log(`\n-- ${m.t.toFixed(1)} s after the valve; the vessel ${m.out.toFixed(3)}; alive ${m.alive}, gone ${m.gone}\n${table(m.c, { at: m.at })}`);
    const first = marks[0];
    const last = marks.at(-1);
    verdict('the vessel still reads 0.9 or more ten minutes after the pour', last.out >= 0.9, `${first.out.toFixed(3)} at 30 s, ${last.out.toFixed(3)} at 600 s`);
    console.log(`   recorded: from 30 s to 600 s, alive ${first.alive} to ${last.alive}, gone ${first.gone} to ${last.gone}`);
  }
  if (lab.errors.length) verdict('no error on the page', false, [...new Set(lab.errors)].slice(0, 3).join(' | '));
} finally {
  await lab.close();
}

// The level's own play, and its proof, each a tool of the checkout run as anyone runs it.
const run = (args) => {
  const r = spawnSync('perl', ['-e', 'alarm 900; exec @ARGV', 'node', ...args], { encoding: 'utf8' });
  const text = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  return { ok: r.status === 0, text, fails: (text.match(/^FAIL.*$/gm) ?? []).slice(0, 4), won: (text.match(/won at [\d.]+ ?s/) ?? ['not won'])[0] };
};
if (!has('--no-plays')) {
  const runs = [];
  for (let i = 0; i < plays; i++) runs.push(run(['tools/play.mjs', '--gpu', '--level', id]));
  verdict(`its play holds at speed 4, ${plays} of ${plays}`, runs.every((r) => r.ok), `${runs.filter((r) => r.ok).length} held; ${runs.map((r) => r.won).join(', ')}${runs.flatMap((r) => r.fails).length ? `; ${runs.flatMap((r) => r.fails).slice(0, 4).join(' | ')}` : ''}`);
  const slow = run(['tools/play.mjs', '--gpu', '--level', id, '--speed', '1']);
  verdict('and once at real speed', slow.ok, `${slow.won}${slow.fails.length ? `; ${slow.fails.join(' | ')}` : ''}`);
}
const proof = run(['tools/reach.mjs', '--level', id]);
verdict('5. the proof holds', proof.ok, proof.fails.join(' | '));
console.log(`== ${failed ? `${failed} FAILED` : 'all held'} at ${new Date().toTimeString().slice(0, 8)}`);
process.exit(failed ? 1 : 0);
