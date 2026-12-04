// The post pass of src/post.js on WebGL2, for a browser with no WebGPU (plans/webgl.md, part 6): the same stages, in the same order, each
// the GLSL twin of the WGSL of the same name, drawing the same picture from the same numbers. Until that plan's part 8 it is asked for only
// by `?gl` in the address, and only with the liquid of src/liquidgl.js, which it shares a context with: a WebGL context shares no texture
// with another canvas's, so the liquid is made on the page's screen canvas for it and this pass draws on that canvas's own context.
//
// `createPostGL(liquid, layers, level)` gives what `createPost` gives, `{ draw, reset, useLevel, gpu }`, takes the same argument to `draw`
// and sets the same `globalThis.sluicePost` hook (`pin`, `tier`, `mix`, `ceiling`, `rows`, `wetness`, `seeing`, `forgot`), so the tools that
// hold the picture hold this one unchanged. It throws where it cannot start, and the page then makes its liquid again on the layer under
// it and stacks the layers (src/main.js); it never gives null, since a liquid made on the screen canvas has no layer to stack.
//
// What is not a shader is src/postlook.js's, said once for both passes: the numbers of `P`, the uniform of them (`LOOK`) and the bytes of
// it, the Frame, the lights and the Sky as a frame fills them, the sizes of the textures, the tier and how far each part of the look has
// come, which lights cast, when the mist and the memory of wetness start again, the last pass's constants and `seeThrough`. WebGPU lays
// those arrays out as WGSL lays out a struct, which is std140's layout where the two agree (a colour of three floats on a boundary of
// four), so the same bytes go to a uniform block each. What is said here is the stages: the shaders, and how they are bound and drawn.
//
// How each thing of src/post.js stands in:
//
//   rgba16float targets, r16float   RGBA16F and R16F, drawn to through EXT_color_buffer_float (which the liquid needed already) and
//                                   filtered and blended with no extension more
//   var<storage> grid               the liquid's `cells`, a 32-bit float texture, read with `texelFetch`
//   texture_2d<u32> mask, seeTex    R8UI textures and `usampler2D`, read with `texelFetch`
//   the uniform structs             std140 uniform blocks (`FrameU`, `LightsU`, `SkyU`, `LookU`), each size held to what src/postlook.js says
//   override constants of FINAL     `const` text in the source, the program made again when one changes (that is why they are constants:
//                                   a uniform gave a step of colour off in one pixel in a few hundred thousand), and the blur's SPREAD
//   copyExternalImageToTexture      `texSubImage2D` of the canvas, premultiplied
//   @builtin(position)              `gl_FragCoord`
//   a sampler                       a sampler object bound on the texture's unit, so one texture is read by `soft` here and `hard` there
//   createRenderPipelineAsync       programs compiled and linked at start-up; KHR_parallel_shader_compile is not asked for
//   the GPU's own clock             none: `gpu()` says so
//
// **Rows are counted from the top in every texture,** as the liquid's grid is. A pass into a texture reads `gl_FragCoord` as it is and a
// texture's row 0 is the picture's top, the layers are uploaded as they are (no flip), and a texture is sampled at `gl_FragCoord` over the
// target's size; only the last pass, which draws to the canvas (whose rows GL counts from the bottom), turns the position over, both for the
// uv it reads the scene by and for the position its grain is made from.
//
// The liquid's own textures sit on texture units 0 to 5 and are bound at creation and never again, so this pass uses units 6 to 15 only (the
// scene reads ten textures, which is as many as that leaves, and as many as WebGL2 promises) and binds each texture, with its sampler, before
// each pass. It leaves no state on that the liquid does not set again for itself: blending is off after the one pass that has it, and nothing
// of the UNPACK state stays changed.
import { MAX_LIGHTS } from './lights.js';
import { ICE, CELL, LIQUIDS } from './level.js';
import { T } from './tuning.js';
import { MAX_SKY } from './places.js';
import { LQ } from './liquid.js';
import { P, LOOK, FINAL_KNOBS, finalConstants, sizesOf, ceilingOf, wetTotals, createLookState, seeThrough, FRAME_BYTES, SKY_BYTES, LIGHTS_BYTES, LOOK_BYTES } from './postlook.js';

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
// A member of the `Look` block, as `LOOK` in src/postlook.js lists it: its type (a number, a colour or a count) and its name.
const member = (l) => (l.type === 'v3' ? `vec3 ${l.name};` : l.type === 'u' ? `uint ${l.name};` : `float ${l.name};`);

