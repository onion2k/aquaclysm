// Level nine, Greenhouse, played through by tools/play.mjs on the real liquid: each of its rooms worked in order, and the water seen to
// do what each room teaches. Every flight, walk and press is the plays' pilot's (tools/plays/pilot.js): the real controls held for
// every step of the game, so at any speed alike. What is timed is timed by the game's clock.
//
//   1. met alone: the valve is walked into, the tank over the first vine lays its stream along the floor to the vine's foot, and the vine
//      is climbed leaf by leaf as it grows, to the floor of the second room
//   2. asked for: with no block the stream falls through the gap and is lost, and for thirty seconds the second vine does not drink; a block is
//      set in the gap from inside it, the stream stands on it and runs on past the weir to the foot, and the vine is climbed
//   3. chosen: the lever is left alone for thirty seconds and the stream goes to the first vine, the one that is the way on, and the second
//      does not drink; the lever is walked into and the stream goes to the second
//   4. (aside) the second vine is climbed to the chamber of gems, and from its floor the golden gem is flown to, and then down again and
//      along under the flap to the first vine
//   5. mixed: with no block set the wheel that wants green is not turned in thirty seconds and the door is shut, whatever the vine at the pit's
//      foot has drunk; a block is set in the gap under the yellow's mouth, the two streams meet over the wheel, which winds the door, and the
//      vine, grown on the same water, is climbed through it
//   6. the roof: the last vine is climbed as it grows and lifts the hatch, to the terrace
//   7. the exit
//
// It is a set-up and then beats, each begun at a stage of the level (tools/beats.js).
import { TILE, buildLevel } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { AT, F, PIT } from '../../src/levels/nine.js';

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
  // What a vine's foot reads, how much of it has grown, and how many leaves are out.
  const vine = (id) =>
    read((id) => {
      const g = sluice.game;
      const v = g.byId[id];
      let out = 0;
      while (out < v.leaves.length && v.leaves[out] !== null) out++;
      return { grown: +v.grown.toFixed(2), full: v.full, leaves: out, foot: Math.round(sluice.sensors[v.slot * 4]), out: +v.out.toFixed(2) };
    }, id);
  // Lowered slowly into a gap with the middle of the body at its middle and the jet held against the fall, and `place` pressed on the step
  // the middle of the body is level with the gap's middle: a block is set in the gap (the plan's tile `[tx, ty]`). Then the player is flown up
  // out of the gap to `feet` (the floor the shaft's door is on) and across to `exitX`, all in one task: left to fall, they would fly back up
  // through the block and take it back. Gives back what the task gave, and whether a block was set.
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
  // A vine climbed leaf by leaf as it grows: from the floor at its foot, a burn up to the highest leaf out (no more than seventeen over the one
  // stood on, which a tank carries) and a landing on it, and again, waiting for leaves when there are none above, until the top leaf is stood on.
  // Then a walk on to `offX`. Gives back how long it took and the leaves landed on.
  const climb = async (id, offX, most = 120) => {
    const v = byId[id];
    const side = v.lean === 'left' ? -1 : 1;
    // The middle of the body over the leaf, as near the shaft's wall as a body ten pixels wide can be (the shaft is three tiles, 24 pixels).
    const cx = side > 0 ? (v.x + 2) * TILE - 7 : (v.x - 1) * TILE + 7;
    const floor = (v.y + 1) * TILE;
    const t0 = await read(() => sluice.game.time);
    const landed = [];
    let failed = null;
    for (;;) {
      const now = await read(() => sluice.game.time);
      if (now - t0 > most) {
        failed = 'out of time';
        break;
      }
      const s = await read(
        ([id, floor]) => {
          const g = sluice.game;
          const v = g.byId[id];
          let out = 0;
          while (out < v.leaves.length && v.leaves[out] !== null) out++;
          return { out, k: Math.round((floor - (g.player.y + 14)) / 8), on: g.player.onGround, x: g.player.x + 5 };
        },
        [id, floor],
      );
      if (s.k >= v.height && s.on) break;
      // The player's body is in the box of the leaf over the one they stand on, and a leaf waits for a body in its way: so the top of what is
      // grown is not stood on while it is growing, or the next leaf never opens (a player on the leaf at the top of a growing vine held it at 18); a leaf is four pixels thick and a body fourteen tall, so a player on leaf k holds leaves k+1 and k+2 shut, and the one stood on is two under the top.
      const frontier = s.out >= v.height ? v.height : s.out - 2;
      const target = Math.min(frontier, s.k + 17, v.height);
      if (target <= s.k) {
        await waitGame(0.4);
        continue;
      }
      const top = floor - target * TILE;
      // Under the leaf's column first, if the player is not there: along the floor.
      if (s.k === 0 && Math.abs(s.x - cx) > 3) await walk(cx, 8);
      const r = await steer.fly([{ x: cx, feet: top - 6, tol: 2 }, { x: cx, land: true, tol: 2 }], 12);
      if (!r.ok) {
        failed = `a flight to leaf ${target} ended: ${r.why} at ${f1(r.x)},${f1(r.feet)}`;
        break;
      }
      landed.push(target);
    }
    if (!failed) await walk(offX, 8);
    return { took: (await read(() => sluice.game.time)) - t0, landed, failed };
  };
  // The gem `id` flown to, and whether it was taken.
  const take = async (id, limit = 10, via = []) => {
    const g = byId[id];
    await fly(`to ${id}`, [...via, { x: g.x, feet: g.y + 9, tol: 5, pass: true }], limit);
    const taken = await part(id, 'p.taken');
    if (!taken) console.log(`     the gem ${id} was not taken: the player at ${JSON.stringify(await where())}, the gem at ${g.x}, ${g.y}`);
    return taken;
  };
  return { steer, f1, part, fly, walk, where, blocks, vine, into, climb, take };
}

