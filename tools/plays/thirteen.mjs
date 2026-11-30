// Level thirteen, Ballast, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, each flown and walked with the plays'
// pilot (tools/plays/pilot.js), and the water seen to do what each room teaches.
//
//   1. met alone: the valve is walked into and the tank's stream waits on the board across the shaft, with nobody on the plate for thirty seconds; the
//      player stands on the plate, the board lifts, the wheel winds and keeps what it has wound, and the door in the wall is opened by it
//   2. the crate: nobody on the plate, the trapdoor stays shut; the crate is shoved west along the strip onto the plate and the door holds open while
//      the player walks the length of the strip and falls through it
//   3. the float, in three beats: the gems over the trough, the strip dry and crossed over the crate and the sill by legs of a tank, each ending on a perch (the second door open);
//      then the false wall, an aside, with the strip still dry: the drain's end, the hatch at the floor, the golden gem (the false wall); then the valve, opened with the block
//      short, the stream falls to the drain and the crate stays on its side of the sill for thirty seconds; a block set from the top of the grate wall into the gap under the shaft
//      sends the stream along the tunnel to the trough, which floods and floats the crate over the sill; the block taken back, the trough drains and leaves the crate on the
//      plate, and the trapdoor holds open (the tank open)
//   4. two dyes: the crate shoved to the west plate, which opens the yellow; with nobody on the east plate nothing winds for thirty seconds; the player
//      stands on the east plate, which opens the water, and the wheel that wants green winds
//   5. ice: the valve opened and the stream runs away down the drain while the ice holds the plate down, for thirty seconds; the player burns down through
//      the ice from above and steps off the plate, the board shuts, and the stream runs along the shelf to the wheel, which winds the door
//   6. the foot: the exit
//
// THIRTEEN_HOLD=180 holds each "one short" for that many seconds of the game, and THIRTEEN_ONLY=1 ends a run at the check that holds it, for the many
// starts the plan asks for (each begun alone with --from).
import { TILE, buildLevel } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/thirteen.js';

const HOLD = Number(process.env.THIRTEEN_HOLD) || 30;
const ONLY = !!process.env.THIRTEEN_ONLY;
const held = () => ONLY && process.exit(0);

