// Waterworks, the tenth bonus level, played through by tools/play.mjs on the real liquid (src/levels/waterworks.js says what it is).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/waterworks.js';

const A = AT;
const px = (tile) => tile * TILE;
const FLOOR1 = A.j1.y + 2 + A.room;
const L = A.land;
const GAP = [0, 1, 2].map((k) => [L.gap + 2 * k, L.y]);
const PLATE = px(A.pen.x0);
const LEVER = { x: px(A.lever.x) + TILE, y: px(A.lever.y) + TILE };
// The crate where the plate holds it: flush against the pen's west wall, its feet on the plate's floor.
const CRATE_ON = { x: PLATE, y: px(FLOOR1 - 1) };

// The placement the level is built for, as tools/scored.mjs pours it: the first gap, the third and the landing's three plugged, the crate on its plate (the plate pressed, so the
// gate open) and the lever thrown off. The crate and the lever are more than blocks, so they are said in `put`, which the tool sets as it sets the blocks. The partial a player
// might well make is the two gaps of the rooms plugged and the landing left open (the throw falls on an open gap): the jar reads about half. The landing's west block short alone is
// wider (0.46 to 0.72 of a jar of 320), the east one or the third gap's block short costs nothing, and the crate or the first block short is a dry jar: all in the header.
export const placements = {
  // What the player does besides the blocks, as tools/scored.mjs undoes it: the crate on its plate, and the lever thrown.
  acts: [['crate1', 'plate1'], ['lever1']],
  best: [[A.j1.gap, A.j1.y], [A.j3.gap, A.j3.y], ...GAP],
  // A placement a player might well make: the crate on its plate and the first block set, the second gap left open (the stream falls on the third slab's floor and runs east
  // past the gap, which takes part of it).
  partial: [[A.j1.gap, A.j1.y], [A.j3.gap, A.j3.y], ...GAP],
  put: { best: { crate1: { ...CRATE_ON, vx: 0, vy: 0 }, plate1: { out: 1, down: true, since: 0 }, lever1: { on: false, out: 0, swing: 0 } }, partial: { crate1: { ...CRATE_ON, vx: 0, vy: 0 }, plate1: { out: 1, down: true, since: 0 } } },
};

// Where the level's water is, in boxes of tiles, written before the first pour: the tank; each shaft, tunnel, slab (gap, gate and hole), the room under it and the drain in
// that room's floor; the funnel and the vessel; the hall, the terrace and the whole level. The first box that holds a place is its.
const slab = (n, y, x0, x1, room) => [
  { name: `tunnel ${n}`, x: x0, y: y - 4, w: x1 - x0 + 1, h: 4 },
  { name: `slab ${n}`, x: x0, y, w: x1 - x0 + 1, h: 2 },
  { name: `room ${n}`, x: room.x0, y: y + 2, w: room.x1 - room.x0 + 1, h: A.room },
];
export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'shaft 1', x: A.j1.gap, y: A.terrace, w: 2, h: A.j1.y - 4 - A.terrace },
  ...slab(1, A.j1.y, 28, 39, { x0: 12, x1: A.j1.hole - 2 }),
  { name: 'wide shaft', x: A.wide.x0, y: A.j1.y + 10, w: 5, h: A.j2.y - 4 - A.j1.y - 10 },
  ...slab(2, A.j2.y, A.j2.gate, A.wide.x1, A.room2),
  { name: 'shaft 3', x: A.j2.gate, y: A.j2.y + 2, w: 2, h: A.j3.y - 4 - A.j2.y - 2 },
  ...slab(3, A.j3.y, A.j2.gate, 39, { x0: 12, x1: A.j3.hole - 2 }),
  { name: 'the hole shaft', x: A.j3.hole, y: A.j3.y + 2, w: 2, h: A.cave.y0 - A.j3.y - 2 },
  { name: 'tipper', x: A.tipper.x, y: A.cave.y0, w: A.tipper.w, h: A.cave.ledge - A.cave.y0 },
  { name: 'ledge drain', x: A.tipper.x + A.tipper.w, y: A.cave.y0, w: A.cave.x1 - A.tipper.x - A.tipper.w + 1, h: A.cave.ledge - A.cave.y0 + 2 },
  { name: 'the swing and the throw', x: A.cave.x0, y: A.cave.y0, w: A.tipper.x - A.cave.x0, h: L.y - A.cave.y0 },
  { name: 'landing slab', x: 24, y: L.y, w: A.tipper.x - 24, h: 2 },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.jar.x - 1, y: A.funnel.top, w: A.jar.w + 2, h: A.jar.y - A.funnel.top },
  { name: 'gap shaft', x: L.gap, y: L.y + 2, w: L.n * 2, h: A.hall.y0 - L.y - 2 },
  { name: 'hall', x: A.hall.x0, y: A.hall.y0, w: A.hall.x1 - A.hall.x0 + 1, h: A.hall.floor - A.hall.y0 + 1 },
  { name: 'the stairs', x: A.stairs.x0, y: A.j1.y + 2, w: A.stairs.x1 - A.stairs.x0 + 1, h: A.hall.y0 - A.j1.y - 2 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: A.terrace },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

