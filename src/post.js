// The last pass: the back layer, the liquid, the front layer and the readouts put together
// into one picture, with light, glow and whatever the lens does. Without it the four layers
// are simply stacked, which is what `createPost` returning null means.
//
// `layers` is { back, water, front, hud, screen }, the page's canvases. `draw` is given
// { cam, time, lights, lightCount, shake, wet, motion, quality }: the camera's view, the game's
// clock, the lights from lights.js, the camera's shake from 0 to 1, how far under the player is
// (the tint), how much of the screen's motion the player allows from 0 to 1 (the wobble and the
// colour split under water are multiplied by it; 1 if not given), and how much of the pass to do,
// from 2 (everything) to 0 (the least that still reads as lit). And `sky` and `day`: the level's
// boxes open to the sky, in level pixels, as `skyOf` in places.js gives them, and how much of the
// view is in daylight, from 0 to 1. Both may be left out, and the level is then all cave.
//
// Sun outside, lamps inside. The light pass works out the daylight at each of its texels from the
// boxes, as `daylightAt` does, and lights a place in day by a bright ambient of its own, with the
// lamps there turned down to lanterns so that they do not bleach it; it writes that daylight in
// the light texture's alpha, where the scene reads it to blend what it does to the water, the
// wetness, the haze and the mist. What is the whole screen's, the glow's threshold and the
// vignette, is blended by the share of the view in day. With no boxes the daylight is nought
// everywhere and every sum is what it was before there was any.
//
// The picture is made in these stages, each as small as it can be and still look right:
//
//   shadow  for each light that casts one, how far it reaches in each of `shadowAngles`
//           directions before the level stops it: one row of a small texture a light. The
//           level is walked once a direction, not once a pixel, which is what keeps it cheap.
//           Then, still once a direction, the nearest reach among the directions around it,
//           which says where the light has gone on past an edge that stopped its neighbours.
//   light   every light summed into a texture a third of the game's size. Light is smooth, so
//           it does not need more, and the loop over the lights runs for one pixel in nine.
//           A light that casts a shadow is cut where a pixel lies past its reach that way,
//           and what it puts in the air is written beside it, as shafts: a faint cone of lit
//           air, brighter where the light has passed an edge. A light that says its own `air`
//           (the jet's flame) adds a soft pool of it there too, edge or none.
//   wet     the memory of where water has been: a texel a cell of the liquid's grid, over the
//           whole level, 1 where there is water now and drying from what it was otherwise,
//           from the edges of a patch inwards. Kept from frame to frame, in level space, so it
//           looks the same wherever the camera is; it is started again when the level restarts.
//   mist    a texel a light texel, pinned to the level as the light is: what was there last
//           frame, risen, drifted and faded, and more wherever the liquid in the lens moves
//           differently within a few pixels where it meets the air: a stream landing, a wave
//           breaking. It is seen, not simulated: no particle is added.
//   scene   at the game's own 480 by 270: the back layer seen through the liquid (bent, tinted
//           by depth, with caustics), the liquid, then the front layer, all lit. Offsets are
//           whole pixels and nothing is filtered, so the drawing stays hard-edged. The lights
//           are thrown back by the water's surface line and broken water as glints, and down
//           into it as a broken reflection; wet solids are darker and glossy; mist veils the air.
//   glow    what is bright in the scene, halved four times and added back up: a wide soft
//           bloom for four taps a pixel at sizes that shrink to nothing.
//   final   at the screen's size: the scene, jolted and fringed by the shake, softened and
//           cooled as the player goes under, plus the glow and a vignette, then the readouts.
//
// What blocks light is anything solid in the mask (bit 1 or bit 2) that is not glass or a
// grate. So rock, metal, a lip, a shut plug, the gate, the door, the bucket, the lift and
// anything else that moves and carries the player cast a full shadow; a grate, being bars,
// lets `P.grate` of the light through; and glass lets it all through, so the well is lit
// from outside. Glass and grates never move, so which cells they are is written once, from
// the tiles of the level being played, and again when another level is chosen (`useLevel`);
// everything that moves is in the mask the liquid keeps up to date, and takes its shadow with
// it. Ice, which melts, is read from the mask too: it lets `P.iceLight` through, and is drawn
// lit as ice (`P.iceLit`), not as wet rock, with less of the glow over it (`P.iceGlow`).
//
// The ceiling on a frame, in texture reads, is worked out by `ceiling` below from the numbers
// in `P`, counting every light in reach of every pixel, liquid everywhere, the screen shaking
// and both reads of the level at every step of every ray. At the screen's 960 by 540:
//
//   tier 2   shadow and edge 6 x 256 x (72 x 2 + 13), light 161 x 91 x (2 + 6 x 4),
//            scene 480 x 270 x 8, glow 342,840, final 960 x 540 x 5, and the water's own:
//            wet 720 x 256 x 5 + 480 x 270 x 2, mist 161 x 91 x 5 + 480 x 270: 5,977,373.
//   tier 1   shadow as tier 2, light 161 x 91 x (2 + 6 x 2), scene x 7, glow, final x 3,
//            wet and mist as tier 2: 4,635,161. No wide shadow edge, no splitting of colour,
//            no fringes.
//   tier 0   shadow 3 x 256 x (72 x 2 + 13), light 161 x 91 x (2 + 3 x 2), scene x 6,
//            final x 2: 2,052,184. Three lights cast, hard-edged; no shafts, no glow, a flat
//            lens; glints on the surface line, but no reflection under it, no mist, no memory.
//
// The water's own parts add 1,180,800 for the memory (921,600 of it the update over every
// cell of the level, the dearest single thing added) and 202,855 for the mist, at tiers 1 and 2;
// the glints add no read at any tier, being a loop over the lights for the pixels at the
// water's surface. Ice is drawn as ice at every tier (`P.iceLit`), which is one read of the mask
// a pixel where something is drawn in front, 129,600 at most; the memory, which read the mask
// there too, shares it, so tiers 1 and 2 cost what they did before ice was drawn so, and tier 0
// that much more (it was 1,922,584). Before there were shadows the pass read at most 3,712,440, and before the
// water's parts 4,464,118. None of this has been measured on a real GPU or a phone: the
// figures are arithmetic, not timings, and they leave out the arithmetic itself (the light
// pass's loop over 24 lights is the largest of it, and the glints' the same loop again for
// each pixel of the surface).
//
// A change of tier is eased over `P.fade` seconds, each part of the look by its own weight,
// and a stage is left out only once its weight has reached nothing, so nothing flashes. The
// lights that cast keep their places from frame to frame, and one that gains or loses its
// shadow while it is on screen does so over the same time, so a shadow never pops either.
// The mist and the memory of wetness, which carry over from frame to frame, start again from
// nothing once they have faded out, so a return to a tier that has them brings nothing stale.
import { MAX_LIGHTS } from './lights.js';
import { ICE, CELL } from './level.js';
import { T } from './tuning.js';
import { createGpuTime } from './gputime.js';
import { MAX_SKY } from './places.js';
import { LIQUID_IN } from './liquid.js';
import { P, LOOK, FINAL_KNOBS, finalConstants, sizesOf, ceilingOf, wetTotals, createLookState, seeThrough, FRAME_BYTES, SKY_BYTES, LIGHTS_BYTES, LOOK_BYTES } from './postlook.js';

