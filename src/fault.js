// What the page does with a thing that went wrong, as a rule with no browser global (as `src/offline.js` is): it is handed an
// error and says what to do about it, and `src/main.js` does it.
//
//   - A fault stops the game: `stop(by, error)`, where `by` is `'lost'` (the graphics device was lost) or `'error'` (something
//     threw in a frame). The first call wins and says so by giving back true; every later one gives back false and changes
//     nothing, so a second fault, or the same one said twice, never writes over the first. `stopped` is null or
//     `{ by, message }`.
//   - Any other error is only counted: `note(error)` keeps the messages up to `most`, the oldest dropped, counts every one in
//     `count`, and gives back whether it is one the recording should be marked for (the first `most` of a session).
//   - A message is the error's own, on one line, cut to MESSAGE characters. What is not an error (a string, a number, an
//     object, nothing at all) is said as it is, and nothing here ever throws.
//
// Nothing here reads a clock, a chance or the game, and the game, its parts and its proof never read it.

export const FAULT = {
  // The most the list of errors keeps, and the most a session marks in its recording.
  most: 20,
  // The longest a message is, in characters.
  message: 200,
};

// An error's words, as one line: the message of an error, else the thing itself said as text, else a plain word.
export function messageOf(error) {
  let text;
  try {
    text = error && typeof error === 'object' && 'message' in error ? error.message : error;
    text = typeof text === 'string' ? text : text === undefined || text === null ? '' : String(text);
  } catch {
    text = '';
  }
  text = text.replace(/\s+/g, ' ').trim();
  if (text === '') text = 'an unknown error';
  return text.length > FAULT.message ? `${text.slice(0, FAULT.message - 1)}…` : text;
}

// The browser's `localStorage` of a host, or null where there is none or where merely reading it throws (a browser that refuses
// storage says so by throwing at the read, in a private window or with site data blocked). Every read of it in the page goes
// through this, so that such a browser costs the save and nothing else.
export function localStoreOf(host) {
  try {
    return host?.localStorage ?? null;
  } catch {
    return null;
  }
}

// What the page says to the player of a fault that has stopped the game: `stopped` as `createFaults` gives it. A message that ends in a full stop
// is not given a second.
export function wordsOf(stopped) {
  if (stopped?.by === 'lost') return 'The graphics device was lost and the game has stopped. Your saved times are safe; this run is not.';
  const what = String(stopped?.message ?? '').replace(/\.+$/, '');
  return `Something went wrong and the game has stopped: ${what}. Your saved times are safe; this run is not.`;
}

export function createFaults({ most = FAULT.most } = {}) {
  let stopped = null;
  let errors = [];
  let count = 0;
  return {
    stop(by, error) {
      if (stopped) return false;
      stopped = { by: by === 'lost' ? 'lost' : 'error', message: messageOf(error) };
      return true;
    },
    note(error) {
      count++;
      errors.push(messageOf(error));
      if (errors.length > most) errors = errors.slice(errors.length - most);
      return count <= most;
    },
    get stopped() {
      return stopped ? { ...stopped } : null;
    },
    get errors() {
      return errors.slice();
    },
    // How many errors have been noted in all, past those the list keeps.
    get count() {
      return count;
    },
  };
}
