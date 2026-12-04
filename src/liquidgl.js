// The liquid of src/liquid.js on WebGL2, for a browser with no WebGPU (plans/webgl.md). Until that plan's part 8 it is asked
// for only by `?gl` in the address (`?gl=half` keeps its counts in 16-bit floats). Without this file such a browser is shown a
// message and no game.
//
// It is the same liquid said a second time, in GLSL: every rule of the shaders here is a rule of src/liquid.js's, and a change to
// one is made to the other. tools/same.mjs holds the two to the same water, and tools/liquid.mjs holds each to the same checks.
//
// WebGL2 has no compute shaders, no storage buffers and no atomics, and the liquid's four stages each lean on one of them. What
// stands in:
//
//   SPLAT   each particle is drawn four times as a point one cell big, into a float texture with additive blending, in place of
//           four atomic adds. The shares are whole numbers (sixty-fourths), so the sums are the very sums the atomics make, in
//           any order, while they stay under what the texture holds exactly: 2^24 as 32-bit floats (which needs
//           EXT_float_blend), 2,048 as 16-bit ones (which does not, and is 32 particles in a cell). The colour word is two
//           channels of a second texture.
//   SMOOTH  a fragment shader over the grid, into a 32-bit float texture (EXT_color_buffer_float).
//   UPDATE  a vertex shader over the particles with transform feedback, from one buffer into the other.
//   PROBE   a fragment shader over a texture one sensor wide a pixel, read back through a pixel buffer and a fence, so that a
//           reading lands late and never holds a step, as a mapped buffer does.
//
// The one thing that is not the same rule: a source's `rate`. The compute shader counts a budget down with an atomic; here the
// particles ready to be laid by each source are counted first (points again, into a texture sixteen wide), and each is laid with
// the chance its source's allowance for the substep (`rate * T.step / T.substeps`) is of that count. The rate is held in the mean and not to the particle
// (124.6 a second for 120 asked, where WebGPU lays 120.0).
//
// A WebGL context shares nothing with another canvas's, so the post pass on WebGL2 (src/postgl.js, the plan's part 6) is made on
// this liquid's own context, and the liquid is made on the page's screen canvas for it: it lends `context`, `cells` (the grid as a
// 32-bit float texture, in place of the storage buffer the WebGPU post pass reads), `maskTexture` and `offscreen()`, the liquid's
// colour and its lens drawn into two 8-bit textures the size of the view, which is the twin of `fsLens` in src/liquid.js. Rows of
// every texture here are counted from the top, as the grid's are: a pass into a texture reads `gl_FragCoord` as it is.
//
// What was measured of it, 2026-12-03, on an M4 Pro, of `2176890`:
//   - tools/liquid.mjs's 31 checks hold on it as they do on WebGPU, with the counts in 32-bit floats and in 16-bit ones.
//   - The plays of levels one, twelve, seven and fourteen hold on it at speed 4 (22, 47, 55 and 53 checks), and twelve's and
//     seven's with 16-bit counts.
//   - 19,881 particles let fall lie where WebGPU's do after ten seconds, to every figure printed, with 32-bit counts, in Chromium,
//     in Firefox 148 and in Playwright's WebKit 26.4 (neither of which has `navigator.gpu`); with 16-bit counts they lie a little
//     otherwise (the middle 5 pixels off in 1,440).
//   - A step costs 1.3 ms on WebGPU and 1.5 to 1.9 ms here, flat out, and a frame holds eight steps on either.
// Not measured: any phone, any real Safari, a GPU that is not Apple's, and a machine with no GPU at all.
import { CELL, LAID_SHIFT, LIQUIDS, TAG_SHIFT, TAG_SPAN, liquidOf } from './level.js';
import { PROBES, TINT } from './game.js';
import { T } from './tuning.js';
import { LIQUID } from './palette.js';
import { LQ, ICE, channels } from './liquid.js';

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
const float CELL = ${CELL}.0;
const uint ICE = ${ICE}u;
const uint WATER = ${LIQUIDS.water}u;
const uint YELLOW = ${LIQUIDS.yellow}u;
const uint GREEN = ${LIQUIDS.green}u;
uniform ivec2 uGrid;
uniform uint uFrame;
uniform uint uSub;
uniform float uDt;
uniform float uGravity;
uniform float uStiffness;
uniform float uRest;
uniform vec4 uPlayer;
uniform vec2 uPlayerVel;
uniform float uThrust;
uniform float uVisc;
uniform bool uTinted;
uint sourceOf(float tag) { return (uint(round(abs(tag))) - 1u) & ${TAG_SPAN - 1}u; }
uint liquidOf(float tag) { return (uint(round(abs(tag))) - 1u) >> ${TAG_SHIFT}u; }
float tagOf(uint source, uint liquid) { return float(source + 1u + (liquid << ${TAG_SHIFT}u)); }
bool outside(ivec2 c) { return c.x < 0 || c.y < 0 || c.x >= uGrid.x || c.y >= uGrid.y; }
`;
const PARTICLE = /* glsl */ `
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aVel;
layout(location = 2) in float aDry;
layout(location = 3) in float aAlive;
`;
// A fragment shader for a pass that draws nothing.
const NOTHING = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(0.0); }
`;
// One triangle over the whole target. Its corners come from a buffer, so that every draw has an array at attribute 0: Firefox
// emulates one where there is none, and says so.
const WHOLE = /* glsl */ `#version 300 es
layout(location = 0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }
`;

