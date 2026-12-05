// The boxes a level's water is counted in (tools/water.mjs), made from the level's own parts: a box a tile wider each way round every
// tank, bucket, well, pool and pit, and every wheel's zone, then the level in bands of whole columns, west to east, which leave no column
// out, so that "elsewhere" is nothing in the level. The first box named has a particle that lies in two, so a vessel's water is its
// own and a band's is what lies in that part of the level outside its vessels. For the wide levels whose plays said no rooms of their
// own (one to five, plans/meantime.md part 3); tools/water/check.mjs holds them to their level as it holds every play's.
import { buildLevel } from '../../src/level.js';

const KEPT = new Set(['tank', 'bucket', 'well', 'pool', 'pit']);

// `bands` is [[name, x0, x1], ...] in tiles, west to east, each band's x0 one past the last's x1 and the last ending at the level's east edge.
export function boxesOf(id, bands) {
  const level = buildLevel(id);
  const { w, h } = level.size;
  const clip = (b) => {
    const x = Math.max(0, b.x);
    const y = Math.max(0, b.y);
    return { name: b.name, x, y, w: Math.min(w, b.x + b.w) - x, h: Math.min(h, b.y + b.h) - y };
  };
  const boxes = [];
  for (const p of level.parts) {
    if (KEPT.has(p.kind) && [p.x, p.y, p.w, p.h].every(Number.isFinite)) boxes.push(clip({ name: p.id, x: Math.floor(p.x) - 1, y: Math.floor(p.y) - 1, w: Math.ceil(p.w) + 2, h: Math.ceil(p.h) + 2 }));
    else if (p.zone) boxes.push(clip({ name: p.id, ...p.zone }));
  }
  let next = 0;
  for (const [name, x0, x1] of bands) {
    if (x0 !== next || x1 < x0) throw new Error(`the bands of level ${id} do not run west to east without a gap: "${name}" is ${x0} to ${x1}, after ${next - 1}`);
    boxes.push({ name, x: x0, y: 0, w: x1 - x0 + 1, h });
    next = x1 + 1;
  }
  if (next !== w) throw new Error(`the bands of level ${id} end at column ${next - 1}, and the level is ${w} wide`);
  return boxes;
}
