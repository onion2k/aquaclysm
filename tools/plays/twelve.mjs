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
    if (!r.arg?.set) console.log(`     the block was not set: the player at ${JSON.stringify(await where())} after ${f1(r.t)}s, the gap at ${cx},${cy}`);
    return { ...r, set: r.arg?.set };
  };
  // Up a lock from the floor of its room: in by its door, up the shaft to over its top, and down on the floor of the room over it at `outX`.
  const rise = async (k, outX, inside = false, centre = null) => {
    const x0 = AT.lock[k];
    const cx = centre ?? (x0 + 2) * TILE;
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
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${(AT.lock[2] + 1) * TILE + 4 + 2}, right: px < ${(AT.lock[2] + 1) * TILE + 4 - 2}, jet: g.player.y + 14 > ${F[2] * TILE - 36} || g.player.vy > 15 };`, `g.byId.float2.level > 0.3`, 25);
      const full = await waitFor(() => sluice.game.byId.float2.out === 0 && sluice.game.byId.float2.level >= 0.78, 60);
      check('with the block set the lock fills to its line and the float stops calling', full, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block, ${await level('float2')} of its box`);
      await shot('2-full');
      const r = await rise(2, px(AT.lock[2] - 7), true, (AT.lock[2] + 1) * TILE + 4);
      check('the lock is floated up and the player stands on the floor of the third room', r.ok && (await onFloor(read, 3)).ok, `feet at ${f1((await onFloor(read, 3)).feet)}`);
      check('the gem in the shaft is taken on the way', await part('gem6', 'p.taken'));
    },
  },
  {
    stage: 'the second lock filled',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, level, take }) {
      check('the third room: the valve shut, the tank shut, the floor of the tide shut', !(await part('valve3', 'p.open')) && !(await part('tank3', 'p.open')) && (await part('floor3', 'p.open')) === 0);
      check('the gem on the right of the room is taken', await take('gem7', 10));
      await fly('down to the floor by the valve', [{ x: px(AT.valve3.x) + 20, land: true }], 12);
      const valve = await walk(byId.valve3.x + 12, 10);
      check('the valve is walked into and opens the tank, and the tide begins', valve.met && (await part('tank3', 'p.open')));
      const tides = await turned(read, waitFor, 'float3', 6, 40);
      check('the lock turns with the tide, over and over: its floor opens at high water and shuts at low', tides.seen >= 6, `${tides.seen} turns in ${f1(tides.took)}s`);
      await shot('3-tide');
      check('the gem on the left of the room is taken', await take('gem8', 14));
    },
  },
  {
    stage: 'the golden gem',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, level, take }) {
      // Into the tide's shaft at low water, held on the floor until it is carried up, and up to the nook at the top of a high tide.
      const x0 = AT.lock[3];
      const cx = (x0 + 3) * TILE + 2;
      await walk(px(x0 + 4) + 6, 14);
      check('the tide is at its low water, the floor shut', await waitFor(() => sluice.game.byId.float3.out === 0 && sluice.game.byId.float3.level < 0.2, 30));
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${cx + 2}, right: px < ${cx - 2} };`, `Math.abs(g.player.x + 5 - ${cx}) < 3`, 8);
      await shot('3-low');
      // Carried up with the water, jet off, until their feet are 14 tiles over the floor, and then burnt up to the nook and in.
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${cx + 2}, right: px < ${cx - 2} };`, `g.player.y + 14 <= ${F[3] * TILE - 14 * TILE} && g.player.fuel >= 0.99`, 40);
      await shot('3-high');
      const gold = byId.gem15;
      await fly('up to the nook', [{ x: cx + 4, feet: gold.y - 4, tol: 6, pass: true }, { x: gold.x + 6, feet: gold.y, tol: 4, pass: true }], 12);
      check('the golden gem is taken, in its nook over the high water', await part('gem15', 'p.taken'), `${JSON.stringify(await read(() => ({ x: sluice.game.player.x, y: sluice.game.player.y })))}`);
      await shot('3-gold');
      // Out of the nook and down the shaft to the floor.
      // Stood in the nook until the water is down (a falling tide drags a body to the floor, towards its drain, and past the lever), and then out and down.
      await fly('onto the nook floor', [{ x: gold.x + 8, land: true }], 14);
      await waitFor(() => sluice.game.byId.float3.out === 0 && sluice.game.byId.float3.level < 0.3, 30);
      await steer.drive(`return { right: true };`, `g.player.x + 5 > ${cx - 4}`, 6);
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${cx + 3}, right: px < ${cx - 3} };`, `g.player.onGround`, 40);
    },
  },
  {
    stage: 'the tide',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, level, take, rise }) {
      const x0 = AT.lock[3];
      // The lever, left alone, opens nothing: the tide runs and the fourth lock stays dry. (A body dragged down a falling tide may brush it on the way, which
      // throws it: then the hold is not made, and the lever is not thrown again.)
      const early = await part('lever3', 'p.on');
      if (!early) {
        await waitGame(HOLD);
        const dry = (await level('float4')) < 0.05 && !(await part('tank4', 'p.open'));
        held(dry, `the fourth lock at ${await level('float4')}`);
        check(`the lever left alone for ${HOLD} seconds, the tank of the fourth room stays shut and its lock dry`, dry);
      }
      // At low water, on the floor, to the lever at the shaft's far end.
      // The moment the floor shuts and the water is lowest, held left until the lever is thrown: it is at the far end, and the water is rising.
      await waitFor(() => sluice.game.byId.float3.out === 0 && sluice.game.byId.float3.level < 0.13, 40);
      const on = early ? { t: 0 } : await steer.drive('return { left: true };', 'g.byId.lever3.on', 8);
      check('the lever is walked into and thrown, and the tank of the fourth room opens', (await part('lever3', 'p.on')) && (await part('tank4', 'p.open')), `${f1(on.t)}s`);
      await shot('4-lever');
      const r = await rise(3, px(x0 + 7), true, (x0 + 3) * TILE + 2);
      check('and the player is carried up on a high tide and stands on the floor of the fourth room', r.ok && (await onFloor(read, 4)).ok, `feet at ${f1((await onFloor(read, 4)).feet)}`);
    },
  },
  {
    stage: 'the lever thrown',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, blocks, into, level, take, rise }) {
      // Room four: the lever opened the tank, and the lock fills to its line by itself.
      check('the fourth room: the tank is open, and the lock fills to the float\'s line', await waitFor(() => sluice.game.byId.float4.out === 0 && sluice.game.byId.float4.level >= 0.78, 60), `${await level('float4')} of its box`);
      check('the gem on the way is taken', await take('gem9', 10));
      check('the gem on the far side is taken', await take('gem10', 14));
      await shot('5-full');
      const r = await rise(4, px(AT.lock[4] - 7));
      check('the lock is floated up and the player stands on the floor of the fifth room', r.ok && (await onFloor(read, 5)).ok, `feet at ${f1((await onFloor(read, 5)).feet)}`);
      check('the gem in the shaft is taken on the way', await part('gem11', 'p.taken'));
      // Room five, in the same beat: the stage after this one is the last lock filled, and a beat begins at its stage.
      check('the fifth room: the valve shut, the tank shut, the basin\'s floor shut', !(await part('valve5', 'p.open')) && !(await part('tank5', 'p.open')) && (await part('floor5', 'p.open')) === 0);
      check('the gem on the right of the room is taken', await take('gem12', 10));
      await fly('down to the floor by the valve', [{ x: px(AT.valve5.x) + 20, land: true }], 12);
      const valve = await walk(byId.valve5.x + 12, 10);
      check('the valve is walked into and opens the tank, and the tide begins', valve.met && (await part('tank5', 'p.open')));
      check('the gem on the left of the room is taken', await take('gem13', 12));
      // With no block the lock leaks as fast as a tide brings water, and stays low through every one.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const low = await level('lock5');
      held(low < 0.3, `${low} of the box`);
      check(`with no block in the gap the lock stays low through ${HOLD} seconds of the tide`, low < 0.3, `${low} of the box after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('6-leaking');
      const g = byId.blocks.plan[1][0];
      await walk(px(AT.lock[5] + 4) + 6, 14);
      const set = await into(g[0], g[1], F[5] * TILE - 2, 20);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      // Held clear of the block, in the shaft, to the end: the lock rises a step each tide.
      const tSet = await read(() => sluice.game.time);
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${(AT.lock[5] + 3) * TILE + 2}, right: px < ${(AT.lock[5] + 3) * TILE - 2}, jet: g.player.y + 14 > ${F[5] * TILE - 36} || g.player.vy > 15 };`, 'g.byId.lock5.level > 0.3', 40);
      const steps = [];
      for (let i = 0; i < 12 && (await level('lock5')) < 0.85; i++) {
        await waitGame(5);
        steps.push(await level('lock5'));
      }
      check('with the block set the lock rises a step with each tide, to the line', (await level('lock5')) >= 0.85, `${steps.join(', ')} of its box, ${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      await shot('6-full');
    },
  },
  {
    stage: 'the last lock filled',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, blocks, into, level, take, rise }) {
      // The last lock is at its line and its block is set: up it to the terrace, and out.
      const r = await rise(5, px(AT.exit.x - 4), true, (AT.lock[5] + 3) * TILE);
      check('the lock is floated up and the player stands on the terrace', r.ok && (await onFloor(read, 6)).ok, `feet at ${f1((await onFloor(read, 6)).feet)}`);
      await shot('7-terrace');
      check('the gem on the terrace is taken', await take('gem14', 12));
      const exit = await steer.walkTo(byId.exit.x + 12, 20);
      check('the exit is walked to', exit.met || (await read(() => sluice.game.won)));
      const clock = await read(() => ({ gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', clock.gems.got === clock.gems.total, `${clock.gems.got} of ${clock.gems.total}${clock.left.length ? ', not ' + clock.left.join(' ') : ''}`);
      check('every sprout is in flower', clock.blooms.got === clock.blooms.total, `${clock.blooms.got} of ${clock.blooms.total}`);
      await shot('8-exit');
    },
  },
];

// The tide turns: its float's `out` seen to rise and fall, `turns` times.
async function turned(read, waitFor, id, turns, most) {
  let seen = 0;
  const t0 = await read(() => sluice.game.time);
  while (seen < turns) {
    if (!(await waitFor(() => sluice.game.byId.float3.out === 1, most))) break;
    if (!(await waitFor(() => sluice.game.byId.float3.out === 0, most))) break;
    seen++;
  }
  return { seen, took: (await read(() => sluice.game.time)) - t0 };
}