// SPLAT: a particle is an instance and its four cells are four points.
const SPLAT_VS = /* glsl */ `${HEAD}${PARTICLE}
uniform usampler2D uMask;
flat out vec4 vAcc;
flat out vec4 vCol;
void main() {
  gl_PointSize = 1.0;
  gl_Position = vec4(-4.0, -4.0, 0.0, 1.0);
  vAcc = vec4(0.0);
  vCol = vec4(0.0);
  if (aAlive < 0.5) { return; }
  ivec2 own = ivec2(floor(aPos / CELL));
  if (outside(own)) { return; }
  if ((texelFetch(uMask, own, 0).r & ICE) != 0u) { return; }
  vec2 g = aPos / CELL - 0.5;
  ivec2 b = ivec2(floor(g));
  vec2 f = g - floor(g);
  ivec2 o = ivec2(gl_VertexID & 1, gl_VertexID >> 1);
  ivec2 c = b + o;
  uint m = 1u;
  if (!outside(c)) { m = texelFetch(uMask, c, 0).r; }
  if ((m & 1u) != 0u) { c = own; }
  float w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y);
  float share = roundEven(w * 64.0);
  vAcc = vec4(share, roundEven(aVel.x * w * 4.0), roundEven(aVel.y * w * 4.0), 0.0);
  uint liquid = uTinted ? liquidOf(aAlive) : WATER;
  vCol = vec4(liquid == YELLOW ? share : 0.0, liquid == GREEN ? share : 0.0, 0.0, 0.0);
  gl_Position = vec4((vec2(c) + 0.5) / vec2(uGrid) * 2.0 - 1.0, 0.0, 1.0);
}
`;
const SPLAT_FS = /* glsl */ `#version 300 es
precision highp float;
flat in vec4 vAcc;
flat in vec4 vCol;
layout(location = 0) out vec4 oAcc;
layout(location = 1) out vec4 oCol;
void main() { oAcc = vAcc; oCol = vCol; }
`;

const SMOOTH_FS = /* glsl */ `${HEAD}
uniform sampler2D uAcc;
uniform sampler2D uCol;
uniform usampler2D uMask;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  uint m = texelFetch(uMask, c, 0).r;
  float wsum = 0.0;
  float dsum = 0.0;
  vec2 vsum = vec2(0.0);
  float whole = 0.0;
  float yellow = 0.0;
  float green = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      ivec2 n = c + ivec2(dx, dy);
      if (outside(n)) { continue; }
      if ((texelFetch(uMask, n, 0).r & 1u) != 0u) { continue; }
      float w = float((2 - abs(dx)) * (2 - abs(dy)));
      vec4 a = texelFetch(uAcc, n, 0);
      dsum += w * a.x / 64.0;
      vsum += w * a.yz / 4.0;
      wsum += w;
      whole += a.x;
      if (uTinted && a.x != 0.0) {
        vec4 col = texelFetch(uCol, n, 0);
        yellow += col.x;
        green += col.y;
      }
    }
  }
  float rho = 0.0;
  vec2 vel = vec2(0.0);
  if (wsum > 0.0) { rho = dsum / wsum; }
  if (dsum > 0.001) { vel = vsum / dsum; }
  float reach = ${LQ.reach}.0;
  uint yellowIn = (uTinted && yellow + green >= reach) ? 1u : 0u;
  uint blueIn = (uTinted && whole - yellow >= reach) ? 1u : 0u;
  o = vec4(rho, vel, float(m | (yellowIn << ${LQ.reachShift}u) | (blueIn << ${LQ.reachShift + 1}u)));
}
`;

const SOURCES = /* glsl */ `
const uint SOURCES = ${LQ.sources}u;
uniform vec4 uInlet[${LQ.sources}];
uniform vec4 uSrcVel[${LQ.sources}];
float modeOf(uint s) {
  if (s >= SOURCES) { return 0.0; }
  return uSrcVel[s].z;
}
`;

// READY: how many particles each rate-limited source is asked to lay in this substep, counted as points.
const READY_VS = /* glsl */ `${HEAD}${PARTICLE}${SOURCES}
void main() {
  gl_PointSize = 1.0;
  gl_Position = vec4(-4.0, -4.0, 0.0, 1.0);
  if (aAlive > -0.5 || max(0.0, aDry - uDt) > 0.0) { return; }
  uint s = sourceOf(aAlive);
  uint via = uint(round(aVel.x));
  uint to = via > 0u ? via - 1u : s;
  float mode = modeOf(to);
  if (mode > 1.5 || mode < 0.5) { return; }
  gl_Position = vec4((float(to) + 0.5) / float(SOURCES) * 2.0 - 1.0, 0.0, 0.0, 1.0);
}
`;
const READY_FS = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(1.0, 0.0, 0.0, 0.0); }
`;

const UPDATE_VS = /* glsl */ `${HEAD}${PARTICLE}${SOURCES}
uniform sampler2D uCells;
uniform usampler2D uMask;
uniform sampler2D uReady;
// What each source may lay in this substep, in particles; under zero for as many as ask.
uniform float uAllow[${LQ.sources}];
out vec2 oPos;
out vec2 oVel;
out float oDry;
out float oAlive;
struct P { vec2 pos; vec2 vel; float dry; float alive; };

uint maskAt(ivec2 c) {
  if (outside(c)) { return 1u; }
  return texelFetch(uMask, c, 0).r;
}
bool walled(vec2 pos) { return (maskAt(ivec2(floor(pos / CELL))) & 1u) != 0u; }
vec4 cellAt(ivec2 c) { return texelFetch(uCells, clamp(c, ivec2(0), uGrid - ivec2(1)), 0); }
float pressure(ivec2 c, float own) {
  vec4 g = cellAt(c);
  if ((uint(g.w) & 1u) != 0u) { return own; }
  return max(0.0, g.x / uRest - 1.0);
}
float pressureAt(vec2 g, float own) {
  ivec2 b = ivec2(floor(g));
  vec2 f = g - floor(g);
  float top = mix(pressure(b, own), pressure(b + ivec2(1, 0), own), f.x);
  float bottom = mix(pressure(b + ivec2(0, 1), own), pressure(b + ivec2(1, 1), own), f.x);
  return mix(top, bottom, f.y);
}
float hash(uint n) {
  uint x = n * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return float((x >> 22u) ^ x) / 4294967295.0;
}
uint liquidOfSource(uint s) {
  if (s >= SOURCES) { return WATER; }
  return uint(uSrcVel[s].w);
}
void retire(inout P p, uint i, uint via) {
  uint s = sourceOf(p.alive);
  if (modeOf(via > 0u ? via - 1u : s) > 0.5) {
    p.alive = -tagOf(s, liquidOfSource(s));
    p.dry = ${LQ.waitMin.toFixed(2)} + ${(LQ.waitMax - LQ.waitMin).toFixed(2)} * hash(i ^ 0x5bd1e995u);
  } else {
    p.alive = 0.0;
  }
  p.pos = vec2(-64.0);
  p.vel = vec2(float(via), 0.0);
}
void give(P p) { oPos = p.pos; oVel = p.vel; oDry = p.dry; oAlive = p.alive; }

