// Where the screen looks. It follows the player, a little ahead of where they are going, and
// is the one place a shake or a lurch is added, so the picture and anything fixed to it never
// disagree about where the level is. It only reads the game: nothing the game does depends on it.
// How much of the shake and the lurch is shown is the player's (`motion`, handed in by
// `src/main.js` from the settings); the follow is not motion in that sense and is always shown.
// It knows no kind of part: how hard each part's events shake it, and which parts tremble it
// while they move, are said by the kind's effect, in `src/effects/`.
import { T } from './tuning.js';
import { gather, effectsOf } from './effects/index.js';

// Every number of the camera's feel. Rates are per second, lengths are level pixels.
export const CAM = {
  // How fast the view closes on where it wants to be, and how far down the screen the player sits.
  ease: 7,
  anchorY: 0.55,
  // Looking ahead: this far the way the player faces, plus this much of their speed, and
  // it swings round slowly so that turning on the spot does not throw the level about.
  leadFacing: 22,
  leadSpeed: 0.3,
  leadEase: 2.4,
  // Falling shows more of what is below, rising a little of what is above.
  leadVertical: 0.12,
  leadUp: 12,
  leadDown: 34,
  // The shake loses this much a second, and this share of itself as well, so a hard knock
  // is mostly gone at once and all of it is gone soon.
  shakeFade: 0.5,
  shakeFadeShare: 2.5,
  // The furthest a full shake moves the view. The reach goes with the shake raised to
  // `shakeCurve`, so a small one is smaller than its share and a tremble is barely a pixel.
  shakePixels: 4,
  shakeCurve: 1.5,
  // What each event is worth, from 0 to 1. The largest wins: they do not add up. A part's are
  // said in its effect; the run's are here.
  shakes: { ...gather('camera', 'shakes'), fuelOut: 0.12, win: 0.55 },
  // A landing shakes from this speed up, fully at the fastest fall, and lurches the view down.
  landFrom: 150,
  landShake: 0.4,
  landLurch: 4,
  // Going under shakes by speed too, less, and the lurch springs back at this rate.
  splashShake: 0.3,
  lurchEase: 9,
  // While a part that trembles the screen moves (as it is hauled open) it trembles this much.
  rumble: 0.3,
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// `size` is the level's (`level.size`), asked for: a camera that stops at the edges of another size of level
// would show what is not there. `reset(size)` hands it another level's, as a new level begins.
// Where the view comes to rest on a player standing still at `p` (their top left) and facing `facing` (1, -1, or 0 for neither): the corner and size of a view
// `viewW` by `viewH` in a level of `size`. It is what `follow` settles to, said without a camera, for a tool that asks what a player can see from a place.
export function viewAt(p, size, { facing = 0, viewW = 480, viewH = 270 } = {}) {
  const hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: hold(p.x + T.playerW / 2 - viewW / 2 + facing * CAM.leadFacing, 0, Math.max(0, size.pxW - viewW)),
    y: hold(p.y + T.playerH / 2 - viewH * CAM.anchorY, 0, Math.max(0, size.pxH - viewH)),
    w: viewW,
    h: viewH,
  };
}

