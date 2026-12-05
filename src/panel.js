// The live tuning panel and frame-time readout: a tool for the developer to find the game's
// feel with it running. `src/main.js` fetches this module only on `?panel` or the backtick, so
// a visit that never asks for it runs the game exactly as the files say.
//
// `mountPanel({ knobs, stats })` is handed `knobs`, `{ game, sparks, camera, lights, lens,
// sound, picture, rules }`, each the one object of numbers at the top of its module, live, so a change
// made to one is felt on the next step or frame; and `stats`, `{ frames, frameMs, stepMs, steps,
// quality, gpu, liquid }`, which main updates every frame (`gpu` the GPU's own time, where it can be read; `liquid` what the liquid runs on). It gives back `{ unmount() }`, which takes the
// panel down again and leaves whatever was changed in force for the rest of the visit.
//
// Every number in the knobs, however deep, is a control, named by its path. What is changed is
// kept in localStorage under `sluice.panel.v1` as `{ v: 1, set: { "game.gravity": 600,
// "lights.lamp.rgb.1": 0.8, ... } }`, one entry for each number that differs from its file,
// and is put back the next time the panel is mounted. It is read as if anyone had written it.
//
// The page itself is not pixel art: it is ordinary elements over the frame, on the right, where
// the player is not, and it keeps the keys typed into it from reaching the game.

export const STORE = 'sluice.panel.v1';
// Rubbish is cheaper to refuse than to read: a record longer than this, or with more entries
// than there are numbers several times over, is dropped whole.
const TEXT_MOST = 200000;
const ENTRIES_MOST = 4000;
// The knobs are a few hundred numbers; a walk that goes deeper or wider than this has met
// something that is not a knob object.
const DEPTH_MOST = 8;
const LEAVES_MOST = 5000;
// The line drawn across the readout's graph: one frame at sixty a second.
const BUDGET_MS = 1000 / 60;

// Where each module's knobs live, for the text that is pasted back.
export const FILES = {
  game: { file: 'src/tuning.js', name: 'T' },
  sparks: { file: 'src/fx.js', name: 'FX' },
  camera: { file: 'src/camera.js', name: 'CAM' },
  curtain: { file: 'src/curtain.js', name: 'CURTAIN' },
  hint: { file: 'src/hints.js', name: 'HINT' },
  lights: { file: 'src/lights.js', name: 'LIGHTS' },
  lens: { file: 'src/postlook.js', name: 'P' },
  sound: { file: 'src/sound.js', name: 'S' },
  picture: { file: 'src/draw.js', name: 'DRAW' },
  // Each kind's rule lends its own, by name (`knobs` on a kind in src/parts/, gathered by
  // `ruleKnobs` in src/game.js): `heat` is HEAT in src/parts/icefield.js, `tip` TIP in
  // src/parts/tipper.js, `swing` SWING in src/parts/flap.js,
  // `gifts` GIFTS and `pickup` UPGRADE in src/parts/upgrade.js, `magnet` MAGNET in src/parts/gem.js.
  rules: { file: 'src/parts/', name: 'the knobs its kind lends' },
};

