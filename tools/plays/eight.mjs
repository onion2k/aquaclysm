// Level eight, Counterweight, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, each flown with the plays'
// pilot (tools/plays/pilot.js), and the water seen to do what each room teaches.
//
//   1. met alone: the valve is walked into, the stream falls into the right pan of the first scales, which sinks, and the door rises with it
//      until a player can pass; the door stands half shut while the pans are level
//   2. asked for: the stream falls through the gap into the left pan, which leaks, and the door stays shut for thirty seconds (the block short);
//      a block set in the gap from a hover in it carries the stream to the right pan, the left empties, the door opens; the block taken back, the
//      door shuts; set again, it opens, and is walked through
//   3. two colours: the valve is walked into, the yellow falls in the left pan and the water in the right, the pans are level and the door half
//      shut for thirty seconds (the block short); a block in the gap sends the yellow into the right pan, which turns green, and the door opens
//   4. ridden: a block in the gap in the hall sends the stream by a pipe to the far pan, and for thirty seconds before it the far pan is not
//      fed; the pan sinks and the near pan carries the player up to the top, the doorway in the west is stepped into, and the false wall's nook
//      in the east is entered: the golden gem; then down the chute to the foot and the exit
//
// The real controls are held for every walk, flight and press by the pilot every step of the game, so at any speed alike. What is timed is
// timed by the game's clock. EIGHT_HOLD=180 holds each "one short" for that many seconds of the game, for the starts the plan asks for.
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE, buildLevel } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT, topOf } from '../../src/levels/eight.js';

