// The liquid: particles simulated and drawn on the GPU with WebGPU compute shaders.
//
// It is a rough liquid, not a solver. Each substep the particles are counted into a grid of
// 2px cells, the grid is blurred into a density, and every particle is pushed away from
// where the density is over its resting value, pulled down by gravity, and stopped by the
// level's mask. That is enough for it to pour, pool, level out and press through a gap.
//
// The game never reads a particle. It asks for sums inside a few boxes (the sensors), which
// come back from the GPU a frame or two late, and now and then for a window of the density.
//
// A liquid with only water in it pays nothing for the colours: the shaders are told each step whether anything is
// tinted (`Sim.tinted`, decided in `tint()` below, from the sources' liquids and the tags of the particles it was reset with),
// and with nothing tinted they read, write and test no colour. Only the colour word's room in each cell is still paid for.
//
// A particle's last float says what it is: its tag, `source + 1 + 32 * liquid` while it lives, where `source`
// is the tank or pool it was laid in and `liquid` is water (0), yellow (1) or green (2) (`LIQUIDS` in
// src/level.js, which says how a tag is made and read); the negative of that while it waits
// to be laid back in that source; and 0 once it is gone for good. Water's tag is what it was before there
// was any other liquid. A particle is laid back as its source's own liquid, so what mixed to green comes
// back the colour of the tank it came from. Where water used to be lost (a drain, the level's edge, a film
// dried up on a floor) it waits instead, if its source takes its water back, and its drying
// timer becomes the wait. A source that has no entry in the table takes nothing back, so with
// no table the liquid loses its water exactly as it always has.
//
// A cell whose mask has the ice bit (8) holds whatever particles are in it: they are not
// counted, not moved and not pushed out. Frozen is only what the mask says, so a cell that
// stops being ice lets its water go where it lay.
//
// A drain cell may name another source in its four high bits (LAID_BY in src/levels/grid.js):
// what it swallows is laid again by that source, at its inlet, in place of the source it came
// from. The particle stays its own source's: while it waits, its velocity's x holds the source to
// lay it (plus one, 0 for its own), and once laid, lost again it goes home. A source may say a
// `rate`, the most particles it lays again a second; the rest wait their turn.
import { CELL, LAID_SHIFT, LIQUIDS, TAG_SHIFT, TAG_SPAN, liquidOf } from './level.js';
import { PROBES, TINT } from './game.js';
import { T } from './tuning.js';
import { LIQUID } from './palette.js';

// The liquid's own knobs for what it learnt in pass 2. They belong in `src/tuning.js` beside
// the rest of the liquid's numbers, and are kept here only until that file can take them.
export const LQ = {
  // How many sources the table holds: the uniform array's length.
  sources: 16,
  // Seconds a lost particle waits before it is laid back, the least and the most. Each particle
  // waits its own time in between, so a drained flood comes back as a run and not as a slab.
  waitMin: 1,
  waitMax: 3,
  // The side of the window of density, in cells.
  window: 64,
  // Seconds at most that a particle whose source has laid its `rate` for this step waits before
  // it asks again.
  queue: 0.25,
  // How much of one liquid, in sixty-fourths of a particle's weight over the 3 by 3 cells about a cell, puts it in reach of
  // that liquid: a quarter of a particle. A particle in the next cell has more than that in the 3 by 3.
  reach: 16,
  // Where a cell's two bits of which liquids are in reach sit in `grid.w`, above the mask's byte.
  reachShift: 8,
};
// The bytes of the `Sim` uniform: its fields are sixteen words and the one after them (`tinted`), rounded up to sixteen bytes.
const SIM_BYTES = 80;
// What a source with no `rate` may lay in a step: more than there are particles.
const UNLIMITED = 1 << 30;

// The mask bit for ice. Its name belongs in `src/level.js` beside SOLID_WATER, SOLID_PLAYER and
// DRAIN, and is kept here only until that file can take it. An ice cell is written as 1 | 2 | 8.
export const ICE = 8;

const COMMON = /* wgsl */ `
const CELL: f32 = ${CELL}.0;
const ICE: u32 = ${ICE}u;
struct Sim {
  grid: vec2u,
  count: u32,
  frame: u32,
  dt: f32,
  gravity: f32,
  stiffness: f32,
  rest: f32,
  player: vec4f,
  playerVel: vec2f,
  thrust: f32,
  visc: f32,
  // 1 when anything in the liquid is not water, 0 when nothing is: the shaders do none of the colour work then.
  tinted: u32,
};
struct Particle { pos: vec2f, vel: vec2f, dry: f32, alive: f32 };
// A tag is the particle's last float: its source and liquid, whichever its sign (see the top of this file). These are the
// twins of sourceOf, liquidOf and tagOf in src/level.js, and are asked only of a particle that is not gone.
const WATER: u32 = ${LIQUIDS.water}u;
const YELLOW: u32 = ${LIQUIDS.yellow}u;
const GREEN: u32 = ${LIQUIDS.green}u;
fn sourceOf(tag: f32) -> u32 { return (u32(round(abs(tag))) - 1u) & ${TAG_SPAN - 1}u; }
fn liquidOf(tag: f32) -> u32 { return (u32(round(abs(tag))) - 1u) >> ${TAG_SHIFT}u; }
fn tagOf(source: u32, liquid: u32) -> f32 { return f32(source + 1u + (liquid << ${TAG_SHIFT}u)); }
// A cell's counts are four words: the weight, the sums of velocity, and the colour: yellow's weight in its low sixteen
// bits and green's in the fifteen above, each in sixty-fourths of a particle, so that a cell holds up to 1023 yellow
// and 511 green before one spills into the other, which a cell of a few particles never comes near.
const WORDS: u32 = 4u;
`;

// Counts every particle into the four cells around it, weighted by how close it is. A share
// that would land in a wall is given to the particle's own cell, so no liquid is lost to walls.
// What is yellow or green is counted again in the colour word, with the very same share, so that a
// cell's yellow and green are never more than its weight, and water, which most of it is, costs no more.
const SPLAT = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read> parts: array<Particle>;
@group(0) @binding(2) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(3) var mask: texture_2d<u32>;

