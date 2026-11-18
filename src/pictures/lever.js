// What is seen of a lever: a riveted mount on the floor with a dial of two notches, and a handle
// on a pivot leaning over to one side or the other, a ball on its end. Which way the handle
// leans is what says how it is thrown, so it is read without its colour; the ball and the lamp
// in the notch it points at are red while it is off and green while it is on, to say so twice.
// From the mount a wire of small lamps runs to each part the lever drives, over the rock's face,
// and ends in a larger lamp on that part, so what a lever changes is seen without being followed:
// the lamps are dark while it is off and green and glowing while it is on, and after a throw the
// change runs along them from the lever. A lever whose entry says `wire: false` (the mains, which
// the player does not throw) draws none, and one that says `wire: { <id>: [{ x, y }] }` sends the
// wire to that part through those corners, in tiles: the field is the picture's alone, as a pipe's
// `path` is, and the rule only holds that it is well made.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { REST } from '../parts/lever.js';
import { seen, line, around, canvasOf } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds
// them: a small one on the lit notch, so a lever is found in the dark and its state read there.
const LIGHTS = {
  // A lit wire's own, small and weak so they are the first a busy scene drops: one in every few
  // lamps along the line, and none while it is dark.
  wire: { radius: 16, strength: 0.28, rgb: [0.55, 1, 0.35] },
  leverOff: { radius: 22, strength: 0.55, rgb: [1, 0.3, 0.3] },
  leverOn: { radius: 22, strength: 0.6, rgb: [0.55, 1, 0.35] },
};
// How far over the handle leans from upright at each end of its throw, in degrees, how long it
// is from the pivot to the ball, in pixels.
const PICTURE = { leverLean: 42, leverReach: 10 };
// A wire's numbers: how far apart its lamps are along it, in pixels, and how many lamps between one
// that gives light and the next.
const WIRE = { spacing: 16, glowEvery: 4 };

// The wires of a lever, one to each part it drives that says where a wire to it ends, worked out
// once a level from its entries and kept. Each is its route, from the side of the lever's mount
// (the side the part is on) out a few pixels and then, to the part's socket, upright first and
// then across as a pipe's runs are turned, through the corners the entry gives by hand
// (`wire: { <id>: [{ x, y }] }`, tiles) where the worked-out route reads badly; its lamps along
// it, by how far from the lever each is; and the wire in each state painted once to a canvas of its
// own, since a canvas copied costs no rectangles where fifty lamps drawn would. A lever with
// `wire: false` has none.
function wiresOf(l, place) {
  return place.once(`wire:${l.id}`, () => {
    if (l.wire === false) return [];
    const wires = [];
    for (const id of place.driven(l.id)) {
      const end = place.socket(id);
      if (!end) continue;
      const corners = (l.wire?.[id] ?? []).map((c) => ({ x: Math.round((c.x + 0.5) * TILE), y: Math.round((c.y + 0.5) * TILE) }));
      wires.push(wireOf(id, routeOf(l, [...corners, end]), end));
    }
    return wires;
  });
}

// The points of a route from the lever's mount through `via`, every leg flat or upright: a leg that
// is neither goes up or down first and then across.
function routeOf(l, via) {
  const right = via[0].x >= (l.x + 1) * TILE;
  // The top of the mount, in the middle of the tile row it stands in, and out to the middle of the
  // tile beside the lever, so a corner given in tiles lies on the same lines.
  const foot = (l.y + 2) * TILE - 4;
  const start = { x: right ? (l.x + 2) * TILE - 2 : l.x * TILE + 2, y: foot };
  const points = [start, { x: right ? (l.x + 2) * TILE + TILE / 2 : (l.x - 1) * TILE + TILE / 2, y: foot }];
  for (const next of via) {
    const last = points.at(-1);
    if (next.x !== last.x && next.y !== last.y) points.push({ x: last.x, y: next.y });
    if (next.x !== points.at(-1).x || next.y !== points.at(-1).y) points.push(next);
  }
  return points;
}

