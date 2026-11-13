// What a level is, to the rest of the game: one built from the registry in `src/levels/`, its
// parts, the sources its liquid is laid in, and the liquid at the start. Content only: nothing
// here moves. The grid, the tiles and the mask bits are in `src/levels/grid.js` and are passed
// on from here as they always were.
//
// For now a built level also has the names it had when it was one of a kind (`bucket`, `gate`,
// `gems` and the rest), each a view onto the first part of that kind, or onto all of them for
// a list, so that the picture, the sound, the sparks and the lights run as they did. They are
// to be taken away once those read the parts.
import { levelById } from './levels/index.js';
import * as KINDS from './parts/index.js';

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

// The level with this id, built, with its views. Level one unless asked for another.
export function buildLevel(id = 'one') {
  const entry = levelById(id);
  return withViews({ id: entry.id, name: entry.name, ...entry.build() });
}

// The old one-of-a-kind names, each pointing at the very entries in `parts`, so that what is
// read through them is what the game builds from.
function withViews(level) {
  const all = (kind) => level.parts.filter((p) => p.kind === kind);
  const first = (kind, flavour) => level.parts.find((p) => p.kind === kind && (!flavour || p.flavour === flavour));
  const tanks = all('tank');
  return Object.assign(level, {
    tanks,
    plugs: tanks.map((t) => t.plug),
    pools: all('pool'),
    valves: all('valve'),
    bucket: first('bucket'),
    gate: first('bars', 'gate'),
    well: first('well'),
    lift: first('lift'),
    wheel: first('wheel'),
    door: first('bars', 'door'),
    pit: first('pit'),
    exit: first('exit'),
    gems: all('gem'),
    sprouts: all('sprout'),
    rafts: all('raft'),
  });
}

// The views that are lists, and the kind each lists. A tool that changes one of these lists
// before it builds a game (gems added to see the sparks crowd, a raft moved to see it crush)
// is taken at its word: the list it changed is the parts of that kind.
const LISTS = { gems: 'gem', sprouts: 'sprout', rafts: 'raft' };

// The level's parts, in order, with any list view that has been changed since the level was
// built put in place of the parts it lists: changed entries where the first of that kind
// was, new ones given their kind and an id. A level with no views is its parts as they are.
export function partsOf(level) {
  let parts = level.parts ?? [];
  for (const [view, kind] of Object.entries(LISTS)) {
    const list = level[view];
    if (!Array.isArray(list)) continue;
    const mine = parts.filter((p) => p.kind === kind);
    if (list.length === mine.length && list.every((d, i) => d === mine[i])) continue;
    const ids = new Set(parts.filter((p) => p.kind !== kind).map((p) => p.id));
    const defs = list.map((d, i) => {
      if (d.kind === kind && d.id !== undefined && !ids.has(d.id)) return (ids.add(d.id), d);
      let id = `${kind}${i + 1}`;
      while (ids.has(id)) id += "'";
      ids.add(id);
      return { ...d, kind, id };
    });
    const at = parts.findIndex((p) => p.kind === kind);
    const others = parts.filter((p) => p.kind !== kind);
    // Where the first of them was, or else before the exit, so that they are not left out of a
    // step that the exit ends.
    const exit = others.findIndex((p) => p.kind === 'exit');
    const place = at >= 0 ? parts.slice(0, at).filter((p) => p.kind !== kind).length : exit >= 0 ? exit : others.length;
    parts = [...others.slice(0, place), ...defs, ...others.slice(place)];
  }
  return parts;
}

// Where the liquid starts, in the order the particles are laid: every part that is a source, in
// the level's order (in level one, every tank and then the pool). Each is { kind, index, id,
// source, x, y, w, h }: `index` is its place among its own kind, `source` its place in this
// list, and the box is in tiles. A particle's last float is its `source` plus one, so a tool or
// a shader can tell which source a drop came from and where it is to go back to.
export function sources(level) {
  const seen = {};
  return partsOf(level)
    .filter((p) => KINDS[p.kind]?.source)
    .map((p, source) => ({ kind: p.kind, index: (seen[p.kind] = (seen[p.kind] ?? -1) + 1), id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, source }));
}

// The liquid at the start: every source laid as its kind lays it, in the level's order.
// Six floats a particle: position, velocity, a drying timer, and which source it was laid in,
// plus one. The shaders take anything of a half or more in that last float as alive, and a
// particle that dries or drains is set to nought, so a source's number is its alive flag too.
export function seedParticles(level, seed) {
  const rnd = mulberry32(seed);
  const out = [];
  let source = 0;
  for (const p of partsOf(level)) {
    const kind = KINDS[p.kind];
    if (!kind?.source) continue;
    const tag = ++source;
    kind.lay?.(p, rnd, (x, y) => out.push(x, y, 0, 0, 0, tag));
  }
  return new Float32Array(out);
}
