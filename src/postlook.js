// What the post pass's picture is made of that is not WebGPU: the numbers that shape the look (`P`), the uniform of them the shaders
// read (`LOOK`) and where each lies in it, the last pass's constants, the sizes of its textures, and the arithmetic of a frame: which
// lights cast, how far each part of the look has been eased towards its tier, when the memory of wetness and the mist are started
// again, and the three arrays a frame fills (`Frame`, the lights and `Sky`). It names no device, texture, pipeline or bind group,
// reads no clock or browser global (the caller hands in the wall's clock) and imports nothing from src/post.js, so it loads in Node.
//
// `src/post.js`, the pass on WebGPU, reads it and re-exports `P` and `seeThrough`, so no importer of that file changes; and from
// part 6 of plans/webgl.md `src/postgl.js`, the same pass on WebGL2, reads it too. That is why it is a file of its own: the two
// passes say their shaders twice, in WGSL and in GLSL, and say every number, layout and easing once, here. The arrays are laid out
// as WGSL lays out a struct, which is std140's layout where the two agree (a three-float colour on a boundary of four), so
// WebGL2 uploads the same bytes to a uniform block.
//
// What a frame needs is made by `createLookState(W, H, { memory })`: `step` is given what `draw` is given and the wall's clock, and
// leaves the arrays filled (`frame`, `sky` and `look`, each `{ data, f, u }`, and `lights`) with the tier, `mix` and `rows` worked
// out; the caller uploads them, draws, and says `finish()` once it has. The numbers of `P` are read at the frame they are written
// at, so the tuning panel changes the picture at the next one.
import { MAX_LIGHTS, LIGHT_FLOATS } from './lights.js';
import { GLASS, GRATE, CPT } from './level.js';
import { DAY, MAX_SKY } from './places.js';

// What each kind of tile does to light, where it would otherwise stop it: glass lets it all by
// (1) and a grate some of it (2). Every other solid tile stops it.
const SEE_THROUGH = [];
SEE_THROUGH[GLASS] = 1;
SEE_THROUGH[GRATE] = 2;