// What every program has in front of it: the version, the constants the shaders share, and the four uniform blocks, which are the
// WGSL's `Frame`, `Light` (twelve floats a light, `air` the ninth), `Sky` and `Look`. A block a program does not read is not made by the compiler.
const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
const float CELLF = ${f(CELL)};
const uint ICEU = ${ICE}u;
const int ANGLES = ${P.shadowAngles};
// \`origin\` and \`lightRes\` are where the light texture lies in the level and how much of it it covers. \`casters\` is how many of the first
// lights have a row of the shadow texture, and the weights after it are the parts of the look, as in P.tiers. \`dt\` is how far the picture's
// clock has gone since the last frame, \`shift\` how many light texels the light texture's corner has moved since the mist was last made, and
// the two \`keep\` flags whether the mist and the memory of wetness carry on from last frame or start again from nothing. \`day\` is how much of
// the view is in daylight. \`yellow\` and \`green\` are the shares of the liquid the player's head is in that are each of them.
layout(std140) uniform FrameU {
  vec2 cam; vec2 res; vec2 origin; vec2 lightRes;
  float time; float shake; float wet; uint lightCount;
  uint casters; float soft; float shaft; float bend;
  float disperse; float fringe; float bloom; float glint;
  float reflect; float mist; float damp; float dt;
  vec2 shift; float keepMist; float keepWet;
  float parity; float day;
  float yellow; float green;
} frame;
struct Light { vec2 pos; float radius; float strength; vec3 color; float shadow; float air; };
layout(std140) uniform LightsU { Light lights[${MAX_LIGHTS}]; };
layout(std140) uniform SkyU { vec4 skyBox[${MAX_SKY}]; vec4 skyLight[${MAX_SKY / 4}]; uint skyCount; float skyDusk; };
layout(std140) uniform LookU {
${LOOK.map((l) => `  ${member(l)}`).join('\n')}
} look;
in vec2 vUv;
`;

const VERTEX = /* glsl */ `#version 300 es
layout(location = 0) in vec2 aCorner;
out vec2 vUv;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
  vUv = aCorner * 0.5 + 0.5;
}
`;

// What the level does to light at a place: 0 lets it by, 1 dims it (a grate), 2 stops it, and 3 dims it as ice does.
const STOPS = /* glsl */ `
uniform usampler2D mask;
uniform usampler2D seeTex;
uint stops(vec2 wp) {
  ivec2 c = clamp(ivec2(floor(wp / CELLF)), ivec2(0), textureSize(mask, 0) - ivec2(1));
  uint m = texelFetch(mask, c, 0).r;
  if ((m & 3u) == 0u) { return 0u; }
  if ((m & ICEU) != 0u) { return 3u; }
  uint see = texelFetch(seeTex, c, 0).r;
  if (see == 0u) { return 2u; }
  return see - 1u;
}
`;

// How far each casting light reaches in each direction before the level stops it, and how far before it first passes through a grate.
const SHADOW = /* glsl */ `${HEAD}${STOPS}
out vec4 fragColor;
void main() {
  uint slot = uint(gl_FragCoord.y);
  if (slot >= frame.casters) { fragColor = vec4(10000.0, 10000.0, 0.0, 1.0); return; }
  Light l = lights[slot];
  float a = gl_FragCoord.x / ${f(P.shadowAngles)} * 6.2831853;
  vec2 dir = vec2(cos(a), sin(a));
  // Nothing is looked for past where the light ends, which for the flame is well short of the lamps.
  float reachEnd = min(l.radius * look.reach, look.shadowReach);
  float grate = 10000.0;
  // Until the light has been in the open it is inside whatever holds it, and is let out.
  bool loose = false;
  for (uint k = 0u; k < look.steps; k++) {
    float r = (float(k) + 0.5) * look.march;
    if (r > reachEnd) { break; }
    uint s = stops(l.pos + dir * r);
    if (!loose) {
      if (s != 2u) { loose = true; } else if (r > look.escape) { fragColor = vec4(look.escape, grate, 0.0, 1.0); return; }
    }
    if (loose) {
      if (s == 2u) { fragColor = vec4(r - look.halfMarch, grate, 0.0, 1.0); return; }
      if (s == 1u && grate > 9999.0) { grate = r - look.halfMarch; }
      // Ice is kept where a grate is, as a distance below nought, so the light knows which it passed.
      if (s == 3u && grate > 9999.0) { grate = -(r - look.halfMarch); }
    }
  }
  fragColor = vec4(10000.0, grate, 0.0, 1.0);
}
`;

// Beside each direction's reach, the nearest place a light is stopped in the directions around it, a little further for the ones further round.
const EDGE = /* glsl */ `${HEAD}
uniform sampler2D raw;
out vec4 fragColor;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 own = texelFetch(raw, c, 0);
  float low = own.r;
  for (int j = 1; j <= int(look.shaftWidth); j++) {
    float taper = look.shaftTaper * float(j * j) / look.shaftWidth2;
    float a = texelFetch(raw, ivec2((c.x + j) % ANGLES, c.y), 0).r;
    float b = texelFetch(raw, ivec2((c.x - j + ANGLES) % ANGLES, c.y), 0).r;
    low = min(low, min(a, b) + taper);
  }
  fragColor = vec4(own.r, own.g, low, 1.0);
}
`;

// The light falling on every part of the view, and beside it what the casting lights put in the air.
const LIGHT = /* glsl */ `${HEAD}${STOPS}
uniform sampler2D shadowTex;
layout(location = 0) out vec4 outLight;
layout(location = 1) out vec4 outShaft;
// The daylight at a place, from 0 (the cave) to 1, as \`daylightAt\` in places.js has it.
float daylight(vec2 wp) {
  float day = 0.0;
  for (uint i = 0u; i < skyCount; i++) {
    vec4 b = skyBox[i];
    vec2 away = max(max(b.xy - wp, vec2(0.0)), wp - (b.xy + b.zw));
    float k = min(1.0, length(away) / skyDusk);
    day = max(day, skyLight[i / 4u][i % 4u] * (1.0 - k * k * (3.0 - 2.0 * k)));
  }
  return day;
}
// How much of a light arrives this far away, going by its reach in one direction, and beside it how much of that is a shaft.
vec2 reached(uint slot, int column, float d, float end) {
  vec3 h = texelFetch(shadowTex, ivec2(((column % ANGLES) + ANGLES) % ANGLES, int(slot)), 0).rgb;
  float dim = h.y < 0.0 ? look.iceLight : look.grate;
  float vis = (1.0 - smoothstep(h.x, h.x + end, d)) * mix(1.0, dim, smoothstep(abs(h.y), abs(h.y) + look.edge, d));
  float past = smoothstep(h.z, h.z + look.shaftStart, d) * smoothstep(look.shaftGap0, look.shaftGap1, h.x - h.z);
  return vec2(vis, vis * past);
}
// How much of a casting light arrives, and how much of it is a shaft: found for the directions either side and then blended, never the
// other way about. With soft the blend is over four directions and not two.
vec2 seen(uint slot, vec2 v, float d, float end) {
  float x = fract(atan(v.y, v.x) / 6.2831853 + 1.0) * ${f(P.shadowAngles)} - 0.5;
  int i = int(floor(x));
  float t = x - floor(x);
  vec2 b = reached(slot, i, d, end);
  vec2 c = reached(slot, i + 1, d, end);
  vec2 vis = mix(b, c, t);
  if (frame.soft > 0.0) {
    vec2 a = reached(slot, i - 1, d, end);
    vec2 e = reached(slot, i + 2, d, end);
    float t2 = t * t;
    float t3 = t2 * t;
    vec2 wide = (a * (1.0 - 3.0 * t + 3.0 * t2 - t3) + b * (4.0 - 6.0 * t2 + 3.0 * t3) + c * (1.0 + 3.0 * t + 3.0 * t2 - 3.0 * t3) + e * t3) / 6.0;
    vis = mix(vis, wide, frame.soft);
  }
  return vis;
}
void main() {
  vec2 wp = frame.origin + gl_FragCoord.xy * ${f(P.lightScale)};
  // In day the sum starts from the sun's ambient, and a lamp, its shaft with it, is a lantern.
  float day = daylight(wp);
  vec3 sum = mix(mix(look.ambient, look.ambientWet, frame.wet), mix(look.dayAmbient, look.dayAmbientWet, frame.wet), day);
  float lamp = mix(1.0, look.dayLights, day);
  float depth = mix(look.shadowDepth, look.dayShadowDepth, day);
  float room = mix(look.headroom, look.dayHeadroom, day);
  vec3 shaft = vec3(0.0);
  // Inside what blocks it, light fades over a depth; in the air it simply ends. There is no air to put a shaft in inside a wall.
  bool solid = frame.casters > 0u && stops(wp) == 2u;
  float end = solid ? look.sink : look.edge;
  for (uint i = 0u; i < frame.lightCount; i++) {
    Light l = lights[i];
    vec2 v = wp - l.pos;
    float d = length(v) / (l.radius * look.reach);
    if (d >= 1.0) { continue; }
    float wide = 1.0 - d * d;
    float core = max(0.0, 1.0 - d / look.coreSize);
    vec3 lit = l.color * l.strength * lamp;
    if (i < frame.casters) {
      vec2 vis = seen(i, v, length(v), end);
      vec3 full = lit;
      lit *= 1.0 - l.shadow * depth * (1.0 - vis.x);
      if (frame.shaft > 0.0 && !solid) {
        // Dust: brighter and dimmer by direction, each light to its own pattern, drifting slowly.
        float a = atan(v.y, v.x);
        float drift = frame.time * look.streakRate + float(i) * 2.4;
        float dust = 1.0 + look.streak * sin(a * 9.0 + drift + 1.7 * sin(a * 4.0 - drift * 0.6)) * sin(a * 23.0 - drift * 1.3);
        shaft += full * (look.shaftAir * vis.x + vis.y) * wide * wide * dust * l.shadow * frame.shaft;
      }
    }
    // What a light says it puts in the air about it (the jet's flame does), as much of it as arrives here past its own shadow.
    if (l.air > 0.0 && frame.shaft > 0.0 && !solid) { shaft += lit * l.air * wide * wide * frame.shaft; }
    sum += lit * (look.lightGain * wide * wide + look.coreGain * core * core);
  }
  sum = min(sum, vec3(1.0)) + room * (1.0 - exp(-max(sum - 1.0, vec3(0.0)) / room));
  // The daylight goes beside the light, for the scene to read in the same smooth read.
  outLight = vec4(sum, day);
  outShaft = vec4(shaft, 1.0);
}
`;

// The memory of wetness, a texel a cell of the liquid's grid, so it belongs to the level and not the screen.
const WET = /* glsl */ `${HEAD}
uniform sampler2D cells;
uniform sampler2D prev;
out vec4 fragColor;
vec4 cellAt(ivec2 c) {
  // The memory is a texel a cell of the grid, so its own size is the grid's.
  return texelFetch(cells, clamp(c, ivec2(0), textureSize(prev, 0) - ivec2(1)), 0);
}
float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
// Smooth noise in patches, fixed to the level, so that some places stay wet longer than others.
float blotch(vec2 c) {
  vec2 p = c / look.dryBlotchSize;
  vec2 i = floor(p);
  vec2 t = p - i;
  vec2 s = t * t * (3.0 - 2.0 * t);
  float a = mix(hash(i), hash(i + vec2(1.0, 0.0)), s.x);
  float b = mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), s.x);
  return mix(a, b, s.y) * 2.0 - 1.0;
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 here = cellAt(c);
  float now = smoothstep(look.wetFrom, look.wetFull, here.x / ${f(T.rest)});
  // A solid cell holds no water, but the grid's blur reaches one cell into it; the one under that soaks up what is above it.
  if ((uint(here.w) & 3u) != 0u) {
    vec2 up = vec2(cellAt(c - ivec2(0, 1)).x, cellAt(c - ivec2(0, 2)).x) / ${f(T.rest)};
    vec2 soaked = smoothstep(vec2(look.wetFrom), vec2(look.wetFull), up) * vec2(look.wetSoak, look.wetSoak2);
    now = max(now, max(soaked.x, soaked.y));
  }
  if (frame.keepWet < 0.5) { fragColor = vec4(now, 0.0, 0.0, 1.0); return; }
  float was = texelFetch(prev, c, 0).r;
  // Half way between this cell and the one beside it is the mean of the two, in one read.
  float side = frame.parity > 0.5 ? 0.5 : -0.5;
  float pair = textureLod(prev, (vec2(c) + vec2(0.5 + side, 0.5)) / vec2(textureSize(prev, 0)), 0.0).r;
  float edge = max(0.0, was - pair) * 2.0;
  float rate = (1.0 + look.dryBlotch * blotch(vec2(c))) / look.dryTime + look.dryEdge * edge;
  fragColor = vec4(max(now, was - frame.dt * rate), 0.0, 0.0, 1.0);
}
`;

// Mist, a texel for each of the light texture's and pinned to the level in the same way.
const MIST = /* glsl */ `${HEAD}
uniform sampler2D lensTex;
uniform sampler2D prev;
out vec4 fragColor;
void main() {
  vec2 size = vec2(textureSize(prev, 0));
  vec2 wp = frame.origin + gl_FragCoord.xy * ${f(P.lightScale)};
  ivec2 top = ivec2(frame.res) - ivec2(1);
  vec2 lo = vec2(10000.0);
  vec2 hi = vec2(-10000.0);
  bool water = false;
  bool open = false;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0) * look.mistTap;
    vec4 l = texelFetch(lensTex, clamp(ivec2(floor(wp + o - frame.cam)), ivec2(0), top), 0);
    if (l.a < 0.1) { open = true; continue; }
    // Spray and the surface line are where the water meets the air. A droplet carries no velocity in the lens, so it says only that.
    if (l.a < 0.4) { open = true; continue; }
    if (l.a > 0.9) { open = true; }
    vec2 v = (l.rg - 0.5) * 800.0;
    lo = min(lo, v);
    hi = max(hi, v);
    water = true;
  }
  float source = 0.0;
  if (water && open) { source = smoothstep(look.mistShear0, look.mistShear1, length(hi - lo)); }
  float was = 0.0;
  if (frame.keepMist > 0.5) {
    // What is here now was a little below last frame, and to one side by a drift that varies with height and time.
    vec2 drift = vec2(sin(wp.y * 0.07 + frame.time * 0.8) * look.mistDrift, look.mistRise) * frame.dt / ${f(P.lightScale)};
    vec2 q = gl_FragCoord.xy + frame.shift + drift;
    if (all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, size))) { was = textureLod(prev, q / size, 0.0).r; }
  }
  float m = min(look.mistCap, was * exp(-frame.dt / look.mistLife) + source * look.mistRate * frame.dt);
  fragColor = vec4(m, 0.0, 0.0, 1.0);
}
`;

// Which liquid a cell of the grid holds, from the two bits the liquid's smoothing wrote above its mask byte.
const LIQUID_IN = /* glsl */ `
uint liquidIn(vec4 here) {
  uint reach = (uint(here.w) >> ${LQ.reachShift}u) & 3u;
  return (reach & 1u) != 0u ? (reach == 3u ? ${LIQUIDS.green}u : ${LIQUIDS.yellow}u) : ${LIQUIDS.water}u;
}
`;

// The picture at the game's own size, lit. Everything is read at whole pixels, so nothing drawn is blurred.
const SCENE = /* glsl */ `${HEAD}
uniform sampler2D backTex;
uniform sampler2D waterTex;
uniform sampler2D lensTex;
uniform sampler2D frontTex;
uniform sampler2D lightTex;
uniform sampler2D shaftTex;
uniform sampler2D wetTex;
uniform sampler2D mistTex;
uniform usampler2D mask;
uniform sampler2D cells;
out vec4 fragColor;
${LIQUID_IN}
// The liquid at this place, from the liquid's own grid, which is a cell of ${f(CELL)} pixels: the one the body of the liquid is drawn as there.
uint liquidAt(vec2 wp) {
  ivec2 c = clamp(ivec2(floor(wp / CELLF)), ivec2(0), textureSize(mask, 0) - ivec2(1));
  return liquidIn(texelFetch(cells, c, 0));
}

