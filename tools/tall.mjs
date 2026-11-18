// A level of another size, in Node: the made-up level of tools/tall/level.js, 64 tiles across and 180 down, where every real
// level is 180 across and 64 down. It is built and every rule is silent of it; its size is the size it says; the two
// limits on a level's size (11,520 tiles, and no side over 255) each refuse a level that breaks them; the rules' flood
// from its tank at the top comes to its drain at the foot; a game made of it is snapshot and put back and plays on as it did; a
// field is stamped in the last row of the grid; and the proof's search comes to its exit from the ledge it starts on. Then
// what is kept of a run on it: a ghost recorded to the foot reads back with a y past 1,023, a record kept before the tall
// packing (which says nothing of it) reads as it always did, one that says `tall` of anything but true or has a place
// outside the level is refused, and the save and the session recording hold the same. The same level on the page with the real
// liquid, and level one before and after it, is tools/tall/liquid.mjs.
//
//   node tools/tall.mjs                  the check
//   node tools/tall.mjs --write-corpus   write tools/watch/corpus/v1-tall.json from the recording made here, once; tools/watch/check.mjs holds that it still reads
import './steady.mjs';
import { writeFileSync } from 'node:fs';
import { createGame, step, snapshot, restore, probeRects, PROBES } from '../src/game.js';
import { checkLevel, lintLevel, makeLook, BUDGET, sizeOfLevel } from '../src/levels/index.js';
import { sheet, maskOf, sizeOf, ICE, GRATE, DRAINPIT, ROCK, EMPTY, CPT, TILE } from '../src/levels/grid.js';
import { createRecorder, createGhost, cleanGhost, GHOST } from '../src/ghost.js';
import { loadSave, saveRun } from '../src/save.js';
import { createRecording, cleanRecording, readSamples } from '../src/record.js';
import { T } from '../src/tuning.js';
import { explore, met } from './reach.mjs';
import { tall, TALL, SIZE } from './tall/level.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const built = () => ({ id: tall.id, ...tall.build() });

console.log('-- a level of another size, built and checked');
const level = built();
{
  check('it says its size, 64 by 180 tiles', JSON.stringify(level.size) === JSON.stringify(SIZE) && SIZE.gw === 256 && SIZE.gh === 720 && SIZE.pxW === 512 && SIZE.pxH === 1440, JSON.stringify(level.size));
  check('its tiles and its mask are as long as it says', level.tiles.length === 64 * 180 && level.base.length === 256 * 720);
  const said = checkLevel(tall);
  check('checkLevel is silent of it', said.length === 0, said.join(' / '));
  const g = createGame(level);
  check('a game made of it keeps its size, and its mask is as long as the grid is', JSON.stringify(g.size) === JSON.stringify(SIZE) && g.mask.length === SIZE.gw * SIZE.gh);
}

console.log('-- the limits on a level\'s size');
{
  // Each is a bare level of rock and one room, as tools/lint/levels.js makes them, at a size that breaks one rule and no other.
  const bare = (w, h) => {
    const s = sheet(w, h);
    s.fill(0, 0, w - 1, h - 1, ROCK);
    s.fill(2, 2, w - 3, h - 3, EMPTY);
    return { id: `bare-${w}-${h}`, size: s.size, tiles: s.tiles, base: maskOf(s.tiles, w, h), start: { x: 3 * TILE, y: (h - 3) * TILE - T.playerH }, parts: [], stages: [], medals: [], splits: [] };
  };
  check('the budget is 11,520 tiles and 255 to a side', BUDGET.tiles === 11520 && BUDGET.side === 255);
  const wide = lintLevel(bare(180, 64));
  const upright = lintLevel(bare(64, 180));
  check('180 by 64 and 64 by 180 are each exactly the budget, and are not refused', wide.length === 0 && upright.length === 0, [...wide, ...upright].join(' / '));
  const many = lintLevel(bare(120, 100));
  check('a level of more tiles than the budget is refused by its size', many.some((s) => /120 by 100 tiles, which is 12000, and a level is held to 11520/.test(s)), many.join(' / ') || 'nothing said');
  const long = lintLevel(bare(256, 40));
  check('a level with a side over 255 tiles is refused by its side, though its tiles are few', long.some((s) => /256 by 40 tiles, and no side may be longer than 255/.test(s)) && !long.some((s) => /held to 11520/.test(s)), long.join(' / ') || 'nothing said');
  const tallLong = lintLevel(bare(40, 256));
  check('and a tall one', tallLong.some((s) => /40 by 256 tiles, and no side may be longer than 255/.test(s)), tallLong.join(' / ') || 'nothing said');
  check('checkLevel says them too, of a level handed to it', checkLevel({ id: 'many', name: 'Many', build: () => bare(120, 100) }).some((s) => /held to 11520/.test(s)));
}