// Every number that shapes the look. Lengths are game pixels, colours are red, green, blue.
export const P = {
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

  // Shadows. At most this many lights cast one at a time, the most important first; a light
  // beyond that shines through the level as it did before there were shadows. The level
  // seldom has more than five lamps and the jet's flame near the screen at once.
  casters: 6,
  // The directions a casting light's reach is found in, all the way round. At the lamps'
  // full reach a direction is 3.4 pixels wide, about one texel of the light texture.
  shadowAngles: 256,
  // No shadow is looked for further from its light than this: the lamps reach 140 pixels.
  // A light that reaches further than this shines through the level beyond it.
  shadowReach: 144,
  // How far apart the level is looked at along a direction. A cell is two pixels, so this
  // misses nothing that lies across the ray; only a corner grazed by less than a cell.
  march: 2,
  // A light that starts inside something solid, as the jet's flame does on the ground, is
  // let out through this much of it before anything blocks it.
  escape: 12,
  // Light sinks this far into what blocks it, so that a wall's face is lit and its inside is
  // not, and in the air it ends over this much, so that the edge is not a hard step.
  sink: 14,
  edge: 2,
  // How dark a full shadow is: 1 leaves only the ambient and the lights that cast none.
  shadowDepth: 0.92,
  // How much of a light a grate lets through: it is bars, not a wall.
  grate: 0.55,
  // How much of a light ice lets through (a cell with the mask's ice bit): most of it, as glass
  // does, so a block of ice is not as dark as the rock. It moves, being melted, so it is read
  // from the mask and not from the tiles.
  iceLight: 0.8,
  // How ice is lit where it is drawn (a cell with the mask's ice bit): never darker than this, as
  // if it held a little light of its own, so that it reads as ice in the dark of the cave and is
  // not taken for wet rock; and it is not darkened and glossed as a wet solid is, though water has
  // been there. Under this it would be lit as a wall is, a lavender slab over bright water.
  iceLit: [0.72, 0.84, 0.96],
  // And never lit past this, so that a lamp, the flame or its own glow on it does not bleach it
  // into the glow: it keeps its edges and its rim against bright water beside it.
  iceMost: [0.95, 1.0, 1.05],
  // How much of the glow lands on ice: the bright water beside ice bleeds over it otherwise, and
  // washes a slab of it out to a faint sheen. Carried from the scene to the last pass in the
  // scene's alpha, which nothing else reads, so it costs no read.
  iceGlow: 0.3,
  // How far a casting light may move between two frames and still be taken for the same
  // light, so that it keeps its row: the jet's flame jumps eight pixels when the player turns.
  follow: 16,
  // How much more a light that already casts is worth when the casters are chosen, so that two
  // lights of about the same worth do not trade places from one frame to the next.
  casterHold: 1.5,
  // Shafts: how much of a casting light is seen in the air where it has passed an edge that
  // stopped the light beside it. How many directions either side are looked at for that edge
  // (each is 1.4 degrees), and how much further an edge counts as being for each step round,
  // at the last, which is what fades a shaft out sideways. A shaft starts this far past the
  // edge, and only where the light goes on at least the first of `shaftGap` past it, fully
  // at the second, so a flat floor or wall, which every direction meets alike, makes none.
  // `shaftAir` is how much of that is seen in all the air the light reaches, edge or none, so
  // that a shaft grows out of a faint cone of lit air rather than hanging in the dark, and a
  // shadow reads as a dark shape cut out of the cone. Both fall off as the light does.
  // Then how much a shaft varies from one direction to the next, as dust in a beam does, and
  // how fast that drifts.
  shaft: 0.26,
  shaftAir: 0.25,
  shaftWidth: 6,
  shaftTaper: 40,
  shaftStart: 4,
  shaftGap: [8, 30],
  streak: 0.4,
  streakRate: 0.25,

  // What each tier does of each part of the look, from 0 (none) to 1 (all): how many lights
  // cast, the wider edge of a shadow, shafts, the lens's bending and caustics, its splitting
  // of colour, the fringes of a shake or of being under water, and the glow. Tier 1 gives up
  // what costs most for what it shows: the fringes are two reads a screen pixel, the wide
  // edge two a light pixel a caster. Tier 0 keeps the lights and the level's shadows, which
  // are what make it a cave, the liquid's tint and the vignette.
  //
  // Then the water's own: its glints on the surface line and broken water, the reflection that
  // reaches down into it under a light, mist, and the memory of where it has been (`damp`). Tier
  // 0 keeps the glints on the line, which cost no texture reads and are what make water read as
  // wet at all; the rest are tier 1's and 2's, the memory being the dearest of them.
  tiers: [
    { casters: 3, soft: 0, shaft: 0, bend: 0, disperse: 0, fringe: 0, bloom: 0, glint: 1, reflect: 0, mist: 0, damp: 0 },
    { casters: 6, soft: 0, shaft: 1, bend: 1, disperse: 0, fringe: 0, bloom: 1, glint: 1, reflect: 1, mist: 1, damp: 1 },
    { casters: 6, soft: 1, shaft: 1, bend: 1, disperse: 1, fringe: 1, bloom: 1, glint: 1, reflect: 1, mist: 1, damp: 1 },
  ],
  // How long a change of tier takes, in seconds, and a shadow gained or lost with it.
  fade: 0.6,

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

  // The other two liquids' own of what the water has above (`shallow`, `deep`, `caustic`, `waterGlow` and `cool`), and the same of the
  // day's (`day.shallow`, `day.deep`, `day.waterGlow`): the wall seen through yellow is amber and through green jade, the caustic lines
  // on it and the light the liquid gives of its own take the liquid's hue, and the whole picture is cooled by the liquid the player's head
  // is in. Water's are the numbers written above, and the colours the liquid is drawn in are in `LIQUID` in src/palette.js.
  liquid: {
    yellow: {
      shallow: [1.08, 0.98, 0.78],
      deep: [0.9, 0.5, 0.3],
      caustic: [0.5, 0.42, 0.2],
      waterGlow: [0.28, 0.18, 0.1],
      cool: [1.1, 0.98, 0.8],
      day: { shallow: [1.08, 1.0, 0.92], deep: [1.0, 0.74, 0.5], waterGlow: [0.06, 0.05, 0.03] },
    },
    green: {
      shallow: [0.78, 1.08, 0.98],
      deep: [0.3, 0.9, 0.5],
      caustic: [0.2, 0.5, 0.42],
      waterGlow: [0.1, 0.28, 0.18],
      cool: [0.8, 1.1, 0.98],
      day: { shallow: [0.92, 1.08, 1.0], deep: [0.5, 1.0, 0.74], waterGlow: [0.03, 0.06, 0.05] },
    },
  },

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

  // Glints: the lights thrown back by the water. A still surface is a mirror, so a light above
  // it shows on the surface line under it, spreading wider the higher the light hangs; broken
  // water, spray and a fast stream are rough, and catch any light near enough, whatever its
  // angle. `glint` is how bright they are against the light itself, out to `glintReach` times a
  // light's radius. The mirror's image is `glintWidth` either side of the point under the light,
  // and `glintSpread` more for each pixel of height. Water faster than the first of
  // `glintBroken` starts to scatter, and fully at the second. Only a light of the first of
  // `glintFrom` in strength glints at all, and fully from the second: a glint is a bright
  // thing's image, and the player's own faint light would otherwise put a glare under them
  // wherever they stood in water.
  glint: 6,
  glintReach: 1.4,
  glintWidth: 4,
  glintSpread: 0.3,
  glintBroken: [80, 220],
  glintFrom: [0.3, 0.7],
  // How much the pale band under the line and a loose droplet take, against the line's 1; how
  // much of the mirror's image reaches into the body under the line, in dashes, as a lamp's
  // reflection breaks up on water, fading out by `glintDeep` of the lens's depth; and how far
  // the water's own colour gives way to a glint's at its brightest.
  glintFoam: 0.8,
  glintSpray: 1,
  glintColumn: 0.8,
  glintDeep: 0.55,
  glintTint: 0.6,
  // Broken water flashes: this fraction of its pixels at a time, changing this often a second,
  // each this bright against a mirror's glint. A flash is a single pixel, and as bright as a
  // mirror's it would bloom into a white blur over a whole stream.
  twinkle: 0.2,
  twinkleRate: 7,
  glintRough: 0.25,
  // A glint is seen only where the water is lit, by how far the light there stands over the
  // cave's ambient, so that a light behind a wall does not glint on water it cannot reach.
  glintShade: [0.02, 0.25],

  // Mist: where fast water meets still, and where a stream lands, a pale veil rises into the
  // air. It is read from the liquid's velocity in the lens, at the light texture's size and
  // pinned to the level as that is, and kept from frame to frame so that it can drift and fade.
  // A place sends up mist where the water within `mistTap` pixels of it moves differently, by
  // the first of `mistShear` in pixels a second and fully by the second, and only where that
  // water meets the air. It is the velocities that are compared and not the speeds, so a stream
  // turned aside by a floor makes mist as well as one falling into a pool; a stream falling
  // freely is all one velocity, and makes none along its length.
  mistTap: 2,
  mistShear: [30, 130],
  // How fast it gathers, how long it lasts (seconds to a third), the most it can thicken to, how
  // fast it rises and wanders sideways in pixels a second.
  mistRate: 4,
  mistLife: 1.0,
  mistCap: 1.4,
  mistRise: 20,
  mistDrift: 7,
  // How much it veils at its thickest, its colour, lit by what lights the air with a little of
  // its own, and how much less of it is seen over the drawing in front and over the water.
  mist: 0.4,
  mistTint: [0.8, 0.9, 1.0],
  mistGlow: 0.12,
  mistBehind: 0.6,
  mistOnWater: 0.5,

  // The memory of wetness: one number a cell of the liquid's grid, 1 where there is water now,
  // drying slowly once it has gone. A cell is wet from the first of `wetFrom` of the resting
  // density, fully at the second. A solid cell under wet ones soaks up `wetSoak` of it for each
  // cell down, two cells below the face, so a floor is wet a little way down and not only at
  // its face, which is a single pixel of the drawing.
  wetFrom: 0.06,
  wetFull: 0.45,
  wetSoak: 0.85,
  // How many seconds a wet place takes to dry, and how much faster it dries where a neighbour
  // either side is drier, a second, which is what dries a patch from its edges inwards. Some
  // places dry faster than others, by up to `dryBlotch` either way, in patches `dryBlotchSize`
  // cells across, so that it dries in blotches and not as a fading block.
  dryTime: 10,
  dryEdge: 1.2,
  dryBlotch: 0.5,
  dryBlotchSize: 5,
  // What wetness does to the level: how much darker a wet solid goes and a wet wall behind,
  // and how much it shines: with the light on it over the cave's dark (so that it is a gloss
  // near a light and nothing in the dark), and with the glints of the lights above a wet
  // floor's face as still water takes them. The face of a floor, its top cell, takes all of
  // it and the solid under its face `sheenSide` of it.
  darken: 0.5,
  darkenBack: 0.25,
  sheen: 0.7,
  sheenGlint: 1.2,
  sheenSide: 0.15,

  // Daylight: what each of the numbers above that differ in the sun is, in full day. A place is
  // lit by these as far as it is in day (`src/places.js`), the cave's own where it is not. The
  // ambient is the sun's, nearly white, and the same once the player is under. `lights` is how
  // much of a lamp is seen in day, its shafts with it: a lantern, not a floodlight. `headroom`
  // is less, so a lamp in the sun cannot lift a thing far past white. Then the shadow's depth,
  // the haze and the mist are fainter where everything is lit; the water is a solid blue that
  // covers more of what is behind it and takes less of a tint, glows less of its own and glints
  // less; a wet solid darkens less. The glow's `threshold` and the `vignette` are the whole
  // screen's, and are blended by the share of the view in day instead.
  day: {
    ambient: [0.95, 0.96, 1.0],
    ambientWet: [0.62, 0.82, 1.0],
    lights: 0.22,
    headroom: 0.1,
    shadowDepth: 0.35,
    haze: 0.015,
    shallow: [0.92, 1.0, 1.08],
    deep: [0.5, 0.74, 1.0],
    bodyTop: 0.66,
    bodyDeep: 0.88,
    foam: 0.8,
    waterGlow: [0.03, 0.05, 0.06],
    crestShine: 1.1,
    glint: 2.5,
    mist: 0.14,
    mistGlow: 0.02,
    darken: 0.2,
    darkenBack: 0.06,
    sheenGlint: 0.6,
    threshold: 1.05,
    vignette: 0.08,
    // Ice in the sun is lit as the day is, never darker than this: under the day's wet ambient a
    // slab of it went the grey-blue of the water round it. And the flame's warmth may lift it a
    // little further than in the cave, so ice being melted in the sun still warms over that floor.
    iceLit: [0.92, 0.95, 1.0],
    iceMost: [1.2, 1.08, 1.05],
  },
};