export function createCamera(viewW, viewH, size) {
  let maxX = 0;
  let maxY = 0;
  const bound = (to) => {
    if (!Number.isFinite(to?.pxW) || !Number.isFinite(to?.pxH)) throw new Error('The camera is kept inside a level, and was given no size for it.');
    maxX = Math.max(0, to.pxW - viewW);
    maxY = Math.max(0, to.pxH - viewH);
  };
  bound(size);
  let leadX = 0;
  let leadY = 0;
  let lurch = 0;
  // Where the shake and the lurch put the view this step, at full motion: kept apart, and scaled
  // by `motion` only when the view is asked for, so a change of motion is seen at the next frame
  // even while nothing steps (on the pause).
  let offX = 0;
  let offY = 0;
  let lurchY = 0;
  // The camera's own clock, counted in steps, which the shake's wobble is read from.
  let clock = 0;
  // How far along each part that trembles the screen was a step ago, by its id.
  const was = new Map();

  const knock = (amount) => {
    if (amount > c.shake) c.shake = Math.min(1, amount);
  };

  const c = {
    x: 0,
    y: 0,
    // How hard the screen is shaking, from 0 to 1. The post pass reads it too.
    shake: 0,
    // How much of the shake and the lurch is shown, from 0 to 1: all of both at 1, half the shake
    // and no lurch at a half, neither at 0. The shake itself is counted the same whatever it is.
    motion: 1,
    placed: false,
    reset(next) {
      if (next) bound(next);
      c.placed = false;
      c.shake = 0;
      leadX = leadY = lurch = offX = offY = lurchY = 0;
      clock = 0;
    },
    // Told of everything that happens in the game, to shake or lurch at what deserves it.
    event(e, game) {
      if (!e) return;
      if (e.type === 'land' && e.speed > CAM.landFrom) {
        const hard = clamp((e.speed - CAM.landFrom) / (T.maxFall - CAM.landFrom), 0, 1);
        knock(CAM.landShake * hard);
        lurch = Math.max(lurch, CAM.landLurch * hard);
      } else if (e.type === 'splash') {
        knock(CAM.splashShake * clamp((e.speed || 0) / T.maxFall, 0, 1));
      } else if (Object.hasOwn(CAM.shakes, e.type)) {
        knock(CAM.shakes[e.type]);
      }
    },
    // `at`, a corner `{ x, y }` in level pixels, sends the view exactly there (cut to the level, no
    // lead and no ease): the ending's climb is the game's and not the player's. The shake, the lurch
    // and the rumble go on as ever over it. With none, the view follows the player.
    follow(game, dt, at = null) {
      const p = game.player;
      clock += dt;

      if (at && Number.isFinite(at.x) && Number.isFinite(at.y)) {
        c.x = clamp(at.x, 0, maxX);
        c.y = clamp(at.y, 0, maxY);
        // The lead picks up from nothing when the player is followed again.
        leadX = leadY = 0;
        c.placed = true;
      } else {
        // The lead is eased by itself, apart from the view, so a turn swings the view round
        // rather than snapping it, and the view can still keep up with a fast fall.
        const k = Math.min(1, CAM.leadEase * dt);
        const wantX = p.facing * CAM.leadFacing + p.vx * CAM.leadSpeed;
        const wantY = clamp(p.vy * CAM.leadVertical, -CAM.leadUp, CAM.leadDown);
        leadX = c.placed ? leadX + (wantX - leadX) * k : 0;
        leadY = c.placed ? leadY + (wantY - leadY) * k : 0;

        const tx = clamp(p.x + T.playerW / 2 - viewW / 2 + leadX, 0, maxX);
        const ty = clamp(p.y + T.playerH / 2 - viewH * CAM.anchorY + leadY, 0, maxY);
        const follow = c.placed ? Math.min(1, CAM.ease * dt) : 1;
        c.x += (tx - c.x) * follow;
        c.y += (ty - c.y) * follow;
        c.placed = true;
      }

      // A part that is hauled open over a second or two is felt for as long as it moves.
      for (const { effect, parts } of game.parts ? effectsOf(game) : []) {
        if (!effect.rumble) continue;
        for (const part of parts) {
          const now = effect.rumble(part);
          if (now === null || now === undefined) continue;
          if (now > (was.get(part.id) ?? 0) && now < 1) knock(CAM.rumble);
          was.set(part.id, now);
        }
      }

      // The wobble is a few sines that never line up, read from the camera's own clock, so
      // the same steps shake the same way and no chance is drawn for it.
      const reach = Math.pow(c.shake, CAM.shakeCurve) * CAM.shakePixels;
      offX = reach * (Math.sin(clock * 83) * 0.6 + Math.sin(clock * 47 + 1.3) * 0.4);
      offY = reach * (Math.sin(clock * 71 + 0.7) * 0.6 + Math.sin(clock * 113 + 2.1) * 0.4);
      lurchY = lurch;
      lurch = lurch < 0.05 ? 0 : lurch * (1 - Math.min(1, CAM.lurchEase * dt));
      c.shake = Math.max(0, c.shake - (CAM.shakeFade + c.shake * CAM.shakeFadeShare) * dt);
    },
    // How far the shake and the lurch move the view from where it follows, in level pixels, at
    // the motion asked for, before it is cut to whole pixels and to the level. The lurch is shown
    // only above half motion, all of it at full.
    offset() {
      const m = Number.isFinite(c.motion) ? clamp(c.motion, 0, 1) : 1;
      const l = Math.max(0, 2 * m - 1);
      return { x: offX * m, y: offY * m + lurchY * l };
    },
    // The top-left corner of what is on screen, in whole level pixels, never outside the
    // level: a shake at the edge of the level is cut short rather than showing what is not there.
    view() {
      const off = c.offset();
      return { x: clamp(Math.round(c.x + off.x), 0, maxX), y: clamp(Math.round(c.y + off.y), 0, maxY) };
    },
  };
  return c;
}
