// The ice's own check, in Node: its rule with made-up readings, in a made-up level
// (tools/kinds/ice/scenes.mjs, three small scenes after level two's beats, with made-up gauges
// counting the liquid). Its water on the real liquid is tools/kinds/ice/liquid.mjs.
//
//   node tools/kinds/ice.mjs
//
// In Node: the ice is in the mask from the start; a cell in the flame's cone melts in the time
// HEAT says, one outside it never does, and rock keeps the flame off; heat drains; the player is
// never inside ice and ice never forms, through a minute of play; the field restamps no more often than HEAT says; a
// second kind made up here that holds a field by the helper alone melts the same, step for step;
// ice laid over the start or in the rock is refused; the search of tools/reach.mjs finds its way
// through an ice floor, by melting it as it flies, and not without the flame; and the picture is
// drawn in whole pixels and the palette's colours, in rectangles; and the ice is counted in four
// reads, so that the search over a level with a large field of it is as quick as over one without.
//
// And what is too thin to stand, in a room made up here: a column one cell wide and one two cells
// wide left by a burn crumble within half a second, and the part's `out` comes to 1; one three
// cells wide stands; a cell that goes is open in the mask at once and nothing else in it moves; a
// skin two cells thick left over a hole goes; a run that ends in a wall, or rows lying on a floor,
// stand; ice the flame never touched stands however thin; what the flame leaves of a pane crumbles
// from its ends inward over several stamps and is said as melting is; and a pillar two cells wide
// that the freeze tool makes stands until its thaw, the flame put to it or not.
import '../steady.mjs';
import { TILE, CELL, CPT, GW, GH, ICE, seedParticles, sheet, maskOf, mulberry32, ROCK, EMPTY, W, H } from '../../src/level.js';
import { createGame, step, listEvents, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { iceField, thaw, crumble, HEAT, FROZEN } from '../../src/parts/icefield.js';
import { ICE as THIN } from '../../src/parts/ice.js';
import { FROST } from '../../src/parts/frost.js';
import { T } from '../../src/tuning.js';
import { C } from '../../src/palette.js';
import { explore, met } from '../reach.mjs';
import scenes, { SPOTS } from './ice/scenes.mjs';
import gauge from './ice/gauge.mjs';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const kinds = { ...KINDS, gauge };
const level = { id: scenes.id, ...scenes.build() };
const dt = T.step;
const blank = () => [new Float32Array(PROBES * 4), new Float32Array(PROBES * 4)];
const fresh = (lv = level, ks = kinds) => {
  const g = createGame(lv, ks);
  const [sensors, seen] = blank();
  return { g, tick: (input = {}) => step(g, input, sensors, seen, dt) };
};
const iceCells = (g) => g.mask.reduce((n, v) => n + (v & ICE ? 1 : 0), 0);
const f2 = (v) => v.toFixed(2);

console.log('-- in Node');
{
  const { g } = fresh();
  const want = level.parts.filter((p) => p.kind === 'ice').reduce((n, p) => n + p.w * p.h * CPT * CPT, 0);
  const all = ['floor', 'store', 'fall'].every((id) => {
    const p = level.parts.find((q) => q.id === id);
    for (let cy = p.y * CPT; cy < (p.y + p.h) * CPT; cy++) for (let cx = p.x * CPT; cx < (p.x + p.w) * CPT; cx++) if (g.mask[cy * GW + cx] !== FROZEN) return false;
    return true;
  });
  check('the ice is in the mask from the start, as ice and solid to both', all && iceCells(g) === want, `${iceCells(g)} cells of ${want}`);
  const laid = seedParticles(level, 1, kinds);
  let inIce = 0;
  for (let i = 0; i < laid.length; i += 6) if (g.mask[Math.floor(laid[i + 1] / CELL) * GW + Math.floor(laid[i] / CELL)] & ICE) inIce++;
  check('wet ice is laid at resting density, every particle in a cell of ice', laid.length / 6 === want * T.rest && inIce === want * T.rest, `${laid.length / 6} laid, ${inIce} in ice`);
  check('its event is in the list the sound is held to', listEvents(kinds).some((e) => e.name === 'melt' && e.fields.join() === 'x,y'));
}

// Burning with the player held where they are, as if they could hover on the spot: the flame on,
// the tank kept full, the player put back each step. Gives the step each cell melted at.
function pinned(spot, steps, at = SPOTS[spot]) {
  const { g, tick } = fresh();
  const f = g.byId[spot].f;
  const gone = new Float64Array(f.cells.length).fill(-1);
  const hottest = new Float32Array(f.cells.length);
  for (let i = 0; i < steps; i++) {
    Object.assign(g.player, at, { vx: 0, vy: 0, fuel: 1 });
    tick({ jet: true });
    for (let k = 0; k < f.cells.length; k++) {
      if (gone[k] < 0 && !f.cells[k]) gone[k] = g.time;
      hottest[k] = Math.max(hottest[k], f.heat[k]);
    }
  }
  return { g, f, gone, hottest };
}
// Where a cell of a field is from the middle of the player's feet, in level pixels.
const from = (f, k, at) => ({ dx: (f.x + (k % f.w) + 0.5) * CELL - (at.x + T.playerW / 2), dy: (f.y + Math.floor(k / f.w) + 0.5) * CELL - (at.y + T.playerH) });
const takes = (dy) => HEAT.near + ((HEAT.far - HEAT.near) * Math.max(0, dy)) / HEAT.below;
{
  // The flame is lit the step after the jet is held, and the ice is heated the step after that,
  // since the machines are stepped before the player: so two steps late, and a stamp at most late.
  const { f, gone, hottest } = pinned('fall', 120);
  const late = [];
  let inCone = 0;
  let outside = 0;
  let heatedOutside = 0;
  for (let k = 0; k < f.cells.length; k++) {
    const { dx, dy } = from(f, k, SPOTS.fall);
    const cone = Math.abs(dx) < HEAT.side && dy > -HEAT.above && dy < HEAT.below;
    if (cone) {
      inCone++;
      const want = takes(dy) + dt;
      if (!(gone[k] >= want - 1e-6 && gone[k] <= want + HEAT.every + 2 * dt + 1e-6)) late.push(`${dx},${dy}: ${f2(gone[k])}s for ${f2(want)}s`);
    } else {
      outside++;
      if (gone[k] >= 0 || hottest[k] > 0) heatedOutside++;
    }
  }
  const nearest = [...f.cells.keys()].filter((k) => Math.abs(from(f, k, SPOTS.fall).dx) < 2 && from(f, k, SPOTS.fall).dy === 1)[0];
  const farthest = [...f.cells.keys()].filter((k) => Math.abs(from(f, k, SPOTS.fall).dx) < 2 && from(f, k, SPOTS.fall).dy === 21)[0];
  check(
    'a cell in the cone melts in the time HEAT says, from the feet to the end of the cone',
    inCone > 30 && late.length === 0,
    late.slice(0, 3).join('; ') || `${inCone} cells; at the feet ${f2(gone[nearest])}s for ${f2(takes(1))}s, at the end ${f2(gone[farthest])}s for ${f2(takes(21))}s`,
  );
  check('and one outside it never does, nor gains any heat at all, in two seconds of burning', outside > 1000 && heatedOutside === 0, `${heatedOutside} of ${outside} touched`);
}
{
  // Rock between the feet and the ice keeps the flame off it: a player on a floor of rock a tile
  // thick over a block of ice burns and melts nothing, and with the rock gone melts it.
  const roofed = (rock) => {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(3, 10, 30, 40, EMPTY);
    if (rock) fill(3, 30, 30, 30, ROCK);
    const lv = { id: 'roof', tiles, base: maskOf(tiles), start: { x: 5 * TILE, y: 12 * TILE }, parts: [{ kind: 'ice', id: 'block', x: 10, y: 31, w: 6, h: 3 }] };
    const g = createGame(lv, kinds);
    const [s, seen] = blank();
    const at = { x: 13 * TILE - T.playerW / 2, y: (rock ? 30 : 31) * TILE - T.playerH };
    for (let i = 0; i < 120; i++) {
      Object.assign(g.player, at, { vx: 0, vy: 0, fuel: 1 });
      step(g, { jet: true }, s, seen, dt);
    }
    return g.byId.block.f;
  };
  const under = roofed(true);
  const open = roofed(false);
  check('rock between the flame and the ice keeps it off, and without the rock it melts', under.left === under.total && under.heat.every((h) => h === 0) && open.left < open.total, `${under.total - under.left} melted under rock, ${open.total - open.left} without`);
}
{
  // Heated for a moment and left, a cell cools at the rate HEAT says and is still ice.
  const { g, tick } = fresh();
  const f = g.byId.fall.f;
  for (let i = 0; i < 4; i++) {
    Object.assign(g.player, SPOTS.fall, { vx: 0, vy: 0, fuel: 1 });
    tick({ jet: true });
  }
  Object.assign(g.player, SPOTS.fall, { vx: 0, vy: 0 });
  const k = [...f.cells.keys()].find((k) => Math.abs(from(f, k, SPOTS.fall).dx) < 2 && from(f, k, SPOTS.fall).dy === 1);
  tick({});
  const was = f.heat[k];
  for (let i = 0; i < 60; i++) tick({});
  const second = f.heat[k];
  for (let i = 0; i < 60 * HEAT.cool; i++) tick({});
  const drop = was - second;
  check('heat left alone drains away, at the rate HEAT says, and the ice is whole again', was > 0.1 && Math.abs(drop - 1 / HEAT.cool) < 0.02 && f.heat.every((h) => h === 0) && f.left === f.total, `${f2(was)} then ${f2(second)} a second later, then ${f.heat.filter((h) => h > 0).length} cells warm and ${f.total - f.left} melted`);
}
{
  // A minute of rough play over all three scenes: random burns, runs and waits, with the player
  // put on each scene's ice in turn. Never inside ice, and never more stamps than HEAT allows.
  const { g, tick } = fresh();
  let seed = 3;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0), seed / 4294967296);
  const inIce = () => {
    const p = g.player;
    for (let cy = Math.floor(p.y / CELL); cy <= Math.floor((p.y + T.playerH - 0.001) / CELL); cy++)
      for (let cx = Math.floor(p.x / CELL); cx <= Math.floor((p.x + T.playerW - 0.001) / CELL); cx++) if (g.mask[cy * GW + cx] & ICE) return true;
    return false;
  };
  const fields = ['floor', 'store', 'fall'].map((id) => g.byId[id].f);
  const stamps = fields.map(() => []);
  let was = fields.map((f) => f.stamp);
  let inside = 0;
  // Ice is never made: a cell that is not ice is never ice again, which is what keeps the player
  // from being sealed in. (Inside is looked at after the step, when the game has already put a
  // player that a solid landed on somewhere free, so this is the stricter of the two.)
  let formed = 0;
  let had = fields.map((f) => f.cells.slice());
  let input = {};
  let hold = 0;
  let melts = 0;
  for (let i = 0; i < 3600; i++) {
    if (i % 300 === 0) Object.assign(g.player, SPOTS[['floor', 'store', 'fall'][(i / 300) % 3]], { vx: 0, vy: 0 });
    if (hold-- <= 0) {
      hold = 3 + Math.floor(rnd() * 25);
      const d = rnd();
      input = { left: d < 0.2, right: d > 0.8, burn: rnd() < 0.7 };
    }
    // Mostly a feathered burn, as a player melting ice burns, and now and then a long one.
    tick({ ...input, jet: input.burn ? i % 20 < 8 : hold % 7 < 5 });
    melts += g.events.filter((e) => e.type === 'melt').length;
    if (inIce()) inside++;
    fields.forEach((f, j) => f.cells.forEach((c, k) => c && !had[j][k] && formed++));
    had = fields.map((f) => f.cells.slice());
    fields.forEach((f, j) => f.stamp !== was[j] && stamps[j].push(g.time));
    was = fields.map((f) => f.stamp);
  }
  const gaps = stamps.flatMap((s) => s.slice(1).map((t, i) => t - s[i]));
  const melted = fields.reduce((n, f) => n + f.total - f.left, 0);
  check('the player is never inside ice, and no ice forms, through a minute of play over every scene', inside === 0 && formed === 0 && melted > 200 && melts > 20, `${inside} steps inside, ${formed} cells formed; ${melted} cells melted, melt said ${melts} times`);
  check(`a field restamps no more than once every ${HEAT.every}s`, gaps.length > 10 && Math.min(...gaps) >= HEAT.every - dt / 2, `${gaps.length + stamps.length} stamps, the closest ${f2(Math.min(...gaps))}s apart`);
}
{
  // While the flame is on the ice, where it melts is said four times a second or so, and not
  // once a cell; with the flame off, never. The player is held on the ice as it goes down.
  const { g, tick } = fresh();
  const f = g.byId.fall.f;
  let said = 0;
  let off = 0;
  let on = 0;
  for (let i = 0; i < 120; i++) {
    const i0 = Math.floor((SPOTS.fall.x + T.playerW / 2) / CELL) - f.x;
    let top = 0;
    while (top < f.h - 1 && !f.cells[top * f.w + i0]) top++;
    Object.assign(g.player, SPOTS.fall, { y: (f.y + top) * CELL - T.playerH, vx: 0, vy: 0, fuel: 1 });
    tick({ jet: true });
    said += g.events.filter((e) => e.type === 'melt' && e.id === 'fall').length;
    if (f.hot) on += dt;
  }
  for (let i = 0; i < 120; i++) {
    tick({});
    off += g.events.filter((e) => e.type === 'melt').length;
  }
  check('melting is said a few times a second while the flame is on it, and not with it off', said / on >= 3 && said / on <= 5 && off === 0 && f.total - f.left > 100, `${said} in ${f2(on)}s of the flame on ice, over ${f.total - f.left} cells; ${off} after`);
}
{
  // A second kind, made up here, holds a field of the same cells by the helper alone, as the
  // freeze tool's frost will, and does not import the ice: played the same, it melts the same,
  // step for step, cell for cell, and says the same.
  // It asks for slivers to crumble, as the ice does, with numbers of its own of the same size.
  const rule = { ...THIN };
  const frost = {
    events: { melt: '{x, y} the made-up frost is melting under the flame' },
    create: (def, lv) => ({ ...def, f: iceField({ x: def.x * CPT, y: def.y * CPT, w: def.w * CPT, h: def.h * CPT }, null, lv.base) }),
    field: (p) => p.f,
    step(p, ctx) {
      const fell = crumble(p.f, ctx.solid, ctx.dt, rule);
      const said = thaw(p.f, ctx.player, ctx.dt) ?? fell;
      if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
    },
  };
  const same = { ...level, parts: level.parts.map((p) => (p.kind === 'ice' ? { ...p, kind: 'frost', wet: undefined } : p)) };
  const a = fresh(level);
  const b = fresh(same, { ...kinds, frost });
  let differ = -1;
  let melted = 0;
  for (let i = 0; i < 1800 && differ < 0; i++) {
    const input = { jet: i % 20 < 8, right: i % 300 > 250 };
    if (i % 600 === 0) for (const t of [a, b]) Object.assign(t.g.player, SPOTS[['floor', 'store', 'fall'][i / 600]], { vx: 0, vy: 0 });
    a.tick(input);
    b.tick(input);
    const said = (g) => JSON.stringify(g.events.filter((e) => e.type === 'melt'));
    if (said(a.g) !== said(b.g) || a.g.mask.some((v, k) => v !== b.g.mask[k]) || a.g.player.y !== b.g.player.y) differ = i;
  }
  for (const id of ['floor', 'store', 'fall']) melted += a.g.byId[id].f.total - a.g.byId[id].f.left;
  check('the helper used by a second made-up kind melts identically, without that kind importing the ice', differ < 0 && melted > 100, differ < 0 ? `${melted} cells melted alike over 30 seconds` : `they part at step ${differ}`);
}
{
  const refused = (parts, start) => {
    try {
      createGame({ ...level, start: start ?? level.start, parts }, kinds);
      return '';
    } catch (e) {
      return e.message;
    }
  };
  const over = refused([{ kind: 'ice', id: 'lid', x: 5, y: 42, w: 3, h: 2 }]);
  const rock = refused([{ kind: 'ice', id: 'wall', x: 1, y: 30, w: 4, h: 2 }]);
  check('ice laid over the player, or in the rock, is refused by name', over.includes('"lid"') && over.includes('start') && rock.includes('"wall"') && rock.includes('rock'), `${over} / ${rock}`);
}
{
  // The search, which knows nothing of ice, finds its way down through the floor to the gem by
  // flying about on it until it has melted, as a player would; with it worked, at once; and with
  // the flame taken away from the ice, never. Nowhere is the player stuck short of the exit.
  const flying = explore(level, { worked: [], reach: ['gem'], not: [] }, kinds);
  // Without the flame, so that what opens the floor in the worked stage is `work` and nothing else.
  const flameless = { ...kinds, ice: { ...kinds.ice, step: undefined } };
  const worked = explore(level, { worked: ['floor'], reach: ['gem'], not: [] }, flameless);
  const cold = explore(level, { worked: [], reach: ['gem'], not: [] }, flameless);
  check('reach finds its way through an ice floor, melting it by flying', met('gem', flying) && met('exit', flying) && !flying.stuck.length && !flying.unsettled, `${flying.rests} resting places, ${flying.stuck.length} stuck`);
  check('and through it worked, and not with the flame taken from the ice', met('gem', worked) && !met('gem', cold), `worked: ${worked.rests} resting places; without the flame: ${cold.rests}, the gem ${met('gem', cold) ? 'reached' : 'not reached'}`);
}
{
  // The picture, drawn onto a context that keeps every call: rectangles only, at whole pixels, in
  // the palette's colours (or one of them with some let through), and never writing the game.
  const PICTURES = await import('../../src/pictures/index.js');
  const pic = PICTURES.ice;
  const palette = new Set(Object.values(C).map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(',')));
  const inPalette = (s) => {
    const m = /^rgba\((\d+),(\d+),(\d+),(0?\.\d+|1)\)$/.exec(s);
    return m ? palette.has(`${m[1]},${m[2]},${m[3]}`) : /^#[0-9a-f]{6}$/i.test(s) && palette.has([1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(','));
  };
  const record = () => {
    const log = [];
    let style = '';
    const ctx = new Proxy(
      {},
      {
        get: (_, k) => (k === 'fillRect' ? (x, y, w, h) => log.push([x, y, w, h, style]) : k === 'fillStyle' ? style : () => log.push(['refused', k])),
        set: (_, k, v) => (k === 'fillStyle' ? ((style = v), true) : (log.push(['refused', k]), true)),
      },
    );
    return { ctx, log };
  };
  const view = { x: 0, y: 0, w: 1440, h: 512, clock: 1 };
  const states = [];
  const { g, tick } = fresh();
  const shot = (name) => {
    const before = JSON.stringify(g.parts.map((p) => (p.f ? { ...p, f: [...p.f.cells, ...p.f.heat] } : p)));
    const r = record();
    for (const p of g.parts) if (p.kind === 'ice') pic.front(r.ctx, p, g, view);
    const lights = [];
    for (const p of g.parts) if (p.kind === 'ice') pic.lights(p, g, (x, y, l, s = 1) => lights.push([x, y, l.radius, l.strength * s]));
    const after = JSON.stringify(g.parts.map((p) => (p.f ? { ...p, f: [...p.f.cells, ...p.f.heat] } : p)));
    states.push({ name, log: r.log, lights, wrote: before !== after });
  };
  shot('whole');
  for (let i = 0; i < 20; i++) {
    Object.assign(g.player, SPOTS.store, { vx: 0, vy: 0, fuel: 1 });
    tick({ jet: true });
  }
  shot('melting');
  for (let i = 0; i < 400; i++) tick({});
  shot('cooled');
  const bad = states.flatMap((s) => s.log.filter((r) => r[0] === 'refused' || !r.slice(0, 4).every(Number.isInteger) || !inPalette(r[4])).map((r) => `${s.name}: ${r.join(' ')}`));
  check('the picture is rectangles at whole pixels in the palette, and never writes the game', bad.length === 0 && states.every((s) => !s.wrote), bad.slice(0, 3).join('; ') || states.map((s) => `${s.name} ${s.log.length} rectangles`).join(', '));
  const [whole, melting, cooled] = states;
  check('melting shows as it goes, and its glow is lit there; cooled, only the hole is left', melting.log.length > whole.log.length && melting.lights.length === 4 && cooled.lights.length === 3 && cooled.log.length !== whole.log.length, `${whole.lights.length}, ${melting.lights.length} and ${cooled.lights.length} lights`);
}

