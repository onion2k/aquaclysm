// Level twelve, Tidewater, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, and the water seen to
// do what each room teaches. Every flight, walk and press is the plays' pilot's (tools/plays/pilot.js): the real controls held for
// every step of the game, so at any speed alike. What is timed is timed by the game's clock.
//
//   1. met alone: the valve is walked into, the tank over the room pours onto the mouth of a pipe, the lock fills to the float's line, the
//      float shuts the pipe, and the player floats up the lock and burns out of its top onto the floor of the second room
//   2. the line: the lock's floor has a gap in it, and for thirty seconds the lock stays low with the float calling; a block is set in the
//      gap from inside it, the lock fills to its line, and it is floated up
//   3. the tide: the valve starts a tank that runs into the third lock, whose floor opens at high water and shuts at low, turning it over and
//      over; the golden gem in the nook over it is flown to from high water, and the player comes down at low water and out by the lock's door;
//      the lever at the lock's foot is left alone from the room, then walked to along the floor on the step the tide's floor shuts, and the
//      lock is ridden up on that tide
//   4. the lever: the lock whose tank the lever opened fills to its line, and is floated up
//   5. the tide fills the last lock: with no block in the gap the lock stays low through every tide; a block is set in the gap, the lock rises
//      with each tide to its line and over it, and is floated up to the terrace and the exit, where the lock is seen to stand at its line still
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE, buildLevel } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { AT, F, HIGH } from '../../src/levels/twelve.js';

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
  // The controls that bring the middle of the body to `cx` and keep it within a pixel of it, as the opening of a drive's body: steered as a flight
  // is across, towards a speed that falls off as the place nears, so that a walk in at full speed stops there and does not run on (run on three
  // pixels in the tide's shaft, it throws the lever), and with half the flight's slack, so that it rests within half a pixel. A shaft is four tiles wide and a body ten pixels, and what stands at a shaft's sides is not
  // always its wall (`TIDE_X`, below).
  const over = (cx) => `const want = Math.max(-85, Math.min(85, (${cx} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3`;
  // A block set from inside a gap, as nine's play does it: lowered slowly into the gap with the middle of the body at its middle and the jet held
  // against the fall, `place` pressed on the step the middle of the body is level with the gap's middle, then held up over it at `feet`. `feet` is
  // well clear of the block: a body that has left its block has armed it, and between this drive and the next there is a step with nothing held, in
  // which a body two pixels over the block sank back into it and took it back (1 play in 12, 2026-11-22).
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
  // `tide` is the float of a lock that is a tide: the burn is begun only while that float is not calling, which is while the water is rising,
  // since a burn begun as the floor opens is dragged down by the water that falls with it. Their feet are carried 13 tiles over the lock's floor
  // before the burn, which the water of a lock at its line does.
  const rise = async (k, outX, inside = false, centre = null, { tide = null } = {}) => {
    const tiles = 13;
    const x0 = AT.lock[k];
    const cx = centre ?? (x0 + 2) * TILE;
    const door = x0 < 30 ? (x0 + 4) * TILE + 6 : (x0 - 1) * TILE + 2;
    if (!inside) await walk(door, 10);
    // Up from the water by a held burn, steered over the shaft, until their feet are a body over the floor of the room above, and then across and down.
    const top = F[k + 1] * TILE - 18;
    // Floated to the top of the water with the jet off, and held there until the tank is full: a burn from the foot spends it under water.
    const floated = await steer.drive(`${over(cx)} };`, `g.player.y + 14 <= ${F[k] * TILE - tiles * TILE} && g.player.fuel >= 0.99${tide ? ` && g.byId.${tide}.out === 0` : ''}`, 40);
    if (!floated.met) console.log(`     the water did not carry the player ${tiles} tiles up lock ${k} in ${f1(floated.t)}s: ${JSON.stringify(await where())}`);
    // Over the shaft until their feet are over the floor of the room above, and from there already towards that room: the tank is all but dry at the
    // top. A tank run dry ends the burn too, since holding a dry jet lifts nothing, and the flight says whether they came down on the floor.
    const up = await steer.drive(`if (g.player.y + 14 <= ${F[k + 1] * TILE}) return { ${outX > cx ? 'right' : 'left'}: true, jet: true }; ${over(cx)}, jet: true };`, `g.player.y + 14 <= ${top} || g.player.fuel <= 0`, 30);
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
  return { steer, f1, part, fly, walk, where, blocks, level, into, over, rise, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const px = (tile) => tile * TILE;

// Where the player floats in the tide's shaft, the third lock's: the middle of its right two tiles. The lever's box is its left two tiles, and
// the lintel of its door is over the tile to its right, so a body ten pixels wide is clear of both only with its middle within three pixels of
// here. Two pixels to the right, with two of slack, the play left the body a pixel under the lintel in some runs, where the water cannot lift it
// (traced 2026-11-22: afloat at 74.5 to 74.8 in a run that passed, and at 75.7 to 76.0, on the floor through four tides, in one that did not;
// steered as `over` steers, 71.5 to 72.4 in 12 plays).
const TIDE_X = (AT.lock[3] + 3) * TILE;
// What the last lock is asked to come to with its block set, as a share of its float's box: its float's line, as every other lock's is. It comes
// to more: the room's water is one tank's and nothing fills the lock to a line, so it rises until it runs out of the overflow in its far wall, 18
// tiles up, where it reads 1.04 to 1.09 (16 starts of the room alone on the GPU, 2026-11-22, the block set after 20 seconds of the loop and
// after 12 minutes of it). With no block it reads 0.25 at the most at the top of a tide (33 tides of three starts; the first after the valve
// reads up to 0.34, which is over before the hold below is looked at), and the hold asks under 0.3.
const LINE = HIGH;
// Where the player stands in the third room while a tide is waited for: on its floor, three tiles clear of the lock's door.
const BY_TIDE = px(AT.lock[3] + 7);
// Out of the tide's shaft by its door, from anywhere in it: held against the wall the door is in, and dived (the down burn) the last of the way
// to the floor, since low water still stands four tiles deep and a body afloat in it is over the door. Until they stand in the room.
const outOfTide = (steer) =>
  steer.drive(
    `const feet = g.player.y + 14; return { right: true, down: g.player.wet > 0.2 && feet > ${F[3] * TILE - 8 * TILE} && feet < ${F[3] * TILE - 1} };`,
    `g.player.onGround && g.player.x + 5 >= ${BY_TIDE}`,
    40,
  );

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

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own numbers: each lock's shaft first, since a lock's foot stands in
// its room and a shaft is a room's own count (the first box named has a particle that lies in two), then the basin of the last room, the tanks and the rooms
// (a cave and the pit rows of its floor: a gap's pit, a tide's drain), and the terrace. "Down the fourth lock's shaft" is the row `lock4`.
const tankBox = (k) => {
  const t = buildLevel('twelve').parts.find((p) => p.id === `tank${k}`);
  return { name: `tank${k}`, x: t.x - 1, y: t.y - 1, w: t.w + 2, h: t.h + 2 };
};
export const rooms = [
  ...[1, 2, 3, 4, 5].map((k) => ({ name: `lock${k}`, x: AT.lock[k], y: F[k + 1], w: 4, h: F[k] - F[k + 1] })),
  { name: 'basin5', x: AT.basin5.x0, y: F[5] - 16, w: AT.basin5.x1 - AT.basin5.x0 + 1, h: AT.basin5.rows },
  ...[1, 2, 3, 4, 5].map(tankBox),
  ...[1, 2, 3, 4, 5].map((k) => ({ name: `room${k}`, x: 2, y: F[k] - 10, w: 60, h: 16 })),
  { name: 'terrace', x: 2, y: 2, w: 60, h: F[6] - 2 },
];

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
      const set = await into(g[0], g[1], F[2] * TILE - 12, 20);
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
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, level, take, over }) {
      // Into the tide's shaft at low water, held on the floor until it is carried up, and up to the nook at the top of a high tide.
      const x0 = AT.lock[3];
      const cx = TIDE_X;
      await walk(px(x0 + 4) + 6, 14);
      // Low water is the floor shut and the float under its low line or a little over it. On a quiet machine it reads 0.18 to 0.20 of the box for two
      // seconds after the floor shuts (22 turns of one play: 0.180 to 0.195 at the least), and less (0.02 to 0.09) only in a turn whose reading came late
      // and shut the floor late, so a wait for less than 0.18 waits for a turn that may not come.
      check('the tide is at its low water, the floor shut', await waitFor(() => sluice.game.byId.float3.out === 0 && sluice.game.byId.float3.level < 0.3, 30));
      await steer.drive(`${over(cx)} };`, `Math.abs(g.player.x + 5 - ${cx}) <= 1`, 8);
      await shot('3-low');
      // Carried up with the water, jet off, until their feet are 14 tiles over the floor, and then burnt up to the nook and in: while the water is still rising.
      const high = await steer.drive(`${over(cx)} };`, `g.player.y + 14 <= ${F[3] * TILE - 14 * TILE} && g.player.fuel >= 0.99 && g.byId.float3.out === 0`, 40);
      if (!high.met) console.log(`     the tide did not carry the player 14 tiles up in ${f1(high.t)}s: at ${f1(high.x + 5)},${f1(high.feet)}`);
      await shot('3-high');
      const gold = byId.gem15;
      await fly('up to the nook', [{ x: cx + 6, feet: gold.y - 4, tol: 6, pass: true }, { x: gold.x + 6, feet: gold.y, tol: 4, pass: true }], 12);
      check('the golden gem is taken, in its nook over the high water', await part('gem15', 'p.taken'), `${JSON.stringify(await read(() => ({ x: sluice.game.player.x, y: sluice.game.player.y })))}`);
      await shot('3-gold');
      // Stood in the nook until the water is down (a falling tide drags a body to the floor, towards its drain, and past the lever), and then out of
      // the nook, down the shaft against the wall its door is in, and out by the door: the next beat begins in the room, on dry floor.
      await fly('onto the nook floor', [{ x: gold.x + 8, land: true }], 14);
      await waitFor(() => sluice.game.byId.float3.out === 0 && sluice.game.byId.float3.level < 0.3, 30);
      const out = await outOfTide(steer);
      // To stand is to have come to rest on the floor, and that is waited for: the game takes a body within two pixels over a floor to be on the ground,
      // so the drive may end before the landing, and what comes out of the door with them may hold them off the floor a moment more (1 play in 20,
      // 2026-11-22: the drive ended with their feet 1.2 pixels over the floor at 109.3, and a look a frame later did not find them standing).
      const stood = await steer.wait(`g.player.onGround && Math.abs(g.player.y + 14 - ${F[3] * TILE}) < 1`, 5);
      check("and the player comes down the shaft at low water and out by its door, to stand in the room", out.met && stood.met, `${f1(out.t)}s, at ${f1(out.x + 5)},${f1(out.feet)}, standing ${f1(stood.t)}s on`);
    },
  },
  {
    stage: 'the tide',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, level, take, rise }) {
      const x0 = AT.lock[3];
      // The beat begins in the room, where the one before it ends, and the tide is waited for there, on dry floor: a body left afloat in the shaft
      // is carried about by every turn, a pixel from the lever one way and from the door's lintel the other.
      await walk(BY_TIDE, 10);
      // The lever, left alone, opens nothing: the tide runs and the fourth lock stays dry. (A body dragged down a falling tide may brush it on the way, which
      // throws it: then the hold is not made, and the lever is not thrown again.)
      const early = await part('lever3', 'p.on');
      if (!early) {
        await waitGame(HOLD);
        const dry = (await level('float4')) < 0.05 && !(await part('tank4', 'p.open'));
        held(dry, `the fourth lock at ${await level('float4')}`);
        check(`the lever left alone for ${HOLD} seconds, the tank of the fourth room stays shut and its lock dry`, dry);
      }
      // At low water, in by the door along the floor to the lever at the shaft's far end. Low water is the step the floor shuts, whatever the float then
      // reads. (The wait here was once for the float to read less than 0.13, which on a quiet machine no turn does: it ran out after forty seconds every
      // time, and the walk began at whatever the tide was then doing, which was into the open floor, or with the lever out of reach, 2 plays in 8 with
      // another program on the GPU.) The floor is seen to open and then to shut, and the walk begins on that step: the hole is shut under them, and the
      // water stands still for two seconds before it rises.
      const [, shut, on] = early
        ? [null, { met: true }, { t: 0, met: true }]
        : await steer.chain(steer.spec.wait('g.byId.float3.out === 1', 20), steer.spec.wait('g.byId.float3.out === 0', 20), steer.spec.drive('return { left: true };', 'g.byId.lever3.on', 8));
      check('the lever is walked into at low water and thrown, and the tank of the fourth room opens', shut.met && on.met && (await part('lever3', 'p.on')) && (await part('tank4', 'p.open')), `${f1(on.t)}s after the floor shut`);
      await shot('4-lever');
      const r = await rise(3, px(x0 + 7), true, TIDE_X, { tide: 'float3' });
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
      const set = await into(g[0], g[1], F[5] * TILE - 12, 20);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      // Held clear of the block, in the shaft, to the end: the lock rises a step each tide.
      const tSet = await read(() => sluice.game.time);
      await steer.drive(`const px = g.player.x + 5; return { left: px > ${(AT.lock[5] + 3) * TILE + 2}, right: px < ${(AT.lock[5] + 3) * TILE - 2}, jet: g.player.y + 14 > ${F[5] * TILE - 36} || g.player.vy > 15 };`, 'g.byId.lock5.level > 0.3', 40);
      // The room's water is one tank's, and the lock takes it a basin at a time until the tank has no more to fill the basin to its line: what is in
      // the basin then stays in it, 0.61 to 0.90 of its box. The lock stood under its line in 11 plays of 31 until 2026-11-22, when the water was
      // found to be leaving the room: what a tide splashes over the floor ran east and fell down the fourth lock's shaft, 540 to 1,000 particles of the
      // tank's 4,056 in the two minutes a play is here and more the longer the block is left (the level's header has the count). The floor now has
      // two drains in that run, and the lock comes to its overflow whenever the block is set.
      const full = await steer.wait(`g.byId.lock5.level >= ${LINE}`, 60);
      check('with the block set the lock rises with the tides to its line', full.met, `${await level('lock5')} of its box ${f1((await read(() => sluice.game.time)) - tSet)}s after the block; the basin at ${await level('float5')} of its own`);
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
      // The tides have run their course by now, or nearly: the lock is where its tank left it, and the basin holds what it could not bring to its line.
      const last = await read(() => ({ lock: +sluice.game.byId.lock5.level.toFixed(2), basin: +sluice.game.byId.float5.level.toFixed(2), block: sluice.game.byId.blocks.set.length, at: +sluice.game.time.toFixed(1) }));
      check('and the last lock stands at its line still, its block in its gap', last.lock >= LINE && last.block > 0, `${last.lock} of its box and ${last.basin} of the basin's left in the basin, at ${last.at}s`);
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
