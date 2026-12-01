// Level fifteen, Junction, played through by tools/play.mjs on the real liquid: the hall, then each of the three wings in turn (the cold, the weighing, the
// cistern), each flown with the plays' pilot (tools/plays/pilot.js) and the water seen to do what each room teaches. The wings may be done in any order (the
// proof says so, tools/reach.mjs, a stage for each wing alone); the play takes them in this one. Every control is the pilot's, held for every step of the game,
// so at any speed alike. What is timed is timed by the game's clock.
//
//   1. the hall: the valve opens the tank in the pillar, its stream winds the wheel, and the lift carries the player up through the gallery's floor
//   2. the cold wing: the plug of ice in the roofed corridor is walked into with the flame feathered, the golden gem is taken from the nook behind the false wall, the
//      player drops into the stores' room, burns the yellow store from above and is held by the grate in its bowl's floor, flies out and burns the water store, whose
//      chute drops them to the pit; for thirty seconds with the block short the yellow stays out of the tunnel, nothing is green and the wheel is still; the block is
//      set in the gap from the pit, under its grate, and the green winds the wheel, and the wheel gate one; the stairs are the way back up
//   3. the weighing wing: through the raft's chimney and the closet, the valve over the trough, thirty seconds with the block short, the block set from the top of the
//      grate wall, the crate floated over the sill onto the plate, the block taken back, and the plate holds the trapdoor and the board open
//   4. the chamber of scales and the last room: thirty seconds with the slab unburnt, the slab burnt, the needle opens the door, the valve of the last room, and the
//      far pan's needle is gate two
//   5. the cistern: down the stair shaft, the first valve and the lock filling to its line, the tide's valve, up the lock into the hall, up the raft's chimney to
//      the ledge and the lever, which is gate three; and the lift, the gallery, the three gates and the exit
//
// GATE_HOLD: FIFTEEN_HOLD=180 holds each "one short" for that many seconds of the game, and FIFTEEN_HOLD_ONLY=n ends the run at the nth hold of the beat it begins
// (begun alone with --from), with the hold's result as its status.
import { TILE, buildLevel, sources } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT, G, H, K } from '../../src/levels/fifteen.js';

