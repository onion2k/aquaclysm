// The sweep: at each stage, once the carry has set its goals and waited for its water, the player is
// set down at every place the proof (tools/reach.mjs) says they can come to rest at that stage, one
// in each square of 32 pixels, and the proof's question is asked from there with the real water as
// it lies. A random wanderer was seen to look at a quarter of a stage's places in three minutes; the
// sweep looks at all of them. A place the proof can fly to is a place a player can be at that stage,
// so a goal lost from it, with the water as it really lay, is a real place to be stuck, on the one
// assumption that the player could have arrived there at that moment. It is not a check, which is
// why it is not an .mjs.
import { SQUARE, squareOf } from './carry.js';

// A target lost from this many places running in a stage's sweep, the three stronger searches
// agreeing at each, is lost from anywhere asked at that stage: it is one finding, and it is asked for
// no more in that stage. Five, since the wander asks on four threads, so five is never one handful of
// askings handed over together and answered alike; since five places of a tour that goes nearest
// first are five squares of 32 pixels, five tiles by four each way, more ground than a trap of the
// kind the hunt was made for (a well, a vessel drained under the player); and since each of them is
// four askings that agree (one of 20 flights a place and three stronger ones of 50), which no search's
// bad luck makes. Fewer would call a pit a few squares wide "anywhere"; more, and a stage whose target
// is lost from everywhere costs another place's searches for each one more: on level five
// (2026-11-14, the GPU, four threads) an asking that lost its target took about 20 seconds and each
// stronger search about 48, so a place lost costs some 41 seconds of the four threads.
//
// What that bounds. A stage of a hundred places whose target is lost from everywhere: the hundred
// set-downs, at about a second and a half each along a play, and the first askings and the stronger
// searches of the first five lost and of those in hand when the fifth is known (the stronger searches
// go first, so at most four more), some nine places at 41 seconds: about six minutes of the threads
// beside the set-downs, eight or nine minutes in all, and nothing more for that target. A target lost
// from many places but never five running (a place it is found from between) is not bounded by this:
// every place it is lost from costs its 41 seconds, and its going back as much again, which at its
// worst is over an hour for a hundred places; `--most` (tools/wander.mjs) is what bounds a run then.
export const RUNNING = 5;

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
//   visit(place)                sets the player down there and lets them come to rest; gives back
//                               the capture (where they came to rest and all that an asking needs),
//                               or null if nothing could be asked there (the way out was reached)
//   ask(capture, dropped)       a promise of the asking's answer, { lost, unsettled, asked, skipped,
//                               ... }: `asked`, the names asked for, if it says; `skipped`, why it
//                               was not asked at all. `dropped` is the targets given up on in this
//                               stage, which grows as the sweep goes: an asking still waiting for a
//                               thread leaves them out when it is handed over
//   strong(capture, ids, dropped)  a promise of those of the goals that every stronger search still
//                               loses
//   stop()                      true once the run is to stop: no place more is visited
//
// Every place is visited in turn without waiting for its answer. A place whose goal is lost, and
// still lost by the stronger searches, is kept; once every place has been visited, each kept place is
// gone back to and asked again with the water as it lies then, and a goal lost both times and by the
// stronger searches both times is a finding. Water still on its way, or a search that missed a way
// out, is asked a second time before it is believed.
//
// A target lost from `running` places running (RUNNING), in the order they were visited, the
// stronger searches agreeing at each, is given up on: it is one finding (`everywhere`, with those
// places), it is not asked for again in this stage, and no place is gone back to for it; the stage's
// other targets go on being asked. A place whose answer has not come, or whose stronger searches have
// not, breaks a run until it comes; one that did not ask for the target (its answer says what it
// asked) or never came to rest is passed over.
//
// Gives back `{ visited, kept, again, findings, everywhere, dropped, cut }`: `cut`, if `stop()` said so
// before the sweep was done, `{ at, of, again }` (places visited of those there are, and whether it
// was in the going back).
export async function sweepStage(places, { visit, ask, strong, stop = () => false, running = RUNNING }) {
  const visited = [];
  const kept = [];
  const pending = [];
  const dropped = new Set();
  const everywhere = [];
  // Every place asked from, in the order visited: its first answer and what the stronger searches
  // still lost, each null until it comes.
  const line = [];
  const judge = () => {
    const targets = new Set(line.flatMap((a) => a.first?.lost ?? []));
    for (const t of targets) {
      if (dropped.has(t)) continue;
      let run = [];
      for (const a of line) {
        if (!a.first) {
          run = [];
          continue;
        }
        if (a.first.skipped || a.first.unsettled || (a.first.asked && !a.first.asked.includes(t))) continue;
        if (!a.first.lost?.includes(t) || !a.still?.includes(t)) {
          run = [];
          continue;
        }
        run.push(a);
        if (run.length >= running) {
          dropped.add(t);
          everywhere.push({ target: t, places: run.map(({ place, cap, first }) => ({ place, cap, first })) });
          break;
        }
      }
    }
  };
  let cut = null;
  for (const [n, place] of places.entries()) {
    if (stop()) {
      cut = { at: n, of: places.length, again: false };
      break;
    }
    const cap = await visit(place);
    visited.push({ place, cap });
    if (!cap) continue;
    const entry = { place, cap, first: null, still: null };
    line.push(entry);
    pending.push(
      ask(cap, dropped).then(async (first) => {
        entry.first = first;
        const lost = first.unsettled || first.skipped ? [] : (first.lost ?? []).filter((g) => !dropped.has(g));
        const still = lost.length ? await strong(cap, lost, dropped) : [];
        entry.still = still;
        if (still.length) kept.push({ place, cap, first, still });
        judge();
      }),
    );
  }
  await Promise.all(pending);
  const findings = [];
  const again = [];
  for (const [n, k] of kept.entries()) {
    const want = k.still.filter((g) => !dropped.has(g));
    if (!want.length) continue;
    if (stop()) {
      cut = cut ?? { at: places.length, of: places.length, again: true, left: kept.length - n };
      break;
    }
    const cap = await visit(k.place);
    if (!cap) continue;
    const second = await ask(cap, dropped);
    const lost = (second.unsettled || second.skipped ? [] : (second.lost ?? [])).filter((g) => want.includes(g) && !dropped.has(g));
    const still = lost.length ? await strong(cap, lost, dropped) : [];
    again.push({ place: k.place, lost: still });
    if (still.length) findings.push({ place: k.place, goals: still, first: { cap: k.cap, answer: k.first, strong: k.still }, second: { cap, answer: second, strong: still } });
  }
  return { visited, kept, again, findings, everywhere, dropped, cut };
}