// What is not WebGPU, the numbers of `P`, the uniform of them (`LOOK`), the sizes of the textures and the arithmetic of a frame, is in
// src/postlook.js, which src/postgl.js, the same pass on WebGL2, reads as well. `P` and `seeThrough` are said again here, so that
// what imports them from this file still does.
export { P, seeThrough };

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
// The numbers of P the shaders read are handed to them every frame as one uniform, `look`, listed in `LOOK` and laid out as WGSL
// lays out a struct.
const WGSL_TYPE = { f: 'f32', v3: 'vec3f', u: 'u32' };

const COMMON = /* wgsl */ `
// \`origin\` and \`lightRes\` are where the light texture lies in the level and how much of
// it it covers. \`casters\` is how many of the first lights have a row of the shadow texture,
// and the weights after it are the parts of the look, as in P.tiers. \`dt\` is how far the
// picture's clock has gone since the last frame, \`shift\` how many light texels the light
// texture's corner has moved since the mist was last made, and the two \`keep\` flags whether
// the mist and the memory of wetness carry on from last frame or start again from nothing.
// \`day\` is how much of the view is in daylight. \`yellow\` and \`green\` are the shares of the liquid the player's head is in that are each
// of them (water is the rest), which the lens's cool is blended by.
struct Frame {
  cam: vec2f, res: vec2f, origin: vec2f, lightRes: vec2f,
  time: f32, shake: f32, wet: f32, lightCount: u32,
  casters: u32, soft: f32, shaft: f32, bend: f32,
  disperse: f32, fringe: f32, bloom: f32, glint: f32,
  reflect: f32, mist: f32, damp: f32, dt: f32,
  shift: vec2f, keepMist: f32, keepWet: f32,
  parity: f32, day: f32,
  yellow: f32, green: f32,
};
// The numbers of P, as LOOK lists them.
struct Look {
${LOOK.map((l) => `  ${l.name}: ${WGSL_TYPE[l.type]},`).join('\n')}
};
// Twelve floats, as src/lights.js writes them: \`air\` is the ninth, and the three after it are the
// padding that brings a light to a whole number of sixteen bytes.
struct Light { pos: vec2f, radius: f32, strength: f32, color: vec3f, shadow: f32, air: f32 };
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex
fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1));
  return V(vec4f(p, 0.0, 1.0), vec2f(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5));
}
`;

// What the level does to light at a place: 0 lets it by, 1 dims it (a grate), 2 stops it, and
// 3 dims it as ice does. One read where there is nothing solid, which is most places, and two
// where there is.
const STOPS = /* wgsl */ `
fn stops(wp: vec2f) -> u32 {
  let c = clamp(vec2i(floor(wp / ${f(CELL)})), vec2i(0), vec2i(textureDimensions(mask)) - vec2i(1));
  let m = textureLoad(mask, c, 0).r;
  if ((m & 3u) == 0u) { return 0u; }
  if ((m & ${ICE}u) != 0u) { return 3u; }
  let see = textureLoad(seeTex, c, 0).r;
  if (see == 0u) { return 2u; }
  return see - 1u;
}
`;

// How far each casting light reaches in each direction before the level stops it, and how far
// before it first passes through a grate. A row is a light and a column is a direction.
const SHADOW = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> lights: array<Light, ${MAX_LIGHTS}>;
@group(0) @binding(2) var mask: texture_2d<u32>;
@group(0) @binding(3) var seeTex: texture_2d<u32>;
@group(0) @binding(4) var<uniform> look: Look;
${STOPS}
@fragment
fn fs(in: V) -> @location(0) vec4f {
  let slot = u32(in.pos.y);
  if (slot >= frame.casters) { return vec4f(10000.0, 10000.0, 0.0, 1.0); }
  let l = lights[slot];
  let a = in.pos.x / ${f(P.shadowAngles)} * 6.2831853;
  let dir = vec2f(cos(a), sin(a));
  // Nothing is looked for past where the light ends, which for the flame is well short of the lamps.
  let far = min(l.radius * look.reach, look.shadowReach);
  var grate = 10000.0;
  // Until the light has been in the open it is inside whatever holds it, and is let out.
  var out = false;
  for (var k = 0u; k < look.steps; k++) {
    let r = (f32(k) + 0.5) * look.march;
    if (r > far) { break; }
    let s = stops(l.pos + dir * r);
    if (!out) {
      if (s != 2u) { out = true; } else if (r > look.escape) { return vec4f(look.escape, grate, 0.0, 1.0); }
    }
    if (out) {
      if (s == 2u) { return vec4f(r - look.halfMarch, grate, 0.0, 1.0); }
      if (s == 1u && grate > 9999.0) { grate = r - look.halfMarch; }
      // Ice is kept where a grate is, as a distance below nought, so the light knows which it passed.
      if (s == 3u && grate > 9999.0) { grate = -(r - look.halfMarch); }
    }
  }
  return vec4f(10000.0, grate, 0.0, 1.0);
}
`;

// Beside each direction's reach, the nearest place a light is stopped in the directions around
// it, a little further for the ones further round. Where that is much nearer than the
// direction's own reach, the light in this direction has gone past an edge that cut off its
// neighbours, and that air is where a shaft is seen. Done once a direction, not once a pixel.
const EDGE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var raw: texture_2d<f32>;
@group(0) @binding(1) var<uniform> look: Look;
@fragment
fn fs(in: V) -> @location(0) vec4f {
  let c = vec2i(in.pos.xy);
  let n = ${P.shadowAngles};
  let own = textureLoad(raw, c, 0);
  var low = own.r;
  for (var j = 1; j <= i32(look.shaftWidth); j++) {
    let taper = look.shaftTaper * f32(j * j) / look.shaftWidth2;
    let a = textureLoad(raw, vec2i((c.x + j) % n, c.y), 0).r;
    let b = textureLoad(raw, vec2i((c.x - j + n) % n, c.y), 0).r;
    low = min(low, min(a, b) + taper);
  }
  return vec4f(own.r, own.g, low, 1.0);
}
`;

// The light falling on every part of the view: the ambient, and each light fading smoothly to
// nothing at its reach, with a hotter core so that the lamp itself is what glows. Beside it,
// what the casting lights put in the air. The texture is pinned to the level and not to the
// screen (its corner is a whole number of its own texels), so that the edge of a shadow does
// not crawl as the camera moves.
const LIGHT = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> lights: array<Light, ${MAX_LIGHTS}>;
@group(0) @binding(2) var shadowTex: texture_2d<f32>;
@group(0) @binding(3) var mask: texture_2d<u32>;
@group(0) @binding(4) var seeTex: texture_2d<u32>;
@group(0) @binding(5) var<uniform> look: Look;
@group(0) @binding(6) var<uniform> sky: Sky;
${STOPS}
// The boxes open to the sky, x, y, w and h in level pixels, and how much day each has, four to a
// vector; how many there are, and how far beyond a box's edge its daylight reaches.
struct Sky { box: array<vec4f, ${MAX_SKY}>, light: array<vec4f, ${MAX_SKY / 4}>, count: u32, dusk: f32 };
// The daylight at a place, from 0 (the cave) to 1, as \`daylightAt\` in places.js has it: each
// box's light inside it, easing to nothing over \`dusk\` outside, and the most of any box.
fn daylight(wp: vec2f) -> f32 {
  var day = 0.0;
  for (var i = 0u; i < sky.count; i++) {
    let b = sky.box[i];
    let out = max(max(b.xy - wp, vec2f(0.0)), wp - (b.xy + b.zw));
    let k = min(1.0, length(out) / sky.dusk);
    day = max(day, sky.light[i / 4u][i % 4u] * (1.0 - k * k * (3.0 - 2.0 * k)));
  }
  return day;
}
// How much of a light arrives this far away, going by its reach in one direction: all of it
// short of where it is stopped, then nothing over \`end\`, and less past a grate. And beside
// it how much of that is a shaft: the light that has gone on past an edge its neighbours were
// stopped by, coming in over \`shaftStart\` past that edge, and only where the gap is deep.
fn reached(slot: u32, column: i32, d: f32, end: f32) -> vec2f {
  let n = ${P.shadowAngles};
  let h = textureLoad(shadowTex, vec2i(((column % n) + n) % n, i32(slot)), 0).rgb;
  let dim = select(look.grate, look.iceLight, h.y < 0.0);
  let vis = (1.0 - smoothstep(h.x, h.x + end, d)) * mix(1.0, dim, smoothstep(abs(h.y), abs(h.y) + look.edge, d));
  let past = smoothstep(h.z, h.z + look.shaftStart, d) * smoothstep(look.shaftGap0, look.shaftGap1, h.x - h.z);
  return vec2f(vis, vis * past);
}

