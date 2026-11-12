// Every number worth tinkering with, in one place. The game, the liquid and the level all
// read from here, so a feel change is one edit and a reload.
export const T = {
  // The fixed step everything advances by, in seconds.
  step: 1 / 60,

  // Liquid. Lengths are in level pixels, and `rest` is particles per 2px sim cell.
  rest: 2,
  substeps: 6,
  liquidGravity: 360,
  // How hard compressed liquid pushes back. Higher is less squashy and needs more substeps.
  stiffness: 100000,
  // How much a particle takes on its neighbours' velocity each substep: the liquid's thickness.
  viscosity: 0.06,
  // Tanks start this much denser than rest, filled to this fraction of their height.
  tankDensity: 1.15,
  tankFill: 0.85,
  // Seconds a lone droplet lies on a floor before it dries up.
  dryAfter: 3,

  // Player. Speeds in pixels a second.
  playerW: 10,
  playerH: 14,
  gravity: 520,
  thrust: 1100,
  maxRise: 105,
  maxFall: 280,
  maxRun: 85,
  accelGround: 900,
  accelAir: 520,
  frictionGround: 1100,
  frictionAir: 150,
  fuelSeconds: 0.8,
  refillGround: 0.35,
  refillWater: 2.0,
  // Buoyancy as a multiple of gravity when fully under, and how fast water drags the player along.
  buoyancy: 1.4,
  waterDrag: 3,

  // Mechanisms. Needs are in particles.
  bucketNeed: 1150,
  bucketSpeed: 16,
  wellEmpty: 100,
  wellFull: 2500,
  liftUp: 40,
  liftDown: 70,
  wheelNeed: 4000,
};
