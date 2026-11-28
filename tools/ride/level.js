// The made-up channel a body is carried down in (tools/ride.mjs, served to the page by tools/kinds/lab.js): a registry entry
// `{ id, name, build(shape) }`, `shape` handed in by the lab as a JSON value. It is no real level, no check parses it (not
// `npm run check`, not `checkLevel`), and the page loads it, so it imports nothing a page cannot.
//
// The game is a side view, so a channel is read so: a serpentine of shelves going down a level 64 tiles across, each shelf a corridor
// `hh` tiles tall cut in rock with a bed two rows thick. A stream runs along a bed and falls through a hole two tiles wide (the size
// a body fits) at its downstream end into the next corridor, whose head lies under that hole, with a wall on the hole's far side so
// that it runs the other way. The first corridor is fed by a tank over its head through a mouth `mouth` tiles wide; the last ends in
// four tiles of drain, which give their water back to the tank, so the stream does not stop. Everything else is rock, so no water leaves.
// A player is set down in the head and carried; their dry pocket is a closed chamber at the bottom, where the game starts them.
//
//   shape (every field optional; the first channel is what is said here)
//     lengths  the shelves' bed runs in tiles, [14, 10, 16, 8, 12]; a run counts the two tiles the fall above lands on, not the hole at its end
//     hh       the corridor's height in tiles, 5
//     mouth    the tank's mouth in tiles, 2; tank: [w, h] its inside, [12, 8]
//     sill     a one-tile-wide step this many tiles high in each bed just upstream of its hole (0)
//     drop     each shelf from the second is this many tiles lower in its bed than its corridor's floor would be, stepping down at its middle (0)
//     top      the first corridor's first row, 12
//     gift     a gift the level assumes (src/parts/upgrade.js), held from the first step; none if not said
import { sheet, maskOf, TILE, ROCK, EMPTY, sizeOf } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

export const SIZE = sizeOf(64, 80);
export const DEFAULTS = { lengths: [14, 10, 16, 8, 12], hh: 5, mouth: 2, tank: [12, 8], sill: 0, top: 12 };

// Where everything is, in tiles, for a shape: the corridors (`lo`, `hi` the interior's columns, `top` its first row, `bed` the first row of its bed,
// `dir` +1 flowing right), the holes, the drain and the foot box. Used by the level and by the tool that measures it.
export function layout(shape = {}) {
  const s = { ...DEFAULTS, ...shape };
  const rows = [];
  let lo = 6;
  let hi = 0;
  for (let k = 0; k < s.lengths.length; k++) {
    const dir = k % 2 === 0 ? 1 : -1;
    const w = s.lengths[k] + 2;
    if (k === 0) hi = lo + w - 1;
    else if (dir === 1) hi = lo + w - 1;
    else lo = hi - w + 1;
    const top = s.top + k * (s.hh + 2);
    const last = k === s.lengths.length - 1;
    // The hole is the last two columns at the downstream end; the last shelf has a drain of four there instead.
    const hole = last ? null : dir === 1 ? [hi - 1, hi] : [lo, lo + 1];
    const drain = last ? (dir === 1 ? [hi - 3, hi] : [lo, lo + 3]) : null;
    rows.push({ k, dir, lo, hi, top, bed: top + s.hh, hole, drain, length: s.lengths[k] });
  }
  const end = rows.at(-1);
  const foot = { x0: end.drain[0], x1: end.drain[1], y0: end.top, y1: end.bed - 1 };
  const mouth = [rows[0].lo + 1, rows[0].lo + s.mouth];
  const tank = { w: s.tank[0], h: s.tank[1], x0: 2, y1: s.top - 1 };
  return { s, rows, foot, mouth, tank, pocket: { x: 4, y: 70, w: 6, h: 4 } };
}

export const channel = {
  id: 'ride',
  name: 'Ride',
  build(shape = {}) {
    const L = layout(shape);
    const { s, rows } = L;
    const { tiles, fill, tank, drain, size } = sheet(64, 80);
    fill(0, 0, 63, 79, ROCK);
    for (const r of rows) {
      fill(r.lo, r.top, r.hi, r.bed - 1, EMPTY);
      if (r.hole) fill(r.hole[0], r.bed, r.hole[1], r.bed + 1, EMPTY);
      // A sill: a step in the bed just upstream of the hole.
      if (s.sill && r.hole) {
        const x = r.dir === 1 ? r.hole[0] - 1 : r.hole[1] + 1;
        fill(x, r.bed - s.sill, x, r.bed - 1, ROCK);
      }
    }
    // A closed chamber for the player to wait in while the stream settles.
    fill(L.pocket.x, L.pocket.y, L.pocket.x + L.pocket.w - 1, L.pocket.y + L.pocket.h - 1, EMPTY);
    const t = L.tank;
    fill(t.x0 + 1, t.y1 - t.h, t.x0 + t.w, t.y1 - 1, EMPTY);
    const held = tank(t.x0, t.y1 - t.h - 1, t.x0 + t.w + 1, t.y1, L.mouth[0], L.mouth[1]);
    const end = rows.at(-1);
    drain(end.drain[0], end.drain[1], end.bed);
    const parts = [
      { kind: 'lamp', id: 'tap', x: (L.pocket.x + 1) * TILE, y: (L.pocket.y + 2) * TILE },
      { kind: 'tank', id: 'tank', from: 'tap', ...held },
    ];
    return { tiles, size, assumes: s.gift ? [s.gift] : [], base: maskOf(tiles, size.w, size.h), start: { x: (L.pocket.x + 1) * TILE, y: (L.pocket.y + L.pocket.h) * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

export default channel;
