// The crate's own check. In Node, with a made-up liquid read late (tools/kinds/rig.js), in the
// made-up levels of tools/kinds/water.js: it floats where the water is, without shaking; it rides
// a flooding basin with the player aboard; it drifts with the current and stops at a wall; it is
// shoved by walking into it; it never overlaps the player, never comes down on them, never lifts
// them into a roof, never drifts into them; and it stays in the level. Its picture is held to
// whole pixels and the palette. It carries its rider as it drifts, and meets a gate, a lift and
// another crate as they stand. On the real liquid it is tools/kinds/crate/liquid.mjs.
//
//   node tools/kinds/crate.mjs
import '../steady.mjs';
import { hits, listEvents } from '../../src/game.js';
import { TILE, CELL, GW, W, H, ROCK, SOLID_PLAYER, sheet, maskOf, sizeOf } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { CRATE, surfaceOf } from '../../src/parts/crate.js';
import PICTURE from '../../src/pictures/crate.js';
import { rig } from './rig.js';
import { basin, channel, BASIN } from './water.js';
import { drawnRight } from './drawn.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const built = (entry) => ({ id: entry.id, ...entry.build() });
const secs = (s) => Math.round(s / T.step);
const cellTop = (c) => Math.round(c.y / CELL) * CELL;
const cellLeft = (c) => Math.round(c.x / CELL) * CELL;
const left = BASIN.x0 * TILE;
const right = (BASIN.x1 + 1) * TILE;
const floor = BASIN.floor * TILE;

// Runs a rig for `n` steps with `input`, and watches what must never happen: the player inside
// anything solid, the crate inside a wall, or the crate moving more than its pace in a step.
function watch(r, n, input = {}, each = () => {}) {
  const c = r.g.byId.crate;
  const seen = { inside: 0, walled: 0, jumps: 0, turns: 0, knocks: [] };
  let was = cellTop(c);
  let dir = 0;
  for (let i = 0; i < n; i++) {
    const y0 = c.y;
    r.tick(typeof input === 'function' ? input(i) : input);
    const p = r.g.player;
    if (hits(r.g, p.x, p.y)) seen.inside++;
    const x0 = Math.round(c.x / CELL);
    const yc = Math.round(c.y / CELL);
    for (let cy = yc; cy < yc + CRATE.h / CELL; cy++) for (let cx = x0; cx < x0 + CRATE.w / CELL; cx++) if (r.g.level.base[cy * GW + cx] & SOLID_PLAYER) seen.walled++;
    if (c.afloat && Math.abs(c.y - y0) > Math.max(CRATE.up, CRATE.down) * T.step + 1e-6) seen.jumps++;
    const now = cellTop(c);
    if (now !== was) {
      const d = Math.sign(now - was);
      if (dir && d !== dir) seen.turns++;
      dir = d;
      was = now;
    }
    seen.knocks.push(...r.g.events.filter((e) => e.type === 'knock'));
    each(i);
  }
  return seen;
}

