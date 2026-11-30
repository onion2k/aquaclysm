// Level eleven, Glacier, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, each flown with the plays' pilot
// (tools/plays/pilot.js), and the ice seen to do what each room teaches.
//
//   1. met alone: the terrace's floor is dry ice, four tiles thick; the player stands on it and burns down (the down control, the jet not lit) and falls through
//   2. the gift: in the chamber under it, the plug of dry ice in the roofed corridor is tried with the plain flame and stands; the ember is taken from its
//      plinth, and walked into the plug with the flame lit, which melts all of it as they go; the corridor's end is a shaft down
//   3. meltwater: the store in the chamber's floor is burnt open and its water goes down the gap and is lost to a drain, for thirty seconds, the block short;
//      a block set in the gap sends the water along the tunnel to the bucket, which fills and opens the gate
//   4. frozen dyes: the water store is burnt open over the wheel (nothing is green, the wheel stands), then the yellow store, whose yellow lies behind its plug
//      in the roofed run for thirty seconds (the plug short); the ember walked into the plug lets it out, the yellow and the water make green in the wheel's
//      zone, and the wheel winds the door
//   5. ice as weight: the slab in the left pan holds the door shut for thirty seconds; burnt, its water leaks away and the needle lifts and the door opens; then, aside,
//      the false wall's corridor is cut open with the ember and the golden gem taken from the nook, and the way down is the foot and the exit
//
// The real controls are held for every walk, flight, burn and press by the pilot every step of the game, so at any speed alike. What is timed is timed by the
// game's clock. GLACIER_HOLD=180 holds each "one short" for that many seconds of the game, for the starts the plan asks for; GLACIER_ONLY=n ends the run at the
// nth such hold, for the many starts (begun alone with --from): room four has two.
import { TILE, buildLevel } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/eleven.js';

const HOLD = Number(process.env.GLACIER_HOLD) || 30;
// GLACIER_ONLY=n ends the run at the nth hold (1 the first, 2 the second where a beat has two).
const ONLY = Number(process.env.GLACIER_ONLY) || 0;
let holds = 0;
const held = () => ONLY && ++holds >= ONLY && process.exit(0);

