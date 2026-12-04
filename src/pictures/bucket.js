// What is seen of a bucket: staves bound with iron and a sight glass that fills as it does; the
// beam it hangs from, under whatever is above it, with a work lamp; and the ropes from the beam
// down to it and over to what it hauls, which pay out as it sinks.
import { TILE, EMPTY } from '../level.js';
import { C } from '../palette.js';
import { sprite, seen, snap, inTiles, wantsPlate, wantsPairs, LANTERN, LANTERN_KEY } from './common.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it:
// a work lamp hung over the bucket from its beam, so it reads in the dark.
const LIGHTS = {
  bucket: { radius: 56, strength: 1, waver: 0.06, shadow: 0.6, rgb: [1, 0.75, 0.45] },
};

// Where the bucket's beam and lamp are, worked out once a level from the tiles over it and the
// streams into it: `beam` is the row of pixels the beam hangs at, and `lamp` where its work lamp
// hangs from the beam, clear of any stream into the bucket.
function rig(b, place) {
  return place.once(`rig ${b.id}`, () => {
    let row = b.y - 1;
    while (row > 0 && place.at(b.x + 1, row) === EMPTY) row--;
    const beam = (row + 1) * TILE;
    const mid = (b.x + b.w / 2) * TILE;
    const into = place.streams.find((s) => s.x > b.x * TILE && s.x < (b.x + b.w) * TILE && s.y < b.y * TILE);
    const left = into ? into.x > mid : false;
    return { beam, lamp: { x: left ? (b.x + 2) * TILE : (b.x + b.w - 2) * TILE, y: beam + 9 } };
  });
}

// The first part the bucket hauls, which its rope runs over to: one placed in tiles, so not a pipe
// that it pumps, which is wired from it as well.
const hauls = (b, byId, place) => place.driven(b.id).map((id) => byId[id]).find((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y));

