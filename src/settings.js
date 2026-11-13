// What the player has chosen of how the game is shown and heard, kept in the browser between
// visits. One record in `localStorage` under `sluice.settings.v1`, beside the saved runs and
// never in them (`src/save.js` is not touched by it):
//
//   { v: 1, motion: 'full' | 'less' | 'still', picture: 'auto' | 'low' | 'middle' | 'high', sound: 'on' | 'off' }
//
// Every setting is one of a few choices, said in `CHOICES` in the order the settings screen
// lists them (`src/settings-screen.js`). A new setting is a new entry there and in `start`, and
// the screen finds it; part C's controls are to be kept here too, as a field of their own beside
// these, cleaned as these are.
//
// It is the picture's and the sound's, never the game's: the game, the ghost and the proof do not
// read it, so nothing here can change a run.
//
// What is read back is treated as if anyone had written it: a field that is not one of its
// choices is that setting's default, and a record that does not parse, is too long or is not
// this version is no record, which is every default.

export const SETTINGS = {
  key: 'sluice.settings.v1',
  // A record longer than this many characters was not written by this game, and is not parsed.
  most: 4000,
};

// Each setting's choices, the first of each its default, but for motion, whose default is the
// browser's (see `start`).
export const CHOICES = {
  motion: ['full', 'less', 'still'],
  picture: ['auto', 'low', 'middle', 'high'],
  sound: ['on', 'off'],
};

// How much of the screen's motion each choice of `motion` shows, from 0 to 1, the one number
// `src/main.js` hands the camera and multiplies into the post pass's shake and the flashes.
export const MOTION = { full: 1, less: 0.5, still: 0 };
// The post pass's tier each choice of `picture` holds it at, or null for the governor's.
export const PICTURE = { auto: null, low: 0, middle: 1, high: 2 };

const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const choice = (name, v, fallback) => (CHOICES[name].includes(v) ? v : fallback);

// Every setting at its default: motion is still where the browser says its player wants less
// motion (`prefers-reduced-motion: reduce`), and full otherwise.
export function start({ reducedMotion = false } = {}) {
  return { motion: reducedMotion ? 'still' : 'full', picture: 'auto', sound: 'on' };
}

// Whether this page's browser asks for less motion. False where it cannot be asked.
export function asksReducedMotion(win = globalThis) {
  try {
    return !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

// A record as written, cleaned field by field against `base`, the defaults.
export function cleanSettings(raw, base = start()) {
  const out = { ...base };
  if (!isRecord(raw) || raw.v !== 1) return out;
  for (const name of Object.keys(CHOICES)) out[name] = choice(name, raw[name], base[name]);
  return out;
}

// The settings as they were left, or the defaults for this browser. It never throws.
export function loadSettings(store = globalThis.localStorage, { reducedMotion = false } = {}) {
  const base = start({ reducedMotion });
  try {
    const text = store?.getItem(SETTINGS.key);
    if (typeof text !== 'string' || text.length > SETTINGS.most) return base;
    return cleanSettings(JSON.parse(text), base);
  } catch {
    // A record that does not parse, or a store that cannot be read, is no record.
    return base;
  }
}

// Keeps the settings, each cleaned, and gives them back. A full or forbidden store loses the
// record and nothing else: the settings hold for this visit.
export function saveSettings(settings, store = globalThis.localStorage) {
  const clean = cleanSettings({ ...settings, v: 1 });
  try {
    store?.setItem(SETTINGS.key, JSON.stringify({ v: 1, ...clean }));
  } catch {
    // Kept for this visit only.
  }
  return clean;
}

// Every setting put back as it was: the record is taken away, so the defaults are the browser's
// again on every visit after, and the defaults are given back.
export function putBack(store = globalThis.localStorage, { reducedMotion = false } = {}) {
  try {
    store?.removeItem(SETTINGS.key);
  } catch {
    // A store that cannot be written keeps what it had, and this visit has the defaults.
  }
  return start({ reducedMotion });
}

// The choice `by` places on from a setting's current one, going round: 1 the next, -1 the one before.
export function nextChoice(settings, name, by = 1) {
  const list = CHOICES[name];
  if (!list) return undefined;
  const at = Math.max(0, list.indexOf(settings?.[name]));
  return list[(((at + Math.sign(by || 1)) % list.length) + list.length) % list.length];
}

// The settings with one changed, cleaned: a choice that is not one of the setting's changes nothing.
export function withChoice(settings, name, to) {
  if (!CHOICES[name] || !CHOICES[name].includes(to)) return settings;
  return { ...settings, [name]: to };
}

// How much of the screen's motion these settings show, from 0 to 1, and the tier they hold the
// post pass at, or null for the governor's.
export const motionOf = (settings) => MOTION[settings?.motion] ?? 1;
export const pictureOf = (settings) => PICTURE[settings?.picture] ?? null;