console.log('-- in Node, with a made-up liquid read 2 to 12 steps late');
{
  // Still water: it comes up off the floor and sits with its waterline at the surface, and stays.
  const r = rig(built(basin));
  r.water.surface = 420;
  Object.assign(r.g.player, { x: 8 * TILE, y: floor - T.playerH });
  const c = r.g.byId.crate;
  const settle = watch(r, secs(3));
  const before = c.y;
  const still = watch(r, secs(3));
  check('it floats with its waterline at the surface', Math.abs(c.y + CRATE.draft - 420) <= CRATE.slack + 0.5, `top at ${c.y.toFixed(2)}, the surface at 420`);
  check('and once there it stays put: not a cell up or down in three seconds', cellTop(c) === Math.round(before / CELL) * CELL && still.turns === 0 && Math.abs(c.y - before) <= CRATE.slack, `${before.toFixed(2)} then ${c.y.toFixed(2)}`);
  check('it never jumps: never more than its pace in a step', settle.jumps + still.jumps === 0, `${settle.jumps + still.jumps} jumps`);
}
{
  // A flood with the player aboard: water rises from the floor at 12 pixels a second to 60 over it,
  // running to the right as it comes.
  const r = rig(built(basin));
  r.water.vx = 60;
  const c = r.g.byId.crate;
  const p = r.g.player;
  let aboard = 0;
  const s = watch(r, secs(7), {}, (i) => {
    const t = i * T.step;
    r.water.surface = t < 0.5 ? null : Math.max(floor - 60, floor - (t - 0.5) * 12);
    if (p.y + T.playerH === cellTop(c) && p.x < cellLeft(c) + CRATE.w && p.x + T.playerW > cellLeft(c)) aboard++;
  });
  const rose = floor - CRATE.h - c.y;
  check('it rides a flooding basin up with the water', Math.abs(c.y + CRATE.draft - (floor - 60)) <= CRATE.slack + 0.5 && rose > 50, `risen ${rose.toFixed(1)}px, top at ${c.y.toFixed(1)}`);
  check('with the player aboard the whole way, standing on its lid', aboard >= secs(7) - 2, `aboard ${aboard} of ${secs(7)} steps`);
  check('never inside the player, nor the player inside anything', s.inside === 0, `${s.inside} steps inside`);
  check('rising, it never turns back, never jumps', s.turns === 0 && s.jumps === 0, `${s.turns} turns, ${s.jumps} jumps`);
  check('ridden, it drifts with the current and carries its rider with it, cell for cell', c.x > 25 * TILE + 20 && Math.abs(p.x - cellLeft(c) - 1) <= CELL && aboard >= secs(7) - 2, `crate from ${25 * TILE} to ${c.x.toFixed(1)}, the rider ${(p.x - cellLeft(c)).toFixed(1)}px in from its left, 1 at the start`);
}
{
  // A channel with a current to the right, a gate across it, and two crates: each meets the game's
  // solids as they are now. The nearer stops flush at the shut gate, the other flush against it;
  // the gate opened, they drift on, and a lift's slab in the water stops the first again.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(50, 0, W - 1, H - 1, ROCK);
  const level = {
    id: 'crates',
    tiles,
    base: maskOf(tiles),
    start: { x: 4 * TILE, y: 56 * TILE - T.playerH },
    parts: [
      { kind: 'lamp', id: 'key', x: 3 * TILE, y: 40 * TILE },
      { kind: 'bars', id: 'gate', flavour: 'gate', from: 'key', x: 30, y: 44, w: 1, h: 12 },
      { kind: 'lift', id: 'lift', x: 40, y: 51, w: 3, travel: 8 },
      { kind: 'crate', id: 'crate', x: 22 * TILE, y: 50 * TILE },
      { kind: 'crate', id: 'other', x: 12 * TILE, y: 50 * TILE },
    ],
  };
  const r = rig(level);
  r.water.surface = 56 * TILE - 40;
  r.water.vx = 120;
  const [a, b] = [r.g.byId.crate, r.g.byId.other];
  const inside = { solid: 0, each: 0 };
  const watchAll = (n) => {
    for (let i = 0; i < n; i++) {
      r.tick({});
      const box = (c) => [Math.round(c.x / CELL), Math.round(c.y / CELL)];
      const [ax, ay] = box(a);
      const [bx] = box(b);
      if (Math.abs(ax - bx) < CRATE.w / CELL && Math.abs(a.y - b.y) < CRATE.h) inside.each++;
      const gate = r.g.byId.gate;
      const shut = Math.round(gate.h * 4 * (1 - gate.open));
      if (shut && ax + CRATE.w / CELL > 30 * 4 && ax < 31 * 4 && ay + CRATE.h / CELL > 44 * 4 + (12 * 4 - shut)) inside.solid++;
    }
  };
  watchAll(secs(8));
  const flushGate = 30 * TILE - (cellLeft(a) + CRATE.w);
  const flushEach = cellLeft(a) - (cellLeft(b) + CRATE.w);
  check('drifting, it stops flush at a shut gate, and the crate behind it flush against it', flushGate === 0 && flushEach === 0 && inside.solid + inside.each === 0, `${flushGate}px short of the gate, ${flushEach}px between them; inside the gate ${inside.solid} steps, inside each other ${inside.each}`);
  r.g.byId.key.out = 1;
  watchAll(secs(8));
  const flushLift = 40 * TILE - (cellLeft(a) + CRATE.w);
  check('the gate opened, they drift on, and the slab of a lift stops the first, the other behind it', flushLift === 0 && cellLeft(a) - (cellLeft(b) + CRATE.w) === 0 && inside.each === 0, `${flushLift}px short of the lift, ${cellLeft(a) - (cellLeft(b) + CRATE.w)}px between them`);
}
{
  // A current to the right, then to the left: it drifts with it and stops flush at each wall.
  for (const [vx, wall, from] of [
    [100, 'right', left + 2],
    [-100, 'left', right - CRATE.w - 2],
  ]) {
    const r = rig(built(basin));
    r.water.surface = 420;
    r.water.vx = vx;
    Object.assign(r.g.player, { x: 8 * TILE, y: floor - T.playerH });
    const c = r.g.byId.crate;
    c.x = from;
    const xs = [];
    const s = watch(r, secs(6), {}, (i) => i % 15 === 0 && xs.push(c.x));
    const flush = wall === 'right' ? right - (cellLeft(c) + CRATE.w) : cellLeft(c) - left;
    // Its speed between a second and a second and a quarter, by when it has taken on the current's.
    const drift = (xs[5] - xs[4]) * 4;
    check(`it drifts with a current to the ${wall}, at half its speed`, Math.abs(drift - vx * CRATE.drift) < Math.abs(vx) * 0.08, `${drift.toFixed(1)}px a second in a current of ${vx}`);
    check(`and stops flush at the ${wall} wall, inside it never, with a knock`, flush === 0 && s.walled === 0 && s.knocks.some((e) => e.wet === 0 && e.id === 'crate'), `${flush}px off the wall, ${s.knocks.length} knocks`);
  }
}
{
  // Shoved along the dry floor by the player walking into it, to the far wall: then they walk off.
  const r = rig(built(basin));
  const c = r.g.byId.crate;
  const p = r.g.player;
  Object.assign(p, { x: left + 4, y: floor - T.playerH });
  watch(r, secs(0.3));
  const x0 = c.x;
  const s = watch(r, secs(4), { right: true });
  check('walked into, it is shoved along the floor ahead of the player', c.x - x0 > 30 && cellLeft(c) + CRATE.w === right, `from ${x0} to ${c.x.toFixed(1)}`);
  check('and the player is never inside it', s.inside === 0, `${s.inside} steps inside`);
  const px = p.x;
  watch(r, secs(1), { left: true });
  check('against the wall it is a wall: the player walks off the other way, not pinned', px - p.x > 20, `${(px - p.x).toFixed(1)}px back`);
  const shoved = rig(built(basin));
  Object.assign(shoved.g.player, { x: 30 * TILE, y: floor - T.playerH });
  const cx = shoved.g.byId.crate.x;
  watch(shoved, secs(1), { left: true });
  check('shoved from the right it goes left', shoved.g.byId.crate.x < cx - 10, `${cx} to ${shoved.g.byId.crate.x.toFixed(1)}`);
}
{
  // Drifting at the player, who floats between it and the left wall: it stops short of them; they
  // can shove it back the way it came, or fly up out of the water.
  const r = rig(built(basin));
  r.water.surface = 400;
  r.water.vx = -100;
  const c = r.g.byId.crate;
  const p = r.g.player;
  Object.assign(c, { x: 236, y: 396 });
  Object.assign(p, { x: left + 14, y: 392 });
  let closest = Infinity;
  const s = watch(r, secs(5), {}, () => {
    const level = p.y < cellTop(c) + CRATE.h && p.y + T.playerH > cellTop(c);
    if (level) closest = Math.min(closest, cellLeft(c) - (p.x + T.playerW));
  });
  check('drifting at the player, it stops short of them', s.inside === 0 && closest >= CRATE.gap - 1 && closest < 12, `${closest.toFixed(1)}px at the closest`);
  const cx = c.x;
  watch(r, secs(1.5), { right: true });
  check('and the player walking into it shoves it back against the current', c.x > cx + 10, `${cx.toFixed(1)} to ${c.x.toFixed(1)}`);
  const py = p.y;
  const up = watch(r, secs(0.5), { jet: true });
  check('or flies up out of the water: never pinned', py - p.y > 20 && up.inside === 0, `${(py - p.y).toFixed(1)}px up`);
}
{
  // Hung over the player with no water under it: it waits, and falls once they walk out from under.
  const r = rig(built(basin));
  const c = r.g.byId.crate;
  const p = r.g.player;
  Object.assign(p, { x: 200, y: floor - T.playerH });
  Object.assign(c, { x: 198, y: floor - T.playerH - CRATE.h - 4 });
  const s = watch(r, secs(1));
  check('it does not come down on the player under it', s.inside === 0 && cellTop(c) + CRATE.h <= p.y, `its bottom at ${cellTop(c) + CRATE.h}, their head at ${p.y}`);
  const out = watch(r, secs(2), { right: true });
  check('they walk out from under it, and then it falls to the floor, with a knock', out.inside === 0 && p.x > 220 && cellTop(c) + CRATE.h === floor && out.knocks.length > 0, `at ${p.x.toFixed(0)}, its bottom ${cellTop(c) + CRATE.h}`);
}
{
  // A roof a little over the player's head as they stand on it: the flood does not lift them into it.
  const level = built(basin);
  level.base = new Uint8Array(level.base);
  const roof = floor - CRATE.h - T.playerH - 4;
  for (let cx = 23 * 4; cx < 29 * 4; cx++) level.base[(roof / CELL - 1) * GW + cx] = 3;
  const r = rig(level);
  const c = r.g.byId.crate;
  const p = r.g.player;
  const s = watch(r, secs(4), {}, (i) => (r.water.surface = Math.max(floor - 40, floor - i * T.step * 12)));
  check('under a low roof it lifts its rider only until their head meets it, and no further', s.inside === 0 && cellTop(c) === p.y + T.playerH && p.y === roof, `the rider's head at ${p.y}, the roof's underside at ${roof}`);
  const t = watch(r, secs(1.5), { left: true });
  check('and the rider walks off it, into the water, free', t.inside === 0 && p.x < 25 * TILE - T.playerW, `at ${p.x.toFixed(0)}`);
}
{
  // Over a drain with no water: it falls, rests on the grate and is never lost down it.
  const r = rig(built(channel));
  const c = r.g.byId.crate;
  Object.assign(c, { x: 37 * TILE, y: 400 });
  const s = watch(r, secs(2));
  check('it stays in the level: it rests on a drain\'s grate, and never goes down it', cellTop(c) + CRATE.h === 56 * TILE && s.walled === 0, `its bottom at ${cellTop(c) + CRATE.h}`);
  check('falling onto the floor it knocks, dry', s.knocks.length === 1 && s.knocks[0].wet === 0 && s.knocks[0].speed > 100, s.knocks.map((e) => e.speed.toFixed(0)).join());
  const w = rig(built(basin));
  Object.assign(w.g.player, { x: 8 * TILE, y: floor - T.playerH });
  w.water.surface = 420;
  Object.assign(w.g.byId.crate, { y: 300 });
  const wet = watch(w, secs(2));
  check('falling into water it knocks, wet, and floats', wet.knocks.length === 1 && wet.knocks[0].wet === 1 && w.g.byId.crate.afloat, wet.knocks.map((e) => `${e.speed.toFixed(0)}/${e.wet}`).join());
}
{
  // The surface is worked out from a late box's count where the box was, not where the crate is.
  const base = built(basin).base;
  const box = [100, 190, 106, 214];
  const n = 6 * 10 * T.rest;
  const at = surfaceOf(base, n, box, sizeOf());
  check('a count is read as the surface where its box was read', Math.abs(at - (214 - 10) * CELL) < 2 && surfaceOf(base, 0, box, sizeOf()) === null, `${at?.toFixed(1)} for ten rows of water`);
  check('its one event is said, with its shape', listEvents().some((e) => e.name === 'knock' && e.fields.join() === 'x,y,speed,wet' && e.from.includes('crate')));
}
drawnRight(check, 'crate', PICTURE, (g) => g.byId.crate, built(basin), [
  (c) => c,
  (c) => Object.assign(c, { y: 401.3, x: 211.7, afloat: true }),
]);


console.log(failed ? `\n${failed} failed` : '\nthe crate holds');
process.exit(failed ? 1 : 0);
