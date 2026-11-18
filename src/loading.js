// The rule of the picture shown while the game loads: when it is up, when it begins to go and how
// it fades. No page and no clock of its own: it is told the times, in seconds, of the frame's
// clock (never the game's), so it runs in Node. src/main.js tells it what the page sees and draws it.
export const LOAD = {
  // How long the picture is on screen, once seen, before it may begin to go, in seconds.
  hold: 1.2,
  // How long it takes to fade out at full motion, in seconds. Half that with less motion, none with motion still.
  fade: 0.4,
};

// What `?hold=N` may say: a finite number from 0 to 10, as if anyone had written it. Anything
// else (missing, empty, text, negative, huge) is the default. `query` is a URLSearchParams.
export function holdFrom(query) {
  const raw = query.get('hold');
  if (raw === null || raw.trim() === '') return LOAD.hold;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 10 ? n : LOAD.hold;
}

// `at(t, motion)` says `{ state, opacity, input }`: 'waiting' until the picture has been seen,
// 'up' once it has, 'going' while it fades and 'gone' after, never left. `input` is true while
// the picture has the input (waiting and up) and false once the shell has it back.
export function createLoading({ hold, fade }) {
  let seenAt = null;
  let readyAt = null;
  let pressAt = null;
  // Gone for good: the game was ready before the picture was seen, or it failed, or it was seen gone.
  let done = false;
  const gone = { state: 'gone', opacity: 0, input: false };
  return {
    seen(t) {
      if (done || seenAt !== null) return;
      seenAt = t;
    },
    ready(t) {
      if (done || readyAt !== null) return;
      readyAt = t;
      // The game never waits for the picture: one not seen by now is never shown.
      if (seenAt === null) done = true;
    },
    // A press once the picture is up and the game is ready begins the fade then, if that is sooner.
    // One before the game is ready does nothing.
    press(t) {
      if (done || seenAt === null || readyAt === null || pressAt !== null) return;
      pressAt = Math.max(t, readyAt, seenAt);
    },
    fail() {
      done = true;
    },
    at(t, motion) {
      if (done) return gone;
      if (seenAt === null) return { state: 'waiting', opacity: 1, input: true };
      if (readyAt === null) return { state: 'up', opacity: 1, input: true };
      let begin = Math.max(readyAt, seenAt + hold);
      if (pressAt !== null) begin = Math.min(begin, pressAt);
      if (t < begin) return { state: 'up', opacity: 1, input: true };
      const length = fade * motion;
      if (!(length > 0) || t - begin >= length) {
        done = true;
        return gone;
      }
      return { state: 'going', opacity: 1 - (t - begin) / length, input: false };
    },
  };
}