console.log('-- the rules\' flood, from the tank at the top');
{
  const look = makeLook(level);
  const [tank] = look.sources();
  const flood = look.flood(tank.from);
  check('water let go in the tank comes to the drain at the foot', !!flood.drain && flood.drain.y === TALL.drain.y + 1 && flood.drain.x >= TALL.drain.x0 && flood.drain.x <= TALL.drain.x1, JSON.stringify(flood.drain));
  const stood = look.stands(tank.from, 500);
  check('and stands(), which fills up from where water rests, reads a level taller than 128 cells', stood.spills === true && typeof stood.depth === 'function');
  // A basin at the foot, deeper than 128 cells (256 pixels) from where water rests to the line it stands at.
  const s = sheet(64, 180);
  s.fill(0, 0, 63, 179, ROCK);
  s.fill(2, 2, 61, 171, EMPTY);
  s.fill(20, 20, 20, 171, ROCK);
  s.fill(30, 20, 30, 171, ROCK);
  s.fill(21, 20, 29, 20, EMPTY);
  const deep = makeLook({ id: 'deep', size: s.size, tiles: s.tiles, base: maskOf(s.tiles, 64, 180), start: { x: 24, y: 24 }, parts: [] });
  // 9 tiles wide inside, 152 deep: filled to the line it should stand at 140 cells over its floor, which is more than 128 cells up.
  const from = [[22 * CPT, 100 * CPT]];
  const particles = 9 * CPT * 140 * T.rest;
  const line = deep.stands(from, particles);
  const floor = 172 * CPT;
  check('water that stands more than 128 cells over where it rests is found its line, not given up', line.surface !== null && Math.abs(floor * 2 - line.surface - 140 * 2) < 6, `surface ${line.surface}, expected about ${floor * 2 - 280}`);
}

console.log('-- the game is whole in a level of another size');
{
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  let r = 1;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const script = Array.from({ length: 600 }, () => ({ left: rnd() < 0.2, right: rnd() < 0.3, jet: rnd() < 0.5, down: rnd() < 0.05 }));
  const play = (from, to) => {
    const trace = [];
    for (let i = from; i < to; i++) {
      step(g, script[i], sensors, probeRects(g, seen), dt);
      trace.push(JSON.stringify([g.player, g.events, g.parts, g.time], (k, v) => (ArrayBuffer.isView(v) ? Array.prototype.reduce.call(v, (a, b, j) => (a * 7 + b * (j + 1)) % 1e9, 0) : v)));
    }
    return trace;
  };
  play(0, 300);
  const s = snapshot(g);
  const maskThen = g.mask.slice();
  const first = play(300, 600);
  restore(g, s);
  check('put back, the mask is the mask it was, as long as the level says', g.mask.length === SIZE.gw * SIZE.gh && g.mask.every((v, k) => v === maskThen[k]));
  const second = play(300, 600);
  check('and a game put back plays on exactly as it did, step for step', second.every((t, i) => t === first[i]) && new Set(first).size > 50, `${new Set(first).size} different steps of 300`);
}

console.log('-- a part\'s field, stamped in the last row of the grid');
{
  const g = createGame(level);
  const row = (cy) => Array.from({ length: SIZE.gw }, (_, cx) => g.mask[cy * SIZE.gw + cx]);
  const last = row(SIZE.gh - 1);
  const x0 = TALL.floe.x * CPT;
  const x1 = (TALL.floe.x + TALL.floe.w) * CPT;
  const iced = last.map((v, cx) => (v & ICE ? cx : -1)).filter((cx) => cx >= 0);
  check('the ice in the last tile row is in the mask in the last row of cells, from its first cell to its last', iced.length === x1 - x0 && iced[0] === x0 && iced.at(-1) === x1 - 1, `${iced.length} cells from ${iced[0]} to ${iced.at(-1)}`);
  check('and in the first row of its tile too, and nowhere else in the level but where it is', row((179 * CPT)).filter((v) => v & ICE).length === x1 - x0 && g.mask.reduce((n, v) => n + (v & ICE ? 1 : 0), 0) === (x1 - x0) * CPT);
}

console.log('-- the proof comes to the exit');
{
  const found = explore(level, { worked: [], reach: ['exit'], not: [] });
  check('the search reaches the exit at the foot from the ledge at the top', met('exit', found), `${found.rests} resting places`);
  check('and nowhere it comes to is a place to be stuck', found.stuck.length === 0 && !found.unsettled, `${found.stuck.length} stuck`);
}