// How much of a casting light arrives, and how much of it is a shaft. The answer is found for
// the directions either side and then blended, never the other way about: blending the
// reaches themselves would draw a ramp from a near edge to the far wall behind it. With soft
// the blend is over four directions and not two, which widens the edge of a shadow the
// further it lies from its light.
fn seen(slot: u32, v: vec2f, d: f32, end: f32) -> vec2f {
  let x = fract(atan2(v.y, v.x) / 6.2831853 + 1.0) * ${f(P.shadowAngles)} - 0.5;
  let i = i32(floor(x));
  let t = x - floor(x);
  let b = reached(slot, i, d, end);
  let c = reached(slot, i + 1, d, end);
  var vis = mix(b, c, t);
  if (frame.soft > 0.0) {
    let a = reached(slot, i - 1, d, end);
    let e = reached(slot, i + 2, d, end);
    let t2 = t * t;
    let t3 = t2 * t;
    let wide = (a * (1.0 - 3.0 * t + 3.0 * t2 - t3) + b * (4.0 - 6.0 * t2 + 3.0 * t3) + c * (1.0 + 3.0 * t + 3.0 * t2 - 3.0 * t3) + e * t3) / 6.0;
    vis = mix(vis, wide, frame.soft);
  }
  return vis;
}

struct Lit { @location(0) light: vec4f, @location(1) shaft: vec4f };
@fragment
fn fs(in: V) -> Lit {
  let wp = frame.origin + in.pos.xy * ${f(P.lightScale)};
  // In day the sum starts from the sun's ambient, and a lamp, its shaft with it, is a lantern.
  let day = daylight(wp);
  var sum = mix(mix(look.ambient, look.ambientWet, frame.wet), mix(look.dayAmbient, look.dayAmbientWet, frame.wet), day);
  let lamp = mix(1.0, look.dayLights, day);
  let depth = mix(look.shadowDepth, look.dayShadowDepth, day);
  let room = mix(look.headroom, look.dayHeadroom, day);
  var shaft = vec3f(0.0);
  // Inside what blocks it, light fades over a depth; in the air it simply ends. There is no
  // air to put a shaft in inside a wall.
  let solid = frame.casters > 0u && stops(wp) == 2u;
  let end = select(look.edge, look.sink, solid);
  for (var i = 0u; i < frame.lightCount; i++) {
    let l = lights[i];
    let v = wp - l.pos;
    let d = length(v) / (l.radius * look.reach);
    if (d >= 1.0) { continue; }
    let wide = 1.0 - d * d;
    let core = max(0.0, 1.0 - d / look.coreSize);
    var lit = l.color * l.strength * lamp;
    if (i < frame.casters) {
      let vis = seen(i, v, length(v), end);
      let full = lit;
      lit *= 1.0 - l.shadow * depth * (1.0 - vis.x);
      if (frame.shaft > 0.0 && !solid) {
        // Dust: brighter and dimmer by direction, each light to its own pattern, drifting slowly.
        let a = atan2(v.y, v.x);
        let drift = frame.time * look.streakRate + f32(i) * 2.4;
        let dust = 1.0 + look.streak * sin(a * 9.0 + drift + 1.7 * sin(a * 4.0 - drift * 0.6)) * sin(a * 23.0 - drift * 1.3);
        shaft += full * (look.shaftAir * vis.x + vis.y) * wide * wide * dust * l.shadow * frame.shaft;
      }
    }
    // What a light says it puts in the air about it (the jet's flame does), as much of it as
    // arrives here past its own shadow, casting or not: a warm pool with no dust in it, written
    // with the shafts and so seen at the tiers they are.
    if (l.air > 0.0 && frame.shaft > 0.0 && !solid) { shaft += lit * l.air * wide * wide * frame.shaft; }
    sum += lit * (look.lightGain * wide * wide + look.coreGain * core * core);
  }
  sum = min(sum, vec3f(1.0)) + room * (1.0 - exp(-max(sum - 1.0, vec3f(0.0)) / room));
  // The daylight goes beside the light, for the scene to read in the same smooth read.
  return Lit(vec4f(sum, day), vec4f(shaft, 1.0));
}
`;

// The memory of wetness, a texel a cell of the liquid's grid, so it belongs to the level and
// not the screen: it looks the same wherever the camera is, and dries off screen as on it.
// Where there is water now a cell is wet; otherwise it dries from what it was last frame, the
// faster where a neighbour beside it is drier. Which neighbour is looked at swaps each frame,
// so that one smooth read stands for both and a patch dries from either side alike.
const WET = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> grid: array<vec4f>;
@group(0) @binding(2) var prev: texture_2d<f32>;
@group(0) @binding(3) var soft: sampler;
@group(0) @binding(4) var<uniform> look: Look;

fn cellAt(c: vec2i) -> vec4f {
  // The memory is a texel a cell of the grid, so its own size is the grid's.
  let dim = vec2i(textureDimensions(prev));
  let cc = clamp(c, vec2i(0), dim - vec2i(1));
  return grid[u32(cc.y) * u32(dim.x) + u32(cc.x)];
}
fn hash(c: vec2f) -> f32 {
  return fract(sin(dot(c, vec2f(127.1, 311.7))) * 43758.5453);
}
// Smooth noise in patches, fixed to the level, so that some places stay wet longer than others.
fn blotch(c: vec2f) -> f32 {
  let p = c / look.dryBlotchSize;
  let i = floor(p);
  let t = p - i;
  let s = t * t * (3.0 - 2.0 * t);
  let a = mix(hash(i), hash(i + vec2f(1.0, 0.0)), s.x);
  let b = mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), s.x);
  return mix(a, b, s.y) * 2.0 - 1.0;
}

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let c = vec2i(in.pos.xy);
  let here = cellAt(c);
  var now = smoothstep(look.wetFrom, look.wetFull, here.x / ${f(T.rest)});
  // A solid cell holds no water, but the grid's blur reaches one cell into it; the one under
  // that soaks up what is above it, so a floor is wet a little way down.
  if ((u32(here.w) & 3u) != 0u) {
    let up = vec2f(cellAt(c - vec2i(0, 1)).x, cellAt(c - vec2i(0, 2)).x) / ${f(T.rest)};
    let soaked = smoothstep(vec2f(look.wetFrom), vec2f(look.wetFull), up) * vec2f(look.wetSoak, look.wetSoak2);
    now = max(now, max(soaked.x, soaked.y));
  }
  if (frame.keepWet < 0.5) { return vec4f(now, 0.0, 0.0, 1.0); }
  let was = textureLoad(prev, c, 0).r;
  // Half way between this cell and the one beside it is the mean of the two, in one read.
  let side = select(-0.5, 0.5, frame.parity > 0.5);
  let pair = textureSampleLevel(prev, soft, (vec2f(c) + vec2f(0.5 + side, 0.5)) / vec2f(textureDimensions(prev)), 0.0).r;
  let edge = max(0.0, was - pair) * 2.0;
  let rate = (1.0 + look.dryBlotch * blotch(vec2f(c))) / look.dryTime + look.dryEdge * edge;
  return vec4f(max(now, was - frame.dt * rate), 0.0, 0.0, 1.0);
}
`;

