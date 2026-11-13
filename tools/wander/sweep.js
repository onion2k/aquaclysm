// The sweep: at each stage, once the carry has set its goals and waited for its water, the player is
// set down at every place the proof (tools/reach.mjs) says they can come to rest at that stage, one
// in each square of 32 pixels, and the proof's question is asked from there with the real water as
// it lies. A random wanderer was seen to look at a quarter of a stage's places in three minutes; the
// sweep looks at all of them. A place the proof can fly to is a place a player can be at that stage,
// so a goal lost from it, with the water as it really lay, is a real place to be stuck, on the one
// assumption that the player could have arrived there at that moment. It is not a check, which is
// why it is not an .mjs.
import { SQUARE, squareOf } from './carry.js';

// How much of the water moved between two maps of it (particles in each 2px cell, row by row, `gw`
// cells across): the share of the particles that changed square of 32 pixels, half the sum of the
// squares' differences over all the particles. Counted by squares and not cells, so that particles
// jittering between the cells of a pool at rest do not count as moving. Water is taken as still
// below 2 in a hundred.
export const STILL = 0.02;
export function moving(before, now, gw, cell = 2) {
  const per = SQUARE / cell;
  const gh = now.length / gw;
  const sw = Math.ceil(gw / per);
  const a = new Float64Array(sw * Math.ceil(gh / per));
  let total = 0;
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const k = Math.floor(y / per) * sw + Math.floor(x / per);
      a[k] += now[y * gw + x] - before[y * gw + x];
      total += now[y * gw + x];
    }
  let diff = 0;
  for (const d of a) diff += Math.abs(d);
  return total ? diff / 2 / total : 0;
}

// One resting place for each square: the one whose middle is nearest the square's own. A place is
// the top-left of the player's box, as the proof keeps it.
export function sweepPlaces(rests, w = 10, h = 14) {
  const best = new Map();
  for (const p of rests) {
    const mx = p.x + w / 2;
    const my = p.y + h / 2;
    const k = squareOf(mx, my);
    const cx = (Math.floor(mx / SQUARE) + 0.5) * SQUARE;
    const cy = (Math.floor(my / SQUARE) + 0.5) * SQUARE;
    const d = (mx - cx) ** 2 + (my - cy) ** 2;
    const had = best.get(k);
    if (!had || d < had.d) best.set(k, { x: p.x, y: p.y, square: k, d });
  }
  // Set down on a whole pixel, and the higher one, so that a place is never inside the floor.
  return [...best.values()].map(({ d, ...p }) => ({ ...p, x: Math.round(p.x), y: Math.floor(p.y) }));
}

// The places in an order that keeps each move short: from where the player is, always the nearest
// not yet visited. It is not the shortest tour, but no move is long while a short one is left.
export function sweepOrder(places, from) {
  const left = places.slice();
  const out = [];
  let at = from;
  while (left.length) {
    let k = 0;
    let best = Infinity;
    left.forEach((p, i) => {
      const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
      if (d < best) (best = d), (k = i);
    });
    at = left.splice(k, 1)[0];
    out.push(at);
  }
  return out;
}

// One stage's sweep, given what the page and the workers do:
//
//   visit(place)          sets the player down there and lets them come to rest; gives back the
//                         capture (where they came to rest and all that an asking needs), or null
//                         if nothing could be asked there (the way out was reached)
//   ask(capture)          a promise of the asking's answer, { lost, unsettled, ... }
//   strong(capture, ids)  a promise of those of the goals that every stronger search still loses
//
// Every place is visited in turn without waiting for its answer. A place whose goal is lost, and
// still lost by the stronger searches, is kept; once every place has been visited, each kept place is
// gone back to and asked again with the water as it lies then, and a goal lost both times and by the
// stronger searches both times is a finding. Water still on its way, or a search that missed a way
// out, is asked a second time before it is believed.
export async function sweepStage(places, { visit, ask, strong }) {
  const visited = [];
  const kept = [];
  const pending = [];
  for (const place of places) {
    const cap = await visit(place);
    visited.push({ place, cap });
    if (!cap) continue;
    pending.push(
      ask(cap).then(async (first) => {
        if (first.unsettled || !first.lost?.length) return;
        const still = await strong(cap, first.lost);
        if (still.length) kept.push({ place, cap, first, still });
      }),
    );
  }
  await Promise.all(pending);
  const findings = [];
  const again = [];
  for (const k of kept) {
    const cap = await visit(k.place);
    if (!cap) continue;
    const second = await ask(cap);
    const lost = (second.unsettled ? [] : second.lost ?? []).filter((g) => k.still.includes(g));
    const still = lost.length ? await strong(cap, lost) : [];
    again.push({ place: k.place, lost: still });
    if (still.length) findings.push({ place: k.place, goals: still, first: { cap: k.cap, answer: k.first, strong: k.still }, second: { cap, answer: second, strong: still } });
  }
  return { visited, kept, again, findings };
}
