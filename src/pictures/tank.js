// What is seen of a tank: its back plate and the struts it hangs from, the mouth under its plug
// and a rod to whatever opens it, the plug itself while it holds with a drip under it, and a
// dial on its wall. Its water is the liquid's, not this picture's.
import { TILE, EMPTY } from '../level.js';
import { C } from '../palette.js';
import { plate, seen, fract, inTiles } from './common.js';

// For tools/shapes.mjs: the tank and what opens it, turned this far.
function letGo(t, game, k) {
  Object.assign(game.byId[t.from], { open: k > 0, spin: k, out: k > 0 ? 1 : 0 });
  Object.assign(t, { open: k > 0, out: k > 0 ? 1 : 0 });
}

export default {
  depth: 10,
  // The states a player must tell apart, for tools/shapes.mjs: what its dial says, held, let go as
  // far as its valve has turned, and let go.
  pairs: [
    { name: 'held and half let go', a: (t, g) => letGo(t, g, 0), b: (t, g) => letGo(t, g, 0.5) },
    { name: 'half let go and let go', a: (t, g) => letGo(t, g, 0.5), b: (t, g) => letGo(t, g, 1) },
    { name: 'held and let go', a: (t, g) => letGo(t, g, 0), b: (t, g) => letGo(t, g, 1) },
  ],
  paint({ back, front }, t, level, place) {
    plate(back, t);
    // Struts up to whatever is above, so a tank hangs from something.
    for (const sx of [(t.x - 1) * TILE + 3, (t.x + t.w) * TILE + 3]) {
      let ty = t.y - 2;
      while (ty > 0 && place.at(Math.floor(sx / TILE), ty) === EMPTY) ty--;
      const top = (ty + 1) * TILE;
      const bottom = (t.y - 1) * TILE;
      if (bottom <= top) continue;
      back.fillStyle = C.slate;
      back.fillRect(sx, top, 2, bottom - top);
      back.fillStyle = C.steel;
      back.fillRect(sx, top, 1, bottom - top);
      for (let y = top + 6; y < bottom; y += 12) back.fillRect(sx - 1, y, 4, 1);
    }
    spout(front, t.plug, place.rods(t.from) ? place.byId[t.from] : null);
  },
  // A plug, bolted into the floor of its tank, and while it holds, a drip from the mouth below
  // every so often: a promise of what is behind it.
  front(ctx, t, game, view) {
    drawPlug(ctx, t, game.time, view);
    drawGauge(ctx, t, game.byId[t.from], view);
  },
  // A wire from a lever ends just under the middle of the plug, where the water will come from.
  socket: (t) => ({ x: (t.plug.x + t.plug.w / 2) * TILE, y: (t.plug.y + 1) * TILE + 4 }),
  // Water falls from the middle of the plug.
  pours: (t) => [{ x: (t.plug.x + t.plug.w / 2) * TILE, y: t.plug.y * TILE }],
  keep: (t, size) => ({
    chains: [inTiles(t.x - 3, t.y - 6, t.w + 6, t.h + 12), inTiles(t.plug.x - 3, t.plug.y, t.plug.w + 6, size.h)],
    mushrooms: [{ x: (t.plug.x + t.plug.w / 2) * TILE - 12, y: t.plug.y * TILE, w: 24, h: size.h * TILE }],
    wall: [inTiles(t.x, t.y, t.w, t.h)],
  }),
};

