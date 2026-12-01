// Downpour's play (src/levels/downpour.js says what it is), flown by the pilot, played by tools/play.mjs on the real liquid.
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/downpour.js';

const A = AT;
const px = (tile) => tile * TILE;

// Where the water of the level is counted (tools/water.mjs), in tiles: written before the first pour, so that every count of the level's building was made in the
// same boxes. The tank, its mouth, the vessel and the funnel, the fall in bands of rows down the cavern, the hall's floor west of the funnel and the drains in
// it, the plateau east of the wall (where a jet thrown over the wall lies), the terrace and the whole level, so that "elsewhere" is nothing in the level at all.
export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'mouth', x: A.tank.o0, y: A.terrace, w: 2, h: A.cave.y0 - A.terrace },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.funnel.x0, y: A.funnel.top, w: A.funnel.x1 - A.funnel.x0 + 1, h: A.jar.y - A.funnel.top },
  { name: 'plateau', x: A.wall.x1 + 1, y: A.wall.plateau - 20, w: 60 - A.wall.x1 - 1, h: 20 },
  { name: 'fall 28-60', x: 4, y: 28, w: 56, h: 32 },
  { name: 'fall 60-90', x: 4, y: 60, w: 56, h: 30 },
  { name: 'fall 90-120', x: 4, y: 90, w: 56, h: 30 },
  { name: 'fall 120-153', x: 4, y: 120, w: 56, h: 33 },
  { name: 'hall west', x: 4, y: 153, w: A.funnel.x0 - 4, h: 17 },
  { name: 'hall east', x: A.wall.x0, y: 153, w: 60 - A.wall.x0, h: 17 },
  { name: 'waste', x: 4, y: 170, w: 56, h: 2 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: 24 },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

// What a player is to set, each place the top-left tile of a block: the placement the level is built for (the first group of the block's plan), and one a player
// might well make: the same stair set too high.
export const placements = {
  best: A.best,
  partial: A.partial,
};

