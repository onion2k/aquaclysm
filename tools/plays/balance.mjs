// Balance, the ninth bonus level, played through by tools/play.mjs on the real liquid (src/levels/balance.js says what it is).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/balance.js';

const A = AT;
const px = (tile) => tile * TILE;

// The block placements the level is built for, and the ones a player might well make: the first gap plugged and one of the two in the tunnel (`best`, the first group of the
// block's plan: the first gap and the two leaks plugged, the third gap, over the pan, left open), and the first gap alone (`partial`: both leaks open, so a part of the stream is
// lost to the drains under them).
export const placements = {
  best: A.best,
  partial: A.best.slice(0, 1),
};

export const rooms = [
  { name: 'tank', x: A.tank.x0, y: A.tank.y0, w: A.tank.x1 - A.tank.x0 + 1, h: A.tank.y1 - A.tank.y0 + 1 },
  { name: 'tank shaft', x: A.tank.o0, y: A.terrace, w: 2, h: A.tunnel.y0 - A.terrace },
  { name: 'tunnel', x: A.tunnel.x0, y: A.tunnel.y0, w: A.tunnel.x1 - A.tunnel.x0 + 1, h: A.slab - A.tunnel.y0 },
  { name: 'slab', x: A.tunnel.x0, y: A.slab, w: A.tunnel.x1 - A.tunnel.x0 + 1, h: 2 },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.jar.x - 1, y: A.funnel.top, w: A.jar.w + 2, h: A.jar.y - A.funnel.top },
  { name: 'right pan', x: 37, y: 50, w: 10, h: 11 },
  { name: 'left pan', x: 5, y: 48, w: 10, h: 13 },
  { name: 'the shelf and its drain', x: A.shelf.pieces[0][0], y: A.shelf.y - 1, w: A.shelf.pieces.at(-1)[1] - A.shelf.pieces[0][0] + 1, h: 3 },
  { name: 'the pit over the gate', x: A.pit.x0, y: A.hall.floor - 2, w: A.pit.x1 - A.pit.x0 + 1, h: A.gate.y + 2 - A.hall.floor + 2 },
  { name: 'hall east of the pan', x: 48, y: A.hall.y0, w: 12, h: A.hall.floor - A.hall.y0 + 2 },
  { name: 'hall under the pans', x: 36, y: A.hall.y0, w: 12, h: A.hall.floor - A.hall.y0 + 2 },
  { name: 'hall west', x: A.hall.x0, y: A.hall.y0, w: 36, h: A.hall.floor - A.hall.y0 + 2 },
  { name: 'the shaft to the funnel', x: A.gate.x - 4, y: A.gate.y + 2, w: A.gate.w + 8, h: A.funnel.top - A.gate.y - 2 },
  { name: 'cavern east of the jar', x: 42, y: A.cave.y0, w: 20, h: A.cave.floor - A.cave.y0 + 2 },
  { name: 'the cavern', x: A.cave.x0, y: A.cave.y0, w: A.cave.x1 - A.cave.x0 + 1, h: A.cave.floor - A.cave.y0 + 2 },
  { name: 'terrace', x: 0, y: 0, w: 64, h: A.terrace + 2 },
  { name: 'the rest', x: 0, y: 0, w: 64, h: 180 },
];

const FLOOR = px(A.cave.floor);
const HALL = px(A.hall.floor);
const SHELF = px(A.shelf.y);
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

// Before the play, the level's rules seen by the tool alone: the valve opened by it, the blocks set by it. With no block set the stream falls through the first gap and is lost;
// with the first gap alone the leaks lose some of it; with the best placement the jar fills; the run is begun again after each.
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
  const part = await pour(placements.partial, 40);
  check('with the leaks open the score is gradual: between 0.15 and 0.85', part.vessel > 0.15 && part.vessel < 0.85, `the vessel ${part.vessel.toFixed(3)}`);
  const best = await pour(placements.best, 40);
  check('with the best placement set by the tool the vessel reads 0.9 or more', best.vessel >= 0.9, `the vessel ${best.vessel.toFixed(3)}`);
}

