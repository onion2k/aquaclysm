// Cascade, the first bonus level, played through by tools/play.mjs on the real liquid (src/levels/cascade.js says what it is).
import { TILE, buildLevel } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/cascade.js';

const A = AT;
const px = (tile) => tile * TILE;

// Where the water of the level is counted (tools/water.mjs), in tiles, read off the level's own rows: written before the first pour, so that every count of the
// level's building was made in the same boxes. The tank; then down the water's way each shaft, tunnel, slab (its gap and its hole), the room under the gap and the
// drain in that room's floor; the funnel and the vessel; and last the hall, the terrace and the whole level, so that "elsewhere" is nothing in the level at all.
const rmSlab = (n) => {
  const s = A.slabs[n - 1];
  const top = s.y + 2;
  const floor = top + A.room;
  const west = s.gap === 'west';
  const gap = west ? A.west : A.east;
  const next = A.slabs[n]?.y ?? A.hall.y0 + 4;
  return [
    { name: `tunnel ${n}`, x: A.west, y: s.y - 4, w: A.east + 2 - A.west, h: 4 },
    { name: `slab ${n}`, x: A.west, y: s.y, w: A.east + 2 - A.west, h: 2 },
    { name: `waste ${n}`, x: gap - 2, y: floor, w: 6, h: 2 },
    { name: `room ${n}`, x: west ? 12 : A.west + 3, y: top, w: west ? A.east - 13 : 21, h: A.room },
    { name: `shaft ${n + 1}`, x: west ? A.east : A.west, y: top, w: 2, h: next - 4 - top },
  ];
};
export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'shaft 1', x: A.west, y: A.terrace, w: 2, h: A.slabs[0].y - 4 - A.terrace },
  ...rmSlab(1),
  ...rmSlab(2),
  ...rmSlab(3),
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.jar.x - 1, y: A.funnel.top, w: A.jar.w + 2, h: A.jar.y - A.funnel.top },
  { name: 'hall', x: A.hall.x0, y: A.hall.y0, w: A.hall.x1 - A.hall.x0 + 1, h: A.hall.floor - A.hall.y0 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: A.terrace },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

// The rooms' floors, the hall's floor and the funnel's grate, as the feet stand on them, and the middle of each column.
const FLOOR = A.slabs.map((s) => px(s.y + 2 + A.room));
const HALL = px(A.hall.floor);
const THROAT = px(A.jar.y - 1);
const MID = { west: px(A.west + 1), east: px(A.east + 1) };
const gapOf = (n) => [A.slabs[n - 1].gap === 'west' ? A.west : A.east, A.slabs[n - 1].y];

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
  return { steer, f1, planned, state, where, ran, fly, walkTo, down, setBlock, val, take, water };
}

// Before the play: the level's one rule, seen broken. Two gaps are plugged and the valve opened by the tool, the third gap left open, and the whole tank goes
// down that gap's drain and is gone: it does not come back to the tank, as it would in any level of the main run. Then the run is begun again.
export async function opening({ read, waitGame, waitFor, check, water }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  const laid = (await water()).alive;
  await read((places) => {
    const g = sluice.game;
    for (const [tx, ty] of places) g.byId.blocks.set.push({ tx, ty, at: g.time, armed: true });
    Object.assign(g.byId.valve1, { open: true, out: 1, spin: 1 });
  }, [gapOf(1), gapOf(2)]);
  await waitGame(25);
  const w = await water();
  const out = await read(() => sluice.game.byId.vessel.out);
  check('with the third gap left open the vessel takes under a tenth of the tank', out < 0.1, `the vessel ${out.toFixed(3)}`);
  check('and the water that went down the gap is gone: none is waiting to come back, and the tank is not filled again', w.waiting === 0 && w.tank < 200 && w.gone > laid * 0.8, `${JSON.stringify(w)} of ${laid} laid`);
  await read(() => sluice.restart());
  await waitFor(() => sluice.game.time < 1, 5);
  await waitGame(0.5);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, walkTo, down, setBlock, take, planned, where, ran }) {
      // Off the terrace by the drop at its west, into the first room.
      const fell = await down(px(A.drop.x0 + 1), FLOOR[0]);
      check('the drop at the terrace\'s west lets the player into the first room', fell.met, `${JSON.stringify(await where())} after ${f1(fell.t)}s`);
      // Each room: its gem, its gap plugged from the floor under it, and out by the hatch into the shaft beside it, which drops the player through the next gap.
      const side = ['east', 'west', 'east'];
      for (let n = 1; n <= 3; n++) {
        check(`the gem of room ${n} is taken`, await take(n, 10));
        const [tx, ty] = gapOf(n);
        const set = await setBlock(tx, ty, FLOOR[n - 1]);
        check(`a block is set in gap ${n} from the floor under it`, set.ok && planned.has(set.here), `set ${set.here}; in hand ${set.after.left}; the list ${set.after.set.join(' ')}; ${f1(set.t)}s`);
        if (n === 1) await shot('1-first-block');
        const to = n < 3 ? FLOOR[n] : THROAT;
        const fall = await down(MID[side[n - 1]], to);
        check(n < 3 ? `the hatch of room ${n} lets into the shaft, which drops the player through gap ${n + 1} into room ${n + 1}` : 'the hatch of room 3 lets into the last shaft, which sets the player down on the grate in the funnel\'s throat', fall.met, `${JSON.stringify(await where())} after ${f1(fall.t)}s`);
      }
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all three blocks are still set when the player stands in the funnel', blocks === 3, `${blocks} set`);
      await shot('1-funnel');
      // Out of the funnel over its west rim, to the hall's floor.
      const out = await fly([{ x: MID.east, feet: px(A.funnel.top) - 10 }, { x: px(A.jar.x - 4), feet: px(A.funnel.top) - 10, tol: 5, pass: true }, { x: px(A.valve.x + 5), land: true }], 12);
      check('the funnel is flown out of, to the hall\'s floor', out.ok && Math.abs((await where()).feet - HALL) < 2, JSON.stringify(await where()));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, walkTo, val, water, where, ran, byId, steer }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the tank is shut, the vessel dry and the score nought', !before.tank && before.vessel === 0 && before.score === 0, JSON.stringify(before));
      const laid = (await water()).alive;
      const to = await walkTo(byId.valve1.x + 8, 10);
      check('the valve at the foot is walked into and opens the tank on the terrace', to.met && (await val('valve1', 'open')) && (await val('tank1', 'open')), `${f1(to.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.95, 30);
      const took = (await read(() => sluice.game.time)) - t0;
      check('with every gap plugged the tankful comes down to the funnel and the vessel reads 0.95 or more within 30 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(8);
      await shot('2-vessel');
      const w = await water();
      const now = await read(() => ({ vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the score is the vessel\'s reading', now.score !== null && Math.abs(now.score - now.vessel) < 0.02, JSON.stringify(now));
      check('nothing is waiting to come back, the tank is left with its film and nine tenths of what was laid is alive, in the vessel', w.waiting === 0 && w.tank < 200 && w.alive > laid * 0.9, `${JSON.stringify(w)} of ${laid} laid`);
      // The exit, west along the floor.
      const out = await steer.drive('return { left: true };', 'g.won', 10);
      if (!out.met) ran.out++;
      check('the exit is walked into and ends the run', out.met, `${JSON.stringify(await where())} after ${f1(out.t)}s`);
      const run = await read(() => ({ score: sluice.run?.score ?? null, shell: sluice.shell.state }));
      check('and the run carries the score it left with', run.score !== null && run.score >= 0.95, JSON.stringify(run));
      await waitGame(3);
      await shot('2-cleared');
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
];