// How much of the view is in daylight this frame, from 0 to 1, as `draw` was handed it: what the
// numbers that are the whole screen's are blended by. `step` sets it each frame.
let share = 0;
export const setShare = (v) => {
  share = v;
};
const byShare = (k) => P[k] + (P.day[k] - P[k]) * share;
const ofDay = (k) => () => P.day[k];


// The numbers of P the shaders read, handed to them every frame as one uniform, `look`, so that
// the tuning panel changes the picture at the next frame. Each is a name in the shaders' `Look`,
// its type (`f` a number, `v3` a colour, `u` a count) and, where it is not P's own number of that
// name, how it is worked out from P. A number the shaders want worked out from two of P's is
// worked out here, as it was before it was a uniform, so the picture is the same to the bit.
//
// Three of P's numbers are not here, and stay as they are written in the file: `lightScale`,
// `shadowAngles` and `casters` size the textures the pass is made with.
export const LOOK = [
  ['ambient', 'v3'],
  ['ambientWet', 'v3'],
  ['iceLit', 'v3'],
  ['iceMost', 'v3'],
  ['shallow', 'v3'],
  ['deep', 'v3'],
  ['caustic', 'v3'],
  ['waterGlow', 'v3'],
  ['cool', 'v3'],
  ['mistTint', 'v3'],
  ['reach', 'f'],
  ['lightGain', 'f'],
  ['coreGain', 'f'],
  ['coreSize', 'f'],
  ['headroom', 'f'],
  ['haze', 'f'],
  ['shadowReach', 'f'],
  ['march', 'f'],
  ['halfMarch', 'f', () => P.march / 2],
  ['steps', 'u', () => Math.ceil(P.shadowReach / P.march)],
  ['escape', 'f'],
  ['sink', 'f'],
  ['edge', 'f'],
  ['shadowDepth', 'f'],
  ['grate', 'f'],
  ['iceLight', 'f'],
  ['iceGlow', 'f'],
  ['shaft', 'f'],
  ['shaftAir', 'f'],
  ['shaftWidth', 'u'],
  ['shaftWidth2', 'f', () => P.shaftWidth * P.shaftWidth],
  ['shaftTaper', 'f'],
  ['shaftStart', 'f'],
  ['shaftGap0', 'f', () => P.shaftGap[0]],
  ['shaftGap1', 'f', () => P.shaftGap[1]],
  ['streak', 'f'],
  ['streakRate', 'f'],
  ['shimmer', 'f'],
  ['shimmerRate', 'f'],
  ['drag', 'f'],
  ['disperse', 'f'],
  ['bodyTop', 'f'],
  ['bodyDeep', 'f'],
  ['foam', 'f'],
  ['crest', 'f'],
  ['spray', 'f'],
  ['causticSize', 'f'],
  ['causticRate', 'f'],
  ['causticStill', 'f'],
  ['causticFrom', 'f', () => P.causticStill * 0.3],
  ['crestShine', 'f'],
  ['foamShine', 'f', () => 0.5 + P.crestShine / 2],
  ['threshold', 'f', () => byShare('threshold')],
  ['thresholdTop', 'f', () => byShare('threshold') + P.knee],
  ['bloom', 'f'],
  ['bloomSpread', 'f'],
  ['hold', 'f'],
  ['jolt', 'f'],
  ['fringe', 'f'],
  ['wobble', 'f'],
  ['fringeWet', 'f'],
  ['soften', 'f'],
  ['softenFeed', 'f'],
  ['vignette', 'f'],
  ['vignetteWet', 'f'],
  ['glint', 'f'],
  ['glintReach', 'f'],
  ['glintWidth', 'f'],
  ['glintSpread', 'f'],
  ['glintBroken0', 'f', () => P.glintBroken[0]],
  ['glintBroken1', 'f', () => P.glintBroken[1]],
  ['glintFrom0', 'f', () => P.glintFrom[0]],
  ['glintFrom1', 'f', () => P.glintFrom[1]],
  ['glintFoam', 'f'],
  ['glintSpray', 'f'],
  ['glintColumn', 'f'],
  ['glintDeep', 'f'],
  ['glintTint', 'f'],
  ['twinkleOver', 'f', () => 1 - P.twinkle],
  ['twinkleRate', 'f'],
  ['glintRough', 'f'],
  ['glintShade0', 'f', () => P.glintShade[0]],
  ['glintShade1', 'f', () => P.glintShade[1]],
  ['mistTap', 'f'],
  ['mistShear0', 'f', () => P.mistShear[0]],
  ['mistShear1', 'f', () => P.mistShear[1]],
  ['mistRate', 'f'],
  ['mistLife', 'f'],
  ['mistCap', 'f'],
  ['mistRise', 'f'],
  ['mistDrift', 'f'],
  ['mist', 'f'],
  ['mistGlow', 'f'],
  ['mistBehind', 'f'],
  ['mistOnWater', 'f'],
  ['wetFrom', 'f'],
  ['wetFull', 'f'],
  ['wetSoak', 'f'],
  ['wetSoak2', 'f', () => P.wetSoak * P.wetSoak],
  ['dryTime', 'f'],
  ['dryEdge', 'f'],
  ['dryBlotch', 'f'],
  ['dryBlotchSize', 'f'],
  ['darken', 'f'],
  ['darkenBack', 'f'],
  ['sheen', 'f'],
  ['sheenGlint', 'f'],
  ['sheenSide', 'f'],
  // The day's, blended by each place's own daylight in the light and scene shaders.
  ['dayAmbient', 'v3', ofDay('ambient')],
  ['dayAmbientWet', 'v3', ofDay('ambientWet')],
  ['dayShallow', 'v3', ofDay('shallow')],
  ['dayDeep', 'v3', ofDay('deep')],
  ['dayWaterGlow', 'v3', ofDay('waterGlow')],
  ['dayLights', 'f', ofDay('lights')],
  ['dayHeadroom', 'f', ofDay('headroom')],
  ['dayShadowDepth', 'f', ofDay('shadowDepth')],
  ['dayHaze', 'f', ofDay('haze')],
  ['dayBodyTop', 'f', ofDay('bodyTop')],
  ['dayBodyDeep', 'f', ofDay('bodyDeep')],
  ['dayFoam', 'f', ofDay('foam')],
  ['dayCrestShine', 'f', ofDay('crestShine')],
  ['dayFoamShine', 'f', () => 0.5 + P.day.crestShine / 2],
  ['dayGlint', 'f', ofDay('glint')],
  ['dayMist', 'f', ofDay('mist')],
  ['dayMistGlow', 'f', ofDay('mistGlow')],
  ['dayDarken', 'f', ofDay('darken')],
  ['dayDarkenBack', 'f', ofDay('darkenBack')],
  ['daySheenGlint', 'f', ofDay('sheenGlint')],
  ['dayIceLit', 'v3', ofDay('iceLit')],
  ['dayIceMost', 'v3', ofDay('iceMost')],
  // The other liquids' own, the wall seen through them: yellowShallow, dayYellowShallow, greenDeep and so on.
  ...['yellow', 'green'].flatMap((liquid) => {
    const Name = liquid[0].toUpperCase() + liquid.slice(1);
    return [
      [`${liquid}Shallow`, 'v3', () => P.liquid[liquid].shallow],
      [`${liquid}Deep`, 'v3', () => P.liquid[liquid].deep],
      [`${liquid}Caustic`, 'v3', () => P.liquid[liquid].caustic],
      [`${liquid}WaterGlow`, 'v3', () => P.liquid[liquid].waterGlow],
      [`day${Name}Shallow`, 'v3', () => P.liquid[liquid].day.shallow],
      [`day${Name}Deep`, 'v3', () => P.liquid[liquid].day.deep],
      [`day${Name}WaterGlow`, 'v3', () => P.liquid[liquid].day.waterGlow],
    ];
  }),
].map(([name, type, get = () => P[name]]) => ({ name, type, get }));
// Where each lies in the uniform, in floats, as WGSL lays out a struct: a colour on a boundary of
// four, a number wherever the last ended.
let lookFloats = 0;
for (const l of LOOK) {
  if (l.type === 'v3') lookFloats = Math.ceil(lookFloats / 4) * 4;
  l.at = lookFloats;
  lookFloats += l.type === 'v3' ? 3 : 1;
}
export const LOOK_BYTES = Math.ceil(lookFloats / 4) * 16;

