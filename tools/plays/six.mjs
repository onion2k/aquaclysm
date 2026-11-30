// Level six, Spillway, played through by tools/play.mjs on the real liquid: each of its beats flown with
// the plays' pilot (tools/plays/pilot.js), the blocks set by a press from a hover in the gap they are
// meant for, and the water seen to do what each beat says it does.
//
//   1. the valve in the first chamber is walked into and the stream falls through the gap in the roof
//      and is lost: the bucket stays dry. One block set in the gap from a hover in it turns the stream
//      along the tunnel into the bucket, which fills and lifts the gate; the gate is walked through
//   2. down the chute to the second chamber, where a stair of two gaps runs the stream to a wheel under its end:
//      the lower gap is plugged first, while it is dry (a stream falling through a gap drags the player down, so a
//      gap under one cannot be hovered into), and with the upper still open the stream falls through it and the
//      wheel is not wound; a block in the upper gap as well winds it, and it winds the door, which is walked through
//   3. down the chute to the third chamber, with every block out and set above: a press with none in
//      hand brings the oldest to where the player hovers, and three such presses plug the three gaps
//      of the stair, the lowest first; with the lower two plugged the bucket at its end is not filled, with
//      the three it is, and its gate is walked through
//   4. down the chute to the fourth chamber, where the stream falls the length of a column four tiles
//      wide through a gap at its foot: a block in the gap fills the column, the player floats up in
//      it to the doorway at its top and walks out along the corridor, the player having risen out of the
//      block's square and stood on the ledge beside it, since a touch takes the block back
//
// and off the main line, the golden gem at the top of the column; then down the chute at the corridor's
// end to the foot of the level and the exit. Every place a block is set is one the level's `plan` says
// but the column's foot, which the rules' flood cannot see filled (the level's file says why). The real
// controls are held by the pilot every step of the game, so at any speed alike. Between beats the
// player is not moved. What is timed is timed by the game's clock.
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE, buildLevel } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';