// What a run says at its end of what it swept: given each of the level's stages as
// `{ name, swept, why }` (`swept` true only for a stage swept to its end; `why`, for one that was
// not), how many findings, and `cut`, why the run was stopped before it was done (null if it was
// not), gives back `{ done, swept, unswept, line }`: the stages swept and those not, by name, and the
// last line said. "found nothing" is said of a run alone that was not cut short and swept every
// stage; otherwise what was not swept is named, so that nothing is said of a stage never asked from.
export function verdict(stages, found, cut = null) {
  const swept = stages.filter((s) => s.swept).map((s) => s.name);
  const unswept = stages.filter((s) => !s.swept).map((s) => ({ name: s.name, why: s.why ?? 'not swept' }));
  const say = (l) => l.map((s) => `"${s.name}" (${s.why})`).join('; ');
  const done = !cut;
  let line;
  if (!done) line = `NOT DONE: the run was cut short (${cut}). ${found ? `${found} finding${found > 1 ? 's' : ''}` : 'Nothing found'} in what was swept (${swept.map((s) => `"${s}"`).join(', ') || 'no stage'}); not swept: ${say(unswept)}`;
  else if (found) line = `${found} finding${found > 1 ? 's' : ''}${unswept.length ? `; not swept: ${say(unswept)}` : ''}`;
  else if (unswept.length) line = `nothing found in the ${swept.length} stage${swept.length === 1 ? '' : 's'} swept; not swept: ${say(unswept)}`;
  else line = 'found nothing';
  return { done, swept, unswept, line };
}