// A lamp is a lens in a bezel, five pixels square, and the one at the part's socket seven: the
// bezel is a light rim and a dark foot, so an unlit one is found on the rock, and the lens is dark
// until the wire is lit. The conduit between is one pixel.
function lampAt(x, cx, cy, size, lit) {
  const r = (size - 1) / 2;
  x.fillStyle = C.slate;
  x.fillRect(cx - r, cy - r, size, size);
  x.fillStyle = C.steel;
  x.fillRect(cx - r, cy - r, size, 1);
  x.fillRect(cx - r, cy - r, 1, size);
  x.fillStyle = C.silver;
  x.fillRect(cx - r, cy - r, 1, 1);
  x.fillStyle = lit ? C.lime : C.deep;
  x.fillRect(cx - r + 1, cy - r + 1, size - 2, size - 2);
  if (lit) {
    x.fillStyle = C.white;
    x.fillRect(cx - r + 1, cy - r + 1, 1, 1);
  }
}

function wireOf(id, points, end) {
  const legs = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    legs.push({ a, b, at: length, flat: a.y === b.y });
    length += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
  }
  // A lamp every `spacing` along it, the first half a step out, none within reach of the big one.
  const lamps = [];
  for (let d = WIRE.spacing / 2, k = 0; d < length - 6; d += WIRE.spacing, k++) {
    const leg = legs.findLast((q) => q.at < d);
    const at = d - leg.at;
    const x = leg.a.x + (leg.flat ? Math.sign(leg.b.x - leg.a.x) * at : 0);
    const y = leg.a.y + (leg.flat ? 0 : Math.sign(leg.b.y - leg.a.y) * at);
    lamps.push({ x, y, d, size: 5, glows: k % WIRE.glowEvery === 2 });
  }
  lamps.push({ x: end.x, y: end.y, d: length, size: 7, glows: false, socket: true });
  const x0 = Math.min(...points.map((p) => p.x)) - 4;
  const y0 = Math.min(...points.map((p) => p.y)) - 4;
  const w = Math.max(...points.map((p) => p.x)) + 5 - x0;
  const h = Math.max(...points.map((p) => p.y)) + 5 - y0;
  for (const lamp of lamps) Object.assign(lamp, { sx: lamp.x - (lamp.size - 1) / 2 - x0, sy: lamp.y - (lamp.size - 1) / 2 - y0 });
  const states = [false, true].map((lit) => {
    const canvas = canvasOf(w, h);
    const x = canvas.getContext('2d');
    x.fillStyle = C.steel;
    for (const { a, b } of legs) x.fillRect(Math.min(a.x, b.x) - x0, Math.min(a.y, b.y) - y0, Math.abs(b.x - a.x) + 1, Math.abs(b.y - a.y) + 1);
    for (const lamp of lamps) lampAt(x, lamp.x - x0, lamp.y - y0, lamp.size, lit);
    return canvas;
  });
  return { id, x: x0, y: y0, w, h, length, lamps, states, end, points };
}

// How much of the lever's rest after a throw has gone, from 0 at the throw to 1 at rest: the change
// runs from the lever to the far end in that time. Only the lever's own `rest` is read, so at rest
// it is 1 and nothing is drawn that is not still.
const goneOf = (l) => (l.rest > 0 ? 1 - Math.min(l.rest, REST) / REST : 1);

// The wires, each blitted in the state the lever is in. While the lever rests after a throw the
// wire is blitted as it was, and each lamp nearer than the part of the rest that has gone is
// copied over it from the new state's canvas, which costs no rectangle either.
function drawWires(ctx, l, view) {
  const gone = goneOf(l);
  for (const wire of wiresOf(l, view.place)) {
    if (!seen(view, wire.x, wire.y, wire.w, wire.h)) continue;
    const sweeping = gone < 1;
    ctx.drawImage(wire.states[l.on !== sweeping ? 1 : 0], wire.x, wire.y);
    if (!sweeping) continue;
    const fresh = wire.states[l.on ? 1 : 0];
    for (const lamp of wire.lamps) {
      if (lamp.d > gone * wire.length) break;
      const s = lamp.size;
      if (seen(view, wire.x + lamp.sx, wire.y + lamp.sy, s, s)) ctx.drawImage(fresh, lamp.sx, lamp.sy, s, s, wire.x + lamp.sx, wire.y + lamp.sy, s, s);
    }
  }
}

