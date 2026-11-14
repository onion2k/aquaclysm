// The scales' own check, in Node with made-up readings that come late, as the liquid's do: the
// tilt goes with the difference between the pans' water, full at `need`; it goes at a steady speed,
// a cell at a time, and stops where the weights stop changing and at its stops, said each time; the
// player standing on a pan weighs a little; a pan coming down waits over a player under it, and one
// going up carries a rider and waits under a ceiling; ice in a pan weighs; `out` is the tilt; what
// makes no sense is refused by name; the proof's stand-in puts the heavy pan down, and with it the
// ledge of the made-up level is reached that is not reached without it; a made-up one is drawn in
// the two-of-everything levels; a game kept and put back mid-tilt is the same scales; and the
// made-up levels keep every lesson.
//
//   node tools/kinds/scales.mjs
import '../steady.mjs';
import { createGame, snapshot, restore, hits } from '../../src/game.js';
import { sheet, maskOf, TILE, CELL, CPT, W, H, GW, ROCK, EMPTY, SOLID_WATER, SOLID_PLAYER } from '../../src/level.js';
import * as KINDS from '../../src/parts/index.js';
import { lintLevel } from '../../src/levels/index.js';
import { T } from '../../src/tuning.js';
import { explore } from '../reach.mjs';
import { twoOfEverything, move } from './samples.js';
import { check, done, play } from './routing/kit.mjs';
import { pour, leak, POUR } from './scales/level.js';

const rule = KINDS.scales;
// A room with a floor at row 56 and scales over it: the pivot at tile 30, 30, pans six tiles by
// four on arms of ten, four tiles of travel, so the left pan's outside is tiles 16 to 23 and the
// right's 36 to 43, their rims at row 33 when level. `extra` is laid over the entry; `paint` cuts
// more of the room.
const S = { kind: 'scales', id: 'scales', x: 30, y: 30, arm: 10, pan: { w: 6, h: 4 }, travel: 4 };
function room(extra = {}, paint = null) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 70, 55, EMPTY);
  paint?.(s);
  return { id: 'scalesroom', tiles: s.tiles, base: maskOf(s.tiles), start: { x: 60 * TILE, y: 56 * TILE - T.playerH }, parts: [{ ...S, ...extra }], stages: [], medals: [], splits: [] };
}
const RIM = 33 * TILE;
const span = 2 * S.travel * TILE;
// A game of the room whose pans read `l` and `r` particles, as functions of the step or numbers, a
// few steps late.
function weighed(l, r, extra = {}, paint = null) {
  let n = 0;
  const at = (v) => (typeof v === 'function' ? v(n) : v);
  const s = play(room(extra, paint), { read: (p) => (p.kind === 'scales' ? [[at(l), 0, 0], [at(r), 0, 0]] : null), late: (i) => 2 + (i % 11) });
  const step = s.step.bind(s);
  s.step = (input) => (n++, step(input));
  s.sc = s.g.byId.scales;
  // Keeps the player out of the way, on the floor at the far right.
  Object.assign(s.g.player, { x: 64 * TILE, y: 56 * TILE - T.playerH });
  return s;
}
const need = T.scalesNeed;