console.log('-- what is too thin to stand');
// A room of its own, made up here: four columns of ice two tiles wide standing on the floor, to be
// burnt down from the top so that one, two, three and four cells of each are left; a slab over a drop
// between two ledges, burnt so that a skin is left over the hole; a column against a wall, burnt
// so that a cell is left against the wall; a slab on the floor, burnt so that two rows are left on
// the floor; and a pane a cell thick, laid as a level might lay one, that the flame never touches.
const SLIVERS = (() => {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 4, 170, 56, EMPTY);
  fill(66, 30, 69, 31, ROCK);
  fill(78, 30, 81, 31, ROCK);
  fill(90, 40, 93, 56, ROCK);
  const parts = [
    { kind: 'ice', id: 'one', x: 10, y: 51, w: 2, h: 6, wet: true },
    { kind: 'ice', id: 'two', x: 30, y: 51, w: 2, h: 6, wet: true },
    { kind: 'ice', id: 'three', x: 50, y: 51, w: 2, h: 6, wet: true },
    { kind: 'ice', id: 'four', x: 58, y: 51, w: 2, h: 6, wet: true },
    { kind: 'ice', id: 'skin', x: 70, y: 30, w: 8, h: 2, wet: true },
    { kind: 'ice', id: 'wall', x: 94, y: 51, w: 2, h: 6, wet: true },
    { kind: 'ice', id: 'floor', x: 110, y: 55, w: 6, h: 2, wet: true },
    { kind: 'ice', id: 'pane', x: 130, y: 40, w: 4, h: 1 },
  ];
  return { id: 'slivers', tiles, base: maskOf(tiles), start: { x: 150 * TILE, y: 57 * TILE - T.playerH }, parts };
})();
// Out of the way of every part, on the floor at the far end of the room.
const AWAY = { x: 160 * TILE, y: 57 * TILE - T.playerH };
// The cells of a field whose middle is in the flame's cone across, with its middle at `mid`.
const coneCols = (f, mid) => [...Array(f.w).keys()].filter((i) => Math.abs((f.x + i + 0.5) * CELL - mid) < HEAT.side);
// Burns a part from its top, the player held with the middle of their feet at `mid` and the feet
// on the highest ice under the flame, as a player burning down follows the hole, until `done(f)`
// or the clock has run `most` seconds; then the player is put out of the way. Gives back when the
// burn ended. Each step, `watch` is handed the game. With `hover`, the feet are held that many
// pixels over the top of the part instead, and the flame reaches only so far down into it.
function burnDown(t, id, mid, done, { most = 20, watch = () => {}, hover = null } = {}) {
  const f = t.g.byId[id].f;
  const cols = coneCols(f, mid);
  const t0 = t.g.time;
  while (!done(f) && t.g.time - t0 < most) {
    let top = f.h;
    for (const i of cols) for (let j = 0; j < f.h; j++) if (f.cells[j * f.w + i]) top = Math.min(top, j);
    if (top === f.h) top = f.h - 1;
    const feet = hover === null ? (f.y + top) * CELL : f.y * CELL - hover;
    Object.assign(t.g.player, { x: mid - T.playerW / 2, y: feet - T.playerH, vx: 0, vy: 0, fuel: 1 });
    t.tick({ jet: true });
    watch(t.g);
  }
  Object.assign(t.g.player, AWAY, { vx: 0, vy: 0 });
  return t.g.time;
}
// The cone's columns gone from the top of a field down to its foot.
const burntThrough = (mid) => (f) => coneCols(f, mid).every((i) => [...Array(f.h).keys()].every((j) => !f.cells[j * f.w + i]));
// Steps with the flame off for `seconds`, the player out of the way, and gives back when each of
// `id`'s cells went, from the end of the burn.
function after(t, id, seconds, from, watch = () => {}) {
  const f = t.g.byId[id].f;
  let last = -1;
  for (let i = 0; i < seconds / dt; i++) {
    const was = f.left;
    Object.assign(t.g.player, AWAY, { vx: 0, vy: 0 });
    t.tick({});
    watch(t.g);
    if (f.left !== was) last = t.g.time - from;
  }
  return last;
}
// The cells of a field standing in its columns `cols`.
const standing = (f, cols) => cols.reduce((n, i) => n + [...Array(f.h).keys()].filter((j) => f.cells[j * f.w + i]).length, 0);
const WITHIN = 0.5;
// Feet held this high over a slab two tiles thick, the flame's cone reaches the middles of its top
// six rows of cells and not of the last two (HEAT.below is 22 pixels).
const SIX = HEAT.below - 2 * 5 - 2;
{
  // A column of one cell and one of two, left standing by a burn down a column two tiles wide with
  // the flame off its middle, go within half a second of the burn ending, crumbling from their
  // ends one cell after another, and one of three the same; and a column four cells wide stands. And as each cell goes, its
  // place in the mask is open (no ice, nothing solid) the step it goes from the field, and nothing
  // else in the mask moves: the water frozen in it is let go, and none is held in a cell that is
  // solid without being ice, which is how water would be lost.
  const t = fresh(SLIVERS);
  const g = t.g;
  let wrong = 0;
  let freed = 0;
  let was = g.mask.slice();
  const fields = ['one', 'two', 'three', 'four'].map((id) => g.byId[id].f);
  let had = fields.map((f) => f.cells.slice());
  const watch = (gm) => {
    for (const [n, f] of fields.entries()) {
      for (let k = 0; k < f.cells.length; k++) {
        if (!had[n][k] || f.cells[k]) continue;
        const at = (f.y + Math.floor(k / f.w)) * GW + f.x + (k % f.w);
        freed++;
        if (gm.mask[at] !== 0) wrong++;
      }
      had[n] = f.cells.slice();
    }
    // Nothing but the cells of these fields changed in the mask.
    for (let k = 0; k < gm.mask.length; k++) if (gm.mask[k] !== was[k] && !(was[k] === FROZEN && gm.mask[k] === 0)) wrong++;
    was = gm.mask.slice();
  };
  const left = {};
  for (const [id, off] of [['one', 9], ['two', 11], ['three', 13], ['four', 15]]) {
    const f = g.byId[id].f;
    const mid = f.x * CELL + off;
    const keep = [...Array(f.w).keys()].filter((i) => !coneCols(f, mid).includes(i));
    const end = burnDown(t, id, mid, burntThrough(mid), { watch });
    const at = { end: standing(f, keep) };
    at.last = after(t, id, 2, end, watch);
    at.then = standing(f, keep);
    at.keep = keep.length;
    at.out = g.byId[id].out;
    left[id] = at;
  }
  const say = (a) => `${a.keep} left by the flame, ${a.end} of their cells standing as it ended, ${a.then} two seconds later${a.last >= 0 ? `, the last gone ${f2(a.last)}s after` : ''}`;
  check(`a column one cell wide left standing by a burn is gone within ${WITHIN}s of the burn, and the part's out is 1`, left.one.keep === 1 && left.one.then === 0 && left.one.last <= WITHIN && left.one.out === 1, say(left.one));
  check(`and one two cells wide, the same`, left.two.keep === 2 && left.two.then === 0 && left.two.last <= WITHIN && left.two.out === 1, say(left.two));
  check(`and one three cells wide, the same: thinner than a tile goes`, left.three.keep === 3 && left.three.then === 0 && left.three.last <= WITHIN && left.three.out === 1, say(left.three));
  check('a column four cells wide, a tile, stands', left.four.keep === 4 && left.four.end === 4 * 6 * CPT && left.four.then === left.four.end && g.byId.four.out < 1, say(left.four));
  check("each cell that goes is open in the mask the step it goes, and nothing else in it moves: its water is let go, and none is held in rock", wrong === 0 && freed > 3 * 2 * 6 * CPT, `${freed} cells gone, ${wrong} wrong`);
}
{
  // A skin left over a hole: a slab two tiles thick over a drop, burnt from the top for as long
  // as it takes the flame to melt all but the last two rows of cells under it, hovering so that the
  // flame reaches no further. The skin goes, from
  // where it meets the ice the flame did not reach, inward; the ice beside the hole stands.
  const t = fresh(SLIVERS);
  const f = t.g.byId.skin.f;
  const mid = 74 * TILE;
  const cols = coneCols(f, mid);
  const row = (j) => cols.filter((i) => f.cells[j * f.w + i]).length;
  const end = burnDown(t, 'skin', mid, () => row(f.h - 3) === 0 && row(0) === 0, { most: 5, hover: SIX });
  const skin = row(f.h - 2) + row(f.h - 1);
  const beside = f.left - skin;
  const last = after(t, 'skin', 2, end);
  check(`a skin of ice two cells thick left over a hole goes within ${WITHIN}s, and the ice beside the hole stands`, skin === 2 * cols.length && row(f.h - 2) + row(f.h - 1) === 0 && last <= WITHIN && f.left === beside, `${skin} cells of skin as the burn ended, ${row(f.h - 2) + row(f.h - 1)} two seconds later, the last gone ${f2(last)}s after; ${f.left} of the ${beside} beside it standing`);
}
{
  // A thin run that ends in a wall at one end, or a floor, stands: a cell left against the wall
  // by the same burn as the column one cell wide, and two rows left on the floor by a burn like
  // the skin's.
  const t = fresh(SLIVERS);
  const w = t.g.byId.wall.f;
  const mid = w.x * CELL + 9;
  const keep = [...Array(w.w).keys()].filter((i) => !coneCols(w, mid).includes(i));
  const end = burnDown(t, 'wall', mid, burntThrough(mid));
  const was = standing(w, keep);
  after(t, 'wall', 2, end);
  const f = t.g.byId.floor.f;
  const fmid = 113 * TILE;
  const cols = coneCols(f, fmid);
  const row = (j) => cols.filter((i) => f.cells[j * f.w + i]).length;
  const fend = burnDown(t, 'floor', fmid, () => row(f.h - 3) === 0 && row(0) === 0, { most: 5, hover: SIX });
  const lying = row(f.h - 2) + row(f.h - 1);
  after(t, 'floor', 2, fend);
  check('a run a cell wide that ends in a wall stands, and two rows lying on a floor stand', keep.length === 1 && was === 6 * CPT && standing(w, keep) === was && lying === 2 * cols.length && row(f.h - 2) + row(f.h - 1) === lying, `${standing(w, keep)} of ${was} against the wall, ${row(f.h - 2) + row(f.h - 1)} of ${lying} on the floor, two seconds after`);
}
{
  // Ice the flame has never touched stands however thin: a pane a cell thick and sixteen long in
  // the air, laid so (a field made here in place of the tile the level names), stands for three
  // seconds while another part beside it melts.
  const t = fresh(SLIVERS);
  const p = t.g.byId.pane;
  p.f = iceField({ x: p.x * CPT, y: p.y * CPT, w: p.w * CPT, h: 1 }, null, SLIVERS.base);
  p.f.stamp = 1;
  burnDown(t, 'one', t.g.byId.one.f.x * CELL + 9, burntThrough(t.g.byId.one.f.x * CELL + 9));
  after(t, 'pane', 3, t.g.time);
  // The pane in the mask, and nothing under it: the tile the level named is not left there.
  const mask = [...Array(p.w * CPT).keys()].every((i) => t.g.mask[p.y * CPT * GW + p.x * CPT + i] === FROZEN && t.g.mask[(p.y * CPT + 1) * GW + p.x * CPT + i] === 0);
  check('ice the flame has never touched stands however thin', p.f.left === p.f.total && p.f.total === 16 && mask && t.g.byId.one.f.left < t.g.byId.one.f.total, `${p.f.left} of ${p.f.total} cells of a pane a cell thick standing three seconds on`);
}
{
  // The same pane with the flame put to its left end: what the flame leaves of it crumbles, from
  // its two ends inward, a cell at a time from each, over several stamps, and it is said where it
  // goes as melting is said.
  const t = fresh(SLIVERS);
  const p = t.g.byId.pane;
  p.f = iceField({ x: p.x * CPT, y: p.y * CPT, w: p.w * CPT, h: 1 }, null, SLIVERS.base);
  p.f.stamp = 1;
  const f = p.f;
  const at = { x: f.x * CELL - T.playerW / 2, y: f.y * CELL - T.playerH };
  while (f.left === f.total && t.g.time < 2) {
    Object.assign(t.g.player, at, { vx: 0, vy: 0, fuel: 1 });
    t.tick({ jet: true });
  }
  const flamed = f.total - f.left;
  const gone = new Float64Array(f.w).fill(-1);
  const t0 = t.g.time;
  let said = 0;
  for (let i = 0; i < 2 / dt; i++) {
    Object.assign(t.g.player, AWAY, { vx: 0, vy: 0 });
    t.tick({});
    said += t.g.events.filter((e) => e.type === 'melt' && e.id === 'pane' && e.y > f.y * CELL && e.y < (f.y + 1) * CELL).length;
    for (let k = 0; k < f.w; k++) if (gone[k] < 0 && !f.cells[k]) gone[k] = t.g.time - t0;
  }
  // From the end of what the flame left, inward: each cell goes no later than any further in.
  const rest = [...Array(f.w).keys()].filter((k) => k >= flamed);
  const inward = (k) => Math.min(k - flamed, f.w - 1 - k);
  const ordered = rest.every((a) => rest.every((b) => inward(a) >= inward(b) || gone[a] <= gone[b]));
  const times = new Set(rest.map((k) => gone[k].toFixed(3)));
  const last = Math.max(...rest.map((k) => gone[k]));
  check(
    `a pane cut into by the flame crumbles from its ends inward, over ${times.size} stamps, gone within ${WITHIN}s, and is said as melting is`,
    flamed > 0 && rest.length > 6 && rest.every((k) => gone[k] >= 0) && ordered && times.size >= 3 && last <= WITHIN && said >= 1 && f.left === 0 && p.out === 1,
    `${flamed} cells taken by the flame, the ${rest.length} left gone from ${f2(Math.min(...rest.map((k) => gone[k])))}s to ${f2(last)}s, said ${said} times`,
  );
}
{
  // The frost does not crumble: a pillar two cells wide that the freeze tool makes, out of a made-up
  // window of the liquid with water in two columns, and the flame then put to its top, stands until
  // its thaw. The player presses on the floor beside it and is put out of the way before the window
  // lands, so all the water in the pulse freezes.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 4, 170, 56, EMPTY);
  const lv = { id: 'pillar', tiles, base: maskOf(tiles), start: { x: 150 * TILE, y: 57 * TILE - T.playerH }, assumes: ['frost'], parts: [{ kind: 'frost', id: 'coil' }] };
  const g = createGame(lv, kinds);
  const [s, seen] = blank();
  const pillar = [200, 201];
  const cells = new Float32Array(GW * GH);
  for (const cx of pillar) for (let cy = 4 * CPT; cy < 57 * CPT; cy++) cells[cy * GW + cx] = T.rest;
  const win = { x0: 0, y0: 0, w: GW, h: GH, cells, stamp: 1 };
  const tick = (input = {}) => {
    win.stamp++;
    step(g, input, s, seen, dt, win);
  };
  Object.assign(g.player, { x: 200 * CELL - T.playerW / 2, y: 57 * TILE - T.playerH, vx: 0, vy: 0 });
  step(g, { freeze: true }, s, seen, dt, win);
  Object.assign(g.player, AWAY, { vx: 0, vy: 0 });
  tick({});
  const u = g.byId.coil.pulses[0];
  const f = u?.f;
  const wide = f ? new Set([...f.cells.keys()].filter((k) => f.cells[k]).map((k) => f.x + (k % f.w))).size : 0;
  // The flame on its top until it has taken a cell or two.
  let top = f ? Math.min(...[...f.cells.keys()].filter((k) => f.cells[k]).map((k) => Math.floor(k / f.w))) : 0;
  const total = f?.total ?? 0;
  for (let i = 0; f && f.left === total && i < 120; i++) {
    Object.assign(g.player, { x: 201 * CELL - T.playerW / 2, y: (f.y + top) * CELL - T.playerH, vx: 0, vy: 0, fuel: 1 });
    tick({ jet: true });
  }
  const burnt = f ? total - f.left : 0;
  Object.assign(g.player, AWAY, { vx: 0, vy: 0 });
  for (let i = 0; i < 3 / dt; i++) {
    Object.assign(g.player, AWAY, { vx: 0, vy: 0 });
    tick({});
  }
  const stood = f ? f.left : 0;
  const lasts = g.time - (u?.born ?? 0) < FROST.lasts;
  check("the frost's pillars are untouched: one two cells wide that the freeze made, with the flame put to it, stands until its thaw", f && wide === 2 && burnt > 0 && stood === total - burnt && lasts && g.byId.coil.pulses.length === 1, `${total} cells, ${wide} wide; ${burnt} melted by the flame, ${stood} standing three seconds on`);
}