// The picture as it goes to the screen. The scene is read unfiltered, so a jolt or a wobble
// moves whole pixels and blurs none; only the glow and the vignette are smooth.
//
// Its numbers of P are not in `look` but are the pipeline's own constants, and the pipeline is
// made again, at the next frame, when one of them is changed. Handed in as a uniform they gave a
// picture a step of colour off in one pixel in a few hundred thousand under water: as constants
// the GPU's compiler folds them into its sums, which a uniform it cannot, and rounds otherwise.
export const FINAL_KNOBS = {
  wobble: () => P.wobble,
  jolt: () => P.jolt,
  fringe: () => P.fringe,
  fringeWet: () => P.fringeWet,
  hold: () => P.hold,
  soften: () => P.soften,
  bloom: () => P.bloom,
  coolR: () => P.cool[0],
  coolG: () => P.cool[1],
  coolB: () => P.cool[2],
  ...Object.fromEntries(
    ['yellow', 'green'].flatMap((liquid) => {
      const Name = liquid[0].toUpperCase() + liquid.slice(1);
      return ['R', 'G', 'B'].map((c, i) => [`cool${Name}${c}`, () => P.liquid[liquid].cool[i]]);
    }),
  ),
  vignette: () => P.vignette,
  vignetteWet: () => P.vignetteWet,
  dayVignette: () => P.day.vignette,
};

