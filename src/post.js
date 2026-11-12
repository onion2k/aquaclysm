// The last pass: the back layer, the liquid, the front layer and the readouts put together
// into one picture, with light, glow and whatever the lens does. Without it the four layers
// are simply stacked, which is what `createPost` returning null means.
//
// `layers` is { back, water, front, hud, screen }, the page's canvases. `draw` is given
// { cam, time, lights, lightCount, shake, wet }: the camera's view, the game's clock, the
// lights from lights.js, the camera's shake from 0 to 1, and how far under the player is.
//
// The picture is made in four stages, each as small as it can be and still look right:
//
//   light   every light summed into a texture a third of the game's size. Light is smooth, so
//           it does not need more, and the loop over the lights runs for one pixel in nine.
//   scene   at the game's own 480 by 270: the back layer seen through the liquid (bent, tinted
//           by depth, with caustics), the liquid, then the front layer, all lit. Offsets are
//           whole pixels and nothing is filtered, so the drawing stays hard-edged.
//   glow    what is bright in the scene, halved four times and added back up: a wide soft
//           bloom for four taps a pixel at sizes that shrink to nothing.
//   final   at the screen's size: the scene, jolted and fringed by the shake, softened and
//           cooled as the player goes under, plus the glow and a vignette, then the readouts.
//
// A screen pixel costs three texture samples (five while shaking or under water); a scene
// pixel, of which there are a quarter as many, costs four, or six where there is liquid.
import { MAX_LIGHTS, LIGHT_FLOATS } from './lights.js';

// Every number that shapes the look. Lengths are game pixels, colours are red, green, blue.
const P = {
  // The cave with no light on it. Cool, and never so dark that a platform is lost.
  ambient: [0.37, 0.41, 0.66],
  // The same once the player is fully under: less red, more blue.
  ambientWet: [0.5, 0.62, 0.95],
  // A light reaches this many times its stated radius, fading smoothly to nothing there.
  reach: 2.0,
  // How much of a light's strength arrives, and how much more in a small hot core around it.
  lightGain: 0.8,
  coreGain: 0.15,
  coreSize: 0.3,
  // Light past full strength is eased off towards this much more, so that two lights on one
  // thing do not bleach it.
  headroom: 0.8,
  // How much of the light is seen in the air itself, whatever it falls on. The cave's walls
  // are nearly black, and without this a lamp in front of one would light nothing.
  haze: 0.08,
  // The light texture is the game's size divided by this.
  lightScale: 3,

  // The liquid as a lens. How far, in pixels, the standing shimmer and a fast current each
  // shift what is seen through it, and how much further red is thrown than green and blue.
  shimmer: 1.5,
  shimmerRate: 1.6,
  drag: 0.012,
  disperse: 1.7,
  // What the liquid lets through of the wall behind it, at the surface and at the bottom.
  shallow: [0.78, 0.98, 1.08],
  deep: [0.3, 0.5, 0.9],
  // How much of the liquid's own colour covers what is behind: body at the surface, body
  // at depth, the pale band and broken water, the surface line, and loose droplets.
  bodyTop: 0.34,
  bodyDeep: 0.6,
  foam: 0.72,
  crest: 1,
  spray: 0.85,
  // Caustics: bright wandering lines on the wall behind the liquid, fading with depth and
  // gone from water moving faster than `causticStill` pixels a second, where they read as noise.
  caustic: [0.2, 0.42, 0.5],
  causticSize: 0.23,
  causticRate: 0.9,
  causticStill: 110,
  // The liquid gives a little light of its own, so it reads in the dark, and its surface line
  // and foam take extra from the lights so that they are what the glow picks up.
  waterGlow: [0.1, 0.18, 0.28],
  crestShine: 1.35,

  // Glow. Anything brighter than `threshold` bleeds, coming in fully over `knee` above it.
  threshold: 0.85,
  knee: 0.6,
  bloom: 0.48,
  // How much each wider level of the glow counts against the one below it.
  bloomSpread: 0.85,
  // How much of the way a colour brighter than white is brought back to its own hue rather
  // than left to wash out. The glow carries what is lost.
  hold: 0.85,

  // Shake, at full strength: the jolt, and how far red and blue part at the screen's edge.
  jolt: 0.8,
  fringe: 1.6,
  // Under water, at full depth: a slow wobble, a little fringing, how much of the sharp
  // picture gives way to its own blur, and the tint over everything.
  wobble: 0.5,
  fringeWet: 0.45,
  soften: 0.26,
  softenFeed: 0.3,
  cool: [0.8, 0.98, 1.1],
  // The vignette: how dark the corners go, and how much more under water.
  vignette: 0.36,
  vignetteWet: 0.12,
};

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const v3 = (c) => `vec3f(${c.map(f).join(', ')})`;