// Mist, a texel for each of the light texture's and pinned to the level in the same way. Each
// frame what was there rises a little and wanders, carried across when the texture's corner
// moves with the camera, and fades; and wherever the liquid in the lens under this texel meets
// the air while fast beside slow, or fast at all, more gathers.
const MIST = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var lensTex: texture_2d<f32>;
@group(0) @binding(2) var prev: texture_2d<f32>;
@group(0) @binding(3) var soft: sampler;
@group(0) @binding(4) var<uniform> look: Look;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(prev));
  let wp = frame.origin + in.pos.xy * ${f(P.lightScale)};
  let top = vec2i(frame.res) - vec2i(1);
  var lo = vec2f(10000.0);
  var hi = vec2f(-10000.0);
  var water = false;
  var open = false;
  for (var i = 0; i < 4; i++) {
    let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0) * look.mistTap;
    let l = textureLoad(lensTex, clamp(vec2i(floor(wp + o - frame.cam)), vec2i(0), top), 0);
    if (l.a < 0.1) { open = true; continue; }
    // Spray and the surface line are where the water meets the air. A droplet carries no
    // velocity in the lens, so it says only that, or every falling stream's ragged edge would
    // read as fast beside still.
    if (l.a < 0.4) { open = true; continue; }
    if (l.a > 0.9) { open = true; }
    let v = (l.rg - 0.5) * 800.0;
    lo = min(lo, v);
    hi = max(hi, v);
    water = true;
  }
  var source = 0.0;
  if (water && open) { source = smoothstep(look.mistShear0, look.mistShear1, length(hi - lo)); }
  var was = 0.0;
  if (frame.keepMist > 0.5) {
    // What is here now was a little below last frame, and to one side by a drift that varies
    // with height and time, so the veil curls as it rises.
    let drift = vec2f(sin(wp.y * 0.07 + frame.time * 0.8) * look.mistDrift, look.mistRise) * frame.dt / ${f(P.lightScale)};
    let q = in.pos.xy + frame.shift + drift;
    if (all(q >= vec2f(0.0)) && all(q <= size)) { was = textureSampleLevel(prev, soft, q / size, 0.0).r; }
  }
  let m = min(look.mistCap, was * exp(-frame.dt / look.mistLife) + source * look.mistRate * frame.dt);
  return vec4f(m, 0.0, 0.0, 1.0);
}
`;

// The picture at the game's own size, lit. Everything is read at whole pixels, so nothing
// drawn is blurred; only the light, which is sampled smoothly, varies within a flat colour.
// The glints, the mist and the wetness are light too: they brighten, veil and darken whole
// pixels without moving or mixing them.
const SCENE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var backTex: texture_2d<f32>;
@group(0) @binding(2) var waterTex: texture_2d<f32>;
@group(0) @binding(3) var lensTex: texture_2d<f32>;
@group(0) @binding(4) var frontTex: texture_2d<f32>;
@group(0) @binding(5) var lightTex: texture_2d<f32>;
@group(0) @binding(6) var soft: sampler;
@group(0) @binding(7) var shaftTex: texture_2d<f32>;
@group(0) @binding(8) var<uniform> lights: array<Light, ${MAX_LIGHTS}>;
@group(0) @binding(9) var wetTex: texture_2d<f32>;
@group(0) @binding(10) var mistTex: texture_2d<f32>;
@group(0) @binding(11) var mask: texture_2d<u32>;
@group(0) @binding(12) var<uniform> look: Look;
@group(0) @binding(13) var<storage, read> grid: array<vec4f>;
${LIQUID_IN}
// The liquid at this place, from the liquid's own grid, which is a cell of ${f(CELL)} pixels: the one the body of the liquid is drawn as
// there, so that the wall seen through it is tinted as it is.
fn liquidAt(wp: vec2f) -> u32 {
  let dim = vec2i(textureDimensions(mask));
  let c = clamp(vec2i(floor(wp / ${f(CELL)})), vec2i(0), dim - vec2i(1));
  return liquidIn(grid[u32(c.y * dim.x + c.x)]);
}

// The lights as the water throws them back at a place: \`mirror\` as a still surface does, each
// light's image straight under it and wider the higher it hangs, and \`rough\` as broken water
// does, each light caught by how near it is. Lights are a uniform, so this reads no texture.
struct Glint { mirror: vec3f, rough: vec3f };
fn glints(wp: vec2f) -> Glint {
  var g = Glint(vec3f(0.0), vec3f(0.0));
  for (var i = 0u; i < frame.lightCount; i++) {
    let l = lights[i];
    let v = wp - l.pos;
    let r = l.radius * look.glintReach;
    let d2 = dot(v, v);
    if (d2 >= r * r) { continue; }
    let fall = 1.0 - d2 / (r * r);
    let c = l.color * l.strength * smoothstep(look.glintFrom0, look.glintFrom1, l.strength) * fall * fall;
    let w = look.glintWidth + look.glintSpread * abs(v.y);
    g.mirror += c * exp(-v.x * v.x / (w * w)) * smoothstep(-6.0, 4.0, v.y);
    g.rough += c;
  }
  return g;
}
fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

// Two bent wave trains crossed: where their product passes through nothing there is a thin
// bright line, and the lines wander as the trains slide past each other.
fn caustic(wp: vec2f, t: f32) -> f32 {
  let p = wp * look.causticSize;
  let a = sin(p.x + 1.9 * sin(p.y * 0.61 + t * 1.1) + t * 0.7);
  let b = sin(p.y * 1.13 + 1.9 * sin(p.x * 0.53 - t * 0.9) - t * 0.5);
  return step(abs(a * b), 0.11);
}

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let p = vec2i(in.pos.xy);
  let top = vec2i(frame.res) - vec2i(1);
  let wp = floor(in.pos.xy) + frame.cam;
  // The light is pinned to the level, so where this pixel falls in it moves with the camera.
  let luv = (wp + 0.5 - frame.origin) / frame.lightRes;
  let lit4 = textureSampleLevel(lightTex, soft, luv, 0.0);
  let light = lit4.rgb;
  // How much this place is in daylight, as the light pass found it, and the numbers it blends.
  let day = lit4.a;
  let lens = textureLoad(lensTex, p, 0);
  let ambient = mix(mix(look.ambient, look.ambientWet, frame.wet), mix(look.dayAmbient, look.dayAmbientWet, frame.wet), day);
  let darken = mix(look.darken, look.dayDarken, day);
  let darkenBack = mix(look.darkenBack, look.dayDarkenBack, day);
  // How much more than this place's own ambient it is lit: what a glint or a sheen needs.
  let over = max(light - ambient, vec3f(0.0));
  let shown = smoothstep(look.glintShade0, look.glintShade1, max(over.r, max(over.g, over.b)));
  // The memory of wetness, sampled smoothly: it shades whole pixels as light does.
  var damp = 0.0;
  if (frame.damp > 0.0) {
    damp = textureSampleLevel(wetTex, soft, (wp + 0.5) / ${f(CELL)} / vec2f(textureDimensions(mask)), 0.0).r * frame.damp;
  }
  var under: vec3f;
  if (lens.a < 0.1) {
    under = textureLoad(backTex, p, 0).rgb * light * (1.0 - darkenBack * damp);
  } else {
    let vel = (lens.rg - 0.5) * 800.0;
    let depth = lens.b;
    let t = frame.time * look.shimmerRate;
    // The shimmer is tied to the level, not the screen, so it does not slide as the camera moves.
    let wave = vec2f(
      sin(wp.y * 0.21 + t * 2.3) + 0.6 * sin(wp.y * 0.083 - t * 1.3 + wp.x * 0.05),
      0.7 * sin(wp.x * 0.17 + t * 1.9)
    );
    let bend = (wave * look.shimmer + vel * look.drag) * frame.bend;
    let q = clamp(p + vec2i(round(bend)), vec2i(0), top);
    var wall = textureLoad(backTex, q, 0).rgb;
    if (frame.disperse > 0.0) {
      let qr = clamp(p + vec2i(round(bend * mix(1.0, look.disperse, frame.disperse))), vec2i(0), top);
      wall.r = textureLoad(backTex, qr, 0).r;
    }
    // What the liquid here lets through of the wall, how it glows and the lines of light on the wall: water's, unless the cell is
    // yellow or green, which have their own (\`P.liquid\`).
    let liquid = liquidAt(wp);
    var shallow = look.shallow;
    var deep = look.deep;
    var glow = look.waterGlow;
    var lines3 = look.caustic;
    var dayShallow = look.dayShallow;
    var dayDeep = look.dayDeep;
    var dayGlow = look.dayWaterGlow;
    if (liquid == 1u) {
      shallow = look.yellowShallow; deep = look.yellowDeep; glow = look.yellowWaterGlow; lines3 = look.yellowCaustic;
      dayShallow = look.dayYellowShallow; dayDeep = look.dayYellowDeep; dayGlow = look.dayYellowWaterGlow;
    } else if (liquid == 2u) {
      shallow = look.greenShallow; deep = look.greenDeep; glow = look.greenWaterGlow; lines3 = look.greenCaustic;
      dayShallow = look.dayGreenShallow; dayDeep = look.dayGreenDeep; dayGlow = look.dayGreenWaterGlow;
    }
    wall *= mix(mix(shallow, dayShallow, day), mix(deep, dayDeep, day), depth);
    let lit = light + mix(glow, dayGlow, day);
    let still = 1.0 - smoothstep(look.causticFrom, look.causticStill, length(vel));
    let lines = caustic(wp + bend, frame.time * look.causticRate) * (1.0 - 0.75 * depth) * still * frame.bend;
    wall = (wall + lines3 * lines) * lit;

    var cover = mix(mix(look.bodyTop, look.dayBodyTop, day), mix(look.bodyDeep, look.dayBodyDeep, day), depth);
    var shine = 1.0;
    let crestShine = mix(look.crestShine, look.dayCrestShine, day);
    if (lens.a < 0.4) { cover = look.spray; shine = crestShine; }
    else if (lens.a > 0.9) { cover = look.crest; shine = crestShine; }
    else if (lens.a > 0.6) { cover = mix(look.foam, look.dayFoam, day); shine = mix(look.foamShine, look.dayFoamShine, day); }
    let water = textureLoad(waterTex, p, 0).rgb * lit * shine;
    under = mix(wall, water, cover);

    // The lights thrown back. The surface line, the pale band under it and loose droplets take
    // them; under a light the body takes a broken reflection a little way down, at tiers that
    // have it. Water is a mirror while it is still and rough once it is broken or fast. Every
    // pattern here is a function of the level's pixel and the clock, so it holds still as the
    // camera moves.
    if (frame.glint > 0.0 && shown > 0.0) {
      let t = frame.time;
      let rough = smoothstep(look.glintBroken0, look.glintBroken1, length(vel));
      // How much of a mirror's glint and of a rough one this pixel takes. A fast body takes
      // neither: it is the line, the pale band and the droplets of broken water that sparkle,
      // and a whole stream lit up would wash out its drawing.
      var mirror = 0.0;
      var scatter = 0.0;
      if (lens.a > 0.9) { mirror = 1.0 - rough; scatter = rough; }
      else if (lens.a > 0.6) { mirror = look.glintFoam * (1.0 - rough); scatter = look.glintFoam * rough; }
      else if (lens.a < 0.4) { scatter = look.glintSpray; }
      else { mirror = look.glintColumn * (1.0 - smoothstep(0.0, look.glintDeep, depth)) * (1.0 - rough) * frame.reflect; }
      if (mirror + scatter > 0.0) {
        let g = glints(wp);
        // The line glitters in dashes that run along it; the reflection under it is shorter
        // dashes, each row to its own phase, as a lamp's image breaks up on ripples.
        var run: f32;
        if (lens.a > 0.6) {
          run = 0.45 + 0.55 * smoothstep(0.1, 0.8, sin(wp.x * 0.5 - t * 2.4 + 1.7 * sin(wp.x * 0.13 + t * 0.8)));
        } else {
          run = smoothstep(0.35, 0.85, sin(wp.x * 0.45 + wp.y * 2.3 + t * 1.6 + 1.5 * sin(wp.y * 0.7 - t * 1.1)));
        }
        // Broken water flashes, a few pixels at a time, each for a moment.
        let flash = step(look.twinkleOver, hash(wp + floor(t * look.twinkleRate) * vec2f(17.3, 5.1)));
        let gl = (g.mirror * run * mirror + g.rough * flash * scatter * look.glintRough) * shown * mix(look.glint, look.dayGlint, day) * frame.glint;
        // A glint is the light's colour, so the water's own colour gives way to it a little: on
        // the white line, adding alone would only make it whiter.
        let strong = min(1.0, max(gl.r, max(gl.g, gl.b)));
        under = under * (1.0 - look.glintTint * strong) + gl;
      }
    }
  }
  let front = textureLoad(frontTex, p, 0);
  var litFront = front.rgb * light;
  // What the level is under what is drawn in front: one read, and only where something is.
  let cell = vec2i(floor(wp / ${f(CELL)}));
  var m = 0u;
  if (front.a > 0.0) { m = textureLoad(mask, clamp(cell, vec2i(0), vec2i(textureDimensions(mask)) - vec2i(1)), 0).r; }
  // Ice is lit as ice, at every tier: never darker than its own light, and never wet rock.
  var glowOn = 1.0;
  if ((m & ${ICE}u) != 0u) {
    litFront = front.rgb * clamp(light, mix(look.iceLit, look.dayIceLit, day), mix(look.iceMost, look.dayIceMost, day));
    glowOn = mix(1.0, look.iceGlow, front.a);
  }
  // Wet solids: darker, and glossy where the light is on them. A floor's face, a solid cell with
  // open air over it, takes the lights' glints as still water would; the solid under the face
  // takes less of the gloss. Only what is drawn in front and is solid in the mask is touched, so
  // the player and the things in front of the level stay as they are.
  else if (damp > 0.01 && front.a > 0.0) {
    if ((m & 3u) != 0u) {
      let face = (textureLoad(mask, clamp(cell - vec2i(0, 1), vec2i(0), vec2i(textureDimensions(mask)) - vec2i(1)), 0).r & 3u) == 0u;
      var gloss = over * look.sheen;
      if (face && frame.glint > 0.0) { gloss += glints(wp).mirror * shown * mix(look.sheenGlint, look.daySheenGlint, day); }
      if (!face) { gloss *= look.sheenSide; }
      litFront = litFront * (1.0 - darken * damp) + gloss * damp * front.a;
    }
  }
  var air = over * mix(look.haze, look.dayHaze, day);
  if (frame.shaft > 0.0) { air += textureSampleLevel(shaftTex, soft, luv, 0.0).rgb * look.shaft; }
  var col = litFront + under * (1.0 - front.a) + air;
  // Mist veils what is behind it with its own pale colour, lit as the air is, less over what is
  // drawn in front and over the water it rises from.
  if (frame.mist > 0.0) {
    let m = min(1.0, textureSampleLevel(mistTex, soft, luv, 0.0).r);
    let veil = m * mix(look.mist, look.dayMist, day) * frame.mist * (1.0 - look.mistBehind * front.a) * select(1.0, look.mistOnWater, lens.a >= 0.1);
    col = col * (1.0 - 0.5 * veil) + look.mistTint * (light + mix(look.mistGlow, look.dayMistGlow, day)) * veil;
  }
  // The alpha says how much of the glow the last pass lays here: all of it but on ice.
  return vec4f(col, glowOn);
}
`;

