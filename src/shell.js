// The session around the game: whether it is on its title, being played, paused or cleared,
// what a key or a touch means in each, the medals and splits a run is judged by, what
// deserves a buzz on a phone, and the governor that picks how much the post pass is asked
// to do. No page and no game rule lives here: it runs in Node, and `src/main.js` does what
// it says.

export const SHELL = {
  // How long the cleared screen stands before a key or a touch is taken as "again", in
  // seconds of the shell's own clock: a player still holding the jet as they reach the exit
  // must not throw the screen away before they have seen it.
  clearedHold: 1.4,
  // The clock a run has to beat for each medal, in seconds, best first. They are a guess
  // made from the level's length and its mechanisms' waits: no person has played against them.
  medals: [
    { name: 'gold', time: 90 },
    { name: 'silver', time: 130 },
    { name: 'bronze', time: 180 },
  ],
  // How long a split stays on the readouts after it is made, in seconds of the game's clock.
  splitShown: 3.5,
  // What a phone is asked to buzz for, in milliseconds on, off, on. Short, and only for what
  // the player did: a buzz for everything is a buzz for nothing.
  buzz: {
    valve: [18],
    gem: [8],
    bloom: [10, 30, 10],
    fuelOut: [30],
    gateOpen: [25],
    liftTop: [25],
    doorOpen: [25],
    win: [30, 50, 30, 50, 90],
  },
  // A landing buzzes only when it was hard, by the speed the game gives with it.
  hardLanding: 200,
};

// The events a run is split at, in the order the level meets them, and what each is called
// on the readouts. `valve` is the first valve opened: the others follow from their mechanisms.
export const SPLITS = ['valve', 'gateOpen', 'liftTop', 'doorOpen', 'win'];
export const SPLIT_NAMES = ['VALVE', 'GATE', 'LIFT', 'DOOR', 'EXIT'];

const isTime = (t) => typeof t === 'number' && Number.isFinite(t) && t > 0;

// The medal a clock earns, or null: 'gold', 'silver' or 'bronze'.
export function medalFor(time) {
  if (!isTime(time)) return null;
  for (const m of SHELL.medals) if (time <= m.time) return m.name;
  return null;
}

// The next medal up from this clock and how far off it is, or null when there is none better.
export function nextMedal(time) {
  if (!isTime(time)) return null;
  // The list is best first, so the nearest better medal is the last one the clock missed.
  const missed = SHELL.medals.filter((m) => time > m.time);
  const next = missed.length ? missed[missed.length - 1] : null;
  return next ? { name: next.name, time: next.time, off: time - next.time } : null;
}

// The splits of one run: the game's clock the first time each event in SPLITS is seen.
export function createSplits() {
  const times = SPLITS.map(() => null);
  return {
    times,
    // Told of every event with the game's clock. Says which split it made, or -1.
    note(e, time) {
      const i = SPLITS.indexOf(e.type);
      if (i < 0 || times[i] !== null || !isTime(time)) return -1;
      times[i] = time;
      return i;
    },
  };
}

// How far ahead (negative) or behind (positive) a split is against the best run's, or null
// when either is missing.
export function splitDelta(times, best, i) {
  if (!Array.isArray(times) || !Array.isArray(best) || !isTime(times[i]) || !isTime(best[i])) return null;
  return times[i] - best[i];
}

// What a phone buzzes for an event, as a pattern for `navigator.vibrate`, or null.
export function buzzFor(e) {
  if (!e) return null;
  if (e.type === 'land') return e.speed > SHELL.hardLanding ? [12] : null;
  return Object.hasOwn(SHELL.buzz, e.type) ? SHELL.buzz[e.type] : null;
}

// Keys that are held with others or belong to the browser, and so never mean "any key".
const QUIET = /^(Shift|Control|Alt|Meta|OS|Tab|CapsLock|F\d+|Audio|Media|Launch|Browser|PrintScreen|ContextMenu)/;

// The state of the session. `clock` counts the fixed steps the shell has been told of, in
// seconds, whatever the state, and `since` the same since the state last changed: the
// screens are animated from them, never from the wall clock.
export function createShell(state = 'title') {
  const to = (next) => {
    s.state = next;
    s.since = 0;
    return true;
  };
  const s = {
    state,
    clock: 0,
    since: 0,
    tick(dt) {
      s.clock += dt;
      s.since += dt;
    },
    // Each of these says whether it changed anything, so the caller acts once.
    start: () => s.state === 'title' && to('playing'),
    pause: () => s.state === 'playing' && to('paused'),
    resume: () => s.state === 'paused' && to('playing'),
    clear: () => s.state === 'playing' && to('cleared'),
    // A new run from anywhere but the title, which only `start` leaves.
    again: () => s.state !== 'title' && to('playing'),
    // Whether the cleared screen has stood long enough to be dismissed.
    get ready() {
      return s.state !== 'cleared' || s.since >= SHELL.clearedHold;
    },
    // What a freshly pressed key asks for: 'start', 'pause', 'resume', 'restart', 'again',
    // 'mute', 'fullscreen' or null. It changes nothing: the caller does what is asked.
    key(code) {
      if (typeof code !== 'string' || QUIET.test(code)) return null;
      if (code === 'KeyM') return 'mute';
      if (code === 'KeyF') return 'fullscreen';
      if (s.state === 'title') return 'start';
      if (s.state === 'paused') return code === 'KeyR' ? 'restart' : 'resume';
      if (s.state === 'cleared') return s.ready ? 'again' : null;
      if (code === 'Escape' || code === 'KeyP') return 'pause';
      return code === 'KeyR' ? 'restart' : null;
    },
    // The same for a touch or a click: on a button ('pause', 'restart', 'mute', 'full'), or
    // anywhere else ('screen').
    touch(on) {
      if (on === 'mute') return 'mute';
      if (on === 'full') return 'fullscreen';
      if (on === 'pause') return s.state === 'playing' ? 'pause' : s.state === 'paused' ? 'resume' : null;
      if (on === 'restart') return s.state === 'title' ? 'start' : s.state === 'cleared' && !s.ready ? null : 'restart';
      if (s.state === 'title') return 'start';
      if (s.state === 'paused') return 'resume';
      if (s.state === 'cleared') return s.ready ? 'again' : null;
      return null;
    },
  };
  return s;
}