// Under the plug, the mouth the water will pour from, and a rod from what opens it to the plug,
// so it can be seen which valve lets out which tank. What opens it is a box in level pixels.
function spout(x, pl, v) {
  const x0 = pl.x * TILE;
  const x1 = (pl.x + pl.w) * TILE;
  const y = (pl.y + 1) * TILE;
  x.fillStyle = C.slate;
  x.fillRect(x0 - 3, y, 3, 4);
  x.fillRect(x1, y, 3, 4);
  x.fillStyle = C.silver;
  x.fillRect(x0 - 3, y, 3, 1);
  x.fillRect(x1, y, 3, 1);
  x.fillStyle = C.steel;
  x.fillRect(x0 - 1, y + 1, 1, 3);
  x.fillRect(x1, y + 1, 1, 3);
  // Only a driver that says its box in level pixels gets a rod (a valve does); one placed in tiles
  // with no width (a lever) has none, rather than a rod drawn to a place that is not a number.
  if (!v || !Number.isFinite(v.x) || !Number.isFinite(v.w)) return;
  const sx = v.x + v.w / 2;
  const near = sx < x0 ? x0 - 3 : x1 + 3;
  const a = Math.min(sx, near);
  const b = Math.max(sx, near);
  x.fillStyle = C.steel;
  x.fillRect(a, y + 1, b - a, 2);
  x.fillStyle = C.silver;
  x.fillRect(a, y + 1, b - a, 1);
}

function drawPlug(ctx, t, time, view) {
  const pl = t.plug;
  const i = t.index;
  const x = pl.x * TILE;
  const y = pl.y * TILE;
  const w = pl.w * TILE;
  if (t.open) return;
  if (!seen(view, x - 4, y, w + 8, TILE + 36)) return;
  if (seen(view, x, y, w, TILE)) {
    ctx.fillStyle = C.silver;
    ctx.fillRect(x, y, w, TILE);
    ctx.fillStyle = C.red;
    ctx.fillRect(x, y + 3, w, 2);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x, y + 7, w, 1);
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x + w - 2, y + 1, 1, 1);
  }
  const cycle = fract(time / 2.3 + i * 0.37);
  const dx = x + Math.floor(w / 2) - 1 + (i % 2);
  if (cycle < 0.45) {
    // A bead swelling at the lip.
    ctx.fillStyle = C.sky;
    ctx.fillRect(dx, y + TILE, 1, cycle < 0.25 ? 1 : 2);
  } else if (cycle < 0.75) {
    const k = (cycle - 0.45) / 0.3;
    ctx.fillStyle = C.sky;
    ctx.fillRect(dx, y + TILE + 2 + Math.round(k * k * 30), 1, 2);
    ctx.fillStyle = C.cyan;
    ctx.fillRect(dx, y + TILE + 2 + Math.round(k * k * 30), 1, 1);
  }
}

// A dial on the tank's wall. The game does not know how full a tank is, only whether it has
// been let go, so that is what the needle says: up while it holds, swung over as it empties, as
// far as what opened it has turned (`spin`, a valve's), or all the way for a driver that does
// not turn, and then the lower part of its face is shaded. A tank wired to nothing has no dial.
function drawGauge(ctx, t, v, view) {
  const x = (t.x + t.w) * TILE + 1;
  const y = t.y * TILE + 2;
  if (!v || !seen(view, x - 1, y - 1, 8, 8)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y + 1, 7, 5);
  ctx.fillRect(x + 1, y, 5, 7);
  ctx.fillStyle = C.white;
  ctx.fillRect(x + 1, y + 1, 5, 5);
  const s = t.open ? (v.spin ?? 1) : 0;
  // Once it is let go all the way, the face under the needle is shaded, as a gauge reads empty, so
  // the end of its swing is seen by more than the needle's colour.
  if (s >= 1) {
    ctx.fillStyle = C.steel;
    ctx.fillRect(x + 1, y + 4, 5, 2);
  }
  ctx.fillStyle = s >= 1 ? C.red : C.green;
  if (s < 0.34) ctx.fillRect(x + 3, y + 1, 1, 3);
  else if (s < 0.67) {
    ctx.fillRect(x + 4, y + 2, 1, 1);
    ctx.fillRect(x + 3, y + 3, 2, 1);
  } else ctx.fillRect(x + 3, y + 3, 3, 1);
  ctx.fillStyle = C.night;
  ctx.fillRect(x + 3, y + 3, 1, 1);
}
