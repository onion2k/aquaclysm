// Level fourteen, Hoist, played through by tools/play.mjs on the real liquid: each of its five rides worked in order, and the water seen to do what
// each room teaches. Every flight, walk and press is the plays' pilot's (tools/plays/pilot.js): the real controls held for every step of the game, so at
// any speed alike. What is timed is timed by the game's clock.
//
//   1. the lift: the valve is walked into, the tank fills the well in the rock, and the lift is ridden up twenty-eight tiles as the well fills
//   2. the raft: walked in through the hatch the valve is touched and the stream falls through the gap and is lost: for thirty seconds the raft does
//      not rise past a step; a block is set in the gap from a hover in it, the shaft fills and the raft is ridden thirty-four tiles up
//   3. the tipper: the valve is walked into, the tipper throws onto the tray whose pipe fills the well, and the lift beside it is ridden as it
//      rises a step with each throw, and left with a burn
//   4. the dyes: the valve is walked into and for thirty seconds, the block short, the yellow is lost through the gap; a block is set, the two
//      streams meet over the wheel that wants green and wind the door in the pit's wall, and the fountain wakes
//   5. the fountain and the pan: the fountain is ridden thirty-one tiles up beside its pillar, the hall is crossed and the pan entered through the hatch;
//      for thirty seconds the valve is not touched and the pan does not rise; then the valve is flown into, the tipper throws into the far pan a throw
//      at a time and the near pan, with the player in it, rises twenty-two tiles to the terrace
//   6. the terrace, the gem and the sprouts all in flower
//   7. a player who missed the pan, set down in the hall with the pan up: the pit, its corridor and its lift, and the exit
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE, buildLevel } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { AT, F, R, TOP } from '../../src/levels/fourteen.js';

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
  // Lowered slowly into a gap with the middle of the body at its middle and the jet held against the fall, and `place` pressed on the step the middle of the
  // body is level with the gap's middle: a block is set in the gap (the plan's tile `[tx, ty]`). Then the player is flown up out of the gap to `feet` (the floor
  // the gap is in) and across to `exitX`, all in one task: left to fall, they would fly back up through the block and take it back.
  const into = async (tx, ty, feet, exitX, most = 16) => {
    const cx = (tx + 1) * TILE;
    const cy = (ty + 1) * TILE;
    const body = `const px = g.player.x + 5, feet = g.player.y + 14;
      if (!arg.set) {
        if (Math.abs(px - ${cx}) <= 3 && Math.abs(g.player.y + 7 - ${cy}) <= 3) { arg.set = true; return { place: true, jet: true }; }
        return { left: px > ${cx + 1}, right: px < ${cx - 1}, jet: g.player.vy > 25 };
      }
      const up = feet <= ${feet + 3};
      const to = up ? ${exitX} : ${cx};
      return { left: px > to + 2, right: px < to - 2, jet: feet > ${feet} || (up && g.player.vy > 20) };`;
    const r = await steer.drive(body, `arg.set && Math.abs(g.player.x + 5 - ${exitX}) <= 6 && g.player.y + 14 <= ${feet + 4}`, most, { set: false });
    return { ...r, set: r.arg?.set };
  };
  // The gem `id` flown to, and whether it was taken.
  const take = async (id, limit = 10, via = []) => {
    const g = byId[id];
    await fly(`to ${id}`, [...via, { x: g.x, feet: g.y + 9, tol: 5, pass: true }], limit);
    const taken = await part(id, 'p.taken');
    if (!taken) console.log(`     the gem ${id} was not taken: the player at ${JSON.stringify(await where())}, the gem at ${g.x}, ${g.y}`);
    return taken;
  };
  return { steer, f1, part, fly, walk, where, blocks, into, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const px = (tile) => tile * TILE;

// How long a room that wants more than one thing is held with one short, in seconds of the game: thirty in a play, and a hundred and eighty when a beat is
// begun alone to be held (`HOIST_HOLD=180`; `HOIST_HOLD_ONLY=1` ends the play there, with the hold's result as its status).
const HOLD = Number(process.env.HOIST_HOLD ?? 30);
const held = (ok, what) => {
  if (!process.env.HOIST_HOLD_ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each tank and well, the lifts' and the raft's shafts, the wheels, the fountain's shaft, the pan's two columns, then the rooms from the foot up, each with the slab over it.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('fourteen');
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
  ...['tank1', 'well1', 'tank2', 'tank3', 'well3', 'tankY4', 'tankW4', 'tank5'].map((id) => rmAround(id)),
  { name: 'raft shaft', x: 20, y: 111, w: 4, h: 33 },
  { name: 'lift 1 shaft', x: 50, y: 144, w: 6, h: 28 },
  { name: 'lift 3 shaft', x: 11, y: 88, w: 6, h: 23 },
  { name: 'lift 5 shaft', x: 60, y: 36, w: 2, h: 52 },
  rmZone('wheelY4'),
  rmZone('wheel4'),
  { name: 'fountain shaft', x: 40, y: 57, w: 11, h: 32 },
  ...rmPans('scales5'),
  ...rmBands([
    ['terrace', 0, 35],
    ['hall 5', 36, 57],
    ['slab 5', 58, 83],
    ['room 4', 84, 89],
    ['slab 4', 90, 101],
    ['room 3', 102, 110],
    ['slab 3', 111, 134],
    ['room 2', 135, 143],
    ['slab 2', 144, 162],
    ['room 1', 163, 171],
    ['foot', 172, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, where, steer }) {
      // Room one. Before the valve: the tank shut, the lift at the foot of its shaft.
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, valve: sluice.game.byId.valve1.open, rise: sluice.game.byId.lift1.rise, well: sluice.game.byId.well1.out }));
      check('the first room: the valve shut, the tank shut, the well empty, the lift at the foot of its shaft', !before.tank && !before.valve && before.rise === 0 && before.well < 0.05, JSON.stringify(before));
      check('the gem over the way to the valve is flown to', await take('gem1', 8));
      await fly('down to the floor by the valve', [{ x: px(AT.valve1.x) + 4, land: true }], 8);
      // The valve in the way, walked into: the tank opens and its water falls into the well in the rock.
      const valve = await walk(byId.valve1.x + 12, 8);
      check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve1', 'p.open')) && (await part('tank1', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await shot('1-valve');
      check('the gem on the way to the lift is taken', await take('gem2', 16));
      const full = await waitFor(() => sluice.game.byId.well1.out > 0.9, 30);
      check('the tank fills the well in the rock, which is read nearly full', full, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve; ${f1(await part('well1', 'p.out'))}`);
      await fly('down to the floor by the lift', [{ x: px(AT.lift1.x - 2), land: true }], 10);
      await walk(px(AT.lift1.x + 3), 10);
      const on = await read(() => ({ rise: sluice.game.byId.lift1.rise, feet: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('the player stands on the lift', on.on, JSON.stringify(on));
      const tLift = await read(() => sluice.game.time);
      const up = await steer.wait('g.byId.lift1.rise >= 200', 30);
      await shot('1-lift');
      const top = await read(() => ({ rise: sluice.game.byId.lift1.rise, feet: sluice.game.player.y + 14 }));
      check('the lift rises with the player aboard, as far as the well says', up.met && top.rise >= 200 && Math.abs(top.feet - (F[1] * TILE - top.rise)) < 3, `${f1((await read(() => sluice.game.time)) - tLift)}s, ${f1(top.rise / TILE)} tiles risen`);
      await fly('off the lift onto the floor of the second room', [{ x: px(AT.lift1.x - 3), feet: px(F[2]) - 12, tol: 6, pass: true }, { x: px(AT.lift1.x - 3), land: true }], 12);
      const there = await where();
      check('and the player stands on the floor of the second room', there.on && Math.abs(there.feet - F[2] * TILE) < 2, `feet at ${f1(there.feet)}`);
      check('the gem in the shaft was taken on the way', await part('gem3', 'p.taken'));
    },
  },
  {
    stage: 'the first lift ridden',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, where, blocks, into, steer }) {
      // Room two. Everything is shut: the tank, the valve, the raft on the floor of its shaft.
      const before = await read(() => ({ tank: sluice.game.byId.tank2.open, valve: sluice.game.byId.valve2.open, rise: sluice.game.byId.raft2.rise }));
      check('the second room: the valve shut, the tank shut, the raft on the floor of its shaft', !before.tank && !before.valve && before.rise === 0, JSON.stringify(before));
      check('the gem by the lift is taken', await take('gem5', 8));
      check('the gem at the west of the room is taken', await take('gem4', 12));
      // The valve is in the cave outside the hatch on the east of the shaft, and the gap in the floor is just inside the hatch, with the deck beyond it. With the
      // block short the valve is touched and the player stands by: the stream falls through the gap and is lost.
      await fly('down to the floor by the valve', [{ x: px(AT.shaft2.x1 + 9), land: true }], 10);
      const valve = await walk(byId.valve2.x + 12, 8);
      check('the valve outside the hatch is walked into and opens, and the tank with it', valve.met && (await part('valve2', 'p.open')) && (await part('tank2', 'p.open')), `${f1(valve.t)}s`);
      // With no block in the gap the stream is lost: for thirty seconds the raft does not rise past a step, and the player stands by.
      await steer.record('hoistRaft', 'g => [g.time, g.byId.raft2.rise]');
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const rows = await read((t0) => window.hoistRaft.filter((r) => r[0] >= t0).map((r) => r[1]), t0);
      const most = Math.max(...rows, 0);
      held(most <= 6 * TILE, `the raft's highest rise ${f1(most / TILE)} tiles`);
      check(`with no block in the gap the stream is lost and the raft does not rise past a step (a stream in flight lifts it three to five tiles) in ${HOLD} seconds`, most <= 6 * TILE, `the highest ${f1(most / TILE)} tiles of ${f1(byId.raft2.travel / TILE)}, ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('2-lost');
      // The block, from inside the gap: in by the hatch from the valve, and lowered into the gap with the jet against the fall; then up beside the deck and
      // down onto it, before the shaft has filled enough to lift it.
      const g = byId.blocks.plan[0][0];
      const set = await into(g[0], g[1], F[2] * TILE - 2, px(g[0] + 1), 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      // Up out of the gap beside the deck, and onto the deck as it rises: the stream that was lost has lifted it a few tiles, and it rises as the shaft fills.
      const cx = px(AT.raft2.x + 1);
      const board = await steer.drive(`const r = g.byId.raft2; const px = g.player.x + 5, feet = g.player.y + 14; if (g.player.onGround && g.player.fuel < 0.95) return {}; const above = feet < r.y - 3; return { left: above && px > ${cx} + 3, right: above && px < ${cx} - 3, jet: feet > r.y - 10 || (feet > r.y - 14 && g.player.vy > 30) };`, `g.player.onGround && Math.abs(g.player.y + 14 - g.byId.raft2.y) < 3 && Math.abs(g.player.x + 5 - ${cx}) < 14`, 20);
      if (!board.met) console.log(`     the pilot did not board the raft: ${JSON.stringify(await where())}`);
      await shot('2-set');
      const tSet = await read(() => sluice.game.time);
      const up = await steer.wait('g.byId.raft2.rise >= g.byId.raft2.rest.travel - 6', 40);
      const top = await where();
      check('the stream stands on the block, the shaft fills and the raft floats the player up thirty-four tiles', up.met && top.on && Math.abs(top.feet - (F[3] * TILE - 2)) < 10, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block; feet at ${f1(top.feet)}, the floor at ${F[3] * TILE}`);
      await shot('2-raft');
      await fly('off the raft onto the floor of the third room', [{ x: px(AT.raft2.x + 1), feet: px(F[3]) - 32, tol: 6, pass: true }, { x: px(AT.valve3.x - 3), feet: px(F[3]) - 32, tol: 6, pass: true }, { x: px(AT.valve3.x - 3), land: true }], 12);
      const there = await where();
      check('and the player stands on the floor of the third room', there.on && Math.abs(there.feet - F[3] * TILE) < 2, `feet at ${f1(there.feet)}`);
      check('the gem in the shaft and the golden gem, in plain sight from the cave, were taken on the way', (await part('gem6', 'p.taken')) && (await part('gem9', 'p.taken')));
    },
  },
  {
    stage: 'the raft ridden',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, where, steer }) {
      // Room three. The valve shut, the tipper's tank shut, the well empty, the lift at the foot of its shaft.
      const before = await read(() => ({ tank: sluice.game.byId.tank3.open, valve: sluice.game.byId.valve3.open, rise: sluice.game.byId.lift3.rise, well: sluice.game.byId.well3.out }));
      check("the third room: the valve shut, the tipper's tank shut, the well empty, the lift at the foot of its shaft", !before.tank && !before.valve && before.rise === 0 && before.well < 0.05, JSON.stringify(before));
      check('the gem at the west of the room is taken', await take('gem7', 14));
      await fly('back to the floor by the valve', [{ x: px(AT.valve3.x - 1), land: true }], 10);
      const valve = await walk(byId.valve3.x + 12, 10);
      check('the valve is walked into and opens, and the tipper\'s tank with it', valve.met && (await part('valve3', 'p.open')) && (await part('tank3', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await shot('3-valve');
      // To the lift, and to wait on it: the tipper fills and throws onto the tray, the pipe lays what it catches in the well, and the lift rises a step a throw.
      await walk(px(AT.lift3.x + 3), 12);
      const first = await steer.wait('g.byId.lift3.rise >= 8', 40);
      check('the first throw lifts the lift a step', first.met, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve; the well ${f1(await part('well3', 'p.out'))}`);
      const steps = await steer.wait('g.byId.lift3.rise >= 44', 70);
      await shot('3-lift');
      const level = await read(() => ({ rise: sluice.game.byId.lift3.rise, well: sluice.game.byId.well3.out, tips: sluice.log.filter((e) => e.type === 'tip' && e.id === 'tipper3').length }));
      check('throw by throw the lift rises, until a burn from it clears the ledge', steps.met && level.rise >= 40, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve; ${level.tips} throws, ${f1(level.rise / TILE)} tiles risen, the well ${level.well.toFixed(2)}`);
      // Up the shaft with a burn, and onto the corridor of the fourth room.
      // Up the shaft with the jet held, drifting right as it rises, and onto the floor of the corridor, which is the first floor east of the shaft.
      await steer.drive(`return { jet: true, right: g.player.x + 5 < ${px(AT.lift3.x + AT.lift3.w) + 10} };`, `g.player.onGround && g.player.y + 14 <= ${F[4] * TILE + 2}`, 8);
      const there = await where();
      check('and the player stands on the floor of the fourth room', there.on && Math.abs(there.feet - F[4] * TILE) < 2, `feet at ${f1(there.feet)}`);
      check('the gems in the lift\'s shaft were taken on the way', (await part('gem8', 'p.taken')) && (await part('gem10', 'p.taken')));
    },
  },
  {
    stage: "the tipper's lift ridden",
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, into, blocks, take, where }) {
      // Room four. The corridor, the gap in its floor under the yellow tank, two weirs and the pit: everything shut, the door in the pit's wall shut.
      const quiet = () =>
        read(() => {
          const g = sluice.game.byId;
          return { yellow: g.wheelY4.progress, water: g.tankW4.open, wheel: g.wheel4.progress, door: g.door4.open, fountain: g.fountain.on, tankY: g.tankY4.open, valve: g.valve4.open, vine: 0 };
        });
      const before = await quiet();
      check('the fourth room: the valve shut, both tanks shut, both wheels unturned, the door in the pit\'s wall shut, the fountain asleep', !before.valve && !before.tankY && !before.water && before.wheel === 0 && before.door === 0 && !before.fountain, JSON.stringify(before));
      // Along the corridor at the height of the two open rows (the hatch at the shaft's west and its opening at the east are two tiles tall, a body is two
      // pixels short of that), over the gap to the valve beyond the shaft.
      const along = (x) => steer.drive(`const px = g.player.x + 5, feet = g.player.y + 14; return { left: px > ${x} + 2, right: px < ${x} - 2, jet: feet > ${F[4] * TILE - 2} || g.player.vy > 25 };`, `Math.abs(g.player.x + 5 - ${x}) <= 4`, 8);
      await along(px(AT.valve4.x) + 8);
      await fly('down to the floor by the valve', [{ x: px(AT.valve4.x) + 8, land: true }], 6);
      await walk(byId.valve4.x + 12, 8);
      check('the valve is walked into and opens the yellow tank', (await part('valve4', 'p.open')) && (await part('tankY4', 'p.open')), '');
      // With no block set the yellow is lost through the gap: neither wheel is turned, the water tank is shut, the door is shut and the fountain sleeps.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const dry = await quiet();
      held(dry.yellow < 0.02 && !dry.water && dry.wheel === 0 && dry.door === 0 && !dry.fountain, JSON.stringify(dry));
      check(`with no block the yellow is lost through the gap: neither wheel is turned, the water tank is shut, the door is shut and the fountain sleeps for ${HOLD} seconds`, dry.yellow < 0.02 && !dry.water && dry.wheel === 0 && dry.door === 0 && !dry.fountain, `after ${f1((await read(() => sluice.game.time)) - t0)}s: yellow wheel ${dry.yellow}, wheel ${dry.wheel}, door ${dry.door}`);
      await shot('4-lost');
      // The block, from inside the gap, out of its shaft by its right side, and on over the weirs to the end of the corridor.
      const g = byId.blocks.plan[1][0];
      const set = await into(g[0], g[1], F[4] * TILE - 2, px(AT.gap4.x + 4) + 4, 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      const tSet = await read(() => sluice.game.time);
      check('the gem in the corridor is taken', await take('gem11', 12));
      await fly('along the corridor and off its end into the pit', [{ x: px(29), feet: px(F[4]) - 4, tol: 6, pass: true }, { x: px(34), land: true }], 14);
      await shot('4-set');
      const yw = await waitFor(() => sluice.game.byId.wheelY4.progress >= 1, 30);
      check('with the block the yellow runs the length of the corridor over the weirs and falls through the wheel that wants yellow, which opens the water tank', yw && (await part('tankW4', 'p.open')), `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const wound = await waitFor(() => sluice.game.byId.wheel4.progress >= 1, 40);
      check('the two streams meet over the wheel that wants green, which winds', wound, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const door = await waitFor(() => sluice.game.byId.door4.open >= 1 && sluice.game.byId.fountain.on, 20);
      check("and the door in the pit's wall is wound open and the fountain wakes with it", door);
      await shot('4-door');
      check('the gem in the pit is taken', await take('gem12', 10));
    },
  },
  {
    stage: 'the fountain running',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, take, where }) {
      // Out of the pit through the door in its wall, onto the fountain's floor.
      await fly("through the door in the pit's wall", [{ x: px(36), feet: px(F[4]) - 4, tol: 6, pass: true }, { x: px(AT.door4.x) + 4, feet: px(F[4]) - 2, tol: 5, pass: true }, { x: px(AT.door4.x + 3), land: true }], 14);
      const floor = await where();
      check("the player stands on the fountain's floor, beyond the door", floor.on && Math.abs(floor.feet - F[4] * TILE) < 2 && floor.x > px(AT.door4.x + 1), JSON.stringify(floor));
      // The pillar the whole way up the nozzle's side: walked into, the player is taken up beside it.
      // Walked into it with the right held, the player is carried up beside it and steps off east at the head.
      const tries = [];
      let rode = false;
      for (let i = 0; i < 4 && !rode; i++) {
        if (i) await walk(px(AT.nozzle.x - 3), 8);
        await walk(px(AT.nozzle.x) + 4, 12);
        const t0 = await read(() => sluice.game.time);
        const r = await steer.holdUntil({ right: true }, `g.player.y + 14 <= ${R * TILE + 4}`, 14);
        rode = r.met;
        tries.push(`${f1((await read(() => sluice.game.time)) - t0)}s ${rode ? 'up' : 'not up'} ${JSON.stringify(await where())}`);
      }
      check('walked into the pillar beside the nozzle, the fountain carries the player up thirty-one tiles to its head', rode, tries.join('; '));
      await shot('5-ride');
      check('the gems in the shaft, and the one at its head, were taken on the way', (await part('gem13', 'p.taken')) && (await part('gem14', 'p.taken')) && (await part('gem15', 'p.taken')));
      // Off the column to the east, onto the ledge on the pillar, through the hatch and into the rider's pan.
      await steer.holdUntil({ right: true }, `g.player.x + 5 > ${px(52)}`, 8);
      await fly('down into the pan', [{ x: px(53), land: true }], 8);
      const pan = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, w: sluice.game.byId.scales5.weight.map(Math.round), valve: sluice.game.byId.valve5.open, tank: sluice.game.byId.tank5.open, feet: sluice.game.player.y + 14 }));
      check('the player is in the rider\'s pan at the foot of its column, the valve over it shut and the far pan empty', !pan.valve && !pan.tank && pan.w[0] === 0 && pan.tilt < 0.62, JSON.stringify(pan));
      // The valve left alone for thirty seconds: nothing rises.
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const still = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, w: sluice.game.byId.scales5.weight.map(Math.round), tank: sluice.game.byId.tank5.open, feet: sluice.game.player.y + 14 }));
      held(still.tilt < 0.62 && !still.tank && still.w[0] === 0, JSON.stringify(still));
      check(`with the valve left alone the far pan is not fed and the pan does not rise in ${HOLD} seconds`, still.tilt < 0.62 && !still.tank && still.w[0] === 0, `${f1((await read(() => sluice.game.time)) - t0)}s: ${JSON.stringify(still)}`);
      // The valve, flown into from the pan, and back down into it.
      const v = byId.valve5;
      await fly('up to the valve over the pan', [{ x: v.x + 8, feet: v.y + 20, tol: 5 }], 8);
      check('the valve over the pan is flown into and opens the tank over the tipper', (await part('valve5', 'p.open')) && (await part('tank5', 'p.open')));
      const tValve = await read(() => sluice.game.time);
      await fly('down into the pan', [{ x: px(53), land: true }], 8);
      await shot('5-valve');
      const ride = await steer.wait('g.byId.scales5.tilt <= 0.001', 120);
      const top = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, w: sluice.game.byId.scales5.weight.map(Math.round), feet: sluice.game.player.y + 14, on: sluice.game.player.onGround, tips: sluice.log.filter((e) => e.type === 'tip' && e.id === 'tipper5').length }));
      check('the tipper throws into the far pan a throw at a time, which sinks, and the near pan carries the player up twenty-two tiles to the terrace', ride.met && top.on && Math.abs(top.feet - ((TOP + 4) * TILE)) <= 4, `${f1((await read(() => sluice.game.time)) - tValve)}s after the valve; ${top.tips} throws; the pans hold ${top.w}; the player's feet at ${f1(top.feet)}, the pan's floor at ${(TOP + 4) * TILE}`);
      await shot('5-top');
      check('the gem over the column was taken on the way', await part('gem16', 'p.taken'));
    },
  },
  {
    stage: 'the pan risen',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, steer, part, fly, take, where }) {
      // Out of the pan over its east wall onto the terrace, in the sun: the gem.
      await fly('out of the pan onto the terrace', [{ x: px(56) + 4, feet: px(TOP) - 18, tol: 6, pass: true }, { x: px(57), land: true }], 14);
      const there = await where();
      check('the player stands on the terrace', there.on && Math.abs(there.feet - TOP * TILE) < 2, JSON.stringify(there));
      check('the gem on the terrace is taken', await take('gem17', 12));
      await fly('back down onto the terrace', [{ x: px(57), land: true }], 8);
      // Every sprout stood where water lies or runs in the course of the five rooms, and flowered.
      const sprouts = await read(() => sluice.game.parts.filter((p) => p.kind === 'sprout').map((p) => `${p.id} ${p.open ? 'in flower' : 'shut, drunk ' + p.water.toFixed(2)}`));
      const blooms = await read(() => sluice.game.tally.blooms);
      check('every sprout is in flower', blooms.got === blooms.total, `${blooms.got} of ${blooms.total}: ${sprouts.join('; ')}`);
      await shot('6-terrace');
    },
  },
  {
    stage: "the pit's way up",
    async run({ read, teleport, waitGame, check, shot, byId, f1, steer, part, where }) {
      // A player who was not on the pan when it rose, set down on the ledge in the hall: the pan is up, the column under it is open to the pit, and there is no
      // way back to the pan. In by the hatch they fall to the pit's floor, walk east along its corridor onto the lift, and are carried up the terrace's
      // height to its top, with nothing done but the controls.
      await teleport(px(49) + 1, R * TILE - 14);
      await waitGame(1);
      const up = await read(() => ({ tilt: sluice.game.byId.scales5.tilt, ledge: sluice.game.player.onGround }));
      check('the pan is up, and the player is on the ledge in the hall', up.tilt <= 0.001 && up.ledge, JSON.stringify(up));
      await steer.holdUntil({ right: true }, `g.player.x + 5 > ${px(52)}`, 6);
      const fell = await steer.wait('g.player.onGround', 12);
      const foot = await where();
      check('through the hatch the player fell to the pit floor', fell.met && Math.abs(foot.feet - (R + 22 + 6) * TILE) < 2, JSON.stringify(foot));
      const walked = await steer.walkTo(px(61), 14);
      check('along the corridor the player walked onto the lift', walked.met, JSON.stringify(await where()));
      const rose = await steer.wait(`g.player.y + 14 <= ${TOP * TILE + 3}`, 60);
      check('the lift carried the player up to the top of the terrace', rose.met, JSON.stringify(await where()));
      await shot('7-lift');
      const exit = await steer.walkTo(byId.exit.x + 8, 20);
      check('the exit is walked to', exit.met || (await read(() => sluice.game.won)));
      const clock = await read(() => ({ gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', clock.gems.got === clock.gems.total, `${clock.gems.got} of ${clock.gems.total}${clock.left.length ? ', not ' + clock.left.join(' ') : ''}`);
      console.log(`  blooms: ${JSON.stringify(clock.blooms)}`);
      await shot('7-exit');
    },
  },
];
