// What the player has chosen of how the game is shown and heard, kept in the browser between
// visits. One record in `localStorage` under `sluice.settings.v1`, beside the saved runs and
// never in them (`src/save.js` is not touched by it):
//
//   { v: 1, motion: 'full' | 'less' | 'still', picture: 'auto' | 'low' | 'middle' | 'high', sound: 'on' | 'off',
//     keys: { left: [code, code?, code?], right: [...], jet: [...], down: [...], place: [...] } }
//
// Every setting but the keys is one of a few choices, said in `CHOICES` in the order the settings
// screen lists them (`src/settings-screen.js`). A new setting is a new entry there and in `start`,
// and the screen finds it. The keys are each control's one to three keys, by the browser's key codes
// (`KeyA`, `ArrowUp`, `Space`), as `src/input.js` reads them; a map that is not the five controls
// with one to three known keys each, no key given twice and none the shell keeps, is the default map,
// but for one kept before there was a down burn, which has the first three, or before there was a placing
// control, which has the first four: it keeps them, and each control it lacks is given whichever of its own
// keys they leave free (and if they leave none of one's, it is no map).
// A map kept while the game had a control that has gone, the freeze tool's, names it: the name is dropped
// before the rest is cleaned, so the other keys are kept and none of the record is thrown away. The
// placing control takes its keys, X and Shift, where the map leaves them free.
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

// The controls, in the order the settings screen lists them, and the keys each has at first.
export const CONTROLS = ['left', 'right', 'jet', 'down', 'place'];
// The placing control has the keys another control, long gone from the game, gave up.
export const KEYS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], jet: ['ArrowUp', 'KeyW', 'Space'], down: ['ArrowDown', 'KeyS'], place: ['KeyX', 'ShiftLeft'] };
// The controls that came after the first three, in the order they came: a map kept before one of them
// came lacks it and each after it.
const LATER = ['down', 'place'];
// How many keys a control may have.
export const MOST_KEYS = 3;
// Keys that are kept for something else, and so never given to a control, each with what it is for.
export const KEPT = { Escape: 'back', Backquote: 'panel', KeyO: 'settings', KeyP: 'pause', KeyR: 'restart', KeyM: 'sound', KeyF: 'fullscreen', KeyN: 'onward', KeyB: 'note', KeyH: 'help', KeyT: 'story', Enter: 'choose', NumpadEnter: 'choose' };
// The keys a control may have: letters, digits, the arrows, the space bar, a Shift, a Control or an
// Alt, and a few marks; the shell's own among them are `KEPT`. The two Shifts are one key, as are the
// two Controls and the two Alts: either works one bound, and the left one's code is kept.
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `Key${c}`);
const DIGITS = [...'0123456789'].map((c) => `Digit${c}`);
export const KNOWN = new Set([...LETTERS, ...DIGITS, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft', 'ControlLeft', 'AltLeft', 'Comma', 'Period', 'Slash', 'Minus', 'Quote']);
const ONE_KEY = { ShiftRight: 'ShiftLeft', ControlRight: 'ControlLeft', AltRight: 'AltLeft' };
export const sameKey = (code) => (typeof code === 'string' && Object.hasOwn(ONE_KEY, code) ? ONE_KEY[code] : code);
const copyKeys = (keys) => Object.fromEntries(CONTROLS.map((c) => [c, [...keys[c]]]));

const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// A control that was once in the game and is not now, and so is dropped from a map that names it.
const GONE = ['freeze'];

// A map of keys as written, or null if it is not one: the five controls and nothing else, each with
// one to three keys that are known and not kept, and no key given twice. A map of the three kept
// before the down burn came, or of the four kept before the placing control came, is that map with each
// control it lacks given its own keys that are still free.
export function cleanKeys(whole) {
  if (!isRecord(whole)) return null;
  const raw = Object.fromEntries(Object.entries(whole).filter(([c]) => !GONE.includes(c)));
  const lacks = LATER.filter((c) => !Object.hasOwn(raw, c));
  if (lacks.length && lacks.join() === LATER.slice(LATER.length - lacks.length).join() && Object.keys(raw).length === CONTROLS.length - lacks.length) {
    const taken = new Set(CONTROLS.filter((c) => !lacks.includes(c)).flatMap((c) => (Array.isArray(raw[c]) ? raw[c].map(sameKey) : [])));
    const given = {};
    for (const c of lacks) {
      const free = KEYS[c].filter((k) => !taken.has(k));
      if (!free.length) return null;
      given[c] = free;
      for (const k of free) taken.add(k);
    }
    return cleanKeys({ ...raw, ...given });
  }
  const names = Object.keys(raw);
  if (names.length !== CONTROLS.length || !CONTROLS.every((c) => Object.hasOwn(raw, c))) return null;
  const seen = new Set();
  for (const c of CONTROLS) {
    const list = raw[c];
    if (!Array.isArray(list) || list.length < 1 || list.length > MOST_KEYS) return null;
    for (const code of list) {
      if (typeof code !== 'string' || !KNOWN.has(code) || Object.hasOwn(KEPT, code) || seen.has(code)) return null;
      seen.add(code);
    }
  }
  return copyKeys(raw);
}

// The settings with `code` given to a control's slot (0, 1 or 2), and why not if it is refused:
// `{ settings, refused }` (a slot past a control's last key is its next), `refused` the code that was refused or 'unknown' for a key no control may
// have, or 'last' when it would leave another control with no key at all. A key already another
// control's swaps with it: that control has, in that slot, the key this slot had.
export function withKey(settings, control, slot, code) {
  code = sameKey(code);
  if (!CONTROLS.includes(control) || !(Number.isInteger(slot) && slot >= 0 && slot < MOST_KEYS)) return { settings, refused: 'unknown' };
  if (typeof code !== 'string' || Object.hasOwn(KEPT, code)) return { settings, refused: typeof code === 'string' ? code : 'unknown' };
  if (!KNOWN.has(code)) return { settings, refused: 'unknown' };
  const keys = copyKeys(cleanKeys(settings?.keys) ?? KEYS);
  const mine = keys[control];
  const at = Math.min(slot, mine.length);
  const old = mine[at] ?? null;
  if (old === code) return { settings: { ...settings, keys } };
  const owner = CONTROLS.find((c) => keys[c].includes(code));
  if (owner) {
    const theirs = keys[owner];
    const i = theirs.indexOf(code);
    if (old === null) {
      if (theirs.length === 1) return { settings, refused: 'last' };
      theirs.splice(i, 1);
    } else theirs[i] = old;
  }
  mine[at] = code;
  return { settings: { ...settings, keys } };
}
const choice = (name, v, fallback) => (CHOICES[name].includes(v) ? v : fallback);

// Every setting at its default: motion is still where the browser says its player wants less
// motion (`prefers-reduced-motion: reduce`), and full otherwise.
export function start({ reducedMotion = false } = {}) {
  return { motion: reducedMotion ? 'still' : 'full', picture: 'auto', sound: 'on', keys: copyKeys(KEYS) };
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
  out.keys = cleanKeys(raw.keys) ?? copyKeys(base.keys ?? KEYS);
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
