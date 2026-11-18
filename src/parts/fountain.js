// A fountain: a source whose water comes back not along a tank's top but up out of a nozzle, at
// speed, while the part it is wired to (`from`) says 1, and is held where it waits while it says
// 0, so none is lost. Wired to nothing it is always on. A player over the nozzle is carried up by
// the column as any current carries them and held at its head, `rise` tiles over the floor: it
// is a lift made of water, and turned off it lets them fall back to that floor.
//
// Its def is the nozzle, one tile wide, in tiles: `x` across, which may be a half (so that it can
// stand in the middle of a pocket two tiles wide), and `y` the row it stands on, which is the grate
// of a drain the level lays under it (`drain(x0, x1, y)` in grid.js). Its water
// starts in that drain's pit, laid there and swallowed at once, so a fountain begins as water
// waiting to come back. Whatever of it lands anywhere and is lost (down any drain, or dried up)
// comes back out of the nozzle, so the level gives the column room to fall back around itself,
// onto floor that leads to a drain. `water` is how many particles it has, if not the most it
// needs (see FOUNTAIN).
//
//   { kind: 'fountain', id, from, x, y, rise, water }
import { TILE, CELL, CPT, DRAIN, SOLID_WATER, SOLID_PLAYER, levelSize } from '../levels/grid.js';
import { T } from '../tuning.js';

// What the column was measured to do with the real liquid, on the GPU and the CPU adapter alike,
// over a floor that is all drain: thrown up at `v`, its water tops out near v² / 2g, and a player
// over the nozzle is held with their feet `short` pixels under that, steady to five pixels or so,
// for every speed from 200 to 570 pixels a second (rises of 5 to 50 tiles held to within 6 pixels
// of what is stated). Under about five particles for each pixel a second of speed the column is too
// thin to lift them at all, so a fountain is given six. It is thin at its foot, too: standing, it
// takes a player up only with their middle within three or four pixels of the nozzle's, and pushes
// one standing further off aside. A wall against the nozzle's side puts them there: walked into,
// it stops them with their middle a pixel off the nozzle's, and the column holds them there at the
// same height, bobbing by up to fifteen pixels where in the open it bobs by five. Its water must fall back clear of
// itself: in a shaft narrower than about nine tiles it falls on the player and they are let down. No
// particle may go faster than most of a cell in a substep (`UPDATE` in src/liquid.js): 576 at six
// substeps, so the most a fountain throws is `fastest`, which is a rise of about 55 tiles.
export const FOUNTAIN = {
  short: 10,
  perSpeed: 6,
  fastest: 570,
  // What its lint holds a level to, from the same measurements: the column takes a player up with
  // their middle within `foot` pixels of the nozzle's, and its shaft is `shaft` tiles wide or more.
  foot: 4,
  shaft: 9,
};

// The inlet is a sliver just over the grate, a pixel in from each side of the nozzle, so that
// water comes back above the drain it went down and never inside it.
const MOUTH = { inset: 1, depth: 3, lift: 4 };

// How fast a fountain throws to hold the player's feet `rise` tiles over its floor.
export const speedFor = (rise) => Math.sqrt(2 * T.liquidGravity * (rise * TILE + FOUNTAIN.short));

// Where a fountain's water comes back to, on or off: up out of the nozzle when on, and held
// waiting when off. Both take it back, so a fountain off loses nothing.
export function nozzleInlet(f, on) {
  return { x: f.x * TILE + MOUTH.inset, y: f.y * TILE - MOUTH.lift, w: TILE - MOUTH.inset * 2, h: MOUTH.depth, vx: 0, vy: -speedFor(f.rise), back: true, hold: !on };
}

const always = (def) => def.from === undefined || def.from === null;

