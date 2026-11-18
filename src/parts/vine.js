// A vine: a shoot whose foot is the tile { x, y }, which grows straight up while it is watered, a
// tile at a time up to `height` tiles, and never back down. The sensor at its foot counts the
// water standing or running there, and what it drinks is how tall it is: `need` particles times
// seconds a tile (`T.vineNeed` if the entry says none), so a stream grows it quickly and a trickle
// slowly, and it stops where it is when the water stops. Its `out` is how much of it has grown,
// from 0 to 1, so a door or a pump may be turned by it.
//
// Each tile it has grown puts out a leaf: a ledge a tile wide and `T.vineLeaf` pixels thick at the
// top of that tile, standing out from the stem to the right and the left in turn, the first to the
// right (all to one side if `lean` says 'left' or 'right'). A leaf is solid to the player alone,
// so water falls through it; and it is solid only while the player's feet are at or over its top,
// which is how it is a ledge one way: a player under it rises through it, and lands on it from
// above. A leaf does not open into the player, or into anything solid: it waits, as the lift does.
//
//   { kind: 'vine', id, x, y, height, lean?: 'left' | 'right', need? }
import { TILE, CELL, CPT, levelSize, EMPTY, ROCK, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

// A leaf over a held burn's reach less this from the rung under it cannot be landed on: the
// margin a climb a gift carries is held to (`upgrade` in src/parts/upgrade.js).
const CLEARS = 24;

// Which way leaf k (1 for the first tile grown) stands out from the stem: -1 left, 1 right.
export const sideOf = (v, k) => (v.lean === 'left' ? -1 : v.lean === 'right' ? 1 : k % 2 ? 1 : -1);
// Leaf k's box, in level pixels: the tile beside the stem on its side, the top of its row.
export const leafBox = (v, k) => ({ x: (v.x + sideOf(v, k)) * TILE, y: (v.y + 1 - k) * TILE, w: TILE, h: T.vineLeaf });
// The sensor's box at the foot, in cells: the foot's tile and one either side of it.
const footBox = (v) => [(v.x - 1) * CPT, v.y * CPT, (v.x + 2) * CPT, (v.y + 1) * CPT];
const need = (v) => v.need ?? T.vineNeed;

// How many tiles a vine has drunk, and so how tall it is: whole tiles and the part of the next.
const tall = (v) => Math.min(v.height, v.drunk / need(v));

export default {
  // A made-up one, for the tools that build a level of every kind: on the floor, eight tiles to
  // grow. Moved, it is that much grown with every leaf it has grown out; lively, it is drinking.
  sample: {
    size: [5, 10],
    make: (r) => [{ kind: 'vine', id: r.id('vine'), x: r.x + 2, y: r.y + r.h - 1, height: r.h - 2 }],
    move: (v, k) => {
      v.drunk = k * v.height * need(v);
      v.grown = tall(v);
      v.leaves = v.leaves.map((t, i) => (i < Math.floor(v.grown) ? -10 : null));
      v.full = v.grown >= v.height;
      v.out = v.grown / v.height;
    },
    lively: (v) => (v.drinking = true),
    quiet: (v) => (v.drinking = false),
  },
  events: {
    leafOpen: '{x, y, side, n} a vine put out its nth leaf, to that side (-1 left, 1 right)',
    vineGrown: '{x, y} a vine grew to its full height',
  },
  // Refused by name: what makes no sense of a vine.
  create(def, level) {
    const at = `the vine "${def.id}"`;
    if (!Number.isInteger(def.x) || !Number.isInteger(def.y)) throw new Error(`${at} has no foot: its x and y are whole tiles`);
    if (!Number.isInteger(def.height) || def.height < 1) throw new Error(`${at} at tile ${def.x}, ${def.y} has a height of ${def.height}: a vine is a whole number of tiles tall, one or more`);
    if (def.lean !== undefined && def.lean !== 'left' && def.lean !== 'right') throw new Error(`${at} at tile ${def.x}, ${def.y} leans "${def.lean}": a vine leans 'left' or 'right', or is left to put its leaves out in turn`);
    if (def.need !== undefined && !(Number.isFinite(def.need) && def.need > 0)) throw new Error(`${at} at tile ${def.x}, ${def.y} needs ${def.need}: a need is particles times seconds a tile, more than none`);
    // A tool that makes one only to ask it something may hand no level: then there is no rock to ask of.
    const size = levelSize(level);
    const tile = (tx, ty) => (!level?.tiles ? EMPTY : tx < 0 || ty < 0 || tx >= size.w || ty >= size.h ? ROCK : level.tiles[ty * size.w + tx]);
    if (tile(def.x, def.y) !== EMPTY) throw new Error(`${at} has its foot in rock, at tile ${def.x}, ${def.y}: its foot is the tile it stands in, in the air over a floor`);
    for (let k = 2; k <= def.height; k++) {
      const ty = def.y + 1 - k;
      if (tile(def.x, ty) !== EMPTY) throw new Error(`${at} at tile ${def.x}, ${def.y} would grow ${def.height} tiles, and runs into rock at row ${ty}, its tile ${k}: make it ${k - 1} tall, or cut the rock away`);
    }
    // What it has drunk, in particles times seconds; how tall that has made it, in tiles; each
    // leaf's opening, the game's clock when it came out or null while it has not; whether it drank
    // this step and is grown full; and where the player's feet were at the start of the step, in
    // level pixels, which is which of its leaves are solid (null before the first step).
    return { ...def, drunk: 0, grown: 0, leaves: Array.from({ length: def.height }, () => null), drinking: false, full: false, feet: null };
  },
  probes: (v) => [footBox(v)],
  // Before the player moves, it notes where their feet are: a leaf whose top is at or under them
  // is solid for this step's move, and one over them is not, so they go up through it.
  step(v, ctx) {
    v.feet = ctx.player.y + T.playerH;
  },
  // It drinks once the player has moved, as a sprout does, and puts out the leaves it has grown
  // that have room. Its foot does not move, so a late reading is still a reading of the right place.
  after(v, ctx) {
    const n = ctx.readings[0][0];
    v.drinking = !v.full && n >= T.vineSip;
    if (v.drinking) {
      v.drunk = Math.min(v.height * need(v), v.drunk + Math.min(n, T.vineGulp) * ctx.dt);
      v.grown = tall(v);
      v.out = v.grown / v.height;
    }
    const whole = Math.floor(v.grown + 1e-9);
    for (let k = 1; k <= whole; k++) {
      if (v.leaves[k - 1] !== null) continue;
      const box = leafBox(v, k);
      if (ctx.touching(box)) continue;
      let shut = false;
      for (let cy = box.y / CELL; cy < (box.y + box.h) / CELL && !shut; cy++) for (let cx = box.x / CELL; cx < (box.x + box.w) / CELL && !shut; cx++) shut = ctx.solid(cx, cy);
      if (shut) continue;
      v.leaves[k - 1] = ctx.time;
      ctx.emit({ type: 'leafOpen', x: box.x + box.w / 2, y: box.y + box.h / 2, side: sideOf(v, k), n: k, id: v.id });
    }
    if (!v.full && v.grown >= v.height) {
      v.full = true;
      v.drinking = false;
      ctx.emit({ type: 'vineGrown', x: (v.x + 0.5) * TILE, y: (v.y + 1 - v.height) * TILE, id: v.id });
    }
  },
  // Each leaf that is out, solid to the player while their feet are at or over its top; none of
  // it to the water. A leaf not out, or under the feet, is a box of no size.
  solids(v, put) {
    for (let k = 1; k <= v.height; k++) {
      const box = leafBox(v, k);
      const firm = v.leaves[k - 1] !== null && v.feet !== null && v.feet <= box.y;
      put(box.x / CELL, box.y / CELL, firm ? CPT : 0, firm ? box.h / CELL : 0, SOLID_PLAYER);
    }
  },
  // As the proof stands it in: grown to its full height, every leaf out.
  work(v) {
    v.drunk = v.height * need(v);
    v.grown = v.height;
    v.leaves = v.leaves.map(() => -10);
    v.full = true;
    v.drinking = false;
    v.out = 1;
    return {};
  },
  // What its builders learnt, as rules: water must be able to come to its foot; a leaf must have
  // room to open; the ladder it makes must be climbable with the plain pack; and grown early, it
  // must not shut a way the level's stages are proved without it.
  lint(def, level, look) {
    const said = [];
    const v = { ...def };
    const at = `the vine "${v.id}" at tile ${v.x}, ${v.y}`;
    const box = footBox(v);
    if (!look.feeds(box).sources.length) said.push(`${at} stands where no water comes: nothing the level lays, let go, runs to its foot (tiles ${v.x - 1} to ${v.x + 1} on row ${v.y}); lead a gutter or a fall of water there, with a drain past it so that it keeps running`);
    // Its leaves, and which of them rock shuts out for good.
    const rungs = [];
    const rocked = [];
    for (let k = 1; k <= v.height; k++) {
      const b = leafBox(v, k);
      if (look.tile(b.x / TILE, b.y / TILE) !== EMPTY) rocked.push(k);
      else rungs.push({ k, top: b.y });
    }
    if (rocked.length) {
      const tiles = rocked.map((k) => `${v.x + sideOf(v, k)}, ${v.y + 1 - k}`);
      said.push(`${at} would have to open ${rocked.length === 1 ? 'a leaf' : `${rocked.length} leaves`} into rock, at tile${rocked.length === 1 ? '' : 's'} ${tiles.join('; ')}, and ${rocked.length === 1 ? 'it waits' : 'they wait'} for ever: lean it away from the rock (\`lean: '${sideOf(v, rocked[0]) < 0 ? 'right' : 'left'}'\`), or stand it a tile clear`);
    }
    // The ladder: the floor under the foot if there is one, then every leaf that can open.
    const reach = look.climb([]) - CLEARS;
    const floor = look.tile(v.x, v.y + 1) !== EMPTY ? [{ k: 0, top: (v.y + 1) * TILE }] : [];
    const ladder = [...floor, ...rungs];
    for (let i = 1; i < ladder.length; i++) {
      const gap = ladder[i - 1].top - ladder[i].top;
      if (gap <= reach) continue;
      const from = ladder[i - 1].k ? `its leaf on row ${ladder[i - 1].top / TILE}` : `the floor at its foot`;
      said.push(`${at} leaves a gap of ${gap / TILE} tiles (${gap} pixels) up its climb, from ${from} to its leaf on row ${ladder[i].top / TILE}, where the leaves between are shut out by rock: a held burn of the plain pack climbs ${look.climb([]).toFixed(1)} and lands ${reach.toFixed(1)} up with room to spare; give those leaves room to open`);
    }
    // Grown early: a leaf that leaves no gap the player's width beside it, between it and what
    // stops the player along its row, shuts the way down past it, and a stage proved with the vine
    // not grown may want that way.
    const early = (level.stages ?? []).filter((s) => !(s.worked ?? []).includes(v.id));
    if (early.length) {
      for (const { k, top } of rungs) {
        const b = leafBox(v, k);
        const cy = top / CELL;
        const open = (cx) => !(look.mask(cx, cy) & SOLID_PLAYER) && !(look.mask(cx, cy + 1) & SOLID_PLAYER);
        let left = b.x / CELL;
        while (left > 0 && open(left - 1) && b.x / CELL - left < 16) left--;
        let right = (b.x + b.w) / CELL;
        while (open(right) && right - (b.x + b.w) / CELL < 16) right++;
        // The stem's tile is open to the player: what is beside the leaf on the stem's side runs on through it.
        const wide = Math.max(b.x / CELL - left, right - (b.x + b.w) / CELL) * CELL;
        if (wide >= T.playerW) continue;
        said.push(`${at} grown shuts the way down past it at row ${top / TILE}: its leaf at tile ${b.x / TILE}, ${top / TILE} leaves ${wide} pixels beside it where a player needs ${T.playerW}, and the stage "${early[0].name}" is proved with it not grown, though water could have grown it by then; widen the shaft, or give that way another way round`);
        break;
      }
    }
    return said;
  },
};