fn outside(c: vec2i) -> bool {
  return c.x < 0 || c.y < 0 || c.x >= i32(sim.grid.x) || c.y >= i32(sim.grid.y);
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= sim.count) { return; }
  let p = parts[id.x];
  if (p.alive < 0.5) { return; }
  let own = vec2i(floor(p.pos / CELL));
  if (outside(own)) { return; }
  let g = p.pos / CELL - 0.5;
  let b = vec2i(floor(g));
  let f = g - floor(g);
  // The four cells' masks are read first. The particle's own cell is always one of the four, so
  // a frozen particle is told and left out without a read more than before.
  var cells: array<u32, 4>;
  for (var j = 0; j < 4; j++) {
    let c = b + vec2i(j & 1, j >> 1u);
    cells[j] = 1u;
    if (!outside(c)) { cells[j] = textureLoad(mask, c, 0).r; }
  }
  let at = own - b;
  if ((cells[at.x + 2 * at.y] & ICE) != 0u) { return; }
  let tinted = sim.tinted != 0u;
  let liquid = select(WATER, liquidOf(p.alive), tinted);
  for (var j = 0; j < 4; j++) {
    let o = vec2i(j & 1, j >> 1u);
    let w = select(1.0 - f.x, f.x, o.x == 1) * select(1.0 - f.y, f.y, o.y == 1);
    var c = b + o;
    if ((cells[j] & 1u) != 0u) { c = own; }
    let k = (u32(c.y) * sim.grid.x + u32(c.x)) * WORDS;
    let share = i32(round(w * 64.0));
    atomicAdd(&acc[k], share);
    atomicAdd(&acc[k + 1u], i32(round(p.vel.x * w * 4.0)));
    atomicAdd(&acc[k + 2u], i32(round(p.vel.y * w * 4.0)));
    if (liquid == YELLOW) { atomicAdd(&acc[k + 3u], share); }
    if (liquid == GREEN) { atomicAdd(&acc[k + 3u], share << 16u); }
  }
}
`;

// Blurs the counts into a density and an average velocity for each cell. Walls are left out
// of the blur and the rest reweighted, so liquid against a wall does not read as thin.
// It also says which liquids are in reach of the cell, over the same 3 by 3 and unweighted: yellow if the yellow
// and green there come to a quarter of a particle, and blue if the water and green do (green is both). They are
// the two bits above the mask's byte in the cell's last float, which every reader of the mask takes the low byte of.
const SMOOTH = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(2) var<storage, read_write> grid: array<vec4f>;
@group(0) @binding(3) var mask: texture_2d<u32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= sim.grid.x || id.y >= sim.grid.y) { return; }
  let c = vec2i(id.xy);
  let m = textureLoad(mask, c, 0).r;
  var wsum = 0.0;
  var dsum = 0.0;
  var vsum = vec2f(0.0);
  var whole = 0;
  var yellow = 0;
  var green = 0;
  let tinted = sim.tinted != 0u;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let n = c + vec2i(dx, dy);
      if (n.x < 0 || n.y < 0 || n.x >= i32(sim.grid.x) || n.y >= i32(sim.grid.y)) { continue; }
      if ((textureLoad(mask, n, 0).r & 1u) != 0u) { continue; }
      let w = f32((2 - abs(dx)) * (2 - abs(dy)));
      let k = (u32(n.y) * sim.grid.x + u32(n.x)) * WORDS;
      let count = atomicLoad(&acc[k]);
      dsum += w * f32(count) / 64.0;
      vsum += w * vec2f(f32(atomicLoad(&acc[k + 1u])), f32(atomicLoad(&acc[k + 2u]))) / 4.0;
      wsum += w;
      whole += count;
      // Most cells of a level are empty, and an empty cell has no colour to read.
      if (tinted && count != 0) {
        let colour = u32(atomicLoad(&acc[k + 3u]));
        yellow += i32(colour & 0xffffu);
        green += i32(colour >> 16u);
      }
    }
  }
  var rho = 0.0;
  var vel = vec2f(0.0);
  if (wsum > 0.0) { rho = dsum / wsum; }
  if (dsum > 0.001) { vel = vsum / dsum; }
  // Yellow is in reach with any yellow or green; blue, with whatever is not yellow, which is water and green.
  let reach = ${LQ.reach};
  let yellowIn = select(0u, 1u, tinted && yellow + green >= reach);
  let blueIn = select(0u, 1u, tinted && whole - yellow >= reach);
  grid[id.y * sim.grid.x + id.x] = vec4f(rho, vel, f32(m | (yellowIn << ${LQ.reachShift}u) | (blueIn << ${LQ.reachShift + 1}u)));
}
`;