export const GOVERNOR = {
  // Frames are judged a window at a time, by the mean of a window this long, in milliseconds
  // of the frames themselves: one slow frame is a hitch, a slow second is a slow machine.
  windowMs: 1000,
  // A window is slow above this mean and fast below that one, in milliseconds a frame.
  slowMs: 21,
  fastMs: 18.5,
  // How many slow windows in a row turn the quality down, and fast ones turn it up. Up is
  // much the slower, so the picture does not flicker between tiers.
  downWindows: 2,
  upWindows: 20,
  // A climb that had to be undone makes the wait before the next this many times longer, up
  // to `backoffMost` times the first: a machine on the edge of a tier tries the dearer one
  // after twenty seconds, then a minute, then three, then every nine.
  backoff: 3,
  backoffMost: 27,
  // A gap longer than this is a hidden tab or a stall, not the pass's cost, and is not counted.
  ignoreMs: 250,
  // A step down that left frames at this share of what they were, or more, bought nothing:
  // the screen or something else sets the pace, so the step is undone and that pace is
  // taken as the best this machine does.
  gain: 0.88,
  // How far above a learnt pace counts as slow, and as fast.
  paceSlow: 1.2,
  paceFast: 1.08,
};

// Picks the post pass's `quality` (2, 1 or 0) from the time frames take. It is handed each
// frame's time and reads no clock of its own, so it can be tested with made-up frames and
// is the one thing in the game that depends on the wall.
export function createGovernor(knobs = {}) {
  const G = { ...GOVERNOR, ...knobs };
  let sum = 0;
  let frames = 0;
  let slow = 0;
  let fast = 0;
  let slowSum = 0;
  // One window after any change is thrown away: the change itself can cost a frame or two.
  let settle = false;
  // The mean before the last step down while that step is still being weighed, or 0.
  let probe = 0;
  let backoff = 1;
  // The quality last climbed to, so a fall straight back from it is known for a failed climb.
  let climbed = -1;
  // The frame time something other than the pass holds this machine to, once learnt.
  let pace = 0;

  const change = (to) => {
    g.quality = to;
    g.changes++;
    slow = fast = slowSum = 0;
    settle = true;
  };

  const judge = (mean) => {
    if (settle) return void (settle = false);
    const isSlow = mean > Math.max(G.slowMs, pace * G.paceSlow);
    const isFast = mean < Math.max(G.fastMs, pace * G.paceFast);
    if (probe) {
      // The first window after a step down says whether it bought anything.
      const before = probe;
      probe = 0;
      if (mean > before * G.gain) {
        pace = before;
        climbed = -1;
        return change(g.quality + 1);
      }
    }
    slow = isSlow ? slow + 1 : 0;
    slowSum = isSlow ? slowSum + mean : 0;
    fast = isFast ? fast + 1 : 0;
    if (slow >= G.downWindows && g.quality > 0) {
      if (g.quality === climbed) backoff = Math.min(G.backoffMost, backoff * G.backoff);
      climbed = -1;
      probe = slowSum / slow;
      change(g.quality - 1);
    } else if (fast >= G.upWindows * backoff && g.quality < 2) {
      climbed = g.quality + 1;
      change(climbed);
    } else if (fast >= G.upWindows * backoff && g.quality === 2) {
      // Holding the top tier for a full wait forgives earlier failed climbs.
      backoff = 1;
      fast = 0;
    }
  };

  const g = {
    quality: 2,
    // How many times the quality has changed, and how many frames have been counted.
    changes: 0,
    frames: 0,
    get pace() {
      return pace;
    },
    // Takes one frame's time in milliseconds and gives back the quality to draw the next at.
    feed(ms) {
      if (!(ms > 0) || ms > G.ignoreMs) return g.quality;
      g.frames++;
      sum += ms;
      frames++;
      if (sum >= G.windowMs) {
        const mean = sum / frames;
        sum = frames = 0;
        judge(mean);
      }
      return g.quality;
    },
  };
  return g;
}