console.log('-- the down burn');
// A slab of ice two tiles thick across a gap in a floor, with air under it. The player stands on
// its middle, their edge on a cell's edge, and holds `down`: the burn melts straight down under
// their feet, a tile wider than they are on each side and no wider, and they come down through
// the hole. Gives back the field, the player and when they were through.
const SLAB = { x: 20, y: 30, w: 12, h: 2 };
const slabbed = (parts) => {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(3, 10, 60, 50, EMPTY);
  fill(3, SLAB.y, SLAB.x - 1, SLAB.y + SLAB.h - 1, ROCK);
  fill(SLAB.x + SLAB.w, SLAB.y, 60, SLAB.y + SLAB.h - 1, ROCK);
  return { id: 'slab', tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: SLAB.y * TILE - T.playerH }, parts };
};
{
  const t = fresh(slabbed([{ kind: 'ice', id: 'slab', ...SLAB }]));
  const p = t.g.player;
  const f = t.g.byId.slab.f;
  const x = (SLAB.x + SLAB.w / 2) * TILE - 6;
  Object.assign(p, { x, y: SLAB.y * TILE - T.playerH, vx: 0, vy: 0 });
  for (let i = 0; i < 10; i++) t.tick({});
  let through = -1;
  let strayed = 0;
  const t0 = t.g.time;
  for (let i = 0; i < 180 && through < 0; i++) {
    t.tick({ down: true });
    if (p.x !== x) strayed++;
    if (p.y >= (SLAB.y + SLAB.h) * TILE) through = t.g.time - t0;
  }
  for (let i = 0; i < 60; i++) t.tick({});
  // The columns melted through, and the cells gone outside them.
  const gone = (i) => [...Array(f.h).keys()].every((j) => !f.cells[j * f.w + i]);
  const cols = [...Array(f.w).keys()].filter(gone);
  const want = [...Array(f.w).keys()].filter((i) => (f.x + i) * CELL >= x - TILE && (f.x + i + 1) * CELL <= x + T.playerW + TILE);
  const outside = [...f.cells.keys()].filter((k) => !want.includes(k % f.w) && !f.cells[k]).length;
  check(
    'standing on a slab, the down burn melts straight down through it, a tile wider than the player each side and no wider',
    cols.join() === want.join() && outside === 0 && want.length === (T.playerW + 2 * TILE) / CELL,
    `${cols.length} columns through, from ${(f.x + cols[0]) * CELL}px to ${(f.x + cols.at(-1) + 1) * CELL}px, the player from ${x}px to ${x + T.playerW}px; ${outside} cells gone outside them`,
  );
  check('and the player comes down through the hole as it goes, never moved across', through > 0 && strayed === 0, `through ${f2(through)}s after the burn was held`);
}
{
  // The freeze tool's ice is burnt the same: a game of a room of water (a made-up window of it, as
  // the frost's own check has it) where a pulse is frozen, and a second game holding the same cells
  // in a field of the helper's alone (as ice is made), the same burn held standing on top of each.
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 4, W - 3, 39, EMPTY);
  const lv = { id: 'frosty', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 40 * TILE - T.playerH }, parts: [{ kind: 'frost', id: 'coil' }], assumes: ['frost'], stages: [], medals: [], splits: [] };
  const g = createGame(lv, kinds);
  const [s, seen] = blank();
  // The water's window: everywhere in the room's air at resting density, landing the step after it is asked for.
  let win = null;
  let stamp = 0;
  const tick = (input = {}) => {
    step(g, input, s, seen, dt, win);
    if (g.looking) {
      const x0 = Math.max(0, Math.min(GW - 64, Math.floor(g.looking.x / CELL) - 32));
      const y0 = Math.max(0, Math.min(GH - 64, Math.floor(g.looking.y / CELL) - 32));
      const cells = new Float32Array(64 * 64);
      for (let j = 0; j < 64; j++) for (let k = 0; k < 64; k++) cells[j * 64 + k] = lv.base[(y0 + j) * GW + x0 + k] ? 0 : T.rest;
      win = { x0, y0, w: 64, h: 64, cells, stamp: ++stamp };
    }
  };
  Object.assign(g.player, { x: 60 * TILE, y: 20 * TILE, vx: 0, vy: 0 });
  tick({ freeze: true });
  Object.assign(g.player, { x: 20 * TILE, y: 40 * TILE - T.playerH });
  for (let i = 0; i < 30 && !g.byId.coil.pulses.length; i++) tick({});
  // Frost newly made is hard (FROST.fresh): it is burnt as ice is once it is no longer.
  for (let i = 0; i < 60 && g.byId.coil.pulses.length && g.time - g.byId.coil.pulses[0].born < FROST.fresh - 1e-9; i++) tick({});
  const pulse = g.byId.coil.pulses[0];
  const f = pulse?.f;
  if (!f) check("the freeze tool's ice is burnt as ice is", false, 'no pulse was frozen');
  else {
    const copy = f.cells.slice();
    const helper = {
      events: { melt: '{x, y} the made-up ice is melting under the flame' },
      create: (def, level) => ({ ...def, f: iceField({ x: f.x, y: f.y, w: f.w, h: f.h }, (cx, cy) => copy[(cy - f.y) * f.w + (cx - f.x)] !== 0, level.base) }),
      field: (p) => p.f,
      step(p, ctx) {
        const said = thaw(p.f, ctx.player, ctx.dt);
        if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
      },
    };
    const other = createGame({ ...lv, assumes: [], parts: [{ kind: 'helper', id: 'coil' }] }, { ...kinds, helper });
    const top = (() => {
      const i = Math.floor(f.w / 2);
      let j = 0;
      while (j < f.h && !f.cells[j * f.w + i]) j++;
      return { x: (f.x + i) * CELL - T.playerW / 2, y: (f.y + j) * CELL - T.playerH };
    })();
    for (const h of [g, other]) Object.assign(h.player, top, { vx: 0, vy: 0, fuel: 1, onGround: true });
    let differ = -1;
    for (let i = 0; i < 120 && differ < 0; i++) {
      tick({ down: true });
      step(other, { down: true }, s, seen, dt);
      if (g.mask.some((v, k) => v !== other.mask[k]) || g.player.y !== other.player.y || g.player.x !== other.player.x) differ = i;
    }
    const melted = f.total - f.left;
    check("the freeze tool's ice is burnt by the down burn step for step as ice is, and the player goes down into it", differ < 0 && melted > 30 && g.player.y > top.y + TILE, differ < 0 ? `${melted} cells of ${f.total} melted alike in two seconds, the player ${f2(g.player.y - top.y)}px down` : `they part at step ${differ}`);
  }
}