console.log('-- the tilt, against made-up readings');
{
  for (const [l, r, want, what] of [
    [0, 0, 0.5, 'both empty: level'],
    [300, 300, 0.5, 'the same in each: level'],
    [need / 2, 0, 0.25, 'half the need more on the left: half way down on the left'],
    [need, 0, 0, 'the need more on the left: the left pan fully down'],
    [3 * need, 0, 0, 'more than the need: no further'],
    [100, 100 + need, 1, 'the need more on the right: the right pan fully down'],
    [0, need / 4, 0.625, 'a quarter of the need more on the right'],
  ]) {
    const s = weighed(l, r);
    s.run(60 * 8);
    const dy = Math.round(((1 - 2 * want) * S.travel * TILE) / CELL) * CELL;
    // It comes to rest within T.scalesSlack pixels of where the weights say, and is stamped on the cell there.
    check(`${what}`, Math.abs(s.sc.tilt - want) * span <= T.scalesSlack && s.sc.dy === dy && s.sc.out === s.sc.tilt, `tilt ${s.sc.tilt.toFixed(4)} where ${want}, the left pan ${s.sc.dy}px down where ${dy}, out ${s.sc.out.toFixed(4)}`);
  }
  const full = weighed(300, 0, { need: 300 }).run(480).byId.scales;
  const half = weighed(150, 0, { need: 300 }).run(480).byId.scales;
  check("an entry's own need is read in place of the tuning's", full.tilt === 0 && half.dy === 16 && Math.abs(half.tilt - 0.25) * span <= T.scalesSlack, `300 of a need of 300: tilt ${full.tilt}; 150: ${half.dy}px down`);
}

console.log('-- the speed and the stops');
{
  const s = weighed(need, 0);
  const dys = [];
  let first = null;
  s.run(60 * 6, {}, (i) => {
    dys.push(s.sc.dy);
    if (first === null && s.sc.dy !== 0) first = i;
  });
  const jumps = dys.slice(1).filter((d, i) => Math.abs(d - dys[i]) > CELL).length;
  // Its fastest, over a quarter of a second at a time: the weights it is going after are smoothed,
  // so it takes the last few pixels to a stop more slowly, and never goes faster.
  let fastest = 0;
  for (let i = 15; i < dys.length; i++) fastest = Math.max(fastest, Math.abs(dys[i] - dys[i - 15]) * 4);
  check('it moves a cell at a time and never jumps', jumps === 0 && dys.every((d) => d % CELL === 0), `${jumps} jumps of more than a cell`);
  check(`it goes no faster than T.scalesSpeed, ${T.scalesSpeed} pixels a second, and at it while it is far from where the weights say`, fastest <= T.scalesSpeed + 2 * CELL * 4 && fastest >= T.scalesSpeed - 2 * CELL * 4, `${fastest} pixels a second at its fastest`);
  const stops = s.said.filter((e) => e.type === 'scalesStop');
  const creaks = s.said.filter((e) => e.type === 'scalesCreak');
  check('it stops on its stop, and says so once, from under the pan that came down', s.sc.tilt === 0 && stops.length === 1 && stops[0].side === 0 && stops[0].id === 'scales' && Math.abs(stops[0].x - (16 + 4) * TILE) < 1 && stops[0].y === RIM + S.travel * TILE + 5 * TILE, `${stops.length} said, at ${stops[0]?.x}, ${stops[0]?.y}`);
  check('and creaks as it goes, every T.scalesCreak pixels, from the pivot', creaks.length === Math.floor((S.travel * TILE) / T.scalesCreak) && creaks.every((e) => e.x === 30 * TILE + 4 && e.y === 30 * TILE + 4), `${creaks.length} creaks over ${S.travel * TILE} pixels`);
  // It stops where the weights stop changing, and stays there while they flicker by a few
  // particles, as the liquid's counts do.
  const still = weighed((n) => (n < 30 ? 0 : 400 + ((n * 7919) % 9) - 4), 0);
  still.run(60 * 6);
  const at = still.sc.dy;
  const later = [];
  still.run(60 * 10, {}, () => later.push(still.sc.dy));
  check('it stops where the water stops changing, and stays put while the counts flicker by four', later.every((d) => d === at) && at === Math.round(((1 - 2 * tiltOf(400, 0)) * S.travel * TILE) / CELL) * CELL, `the left pan ${at}px down, ${new Set(later).size} places over ten seconds`);
  // Back the other way when the water goes: it is not latched.
  const back = weighed((n) => (n < 600 ? need : 0), 0);
  back.run(60 * 20);
  check('emptied, it comes back to level by itself: it does not latch', Math.abs(back.sc.tilt - 0.5) * span <= T.scalesSlack && back.sc.dy === 0 && back.said.filter((e) => e.type === 'scalesStop').length === 1, `tilt ${back.sc.tilt}`);
}
console.log('-- a pan with water in it is lifted in strides');
{
  // The left pan full and down; then its water goes, slowly, over twenty seconds: it rises in strides
  // of T.scalesStride pixels or more, each at full speed, and not a cell at a time as the weight creeps.
  const s = weighed((n) => (n < 300 ? need : Math.max(0, need * (1 - (n - 300) / 1200))), 0);
  const dys = [];
  s.run(60 * 30, {}, () => dys.push(s.sc.dy));
  // Each run of moving, until the pan holds no more than T.scalesDry rows of its floor's cells,
  // from which it is lifted a cell at a time.
  const film = 6 * CPT * T.rest * T.scalesDry;
  const runs = [];
  let from = null;
  for (let i = 301; i < dys.length; i++) {
    if (need * (1 - (i - 300) / 1200) <= film) break;
    const moving = dys[i] !== dys[i - 1];
    if (moving && from === null) from = dys[i - 1];
    // A run ends when it has stood still for a quarter of a second.
    if (from !== null && !moving && dys.slice(Math.max(0, i - 15), i + 1).every((d) => d === dys[i])) {
      runs.push(from - dys[i]);
      from = null;
    }
  }
  const short = runs.filter((r) => r < T.scalesStride - CELL);
  check(`as its water creeps away it rises in strides of T.scalesStride (${T.scalesStride}) pixels or more, not a cell at a time, and the last of the way once it holds a film`, runs.length >= 1 && short.length === 0 && dys.at(-1) === 0, `strides of ${runs.join(', ')} pixels, then ${dys.at(-1)}px from level`);
  // An empty pan rising is not held to strides: a player stepping onto the other settles it.
  const e = weighed(0, 0);
  Object.assign(e.g.player, { x: 19 * TILE, y: RIM + 4 * TILE - T.playerH });
  e.run(120);
  check('an empty pan rising is not held to strides', e.sc.dy === 2, `${e.sc.dy}px`);
}
function tiltOf(l, r) {
  return Math.max(0, Math.min(1, 0.5 - (l - r) / (2 * need)));
}