export default {
  // The middle of its mouth, where the water goes in, as it hangs now.
  mark: (b) => ({ x: (b.x + b.w / 2) * TILE, y: b.y * TILE + snap(b.dy ?? 0) }),
  knobs: { lights: LIGHTS },
  depth: 50,
  // The states a player must tell apart, for tools/shapes.mjs: how full it is, and once full, sunk.
  pairs: [
    { name: 'empty and half full', a: (b) => Object.assign(b, { fill: 0, full: false, dy: 0, out: 0 }), b: (b) => Object.assign(b, { fill: 0.5, full: false, dy: 0, out: 0 }) },
    { name: 'half full and full', a: (b) => Object.assign(b, { fill: 0.5, full: false, dy: 0, out: 0 }), b: (b) => Object.assign(b, { fill: 1, full: true, dy: 0, out: 0 }) },
    { name: 'full and sunk', a: (b) => Object.assign(b, { fill: 1, full: true, dy: 0, out: 0 }), b: (b) => Object.assign(b, { fill: 1, full: true, dy: b.drop, out: 1 }) },
    ...wantsPairs,
  ],
  // The beam, under what is above the bucket, out to what it hauls, and the bracket its lamp hangs from.
  paint({ back: x }, b, level, place) {
    const { beam: y, lamp: l } = rig(b, place);
    const gate = hauls(b, place.byId, place);
    const x0 = b.x * TILE - 4;
    const x1 = gate ? gate.x * TILE : (b.x + b.w) * TILE + 4;
    x.fillStyle = C.slate;
    x.fillRect(x0, y, x1 - x0, 4);
    x.fillStyle = C.steel;
    x.fillRect(x0, y, x1 - x0, 1);
    x.fillStyle = C.deep;
    x.fillRect(x0, y + 3, x1 - x0, 1);
    // A truss of diagonals under it.
    x.fillStyle = C.slate;
    for (let px = x0; px < x1 - 6; px += 8) {
      x.fillRect(px + 1, y + 4, 1, 1);
      x.fillRect(px + 2, y + 5, 1, 1);
      x.fillRect(px + 3, y + 6, 2, 1);
      x.fillRect(px + 5, y + 5, 1, 1);
      x.fillRect(px + 6, y + 4, 1, 1);
    }
    x.fillStyle = C.steel;
    x.fillRect(x0, y + 6, x1 - x0, 1);
    x.fillStyle = C.steel;
    x.fillRect(l.x, y + 4, 1, 3);
    sprite(x, LANTERN, l.x - 2, l.y - 2, false, LANTERN_KEY);
  },
  // The ropes that hang the bucket from its beam and run over to what it hauls: as the bucket
  // sinks, its ropes pay out, the pulleys turn, and the far rope is hauled up.
  back(ctx, b, game, view) {
    const beam = rig(b, view.place).beam;
    const gate = hauls(b, game.byId, view.place);
    const x0 = b.x * TILE + 4;
    const x1 = (b.x + b.w) * TILE - 5;
    const top = b.y * TILE + snap(b.dy);
    const gx = gate ? gate.x * TILE - 2 : x1 + 16;
    const low = Math.max(top, gate ? gate.y * TILE : top);
    if (!seen(view, x0 - 4, beam - 4, gx - x0 + 8, low - beam + 8)) return;
    const run = b.dy;
    const py = beam + 2;
    rope(ctx, view, x0, py + 3, top, -run);
    rope(ctx, view, x1, py + 3, top, -run);
    ropeAcross(ctx, view, x0 + 3, x1 - 2, py - 3, run);
    ropeAcross(ctx, view, x1 + 3, gx - 2, py - 3, run);
    if (gate) rope(ctx, view, gx, py + 3, gate.y * TILE - 5, run);
    for (const px of [x0, x1, gx]) if (seen(view, px - 3, py - 3, 7, 7)) pulley(ctx, px, py, run);
  },
  front(ctx, b, game, view) {
    const bx = b.x * TILE;
    const by = b.y * TILE + snap(b.dy);
    const w = b.w * TILE;
    const h = b.h * TILE;
    if (!seen(view, bx, by, w, h)) return;
    // The two walls, each two staves, and the floor, two planks: red wood, each plank lit along
    // one edge and parted from the next by a dark seam, with a knot here and there.
    for (const sx of [bx, bx + w - TILE]) {
      ctx.fillStyle = C.red;
      ctx.fillRect(sx, by, TILE, h - TILE);
      ctx.fillStyle = C.orange;
      ctx.fillRect(sx, by, 1, h - TILE);
      ctx.fillRect(sx + 4, by, 1, h - TILE);
      ctx.fillStyle = C.plum;
      ctx.fillRect(sx + 3, by, 1, h - TILE);
      ctx.fillRect(sx + 7, by, 1, h - TILE);
      ctx.fillRect(sx + 2, by + 21, 1, 2);
      ctx.fillRect(sx + 5, by + 37, 1, 2);
    }
    ctx.fillStyle = C.red;
    ctx.fillRect(bx, by + h - TILE, w, TILE);
    ctx.fillStyle = C.orange;
    ctx.fillRect(bx + TILE, by + h - TILE, w - TILE * 2, 1);
    ctx.fillRect(bx, by + h - 4, w, 1);
    ctx.fillStyle = C.plum;
    ctx.fillRect(bx, by + h - 5, w, 1);
    ctx.fillRect(bx, by + h - 1, w, 1);
    for (let px = bx + 19; px < bx + w - 8; px += 22) ctx.fillRect(px, by + h - 7, 2, 1);
    // Iron hoops round it, riveted, standing a pixel proud of the wood.
    for (const hy of [by + 5, by + h - 16]) {
      for (const sx of [bx - 1, bx + w - TILE]) {
        ctx.fillStyle = C.slate;
        ctx.fillRect(sx, hy, TILE + 1, 3);
        ctx.fillStyle = C.silver;
        ctx.fillRect(sx, hy, TILE + 1, 1);
        ctx.fillStyle = C.white;
        ctx.fillRect(sx + 4, hy + 1, 1, 1);
      }
    }
    ctx.fillStyle = C.slate;
    ctx.fillRect(bx - 1, by + h - 3, w + 2, 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(bx - 1, by + h - 3, w + 2, 1);
    // The rims, and the rope's eye on each.
    ctx.fillStyle = C.orange;
    ctx.fillRect(bx, by, TILE, 1);
    ctx.fillRect(bx + w - TILE, by, TILE, 1);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(bx + 3, by - 2, 3, 2);
    ctx.fillRect(bx + w - 6, by - 2, 3, 2);
    // The sight glass.
    const room = h - TILE * 2 - 2;
    const mark = Math.round(room * b.fill);
    ctx.fillStyle = C.slate;
    ctx.fillRect(bx + 4, by + TILE - 1, 4, room + 2);
    ctx.fillStyle = C.night;
    ctx.fillRect(bx + 5, by + TILE, 2, room);
    if (mark > 0) {
      ctx.fillStyle = b.full ? C.lime : C.sky;
      ctx.fillRect(bx + 5, by + TILE + room - mark, 2, mark);
    }
    // What it wants, on the face of its right wall between the hoops, if it wants one liquid.
    if (b.wants) wantsPlate(ctx, b.wants, bx + w - 9, by + Math.round((h - TILE - 9) / 2));
  },
  // The work lamp over it, wavering a little.
  lights(b, game, put, place) {
    const l = rig(b, place).lamp;
    put(l.x, l.y, LIGHTS.bucket, 1 + LIGHTS.bucket.waver * Math.sin(game.time * 5.3 + 0.7));
  },
  keep(b) {
    const room = inTiles(b.x - 2, b.y - 1, b.w + 4, b.h + 4);
    room.h += b.drop;
    return { chains: [inTiles(b.x - 3, b.y - 6, b.w + 6, b.h + 12)], mushrooms: [room] };
  },
};

// A rope, twisted: its strands catch the light every third pixel, and move as the rope does.
// Only the part of it on the screen is drawn.
function rope(ctx, view, x, from, to, run) {
  const y0 = Math.max(from, view.y);
  const y1 = Math.min(to, view.y + view.h);
  if (y1 <= y0 || x < view.x || x >= view.x + view.w) return;
  ctx.fillStyle = C.orange;
  ctx.fillRect(x, y0, 1, y1 - y0);
  ctx.fillStyle = C.yellow;
  const off = (((Math.round(run) - from) % 3) + 3) % 3;
  for (let y = from + off + Math.max(0, Math.ceil((y0 - from - off) / 3)) * 3; y < y1; y += 3) ctx.fillRect(x, y, 1, 1);
}
function ropeAcross(ctx, view, from, to, y, run) {
  const x0 = Math.max(from, view.x);
  const x1 = Math.min(to, view.x + view.w);
  if (x1 <= x0 || y < view.y || y >= view.y + view.h) return;
  ctx.fillStyle = C.orange;
  ctx.fillRect(x0, y, x1 - x0, 1);
  ctx.fillStyle = C.yellow;
  const off = (((Math.round(run) - from) % 3) + 3) % 3;
  for (let x = from + off + Math.max(0, Math.ceil((x0 - from - off) / 3)) * 3; x < x1; x += 3) ctx.fillRect(x, y, 1, 1);
}
// A pulley, its spokes turned by how far its rope has run.
function pulley(ctx, x, y, run) {
  ctx.fillStyle = C.slate;
  ctx.fillRect(x - 3, y - 2, 7, 5);
  ctx.fillRect(x - 2, y - 3, 5, 7);
  ctx.fillStyle = C.steel;
  if (((Math.round(run / 2) % 2) + 2) % 2) {
    ctx.fillRect(x - 2, y, 5, 1);
    ctx.fillRect(x, y - 2, 1, 5);
  } else {
    ctx.fillRect(x - 1, y - 1, 1, 1);
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x + 1, y - 1, 1, 1);
    ctx.fillRect(x - 1, y + 1, 1, 1);
  }
  ctx.fillStyle = C.silver;
  ctx.fillRect(x, y, 1, 1);
}