const HOLD = Number(process.env.EIGHT_HOLD) || 30;
// EIGHT_ONLY=1 ends a run at the check that holds a room one short, for the many starts the plan asks for (begun alone with --from).
const ONLY = !!process.env.EIGHT_ONLY;
const held = () => ONLY && process.exit(0);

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
  const fly = async (points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`  a flight ended: ${r.why} at point ${r.i} (${JSON.stringify(points[r.i])}), the player at ${Math.round(r.x)}, ${Math.round(r.feet)} after ${f1(r.t)}s; ${JSON.stringify(await where())}`);
    return r;
  };
  const where = () => read(() => { const p = sluice.game.player; return { x: Math.round(p.x + 5), feet: Math.round(p.y + 14), fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround }; });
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
  // What a part's sensor reads: how many particles, and how many of them are yellow and how many green (the rest are water).
  const liquid = (id, j = 0) =>
    read(
      async ([id, j]) => {
        const { TINT } = await import('/src/game.js');
        const k = sluice.game.byId[id].slot + j;
        return { n: Math.round(sluice.sensors[k * 4]), yellow: Math.round(sluice.sensors[TINT + k * 2]), green: Math.round(sluice.sensors[TINT + k * 2 + 1]) };
      },
      [id, j],
    );
  const take = async (n, limit = 8, via = []) => {
    const g = gem(n);
    const r = await fly([...via, { x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    const taken = await read((id) => sluice.game.byId[id].taken, g.id);
    if (!taken) console.log(`  the gem ${g.id} was not taken: ${JSON.stringify(r)}`);
    return taken;
  };
  return { steer, f1, gem, blocks, planned, state, fly, where, hover, setBlock, touchBlock, walkTo, val, liquid, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const wherePlanned = (check, name, r, planned) => check(name, r.ok && planned.has(r.here), `set ${r.here}; in hand ${r.after.left}; the list ${r.after.set.join(' ')}; the press ${JSON.stringify({ met: r.press.met, t: r.press.t })}`);
const R = AT.R;
const top = topOf();
const F = R + AT.scales4.travel + 11;

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for the tank and the two tanks of dyes, each pair of scales as the two pans' whole swing, the chute and the nook, then the rooms, each with the slab under it.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('eight');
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
  rmAround('tank'),
  rmAround('tankY'),
  rmAround('tankW'),
  ...['scales1', 'scales2', 'scales3', 'scales4'].flatMap(rmPans),
  { name: 'chute', x: 4, y: 103, w: 4, h: 64 },
  { name: 'secret', x: 15, y: 106, w: 13, h: 6 },
  ...rmBands([
    ['terrace', 0, 19],
    ['room 1', 20, 40],
    ['floor 1', 41, 50],
    ['room 2', 51, 67],
    ['floor 2', 68, 71],
    ['room 3', 72, 97],
    ['floor 3', 98, 101],
    ['hall', 102, 132],
    ['foot', 133, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, byId }) {
      // Room 1. On the terrace in the sun: the tank is shut and the pans level, which leaves the door half shut.
      const before = await read(() => ({ open: sluice.game.byId.tank.open, door: sluice.game.byId.door1.open, tilt: sluice.game.byId.scales1.tilt }));
      check('the tank is shut, the pans are level and the door stands half shut', !before.open && before.tilt === 0.5 && before.door > 0.4 && before.door < 0.6, `tilt ${before.tilt}, door ${before.door}`);
      check('the gem by the start is flown to', await take(1, 6));
      check('and the one over the tank', await take(2, 8));
      const fell = await fly([{ x: 16.5 * TILE, feet: 36 * TILE, drop: true }, { x: 16.5 * TILE, land: true }], 10);
      check('the hole in the terrace drops the player into the first chamber', fell.ok && fell.feet > 36 * TILE, `${fell.why} at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('1-chamber');
      check('the gem in the air by the valve is taken', await take(3, 10));
      await fly([{ x: 24 * TILE, land: true }], 8);
      const level = await read(() => sluice.game.byId.door1.open);
      check('with the tank shut the pans are still level and the door still half shut, so a player cannot pass it', level > 0.4 && level < 0.6, `${level.toFixed(2)}`);
      const valve = await walkTo(byId.valve1.x + 8, 8);
      check('the valve is walked into and opens', await val('valve1', 'open'), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const sank = await waitFor(() => sluice.game.byId.scales1.dy < -20, 20);
      check('and the stream falls into the right pan, which sinks', sank, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve`);
      const open = await waitFor(() => sluice.game.byId.door1.open >= 0.9, 20);
      const t1 = await read(() => sluice.game.time);
      check('and the door rises as it sinks, until a player can pass', open, `${f1(t1 - t0)}s after the valve, the door ${(await val('door1', 'open')).toFixed(2)}`);
      await shot('1-door');
      // Along the floor under the sunk pan (a player's height and more is left under it), and through the door to the alcove.
      await walkTo(51 * TILE, 14);
      const through = await walkTo(57.5 * TILE, 12);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(58 * TILE, 4);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem4.taken));
    },
  },
  {
    stage: 'the first door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, setBlock, touchBlock, planned, state, byId }) {
      // Room 2. Down the chute at the end of the alcove to the floor of the second chamber.
      const fell = await fly([{ x: 58.5 * TILE, feet: 50 * TILE, drop: true }, { x: 58.5 * TILE, land: true }], 12);
      check('the chute drops the player into the second chamber', fell.ok && fell.feet > 60 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('2-chamber');
      check('the gem on the floor is flown to', await take(5, 8));
      await fly([{ x: 40 * TILE, land: true }], 8);
      // The stream is falling through the gap into the left pan, which leaks and stays full: the door is shut.
      const full = await waitFor(() => sluice.game.byId.scales2.tilt < 0.4, 45);
      check('the stream falls through the gap into the left pan, which fills', full, `${(await val('scales2', 'weight')).map(Math.round)}`);
      const door0 = await val('door2', 'open');
      check('and the door is shut', door0 < 0.5, `${door0.toFixed(2)}`);
      await shot('2-left');
      // The block short: thirty seconds with nothing set, and the door stays shut.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const door1 = await val('door2', 'open');
      check(`with no block set the door is shut for ${HOLD} seconds`, door1 < 0.6, `the door ${door1.toFixed(2)} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // The block, set in the gap from the left pan's west wall (its top is where the pan stands now): the player walks under the pan to the west
      // of it, and up onto the wall. Once the pan has risen to the slab the block is behind it, so it is not taken back in this room.
      await walkTo(17 * TILE, 14);
      const a = await setBlock(22, 49, [{ x: 17 * TILE, feet: 55 * TILE }, { x: 20.5 * TILE, feet: 55 * TILE }, { x: 20.5 * TILE, land: true }]);
      wherePlanned(check, 'a block is set in the gap, in the stream', a, planned);
      await fly([{ x: 17 * TILE, land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const opened = await waitFor(() => sluice.game.byId.door2.open >= 0.9, 45);
      const t2 = await read(() => sluice.game.time);
      const w = await val('scales2', 'weight');
      check('the stream is carried to the right pan, the left one leaks and lightens, and the door opens', opened, `${f1(t2 - t1)}s after the block; the pans hold ${w.map(Math.round)}`);
      await shot('2-open');
      await waitGame(10);
      const stays = await val('door2', 'open');
      check('and it stays open while the stream goes on', stays >= 0.9, `${stays.toFixed(2)}`);
      // West along the floor to the door, through it, and the gem in the alcove.
      const through = await walkTo(8 * TILE, 20);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(6 * TILE, 4);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem6.taken));
    },
  },
  {
    stage: 'the second door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, liquid, setBlock, planned, state, byId }) {
      // Room 3. Down the chute from the alcove to the chamber under it.
      const before = await read(() => ({ y: sluice.game.byId.tankY.open, w: sluice.game.byId.tankW.open, door: sluice.game.byId.door3.open }));
      check('the third room: both tanks shut and the door half shut', !before.y && !before.w && before.door > 0.4 && before.door < 0.6);
      const fell = await fly([{ x: 6 * TILE, feet: 80 * TILE, drop: true }, { x: 6 * TILE, feet: 90 * TILE, tol: 6, pass: true }, { x: 6 * TILE, land: true }], 14);
      check('the chute drops the player into the third chamber', fell.ok && fell.feet > 95 * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('3-chamber');
      check('the gem in the strip the chute lands in is taken', await take(7, 8, []));
      await fly([{ x: 8 * TILE, land: true }], 8);
      check('the gem on the chamber floor is flown to', await take(8, 12));
      const valve = await walkTo(byId.valve3.x + 8, 12);
      check('the valve is walked into, and both tanks open', valve.met && (await val('valve3', 'open')) && (await val('tankY', 'open')) && (await val('tankW', 'open')), `${f1(valve.t)}s`);
      await waitGame(14);
      const left = await liquid('scales3', 0);
      const right = await liquid('scales3', 1);
      const door = await val('door3', 'open');
      check('the yellow fills the left pan and the water the right: the pans are level and the door is half shut', left.yellow > 200 && left.green < 80 && right.green < 40 && door > 0.4 && door < 0.7, `left ${left.n} (${left.yellow} yellow, ${left.green} green), right ${right.n} (${right.green} green), door ${door.toFixed(2)}`);
      await shot('3-level');
      // The block short: held thirty seconds, and the door stays shut and the left pan yellow.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const door2 = await val('door3', 'open');
      const r2 = await liquid('scales3', 1);
      const l2 = await liquid('scales3', 0);
      // The right pan keeps what it is given, and a trickle of yellow comes over the tunnel's weirs after about a hundred seconds: it is asked to be pure for the
      // short hold only. The door and the yellow's pan are asked at any length.
      check(`with no block set the door is shut for ${HOLD} seconds, and the left pan keeps its yellow${HOLD > 60 ? '' : ' and the right pan has none of it'}`, door2 < 0.7 && l2.yellow > 150 && l2.green < 40 && (HOLD > 60 || r2.green < 40), `the door ${door2.toFixed(2)}; left ${l2.n} (${l2.yellow} yellow, ${l2.green} green), right ${r2.n} (${r2.green} green) after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // The block, from the left pan's west wall, in the gap over it: along the floor under the pans to the strip at the west, and up onto the wall.
      await walkTo(11 * TILE, 30);
      const a = await setBlock(16, 83, [{ x: 11 * TILE, feet: 87 * TILE }, { x: 14.5 * TILE, feet: 87 * TILE }, { x: 14.5 * TILE, land: true }]);
      wherePlanned(check, 'a block is set in the gap over the left pan', a, planned);
      await fly([{ x: 11 * TILE, feet: 87 * TILE }, { x: 11 * TILE, land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const opened = await waitFor(() => sluice.game.byId.door3.open >= 0.9, 45);
      await waitFor(async () => { const { TINT } = await import('/src/game.js'); const s = sluice.game.byId.scales3; return sluice.sensors[TINT + (s.slot + 1) * 2 + 1] > 150; }, 20);
      const t2 = await read(() => sluice.game.time);
      const rg = await liquid('scales3', 1);
      check('the yellow is carried into the right pan, which turns green, and the door opens', opened && rg.green > 150, `${f1(t2 - t1)}s after the block; the right pan ${rg.n} (${rg.yellow} yellow, ${rg.green} green)`);
      await shot('3-open');
      // To the east under the right pan, through the door, and the gem in the alcove.
      const through = await walkTo(50 * TILE, 25);
      check('the door is walked through', through.met, `${f1(through.t)}s`);
      await walkTo(50.5 * TILE, 4);
      check('the gem in the alcove is taken', await read(() => sluice.game.byId.gem9.taken));
    },
  },
  {
    stage: 'the third door open',
    async run({ read, waitFor, waitGame, check, shot, f1, fly, take, walkTo, val, setBlock, touchBlock, planned, state, where, steer }) {
      // Room 4, the hall. Down the chute from the alcove to the shelf, and the gems on it.
      const fell = await fly([{ x: 50.5 * TILE, feet: 104 * TILE, drop: true }, { x: 50.5 * TILE, land: true }], 14);
      check('the chute drops the player into the hall', fell.ok && fell.feet > (R - 2) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('4-hall');
      const level = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, dy: sluice.game.byId.scales4.dy }));
      check('the pans hang level', Math.abs(level.tilt - 0.5) < 0.02 && level.dy === 0, `tilt ${level.tilt}, dy ${level.dy}`);
      check('the gem on the shelf is taken', await take(11, 10, []));
      await fly([{ x: 30 * TILE, land: true }], 8);
      check('and the one over it', await take(10, 12));
      await fly([{ x: 30 * TILE, land: true }], 8);
      // The far pan is not fed: for thirty seconds with the block short nothing sinks.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const s0 = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, dy: sluice.game.byId.scales4.dy, w: sluice.game.byId.scales4.weight.map(Math.round) }));
      check(`with no block set the far pan is not fed: the pans hang level for ${HOLD} seconds`, Math.abs(s0.tilt - 0.5) < 0.1, `tilt ${s0.tilt.toFixed(2)}, the pans hold ${s0.w} after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      held();
      // The block in the gap in the hall's rock, from a hover under it. First the scales answer it: the stream is carried to the far pan, which sinks
      // and lifts the near one, and the block taken back brings the pans down again as the far pan leaks.
      const a = await setBlock(33, 117, [{ x: 30 * TILE, feet: 128 * TILE }, { x: 30 * TILE, land: true }]);
      wherePlanned(check, 'a block is set in the gap under the stream', a, planned);
      await fly([{ x: 36 * TILE, land: true }], 14);
      const t1 = await read(() => sluice.game.time);
      const sunk = await waitFor(() => sluice.game.byId.scales4.tilt === 1, 60);
      check('the stream is carried by the pipe to the far pan, which sinks, and the near pan comes to the top of its climb', sunk, `${f1((await read(() => sluice.game.time)) - t1)}s after the block; the pans hold ${(await val('scales4', 'weight')).map(Math.round)}`);
      await shot('4-sunk');
      const t = await touchBlock(33, 117, [{ x: 36 * TILE, feet: 124 * TILE }]);
      check('the block is taken back by flying into it', t.taken, `${t.after.set.join(' ') || 'none set'}`);
      await fly([{ x: 36 * TILE, land: true }], 14);
      const t2 = await read(() => sluice.game.time);
      const down = await waitFor(() => sluice.game.byId.scales4.tilt < 0.6, 90);
      check('and the far pan leaks and the pans come down towards level: the scales answer', down, `${f1((await read(() => sluice.game.time)) - t2)}s after, the pans hold ${(await val('scales4', 'weight')).map(Math.round)}`);
      await waitFor(() => Math.abs(sluice.game.byId.scales4.tilt - 0.5) < 0.02, 90);
      // Set again, and run for the near pan: the stream takes a few seconds to come to the far pan, and the player stands in the near pan and is carried
      // up as it comes.
      const b = await setBlock(33, 117, [{ x: 30 * TILE, feet: 128 * TILE }, { x: 30 * TILE, land: true }]);
      wherePlanned(check, 'the block is set again', b, planned);
      const t3 = await read(() => sluice.game.time);
      await fly([{ x: 30 * TILE, land: true }], 12);
      const at = await walkTo(11.5 * TILE, 14);
      const moved = await read(() => sluice.game.byId.scales4.dy);
      check('the player is in the near pan before the far pan is fed enough to lift it', at.met && moved > -40, `${f1((await read(() => sluice.game.time)) - t3)}s after the block, the pan ${-moved}px up; ${JSON.stringify(await where())}`);
      const ride = await steer.wait('g.byId.scales4.tilt === 1', 90);
      const s1 = await read(() => ({ tilt: sluice.game.byId.scales4.tilt, dy: sluice.game.byId.scales4.dy, w: sluice.game.byId.scales4.weight.map(Math.round) }));
      const at1 = await where();
      check('the far pan sinks and the near pan carries the player up to the top of its climb', ride.met && s1.tilt === 1 && at1.on && Math.abs(at1.feet - (top + 4) * TILE) <= 3, `${f1((await read(() => sluice.game.time)) - t3)}s after the block; the pans hold ${s1.w}; the player at ${at1.x}, ${at1.feet}, the pan's floor at ${(top + 4) * TILE}`);
      await shot('4-aloft');
    },
  },
  {
    stage: 'the pan at the top',
    async run({ read, check, shot, f1, fly, take, where }) {
      // On the near pan at the top of its ride: up out of it, over its west wall and into the doorway, where the gem is.
      const out = await fly([{ x: 10.5 * TILE, feet: top * TILE - 8 }, { x: 8.5 * TILE, feet: top * TILE - 6 }, { x: 8.5 * TILE, land: true }], 12);
      check('the player is flown up out of the pan and into the doorway at its top', out.ok && out.feet <= top * TILE + 1 && out.x < 9 * TILE, `at ${Math.round(out.x)}, ${Math.round(out.feet)}; the way on is at ${top * TILE}`);
      check('the gem over the pan at the top, and the one in the doorway, are taken', (await take(14, 8)) && (await take(15, 8)));
      await shot('5-doorway');
    },
  },
  {
    stage: 'the false wall',
    async run({ read, check, shot, f1, fly, take, walkTo, where }) {
      // Aside, and then the way on. East across the pan to the nook's way in, at the pan's top, and the golden gem in it.
      const before = await read(() => ({ found: sluice.game.byId.secret.found, taken: sluice.game.byId.gem17.taken }));
      check('the false wall is not yet found, and the golden gem not taken', !before.found && !before.taken);
      const way = await fly([{ x: 9 * TILE, feet: top * TILE - 8 }, { x: 13.5 * TILE, feet: top * TILE - 8 }, { x: 15.5 * TILE, feet: top * TILE - 2, tol: 4, pass: true }], 10);
      const found = await read(() => sluice.game.byId.secret.found);
      check('the way in is a hatch in what looks like rock, and flying into it finds the false wall', way.ok && found, `${JSON.stringify(await where())}`);
      check('the golden gem in the nook is taken', await take(17, 10));
      await shot('6-gold');
      // Out of the nook to the top of the pan's east wall, and across the pan from there to the doorway.
      await fly([{ x: 16.5 * TILE, land: true }], 10);
      await walkTo(14.5 * TILE, 6);
      const back = await fly([{ x: 9.5 * TILE, feet: top * TILE - 8, tol: 6, pass: true }, { x: 8.5 * TILE, feet: top * TILE - 6 }, { x: 8.5 * TILE, land: true }], 12);
      check('and back out and across the pan to the doorway', back.ok, `${JSON.stringify(await where())}`);
      const fell = await fly([{ x: 5.5 * TILE, feet: (F - 2) * TILE, drop: true }, { x: 5.5 * TILE, land: true }], 16);
      check('the chute drops the player to the foot of the level', fell.ok && fell.feet > (F + 8) * TILE, `at ${Math.round(fell.x)}, ${Math.round(fell.feet)}`);
      await shot('7-foot');
      check('the gem in the foot is taken', await take(16, 12));
      await fly([{ x: 30 * TILE, land: true }], 8);
      const win = await walkTo(53 * TILE, 30);
      const end = await read(() => ({ won: sluice.game.won, gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('the exit is walked to', end.won, `${f1(win.t)}s`);
      check('every gem and the golden one', end.gems.got === end.gems.total, `${end.gems.got} of ${end.gems.total}${end.left.length ? ', not ' + end.left.join(' ') : ''}`);
      console.log(`  blooms: ${JSON.stringify(end.blooms)}, in flower: ${(await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout' && p.open).map((p) => p.id))).join(' ')}`);
      await shot('8-exit');
    },
  },
];