// Moves every particle one substep: pressure, gravity, a little of its neighbours' velocity,
// the player's shove and jet wash, then the walls. And lays back any whose wait is over.
//
// A source's entry is its inlet, a box in level pixels, and the velocity water is laid in it
// with; `vel.z` says what it does with water that is lost: 0 lets it go, 1 takes it back, 2
// takes it back and keeps it waiting until told 1 (a fountain that is off). Its `rate`, kept
// beside the table, is how many it may lay in a step (`budget`), every source's own and the water
// it lays again for a cell that names it.
const UPDATE = /* wgsl */ `${COMMON}
struct Source { inlet: vec4f, vel: vec4f };
const SOURCES: u32 = ${LQ.sources}u;
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read_write> parts: array<Particle>;
@group(0) @binding(2) var<storage, read> grid: array<vec4f>;
@group(0) @binding(3) var mask: texture_2d<u32>;
@group(0) @binding(4) var<uniform> sources: array<Source, SOURCES>;
// How many more each source may lay again in this step, counted down as it lays.
@group(0) @binding(5) var<storage, read_write> budget: array<atomic<i32>, SOURCES>;

fn maskAt(c: vec2i) -> u32 {
  if (c.x < 0 || c.y < 0 || c.x >= i32(sim.grid.x) || c.y >= i32(sim.grid.y)) { return 1u; }
  return textureLoad(mask, c, 0).r;
}
fn walled(pos: vec2f) -> bool {
  return (maskAt(vec2i(floor(pos / CELL))) & 1u) != 0u;
}
fn cellAt(c: vec2i) -> vec4f {
  let cc = clamp(c, vec2i(0), vec2i(sim.grid) - vec2i(1));
  return grid[u32(cc.y) * sim.grid.x + u32(cc.x)];
}
// The pressure in a cell. A wall has none of its own and takes the asking particle's, so
// pressure never pushes liquid into or out of a wall.
fn pressure(c: vec2i, own: f32) -> f32 {
  let g = cellAt(c);
  if ((u32(g.w) & 1u) != 0u) { return own; }
  return max(0.0, g.x / sim.rest - 1.0);
}
fn pressureAt(g: vec2f, own: f32) -> f32 {
  let b = vec2i(floor(g));
  let f = g - floor(g);
  let top = mix(pressure(b, own), pressure(b + vec2i(1, 0), own), f.x);
  let bottom = mix(pressure(b + vec2i(0, 1), own), pressure(b + vec2i(1, 1), own), f.x);
  return mix(top, bottom, f.y);
}
fn hash(n: u32) -> f32 {
  var x = n * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((x >> 22u) ^ x) / 4294967295.0;
}
// The liquid a source pours, which is the eighth float of its entry, in the velocity's w; one with no entry pours water.
fn liquidOfSource(s: u32) -> u32 {
  if (s >= SOURCES) { return WATER; }
  return u32(sources[s].vel.w);
}
// What a source does with its lost water, from its index; one with no entry lets it go.
fn modeOf(s: u32) -> f32 {
  if (s >= SOURCES) { return 0.0; }
  return sources[s].vel.z;
}
// Where water would once have been lost. It waits to go back to its source if the source takes
// it, and is gone if not. The drying timer is free while it waits, so it is the wait. Via is
// the source the cell names to lay it again, plus one, or 0 for its own; it is kept in the
// velocity, which is free too.
fn retire(p: ptr<function, Particle>, i: u32, via: u32) {
  let s = sourceOf((*p).alive);
  if (modeOf(select(s, via - 1u, via > 0u)) > 0.5) {
    // It waits as its source's own liquid, so that what mixed to green comes back the colour of its tank.
    (*p).alive = -tagOf(s, liquidOfSource(s));
    (*p).dry = ${LQ.waitMin.toFixed(2)} + ${(LQ.waitMax - LQ.waitMin).toFixed(2)} * hash(i ^ 0x5bd1e995u);
  } else {
    (*p).alive = 0.0;
  }
  (*p).pos = vec2f(-64.0);
  (*p).vel = vec2f(f32(via), 0.0);
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= sim.count) { return; }
  var p = parts[i];

  // A waiting particle counts its wait down, then is laid at a random place in its source's
  // inlet. Only the timer is written while it counts, which is the least a wait can cost.
  if (p.alive < -0.5) {
    if (p.dry > 0.0) {
      p.dry = max(0.0, p.dry - sim.dt);
      parts[i].dry = p.dry;
      if (p.dry > 0.0) { return; }
    }
    let s = sourceOf(p.alive);
    let via = u32(round(p.vel.x));
    let to = select(s, via - 1u, via > 0u);
    let mode = modeOf(to);
    // A source holding its water sends each particle round another wait, so that when it lets
    // go its water comes back as a run over a few seconds and not all in one substep.
    if (mode > 1.5) {
      parts[i].dry = ${LQ.waitMin.toFixed(2)} + ${(LQ.waitMax - LQ.waitMin).toFixed(2)} * hash(i ^ (sim.frame * 0x27d4eb2fu));
      return;
    }
    if (mode < 0.5) {
      // The source stopped taking its water back while this waited: it is gone, as it would
      // have been had the source never taken it.
      parts[i].alive = 0.0;
      return;
    }
    // A source that has laid all its rate allows in this step sends it round a short wait.
    if (atomicSub(&budget[to], 1) <= 0) {
      parts[i].dry = ${LQ.queue.toFixed(2)} * hash(i ^ (sim.frame * 0x165667b1u));
      return;
    }
    let src = sources[to];
    let r = vec2f(hash(i ^ (sim.frame * 0x9e3779b9u)), hash(i ^ (sim.frame * 0x85ebca6bu) ^ 0xc2b2ae35u));
    p.pos = src.inlet.xy + r * src.inlet.zw;
    p.vel = src.vel.xy;
    p.dry = 0.0;
    p.alive = tagOf(s, liquidOfSource(s));
    parts[i] = p;
    return;
  }
  if (p.alive < 0.5) { return; }

  let own = vec2i(floor(p.pos / CELL));
  let m = maskAt(own);
  // Ice holds what is in it, at rest, until the cell thaws. It is solid too, and comes first so
  // that frozen water is neither swallowed by a drain under the ice nor pushed out of it as a
  // particle caught in any other solid is.
  if ((m & ICE) != 0u) {
    if (p.vel.x != 0.0 || p.vel.y != 0.0 || p.dry != 0.0) {
      p.vel = vec2f(0.0);
      p.dry = 0.0;
      parts[i] = p;
    }
    return;
  }
  let lost = own.x < 0 || own.y < 0 || own.x >= i32(sim.grid.x) || own.y >= i32(sim.grid.y);
  if (lost || (m & 4u) != 0u) {
    retire(&p, i, m >> ${LAID_SHIFT}u);
    parts[i] = p;
    return;
  }

  // A solid that moved onto a particle puts it in the nearest free cell, looking up first.
  if ((m & 1u) != 0u) {
    var dirs = array<vec2i, 4>(vec2i(0, -1), vec2i(-1, 0), vec2i(1, 0), vec2i(0, 1));
    var found = false;
    for (var r = 1; r <= 20 && !found; r++) {
      for (var d = 0; d < 4; d++) {
        let c = own + dirs[d] * r;
        if ((maskAt(c) & 1u) == 0u) {
          // Each somewhere of its own in the free cell, and not all at its middle: particles at one exact place get the same forces for ever and
          // never part, one drop that does not spread, pool or dry, and one that lands whole somewhere far off turns what it lands in (a block set
          // on a running stream left groups of up to eight so, still together three seconds on).
          p.pos = (vec2f(c) + 0.1 + 0.8 * vec2f(hash(i ^ (sim.frame * 0x9e3779b9u)), hash(i ^ (sim.frame * 0x85ebca6bu) ^ 0xc2b2ae35u))) * CELL;
          p.vel = vec2f(dirs[d]) * 10.0;
          found = true;
          break;
        }
      }
    }
    parts[i] = p;
    return;
  }

  let here = cellAt(own);
  // Water in reach of yellow, or yellow in reach of water, or either of green, may turn green: the cell's own two bits, never
  // blended with its neighbours'. Its chance is for one substep, drawn from where the particle is as well as when, since a
  // step's substeps share a frame.
  let liquid = liquidOf(p.alive);
  if (sim.tinted != 0u && liquid != GREEN) {
    let reach = (u32(here.w) >> ${LQ.reachShift}u) & 3u;
    if ((reach & select(2u, 1u, liquid == WATER)) != 0u) {
      let roll = hash((i * 2654435761u) ^ (sim.frame * 0x27d4eb2fu) ^ bitcast<u32>(p.pos.x) ^ (bitcast<u32>(p.pos.y) * 0x9e3779b1u));
      if (roll < ${T.mix.toFixed(4)}) { p.alive = tagOf(sourceOf(p.alive), GREEN); }
    }
  }
  let mine = max(0.0, here.x / sim.rest - 1.0);
  let g = p.pos / CELL - 0.5;
  let grad = vec2f(
    pressureAt(g + vec2f(1.0, 0.0), mine) - pressureAt(g - vec2f(1.0, 0.0), mine),
    pressureAt(g + vec2f(0.0, 1.0), mine) - pressureAt(g - vec2f(0.0, 1.0), mine)
  ) / (2.0 * CELL);

  var v = mix(p.vel, here.yz, sim.visc);
  v += sim.dt * (vec2f(0.0, sim.gravity) - sim.stiffness * grad);

  // The player wades: liquid inside their box is dragged along with them.
  let rel = p.pos - sim.player.xy;
  if (rel.x >= 0.0 && rel.y >= 0.0 && rel.x <= sim.player.z && rel.y <= sim.player.w) {
    v += (sim.playerVel - v) * min(1.0, 2.0 * sim.dt);
  }
  // The jetpack blows liquid down and apart beneath the player.
  if (sim.thrust > 0.5) {
    let dx = p.pos.x - (sim.player.x + sim.player.z * 0.5);
    let dy = p.pos.y - (sim.player.y + sim.player.w);
    if (abs(dx) < 7.0 && dy > -2.0 && dy < 22.0) {
      let k = 1.0 - max(dy, 0.0) / 22.0;
      v += sim.dt * k * vec2f(sign(dx) * 900.0, 2600.0);
    }
  }

  // No particle may cross more than most of a cell in a substep, or it could skip a wall.
  let limit = 0.8 * CELL / sim.dt;
  let speed = length(v);
  if (speed > limit) { v *= limit / speed; }

  var pos = p.pos;
  let nx = vec2f(pos.x + v.x * sim.dt, pos.y);
  if (walled(nx)) { v.x = -v.x * 0.15; } else { pos = nx; }
  let ny = vec2f(pos.x, pos.y + v.y * sim.dt);
  if (walled(ny)) {
    if (v.y > 0.0) { v.x *= 0.985; }
    v.y = -v.y * 0.15;
  } else {
    pos = ny;
  }

  // A thin film lying still on a floor dries up, so spills do not litter the level for ever.
  // Only liquid resting on something solid counts: the top of a pool is thin too, and must stay.
  let onFloor = (maskAt(own + vec2i(0, 1)) & 1u) != 0u;
  if (onFloor && here.x < 0.6 * sim.rest && dot(v, v) < 144.0) {
    p.dry += sim.dt;
  } else {
    p.dry = max(0.0, p.dry - 2.0 * sim.dt);
  }
  p.pos = pos;
  p.vel = v;
  if (p.dry > ${T.dryAfter.toFixed(1)} * (0.7 + 0.6 * hash(i))) { retire(&p, i, 0u); }
  parts[i] = p;
}
`;

