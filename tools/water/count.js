// Where each source's water lies, from a census of every particle (`censusAt()` in tools/kinds/lab.js: [x, y, vx, vy, tag, liquid] a particle, in level
// pixels, its tag the index of the source it was laid in plus one, negative while it waits to come back to its tank and 0 once it is gone). Pure: no page,
// no clock and no kind of part, so tools/water/check.mjs holds it in Node and tools/water.mjs reads a real game with it.
//
// A box is `{ name, x, y, w, h }` in TILES. A particle at pixel (px, py) is in the tile (floor(px / TILE), floor(py / TILE)), and the box holds the tiles
// x to x + w - 1 across and y to y + h - 1 down: its left and top edges are inside it and its right and bottom edges are the next box's. So a particle at
// pixel x = 8 * (box.x + box.w) is out of it, and at 8 * (box.x + box.w) - 0.01 is in. (The other way, with the far edge in, made two boxes that met share
// a row of particles.) Boxes may overlap, and the first one named has a particle that lies in several, once: list a shaft before the room it stands in
// and the room's row is the room without the shaft. A particle in no box is "elsewhere". A particle that waits to come back or is gone has no place
// that means anything (a gone one is nowhere and a waiting one is the tank's to lay again), so those are counted overall and never in a box.
//
// A source is named by its part's id, in the level's order, which is the order of the tags: a particle of a source the level does not have is refused,
// since it would be counted under the wrong name, and so is a box that has no name, no size or the name of another.
import { TILE } from '../../src/levels/grid.js';

const whole = (v) => Number.isFinite(v);

export function count(all, rooms, sources) {
  const names = new Set();
  for (const r of rooms) {
    if (typeof r?.name !== 'string' || !r.name) throw new Error(`a box has no name: ${JSON.stringify(r)}`);
    if (names.has(r.name)) throw new Error(`two boxes are named "${r.name}": a row is read by its name`);
    names.add(r.name);
    if (![r.x, r.y, r.w, r.h].every(whole)) throw new Error(`the box "${r.name}" has a number that is not one: x ${r.x}, y ${r.y}, w ${r.w}, h ${r.h}`);
    if (r.w <= 0 || r.h <= 0) throw new Error(`the box "${r.name}" holds no tile: ${r.w} wide and ${r.h} tall`);
  }
  if (new Set(sources).size !== sources.length) throw new Error(`two sources have one id: ${sources.join(', ')}`);
  const row = (name) => ({ name, bySource: sources.map(() => 0), total: 0 });
  const rows = rooms.map((r) => row(r.name));
  const elsewhere = row('elsewhere');
  let waiting = 0;
  let gone = 0;
  for (const [x, y, , , tag] of all) {
    if (tag === 0) {
      gone++;
      continue;
    }
    if (tag < 0) {
      waiting++;
      continue;
    }
    const s = tag - 1;
    if (!(s >= 0 && s < sources.length) || !Number.isInteger(s)) throw new Error(`a particle is of source ${tag}, and the level has ${sources.length} sources (${sources.join(', ')})`);
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    const at = rooms.findIndex((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
    const into = at < 0 ? elsewhere : rows[at];
    into.bySource[s]++;
    into.total++;
  }
  return { sources: [...sources], rooms: rows, elsewhere, waiting, gone, total: all.length };
}

// The count as fixed-width text: a row a box and one for elsewhere, a column a source by its id and then the row's total, and under it what waits to
// come back, what is gone and every particle. `at` is the game's clock when the census was copied, if it is known.
export function table(counted, { at = null } = {}) {
  const rows = [...counted.rooms, counted.elsewhere];
  const heads = [...counted.sources, 'total'];
  const first = Math.max('elsewhere'.length, ...rows.map((r) => r.name.length));
  const widths = heads.map((h, i) => Math.max(h.length, ...rows.map((r) => String([...r.bySource, r.total][i]).length)));
  const line = (name, cells) => [name.padEnd(first), ...cells.map((c, i) => String(c).padStart(widths[i]))].join('  ');
  const live = counted.rooms.reduce((n, r) => n + r.total, 0) + counted.elsewhere.total;
  const all = counted.sources.map((_, s) => rows.reduce((n, r) => n + r.bySource[s], 0));
  return [
    `${at === null || !whole(at) ? 'the water' : `the water at ${at.toFixed(1)} s of the game`}: ${live} alive, ${counted.waiting} waiting to come back, ${counted.gone} gone`,
    line('', heads),
    ...rows.map((r) => line(r.name, [...r.bySource, r.total])),
    line('all alive', [...all, live]),
    `waiting to come back ${counted.waiting}, gone ${counted.gone}, total ${counted.total}`,
  ].join('\n');
}