void main() {
  uint i = uint(gl_VertexID);
  P p = P(aPos, aVel, aDry, aAlive);
  give(p);

  if (p.alive < -0.5) {
    if (p.dry > 0.0) {
      p.dry = max(0.0, p.dry - uDt);
      give(p);
      if (p.dry > 0.0) { return; }
    }
    uint s = sourceOf(p.alive);
    uint via = uint(round(p.vel.x));
    uint to = via > 0u ? via - 1u : s;
    float mode = modeOf(to);
    if (mode > 1.5) {
      p.dry = ${LQ.waitMin.toFixed(2)} + ${(LQ.waitMax - LQ.waitMin).toFixed(2)} * hash(i ^ (uFrame * 0x27d4eb2fu));
      give(p);
      return;
    }
    if (mode < 0.5) {
      p.alive = 0.0;
      give(p);
      return;
    }
    // In place of the atomic budget: laid with the chance the source's allowance is of all that ask it.
    float allow = uAllow[to];
    if (allow >= 0.0) {
      float ready = max(1.0, texelFetch(uReady, ivec2(int(to), 0), 0).r);
      if (hash(i ^ (uFrame * 0x2545f491u) ^ (uSub * 0x9e3779b1u)) >= allow / ready) {
        p.dry = ${LQ.queue.toFixed(2)} * hash(i ^ (uFrame * 0x165667b1u) ^ uSub);
        give(p);
        return;
      }
    }
    vec2 r = vec2(hash(i ^ (uFrame * 0x9e3779b9u)), hash(i ^ (uFrame * 0x85ebca6bu) ^ 0xc2b2ae35u));
    p.pos = uInlet[to].xy + r * uInlet[to].zw;
    p.vel = uSrcVel[to].xy;
    p.dry = 0.0;
    p.alive = tagOf(s, liquidOfSource(s));
    give(p);
    return;
  }
  if (p.alive < 0.5) { return; }

  ivec2 own = ivec2(floor(p.pos / CELL));
  uint m = maskAt(own);
  if ((m & ICE) != 0u) {
    p.vel = vec2(0.0);
    p.dry = 0.0;
    give(p);
    return;
  }
  bool lost = outside(own);
  if (lost || (m & 4u) != 0u) {
    retire(p, i, lost ? 0u : m >> ${LAID_SHIFT}u);
    give(p);
    return;
  }

  if ((m & 1u) != 0u) {
    const ivec2 dirs[4] = ivec2[4](ivec2(0, -1), ivec2(-1, 0), ivec2(1, 0), ivec2(0, 1));
    bool found = false;
    for (int r = 1; r <= 20 && !found; r++) {
      for (int d = 0; d < 4; d++) {
        ivec2 c = own + dirs[d] * r;
        if ((maskAt(c) & 1u) == 0u) {
          p.pos = (vec2(c) + 0.1 + 0.8 * vec2(hash(i ^ (uFrame * 0x9e3779b9u)), hash(i ^ (uFrame * 0x85ebca6bu) ^ 0xc2b2ae35u))) * CELL;
          p.vel = vec2(dirs[d]) * 10.0;
          found = true;
          break;
        }
      }
    }
    give(p);
    return;
  }

  vec4 here = cellAt(own);
  uint liquid = liquidOf(p.alive);
  if (uTinted && liquid != GREEN) {
    uint reach = (uint(here.w) >> ${LQ.reachShift}u) & 3u;
    if ((reach & (liquid == WATER ? 1u : 2u)) != 0u) {
      float roll = hash((i * 2654435761u) ^ (uFrame * 0x27d4eb2fu) ^ floatBitsToUint(p.pos.x) ^ (floatBitsToUint(p.pos.y) * 0x9e3779b1u));
      if (roll < ${T.mix.toFixed(4)}) { p.alive = tagOf(sourceOf(p.alive), GREEN); }
    }
  }
  float mine = max(0.0, here.x / uRest - 1.0);
  vec2 g = p.pos / CELL - 0.5;
  vec2 grad = vec2(
    pressureAt(g + vec2(1.0, 0.0), mine) - pressureAt(g - vec2(1.0, 0.0), mine),
    pressureAt(g + vec2(0.0, 1.0), mine) - pressureAt(g - vec2(0.0, 1.0), mine)
  ) / (2.0 * CELL);

  vec2 v = mix(p.vel, here.yz, uVisc);
  v += uDt * (vec2(0.0, uGravity) - uStiffness * grad);

  vec2 rel = p.pos - uPlayer.xy;
  if (rel.x >= 0.0 && rel.y >= 0.0 && rel.x <= uPlayer.z && rel.y <= uPlayer.w) {
    v += (uPlayerVel - v) * min(1.0, 2.0 * uDt);
  }
  if (uThrust > 0.5) {
    float dx = p.pos.x - (uPlayer.x + uPlayer.z * 0.5);
    float dy = p.pos.y - (uPlayer.y + uPlayer.w);
    if (abs(dx) < 7.0 && dy > -2.0 && dy < 22.0) {
      float k = 1.0 - max(dy, 0.0) / 22.0;
      v += uDt * k * vec2(sign(dx) * 900.0, 2600.0);
    }
  }

  float limit = 0.8 * CELL / uDt;
  float speed = length(v);
  if (speed > limit) { v *= limit / speed; }

  vec2 pos = p.pos;
  vec2 nx = vec2(pos.x + v.x * uDt, pos.y);
  if (walled(nx)) { v.x = -v.x * 0.15; } else { pos = nx; }
  vec2 ny = vec2(pos.x, pos.y + v.y * uDt);
  if (walled(ny)) {
    if (v.y > 0.0) { v.x *= 0.985; }
    v.y = -v.y * 0.15;
  } else {
    pos = ny;
  }

  bool onFloor = (maskAt(own + ivec2(0, 1)) & 1u) != 0u;
  if (onFloor && here.x < 0.6 * uRest && dot(v, v) < 144.0) {
    p.dry += uDt;
  } else {
    p.dry = max(0.0, p.dry - 2.0 * uDt);
  }
  p.pos = pos;
  p.vel = v;
  if (p.dry > ${T.dryAfter.toFixed(1)} * (0.7 + 0.6 * hash(i))) { retire(p, i, 0u); }
  give(p);
}
`;

// PROBE: a pixel a sensor, two rows: what a sensor has always read, then its yellow and green.
const PROBE_FS = /* glsl */ `${HEAD}
uniform sampler2D uAcc;
uniform sampler2D uCol;
uniform vec4 uRects[${PROBES}];
out vec4 o;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec4 r = ivec4(uRects[at.x]);
  ivec2 lo = max(r.xy, ivec2(0));
  ivec2 hi = min(r.zw, uGrid);
  float n = 0.0;
  vec2 s = vec2(0.0);
  vec2 col = vec2(0.0);
  for (int y = lo.y; y < hi.y; y++) {
    for (int x = lo.x; x < hi.x; x++) {
      vec4 a = texelFetch(uAcc, ivec2(x, y), 0);
      n += a.x;
      s += a.yz;
      if (uTinted && a.x != 0.0) { col += texelFetch(uCol, ivec2(x, y), 0).xy; }
    }
  }
  o = at.y == 0 ? vec4(n / 64.0, s / 4.0, 0.0) : vec4(col / 64.0, 0.0, 0.0);
}
`;

const rgb = (hex) => `vec3(${channels(hex)})`;
const tone = (name) => `pick(liquid, ${rgb(LIQUID.water[name])}, ${rgb(LIQUID.yellow[name])}, ${rgb(LIQUID.green[name])})`;
const PICK = /* glsl */ `
vec3 pick(uint liquid, vec3 water, vec3 yellow, vec3 green) { return liquid == ${LIQUIDS.green}u ? green : liquid == ${LIQUIDS.yellow}u ? yellow : water; }
`;
const VIEW = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
const float CELL = ${CELL}.0;
uniform vec2 uCam;
uniform vec2 uRes;
uniform float uRest;
uniform ivec2 uGrid;
`;