// Sums the counts inside each sensor box, one box to a thread.
const PROBE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(2) var<uniform> rects: array<vec4f, ${PROBES}>;
@group(0) @binding(3) var<storage, read_write> sums: array<vec4f, ${PROBES * 2}>;

@compute @workgroup_size(${PROBES})
fn main(@builtin(local_invocation_index) i: u32) {
  let r = vec4i(rects[i]);
  let lo = max(r.xy, vec2i(0));
  let hi = min(r.zw, vec2i(sim.grid));
  var n = 0;
  var sx = 0;
  var sy = 0;
  var yellow = 0;
  var green = 0;
  let tinted = sim.tinted != 0u;
  for (var y = lo.y; y < hi.y; y++) {
    for (var x = lo.x; x < hi.x; x++) {
      let k = (u32(y) * sim.grid.x + u32(x)) * WORDS;
      let count = atomicLoad(&acc[k]);
      n += count;
      sx += atomicLoad(&acc[k + 1u]);
      sy += atomicLoad(&acc[k + 2u]);
      // The colour word is taken apart cell by cell: two halves of a sum of words would carry into each other. An empty cell has none.
      if (tinted && count != 0) {
        let colour = u32(atomicLoad(&acc[k + 3u]));
        yellow += i32(colour & 0xffffu);
        green += i32(colour >> 16u);
      }
    }
  }
  // Two vectors a sensor: what a sensor has always read, then the yellow and the green in it, in particles.
  sums[i * 2u] = vec4f(f32(n) / 64.0, f32(sx) / 4.0, f32(sy) / 4.0, 0.0);
  sums[i * 2u + 1u] = vec4f(f32(yellow) / 64.0, f32(green) / 64.0, 0.0, 0.0);
}
`;

// The colours of the three liquids (`LIQUID` in src/palette.js), as the drawing's shaders have them: one tone of each, and `pick`, which
// chooses the one of the liquid it is asked for. A tone is written to three places, which is all that is wanted of it, and water's
// come out the numbers they have always been (0.255, 0.651, 0.965 for the body).
// The three channels of a colour as shader text, which the WebGL2 liquid (src/liquidgl.js) writes into its own shaders too, so that a tone is worked out once.
export const channels = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(', ');
const rgb = (hex) => `vec3f(${channels(hex)})`;
const tone = (name) => `pick(liquid, ${rgb(LIQUID.water[name])}, ${rgb(LIQUID.yellow[name])}, ${rgb(LIQUID.green[name])})`;
const PICK = /* wgsl */ `
fn pick(liquid: u32, water: vec3f, yellow: vec3f, green: vec3f) -> vec3f { return select(select(water, yellow, liquid == ${LIQUIDS.yellow}u), green, liquid == ${LIQUIDS.green}u); }
`;
// Which liquid a cell of the grid holds, from the two bits SMOOTH wrote above its mask byte: yellow in reach and blue in reach. Yellow alone
// is yellow, both are green, and neither, or blue alone, is water, which is also what a liquid with only water in it writes. The post pass
// is handed this text and reads the grid with it, so the picture of the wall seen through the liquid is the colour the liquid is drawn.
export const LIQUID_IN = /* wgsl */ `
fn liquidIn(here: vec4f) -> u32 {
  let reach = (u32(here.w) >> ${LQ.reachShift}u) & 3u;
  return select(${LIQUIDS.water}u, select(${LIQUIDS.yellow}u, ${LIQUIDS.green}u, reach == 3u), (reach & 1u) != 0u);
}
`;

const VIEW = /* wgsl */ `
const CELL: f32 = ${CELL}.0;
struct View { cam: vec2f, res: vec2f, rest: f32, time: f32, grid: vec2u };
struct Particle { pos: vec2f, vel: vec2f, dry: f32, alive: f32 };
`;

// The body of the liquid: the density, thresholded at each screen pixel into a few flat
// colours, with a bright line where it meets air. Pixel art, not a gradient.
const BODY = /* wgsl */ `${VIEW}
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> grid: array<vec4f>;