// The rooms' floors, the hall's floor and the funnel's grate, as the feet stand on them, and the middle of each shaft the hatches let into.
const FLOOR = [A.j1.y, A.j2.y, A.j3.y].map((y) => px(y + 2 + A.room));
const SLAB2 = px(A.j2.y);
const HALL = px(A.hall.floor);
const STAND = px(A.stand.y);
const DAIS = px(A.hall.floor - 1);
const MID = { first: px(A.j1.hole + 1), shaft3: px(A.j2.gate + 1), gap3: px(A.j3.gap + 1), trap: px(A.trap.x + 1) };
const gapOf = (n) => [[A.j1.gap, A.j1.y], null, [A.j3.gap, A.j3.y]][n - 1];
const midOf = ([tx, ty]) => ({ x: (tx + 1) * TILE, y: (ty + 1) * TILE });
// The ridge between the pen and the rest of the first room.
const RIDGE = { x: px(A.pen.ridge), top: px(FLOOR1 - 2) };

export function setup({ read, byId, waitGame }) {
  const steer = pilotFor({ read }, { paced: true });
  const f1 = (v) => v.toFixed(1);
  const planned = new Set(byId.blocks.plan.flat().map(([x, y]) => `${x},${y}`));
  const state = () =>
    read(() => {
      const b = sluice.game.byId.blocks;
      return { set: b.set.map((s) => `${s.tx},${s.ty}`), left: b.count - b.set.length };
    });
  const where = () => read(() => { const p = sluice.game.player; return { x: Math.round(p.x + 5), feet: Math.round(p.y + 14), fuel: +p.fuel.toFixed(2), wet: +p.wet.toFixed(2), vy: Math.round(p.vy), on: p.onGround }; });
  // Every flight, walk and drive of the play is counted, and a beat ends by failing if any ran out of its time (a wait that runs out is checked).
  const ran = { out: 0 };
  const told = (r, what) => {
    if (!(r.ok ?? r.met)) {
      ran.out++;
      console.log(`  ran out: ${what}; ${JSON.stringify(r).slice(0, 200)}`);
    }
    return r;
  };
  // A flight begins with a full tank: standing, the tank fills.
  const refuel = () => steer.drive('return {};', 'g.player.fuel >= 0.99 || !g.player.onGround', 12);
  const fly = async (points, limit = 12) => {
    await refuel();
    return told(await steer.fly(points, limit), `a flight to ${JSON.stringify(points.at(-1))}`);
  };
  const walkTo = async (x, most = 10) => told(await steer.walkTo(x, most), `a walk to ${x}`);
  // The controls that bring the middle of the body to `cx` and keep it there, towards a speed that falls off as it nears.
  const over = (cx) => `const want = Math.max(-85, Math.min(85, (${cx} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3 };`;
  // Through a room's hatch into the shaft beside it and down that shaft, the body kept in its middle, until it stands at `feet`.
  const down = async (cx, feet, most = 16) => told(await steer.drive(over(cx), `g.player.onGround && Math.abs(g.player.y + 14 - ${feet}) < 2`, most), `the drop down the shaft at ${cx} to ${feet}`);
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };`;
  // A block set in the gap whose top-left tile is (tx, ty), from the floor under it: up into the gap, held there with the middle of the body at its middle, and
  // `place` pressed on the first step it is there and still; then let fall back to the floor.
  const setBlock = async (tx, ty, floor) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    await walkTo(x, 10);
    await refuel();
    const before = await state();
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = told(await steer.press('place', near, 10, hover(x, mid + T.playerH / 2)), `the press in the gap at ${tx}, ${ty}`);
    const landed = told(await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${floor}) < 2`, 8), 'the fall back from the gap');
    const after = await state();
    return { here: `${tx},${ty}`, ok: press.met && landed.met && after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`), after, t: press.t };
  };
  // The lever is a handle high on the wall: flown up into, at the middle of its box, and let fall back to the floor. `on` is its state after.
  const throwLever = async (floor) => {
    const before = await val('lever1', 'on');
    const up = await fly([{ x: LEVER.x, feet: LEVER.y + T.playerH / 2, tol: 4, pass: true }], 8);
    const landed = told(await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${floor}) < 2`, 8), 'the fall back from the lever');
    await waitGame(0.6);
    return { before, now: await val('lever1', 'on'), gate: await val('gate2', 'open'), ok: up.ok && landed.met };
  };
  // The presses of a row of blocks in the landing, each where the middle of the body is the middle of its square, one drive with no step let go between them.
  const setBlocks = async (places) => {
    const body = `const m = arg.places[arg.i]; const cx = g.player.x + 5; const feet = g.player.y + 14;
      const want = Math.max(-85, Math.min(85, (m.x - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - (m.y + 7)) * -5));
      const c = { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };
      if (Math.abs(cx - m.x) <= 2.5 && Math.abs(g.player.y + 7 - m.y) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25) { c.place = true; arg.i++; arg.at.push(+t.toFixed(2)); }
      return c;`;
    const r = told(await steer.drive(body, 'arg.i >= arg.places.length', 20, { places: places.map(midOf), i: 0, at: [] }), `the presses at ${JSON.stringify(places)}`);
    await waitGame(0.1);
    const after = await state();
    return { r, after, at: r.arg?.at ?? [], ok: r.met && places.every((pl) => after.set.includes(pl.join(','))) };
  };
  const score = () => read(() => ({ vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  const take = async (n, limit = 8) => {
    const g = byId[`gem${n}`];
    await fly([{ x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    await waitGame(0.3);
    return read((id) => sluice.game.byId[id].taken, g.id);
  };
  // Where the tank's water is, counted from the page's own particles: alive in the tank's box, alive anywhere, waiting to come back, and gone.
  const water = () =>
    read(async (tank) => {
      const p = (await sluice.kept.take()).particles;
      const n = { tank: 0, alive: 0, waiting: 0, gone: 0 };
      for (let i = 0; i < p.length; i += 6) {
        const tag = p[i + 5];
        if (tag === 0) n.gone++;
        else if (tag < 0) n.waiting++;
        else {
          n.alive++;
          if (p[i] >= tank.x * 8 && p[i] < (tank.x + tank.w) * 8 && p[i + 1] >= tank.y * 8 && p[i + 1] < (tank.y + tank.h) * 8) n.tank++;
        }
      }
      return n;
    }, rooms[0]);
  // The crate shoved west along the pen's floor, as a player does it: the left control held until `until` (text of an expression of g, the game).
  const shove = (until, most) => steer.holdUntil({ left: true }, until, most);
  const crate = () => read(() => { const c = sluice.game.byId.crate1; return { x: +c.x.toFixed(1), y: +c.y.toFixed(1), afloat: c.afloat }; });
  return { steer, f1, planned, state, where, ran, fly, walkTo, down, setBlock, val, take, water, shove, crate, throwLever, setBlocks, score };
}

// Before the play: the level's rules seen broken, each poured by the tool on the real liquid and the run begun again after it. Both blocks set and the crate left where it
// began (the plate up, the gate shut) is a dry jar, the stream lying in the tunnel at the gate; and the crate put on its plate by the tool six seconds after the valve is a late
// one, which keeps what the gate then lets through.
export async function opening({ read, waitGame, waitFor, check, water }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  const laid = (await water()).alive;
  const pour = async (places, late, seconds) => {
    const on = ([crate, plate]) =>
      read(([crate, plate]) => {
        Object.assign(sluice.game.byId.crate1, crate);
        Object.assign(sluice.game.byId.plate1, plate);
      }, [crate, plate]);
    await read(([places]) => {
      const g = sluice.game;
      for (const [tx, ty] of places) g.byId.blocks.set.push({ tx, ty, at: g.time, armed: true });
      Object.assign(g.byId.lever1, { on: false, out: 0, swing: 0 });
      Object.assign(g.byId.valve1, { open: true, out: 1, spin: 1 });
    }, [places]);
    if (late !== null) {
      await waitGame(late);
      await on([{ ...CRATE_ON, vx: 0, vy: 0 }, { out: 1, down: true, since: 0 }]);
    }
    await waitGame(seconds - (late ?? 0));
    const out = await read(() => sluice.game.byId.vessel.out);
    const gate = await read(() => sluice.game.byId.gate1.open);
    const w = await water();
    await read(() => sluice.restart());
    await waitFor(() => sluice.game.time < 1, 5);
    await waitGame(0.5);
    return { out, gate, w };
  };
  const off = await pour(placements.best, null, 30);
  check('with both gaps plugged and the crate left where it began the gate is shut and the jar takes under a tenth of the tank', off.gate === 0 && off.out < 0.1, `the vessel ${off.out.toFixed(3)}, the gate ${off.gate}`);
  check('and the water that was held back is not lost to the jar by a way round: it lies in the dead end, none waiting to come back', off.w.waiting === 0 && off.w.alive > laid * 0.5, `${JSON.stringify(off.w)} of ${laid} laid`);
  const late = await pour(placements.best, 6, 45);
  console.log(`  the crate put on its plate 6 s after the valve: the vessel ${late.out.toFixed(3)}`);
  check('the crate put on its plate late, six seconds after the valve, still lets the water that lay at the gate go to the jar: the vessel reads 0.5 or more', late.gate === 1 && late.out > 0.5, `the vessel ${late.out.toFixed(3)}, the gate ${late.gate}`);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, walkTo, down, setBlock, setBlocks, take, planned, where, ran, val, shove, crate, waitGame, throwLever, steer }) {
      // Off the terrace by the drop, into the first room's pen, east of the crate.
      const fell = await down(px(A.drop.x0 + 1), FLOOR[0]);
      check('the drop from the terrace lets the player into the pen', fell.met, `${JSON.stringify(await where())} after ${f1(fell.t)}s`);
      const start = await read(() => ({ plate: sluice.game.byId.plate1.out, gate: sluice.game.byId.gate1.open, lever: sluice.game.byId.lever1.on, gate2: sluice.game.byId.gate2.open, murals: sluice.game.level.parts.filter((p) => p.kind === 'mural').length }));
      check('the plate is up and the gate it drives is shut as the level begins; the pictures are on the wall', start.plate === 0 && start.gate === 0 && start.lever === true && start.gate2 === 1 && start.murals === 6, JSON.stringify(start));
      await shot('1-pen');
      // The crate is shoved west along the floor until the plate goes down.
      const c0 = await crate();
      const pushed = await shove('g.byId.plate1.out >= 1', 20);
      const on = await read(() => ({ crate: sluice.game.byId.crate1.x, plate: sluice.game.byId.plate1.out, down: sluice.game.byId.plate1.down }));
      check('the crate is shoved west onto the plate, which goes down', pushed.met && on.down && on.crate < c0.x, `from ${c0.x} to ${on.crate.toFixed(1)} in ${f1(pushed.t)}s; the plate ${on.plate}`);
      await waitGame(1.2);
      const gate = await read(() => sluice.game.byId.gate1.open);
      check('the gate in the second slab is open', gate === 1, `gate ${gate}`);
      await shot('1-crate');
      // Over the ridge to the rest of the room: a flight east, over the ridge and down on the floor beyond it.
      const over = await fly([{ x: RIDGE.x + 8, feet: FLOOR[0] - 30, tol: 6, pass: true }, { x: px(A.pen.ridge + 4), land: true }], 12);
      check('the ridge is flown over, to the floor east of it', over.ok && Math.abs((await where()).feet - FLOOR[0]) < 2, JSON.stringify(await where()));
      const still = await crate();
      check('the crate stays on the plate and the plate down as the player goes', still.x < PLATE + 24 - 6 && (await val('plate1', 'down')), `the crate at ${still.x}`);
      // The first gap, plugged from the floor under it.
      const [tx, ty] = gapOf(1);
      const set = await setBlock(tx, ty, FLOOR[0]);
      check('a block is set in gap 1 from the floor under it', set.ok && planned.has(set.here), `set ${set.here}; in hand ${set.after.left}; the list ${set.after.set.join(' ')}; ${f1(set.t)}s`);
      await shot('1-first-block');
      // The lever, high on the wall: walked under it nothing is thrown; flown into it is thrown off and the gate in the second slab is a floor.
      const under = await walkTo(LEVER.x, 8);
      check('a walk along the floor under the lever does not throw it', under.met && (await val('lever1', 'on')) === true, JSON.stringify(await where()));
      const one = await throwLever(FLOOR[0]);
      check('the lever is flown into and thrown off: the gate in the second slab is shut', one.ok && one.before === true && one.now === false && one.gate === 0, JSON.stringify(one));
      await shot('1-lever');
      check('the gem of the first room is taken', await take(1, 10));
      // Out by the hatch into the shaft the first hole lets into, which drops the player onto the second slab.
      const fall = await down(MID.first, SLAB2);
      check('the hatch lets into the shaft, which drops the player onto the second slab', fall.met, `${JSON.stringify(await where())} after ${f1(fall.t)}s`);
      // West along the slab: its floor of hatch drops the player into the second room; the room's hatch lets into the third shaft, which drops them through the third gap.
      const trap = await down(MID.trap, FLOOR[1], 16);
      check('west along the slab the floor of hatch drops the player into the second room', trap.met, `${JSON.stringify(await where())} after ${f1(trap.t)}s`);
      const shaft = await down(MID.shaft3, FLOOR[2], 16);
      const west = shaft;
      check('west through the room\'s hatch, the third shaft sets the player down on the third slab, and east along it the third gap drops them into the third room', shaft.met && west.met, `${JSON.stringify(await where())} after ${f1(west.t)}s`);
      check('the gem of the third room is taken', await take(2, 10));
      const [ux, uy] = gapOf(3);
      const set3 = await setBlock(ux, uy, FLOOR[2]);
      check('a block is set in gap 3 from the floor under it', set3.ok && planned.has(set3.here), `set ${set3.here}; in hand ${set3.after.left}; the list ${set3.after.set.join(' ')}; ${f1(set3.t)}s`);
      // Out by the door in the third room's west wall, over its sill, and down the stair: each ledge is walked off on its open side.
      const W = A.stairs;
      const R3 = FLOOR[2];
      const fallDrive = () => steer.drive(
        `const feet = g.player.y + 14; const n = Math.round((${HALL} - feet) / ${px(12)}); return { right: g.player.onGround && n % 2 === 1, left: g.player.onGround && n % 2 === 0 && n > 0 };`,
        `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`,
        24,
      );
      const door = await fly([{ x: px(14), feet: R3 - 20, tol: 5, pass: true }, { x: px(12), feet: R3 - 20, tol: 5, pass: true }, { x: px(W.x1) - 4, feet: R3 - 12, tol: 5, pass: true }], 10);
      check('the door in the third room\'s west wall is flown through, over its sill', door.ok, JSON.stringify(await where()));
      const stair = await fallDrive();
      if (!stair.met) ran.out++;
      check('and down the stair, ledge by ledge, to the hall\'s floor', stair.met, JSON.stringify(await where()));
      // East along the hall to the shaft under the landing, up it past its open half to the ledge a hop under the gap.
      const to = await walkTo(px(L.gap) + 8, 14);
      check('the hall is walked east to the foot of the shaft under the landing', to.met, JSON.stringify(await where()));
      const up = await fly([{ x: px(L.gap + 1), feet: STAND - 12, tol: 4, pass: true }, { x: px(A.stand.x0 + 1) + 4, feet: STAND - 6, land: true }], 12);
      const w = await where();
      check('the shaft is flown up to the ledge in it, a hop under the landing\'s gap', up.ok && w.on && Math.abs(w.feet - STAND) < 2, JSON.stringify(w));
      const placed = await setBlocks([...GAP].reverse());
      check('three blocks are set in the landing\'s gap, east to west, none taken back', placed.ok && (await read(() => sluice.game.byId.blocks.set.length)) === 5, `${JSON.stringify(placed.after)}; presses at ${placed.at.join(', ')}`);
      await shot('1-blocks');
      const back = await steer.drive('return {};', `g.player.onGround`, 8);
      if (!back.met) ran.out++;
      const kept = await read(() => ({ blocks: sluice.game.byId.blocks.set.length, plate: sluice.game.byId.plate1.down, lever: sluice.game.byId.lever1.on }));
      check('all five blocks are still set, the plate down and the lever off once the player is down', kept.blocks === 5 && kept.plate === true && kept.lever === false, JSON.stringify(kept));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // A fall is not the end of a try: from the hall the ledges go back up to the first room, over the crate on its plate into the pen, and down again.
    stage: 'the stairs',
    async run({ read, check, fly, walkTo, where, ran, steer }) {
      const W = A.stairs;
      const R1 = FLOOR[0];
      const at = async (feet) => { const w = await where(); return w.on && Math.abs(w.feet - feet) < 2; };
      const west = px(W.x0) + 12;
      const east = px(W.x1 - 2) + 12;
      const under = await walkTo(px(8), 14);
      check('the foot of the stair is walked to in the hall', under.met, JSON.stringify(await where()));
      const ups = [];
      let k = 0;
      for (let feet = HALL - px(12); feet >= R1; feet -= px(12), k++) {
        const to = k % 2 ? east : west;
        const from = k % 2 ? west : east;
        ups.push((await fly([{ x: from, feet: feet - 8, tol: 3, pass: true }, { x: to, feet: feet - 6, land: true }], 12)).ok && (await at(feet)));
      }
      check('the ledges of the stair are each come to by one flight', ups.length === 9 && ups.every(Boolean), `${ups.join(' ')}; ${JSON.stringify(await where())}`);
      const inside = px(A.pen.x0 + 4) + 4;
      const in1 = await fly([{ x: west, feet: R1 - 14, tol: 3, pass: true }, { x: px(W.x1 + 3) + 4, feet: R1 - 14, tol: 3, pass: true }, { x: inside, feet: R1 - 14, tol: 4, pass: true }, { x: inside + 12, land: true }], 12);
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('and the first room\'s door, over the crate on its plate, lets into the pen, all five blocks still set', in1.ok && (await at(R1)) && blocks === 5, `${blocks} set; ${JSON.stringify(await where())}`);
      const held = await read(() => ({ plate: sluice.game.byId.plate1.down, gate: sluice.game.byId.gate1.open, lever: sluice.game.byId.lever1.on }));
      check('the crate is still on the plate, the gate open and the lever off', held.plate === true && held.gate === 1 && held.lever === false, JSON.stringify(held));
      const back = await fly([{ x: px(W.x1 + 3) + 4, feet: R1 - 14, tol: 3, pass: true }, { x: east, feet: R1 - 12, tol: 4, land: true }], 12);
      const fall = await steer.drive(
        `const feet = g.player.y + 14; const n = Math.round((${HALL} - feet) / ${px(12)}); return { right: g.player.onGround && n % 2 === 1, left: g.player.onGround && n % 2 === 0 && n > 0 };`,
        `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`,
        24,
      );
      if (!fall.met) ran.out++;
      check('and down again to the hall\'s floor, all five blocks still set and the tank still shut', back.ok && fall.met && (await read(() => sluice.game.byId.blocks.set.length)) === 5 && !(await read(() => sluice.game.byId.tank1.open)), JSON.stringify(await where()));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, walkTo, fly, val, where, ran, byId, steer, score }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the tank is shut, the vessel dry and the score nought', !before.tank && before.vessel === 0 && before.score === 0, JSON.stringify(before));
      // The valve and the exit are on a dais a tile high: a walk stops at its edge, and it is hopped up onto.
      const edge = await walkTo(px(A.dais.x0 - 2), 12);
      const stopped = await steer.drive('return { right: true };', 'g.player.x + 5 > ' + (px(A.dais.x0) + 2), 2);
      check('a walk along the hall stops at the dais\'s edge, the valve untouched', edge.met && !stopped.met && !(await val('valve1', 'open')), JSON.stringify(await where()));
      const to = await fly([{ x: px(A.dais.x0) - 4, feet: HALL - 14, tol: 4, pass: true }, { x: byId.valve1.x + 8, feet: DAIS - 10, land: true }], 10);
      check('the valve on the dais is hopped up to and opens the tank on the terrace', to.ok && (await val('valve1', 'open')) && (await val('tank1', 'open')), `${f1(to.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.9, 90);
      const took = (await read(() => sluice.game.time)) - t0;
      check('with the crate on its plate, the lever off and the five blocks set the throws come into the jar and the vessel reads 0.9 or more within 90 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(8);
      await shot('2-vessel');
      const now = await score();
      check('the score is the vessel\'s reading and it has not fallen back', now.score !== null && Math.abs(now.score - now.vessel) < 0.02 && now.score >= 0.9, JSON.stringify(now));
      // The exit, east along the dais.
      const out = await steer.drive('return { right: true };', 'g.won', 10);
      if (!out.met) ran.out++;
      check('the exit is walked into and ends the run', out.met, `${JSON.stringify(await where())} after ${f1(out.t)}s`);
      const run = await read(() => ({ score: sluice.run?.score ?? null, shell: sluice.shell.state }));
      check('and the run carries the score it left with, 0.9 or more', run.score !== null && run.score >= 0.9, JSON.stringify(run));
      await waitGame(3);
      await shot('2-cleared');
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
];