// The last pass's numbers of P as its constants, with the screen's motion beside them. WebGPU hands them to the pipeline as
// `constants` and makes it again when one changes; WebGL2 writes them as `const` text in its source and does the same.
export const finalConstants = (motion) => ({ ...Object.fromEntries(Object.entries(FINAL_KNOBS).map(([k, get]) => [k, get()])), motion });

// The sizes of the textures the pass is made with, in texels. The light texture is a texel larger each way than the view, so that it
// can be pinned to the level and still cover the screen wherever the camera stands between two texels. The scene and the glow hold
// light brighter than white, which is what there is to bleed; the glow is the view halved four times.
export const GLOW_DIVS = [2, 4, 8, 16];
export function sizesOf(W, H) {
  const whole = (n) => Math.max(1, Math.ceil(n));
  return {
    view: { w: W, h: H },
    light: { w: Math.ceil(W / P.lightScale) + 1, h: Math.ceil(H / P.lightScale) + 1 },
    shadow: { w: P.shadowAngles, h: P.casters },
    glow: GLOW_DIVS.map((n) => ({ w: whole(W / n), h: whole(H / n) })),
  };
}

// The layout of the three small uniforms, in bytes. The frame's numbers are laid out as the Frame struct is: four pairs, then one
// number a slot with one more pair, `shift`, at slot 24. The boxes open to the sky are laid out as the Sky struct is: a box a vector,
// then their lights four to a vector, then the count and the dusk. The lights are twelve floats each, as src/lights.js writes them.
export const FRAME_BYTES = 128;
export const SKY_BYTES = Math.ceil((MAX_SKY * 4 + MAX_SKY + 4) / 4) * 16;
export const LIGHTS_BYTES = MAX_LIGHTS * LIGHT_FLOATS * 4;

const viewsOf = (bytes) => {
  const data = new ArrayBuffer(bytes);
  return { data, f: new Float32Array(data), u: new Uint32Array(data) };
};

// The numbers of P, written every frame, so that what the panel changes is seen at the next one.
export function fillLook(F, U) {
  for (const { type, at, get } of LOOK) {
    const v = get();
    if (type === 'v3') F.set(v, at);
    else if (type === 'u') U[at] = Math.max(0, Math.round(v)) || 0;
    else F[at] = v;
  }
}