@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
fn cellAt(c: vec2i) -> vec4f {
  let cc = clamp(c, vec2i(0), vec2i(view.grid) - vec2i(1));
  return grid[u32(cc.y) * view.grid.x + u32(cc.x)];
}
fn rho(px: vec2f) -> f32 {
  let g = px / CELL - 0.5;
  let b = vec2i(floor(g));
  let f = g - floor(g);
  let top = mix(cellAt(b).x, cellAt(b + vec2i(1, 0)).x, f.x);
  let bottom = mix(cellAt(b + vec2i(0, 1)).x, cellAt(b + vec2i(1, 1)).x, f.x);
  return mix(top, bottom, f.y) / view.rest;
}
const EDGE: f32 = 0.4;

// The colour of a pixel known to be liquid, and which part it is: 0.5 for the body, 0.75 for
// the pale band and the broken white of fast water, 1 for the line where it meets air.
struct Look { col: vec3f, kind: f32, vel: vec2f };
${PICK}${LIQUID_IN}
fn look(wp: vec2f) -> Look {
  let here = cellAt(vec2i(floor(wp / CELL)));
  let speed = length(here.yz);
  let liquid = liquidIn(here);
  var col = ${tone('body')};
  var kind = 0.5;
  // Deep water is told by the still water above it. Its own density is too noisy to draw with.
  if (speed < 60.0 && rho(wp - vec2f(0.0, 9.0)) >= EDGE && rho(wp - vec2f(0.0, 18.0)) >= EDGE) {
    col = ${tone('deep')};
  }
  let checker = (i32(wp.x) + i32(wp.y)) % 2 == 0;
  if (speed > 170.0 && checker) { col = ${tone('band')}; kind = 0.75; }
  if (rho(wp - vec2f(0.0, 3.0)) < EDGE) { col = ${tone('band')}; kind = 0.75; }
  if (rho(wp - vec2f(0.0, 1.0)) < EDGE) { col = vec3f(0.957, 0.957, 0.957); kind = 1.0; }
  return Look(col, kind, here.yz);
}

@fragment
fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let wp = floor(fc.xy) + vec2f(0.5) + view.cam;
  if (rho(wp) < EDGE) { discard; }
  let a = 0.84;
  return vec4f(look(wp).col * a, a);
}

// How far under the surface a pixel lies, from 0 to 1, read as how much of a ladder of cells
// above it holds liquid. One cell a rung is enough: the answer is drawn in bands, not as a
// gradient. A falling stream has liquid above it and no depth, so fast water counts as shallow.
fn depthAt(wp: vec2f, speed: f32) -> f32 {
  var rungs = array<f32, 6>(4.0, 9.0, 16.0, 26.0, 40.0, 58.0);
  var n = 0.0;
  for (var i = 0; i < 6; i++) {
    if (cellAt(vec2i(floor((wp - vec2f(0.0, rungs[i])) / CELL))).x >= EDGE * view.rest) { n += 1.0; }
  }
  return n / 6.0 * (1.0 - smoothstep(50.0, 110.0, speed));
}

// The same drawing for the post pass, which wants the colour unmixed and, beside it, what the
// liquid is at that pixel, so that it can bend, tint and light what lies behind: velocity in
// red and green, depth in blue, and the part of the liquid in alpha.
struct Lens { @location(0) col: vec4f, @location(1) lens: vec4f };
@fragment
fn fsLens(@builtin(position) fc: vec4f) -> Lens {
  let wp = floor(fc.xy) + vec2f(0.5) + view.cam;
  if (rho(wp) < EDGE) { discard; }
  let l = look(wp);
  // Velocity is packed into a byte a channel: 400 pixels a second either way is the range kept.
  let vel = clamp(l.vel / 800.0 + 0.5, vec2f(0.0), vec2f(1.0));
  return Lens(vec4f(l.col, 1.0), vec4f(vel, depthAt(wp, length(l.vel)), l.kind));
}
`;

// Every particle as a single pixel, drawn under the body. Where the liquid is too thin to
// make a body, these are what is seen: spray, drips and the ragged edge of a falling stream.
// A particle held in a cell of ice is not drawn: it is frozen, and the ice is what is seen of it,
// drawn by its own picture. One read of the mask a particle, in the vertex shader.
const POINTS = /* wgsl */ `${VIEW}
const ICE: u32 = ${ICE}u;
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> parts: array<Particle>;
@group(0) @binding(2) var mask: texture_2d<u32>;