// The lights as the water throws them back at a place: \`mirror\` as a still surface does, and \`rough\` as broken water does.
struct Glint { vec3 mirror; vec3 rough; };
Glint glints(vec2 wp) {
  Glint g = Glint(vec3(0.0), vec3(0.0));
  for (uint i = 0u; i < frame.lightCount; i++) {
    Light l = lights[i];
    vec2 v = wp - l.pos;
    float r = l.radius * look.glintReach;
    float d2 = dot(v, v);
    if (d2 >= r * r) { continue; }
    float fall = 1.0 - d2 / (r * r);
    vec3 c = l.color * l.strength * smoothstep(look.glintFrom0, look.glintFrom1, l.strength) * fall * fall;
    float w = look.glintWidth + look.glintSpread * abs(v.y);
    g.mirror += c * exp(-v.x * v.x / (w * w)) * smoothstep(-6.0, 4.0, v.y);
    g.rough += c;
  }
  return g;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Two bent wave trains crossed: where their product passes through nothing there is a thin bright line.
float caustic(vec2 wp, float t) {
  vec2 p = wp * look.causticSize;
  float a = sin(p.x + 1.9 * sin(p.y * 0.61 + t * 1.1) + t * 0.7);
  float b = sin(p.y * 1.13 + 1.9 * sin(p.x * 0.53 - t * 0.9) - t * 0.5);
  return step(abs(a * b), 0.11);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 top = ivec2(frame.res) - ivec2(1);
  vec2 wp = floor(gl_FragCoord.xy) + frame.cam;
  // The light is pinned to the level, so where this pixel falls in it moves with the camera.
  vec2 luv = (wp + 0.5 - frame.origin) / frame.lightRes;
  vec4 lit4 = textureLod(lightTex, luv, 0.0);
  vec3 light = lit4.rgb;
  // How much this place is in daylight, as the light pass found it, and the numbers it blends.
  float day = lit4.a;
  vec4 lens = texelFetch(lensTex, p, 0);
  vec3 ambient = mix(mix(look.ambient, look.ambientWet, frame.wet), mix(look.dayAmbient, look.dayAmbientWet, frame.wet), day);
  float darken = mix(look.darken, look.dayDarken, day);
  float darkenBack = mix(look.darkenBack, look.dayDarkenBack, day);
  // How much more than this place's own ambient it is lit: what a glint or a sheen needs.
  vec3 over = max(light - ambient, vec3(0.0));
  float shown = smoothstep(look.glintShade0, look.glintShade1, max(over.r, max(over.g, over.b)));
  // The memory of wetness, sampled smoothly: it shades whole pixels as light does.
  float damp = 0.0;
  if (frame.damp > 0.0) {
    damp = textureLod(wetTex, (wp + 0.5) / CELLF / vec2(textureSize(mask, 0)), 0.0).r * frame.damp;
  }
  vec3 under;
  if (lens.a < 0.1) {
    under = texelFetch(backTex, p, 0).rgb * light * (1.0 - darkenBack * damp);
  } else {
    vec2 vel = (lens.rg - 0.5) * 800.0;
    float depth = lens.b;
    float t = frame.time * look.shimmerRate;
    // The shimmer is tied to the level, not the screen, so it does not slide as the camera moves.
    vec2 wave = vec2(
      sin(wp.y * 0.21 + t * 2.3) + 0.6 * sin(wp.y * 0.083 - t * 1.3 + wp.x * 0.05),
      0.7 * sin(wp.x * 0.17 + t * 1.9)
    );
    vec2 bend = (wave * look.shimmer + vel * look.drag) * frame.bend;
    ivec2 q = clamp(p + ivec2(roundEven(bend)), ivec2(0), top);
    vec3 wall = texelFetch(backTex, q, 0).rgb;
    if (frame.disperse > 0.0) {
      ivec2 qr = clamp(p + ivec2(roundEven(bend * mix(1.0, look.disperse, frame.disperse))), ivec2(0), top);
      wall.r = texelFetch(backTex, qr, 0).r;
    }
    // What the liquid here lets through of the wall, how it glows and the lines of light on the wall: water's, unless the cell is yellow or green.
    uint liquid = liquidAt(wp);
    vec3 shallow = look.shallow;
    vec3 deep = look.deep;
    vec3 glow = look.waterGlow;
    vec3 lines3 = look.caustic;
    vec3 dayShallow = look.dayShallow;
    vec3 dayDeep = look.dayDeep;
    vec3 dayGlow = look.dayWaterGlow;
    if (liquid == 1u) {
      shallow = look.yellowShallow; deep = look.yellowDeep; glow = look.yellowWaterGlow; lines3 = look.yellowCaustic;
      dayShallow = look.dayYellowShallow; dayDeep = look.dayYellowDeep; dayGlow = look.dayYellowWaterGlow;
    } else if (liquid == 2u) {
      shallow = look.greenShallow; deep = look.greenDeep; glow = look.greenWaterGlow; lines3 = look.greenCaustic;
      dayShallow = look.dayGreenShallow; dayDeep = look.dayGreenDeep; dayGlow = look.dayGreenWaterGlow;
    }
    wall *= mix(mix(shallow, dayShallow, day), mix(deep, dayDeep, day), depth);
    vec3 lit = light + mix(glow, dayGlow, day);
    float still = 1.0 - smoothstep(look.causticFrom, look.causticStill, length(vel));
    float lines = caustic(wp + bend, frame.time * look.causticRate) * (1.0 - 0.75 * depth) * still * frame.bend;
    wall = (wall + lines3 * lines) * lit;

    float cover = mix(mix(look.bodyTop, look.dayBodyTop, day), mix(look.bodyDeep, look.dayBodyDeep, day), depth);
    float shine = 1.0;
    float crestShine = mix(look.crestShine, look.dayCrestShine, day);
    if (lens.a < 0.4) { cover = look.spray; shine = crestShine; }
    else if (lens.a > 0.9) { cover = look.crest; shine = crestShine; }
    else if (lens.a > 0.6) { cover = mix(look.foam, look.dayFoam, day); shine = mix(look.foamShine, look.dayFoamShine, day); }
    vec3 waterCol = texelFetch(waterTex, p, 0).rgb * lit * shine;
    under = mix(wall, waterCol, cover);

    // The lights thrown back. The surface line, the pale band under it and loose droplets take them; under a light the body takes a broken
    // reflection a little way down, at tiers that have it. Water is a mirror while it is still and rough once it is broken or fast.
    if (frame.glint > 0.0 && shown > 0.0) {
      float t2 = frame.time;
      float rough = smoothstep(look.glintBroken0, look.glintBroken1, length(vel));
      // How much of a mirror's glint and of a rough one this pixel takes.
      float mirror = 0.0;
      float scatter = 0.0;
      if (lens.a > 0.9) { mirror = 1.0 - rough; scatter = rough; }
      else if (lens.a > 0.6) { mirror = look.glintFoam * (1.0 - rough); scatter = look.glintFoam * rough; }
      else if (lens.a < 0.4) { scatter = look.glintSpray; }
      else { mirror = look.glintColumn * (1.0 - smoothstep(0.0, look.glintDeep, depth)) * (1.0 - rough) * frame.reflect; }
      if (mirror + scatter > 0.0) {
        Glint g = glints(wp);
        // The line glitters in dashes that run along it; the reflection under it is shorter dashes, each row to its own phase.
        float run;
        if (lens.a > 0.6) {
          run = 0.45 + 0.55 * smoothstep(0.1, 0.8, sin(wp.x * 0.5 - t2 * 2.4 + 1.7 * sin(wp.x * 0.13 + t2 * 0.8)));
        } else {
          run = smoothstep(0.35, 0.85, sin(wp.x * 0.45 + wp.y * 2.3 + t2 * 1.6 + 1.5 * sin(wp.y * 0.7 - t2 * 1.1)));
        }
        // Broken water flashes, a few pixels at a time, each for a moment.
        float flash = step(look.twinkleOver, hash(wp + floor(t2 * look.twinkleRate) * vec2(17.3, 5.1)));
        vec3 glit = (g.mirror * run * mirror + g.rough * flash * scatter * look.glintRough) * shown * mix(look.glint, look.dayGlint, day) * frame.glint;
        // A glint is the light's colour, so the water's own colour gives way to it a little.
        float strong = min(1.0, max(glit.r, max(glit.g, glit.b)));
        under = under * (1.0 - look.glintTint * strong) + glit;
      }
    }
  }
  vec4 front = texelFetch(frontTex, p, 0);
  vec3 litFront = front.rgb * light;
  // What the level is under what is drawn in front: one read, and only where something is.
  ivec2 cell = ivec2(floor(wp / CELLF));
  uint mk = 0u;
  if (front.a > 0.0) { mk = texelFetch(mask, clamp(cell, ivec2(0), textureSize(mask, 0) - ivec2(1)), 0).r; }
  // Ice is lit as ice, at every tier: never darker than its own light, and never wet rock.
  float glowOn = 1.0;
  if ((mk & ICEU) != 0u) {
    litFront = front.rgb * clamp(light, mix(look.iceLit, look.dayIceLit, day), mix(look.iceMost, look.dayIceMost, day));
    glowOn = mix(1.0, look.iceGlow, front.a);
  }
  // Wet solids: darker, and glossy where the light is on them.
  else if (damp > 0.01 && front.a > 0.0) {
    if ((mk & 3u) != 0u) {
      bool face = (texelFetch(mask, clamp(cell - ivec2(0, 1), ivec2(0), textureSize(mask, 0) - ivec2(1)), 0).r & 3u) == 0u;
      vec3 gloss = over * look.sheen;
      if (face && frame.glint > 0.0) { gloss += glints(wp).mirror * shown * mix(look.sheenGlint, look.daySheenGlint, day); }
      if (!face) { gloss *= look.sheenSide; }
      litFront = litFront * (1.0 - darken * damp) + gloss * damp * front.a;
    }
  }
  vec3 air = over * mix(look.haze, look.dayHaze, day);
  if (frame.shaft > 0.0) { air += textureLod(shaftTex, luv, 0.0).rgb * look.shaft; }
  vec3 col = litFront + under * (1.0 - front.a) + air;
  // Mist veils what is behind it with its own pale colour, lit as the air is, less over what is drawn in front and over the water it rises from.
  if (frame.mist > 0.0) {
    float mv = min(1.0, textureLod(mistTex, luv, 0.0).r);
    float veil = mv * mix(look.mist, look.dayMist, day) * frame.mist * (1.0 - look.mistBehind * front.a) * (lens.a >= 0.1 ? look.mistOnWater : 1.0);
    col = col * (1.0 - 0.5 * veil) + look.mistTint * (light + mix(look.mistGlow, look.dayMistGlow, day)) * veil;
  }
  // The alpha says how much of the glow the last pass lays here: all of it but on ice.
  fragColor = vec4(col, glowOn);
}
`;

// What is bright enough to bleed, at half size. Under water everything is let through a little, so that the glow carries a blur of the whole
// picture for the final pass to mix in.
const BRIGHT = /* glsl */ `${HEAD}
uniform sampler2D src;
out vec4 fragColor;
void main() {
  vec2 d = 1.0 / vec2(textureSize(src, 0));
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    c += textureLod(src, vUv + d * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0), 0.0).rgb;
  }
  c *= 0.25;
  float peak = max(c.r, max(c.g, c.b));
  float keep = max(smoothstep(look.threshold, look.thresholdTop, peak), frame.wet * look.softenFeed);
  fragColor = vec4(c * keep, 1.0);
}
`;

// Four smooth taps around the pixel. Going down a size they are a texel out and average sixteen texels; coming back up they are half a texel
// out, are added to what is there, and count for `bloomSpread` of it.
const blur = (up) => /* glsl */ `${HEAD}
const float SPREAD = ${up ? '0.5' : '1.0'};
uniform sampler2D src;
out vec4 fragColor;
void main() {
  vec2 d = SPREAD / vec2(textureSize(src, 0));
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    c += textureLod(src, vUv + d * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0), 0.0).rgb;
  }
  fragColor = vec4(c * 0.25${up ? ' * look.bloomSpread' : ''}, 1.0);
}
`;

// The picture as it goes to the screen. The scene is read unfiltered, so a jolt or a wobble moves whole pixels and blurs none; only the glow
// and the vignette are smooth. Its numbers of P are this program's own constants, `FINAL_KNOBS` in src/postlook.js, which says why, and beside
// them how much of the screen's motion the player allows. It draws to the canvas, whose rows GL counts from the bottom: the position is turned
// over here and nowhere else.
const FINAL = (constants) => /* glsl */ `${HEAD}
${Object.entries(constants)
  .map(([k, v]) => `const float ${k} = ${f(v)};`)
  .join('\n')}
