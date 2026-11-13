// The ice's own check: its rule in Node, with made-up readings, and its water on the real liquid
// in a made-up level served to the page for the length of the check (tools/kinds/ice/scenes.mjs,
// three small scenes after level two's beats, with made-up gauges counting the liquid).
//
//   node tools/kinds/ice.mjs           the rule in Node, then the page on the CPU adapter
//   node tools/kinds/ice.mjs --gpu     the page on the machine's GPU instead
//   node tools/kinds/ice.mjs --node    the rule in Node and nothing else
//
// In Node: the ice is in the mask from the start; a cell in the flame's cone melts in the time
// HEAT says, one outside it never does, and rock keeps the flame off; heat drains; the player is
// never inside ice and ice never forms, through a minute of play; the field restamps no more often than HEAT says; a
// second kind made up here that holds a field by the helper alone melts the same, step for step;
// ice laid over the start or in the rock is refused; the search of tools/reach.mjs finds its way
// through an ice floor, by melting it as it flies, and not without the flame; and the picture is
// drawn in whole pixels and the palette's colours, in rectangles. On the page: no water is let go
// before the flame is on the ice, the water frozen in each scene comes out where it was melted and
// nowhere else, the melting is heard, and a restart freezes it all again.
import { TILE, CELL, CPT, GW, ICE, seedParticles, sheet, maskOf, ROCK, EMPTY, W, H } from '../../src/level.js';
import { createGame, step, listEvents, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { iceField, thaw, HEAT, FROZEN } from '../../src/parts/icefield.js';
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
  const frost = {
    events: { melt: '{x, y} the made-up frost is melting under the flame' },
    create: (def, lv) => ({ ...def, f: iceField({ x: def.x * CPT, y: def.y * CPT, w: def.w * CPT, h: def.h * CPT }, null, lv.base) }),
    field: (p) => p.f,
    step(p, ctx) {
      const said = thaw(p.f, ctx.player, ctx.dt);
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

if (process.argv.includes('--node')) finish();
await page();
finish();

function finish() {
  console.log(failed ? `\n${failed} failed` : '\nthe ice holds');
  process.exit(failed ? 1 : 0);
}

// The same level on the page, with the real liquid: served into the registry, and the made-up
// gauges into the kinds, for as long as the check runs and no longer (./ice/serve.mjs).
async function page() {
  const gpu = process.argv.includes('--gpu');
  console.log(`\n-- on the page, with the real liquid on ${gpu ? 'the GPU' : 'the CPU adapter'}`);
  const { openIce } = await import('./ice/serve.mjs');
  const tool = await openIce({ mode: gpu ? 'gpu' : 'soft' });
  const { read, burn } = tool;
  check('the registry and the kinds can be served the made-up level and gauges', tool.served && (await read(() => sluice.level.id)) === 'icecheck');

  const gauges = () => read(() => Object.fromEntries(['under', 'vessel', 'basinA', 'basinB', 'column'].map((id) => [id, { count: Math.round(sluice.game.byId[id].count), ice: sluice.game.byId[id].ice }])));
  const left = () => read(() => Object.fromEntries(['floor', 'store', 'fall'].map((id) => [id, sluice.game.byId[id].f.left])));
  const say = (o) => Object.entries(o).map(([k, v]) => `${k} ${typeof v === 'object' ? `${v.count}/${v.ice}` : v}`).join(', ');

  await tool.waitGame(3);
  const still = await gauges();
  const total = await read(() => sluice.particles);
  const want = level.parts.filter((p) => p.kind === 'ice').reduce((n, p) => n + p.w * p.h * CPT * CPT * T.rest, 0);
  check('before any flame, every particle is there and none is let go: no gauge counts any', total === want && Object.values(still).every((g) => g.count === 0), `${total} particles of ${want}; ${say(still)}`);
  check('and the gauges count the ice in their boxes, as a bucket would weigh it', still.vessel.ice === 18 * 4 * 16 && still.column.ice === 4 * 21 * 16, say(still));

  // The floor: burnt through from where the player stands on it, they fall and take the gem, and the meltwater follows them down.
  const fell = await burn(SPOTS.floor, 'g.player.y > 47 * 8', 20);
  await tool.waitGame(2);
  const floor = await gauges();
  const gem = await read(() => sluice.game.byId.gem.taken);
  check('the ice floor is burnt through, the player falls, and takes the gem under it', fell.y > 47 * TILE && gem, `through in ${f2(fell.t)}s`);
  check('and its water is let go under it, where it was melted', floor.under.count > 30 && floor.vessel.count === 0 && floor.basinA.count === 0 && floor.basinB.count === 0 && floor.column.count === 0, say(floor));

  // The store: burnt down over the first chute, its water goes down that chute and none down the other.
  const store = await burn(SPOTS.store, 'g.player.y > 38 * 8', 30);
  await tool.waitGame(3);
  const after = await gauges();
  const kept = await left();
  check('the frozen store is burnt down over one chute, and the player goes down it', store.y > 38 * TILE, `through in ${f2(store.t)}s, ${18 * 4 * 16 - kept.store} cells melted`);
  check('its water goes down that chute, and none down the other', after.basinA.count > 100 && after.basinB.count === 0 && after.column.count === 0, say(after));

  // The fall: its top melted for a few seconds, the water there runs and the rest is held.
  const before = (await left()).fall;
  await burn(SPOTS.fall, 'false', 4);
  await tool.waitGame(1);
  const top = await gauges();
  const melted = before - (await left()).fall;
  check('the frozen fall melted from the top lets go of what was melted, and holds the rest', melted > 30 && top.column.count > melted * T.rest * 0.4 && top.column.count < melted * T.rest * 1.2 + 20 && top.column.ice === 4 * 21 * 16 - melted, `${melted} cells melted, ${top.column.count} particles free, ${top.column.ice} cells of ice left`);

  // A restart lays the water again, frozen, and makes the ice whole.
  await read(() => sluice.restart());
  await tool.waitGame(2);
  const again = await gauges();
  const whole = await left();
  const cells = (id) => {
    const p = level.parts.find((q) => q.id === id);
    return p.w * p.h * CPT * CPT;
  };
  check('a restart freezes it all again: whole ice, nothing let go', Object.values(again).every((g) => g.count === 0) && ['floor', 'store', 'fall'].every((id) => whole[id] === cells(id)), `${say(again)}; ${say(whole)}`);

  // The melting is heard: the sound of the game, rendered offline, with and without the event.
  const heard = await read(async () => {
    const { buildSound } = await import('/src/sound.js');
    const { createGame, PROBES } = await import('/src/game.js');
    const L = (await import('/src/level.js')).buildLevel('icecheck');
    // Stepped as tools/hear.mjs steps it: the context stopped at every step of the game, so each
    // event is said at its own time.
    const render = async (melt) => {
      const ctx = new OfflineAudioContext(2, 48000 * 2, 48000);
      const g = createGame(L);
      const sound = buildSound(ctx);
      const sensors = new Float32Array(PROBES * 4);
      const f = g.byId.floor;
      Object.assign(g.player, { x: f.x * 8 + 30, y: f.y * 8 - 14 });
      const tick = (i) => {
        g.time = i / 60;
        if (melt && i % 15 === 0 && i >= 30) sound.event({ type: 'melt', x: f.x * 8 + 35, y: f.y * 8, id: 'floor' }, g);
        sound.update(g, sensors, 1 / 60);
        if (i + 1 < 120) ctx.suspend((i + 1) / 60).then(() => tick(i + 1));
        if (i > 0) ctx.resume();
      };
      tick(0);
      const buf = await ctx.startRendering();
      let sum = 0;
      for (let c = 0; c < 2; c++) for (const v of buf.getChannelData(c).subarray(48000 * 0.5)) sum += v * v;
      return Math.sqrt(sum / (2 * 48000 * 1.5));
    };
    const quiet = await render(false);
    const loud = await render(true);
    return { db: 20 * Math.log10(Math.sqrt(Math.max(0, loud * loud - quiet * quiet))) };
  });
  check('the melting is heard: a hiss over the bed of the cave', heard.db > -45, `${f2(heard.db)} dB`);
  check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 4).join(' | '));
  await tool.close();
}
