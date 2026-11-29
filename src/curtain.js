// The curtain: what a level's ending is made of while it plays. After the last level's win the view
// climbs the level by itself, foot to head, while a list of the results goes up the screen; this is
// the line the view goes along and how far the list has gone up, and nothing else. It reads no
// clock and draws no chance: it is handed seconds (the caller's count of steps) and gives back
// where things are at that time, so the same seconds give the same answer. It is no page's and
// no part's, imports no level, and knows no kind of part.
//
// A level says where its curtain ends (`curtain: { x, y }`, tiles, the view's centre), the caller
// turns that into a corner and hands it in; `size` is the level's own (`level.size`), which this
// asks for and has none of its own to fall back on.

// Every number of the curtain's feel. Speeds and lengths are level pixels, times are seconds.
export const CURTAIN = {
  // How fast the view climbs once it is under way.
  speed: 36,
  // How long it takes to come up to that speed, and to come down from it again.
  ease: 3,
  // How long the view stands at the top after the climb, with the list at its end.
  hold: 2,
  // The pixels between the tops of two lines of the list.
  pitch: 28,
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const finite = (v, what) => {
  if (!Number.isFinite(v)) throw new Error(`The curtain was given no ${what}.`);
  return v;
};

// `from` is the corner the view is at when the curtain begins, `to` the corner it is to end at
// (clamped here so that the view stays in the level), `view` the screen's size in level pixels
// ({ w, h }) and `lines` how many lines the list has (a number).
export function createCurtain({ from, to, size, view, lines }) {
  const maxX = Math.max(0, finite(size?.pxW, 'size') - finite(view?.w, 'view'));
  const maxY = Math.max(0, finite(size?.pxH, 'size') - finite(view?.h, 'view'));
  const a = { x: clamp(finite(from?.x, 'start'), 0, maxX), y: clamp(finite(from?.y, 'start'), 0, maxY) };
  const b = { x: clamp(finite(to?.x, 'end'), 0, maxX), y: clamp(finite(to?.y, 'end'), 0, maxY) };
  const n = Math.max(0, Math.floor(finite(lines, 'lines')));
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  // The climb: a straight line, going up to speed over `ease` seconds, holding it, and coming down
  // over `ease` seconds. A short climb has no steady stretch and is eased over half its time each way.
  const climb = dist / CURTAIN.speed + CURTAIN.ease;
  const ramp = Math.min(CURTAIN.ease, climb / 2);
  const rate = climb - ramp > 0 ? 1 / (climb - ramp) : 0;
  // How far along it is at a time, from 0 to 1, eased and never going back.
  const along = (t) => {
    const s = clamp(Number.isFinite(t) ? t : 0, 0, climb);
    if (climb <= 0 || s >= climb) return 1;
    if (s < ramp) return (rate * s * s) / (2 * ramp);
    if (s > climb - ramp) return 1 - (rate * (climb - s) * (climb - s)) / (2 * ramp);
    return (rate * ramp) / 2 + rate * (s - ramp);
  };
  // The list is drawn so that line i has its top at `view.h - scroll + i * pitch`: the first line
  // comes in at the foot of the screen as the climb begins, and the last stands in the middle of
  // it as the climb ends.
  const most = n ? Math.round(view.h / 2 + (n - 1) * CURTAIN.pitch) : 0;
  return {
    // How long it all takes, seconds: the climb and then the hold.
    of: climb + CURTAIN.hold,
    // Where the view's corner is at this many seconds, in level pixels.
    at(t) {
      const k = along(t);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    },
    // How far the list has gone up at this many seconds, in whole pixels.
    scroll: (t) => Math.round(most * along(t)),
    // How far the list goes up altogether, in whole pixels.
    most,
    done: (t) => t >= climb + CURTAIN.hold,
    // The corner it ends at, clamped, which the caller may need for a cut.
    end: { ...b },
  };
}