uniform sampler2D sceneTex;
uniform sampler2D glowTex;
uniform sampler2D hudTex;
uniform vec2 uScreen;
out vec4 fragColor;
void main() {
  vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);
  vec2 posTop = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y);
  vec2 centre = uvTop - 0.5;
  vec2 px = uvTop * frame.res;
  // Under water the picture wobbles and its colour splits, as much as the screen's motion allows; the tint below is how the player knows they
  // are under, and is the same at every motion.
  px += frame.wet * motion * wobble * vec2(sin(px.y * 0.09 + frame.time * 2.1), cos(px.x * 0.07 + frame.time * 1.7));
  // The jolt changes direction every frame, which is what makes it a shake and not a slide.
  px += frame.shake * jolt * vec2(sin(frame.time * 113.0), cos(frame.time * 157.0));
  vec2 uv = px / frame.res;

  vec4 scene = textureLod(sceneTex, uv, 0.0);
  vec3 col = scene.rgb;
  float part = (frame.shake * fringe + frame.wet * motion * fringeWet) * frame.fringe;
  if (part > 0.01) {
    // Red and blue part ways from the middle outwards, as they do at the edge of a cheap lens.
    vec2 off = centre * 2.0 * part / frame.res;
    col.r = textureLod(sceneTex, uv + off, 0.0).r;
    col.b = textureLod(sceneTex, uv - off, 0.0).b;
  }
  col /= mix(1.0, max(1.0, max(col.r, max(col.g, col.b))), hold);
  if (frame.bloom > 0.0) {
    vec3 glow = textureLod(glowTex, uv, 0.0).rgb;
    col = col * (1.0 - soften * frame.wet * frame.bloom) + glow * bloom * frame.bloom * scene.a;
  }
  // Under the liquid the player's head is in: water's cool, or, where some of it is yellow or green, the three blended by their shares.
  if (frame.yellow + frame.green > 0.0) {
    vec3 cool = vec3(coolR, coolG, coolB) * (1.0 - frame.yellow - frame.green) + vec3(coolYellowR, coolYellowG, coolYellowB) * frame.yellow + vec3(coolGreenR, coolGreenG, coolGreenB) * frame.green;
    col *= mix(vec3(1.0), cool, frame.wet);
  } else {
    col *= mix(vec3(1.0), vec3(coolR, coolG, coolB), frame.wet);
  }

  float edge = smoothstep(0.35, 1.0, length(centre * vec2(1.0, 0.8)) * 1.6);
  // In day the corners darken less, by the share of the view in it.
  col *= 1.0 - (mix(vignette, dayVignette, frame.day) + vignetteWet * frame.wet) * edge;
  // A grain of noise under one step of the screen's colour, to break the bands a slow gradient of light would otherwise show in the dark.
  float n = fract(sin(dot(posTop, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;

  // The readouts go on last and are touched by nothing above.
  vec4 hud = textureLod(hudTex, uvTop, 0.0);
  fragColor = vec4(hud.rgb + col * (1.0 - hud.a), 1.0);
}
`;

// The half-precision float of a number that was one, as the memory of wetness is copied back from a texture of them (src/postlook.js reads sixteen bits).
function halfBits(v) {
  if (!(v > 0)) return 0;
  const e = Math.floor(Math.log2(v));
  if (e < -14) return Math.round(v * 16777216);
  if (e > 15) return 0x7bff;
  return ((e + 15) << 10) | Math.round((v / 2 ** e - 1) * 1024);
}

// `level` is the level being played, its tiles and its size; `useLevel(level)` on what this gives back is handed another level's when one is
// chosen, after the liquid has been reset for it, as `createPost`'s is.
export async function createPostGL(liquid, layers, level) {
  let size = level?.size;
  if (!Number.isInteger(size?.gw) || !Number.isInteger(size?.gh)) throw new Error('The post pass is made for a level and its size, and was given none.');
  if (!liquid?.context || !liquid.offscreen || !liquid.cells || !liquid.maskTexture) throw new Error('The post pass on WebGL2 draws on the context of the WebGL2 liquid, and was given a liquid that has none.');
  const gl = liquid.context;
  if (gl.isContextLost()) throw new Error('The WebGL2 context is lost.');
  const canvas = gl.canvas;
  if (canvas !== layers.screen) throw new Error('The WebGL2 liquid was not made on the screen canvas, which the post pass draws on.');
  const W = layers.back.width;
  const H = layers.back.height;
  const sizes = sizesOf(W, H);
  const { w: LW, h: LH } = sizes.light;
  // The memory of wetness needs the liquid's grid, which this liquid hands out as a texture.
  const memory = true;
  // Anything wrong in what follows is caught here, so the game falls back to stacked layers rather than showing a broken picture over them.
  while (gl.getError() !== gl.NO_ERROR);

  // --- Programs. ---
  const shader = (type, code, label) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`post ${label}: ${gl.getShaderInfoLog(s)}`);
    return s;
  };
  const vertex = shader(gl.VERTEX_SHADER, VERTEX, 'vertex');
  const BLOCKS = { FrameU: [0, FRAME_BYTES], LightsU: [1, LIGHTS_BYTES], SkyU: [2, SKY_BYTES], LookU: [3, LOOK_BYTES] };
  const FIRST_UNIT = 6;
  // A program of one whole-target triangle, with the samplers it reads on units from the sixth on, in the order they are listed.
  const program = (code, label, samplers = [], extra = []) => {
    const p = gl.createProgram();
    gl.attachShader(p, vertex);
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, code, label));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`post ${label}: ${gl.getProgramInfoLog(p)}`);
    gl.useProgram(p);
    samplers.forEach((name, i) => gl.uniform1i(gl.getUniformLocation(p, name), FIRST_UNIT + i));
    for (const [name, [binding, bytes]] of Object.entries(BLOCKS)) {
      const at = gl.getUniformBlockIndex(p, name);
      if (at === gl.INVALID_INDEX) continue;
      const made = gl.getActiveUniformBlockParameter(p, at, gl.UNIFORM_BLOCK_DATA_SIZE);
      // A block's size is the end of its last member, which WGSL rounds up to a whole sixteen bytes and a driver may not: the bytes written must
      // be the layout's, to within that rounding.
      if (made > bytes || made <= bytes - 16) throw new Error(`post ${label}: this WebGL2 lays ${name} out in ${made} bytes, where ${bytes} are written`);
      gl.uniformBlockBinding(p, at, binding);
    }
    return { p, label, u: Object.fromEntries(extra.map((n) => [n, gl.getUniformLocation(p, n)])) };
  };
  const shadow = program(SHADOW, 'shadow', ['mask', 'seeTex']);
  const edge = program(EDGE, 'edge', ['raw']);
  const light = program(LIGHT, 'light', ['mask', 'seeTex', 'shadowTex']);
  const wetPipe = program(WET, 'wet', ['cells', 'prev']);
  const mistPipe = program(MIST, 'mist', ['lensTex', 'prev']);
  const scene = program(SCENE, 'scene', ['backTex', 'waterTex', 'lensTex', 'frontTex', 'lightTex', 'shaftTex', 'wetTex', 'mistTex', 'mask', 'cells']);
  const bright = program(BRIGHT, 'bright', ['src']);
  const down = program(blur(false), 'down', ['src']);
  const up = program(blur(true), 'up', ['src']);
  // The last pass's numbers of P as constants, and the same as text, to see when one has changed.
  const finalLinked = (constants) => program(FINAL(constants), 'final', ['sceneTex', 'glowTex', 'hudTex'], ['uScreen']);
  let finalSaid = JSON.stringify(finalConstants(1));
  let final = finalLinked(JSON.parse(finalSaid));

  // --- Textures and what they are drawn through. ---
  const soft = gl.createSampler();
  const hard = gl.createSampler();
  for (const [s, filter] of [[soft, gl.LINEAR], [hard, gl.NEAREST]]) {
    gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, filter);
    gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, filter);
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const FORMATS = {
    hdr: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, Uint16Array, 4],
    one: [gl.R16F, gl.RED, gl.HALF_FLOAT, Uint16Array, 1],
    byte: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array, 4],
    uint: [gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, Uint8Array, 1],
  };
  // A texture made from zeros (Firefox warns of one made empty and filled on first use), nearest and clamped of its own, and a pass binds a sampler besides.
  const texture = (w, h, kind) => {
    const [internal, format, type, Zeros, per] = FORMATS[kind];
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, t);
    const [tw, th] = [Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))];
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, tw, th, 0, format, type, new Zeros(tw * th * per));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { t, w: tw, h: th, kind };
  };
  const targetOf = (...textures) => {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    textures.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x.t, 0));
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('This WebGL2 would not take a half-float texture as a target.');
    return { fbo, w: textures[0].w, h: textures[0].h, n: textures.length };
  };
  // A texture and the target that draws to it.
  const made = (w, h, kind) => {
    const x = texture(w, h, kind);
    return { ...x, to: targetOf(x) };
  };
  // The 2D layers are copied up every frame, premultiplied, rows as they are.
  const upload = (canvasOf) => ({ canvas: canvasOf, ...texture(W, H, 'byte') });
  const back = upload(layers.back);
  const front = upload(layers.front);
  const hud = upload(layers.hud);
  const water = liquid.offscreen();
  const reach = made(sizes.shadow.w, sizes.shadow.h, 'hdr');
  const shadowTex = made(sizes.shadow.w, sizes.shadow.h, 'hdr');
  const lightTex = texture(LW, LH, 'hdr');
  const shaftTex = texture(LW, LH, 'hdr');
  const lightTo = targetOf(lightTex, shaftTex);
  const sceneTex = made(W, H, 'hdr');
  const glow = sizes.glow.map(({ w, h }) => made(w, h, 'hdr'));
  // Each is a pair, read from one and written to the other, turn about. The memory is a texel a cell of the grid, so it is made again for a
  // level of another size (`useLevel`); the mist is the screen's, and is not.
  let wetTex = null;
  const mistTex = [0, 1].map(() => made(LW, LH, 'one'));
  // Which cells light passes, a byte a cell like the mask: 1 for glass, 2 for a grate, and nothing for everything else.
  let seeTex = null;
  function useLevel(next) {
    const to = next?.size;
    if (!Number.isInteger(to?.gw) || !Number.isInteger(to?.gh)) throw new Error('The post pass was handed a level with no size.');
    const have = liquid.size;
    if (have && (have.gw !== to.gw || have.gh !== to.gh)) throw new Error(`The post pass was handed a level of ${to.gw} by ${to.gh} cells while the liquid is made for ${have.gw} by ${have.gh}: reset the liquid for the level first.`);
    size = to;
    if (!seeTex || to.gw !== seeTex.w || to.gh !== seeTex.h) {
      for (const x of [seeTex, ...(wetTex ?? [])]) {
        if (!x) continue;
        gl.deleteFramebuffer(x.to.fbo);
        gl.deleteTexture(x.t);
      }
      seeTex = made(to.gw, to.gh, 'uint');
      wetTex = [0, 1].map(() => made(to.gw, to.gh, 'one'));
    }
    gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, seeTex.t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, to.gw, to.gh, gl.RED_INTEGER, gl.UNSIGNED_BYTE, seeThrough(next.tiles, to));
  }
  useLevel(level);

  // The memory of the frame and the arrays it fills (the Frame, Sky and Look uniforms and the lights) are src/postlook.js's: this makes a
  // buffer for each and writes it every frame, as a box's light and a number of the panel are live.
  const lookState = createLookState(W, H, { memory });
  const buffer = (bytes, binding) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, b);
    gl.bufferData(gl.UNIFORM_BUFFER, bytes, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, binding, b);
    return b;
  };
  const buffers = { frame: buffer(FRAME_BYTES, 0), lights: buffer(LIGHTS_BYTES, 1), sky: buffer(SKY_BYTES, 2), look: buffer(LOOK_BYTES, 3) };
  gl.bindBuffer(gl.UNIFORM_BUFFER, null);
  const put = (b, data) => {
    gl.bindBuffer(gl.UNIFORM_BUFFER, b);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
  };
  // The whole-target triangle's three corners, in a buffer of their own: every draw has an array at attribute 0.
  const triangle = gl.createVertexArray();
  const corners = gl.createBuffer();
  gl.bindVertexArray(triangle);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  // How much of each part of the look is being done now, and whether the mist and the memory are to be started again, are `lookState`'s.
  // Which of each pair of textures holds the latest is this pass's.
  const { mix } = lookState;
  let wetAt = 0;
  let mistAt = 0;
  const forget = lookState.forget;
  // The level's restart resets the liquid, and the pass is told of it by wrapping that one call.
  if (typeof liquid.reset === 'function') {
    const resetLiquid = liquid.reset;
    liquid.reset = function (...args) {
      forget();
      return resetLiquid.apply(this, args);
    };
  }
  const glowing = () => mix.bloom > 0;
  // A texture read by a pass: where it is, and how (the sampler, or none for a read that is `texelFetch` alone but is nearest anyway).
  const reads = (...list) => list.map((x) => (Array.isArray(x) ? x : [x, hard]));
  // One draw of a whole target: where it goes, with what, whether what is there is kept, and whether it is needed at all this frame.
  const stages = [
    { pass: shadow, to: () => reach.to, reads: () => reads({ t: liquid.maskTexture }, seeTex), when: () => lookState.rows.length > 0 },
    { pass: edge, to: () => shadowTex.to, reads: () => reads(reach), when: () => lookState.rows.length > 0 },
    { pass: light, to: () => lightTo, reads: () => reads({ t: liquid.maskTexture }, seeTex, shadowTex) },
    { pass: wetPipe, to: () => wetTex[1 - wetAt].to, reads: () => reads({ t: liquid.cells }, [wetTex[wetAt], soft]), when: () => memory && mix.damp > 0, done: () => (wetAt = 1 - wetAt) },
    { pass: mistPipe, to: () => mistTex[1 - mistAt].to, reads: () => reads({ t: water.lens }, [mistTex[mistAt], soft]), when: () => mix.mist > 0, done: () => (mistAt = 1 - mistAt) },
    {
      pass: scene,
      to: () => sceneTex.to,
      reads: () => reads(back, { t: water.color }, { t: water.lens }, front, [lightTex, soft], [shaftTex, soft], [wetTex[wetAt], soft], [mistTex[mistAt], soft], { t: liquid.maskTexture }, { t: liquid.cells }),
    },
    { pass: bright, to: () => glow[0].to, reads: () => reads([sceneTex, soft]), when: glowing },
    ...[0, 1, 2].map((i) => ({ pass: down, to: () => glow[i + 1].to, reads: () => reads([glow[i], soft]), when: glowing })),
    ...[3, 2, 1].map((i) => ({ pass: up, to: () => glow[i - 1].to, reads: () => reads([glow[i], soft]), keep: true, when: glowing })),
  ];
  // Textures the liquid hands out are bare handles; the ones made here carry their target and size.
  const handle = (x) => x.t;
  // The first pass that reads the liquid's textures binds them, with the nearest sampler, which is what a read by `texelFetch` is.
  function bindReads(list) {
    list.forEach(([x, sampler], i) => {
      gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT + i);
      gl.bindTexture(gl.TEXTURE_2D, handle(x));
      gl.bindSampler(FIRST_UNIT + i, sampler);
    });
  }
  const CLEAR = new Float32Array([0, 0, 0, 1]);
  function fill({ pass, to, reads: list, keep, done }) {
    const target = to();
    gl.useProgram(pass.p);
    bindReads(list());
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    if (!keep) for (let i = 0; i < target.n; i++) gl.clearBufferfv(gl.COLOR, i, CLEAR);
    // The pass that adds to what is there: blended, one and one, and put back.
    if (keep) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (keep) gl.disable(gl.BLEND);
    done?.();
  }

  for (const id of ['back', 'water', 'front', 'hud']) layers[id].hidden = true;
  layers.screen.hidden = false;

  // The most texture reads a frame can cost at a tier, by arithmetic from the stages above (`ceilingOf` in src/postlook.js).
  const ceiling = (tier) => ceilingOf(tier, { W, H, LW, LH, size, memory, screenW: layers.screen.width, screenH: layers.screen.height });

  // The texture's cells copied back from the GPU (a read that waits for the work before it, for a tool).
  function readBack(x, integers) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, x.to.fbo);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    const out = integers ? new Uint32Array(x.w * x.h * 4) : new Float32Array(x.w * x.h * 4);
    gl.readPixels(0, 0, x.w, x.h, integers ? gl.RGBA_INTEGER : gl.RGBA, integers ? gl.UNSIGNED_INT : gl.FLOAT, out);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    return out;
  }

  // How wet the memory is, copied back from the GPU: the sum over every cell, how many cells are more than a tenth wet, and the wettest, over
  // the whole level or over a box of cells given as [x0, y0, x1, y1]. For a tool, to see it fill and dry and be forgotten.
  async function wetness(box) {
    const raw = readBack(wetTex[wetAt], false);
    const totals = wetTotals((x, y) => halfBits(raw[(y * wetTex[wetAt].w + x) * 4]), size, box);
    return { ...totals, fresh: lookState.wetFresh };
  }

  // For a tool or the console: `pin` holds the pass at a tier whatever `draw` is asked for (the address's `tier=1` sets it from the start),
  // and the rest is there to be read. `forgot` counts the times the mist and the memory have been started again.
  const pinned = new URLSearchParams(globalThis.location?.search ?? '').get('tier');
  const hook = {
    pin: pinned === null || pinned === '' ? null : Number(pinned),
    tier: 2,
    mix,
    ceiling,
    rows: () => lookState.rows.map((r) => ({ x: r.x, y: r.y, w: r.w })),
    wetness,
    // The map of what lets light through as the GPU holds it, copied back: a byte a cell.
    async seeing() {
      const raw = readBack(seeTex, true);
      const cells = new Uint8Array(size.gw * size.gh);
      for (let i = 0; i < cells.length; i++) cells[i] = raw[i * 4];
      return cells;
    },
    get forgot() {
      return lookState.forgotten;
    },
  };

  const wrong = gl.getError();
  if (wrong !== gl.NO_ERROR) throw new Error(`The post pass on WebGL2 began with a GL error (0x${wrong.toString(16)}).`);
  globalThis.sluicePost = hook;

  // One frame: the layers copied up, what the frame is worked out by src/postlook.js (the tier and how far each part of the look has come, which
  // lights cast, the three uniforms and the lights), written to the buffers, then each stage drawn.
  function draw(args) {
    if (gl.isContextLost()) return;
    const { cam, time } = args;
    gl.activeTexture(gl.TEXTURE0 + FIRST_UNIT);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const layer of [back, front, hud]) {
      gl.bindTexture(gl.TEXTURE_2D, layer.t);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, layer.canvas);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    lookState.step(args, { now: performance.now(), pin: hook.pin });
    hook.tier = lookState.tier;
    put(buffers.frame, lookState.frame.data);
    put(buffers.sky, lookState.sky.data);
    put(buffers.lights, lookState.lights);
    put(buffers.look, lookState.look.data);
    gl.bindBuffer(gl.UNIFORM_BUFFER, null);
    // A number of the last pass's changed (in the tuning panel) makes its program again, now.
    const said = JSON.stringify(finalConstants(lookState.motion));
    if (said !== finalSaid) {
      finalSaid = said;
      const next = finalLinked(JSON.parse(said));
      gl.deleteProgram(final.p);
      final = next;
    }
    water.draw(cam.x, cam.y, time);

    gl.disable(gl.BLEND);
    gl.bindVertexArray(triangle);
    for (const stage of stages) if (!stage.when || stage.when()) fill(stage);
    // The last pass, to the canvas.
    gl.useProgram(final.p);
    bindReads(reads([sceneTex, hard], [glow[0], soft], [hud, hard]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(final.u.uScreen, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    lookState.finish();
  }

  // `reset` starts the mist and the memory of wetness again, for a caller that knows the level has restarted; wrapping the liquid's reset above
  // does the same for today's caller. `gpu()` is the GPU's time, which WebGL2 has no clock for in every browser: it says so.
  const gpu = () => ({ none: 'no GPU clock on WebGL2' });
  return { draw, reset: forget, useLevel, gpu };
}