// The boxes open to the sky, written every frame, as a box's light is live.
export function fillSky(F, U, boxes) {
  F.fill(0);
  const n = Math.min(MAX_SKY, Array.isArray(boxes) ? boxes.length : 0);
  for (let i = 0; i < n; i++) {
    const b = boxes[i];
    F.set([b.x, b.y, b.w, b.h], i * 4);
    F[MAX_SKY * 4 + i] = Math.max(0, Math.min(1, b.light ?? 1));
  }
  U[MAX_SKY * 5] = n;
  F[MAX_SKY * 5 + 1] = DAY.dusk;
}

// The frame's numbers. `v` is { cam, W, H, LW, LH, time, shake, wet, count, casters, mix, dt, mistFresh, wetFresh, corner, parity,
// share, yellow, green }. The mist is carried across by however many whole light texels the corner has moved.
export function fillFrame(F, U, v) {
  const { cam, mix } = v;
  F[0] = cam.x;
  F[1] = cam.y;
  F[2] = v.W;
  F[3] = v.H;
  F[4] = Math.floor(cam.x / P.lightScale) * P.lightScale;
  F[5] = Math.floor(cam.y / P.lightScale) * P.lightScale;
  F[6] = v.LW * P.lightScale;
  F[7] = v.LH * P.lightScale;
  F[8] = v.time;
  F[9] = Math.max(0, Math.min(1, v.shake || 0));
  F[10] = Math.max(0, Math.min(1, v.wet || 0));
  U[11] = v.count;
  U[12] = v.casters;
  F[13] = mix.soft;
  F[14] = mix.shaft;
  F[15] = mix.bend;
  F[16] = mix.disperse;
  F[17] = mix.fringe;
  F[18] = mix.bloom;
  F[19] = mix.glint;
  F[20] = mix.reflect;
  F[21] = mix.mist;
  F[22] = mix.damp;
  F[23] = v.dt;
  F[24] = v.mistFresh ? 0 : (F[4] - v.corner[0]) / P.lightScale;
  F[25] = v.mistFresh ? 0 : (F[5] - v.corner[1]) / P.lightScale;
  F[26] = v.mistFresh ? 0 : 1;
  F[27] = v.wetFresh ? 0 : 1;
  F[28] = v.parity;
  F[29] = v.share;
  F[30] = v.yellow;
  F[31] = v.green;
}

// The most texture reads a frame can cost at a tier, by arithmetic from the stages: every light in reach of every pixel, liquid
// everywhere, the screen shaking, and both reads of the level at every step of every ray. The figures in the header of src/post.js
// are this at 960 by 540. `at` is { W, H, LW, LH, size, memory, screenW, screenH }.
export function ceilingOf(tier, { W, H, LW, LH, size, memory, screenW, screenH }) {
  const t = P.tiers[tier];
  const steps = Math.ceil(P.shadowReach / P.march);
  const glowPixels = GLOW_DIVS.map((n) => Math.ceil(W / n) * Math.ceil(H / n));
  const cost = {
    shadow: t.casters * P.shadowAngles * (steps * 2 + 1 + 2 * P.shaftWidth),
    light: LW * LH * (2 + t.casters * (t.soft ? 4 : 2)),
    // The fifth of the scene's own is the mask under what is drawn in front, for the ice.
    scene: W * H * (6 + (t.disperse ? 1 : 0) + (t.shaft ? 1 : 0)),
    glow: t.bloom ? 4 * (2 * glowPixels[0] + 2 * glowPixels[1] + 2 * glowPixels[2] + glowPixels[3]) : 0,
    final: screenW * screenH * (2 + (t.bloom ? 1 : 0) + (t.fringe ? 2 : 0)),
    // The glints read no texture: the lights are a uniform. They cost arithmetic, a loop over
    // the lights for each pixel of the water's surface and the band under it, and for each
    // pixel of a wet floor's face.
    glint: 0,
    // Mist: four reads of the lens and one of last frame's mist a texel, then one a pixel.
    mist: t.mist ? LW * LH * 5 + W * H : 0,
    // The memory: a cell's grid, the grid in the two cells over a solid one, last frame's and
    // a smooth read beside it, every cell of the level a frame (buffer reads counted as
    // texture reads); then a pixel reads it, and the mask a cell up, for a floor's face (the
    // mask under it is the scene's own read, which the ice wants at every tier).
    damp: t.damp && memory ? size.gw * size.gh * 5 + W * H * 2 : 0,
  };
  cost.total = cost.shadow + cost.light + cost.scene + cost.glow + cost.final + cost.mist + cost.damp;
  return cost;
}

// A half-precision float from its sixteen bits, as the memory of wetness is copied back from a texture of them.
export function half(h) {
  const e = (h >> 10) & 31;
  const m = h & 1023;
  return e === 0 ? m / 16777216 : e === 31 ? Infinity : (1 + m / 1024) * 2 ** (e - 15);
}

// How wet the memory is: the sum over every cell, how many cells are more than a tenth wet, and the wettest, over the whole level or
// over a box of cells given as [x0, y0, x1, y1]. `bits(x, y)` is the sixteen bits of a cell as the caller copied them back.
export function wetTotals(bits, size, [x0, y0, x1, y1] = [0, 0, size.gw, size.gh]) {
  let sum = 0;
  let cells = 0;
  let most = 0;
  for (let y = Math.max(0, y0); y < Math.min(size.gh, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(size.gw, x1); x++) {
      const v = half(bits(x, y));
      sum += v;
      if (v > 0.1) cells++;
      if (v > most) most = v;
    }
  }
  return { sum, cells, most };
}