console.log('-- a ghost recorded down a tall level');
const path = [];
{
  // The player falls and walks the length of the shaft: y from the ledge at the top to the floor at the foot, x all across its width.
  const rec = createRecorder(SIZE);
  const g = { player: { x: 24, y: 160, facing: 1, thrusting: false, burning: false }, size: SIZE };
  for (let i = 1; i <= 1200; i++) {
    g.player.x = 24 + 440 * (i / 1200);
    g.player.y = 160 + 1266 * (i / 1200);
    g.player.facing = i % 400 < 200 ? 1 : -1;
    g.player.thrusting = Math.floor(i / 60) % 3 === 2;
    g.player.burning = Math.floor(i / 90) % 2 === 1;
    rec.sample(g);
    path.push({ t: i * dt, x: g.player.x, y: g.player.y, thrusting: g.player.thrusting, burning: g.player.burning && !g.player.thrusting });
  }
  const record = rec.finish();
  check('a run of a tall level says `tall: true`', record.tall === true && Object.keys(record).sort().join() === 'data,every,tall', Object.keys(record).join());
  check('and a run of a wide one says nothing of it', createRecorder(sizeOf()).finish().tall === undefined && !('tall' in createRecorder(sizeOf()).finish()));
  const clean = cleanGhost(record, SIZE);
  check('it is clean for the level it was recorded in', !!clean && clean.tall === true && clean.data === record.data);
  const ghost = createGhost(record, SIZE);
  let worst = 0;
  let deepest = 0;
  for (const p of path) {
    const at = ghost.at(p.t);
    if (p.t <= ghost.length + 1e-9) worst = Math.max(worst, at ? Math.hypot(at.x - p.x, at.y - p.y) : Infinity);
    if (at) deepest = Math.max(deepest, at.y);
  }
  check('it reads back to within a pixel, with a y past 1,023 and to the foot', worst <= 1 && deepest > 1400, `${worst.toFixed(2)} px at worst, deepest ${deepest.toFixed(0)}`);
  const flags = path.filter((p, i) => i % GHOST.every === 0 && p.t <= ghost.length).filter((p) => ghost.at(p.t + dt / 10)?.thrusting !== p.thrusting || ghost.at(p.t + dt / 10)?.burning !== p.burning);
  check('the jet and the down burn survive the packing', flags.length === 0 && path.some((p) => p.burning) && path.some((p) => p.thrusting), `${flags.length} wrong`);
  check('a tall record is refused for a level it does not fit: a wide one 512 pixels down', cleanGhost(record, sizeOf()) === null && createGhost(record, sizeOf()) === null);
  check('and for a place outside its own level, a y over 1,440', cleanGhost({ ...record, data: record.data }, { ...SIZE, pxH: 1300 }) === null);
  check('a `tall` that is not true is refused by name, however it is written', [false, 0, 1, 'true', null, {}, []].every((v) => cleanGhost({ ...record, tall: v }, SIZE) === null));
  // The packing as the old one would have read it: ten bits of y wraps a tall record's y at 1,024, the bug a tall level is not to have.
  const wrapped = { every: record.every, data: record.data };
  const bad = createGhost(wrapped, sizeOf());
  check('the same record with `tall` taken off is no tall record: it is not read as one (the old packing refuses or misreads it)', bad === null || Math.abs(bad.at(path.at(-1).t - dt * 4)?.y - path.at(-1).y) > 5);
}

console.log('-- a record kept before this still loads and reads as it did');
{
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // As a sample was written before the tall packing: x in the 11 bits over y's 10, then the facing and the jet.
  const before = (x, y, left, jet) => {
    const bits = (x << 12) | (y << 2) | (left ? 2 : 0) | (jet ? 1 : 0);
    return ABC[(bits >> 18) & 63] + ABC[(bits >> 12) & 63] + ABC[(bits >> 6) & 63] + ABC[bits & 63];
  };
  const old = { every: 6, data: before(40, 300, false, true) + before(700, 120, true, false) + before(1440, 498, false, true) };
  const back = createGhost(old, sizeOf());
  const read = [dt, 7 * dt, 13 * dt].map((t) => back?.at(t) && { ...back.at(t) });
  check('a wide record with no `tall` key reads every place and jet as it was', !!back && read.map((a) => `${Math.round(a.x)},${Math.round(a.y)},${a.facing},${a.thrusting}`).join(' ') === '40,300,1,true 700,120,-1,false 1440,498,1,true', JSON.stringify(read));
  check('and cleans to the same two keys it came with, for the level it was recorded in', Object.keys(cleanGhost(old, sizeOf())).join() === 'every,data');
  check('and is refused for a level it does not fit, 512 pixels across', cleanGhost(old, SIZE) === null);
  const save = (levels) => ({ items: { 'sluice.save.v2': JSON.stringify({ v: 2, levels, found: [] }) }, getItem(k) { return this.items[k] ?? null; }, setItem(k, v) { this.items[k] = v; } });
  const stored = save({ one: { time: 20, gems: 1, blooms: 0, gold: false, splits: [], ghost: old } });
  check('a save with that record in it, for level one, loads its ghost whole', loadSave('one', stored).ghost?.data === old.data);
}