// What the panel cannot work out from a number alone, by path. `*` is any one name and `**`
// any number of them; the most specific pattern wins. A hint may say:
//   fixed  why the number cannot be changed while the game runs (it is then read-only)
//   note   something worth knowing beside the control
//   int    whole numbers only;  step  the slider's step
//   min, max  the slider's range;  lo, hi  the bounds no value may pass, typed or stored
const LOADED = 'Read once when the page loads: change it in the file and reload.';
const SIZED = 'The post pass’s textures are made this size when the page loads: change it in src/postlook.js and reload.';
const BUILT = 'Built into the sound when it starts, on the first key or touch: change it in src/sound.js and reload.';
export const HINTS = {
  'game.step': { fixed: 'Everything advances by it, and the clock, the ghost and the golden trace are counted in it: change it in the file.' },
  'game.playerW': { fixed: 'The player is drawn this size and placed at the start by it when the page loads; a live change would put them inside the rock.' },
  'game.playerH': { fixed: 'The player is drawn this size and placed at the start by it when the page loads; a live change would put them inside the rock.' },
  'game.sproutH': { fixed: 'The sprouts are placed by it when the level is built, at load.' },
  'game.tankDensity': { fixed: 'The tanks are filled by it once, when the page loads; a restart lays the same particles again.' },
  'game.tankFill': { fixed: 'The tanks are filled by it once, when the page loads; a restart lays the same particles again.' },
  'game.dryAfter': { fixed: 'Written into the liquid’s shader when the page loads.' },
  'game.mix': { fixed: 'Written into the liquid’s shader when the page loads.' },
  'game.substeps': { int: true, lo: 1, hi: 24, min: 1, max: 16, note: 'Read every step: more is steadier, and costs the GPU more.' },
  'game.rest': { lo: 0.1, note: 'The liquid feels it at once; the tanks were laid for the file’s value when the page loaded.' },
  'game.stiffness': { lo: 0, note: 'Higher is less squashy and wants more substeps.' },
  'game.sproutBoxW': { int: true, step: 2, lo: 2, min: 2, max: 96 },
  'game.sproutBoxH': { int: true, step: 2, lo: 2, min: 2, max: 64 },

  'sparks.seed': { int: true, note: 'Read again on a restart.' },
  'sparks.particles': { fixed: 'The pool of effects is made this size when the page loads.' },
  'sparks.motes': { fixed: 'The motes are made this many when the page loads.' },
  'sparks.flashes': { fixed: 'The flashes are made this many when the page loads.' },
  'sparks.sparkLights': { int: true, lo: 0, min: 0, max: 24 },
  'sparks.flame': { int: true, lo: 0, min: 0, max: 16 },
  'sparks.landFew': { int: true, lo: 0, min: 0, max: 40 },
  'sparks.landMany': { int: true, lo: 0, min: 0, max: 100 },
  'sparks.crown': { int: true, lo: 0, min: 0, max: 60 },
  'sparks.crownMost': { int: true, lo: 0, min: 0, max: 120 },
  'sparks.showerCount': { int: true, lo: 0, min: 0, max: 40 },
  'sparks.winRainPerStep': { int: true, lo: 0, min: 0, max: 20 },
  'sparks.kinds.*.star': { int: true, lo: 0, min: 0, max: 12 },

  'camera.anchorY': { min: 0, max: 1 },

  // The ending's climb reads its numbers when it is made, at the win of a level that has one: a change shows at the next clear.
  'curtain.speed': { lo: 1, min: 4, max: 120, note: 'Read when the climb is made, at the win: a change shows at the next clear of Sluice.' },
  'curtain.ease': { lo: 0, min: 0, max: 8, note: 'Read when the climb is made, at the win: a change shows at the next clear of Sluice.' },
  'curtain.hold': { lo: 0, min: 0, max: 10, note: 'Read when the climb is made, at the win: a change shows at the next clear of Sluice.' },
  'curtain.pitch': { int: true, lo: 8, min: 12, max: 64, note: 'Read by the list as it is drawn, but the climb (made at the win) scrolls by the one it was made with: a change shows at the next clear of Sluice.' },

  'lights.gathered': { fixed: 'The pool of lights is made this size when the page loads.' },
  'lights.reach': { lo: 0.1, note: 'The lights are gathered as far off the screen as this; lens.reach is how far they light. Change the two together: tools/drawn.mjs holds them equal in the files.' },
  'lights.*.shadow': { min: 0, max: 1, lo: 0 },
  'lights.*.air': { min: 0, max: 2, lo: 0 },
  // The pack's glow is eased by these, and divided by them.
  'lights.*.rise': { lo: 0.01, min: 0.01, max: 0.5 },
  'lights.*.fade': { lo: 0.01, min: 0.01, max: 2 },

  // The lens is handed to its shaders every frame, all but the three numbers its textures are
  // made the size of. A number the shaders divide by, or count a loop by, is kept from nought and
  // from the size that would hang the GPU.
  'lens.lightScale': { fixed: SIZED },
  'lens.shadowAngles': { fixed: SIZED },
  'lens.casters': { fixed: SIZED },
  'lens.reach': { lo: 0.1, note: 'How far the lights light; lights.reach is how far off the screen they are gathered. Change the two together.' },
  'lens.coreSize': { lo: 0.01 },
  'lens.headroom': { lo: 0.01 },
  'lens.day.headroom': { lo: 0.01 },
  'lens.day.lights': { lo: 0 },
  'lens.shadowReach': { lo: 0, hi: 512, note: 'Each casting light is looked along this far, march by march: further costs the GPU more.' },
  'lens.march': { lo: 0.5, note: 'Each casting light is looked along in steps this long: shorter costs the GPU more.' },
  'lens.shaftWidth': { int: true, lo: 0, hi: 32, min: 0, max: 16 },
  'lens.mistLife': { lo: 0.01 },
  'lens.dryTime': { lo: 0.01 },
  'lens.dryBlotchSize': { lo: 0.1 },
  'lens.follow': {},
  'lens.casterHold': {},
  'lens.fade': { lo: 0.01 },
  'lens.tiers.*.*': { min: 0, max: 1, lo: 0, hi: 1 },
  'lens.tiers.*.casters': { int: true, min: 0, max: 6, lo: 0, hi: 6, note: 'No more than lens.casters, the rows the shadows are made with.' },

  'sound.seed': { fixed: BUILT },
  'sound.master': { fixed: BUILT },
  'sound.limit.*': { fixed: BUILT },
  'sound.echo.*': { fixed: BUILT },
  'sound.farDry': { fixed: BUILT },
  'sound.voices': { int: true, lo: 0, min: 0, max: 120 },
  'sound.jet.hissQ': { fixed: BUILT },
  'sound.jet.rumble': { fixed: BUILT },
  'sound.jet.rumbleLevel': { fixed: BUILT },
  'sound.jet.droneLevel': { fixed: BUILT },
  'sound.water.wobble': { fixed: BUILT },
  'sound.water.sites.*.f': { fixed: BUILT },
  'sound.water.sites.*.q': { fixed: BUILT },
  'sound.water.sites.*.wobble': { fixed: BUILT },
  'sound.grind.*.hum': { fixed: BUILT },
  'sound.grind.*.tone': { fixed: BUILT },
  'sound.grind.*.f': { fixed: BUILT },
  'sound.grind.*.q': { fixed: BUILT },
  'sound.grind.*.noise': { fixed: BUILT },
  'sound.grind.*.beat': { fixed: BUILT },
  'sound.grind.paddles': { int: true, lo: 1, min: 1, max: 24 },
  'sound.bed.air': { fixed: BUILT },
  'sound.bed.airF': { fixed: BUILT },
  'sound.bed.breath': { fixed: BUILT },
  'sound.bed.wind': { fixed: BUILT },
  'sound.bed.windF': { fixed: BUILT },
  'sound.bed.windQ': { fixed: BUILT },
  'sound.bed.windSway': { fixed: BUILT },
  'sound.tune.padF': { fixed: BUILT },
  'sound.tune.root': { note: 'The tune follows it at once; the held chord keeps the root it was built with.' },
  'sound.tune.bassFrom': { int: true, lo: 0, min: 0, max: 7 },
  'sound.tune.sparkFrom': { int: true, lo: 0, min: 0, max: 7 },
  'sound.tune.answerFrom': { int: true, lo: 0, min: 0, max: 7 },
  'sound.tune.scale.*': { int: true, min: 0, max: 12 },
  'sound.tune.fanfare.*': { int: true, min: 0, max: 36 },
  'sound.tune.chord.*': { int: true, min: 0, max: 36 },

  'picture.view.*': { fixed: 'The backdrop is painted to cover this view when the page loads.' },
  'picture.far': { fixed: 'The far backdrop is painted to this size when the page loads.' },
  'picture.mid': { fixed: 'The pipes’ backdrop is painted to this size when the page loads.' },
  'picture.rimUnder': { fixed: 'Painted into the level’s art once, when the page loads.' },
  'picture.rimSide': { fixed: 'Painted into the level’s art once, when the page loads.' },
  'picture.wheelFrames': { fixed: 'The wheel’s turns are painted once, when the page loads.' },
  'picture.rectsAFrame': { fixed: 'A ceiling tools/drawn.mjs holds the drawing to; the game never reads it.' },
  'picture.goldSparks': { int: true, lo: 0, min: 0, max: 12 },

  // The rules' own numbers. Most are read every step; these few are not.
  'rules.tip.lean.*': { fixed: 'The tipper’s shapes are made from its angles when the page loads.' },
  'rules.tip.over.*': { fixed: 'The tipper’s shapes are made from its angles when the page loads.' },
  'rules.tip.wall': { fixed: 'The tipper’s shapes are made with its walls this thick as each game is made, and its inside is counted by them every step: change it in the file.' },
  'rules.tip.full': { lo: 0.05, note: 'Read as each game is made: a restart takes it up.' },
  'rules.swing.steps': { fixed: 'The flap’s shapes and its places are made from it as each game is made, and read every step: change it in the file.' },
  'rules.swing.thick': { lo: 1, note: 'The flap’s shapes are made with it as each game is made: a restart takes it up.' },
  'rules.swing.swing': { lo: 0.01 },
  'rules.gifts.**': { lo: 0.1, note: 'Given to the pack when a gift is taken, and as a level that assumes it is begun: the next gift or restart takes it up.' },
  // The speed water leaves a spout at, the only number of a rule called so.
  'rules.*.speed': { lo: 1, note: 'Told to the liquid as each game is made, and again only when a pump’s turn changes: a restart takes it up.' },
  // The most a kind lets a level give the player of what it sets (the blocks); held to as each game is made. Said by its number, not its kind: nothing here names one.
  'rules.*.most': { int: true, lo: 1, min: 1, max: 12, note: 'A level’s count is held to it as each game is made: a restart takes it up.' },
  'rules.heat.near': { lo: 0.01 },
  'rules.heat.far': { lo: 0.01 },
  'rules.heat.cool': { lo: 0.01 },
  'rules.heat.below': { lo: 0.01 },
};

