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
import { MAX_LIGHTS, LIGHT_FLOATS } from './lights.js';
import { GLASS, GRATE, ICE, CELL, CPT } from './level.js';
import { T } from './tuning.js';
import { createGpuTime } from './gputime.js';
import { DAY, MAX_SKY } from './places.js';
import { LIQUID_IN } from './liquid.js';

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
// numbers that are the whole screen's are blended by.
let share = 0;
const byShare = (k) => P[k] + (P.day[k] - P[k]) * share;
const ofDay = (k) => () => P.day[k];

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

// The numbers of P the shaders read, handed to them every frame as one uniform, `look`, so that
// the tuning panel changes the picture at the next frame. Each is a name in the shaders' `Look`,
// its type (`f` a number, `v3` a colour, `u` a count) and, where it is not P's own number of that
// name, how it is worked out from P. A number the shaders want worked out from two of P's is
// worked out here, as it was before it was a uniform, so the picture is the same to the bit.
//
// Three of P's numbers are not here, and stay as they are written in the file: `lightScale`,
// `shadowAngles` and `casters` size the textures the pass is made with.
const LOOK = [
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
const LOOK_BYTES = Math.ceil(lookFloats / 4) * 16;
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

// The picture as it goes to the screen. The scene is read unfiltered, so a jolt or a wobble
// moves whole pixels and blurs none; only the glow and the vignette are smooth.
//
// Its numbers of P are not in `look` but are the pipeline's own constants, and the pipeline is
// made again, at the next frame, when one of them is changed. Handed in as a uniform they gave a
// picture a step of colour off in one pixel in a few hundred thousand under water: as constants
// the GPU's compiler folds them into its sums, which a uniform it cannot, and rounds otherwise.
const FINAL_KNOBS = {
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
  if (!device || !liquid.offscreen || !liquid.mask) return null;
  const ctx = layers.screen.getContext('webgpu');
  if (!ctx) return null;
  const screenFormat = navigator.gpu.getPreferredCanvasFormat();
  const W = layers.back.width;
  const H = layers.back.height;
  // The light texture is a texel larger each way than the view, so that it can be pinned to
  // the level and still cover the screen wherever the camera stands between two texels.
  const LW = Math.ceil(W / P.lightScale) + 1;
  const LH = Math.ceil(H / P.lightScale) + 1;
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
  const described = (m, label, formats, { blend, constants } = {}) => ({
    label,
    layout: 'auto',
    vertex: { module: m, entryPoint: 'vs' },
    fragment: { module: m, entryPoint: 'fs', constants, targets: formats.map((format) => ({ format, blend })) },
    primitive: { topology: 'triangle-list' },
  });
  const pipeline = (code, label, formats, options) => device.createRenderPipelineAsync(described(module(code, label), label, formats, options));
  // The last pass's numbers of P as its constants, and the same as text, to see when one has changed.
  let motionNow = 1;
  const finalConstants = () => ({ ...Object.fromEntries(Object.entries(FINAL_KNOBS).map(([k, get]) => [k, get()])), motion: motionNow });
  const finalModule = module(FINAL, 'post final');
  let finalSaid = JSON.stringify(finalConstants());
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
  const reachView = texture(P.shadowAngles, P.casters, HDR).createView();
  const shadowView = texture(P.shadowAngles, P.casters, HDR).createView();
  const lightView = texture(LW, LH, HDR).createView();
  const shaftView = texture(LW, LH, HDR).createView();
  const sceneView = texture(W, H, HDR).createView();
  const glow = [2, 4, 8, 16].map((n) => texture(W / n, H / n, HDR).createView());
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
  // The frame's numbers, laid out as the Frame struct is: four pairs, then one number a slot
  // with one more pair, `shift`, at slot 24.
  const frameData = new ArrayBuffer(128);
  const frameF = new Float32Array(frameData);
  const frameU = new Uint32Array(frameData);
  const frameBuf = device.createBuffer({ size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const lightBuf = device.createBuffer({ size: MAX_LIGHTS * LIGHT_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  // The boxes open to the sky, laid out as the Sky struct is: a box a vector, then their lights
  // four to a vector, then the count and the dusk. Written every frame, as a box's light is live.
  const skyFloats = MAX_SKY * 4 + MAX_SKY + 4;
  const skyData = new ArrayBuffer(Math.ceil(skyFloats / 4) * 16);
  const skyF = new Float32Array(skyData);
  const skyU = new Uint32Array(skyData);
  const skyBuf = device.createBuffer({ size: skyData.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const writeSky = (boxes) => {
    skyF.fill(0);
    const n = Math.min(MAX_SKY, Array.isArray(boxes) ? boxes.length : 0);
    for (let i = 0; i < n; i++) {
      const b = boxes[i];
      skyF.set([b.x, b.y, b.w, b.h], i * 4);
      skyF[MAX_SKY * 4 + i] = Math.max(0, Math.min(1, b.light ?? 1));
    }
    skyU[MAX_SKY * 5] = n;
    skyF[MAX_SKY * 5 + 1] = DAY.dusk;
    device.queue.writeBuffer(skyBuf, 0, skyData);
  };
  // The numbers of P, written every frame, so that what the panel changes is seen at the next one.
  const lookData = new ArrayBuffer(LOOK_BYTES);
  const lookF = new Float32Array(lookData);
  const lookU = new Uint32Array(lookData);
  const lookBuf = device.createBuffer({ size: LOOK_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const writeLook = () => {
    for (const { type, at, get } of LOOK) {
      const v = get();
      if (type === 'v3') lookF.set(v, at);
      else if (type === 'u') lookU[at] = Math.max(0, Math.round(v)) || 0;
      else lookF[at] = v;
    }
    device.queue.writeBuffer(lookBuf, 0, lookData);
  };
  // The lights as the shaders want them: the ones that cast a shadow first, a row each, then the rest.
  const ordered = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);

  const bind = (pipe, resources) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })),
    });

  // How much of each part of the look is being done now. It follows the tier asked for, a
  // little each frame, and starts at whatever the first frame asks.
  const mix = { soft: 0, shaft: 0, bend: 0, disperse: 0, fringe: 0, bloom: 0, glint: 0, reflect: 0, mist: 0, damp: 0 };
  const parts = Object.keys(mix);
  let started = false;
  let lastDraw = 0;
  // The memory needs the liquid's grid; a liquid that does not hand it out leaves the memory out.
  const memory = !!liquid.gridBuffer;
  // Which of each pair holds the latest, and whether it is to be carried on from or started
  // again: it is started again on the first frame, after a restart, after the picture's clock
  // goes back, and after a stretch at a tier without it, so that nothing stale comes back.
  // `corner` is where the light texture's corner was when the mist was last made.
  let wetAt = 0;
  let mistAt = 0;
  let wetFresh = true;
  let mistFresh = true;
  let corner = [0, 0];
  let lastTime = null;
  let frames = 0;
  let forgotten = 0;
  let settling = false;
  const forget = () => {
    wetFresh = true;
    mistFresh = true;
    settling = true;
    forgotten++;
  };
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
  // The lights that have a row of the shadow texture, in row order: where each was last frame,
  // how much of its shadow it casts now (eased, so that it never pops), and its place in this
  // frame's list. And where every casting light was last frame, to tell one that has just
  // come into the list (which is new to the screen, and has its shadow at once) from one that
  // was there all along without a row (which gains its shadow slowly).
  let rows = [];
  let before = [];
  const taken = new Uint8Array(MAX_LIGHTS);
  const score = new Float32Array(MAX_LIGHTS);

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
    { pass: shadow, to: [reachView], group: () => shadowGroup, when: () => rows.length > 0 },
    { pass: edge, to: [shadowView], group: bind(edge, [reachView, lookBuf]), when: () => rows.length > 0 },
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

  // The most texture reads a frame can cost at a tier, by arithmetic from the stages above:
  // every light in reach of every pixel, liquid everywhere, the screen shaking, and both reads
  // of the level at every step of every ray. The figures in the header are this at 960 by 540.
  const ceiling = (tier) => {
    const t = P.tiers[tier];
    const steps = Math.ceil(P.shadowReach / P.march);
    const glowPixels = [2, 4, 8, 16].map((n) => Math.ceil(W / n) * Math.ceil(H / n));
    const cost = {
      shadow: t.casters * P.shadowAngles * (steps * 2 + 1 + 2 * P.shaftWidth),
      light: LW * LH * (2 + t.casters * (t.soft ? 4 : 2)),
      // The fifth of the scene's own is the mask under what is drawn in front, for the ice.
      scene: W * H * (6 + (t.disperse ? 1 : 0) + (t.shaft ? 1 : 0)),
      glow: t.bloom ? 4 * (2 * glowPixels[0] + 2 * glowPixels[1] + 2 * glowPixels[2] + glowPixels[3]) : 0,
      final: layers.screen.width * layers.screen.height * (2 + (t.bloom ? 1 : 0) + (t.fringe ? 2 : 0)),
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
  };

  // How wet the memory is, copied back from the GPU: the sum over every cell, how many cells are
  // more than a tenth wet, and the wettest, over the whole level or over a box of cells given as
  // [x0, y0, x1, y1]. For a tool, to see it fill and dry and be forgotten.
  const half = (h) => {
    const e = (h >> 10) & 31;
    const m = h & 1023;
    return e === 0 ? m / 16777216 : e === 31 ? Infinity : (1 + m / 1024) * 2 ** (e - 15);
  };
  async function wetness([x0, y0, x1, y1] = [0, 0, size.gw, size.gh]) {
    const wetRow = Math.ceil((size.gw * 2) / 256) * 256;
    const out = device.createBuffer({ size: wetRow * size.gh, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const enc = device.createCommandEncoder();
    enc.copyTextureToBuffer({ texture: wetTex[wetAt] }, { buffer: out, bytesPerRow: wetRow }, [size.gw, size.gh]);
    device.queue.submit([enc.finish()]);
    await out.mapAsync(GPUMapMode.READ);
    const raw = new Uint16Array(out.getMappedRange());
    let sum = 0;
    let cells = 0;
    let most = 0;
    for (let y = Math.max(0, y0); y < Math.min(size.gh, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(size.gw, x1); x++) {
        const v = half(raw[(y * wetRow) / 2 + x]);
        sum += v;
        if (v > 0.1) cells++;
        if (v > most) most = v;
      }
    }
    out.unmap();
    out.destroy();
    return { sum, cells, most, fresh: wetFresh };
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
    rows: () => rows.map((r) => ({ x: r.x, y: r.y, w: r.w })),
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
      return forgotten;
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
    for (const row of rows) {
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
    rows = [];
    for (const row of kept) {
      const want = wanted.includes(row.i) ? 1 : 0;
      row.w = want > row.w ? Math.min(want, row.w + moved) : Math.max(want, row.w - moved);
      row.x = lights[row.i * LIGHT_FLOATS];
      row.y = lights[row.i * LIGHT_FLOATS + 1];
      if (row.w > 0 || want) rows.push(row);
    }
    before = order.map((i) => [lights[i * LIGHT_FLOATS], lights[i * LIGHT_FLOATS + 1]]);
  }

  // The share of the liquid the player's head is in that is yellow and that is green, eased so that a step from water into another liquid
  // tints the picture over a fifth of a second and not in a frame.
  const inLiquid = { yellow: 0, green: 0 };
  function draw({ cam, time, lights, lightCount, shake, wet, motion = 1, quality = 2, sky = [], day = 0, liquidShare = null }) {
    motionNow = Math.max(0, Math.min(1, Number.isFinite(motion) ? motion : 1));
    for (const layer of [back, front, hud]) {
      device.queue.copyExternalImageToTexture({ source: layer.canvas }, { texture: layer.tex, premultipliedAlpha: true }, [W, H]);
    }

    // The tier, and each part of the look eased towards what that tier does of it. The easing
    // runs on the wall's clock, because a paused game still draws.
    const asked = Number.isFinite(hook.pin) ? hook.pin : quality;
    const tier = Math.max(0, Math.min(P.tiers.length - 1, Math.round(Number.isFinite(asked) ? asked : 2)));
    hook.tier = tier;
    const now = performance.now();
    const wallDt = started ? Math.min(0.1, (now - lastDraw) / 1000) : 1;
    const moved = started ? wallDt / P.fade : 1;
    lastDraw = now;
    started = true;
    for (const part of parts) {
      const want = P.tiers[tier][part] ?? 0;
      mix[part] = want > mix[part] ? Math.min(want, mix[part] + moved) : Math.max(want, mix[part] - moved);
    }
    if (!memory) mix.damp = 0;
    // The mist and the memory run on the picture's clock, so they stand still on the pause. A
    // stretch without one, once it has faded out, leaves it to start again from nothing.
    const clock = Number.isFinite(time) ? time : 0;
    if (lastTime !== null && clock < lastTime - 1e-3) forget();
    const dt = lastTime === null ? 0 : Math.max(0, Math.min(0.1, clock - lastTime));
    lastTime = clock;
    if (!(mix.damp > 0)) wetFresh = true;
    if (!(mix.mist > 0)) mistFresh = true;

    // The casting lights go first, a row each and in the rows' order, each with its shadow
    // scaled by how far it has come in; then every other light, as it came.
    const count = Math.max(0, Math.min(MAX_LIGHTS, lightCount | 0));
    chooseCasters(lights, count, cam, P.tiers[tier].casters, moved);
    taken.fill(0);
    let at = 0;
    for (const row of rows) {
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

    frameF[0] = cam.x;
    frameF[1] = cam.y;
    frameF[2] = W;
    frameF[3] = H;
    frameF[4] = Math.floor(cam.x / P.lightScale) * P.lightScale;
    frameF[5] = Math.floor(cam.y / P.lightScale) * P.lightScale;
    frameF[6] = LW * P.lightScale;
    frameF[7] = LH * P.lightScale;
    frameF[8] = time;
    frameF[9] = Math.max(0, Math.min(1, shake || 0));
    frameF[10] = Math.max(0, Math.min(1, wet || 0));
    frameU[11] = count;
    frameU[12] = rows.length;
    frameF[13] = mix.soft;
    frameF[14] = mix.shaft;
    frameF[15] = mix.bend;
    frameF[16] = mix.disperse;
    frameF[17] = mix.fringe;
    frameF[18] = mix.bloom;
    frameF[19] = mix.glint;
    frameF[20] = mix.reflect;
    frameF[21] = mix.mist;
    frameF[22] = mix.damp;
    frameF[23] = dt;
    // The mist is carried across by however many whole light texels the corner has moved.
    frameF[24] = mistFresh ? 0 : (frameF[4] - corner[0]) / P.lightScale;
    frameF[25] = mistFresh ? 0 : (frameF[5] - corner[1]) / P.lightScale;
    frameF[26] = mistFresh ? 0 : 1;
    frameF[27] = wetFresh ? 0 : 1;
    frameF[28] = frames++ & 1;
    share = Math.max(0, Math.min(1, Number.isFinite(day) ? day : 0));
    frameF[29] = share;
    const toward = 1 - Math.exp(-wallDt / 0.2);
    for (const k of ['yellow', 'green']) {
      const goal = Math.max(0, Math.min(1, Number.isFinite(liquidShare?.[k]) ? liquidShare[k] : 0));
      inLiquid[k] = Math.abs(goal - inLiquid[k]) < 1e-3 ? goal : inLiquid[k] + (goal - inLiquid[k]) * toward;
    }
    frameF[30] = inLiquid.yellow;
    frameF[31] = inLiquid.green;
    device.queue.writeBuffer(frameBuf, 0, frameData);
    writeSky(sky);
    device.queue.writeBuffer(lightBuf, 0, ordered);
    writeLook();
    // A number of the last pass's changed (in the tuning panel) makes its pipeline again, now.
    const said = JSON.stringify(finalConstants());
    if (said !== finalSaid) {
      finalSaid = said;
      final = device.createRenderPipeline(described(finalModule, 'post final', [screenFormat], { constants: finalConstants() }));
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
    // After a restart the grid still holds the old water until the liquid has stepped, so both
    // keep starting from nothing until the picture's clock has moved.
    if (settling && dt > 0) settling = false;
    if (settling) return;
    if (mix.mist > 0) {
      mistFresh = false;
      corner = [frameF[4], frameF[5]];
    }
    if (memory && mix.damp > 0) wetFresh = false;
  }

  // `reset` starts the mist and the memory of wetness again, for a caller that knows the level
  // has restarted; wrapping the liquid's reset above does the same for today's caller.
  // `gpu()` is the GPU's time, `{ post, liquid, now }` in milliseconds as src/gputime.js reads it,
  // or `{ none }` saying why there is none.
  const gpu = () => (gpuTime ? (gpuTime.read() ?? { none: 'waiting for the first reading' }) : { none: 'not offered by this adapter' });
  return { draw, reset: forget, useLevel, gpu };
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
