// Downpour, the second bonus level, played through by tools/play.mjs on the real liquid (src/levels/downpour.js says what it is).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/downpour.js';

const A = AT;
const px = (tile) => tile * TILE;

// The block placements the level is built for, and one a player might well make (the east block missing): each place the top-left tile of a block, as the block's
// `plan` says them. `best` is the plan's first group.
export const placements = {
  best: A.best,
  partial: A.best.slice(0, 2),
};

// Where the level's water is, in boxes of tiles, written before the first pour: the tank; the shaft under its mouth; the roof the blocks make and the air west of
// it that the spray crosses; the funnel and the jar; the floor of the cavern and the foot; the terrace and the whole level. The first box that holds a place is its.
export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'mouth shaft', x: A.tank.o0, y: A.terrace, w: A.tank.o1 - A.tank.o0 + 1, h: A.cave.y0 - A.terrace },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.cave.x0, y: A.funnel.top, w: A.funnel.steps * 2 + 1, h: A.jar.y - A.funnel.top },
  { name: 'fall beside the wall', x: A.tank.o0, y: A.cave.y0, w: A.tank.o1 - A.tank.o0 + 1, h: A.cave.floor - A.cave.y0 },
  { name: 'the cavern', x: A.cave.x0, y: A.cave.y0, w: A.wall.x0 - A.cave.x0, h: A.cave.floor - A.cave.y0 },
  { name: 'the foot', x: A.cave.x0, y: A.cave.floor, w: A.cave.x1 - A.cave.x0 + 1, h: 2 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: A.terrace + 2 },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

const FLOOR = px(A.cave.floor);
// Rows are whole tiles: the middle of a block's square is the corner of its four tiles.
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
  const walkTo = async (x, most = 12) => told(await steer.walkTo(x, most), `a walk to ${x}`);
  const fly = async (points, limit = 12) => {
    await refuel();
    return told(await steer.fly(points, limit), `a flight to ${JSON.stringify(points.at(-1))}`);
  };
  // Towards the point (x, feet) at a speed that falls off as it nears, and held there.
  const hover = (x, feet) =>
    `const cx = g.player.x + 5; const feet = g.player.y + 14; const want = Math.max(-85, Math.min(85, (${x} - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - ${feet}) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 };`;
  // The presses of a row of blocks, each set where the middle of the body is the middle of its square: `place` pressed on the first step the body is there and
  // still, and the hover to the next place taken up on the very step after, since a body let go between two presses falls out of reach (a chain of presses keeps
  // the hold of its last alone, so this is one drive that keeps its own count).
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
  return { steer, f1, planned, state, where, ran, fly, walkTo, setBlocks, val, take, score, hover };
}

// Before the play, the level's rules seen by the tool alone: the valve opened by it, the blocks set by it. With no block set nothing is turned and the stream falls to the
// floor and is lost; with the partial placement the jar fills in part; the run is begun again after each.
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
  const none = await pour([], 30);
  check('with no block set the vessel reads under a tenth', none.vessel < 0.1, `the vessel ${none.vessel.toFixed(3)}`);
  const part = await pour(placements.partial, 30);
  check('with a block fewer the score is gradual: between 0.15 and 0.85', part.vessel > 0.15 && part.vessel < 0.85, `the vessel ${part.vessel.toFixed(3)}`);
  const best = await pour(placements.best, 30);
  check('with the best placement set by the tool the vessel reads 0.9 or more', best.vessel >= 0.9, `the vessel ${best.vessel.toFixed(3)}`);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, walkTo, setBlocks, take, planned, where, ran, steer }) {
      // Off the terrace by the hole in its floor onto the landing, and from it out under the mouth: the blocks are set from the east one to the west one, from a hover.
      const hole = await walkTo(px(A.entry.x0 + 2), 12);
      check('the terrace is walked to the hole in its floor', hole.met, JSON.stringify(await where()));
      // The hole lets onto a landing of grate, where the pictures are: how a block is set, and what a roof of three does to the fall.
      const landed = await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${px(A.landing.y)}) < 2`, 6);
      if (!landed.met) ran.out++;
      check('and the player comes to stand on the landing under it, beside the pictures', landed.met && (await read(() => sluice.game.level.parts.filter((p) => p.kind === 'mural').length)) === 3, JSON.stringify(await where()));
      const row = [...A.best].reverse();
      const set = await setBlocks(row);
      check('three blocks are set in the air, east to west, one hover', set.ok && row.every((pl) => planned.has(pl.join(','))), `in hand ${set.after.left}; the list ${set.after.set.join(' ')}; ${set.at.join(' ')}s`);
      await shot('1-blocks');
      // Down to the floor, dry.
      const down = await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR}) < 2`, 12);
      check('and the player falls to the cavern\'s floor', (down.met ?? down.ok) && true, JSON.stringify(await where()));
      if (!(down.met ?? down.ok)) ran.out++;
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all three blocks are still set', blocks === 3, `${blocks} set`);
      check('the second gem on the floor is taken', await take(2, 10));
      check('the first gem on the floor is taken', await take(1, 10));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, walkTo, val, where, ran, byId, steer, score }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the tank is shut, the vessel dry and the score nought', !before.tank && before.vessel === 0 && before.score === 0, JSON.stringify(before));
      const to = await walkTo(byId.valve1.x + 8, 12);
      check('the valve at the foot is walked into and opens the tank on the terrace', to.met && (await val('valve1', 'open')) && (await val('tank1', 'open')), `${f1(to.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.9, 40);
      const took = (await read(() => sluice.game.time)) - t0;
      check('with the three blocks set the tankful comes into the jar and the vessel reads 0.9 or more within 40 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(10);
      await shot('2-vessel');
      const now = await score();
      check('the score is the vessel\'s reading and it has not fallen back', now.score !== null && Math.abs(now.score - now.vessel) < 0.02 && now.score >= 0.9, JSON.stringify(now));
      // The exit, west along the floor.
      const out = await steer.drive('return { left: true };', 'g.won', 10);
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