${PICK}
// A particle's liquid, from its tag: the twin of \`liquidOf\` in src/level.js, as the simulation's own is. A particle that is gone is culled
// below, and never read; its answer is held to a liquid there is.
fn liquidOf(tag: f32) -> u32 { return min(${LIQUIDS.green}u, (u32(round(abs(tag))) - 1u) >> ${TAG_SHIFT}u); }
struct Drop { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) liquid: u32 };
@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Drop {
  let p = parts[ii];
  let corner = vec2f(f32(vi & 1u), f32((vi >> 1u) & 1u));
  let px = floor(p.pos - view.cam) + corner;
  var clip = vec2f(px.x / view.res.x * 2.0 - 1.0, 1.0 - px.y / view.res.y * 2.0);
  let cell = clamp(vec2i(floor(p.pos / CELL)), vec2i(0), vec2i(textureDimensions(mask)) - vec2i(1));
  if (p.alive < 0.5 || (textureLoad(mask, cell, 0).r & ICE) != 0u) { clip = vec2f(-4.0); }
  return Drop(vec4f(clip, 0.0, 1.0), liquidOf(p.alive));
}
// A droplet is the pale band of its liquid's tones, which is where the body's edge goes pale too.
@fragment
fn fs(d: Drop) -> @location(0) vec4f {
  let a = 0.9;
  let liquid = d.liquid;
  return vec4f(${tone('band')} * a, a);
}
// For the post pass a droplet is its colour, with no velocity or depth, marked 0.25: spray.
struct Lens { @location(0) col: vec4f, @location(1) lens: vec4f };
@fragment
fn fsLens(d: Drop) -> Lens {
  let liquid = d.liquid;
  return Lens(vec4f(${tone('band')}, 1.0), vec4f(0.5, 0.5, 0.0, 0.25));
}
`;

// `software` asks for the browser's CPU adapter and refuses anything else, so the liquid can
// be checked on a machine whose GPU is busy. It is far too slow to play on. `size` is the level's
// (`level.size`) and is asked for, since a grid made for the wrong one is wrong in silence: the grid is made for it,
// and made again by `reset` when it is handed the size of a level that is not the same.
export async function createLiquid(canvas, { software = false, size } = {}) {
  if (!Number.isInteger(size?.gw) || !Number.isInteger(size?.gh)) throw new Error('The liquid is made for a level size, `{ gw, gh }`, and was given none.');
  let { gw, gh } = size;
  if (!navigator.gpu) throw new Error('This browser has no WebGPU.');
  const adapter = await navigator.gpu.requestAdapter(software ? { forceFallbackAdapter: true } : {});
  if (!adapter) throw new Error('WebGPU found no graphics adapter.');
  if (software && !adapter.info.isFallbackAdapter) throw new Error('No software WebGPU adapter was offered.');
  // Where the adapter can time its own work, the device is asked for that, for the frame's GPU time
  // (src/gputime.js); nothing else is asked for.
  const device = await adapter.requestDevice(adapter.features.has('timestamp-query') ? { requiredFeatures: ['timestamp-query'] } : {});
  device.addEventListener('uncapturederror', (e) => console.error('WebGPU:', e.error.message));

  const ctx = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'premultiplied' });

  const module = (code, label) => {
    const m = device.createShaderModule({ code, label });
    m.getCompilationInfo().then((info) => {
      for (const msg of info.messages) if (msg.type === 'error') console.error(`${label}:${msg.lineNum}: ${msg.message}`);
    });
    return m;
  };
  const compute = (code, label) => device.createComputePipeline({ label, layout: 'auto', compute: { module: module(code, label), entryPoint: 'main' } });
  const blend = {
    color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
  };
  const render = (code, label, topology, fragment = { entryPoint: 'fs', targets: [{ format, blend }] }) => {
    const m = module(code, label);
    return device.createRenderPipeline({
      label,
      layout: 'auto',
      vertex: { module: m, entryPoint: 'vs' },
      fragment: { module: m, ...fragment },
      primitive: { topology },
    });
  };

  const splat = compute(SPLAT, 'splat');
  const smooth = compute(SMOOTH, 'smooth');
  const update = compute(UPDATE, 'update');
  const probe = compute(PROBE, 'probe');
  const body = render(BODY, 'body', 'triangle-list');
  const points = render(POINTS, 'points', 'triangle-strip');

  const simBuf = device.createBuffer({ size: SIM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const viewBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  // What the grid's size decides: the counts and the blurred density, which a window is copied from, and the mask. They are made
  // again when a level of another size begins (`gridFor`).
  let accBuf = null;
  let gridBuf = null;
  let maskTex = null;
  let maskView = null;
  const rectBuf = device.createBuffer({ size: PROBES * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const sumBuf = device.createBuffer({ size: PROBES * 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  // The table of sources: for each, its inlet and what it does with lost water. All zero, which
  // is no entry for any, until a reset or `source` says otherwise.
  const sourceBuf = device.createBuffer({ size: LQ.sources * 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const sourceData = new Float32Array(LQ.sources * 8);
  // Each source's rate, particles a second (0 for none), what it is owed of a particle carried
  // from one step to the next, and what it may lay in the step being sent.
  const budgetBuf = device.createBuffer({ size: LQ.sources * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const rates = new Float64Array(LQ.sources);
  // The liquid each source pours, kept when an entry says none: a part changing its inlet while the game runs does not say.
  const liquids = new Uint8Array(LQ.sources);
  // Whether anything in the liquid is not water, which the shaders are told each step (`Sim.tinted`): decided here, by `tint()`.
  let tinted = false;
  let particlesTinted = false;
  const owed = new Float64Array(LQ.sources);
  const budgetData = new Int32Array(LQ.sources);

  // Readings are copied here to be read back. There are a few, so a slow read never holds up a step.
  const idle = [];
  for (let i = 0; i < 4; i++) idle.push(device.createBuffer({ size: PROBES * 32, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }));

  // Each sensor's count, velocity sums and a spare, four floats; then, from `TINT`, its yellow and its green, two more.
  const sensors = new Float32Array(PROBES * 6);
  // The boxes the present readings were taken in. They are a few steps old, like the readings.
  const seenRects = new Float32Array(PROBES * 4);
  const simData = new ArrayBuffer(SIM_BYTES);
  const simU = new Uint32Array(simData);
  const simF = new Float32Array(simData);
  const viewData = new ArrayBuffer(32);
  const viewU = new Uint32Array(viewData);
  const viewF = new Float32Array(viewData);

  let partBuf = null;
  let groups = null;
  let count = 0;
  let frame = 0;
  // Readings asked for before a reset belong to the old liquid, and are dropped when they arrive.
  let epoch = 0;
  let sent = 0;
  let seen = 0;

  // The window of density: the request to send next, whether one is being read back, the last
  // that landed, and how many have. Its buffer is made on the first look, so a game that never
  // looks never pays for it.
  let WIN_W = Math.min(LQ.window, gw);
  let WIN_H = Math.min(LQ.window, gh);
  let winBuf = null;
  let wanted = null;
  let winBusy = false;
  let lastWindow = null;
  let stamp = 0;

  // The grid, the counts, the mask and the window's buffer, made for a level of this many cells (the buffers of the last are let
  // go). The mask is written again by the step that follows, since the game gives it with the first step of a level.
  function gridFor(next) {
    accBuf?.destroy();
    gridBuf?.destroy();
    maskTex?.destroy();
    winBuf?.destroy();
    winBuf = null;
    ({ gw, gh } = next);
    WIN_W = Math.min(LQ.window, gw);
    WIN_H = Math.min(LQ.window, gh);
    accBuf = device.createBuffer({ size: gw * gh * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    // The grid can be copied out, so that a window of it can be read back.
    gridBuf = device.createBuffer({ size: gw * gh * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
    maskTex = device.createTexture({ size: [gw, gh], format: 'r8uint', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    maskView = maskTex.createView();
    // A window in flight is read from a buffer that has gone.
    winBusy = false;
  }
  gridFor(size);

  const bind = (pipeline, resources) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUTextureView ? r : { buffer: r } })),
    });

  // One source's entry into the table, at its slot: `{ x, y, w, h, vx, vy, back, hold, rate, liquid }`, or
  // null for none. The inlet is in level pixels and the velocity in pixels a second; `liquid` is a number from LIQUIDS, and
  // goes in the eighth float. An entry that says none has the source's own liquid as it was, and a null entry leaves it be.
  function encodeSource(i, e) {
    const o = i * 8;
    sourceData.fill(0, o, o + 8);
    rates[i] = e?.rate > 0 ? e.rate : 0;
    if (!e) return;
    sourceData[o] = e.x;
    sourceData[o + 1] = e.y;
    sourceData[o + 2] = e.w;
    sourceData[o + 3] = e.h;
    sourceData[o + 4] = e.vx ?? 0;
    sourceData[o + 5] = e.vy ?? 0;
    sourceData[o + 6] = e.back === false ? 0 : e.hold ? 2 : 1;
    if (e.liquid !== undefined) liquids[i] = e.liquid;
    sourceData[o + 7] = liquids[i];
  }

  // The one place it is decided whether the liquid is tinted: any source that pours a liquid but water, or any particle handed to the last
  // `reset` that is one. Run again whenever a source's entry changes, since a part may turn a source's liquid on while the game runs.
  function tint() {
    tinted = particlesTinted || liquids.some((l) => l !== 0);
  }

  // `sources` is the table, by the index each particle carries: an array of up to sixteen
  // entries, any of them null. Left out, no source takes its water back. `next` is the size of the
  // level being laid, `level.size`: left out, it is the size the liquid has; and a grid of another size is made again
  // before the groups that read it.
  function reset(particles, sources = [], next = { gw, gh }) {
    if (next.gw !== gw || next.gh !== gh) gridFor(next);
    partBuf?.destroy();
    count = particles.length / 6;
    // The particles can be copied out for a tool to count (`readParticles`); the game never does.
    partBuf = device.createBuffer({ size: Math.max(24, particles.byteLength), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
    device.queue.writeBuffer(partBuf, 0, particles);
    if (sources.length > LQ.sources) throw new Error(`The liquid takes ${LQ.sources} sources at most, not ${sources.length}.`);
    liquids.fill(0);
    for (let i = 0; i < LQ.sources; i++) encodeSource(i, sources[i]);
    particlesTinted = false;
    for (let i = 5; i < particles.length && !particlesTinted; i += 6) particlesTinted = liquidOf(particles[i]) > 0;
    tint();
    device.queue.writeBuffer(sourceBuf, 0, sourceData);
    owed.fill(0);
    groups = {
      splat: bind(splat, [simBuf, partBuf, accBuf, maskView]),
      smooth: bind(smooth, [simBuf, accBuf, gridBuf, maskView]),
      update: bind(update, [simBuf, partBuf, gridBuf, maskView, sourceBuf, budgetBuf]),
      probe: bind(probe, [simBuf, accBuf, rectBuf, sumBuf]),
      body: bind(body, [viewBuf, gridBuf]),
      points: bind(points, [viewBuf, partBuf, maskView]),
    };
    sensors.fill(0);
    // A window asked for and not yet sent, or in flight, is of the old liquid: neither lands.
    wanted = null;
    lastWindow = null;
    epoch++;
  }

  // Changes one source's entry while the liquid runs, as `reset` takes them; null takes it away.
  // Water already waiting goes by the new entry when its wait is over.
  function source(i, entry) {
    if (!Number.isInteger(i) || i < 0 || i >= LQ.sources) throw new Error(`No source ${i}: the table has ${LQ.sources}.`);
    encodeSource(i, entry);
    tint();
    device.queue.writeBuffer(sourceBuf, i * 32, sourceData, i * 8, 8);
  }

  // Asks for the density in a box of cells about a point in level pixels, kept inside the level.
  // It is copied out at the end of the next step that has no window in flight, so a later
  // request replaces one not yet sent.
  function look(cx, cy) {
    const x0 = Math.max(0, Math.min(gw - WIN_W, Math.floor(cx / CELL) - (WIN_W >> 1)));
    const y0 = Math.max(0, Math.min(gh - WIN_H, Math.floor(cy / CELL) - (WIN_H >> 1)));
    wanted = { x0, y0 };
  }

  // Copies the asked-for window out of the grid at the end of this step's work, and reads it back.
  function sendWindow(enc) {
    const at = wanted;
    wanted = null;
    winBusy = true;
    winBuf ??= device.createBuffer({ size: WIN_W * WIN_H * 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    for (let r = 0; r < WIN_H; r++) enc.copyBufferToBuffer(gridBuf, ((at.y0 + r) * gw + at.x0) * 16, winBuf, r * WIN_W * 16, WIN_W * 16);
    // The buffer and the size it was copied at, kept: a level of another size may make them again before the read lands.
    const buf = winBuf;
    const [w, h] = [WIN_W, WIN_H];
    return () => {
      const mine = epoch;
      buf.mapAsync(GPUMapMode.READ).then(
        () => {
          if (mine === epoch) {
            const grid = new Float32Array(buf.getMappedRange());
            const cells = new Float32Array(w * h);
            // A solid cell is given no water: the blur gives a wall the density beside it, and
            // whatever is frozen in ice is not in the grid at all.
            for (let k = 0; k < cells.length; k++) cells[k] = grid[k * 4 + 3] & 1 ? 0 : grid[k * 4];
            lastWindow = { x0: at.x0, y0: at.y0, w, h, cells, stamp: ++stamp };
          }
          buf.unmap();
          if (buf === winBuf) winBusy = false;
        },
        () => {
          if (buf === winBuf) winBusy = false;
        },
      );
    };
  }

  // Every particle's six floats, copied back. It is slow and for the tools: the game never reads a particle.
  async function readParticles() {
    const size = count * 24;
    if (!size) return new Float32Array(0);
    const out = device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(partBuf, 0, out, 0, size);
    device.queue.submit([enc.finish()]);
    await out.mapAsync(GPUMapMode.READ);
    const copy = new Float32Array(out.getMappedRange().slice(0));
    out.destroy();
    return copy;
  }

  // One game step of liquid. `s.mask` is given only when the mask has changed.
  function step(s) {
    if (s.mask) device.queue.writeTexture({ texture: maskTex }, s.mask, { bytesPerRow: gw }, { width: gw, height: gh });
    simU[0] = gw;
    simU[1] = gh;
    simU[2] = count;
    simU[3] = frame++;
    simF[4] = T.step / T.substeps;
    simF[5] = T.liquidGravity;
    simF[6] = T.stiffness;
    simF[7] = T.rest;
    simF[8] = s.player.x;
    simF[9] = s.player.y;
    simF[10] = T.playerW;
    simF[11] = T.playerH;
    simF[12] = s.player.vx;
    simF[13] = s.player.vy;
    simF[14] = s.player.thrusting ? 1 : 0;
    simF[15] = T.viscosity;
    simU[16] = tinted ? 1 : 0;
    device.queue.writeBuffer(simBuf, 0, simData);
    device.queue.writeBuffer(rectBuf, 0, s.rects);
    // What each source may lay again in this step's substeps: its rate's share of the step, the
    // part of a particle left over owed to the next.
    for (let i = 0; i < LQ.sources; i++) {
      if (!rates[i]) {
        budgetData[i] = UNLIMITED;
        continue;
      }
      owed[i] += rates[i] * T.step;
      budgetData[i] = Math.floor(owed[i]);
      owed[i] -= budgetData[i];
    }
    device.queue.writeBuffer(budgetBuf, 0, budgetData);

    const enc = device.createCommandEncoder();
    const groupsOf = Math.ceil(count / 64);
    for (let i = 0; i < T.substeps; i++) {
      enc.clearBuffer(accBuf);
      const pass = enc.beginComputePass();
      pass.setPipeline(splat);
      pass.setBindGroup(0, groups.splat);
      pass.dispatchWorkgroups(groupsOf);
      pass.setPipeline(smooth);
      pass.setBindGroup(0, groups.smooth);
      pass.dispatchWorkgroups(Math.ceil(gw / 8), Math.ceil(gh / 8));
      pass.setPipeline(update);
      pass.setBindGroup(0, groups.update);
      pass.dispatchWorkgroups(groupsOf);
      if (i === T.substeps - 1) {
        pass.setPipeline(probe);
        pass.setBindGroup(0, groups.probe);
        pass.dispatchWorkgroups(1);
      }
      pass.end();
    }
    const out = idle.pop();
    if (out) enc.copyBufferToBuffer(sumBuf, 0, out, 0, PROBES * 32);
    const landWindow = wanted && !winBusy ? sendWindow(enc) : null;
    device.queue.submit([enc.finish()]);
    landWindow?.();

    if (out) {
      const mine = epoch;
      const order = ++sent;
      const asked = s.rects.slice();
      out.mapAsync(GPUMapMode.READ).then(
        () => {
          // A reading older than one already seen is dropped, as is one from before a reset.
          if (mine === epoch && order > seen) {
            // Each sensor's eight floats are its four, then its yellow and green: the four go where they always went, the two beside the rest.
            const raw = new Float32Array(out.getMappedRange());
            for (let k = 0; k < PROBES; k++) {
              sensors.set(raw.subarray(k * 8, k * 8 + 4), k * 4);
              sensors[TINT + k * 2] = raw[k * 8 + 4];
              sensors[TINT + k * 2 + 1] = raw[k * 8 + 5];
            }
            seenRects.set(asked);
            seen = order;
          }
          out.unmap();
          idle.push(out);
        },
        () => idle.push(out),
      );
    }
  }

  function writeView(camX, camY, time) {
    viewF[0] = camX;
    viewF[1] = camY;
    viewF[2] = canvas.width;
    viewF[3] = canvas.height;
    viewF[4] = T.rest;
    viewF[5] = time;
    viewU[6] = gw;
    viewU[7] = gh;
    device.queue.writeBuffer(viewBuf, 0, viewData);
  }

  function draw(camX, camY, time) {
    writeView(camX, camY, time);
    const enc = device.createCommandEncoder();
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(points);
    pass.setBindGroup(0, groups.points);
    pass.draw(4, count);
    pass.setPipeline(body);
    pass.setBindGroup(0, groups.body);
    pass.draw(3);
    pass.end();
    device.queue.submit([enc.finish()]);
  }

  // The liquid drawn into two textures instead of its canvas, for the post pass to build its
  // picture from: `color` is the liquid's flat colours, and `lens` is what fsLens writes beside
  // them (all zero where there is no liquid). The pipelines are made here, on first asking, so
  // a page with no post pass never pays for them.
  function offscreen() {
    const target = { format: 'rgba8unorm' };
    const fragment = { entryPoint: 'fsLens', targets: [target, target] };
    const lensBody = render(BODY, 'body lens', 'triangle-list', fragment);
    const lensPoints = render(POINTS, 'points lens', 'triangle-strip', fragment);
    const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
    const texture = () => device.createTexture({ size: [canvas.width, canvas.height], format: target.format, usage }).createView();
    const color = texture();
    const lens = texture();
    // The particles' buffer is made again at every reset, and the groups that hold it with it.
    let bound = null;
    let boundAt = -1;
    return {
      color,
      lens,
      draw(camX, camY, time) {
        if (boundAt !== epoch) {
          bound = { body: bind(lensBody, [viewBuf, gridBuf]), points: bind(lensPoints, [viewBuf, partBuf, maskView]) };
          boundAt = epoch;
        }
        writeView(camX, camY, time);
        const enc = device.createCommandEncoder();
        const clear = { clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' };
        const pass = enc.beginRenderPass({ colorAttachments: [{ view: color, ...clear }, { view: lens, ...clear }] });
        pass.setPipeline(lensPoints);
        pass.setBindGroup(0, bound.points);
        pass.draw(4, count);
        pass.setPipeline(lensBody);
        pass.setBindGroup(0, bound.body);
        pass.draw(3);
        pass.end();
        device.queue.submit([enc.finish()]);
      },
    };
  }

  return {
    sensors,
    seen: seenRects,
    reset,
    step,
    draw,
    // What the page and the tools ask of whichever liquid this is, this one or the WebGL2 one (src/liquidgl.js), in place of
    // reaching for its device: which it is; `lost`, which settles once, with `{ reason, message }`, when the graphics device is
    // lost; `lose()`, which loses it on purpose, for tools; and `settle()`, a promise for everything sent so far being done.
    backend: 'webgpu',
    lost: device.lost.then((info) => ({ reason: info?.reason ?? 'lost', message: info?.message ?? '' })),
    lose() {
      device.destroy();
      return true;
    },
    settle: () => device.queue.onSubmittedWorkDone(),
    // The post pass shares the liquid's device, and asks for the liquid as textures.
    device,
    offscreen,
    // The level's mask as the simulation holds it, one byte a cell, for the post pass to cast
    // shadows from. It is the same texture, so a gate that moves takes its shadow with it.
    get mask() {
      return maskView;
    },
    // The blurred density and velocity of every cell, as the simulation last left them: four
    // floats a cell, the level's size in cells. For a pass that wants to know where water is.
    get gridBuffer() {
      return gridBuf;
    },
    get size() {
      return { gw, gh };
    },
    get count() {
      return count;
    },
    // Whether anything in the liquid is not water, as the shaders are told (see the top of this file).
    get tinted() {
      return tinted;
    },
    // Water that returns: the table of sources is given to `reset`, and one entry changed here.
    source,
    // The density about a point, asked for with `look` and landing a few steps later as
    // `window`: { x0, y0, w, h, cells, stamp }, its corner and size in cells, `cells` the
    // particles in each cell row by row (none in a solid cell), and `stamp` counting the
    // windows that have landed. Null until one lands, and again after a reset.
    look,
    get window() {
      return lastWindow;
    },
    readParticles,
  };
}