console.log("-- the player's weight");
{
  const s = weighed(0, 0);
  // Stood on the left pan's floor, inside it.
  Object.assign(s.g.player, { x: 19 * TILE, y: RIM + 4 * TILE - T.playerH, vx: 0, vy: 0 });
  s.run(60 * 4);
  const p = s.g.player;
  const feet = p.y + T.playerH;
  const floor = RIM + s.sc.dy + 4 * TILE;
  check(`stepping onto a level pan settles it by a pixel or two and no more (it weighs T.scalesPlayer, ${T.scalesPlayer}, against a need of ${need})`, s.sc.dy > 0 && s.sc.dy <= 2 && s.sc.weight[0] === T.scalesPlayer, `the left pan ${s.sc.dy}px down, weighed ${s.sc.weight[0]}`);
  check('and they stand on its floor still, carried with it', p.onGround && Math.abs(feet - floor) < 0.01, `feet at ${feet}, its floor at ${floor}`);
  Object.assign(p, { x: 64 * TILE, y: 56 * TILE - T.playerH });
  s.run(60 * 4);
  check('stepped off, it comes back to level', s.sc.dy === 0, `${s.sc.dy}px`);
  const r = weighed(0, 0);
  Object.assign(r.g.player, { x: 42 * TILE + 1, y: RIM - T.playerH });
  r.run(60 * 4);
  check('stood on the right pan\'s rim, it settles that pan', r.sc.dy < 0 && r.sc.dy >= -2 && r.g.player.onGround, `the left pan ${r.sc.dy}px down`);
}