export default {
  // A made-up one, for the tools that build a level of every kind: its nozzle on a drain in the
  // floor. On or off, it is drawn the same: its column is the liquid's.
  sample: {
    size: [12, 12],
    make: (r) => {
      r.drain(r.x + 4, r.x + 7, r.y + r.h - 1);
      return [{ kind: 'fountain', id: r.id('fountain'), x: r.x + 5, y: r.y + r.h - 1, rise: 5 }];
    },
  },
  source: true,
  // What its builders learnt (and FOUNTAIN says): a drain under the nozzle, which `create` refuses a
  // fountain without; a wall against one side of the nozzle, which stops a player walked into it
  // with their middle within FOUNTAIN.foot pixels of the nozzle's, where the column takes them up; a
  // shaft nine tiles wide or more where it holds them, or its water falls back on them; a ledge to
  // step off onto, its top a tile under where it holds their feet; and a floor that leads what it
  // throws to a drain, from wherever it falls about its head.
  lint(def, level, look) {
    const { gw } = levelSize(level);
    const said = [];
    const where = `the fountain "${def.id}" at tile ${def.x}, ${def.y}`;
    const x0 = Math.round(def.x * CPT);
    const floor = def.y * CPT;
    const mid = (def.x + 0.5) * TILE;
    let drained = Number.isInteger(def.y) && Number.isInteger(def.x * 2);
    for (let cx = x0; drained && cx < x0 + CPT; cx++) drained = !!(look.mask(cx, floor + CPT + 1) & DRAIN) && !(look.mask(cx, floor) & SOLID_WATER);
    if (!drained) said.push(`${where} stands on no drain: lay a grate over a drain's pit under its nozzle (\`drain(x0, x1, y)\`), a whole or a half tile across`);
    // The nearest wall on each side at the player's feet, within a tile of the nozzle.
    const walled = [-1, 1].some((side) => {
      for (let k = 0; k < CPT * 2; k++) {
        const cx = side < 0 ? x0 - 1 - k : x0 + CPT + k;
        if (!(look.mask(cx, floor - 1) & SOLID_PLAYER)) continue;
        const middle = side < 0 ? (cx + 1) * CELL + T.playerW / 2 : cx * CELL - T.playerW / 2;
        return Math.abs(middle - mid) <= FOUNTAIN.foot;
      }
      return false;
    });
    if (!walled) said.push(`${where} has no wall against a side of its nozzle: the column takes a player up only with their middle within ${FOUNTAIN.foot} pixels of the nozzle's, so stand a wall flush with one side for them to walk into`);
    // The shaft, over the two tiles where the player is held and the tile over them.
    const held = def.y - def.rise;
    for (let ty = held - 3; ty < held; ty++) {
      const cy = ty * CPT + CPT / 2;
      if (!look.open(x0 + 1, cy)) continue;
      let a = x0 + 1;
      let b = x0 + 1;
      while (a > 0 && look.open(a - 1, cy)) a--;
      while (b < gw - 1 && look.open(b + 1, cy)) b++;
      const wide = (b - a + 1) / CPT;
      if (wide < FOUNTAIN.shaft) {
        said.push(`${where} rises in a shaft ${wide} tiles wide at row ${ty}, where it holds the player: its water falls back on them in a shaft under ${FOUNTAIN.shaft} tiles, and lets them down; widen it`);
        break;
      }
    }
    // A ledge beside the column, its top a tile under the feet it holds, with air over it.
    const nx = Math.floor(def.x);
    let ledge = false;
    for (let dx = 1; dx <= 5 && !ledge; dx++)
      for (const tx of [nx - dx, Math.ceil(def.x) + dx]) {
        const top = (held + 1) * CPT;
        if (look.mask(tx * CPT + 1, top) & SOLID_PLAYER && !(look.mask(tx * CPT + 1, top - 1) & SOLID_PLAYER)) ledge = true;
      }
    if (!ledge) said.push(`${where} holds the player's feet at row ${held} and has no ledge to step off onto: lay one beside the column with its top at row ${held + 1}, a tile under the feet, since they bob by a few pixels there; grate, so the spray falls through it`);
    // Where its water falls: about its head, across the shaft, let go and followed down.
    const head = Math.max(0, Math.round((def.y * TILE - def.rise * TILE - FOUNTAIN.short) / CELL));
    for (let dx = -4; dx <= 4; dx++) {
      const cx = x0 + 1 + dx * CPT;
      if (!look.open(cx, head)) continue;
      const f = look.flood([[cx, head]]);
      if (!f.drain) {
        said.push(`${where} throws water that falls about tile ${Math.floor(cx / CPT)}, ${Math.floor(head / CPT)} and comes to lie still${f.rest ? ` at tile ${f.rest.x}, ${f.rest.y}` : ''}, where it never comes back to the nozzle: give the floor there a fall to a drain, or make it grate`);
        break;
      }
    }
    return said;
  },
  // What it carries: its own water, and no other's. Its water is laid in the drain's pit under its
  // nozzle, which swallows it, and comes back up the column, so a flood of it from where it is laid
  // ends at once; this takes it on from that pit and lets it go up the column and about its head,
  // four tiles each way, where its lint has it fall. Another source's water that goes down the same
  // drain goes home to its own tank, not up the column, which is why it says `of`.
  carries(def) {
    if (!(def.rise > 0) || !Number.isInteger(def.y) || !Number.isInteger(def.x * 2)) return [];
    const x0 = Math.round(def.x * CPT);
    const floor = def.y * CPT;
    const head = Math.max(0, Math.round((def.y * TILE - def.rise * TILE - FOUNTAIN.short) / CELL));
    const lets = [];
    for (let cy = head; cy < floor; cy++) for (let cx = x0; cx < x0 + CPT; cx++) lets.push([cx, cy]);
    for (let cx = x0 - 4 * CPT; cx < x0 + 5 * CPT; cx++) if (cx < x0 || cx >= x0 + CPT) lets.push([cx, head]);
    return [{ takes: [x0, floor + CPT, x0 + CPT, floor + 2 * CPT], lets, of: def.id }];
  },
  // A fountain the liquid cannot throw, or one with no drain under it to keep its water in, is
  // refused here, by name, and not left to misbehave on the page.
  create(def, level) {
    const speed = speedFor(def.rise);
    if (!(def.rise > 0) || speed > FOUNTAIN.fastest) throw new Error(`fountain "${def.id}" is to rise ${def.rise} tiles: a fountain rises more than 0 and at most ${Math.floor((FOUNTAIN.fastest ** 2 / (2 * T.liquidGravity) - FOUNTAIN.short) / TILE)}`);
    // Every cell across the nozzle has the grate's row open to water and the pit's row a drain.
    const x0 = Math.round(def.x * CPT);
    const { gw } = levelSize(level);
    let drained = Number.isInteger(def.y) && Number.isInteger(def.x * 2);
    for (let cx = x0; drained && cx < x0 + CPT; cx++) drained = !!(level.base[((def.y + 1) * CPT + 1) * gw + cx] & DRAIN) && !(level.base[def.y * CPT * gw + cx] & SOLID_WATER);
    if (!drained) throw new Error(`fountain "${def.id}" stands on no drain: under its nozzle at tile ${def.x}, ${def.y} must be a grate over a drain's pit, a whole or a half tile across`);
    return { x: def.x, y: def.y, rise: def.rise, speed, water: def.water ?? Math.ceil(FOUNTAIN.perSpeed * speed), on: always(def) };
  },
  inlet: (def) => nozzleInlet(def, always(def)),
  // Two boxes: the whole column, from the grate to its head, which is what it is heard as; and
  // its head, where it breaks into spray, which reads water only while the column is up.
  probes(f) {
    const x0 = (f.x * TILE - 4) / CELL;
    const x1 = ((f.x + 1) * TILE + 4) / CELL;
    const floor = f.y * CPT;
    const head = Math.round((f.y * TILE - f.rise * TILE - FOUNTAIN.short) / CELL);
    return [
      [x0, Math.max(0, head - 8), x1, floor],
      [x0, Math.max(0, head - 8), x1, head + 8],
    ];
  },
  step(f, ctx) {
    const on = f.from === null ? true : ctx.signal(f.from) >= 0.5;
    if (on !== f.on) ctx.inlet(nozzleInlet(f, on));
    f.on = on;
    f.out = on ? 1 : 0;
  },
  // Laid in the drain's pit under the nozzle, which swallows it in the first substep: it is the
  // fountain's store, and comes out of the nozzle once its wait is over, if the fountain is on.
  lay(f, rnd, put) {
    const n = f.water ?? Math.ceil(FOUNTAIN.perSpeed * speedFor(f.rise));
    for (let i = 0; i < n; i++) put(f.x * TILE + 1 + rnd() * (TILE - 2), (f.y + 1) * TILE + 1 + rnd() * (TILE - 2));
  },
  // Worked without the liquid, as tools/reach.mjs needs: on, and its column stood in for by still
  // water the nozzle's width whose surface floats the player with their feet at the column's head.
  // Still water is how the search knows to carry a player up. It is not the column: it floats them
  // up at its own pace, not the column's; it takes them wherever their middle is over the nozzle,
  // where the real column takes up a player standing only within three or four pixels of the
  // nozzle's middle (see FOUNTAIN); and it holds them dead still where the real one bobs by five.
  work(f) {
    f.on = true;
    f.out = 1;
    const floor = f.y * TILE;
    return { water: { x0: f.x * TILE, x1: (f.x + 1) * TILE, surface: floor - f.rise * TILE - FOUNTAIN.short, bed: floor } };
  },
};