// The colour of a pixel known to be liquid, and which part it is (0.5 the body, 0.75 the pale band and the broken white of fast water,
// 1 the line where it meets air), and the speed there: the twin of `look` in src/liquid.js.
const LOOK_FN = /* glsl */ `
struct Look { vec3 col; float kind; vec2 vel; };
Look look(vec2 wp) {
  vec4 here = cellAt(ivec2(floor(wp / CELL)));
  float speed = length(here.yz);
  uint reach = (uint(here.w) >> ${LQ.reachShift}u) & 3u;
  uint liquid = (reach & 1u) != 0u ? (reach == 3u ? ${LIQUIDS.green}u : ${LIQUIDS.yellow}u) : ${LIQUIDS.water}u;
  vec3 col = ${tone('body')};
  float kind = 0.5;
  if (speed < 60.0 && rho(wp - vec2(0.0, 9.0)) >= EDGE && rho(wp - vec2(0.0, 18.0)) >= EDGE) { col = ${tone('deep')}; }
  bool checker = (int(wp.x) + int(wp.y)) % 2 == 0;
  if (speed > 170.0 && checker) { col = ${tone('band')}; kind = 0.75; }
  if (rho(wp - vec2(0.0, 3.0)) < EDGE) { col = ${tone('band')}; kind = 0.75; }
  if (rho(wp - vec2(0.0, 1.0)) < EDGE) { col = vec3(0.957, 0.957, 0.957); kind = 1.0; }
  return Look(col, kind, here.yz);
}
`;
const BODY_LIB = /* glsl */ `${VIEW}
uniform sampler2D uCells;
vec4 cellAt(ivec2 c) { return texelFetch(uCells, clamp(c, ivec2(0), uGrid - ivec2(1)), 0); }
float rho(vec2 px) {
  vec2 g = px / CELL - 0.5;
  ivec2 b = ivec2(floor(g));
  vec2 f = g - floor(g);
  float top = mix(cellAt(b).x, cellAt(b + ivec2(1, 0)).x, f.x);
  float bottom = mix(cellAt(b + ivec2(0, 1)).x, cellAt(b + ivec2(1, 1)).x, f.x);
  return mix(top, bottom, f.y) / uRest;
}
const float EDGE = 0.4;
${PICK}${LOOK_FN}`;

const BODY_FS = /* glsl */ `${BODY_LIB}
out vec4 o;
void main() {
  // The frame's rows are counted from the top, as the picture's are.
  vec2 wp = floor(vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)) + vec2(0.5) + uCam;
  if (rho(wp) < EDGE) { discard; }
  float a = 0.84;
  o = vec4(look(wp).col * a, a);
}
`;

// The same drawing for the post pass, into two textures of the view's size whose rows are counted from the top (so `gl_FragCoord` is read as
// it is): the colour unmixed, and beside it velocity in red and green, depth in blue and the part of the liquid in alpha, which is `fsLens`.
const LENS_FS = /* glsl */ `${BODY_LIB}
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oLens;
// How far under the surface a pixel lies, from 0 to 1, as how much of a ladder of cells above it holds liquid; fast water counts as shallow.
float depthAt(vec2 wp, float speed) {
  const float rungs[6] = float[6](4.0, 9.0, 16.0, 26.0, 40.0, 58.0);
  float n = 0.0;
  for (int i = 0; i < 6; i++) {
    if (cellAt(ivec2(floor((wp - vec2(0.0, rungs[i])) / CELL))).x >= EDGE * uRest) { n += 1.0; }
  }
  return n / 6.0 * (1.0 - smoothstep(50.0, 110.0, speed));
}
void main() {
  vec2 wp = floor(gl_FragCoord.xy) + vec2(0.5) + uCam;
  if (rho(wp) < EDGE) { discard; }
  Look l = look(wp);
  // Velocity is packed into a byte a channel: 400 pixels a second either way is the range kept.
  vec2 vel = clamp(l.vel / 800.0 + 0.5, vec2(0.0), vec2(1.0));
  oCol = vec4(l.col, 1.0);
  oLens = vec4(vel, depthAt(wp, length(l.vel)), l.kind);
}
`;

