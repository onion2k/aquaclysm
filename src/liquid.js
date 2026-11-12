// The liquid: particles simulated and drawn on the GPU with WebGPU compute shaders.
//
// It is a rough liquid, not a solver. Each substep the particles are counted into a grid of
// 2px cells, the grid is blurred into a density, and every particle is pushed away from
// where the density is over its resting value, pulled down by gravity, and stopped by the
// level's mask. That is enough for it to pour, pool, level out and press through a gap.
//
// The game never reads a particle. It asks for sums inside a few boxes (the sensors), which
// come back from the GPU a frame or two late.
import { CELL, GW, GH } from './level.js';
import { PROBES } from './game.js';
import { T } from './tuning.js';

const COMMON = /* wgsl */ `
const CELL: f32 = ${CELL}.0;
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
};
struct Particle { pos: vec2f, vel: vec2f, dry: f32, alive: f32 };
`;

// Counts every particle into the four cells around it, weighted by how close it is. A share
// that would land in a wall is given to the particle's own cell, so no liquid is lost to walls.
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
  for (var j = 0; j < 4; j++) {
    let o = vec2i(j & 1, j >> 1u);
    let w = select(1.0 - f.x, f.x, o.x == 1) * select(1.0 - f.y, f.y, o.y == 1);
    var c = b + o;
    var walled = outside(c);
    if (!walled) { walled = (textureLoad(mask, c, 0).r & 1u) != 0u; }
    if (walled) { c = own; }
    let k = (u32(c.y) * sim.grid.x + u32(c.x)) * 3u;
    atomicAdd(&acc[k], i32(round(w * 64.0)));
    atomicAdd(&acc[k + 1u], i32(round(p.vel.x * w * 4.0)));
    atomicAdd(&acc[k + 2u], i32(round(p.vel.y * w * 4.0)));
  }
}
`;

// Blurs the counts into a density and an average velocity for each cell. Walls are left out
// of the blur and the rest reweighted, so liquid against a wall does not read as thin.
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
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let n = c + vec2i(dx, dy);
      if (n.x < 0 || n.y < 0 || n.x >= i32(sim.grid.x) || n.y >= i32(sim.grid.y)) { continue; }
      if ((textureLoad(mask, n, 0).r & 1u) != 0u) { continue; }
      let w = f32((2 - abs(dx)) * (2 - abs(dy)));
      let k = (u32(n.y) * sim.grid.x + u32(n.x)) * 3u;
      dsum += w * f32(atomicLoad(&acc[k])) / 64.0;
      vsum += w * vec2f(f32(atomicLoad(&acc[k + 1u])), f32(atomicLoad(&acc[k + 2u]))) / 4.0;
      wsum += w;
    }
  }
  var rho = 0.0;
  var vel = vec2f(0.0);
  if (wsum > 0.0) { rho = dsum / wsum; }
  if (dsum > 0.001) { vel = vsum / dsum; }
  grid[id.y * sim.grid.x + id.x] = vec4f(rho, vel, f32(m));
}
`;

// Moves every particle one substep: pressure, gravity, a little of its neighbours' velocity,
// the player's shove and jet wash, then the walls.
const UPDATE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read_write> parts: array<Particle>;
@group(0) @binding(2) var<storage, read> grid: array<vec4f>;
@group(0) @binding(3) var mask: texture_2d<u32>;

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

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= sim.count) { return; }
  var p = parts[i];
  if (p.alive < 0.5) { return; }

  let own = vec2i(floor(p.pos / CELL));
  let m = maskAt(own);
  let lost = own.x < 0 || own.y < 0 || own.x >= i32(sim.grid.x) || own.y >= i32(sim.grid.y);
  if (lost || (m & 4u) != 0u) {
    p.alive = 0.0;
    p.pos = vec2f(-64.0);
    p.vel = vec2f(0.0);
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
          p.pos = (vec2f(c) + 0.5) * CELL;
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
  if (p.dry > ${T.dryAfter.toFixed(1)} * (0.7 + 0.6 * hash(i))) {
    p.alive = 0.0;
    pos = vec2f(-64.0);
    v = vec2f(0.0);
  }

  p.pos = pos;
  p.vel = v;
  parts[i] = p;
}
`;

// Sums the counts inside each sensor box, one box to a thread.
const PROBE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> sim: Sim;
@group(0) @binding(1) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(2) var<uniform> rects: array<vec4f, ${PROBES}>;
@group(0) @binding(3) var<storage, read_write> sums: array<vec4f, ${PROBES}>;

@compute @workgroup_size(${PROBES})
fn main(@builtin(local_invocation_index) i: u32) {
  let r = vec4i(rects[i]);
  let lo = max(r.xy, vec2i(0));
  let hi = min(r.zw, vec2i(sim.grid));
  var n = 0;
  var sx = 0;
  var sy = 0;
  for (var y = lo.y; y < hi.y; y++) {
    for (var x = lo.x; x < hi.x; x++) {
      let k = (u32(y) * sim.grid.x + u32(x)) * 3u;
      n += atomicLoad(&acc[k]);
      sx += atomicLoad(&acc[k + 1u]);
      sy += atomicLoad(&acc[k + 2u]);
    }
  }
  sums[i] = vec4f(f32(n) / 64.0, f32(sx) / 4.0, f32(sy) / 4.0, 0.0);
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
fn look(wp: vec2f) -> Look {
  let here = cellAt(vec2i(floor(wp / CELL)));
  let speed = length(here.yz);
  var col = vec3f(0.255, 0.651, 0.965);
  var kind = 0.5;
  // Deep water is told by the still water above it. Its own density is too noisy to draw with.
  if (speed < 60.0 && rho(wp - vec2f(0.0, 9.0)) >= EDGE && rho(wp - vec2f(0.0, 18.0)) >= EDGE) {
    col = vec3f(0.231, 0.365, 0.788);
  }
  let checker = (i32(wp.x) + i32(wp.y)) % 2 == 0;
  if (speed > 170.0 && checker) { col = vec3f(0.451, 0.937, 0.965); kind = 0.75; }
  if (rho(wp - vec2f(0.0, 3.0)) < EDGE) { col = vec3f(0.451, 0.937, 0.965); kind = 0.75; }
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
const POINTS = /* wgsl */ `${VIEW}
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> parts: array<Particle>;

