// Level seventeen, Sluice: its play, played through by tools/play.mjs on the real liquid (stage B: the first room). Every flight, walk and press is the plays' pilot's
// (tools/plays/pilot.js), the real controls held for every step of the game, so at any speed alike. What is timed is timed by the game's clock.
//
//   1. a gap and a block, a vine   the valve opens the first tank, whose stream comes out of the pocket's slot and, with no block in the gap, falls through it and goes
//                                  home; a block is set from inside the gap, the stream runs on over the weir to the vine's foot, and the vine is climbed to the second cave
import { TILE } from '../../src/level.js';
import { pilotFor } from './pilot.js';
import { RULE } from './walking.js';
import { AT, F, BOX, RISE4, TOWER } from '../../src/levels/seventeen.js';

// The boxes tools/water.mjs bins the water into, in tiles: the great tank, then for each room its tank, its shelf A, its shelf B, its pocket and its cave, then the foot.
export const rooms = [
  { name: 'tankG', x: 21, y: 16, w: 12, h: 8 },
  ...[5, 4, 3, 2, 1].flatMap((k) => {
    const f = F[k];
    return [
      { name: `tank${k}`, x: 5, y: f - 25, w: 11, h: 7 },
      { name: `A${k}`, x: 6, y: f - 17, w: 15, h: 5 },
      { name: `B${k}`, x: 6, y: f - 10, w: 17, h: 5 },
      { name: `pocket${k}`, x: 17, y: f - 3, w: 6, h: 3 },
      ...(k === 2 ? [{ name: 'c2board', x: 25, y: f - 9, w: 4, h: 9 }, { name: 'c2mouth', x: 29, y: f - 9, w: 6, h: 9 }, { name: 'c2hole', x: 35, y: f - 9, w: 3, h: 9 }, { name: 'lock2', x: 54, y: F[3], w: 4, h: f - F[3] }] : []),
      ...(k === 3 ? [{ name: 'c3tunnel', x: 25, y: f - 3, w: 9, h: 3 }, { name: 'well3', x: 36, y: 109, w: 6, h: 9 }, { name: 'c3lift', x: 46, y: F[4], w: 4, h: f - F[4] }] : []),
      { name: `cave${k}`, x: 25, y: f - 9, w: 37, h: 9 },
    ];
  }),
  { name: 'foot', x: 2, y: 167, w: 27, h: 10 },
];

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read });
  const f1 = (v) => v.toFixed(1);
  const part = (id, pick) => read(([id, pick]) => new Function('p', `return ${pick};`)(sluice.game.byId[id]), [id, pick]);
  // A flight, a walk or a drive that ran out of time is said where it ran out and counted: each beat ends by `finished`, which fails if any did (a wait whose answer is thrown away goes on as if it came).
  const unfinished = [];
  const finished = (check) => {
    const n = unfinished.splice(0);
    check('every flight, walk and drive of the beat came to what it was for', n.length === 0, n.join('; '));
  };
  const fly = async (name, points, limit = 12) => {
    const r = await steer.fly(points, limit);
    if (!r.ok) unfinished.push(`${name}: point ${r.i + 1} of ${points.length} (${r.why})`);
    if (!r.ok) console.log(`     the pilot did not finish "${name}": point ${r.i + 1} of ${points.length}, at ${f1(r.x)},${f1(r.feet)} after ${f1(r.t)}s (${r.why})`);
    return r;
  };
  const walk = async (x, most = 10) => {
    const r = await steer.walkTo(x, most);
    if (!r.met) unfinished.push(`walk to ${Math.round(x)}: ${f1(r.x)} after ${f1(r.t)}s`);
    return r;
  };
  const drive = async (body, until, most, a) => {
    const r = await steer.drive(body, until, most, a);
    if (!r.met) unfinished.push(`drive until ${until.slice(0, 50)}: out of time at ${f1(r.t)}s`);
    return r;
  };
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
  // The controls that bring the middle of the body to `cx` and hold it, steered towards a speed that falls off as the place nears (twelve's).
  const over = (cx) => `const want = Math.max(-85, Math.min(85, (${cx} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3`;
  // Up the second lock from the floor of its room: in by its door, floated up with the jet off until the tank is full, burnt out of the top over the third cave's floor and landed at `outX`.
  const rise = async (outX, tiles = 8) => {
    const x0 = AT.lock2.x;
    const cx = (x0 + 2) * TILE;
    await walk((x0 - 1) * TILE + 2, 12);
    const top = F[3] * TILE - 18;
    const floated = await steer.drive(`${over(cx)} };`, `g.player.y + 14 <= ${F[2] * TILE - tiles * TILE} && g.player.fuel >= 0.99`, 40);
    const surface = await where();
    if (!floated.met) console.log(`     the water did not carry the player ${tiles} tiles up the lock in ${f1(floated.t)}s: ${JSON.stringify(await where())}`);
    // The burn afloat climbs less than one from a floor: it is begun at the surface and ends in the recess in the shaft's east wall, 24 tiles over the floor, where the tank fills; then the last four.
    const rec = (F[3] + 4) * TILE;
    const rx = (x0 + 4) * TILE;
    const first = await steer.drive(`arg.f = g.player.fuel; const feet = g.player.y + 14; if (g.player.x + 5 > ${rx + 3}) return { right: true }; if (feet <= ${rec - 4}) return { right: true, jet: feet > ${rec - 8} || g.player.vy > 30 }; ${over(cx)}, jet: true };`, `g.player.onGround && g.player.x + 5 > ${rx + 5}`, 25, { f: 1 });
    const fuelLanding = first.arg?.f;
    await waitGame(3);
    const up = await steer.drive(`arg.f = g.player.fuel; if (g.player.x + 5 > ${rx - 3}) return { left: true }; ${over(cx)}, jet: true };`, `g.player.y + 14 <= ${top} || g.player.fuel <= 0`, 20, { f: 1 });
    const r = await fly('out of the lock', [{ x: outX, feet: F[3] * TILE - 14, tol: 8 }, { x: outX, land: true }], 20);
    const landed = await where();
    return { ok: first.met && up.met && r.ok, floated, up, tilesUp: +((F[2] * TILE - surface.feet) / TILE).toFixed(1), fuel: landed.fuel, fuelAtTop: up.arg?.f, fuelLanding };
  };
  return { steer, drive, finished, f1, part, fly, walk, where, blocks, vine, into, climb, take, rise };
}