// The readout's line for the GPU's own time, from `stats.gpu`: `{ post, liquid }` in milliseconds
// where the GPU timed itself, or `{ none }` saying why it did not. Anything else says so.
export function gpuLine(gpu) {
  if (gpu && Number.isFinite(gpu.post) && Number.isFinite(gpu.liquid)) return `gpu ${(gpu.post + gpu.liquid).toFixed(2)} ms (post ${gpu.post.toFixed(2)}, liquid ${gpu.liquid.toFixed(2)})`;
  return `gpu: ${typeof gpu?.none === 'string' ? gpu.none : 'not timed'}`;
}

// The readout's line for what the liquid runs on, from `stats.liquid`: `{ backend, acc }`, `backend` 'webgpu' or 'webgl2' and
// `acc` how WebGL2 keeps its counts ('single' or 'half', plans/webgl.md), or null where there is no liquid. Anything else says so.
export function liquidLine(liquid) {
  if (liquid === null) return 'liquid: none';
  if (liquid?.backend === 'webgpu') return 'liquid on WebGPU';
  if (liquid?.backend === 'webgl2') return `liquid on WebGL2${liquid.acc === 'single' || liquid.acc === 'half' ? `, counts ${liquid.acc}` : ''}`;
  return 'liquid: not said';
}