const HOLD = Number(process.env.FIFTEEN_HOLD) || 30;
const ONLY = Number(process.env.FIFTEEN_HOLD_ONLY) || 0;
let holds = 0;
const held = (ok, what) => {
  if (!ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  if (++holds >= ONLY) process.exit(ok ? 0 : 1);
};

const A = AT;
const px = (tile) => tile * TILE;

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const gem = (n) => byId[`gem${n}`];
  const blocks = byId.blocks;
  const planned = new Set(blocks.plan.flat().map(([x, y]) => `${x},${y}`));
  const state = () =>
    read(() => {
      const b = sluice.game.byId.blocks;
      return { set: b.set.map((s) => `${s.tx},${s.ty}`), left: b.count - b.set.length };
    });
  const where = () => read(() => { const p = sluice.game.player; return { x: Math.round(p.x + 5), feet: Math.round(p.y + 14), fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround }; });
  // A flight begins with a full tank where it can be had: standing on the ground the tank fills, and a flight begun with a burnt one ran out of time.
  const refuel = async () => {
    let p = await read(() => ({ x: sluice.game.player.x + 5, on: sluice.game.player.onGround, fuel: sluice.game.player.fuel, wet: sluice.game.player.wet }));
    if (!p.on && p.fuel < 0.5 && p.wet < 0.4) {
      await steer.fly([{ x: p.x, land: true }], 10);
      p = await read(() => ({ x: sluice.game.player.x + 5, on: sluice.game.player.onGround, fuel: sluice.game.player.fuel, wet: sluice.game.player.wet }));
    }
    if (p.on && p.fuel < 0.97) await steer.drive('return {};', 'g.player.fuel >= 0.99 || !g.player.onGround', 12);
  };
  const fly = async (points, limit = 12) => {
    await refuel();
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await where())}`);
    return r;
  };
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };`;
  // A block set in the gap whose top-left tile is (tx, ty): brought by `via` to a place to stand on (with a full tank), up into the gap, held there with the
  // middle of the body at its middle, and `place` pressed on the first step it is there and still.
  const setBlock = async (tx, ty, via = []) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    const feet = mid + T.playerH / 2;
    const before = await state();
    if (via.length) await fly(via, 14);
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = await steer.press('place', near, 10, hover(x, feet));
    const after = await state();
    if (!press.met) console.log(`  the press was not made: the player at ${JSON.stringify(await where())}, the gap's middle at ${x}, ${mid}`);
    return { press, before, after, here: `${tx},${ty}`, ok: after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`) };
  };
  // Up through the square of a block the player has set and left, to take it back by touching it.
  const touchBlock = async (tx, ty, from = []) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    const before = (await state()).set.length;
    await fly([...from, { x, feet: mid + 7 + 8, tol: 6, pass: true }], 14);
    const after = await state();
    return { taken: after.set.length < before, after };
  };
  const walkTo = (x, most = 10) => steer.walkTo(x, most);
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  const take = async (n, limit = 8, via = []) => {
    const g = gem(n);
    const r = await fly([...via, { x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    await waitGame(0.3);
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  // The flame as a player feathers it, the jet lit `on` steps in twenty, with `also` held beside it, until, in the page.
  const feather = (also, until, most, on = 8) => steer.drive(`return { ${also}jet: k % 20 < ${on} };`, until, most);
  // The down burn held where the player stands, steered to `x` (the middle of the body) while it burns.
  const burnDown = (until, most, x = null) => steer.drive(x === null ? 'return { down: true };' : `const cx = g.player.x + 5; return { down: true, left: cx > ${x} + 2, right: cx < ${x} - 2 };`, until, most);
  // The controls that bring the middle of the body to `cx` and keep it within a pixel of it, towards a speed that falls off as the place nears.
  const over = (cx) => `const want = Math.max(-85, Math.min(85, (${cx} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3`;
  // Across at a height: the middle of the body steered to `x` with the jet holding `alt` (feet, level pixels), until it is within five pixels; the player then falls.
  const across = async (x) => {
    await cruise(x, C2F - 36, 12);
    await fly([{ x, land: true }], 8);
  };
  const refuelNow = () => steer.drive('return {};', 'g.player.fuel >= 0.99 || !g.player.onGround', 12);
  const cruise = (x, alt, most = 10) => steer.drive(`const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 4)); return { right: g.player.vx < want - 5, left: g.player.vx > want + 5, jet: feet > ${alt} || g.player.vy > 25 };`, `Math.abs(g.player.x + 5 - ${x}) < 5`, most);
  const left = (id) => read((id) => { const f = sluice.game.byId[id].f; return { left: f.left, total: f.total }; }, id);
  return { across, refuelNow, cruise, steer, f1, gem, blocks, planned, state, fly, where, hover, setBlock, touchBlock, walkTo, val, take, feather, burnDown, over, left };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);
// A perch: hovered over, and then come down onto.
const perch = (x, feet) => [{ x, feet }, { x, land: true }];

// The cold wing's coordinates, in pixels.
const GX = (A.gx + 1) * TILE;
// The tunnel from its slot to its hole, in tiles, and which of the level's sources the store of yellow is: the play counts the yellow that lies in the tunnel with the
// gap open, which is what the wheel was wound by when its mouth was four tiles tall (src/levels/fifteen.js).
const TUNNEL = [A.hx, A.C2 + 6, A.gx - A.hx, 4];
const YELLOW = sources(buildLevel('fifteen')).findIndex((q) => q.id === 'storeY');
const yellowIn = (read, box) =>
  read(
    async ([box, yellow]) => {
      const { sourceOf } = await import('/src/level.js');
      const p = (await sluice.kept.take()).particles;
      let n = 0;
      for (let i = 0; i < p.length; i += 6) if (p[i + 5] > 0 && sourceOf(p[i + 5]) === yellow && p[i] >= box[0] * 8 && p[i] < (box[0] + box[2]) * 8 && p[i + 1] >= box[1] * 8 && p[i + 1] < (box[1] + box[3]) * 8) n++;
      return n;
    },
    [box, YELLOW],
  );
const C2F = A.C2 * TILE;
const C3F = A.C3 * TILE;
const STAIRS = (A.up.x0 + 3) * TILE;
// The stairs: up the pit's east end to the pillar's top (the pillar fills the shaft to nine tiles over the pit's floor), and from it up the shaft to the room's floor.
const climb1 = [{ x: px(A.up.x0 + 1), feet: px(36), tol: 2 }, { x: px(A.up.x0 + 3.5), feet: px(37) - 8 }, { x: px(A.up.x0 + 3.5), land: true }];
const climb2 = [{ x: px(A.up.x0 + 3.5), feet: C2F - 26 }, { x: px(A.up.x0 - 2), land: true }];
// The weighing wing's.
const wa = A.wa;
const GRATEX = (wa.grate + 0.5) * TILE;
const SILLX = (wa.sill + 0.5) * TILE;
const HF = H * TILE;

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each tank, store, lock, basin and chimney, the shafts, tunnels and troughs of the wings, each pair of scales as the two pans' whole swing, then the wings and the hall as bands of the level's width (the cold wing x 0 to 59, the hall x 60 to 119, the weighing wing x 120 to 179, the gallery across the top of the first two).
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole width and height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('fifteen');
const rmPart = (id) => rmLevel.parts.find((p) => p.id === id);
const rmAround = (id, name = id) => {
  const t = rmPart(id);
  return { name, x: t.x - 1, y: t.y - 1, w: t.w + 2, h: t.h + 2 };
};
const rmZone = (id, name = id) => {
  const z = rmPart(id).zone;
  return { name, x: z.x, y: z.y, w: z.w, h: z.h };
};
const rmPans = (id) => {
  const s = rmPart(id);
  const outer = s.pan.w + 2;
  return [
    ['left', s.x - s.arm],
    ['right', s.x + s.arm],
  ].map(([side, c]) => ({ name: `${id} ${side} pan`, x: c - Math.floor(outer / 2), y: s.y + 3 - s.travel, w: outer, h: s.pan.h + 1 + 2 * s.travel }));
};
export const rooms = [
  { name: 'secret', x: 7, y: 5, w: 16, h: 6 },
  { name: 'secret2', x: 118, y: 13, w: 12, h: 11 },
  rmAround('tankH'),
  { name: 'wheel pit', x: 70, y: 21, w: 3, h: 9 },
  { name: 'storeY', x: 46, y: 26, w: 6, h: 8 },
  { name: 'storeW', x: 31, y: 26, w: 6, h: 8 },
  rmZone('wheelC'),
  { name: 'water chute', x: 33, y: 32, w: 2, h: 8 },
  { name: 'yellow shaft', x: 48, y: 32, w: 3, h: 6 },
  { name: 'tunnel', x: 36, y: 34, w: 14, h: 6 },
  { name: 'cold shaft', x: 24, y: 10, w: 4, h: 4 },
  rmAround('tankW'),
  { name: 'tank W shaft', x: 149, y: 15, w: 2, h: 8 },
  { name: 'tunnel W', x: 135, y: 17, w: 18, h: 4 },
  { name: 'trough W', x: 131, y: 23, w: 16, h: 13 },
  { name: 'drain W', x: 147, y: 23, w: 5, h: 15 },
  { name: 'closet W', x: 118, y: 24, w: 13, h: 12 },
  { name: 'trapdoor shaft', x: 122, y: 36, w: 2, h: 4 },
  ...rmPans('scalesB'),
  ...rmPans('scalesC'),
  rmAround('tankC'),
  rmAround('tankT'),
  rmAround('tank1'),
  { name: 'lock', x: 99, y: 36, w: 4, h: 23 },
  { name: 'raft chimney', x: 106, y: 14, w: 4, h: 22 },
  { name: 'stair', x: 82, y: 36, w: 4, h: 14 },
  { name: 'tide basin', x: 70, y: 50, w: 6, h: 6 },
  { name: 'tide drain', x: 70, y: 56, w: 6, h: 5 },
  { name: 'pump room', x: 78, y: 50, w: 20, h: 11 },
  { name: 'gallery', x: 40, y: 0, w: 80, h: 10 },
  { name: 'cold chamber', x: 0, y: 0, w: 60, h: 14 },
  { name: 'stores room', x: 0, y: 14, w: 60, h: 14 },
  { name: 'stores rock', x: 0, y: 28, w: 60, h: 12 },
  { name: 'pit', x: 0, y: 40, w: 60, h: 6 },
  { name: 'cold drain', x: 0, y: 46, w: 60, h: 18 },
  { name: 'hall', x: 60, y: 10, w: 60, h: 28 },
  { name: 'cistern', x: 60, y: 38, w: 60, h: 26 },
  { name: 'weighing', x: 120, y: 0, w: 60, h: 36 },
  { name: 'weighing chamber', x: 120, y: 36, w: 60, h: 19 },
  { name: 'weighing foot', x: 120, y: 55, w: 60, h: 9 },
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId, steer, where }) {
      // The hall. The gem by the start, the valve walked into, and the wheel wound by the tank's stream.
      check('the gem by the start is flown to', await take(1, 8));
      await fly(perch(px(A.start.x + 1), HF - 40), 8);
      const before = await read(() => ({ tank: sluice.game.byId.tankH.open, valve: sluice.game.byId.valveH.open, wheel: sluice.game.byId.wheelH.progress, lift: sluice.game.byId.lift.rise }));
      check('the tank is shut, the wheel still and the lift down', !before.tank && !before.valve && before.wheel === 0 && before.lift === 0, JSON.stringify(before));
      const to = await walkTo(byId.valveH.x + 8, 8);
      check('the valve is walked into and opens the tank', to.met && (await val('valveH', 'open')) && (await val('tankH', 'open')), `${f1(to.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const wound = await waitFor(() => sluice.game.byId.wheelH.out >= 1, 90);
      check('the stream winds the wheel', wound, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve`);
      await shot('1-wound');
      // Over the stair shaft's hole to the lift, and up on it, standing still, into the gallery.
      const lift = px(A.lift.x + A.lift.w / 2);
      await fly([{ x: px(A.lift.x - 1), feet: HF - 34 }, { x: lift, land: true }], 10);
      const up = await steer.drive('return {};', `g.player.y + 14 <= ${G * TILE + 2}`, 40);
      check('standing on the lift it carries the player up through the floor of the gallery', up.met, `${f1(up.t)}s`);
      await walkTo(px(A.lift.x - 3), 6);
      await shot('1-gallery');
      check('the gem in the gallery is taken', await take(5, 8));
      check('and the one at its west end', await take(4, 10));
    },
  },
  {
    stage: 'the lift up',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId, steer, feather, burnDown, over, setBlock, planned, where, left, cruise, refuelNow, across }) {
      // The cold wing. West along the gallery's floor and through its door into the chamber: the gems.
      await walkTo(px(A.c1.x1), 14);
      check('the gem in the chamber is taken', await take(6, 8));
      check('and the one over the corridor', await take(7, 8));
      await fly([{ x: px(A.c1.x0 + 1), land: true }], 8);
      // The plug of ice in the corridor, roofed with rock: the plain flame (the jet lit and let go) does not cut it; walked into with the flame lit, as the ember cuts, it goes.
      const ice0 = await left('plug');
      const cut = await feather('left: true, ', `g.byId.plug.f.left <= 0 || g.player.x + 5 < ${px(A.plug.x - 2)}`, 40);
      const ice1 = await left('plug');
      check('the plug is cut by walking into it with the flame lit', cut.met && ice1.left < ice0.left, `${ice0.left} cells to ${ice1.left} in ${f1(cut.t)}s`);
      await shot('2-plug');
      // The nook: over the shaft to the hatch in what looks like rock, the false wall found, the golden gem taken, and back.
      await walkTo(px(A.drop.x1 + 1), 8);
      const hop = await steer.drive('return { left: true, jet: true };', `g.player.x + 5 < ${px(A.drop.x0 - 0.2)}`, 6);
      await walkTo(px(A.drop.x0 - 0.5), 4);
      const found0 = await read(() => sluice.game.byId.secret.found);
      await walkTo(px(A.nook.x1 - 1), 10);
      await walkTo(px(13.5), 8);
      check('the way in is a hatch in what looks like rock, and walking into it finds the false wall', await read(() => sluice.game.byId.secret.found), `${JSON.stringify(await where())}`);
      check('the golden gem in the nook is taken', await read(() => sluice.game.byId.gem20.taken));
      await shot('2-gold');
      await walkTo(px(A.drop.x0 - 0.5), 12);
      // Down the shaft into the stores' room, and the gems in it.
      const fell = await fly([{ x: px(A.drop.x0 + 2), feet: px(14), drop: true }, { x: px(A.drop.x0 + 2), land: true }], 10);
      check('the shaft drops the player into the stores\' room', fell.ok && fell.feet >= C2F - 27, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      check('the gem in the air over the room is taken', await take(9, 10));
      await across(px(14));
      check('and the two at its west end', (await take(8, 10)) && (await take(23, 10)));
      await across(px(A.drop.x0 + 2));
      // The yellow store burnt from above: the player stands on it, the down control held, and comes down with it onto the grate in the bowl's floor. The shaft under
      // it is the yellow's alone, and they fly out of the bowl to the room's floor.
      const sY = (A.gx + 1) * TILE;
      await across(sY - 20);
      await fly([{ x: sY, land: true }], 8);
      const onY = await read(() => ({ feet: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('the player stands on the store of yellow', onY.on && Math.abs(onY.feet - C2F) < 2, JSON.stringify(onY));
      const burnY = await burnDown(`g.player.onGround && g.player.y + 14 > ${C2F + 30}`, 20, sY);
      const inBowl = await where();
      check('the burn goes through the yellow store, and the grate in the floor of its bowl holds the player over the shaft', burnY.met && Math.abs(inBowl.feet - (C2F + 4 * TILE)) < 2 && (await left('storeY')).left < 100, `${JSON.stringify(inBowl)}; the store ${JSON.stringify(await left('storeY'))}`);
      // The water store burnt from above, its chute dropping the player onto the rock under the wheel.
      const sW = (A.chuteW.x + 1) * TILE;
      await across(sW + 20);
      check('the bowl is flown out of, to the room\'s floor beside the store of water', Math.abs((await where()).feet - C2F) < 2, JSON.stringify(await where()));
      await fly([{ x: sW, land: true }], 8);
      const burnW = await burnDown(`g.player.y + 14 > ${C2F + 34}`, 20, sW);
      await fly([{ x: px(A.chuteW.x - 2), land: true }], 12);
      check('the burn goes through the water store, and the player falls down its chute to the pit', burnW.met && Math.abs((await where()).feet - C3F) < 2 && (await left('storeW')).left < 100, `${JSON.stringify(await where())}`);
      // Both dyes run, the block short: the yellow goes down the gap to the drain, stays out of the tunnel, and nothing is green, for thirty seconds.
      await shot('2-pit');
      const t0 = await read(() => sluice.game.time);
      await waitGame(Math.min(HOLD, 30));
      const film = await yellowIn(read, TUNNEL);
      check('with the gap open the yellow that falls past the tunnel\'s mouth stays out of it: under sixty of its particles lie in the tunnel thirty seconds on', film < 60, `${film} in the tunnel after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      if (HOLD > 30) await waitGame(HOLD - 30);
      const idle = await read(() => ({ wheel: sluice.game.byId.wheelC.progress, gate: sluice.game.byId.gate1.open }));
      check(`with the block short the dyes do not meet at the wheel that wants green (it reads under a tenth, and the gate passes at seven eighths) for ${HOLD} seconds`, idle.wheel < 0.1 && idle.gate < 0.1, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held(idle.wheel < 0.1 && idle.gate < 0.1, `the wheel ${idle.wheel.toFixed(3)}, gate one ${idle.gate}`);
      // The block set in the gap from under it, the grate over the gap stopping the body where the block belongs: the yellow runs along the tunnel to the hole beside
      // the water's chute, the dyes meet, and the wheel winds.
      await walkTo(px(A.gx - 2), 14);
      const set = await setBlock(A.gx, A.C2 + 10, []);
      wherePlanned(check, 'a block is set in the gap from under it', set, planned);
      await fly([{ x: px(A.gx - 5), land: true }], 10);
      const t1 = await read(() => sluice.game.time);
      const wound = await waitFor(() => sluice.game.byId.wheelC.out >= 1, 150);
      const took = (await read(() => sluice.game.time)) - t1;
      check('the yellow runs along the tunnel, meets the water over the wheel and the green winds it, within forty seconds of the block', wound && took <= 40, `${f1(took)}s after the block`);
      const opened = await waitFor(() => sluice.game.byId.gate1.open >= 0.9, 10);
      check('and the wheel winds gate one open', opened, `gate one ${(await val('gate1', 'open')).toFixed(2)}`);
      await shot('2-green');
      check('the gem in the pit is taken', await take(10, 10));
      // Back up the stairs (the pillar's top, and the stores' room's floor), up the shaft to the corridor, and east to the gallery and down to the hall.
      await walkTo(px(A.up.x0 + 1), 14);
      const up1 = await fly(climb1, 14);
      const up2 = await fly(climb2, 14);
      check('the pillar is a step in the stairs and the way back to the stores\' room is flown', up1.ok && up2.ok && Math.abs((await where()).feet - C2F) < 2, JSON.stringify(await where()));
      await cruise(px(41), C2F - 30);
      await fly([{ x: px(41), land: true }], 8);
      await cruise(px(26), C2F - 30);
      await fly([{ x: px(26), land: true }], 8);
      await refuelNow();
      await steer.drive(`${over(px(A.drop.x0 + 2))} , jet: true };`, `g.player.y + 14 <= ${px(G) + 8} || g.player.fuel <= 0.02`, 12);
      await steer.drive(`return { right: true, jet: g.player.y + 14 > ${px(G) - 1} };`, `g.player.x + 5 >= ${px(A.drop.x1 + 1.8)}`, 6);
      await steer.drive('return { right: true };', 'g.player.onGround', 6);
      check('the shaft is flown up to the corridor', Math.abs((await where()).feet - px(G)) < 2, JSON.stringify(await where()));
      await walkTo(px(66), 40);
      await walkTo(px(A.lift.x + A.lift.w + 0.8), 20);
      await waitGame(4);
      // Down the lift's hole: a lift rises to a player over it, so they step out over its east edge and, once under the gallery's floor, steer back out of its column to the floor east of it.
      const down = await steer.drive(`const feet = g.player.y + 14; return { left: feet <= 100, right: feet > 100 };`, `g.player.onGround && g.player.y + 14 > 200`, 12);
      check('the lift\'s hole is dropped down, out of its column, to the hall\'s floor', down.met, JSON.stringify(await where()));
    },
  },
  {
    stage: 'the cold wing',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId, steer, setBlock, touchBlock, planned, where, state, cruise, over, refuelNow }) {
      // The weighing wing. East along the hall's floor under the baffle, over the lock's hole, through the raft's chimney by its hatches and out to the corridor and the doorway.
      const baffle = px(A.baffle.x0 - 1);
      await walkTo(baffle, 14);
      await walkTo(px(A.baffle.x1 + 1.5), 10);
      check('the gem by the lock\'s hole is taken', await take(21, 8));
      await cruise(px(A.lock + 5.5), HF - 26);
      await fly([{ x: px(A.lock + 5.5), land: true }], 8);
      await walkTo(px(A.chimney.x1 + 4.5), 20);
      check('the gem in the chimney is taken as the player walks through it', await read(() => sluice.game.byId.gem2.taken));
      check('the gem at the corridor\'s end is taken', await read(() => sluice.game.byId.gem18.taken) || (await take(18, 6)));
      await walkTo(px(wa.closet[0] + 3), 12);
      check('the gem in the closet is taken', await take(3, 8));
      await fly([{ x: px(wa.closet[0] + 3), land: true }], 8);
      check('and the one over it', await take(22, 8));
      await fly([{ x: px(wa.closet[0] + 3), land: true }], 8);
      // The hidden room over the closet: up its shaft by a held burn from the floor under it, the four plain gems taken, and down again.
      await walkTo(px(124), 6);
      await refuelNow();
      console.log('  hidden climb begins', JSON.stringify(await where()));
      const climbed = await steer.drive(`${over(px(124))} , jet: true };`, `g.player.y + 14 <= ${px(21)} || g.player.fuel <= 0.02`, 8);
      console.log('  hidden climb ends', JSON.stringify(climbed), JSON.stringify(await where()));
      check('the shaft over the closet is flown up and finds the second false wall', await read(() => sluice.game.byId.secret2.found), JSON.stringify(await where()));
      // Out over the nook's floor beside the shaft before the tank is out, or they fall back down it.
      await steer.drive(`return { right: true, jet: g.player.y + 14 > ${px(22) - 12} };`, 'g.player.onGround', 8);
      check('the player stands in the hidden room, on its floor', Math.abs((await where()).feet - px(22)) < 3, JSON.stringify(await where()));
      await refuelNow();
      check('the four plain gems in the hidden room are taken', (await take(25, 8)) && (await take(26, 8)) && (await take(27, 8)) && (await take(28, 8)));
      await steer.drive('return {};', 'g.player.onGround', 10);
      await fly([{ x: px(wa.closet[0] + 3), land: true }], 8);
      // The valve, and thirty seconds with the block short: the stream falls through the gap to the drain, the crate stays, the plate is up and the trapdoor shut.
      const valve = await walkTo(byId.valveW.x + 8, 10);
      check('the valve is walked into and opens the tank', valve.met && (await val('valveW', 'open')) && (await val('tankW', 'open')), `${f1(valve.t)}s`);
      const c0 = await read(() => sluice.game.byId.crateW.x);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ crate: sluice.game.byId.crateW.x, plate: sluice.game.byId.plateW.out, door: sluice.game.byId.trapdoor.open }));
      check(`with no block set the stream goes to the drain, the crate stays on its side of the sill and the trapdoor is shut for ${HOLD} seconds`, idle.crate < (wa.sill) * TILE && idle.plate === 0 && idle.door === 0, `the crate ${c0.toFixed(1)} to ${idle.crate.toFixed(1)}, ${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held(idle.crate < wa.sill * TILE && idle.plate === 0 && idle.door === 0, `the crate at ${idle.crate.toFixed(1)}, the plate ${idle.plate}, the trapdoor ${idle.door}`);
      // Through the hatch into the strip, over the crate and the sill to the top of the grate wall, up into the gap, the block set, and back down to the wall's top.
      await walkTo(px(wa.hatch + 2), 12);
      check('the gem in the strip is taken', await take(12, 10));
      await fly([{ x: px(wa.sill - 3), land: true }], 10);
      await fly([{ x: px(wa.sill - 3), feet: px(H - 6) }, { x: GRATEX, feet: px(H - 10), tol: 3 }, { x: GRATEX, land: true }], 14);
      const a = await setBlock(wa.gap, 21, []);
      wherePlanned(check, 'a block is set in the gap under the stream', a, planned);
      await fly(perch(GRATEX, px(H - 9) - 8), 10);
      const t1 = await read(() => sluice.game.time);
      const crossed = await waitFor(`sluice.game.byId.crateW.x >= ${(wa.sill + 1) * TILE}`, 90);
      const c1 = await read(() => ({ x: sluice.game.byId.crateW.x, afloat: sluice.game.byId.crateW.afloat }));
      check('the stream is carried along the tunnel to the trough, which floods, and the crate floats over the sill', crossed, `${f1((await read(() => sluice.game.time)) - t1)}s after the block; the crate at ${c1.x.toFixed(1)}`);
      await shot('3-flooded');
      const t = await touchBlock(wa.gap, 21, []);
      check('the block is taken back by flying into it', t.taken, `${t.after.set.join(' ') || 'none set'}`);
      await fly(perch(GRATEX, px(H - 9) - 8), 10);
      const t2 = await read(() => sluice.game.time);
      const left = await waitFor('sluice.game.byId.plateW.out >= 1 && sluice.game.byId.trapdoor.open >= 0.9', 90);
      const end = await read(() => ({ crate: sluice.game.byId.crateW.x, plate: sluice.game.byId.plateW.out, down: sluice.game.byId.plateW.down }));
      check('the trough drains and leaves the crate on the plate: the plate goes down and the trapdoor opens', left && end.down && end.crate + 12 > px(wa.plate) && end.crate < px(wa.plate + 2), `${f1((await read(() => sluice.game.time)) - t2)}s after the block was taken back; ${JSON.stringify(end)}`);
      await shot('3-drained');
      await waitGame(6);
      check('and it holds the trapdoor open', (await val('trapdoor', 'open')) >= 0.9 && (await val('plateW', 'out')) === 1);
      // Back west over the sill and along the floor to the closet and the trapdoor.
      await fly(perch(SILLX, px(H - 4)), 10);
      await walkTo(px(wa.hatch - 1), 14);
      await walkTo(px(wa.door + 1), 14);
      const fell = await fly([{ x: px(wa.door + 1), feet: px(H + 3), drop: true }, { x: px(wa.door + 1), land: true }], 14);
      check('the trapdoor drops the player into the chamber of scales', fell.ok && fell.feet > px(H + 2), `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
    },
  },
  {
    stage: 'the cold wing and the trapdoor',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId, steer, burnDown, where, left, over, refuelNow, hover }) {
      const wb = A.wb;
      await shot('4-chamber');
      // The trapdoor's shaft lands them on the top of the pan's west wall, a perch eight pixels wide that the pilot's flights do not leave: step off it west to the floor first.
      await steer.drive('return { left: true };', `g.player.onGround && g.player.y + 14 > ${px(wb.floor) - 4}`, 6);
      await fly([{ x: px(wa.door - 2), land: true }], 10);
      check('the gem in the chamber is taken', await take(13, 10));
      // Thirty seconds with the slab unburnt: the needle stands at its half and the door shut.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ tilt: sluice.game.byId.scalesB.out, door: sluice.game.byId.doorB.open, slab: sluice.game.byId.slab.f.left }));
      check(`the slab in the left pan holds the needle where it is and the door shut for ${HOLD} seconds`, idle.door < 0.5 && idle.slab > 100, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held(idle.door < 0.5 && idle.slab > 100, `the needle ${idle.tilt.toFixed(2)}, the slab ${idle.slab}`);
      // Onto the slab from above and the down burn held until it is gone.
      const slabX = px(wb.pivot.x - 10 - 3 + 3.5);
      const slabCx = slabX;
      await walkTo(px(120), 12);
      await fly([{ x: px(120), feet: px(wb.pivot.y + 3) - 30, tol: 5 }, { x: slabX, feet: px(wb.pivot.y + 3) - 14, tol: 8, pass: true }, { x: slabX, land: true }], 12);
      const on = await where();
      check('the player lands on the ice in the left pan', on.on && on.feet <= px(wb.pivot.y + 3) + 2, JSON.stringify({ ...on, slab: await left('slab'), tilt: await val('scalesB', 'out'), slabTopY: await read(() => { const f = sluice.game.byId.slab.f; return f.y * 2; }) }));
      await steer.holdUntil({ down: true }, 'g.byId.slab.f.left <= 30', 30);
      await shot('4-melted');
      check('the down burn melts the slab', (await left('slab')).left <= 40, `${JSON.stringify(await left('slab'))}`);
      // Out of the pan, over its wall, and down on the chamber's floor east of it.
      await fly([{ x: slabX, feet: px(wb.pivot.y) - 8, tol: 6 }, { x: px(131), feet: px(wb.pivot.y) - 8, tol: 6 }, { x: px(131), land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const open = await waitFor(() => sluice.game.byId.doorB.open >= 0.9, 60);
      check('its water leaks from the pan, the needle lifts and the door opens', open, `${f1((await read(() => sluice.game.time)) - t1)}s; the needle ${(await val('scalesB', 'out')).toFixed(2)}`);
      // Through the door into the last room, the gems, the valve.
      await walkTo(px(wb.door.x + 3), 30);
      await walkTo(px(A.wc.x0 + 4), 12);
      check('the gem in the last room is taken', await take(14, 10));
      await fly([{ x: px(A.wc.x0 + 5), land: true }], 8);
      check('and the one by the far pan', await take(15, 10));
      await fly([{ x: px(A.wc.x0 + 5), land: true }], 8);
      const valve = await walkTo(byId.valveC.x + 8, 12);
      check('the valve is walked into and opens the last tank', valve.met && (await val('valveC', 'open')) && (await val('tankC', 'open')), `${f1(valve.t)}s`);
      await shot('4-last');
      const t2 = await read(() => sluice.game.time);
      const tipped = await waitFor(() => sluice.game.byId.scalesC.out >= 0.9 && sluice.game.byId.gate2.open >= 0.9, 90);
      check('the stream falls through the open board onto the far pan, which tips, and the needle is gate two', tipped, `${f1((await read(() => sluice.game.time)) - t2)}s; the needle ${(await val('scalesC', 'out')).toFixed(2)}, gate two ${(await val('gate2', 'open')).toFixed(2)}`);
      // Back through the door and up the trapdoor's shaft to the closet.
      await walkTo(px(A.wc.x0 + 2), 12);
      await fly([{ x: px(A.wc.x0 + 0.8), feet: px(wb.door.y + 2) - 2, tol: 4 }], 14);
      await steer.drive(hover(px(A.wc.x0 - 4), px(wb.door.y + 2) - 2), `g.player.x + 5 < ${px(A.wc.x0 - 0.5)}`, 6);
      await steer.drive('return { left: true };', 'g.player.onGround', 4);
      const back = await walkTo(px(wb.x0 + 5), 40);
      console.log(`  walked back: ${JSON.stringify(back)} ${JSON.stringify(await where())}`);
      await shot('4-return');
      // Up out of the chamber by the strip of air west of the left pan: from the floor under the shaft's west half, up past the pan's wall to its top, and then over into the shaft.
      await walkTo(px(120), 12);
      await refuelNow();
      await steer.drive(`${over(px(121.9))} , jet: true };`, `g.player.y + 14 <= ${px(wb.pivot.y + 1) - 16} || g.player.fuel <= 0.02`, 8);
      // Over onto the top of the pan's west wall, which is under the shaft: a tank is filled there, and the rest of the climb is a short one.
      await steer.drive(`const feet = g.player.y + 14; return { right: g.player.x + 5 < ${px(wa.door + 1.5)}, jet: feet > ${px(wb.pivot.y + 1) - 8} };`, `g.player.onGround`, 8);
      await refuelNow();
      await steer.drive(`${over(px(wa.door + 1))} , jet: true };`, `g.player.y + 14 <= ${px(H) - 4} || g.player.fuel <= 0.02`, 8);
      await steer.drive(`const feet = g.player.y + 14; return { right: true, jet: feet > ${px(H) - 3} };`, `g.player.onGround`, 8);
      const up = { ok: Math.abs((await where()).feet - HF) < 2 };
      check('the trapdoor\'s shaft is flown up to the closet, the plate held down by the crate', up.ok && Math.abs((await where()).feet - HF) < 2, JSON.stringify(await where()));
    },
  },
  {
    stage: 'the cold and the weighing',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId, steer, over, where, cruise }) {
      // The cistern. West through the chimney and the lock's hole and under the baffle to the stair shaft, and down it into the cave.
      // Over the trapdoor's shaft (open, the crate holding the plate) to the closet's west end, and west by the corridor.
      await cruise(px(wa.door - 1.5), HF - 26);
      await fly([{ x: px(wa.door - 1.5), land: true }], 8);
      await walkTo(px(A.chimney.x1 + 4.5), 30);
      await walkTo(px(A.chimney.x0 - 1.5), 12);
      await fly([{ x: px(A.lock + 5.5), feet: HF - 20 }, { x: px(A.lock - 1.5), land: true }], 10);
      await walkTo(px(A.baffle.x1 + 1.2), 8);
      await walkTo(px(A.baffle.x0 - 1), 10);
      await walkTo(px(A.stairs.x1 + 1.5), 14);
      const fell = await fly([{ x: px(A.stairs.x0 + 0.9), feet: HF + 20, drop: true }, { x: px(A.stairs.x0 + 0.9), land: true }], 14);
      check('the stair shaft drops the player into the cistern', fell.ok && Math.abs(fell.feet - K * TILE) < 2, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('5-cave');
      check('the gem by the stairs is taken', await take(17, 10));
      await fly([{ x: px(A.stairs.x0 + 1), land: true }], 8);
      // The first valve, and the lock fills to its float's line and the pipe stops.
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, calling: sluice.game.byId.float1.out }));
      check('the lock\'s float calls for water', before.calling === 1, JSON.stringify(before));
      const v1 = await walkTo(byId.valve1.x + 8, 20);
      check('the valve is walked into and opens the first tank', v1.met && (await val('valve1', 'open')), `${f1(v1.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.float1.out === 0 && sluice.game.byId.float1.level >= 0.85, 60);
      check('the pipe fills the lock to the line and the float shuts it', full, `${f1((await read(() => sluice.game.time)) - t0)}s; the lock at ${(await val('float1', 'level')).toFixed(2)}`);
      check('the gem in the cave is taken', await take(16, 10));
      await fly([{ x: px(A.valve1.x - 2), land: true }], 8);
      // The tide's valve; the tide fills the raft's chimney, and the player goes up the lock to the hall.
      await walkTo(px(A.valveT.x + 6), 20);
      const vT = await walkTo(byId.valveT.x + 8, 20);
      check('the tide\'s valve is walked into and opens its tank', vT.met && (await val('valveT', 'open')), `${f1(vT.t)}s`);
      check('the gem at the cave\'s west end is taken', await take(24, 10));
      const tT = await read(() => sluice.game.time);
      await walkTo(px(A.lock - 1) + 2, 30);
      // Up the lock: floated up, the tank filled, and burnt out of its top onto the hall's floor east of its hole.
      const cx = px(A.lock + 2);
      const floated = await steer.drive(`${over(cx)} };`, `g.player.y + 14 <= ${K * TILE - 13 * TILE} && g.player.fuel >= 0.99`, 40);
      check('the lock\'s water carries the player up and the tank fills', floated.met, `${f1(floated.t)}s; ${JSON.stringify(await where())}`);
      const out = await steer.drive(`if (g.player.y + 14 <= ${HF}) return { right: true, jet: true }; ${over(cx)}, jet: true };`, `g.player.y + 14 <= ${HF - 18} || g.player.fuel <= 0`, 30);
      const fin = await fly([{ x: px(A.lock + 5.5), feet: HF - 14, tol: 8 }, { x: px(A.lock + 5.5), land: true }], 20);
      check('and burnt up out of the lock onto the hall\'s floor', out.met && fin.ok && Math.abs((await where()).feet - HF) < 2, JSON.stringify(await where()));
      await shot('5-hall');
      const raft = await read(() => ({ raft: sluice.game.byId.raft.out, tide: sluice.game.time }));
      check('the tide has risen the raft in the chimney', raft.raft >= 0.99 || (await waitFor(() => sluice.game.byId.raft.out >= 0.99, 60)), `the raft ${raft.raft.toFixed(2)}, ${f1(raft.tide - tT)}s after the valve`);
      // Through the hatch into the chimney, up its water, and out onto the ledge, where the lever is.
      await walkTo(px(A.chimney.x0 - 0.5), 10);
      const ccx = px(A.chimney.x0 + 3);
      const afloat = await steer.drive(`${over(ccx)} };`, `g.player.y + 14 <= ${px(A.chimney.top + 8)} && g.player.fuel >= 0.99`, 60);
      check('the chimney\'s water carries the player up and the tank fills', afloat.met, `${f1(afloat.t)}s; ${JSON.stringify(await where())}`);
      const ledgeX = px(A.chimney.x1 + 1.5);
      const burn = await steer.drive(`if (g.player.y + 14 <= ${px(A.chimney.top) - 6}) return { right: true, jet: true }; ${over(ccx)}, jet: true };`, `g.player.y + 14 <= ${px(A.chimney.top) - 10} || g.player.fuel <= 0`, 30);
      const land = await fly([{ x: ledgeX, feet: px(A.chimney.top) - 6, tol: 6 }, { x: ledgeX, land: true }], 12);
      const lever = await read(() => ({ out: sluice.game.byId.lever3.out, gate: sluice.game.byId.gate3.open }));
      check('the player burns out of the chimney onto the ledge and the lever is thrown', burn.met && land.ok && lever.out === 1, `${JSON.stringify(await where())}, ${JSON.stringify(lever)}`);
      const opened = await waitFor(() => sluice.game.byId.gate3.open >= 0.9, 10);
      check('and the lever opens gate three', opened);
      await shot('5-ledge');
    },
  },
  {
    stage: 'all three',
    async run({ read, waitFor, check, shot, f1, fly, take, walkTo, val, steer, where }) {
      // Down from the ledge, west under the baffle to the lift, up through the gallery's floor, east along the gallery and through the three gates to the exit.
      // West over the chimney's open top, in the two rows under the gallery's floor, and down to the hall's floor beyond it: the chimney is full of water now.
      await steer.drive(`const feet = g.player.y + 14; return { left: true, jet: feet > ${px(A.chimney.top) - 4} || g.player.vy > 25 };`, `g.player.x + 5 < ${px(A.chimney.x0 - 3)}`, 8);
      await steer.drive('return { left: true };', `g.player.onGround && g.player.y + 14 > 250`, 10);
      await walkTo(px(A.baffle.x1 + 1.5), 20);
      await walkTo(px(A.baffle.x0 - 1.5), 12);
      await fly([{ x: px(A.lift.x - 1), feet: HF - 34 }, { x: px(A.lift.x + 3), land: true }], 12);
      const up = await steer.drive('return {};', `g.player.y + 14 <= ${G * TILE + 2}`, 40);
      check('the lift carries the player up again', up.met, `${f1(up.t)}s`);
      await walkTo(px(A.lift.x + A.lift.w + 3), 8);
      const gates = await read(() => ['gate1', 'gate2', 'gate3'].map((id) => sluice.game.byId[id].open));
      check('all three gates are open', gates.every((o) => o >= 0.9), JSON.stringify(gates));
      const win = await walkTo(px(A.exit.x + 1.5), 40);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the passage is walked through the three open gates to the exit', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      check('every sprout is in flower', end.blooms.got === end.blooms.total, `${end.blooms.got} of ${end.blooms.total}`);
      await shot('6-exit');
    },
  },
];
