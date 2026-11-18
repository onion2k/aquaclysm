// What a level is, to the rest of the game: one built from the registry in `src/levels/`, its
// parts, the sources its liquid is laid in, and the liquid at the start. Content only: nothing
// here moves. The grid, the tiles and the mask bits are in `src/levels/grid.js` and are passed
// on from here as they always were.
import { levelById } from './levels/index.js';
import * as KINDS from './parts/index.js';
import { levelSize } from './levels/grid.js';

export * from './levels/grid.js';

// A small seeded generator, so the same seed lays the same liquid.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The level with this id, built: its entry's id and name beside everything its `build()` gives.
// Level one unless asked for another. It always says its size: one that says nothing is the size a level has then.
export function buildLevel(id = 'one') {
  const entry = levelById(id);
  const built = entry.build();
  return { id: entry.id, name: entry.name, ...built, size: levelSize(built) };
}

// Whether a part is a source of liquid: its kind says so of every part (`source: true`), or of
// each part from its entry in the level (`source(def)`), since a kind may have parts that lay or
// take back water and parts that do neither (ice frozen dry is not a source, and wet ice is).
export const isSource = (kind, def) => (typeof kind?.source === 'function' ? !!kind.source(def) : !!kind?.source);

// Where the liquid starts, in the order the particles are laid: every part that is a source, in
// the level's order (in level one, every tank and then the pool). Each is { kind, index, id,
// source, x, y, w, h }: `index` is its place among its own kind, `source` its place in this
// list, and the box is in tiles. A particle's last float is its `source` plus one, so a tool or
// a shader can tell which source a drop came from and where it is to go back to. `kinds` is
// every kind there is, unless a tool hands it others besides, as `createGame` takes them.
export function sources(level, kinds = KINDS) {
  const seen = {};
  return level.parts
    .filter((p) => isSource(kinds[p.kind], p))
    .map((p, source) => ({ kind: p.kind, index: (seen[p.kind] = (seen[p.kind] ?? -1) + 1), id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, source }));
}

// The liquid at the start: every source laid as its kind lays it, in the level's order.
// Six floats a particle: position, velocity, a drying timer, and which source it was laid in,
// plus one. The shaders take anything of a half or more in that last float as alive, and a
// particle that dries or drains is set to nought, so a source's number is its alive flag too.
export function seedParticles(level, seed, kinds = KINDS) {
  const rnd = mulberry32(seed);
  const out = [];
  let source = 0;
  for (const p of level.parts) {
    const kind = kinds[p.kind];
    if (!isSource(kind, p)) continue;
    const tag = ++source;
    kind.lay?.(p, rnd, (x, y) => out.push(x, y, 0, 0, 0, tag));
  }
  return new Float32Array(out);
}