// The hint for an id, the pattern with the most named segments winning, and then the one
// without `**`; an id nothing names gets an empty hint.
export function hintFor(id) {
  const parts = id.split('.');
  let best = null;
  let bestScore = -1;
  for (const [pattern, hint] of Object.entries(HINTS)) {
    const p = pattern.split('.');
    const deep = p[p.length - 1] === '**';
    if (deep ? parts.length < p.length : parts.length !== p.length) continue;
    let score = 0;
    let ok = true;
    for (let i = 0; i < p.length; i++) {
      if (p[i] === '**') break;
      if (p[i] === '*') continue;
      if (p[i] !== parts[i]) {
        ok = false;
        break;
      }
      score += 2;
    }
    if (!ok) continue;
    if (!deep) score += 1;
    if (score > bestScore) {
      best = hint;
      bestScore = score;
    }
  }
  return best ?? {};
}

const isPlain = (v) => v !== null && typeof v === 'object';
const numeric = (v) => typeof v === 'number';
const isRow = (v) => Array.isArray(v) && v.length > 0 && v.every(numeric);

// A slider's step for a number nobody hinted: whole numbers of ten or more by one, anything
// else in steps of about a hundredth of its size.
function stepOf(v) {
  if (Number.isInteger(v) && Math.abs(v) >= 10) return 1;
  if (v === 0) return 0.01;
  return 10 ** (Math.floor(Math.log10(Math.abs(v))) - 2);
}

// A slider's range for a number nobody hinted: from a tenth of it to four times it, either
// side of nought for a negative number, and a small range about nought for nought itself.
function rangeOf(v, colour) {
  if (colour) return [0, v > 1 ? 2 : 1];
  if (v > 0) return [v / 10, v * 4];
  if (v < 0) return [v * 4, v / 10];
  return [-1, 1];
}

// Every number in the knobs, in order: one entry for each, with where it is, what its file
// says it is (as it stood the first time it was seen this visit), and how it may be changed.
// An object reached a second time by another path is the same object: its numbers are listed
// again under the second path, read-only, naming the first.
export function listKnobs(knobs, files = new Map()) {
  const leaves = [];
  const seen = new Map();
  const walk = (mod, obj, path, depth, alias) => {
    if (depth > DEPTH_MOST) return;
    for (const key of Object.keys(obj)) {
      if (leaves.length >= LEAVES_MOST) return;
      const v = obj[key];
      const here = [...path, key];
      const id = [mod, ...here].join('.');
      if (numeric(v)) {
        leaves.push(leaf(mod, here, id, obj, key, alias ? `${alias}.${key}` : null, null));
      } else if (isPlain(v)) {
        const first = alias ? `${alias}.${key}` : seen.get(v);
        if (!alias && !first) seen.set(v, id);
        if (isRow(v)) {
          const colour = v.length === 3 && v.every((c) => c >= 0 && c <= 2);
          for (let i = 0; i < v.length; i++) leaves.push(leaf(mod, [...here, String(i)], `${id}.${i}`, v, i, first ? `${first}.${i}` : null, { id, colour }));
        } else {
          walk(mod, v, here, depth + 1, first ?? null);
        }
      }
    }
  };
  const leaf = (mod, path, id, parent, key, aliasOf, row) => {
    if (!files.has(id)) files.set(id, parent[key]);
    const file = files.get(id);
    const hint = hintFor(id);
    const [min, max] = rangeOf(file, row?.colour);
    const fixed = aliasOf ? `The same numbers as ${aliasOf}: change them there.` : (hint.fixed ?? null);
    return {
      id,
      mod,
      path,
      name: path[path.length - 1],
      parent,
      key,
      file,
      row,
      fixed,
      note: hint.note ?? null,
      int: !!hint.int,
      step: hint.step ?? (hint.int ? 1 : stepOf(file)),
      min: hint.min ?? (hint.int ? Math.min(file, Math.floor(min)) : min),
      max: hint.max ?? (hint.int ? Math.max(file + 1, Math.ceil(max)) : max),
      lo: hint.lo ?? -Infinity,
      hi: hint.hi ?? Infinity,
    };
  };
  for (const [mod, obj] of Object.entries(knobs)) if (isPlain(obj)) walk(mod, obj, [], 0, null);
  return leaves;
}

// Whether a value may be given to a leaf: a finite number, whole if it must be, inside its bounds.
export function allowed(leaf, v) {
  return !leaf.fixed && typeof v === 'number' && Number.isFinite(v) && (!leaf.int || Number.isInteger(v)) && v >= leaf.lo && v <= leaf.hi;
}

// What was kept, read as if anyone had written it: only entries naming a number that exists,
// may be changed, and is given a value it may take. Gives the entries kept and how many were not.
export function readSaved(text, leaves) {
  const kept = new Map();
  if (typeof text !== 'string' || text.length === 0) return { kept, dropped: 0 };
  if (text.length > TEXT_MOST) return { kept, dropped: 1 };
  let record;
  try {
    record = JSON.parse(text);
  } catch {
    return { kept, dropped: 1 };
  }
  if (!isPlain(record) || Array.isArray(record) || record.v !== 1 || !isPlain(record.set) || Array.isArray(record.set)) return { kept, dropped: 1 };
  const ids = Object.keys(record.set);
  if (ids.length > ENTRIES_MOST) return { kept, dropped: ids.length };
  const byId = new Map(leaves.map((l) => [l.id, l]));
  let dropped = 0;
  for (const id of ids) {
    const l = byId.get(id);
    const v = record.set[id];
    if (l && allowed(l, v) && v !== l.file) kept.set(id, v);
    else dropped++;
  }
  return { kept, dropped };
}

