// The colours everything is drawn in, said once, so the pixel art, the readouts and anything
// else that draws agree on what red is.

// The Sweetie 16 palette, and a few darker mixes of it for the backdrop.
export const C = {
  night: '#1a1c2c',
  plum: '#5d275d',
  red: '#b13e53',
  orange: '#ef7d57',
  yellow: '#ffcd75',
  lime: '#a7f070',
  green: '#38b764',
  teal: '#257179',
  navy: '#29366f',
  blue: '#3b5dc9',
  sky: '#41a6f6',
  cyan: '#73eff6',
  white: '#f4f4f4',
  silver: '#94b0c2',
  steel: '#566c86',
  slate: '#333c57',
  deep: '#232840',
  brick: '#1f2236',
  pitch: '#0b0c14',
  // The sunny world's, where a level is open to the sky (`src/places.js`). The cave is drawn in
  // the nineteen above and none of these. The sky from overhead down to the horizon, and the
  // underside of a cloud (a cloud's top is `white`).
  zenith: '#1f7fe0',
  air: '#3d9df0',
  haze: '#6fc0f8',
  horizon: '#b5e4fb',
  cloudShade: '#d3e9fa',
  // Tanks far off, a shade from the sky, and nearer ones with their orange rails.
  farTank: '#8fc4ee',
  farTankShade: '#78b3e6',
  midTank: '#9fb3cc',
  midTankLight: '#c3d3e4',
  midTankShade: '#7f95b3',
  midRail: '#f29a4a',
  // The sandstone wall behind the level, and the shadow a ledge throws on it.
  wallBrick: '#dcc7a3',
  wallAlt: '#d2bb94',
  wallLight: '#eddcbd',
  wallMortar: '#b9a07c',
  shade: '#9c8463',
  // Stone blocks to stand on, the soil under their turf, the grass and a flower's petal.
  stone: '#a29fbe',
  stoneLight: '#d4d1e4',
  stoneShade: '#5a5680',
  stoneDeep: '#6f6b94',
  soil: '#a8703f',
  soilDark: '#7d4e2b',
  grass: '#5fcf3a',
  grassLight: '#b6f25c',
  grassDark: '#2f9a3b',
  petalPink: '#ff9cbc',
  // The trim on a vessel's rim, and the line round everything in front of the water.
  rust: '#f28a2e',
  rustDark: '#c4621f',
  ink: '#2b2d4a',
  // The face of frozen water, ice, in sun and in the cave: a white with the cold in it,
  // paler than any water, and its cool shade, so a block of it reads as cut and not poured.
  rime: '#cfe7f3',
  rimeShade: '#9dbfd6',
  // The player's own, in the cave and in the sun, taken from the title's painting of them (art/title.webp): their hair, their
  // face and bare arms, and the leather of their gloves, belt and boots. The rest of them is the Sweetie 16's.
  hair: '#8f4a25',
  skin: '#f6c79d',
  leather: '#6e4023',
};

// A palette colour with some of it let through, as glass is drawn, written as the rgba() a canvas takes. The alpha is said as it is
// to be written, so `see(C.night, 0.5)` and a computed `see(C.night, a.toFixed(3))` are both exactly what rgba() spelt out would be.
export const see = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

// The three liquids, each in the tones the liquid's drawing uses (`BODY` and `POINTS` in src/liquid.js): its body, its deep (the colour
// of still water under nine and eighteen pixels of itself) and the pale band under its surface, which also dresses its spray and its
// droplets. The line where it meets the air is the same white for all of them. Water is the blue it has always been, the Sweetie 16's
// sky, blue and cyan; yellow and green are gold and jade (plans/tall.md, B1 of the sheet). Body against body and deep against deep, any two
// of the liquids differ by 10 or more in L*, to an ordinary eye and through the three kinds of colour-blindness (tools/shapes.mjs
// holds it); the bands, being the pale edge of each, lie nearer one another, and are told by the body under them.
export const LIQUID = {
  water: { body: C.sky, deep: C.blue, band: C.cyan },
  yellow: { body: C.yellow, deep: '#f0cc50', band: '#fff1c2' },
  green: { body: '#0c947c', deep: '#0f4f3c', band: '#8fe6c8' },
};
