// Catapult, the seventh bonus level, played through by tools/play.mjs on the real liquid (src/levels/catapult.js says what it is).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/catapult.js';

const A = AT;
const px = (tile) => tile * TILE;
const J1 = A.j1;
const L = A.land;
const GAP = [0, 1, 2].map((k) => [L.gap + 2 * k, L.y]);

// The placement the level is built for, as tools/scored.mjs pours it: the first gap and the three of the landing plugged. A placement a player might well make: the
// landing's west block short.
export const placements = {
  best: [[J1.gap, J1.y], ...GAP],
  partial: [[J1.gap, J1.y], GAP[1], GAP[2]],
};

// Where the level's water is, in boxes of tiles, written before the first pour; the first box that holds a place is its.
export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'shaft 1', x: J1.gap, y: A.terrace, w: 2, h: J1.y - 4 - A.terrace },
  { name: 'tunnel 1', x: J1.gap, y: J1.y - 4, w: J1.hole - J1.gap + 2, h: 4 },
  { name: 'slab 1', x: J1.gap, y: J1.y, w: J1.hole - J1.gap + 2, h: 2 },
  { name: 'room 1', x: 12, y: J1.y + 2, w: J1.hole - 13, h: A.room },
  { name: 'the hole shaft', x: J1.hole, y: J1.y + 2, w: 2, h: A.cave.y0 - J1.y - 2 },
  { name: 'tipper', x: A.tipper.x, y: A.cave.y0, w: A.tipper.w, h: A.cave.ledge - A.cave.y0 },
  { name: 'ledge drain', x: A.tipper.x + A.tipper.w, y: A.cave.y0, w: A.cave.x1 - A.tipper.x - A.tipper.w + 1, h: A.cave.ledge - A.cave.y0 + 2 },
  { name: 'the swing and the throw', x: A.cave.x0, y: A.cave.y0, w: A.tipper.x - A.cave.x0, h: L.y - A.cave.y0 },
  { name: 'landing slab', x: 24, y: L.y, w: A.tipper.x - 24, h: 2 },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.jar.x - 1, y: A.funnel.top, w: A.jar.w + 2, h: A.jar.y - A.funnel.top },
  { name: 'gap shaft', x: L.gap, y: L.y + 2, w: L.n * 2, h: A.hall.y0 - L.y - 2 },
  { name: 'hall', x: A.hall.x0, y: A.hall.y0, w: A.hall.x1 - A.hall.x0 + 1, h: A.hall.floor - A.hall.y0 + 1 },
  { name: 'the stairs', x: A.stairs.x0, y: J1.y + 2, w: A.stairs.x1 - A.stairs.x0 + 1, h: A.hall.y0 - J1.y - 2 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: A.terrace },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