export function setup({ read, parts, byId }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const gems = parts.filter((p) => p.kind === 'gem');
  const gem = (n) => gems[n - 1];
  const blocks = byId.blocks;
  // The places the level's plan says, and the one it leaves out (the foot of the column, `gap4` in the level's AT).
  const planned = new Set(blocks.plan.flat().map(([x, y]) => `${x},${y}`));
  const column = byId.column;
  const foot = `${column.x + column.w - 2},${column.y + column.h}`;
  const state = () =>
    read(() => {
      const g = sluice.game;
      const b = g.byId.blocks;
      return { set: b.set.map((s) => `${s.tx},${s.ty}`), left: b.count - b.set.length, taken: sluice.log.filter((e) => e.type === 'blockTaken').length, no: sluice.log.filter((e) => e.type === 'blockNo').length };
    });
  // A flight to a place, through points; one that is flown to and arrived.
  const fly = async (points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await read(() => { const p = sluice.game.player; return { fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround, held: sluice.held }; }))}`);
    return r;
  };
  // The controls that hold the middle of the feet at (x, feet): the pilot's hover.
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy && g.player.fuel > 0 };`;
  // A block set in the gap whose top-left tile is (tx, ty): the player brought by `via` to a place to stand on (with the tank full), up into it, held there with the middle of
  // the body at the middle of the gap, and the placing control pressed on the first step it is there and still. Gives back what
  // the press made of it: the list set and the count in hand, before and after.
  const setBlock = async (tx, ty, via = []) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    const feet = mid + T.playerH / 2;
    const before = await state();
    if (via.length) await fly(via);
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = await steer.press('place', near, 8, hover(x, feet));
    const after = await state();
    const at = await read(() => ({ x: sluice.game.player.x + 5, y: sluice.game.player.y + 7, vy: sluice.game.player.vy, vx: sluice.game.player.vx }));
    if (!press.met) console.log(`  the press was not made: the player at ${JSON.stringify(at)}, the gap's middle at ${x}, ${mid}`);
    return { press, before, after, here: `${tx},${ty}`, ok: after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`) };
  };
  // Down out of the gap, off the block, and the controls let go.
  const leave = (x, feet) => fly([{ x, feet }]);
  const wait = (until, most) => steer.wait(until, most);
  const walkTo = (x, most = 10) => steer.walkTo(x, most);
  const sensor = (id) => read((id) => Math.round(sluice.sensors[sluice.game.byId[id].slot * 4]), id);
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  // The gem at (x, y) flown to, and whether it was taken.
  const take = async (n, limit = 8, via = []) => {
    const g = gem(n);
    const r = await fly([...via, { x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  return { steer, f1, gem, blocks, planned, foot, state, fly, hover, setBlock, leave, wait, walkTo, sensor, val, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

// Every block set is where the level means one to be (or at the column's foot).
const wherePlanned = (check, name, r, planned, foot) => check(name, r.ok && (planned.has(r.here) || r.here === foot), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for the tank, each vessel and the shafts and tunnels the stream is carried through, then the rooms as bands of rows, each pipe's spout at the head of the next.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('six');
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
  rmAround('tank'),
  { name: 'column', x: 52, y: 128, w: 4, h: 24 },
  rmAround('bucket1'),
  rmAround('bucket3'),
  { name: 'wheel2', x: 27, y: 65, w: 8, h: 10 },
  { name: 'gap and tunnel 1', x: 8, y: 20, w: 24, h: 10 },
  { name: 'stair 2', x: 42, y: 46, w: 16, h: 12 },
  { name: 'head of room 3', x: 3, y: 80, w: 8, h: 12 },
  ...rmBands([
    ['terrace', 0, 19],
    ['roof 1', 20, 29],
    ['chamber 1', 30, 45],
    ['room 2', 46, 79],
    ['room 3', 80, 121],
    ['column room', 122, 153],
    ['corridor', 154, 165],
    ['foot', 166, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitGame, waitFor, check, shot, byId, f1, steer, gem, fly, planned, foot, setBlock, leave, walkTo, val, take, sensor }) {
      // Beat 1. On the terrace in the sun: the tank is shut, the bucket in the chamber below dry, the gate shut.
      const before = await read(() => ({ open: sluice.game.byId.tank.open, gate: sluice.game.byId.gate1.open, b: sluice.game.byId.bucket1.fill, valve: sluice.game.byId.valve1.open }));
      check('the tank is shut, the bucket dry, the gate shut', !before.open && before.gate === 0 && before.b === 0 && !before.valve);
      check('the gem by the start is flown to', await take(1, 6));
      check('and the one over the hole in the terrace', await take(2, 6));
      // Down the hole, which is the way in, to the floor of the first chamber.
      const fell = await fly([{ x: 34.5 * TILE, feet: 44 * TILE, drop: true }, { x: 34.5 * TILE, land: true }], 10);
      check('the hole in the terrace drops the player into the first chamber', fell.ok && fell.feet > 40 * TILE, `${fell.why} at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('1-chamber');
      // The ledge on the left wall, landed on from over it, where the gem over it is taken and the valve stands beside the gap.
      await fly([{ x: 164, land: true }, { x: 164, feet: 262 }, { x: 118, land: true }], 12);
      check('the gem over the ledge is taken', await read(() => sluice.game.byId.gem3.taken));
      const valve = await walkTo(137, 8);
      const opened = await read(() => sluice.game.byId.valve1.open);
      check('the valve beside the gap is walked into and opens', opened, `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const poured = await waitFor(() => sluice.game.byId.pipe1.running, 12);
      check('and the tank pours: the stream falls through the gap in the roof and the pipe takes it from the floor', poured);
      await waitGame(7);
      const lost = await val('bucket1', 'fill');
      const gate0 = await val('gate1', 'open');
      check('with no block in the gap the stream is lost through it: the bucket is dry and the gate shut', lost < 0.1 && gate0 === 0, `the bucket read ${lost.toFixed(2)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('1-lost');
      // The block: under the gap, up into it, set there, and out of it downwards.
      const r = await setBlock(8, 28);
      wherePlanned(check, 'a block is set in the gap from a hover in it', r, planned, foot);
      check('and it is the first of three, two left in hand', r.after.left === 2, `${r.after.left} left`);
      await fly([{ x: 9 * TILE, feet: 44 * TILE, drop: true }, { x: 9 * TILE, land: true }], 10);
      await waitGame(2);
      await shot('1-set');
      const full = await waitFor(() => sluice.game.byId.bucket1.full, 25);
      const t1 = await read(() => sluice.game.time);
      check('the stream stands on the block and runs along the tunnel into the bucket, which fills', full, `${f1(t1 - t0)}s after the valve`);
      const gate = await waitFor(() => sluice.game.byId.gate1.open >= 1, 12);
      check('and its gate opens', gate);
      check('the pipe is still passing the stream on down the level', (await val('pipe1')) > 0.02, `${(await val('pipe1')).toFixed(2)}`);
      await shot('1-gate');
      // Through the gate to the alcove beyond it, and the gem in it.
      const through = await walkTo(48 * TILE, 14);
      check('the gate is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(52 * TILE, 6);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem4.taken));
    },
  },
  {
    stage: 'the first gate open',
    async run({ read, waitGame, waitFor, check, shot, byId, f1, fly, planned, foot, setBlock, walkTo, val, state }) {
      // Beat 2. From the alcove down the chute, which is the way on, to the floor of the second chamber.
      const fell = await fly([{ x: 472, feet: 600, drop: true }, { x: 472, land: true }], 12);
      check('the chute at the end of the alcove drops the player into the second chamber', fell.ok && fell.feet > 60 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('2-chamber');
      // The ledge over the floor, landed on from over it, and the gem over it.
      await fly([{ x: 440, feet: 540 }, { x: 395, land: true }], 12);
      check('the gem over the ledge is taken', await read(() => sluice.game.byId.gem5.taken));
      const left0 = (await state()).left;
      // The second gap first, while no water comes to it (the stream falls through the first, which is open): a stream falling
      // through a gap drags the player down with it, and the water is out of a pocket's gap while the one above it is plugged.
      const a1 = await setBlock(42, 64, [{ x: 320, land: true }]);
      wherePlanned(check, 'a block is set in the second gap of the stair, which is dry', a1, planned, foot);
      check('and it is the second of the three, one left in hand', a1.after.left === left0 - 1 && a1.after.left === 1, `${a1.after.left} left`);
      await waitGame(30);
      check('with the second gap plugged and the first open the stream falls through the first: for thirty seconds the wheel reads nothing and the door is shut', (await val('wheel2')) < 0.05 && (await val('door2', 'open')) === 0, `the wheel at ${(await val('wheel2')).toFixed(2)}`);
      await shot('2-second');
      // The first gap, in the stream, from the ledge over the floor.
      await fly([{ x: 344, feet: 550 }, { x: 395, feet: 548 }, { x: 395, land: true }], 14);
      const a0 = await setBlock(54, 56);
      wherePlanned(check, 'a block is set in the first gap of the stair, in the stream', a0, planned, foot);
      check('and it is the last in hand', a0.after.left === 0, `${a0.after.left} left`);
      const t0 = await read(() => sluice.game.time);
      const wound = await waitFor(() => sluice.game.byId.wheel2.out >= 1, 30);
      const t1 = await read(() => sluice.game.time);
      check('with both gaps plugged the stream runs the length of the stair and falls through the wheel, which is wound within twenty seconds', wound && t1 - t0 < 20, `${f1(t1 - t0)}s after the last block`);
      const door = await waitFor(() => sluice.game.byId.door2.open >= 1, 12);
      check('and the wheel winds the door open', door);
      await shot('2-door');
      // Down to the floor, along it to the door, through it, and the gem in the alcove.
      await fly([{ x: 344, feet: 600, drop: true }, { x: 344, land: true }], 10);
      const through = await walkTo(100, 14);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(80, 4);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem6.taken));
    },
  },
  {
    stage: 'the second door open',
    async run({ read, waitGame, waitFor, check, shot, f1, fly, planned, foot, setBlock, walkTo, val, state }) {
      // Beat 3. From the alcove down the chute into the third chamber, with every block out and set above.
      const before = await state();
      check('every block is set above: none in hand', before.left === 0 && before.set.length === 3, `${before.set.join(' ')}`);
      const fell = await fly([{ x: 40, feet: 700, drop: true }, { x: 40, land: true }], 14);
      check('the chute drops the player into the third chamber', fell.ok && fell.feet > 118 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('3-chamber');
      // The last gap of the stair first, while it is dry: from the ledge under the foot of the stair. With none in hand the press brings
      // the oldest block, from the first chamber, to where the player hovers.
      const a2 = await setBlock(32, 106, [{ x: 262, land: true }, { x: 262, feet: 905 }, { x: 290, land: true }]);
      wherePlanned(check, 'a press with none in hand sets the oldest block in the last gap of the stair', a2, planned, foot);
      check('the oldest block, from the first chamber, is the one that came', !a2.after.set.includes('8,28') && a2.before.set.includes('8,28') && a2.after.left === 0, `${a2.before.set.join(' ')} then ${a2.after.set.join(' ')}`);
      // The middle gap, from the ledge under it, where the gem over the ledge is taken.
      await fly([{ x: 264, feet: 884, drop: true }, { x: 160, land: true }, { x: 160, feet: 880 }, { x: 190, land: true }], 16);
      check('the gem over the second ledge is taken', await read(() => sluice.game.byId.gem7.taken));
      const a1 = await setBlock(20, 98);
      wherePlanned(check, 'a press with none in hand sets the next oldest in the middle gap', a1, planned, foot);
      await waitGame(30);
      check('with the lower two plugged and the first gap open the stream falls through it: for thirty seconds the bucket at the end reads nothing and the gate is shut', (await val('bucket3', 'fill')) < 0.05 && (await val('gate3', 'open')) === 0, `the bucket read ${(await val('bucket3', 'fill')).toFixed(2)}`);
      // The first gap, in the stream, from the ledge over the chute: and the gem over that ledge.
      await fly([{ x: 168, feet: 880, drop: true }, { x: 152, land: true }, { x: 152, feet: 880 }, { x: 120, land: true }, { x: 88, feet: 795 }, { x: 120, land: true }], 30);
      check('the gem over the first ledge is taken', await read(() => sluice.game.byId.gem8.taken));
      const t0 = await read(() => sluice.game.time);
      const a0 = await setBlock(8, 90);
      wherePlanned(check, 'a press with none in hand sets the third in the first gap, in the stream', a0, planned, foot);
      check('the three are set in the stair and none is left in hand', a0.after.left === 0 && ['8,90', '20,98', '32,106'].every((k) => a0.after.set.includes(k)), `${a0.after.set.join(' ')}`);
      const full = await waitFor(() => sluice.game.byId.bucket3.full, 40);
      const t1 = await read(() => sluice.game.time);
      check('with the three plugged the stream runs the length of the stair into the bucket, which fills within twenty seconds', full && t1 - t0 < 20, `${f1(t1 - t0)}s after the last block`);
      const gate = await waitFor(() => sluice.game.byId.gate3.open >= 1, 12);
      check('and its gate opens', gate);
      await shot('3-gate');
      // Down to the floor and along it, under the bucket, to the gate and through it.
      await fly([{ x: 72, feet: 800, drop: true }, { x: 72, land: true }], 12);
      const through = await walkTo(55.5 * TILE, 30);
      check('the gate is walked through', through.met, `${f1(through.t)}s`);
    },
  },
  {
    stage: 'the third gate open',
    async run({ read, waitGame, waitFor, check, shot, byId, f1, fly, planned, foot, setBlock, walkTo, val, state, steer }) {
      // Beat 4. In the alcove past the third gate, where the gem is taken, and down the chute to the fourth chamber.
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem9.taken));
      const fell = await fly([{ x: 472, feet: 1100, drop: true }, { x: 472, land: true }], 14);
      check('the chute drops the player into the fourth chamber', fell.ok && fell.feet > 158 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('4-chamber');
      await walkTo(320, 8);
      check('the gem in the chamber is taken', await read(() => sluice.game.byId.gem10.taken));
      // The gap at the foot of the column, under which the stream falls the length of the column and is lost: with none in hand,
      // the oldest block comes, from the stair.
      await walkTo(440, 8);
      const before = await state();
      const o = await setBlock(54, 152);
      wherePlanned(check, 'a block is set in the gap at the foot of the column, in the stream', o, planned, foot);
      check('and it is the oldest of the three, the first of the stair, that came', before.set[0] === '32,106' && !o.after.set.includes('32,106') && o.after.left === 0, `${before.set.join(' ')} then ${o.after.set.join(' ')}`);
      // Up out of the block's square, which arms it (from then a touch takes it back), across to over the ledge of the column's floor at that
      // height, and only then down onto it; then into the column's wall, and held there while the column fills. The play used to come down as it
      // crossed, and landed on the ledge's edge with most of its body still over the block and its feet exactly level with the block's top: nought
      // pixels between them, in every one of six starts measured. Nothing but that exactness kept the block, and about one run in five at real
      // speed lost it, a fifth of a second after the landing, as the first water reached the player and lifted them. Crossing at height, the feet
      // are never nearer the block's top than ten pixels while the body is over it (eight starts measured).
      await steer.fly([{ x: 440, feet: 1200 }, { x: 421, feet: 1200, tol: 2 }, { x: 421, land: true }], 5);
      // Walked into the wall, so that where they stand does not hang on where a flight happened to set them down.
      await steer.drive(`return { left: g.player.x > ${52 * TILE + 0.5} };`, `g.player.x <= ${52 * TILE + 1.5}`, 2);
      // The ledge is two tiles and the body ten pixels: against the wall there are six pixels between the body and the block, and two or more
      // are asked for (the water is already rising, and they may be afloat).
      const stood = await read(() => sluice.game.player.x);
      check('and the player is over the ledge clear of the block, by two pixels or more', stood + T.playerW <= 54 * TILE - 2, `their right side at ${f1(stood + T.playerW)}, the block's left at ${54 * TILE}`);
      const t0 = await read(() => sluice.game.time);
      // Held against the wall for as long as the column fills, so that afloat beside the falling stream the body is not left to drift over the block.
      const full = (await steer.drive(`return { left: g.player.x > ${52 * TILE + 0.5} };`, 'g.byId.column.out >= 0.9', 30)).met;
      const t1 = await read(() => sluice.game.time);
      const blocksNow = await state();
      const lastBlock = await read(() => sluice.log.filter((e) => e.type.startsWith('block')).slice(-1).map((e) => `${e.type} at ${e.x}, ${e.y}`)[0]);
      check('the column fills with the stream standing on the block', full, `${f1(t1 - t0)}s after the block, ${(await val('column')).toFixed(2)} full; set ${blocksNow.set.join(' ')}; the last said of a block: ${lastBlock}`);
      await shot('4-full');
    },
  },
  {
    stage: 'the column full',
    async run({ read, waitGame, check, shot, f1, fly, walkTo, steer }) {
      // Beat 5. On the ledge at the foot of the column, which is full: afloat in it up to the doorway at its top.
      const up = 'const cx = g.player.x + 5; const want = Math.max(-60, Math.min(60, (430 - cx) * 5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.wet < 0.4 && g.player.fuel > 0 };';
      const rose = await steer.drive(up, `g.player.y + 14 <= ${128 * TILE + 10}`, 25, null);
      check('afloat in the column the player is lifted by the water to the doorway at its top', rose.met, `${f1(rose.t)}s, feet at ${Math.round(rose.feet)}`);
      await shot('5-afloat');
      // Out of the doorway on the left and on along the corridor.
      const out = await fly([{ x: 408, feet: 1020 }, { x: 350, land: true }], 14);
      check('through the doorway and out along the corridor, over the grate that takes the overflow', out.ok, `at ${Math.round(out.x)}, ${Math.round(out.feet)}`);
      await walkTo(236, 10);
      check('the gem in the corridor is taken', await read(() => sluice.game.byId.gem11.taken));
      await walkTo(352, 10);
    },
  },
  {
    stage: 'the top of the column',
    async run({ read, check, shot, f1, fly, walkTo }) {
      // Beat 6, off the main line, and the way on, which has no stage of its own. From the corridor along it to the doorway and up the top
      // of the column, to the golden gem; back along the corridor to the chute at its end and down it to the foot of the level, and the exit.
      const to = await fly([{ x: 408, feet: 1022 }, { x: 428, feet: 1019, tol: 5, pass: true }], 12);
      check('the golden gem at the top of the column is flown to', await read(() => sluice.game.byId.gem13.taken), `${to.why} at ${Math.round(to.x)}, ${Math.round(to.feet)}`);
      await shot('6-gold');
      const back = await fly([{ x: 408, feet: 1020 }, { x: 350, land: true }], 14);
      check('and back along the corridor', back.ok, `at ${Math.round(back.x)}, ${Math.round(back.feet)}`);
      const fell = await fly([{ x: 56, feet: 1250, drop: true }, { x: 56, land: true }], 14);
      check("the chute at the corridor's end drops the player to the foot of the level", fell.ok && fell.feet > 174 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('7-foot');
      const win = await walkTo(412, 14);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the exit is walked to', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('7-exit');
    },
  },
];