export function setup({ read, byId }) {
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
  const fly = async (points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await where())}`);
    return r;
  };
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy && g.player.fuel > 0 };`;
  // A block set in the gap whose top-left tile is (tx, ty): the player brought by `via` to a place to stand on (with a full tank), up into the gap, held
  // there with the middle of the body at its middle, and `place` pressed on the first step it is there and still.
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
  // Up through the square of a block the player has set and left, to take it back by touching it, and on past it.
  const touchBlock = async (tx, ty, from) => {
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
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  // From the strip's floor by the hatch, over the crate, to the sill, and from there to the top of the grate wall: two legs of a tank, ending on a perch.
  const toWall = async () => {
    await fly([{ x: 44 * TILE, feet: 84 * TILE }, { x: (A.sill3.x + 0.5) * TILE, feet: 88 * TILE }, { x: (A.sill3.x + 0.5) * TILE, land: true }], 12);
    return fly([{ x: 280, feet: 84 * TILE }, { x: (A.grate3.x + 0.5) * TILE, feet: 82 * TILE }, { x: (A.grate3.x + 0.5) * TILE, land: true }], 12);
  };
  // The crate shoved west along the floor, as a player does it: the left control held until `until` (text of an expression of g, the game).
  const shove = (until, most) => steer.holdUntil({ left: true }, until, most);
  return { steer, f1, gem, blocks, planned, state, fly, where, hover, setBlock, touchBlock, walkTo, val, take, shove, toWall };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// A perch: hovered over, and then come down onto.
const perch = (x, feet) => [{ x, feet }, { x, land: true }];
const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);
const A = AT;
const gx = A.gap3.x;
const gy = A.gap3.t + 6;
// The top of the grate wall, where the player stands to hover into the gap: eight pixels wide, a stream's column clear of it.
const ON = (A.grate3.x + 0.5) * TILE;
// Where the player comes down at the east of the third strip, clear of the column the stream falls in from the tunnel's hole.
const EAST = (A.hatch - 1.6) * TILE;
// The top of the sill, a perch half way, and the floor over the plate.
const SILLX = (A.sill3.x + 0.5) * TILE;
const PLATEF = (A.plate3.x + A.plate3.w / 2) * TILE;

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each tank, the glass shaft of the first room, the third room's tunnel, drain, trough and nook, the fourth room's wheel and the fifth's shaft and wheel, then the rooms, each with the floor under it.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('thirteen');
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
export const rooms = [
  rmAround('tank1'),
  { name: 'shaft 1', x: 12, y: 18, w: 3, h: 22 },
  rmAround('tank3'),
  { name: 'tunnel 3', x: 29, y: 71, w: 17, h: 6 },
  { name: 'secret 3', x: 16, y: 87, w: 12, h: 6 },
  { name: 'drain 3', x: 28, y: 80, w: 4, h: 13 },
  { name: 'trough 3', x: 32, y: 80, w: 17, h: 12 },
  rmAround('tankY'),
  rmAround('tankW'),
  rmZone('wheel4'),
  rmAround('tank5'),
  { name: 'shaft 5', x: 22, y: 137, w: 2, h: 13 },
  rmZone('wheel5'),
  ...rmBands([
    ['terrace', 0, 19],
    ['room 1', 20, 39],
    ['floor 1', 40, 49],
    ['room 2', 50, 61],
    ['floor 2', 62, 64],
    ['room 3', 65, 91],
    ['floor 3', 92, 99],
    ['room 4', 100, 124],
    ['floor 4', 125, 130],
    ['room 5', 131, 157],
    ['floor 5', 158, 164],
    ['foot', 165, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId }) {
      // On the terrace in the sun, the gems, and the hole in its floor.
      check('the gem by the start is flown to', await take(1, 6));
      check('and the one over the tank', await take(2, 8));
      const fell = await fly([{ x: 25 * TILE, feet: 36 * TILE, drop: true }, { x: 25 * TILE, land: true }], 10);
      check('the hole in the terrace drops the player into the first chamber', fell.ok && fell.feet > 36 * TILE, `${fell.why} at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('1-chamber');
      check('the gem in the air by the plate is taken', await take(3, 10));
      await fly([{ x: 25 * TILE, land: true }], 8);
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, plate: sluice.game.byId.plate1.out, board: sluice.game.byId.board1.open }));
      check('the tank is shut, the plate is up and the board is shut', !before.tank && before.plate === 0 && before.board === 0, JSON.stringify(before));
      const valve = await walkTo(byId.valve1.x + 8, 8);
      check('the valve is walked into and opens the tank', await val('valve1', 'open'), `${f1(valve.t)}s`);
      // The stream falls down the shaft and waits on the board, which is shut: for thirty seconds with nobody on the plate the wheel is still.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ wheel: sluice.game.byId.wheel1.progress, board: sluice.game.byId.board1.open, plate: sluice.game.byId.plate1.out }));
      check(`with nobody on the plate the board stays shut and the wheel is still for ${HOLD} seconds`, idle.board === 0 && idle.plate === 0 && idle.wheel < 0.03, `the wheel ${idle.wheel.toFixed(3)}, the board ${idle.board}, after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      await shot('1-waiting');
      // To the plate, flush with the glass wall, and stand on it.
      const to = await walkTo(17 * TILE, 10);
      check('the player stands on the plate', to.met, `${f1(to.t)}s`);
      const t1 = await read(() => sluice.game.time);
      const lifted = await waitFor(() => sluice.game.byId.board1.open >= 0.9, 6);
      check('the plate goes down and the board lifts', lifted && (await val('plate1', 'down')), `${f1((await read(() => sluice.game.time)) - t1)}s, the plate ${(await val('plate1', 'out')).toFixed(2)}`);
      await shot('1-standing');
      const wound = await waitFor(() => sluice.game.byId.wheel1.out >= 1, 90);
      check('the stream falls through onto the wheel and winds it', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the plate`);
      const opened = await waitFor(() => sluice.game.byId.door1.open >= 0.9, 10);
      check('and the wheel winds the door open', opened, `the door ${(await val('door1', 'open')).toFixed(2)}`);
      // Off the plate: the board shuts, the wheel keeps what it has wound, and the door stays open.
      await walkTo(24 * TILE, 8);
      await waitGame(2);
      const after = await read(() => ({ board: sluice.game.byId.board1.open, wheel: sluice.game.byId.wheel1.out, door: sluice.game.byId.door1.open }));
      check('off the plate the board shuts again but the wheel keeps what it has wound and the door stays open', after.board < 0.3 && after.wheel >= 1 && after.door >= 0.9, JSON.stringify(after));
      const through = await walkTo(57.5 * TILE, 20);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(58 * TILE, 4);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem4.taken));
    },
  },
  {
    stage: 'the first door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, shove, where }) {
      // Room 2. Down the chute at the end of the alcove to the closet.
      const fell = await fly([{ x: 58.5 * TILE, feet: 48 * TILE, drop: true }, { x: 58.5 * TILE, land: true }], 12);
      check('the chute drops the player into the second closet', fell.ok && fell.feet > (A.F2 - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('2-closet');
      // Nothing on the plate: the trapdoor in the floor stays shut.
      await waitGame(HOLD);
      const idle = await read(() => ({ plate: sluice.game.byId.plate2.out, door: sluice.game.byId.door2.open }));
      check(`with nothing on the plate the trapdoor is shut for ${HOLD} seconds`, idle.plate === 0 && idle.door === 0, JSON.stringify(idle));
      held();
      // Through the low hatch into the strip and west along the floor to the crate, which is shoved west until the plate goes down.
      const in1 = await walkTo(46 * TILE, 12);
      check('the player walks through the hatch into the strip', in1.met, `${f1(in1.t)}s`);
      const x0 = await read(() => sluice.game.byId.crate2.x);
      const pushed = await shove('g.byId.plate2.out >= 1', 30);
      const on = await read(() => ({ crate: sluice.game.byId.crate2.x, plate: sluice.game.byId.plate2.out, down: sluice.game.byId.plate2.down }));
      check('the crate is shoved west onto the plate, which goes down', pushed.met && on.down && on.crate < x0, `from ${Math.round(x0)} to ${on.crate.toFixed(1)} in ${f1(pushed.t)}s; the plate ${on.plate}`);
      await shot('2-crate');
      await waitGame(1.5);
      check('and the door in the closet floor is open', (await val('door2', 'open')) >= 0.9, `${(await val('door2', 'open')).toFixed(2)}`);
      check('the gem in the air over the strip is taken', await take(5, 12));
      check('and the one near the plate', await take(6, 12));
      await fly([{ x: 40 * TILE, land: true }], 8);
      // The length of the strip and through the hatch to the door: the crate holds it open the whole way.
      const to = await walkTo(50.5 * TILE, 25);
      const mid = await read(() => ({ plate: sluice.game.byId.plate2.out, door: sluice.game.byId.door2.open, crate: sluice.game.byId.crate2.x }));
      check('the player walks the length of the strip to the closet and the door is still open', to.met && mid.plate === 1 && mid.door >= 0.9, `${f1(to.t)}s; ${JSON.stringify(mid)}`);
      const fell2 = await fly([{ x: (A.door2.x + 1) * TILE, feet: (A.F3 - 14) * TILE, drop: true }, { x: (A.door2.x + 1) * TILE, land: true }], 14);
      check('the trapdoor drops the player into the third closet', fell2.ok && fell2.feet > (A.F3 - 2) * TILE, `at ${Math.round(fell2.x)}, ${Math.round(fell2.feet)}`);
    },
  },
  {
    stage: 'the second door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, setBlock, touchBlock, planned, state, where, toWall, byId }) {
      // Room 3. In the closet: the gem. Then, with the valve not yet opened and the strip dry, through the low hatch and over the crate to the top of the grate wall, and the gems
      // over the trough. A flight is a leg of a tank of fuel: each ends on a perch.
      await shot('3-closet');
      check('the gem in the closet is taken', await take(8, 8));
      await fly([{ x: 54 * TILE, land: true }], 8);
      await walkTo(46 * TILE, 14);
      const way = await toWall();
      check('over the crate and the sill to the top of the grate wall', way.ok, `${JSON.stringify(await where())}`);
      check('the gem by the plate is taken', await take(9, 10));
      await fly(perch(SILLX, 88 * TILE), 8);
      await fly([{ x: EAST, feet: 84 * TILE }, { x: EAST, land: true }], 12);
      check('the gem over the crate is taken', await take(7, 12));
      await fly(perch(EAST, 84 * TILE), 8);
      await walkTo(54 * TILE, 12);
    },
  },
  {
    stage: 'the false wall',
    async run({ read, check, shot, f1, fly, take, walkTo, val, where, toWall }) {
      // Aside, with the strip dry: over the crate and the sill to the top of the grate wall, down into the drain's end and west to the nook's hatch, the false wall, and the golden gem;
      // then back over the grate wall and the sill to the closet.
      await walkTo(46 * TILE, 14);
      await toWall();
      const found0 = await read(() => sluice.game.byId.secret.found);
      const down = await fly(perch(30 * TILE, 82 * TILE), 10);
      check('down into the drain\'s end, the false wall not found yet', down.ok && !found0, `${JSON.stringify(await where())}`);
      await walkTo(24 * TILE, 10);
      check('the way in is a hatch in what looks like rock, and walking into it finds the false wall', await read(() => sluice.game.byId.secret.found), `${JSON.stringify(await where())}`);
      await walkTo(19 * TILE, 8);
      check('the golden gem in the nook is taken', await read(() => sluice.game.byId.gem16.taken));
      await shot('3-gold');
      await walkTo(30 * TILE, 10);
      await fly(perch(ON, 82 * TILE), 10);
      await fly(perch(SILLX, 88 * TILE), 10);
      await fly([{ x: EAST, feet: 84 * TILE }, { x: EAST, land: true }], 12);
      await walkTo(54 * TILE, 12);
    },
  },
  {
    stage: 'the tank open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, setBlock, touchBlock, planned, state, where, toWall, byId }) {
      // The valve in the closet opens the tank.
      const valve = await walkTo(byId.valve3.x + 8, 8);
      check('the valve is walked into and opens the tank', valve.met && (await val('valve3', 'open')) && (await val('tank3', 'open')), `${f1(valve.t)}s`);
      // The block short: the stream falls through the gap to the drain behind the grate wall, and the trough stays dry and the crate where it was.
      const c0 = await read(() => sluice.game.byId.crate3.x);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ crate: sluice.game.byId.crate3.x, plate: sluice.game.byId.plate3.out, door: sluice.game.byId.door3.open }));
      check(`with no block set the stream goes to the drain, the crate stays on its side of the sill and the door is shut for ${HOLD} seconds`, idle.crate >= (A.sill3.x + 1) * TILE && idle.plate === 0 && idle.door === 0, `the crate ${c0.toFixed(1)} to ${idle.crate.toFixed(1)}, the plate ${idle.plate}, after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // Back through the hatch to the top of the grate wall, up into the gap under the stream, and the block set; and then down to the wall's top to wait: the stream
      // goes along the tunnel and falls in a curtain at its far end, which is not flown through.
      await walkTo(46 * TILE, 12);
      await toWall();
      const a = await setBlock(gx, gy, []);
      wherePlanned(check, 'a block is set in the gap under the stream', a, planned);
      await fly(perch(ON, 82 * TILE), 10);
      const t1 = await read(() => sluice.game.time);
      const crossed = await waitFor(`sluice.game.byId.crate3.x + 12 <= ${A.sill3.x * TILE}`, 90);
      const c1 = await read(() => ({ x: sluice.game.byId.crate3.x, afloat: sluice.game.byId.crate3.afloat }));
      check('the stream is carried along the tunnel to the trough, which floods, and the crate floats over the sill', crossed, `${f1((await read(() => sluice.game.time)) - t1)}s after the block; the crate at ${c1.x.toFixed(1)}, afloat ${c1.afloat}`);
      await shot('3-flooded');
      // The block taken back from the wall's top, by flying into it.
      const t = await touchBlock(gx, gy, []);
      check('the block is taken back by flying into it', t.taken, `${t.after.set.join(' ') || 'none set'}`);
      await fly(perch(ON, 82 * TILE), 10);
      const t2 = await read(() => sluice.game.time);
      const left = await waitFor('sluice.game.byId.plate3.out >= 1 && sluice.game.byId.door3.open >= 0.9', 90);
      const end = await read(() => ({ crate: sluice.game.byId.crate3.x, plate: sluice.game.byId.plate3.out, down: sluice.game.byId.plate3.down }));
      const px0 = A.plate3.x * TILE;
      check('the trough drains and leaves the crate on the plate: the plate goes down and the door opens', left && end.down && end.crate + 12 > px0 && end.crate < px0 + A.plate3.w * TILE, `${f1((await read(() => sluice.game.time)) - t2)}s after the block was taken; the crate at ${end.crate.toFixed(1)}, the plate at ${px0}`);
      await shot('3-drained');
      await waitGame(8);
      check('and it holds the door open', (await val('door3', 'open')) >= 0.9 && (await val('plate3', 'out')) === 1);
      // To the closet and the trapdoor, in legs.
      await fly(perch(SILLX, 88 * TILE), 10);
      await fly([{ x: EAST, feet: 84 * TILE }, { x: EAST, land: true }], 12);
      const to = await walkTo(56.5 * TILE, 12);
      const fell = await fly([{ x: (A.door3.x + 1) * TILE, feet: (A.F4 - 14) * TILE, drop: true }, { x: (A.door3.x + 1) * TILE, land: true }], 14);
      check('the crate holds the door open while the player goes to it, and it drops the player into the fourth closet', to.met && fell.ok && fell.feet > (A.F4 - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
    },
  },
  {
    stage: 'the third door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, shove }) {
      // Room 4. The gem in the closet; through the low hatch into the strip, which is walked west to the crate, shoved west to the plate at the foot of the platform.
      await shot('4-closet');
      check('the gem in the closet is taken', await take(12, 8));
      await fly([{ x: 54 * TILE, land: true }], 8);
      await walkTo(40 * TILE, 14);
      const x0 = await read(() => sluice.game.byId.crate4.x);
      const pushed = await shove('g.byId.plateA.out >= 1', 40);
      check('the crate is shoved west onto the west plate, which goes down', pushed.met && (await val('plateA', 'down')), `from ${Math.round(x0)} to ${(await val('crate4', 'x')).toFixed(1)} in ${f1(pushed.t)}s`);
      await shot('4-crate');
      check('the gem under the machine is taken', await take(10, 12));
      await fly([{ x: 30 * TILE, land: true }], 8);
      // The yellow is running (the crate holds its plate down) and the water is not: for thirty seconds with the platform's plate unpressed nothing winds.
      await walkTo(54 * TILE, 25);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ wheel: sluice.game.byId.wheel4.progress, a: sluice.game.byId.plateA.out, b: sluice.game.byId.plateB.out, y: sluice.game.byId.tankY.open, w: sluice.game.byId.tankW.open, door: sluice.game.byId.door4.open }));
      check(`with only the crate's plate held the yellow runs, the water does not, and the wheel that wants green stays still for ${HOLD} seconds`, idle.a === 1 && idle.b === 0 && idle.y && !idle.w && idle.wheel === 0 && idle.door === 0, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // Back along the strip, over the crate, and on to the platform, whose plate the player stands on: the water runs too, the streams meet at the shelf's end over the wheel, which winds.
      await walkTo(46 * TILE, 14);
      await fly([{ x: 30 * TILE, feet: 968 }, { x: 14 * TILE, feet: 968 }, { x: 10 * TILE, feet: (A.F4 - A.plateB.up) * TILE - 6 }, { x: 10 * TILE, land: true }], 16);
      const on = await read(() => ({ b: sluice.game.byId.plateB.out, feet: sluice.game.player.y + 14 }));
      check('the player lands on the platform and the plate goes down', on.b > 0.5 || (await waitFor(() => sluice.game.byId.plateB.out >= 1, 3)), `the feet at ${Math.round(on.feet)}, the platform's top at ${(A.F4 - A.plateB.up) * TILE}`);
      const t1 = await read(() => sluice.game.time);
      await shot('4-standing');
      const wound = await waitFor(() => sluice.game.byId.wheel4.out >= 1, 120);
      check('the player stands on the platform, the water runs, the dyes meet over the wheel and wind it', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the plate; ${JSON.stringify(await read(() => ({ y: sluice.game.byId.tankY.open, w: sluice.game.byId.tankW.open })))}`);
      const opened = await waitFor(() => sluice.game.byId.door4.open >= 0.9, 10);
      check('and the wheel winds the trapdoor open', opened);
      await shot('4-wound');
      check('the gem on the platform is taken', await take(11, 6));
      // Off the platform to the east, over the crate and along the strip to the closet and the trapdoor.
      await walkTo(36 * TILE, 12);
      const to = await walkTo(56.5 * TILE, 20);
      const fell = await fly([{ x: (A.door4.x + 1) * TILE, feet: (A.F5 - 14) * TILE, drop: true }, { x: (A.door4.x + 1) * TILE, land: true }], 14);
      check('the trapdoor drops the player into the fifth closet', to.met && fell.ok && fell.feet > (A.F5 - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
    },
  },
  {
    stage: 'the fourth door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, steer, byId }) {
      // Room 5. The valve in the closet opens the tank; the plate is held down by the ice, so the board is open and the stream runs away down the drain.
      await shot('5-closet');
      await fly([{ x: 54 * TILE, land: true }], 8);
      const valve = await walkTo(byId.valve5.x + 8, 10);
      check('the valve is walked into and opens the tank', valve.met && (await val('valve5', 'open')) && (await val('tank5', 'open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const idle = await read(() => ({ wheel: sluice.game.byId.wheel5.progress, plate: sluice.game.byId.plate5.out, board: sluice.game.byId.board5.open, ice: sluice.game.byId.slab.out }));
      check(`the ice holds the plate down, the board is open and the stream runs away: the wheel is still for ${HOLD} seconds`, idle.plate === 1 && idle.board >= 0.9 && idle.ice === 0 && idle.wheel < 0.05, `${JSON.stringify(idle)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // Into the strip and west to the ice at the end; on to it from above and the down control held until it is gone.
      await walkTo(46 * TILE, 12);
      await shot('5-strip');
      check('the gem in the air is taken', await take(13, 12));
      await fly([{ x: 30 * TILE, land: true }], 8);
      const land = await fly([{ x: 14 * TILE, feet: (A.F5 - 6) * TILE }, { x: 9.5 * TILE, feet: (A.F5 - 6) * TILE }, { x: 9.5 * TILE, land: true }], 14);
      const on = await read(() => ({ y: sluice.game.player.y + 14, ice: sluice.game.byId.slab.out }));
      check('the player lands on the ice', land.ok && on.y <= (A.F5 - 2) * TILE + 1 && on.ice === 0, `the feet at ${Math.round(on.y)}, the ice's top at ${(A.F5 - 2) * TILE}`);
      const burn = await steer.holdUntil({ down: true }, 'g.byId.slab.out >= 0.999 || g.player.y + 14 > ' + (A.F5 - 1) * TILE, 40);
      await shot('5-melted');
      const ice = await read(() => ({ out: sluice.game.byId.slab.out, plate: sluice.game.byId.plate5.out, feet: sluice.game.player.y + 14 }));
      check('the down burn melts the ice and drops the player onto the plate', burn.met && ice.out >= 0.8, `${f1(burn.t)}s; ${JSON.stringify(ice)}`);
      // Off the plate: it comes up, the board falls, the stream goes along the shelf to the wheel.
      await walkTo(16 * TILE, 8);
      const t1 = await read(() => sluice.game.time);
      const up = await waitFor(() => sluice.game.byId.plate5.out === 0 && sluice.game.byId.board5.open < 0.2, 10);
      check('off the plate it comes up and the board falls shut', up, `${f1((await read(() => sluice.game.time)) - t1)}s`);
      check('the gem by the plate is taken', await take(14, 12));
      const wound = await waitFor(() => sluice.game.byId.wheel5.out >= 1, 120);
      check('the stream runs along the shelf and winds the wheel', wound, `${f1((await read(() => sluice.game.time)) - t1)}s after the plate came up`);
      const opened = await waitFor(() => sluice.game.byId.door5.open >= 0.9, 10);
      check('and the wheel winds the trapdoor open', opened);
      await walkTo(50.5 * TILE, 30);
      const to = await walkTo(56.5 * TILE, 12);
      const fell = await fly([{ x: (A.door5.x + 1) * TILE, feet: (A.foot.y0 - 2) * TILE, drop: true }, { x: (A.door5.x + 1) * TILE, land: true }], 14);
      check('the trapdoor drops the player to the foot of the level', to.met && fell.ok && fell.feet > (A.foot.y1 - 1) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
    },
  },
  {
    stage: 'the fifth door open',
    async run({ read, check, shot, f1, fly, take, walkTo }) {
      await shot('6-foot');
      check('the gem in the foot is taken', await take(15, 12));
      await fly(perch(49 * TILE, 172 * TILE + 14), 8);
      const win = await walkTo((A.foot.exit + 1.5) * TILE, 30);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the exit is walked to', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      check('every sprout is in flower', end.blooms.got === end.blooms.total, `${end.blooms.got} of ${end.blooms.total}`);
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('7-exit');
    },
  },
];