const POINTS_VS = /* glsl */ `${VIEW}${PARTICLE}
uniform usampler2D uMask;
flat out uint vLiquid;
void main() {
  gl_PointSize = 1.0;
  vec2 px = floor(aPos - uCam) + 0.5;
  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
  ivec2 cell = clamp(ivec2(floor(aPos / CELL)), ivec2(0), uGrid - ivec2(1));
  if (aAlive < 0.5 || (texelFetch(uMask, cell, 0).r & ${ICE}u) != 0u) { clip = vec2(-4.0); }
  vLiquid = aAlive < 0.5 ? 0u : min(${LIQUIDS.green}u, (uint(round(abs(aAlive))) - 1u) >> ${TAG_SHIFT}u);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;
const POINTS_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
flat in uint vLiquid;
out vec4 o;
${PICK}
void main() {
  uint liquid = vLiquid;
  float a = 0.9;
  o = vec4(${tone('band')} * a, a);
}
`;

// For the post pass a droplet is its colour with no velocity or depth, marked 0.25: spray. Rows from the top, so no turning over.
const POINTS_LENS_VS = /* glsl */ `${VIEW}${PARTICLE}
uniform usampler2D uMask;
flat out uint vLiquid;
void main() {
  gl_PointSize = 1.0;
  vec2 px = floor(aPos - uCam) + 0.5;
  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, px.y / uRes.y * 2.0 - 1.0);
  ivec2 cell = clamp(ivec2(floor(aPos / CELL)), ivec2(0), uGrid - ivec2(1));
  if (aAlive < 0.5 || (texelFetch(uMask, cell, 0).r & ${ICE}u) != 0u) { clip = vec2(-4.0); }
  vLiquid = aAlive < 0.5 ? 0u : min(${LIQUIDS.green}u, (uint(round(abs(aAlive))) - 1u) >> ${TAG_SHIFT}u);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;
const POINTS_LENS_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
flat in uint vLiquid;
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oLens;
${PICK}
void main() {
  uint liquid = vLiquid;
  oCol = vec4(${tone('band')}, 1.0);
  oLens = vec4(0.5, 0.5, 0.0, 0.25);
}
`;