const COMMON = /* wgsl */ `
struct Frame { cam: vec2f, res: vec2f, time: f32, shake: f32, wet: f32, lightCount: u32 };
struct Light { pos: vec2f, radius: f32, strength: f32, color: vec3f, spare: f32 };
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex
fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1));
  return V(vec4f(p, 0.0, 1.0), vec2f(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5));
}
`;

// The light falling on every part of the view: the ambient, and each light fading smoothly to
// nothing at its reach, with a hotter core so that the lamp itself is what glows.
const LIGHT = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> lights: array<Light, ${MAX_LIGHTS}>;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let wp = frame.cam + in.uv * frame.res;
  var sum = mix(${v3(P.ambient)}, ${v3(P.ambientWet)}, frame.wet);
  for (var i = 0u; i < frame.lightCount; i++) {
    let l = lights[i];
    let d = distance(wp, l.pos) / (l.radius * ${f(P.reach)});
    if (d >= 1.0) { continue; }
    let wide = 1.0 - d * d;
    let core = max(0.0, 1.0 - d / ${f(P.coreSize)});
    sum += l.color * l.strength * (${f(P.lightGain)} * wide * wide + ${f(P.coreGain)} * core * core);
  }
  sum = min(sum, vec3f(1.0)) + ${f(P.headroom)} * (1.0 - exp(-max(sum - 1.0, vec3f(0.0)) / ${f(P.headroom)}));
  return vec4f(sum, 1.0);
}
`;

// The picture at the game's own size, lit. Everything is read at whole pixels, so nothing
// drawn is blurred; only the light, which is sampled smoothly, varies within a flat colour.
const SCENE = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var backTex: texture_2d<f32>;
@group(0) @binding(2) var waterTex: texture_2d<f32>;
@group(0) @binding(3) var lensTex: texture_2d<f32>;
@group(0) @binding(4) var frontTex: texture_2d<f32>;
@group(0) @binding(5) var lightTex: texture_2d<f32>;
@group(0) @binding(6) var soft: sampler;

// Two bent wave trains crossed: where their product passes through nothing there is a thin
// bright line, and the lines wander as the trains slide past each other.
fn caustic(wp: vec2f, t: f32) -> f32 {
  let p = wp * ${f(P.causticSize)};
  let a = sin(p.x + 1.9 * sin(p.y * 0.61 + t * 1.1) + t * 0.7);
  let b = sin(p.y * 1.13 + 1.9 * sin(p.x * 0.53 - t * 0.9) - t * 0.5);
  return step(abs(a * b), 0.11);
}

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let p = vec2i(in.pos.xy);
  let top = vec2i(frame.res) - vec2i(1);
  let wp = floor(in.pos.xy) + frame.cam;
  let light = textureSampleLevel(lightTex, soft, in.uv, 0.0).rgb;
  let lens = textureLoad(lensTex, p, 0);
  var under: vec3f;
  if (lens.a < 0.1) {
    under = textureLoad(backTex, p, 0).rgb * light;
  } else {
    let vel = (lens.rg - 0.5) * 800.0;
    let depth = lens.b;
    let t = frame.time * ${f(P.shimmerRate)};
    // The shimmer is tied to the level, not the screen, so it does not slide as the camera moves.
    let wave = vec2f(
      sin(wp.y * 0.21 + t * 2.3) + 0.6 * sin(wp.y * 0.083 - t * 1.3 + wp.x * 0.05),
      0.7 * sin(wp.x * 0.17 + t * 1.9)
    );
    let bend = wave * ${f(P.shimmer)} + vel * ${f(P.drag)};
    let q = clamp(p + vec2i(round(bend)), vec2i(0), top);
    let qr = clamp(p + vec2i(round(bend * ${f(P.disperse)})), vec2i(0), top);
    var wall = textureLoad(backTex, q, 0).rgb;
    wall.r = textureLoad(backTex, qr, 0).r;
    wall *= mix(${v3(P.shallow)}, ${v3(P.deep)}, depth);
    let lit = light + ${v3(P.waterGlow)};
    let still = 1.0 - smoothstep(${f(P.causticStill * 0.3)}, ${f(P.causticStill)}, length(vel));
    let lines = caustic(wp + bend, frame.time * ${f(P.causticRate)}) * (1.0 - 0.75 * depth) * still;
    wall = (wall + ${v3(P.caustic)} * lines) * lit;

    var cover = mix(${f(P.bodyTop)}, ${f(P.bodyDeep)}, depth);
    var shine = 1.0;
    if (lens.a < 0.4) { cover = ${f(P.spray)}; shine = ${f(P.crestShine)}; }
    else if (lens.a > 0.9) { cover = ${f(P.crest)}; shine = ${f(P.crestShine)}; }
    else if (lens.a > 0.6) { cover = ${f(P.foam)}; shine = ${f(0.5 + P.crestShine / 2)}; }
    let water = textureLoad(waterTex, p, 0).rgb * lit * shine;
    under = mix(wall, water, cover);
  }
  let front = textureLoad(frontTex, p, 0);
  let air = max(light - mix(${v3(P.ambient)}, ${v3(P.ambientWet)}, frame.wet), vec3f(0.0)) * ${f(P.haze)};
  return vec4f(front.rgb * light + under * (1.0 - front.a) + air, 1.0);
}
`;

