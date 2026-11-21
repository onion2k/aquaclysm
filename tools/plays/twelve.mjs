// Level twelve, Tidewater, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, and the water seen to
// do what each room teaches. Every flight, walk and press is the plays' pilot's (tools/plays/pilot.js): the real controls held for
// every step of the game, so at any speed alike. What is timed is timed by the game's clock.
//
//   1. met alone: the valve is walked into, the tank over the room pours onto the mouth of a pipe, the lock fills to the float's line, the
//      float shuts the pipe, and the player floats up the lock and burns out of its top onto the floor of the second room
//   2. the line: the lock's floor has a gap in it, and for thirty seconds the lock stays low with the float calling; a block is set in the
//      gap from inside it, the lock fills to its line, and it is floated up
//   3. the tide: the valve starts a tank that runs into the third lock, whose floor opens at high water and shuts at low, turning it over and
//      over; the lever at the lock's foot is thrown while it is dry, the golden gem in the nook over it is flown to from high water, and the
//      lock is ridden up on a high tide
//   4. the lever: the lock whose tank the lever opened fills to its line, and is floated up
//   5. the tide fills the last lock: with no block in the gap the lock stays low through every tide; a block is set in the gap, the lock rises
//      a step a tide, and when it is high enough it is floated up to the terrace and the exit
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { AT, F } from '../../src/levels/twelve.js';

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read });
  const f1 = (v) => v.toFixed(1);
  const part = (id, pick) => read(([id, pick]) => new Function('p', `return ${pick};`)(sluice.game.byId[id]), [id, pick]);
  const fly = async (name, points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f1(r.x)},${f1(r.feet)} after ${f1(r.t)}s (${r.why})`);
    return r;
  };
  const walk = (x, most = 10) => steer.walkTo(x, most);
  const where = () => read(() => ({ x: +(sluice.game.player.x + 5).toFixed(1), feet: +(sluice.game.player.y + 14).toFixed(1), on: sluice.game.player.onGround, fuel: +sluice.game.player.fuel.toFixed(2) }));
  const blocks = () => read(() => sluice.game.byId.blocks.set.map((s) => [s.tx, s.ty]));
  const level = (id) => read((id) => +sluice.game.byId[id].level.toFixed(2), id);
  // A block set from inside a gap, as nine's play does it: lowered slowly into the gap with the middle of the body at its middle and the jet held
  // against the fall, `place` pressed on the step the middle of the body is level with the gap's middle, then held up over it at `feet`.
  const into = async (tx, ty, feet, most = 16) => {
    const cx = (tx + 1) * TILE;
    const cy = (ty + 1) * TILE;
    const body = `const px = g.player.x + 5, feet = g.player.y + 14;
      if (!arg.set) {
        if (Math.abs(px - ${cx}) <= 3 && Math.abs(g.player.y + 7 - ${cy}) <= 3) { arg.set = true; return { place: true, jet: true }; }
        return { left: px > ${cx + 1}, right: px < ${cx - 1}, jet: g.player.vy > 25 };
      }
      return { left: px > ${cx + 2}, right: px < ${cx - 2}, jet: feet > ${feet} || g.player.vy > 20 };`;
    const r = await steer.drive(body, `arg.set && g.player.y + 14 <= ${feet + 4}`, most, { set: false });
    return { ...r, set: r.arg?.set };
  };
  // Up a lock from the floor of its room: in by its door, up the shaft to over its top, and down on the floor of the room over it at `outX`.
  const rise = async (k, outX, inside = false) => {
    const x0 = AT.lock[k];
    const cx = (x0 + 2) * TILE;
    const door = x0 < 30 ? (x0 + 4) * TILE + 6 : (x0 - 1) * TILE + 2;
    if (!inside) await walk(door, 10);
    // Up from the water by a held burn, steered over the shaft, until their feet are a body over the floor of the room above, and then across and down.
    const top = F[k + 1] * TILE - 18;
    // Floated to the top of the water with the jet off, and held there until the tank is full: a burn from the foot spends it under water.
    await steer.drive(`const px = g.player.x + 5; return { left: px > ${cx + 2}, right: px < ${cx - 2} };`, `g.player.y + 14 <= ${F[k] * TILE - 13 * TILE} && g.player.fuel >= 0.99`, 40);
    const up = await steer.drive(`const px = g.player.x + 5; return { left: px > ${cx + 2}, right: px < ${cx - 2}, jet: true };`, `g.player.y + 14 <= ${top}`, 30);
    const r = await fly(`out of lock ${k}`, [{ x: outX, feet: F[k + 1] * TILE - 14, tol: 8 }, { x: outX, land: true }], 20);
    return { ok: up.met && r.ok, up };
  };
  // The gem `id` flown to, and whether it was taken.
  const take = async (id, limit = 10, via = []) => {
    const g = byId[id];
    await fly(`to ${id}`, [...via, { x: g.x, feet: g.y + 9, tol: 5, pass: true }], limit);
    const taken = await part(id, 'p.taken');
    if (!taken) console.log(`     the gem ${id} was not taken: the player at ${JSON.stringify(await where())}, the gem at ${g.x}, ${g.y}`);
    return taken;
  };
  return { steer, f1, part, fly, walk, where, blocks, level, into, rise, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const px = (tile) => tile * TILE;

// How long a room that wants more than one thing is held with one short, in seconds of the game: thirty in a play, and a hundred and eighty
// when a beat is begun alone to be held (`TWELVE_HOLD=180`; `TWELVE_HOLD_ONLY=1` ends the play there, with the hold's result as its status).
const HOLD = Number(process.env.TWELVE_HOLD ?? 30);
const held = (ok, what) => {
  if (!process.env.TWELVE_HOLD_ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};

const onFloor = async (read, k) => {
  const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
  return { ok: there.on && Math.abs(there.y - F[k] * TILE) < 1, feet: there.y };
};

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, rise, level }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, valve: sluice.game.byId.valve1.open, calling: sluice.game.byId.float1.out }));
      check('the first room: the valve shut, the tank shut, the float calling for water', !before.tank && !before.valve && before.calling === 1);
      check('the gem over the way to the valve is flown to', await take('gem1', 8));
      await fly('down to the floor by the valve', [{ x: px(AT.valve1.x) - 6, land: true }], 8);
      const valve = await walk(byId.valve1.x + 12, 8);
      check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve1', 'p.open')) && (await part('tank1', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await shot('1-valve');
      check('the gem on the right of the room is taken', await take('gem2', 16, [{ x: px(40), land: true }]));
      const full = await waitFor(() => sluice.game.byId.float1.out === 0 && sluice.game.byId.float1.level >= 0.78, 40);
      check('the lock fills to the float\'s line and the float stops calling', full, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve, ${await level('float1')} of its box`);
      await shot('1-full');
      const r = await rise(1, px(AT.lock[1] + 7));
      check('the lock is floated up and the player stands on the floor of the second room', r.ok && (await onFloor(read, 2)).ok, `feet at ${f1((await onFloor(read, 2)).feet)}`);
      check('the gem in the shaft is taken on the way', await part('gem3', 'p.taken'));
    },
  },
  {
    stage: 'the first lock filled',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, blocks, into, take, rise, level }) {
      check('the second room: the valve shut, the float calling', !(await part('valve2', 'p.open')) && (await part('float2', 'p.out')) === 1);
      check('the gem on the left of the room is taken', await take('gem4', 10));
      await fly('down to the floor by the valve', [{ x: px(AT.valve2.x) - 6, land: true }], 12);
      const valve = await walk(byId.valve2.x + 12, 10);
      check('the valve is walked into and opens the tank', valve.met && (await part('tank2', 'p.open')));
      check('the gem on the right of the room is taken', await take('gem5', 12));
      await fly('back down to the floor', [{ x: px(AT.lock[2]) - 20, land: true }], 12);
      // With no block the lock leaks as fast as it fills, and stays low with the float calling.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const low = await level('float2');
      held(low < 0.3, `${low} of the box`);
      check(`with no block in the gap the lock stays low for ${HOLD} seconds, the float calling all the while`, low < 0.3 && (await part('float2', 'p.out')) === 1, `${low} of the box after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('2-leaking');
      // The block, from inside the gap.
      const g = byId.blocks.plan[0][0];
      await walk(px(AT.lock[2]) - 4, 10);
      const set = await into(g[0], g[1], F[2] * TILE - 2, 20);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      const tSet = await read(() => sluice.game.time);
      // Held in the air over the block, in the shaft, until the water is up to them: a body that brushes a block taken it back, and the way to the door is past it.
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${(AT.lock[2] + 2) * TILE + 2}, right: px < ${(AT.lock[2] + 2) * TILE - 2}, jet: g.player.y + 14 > ${F[2] * TILE - 36} || g.player.vy > 15 };`, `g.byId.float2.level > 0.3`, 25);
      const full = await waitFor(() => sluice.game.byId.float2.out === 0 && sluice.game.byId.float2.level >= 0.78, 60);
      check('with the block set the lock fills to its line and the float stops calling', full, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block, ${await level('float2')} of its box`);
      await shot('2-full');
      const r = await rise(2, px(AT.lock[2] - 7), true);
      check('the lock is floated up and the player stands on the floor of the third room', r.ok && (await onFloor(read, 3)).ok, `feet at ${f1((await onFloor(read, 3)).feet)}`);
      check('the gem in the shaft is taken on the way', await part('gem6', 'p.taken'));
    },
  },
];