const FLOOR1 = px(J1.y + 2 + A.room);
const HALL = px(A.hall.floor);
const STAND = px(A.stand.y);
const DAIS = px(A.hall.floor - 1);
// the middle of a block's square: the corner of its four tiles
const midOf = ([tx, ty]) => ({ x: (tx + 1) * TILE, y: (ty + 1) * TILE });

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
  const refuel = () => steer.drive('return {};', 'g.player.fuel >= 0.99 || !g.player.onGround', 12);
  const fly = async (points, limit = 12) => {
    await refuel();
    return told(await steer.fly(points, limit), `a flight to ${JSON.stringify(points.at(-1))}`);
  };
  const walkTo = async (x, most = 10) => told(await steer.walkTo(x, most), `a walk to ${x}`);
  const over = (cx) => `const want = Math.max(-85, Math.min(85, (${cx} - (g.player.x + 5)) * 6)); return { left: g.player.vx > want + 3, right: g.player.vx < want - 3 };`;
  const down = async (cx, feet, most = 16) => told(await steer.drive(over(cx), `g.player.onGround && Math.abs(g.player.y + 14 - ${feet}) < 2`, most), `the drop down at ${cx} to ${feet}`);
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };`;
  // A block set in the gap whose top-left tile is (tx, ty), from the floor under it.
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
  const val = (id, k = 'out') => read(([id, k]) => sluice.game.byId[id][k], [id, k]);
  const take = async (n, limit = 8) => {
    const g = byId[`gem${n}`];
    await fly([{ x: g.x, feet: g.y + T.playerH / 2 + 2, tol: 5, pass: true }], limit);
    await waitGame(0.3);
    return read((id) => sluice.game.byId[id].taken, g.id);
  };
  const score = () => read(() => ({ vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
  return { steer, f1, planned, state, where, ran, fly, walkTo, down, setBlock, setBlocks, val, take, score, hover };
}

// Before the play, the level's rules seen by the tool alone: the valve opened and the blocks set by it. With the landing's west block short the jar fills in part, and
// with only the first gap plugged (the throw all lost) it is nearly empty.
export async function opening({ read, waitGame, waitFor, check }) {
  const score = () => read(() => ({ vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
  const pour = async (places, seconds) => {
    await read((places) => {
      const g = sluice.game;
      for (const [tx, ty] of places) g.byId.blocks.set.push({ tx, ty, at: g.time, armed: true });
      Object.assign(g.byId.valve1, { open: true, out: 1, spin: 1 });
    }, places);
    await waitGame(seconds);
    const r = await score();
    await read(() => sluice.restart());
    await waitFor(() => sluice.game.time < 1, 5);
    await waitGame(0.5);
    return r;
  };
  const none = await pour([], 40);
  check('with no block set the vessel reads under a tenth', none.vessel < 0.1, `the vessel ${none.vessel.toFixed(3)}`);
  const feed = await pour([placements.best[0]], 40);
  check('with the first gap plugged and the landing open the vessel reads under four fifths (the throw falls past the gap, a part into the funnel)', feed.vessel < 0.8, `the vessel ${feed.vessel.toFixed(3)}`);
  const part = await pour(placements.partial, 40);
  check('with the landing\'s west block short the score is gradual: between 0.15 and 0.85', part.vessel > 0.15 && part.vessel < 0.85, `the vessel ${part.vessel.toFixed(3)}`);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, walkTo, down, setBlock, setBlocks, take, planned, where, ran, steer }) {
      // Off the terrace by the drop at its west, into the first room, where the block's picture is.
      const fell = await down(px(A.drop.x0 + 1), FLOOR1);
      check('the drop at the terrace\'s west lets the player into the first room, beside the picture of a block', fell.met && (await read(() => sluice.game.level.parts.filter((p) => p.kind === 'mural').length)) === 4, `${JSON.stringify(await where())} after ${f1(fell.t)}s`);
      const set = await setBlock(J1.gap, J1.y, FLOOR1);
      check('a block is set in the first gap from the floor under it', set.ok && planned.has(set.here), `set ${set.here}; in hand ${set.after.left}; ${f1(set.t)}s`);
      await shot('1-first-block');
      check('the gem of the first room is taken', await take(1, 10));
      // Out by the door at the room's west, over its sill, and down the stair: each ledge is walked off on its open side.
      const out = await fly([{ x: px(14), feet: FLOOR1 - 20, tol: 5, pass: true }, { x: px(12), feet: FLOOR1 - 20, tol: 5, pass: true }, { x: px(A.stairs.x1) - 4, feet: FLOOR1 - 12, tol: 5, pass: true }], 10);
      check('the door in the first room\'s west wall is flown through, over its sill', out.ok, JSON.stringify(await where()));
      const fall = await steer.drive(
        `const feet = g.player.y + 14; const n = Math.round((${HALL} - feet) / ${px(12)}); return { right: g.player.onGround && n % 2 === 1, left: g.player.onGround && n % 2 === 0 && n > 0 };`,
        `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`,
        20,
      );
      if (!fall.met) ran.out++;
      check('and down the stair, ledge by ledge, to the hall\'s floor', fall.met, JSON.stringify(await where()));
      check('the second gem, in the hall, is taken', await take(2, 10));
      // East along the hall to the shaft under the landing, up it past its open half to the ledge a hop under the gap.
      const to = await walkTo(px(A.land.gap) + 8, 12);
      check('the hall is walked east to the foot of the shaft under the landing', to.met, JSON.stringify(await where()));
      const up = await fly([{ x: px(A.land.gap + 1), feet: STAND - 12, tol: 4, pass: true }, { x: px(A.stand.x0 + 1) + 4, feet: STAND - 6, land: true }], 12);
      const w = await where();
      check('the shaft is flown up to the ledge in it, a hop under the landing\'s gap', up.ok && w.on && Math.abs(w.feet - STAND) < 2, JSON.stringify(w));
      // The three blocks of the landing, each a hop of the body's own height from the ledge, east first.
      const placed = await setBlocks([...GAP].reverse());
      check('three blocks are set in the landing\'s gap, east to west, none taken back', placed.ok && (await read(() => sluice.game.byId.blocks.set.length)) === 4, `${JSON.stringify(placed.after)}; presses at ${placed.at.join(', ')}`);
      await shot('1-blocks');
      const back = await steer.drive('return {};', `g.player.onGround`, 8);
      if (!back.met) ran.out++;
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all four blocks are still set once the player is down', blocks === 4, `${blocks} set; ${JSON.stringify(await where())}`);
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // The golden gem is in the cave, over the slab by the tipper's ledge: up the stair to the second ledge, through the door in its wall, across, and back the same way
    // (the gap's blocks are never flown through: a touch takes a block back).
    stage: 'the golden gem',
    async run({ read, check, fly, walkTo, take, where, ran, steer }) {
      const W = A.stairs;
      const at = async (feet) => { const w = await where(); return w.on && Math.abs(w.feet - feet) < 2; };
      const west = px(W.x0) + 12;
      const east = px(W.x1 - 2) + 12;
      await walkTo(px(8), 12);
      const ups = [];
      for (let k = 0; k < 2; k++) {
        const feet = HALL - px(12) * (k + 1);
        const to = k % 2 ? east : west;
        const from = k % 2 ? west : east;
        ups.push((await fly([{ x: from, feet: feet - 8, tol: 3, pass: true }, { x: to, feet: feet - 6, land: true }], 12)).ok && (await at(feet)));
      }
      check('the first two ledges of the stair are come to from the hall', ups.every(Boolean), `${ups.join(' ')}; ${JSON.stringify(await where())}`);
      const LEDGE2 = HALL - px(24);
      const lip = await walkTo(px(W.x1 + 3), 8);
      check('the second ledge is walked along into the door in the stair\'s east wall', lip.met, JSON.stringify(await where()));
      const out = await steer.drive('return { right: true };', 'g.player.x + 5 > ' + (px(A.cave.x0) + 6), 6);
      if (!out.met) ran.out++;
      const got = await fly([{ x: px(22), feet: px(A.land.y) - 24, tol: 6, pass: true }], 12);
      check('and the cave is flown across, over the blocks of the landing', got.ok, JSON.stringify(await where()));
      check('the golden gem is taken', await take(3, 12));
      const back = await fly([{ x: px(22), feet: LEDGE2 - 20, tol: 6, pass: true }, { x: px(A.cave.x0) + 2, feet: LEDGE2 - 8, tol: 5, pass: true }, { x: px(W.x1 + 1), feet: LEDGE2 - 4, land: true }], 12);
      check('and back through the door to the second ledge, all four blocks still set', back.ok && (await at(LEDGE2)) && (await read(() => sluice.game.byId.blocks.set.length)) === 4, JSON.stringify(await where()));
      const fall = await steer.drive(
        `const feet = g.player.y + 14; const n = Math.round((${HALL} - feet) / ${px(12)}); return { right: g.player.onGround && n % 2 === 1, left: g.player.onGround && n % 2 === 0 && n > 0 };`,
        `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`,
        20,
      );
      if (!fall.met) ran.out++;
      check('and down the stair to the hall', fall.met, JSON.stringify(await where()));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // A fall is not the end of a try: from the hall the ledges go back up to the first room.
    stage: 'the stairs',
    async run({ read, check, fly, walkTo, where, ran, steer }) {
      const W = A.stairs;
      const at = async (feet) => { const w = await where(); return w.on && Math.abs(w.feet - feet) < 2; };
      const west = px(W.x0) + 12;
      const east = px(W.x1 - 2) + 12;
      const under = await walkTo(px(8), 12);
      check('the foot of the stair is walked to in the hall', under.met, JSON.stringify(await where()));
      const ups = [];
      let k = 0;
      for (let feet = HALL - px(12); feet >= FLOOR1; feet -= px(12), k++) {
        const to = k % 2 ? east : west;
        const from = k % 2 ? west : east;
        ups.push((await fly([{ x: from, feet: feet - 8, tol: 3, pass: true }, { x: to, feet: feet - 6, land: true }], 12)).ok && (await at(feet)));
      }
      check('the ledges of the stair are each come to by one flight', ups.length === 3 && ups.every(Boolean), `${ups.join(' ')}; ${JSON.stringify(await where())}`);
      const in1 = await fly([{ x: west, feet: FLOOR1 - 12, tol: 3, pass: true }, { x: px(W.x1 + 3) + 4, feet: FLOOR1 - 12, tol: 4, land: true }], 12);
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('and the first room\'s door, over its sill, lets into the first room, the blocks still set', in1.ok && (await at(FLOOR1 - 8)) && blocks === 4, `${blocks} set; ${JSON.stringify(await where())}`);
      // and down again, off the sill and ledge by ledge, to the hall's floor, the blocks still set
      const off = await steer.drive('return { left: true };', 'g.player.x + 5 < ' + (px(W.x1) + 2), 6);
      const fall = await steer.drive(
        `const feet = g.player.y + 14; const n = Math.round((${HALL} - feet) / ${px(12)}); return { right: g.player.onGround && n % 2 === 1, left: g.player.onGround && n % 2 === 0 && n > 0 };`,
        `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`,
        20,
      );
      if (!off.met || !fall.met) ran.out++;
      check('and down again to the hall\'s floor, all four blocks still set and the tank still shut', fall.met && (await read(() => sluice.game.byId.blocks.set.length)) === 4 && !(await read(() => sluice.game.byId.tank1.open)), JSON.stringify(await where()));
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
      check('with the four blocks set the throws come into the jar and the vessel reads 0.9 or more within 90 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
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