// The record to keep: every number that differs from its file.
export function recordOf(leaves) {
  const set = {};
  for (const l of leaves) if (!l.fixed && l.parent[l.key] !== l.file) set[l.id] = l.parent[l.key];
  return JSON.stringify({ v: 1, set });
}

const show = (v) => String(Number.isInteger(v) ? v : +v.toPrecision(6));
// A path as it is written in the source: `tiers[1].casters`, `lamp.rgb`.
const written = (path) => path.map((p, i) => (/^\d+$/.test(p) ? `[${p}]` : i ? `.${p}` : p)).join('');

// What has changed, as lines to paste back into the files: grouped by file, each the knob's
// path and its new value, with the file's value beside it. A colour or any other row of
// numbers is written whole, as it is in the source.
export function changesText(leaves) {
  const out = [];
  const byMod = new Map();
  for (const l of leaves) {
    if (l.fixed || l.parent[l.key] === l.file) continue;
    if (!byMod.has(l.mod)) byMod.set(l.mod, new Map());
    const rows = byMod.get(l.mod);
    const key = l.row ? l.row.id : l.id;
    if (!rows.has(key)) rows.set(key, l);
  }
  const all = new Map();
  for (const l of leaves) if (l.row) all.set(l.row.id, [...(all.get(l.row.id) ?? []), l]);
  for (const [mod, rows] of byMod) {
    const f = FILES[mod];
    out.push(f ? `// ${f.file}, in ${f.name}` : `// the knobs named ${mod}`);
    for (const l of rows.values()) {
      if (l.row) {
        const cells = all.get(l.row.id);
        const now = `[${cells.map((c) => show(c.parent[c.key])).join(', ')}]`;
        const was = `[${cells.map((c) => show(c.file)).join(', ')}]`;
        out.push(`${written(l.path.slice(0, -1))}: ${now},   // was ${was}`);
      } else {
        out.push(`${written(l.path)}: ${show(l.parent[l.key])},   // was ${show(l.file)}`);
      }
    }
    out.push('');
  }
  return out.join('\n').trim();
}

// The file's values, kept for the whole visit: the panel may be taken down and put up again
// after its changes are in force, and must still know what the files said.
const FILES_SEEN = new Map();