// Where the end of the handle is for how far it has been thrown, from the pivot.
function tip(swing) {
  const a = ((-1 + 2 * swing) * PICTURE.leverLean * Math.PI) / 180;
  return { dx: Math.round(Math.sin(a) * PICTURE.leverReach), dy: -Math.round(Math.cos(a) * PICTURE.leverReach) };
}

export default {
  knobs: { lights: LIGHTS, picture: PICTURE },
  depth: 80,
  // The states a player must tell apart, for tools/shapes.mjs: thrown one way, and the other.
  pairs: [
    { name: 'off and on', a: (l) => Object.assign(l, { on: false, swing: 0, out: 0 }), b: (l) => Object.assign(l, { on: true, swing: 1, out: 1 }) },
    // The wire's lamps, dark and lit, with the handle in the same place in both.
    {
      name: 'its wire dark and lit',
      a: (l) => Object.assign(l, { on: false, swing: 0.5, out: 0 }),
      b: (l) => Object.assign(l, { on: true, swing: 0.5, out: 1 }),
    },
  ],
  front(ctx, l, game, view) {
    // The lamps of the wires are light and not stuff, so they have no ink.
    if (!view.inking) drawWires(ctx, l, view);
    const { x, y, w, h } = l.box;
    if (!seen(view, x - 2, y - 4, w + 4, h + 4)) return;
    const px = x + w / 2;
    const py = y + h - 5;
    // The dial behind the handle: a notch to each side, the one it points at lit.
    for (const side of [-1, 1]) {
      const lit = (side > 0) === l.on;
      ctx.fillStyle = C.slate;
      ctx.fillRect(px + side * 6 - 1, py - 8, 3, 3);
      ctx.fillStyle = lit ? (l.on ? C.lime : C.red) : C.deep;
      ctx.fillRect(px + side * 6, py - 7, 1, 1);
    }
    // The handle, from the pivot to its ball, two pixels thick with its lit edge along one side.
    const { dx, dy } = tip(l.swing);
    line(ctx, px - 1, py - 1, px - 1 + dx, py - 1 + dy, C.steel, 2);
    line(ctx, px - 1, py - 1, px - 1 + dx, py - 1 + dy, C.silver, 1);
    ctx.fillStyle = C.slate;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 4, 4);
    ctx.fillStyle = l.on ? C.lime : C.red;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 3, 3);
    ctx.fillStyle = C.white;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 1, 1);
    // The mount on the floor and the pivot pin, in front of the foot of the handle.
    ctx.fillStyle = C.slate;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 4);
    ctx.fillRect(px - 3, py - 2, 6, 3);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 1);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x + 3, y + h - 2, 1, 1);
    ctx.fillRect(x + w - 4, y + h - 2, 1, 1);
    ctx.fillRect(px - 1, py - 1, 2, 2);
  },
  lights(l, game, put, place) {
    put(l.box.x + l.box.w / 2 + (l.on ? 6 : -6), l.box.y + l.box.h - 12, l.on ? LIGHTS.leverOn : LIGHTS.leverOff);
    // The wires' lamps give light as far as the change has run along them, and none while dark: a
    // small one at some of the lamps and at the part's socket, the lever's own light at half.
    const gone = goneOf(l);
    for (const wire of wiresOf(l, place)) {
      for (const lamp of wire.lamps) {
        if ((lamp.d <= gone * wire.length) !== l.on || !(lamp.glows || lamp.socket)) continue;
        put(lamp.x, lamp.y, lamp.socket ? LIGHTS.leverOn : LIGHTS.wire, lamp.socket ? 0.5 : 1);
      }
    }
  },
  keep: (l) => ({ mushrooms: [around((l.x + 1) * TILE, (l.y + 1) * TILE, 16)] }),
};