export function setup({ read, parts, byId }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const gem = (n) => byId[`gem${n}`];
  const blocks = byId.blocks;
  const planned = new Set(blocks.plan.flat().map(([x, y]) => `${x},${y}`));
  const state = () =>
    read(() => {
      const b = sluice.game.byId.blocks;
      return { set: b.set.map((s) => `${s.tx},${s.ty}`), left: b.count - b.set.length, taken: sluice.log.filter((e) => e.type === 'blockTaken').length, no: sluice.log.filter((e) => e.type === 'blockNo').length };
    });
  const where = () => read(() => { const p = sluice.game.player; return { x: Math.round(p.x + 5), feet: Math.round(p.y + 14), fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround }; });
  const fly = async (points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await where())}`);
    return r;
  };
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy && g.player.fuel > 0 };`;
  const setBlock = async (tx, ty, via = []) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    const feet = mid + T.playerH / 2;
    const before = await state();
    if (via.length) await fly(via, 14);
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = await steer.press('place', near, 8, hover(x, feet));
    const after = await state();
    if (!press.met) console.log(`  the press was not made: the player at ${JSON.stringify(await where())}, the gap's middle at ${x}, ${mid}`);
    return { press, before, after, here: `${tx},${ty}`, ok: after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`) };
  };
  const walkTo = (x, most = 10) => steer.walkTo(x, most);
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  const take = async (n, limit = 8, via = []) => {
    const g = gem(n);
    const r = await fly([...via, { x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  // The flame as a player feathers it, the jet lit `on` steps in twenty, with `also` held beside it (a walk into a plug), until, in the page.
  const feather = (also, until, most, on = 8) => steer.drive(`return { ${also}jet: k % 20 < ${on} };`, until, most);
  // The down burn held where the player stands, until.
  // The down burn held where the player stands, steered to `x` (the middle of the body) while it burns, so that the hole is over what they are to fall into.
  const burnDown = (until, most, x = null) => steer.drive(x === null ? 'return { down: true };' : `const cx = g.player.x + 5; return { down: true, left: cx > ${x} + 2, right: cx < ${x} - 2 };`, until, most);
  // Whether the ice `id` has a hole through it in a column between two x (level pixels): the water can fall through.
  const through = (id, x0, x1) => `(() => { const f = g.byId['${id}'].f; for (let cx = Math.floor(${x0} / 2); cx < Math.ceil(${x1} / 2); cx++) { let open = true; for (let cy = f.y; cy < f.y + f.h; cy++) if (f.cells[(cy - f.y) * f.w + (cx - f.x)]) { open = false; break; } if (open) return true; } return false; })()`;
  const left = (id) => read((id) => { const f = sluice.game.byId[id].f; return { left: f.left, total: f.total }; }, id);
  const wet = (id) => read((id) => sluice.game.byId[id].f.left, id);
  return { steer, f1, gem, blocks, planned, state, fly, where, hover, setBlock, walkTo, val, take, feather, burnDown, through, left, wet };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);
const A = AT;
const floor2 = A.c2.floor * TILE;

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each store of ice, the shaft and the tunnel under the first, the bucket and wheel, the pair of scales as the two pans' whole swing and the nook, then the rooms, each with the slab under it.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('eleven');
const rmPart = (id) => rmLevel.parts.find((p) => p.id === id);
const rmAround = (id, name = id) => {
  const t = rmPart(id);
  return { name, x: t.x - 1, y: t.y - 1, w: t.w + 2, h: t.h + 2 };
};
const rmZone = (id, name = id) => {
  const z = rmPart(id).zone;
  return { name, x: z.x, y: z.y, w: z.w, h: z.h };
};
const rmBands = (list) => list.map(([name, y0, y1]) => ({ name, x: 0, y: y0, w: 64, h: y1 - y0 + 1 }));
const rmPans = (id) => {
  const s = rmPart(id);
  const outer = s.pan.w + 2;
  return [
    ['left', s.x - s.arm],
    ['right', s.x + s.arm],
  ].map(([side, c]) => ({ name: `${id} ${side} pan`, x: c - Math.floor(outer / 2), y: s.y + 3 - s.travel, w: outer, h: s.pan.h + 1 + 2 * s.travel }));
};
export const rooms = [
  { name: 'store3', x: 38, y: 42, w: 6, h: 6 },
  { name: 'shaft 3', x: 40, y: 48, w: 2, h: 8 },
  { name: 'tunnel 3', x: 28, y: 50, w: 14, h: 4 },
  rmAround('bucket3'),
  { name: 'storeY', x: 7, y: 78, w: 6, h: 8 },
  { name: 'storeW', x: 30, y: 78, w: 6, h: 8 },
  rmZone('wheel4'),
  ...rmPans('scales5'),
  { name: 'secret', x: 8, y: 103, w: 13, h: 6 },
  ...rmBands([
    ['terrace', 0, 17],
    ['floor 1', 18, 21],
    ['room 2', 22, 33],
    ['slab 2', 34, 39],
    ['room 3', 40, 55],
    ['cave 3', 56, 71],
    ['room 4', 72, 87],
    ['pit 4', 88, 99],
    ['slab 4', 100, 104],
    ['room 5', 105, 127],
    ['foot', 128, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, feather, burnDown, left, where, steer }) {
      // Room 1, the terrace in the sun: the gems, and the ice that is its floor, stood on and burnt down through.
      check('the gem by the start is flown to', await take(1, 6));
      check('and the one over the ice', await take(2, 8));
      const ice = await left('floor1');
      await fly([{ x: 30 * TILE, land: true }], 12);
      const onIce = await walkTo(30 * TILE, 12);
      const stood = await read(() => ({ on: sluice.game.player.onGround, feet: sluice.game.player.y + sluice.tuning.playerH, left: sluice.game.byId.floor1.f.left }));
      check('the ice is walked onto and holds the player', onIce.met && stood.on && stood.feet === A.floor1.y * TILE && stood.left === ice.left, `feet at ${stood.feet}, ${ice.left - stood.left} cells melted by walking`);
      await shot('1-on-ice');
      const t0 = await read(() => sluice.game.time);
      const fell = await burnDown(`g.player.y > ${(A.floor1.y + A.floor1.h) * TILE}`, 20);
      check('standing on it with the down burn held, the player melts through four tiles of ice and falls', fell.met, `through in ${f1(fell.t)}s`);
      await fly([{ x: 30 * TILE, land: true }], 12);
      const landed = await where();
      check('they land on the chamber floor under it', landed.on && landed.feet === floor2, `${JSON.stringify(landed)}`);
      await shot('1-through');

      // Room 2, the gift. The gems, and the plug tried with the plain flame before the ember is in hand.
      check('the gem on the chamber floor is taken', await take(3, 8));
      await fly([{ x: 30 * TILE, land: true }], 8);
      check('and the one in the air by the mural', await take(4, 10));
      await fly([{ x: 40 * TILE, land: true }], 8);
      const plug0 = await left('plug2');
      const at = await walkTo(46 * TILE, 8);
      const tried = await feather('right: true, ', `g.player.x + 5 > ${(A.plug2.x + A.plug2.w) * TILE} || t > 8`, 9);
      const stands = await left('plug2');
      const x1 = await where();
      check('with the plain flame lit against the plug, held eight seconds, it stands: the roof of rock keeps the flame off it', at.met && stands.left > plug0.left * 0.9 && x1.x < A.plug2.x * TILE, `${plug0.left - stands.left} of ${plug0.left} cells melted, the player at ${x1.x} (${f1(tried.t)}s)`);
      await shot('2-plug-stands');
      const ember0 = await read(() => sluice.game.kit.has('ember'));
      check('the ember is not held yet', !ember0);
      await fly([{ x: 28 * TILE, feet: floor2, tol: 6, pass: true }, { x: (A.plinth.x + 0.5) * TILE, feet: floor2, tol: 4 }], 12);
      await walkTo((A.plinth.x + 0.5) * TILE, 10);
      const got = await waitFor(() => sluice.game.kit.has('ember'), 3);
      check('the ember is taken from its plinth by walking onto it', got);
      await shot('2-ember');
      await walkTo(46 * TILE, 12);
      const t1 = await read(() => sluice.game.time);
      const cut = await feather('right: true, ', `g.player.x + 5 > ${(A.plug2.x + A.plug2.w + 1) * TILE}`, 25);
      const gone = await left('plug2');
      check('with the ember and the flame lit, the plug is walked through, melting all of it as the player goes', cut.met && gone.left === 0, `through in ${f1(cut.t)}s, ${gone.left} of ${gone.total} cells left`);
      await shot('2-through');
      check('the gem in the corridor past it is taken', await take(5, 8));
      const dropped = await fly([{ x: 55.5 * TILE, feet: 40 * TILE, drop: true }, { x: 55.5 * TILE, land: true }], 12);
      check('the corridor ends in a shaft that drops the player into the third chamber', dropped.ok && dropped.feet > 44 * TILE, `at ${Math.round(dropped.x)}, ${Math.round(dropped.feet)}`);
    },
  },
  {
    stage: 'the ember held',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, burnDown, through, setBlock, planned, state, where, wet, steer }) {
      // Room 3, meltwater. The gems, the store in its bowl, and the sprout under the gap.
      check('the gem in the far west of the chamber is flown to', await take(6, 14));
      await fly([{ x: 46 * TILE, land: true }], 10);
      check('and the one at the east', await take(7, 8));
      check('the bucket is empty and the gate shut', (await val('bucket3', 'fill')) === 0 && (await val('gate3', 'open')) === 0);
      await fly([{ x: (A.gap3.x + 1) * TILE, land: true }], 14);
      await walkTo((A.gap3.x + 1) * TILE, 8);
      await shot('3-store');
      const t0 = await read(() => sluice.game.time);
      const fell = await burnDown(`g.player.y > ${(A.store3.y + A.store3.h) * TILE}`, 25);
      check('the store is stood on and burnt through with the down burn, and the player falls with its water', fell.met, `through in ${f1(fell.t)}s`);
      await waitGame(6);
      await shot('3-water');
      const sprout = await waitFor(() => sluice.game.byId.sprout1.open, 20);
      check("the store's water falls down the gap and waters the sprout under it", sprout);
      // The block short: thirty seconds with no block set, and the bucket stays empty, the gate shut.
      const t1 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const fill = await val('bucket3', 'fill');
      check(`with no block set the water goes down the gap to the drain: the bucket is empty and the gate shut for ${HOLD} seconds`, fill < 0.4 && (await val('gate3', 'open')) === 0, `fill ${fill.toFixed(2)} after ${f1((await read(() => sluice.game.time)) - t1)}s`);
      held();
      // The block, set in the gap from a hover under it, with the player coming up from the floor; and then the water is carried to the bucket.
      const a = await setBlock(A.gap3.x, A.gap3.t + 6, [{ x: (A.gap3.x + 1) * TILE, land: true }]);
      wherePlanned(check, 'a block is set in the gap, in the water that falls through it', a, planned);
      await fly([{ x: 46 * TILE, land: true }], 12);
      const t2 = await read(() => sluice.game.time);
      const opened = await waitFor(() => sluice.game.byId.gate3.open >= 0.9, 90);
      check("the water is carried along the tunnel to the hole over the bucket, which fills and opens the gate", opened, `${f1((await read(() => sluice.game.time)) - t2)}s after the block; bucket ${(await val('bucket3', 'fill')).toFixed(2)}`);
      await shot('3-open');
      check('the gem on the floor of the bucket room is taken', await take(8, 12));
      check('and the one by the gate', await take(9, 10));
      // Up to the gate, which is high in the wall, and through it.
      const through2 = await fly([{ x: 47 * TILE, feet: 62 * TILE, tol: 6, pass: true }, { x: 54 * TILE, feet: 62 * TILE, tol: 6, pass: true }], 16);
      check('the player flies up to the gate and through it', through2.ok && (await val('gate3', 'open')) >= 0.9, `${JSON.stringify(await where())}`);
      check('the gem in the passage past it is taken', await take(10, 12));
      const dropped = await fly([{ x: 56 * TILE, feet: 76 * TILE, drop: true }, { x: 56 * TILE, land: true }], 14);
      check('the passage drops the player into the dyes chamber', dropped.ok && dropped.feet > 78 * TILE, `at ${Math.round(dropped.x)}, ${Math.round(dropped.feet)}`);
    },
  },
  {
    stage: 'the gate open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, burnDown, feather, left, where, steer }) {
      // Room 4, the frozen dyes. Two stores in the floor, and what they hold is told by their colour.
      check('the gem in the chamber is taken', await take(12, 14));
      check('and the one at the west', await take(11, 14));
      check('the wheel stands and the door is shut', (await val('wheel4', 'progress')) === 0 && (await val('door4', 'open')) === 0);
      await shot('4-stores');
      // The water store, burnt open over the wheel: its water falls through the wheel's zone, and nothing is green.
      await fly([{ x: 33 * TILE, land: true }], 14);
      const fell = await burnDown(`g.player.y > ${(A.storeW.y + A.storeW.h) * TILE}`, 25, 33 * TILE);
      check("the water store is stood on and burnt through, and its water falls down its chute through the wheel's zone", fell.met, `through in ${f1(fell.t)}s`);
      await waitGame(6);
      await shot('4-water');
      await waitGame(HOLD);
      const w1 = await read(() => ({ progress: sluice.game.byId.wheel4.progress, door: sluice.game.byId.door4.open }));
      check(`water alone does not turn the wheel, which wants green: it stands for ${HOLD} seconds`, w1.progress < 0.05 && w1.door === 0, `progress ${w1.progress.toFixed(3)}`);
      held();
      // Up out of the pit by its two steps and the shaft they stand under (the pit is more than a tank under the chamber's floor), and across the chamber to the
      // yellow store, which is next to burn.
      const up = await fly([{ x: 42 * TILE, feet: 93 * TILE, tol: 8, pass: true }, { x: 42 * TILE, land: true }, { x: 46 * TILE, feet: 89 * TILE, tol: 8, pass: true }, { x: 46 * TILE, land: true }, { x: 46 * TILE, feet: 78 * TILE, tol: 8, pass: true }, { x: 41 * TILE, land: true }], 24);
      await waitGame(3);
      const to = up.ok ? await walkTo(37.5 * TILE, 20) : up;
      const over = to.met !== false ? await fly([{ x: 33 * TILE, feet: 77 * TILE, tol: 8, pass: true }, { x: 26 * TILE, land: true }], 16) : to;
      const climb = over.ok ? await walkTo(17 * TILE, 20) : over;
      check('the pit is climbed out of by its two steps and the shaft, and the player crosses the chamber to the yellow store', climb.ok !== false && climb.met !== false, `${JSON.stringify(await where())}`);
      await walkTo(10 * TILE, 10);
      const y0 = await burnDown(`g.player.y > ${(A.storeY.y + A.storeY.h) * TILE}`, 25, 10 * TILE);
      check('the yellow store is stood on and burnt through, and the player falls with it down its chute into the run', y0.met, `through in ${f1(y0.t)}s`);
      await waitGame(6);
      await shot('4-yellow');
      const behind = await read(() => ({ plug: sluice.game.byId.plugY.f.left, progress: sluice.game.byId.wheel4.progress }));
      check('the yellow lies behind the plug in the roofed run, and the wheel stands', behind.plug > 0 && behind.progress < 0.05, `plug ${behind.plug} cells, wheel ${behind.progress.toFixed(3)}`);
      await waitGame(HOLD);
      const w2 = await val('wheel4', 'progress');
      check(`with the plug short, water and yellow apart, the wheel stands for ${HOLD} seconds more`, w2 < 0.05, `progress ${w2.toFixed(3)}`);
      held();
      // The plug, walked into with the flame lit from the run: the yellow comes out over the ledge and falls through the wheel with the water.
      const at = await walkTo((A.plugY.x - 1) * TILE, 14);
      const t1 = await read(() => sluice.game.time);
      const cut = await feather('right: true, ', `g.player.x + 5 > ${(A.plugY.x + A.plugY.w + 1) * TILE}`, 25);
      const gone = await left('plugY');
      check('the ember melts the plug as the player walks into it, and the yellow is let out', cut.met && gone.left === 0, `through in ${f1(cut.t)}s, ${gone.left} cells left`);
      const wound = await waitFor(() => sluice.game.byId.door4.open >= 0.9, 90);
      check('the yellow and the water make green in the wheel, which winds the door open', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the plug began to go; the wheel ${(await val('wheel4', 'progress')).toFixed(2)}`);
      await shot('4-open');
      const out = await fly([{ x: 36 * TILE, land: true }], 14);
      check('the gem in the pit is taken', await take(13, 10));
      await fly([{ x: 45 * TILE, feet: 89 * TILE, tol: 8, pass: true }, { x: 52 * TILE, land: true }], 14);
      const through2 = await walkTo(60 * TILE, 12);
      check('the door is walked through', through2.met, `${f1(through2.t)}s`);
      const dropped = await fly([{ x: 60 * TILE, feet: 104 * TILE, drop: true }, { x: 60 * TILE, land: true }], 14);
      check('the passage drops the player into the scales chamber', dropped.ok && dropped.feet > 118 * TILE, `at ${Math.round(dropped.x)}, ${Math.round(dropped.feet)}`);
    },
  },
  {
    stage: 'the door of the wheel open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, burnDown, feather, left, where, steer }) {
      // Room 5, ice as weight. The scales hold the door half shut, the slab in the left pan weighed against the water in the right.
      check('the gem in the chamber is taken', await take(14, 12));
      const s0 = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, door: sluice.game.byId.door5.open, w: sluice.game.byId.scales5.weight.map(Math.round) }));
      // Where the pans rest is the liquid's doing at the start of the level, not the level's: the slab alone weighs 256 and the right pan reads empty until the liquid's
      // first readings come, so the left pan sinks at 40 pixels a second for as many steps as they are late, and then holds (a pan with that much in it is lifted only in
      // strides of `T.scalesStride`, 16 pixels, which the 5 to 10 it is off is not). Made in Node from the start of the level with the right pan reading 207 after
      // 2, 4, 8, 12, 16 and 48 steps of nothing: tilt 0.46, 0.42, 0.37, 0.32, 0.29 and 0.33, the left pan weighing 224, 224, 192, 160, 160 and 160 as the pan's box
      // lets rows of the slab go. The play alone read 0.42 (224), and the stuck hunt, whose page is busier, 0.37 (192) three times and 0.32 (160) once: the level
      // is finished from each, and the door is shut at each (it passes a body at 0.85). So the bar is the left pan down and the door shut, from 0.25 to 0.6.
      check('the pans hang near level, the slab against the water, and the door is shut', s0.tilt > 0.25 && s0.tilt < 0.6 && s0.door < 0.6, `tilt ${s0.tilt.toFixed(2)}, the pans hold ${s0.w}, the door ${s0.door.toFixed(2)}`);
      await shot('5-scales');
      await waitGame(HOLD);
      const s1 = await val('door5', 'open');
      check(`with the slab not burnt the door stays shut for ${HOLD} seconds`, s1 < 0.6, `${s1.toFixed(2)}`);
      held();
      // The slab: stood on in the left pan and burnt through. Its water leaks from the pan's grate, the pan lightens, the needle lifts.
      await walkTo(40 * TILE, 30);
      await fly([{ x: 33 * TILE, feet: 109 * TILE }, { x: 33 * TILE, land: true }], 14);
      const t0 = await read(() => sluice.game.time);
      // Through when none of it is left, or the feet are under the slab's foot (on the pan's floor): a strip of it held by the pan's wall stands, and the player falls past it.
      const fell = await burnDown(`g.byId.slab5.f.left === 0 || g.player.y + 14 > ${(A.slab5.y + A.slab5.h) * TILE + 2}`, 25);
      check('the slab of ice in the left pan is stood on and burnt through', fell.met, `through in ${f1(fell.t)}s, ${await left('slab5').then((l) => l.left)} cells left`);
      // The tank is empty after the burn: filled standing in the pan, and then up out of it and over its wall.
      await waitGame(3);
      const rest = await fly([{ x: 33 * TILE, feet: 108 * TILE, tol: 8, pass: true }, { x: 40 * TILE, land: true }], 14);
      const open = await waitFor(() => sluice.game.byId.door5.open >= 0.9, 60);
      const s2 = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, w: sluice.game.byId.scales5.weight.map(Math.round) }));
      check("the slab's water leaks from the pan, the needle lifts and the door opens", open, `${f1((await read(() => sluice.game.time)) - t0)}s after the burn; tilt ${s2.tilt.toFixed(2)}, the pans hold ${s2.w}`);
      await shot('5-open');
    },
  },
  {
    stage: 'the needle lifted',
    async run({ read, waitGame, check, shot, f1, fly, walkTo, val }) {
      // The door is open and the needle stays lifted: the pans are watched for a while from the middle of the chamber, with the slab gone and the left pan empty.
      await walkTo(40 * TILE, 12);
      await waitGame(5);
      const s = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, door: sluice.game.byId.door5.open }));
      check('the door is open and stays open: the needle is lifted and the left pan is dry', s.door >= 0.9 && s.tilt > 0.85, `tilt ${s.tilt.toFixed(2)}, door ${s.door.toFixed(2)}`);
      await shot('5-lifted');
    },
  },
  {
    stage: 'the false wall',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, burnDown, feather, left, where, steer }) {
      // Aside, and then the way out. The secret: the plug in the corridor at the west wall, high up, where nothing says to cut: cut with the ember from the shelf at its foot,
      // and the corridor beyond it ends in what looks like rock and is a hatch.
      const p0 = await left('plug5');
      // Up from the floor onto the pillar between the pans, and west over the left pan to the shelf at the plug's foot, where the player stands to cut
      // it, walking into it with the flame feathered as the first plug is.
      await walkTo(40 * TILE, 30);
      // The middle of the pillar, so that the body clears the wall of the left pan beside it when it rises (a pan raised by its needle is at the pillar's side).
      await fly([{ x: 37 * TILE, feet: 113 * TILE, tol: 8, pass: true }, { x: 37 * TILE, land: true }], 16);
      await waitGame(3);
      // Straight up first, over the wall of the pan beside the pillar, and then west over it.
      await fly([{ x: 37 * TILE, feet: 106.5 * TILE, tol: 8, pass: true }, { x: 32.75 * TILE, feet: 107.25 * TILE, tol: 8, pass: true }, { x: 29 * TILE, feet: 107 * TILE, tol: 6 }, { x: 29 * TILE, land: true }], 20);
      const cut = await feather('left: true, ', `g.player.x + 5 < ${(A.plug5.x - 1) * TILE}`, 30);
      const gone = await left('plug5');
      check('the plug in the side corridor is cut with the ember, from the shelf at its foot, walking into it with the flame lit', cut.met && gone.left === 0, `through in ${f1(cut.t)}s, ${gone.left} of ${p0.total} cells left`);
      await shot('5-corridor');
      const way = await walkTo(17 * TILE, 16);
      const found = await read(() => sluice.game.byId.secret.found);
      check('the corridor ends at a hatch in what looks like rock, and walking into it finds the false wall', way.met && found, `${f1(way.t)}s`);
      check('the golden gem in the nook is taken', await take(17, 10));
      await shot('5-gold');
      // Off the shelf, which is walled in on the west and has the left pan beside it on the east: east over the pan's walls, a hop at a time, to the top of the pillar
      // (the tank is filled on each), and then west under the pan, which the needle has raised, through the gap over the pillar.
      await fly([{ x: 244, land: true }], 10);
      await waitGame(2);
      await fly([{ x: 284, feet: 108.25 * TILE, tol: 6, pass: true }, { x: 284, land: true }], 12);
      await waitGame(2);
      const back = await fly([{ x: 300, feet: 108.25 * TILE, tol: 6, pass: true }, { x: 299, land: true }], 12);
      await waitGame(3);
      check('and the player is back down on the pillar between the pans', back.ok, `${JSON.stringify(await where())}`);

      // The way on: west along the chamber floor to the door, through it, along the passage, and down the shaft to the foot and the exit.
      await fly([{ x: 36.5 * TILE, feet: 113 * TILE, tol: 8, pass: true }, { x: 33 * TILE, land: true }], 14);
      const to = await walkTo(27 * TILE, 20);
      check('the gap over the pillar is flown through and the floor walked west to the door', to.met, `${f1(to.t)}s`);
      const through = await walkTo(16 * TILE, 12);
      check('the door is walked through, and the passage', through.met, `${f1(through.t)}s`);
      const fell = await fly([{ x: 15.5 * TILE, feet: 126 * TILE, drop: true }, { x: 15.5 * TILE, land: true }], 16);
      check('the shaft drops the player to the foot of the level', fell.ok && fell.feet > 136 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('6-foot');
      check('the gem in the foot is taken', await take(15, 14));
      check('and the one at the east', await take(16, 20));
      await fly([{ x: 36 * TILE, land: true }], 8);
      const win = await walkTo(41 * TILE, 30);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the exit is walked to', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('7-exit');
    },
  },
];