console.log('-- a pan coming down waits over a player under it');
{
  // On the floor under the left pan, with a low roof of rock five tiles under the pans at level so
  // that the pan at its lowest would be in them: it must wait over their head.
  const lowFloor = (s) => s.fill(2, 43, 70, 55, ROCK);
  const s = weighed(need, 0, {}, lowFloor);
  const p = s.g.player;
  Object.assign(p, { x: 19 * TILE, y: 43 * TILE - T.playerH, vx: 0, vy: 0 });
  let into = 0;
  let close = Infinity;
  s.run(60 * 8, {}, () => {
    if (s.hits()) into++;
    close = Math.min(close, p.y - (RIM + s.sc.dy + 5 * TILE));
  });
  const waited = s.sc.dy;
  check('a player under a pan coming down is never inside it, and it waits over their head', into === 0 && waited < S.travel * TILE && close >= 0 && close < CELL + 0.01, `inside on ${into} steps, it waits ${close.toFixed(1)}px over their head, ${waited}px down of ${S.travel * TILE}`);
  // They are not held: they walk out from under it, and it goes on down to its stop.
  let free = 0;
  s.run(60 * 2, { left: true }, () => (free = p.x));
  s.run(60 * 6);
  check('they are not held: they walk out from under it, and it goes on down', free + T.playerW < 16 * TILE && s.sc.dy === S.travel * TILE && into === 0, `out to x ${free.toFixed(0)}, the pan ${s.sc.dy}px down`);
}

console.log('-- a pan going up carries its rider, and waits under a ceiling');
{
  // Half as much again as the need, so that the rider's own weight does not hold it back a cell.
  const s = weighed(need * 1.5, 0);
  const p = s.g.player;
  Object.assign(p, { x: 39 * TILE, y: RIM + 4 * TILE - T.playerH, vx: 0, vy: 0 });
  let into = 0;
  let off = 0;
  s.run(60 * 6, {}, () => {
    if (s.hits()) into++;
    if (Math.abs(p.y + T.playerH - (RIM - s.sc.dy + 4 * TILE)) > CELL) off++;
  });
  check('the right pan rising carries a player on its floor all the way up, never inside it', s.sc.dy === S.travel * TILE && into === 0 && off < 3 && p.onGround, `the right pan ${-s.sc.dy}px from level, inside on ${into} steps, off its floor on ${off}`);
  // A roof of rock whose underside is the right pan's rim at its highest (row 29): a rider on the
  // rim is lifted until their head is under the roof, and the pans wait there.
  const roof = (r) => r.fill(30, 2, 50, 28, ROCK);
  const c = weighed(need * 1.5, 0, {}, roof);
  const q = c.g.player;
  Object.assign(q, { x: 43 * TILE + 1, y: RIM - T.playerH, vx: 0, vy: 0 });
  let inRoof = 0;
  c.run(60 * 6, {}, () => c.hits() && inRoof++);
  const head = q.y;
  check('under a ceiling it lifts a rider on its rim until their head is under it, and waits', inRoof === 0 && head >= 29 * TILE && head < 29 * TILE + CELL + 0.01 && c.sc.dy < S.travel * TILE && c.sc.dy > 0, `their head at ${head}, the roof at ${29 * TILE}; the pans ${c.sc.dy}px from level`);
  Object.assign(q, { x: 64 * TILE, y: 56 * TILE - T.playerH });
  c.run(60 * 4);
  check('and goes on up once they are off it', c.sc.dy === S.travel * TILE, `${c.sc.dy}px`);
}

console.log('-- ice in a pan weighs');
{
  // A slab of ice two tiles deep in the left pan's inside, at level, and no water read.
  const lv = room();
  lv.parts.push({ kind: 'ice', id: 'slab', x: 17, y: 35, w: 6, h: 2 });
  const s = play(lv, { read: (p) => (p.kind === 'scales' ? [[0, 0, 0], [0, 0, 0]] : null) });
  s.step();
  // The slab is the bottom two tiles of the inside, and the inside's bottom row of cells is not weighed.
  const cells = 6 * CPT * (2 * CPT - 1);
  check("each cell of ice in a pan's inside but its bottom row is a resting cell of water, through ctx.ice", s.g.byId.scales.weight[0] === cells * T.rest && s.g.byId.scales.weight[1] === 0, `weighed ${s.g.byId.scales.weight[0]} for ${cells} cells`);
}