// `acc` says how the counts are kept: 'single' (32-bit, which needs EXT_float_blend), 'half' (16-bit), or nothing, for 32-bit
// where the browser can blend it and 16-bit where it cannot. ('single' and not the word for a 32-bit number: that word is a
// kind's name, which nothing outside the kit says.) Anything else is refused by name.
// `view` is the size of the picture the liquid is drawn for (the game's 480 by 270): `offscreen` makes its textures by it. It is the canvas's own size
// if not said, which is what it was when the liquid had only its own canvas.
export async function createLiquidGL(canvas, { size, acc: asked, view } = {}) {
  if (asked !== undefined && asked !== 'single' && asked !== 'half') throw new Error(`The WebGL2 liquid keeps its counts 'single' or 'half', not "${asked}".`);
  if (!Number.isInteger(size?.gw) || !Number.isInteger(size?.gh)) throw new Error('The liquid is made for a level size, `{ gw, gh }`, and was given none.');
  let { gw, gh } = size;
  const shown = { w: view?.w ?? canvas.width, h: view?.h ?? canvas.height };
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This browser has no WebGL2.');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This WebGL2 cannot draw to a float texture (EXT_color_buffer_float).');
  const canBlend = !!gl.getExtension('EXT_float_blend');
  const acc = asked ?? (canBlend ? 'single' : 'half');
  if (acc === 'single' && !canBlend) throw new Error('This WebGL2 cannot blend a 32-bit float texture (EXT_float_blend).');
  // The renderer's name, for the tools and the panel. Firefox says it plainly and calls the extension deprecated (a warning on every
  // page); Chromium says "WebKit WebGL" and the extension has the name.
  const plain = gl.getParameter(gl.RENDERER);
  const info = /^WebKit WebGL$/.test(plain) ? gl.getExtension('WEBGL_debug_renderer_info') : null;
  const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : plain;

  const shader = (type, code, label) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${label}: ${gl.getShaderInfoLog(s)}`);
    return s;
  };
  const program = (vs, fs, label, feedback = null) => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs, `${label} vertex`));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs, `${label} fragment`));
    if (feedback) gl.transformFeedbackVaryings(p, feedback, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${label}: ${gl.getProgramInfoLog(p)}`);
    const at = {};
    return { p, u: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
  };
  const splat = program(SPLAT_VS, SPLAT_FS, 'splat');
  const smooth = program(WHOLE, SMOOTH_FS, 'smooth');
  const ready = program(READY_VS, READY_FS, 'ready');
  const update = program(UPDATE_VS, NOTHING, 'update', ['oPos', 'oVel', 'oDry', 'oAlive']);
  const probe = program(WHOLE, PROBE_FS, 'probe');
  const body = program(WHOLE, BODY_FS, 'body');
  const points = program(POINTS_VS, POINTS_FS, 'points');

  // The texture units, the same for every program: each program reads only the ones it names.
  const UNIT = { mask: 0, acc: 1, col: 2, cells: 3, ready: 4 };
  const texture = (unit, internal, w, h, format, type) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    // Made with zeros, not with nothing: Firefox fills a texture made empty itself the first time it is drawn with, and warns of it.
    const n = w * h * (format === gl.RGBA ? 4 : 1);
    const zeros = type === gl.FLOAT ? new Float32Array(n) : type === gl.HALF_FLOAT ? new Uint16Array(n) : new Uint8Array(n);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, zeros);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const target = (...textures) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('This WebGL2 would not take a float texture as a target.');
    return f;
  };
  const [accFormat, accType] = acc === 'single' ? [gl.RGBA32F, gl.FLOAT] : [gl.RGBA16F, gl.HALF_FLOAT];
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.PACK_ALIGNMENT, 1);

  let grid = null;
  const readyTex = texture(UNIT.ready, gl.RGBA16F, LQ.sources, 1, gl.RGBA, gl.HALF_FLOAT);
  const readyTo = target(readyTex);
  const sumTex = texture(5, gl.RGBA32F, PROBES, 2, gl.RGBA, gl.FLOAT);
  const sumTo = target(sumTex);

  let WIN_W = Math.min(LQ.window, gw);
  let WIN_H = Math.min(LQ.window, gh);
  let epoch = 0;
  function gridFor(next) {
    if (grid) {
      for (const t of [grid.mask, grid.acc, grid.col, grid.cells]) gl.deleteTexture(t);
      for (const f of [grid.accTo, grid.cellsTo]) gl.deleteFramebuffer(f);
    }
    ({ gw, gh } = next);
    WIN_W = Math.min(LQ.window, gw);
    WIN_H = Math.min(LQ.window, gh);
    const mask = texture(UNIT.mask, gl.R8UI, gw, gh, gl.RED_INTEGER, gl.UNSIGNED_BYTE);
    const accTex = texture(UNIT.acc, accFormat, gw, gh, gl.RGBA, accType);
    const col = texture(UNIT.col, accFormat, gw, gh, gl.RGBA, accType);
    const cells = texture(UNIT.cells, gl.RGBA32F, gw, gh, gl.RGBA, gl.FLOAT);
    grid = { mask, acc: accTex, col, cells, accTo: target(accTex, col), cellsTo: target(cells) };
  }
  gridFor(size);

  // The particles, in two buffers: a step reads one and writes the other. Each has a set of attributes read a particle a
  // vertex, and one read a particle an instance, for the splat's four points.
  const parts = [0, 1].map(() => ({ buf: gl.createBuffer(), each: gl.createVertexArray(), four: gl.createVertexArray() }));
  for (const part of parts) {
    for (const [vao, divisor] of [[part.each, 0], [part.four, 1]]) {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
      [[2, 0], [2, 8], [1, 16], [1, 20]].forEach(([n, offset], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, offset);
        gl.vertexAttribDivisor(i, divisor);
      });
    }
  }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  // The whole-target triangle's three corners.
  const none = gl.createVertexArray();
  const corners = gl.createBuffer();
  gl.bindVertexArray(none);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  // The context lost, said once: by the browser (`webglcontextlost`) or by `lose()` below. It is not asked back.
  const lost = new Promise((said) => canvas.addEventListener('webglcontextlost', (e) => said({ reason: 'lost', message: e.statusMessage ?? '' }), { once: true }));
  const feedback = gl.createTransformFeedback();
  let now = 0;
  let count = 0;
  let frame = 0;

  const sourceData = new Float32Array(LQ.sources * 8);
  const inlets = new Float32Array(LQ.sources * 4);
  const srcVels = new Float32Array(LQ.sources * 4);
  const rates = new Float64Array(LQ.sources);
  const liquids = new Uint8Array(LQ.sources);
  const owed = new Float64Array(LQ.sources);
  const allow = new Float32Array(LQ.sources);
  let tinted = false;
  let particlesTinted = false;

  const sensors = new Float32Array(PROBES * 6);
  const seenRects = new Float32Array(PROBES * 4);
  let sent = 0;
  let seen = 0;
  let wanted = null;
  let winBusy = false;
  let lastWindow = null;
  let stamp = 0;

  // What has been asked back from the GPU and has not landed: a pixel buffer, a fence, and what to do with the floats.
  // Looked at with each step and each frame, and by a timer between, so a reading lands whether or not a step follows it.
  const flights = [];
  const idle = [];
  let pumping = false;
  function fetchLater(from, x, y, w, h, land) {
    const floats = w * h * 4;
    const buf = idle.pop() ?? gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, floats * 4, gl.STREAM_READ);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    flights.push({ buf, fence, floats, land });
    pump();
  }
  function poll() {
    // A lost context answers nothing it was asked: every flight lands empty, so nothing waits on it for ever.
    if (gl.isContextLost()) {
      for (const f of flights.splice(0)) f.land(null);
      return;
    }
    for (let i = 0; i < flights.length; ) {
      const f = flights[i];
      const said = gl.clientWaitSync(f.fence, 0, 0);
      if (said === gl.TIMEOUT_EXPIRED) {
        i++;
        continue;
      }
      flights.splice(i, 1);
      gl.deleteSync(f.fence);
      if (said !== gl.WAIT_FAILED && f.buf) {
        const out = new Float32Array(f.floats);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, f.buf);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        f.land(out);
      } else f.land(null);
      if (f.buf) idle.push(f.buf);
    }
  }
  function pump() {
    if (pumping) return;
    pumping = true;
    const turn = () => {
      poll();
      if (flights.length) setTimeout(turn, 1);
      else pumping = false;
    };
    setTimeout(turn, 0);
  }
  // Resolves when everything sent to the GPU so far is done and what was asked back has landed: what a tool waits on
  // where it would wait on `device.queue.onSubmittedWorkDone()`.
  // A pixel is read back at once first, which waits for the GPU there and then; a fence's state is seen to change only in a later task, so
  // the fences are looked at again after a hop through a message channel, which no browser holds back. A timer is: one set from a timer
  // that was set from a timer, five deep, waits 4 ms at the least, and a tool that waits on this and then on a timer of its own, as
  // tools/lens.mjs does three times a held frame, was so held to 31 ms a frame where WebGPU's takes 3 (an M4 Pro, 2026-12-04). A settle
  // ends on a hop, then, never on a timer. Only a tool settles, so the stall and the spinning are a tool's.
  const pixel = new Uint8Array(4);
  const hops = new MessageChannel();
  const hopped = [];
  hops.port1.onmessage = () => hopped.shift()?.();
  const hop = () => new Promise((r) => (hopped.push(r), hops.port2.postMessage(0)));
  async function settle() {
    if (gl.isContextLost()) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    for (let i = 0; i < 200; i++) {
      await hop();
      poll();
      if (!flights.length) return;
    }
    // Still not seen after 200 hops: the timer's way, as any reading lands.
    await new Promise((done) => {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      flights.push({ buf: null, fence, floats: 0, land: () => done() });
      pump();
    });
    await hop();
  }

  function encodeSource(i, e) {
    const o = i * 8;
    sourceData.fill(0, o, o + 8);
    rates[i] = e?.rate > 0 ? e.rate : 0;
    if (e) {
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
    inlets.set(sourceData.subarray(o, o + 4), i * 4);
    srcVels.set(sourceData.subarray(o + 4, o + 8), i * 4);
  }
  function tint() {
    tinted = particlesTinted || liquids.some((l) => l !== 0);
  }

  function reset(particles, sources = [], next = { gw, gh }) {
    if (next.gw !== gw || next.gh !== gh) gridFor(next);
    count = particles.length / 6;
    for (const part of parts) {
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
      gl.bufferData(gl.ARRAY_BUFFER, Math.max(24, particles.byteLength), gl.DYNAMIC_COPY);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, parts[now].buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, particles);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (sources.length > LQ.sources) throw new Error(`The liquid takes ${LQ.sources} sources at most, not ${sources.length}.`);
    liquids.fill(0);
    for (let i = 0; i < LQ.sources; i++) encodeSource(i, sources[i]);
    particlesTinted = false;
    for (let i = 5; i < particles.length && !particlesTinted; i += 6) particlesTinted = liquidOf(particles[i]) > 0;
    tint();
    owed.fill(0);
    sensors.fill(0);
    wanted = null;
    lastWindow = null;
    winBusy = false;
    epoch++;
  }

  function source(i, entry) {
    if (!Number.isInteger(i) || i < 0 || i >= LQ.sources) throw new Error(`No source ${i}: the table has ${LQ.sources}.`);
    encodeSource(i, entry);
    tint();
  }

  function look(cx, cy) {
    const x0 = Math.max(0, Math.min(gw - WIN_W, Math.floor(cx / CELL) - (WIN_W >> 1)));
    const y0 = Math.max(0, Math.min(gh - WIN_H, Math.floor(cy / CELL) - (WIN_H >> 1)));
    wanted = { x0, y0 };
  }

  // Every particle, for the tools and a kept game: copied first into a buffer of its own made for reading, since Firefox warns of a
  // read from one the GPU writes, and read once a fence says the copy is done, as the sensors are. It is not a reading the game waits
  // on each step.
  async function readParticles() {
    if (!count) return new Float32Array(0);
    const out = new Float32Array(count * 6);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, buf);
    gl.bufferData(gl.COPY_WRITE_BUFFER, out.byteLength, gl.STREAM_READ);
    gl.bindBuffer(gl.COPY_READ_BUFFER, parts[now].buf);
    gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, out.byteLength);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    while (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 1));
    gl.deleteSync(sync);
    if (!gl.isContextLost()) {
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, buf);
      gl.getBufferSubData(gl.COPY_WRITE_BUFFER, 0, out);
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    }
    gl.deleteBuffer(buf);
    return out;
  }

  function sim({ p, u }, s) {
    gl.useProgram(p);
    gl.uniform2i(u('uGrid'), gw, gh);
    gl.uniform1ui(u('uFrame'), frame);
    gl.uniform1f(u('uDt'), T.step / T.substeps);
    gl.uniform1f(u('uGravity'), T.liquidGravity);
    gl.uniform1f(u('uStiffness'), T.stiffness);
    gl.uniform1f(u('uRest'), T.rest);
    gl.uniform4f(u('uPlayer'), s.player.x, s.player.y, T.playerW, T.playerH);
    gl.uniform2f(u('uPlayerVel'), s.player.vx, s.player.vy);
    gl.uniform1f(u('uThrust'), s.player.thrusting ? 1 : 0);
    gl.uniform1f(u('uVisc'), T.viscosity);
    gl.uniform1i(u('uTinted'), tinted ? 1 : 0);
    gl.uniform1i(u('uMask'), UNIT.mask);
    gl.uniform1i(u('uAcc'), UNIT.acc);
    gl.uniform1i(u('uCol'), UNIT.col);
    gl.uniform1i(u('uCells'), UNIT.cells);
    gl.uniform1i(u('uReady'), UNIT.ready);
    gl.uniform4fv(u('uInlet[0]'), inlets);
    gl.uniform4fv(u('uSrcVel[0]'), srcVels);
  }

  function step(s) {
    if (gl.isContextLost()) return;
    poll();
    if (s.mask) {
      gl.activeTexture(gl.TEXTURE0 + UNIT.mask);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RED_INTEGER, gl.UNSIGNED_BYTE, s.mask);
    }
    // What each source may lay in each substep: its rate's share of it. A whole step's is no longer counted down as it
    // lays, since nothing here can count.
    let limited = false;
    for (let i = 0; i < LQ.sources; i++) {
      allow[i] = rates[i] ? (rates[i] * T.step) / T.substeps : -1;
      limited ||= rates[i] > 0;
    }
    for (const prog of [splat, smooth, ready, update, probe]) sim(prog, s);
    gl.useProgram(update.p);
    gl.uniform1fv(update.u('uAllow[0]'), allow);
    gl.useProgram(probe.p);
    gl.uniform4fv(probe.u('uRects[0]'), s.rects);
    frame++;

    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = 0; i < T.substeps; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, grid.accTo);
      gl.drawBuffers(tinted ? [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1] : [gl.COLOR_ATTACHMENT0, gl.NONE]);
      gl.viewport(0, 0, gw, gh);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.useProgram(splat.p);
      gl.bindVertexArray(parts[now].four);
      gl.drawArraysInstanced(gl.POINTS, 0, 4, count);
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, grid.cellsTo);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.useProgram(smooth.p);
      gl.bindVertexArray(none);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (limited) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, readyTo);
        gl.viewport(0, 0, LQ.sources, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.useProgram(ready.p);
        gl.bindVertexArray(parts[now].each);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.disable(gl.BLEND);
      }

      // Nothing is drawn by the update, but the target bound while it reads the grid may not be the grid, and Firefox says so
      // of a viewport that is not its target's size.
      gl.bindFramebuffer(gl.FRAMEBUFFER, sumTo);
      gl.viewport(0, 0, PROBES, 2);
      gl.useProgram(update.p);
      gl.uniform1ui(update.u('uSub'), i);
      gl.bindVertexArray(parts[now].each);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, parts[1 - now].buf);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      now = 1 - now;

      if (i === T.substeps - 1) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, sumTo);
        gl.viewport(0, 0, PROBES, 2);
        gl.useProgram(probe.p);
        gl.bindVertexArray(none);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.bindVertexArray(null);

    // No more than four readings are in flight, so a slow read never holds up a step.
    if (flights.filter((f) => f.sensor).length < 4) {
      const mine = epoch;
      const order = ++sent;
      const asked = s.rects.slice();
      fetchLater(sumTo, 0, 0, PROBES, 2, (raw) => {
        if (!raw || mine !== epoch || order <= seen) return;
        for (let k = 0; k < PROBES; k++) {
          sensors.set(raw.subarray(k * 4, k * 4 + 4), k * 4);
          sensors[TINT + k * 2] = raw[(PROBES + k) * 4];
          sensors[TINT + k * 2 + 1] = raw[(PROBES + k) * 4 + 1];
        }
        seenRects.set(asked);
        seen = order;
      });
      flights[flights.length - 1].sensor = true;
    }
    if (wanted && !winBusy) {
      const at = wanted;
      const [w, h] = [WIN_W, WIN_H];
      const mine = epoch;
      wanted = null;
      winBusy = true;
      fetchLater(grid.cellsTo, at.x0, at.y0, w, h, (raw) => {
        if (mine !== epoch) return;
        winBusy = false;
        if (!raw) return;
        const cells = new Float32Array(w * h);
        for (let k = 0; k < cells.length; k++) cells[k] = raw[k * 4 + 3] & 1 ? 0 : raw[k * 4];
        lastWindow = { x0: at.x0, y0: at.y0, w, h, cells, stamp: ++stamp };
      });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function draw(camX, camY) {
    if (gl.isContextLost()) return;
    poll();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const { p, u } of [points, body]) {
      gl.useProgram(p);
      gl.uniform2f(u('uCam'), camX, camY);
      gl.uniform2f(u('uRes'), canvas.width, canvas.height);
      gl.uniform1f(u('uRest'), T.rest);
      gl.uniform2i(u('uGrid'), gw, gh);
      gl.uniform1i(u('uMask'), UNIT.mask);
      gl.uniform1i(u('uCells'), UNIT.cells);
    }
    gl.useProgram(points.p);
    gl.bindVertexArray(parts[now].each);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.useProgram(body.p);
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  // The liquid drawn into two textures instead of its canvas, for the post pass to build its picture from: `color` is the liquid's flat
  // colours and `lens` what `fsLens` writes beside them (all zero where there is no liquid), each 8 bits a channel and the view's size.
  // The programs are made here, on first asking, so a page with no post pass never pays for them. A texture's rows are counted from the
  // top, as the grid's are, so nothing is turned over.
  function offscreen() {
    const lensBody = program(WHOLE, LENS_FS, 'body lens');
    const lensPoints = program(POINTS_LENS_VS, POINTS_LENS_FS, 'points lens');
    const color = texture(6, gl.RGBA8, shown.w, shown.h, gl.RGBA, gl.UNSIGNED_BYTE);
    const lens = texture(7, gl.RGBA8, shown.w, shown.h, gl.RGBA, gl.UNSIGNED_BYTE);
    const to = target(color, lens);
    return {
      color,
      lens,
      draw(camX, camY) {
        if (gl.isContextLost()) return;
        poll();
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.viewport(0, 0, shown.w, shown.h);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (const { p, u } of [lensPoints, lensBody]) {
          gl.useProgram(p);
          gl.uniform2f(u('uCam'), camX, camY);
          gl.uniform2f(u('uRes'), shown.w, shown.h);
          gl.uniform1f(u('uRest'), T.rest);
          gl.uniform2i(u('uGrid'), gw, gh);
          gl.uniform1i(u('uMask'), UNIT.mask);
          gl.uniform1i(u('uCells'), UNIT.cells);
        }
        gl.useProgram(lensPoints.p);
        gl.bindVertexArray(parts[now].each);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.useProgram(lensBody.p);
        gl.bindVertexArray(none);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
    };
  }

  return {
    sensors,
    seen: seenRects,
    reset,
    step,
    draw,
    source,
    look,
    readParticles,
    // What the page and the tools ask of either liquid (src/liquid.js says each): which this is, the context lost, losing it on
    // purpose (false where the browser has no way to), and everything sent so far done.
    backend: 'webgl2',
    lost,
    lose() {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) return false;
      ext.loseContext();
      return true;
    },
    settle,
    // What this liquid runs on and how it keeps its counts, for whoever measures it and for the panel.
    gl: { renderer, acc },
    // What the post pass on WebGL2 (src/postgl.js) is given to draw on the same context: the context itself (a context shares nothing with
    // another canvas's), the grid as a 32-bit float texture of four floats a cell (density, velocity, and the mask with the liquids in
    // reach above it), the mask as an R8UI texture, and the liquid as two textures. The textures are the ones the liquid holds now: they
    // are made again for a level of another size, so a pass asks again each frame. The liquid keeps texture units 0 to 5 for itself.
    context: gl,
    offscreen,
    get cells() {
      return grid.cells;
    },
    get maskTexture() {
      return grid.mask;
    },
    // Lets the context go, for a liquid made on a canvas that is wanted for something else (the post pass failed to start and the liquid is
    // made again on the layer under it). Its `lost` settles, and nothing is asked of it again.
    release() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    get window() {
      return lastWindow;
    },
    get size() {
      return { gw, gh };
    },
    get count() {
      return count;
    },
    get tinted() {
      return tinted;
    },
  };
}