// What is bright enough to bleed, at half size. Under water everything is let through a
// little, so that the glow carries a blur of the whole picture for the final pass to mix in.
const BRIGHT = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var soft: sampler;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let d = 1.0 / vec2f(textureDimensions(src));
  var c = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, soft, in.uv + d * vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0), 0.0).rgb;
  }
  c *= 0.25;
  let peak = max(c.r, max(c.g, c.b));
  let keep = max(smoothstep(${f(P.threshold)}, ${f(P.threshold + P.knee)}, peak), frame.wet * ${f(P.softenFeed)});
  return vec4f(c * keep, 1.0);
}
`;

// Four smooth taps around the pixel. Going down a size they are a texel out and average
// sixteen texels; coming back up they are half a texel out, and are added to what is there.
const BLUR = /* wgsl */ `${COMMON}
override SPREAD: f32 = 1.0;
override GAIN: f32 = 1.0;
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var soft: sampler;

@fragment
fn fs(in: V) -> @location(0) vec4f {
  let d = SPREAD / vec2f(textureDimensions(src));
  var c = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, soft, in.uv + d * vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0), 0.0).rgb;
  }
  return vec4f(c * 0.25 * GAIN, 1.0);
}
`;

// The picture as it goes to the screen. The scene is read unfiltered, so a jolt or a wobble
// moves whole pixels and blurs none; only the glow and the vignette are smooth.
const FINAL = /* wgsl */ `${COMMON}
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
  px += frame.wet * ${f(P.wobble)} * vec2f(sin(px.y * 0.09 + frame.time * 2.1), cos(px.x * 0.07 + frame.time * 1.7));
  // The jolt changes direction every frame, which is what makes it a shake and not a slide.
  px += frame.shake * ${f(P.jolt)} * vec2f(sin(frame.time * 113.0), cos(frame.time * 157.0));
  let uv = px / frame.res;

  var col = textureSampleLevel(sceneTex, hard, uv, 0.0).rgb;
  let part = frame.shake * ${f(P.fringe)} + frame.wet * ${f(P.fringeWet)};
  if (part > 0.01) {
    // Red and blue part ways from the middle outwards, as they do at the edge of a cheap lens.
    let off = centre * 2.0 * part / frame.res;
    col.r = textureSampleLevel(sceneTex, hard, uv + off, 0.0).r;
    col.b = textureSampleLevel(sceneTex, hard, uv - off, 0.0).b;
  }
  col /= mix(1.0, max(1.0, max(col.r, max(col.g, col.b))), ${f(P.hold)});
  let glow = textureSampleLevel(glowTex, soft, uv, 0.0).rgb;
  col = col * (1.0 - ${f(P.soften)} * frame.wet) + glow * ${f(P.bloom)};
  col *= mix(vec3f(1.0), ${v3(P.cool)}, frame.wet);

  let edge = smoothstep(0.35, 1.0, length(centre * vec2f(1.0, 0.8)) * 1.6);
  col *= 1.0 - (${f(P.vignette)} + ${f(P.vignetteWet)} * frame.wet) * edge;
  // A grain of noise under one step of the screen's colour, to break the bands a slow
  // gradient of light would otherwise show in the dark.
  let n = fract(sin(dot(in.pos.xy, vec2f(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;

  // The readouts go on last and are touched by nothing above.
  let hud = textureSampleLevel(hudTex, hard, in.uv, 0.0);
  return vec4f(hud.rgb + col * (1.0 - hud.a), 1.0);
}
`;

export async function createPost(liquid, layers) {
  const device = liquid.device;
  if (!device || !liquid.offscreen) return null;
  const ctx = layers.screen.getContext('webgpu');
  if (!ctx) return null;
  const screenFormat = navigator.gpu.getPreferredCanvasFormat();
  const W = layers.back.width;
  const H = layers.back.height;
  // The scene and the glow hold light brighter than white, which is what there is to bleed.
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
  const pipeline = (code, label, format, { blend, constants } = {}) => {
    const m = module(code, label);
    return device.createRenderPipelineAsync({
      label,
      layout: 'auto',
      vertex: { module: m, entryPoint: 'vs' },
      fragment: { module: m, entryPoint: 'fs', constants, targets: [{ format, blend }] },
      primitive: { topology: 'triangle-list' },
    });
  };
  const adding = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const [light, scene, bright, down, up, final] = await Promise.all([
    pipeline(LIGHT, 'post light', HDR),
    pipeline(SCENE, 'post scene', HDR),
    pipeline(BRIGHT, 'post bright', HDR),
    pipeline(BLUR, 'post down', HDR, { constants: { SPREAD: 1, GAIN: 1 } }),
    pipeline(BLUR, 'post up', HDR, { blend: adding, constants: { SPREAD: 0.5, GAIN: P.bloomSpread } }),
    pipeline(FINAL, 'post final', screenFormat),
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
  const lightView = texture(W / P.lightScale, H / P.lightScale, HDR).createView();
  const sceneView = texture(W, H, HDR).createView();
  const glow = [2, 4, 8, 16].map((n) => texture(W / n, H / n, HDR).createView());

  const soft = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const hard = device.createSampler({ magFilter: 'nearest', minFilter: 'nearest' });
  const frameData = new ArrayBuffer(32);
  const frameF = new Float32Array(frameData);
  const frameU = new Uint32Array(frameData);
  const frameBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const lightBuf = device.createBuffer({ size: MAX_LIGHTS * LIGHT_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  const bind = (pipe, resources) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })),
    });
  // One draw of the whole target: where it goes, with what, and whether what is there is kept.
  const stages = [
    { pipe: light, to: lightView, group: bind(light, [frameBuf, lightBuf]) },
    { pipe: scene, to: sceneView, group: bind(scene, [frameBuf, back.view, water.color, water.lens, front.view, lightView, soft]) },
    { pipe: bright, to: glow[0], group: bind(bright, [frameBuf, sceneView, soft]) },
    ...[0, 1, 2].map((i) => ({ pipe: down, to: glow[i + 1], group: bind(down, [glow[i], soft]) })),
    ...[3, 2, 1].map((i) => ({ pipe: up, to: glow[i - 1], group: bind(up, [glow[i], soft]), keep: true })),
  ];
  const finalGroup = bind(final, [frameBuf, sceneView, glow[0], hud.view, hard, soft]);

  ctx.configure({ device, format: screenFormat, alphaMode: 'opaque' });
  const wrong = await device.popErrorScope();
  if (wrong) throw new Error(wrong.message);

  for (const id of ['back', 'water', 'front', 'hud']) layers[id].hidden = true;
  layers.screen.hidden = false;

  const fill = (enc, { pipe, to, group, keep }) => {
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: to, clearValue: { r: 0, g: 0, b: 0, a: 1 }, loadOp: keep ? 'load' : 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(pipe);
    pass.setBindGroup(0, group);
    pass.draw(3);
    pass.end();
  };

  function draw({ cam, time, lights, lightCount, shake, wet }) {
    for (const layer of [back, front, hud]) {
      device.queue.copyExternalImageToTexture({ source: layer.canvas }, { texture: layer.tex, premultipliedAlpha: true }, [W, H]);
    }
    frameF[0] = cam.x;
    frameF[1] = cam.y;
    frameF[2] = W;
    frameF[3] = H;
    frameF[4] = time;
    frameF[5] = Math.max(0, Math.min(1, shake || 0));
    frameF[6] = Math.max(0, Math.min(1, wet || 0));
    frameU[7] = Math.max(0, Math.min(MAX_LIGHTS, lightCount | 0));
    device.queue.writeBuffer(frameBuf, 0, frameData);
    device.queue.writeBuffer(lightBuf, 0, lights);
    water.draw(cam.x, cam.y, time);

    const enc = device.createCommandEncoder();
    for (const stage of stages) fill(enc, stage);
    fill(enc, { pipe: final, to: ctx.getCurrentTexture().createView(), group: finalGroup });
    device.queue.submit([enc.finish()]);
  }

  return { draw };
}