@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let p = parts[ii];
  let corner = vec2f(f32(vi & 1u), f32((vi >> 1u) & 1u));
  let px = floor(p.pos - view.cam) + corner;
  var clip = vec2f(px.x / view.res.x * 2.0 - 1.0, 1.0 - px.y / view.res.y * 2.0);
  if (p.alive < 0.5) { clip = vec2f(-4.0); }
  return vec4f(clip, 0.0, 1.0);
}
@fragment
fn fs() -> @location(0) vec4f {
  let a = 0.9;
  return vec4f(vec3f(0.451, 0.937, 0.965) * a, a);
}
// For the post pass a droplet is its colour, with no velocity or depth, marked 0.25: spray.
struct Lens { @location(0) col: vec4f, @location(1) lens: vec4f };
@fragment
fn fsLens() -> Lens {
  return Lens(vec4f(0.451, 0.937, 0.965, 1.0), vec4f(0.5, 0.5, 0.0, 0.25));
}
`;

// `software` asks for the browser's CPU adapter and refuses anything else, so the liquid can
// be checked on a machine whose GPU is busy. It is far too slow to play on.
export async function createLiquid(canvas, { software = false } = {}) {
  if (!navigator.gpu) throw new Error('This browser has no WebGPU.');
  const adapter = await navigator.gpu.requestAdapter(software ? { forceFallbackAdapter: true } : {});
  if (!adapter) throw new Error('WebGPU found no graphics adapter.');
  if (software && !adapter.info.isFallbackAdapter) throw new Error('No software WebGPU adapter was offered.');
  const device = await adapter.requestDevice();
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

  const cells = GW * GH;
  const simBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const viewBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const accBuf = device.createBuffer({ size: cells * 12, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const gridBuf = device.createBuffer({ size: cells * 16, usage: GPUBufferUsage.STORAGE });
  const rectBuf = device.createBuffer({ size: PROBES * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const sumBuf = device.createBuffer({ size: PROBES * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const maskTex = device.createTexture({ size: [GW, GH], format: 'r8uint', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  const maskView = maskTex.createView();

  // Readings are copied here to be read back. There are a few, so a slow read never holds up a step.
  const idle = [];
  for (let i = 0; i < 4; i++) idle.push(device.createBuffer({ size: PROBES * 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }));

  const sensors = new Float32Array(PROBES * 4);
  // The boxes the present readings were taken in. They are a few steps old, like the readings.
  const seenRects = new Float32Array(PROBES * 4);
  const simData = new ArrayBuffer(64);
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

  const bind = (pipeline, resources) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUTextureView ? r : { buffer: r } })),
    });

  function reset(particles) {
    partBuf?.destroy();
    count = particles.length / 6;
    partBuf = device.createBuffer({ size: Math.max(24, particles.byteLength), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(partBuf, 0, particles);
    groups = {
      splat: bind(splat, [simBuf, partBuf, accBuf, maskView]),
      smooth: bind(smooth, [simBuf, accBuf, gridBuf, maskView]),
      update: bind(update, [simBuf, partBuf, gridBuf, maskView]),
      probe: bind(probe, [simBuf, accBuf, rectBuf, sumBuf]),
      body: bind(body, [viewBuf, gridBuf]),
      points: bind(points, [viewBuf, partBuf]),
    };
    sensors.fill(0);
    epoch++;
  }

  // One game step of liquid. `s.mask` is given only when the mask has changed.
  function step(s) {
    if (s.mask) device.queue.writeTexture({ texture: maskTex }, s.mask, { bytesPerRow: GW }, { width: GW, height: GH });
    simU[0] = GW;
    simU[1] = GH;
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
    device.queue.writeBuffer(simBuf, 0, simData);
    device.queue.writeBuffer(rectBuf, 0, s.rects);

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
      pass.dispatchWorkgroups(Math.ceil(GW / 8), Math.ceil(GH / 8));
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
    if (out) enc.copyBufferToBuffer(sumBuf, 0, out, 0, PROBES * 16);
    device.queue.submit([enc.finish()]);

    if (out) {
      const mine = epoch;
      const order = ++sent;
      const asked = s.rects.slice();
      out.mapAsync(GPUMapMode.READ).then(
        () => {
          // A reading older than one already seen is dropped, as is one from before a reset.
          if (mine === epoch && order > seen) {
            sensors.set(new Float32Array(out.getMappedRange()));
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
    viewU[6] = GW;
    viewU[7] = GH;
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
          bound = { body: bind(lensBody, [viewBuf, gridBuf]), points: bind(lensPoints, [viewBuf, partBuf]) };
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
    // The post pass shares the liquid's device, and asks for the liquid as textures.
    device,
    offscreen,
    // The level's mask as the simulation holds it, one byte a cell, for the post pass to cast
    // shadows from. It is the same texture, so a gate that moves takes its shadow with it.
    mask: maskView,
    // The blurred density and velocity of every cell, as the simulation last left them: four
    // floats a cell, the level's size in cells. For a pass that wants to know where water is.
    gridBuffer: gridBuf,
    get count() {
      return count;
    },
  };
}