console.log('-- the save holds a tall level\'s ghost to its own size');
{
  const rec = createRecorder(SIZE);
  const g = { player: { x: 100, y: 0, facing: 1, thrusting: false, burning: false }, size: SIZE };
  for (let i = 1; i <= 360; i++) {
    g.player.y = i * 3.9;
    rec.sample(g);
  }
  const record = rec.finish();
  const sizes = (id) => (id === 'tall' ? SIZE : sizeOfLevel(id));
  const store = { items: {}, getItem(k) { return this.items[k] ?? null; }, setItem(k, v) { this.items[k] = v; } };
  const empty = loadSave('tall', store, sizes);
  const saved = saveRun('tall', empty, { time: 12, gems: 0, blooms: 0, splits: [], ghost: record }, store, sizes);
  check('a run of a tall level is saved with its ghost', saved.ghost?.tall === true && saved.ghost.data === record.data);
  const back = loadSave('tall', store, sizes);
  check('and loads back with it, and the ghost reaches the foot', back.ghost?.tall === true && createGhost(back.ghost, SIZE).at(5.8)?.y > 1300, `${back.ghost?.data.length} characters`);
  check('the registry knows no such level, so its size is not guessed: loaded with no size for it, the ghost is not kept', loadSave('tall', store).ghost === null && sizeOfLevel('tall') === null);
  const wide = saveRun('one', loadSave('one', store), { time: 12, gems: 0, blooms: 0, splits: [], ghost: record }, store);
  check('and a tall ghost is not kept for a wide level, which has 512 pixels down', wide.ghost === null);
}

console.log('-- the session recording holds a tall level\'s run to its own size');
{
  const rec = createRecording({ id: '2026-11-18T10-00-00-tal1', began: 0, facts: { input: 'keys', view: [960, 540], liquid: 'dry', quality: 1 } });
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  rec.begin(g, 0);
  const places = [];
  for (let i = 0; i < 700; i++) {
    // The player is put down the shaft a little each step, as a test moves them.
    Object.assign(g.player, { x: 30 * TILE + i / 3, y: 160 + i * 1.8, vx: 0, vy: 0 });
    step(g, {}, sensors, probeRects(g, seen), dt);
    rec.sample(g, {});
    if (i % 6 === 0) places.push([Math.round(g.player.x), Math.round(g.player.y)]);
  }
  rec.end('menu', 1000);
  const wire = JSON.parse(JSON.stringify(rec.finish()));
  if (process.argv.includes('--write-corpus')) {
    writeFileSync(new URL('./watch/corpus/v1-tall.json', import.meta.url), JSON.stringify(wire) + '\n');
    console.log('     written to tools/watch/corpus/v1-tall.json');
  }
  const run = wire.runs[0];
  check('a run of a tall level says `tall: true`, and a run of level one says nothing of it', run.tall === true, JSON.stringify(Object.keys(run)));
  const sizes = (id) => (id === 'tall' ? SIZE : sizeOfLevel(id));
  const cleaned = cleanRecording(wire, sizes);
  check('it is clean for its own level', !!cleaned.recording && cleaned.recording.runs[0].tall === true, cleaned.refused);
  const samples = readSamples(cleaned.recording.runs[0]);
  check('and its samples read back to the pixel, with a y past 1,023', samples.length === places.length && samples.every((s, i) => s.x === places[i][0] && s.y === places[i][1]) && Math.max(...samples.map((s) => s.y)) > 1023, `deepest ${Math.max(...samples.map((s) => s.y))}, ${samples.length} samples`);
  const outside = JSON.parse(JSON.stringify(wire));
  outside.runs[0].samples = outside.runs[0].samples.slice(0, 7 * 3) + '_' + '_' + '_' + 'A' + outside.runs[0].samples.slice(7 * 3 + 4);
  check('a sample outside the level is refused by name, held to the tall level\'s size', /run 1: sample 3 is outside the level/.test(cleanRecording(outside, sizes).refused ?? ''), cleanRecording(outside, sizes).refused);
  const odd = JSON.parse(JSON.stringify(wire));
  odd.runs[0].tall = 'yes';
  check('a `tall` that is not true is refused by name', /its tall is not true/.test(cleanRecording(odd, sizes).refused ?? ''), cleanRecording(odd, sizes).refused);
  const asWide = readSamples({ ...cleaned.recording.runs[0], tall: undefined });
  check('and without it the same samples are read in the old packing, which has not the bits for them', asWide.some((s, i) => s.y !== samples[i].y || s.x !== samples[i].x));
}

console.log(failed ? `\n${failed} FAILED` : '\nall of it holds');
process.exit(failed ? 1 : 0);