console.log('-- what it puts in the mask');
{
  const g = createGame(room({ leak: 'left' }));
  const at = (tx, ty, dx = 0) => g.mask[(ty * CPT + 1) * GW + tx * CPT + dx];
  const floorRow = 37;
  const grate = (16 + 1) * CPT + Math.floor((6 * CPT - T.scalesGrate) / 2);
  const leaking = g.mask[(floorRow * CPT + 1) * GW + grate];
  const sound = g.mask[(floorRow * CPT + 1) * GW + grate - 1];
  const right = g.mask[(floorRow * CPT + 1) * GW + (36 + 1) * CPT + Math.floor((6 * CPT - T.scalesGrate) / 2)];
  check('a pan is walls and a floor a tile thick, solid to the player and the water', (at(16, 33) & 3) === 3 && (at(23, 36) & 3) === 3 && (at(19, 37) & 3) === 3 && at(19, 35) === 0, `wall ${at(16, 33)}, inside ${at(19, 35)}, floor ${at(19, 37)}`);
  check('a leaking pan\'s floor has a grate in its middle that stops the player and lets the water by, and the other does not', leaking === SOLID_PLAYER && (sound & 3) === 3 && (right & 3) === 3, `grate ${leaking}, beside it ${sound}, the right pan's floor ${right}`);
}

console.log('-- refused by name');
{
  const refuses = (extra, paint, says) => {
    let said = '';
    try {
      createGame(room(extra, paint));
    } catch (e) {
      said = e.message;
    }
    return { ok: said.includes('"scales"') && says.test(said), said };
  };
  for (const [what, extra, paint, says] of [
    ['pans over the pivot', { arm: 4, travel: 2 }, null, /pan over the pivot at tile 30/],
    ['pans over each other', { arm: 3, travel: 2 }, null, /pans that overlap each other/],
    ['travel that puts a pan in rock', {}, (s) => s.fill(18, 40, 20, 40, ROCK), /swing their left pan into rock at tile 18, 40/],
    ['travel off the level', { y: 4, travel: 6, arm: 10 }, null, /swing their left pan off the level|into rock/],
    ['a leak that names no pan', { leak: 'middle' }, null, /leak from "middle", which is no pan/],
    ['a heavy pan that is no pan', { heavy: 'up' }, null, /filled on "up", which is no pan/],
    ['a need that is no positive number', { need: 0 }, null, /need 0 particles/],
    ['travel as long as the arm', { travel: 10 }, null, /cannot lift its end as far as it is long/],
    ['pans of no size', { pan: { w: 0, h: 4 } }, null, /a pan is \{ w, h \}/],
  ]) {
    const r = refuses(extra, paint, says);
    check(`${what} are refused, by the scales' name`, r.ok, r.said || 'not refused');
  }
}

