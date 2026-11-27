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
  // The chance in a substep that a water particle in reach of yellow, or a yellow one in reach of water, or either of green,
  // turns green. Written into the liquid's shader when the page loads.
  mix: 0.008,

  // Player. Speeds in pixels a second.
  playerW: 10,
  playerH: 14,
  gravity: 520,
  thrust: 1100,
  maxRise: 105,
  // Letting go of the jet mid-climb brings the rise down to this share of the pack's full
  // climbing speed. It must stay well under the share that a held climb is of the best tapped one
  // without it (0.58 for the plain pack, 0.51 for the best a gift makes), or tapping climbs higher
  // than holding: 0.5 already does. tools/jet.mjs searches for a way.
  letGo: 0.4,
  maxFall: 280,
  // The down burn (the jetpack turned over, held with `down`) pushes down by this share of the
  // jet's thrust: in full water it drives the player down against their float, a dive. Let go,
  // the float takes them back up. It never speeds a fall past `maxFall`.
  downThrust: 0.6,
  // Under water the down burn spends the tank more slowly: burnt wholly under, a tank lasts this
  // many times as long as it does in the air, and partly under, in between as the player is wet. So
  // a dive goes about twice as deep, and in the air the burn costs what the jet does.
  diveLasts: 2,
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
  // The keel (src/parts/upgrade.js): the share of wetness at which the ground and the air hold a body that holds no direction no more at
  // all. Under it they hold it less the wetter it is. A quarter: a stream half a tile deep wets a standing body by about three tenths, and
  // at a half the body was let go only in the deeper stretches (a made-up channel ridden in 82 s by the median, 30 s at a quarter, 24 at a tenth).
  keelWet: 0.25,

  // Mechanisms. Needs are in particles.
  bucketNeed: 1150,
  bucketSpeed: 16,
  wellEmpty: 100,
  wellFull: 2500,
  liftUp: 40,
  liftDown: 70,
  wheelNeed: 4000,
  // The raft rests on the floor until its vessel holds more than `raftEmpty` and is at the top
  // of its travel at `raftFull`. It follows at these speeds, in pixels a second, after a
  // reading smoothed over `raftSmooth` seconds, and it stays put while it is within
  // `raftSlack` pixels of where the reading says, which is what keeps it from shaking.
  // `raftFull` is the secret shaft filled to its brim at resting density. The real liquid reads
  // about 2330 there once it settles, so the top is reached with room to spare, and it rises at
  // about 11px a second, which `raftUp` outruns, so the rider stays on the deck and dry.
  raftEmpty: 40,
  raftFull: 2080,
  raftUp: 30,
  raftDown: 30,
  raftSmooth: 0.4,
  raftSlack: 1,
  // The scales are at full tilt when one pan holds `scalesNeed` particles more than the other,
  // unless their entry says its own `need`. They go after the tilt the weights say, smoothed over
  // `scalesSmooth` seconds, at `scalesSpeed` pixels a second of a pan's travel, and stay put while
  // within `scalesSlack` pixels of it. But a pan holding more than `scalesDry` rows of its floor's
  // cells of water at rest is lifted only in strides of `scalesStride` pixels or more, at full
  // speed: lifted a cell at a time, its water is thrown out of it (tools/kinds/scales/liquid.mjs
  // found 20 to 48 pixels a second threw out least). The player standing on a pan weighs
  // `scalesPlayer` particles, the water their box holds at rest (70) over the float that bears
  // them up (1.4), so stepping onto a level pan of four tiles' travel settles it by a cell. A
  // leaking pan's grate is `scalesGrate` cells wide in the middle of its floor. The beam creaks
  // every `scalesCreak` pixels a pan moves.
  scalesNeed: 1200,
  scalesSpeed: 40,
  scalesSmooth: 0.4,
  scalesSlack: 1,
  scalesStride: 16,
  scalesDry: 4,
  scalesPlayer: 50,
  scalesGrate: 1,
  scalesCreak: 16,

  // Things to do. A gem is taken when the player's box comes within this many pixels of its middle.
  gemReach: 5,
  // A sprout is this tall, and its sensor is a box this size standing on the ground around it.
  sproutH: 12,
  sproutBoxW: 32,
  sproutBoxH: 16,
  // It drinks what its sensor counts, in particles: nothing under a sip, so a stray drop is not
  // rain, and no more than a gulp at once, so a flood still takes a moment to flower it. It
  // flowers when it has drunk its thirst, in particles times seconds.
  sproutSip: 3,
  sproutGulp: 16,
  sproutThirst: 24,
  // A vine drinks what the sensor at its foot counts, as a sprout does: nothing under a sip, no
  // more than a gulp at once. Each tile it grows takes `vineNeed` particles times seconds of it,
  // unless its entry says its own `need`; so a stream grows it a tile a second or so, and a
  // trickle much slower. Its leaves are this many pixels thick.
  vineSip: 3,
  vineGulp: 48,
  vineNeed: 30,
  vineLeaf: 4,
};