// Which cells of a level's tiles let light through, a byte a cell of the liquid's grid: 1 for
// glass, 2 for a grate, 0 for everything else.
export function seeThrough(tiles, size) {
  const cells = new Uint8Array(size.gw * size.gh);
  for (let ty = 0; ty < size.h; ty++) {
    for (let tx = 0; tx < size.w; tx++) {
      const see = SEE_THROUGH[tiles[ty * size.w + tx]];
      if (!see) continue;
      for (let cy = 0; cy < CPT; cy++) cells.fill(see, (ty * CPT + cy) * size.gw + tx * CPT, (ty * CPT + cy) * size.gw + (tx + 1) * CPT);
    }
  }
  return cells;
}

// The parts of the look each tier eases, in the order `P.tiers` lists them.
const PARTS = ['soft', 'shaft', 'bend', 'disperse', 'fringe', 'bloom', 'glint', 'reflect', 'mist', 'damp'];

// What a frame keeps from the frame before it, and the working of it. `W` and `H` are the view's size; `memory` is whether the liquid
// hands out its grid, which the memory of wetness needs.
export function createLookState(W, H, { memory = true } = {}) {
  const { light } = sizesOf(W, H);
  const LW = light.w;
  const LH = light.h;
  const frame = viewsOf(FRAME_BYTES);
  const sky = viewsOf(SKY_BYTES);
  const look = viewsOf(LOOK_BYTES);
  // The lights as the shaders want them: the ones that cast a shadow first, a row each, then the rest.
  const ordered = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
  // How much of each part of the look is being done now. It follows the tier asked for, a
  // little each frame, and starts at whatever the first frame asks.
  const mix = Object.fromEntries(PARTS.map((k) => [k, 0]));
  // Where every casting light was last frame, to tell one that has just come into the list
  // (which is new to the screen, and has its shadow at once) from one that was there all along
  // without a row (which gains its shadow slowly).
  let before = [];
  const taken = new Uint8Array(MAX_LIGHTS);
  const score = new Float32Array(MAX_LIGHTS);
  // The share of the liquid the player's head is in that is yellow and that is green, eased so that a step from water into another liquid
  // tints the picture over a fifth of a second and not in a frame.
  const inLiquid = { yellow: 0, green: 0 };
  let started = false;
  let lastDraw = 0;
  let lastTime = null;
  let frames = 0;
  // `corner` is where the light texture's corner was when the mist was last made.
  let corner = [0, 0];

  // Which lights cast this frame, and how much. The lights.js order is by worth and shuffles
  // from frame to frame as the lamps waver, so it is not used: a light here is worth its
  // strength and size, less the further it lies outside the view and from its middle, and a
  // light that already has a row is worth more again, so that two of about the same worth do
  // not trade places. The best `cap` are wanted; a row whose light is no longer wanted keeps
  // it while its shadow fades out, and a wanted light waits for a free row.
  function chooseCasters(lights, count, cam, cap, moved) {
    const cx = cam.x + W / 2;
    const cy = cam.y + H / 2;
    taken.fill(0);
    for (let i = 0; i < count; i++) {
      const o = i * LIGHT_FLOATS;
      if (!(lights[o + 7] > 0)) {
        score[i] = -1;
        continue;
      }
      const x = lights[o];
      const y = lights[o + 1];
      const outside = Math.hypot(Math.max(cam.x - x, 0, x - cam.x - W), Math.max(cam.y - y, 0, y - cam.y - H));
      score[i] = (lights[o + 3] * lights[o + 2] * Math.max(0.05, 1 - outside / (lights[o + 2] * P.reach))) / (1 + Math.hypot(x - cx, y - cy) / (W / 2));
    }
    const close = (i, x, y) => (lights[i * LIGHT_FLOATS] - x) ** 2 + (lights[i * LIGHT_FLOATS + 1] - y) ** 2;
    // Each row finds its light again, the nearest that is near enough, or is given up with it:
    // a light that has left the list has left the screen's neighbourhood, light and all.
    const kept = [];
    for (const row of state.rows) {
      let best = -1;
      for (let i = 0; i < count; i++) {
        if (score[i] < 0 || taken[i] || close(i, row.x, row.y) >= P.follow * P.follow) continue;
        if (best < 0 || close(i, row.x, row.y) < close(best, row.x, row.y)) best = i;
      }
      if (best < 0) continue;
      taken[best] = 1;
      row.i = best;
      score[best] *= P.casterHold;
      kept.push(row);
    }
    const order = [];
    for (let i = 0; i < count; i++) if (score[i] >= 0) order.push(i);
    order.sort((a, b) => score[b] - score[a]);
    const wanted = order.slice(0, cap);
    // The old rows stay first, so a light's row does not change while it casts.
    for (const i of wanted) {
      if (taken[i] || kept.length >= P.casters) continue;
      taken[i] = 1;
      const known = before.some(([x, y]) => close(i, x, y) < P.follow * P.follow);
      kept.push({ i, x: 0, y: 0, w: known ? 0 : 1 });
    }
    const rows = [];
    for (const row of kept) {
      const want = wanted.includes(row.i) ? 1 : 0;
      row.w = want > row.w ? Math.min(want, row.w + moved) : Math.max(want, row.w - moved);
      row.x = lights[row.i * LIGHT_FLOATS];
      row.y = lights[row.i * LIGHT_FLOATS + 1];
      if (row.w > 0 || want) rows.push(row);
    }
    state.rows = rows;
    before = order.map((i) => [lights[i * LIGHT_FLOATS], lights[i * LIGHT_FLOATS + 1]]);
  }

  const state = {
    W,
    H,
    LW,
    LH,
    memory,
    mix,
    frame,
    sky,
    look,
    lights: ordered,
    // The rows of the shadow texture, { i, x, y, w } for each light that casts, in row order: where it was last frame, how much of its
    // shadow it casts now (eased, so that it never pops), and its place in this frame's list.
    rows: [],
    // Whether the mist and the memory of wetness are to be started again and not carried on from: they are on the first frame, after a
    // restart, after the picture's clock goes back, and after a stretch at a tier without them, so that nothing stale comes back.
    wetFresh: true,
    mistFresh: true,
    settling: false,
    forgotten: 0,
    tier: 2,
    motion: 1,
    dt: 0,
    moved: 1,
    inLiquid,

    // The level's restart resets the liquid, and the pass is told of it: nothing in what `draw` is given says that the level has
    // begun again, and the picture's clock runs straight on through a restart. A clock that does go back is taken as a restart too.
    forget() {
      state.wetFresh = true;
      state.mistFresh = true;
      state.settling = true;
      state.forgotten++;
    },

    // One frame's working, from what `draw` was given. `now` is the wall's clock in milliseconds and `pin` the tier a tool holds the
    // pass at, or null. It leaves `frame`, `sky`, `look` and `lights` filled, and `tier`, `motion`, `rows` and `mix` worked out.
    step({ cam, time, lights, lightCount, shake, wet, motion = 1, quality = 2, sky: boxes = [], day = 0, liquidShare = null }, { now, pin = null }) {
      state.motion = Math.max(0, Math.min(1, Number.isFinite(motion) ? motion : 1));

      // The tier, and each part of the look eased towards what that tier does of it. The easing
      // runs on the wall's clock, because a paused game still draws.
      const asked = Number.isFinite(pin) ? pin : quality;
      const tier = Math.max(0, Math.min(P.tiers.length - 1, Math.round(Number.isFinite(asked) ? asked : 2)));
      state.tier = tier;
      const wallDt = started ? Math.min(0.1, (now - lastDraw) / 1000) : 1;
      const moved = started ? wallDt / P.fade : 1;
      state.moved = moved;
      lastDraw = now;
      started = true;
      for (const part of PARTS) {
        const want = P.tiers[tier][part] ?? 0;
        mix[part] = want > mix[part] ? Math.min(want, mix[part] + moved) : Math.max(want, mix[part] - moved);
      }
      if (!memory) mix.damp = 0;
      // The mist and the memory run on the picture's clock, so they stand still on the pause. A
      // stretch without one, once it has faded out, leaves it to start again from nothing.
      const clock = Number.isFinite(time) ? time : 0;
      if (lastTime !== null && clock < lastTime - 1e-3) state.forget();
      const dt = lastTime === null ? 0 : Math.max(0, Math.min(0.1, clock - lastTime));
      state.dt = dt;
      lastTime = clock;
      if (!(mix.damp > 0)) state.wetFresh = true;
      if (!(mix.mist > 0)) state.mistFresh = true;

      // The casting lights go first, a row each and in the rows' order, each with its shadow
      // scaled by how far it has come in; then every other light, as it came.
      const count = Math.max(0, Math.min(MAX_LIGHTS, lightCount | 0));
      chooseCasters(lights, count, cam, P.tiers[tier].casters, moved);
      taken.fill(0);
      let at = 0;
      for (const row of state.rows) {
        taken[row.i] = 1;
        ordered.set(lights.subarray(row.i * LIGHT_FLOATS, (row.i + 1) * LIGHT_FLOATS), at * LIGHT_FLOATS);
        ordered[at * LIGHT_FLOATS + 7] *= row.w;
        at++;
      }
      for (let i = 0; i < count; i++) {
        if (taken[i]) continue;
        ordered.set(lights.subarray(i * LIGHT_FLOATS, (i + 1) * LIGHT_FLOATS), at * LIGHT_FLOATS);
        at++;
      }

      setShare(Math.max(0, Math.min(1, Number.isFinite(day) ? day : 0)));
      const toward = 1 - Math.exp(-wallDt / 0.2);
      for (const k of ['yellow', 'green']) {
        const goal = Math.max(0, Math.min(1, Number.isFinite(liquidShare?.[k]) ? liquidShare[k] : 0));
        inLiquid[k] = Math.abs(goal - inLiquid[k]) < 1e-3 ? goal : inLiquid[k] + (goal - inLiquid[k]) * toward;
      }
      fillFrame(frame.f, frame.u, {
        cam,
        W,
        H,
        LW,
        LH,
        time,
        shake,
        wet,
        count,
        casters: state.rows.length,
        mix,
        dt,
        mistFresh: state.mistFresh,
        wetFresh: state.wetFresh,
        corner,
        parity: frames++ & 1,
        share,
        yellow: inLiquid.yellow,
        green: inLiquid.green,
      });
      fillSky(sky.f, sky.u, boxes);
      fillLook(look.f, look.u);
    },

    // Once the frame is drawn. After a restart the grid still holds the old water until the liquid has stepped, so both keep
    // starting from nothing until the picture's clock has moved.
    finish() {
      if (state.settling && state.dt > 0) state.settling = false;
      if (state.settling) return;
      if (mix.mist > 0) {
        state.mistFresh = false;
        corner = [frame.f[4], frame.f[5]];
      }
      if (memory && mix.damp > 0) state.wetFresh = false;
    },
  };
  return state;
}