const APRON = px(A.funnel.top);
const MESA = px(A.mesa.y0);
const HALL = px(A.floor);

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
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };`;
  // A block whose top-left tile is (tx, ty), set from a hover over the apron: the middle of the body at the middle of the block's square and still, `place` pressed
  // on the first step it is there; then flown back, east and down, to the apron (the body never crosses a block already set: they are set west to east, and every
  // approach is from the apron's side).
  const setBlock = async (tx, ty) => {
    const x = (tx + 1) * TILE;
    const mid = (ty + 1) * TILE;
    await refuel();
    const before = await state();
    const near = `Math.abs(g.player.x + 5 - ${x}) <= 2.5 && Math.abs(g.player.y + 7 - ${mid}) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25`;
    const press = told(await steer.press('place', near, 12, hover(x, mid + T.playerH / 2)), `the press at ${tx}, ${ty}`);
    const back = told(await steer.fly([{ x: px(A.funnel.x0 - 4), feet: mid + 30, tol: 6, pass: true }, { x: px(A.funnel.x0 - 4), land: true }], 12), 'the flight back to the apron');
    const after = await state();
    return { here: `${tx},${ty}`, ok: press.met && back.ok && after.set.includes(`${tx},${ty}`) && !before.set.includes(`${tx},${ty}`), after, t: press.t };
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
  return { steer, f1, planned, state, where, ran, fly, setBlock, val, take, water };
}

// Before the play: the level's two readings, seen. A placement is set by the tool (the blocks pushed into the block's list), the valve opened, and the vessel read
// 25 s on: with none set it takes under a tenth of the tank, with the partial placement between 0.15 and 0.85; and in each the water that is lost is gone and not
// waiting to come back, and the tank is not filled again. Then the run is begun again.
export async function opening({ read, waitGame, waitFor, check, water }) {
  console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
  const pour = async (places) => {
    const laid = (await water()).alive;
    await read((places) => {
      const g = sluice.game;
      for (const [tx, ty] of places) g.byId.blocks.set.push({ tx, ty, at: g.time, armed: true });
      Object.assign(g.byId.valve1, { open: true, out: 1, spin: 1 });
    }, places);
    await waitGame(25);
    const w = await water();
    const out = await read(() => sluice.game.byId.vessel.out);
    await read(() => sluice.restart());
    await waitFor(() => sluice.game.time < 1, 5);
    await waitGame(0.5);
    return { laid, w, out };
  };
  const none = await pour([]);
  check('with no block set the vessel takes under a tenth of the tank', none.out < 0.1, `the vessel ${none.out.toFixed(3)}`);
  check('and the water is gone and not waiting to come back, and the tank is not filled again', none.w.waiting === 0 && none.w.tank < 200 && none.w.gone > none.laid * 0.9, `${JSON.stringify(none.w)} of ${none.laid} laid`);
  const part = await pour(A.partial);
  check('with the partial placement set the vessel reads between 0.15 and 0.85', part.out > 0.15 && part.out < 0.85, `the vessel ${part.out.toFixed(3)}`);
  check('and none of the water waits to come back', part.w.waiting === 0 && part.w.tank < 200, `${JSON.stringify(part.w)} of ${part.laid} laid`);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, setBlock, take, planned, where, ran, steer }) {
      // Up from the hall to the mesa, and from it to the apron, a tank each.
      await fly([{ x: px(A.mesa.x1 + 1) + 8, feet: MESA - 18, tol: 6 }, { x: px(A.mesa.x0) + 8, land: true }], 12);
      check('the mesa is stood on', Math.abs((await where()).feet - MESA) < 2, JSON.stringify(await where()));
      await fly([{ x: px(A.mesa.x0) + 4, feet: APRON - 24, tol: 5 }, { x: px(A.funnel.x0 - 4), land: true }], 12);
      check('the apron is stood on', Math.abs((await where()).feet - APRON) < 2, JSON.stringify(await where()));
      check('the first gem is taken', await take(1, 8));
      // The stair, set west to east from the apron, each from a hover.
      for (const [i, [tx, ty]] of A.best.entries()) {
        const set = await setBlock(tx, ty);
        check(`a block is set at ${tx}, ${ty} from a hover, dry`, set.ok && planned.has(set.here), `set ${set.here}; in hand ${set.after.left}; the list ${set.after.set.join(' ')}; ${f1(set.t)}s`);
        if (i === 0) await shot('1-first-block');
      }
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all the blocks are still set when the player stands on the apron', blocks === A.best.length, `${blocks} set`);
      await shot('1-stair');
      // Down to the floor, by the mesa.
      const out = await fly([{ x: px(A.mesa.x0) + 8, feet: MESA - 12, drop: true }, { x: px(A.mesa.x0) + 8, land: true }], 12);
      check('the player is down on the mesa', out.ok && Math.abs((await where()).feet - MESA) < 2, JSON.stringify(await where()));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, val, water, where, ran, byId, steer }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null, set: sluice.game.byId.blocks.set.length }));
      check('the tank is shut, the vessel dry and the score nought', !before.tank && before.vessel === 0 && before.score === 0, JSON.stringify(before));
      const laid = (await water()).alive;
      // Off the ledge's east edge, down to the floor, and east into the valve.
      const off = await steer.drive('return { right: g.player.x + 5 < ' + (px(A.mesa.x1 + 1) + 4) + ' };', 'g.player.onGround && g.player.y + 14 > ' + (HALL - 2), 8);
      if (!off.met) ran.out++;
      const to = await steer.drive('return { right: true };', 'g.byId.valve1.open', 10);
      if (!to.met) ran.out++;
      check('the valve is walked into and opens the tank on the terrace', to.met && (await val('tank1', 'open')), `${f1(to.t)}s; off ${JSON.stringify(off)}; now ${JSON.stringify(await where())}`);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.95, 40);
      const took = (await read(() => sluice.game.time)) - t0;
      check('with the stair set the tankful comes down to the funnel and the vessel reads 0.95 or more within 40 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(8);
      await shot('2-vessel');
      const w = await water();
      const now = await read(() => ({ vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the score is the vessel\'s reading', now.score !== null && Math.abs(now.score - now.vessel) < 0.02, JSON.stringify(now));
      check('nothing is waiting to come back, the tank is left with its film and nine tenths of what was laid is alive', w.waiting === 0 && w.tank < 200 && w.alive > laid * 0.9, `${JSON.stringify(w)} of ${laid} laid`);
      const out = await steer.drive('return { left: true };', 'g.won', 10);
      if (!out.met) ran.out++;
      check('the exit is walked into and ends the run', out.met, `${JSON.stringify(await where())} after ${f1(out.t)}s`);
      const run = await read(() => ({ score: sluice.run?.score ?? null, shell: sluice.shell.state }));
      check('and the run carries the score it left with', run.score !== null && run.score >= 0.9, JSON.stringify(run));
      await waitGame(3);
      await shot('2-cleared');
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
];