const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const CSS = `
#sluice-panel { position: fixed; top: 8px; right: 8px; bottom: 8px; width: 300px; z-index: 10; display: flex; flex-direction: column;
  background: rgba(11, 12, 20, 0.93); color: #c6d3df; border: 1px solid #333c57; border-radius: 4px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
  font: 12px/1.35 ui-monospace, Menlo, monospace; user-select: text; -webkit-user-select: text; touch-action: pan-y; }
#sluice-panel.folded { bottom: auto; }
#sluice-panel.folded .sp-body { display: none; }
#sluice-panel * { box-sizing: border-box; }
/* The readout's figures go under its graph and the fold button, the panel's width each: its longest line (the GPU's time) is wider than what is
   left beside the graph, and on one line with it the fold button was pushed off the panel's edge, on a phone off the screen. */
#sluice-panel .sp-head { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; padding: 6px 8px; border-bottom: 1px solid #333c57; }
#sluice-panel .sp-head [data-act=fold] { margin-left: auto; }
#sluice-panel canvas { width: 120px; height: 40px; flex: none; background: #1a1c2c; border-radius: 2px; }
#sluice-panel .sp-figs { order: 3; flex: 1 1 100%; min-width: 0; overflow: hidden; white-space: pre; font-size: 11px; line-height: 1.3; }
#sluice-panel .sp-figs .over { color: #ef7d57; }
#sluice-panel button { font: inherit; color: #f4f4f4; background: #29366f; border: 1px solid #3b5dc9; border-radius: 3px; padding: 2px 7px; cursor: pointer; }
#sluice-panel button:hover { background: #3b5dc9; }
#sluice-panel .sp-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
#sluice-panel .sp-tools { padding: 6px 8px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; border-bottom: 1px solid #333c57; }
#sluice-panel input[type=search] { flex: 1 1 100%; font: inherit; color: #f4f4f4; background: #1a1c2c; border: 1px solid #566c86; border-radius: 3px; padding: 3px 6px; }
#sluice-panel .sp-changed { margin-left: auto; color: #94b0c2; }
#sluice-panel textarea { width: 100%; height: 110px; font: 11px/1.3 ui-monospace, Menlo, monospace; color: #f4f4f4; background: #1a1c2c; border: 1px solid #566c86; }
#sluice-panel .sp-list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 4px 6px 12px; }
#sluice-panel details { margin: 2px 0; }
#sluice-panel details details { margin-left: 8px; }
#sluice-panel summary { cursor: pointer; color: #ffcd75; padding: 2px 0; }
#sluice-panel details details summary { color: #73eff6; }
#sluice-panel summary small { color: #566c86; }
#sluice-panel .sp-knob { display: grid; grid-template-columns: 92px 1fr 22px; gap: 4px; align-items: center; padding: 1px 0 1px 10px; }
/* A row of numbers takes the panel's width under its name, so each of its numbers can be read whole. */
#sluice-panel .sp-knob.rowk { grid-template-columns: 1fr 22px; }
#sluice-panel .sp-knob.rowk label { grid-column: 1 / -1; }
#sluice-panel .sp-knob label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#sluice-panel .sp-knob.changed label { color: #a7f070; }
#sluice-panel .sp-knob.fixed label { color: #566c86; }
#sluice-panel .sp-cells { display: flex; gap: 3px; min-width: 0; align-items: center; }
#sluice-panel .sp-cell { flex: 1; min-width: 0; display: flex; gap: 3px; align-items: center; }
#sluice-panel .sp-cells.row .sp-cell { flex-direction: column; gap: 0; }
#sluice-panel input[type=range] { flex: 1; min-width: 0; width: 100%; height: 14px; margin: 0; accent-color: #41a6f6; }
#sluice-panel input[type=number] { width: 64px; flex: none; font: 11px ui-monospace, Menlo, monospace; color: #f4f4f4; background: #1a1c2c; border: 1px solid #333c57; border-radius: 2px; padding: 1px 3px; }
#sluice-panel .sp-cells.row input[type=number] { width: 100%; }
#sluice-panel input:disabled { opacity: 0.45; }
#sluice-panel .sp-swatch { flex: none; width: 12px; height: 26px; border: 1px solid #566c86; border-radius: 2px; }
#sluice-panel .sp-reset { padding: 0 4px; visibility: hidden; }
#sluice-panel .sp-knob.changed .sp-reset { visibility: visible; }
#sluice-panel .sp-note { grid-column: 1 / -1; color: #566c86; font-size: 10.5px; padding-left: 4px; }
#sluice-panel [hidden] { display: none !important; }
@media (max-width: 900px), (max-height: 500px) {
  #sluice-panel { top: 4px; right: 4px; bottom: 4px; width: 270px; font-size: 11px; }
  #sluice-panel canvas { width: 96px; height: 32px; }
}
/* A phone or a pad (the user, 2026-12-04: "The panel hides the game controls so I can't play it"): the panel stands between the thumbs' buttons,
   clear of the jet's column (the jet, the down burn over it and the placing control beside it) and of pause, inside the safe area, by the sizes
   index.html gives them; it opens folded (mountPanel), and its fold button is a thumb's. tools/phone.mjs measures it. */
@media (pointer: coarse) {
  #sluice-panel { top: var(--tt, 10px); bottom: var(--b, 14px); right: calc(var(--r, 14px) + var(--jet, 80px) + 10px + var(--place, 52px) + 8px); width: 270px; }
  #sluice-panel .sp-head [data-act=fold] { min-width: 48px; min-height: 48px; font-size: 20px; }
}`;

const make = (tag, props = {}, kids = []) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('data-')) el.setAttribute(k, v);
    else el[k] = v;
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
};