console.log('-- out, and the proof\'s stand-in');
{
  const g = createGame(room({ heavy: 'right' }));
  const s = g.byId.scales;
  check('as made it is level, its out a half', s.out === 0.5 && s.tilt === 0.5 && s.dy === 0);
  const done = rule.work(s);
  check('worked, the pan the level means to fill is down and the other up, all the way, and its out says so', s.tilt === 1 && s.out === 1 && s.dy === -S.travel * TILE && done.readings.length === 2 && done.readings[1][0] > T.scalesNeed && done.readings[0][0] === 0, `tilt ${s.tilt}, dy ${s.dy}`);
  check('worked with no heavy pan said, it is left as it is', (() => {
    const h = createGame(room()).byId.scales;
    const d = rule.work(h);
    return h.tilt === 0.5 && !d.readings;
  })());
  // The made-up level: the ledge over the shelf is out of the jetpack's reach with the scales
  // level. Worked, the right pan is up at the ledge's height; but the proof sets out from the
  // shelf with it already up, and so cannot ride it there: a way that is only ridden is not seen
  // by the proof, which knows the pans only at rest at either end. Set down on the raised pan, as
  // a rider is once it has carried them up, the proof stands on it and steps off onto the ledge.
  const lv = { id: pour.id, ...pour.build() };
  const t0 = performance.now();
  const before = explore(lv, { worked: [], reach: [], not: ['gem'] });
  const shelf = explore(lv, { worked: ['scales'], reach: [], not: ['gem'] });
  const rim = POUR.ledge.y * TILE;
  const after = explore(lv, { worked: ['scales'], reach: ['gem'], not: [], from: { x: (POUR.right.x1 - 1) * TILE, y: rim - T.playerH } });
  const ms = performance.now() - t0;
  check('the proof cannot reach the ledge of the made-up level with the scales level', !before.reached.has('gem'), `${before.rests} resting places`);
  check('worked, the proof cannot ride the right pan up from the shelf: it sees the pans only at rest', !shelf.reached.has('gem'), `${shelf.rests} resting places`);
  check('worked, the proof set down on the raised pan stands on it and reaches the ledge', after.reached.has('gem') && after.rests > 0, `${after.rests} resting places, ${(ms / 1000).toFixed(1)}s for the three`);
  check('and is stuck nowhere, any way', !before.stuck.length && !shelf.stuck.length && !after.stuck.length, `${before.stuck.length}, ${shelf.stuck.length} and ${after.stuck.length} places`);
}

console.log('-- the sample, and two of everything');
{
  const levels = twoOfEverything();
  const lv = levels.find((l) => l.parts.some((p) => p.kind === 'scales'));
  const ids = lv.parts.filter((p) => p.kind === 'scales').map((p) => p.id);
  const g = createGame(lv);
  const s = g.byId[ids[0]];
  const moved = move(lv, s, 1);
  check('a made-up one is in the two-of-everything levels, twice', ids.length === 2, ids.join(', '));
  check('and moved, its left pan is down', moved && s.tilt === 0 && s.dy === s.travel * TILE && s.out === 0, `tilt ${s.tilt}, dy ${s.dy}`);
}

console.log('-- kept and put back mid-tilt');
{
  const s = weighed((n) => (n < 200 ? need * 0.8 : need * 0.3), 0);
  s.run(150);
  const kept = snapshot(s.g);
  const was = JSON.stringify(s.sc);
  s.run(200);
  const one = JSON.stringify(s.sc);
  const mask1 = s.g.mask.join();
  restore(s.g, kept);
  const back = JSON.stringify(s.sc) === was;
  // The same readings again from where it was kept: a fresh queue of late readings is the same.
  const t = weighed((n) => (n < 50 ? need * 0.8 : need * 0.3), 0);
  restore(t.g, kept);
  t.run(200);
  const u = weighed((n) => (n < 50 ? need * 0.8 : need * 0.3), 0);
  restore(u.g, kept);
  u.run(200);
  check('a snapshot kept mid-tilt and put back is the same scales, to the last number', back && s.sc.tilt > 0 && s.sc.tilt < 0.5, `tilt ${JSON.parse(was).tilt.toFixed(3)} kept`);
  check('and stepped on from there twice, it goes the same way both times, mask and all', JSON.stringify(t.sc) === JSON.stringify(u.sc) && t.g.mask.join() === u.g.mask.join() && one !== was && mask1.length > 0, `tilt ${t.sc.tilt.toFixed(3)} and ${u.sc.tilt.toFixed(3)}`);
}

console.log('-- the made-up levels keep every lesson');
for (const entry of [pour, leak]) {
  const said = lintLevel({ id: entry.id, ...entry.build() });
  check(`"${entry.id}" passes every rule`, said.length === 0, said.join(' / ') || 'nothing said');
}

done('the scales hold');