console.log('-- counting it costs four reads');
{
  // `ctx.ice` against a count of the mask cell by cell, over boxes of every size, as the ice melts.
  const { g, tick } = fresh();
  let wrong = 0;
  let asked = 0;
  const probe = { step: (p, ctx) => (p.got = p.boxes.map((b) => ctx.ice(b))) };
  const rnd = mulberry32(4);
  const boxes = Array.from({ length: 60 }, () => {
    const x0 = Math.floor(rnd() * GW) - 20;
    const y0 = Math.floor(rnd() * GH) - 20;
    return [x0, y0, x0 + Math.floor(rnd() * 300), y0 + Math.floor(rnd() * 120)];
  });
  const h = createGame({ ...level, parts: [...level.parts, { kind: 'probe', id: 'probe', boxes }] }, { ...kinds, probe });
  const [sensors, seen] = blank();
  for (let i = 0; i < 240; i++) {
    Object.assign(h.player, i < 120 ? SPOTS.store : SPOTS.fall, { vx: 0, vy: 0, fuel: 1 });
    step(h, { jet: true }, sensors, seen, dt);
    if (i % 20) continue;
    for (const [j, [x0, y0, x1, y1]] of boxes.entries()) {
      let n = 0;
      for (let y = Math.max(0, y0); y < Math.min(GH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(GW, x1); x++) if (h.mask[y * GW + x] & ICE) n++;
      asked++;
      if (h.byId.probe.got[j] !== n) wrong++;
    }
  }
  check('ctx.ice gives what a count of the mask gives, for boxes of every size and on and off the level, as the ice melts', wrong === 0 && iceCells(h) < iceCells(g), `${wrong} wrong of ${asked}`);
  void tick;

  // tools/reach.mjs over a room with three wide pits that weigh their water and a large field of
  // ice, against the same room without the ice: it takes about as long, where counting each pit's
  // box cell by cell every step made it many times as long.
  const room = (withIce) => {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(2, 20, 100, 47, EMPTY);
    for (const x of [20, 46, 72]) fill(x, 48, x + 19, 59, EMPTY);
    const parts = [20, 46, 72].map((x, i) => ({ kind: 'pit', id: `pit${i}`, x, y: 48, w: 20, h: 12 }));
    if (withIce) parts.push({ kind: 'ice', id: 'slab', x: 104, y: 4, w: 70, h: 50 });
    if (withIce) fill(104, 4, 173, 53, EMPTY);
    return { id: withIce ? 'pits and ice' : 'pits', tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: 48 * TILE - T.playerH }, parts };
  };
  const timed = (lv) => {
    const t0 = performance.now();
    const f = explore(lv, { worked: [], reach: [], not: [] });
    return { ms: performance.now() - t0, rests: f.rests };
  };
  timed(room(false));
  const plain = timed(room(false));
  const icy = timed(room(true));
  check('reach over a level with a large field of ice takes about what it takes without one', icy.ms < plain.ms * 1.5 + 200 && icy.rests === plain.rests, `${(icy.ms / 1000).toFixed(2)}s with ${70 * 50 * CPT * CPT} cells of ice, ${(plain.ms / 1000).toFixed(2)}s without; ${icy.rests} and ${plain.rests} resting places`);
}

console.log(failed ? `\n${failed} failed` : '\nthe ice holds');
process.exit(failed ? 1 : 0);