// What is bright enough to bleed, at half size. Under water everything is let through a
// little, so that the glow carries a blur of the whole picture for the final pass to mix in.
const BRIGHT = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var soft: sampler;
@group(0) @binding(3) var<uniform> look: Look;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let d = 1.0 / vec2f(textureDimensions(src));
  var c = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, soft, in.uv + d * vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0), 0.0).rgb;
  }
  c *= 0.25;
  let peak = max(c.r, max(c.g, c.b));
  let keep = max(smoothstep(look.threshold, look.thresholdTop, peak), frame.wet * look.softenFeed);
  return vec4f(c * keep, 1.0);
}
`;

// Four smooth taps around the pixel. Going down a size they are a texel out and average
// sixteen texels; coming back up they are half a texel out, are added to what is there, and
// count for `bloomSpread` of it.
const blur = (up) => /* wgsl */ `${COMMON}
override SPREAD: f32 = 1.0;
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var soft: sampler;
${up ? '@group(0) @binding(2) var<uniform> look: Look;' : ''}

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let d = SPREAD / vec2f(textureDimensions(src));
  var c = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, soft, in.uv + d * vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0), 0.0).rgb;
  }
  return vec4f(c * 0.25${up ? ' * look.bloomSpread' : ''}, 1.0);
}
`;

// The picture as it goes to the screen. The scene is read unfiltered, so a jolt or a wobble moves whole pixels and blurs none; only the
// glow and the vignette are smooth. Its numbers of P are the pipeline's own constants, `FINAL_KNOBS` in src/postlook.js, which says why.
// Beside them, how much of the screen's motion the player allows (`motion` in `draw`): it is
// changed seldom, on the settings screen, and as a constant it multiplies out at 1, so the picture
// at full motion is the picture as it was before it was asked.
const FINAL = /* wgsl */ `${COMMON}
${[...Object.keys(FINAL_KNOBS), 'motion'].map((k) => `override ${k}: f32;`).join('\n')}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var sceneTex: texture_2d<f32>;
@group(0) @binding(2) var glowTex: texture_2d<f32>;
@group(0) @binding(3) var hudTex: texture_2d<f32>;
@group(0) @binding(4) var hard: sampler;
@group(0) @binding(5) var soft: sampler;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let centre = in.uv - 0.5;
  var px = in.uv * frame.res;
  // Under water the picture wobbles and its colour splits, as much as the screen's motion allows;
  // the tint below is how the player knows they are under, and is the same at every motion.
  px += frame.wet * motion * wobble * vec2f(sin(px.y * 0.09 + frame.time * 2.1), cos(px.x * 0.07 + frame.time * 1.7));
  // The jolt changes direction every frame, which is what makes it a shake and not a slide.
  px += frame.shake * jolt * vec2f(sin(frame.time * 113.0), cos(frame.time * 157.0));
  let uv = px / frame.res;

  let scene = textureSampleLevel(sceneTex, hard, uv, 0.0);
  var col = scene.rgb;
  let part = (frame.shake * fringe + frame.wet * motion * fringeWet) * frame.fringe;
  if (part > 0.01) {
    // Red and blue part ways from the middle outwards, as they do at the edge of a cheap lens.
    let off = centre * 2.0 * part / frame.res;
    col.r = textureSampleLevel(sceneTex, hard, uv + off, 0.0).r;
    col.b = textureSampleLevel(sceneTex, hard, uv - off, 0.0).b;
  }
  col /= mix(1.0, max(1.0, max(col.r, max(col.g, col.b))), hold);
  if (frame.bloom > 0.0) {
    let glow = textureSampleLevel(glowTex, soft, uv, 0.0).rgb;
    col = col * (1.0 - soften * frame.wet * frame.bloom) + glow * bloom * frame.bloom * scene.a;
  }
  // Under the liquid the player's head is in: water's cool as it has always been, or, where some of it is yellow or green, the three blended by
  // their shares. The first branch is the one that was there, left as it was written.
  if (frame.yellow + frame.green > 0.0) {
    let cool = vec3f(coolR, coolG, coolB) * (1.0 - frame.yellow - frame.green) + vec3f(coolYellowR, coolYellowG, coolYellowB) * frame.yellow + vec3f(coolGreenR, coolGreenG, coolGreenB) * frame.green;
    col *= mix(vec3f(1.0), cool, frame.wet);
  } else {
    col *= mix(vec3f(1.0), vec3f(coolR, coolG, coolB), frame.wet);
  }

  let edge = smoothstep(0.35, 1.0, length(centre * vec2f(1.0, 0.8)) * 1.6);
  // In day the corners darken less, by the share of the view in it.
  col *= 1.0 - (mix(vignette, dayVignette, frame.day) + vignetteWet * frame.wet) * edge;
  // A grain of noise under one step of the screen's colour, to break the bands a slow
  // gradient of light would otherwise show in the dark.
  let n = fract(sin(dot(in.pos.xy, vec2f(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;

  // The readouts go on last and are touched by nothing above.
  let hud = textureSampleLevel(hudTex, hard, in.uv, 0.0);
  return vec4f(hud.rgb + col * (1.0 - hud.a), 1.0);
}
`;

// `level` is the level being played, its tiles and its size; `useLevel(level)` on what this gives back is
// handed another level's when one is chosen, after the liquid has been reset for it (the memory of wetness and the map of what
// lets light through are a texel a cell of the liquid's grid, and bound to the grid the liquid has).
export async function createPost(liquid, layers, level) {
  let size = level?.size;
  if (!Number.isInteger(size?.gw) || !Number.isInteger(size?.gh)) throw new Error('The post pass is made for a level and its size, and was given none.');
  const device = liquid.device;
  // The memory of wetness needs the liquid's grid; a liquid that does not hand it out leaves the memory out.
  const memory = !!liquid.gridBuffer;
  if (!device || !liquid.offscreen || !liquid.mask) return null;
  const ctx = layers.screen.getContext('webgpu');
  if (!ctx) return null;
  const screenFormat = navigator.gpu.getPreferredCanvasFormat();
  const W = layers.back.width;
  const H = layers.back.height;
  // The sizes of the textures are said in src/postlook.js. The scene and the glow hold light brighter than white, which is what
  // there is to bleed.
  const sizes = sizesOf(W, H);
  const { w: LW, h: LH } = sizes.light;
  const HDR = 'rgba16float';

  // Anything wrong in what follows is caught here, so the game falls back to stacked layers
  // rather than showing a broken picture over them.
  device.pushErrorScope('validation');

  const module = (code, label) => {
    const m = device.createShaderModule({ code, label });
    m.getCompilationInfo().then((info) => {
      for (const msg of info.messages) if (msg.type === 'error') console.error(`${label}:${msg.lineNum}: ${msg.message}`);
    });
    return m;
  };
  const described = (m, label, formats, { blend, constants } = {}) => ({
    label,
    layout: 'auto',
    vertex: { module: m, entryPoint: 'vs' },
    fragment: { module: m, entryPoint: 'fs', constants, targets: formats.map((format) => ({ format, blend })) },
    primitive: { topology: 'triangle-list' },
  });
  const pipeline = (code, label, formats, options) => device.createRenderPipelineAsync(described(module(code, label), label, formats, options));
  // The last pass's numbers of P as its constants, and the same as text, to see when one has changed.
  const finalModule = module(FINAL, 'post final');
  let finalSaid = JSON.stringify(finalConstants(1));
  const adding = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  // The memory of wetness and the mist are one number a texel, each kept between frames.
  const ONE = 'r16float';
  let [shadow, edge, light, wetPipe, mistPipe, scene, bright, down, up, final] = await Promise.all([
    pipeline(SHADOW, 'post shadow', [HDR]),
    pipeline(EDGE, 'post edge', [HDR]),
    pipeline(LIGHT, 'post light', [HDR, HDR]),
    pipeline(WET, 'post wet', [ONE]),
    pipeline(MIST, 'post mist', [ONE]),
    pipeline(SCENE, 'post scene', [HDR]),
    pipeline(BRIGHT, 'post bright', [HDR]),
    pipeline(blur(false), 'post down', [HDR], { constants: { SPREAD: 1 } }),
    pipeline(blur(true), 'post up', [HDR], { blend: adding, constants: { SPREAD: 0.5 } }),
    device.createRenderPipelineAsync(described(finalModule, 'post final', [screenFormat], { constants: JSON.parse(finalSaid) })),
  ]);

  const texture = (w, h, format, usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING) =>
    device.createTexture({ size: [Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))], format, usage });
  // The 2D layers are copied up every frame, which a texture must be a render target to accept.
  const upload = (canvas) => {
    const tex = texture(W, H, 'rgba8unorm', GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING);
    return { canvas, tex, view: tex.createView() };
  };
  const back = upload(layers.back);
  const front = upload(layers.front);
  const hud = upload(layers.hud);
  const water = liquid.offscreen();
  const reachView = texture(sizes.shadow.w, sizes.shadow.h, HDR).createView();
  const shadowView = texture(sizes.shadow.w, sizes.shadow.h, HDR).createView();
  const lightView = texture(LW, LH, HDR).createView();
  const shaftView = texture(LW, LH, HDR).createView();
  const sceneView = texture(W, H, HDR).createView();
  const glow = sizes.glow.map(({ w, h }) => texture(w, h, HDR).createView());
  // Each is a pair, read from one and written to the other, turn about. The memory can be copied
  // out, for a tool to see that it is wet where water has been and empty after a restart. The memory
  // is a texel a cell of the grid, so it is made again for a level of another size (`useLevel`); the mist is
  // the screen's, and is not.
  const kept = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC;
  let wetTex = null;
  let wetViews = null;
  const mistViews = [0, 1].map(() => texture(LW, LH, ONE).createView());

  // Which cells light passes, a byte a cell like the mask: 1 for glass, 2 for a grate, and
  // nothing for everything else. Neither ever moves, so this is written once for each level, from
  // the tiles of the level being played (`useLevel`), and again whenever another is chosen;
  // everything that moves is in the mask, which the liquid keeps up to date.
  let seeTex = null;
  let seeView = null;
  const SEE_USAGE = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC;
  // What is bound to the memory, the map of what lets light through and the liquid's grid and mask: made again with them.
  let rebind = () => {};
  function useLevel(next) {
    const to = next?.size;
    if (!Number.isInteger(to?.gw) || !Number.isInteger(to?.gh)) throw new Error('The post pass was handed a level with no size.');
    const have = liquid.size;
    if (have && (have.gw !== to.gw || have.gh !== to.gh)) throw new Error(`The post pass was handed a level of ${to.gw} by ${to.gh} cells while the liquid is made for ${have.gw} by ${have.gh}: reset the liquid for the level first.`);
    size = to;
    if (!seeTex || to.gw !== seeTex.width || to.gh !== seeTex.height) {
      seeTex?.destroy();
      wetTex?.forEach((t) => t.destroy());
      seeTex = texture(to.gw, to.gh, 'r8uint', SEE_USAGE);
      seeView = seeTex.createView();
      wetTex = [0, 1].map(() => texture(to.gw, to.gh, ONE, kept));
      wetViews = wetTex.map((t) => t.createView());
    }
    device.queue.writeTexture({ texture: seeTex }, seeThrough(next.tiles, to), { bytesPerRow: to.gw }, { width: to.gw, height: to.gh });
    rebind();
  }

  // The scene reads the liquid's grid to know which liquid it is looking through; a liquid that does not hand its grid out is read as water.
  const spare = device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE });
  const soft = device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' });
  const hard = device.createSampler({ magFilter: 'nearest', minFilter: 'nearest' });
  // The memory of the frame and the arrays it fills (the Frame, Sky and Look uniforms and the lights) are src/postlook.js's: this
  // makes a buffer for each and writes it every frame, as a box's light and a number of the panel are live.
  const lookState = createLookState(W, H, { memory });
  const frameBuf = device.createBuffer({ size: FRAME_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const lightBuf = device.createBuffer({ size: LIGHTS_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const skyBuf = device.createBuffer({ size: SKY_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const lookBuf = device.createBuffer({ size: LOOK_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  const bind = (pipe, resources) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })),
    });

  // How much of each part of the look is being done now, and whether the mist and the memory are to be started again, are
  // `lookState`'s. Which of each pair of textures holds the latest is this pass's.
  const { mix } = lookState;
  let wetAt = 0;
  let mistAt = 0;
  const forget = lookState.forget;
  // The level's restart resets the liquid, and the pass is told of it by wrapping that one call:
  // nothing in what `draw` is given says that the level has begun again, and the picture's clock
  // runs straight on through a restart. A clock that does go back is taken as a restart too.
  if (typeof liquid.reset === 'function') {
    const resetLiquid = liquid.reset;
    liquid.reset = function (...args) {
      forget();
      return resetLiquid.apply(this, args);
    };
  }
  // The GPU's own time for this pass and for the liquid's steps, where the device can time itself:
  // the liquid's compute passes are timed by wrapping its own call to step, as its reset is above.
  const gpuTime = createGpuTime(device);
  if (gpuTime && typeof liquid.step === 'function') liquid.step = gpuTime.around(liquid.step);
  // One draw of a whole target: where it goes, with what, whether what is there is kept, and
  // whether it is needed at all this frame.
  const glowing = () => mix.bloom > 0;
  // The pairs' stages read from the one that holds the latest, so each has a group for either,
  // and the scene one for each way the two pairs can stand.
  // What reads the level's memory, its map of what lets light through or the liquid's grid and mask is bound again
  // when a level is handed on (`useLevel`), after the liquid has been made for it.
  let wetGroups = [];
  let sceneGroups = [];
  let shadowGroup = null;
  let lightGroup = null;
  rebind = () => {
    wetGroups = memory ? wetViews.map((v) => bind(wetPipe, [frameBuf, liquid.gridBuffer, v, soft, lookBuf])) : [];
    sceneGroups = wetViews.map((w) =>
      mistViews.map((m) => bind(scene, [frameBuf, back.view, water.color, water.lens, front.view, lightView, soft, shaftView, lightBuf, w, m, liquid.mask, lookBuf, liquid.gridBuffer ?? spare])),
    );
    shadowGroup = bind(shadow, [frameBuf, lightBuf, liquid.mask, seeView, lookBuf]);
    lightGroup = bind(light, [frameBuf, lightBuf, shadowView, liquid.mask, seeView, lookBuf, skyBuf]);
  };
  useLevel(level);
  const mistGroups = mistViews.map((v) => bind(mistPipe, [frameBuf, water.lens, v, soft, lookBuf]));
  const stages = [
    { pass: shadow, to: [reachView], group: () => shadowGroup, when: () => lookState.rows.length > 0 },
    { pass: edge, to: [shadowView], group: bind(edge, [reachView, lookBuf]), when: () => lookState.rows.length > 0 },
    { pass: light, to: [lightView, shaftView], group: () => lightGroup },
    { pass: wetPipe, to: () => [wetViews[1 - wetAt]], group: () => wetGroups[wetAt], when: () => memory && mix.damp > 0, done: () => (wetAt = 1 - wetAt) },
    { pass: mistPipe, to: () => [mistViews[1 - mistAt]], group: () => mistGroups[mistAt], when: () => mix.mist > 0, done: () => (mistAt = 1 - mistAt) },
    { pass: scene, to: [sceneView], group: () => sceneGroups[wetAt][mistAt] },
    { pass: bright, to: [glow[0]], group: bind(bright, [frameBuf, sceneView, soft, lookBuf]), when: glowing },
    ...[0, 1, 2].map((i) => ({ pass: down, to: [glow[i + 1]], group: bind(down, [glow[i], soft]), when: glowing })),
    ...[3, 2, 1].map((i) => ({ pass: up, to: [glow[i - 1]], group: bind(up, [glow[i], soft, lookBuf]), keep: true, when: glowing })),
  ];
  const finalBound = () => bind(final, [frameBuf, sceneView, glow[0], hud.view, hard, soft]);
  let finalGroup = finalBound();

  ctx.configure({ device, format: screenFormat, alphaMode: 'opaque' });
  const wrong = await device.popErrorScope();
  if (wrong) throw new Error(wrong.message);

  for (const id of ['back', 'water', 'front', 'hud']) layers[id].hidden = true;
  layers.screen.hidden = false;

  // The most texture reads a frame can cost at a tier, by arithmetic from the stages above (`ceilingOf` in src/postlook.js). The
  // figures in the header are this at 960 by 540.
  const ceiling = (tier) => ceilingOf(tier, { W, H, LW, LH, size, memory, screenW: layers.screen.width, screenH: layers.screen.height });

  // How wet the memory is, copied back from the GPU: the sum over every cell, how many cells are
  // more than a tenth wet, and the wettest, over the whole level or over a box of cells given as
  // [x0, y0, x1, y1]. For a tool, to see it fill and dry and be forgotten.
  async function wetness(box) {
    const wetRow = Math.ceil((size.gw * 2) / 256) * 256;
    const out = device.createBuffer({ size: wetRow * size.gh, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const enc = device.createCommandEncoder();
    enc.copyTextureToBuffer({ texture: wetTex[wetAt] }, { buffer: out, bytesPerRow: wetRow }, [size.gw, size.gh]);
    device.queue.submit([enc.finish()]);
    await out.mapAsync(GPUMapMode.READ);
    const raw = new Uint16Array(out.getMappedRange());
    const totals = wetTotals((x, y) => raw[(y * wetRow) / 2 + x], size, box);
    out.unmap();
    out.destroy();
    return { ...totals, fresh: lookState.wetFresh };
  }

  // For a tool or the console: `pin` holds the pass at a tier whatever `draw` is asked for
  // (the address's `tier=1` sets it from the start), and the rest is there to be read.
  // `forgot` counts the times the mist and the memory have been started again.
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
      const row = Math.ceil(size.gw / 256) * 256;
      const out = device.createBuffer({ size: row * size.gh, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      const enc = device.createCommandEncoder();
      enc.copyTextureToBuffer({ texture: seeTex }, { buffer: out, bytesPerRow: row }, [size.gw, size.gh]);
      device.queue.submit([enc.finish()]);
      await out.mapAsync(GPUMapMode.READ);
      const raw = new Uint8Array(out.getMappedRange());
      const cells = new Uint8Array(size.gw * size.gh);
      for (let y = 0; y < size.gh; y++) cells.set(raw.subarray(y * row, y * row + size.gw), y * size.gw);
      out.unmap();
      out.destroy();
      return cells;
    },
    get forgot() {
      return lookState.forgotten;
    },
  };
  globalThis.sluicePost = hook;

  const fill = (enc, { pass: pipe, to, group, keep, done }, timestampWrites = null) => {
    const pass = enc.beginRenderPass({
      colorAttachments: (typeof to === 'function' ? to() : to).map((view) => ({
        view,
        clearValue: { r: 0, g: 0, b: 0, a: 1 },
        loadOp: keep ? 'load' : 'clear',
        storeOp: 'store',
      })),
      ...(timestampWrites ? { timestampWrites } : {}),
    });
    pass.setPipeline(pipe);
    pass.setBindGroup(0, typeof group === 'function' ? group() : group);
    pass.draw(3);
    pass.end();
    done?.();
  };

  // One frame: the layers copied up, what the frame is worked out by src/postlook.js (the tier and how far each part of the look has
  // come, which lights cast, the three uniforms and the lights), written to the buffers, then each stage drawn.
  function draw(args) {
    const { cam, time } = args;
    for (const layer of [back, front, hud]) {
      device.queue.copyExternalImageToTexture({ source: layer.canvas }, { texture: layer.tex, premultipliedAlpha: true }, [W, H]);
    }
    lookState.step(args, { now: performance.now(), pin: hook.pin });
    hook.tier = lookState.tier;
    device.queue.writeBuffer(frameBuf, 0, lookState.frame.data);
    device.queue.writeBuffer(skyBuf, 0, lookState.sky.data);
    device.queue.writeBuffer(lightBuf, 0, lookState.lights);
    device.queue.writeBuffer(lookBuf, 0, lookState.look.data);
    // A number of the last pass's changed (in the tuning panel) makes its pipeline again, now.
    const said = JSON.stringify(finalConstants(lookState.motion));
    if (said !== finalSaid) {
      finalSaid = said;
      final = device.createRenderPipeline(described(finalModule, 'post final', [screenFormat], { constants: finalConstants(lookState.motion) }));
      finalGroup = finalBound();
    }
    water.draw(cam.x, cam.y, time);

    const enc = device.createCommandEncoder();
    // Each stage timed, where it can be.
    for (const stage of stages) if (!stage.when || stage.when()) fill(enc, stage, gpuTime?.pass());
    fill(enc, { pass: final, to: [ctx.getCurrentTexture().createView()], group: finalGroup }, gpuTime?.pass());
    const timed = gpuTime?.finish(enc);
    device.queue.submit([enc.finish()]);
    timed?.();
    lookState.finish();
  }

  // `reset` starts the mist and the memory of wetness again, for a caller that knows the level
  // has restarted; wrapping the liquid's reset above does the same for today's caller.
  // `gpu()` is the GPU's time, `{ post, liquid, now }` in milliseconds as src/gputime.js reads it,
  // or `{ none }` saying why there is none.
  const gpu = () => (gpuTime ? (gpuTime.read() ?? { none: 'waiting for the first reading' }) : { none: 'not offered by this adapter' });
  return { draw, reset: forget, useLevel, gpu };
}
