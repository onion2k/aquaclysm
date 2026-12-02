// Thaw, the sixth bonus level, played through by tools/play.mjs on the real liquid (src/levels/thaw.js says what it is).
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { pilotFor } from './pilot.js';
import { AT } from '../../src/levels/thaw.js';

const A = AT;
const px = (tile) => tile * TILE;

// The block placements the level is built for, and one a player might well make (the east block missing): each place the top-left tile of a block, as the block's
// `plan` says them. `best` is the plan's first group.
export const placements = {
  best: A.best,
  partial: A.best.slice(0, 2),
  // the tool's flame: the store is melted whole, as the valve is opened in a level with a tank
  melt: ['ice1', 'ice2', 'ice3'],
  // seconds of the game the melted stores' water lies in the bowl before the valve opens the gate under it
  settle: 6,
};

// Where the level's water is, in boxes of tiles, written before the first pour: the tank; the shaft under its mouth; the roof the blocks make and the air west of
// it that the spray crosses; the funnel and the jar; the floor of the cavern and the foot; the terrace and the whole level. The first box that holds a place is its.
export const rooms = [
  ...A.stores.map((st, i) => ({ name: `tank: store ${i + 1} of ice`, x: st.x, y: st.y, w: st.w, h: st.h })),
  { name: 'tank: the bowl', x: A.bowl.wall, y: A.bowl.y0, w: A.bowl.x1 - A.bowl.wall + 1, h: A.terrace - A.bowl.y0 },
  { name: 'mouth shaft', x: A.mouth.o0, y: A.terrace, w: A.mouth.o1 - A.mouth.o0 + 1, h: A.cave.y0 - A.terrace },
  { name: 'vessel', x: A.jar.x, y: A.jar.y, w: A.jar.w, h: A.jar.h },
  { name: 'funnel', x: A.cave.x0, y: A.funnel.top, w: A.funnel.steps * 2 + 1, h: A.jar.y - A.funnel.top },
  { name: 'fall beside the wall', x: A.mouth.o0, y: A.cave.y0, w: A.mouth.o1 - A.mouth.o0 + 1, h: A.cave.floor - A.cave.y0 },
  { name: 'the gallery', x: A.door.x0, y: A.gallery.y0, w: A.gallery.x1 - A.door.x0 + 1, h: A.gallery.floor - A.gallery.y0 + 1 },
  { name: 'the stairs', x: A.stairs.x0, y: A.gallery.floor + 1, w: A.stairs.x1 - A.stairs.x0 + 1, h: A.wall.y1 - A.gallery.floor },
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
      for (const id of ['ice1', 'ice2', 'ice3']) {
        const f = g.byId[id].f;
        for (let i = 0; i < f.cells.length; i++) if (f.cells[i]) { f.cells[i] = 0; f.heat[i] = 0; f.left--; f.stamp++; }
      }
    }, places);
    await waitGame(placements.settle);
    await read(() => Object.assign(sluice.game.byId.valve1, { open: true, out: 1, spin: 1 }));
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
      // Off the terrace by the hole in its floor, into the gallery in the rock east of the fall, where the pictures are.
      const hole = await walkTo(px(A.entry.x0 + 2), 12);
      check('the terrace is walked to the hole in its floor', hole.met, JSON.stringify(await where()));
      const FLOOR_G = px(A.gallery.floor);
      const landed = await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR_G}) < 2`, 6);
      if (!landed.met) ran.out++;
      check('and the player comes to stand in the gallery, beside the pictures', landed.met && (await read(() => sluice.game.level.parts.filter((p) => p.kind === 'mural').length)) >= 3, JSON.stringify(await where()));
      // The door is a low way through the wall under the east block's place, and a walkway of grate goes on from its sill under all three places: each block is a
      // hop straight up from under it and a drop back, the east one first.
      const LIP = px(A.door.x0) + 7;
      const lip = await walkTo(LIP, 8);
      check('the door to the fall is walked to, dry, a step from where the blocks go', lip.met && (await where()).on, JSON.stringify(await where()));
      // A hop is one drive, with no step let go in it: up to the place and the press on the first step the body is there and still, and down again.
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
      for (const place of [...A.best].reverse()) {
        const under = await walkTo(midOf(place).x, 8);
        const one = await hop(place);
        if (!one.met) ran.out++;
        const now = await where();
        const kept = await read(() => sluice.game.byId.blocks.set.map((b) => `${b.tx},${b.ty}`));
        check(`a block is set at ${place.join(',')} by a hop straight up from the walkway under it, and the player is back on the walkway with it still set`, under.met && one.met && planned.has(place.join(',')) && now.on && Math.abs(now.feet - FLOOR_G) < 2 && kept.includes(place.join(',')), `the press ${one.arg?.at}s into a hop of ${f1(one.t)}s; set ${kept.join(' ')}; ${JSON.stringify(now)}`);
      }
      const set = await read(() => { const b = sluice.game.byId.blocks; return { n: b.set.length, armed: b.set.every((x) => x.armed), left: b.count - b.set.length }; });
      check('three blocks are set side by side under the mouth, each from under it, none taken back', set.n === 3 && set.left === 0, JSON.stringify(set));
      await shot('1-blocks');
      // Down to the floor, dry: off the west end of the walkway, under the blocks.
      const down = await steer.drive(`return { left: g.player.onGround && g.player.y + 14 < ${FLOOR_G + 4} };`, `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR}) < 2`, 12);
      check('and the player walks off the walkway\'s end and falls to the cavern\'s floor', (down.met ?? down.ok) && true, JSON.stringify(await where()));
      if (!(down.met ?? down.ok)) ran.out++;
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('all three blocks are still set', blocks === 3, `${blocks} set`);
      check('the second gem on the floor is taken', await take(2, 10));
      check('the first gem on the floor is taken', await take(1, 10));
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // A fall is not the end of a try: from the foot the stairs in the rock go back up to the gallery, a flight a tank, and the blocks already set are still there.
    stage: 'the stairs',
    async run({ read, check, fly, walkTo, where, ran, steer }) {
      const S = A.stairs;
      const FLOOR_G = px(A.gallery.floor);
      const mid = (x0) => px(x0) + 16;
      // A ledge is come to from the column beside it: up past it there, and across onto it. The first is over the east column, so the climb begins in the west.
      let side = mid(S.ledges[0][1] === S.x0 ? S.hole.x0 : S.x0);
      const under = await walkTo(side, 12);
      check('the foot of the stairs is walked to, under the rock east of the fall', under.met, JSON.stringify(await where()));
      const left = [];
      for (const [row, x0] of S.ledges) {
        const r = await fly([{ x: side, feet: px(row) - 8, tol: 4, pass: true }, { x: mid(x0), feet: px(row) - 6, land: true }], 12);
        const now = await where();
        left.push(r.ok && now.on && Math.abs(now.feet - px(row)) < 2);
        side = mid(x0);
      }
      check('each ledge of the stairs is come to by one flight, from the one under it', left.every(Boolean), `${left.join(' ')}; ${JSON.stringify(await where())}`);
      const top = await fly([{ x: mid(S.hole.x0), feet: px(S.ledges.at(-1)[0]) - 10, tol: 4, pass: true }, { x: mid(S.hole.x0), feet: FLOOR_G - 8, tol: 4, pass: true }, { x: mid(S.x0), feet: FLOOR_G - 6, land: true }], 12);
      const now = await where();
      check('and from the last of them the player comes up through the hole in the gallery\'s floor and stands in the gallery again', top.ok && now.on && Math.abs(now.feet - FLOOR_G) < 2, JSON.stringify(now));
      const blocks = await read(() => sluice.game.byId.blocks.set.length);
      check('and all three blocks are still set', blocks === 3, `${blocks} set; ${JSON.stringify(await where())}`);
      check('no flight, walk or drive of the beat ran out of its time', ran.out === 0, `${ran.out} did`);
    },
  },
  {
    // The store is burnt from a shelf over the terrace, after the blocks are set and from where nothing falls on the player; then they wait on the shelf while the
    // store's water falls, and go down by the door to the floor and the exit.
    stage: 'the water let go',
    async run({ read, waitFor, waitGame, check, shot, f1, walkTo, fly, val, where, ran, steer, score, hover, byId }) {
      const G = A.gallery;
      const FLOOR_G = px(G.floor);
      const before = await read(() => ({ ice: ['ice1', 'ice2', 'ice3'].map((id) => sluice.game.byId[id].out), vessel: sluice.game.byId.vessel.out, score: sluice.score ?? null }));
      check('the stores are whole, the vessel dry and the score nought', before.ice.every((o) => o === 0) && before.vessel === 0 && before.score === 0, JSON.stringify(before));
      // Up from the gallery by the hole it was entered by, onto the terrace east of it.
      const L = A.ledge;
      const under = await walkTo(px(A.entry.x0) + 16, 8);
      const upL = await fly([{ x: px(A.entry.x0) + 16, feet: px(L.y) - 16, tol: 6, pass: true }, { x: px(L.x0) + 8, feet: px(L.y) - 6, land: true }], 12);
      const onL = await where();
      check('the ledge in the gallery is come to by one flight from the floor', under.met && upL.ok && onL.on && Math.abs(onL.feet - px(L.y)) < 2, JSON.stringify(onL));
      const up = await fly([{ x: px(A.entry.x0) + 16, feet: px(L.y) - 12, tol: 5, pass: true }, { x: px(A.entry.x0) + 16, feet: px(A.terrace) - 14, tol: 5, pass: true }, { x: px(A.entry.x1 + 3), feet: px(A.terrace) - 6, land: true }], 12);
      const now = await where();
      check('the gallery is left by the hole in its roof and the player stands on the terrace', under.met && up.ok && now.on && Math.abs(now.feet - px(A.terrace)) < 2, JSON.stringify(now));
      // The three shelves, from the lowest: each is level with the top of a store, with the gap over the one under it, and each store is burnt from the shelf beside it,
      // lowest first (a gap is a tile or two over a store's top and the store above has its water over the one under it). Each is one tank of flame, and the shelf
      // between them fills it again.
      const mid = px(A.stores[0].x) + px(A.stores[0].w) / 2;
      const order = [2, 1, 0];
      const rounds = [];
      let all = true;
      // From wherever the player stands to the shelf k: one shelf at a time, each flown up the east side, over the shelf's end, and landed on (a tank is no more than a
      // shelf and a half).
      const side = px(A.shelves[0].x1 + 1) + 14;
      const climb = async (k) => {
        for (let n = 0; n < 5; n++) {
          const w = await where();
          if (w.on && Math.abs(w.feet - px(A.shelves[k].y)) < 2 && Math.abs(w.x - (px(A.shelves[k].x0) + 4)) < 8) return true;
          const above = A.shelves.map((h, i) => ({ h, i })).filter(({ h }) => px(h.y) < w.feet - 8);
          const j = above.length ? Math.max(...above.map(({ i }) => i)) : 0;
          const sh = A.shelves[j];
          const r = await fly([{ x: side, feet: Math.max(px(sh.y) - 24, 38), tol: 8, pass: true }, { x: px(sh.x0) + 4, feet: px(sh.y) - 6, land: true }], 12);
          if (!r.ok) return false;
        }
        return false;
      };
      for (const k of order) {
        const sh = A.shelves[k];
        const id = A.stores[k].id;
        const shMid = px(sh.x0) + 4;
        // the way onto the shelf: up beside it, east of its end, and over onto it
        const burnBody = `const f = g.byId.${id}.f; const cx = g.player.x + 5; const feet = g.player.y + 14;
          const col = Math.floor(${mid} / 2) - f.x; let j = 0; while (j < f.h && !f.cells[j * f.w + col]) j++;
          const want = (f.y + j) * 2 - 5;
          const wantVy = Math.max(-115, Math.min(140, (feet - want) * -5));
          const vxw = Math.max(-85, Math.min(85, (${mid} - cx) * 5));
          return { jet: g.player.vy > wantVy + 8 && g.player.fuel > 0, right: g.player.vx < vxw - 6, left: g.player.vx > vxw + 6 };`;
        const goes = [];
        let done = false;
        for (let go = 0; go < 4 && !done; go++) {
          const up = await climb(k);
          const on = await where();
          const burn = await steer.drive(burnBody, `g.byId.${id}.out >= 0.97 || g.player.fuel < 0.3`, 14);
          const st = await read((id) => ({ out: sluice.game.byId[id].out, fuel: +sluice.game.player.fuel.toFixed(2) }), id);
          done = st.out >= 0.97;
          goes.push(`${f1(burn.t)}s to ${st.out.toFixed(2)}`);
          // back to the shelf if the tank allows, or to wherever it falls
          const home = await fly([{ x: shMid, feet: px(sh.y) - 10, land: true }], 8);
          if (!(up && on.on && burn.met)) ran.out += !up + !burn.met;
        }
        rounds.push(`${id}: ${goes.join(', then ')}`);
        if (!done) all = false;
        console.log(`  ${rounds.at(-1)}; ${JSON.stringify(await where())}`);
        await shot(`after-${k}`);
      }
      check('each store is burnt away from the shelf beside it, a tank or two, and the player is back on the shelf', all, rounds.join('; '));
      const gone = await waitFor(() => ['ice1', 'ice2', 'ice3'].every((id) => sluice.game.byId[id].out >= 0.97), 10);
      check('the three stores are gone', gone, JSON.stringify(await read(() => ['ice1', 'ice2', 'ice3'].map((id) => +sluice.game.byId[id].out.toFixed(2)))));
      // Their water lies in the bowl on the shut gate: nothing has reached the jar yet.
      await waitGame(6);
      const held = await read(() => ({ vessel: sluice.game.byId.vessel.out, gate: sluice.game.byId.gate1.open, valve: sluice.game.byId.valve1.open }));
      check('the water lies in the bowl on the shut gate and the jar is dry', held.vessel < 0.02 && !held.valve && held.gate === 0, JSON.stringify(held));
      await shot('1-bowl');
      // Down again: off the shelf and along the terrace, the hole to the gallery, the door, the floor, and the valve on the dais.
      const east = await fly([{ x: px(A.shelves[0].x1 + 3), feet: px(A.shelves[0].y) - 14, tol: 6, pass: true }, { x: px(A.entry.x1 + 3), feet: px(A.terrace) - 6, land: true }], 12);
      if (!east.ok) ran.out++;
      const hole2 = await walkTo(px(A.entry.x0 + 2), 14);
      const landed = await steer.drive('return {};', `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR_G}) < 2`, 6);
      if (!landed.met) ran.out++;
      const LIP = px(A.door.x0) + 7;
      await walkTo(LIP, 8);
      const down = await steer.drive(`return { left: g.player.onGround && g.player.y + 14 < ${FLOOR_G + 4} };`, `g.player.onGround && Math.abs(g.player.y + 14 - ${FLOOR}) < 2`, 12);
      if (!down.met) ran.out++;
      check('the player goes down to the floor by the door', east.ok && hole2.met && landed.met && down.met, JSON.stringify(await where()));
      const edge = await walkTo(px(A.dais.x1 + 2), 12);
      const stopped = await steer.drive('return { left: true };', 'g.player.x + 5 < ' + (px(A.dais.x1 + 1) - 2), 2);
      check('a walk along the floor stops at the dais\'s edge, the valve untouched', edge.met && !stopped.met && !(await val('valve1', 'open')), JSON.stringify(await where()));
      const to = await fly([{ x: px(A.dais.x1) + 4, feet: FLOOR - 14, tol: 4, pass: true }, { x: byId.valve1.x + 8, feet: FLOOR - 10, land: true }], 10);
      check('the valve on the dais is hopped up to and opens the gate under the bowl', to.ok && (await val('valve1', 'open')) && (await val('gate1', 'open')) >= 0.99, `${f1(to.t)}s`);
      const t1 = await read(() => sluice.game.time);
      const full = await waitFor(() => sluice.game.byId.vessel.out >= 0.9, 40);
      const took = (await read(() => sluice.game.time)) - t1;
      check('with the three blocks set the bowl\'s water comes into the jar and the vessel reads 0.9 or more within 40 seconds', full, `${(await val('vessel')).toFixed(3)} after ${f1(took)}s`);
      await waitGame(10);
      await shot('2-vessel');
      const sc = await score();
      check('the score is the vessel\'s reading and it has not fallen back', sc.score !== null && Math.abs(sc.score - sc.vessel) < 0.02 && sc.score >= 0.9, JSON.stringify(sc));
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