const px = (tile) => tile * TILE;

// How long a room that wants more than one thing is held with one short, in seconds of the game: thirty in a play, and a hundred and eighty when a beat is begun alone to be
// held (`SEVENTEEN_HOLD=180`; `SEVENTEEN_HOLD_ONLY=1` ends the play there, with the hold's result as its status).
const HOLD = Number(process.env.SEVENTEEN_HOLD ?? 30);
// SEVENTEEN_SPEND=1: room one's three blocks are all spent on the cave's floor before the block is set in the gap (a press with none in hand brings the oldest).
const SPEND = !!process.env.SEVENTEEN_SPEND;
const held = (ok, what) => {
  if (!process.env.SEVENTEEN_HOLD_ONLY) return;
  console.log(`HELD ${HOLD}s: ${ok ? 'nothing opened' : 'SOMETHING OPENED'}: ${what}`);
  process.exit(ok ? 0 : 1);
};

export const beats = [
  {
    stage: 'start',
    async run({ finished, drive, read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, take, climb, vine, into, blocks, where }) {
      // Room one. Before the valve: the tank shut, the vine a shoot.
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, valve: sluice.game.byId.valve1.open, grown: sluice.game.byId.vine1.grown }));
      check('the first room: the valve shut, the tank shut, the vine a shoot', !before.tank && !before.valve && before.grown === 0);
      check('the first gem is taken', await take('gem1', 8));
      check('the second gem, past the vine, is taken', await take('gem2', 10));
      const fl = F[1] * TILE;
      console.log('     after gems: ' + JSON.stringify(await where()));
      await fly('down to the floor by the valve', [{ x: px(44), land: true }], 10);
      const valve = await walk(byId.valve1.x + 12, 10);
      check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve1', 'p.open')) && (await part('tank1', 'p.open')), `${f1(valve.t)}s`);
      const t0 = await read(() => sluice.game.time);
      await shot('1-valve');
      // No block: the stream falls through the gap and goes home, and the vine drinks none of it.
      await waitGame(HOLD);
      const dry = await vine('vine1');
      held(dry.grown < 1.5, JSON.stringify(dry));
      check(`with no block in the gap the vine drinks none of the stream in ${HOLD} seconds`, dry.grown < 1.5 && dry.foot < 12, `${dry.grown} tiles, the foot reads ${dry.foot}, ${f1((await read(() => sluice.game.time)) - t0)}s after the valve`);
      await shot('1-lost');
      if (SPEND) {
        // All three blocks spent in the wrong places, on the cave's floor (one east of the vine, two by the stream's mouth), anywhere a player can stand: a press with none in hand brings the oldest to where they are.
        for (const x of [57, 28, 26]) {
          await fly(`to the floor at ${x}`, [{ x: px(x) + 8, feet: fl - 24, tol: 8, pass: true }, { x: px(x) + 8, land: true, tol: 4 }], 20);
          await drive('arg.n = (arg.n ?? 0) + 1; return { place: arg.n === 3 };', 'arg.n >= 8', 3, {});
        }
        const spent = await blocks();
        check('SPEND: all three blocks are set on the floor, none in hand', spent.length === 3, JSON.stringify(spent));
        await waitGame(2);
      }
      // The block, from inside the gap, and on over the weir to the vine's foot.
      const g = byId.blocks.plan[0][0];
      console.log('     before the hop: ' + JSON.stringify(await where()));
      await fly('over the vine and the weir to the gap', [{ x: px(AT.weir1.x + 2), feet: fl - 22, tol: 6, pass: true }, { x: px(AT.gap1.x + 1), feet: fl - 16, tol: 2 }], 14);
      console.log('     after the hop: ' + JSON.stringify(await where()));
      const set = await into(g[0], g[1], fl - 2, px(AT.gap1.x + 2) + 4, 18);
      if (!set.set) console.log(`     no block: the player at ${JSON.stringify(await where())} after ${f1(set.t)}s`);
      check('a block is set in the gap from inside it, and the plan names that place', set.set && (await blocks()).some(([x, y]) => x === g[0] && y === g[1]), `${JSON.stringify(await blocks())}`);
      await fly('over the weir to the vine', [{ x: px(AT.weir1.x) + 4, feet: fl - 26, tol: 6, pass: true }, { x: px(AT.vine1.x - 2) + 4, land: true }], 12);
      await shot('1-set');
      const tSet = await read(() => sluice.game.time);
      const grew = await waitFor(() => sluice.game.byId.vine1.grown > 2, 40);
      check("the stream stands on the block and runs on over the weir to the vine's foot, and the vine begins to grow", grew, `${f1((await read(() => sluice.game.time)) - tSet)}s after the block`);
      const up = await climb('vine1', px(AT.vine1.x + 2), 120);
      check('the vine is climbed leaf by leaf as it grows, to the second cave', !up.failed, up.failed ?? `${f1(up.took)}s, landed on leaves ${up.landed.join(', ')}`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the second cave', there.on && Math.abs(there.y - F[2] * TILE) < 1, `feet at ${f1(there.y)}`);
      await waitGame(4);
      check('the gem in the second cave is taken', await take('gem3', 12, [{ x: px(41), feet: F[2] * TILE - 26, tol: 6, pass: true }]));
      finished(check);
    },
  },
  {
    stage: 'the first vine grown',
    async run({ finished, drive, read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, where, rise, steer }) {
      // Room two. A board across the stream, held by a crate on its treadle. Before the valve the tank, the board and the plate are shut.
      const fl = F[2] * TILE;
      const st = () => read(() => ({ tank: sluice.game.byId.tank2.open, valve: sluice.game.byId.valve2.open, board: sluice.game.byId.board2.open, plate: sluice.game.byId.plate2.out, lock: +sluice.game.byId.float2.level.toFixed(2), crate: +sluice.game.byId.crate2.x.toFixed(1) }));
      const before = await st();
      check('the second room: the board shut, the plate unpressed, the crate where it lay (the valve is on the landing: opened as they stepped off the vine)', before.board === 0 && before.plate === 0 && before.crate === 356, JSON.stringify(before));
      if (!before.valve) {
        const valve = await walk(byId.valve2.x + 8, 8);
        check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve2', 'p.open')), `${f1(valve.t)}s`);
      }
      await shot('2-valve');
      // With the crate where it lay the plate is not pressed and the board stays shut: the stream stands behind it and goes home.
      await waitGame(HOLD);
      const shut = await st();
      held(shut.board === 0 && shut.plate === 0 && shut.lock < 0.3, JSON.stringify(shut));
      check(`the crate where it lay, the plate is not pressed, the board is shut and the lock is low after ${HOLD} seconds`, shut.tank && shut.board === 0 && shut.plate === 0 && shut.lock < 0.3, JSON.stringify(shut));
      // The wrong way, on purpose: set down on the plate and walked east, the crate is shoved as far as it goes, flush against the lock's low hatch, and the board stays shut.
      await fly('over the wall onto the plate', [{ x: px(41), feet: fl - 26, tol: 6, pass: true }, { x: px(42) + 4, land: true, tol: 6 }], 14);
      await walk(px(51), 14);
      const wrong = await st();
      check("the crate shoved east is flush against the lock's low hatch and the board is shut", wrong.crate > px(51) + 4 && wrong.board === 0, JSON.stringify(wrong));
      // And put right: in by the upper hatch, down to the shaft's floor, and west through the low one, shoving the crate back to the plate.
      await fly('up to the lock\'s upper hatch', [{ x: px(51), feet: fl - 52, tol: 6, pass: true }, { x: px(52), land: true, tol: 4 }], 20);
      await walk(px(55), 8);
      const inside = await where();
      check('the player is inside the lock by the upper hatch, walked in from the ledge', inside.x > px(54), JSON.stringify(inside));
      await waitFor(() => sluice.game.player.onGround && sluice.game.player.y + 14 > 1090, 6);
      // What stood behind the board while the player stood on the plate came through and part-filled the lock, so the way along its floor is a dive (the down burn), west through the low hatch.
      const west = await steer.drive('return { left: true, down: g.player.wet > 0.2 && g.player.y + 14 < '+(fl-2)+' };', `g.byId.crate2.x <= ${px(41) + 2}`, 24);
      check('the dive west through the low hatch ends with the crate against the plate\'s wall', west.met, `${f1(west.t)}s`);
      await walk(px(51), 10);
      await waitGame(2);
      const after = await st();
      check('the crate is shoved west onto the plate, flush against the wall, and the plate is pressed', after.plate > 0.9 && after.crate < px(41) + 4 && after.crate > px(41) - 2, JSON.stringify(after));
      check('and the board is up', after.board > 0.99, `${after.board}`);
      await shot('2-board');
      // The pipe lays the stream at the lock's foot: the lock fills to its float's line.
      const t1 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.float2.level >= 0.85, 90);
      const lv = await read(() => +sluice.game.byId.float2.level.toFixed(2));
      check("the pipe lays the stream at the lock's foot and the lock fills to its line", full, `${lv} of its box ${f1((await read(() => sluice.game.time)) - t1)}s after the board`);
      await shot('2-lock');
      const up = await rise(px(45), Math.floor(BOX * 0.7));
      check('the lock is floated up and the player is burnt out of its top onto the third cave, with 0.2 of the tank or more at the recess and at the top', up.ok && (up.fuelLanding ?? 0) >= 0.2 && (up.fuelAtTop ?? 0) >= 0.2, `the burn began ${up.tilesUp} tiles over the floor, ${f1(up.floated.t)}s afloat; fuel left landing in the recess ${up.fuelLanding === undefined ? '?' : up.fuelLanding.toFixed(2)} and at the top of the last hop ${up.fuelAtTop === undefined ? '?' : up.fuelAtTop.toFixed(2)}${up.ok ? '' : ' ' + JSON.stringify(await where())}`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the third cave', there.on && Math.abs(there.y - F[3] * TILE) < 1, `feet at ${f1(there.y)}`);
      finished(check);
    },
  },
  {
    stage: 'the second lock filled',
    async run({ finished, drive, read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, where, steer, take }) {
      // Room three. A plug of ice in a roofed tunnel stops the stream, which goes home; melted from the mouth with the jet lit, the stream runs into the well, which raises the lift.
      const fl = F[3] * TILE;
      const st = () => read(() => ({ tank: sluice.game.byId.tank3.open, valve: sluice.game.byId.valve3.open, plug: +sluice.game.byId.plug3.out.toFixed(2), well: +sluice.game.byId.well3.out.toFixed(2), lift: +sluice.game.byId.lift3.out.toFixed(2) }));
      const before = await st();
      check('the third room: the plug standing, the well empty, the lift down', before.plug === 0 && before.well === 0 && before.lift === 0, JSON.stringify(before));
      const g4 = await take('gem4', 12);
      await fly('down to the floor to refuel', [{ x: px(51), land: true, tol: 8 }], 10);
      await waitGame(3);
      const g5 = await take('gem5', 12, [{ x: px(56), feet: fl - 30, tol: 8, pass: true }]);
      check('the gems in the third cave are taken', g5 && g4);
      await fly('down by the valve', [{ x: px(60), land: true, tol: 4 }], 14);
      if (!(await st()).valve) {
        const valve = await walk(byId.valve3.x + 12, 10);
        check('the valve is walked into and opens, and the tank with it', valve.met && (await part('valve3', 'p.open')) && (await part('tank3', 'p.open')), `${f1(valve.t)}s`);
      }
      await waitGame(4);
      // The plug standing, the stream goes home behind it and the well drinks none of it.
      await waitGame(HOLD);
      const shut = await st();
      held(shut.plug === 0 && shut.well < 0.05, JSON.stringify(shut));
      check(`the plug standing, the well is empty after ${HOLD} seconds`, shut.plug === 0 && shut.well < 0.05, JSON.stringify(shut));
      // Over the pit to the tunnel's mouth, and into the plug with the jet lit.
      await fly('over the well to the tunnel mouth', [{ x: px(47), feet: fl - 26, tol: 8, pass: true }, { x: px(38), feet: fl - 26, tol: 8, pass: true }, { x: px(34) + 4, land: true, tol: 5 }], 24);
      await waitGame(3);
      const melt = await steer.drive('return { left: true, jet: k % 20 < 8 };', `g.player.x + 5 < ${px(AT.plug3.x)} || t > 25`, 28);
      await waitGame(1);
      const burnt = await st();
      check('the plug is walked into with the jet lit and melts, all of it as the player goes', melt.met && burnt.plug > 0.9, `${JSON.stringify(burnt)} in ${f1(melt.t)}s`);
      await shot('3-melted');
      const t1 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.well3.out > 0.3, 90);
      check('the stream runs into the well and it fills', full, `${JSON.stringify(await st())} ${f1((await read(() => sluice.game.time)) - t1)}s after the melt`);
      await waitGame(6);
      // The lift: on it, up as far as the well takes it, and a burn out of the shaft onto the fourth cave's floor.
      await fly('out of the tunnel to the lift', [{ x: px(38), feet: fl - 34, tol: 8, pass: true }, { x: px(44), feet: fl - 34, tol: 8, pass: true }, { x: px(48), land: true, tol: 3 }], 24);
      await waitGame(6);
      const risen = await st();
      check('the lift rises with the player aboard', risen.lift > 0.2, JSON.stringify(risen));
      const cx = px(48);
      const burn = await steer.drive(`const want = Math.max(-60, Math.min(60, (${cx} - (g.player.x + 5)) * 6)); if (g.player.y + 14 <= ${F[4] * TILE}) return { right: true, jet: true }; return { left: g.player.vx > want + 3, right: g.player.vx < want - 3, jet: true };`, `g.player.y + 14 <= ${F[4] * TILE - 18} || g.player.fuel <= 0`, 20);
      const out = await fly('out of the lift shaft', [{ x: px(42), feet: F[4] * TILE - 14, tol: 8 }, { x: px(42), land: true }], 20);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the floor of the fourth cave', burn.met && out.ok && there.on && Math.abs(there.y - F[4] * TILE) < 1, `feet at ${f1(there.y)} ${JSON.stringify(await st())}`);
      finished(check);
    },
  },
  {
    stage: 'the third lift raised',
    async run({ finished, drive, read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, where, take, steer }) {
      // Room four. The stream is yellow and runs to a pit with a wheel that wants green; the water is a small tank over the cave whose stream falls into the same pit.
      const fl = F[4] * TILE;
      const st = () => read(() => ({ water: sluice.game.byId.tank4.open, yellow: sluice.game.byId.tankY4.open, wheel: +sluice.game.byId.wheel4.progress.toFixed(3) }));
      const before = await st();
      check('the fourth room: the wheel that wants green stands', before.wheel === 0, JSON.stringify(before));
      check('the gems in the fourth cave are taken', (await take('gem7', 12)) && (await take('gem6', 12)));
      await fly('down by the valves', [{ x: px(43), land: true, tol: 8 }], 12);
      await waitGame(3);
      if (!(await st()).water) {
        const v = await walk(byId.valve4.x + 12, 10);
        check('the water valve is walked into and opens', v.met && (await part('tank4', 'p.open')), `${f1(v.t)}s`);
      }
      // Water alone: the stream goes down the pit and the wheel, which wants green, stands.
      await waitGame(HOLD);
      const one = await st();
      held(one.wheel < 0.05, JSON.stringify(one));
      check(`with the water alone the wheel that wants green stands for ${HOLD} seconds`, one.water && !one.yellow && one.wheel < 0.05, JSON.stringify(one));
      // The yellow: its valve, and the two meet in the pit.
      await waitGame(8);
      await fly('over the lift\'s shaft to the yellow valve', [{ x: px(47), feet: fl - 30, tol: 8, pass: true }, { x: px(50) + 8, land: true, tol: 5 }], 24);
      const w = { met: await part('valveY4', 'p.open'), t: 0 };
      if (!w.met) w.met = (await walk(byId.valveY4.x + 12, 8)).met;
      check('the yellow valve is walked into and opens', w.met && (await part('tankY4', 'p.open')), `${f1(w.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const wound = await waitFor(() => sluice.game.byId.wheel4.progress >= 0.99, 60);
      check('the yellow and the water meet in the pit and make green, and the wheel winds', wound, `${JSON.stringify(await st())} ${f1((await read(() => sluice.game.time)) - t0)}s after the yellow`);
      // The fountain, wired from the wheel: walked into the pillar from over the nozzle, it takes them up to its head; they step east onto the ledge and burn up the shaft to the fifth cave.
      await fly('to the nozzle', [{ x: px(50), feet: fl - 20, tol: 8, pass: true }, { x: px(56), land: true, tol: 8 }], 20);
      await waitGame(6);
      const col = await steer.drive('return { right: true };', `g.player.y + 14 <= ${fl - (RISE4 - 2) * TILE} || t > 25`, 30);
      const head = await where();
      const fs = await read(() => ({ out: sluice.game.byId.fountain4.out, wheel: +sluice.game.byId.wheel4.progress.toFixed(3), water: sluice.game.byId.tank4.open, wet: +sluice.game.player.wet.toFixed(2), vy: Math.round(sluice.game.player.vy) }));
      check("the fountain takes the player up its column to its head", col.met && head.feet < fl - (RISE4 - 3) * TILE, `${JSON.stringify(head)} ${JSON.stringify(fs)}`);
      await drive('return { right: true };', `g.player.onGround && g.player.x + 5 > ${px(AT.fountain4.x + 2)}`, 12);
      const ledge = await where();
      check('and steps off onto the ledge', ledge.on && ledge.feet < fl - (RISE4 - 2) * TILE, JSON.stringify(ledge));
      const refuelled = await waitFor(() => sluice.game.player.fuel >= 0.99, 20);
      check('the tank is full again on the ledge (the chamber is dry)', refuelled, JSON.stringify(await where()));
      const cx5 = px(AT.fountain4.x + 3);
      // In the middle of the chamber first (the shaft over it is two tiles wide and a body ten pixels), then straight up.
      await drive(`return { right: g.player.x + 5 < ${cx5 - 1}, left: g.player.x + 5 > ${cx5 + 1} };`, `Math.abs(g.player.x + 5 - ${cx5}) <= 2 && Math.abs(g.player.vx) < 8`, 8);
      const up5 = await steer.drive(`arg.f = g.player.fuel; (arg.tr ||= []).push([Math.round(g.player.x + 5), Math.round(g.player.y + 14), +g.player.fuel.toFixed(2), Math.round(g.player.vy)]); const want = Math.max(-60, Math.min(60, (${cx5} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3, jet: true };`, `g.player.y + 14 <= ${F[5] * TILE - 18} || g.player.fuel <= 0`, 20, { f: 1, tr: [] });
      const out5 = await fly('out of the shaft', [{ x: px(57), feet: F[5] * TILE - 14, tol: 8 }, { x: px(57), land: true }], 20);
      const there5 = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and burns up the shaft onto the floor of the fifth cave', up5.met && (up5.arg?.f ?? 0) >= 0.2 && out5.ok && there5.on && Math.abs(there5.y - F[5] * TILE) < 1, `feet at ${f1(there5.y)}, the tank left at the top ${up5.arg?.f?.toFixed(2)}`);
      finished(check);
    },
  },
  {
    stage: 'the fountain on',
    async run({ finished, drive, read, waitFor, waitGame, check, shot, byId, f1, part, fly, walk, where, take, climb, vine, steer }) {
      // Room five. A door across the stream, wired from a pair of scales (a level pair leaves it shut); a small tank over the right pan, with its own valve, weighs it; the stream runs on to the last vine.
      const fl = F[5] * TILE;
      const st = () => read(() => ({ tank: sluice.game.byId.tank5.open, pan: sluice.game.byId.tankP5.open, tilt: +sluice.game.byId.scales5.out.toFixed(2), door: +sluice.game.byId.tankV5.open, vine: +sluice.game.byId.vine5.grown.toFixed(2) }));
      const before = await st();
      check('the fifth room: the vine tank shut, the pans level, the vine a shoot', before.door === 0 && before.tilt > 0.3 && before.tilt < 0.7 && before.vine === 0, JSON.stringify(before));
      check('the gems in the fifth cave are taken', (await take('gem9', 14)) && (await take('gem8', 14)));
      await fly('down by the valve', [{ x: px(57), land: true, tol: 6 }], 16);
      await waitGame(3);
      if (!(await st()).tank) {
        const v = await walk(byId.valve5.x + 12, 10);
        check('the valve is walked into and opens, and the tank with it', v.met && (await part('tank5', 'p.open')), `${f1(v.t)}s`);
      }
      await waitGame(HOLD);
      const shut = await st();
      held(shut.door === 0 && shut.vine < 1.5, JSON.stringify(shut));
      check(`the pans level, the vine's tank is shut and the vine drinks none of the stream in ${HOLD} seconds`, shut.door === 0 && shut.vine < 1.5, JSON.stringify(shut));
      // The pan's own valve, between the pans: the right pan fills, the needle rises and the door with it.
      await waitGame(2);
      const pvf = await fly('up to the pan valve', [{ x: px(59), feet: byId.valveP5.y + 14, tol: 5 }], 14);
      const pv = { met: await part('valveP5', 'p.open'), t: pvf.t };
      check('the pan valve is walked into and opens', pv.met && (await part('tankP5', 'p.open')), `${f1(pv.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const open = await waitFor(() => sluice.game.byId.tankV5.open, 90);
      check('the right pan fills, the needle comes to its full tilt and the vine\'s tank opens', open, `${JSON.stringify(await st())} ${f1((await read(() => sluice.game.time)) - t0)}s`);
      // Along the floor under the pans (a way a player wide is left under a pan at either end of its swing) to the vine's foot.
      await walk(px(AT.vine5.x - 2) + 4, 40);
      const grew = await waitFor(() => sluice.game.byId.vine5.grown > 2, 60);
      check("the stream runs through the door to the vine's foot and the vine grows", grew, JSON.stringify(await st()));
      for (let q = 0; q < 4; q++) {
        await waitGame(5);
        console.log('     vine: ' + JSON.stringify(await read(() => { const v = sluice.game.byId.vine5; return [v.grown.toFixed(1), v.leaves.filter((l) => l !== null).length, (sluice.game.player.x + 5).toFixed(0), (sluice.game.player.y + 14).toFixed(0)]; })));
      }
      // The vine grows its 28 tiles in 138 to 150 seconds (the stream at its foot is the last room's, 0.8 of a tile every five seconds): the climb is given 240, since 150 ran out twice in six whole plays.
      const up = await climb('vine5', px(AT.vine5.x + 3), 240);
      check('the vine is climbed to the terrace', !up.failed, up.failed ?? `${f1(up.took)}s`);
      const there = await read(() => ({ y: sluice.game.player.y + 14, on: sluice.game.player.onGround }));
      check('and the player stands on the terrace', there.on && Math.abs(there.y - F[6] * TILE) < 1, `feet at ${f1(there.y)}`);
      finished(check);
    },
  },
  {
    stage: 'the needle up',
    async run({ finished, drive, read, waitFor, waitGame, check, byId, f1, part, fly, walk, where, take, steer }) {
      // The terrace. The gems, the keel, the great valve, and then the way down: the player rides the tower holding nothing while they move and, once they have not moved 8 pixels in 5 seconds,
      // holding the way the channel goes on from where they stand (west on a shelf A, east on a shelf B and on the foot's floor), until they move again.
      const fl = F[6] * TILE;
      check('the three gems on the terrace are taken', (await take('gem10', 14)) && (await take('gem11', 14)) && (await take('gem12', 16)));
      await fly('down to the keel', [{ x: px(AT.plinth.x + 0.5), land: true, tol: 6 }], 16);
      await waitGame(1);
      check('the keel is taken from its plinth', await read(() => sluice.game.kit.has('keel')), JSON.stringify(await where()));
      const v = await walk(byId.valveG.x + 12, 14);
      check('the great valve is walked into and opens, and the tank over the tower with it', v.met && (await part('valveG', 'p.open')) && (await part('tankG', 'p.open')), `${f1(v.t)}s`);
      // West over the vine's shaft (three wide, in the terrace) and the great tank (open at the top, its glass walls one tile thick, ten tall), by the tops of its two walls, to the open gate over the tower's head.
      const tankE = px(AT.tankG.x1) + 4;
      const tankW = px(AT.tankG.x0) + 4;
      const w0 = await fly('up to the tank\'s east wall', [{ x: px(36), feet: fl - 90, tol: 8, pass: true }, { x: tankE, feet: AT.tankG.y0 * TILE - 6, tol: 3, pass: true }, { x: tankE, land: true, tol: 3 }], 20);
      const w1 = w0.ok ? await fly('across to its west wall', [{ x: px(26), feet: AT.tankG.y0 * TILE - 30, tol: 6, pass: true }, { x: tankW, feet: AT.tankG.y0 * TILE - 6, tol: 3, pass: true }, { x: tankW, land: true, tol: 3 }], 20) : w0;
      const w2 = w1.ok ? await fly('down to the open gate', [{ x: px(TOWER.head + 1.5), feet: fl - 50, tol: 5, pass: true }], 12) : w1;
      console.log('     walked to the head: ' + JSON.stringify(w2) + ' ' + JSON.stringify(await where()));
      // The rule (tools/plays/walking.js), in the page: nothing held while the rider moves.
      const body = `const F = ${JSON.stringify(F.slice(1))}; ${RULE}`;
      const ride = await steer.drive(body, 'g.won || t > 420', 430, {});
      const walked = ((ride.arg?.n ?? 0) / 60).toFixed(1);
      console.log(`     ride: ${f1(ride.t)}s, walked ${walked}s`);
      const won = await read(() => ({ won: sluice.game.won, at: sluice.game.wonAt, time: +sluice.game.time.toFixed(1) }));
      check('the player rides the tower down on the great tank\'s water, walking only where it stopped them, and wins the level', won.won, `${f1(ride.t)}s of the ride, ${JSON.stringify(won)}, at ${JSON.stringify(await where())}`);
      finished(check);
    },
  },
];