export function mountPanel({ knobs, stats } = {}) {
  const leaves = listKnobs(knobs ?? {}, FILES_SEEN);
  const byId = new Map(leaves.map((l) => [l.id, l]));
  const store = storage();

  // What was kept from an earlier visit goes back in now, and only now, as the panel mounts.
  let text = null;
  try {
    text = store?.getItem(STORE) ?? null;
  } catch {
    text = null;
  }
  const { kept, dropped } = readSaved(text, leaves);
  for (const [id, v] of kept) {
    const l = byId.get(id);
    l.parent[l.key] = v;
  }
  const save = () => {
    try {
      store?.setItem(STORE, recordOf(leaves));
    } catch {
      // A browser that keeps nothing keeps the changes for this visit only.
    }
  };
  // A record with rubbish in it is written again without, so it is not read again next time.
  if (dropped) save();

  const style = make('style', { id: 'sluice-panel-style', text: CSS });
  document.head.append(style);

  // --- The readout. ---
  const graph = make('canvas', { width: 120, height: 40 });
  const figs = make('div', { class: 'sp-figs' });
  const fold = make('button', { text: '–', title: 'Fold the panel to its readout', 'data-act': 'fold' });
  const head = make('div', { class: 'sp-head' }, [graph, figs, fold]);

  // --- The tools: search, reset all, copy. ---
  const search = make('input', { type: 'search', placeholder: 'filter by name', 'data-act': 'search' });
  search.setAttribute('aria-label', 'Filter the knobs by name');
  const resetAll = make('button', { text: 'reset all', 'data-act': 'reset-all' });
  const copy = make('button', { text: 'copy changes', 'data-act': 'copy' });
  const changed = make('span', { class: 'sp-changed' });
  const copied = make('textarea', { readOnly: true, hidden: true, 'data-act': 'copied' });
  copied.setAttribute('aria-label', 'The changes, to paste into the files');
  const tools = make('div', { class: 'sp-tools' }, [search, resetAll, copy, changed, copied]);

  // --- The knobs, by module and by object, folded shut. ---
  const list = make('div', { class: 'sp-list' });
  const rows = new Map();
  const groups = [];
  const group = (parent, label, count) => {
    const d = make('details', {}, [make('summary', {}, [document.createTextNode(label + ' '), make('small', { text: String(count) })])]);
    parent.append(d);
    groups.push(d);
    return d;
  };
  const tree = new Map();
  const groupFor = (l) => {
    // A row of numbers is one control, so its group is the object it sits in.
    const objPath = (l.row ? l.path.slice(0, -2) : l.path.slice(0, -1));
    let parent = null;
    for (let i = 0; i <= objPath.length; i++) {
      const key = [l.mod, ...objPath.slice(0, i)].join('.');
      if (!tree.has(key)) {
        const label = i === 0 ? `${l.mod}${FILES[l.mod] ? `  ${FILES[l.mod].file}` : ''}` : objPath[i - 1];
        const count = leaves.filter((m) => m.id === key || m.id.startsWith(key + '.')).length;
        tree.set(key, group(parent ?? list, label, count));
      }
      parent = tree.get(key);
    }
    return parent;
  };
  for (const l of leaves) {
    const key = l.row ? l.row.id : l.id;
    if (rows.has(key)) {
      rows.get(key).cells.push(cell(l, rows.get(key)));
      continue;
    }
    const label = make('label', { text: l.row ? l.path[l.path.length - 2] : l.name, title: key });
    const cellsEl = make('div', { class: `sp-cells${l.row ? ' row' : ''}` });
    const reset = make('button', { class: 'sp-reset', text: '↺', title: 'Back to the file’s value', 'data-reset': key });
    const el = make('div', { class: `sp-knob${l.fixed ? ' fixed' : ''}${l.row ? ' rowk' : ''}`, 'data-row': key }, [label, cellsEl, reset]);
    const note = l.fixed ?? l.note;
    if (note) el.append(make('div', { class: 'sp-note', text: note }));
    const r = { key, el, cellsEl, cells: [], swatch: null, colour: !!l.row?.colour };
    rows.set(key, r);
    r.cells.push(cell(l, r));
    groupFor(l).append(el);
  }
  for (const r of rows.values()) {
    if (r.colour) {
      r.swatch = make('span', { class: 'sp-swatch' });
      r.cellsEl.append(r.swatch);
    }
    refresh(r);
  }
  function cell(l, r) {
    const range = make('input', { type: 'range', min: l.min, max: l.max, step: l.step, disabled: !!l.fixed, 'data-for': l.id, tabIndex: -1 });
    const box = make('input', { type: 'number', step: l.step, disabled: !!l.fixed, 'data-path': l.id });
    box.setAttribute('aria-label', l.id);
    range.setAttribute('aria-hidden', 'true');
    r.cellsEl.append(make('div', { class: 'sp-cell' }, [range, box]));
    return { l, range, box };
  }
  function refresh(r) {
    let differs = false;
    for (const c of r.cells) {
      const v = c.l.parent[c.l.key];
      if (document.activeElement !== c.box) c.box.value = show(v);
      c.range.value = String(v);
      if (v !== c.l.file) differs = true;
    }
    r.el.classList.toggle('changed', differs && !r.cells[0].l.fixed);
    if (r.swatch) {
      const [a, b, c] = r.cells.map((x) => Math.round(Math.min(1, Math.max(0, x.l.parent[x.l.key])) * 255));
      r.swatch.style.background = `rgb(${a}, ${b}, ${c})`;
    }
  }
  const rowOf = (l) => rows.get(l.row ? l.row.id : l.id);
  const countChanged = () => {
    const n = [...rows.values()].filter((r) => r.el.classList.contains('changed')).length;
    changed.textContent = n ? `${n} changed` : 'as the files';
  };
  countChanged();

  // A value from a control: typed or slid, it is taken only if the knob may have it.
  const take = (l, raw) => {
    let v = Number(raw);
    if (raw === '' || !Number.isFinite(v)) return false;
    if (l.int) v = Math.round(v);
    v = Math.min(l.hi, Math.max(l.lo, v));
    if (!allowed(l, v)) return false;
    l.parent[l.key] = v;
    refresh(rowOf(l));
    countChanged();
    save();
    return true;
  };

  const body = make('div', { class: 'sp-body' }, [tools, list]);
  const root = make('aside', { id: 'sluice-panel' }, [head, body]);
  root.setAttribute('aria-label', 'Tuning panel');

  const onInput = (e) => {
    const t = e.target;
    if (t === search) return filter();
    const id = t.dataset.path ?? t.dataset.for;
    const l = id && byId.get(id);
    if (l) take(l, t.value);
  };
  const onChange = (e) => {
    // A number box left holding something it may not take shows the value in force again.
    const id = e.target.dataset?.path;
    const l = id && byId.get(id);
    if (l) refresh(rowOf(l));
  };
  const onClick = (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.reset) {
      const r = rows.get(t.dataset.reset);
      for (const c of r.cells) c.l.parent[c.l.key] = c.l.file;
      refresh(r);
      countChanged();
      save();
    } else if (t.dataset.act === 'reset-all') {
      for (const l of leaves) if (!l.fixed) l.parent[l.key] = l.file;
      for (const r of rows.values()) refresh(r);
      countChanged();
      save();
    } else if (t.dataset.act === 'copy') {
      const txt = changesText(leaves) || '// Nothing has changed: every knob is as its file says.';
      copied.value = txt;
      copied.hidden = false;
      copied.select();
      navigator.clipboard?.writeText(txt).catch(() => {});
    } else if (t.dataset.act === 'fold') {
      root.classList.toggle('folded');
      t.textContent = root.classList.contains('folded') ? '+' : '–';
    }
  };
  // Keys typed into the panel are the panel's: a letter in the search box must not move the
  // player, restart the level or pause it. The backtick still reaches the game, which is what
  // takes the panel down, and is kept out of the box. Escape gives the keys back to the game.
  // A key let go is let through, so a key held when the box was clicked does not stick.
  const onKey = (e) => {
    if (e.code === 'Backquote') {
      e.preventDefault();
      return;
    }
    if (e.key === 'Escape') document.activeElement?.blur?.();
    e.stopPropagation();
  };
  // A press on the panel is not a tap on the game, which would start it from the title.
  const onPointer = (e) => e.stopPropagation();
  // A slider or a button let go of hands the keys straight back to the game, so the player
  // can be flown the moment a number is set.
  const onUp = (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && (t.type === 'range' || t.tagName === 'BUTTON' || t.tagName === 'SUMMARY')) setTimeout(() => t.blur(), 0);
  };
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', onPointer);
  root.addEventListener('pointerup', onUp);
  // On a phone or a pad it opens folded to its readout, so that the game can be played under it at once.
  if (globalThis.matchMedia?.('(pointer: coarse)').matches) {
    root.classList.add('folded');
    fold.textContent = '+';
  }
  document.body.append(root);

  // Search filters by any part of a knob's path, and opens what it finds; clearing it folds
  // the panel back as it was.
  let before = null;
  function filter() {
    const q = search.value.trim().toLowerCase();
    if (q && !before) before = groups.map((g) => g.open);
    for (const r of rows.values()) r.el.hidden = !!q && !r.key.toLowerCase().includes(q);
    for (const g of [...groups].reverse()) {
      const any = !q || [...g.querySelectorAll('.sp-knob')].some((k) => !k.hidden);
      g.hidden = !any;
      if (q) g.open = any;
    }
    if (!q && before) {
      groups.forEach((g, i) => (g.open = before[i]));
      before = null;
    }
  }

  // --- The readout, redrawn on each new frame the game reports. ---
  const N = 120;
  const frames = new Float32Array(N);
  const steps = new Float32Array(N);
  let at = 0;
  let filled = 0;
  let lastFrame = -1;
  let raf = 0;
  const g = graph.getContext('2d');
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!stats) return;
    const f = stats.frames ?? lastFrame + 1;
    if (f === lastFrame) return;
    lastFrame = f;
    frames[at] = stats.frameMs ?? 0;
    steps[at] = stats.stepMs ?? 0;
    at = (at + 1) % N;
    filled = Math.min(N, filled + 1);
    draw();
  };
  const mean = (a) => {
    const n = Math.min(filled, 30);
    let s = 0;
    for (let i = 1; i <= n; i++) s += a[(at - i + N) % N];
    return n ? s / n : 0;
  };
  function draw() {
    const W = graph.width;
    const H = graph.height;
    const top = BUDGET_MS * 2;
    g.fillStyle = '#1a1c2c';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < filled; i++) {
      const k = (at - filled + i + N) % N;
      const x = W - filled + i;
      const fh = Math.min(H, (frames[k] / top) * H);
      g.fillStyle = frames[k] > BUDGET_MS + 1 ? '#ef7d57' : '#41a6f6';
      g.fillRect(x, H - fh, 1, fh);
      const sh = Math.min(H, (steps[k] / top) * H);
      g.fillStyle = '#ffcd75';
      g.fillRect(x, H - sh, 1, sh);
    }
    g.fillStyle = '#f4f4f4';
    g.fillRect(0, Math.round(H / 2), W, 1);
    const fm = mean(frames);
    figs.replaceChildren(
      make('span', { class: fm > BUDGET_MS + 1 ? 'over' : '', text: `frame ${fm.toFixed(1)} ms` }),
      document.createTextNode(`\nsteps ${mean(steps).toFixed(2)} ms\n${stats.steps ?? 0} a frame, tier ${stats.quality ?? '-'}\n${gpuLine(stats.gpu)}\n${liquidLine(stats.liquid)}`),
    );
  }
  figs.title =
    'The mean of the last 30 frames. frame and steps are the CPU’s: the gap between frames and the time the steps took; gpu is the GPU’s own time for the post pass and the liquid, where the adapter can time itself. The graph: the gap between frames in blue (orange when over a frame at 60 a second), the time the steps took in yellow, and the white line at 16.7 ms.';
  raf = requestAnimationFrame(tick);

  return {
    unmount() {
      cancelAnimationFrame(raf);
      root.remove();
      style.remove();
    },
  };
}