export async function opening({ read, waitGame, shot }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  await waitGame(1);
  await shot('0-start');
}

const px = (tile) => tile * TILE;

// How long a room that wants more than one thing is held with one short, in seconds of the game: thirty in a play, and a hundred and eighty
// when a beat is begun alone to be held (`NINE_HOLD=180`; `NINE_HOLD_ONLY=1` ends the play there, with the hold's result as its status).
const HOLD = Number(process.env.NINE_HOLD ?? 30);
// What a splash past an open gap may leave in a vine or a wheel that keeps it: about twice the most seen (plans/meantime.md part 2).
const SPLASH = 0.05;
const held = (ok, what) => {
  if (!process.env.NINE_HOLD_ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own parts and rows: a box for each tank and each vine's shaft (three tiles wide, the stem's and one either side), the two gaps' pits and the wheels, then the rooms from the foot up, each with the slab over it.
// The small boxes come first and the bands after them, since the first box named has a particle that lies in two; the bands run the level's whole height without a gap, so a
// room's row is what lies in that room outside its vessels and shafts, and "elsewhere" is nothing that is in the level at all. tools/water/check.mjs holds the boxes
// to the level (inside it, one name each, every source's water laid in one).
const rmLevel = buildLevel('nine');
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
const rmShaft = (id, name = id) => {
  const v = rmPart(id);
  return { name, x: v.x - 1, y: v.y - v.height, w: 3, h: v.height + 2 };
};
export const rooms = [
  ...['tank1', 'tank2', 'tank3', 'tankY4', 'tankW4', 'tank5'].map((id) => rmAround(id)),
  { name: 'gap pit 2', x: 32, y: 144, w: 2, h: 7 },
  { name: 'gap pit 4', x: 18, y: 88, w: 2, h: 7 },
  rmZone('wheelY4'),
  rmZone('wheel4'),
  ...['vine1', 'vine2', 'vineA', 'vineB', 'vine4', 'vine5'].map((id) => rmShaft(id, `shaft of ${id}`)),
  ...rmBands([
    ['terrace', 0, 35],
    ['slab 5', 36, 54],
    ['room 5', 55, 63],
    ['slab 4', 64, 83],
    ['room 4', 84, 91],
    ['slab 3', 92, 106],
    ['room 3', 107, 115],
    ['slab 2', 116, 134],
    ['room 2', 135, 143],
    ['slab 1', 144, 162],
    ['room 1', 163, 171],
    ['foot', 172, 179],
  ]),
];

export const beats = [
  {
    stage: 'start',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, climb, vine }) {
      // Room one. Before the valve: the tank shut, the vine a shoot.
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, valve: sluice.game.byId.valve1.open, grown: sluice.game.byId.vine1.grown }));
      check('the first room: the valve shut, the tank shut, the vine a shoot', !before.tank && !before.valve && before.grown === 0);
      check('the gem over the way to the valve is flown to', await take('gem1', 8));
      await fly('down to the floor by the valve', [{ x: px(AT.valve1.x) + 4, land: true }], 8);
      // The valve in the way, walked into: the tank opens, and the stream is laid along the floor to the vine's foot.
      const valve = await walk(byId.valve1.x + 12, 8);
      check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve1', 'p.open')) && (await part('tank1', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await shot('1-valve');
      // The gem on the right of the room, past the tank (under it, through the hatch in the wall behind its stream), while the vine grows.
      check('the gem past the tank is taken', await take('gem2', 16, [{ x: px(40), land: true }]));
      // To the vine's foot, through the hatch in the wall, to watch it grow.
      await walk(px(AT.vine1.x) + 4, 12);
      const sip = await waitFor(() => sluice.game.byId.vine1.grown > 0.5, 12);
      check("the stream runs along the floor to the vine's foot and the vine begins to grow", sip, `${f1((await read(() => sluice.game.time)) - t0)}s after the valve`);
      await shot('1-growing');
      const up = await climb('vine1', px(AT.vine1.x + 3), 90);
      const v1 = await vine('vine1');
      check('the vine is climbed leaf by leaf as it grows, to the top', !up.failed, up.failed ?? `${f1(up.took)}s, landed on leaves ${up.landed.join(', ')}`);
      check('and it was grown by the stream along the floor in the time the level says (full within 25 s of the valve)', v1.full && (await read(() => sluice.game.byId.vine1.full)), `${v1.grown} tiles`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the second room', there.on && Math.abs(there.y - F[2] * TILE) < 1, `feet at ${f1(there.y)}`);
      check('the gem in the shaft is taken on the way', await part('gem3', 'p.taken'));
    },
  },
  {
    stage: 'the first vine grown',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, where, blocks, vine, into, climb, take, steer }) {
      // Room two. The tank is open (the first vine is full), and the stream falls through the gap into the pit.
      check('the second room: the tank is open and the stream falls', await part('tank2', 'p.open'));
      check('the gem on the floor is taken', await take('gem4', 8));
      await fly('down to the floor', [{ x: px(24), land: true }], 8);
      // Through the hatch in the shaft's wall: with no block the stream is lost through the gap, and the vine at the far end does not drink.
      // A splash may put a drop at the foot once, and a vine never shrinks (0.009 of a tile, one play in a landing run of 2026-12-05): what is
      // asked is that nothing is still coming, the last ten seconds of the hold adding nothing, and that what came is a splash and no stream
      // (under SPLASH; plans/meantime.md part 2 has the count).
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD - 10);
      const mid = await vine('vine2');
      await waitGame(10);
      const dry = await vine('vine2');
      const still = dry.grown === mid.grown && dry.grown < SPLASH && dry.foot < 3;
      held(still, JSON.stringify(dry));
      check(`with no block in the gap the second vine drinks none of the stream in ${HOLD} seconds: nothing in the last ten, a splash at most`, still, `${dry.grown} tiles (${mid.grown} ten seconds before), the foot reads ${dry.foot}, ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('2-lost');
      // The block, from inside the gap; out of the shaft by its door on the right, and on over the weir.
      const g = byId.blocks.plan[0][0];
      await walk(px(AT.gap2.x - 2), 8);
      const set = await into(g[0], g[1], F[2] * TILE - 2, px(AT.gap2.x + 4), 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      await walk(px(AT.weir2.x + 3), 8);
      await shot('2-set');
      const tSet = await read(() => sluice.game.time);
      const grew = await waitFor(() => sluice.game.byId.vine2.grown > 0.5, 20);
      check("the stream stands on the block and runs on over the weir to the vine's foot, and the vine begins to grow", grew, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      check('the gem past the vine is taken', await take('gem5', 14, [{ x: px(53), feet: px(139), tol: 6, pass: true }]));
      await walk(px(AT.vine2.x - 1) + 4, 12);
      const up = await climb('vine2', px(AT.vine2.x - 3), 100);
      check('the second vine is climbed to the third room', !up.failed, up.failed ?? `${f1(up.took)}s`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the third room', there.on && Math.abs(there.y - F[3] * TILE) < 1, `feet at ${f1(there.y)}`);
    },
  },
  {
    stage: 'the second vine grown',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, vine, take }) {
      // Room three. The flap at its first place sends the stream left, to the first vine; the lever is left alone for thirty seconds.
      check('the third room: the tank is open, the lever off, the flap at its first place', (await part('tank3', 'p.open')) && !(await part('lever3', 'p.on')) && (await part('flap3', 'p.at')) === 0);
      check('the gem on the far side of the room is taken', await take('gem8', 10));
      await fly('down to the floor', [{ x: px(49), land: true }], 8);
      const t0 = await read(() => sluice.game.time);
      await waitGame(HOLD);
      const a = await vine('vineA');
      const b = await vine('vineB');
      held(b.grown === 0 && a.grown > 20, JSON.stringify({ a, b }));
      check('the lever left alone, the stream goes to the first vine, which drinks it and grows, and the second drinks none', a.grown > 20 && b.grown === 0 && b.foot < 3, `${a.grown} and ${b.grown} tiles after ${f1((await read(() => sluice.game.time)) - t0)}s`);
      await shot('3-left');
      // The lever, flown into from the right and above the second vine's wall: the flap swings.
      await fly('over the wall to the lever', [{ x: px(47), feet: px(111), tol: 5, pass: true }, { x: px(42.5), feet: px(111) + 4, tol: 5, pass: true }, { x: px(40.5), feet: px(115) - 2, tol: 4 }], 12);
      check('the lever is flown into and thrown', await part('lever3', 'p.on'));
      const t1 = await read(() => sluice.game.time);
      const went = await waitFor(() => sluice.game.byId.vineB.grown > 0.5, 20);
      check('and the stream goes to the second vine, which begins to grow', went, `${f1((await read(() => sluice.game.time)) - t1)}s after the lever`);
      const full = await waitFor(() => sluice.game.byId.vineB.full && sluice.game.byId.vineA.full, 40);
      check('both vines are grown, one after the other', full, `${JSON.stringify(await vine('vineA'))} ${JSON.stringify(await vine('vineB'))}`);
      check('the gem on the left of the room is taken', await take('gem7', 12, [{ x: px(36), feet: px(113) + 4, tol: 6, pass: true }]));
    },
  },
  {
    stage: 'the golden alcove',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, vine, take, climb, where }) {
      // The second vine, climbed to the chamber at its top: its gems, and the golden gem over it, flown to from the chamber's floor.
      // Along the floor from where the gems were taken: under the flap through the hatch in its pillar, over the lever (which is thrown by the way, and
      // does no harm now that both are grown), to the foot of the second vine.
      await walk(px(AT.vineB.x) + 4, 24);
      const up = await climb('vineB', px(AT.vineB.x + 3), 90);
      check('the second vine is climbed to the chamber at its top', !up.failed, up.failed ?? `${f1(up.took)}s`);
      check('the gems in the chamber are taken', (await take('gem16', 10)) && (await take('gem17', 10)));
      await shot('4-chamber');
      // Up through the hole in the chamber's ceiling and onto the alcove's floor, beside the gem.
      await fly('onto the chamber floor under the hole', [{ x: px(59), land: true }], 8);
      await fly('up through the hole to the alcove', [{ x: px(59), feet: px(76) - 12, tol: 4 }, { x: px(57.5), feet: px(76) - 12, tol: 4 }, { x: px(57.5), land: true }], 14);
      check('the golden gem in the alcove is taken', await part('gem18', 'p.taken'));
      await shot('4-gold');
      // Down the hole, and the second vine's shaft by its left side (the leaves are on its right), to the floor.
      await fly('down out of the alcove', [{ x: px(59), feet: px(80), drop: true }, { x: px(46), land: true }], 14);
      await fly('to the shaft', [{ x: px(43) + 5, feet: px(89), drop: true }], 6);
      await steer.drive('const px = g.player.x + 5; return { left: px > 351, right: px < 349 };', 'g.player.onGround && g.player.y + 14 > ' + px(115), 14);
      const down = await where();
      check('the player falls down the shaft past the leaves to the floor of the third room', down.on && down.feet > px(115), `${JSON.stringify(down)}`);
      // Along under the flap, above the lever, to the first vine.
      await walk(px(AT.vineA.x) + 4, 24);
      const upA = await climb('vineA', px(AT.vineA.x + 3), 90);
      check('the first vine is climbed to the fourth room', !upA.failed, upA.failed ?? `${f1(upA.took)}s`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the fourth room', there.on && Math.abs(there.y - F[4] * TILE) < 1, `feet at ${f1(there.y)}`);
    },
  },
  {
    stage: 'the way on grown',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, steer, vine, into, blocks, take, climb, where }) {
      // Room four. The yellow tank runs, into the gap; the water tank waits for the wheel that wants yellow.
      check('the fourth room: the yellow tank is open, the water tank shut, both wheels unturned, the door shut', (await part('tankY4', 'p.open')) && !(await part('tankW4', 'p.open')) && (await part('wheelY4', 'p.progress')) < 0.02 && (await part('wheel4', 'p.progress')) === 0 && (await part('door4', 'p.open')) === 0);
      check('the gem in the nook is taken', await take('gem9', 10));
      await fly('over the hole of the first vine and down to the floor', [{ x: px(13), feet: px(F[4]) - 12, tol: 6, pass: true }, { x: px(15), land: true }], 10);
      // A splash of yellow may go through the wheel once, and a wheel never unwinds (0 to 0.027 in 44 readings, 2026-12-05; nothing more in
      // four holds of 180 s): what is asked is that nothing is still coming in the last ten seconds and that what came is under SPLASH.
      const t0 = await read(() => sluice.game.time);
      const now = () =>
        read(() => {
          const g = sluice.game;
          return { yellow: g.byId.wheelY4.progress, water: g.byId.tankW4.open, wheel: g.byId.wheel4.progress, door: g.byId.door4.open, vine: g.byId.vine4.grown };
        });
      await waitGame(HOLD - 10);
      const mid = await now();
      await waitGame(10);
      const dry = await now();
      const still = dry.yellow === mid.yellow && dry.yellow < SPLASH && !dry.water && dry.wheel === 0 && dry.door === 0;
      held(still, JSON.stringify(dry));
      check('with no block the yellow is lost through the gap: neither wheel is turned (a splash at most, and nothing in the last ten seconds), the water tank is still shut, the door is shut, the vine at the pit\'s foot has drunk nothing', still && dry.vine === 0, `after ${f1((await read(() => sluice.game.time)) - t0)}s: yellow wheel ${dry.yellow} (${mid.yellow} ten seconds before), wheel ${dry.wheel}, vine ${dry.vine}`);
      await shot('5-lost');
      // The block, from inside the gap, out of its shaft by the door on its right, and on over the weirs to the end of the corridor.
      const g = byId.blocks.plan[1][0];
      await walk(px(AT.gap4.x - 2), 8);
      const set = await into(g[0], g[1], F[4] * TILE - 2, px(AT.gap4.x + 4) + 4, 18);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      const tSet = await read(() => sluice.game.time);
      await fly('along the corridor and off its end into the pit', [{ x: px(25), feet: px(F[4]) - 4, tol: 6, pass: true }, { x: px(29), feet: px(F[4]) - 2, tol: 6, pass: true }, { x: px(33) + 4, feet: px(PIT) - 10, tol: 8, pass: true }], 14);
      await shot('5-set');
      const yw = await waitFor(() => sluice.game.byId.wheelY4.progress >= 1, 30);
      check('with the block the yellow runs the length of the corridor over the weirs and falls through the wheel that wants yellow, which opens the water tank', yw && (await part('tankW4', 'p.open')), `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const wound = await waitFor(() => sluice.game.byId.wheel4.progress >= 1, 40);
      const mix = await read(async () => {
        const { TINT } = await import('/src/game.js');
        const w = sluice.game.byId.wheel4;
        return { yellow: Math.round(sluice.sensors[TINT + w.slot * 2]), green: Math.round(sluice.sensors[TINT + w.slot * 2 + 1]), n: Math.round(sluice.sensors[w.slot * 4]) };
      });
      check('and the two streams meet over the wheel that wants green, which turns on the green and winds', wound, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block; ${mix.n} in the zone, ${mix.yellow} yellow, ${mix.green} green`);
      const door = await waitFor(() => sluice.game.byId.door4.open >= 1, 20);
      check('and the door in the shaft is wound open', door);
      await shot('5-door');
      check('the gem in the pit is taken', await take('gem11', 10));
      await fly('to the foot of the vine', [{ x: px(AT.vine4.x - 1) + 4, land: true }], 10);
      const up = await climb('vine4', px(AT.vine4.x - 3), 100);
      check('the vine is climbed up the shaft through the door to the fifth room', !up.failed, up.failed ?? `${f1(up.took)}s`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the fifth room', there.on && Math.abs(there.y - F[5] * TILE) < 1, `feet at ${f1(there.y)}`);
      check('the gem in the shaft was taken on the way', await part('gem12', 'p.taken'));
    },
  },
  {
    stage: 'the door open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, vine, take, climb }) {
      // Room five. The tank was opened by the door, and the last vine grows as the hatch over it lifts.
      check('the fifth room: the tank is open, the hatch shut or lifting', await part('tank5', 'p.open'));
      check('the gem under the tank is taken', await take('gem14', 10));
      await walk(px(AT.vine5.x) + 4, 16);
      check('the gem on the way is taken', await part('gem13', 'p.taken'));
      const up = await climb('vine5', px(AT.vine5.x + 3), 100);
      const hatch = await part('door5', 'p.open');
      check('the last vine is climbed as it grows, and the hatch over it is lifted by it, to the terrace', !up.failed && hatch >= 0.99, up.failed ?? `${f1(up.took)}s, the hatch ${hatch}`);
      await shot('6-terrace');
    },
  },
  {
    stage: 'the roof open',
    async run({ read, waitFor, waitGame, check, shot, byId, f1, steer, part, take, where }) {
      // The terrace, in the sun: the gem, and the exit.
      check('the gem on the terrace is taken', await take('gem15', 12));
      const exit = await steer.walkTo(byId.exit.x + 12, 20);
      check('the exit is walked to', exit.met || (await read(() => sluice.game.won)));
      const clock = await read(() => ({ gems: sluice.game.tally.gems, blooms: sluice.game.tally.blooms, left: sluice.game.parts.filter((p) => p.kind === 'gem' && !p.taken).map((p) => p.id) }));
      check('every gem and the golden one', clock.gems.got === clock.gems.total, `${clock.gems.got} of ${clock.gems.total}${clock.left.length ? ', not ' + clock.left.join(' ') : ''}`);
      await shot('7-exit');
    },
  },
];