export const beats = [
  {
    stage: 'start',
    async run({ read, check, shot, f1, fly, walkTo, setBlocks, take, planned, where, ran, steer, val }) {
      // Off the terrace by the hole at its west end, into the hall, where the scales and the pictures are.
      const hole = await walkTo(px(A.entry.x0 + 1) + 4, 12);
      check('the terrace is walked to the hole in its floor', hole.met, JSON.stringify(await where()));
      const landed = await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${HALL}) < 2`, 6);
      if (!landed.met) ran.out++;
      check('and the player comes to stand on the hall\'s floor, by the pictures', landed.met && (await read(() => sluice.game.level.parts.filter((p) => p.kind === 'mural').length)) === 3, JSON.stringify(await where()));
      // The first gem, on the way east under the left pan.
      const w1 = await walkTo(px(22), 12);
      check('the way east under the left pan is walked, dry', w1.met && (await where()).on, JSON.stringify(await where()));
      check('the first gem in the hall is taken', await take(1, 10));
      // East under the right pan to the shelf of grate under the three gaps, and up onto it.
      const under = await walkTo(px(A.shelf.pieces[0][1] + 1) + 8, 14);
      check('the hall\'s floor is walked to under the shelf', under.met, JSON.stringify(await where()));
      const up = await fly([{ x: px(A.shelf.pieces[0][1] + 1) + 8, feet: SHELF - 14, tol: 5, pass: true }, { x: px(A.shelf.pieces[1][0]) + 4, feet: SHELF - 6, land: true }], 12);
      const on = await where();
      check('the player flies up onto the shelf of grate, dry, under the first gap and the two leaks', up.ok && on.on && Math.abs(on.feet - SHELF) < 2, JSON.stringify(on));
      // Each block is a hop straight up from the shelf under its place and a drop back onto the shelf: the first gap's, then the leaks'.
      const hop = (place) =>
        steer.drive(
          `const m = arg.m; const cx = g.player.x + 5; const feet = g.player.y + 14;
          const go = (x, f) => { const want = Math.max(-85, Math.min(85, (x - cx) * 5)); const wantVy = Math.max(-115, Math.min(140, (feet - f) * -5)); return { right: g.player.vx < want - 6, left: g.player.vx > want + 6, jet: g.player.vy > wantVy + 8 }; };
          if (arg.phase === 0) { const c = go(m.x, m.y + 7); if (Math.abs(cx - m.x) <= 2.5 && Math.abs(feet - (m.y + 7)) <= 2.5 && Math.abs(g.player.vy) < 25 && Math.abs(g.player.vx) < 25) { c.place = true; arg.phase = 1; arg.at = +t.toFixed(2); } return c; }
          return { left: cx > m.x + 2, right: cx < m.x - 2 };`,
          'arg.phase === 1 && g.player.onGround',
          10,
          { m: midOf(place), phase: 0, at: null },
        );
      for (const place of A.best) {
        // The first gap's block is set from the shelf's right piece, where the player lands; the leaks' from the left, across the way up between them.
        if (place[0] === A.best[1][0]) {
          const across = await fly([{ x: px(A.shelf.pieces[0][1] + 1) + 8, feet: SHELF - 14, tol: 5, pass: true }, { x: midOf(place).x, feet: SHELF - 6, land: true }], 10);
          check('the player flies across the way up onto the shelf\'s left piece', across.ok && (await where()).on, JSON.stringify(await where()));
        }
        const at = await walkTo(midOf(place).x, 8);
        const one = await hop(place);
        if (!one.met) ran.out++;
        const now = await where();
        const kept = await read(() => sluice.game.byId.blocks.set.map((b) => `${b.tx},${b.ty}`));
        check(`a block is set at ${place.join(',')} by a hop straight up from the shelf under it, and the player is back on the shelf with it still set`, at.met && one.met && planned.has(place.join(',')) && now.on && Math.abs(now.feet - SHELF) < 2 && kept.includes(place.join(',')), `the press ${one.arg?.at}s into a hop of ${f1(one.t)}s; set ${kept.join(' ')}; ${JSON.stringify(now)}`);
      }
      const set = await read(() => { const b = sluice.game.byId.blocks; return { n: b.set.length, left: b.count - b.set.length }; });
      check('three blocks are set, none left in hand, none taken back', set.n === 3 && set.left === 0, JSON.stringify(set));
      await shot('1-blocks');
      // Off the shelf's east end, down the hole in the hall's floor, onto the stair of ledges, and so down to the cavern's floor.
      const down = await steer.drive('return { right: true };', `g.player.onGround && Math.abs(g.player.y + 14 - ${px(A.ledges[1][0])}) < 2`, 12);
      if (!down.met) ran.out++;
      check('and the player walks off the shelf\'s end, and falls through the hole in the hall\'s floor to the first ledge', down.met, JSON.stringify(await where()));
      const off = await steer.drive('return { left: true };', `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR}) < 2`, 12);
      if (!off.met) ran.out++;
      check('then west off the ledges to the cavern\'s floor', off.met, JSON.stringify(await where()));
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all three blocks are still set', blocks === 3, `${blocks} set`);
      const f2 = await walkTo(px(46), 14);
      check('the cavern\'s floor is walked east past the jar', f2.met, JSON.stringify(await where()));
      check('the second gem in the cavern is taken', await take(2, 10));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // A fall is not the end of a try: from the foot the stair of ledges goes back up to the hall, a flight a tank, and the blocks already set are still there.
    stage: 'the stairs',
    async run({ read, check, fly, walkTo, where, ran, steer }) {
      // The ledges alternate, the first and the third at the west of the shaft, the second at the east, with a free column over each: a ledge is come to by flying up the
      // column beside it, to its height, and across onto it. The hole in the hall's floor is over the east column, and the hall's floor beside it is stood on.
      const west = px(A.ledges[0][1]) + 16;
      const east = px(A.down.x0) + 16;
      const under = await walkTo(east, 14);
      check('the foot of the stair is walked to, under the east column', under.met, JSON.stringify(await where()));
      const left = [];
      for (const [k, [row]] of A.ledges.entries()) {
        const from = k % 2 === 0 ? east : west;
        const to = k % 2 === 0 ? west : east;
        const r = await fly([{ x: from, feet: px(row) - 12, tol: 4, pass: true }, { x: to, feet: px(row) - 6, land: true }], 12);
        const now = await where();
        left.push(r.ok && now.on && Math.abs(now.feet - px(row)) < 2);
      }
      check('each ledge of the stair is come to by one flight, up the column beside it and across', left.every(Boolean), `${left.join(' ')}; ${JSON.stringify(await where())}`);
      const RIB = HALL;
      // The last ledge is under a ceiling a tile and a half over it, so it is walked to its east end and the jet lit as the body clears it, into the hole's column.
      const ledge = await steer.drive('return { right: g.player.x + 5 < 474, jet: g.player.x + 5 > 469 };', 'g.player.y + 14 < ' + (px(A.ledges.at(-1)[0]) - 40), 8);
      if (!ledge.met) ran.out++;
      const top = await fly([{ x: east, feet: RIB - 14, tol: 4, pass: true }, { x: px(A.down.x0) - 12, feet: RIB - 4, land: true }], 12);
      const now = await where();
      check('and from the last of them the player comes up through the hole in the hall\'s floor and stands on the hall\'s floor beside it again', top.ok && now.on && Math.abs(now.feet - RIB) < 2, JSON.stringify(now));
      const down = await steer.drive('return { right: true };', `g.player.onGround && Math.abs(g.player.y + 14 - ${px(A.ledges[1][0])}) < 2`, 12);
      if (!down.met) ran.out++;
      const off = await steer.drive('return { left: true };', `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR}) < 2`, 12);
      if (!off.met) ran.out++;
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('down again by the hole and the ledges, and all three blocks are still set', down.met && off.met && blocks === 3, `${blocks} set; ${JSON.stringify(await where())}`);
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, walkTo, fly, val, where, ran, byId, steer, score }) {
      const before = await read(() => ({ tank: sluice.game.byId.tank1.open, vessel: sluice.game.byId.vessel.out, gate: sluice.game.byId.gate1.open, score: sluice.score ?? null }));
      check('the tank is shut, the vessel dry, the gate shut and the score nought', !before.tank && before.vessel === 0 && before.gate < 0.9 && before.score === 0, JSON.stringify(before));
      // The valve and the exit are on a dais a tile high: a walk stops at its edge, and it is hopped up onto.
      const edge = await walkTo(px(A.dais.x1 + 2), 14);
      const stopped = await steer.drive('return { left: true };', 'g.player.x + 5 < ' + (px(A.dais.x1 + 1) - 2), 2);
      check('a walk along the floor stops at the dais\'s edge, the valve untouched', edge.met && !stopped.met && !(await val('valve1', 'open')), JSON.stringify(await where()));
      const to = await fly([{ x: px(A.dais.x1) + 4, feet: FLOOR - 14, tol: 4, pass: true }, { x: byId.valve1.x + 8, feet: FLOOR - 10, land: true }], 10);
      check('the valve on the dais is hopped up to and opens the tank on the terrace', to.ok && (await val('valve1', 'open')) && (await val('tank1', 'open')), `${f1(to.t)}s`);
      const t0 = await read(() => sluice.game.time);
      const tipped = await waitFor(() => sluice.game.byId.gate1.open >= 0.99, 30);
      check('the water the third gap lets into the pan tips the scales and the gate opens', tipped, `${f1((await read(() => sluice.game.time)) - t0)}s; the needle ${(await val('scales1')).toFixed(2)}`);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.9, 50);
      const took = (await read(() => sluice.game.time)) - t0;
      check('with the three blocks set the rest comes into the jar and the vessel reads 0.9 or more within 50 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(10);
      await shot('2-vessel');
      const now = await score();
      check('the score is the vessel\'s reading and it has not fallen back', now.score !== null && Math.abs(now.score - now.vessel) < 0.02 && now.score >= 0.9, JSON.stringify(now));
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
