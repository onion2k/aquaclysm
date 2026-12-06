// The one place everything is wired together: the level, the game, the liquid, the picture,
// the sound, the input and the shell around the game. It owns the clock. The game and the
// liquid advance by the same fixed step however fast the screen is, and the picture is drawn
// once a frame from wherever they are. Nothing here decides anything about the game: it only
// passes things along, and does what the shell (`src/shell.js`) says a key or a tap means.
// The level played is one of those in the registry (`src/levels/index.js`), the first unless
// the address asks for another by its id (`?level=one`), and the title chooses among them.
import { buildLevel, seedParticles } from './level.js';
import { LEVELS, BONUS, EVERY, sizeOfLevel } from './levels/index.js';
import * as KINDS from './parts/index.js';
import { createGame, step, relay, probeRects, ruleKnobs, PROBES, PROBE, TINT } from './game.js';
import { createLiquid } from './liquid.js';
import { chooseLiquid } from './liquids.js';
import { returnTable } from './returns.js';
import { createPost, P } from './post.js';
import { createArt, drawBack, drawFront, DRAW } from './draw.js';
import { drawHud } from './hud.js';
import { createInput, CONTROLS } from './input.js';
import { createCamera, CAM } from './camera.js';
import { createCurtain, CURTAIN } from './curtain.js';
import { createFx, FX } from './fx.js';
import { createSound, S } from './sound.js';
import { collectLights, MAX_LIGHTS, LIGHT_FLOATS, LIGHTS } from './lights.js';
import { loadSave, saveRun, isBetter, loadFound, noteFound } from './save.js';
import { createShell, createGovernor, createSplits, splitDelta, medalFor, medalForScore, nextMedal, buzzFor, progress, marksOf, marksAdded } from './shell.js';
import { createRecorder, createGhost, drawGhost } from './ghost.js';
import { createRecording } from './record.js';
import { controlsShown, button, target, middle, SCREEN, SCREEN_TOUCH } from './settings-screen.js';
import { PAGES as STORY, pageFor, pageOnward, galleryOf, loadStory, noteSeen } from './story.js';
import { drawComicPlates } from './comic-screen.js';
import { drawComic, stepComic, skipToWhole, finished, openComic } from './comic.js';
import { drawText, textWidth } from './font.js';
import { C } from './palette.js';
import { PAGES } from './help-screen.js';
import { loadSettings, saveSettings, putBack, nextChoice, withChoice, withKey, motionOf, pictureOf, asksReducedMotion } from './settings.js';
import { T } from './tuning.js';
import { LOAD, createLoading, holdFrom } from './loading.js';
import { createFaults, localStoreOf, wordsOf } from './fault.js';
import { createOffline } from './offline.js';
import { skyOf, daylightIn } from './places.js';
import { TILE } from './levels/grid.js';
import { createHints, HINT } from './hints.js';
import { entryFor } from './pictures/guide.js';
import { whereOf } from './pictures/where.js';
import * as PICTURES from './pictures/index.js';

const SEED = 1;

// What went wrong, and what the page does about it (`src/fault.js`, the rule; `halt` below, the doing). The browser's storage is read through
// `store()` and nowhere else: a browser that refuses it throws at the read itself, and then there is no store, which costs the save and nothing else.
const faults = createFaults();
let stored;
let storeLooked = false;
const store = () => {
  if (!storeLooked) {
    stored = localStoreOf(globalThis);
    storeLooked = true;
  }
  return stored;
};

// The title's picture over the frame while the game loads. What it does and when is the rule's
// (`src/loading.js`); this tells it what the page sees, and draws what it says. It is told the
// frame's own clock, in seconds, never the game's. `?hold=N` is how long it is held, for the tools.
const picture = document.getElementById('loading');
const loading = createLoading({ hold: holdFrom(new URLSearchParams(location.search)), fade: LOAD.fade });
let pic = loading.at(0, 1);
// The picture taken off for good: a failure, a message over where it was, or a page with no title to fade into.
const dropPicture = () => {
  loading.fail();
  picture?.remove();
  pic = loading.at(0, 1);
};
// Whether a key, tap, pad button or drag is the picture's now, and a press of it for the rule.
const pictureHasInput = () => loading.at(performance.now() / 1000, motion).input;
const pressPicture = () => loading.press(performance.now() / 1000);
if (!picture || new URLSearchParams(location.search).has('play')) dropPicture();
else if (picture.complete) {
  if (picture.naturalWidth > 0) loading.seen(performance.now() / 1000);
  else dropPicture();
} else picture.addEventListener('load', () => loading.seen(performance.now() / 1000));
picture?.addEventListener('error', dropPicture);
const layers = Object.fromEntries(['back', 'water', 'front', 'hud', 'screen'].map((id) => [id, document.getElementById(id)]));
const backCtx = layers.back.getContext('2d');
const frontCtx = layers.front.getContext('2d');
const hudCtx = layers.hud.getContext('2d');

// `?level=id` plays that level, and one that is not in the registry is refused by name.
const askedFor = new URLSearchParams(location.search).get('level') ?? LEVELS[0].id;
if (!EVERY.some((l) => l.id === askedFor)) {
  dropPicture();
  const msg = document.getElementById('msg');
  msg.textContent = `There is no level "${askedFor}". The levels are ${EVERY.map((l) => l.id).join(', ')}.`;
  msg.hidden = false;
  throw new Error(msg.textContent);
}
// The level being played, and what is made of it once: its art, its liquid at the start and
// where its spilled water is laid back. All of it is made again when another level is chosen.
// `?noreturn` leaves spilled water lost, as it was before water came back, and so does a level that says `spilled: 'lost'`.
let level = null;
let art = null;
let particles = null;
let returns;
function useLevel(id) {
  level = buildLevel(id);
  art = createArt(level);
  particles = seedParticles(level, SEED);
  returns = new URLSearchParams(location.search).has('noreturn') || level.spilled === 'lost' ? undefined : returnTable(level);
  hints = makeHints(level);
}
// The hints (plans/hints.md): which room the run has come to and what it wants next, made with the level. It costs only itself: a level whose hints
// cannot be made, or a tick that throws, leaves the page playing with none, and the error is counted as any other that stops nothing is.
let hints = null;
let countHere = null;
const lateErrors = [];
const hintFault = (error) => (countHere ? countHere(error) : lateErrors.push(error));
function makeHints(of) {
  try {
    return createHints(of, KINDS, entryFor, whereOf(PICTURES, KINDS));
  } catch (error) {
    hintFault(error);
    return null;
  }
}
// What the page keeps of the hint besides the rule's: how long the card has been up (seconds of the shell's clock while playing, null before it is
// asked for), the step it was shown for (a step that changes brings the card again), the rooms whose offer has been marked in this run, and what the
// readouts said they drew in the last frame (`sluice.hint.shown`, `.at`).
const hintPage = { age: null, index: -1, marked: new Set(), out: { plate: false, card: false, marker: null, at: null, plateBox: null, cardBox: null, view: null } };
function tickHints() {
  try {
    hints?.tick(game, T.step);
    const st = hints?.state;
    if (st?.offered && !hintPage.marked.has(st.room)) {
      hintPage.marked.add(st.room);
      if (!record.full) record.mark('hint', wall());
    }
    if (!st?.asked || !st.step) Object.assign(hintPage, { age: null, index: -1 });
    else if (hintPage.age === null || st.step.index !== hintPage.index) Object.assign(hintPage, { age: 0, index: st.step.index });
    else hintPage.age += T.step;
    if (hints) {
      for (const i of hints.state.passed) hintEver.add(i);
      if (hints.state.done.length > hintOrder.length) for (const i of hints.state.done) if (!hintOrder.some((o) => o[0] === i)) hintOrder.push([i, +game.time.toFixed(1)]);
    }
  } catch (error) {
    hints = null;
    hintFault(error);
  }
}
// What the hints said at the win, kept for tools alone (`sluice.hintWon`): the steps done and passed over, by id, and every step; null until a level is won.
let hintWon = null;
// The steps that were passed over at any tick of this run, by index (a step done out of order, even if it was done in the end): for tools alone.
const hintEver = new Set();
// And the order the steps came to be done in, `[index, game time]`, so that a play's failure can say what it did out of order.
const hintOrder = [];
function snapHints() {
  try {
    if (!hints) return null;
    const h = hints.state;
    // `doneAt` and `passedAt` are the same by index into `steps`, since a block's several places are one id.
    return {
      done: h.done.map((i) => hints.steps[i].id),
      passed: h.passed.map((i) => hints.steps[i].id),
      doneAt: [...h.done],
      passedAt: [...h.passed],
      everAt: [...hintEver],
      order: hintOrder.map((o) => [...o]),
      steps: hints.steps.map((x) => ({ room: x.room, id: x.id, how: x.how, at: x.at ?? null })),
    };
  } catch (error) {
    hintFault(error);
    return null;
  }
}
function wipeHints(forget) {
  try {
    hints?.[forget]();
  } catch (error) {
    hints = null;
    hintFault(error);
  }
  Object.assign(hintPage, { age: null, index: -1 });
  hintPage.marked.clear();
}
// The hint asked for, by H, a pad's LB or a tap on the plate (`act('hint')`): where none is on offer it does nothing at all, and where one is it
// shows the card (from the top) and marks `hinted` in the recording, posted with the next post; asked while the card is up, it puts the card away and
// leaves the marker (the user, 2026-12-06: "pressing h a second time didn't make the hint go away"; asked what a second press should hide, "the card only"), marks nothing, and the next ask shows it again.
function askHint() {
  let on = false;
  try {
    if (hints?.state.asked && hints.state.step && hintPage.age !== null && hintPage.age < HINT.cardFor) {
      hintPage.age = HINT.cardFor;
      return true;
    }
    on = hints?.ask() === true;
    if (on) {
      Object.assign(hintPage, { age: 0, index: hints.state.step?.index ?? -1 });
      if (!record.full) record.mark('hinted', wall());
    }
  } catch (error) {
    hints = null;
    hintFault(error);
  }
  return on;
}
// What the readouts are handed of the hint: nothing but in play; the plate's wants, and once asked for the card and the marker.
function hintUi() {
  const st = hints?.state;
  if (!st || shell.state !== 'playing') return null;
  const entry = st.step?.entry?.entry ?? null;
  return {
    offered: st.offered,
    asked: st.asked,
    step: st.asked && st.step ? { box: st.step.box } : null,
    card: st.asked && entry && hintPage.age !== null ? { entry, age: hintPage.age } : null,
    view: view(),
    look: HINT,
    out: hintPage.out,
  };
}
useLevel(askedFor);
let game = createGame(level);

// `?dry` runs the game with no liquid and no GPU at all, to look at the level and the player on their own.
// `?soft` runs the liquid on the browser's CPU adapter instead: slow, but it leaves the GPU alone. It is WebGPU's: with it the liquid never falls back to WebGL2.
// `?flat` keeps the liquid and leaves out the post pass, to see the layers as they are before it.
// `?play` goes straight into play, past the title, as the tools do.
// `?quality=0`, `1` or `2` pins the post pass's quality and leaves the governor out.
const query = new URLSearchParams(location.search);
const dry = query.has('dry');
let liquid = { sensors: new Float32Array(PROBES * 4), seen: new Float32Array(PROBES * 4), count: 0, window: null, reset() {}, step() {}, draw() {}, look() {}, source() {} };
// What a liquid that cannot be made says, on the page, and the game stops.
const refuse = (err) => {
  dropPicture();
  const msg = document.getElementById('msg');
  msg.textContent = `${err.message} This game's liquid needs WebGPU or WebGL2: try a current Chrome, Edge, Firefox or Safari.`;
  msg.hidden = false;
};
// The liquid is WebGPU's where it can be made and WebGL2's (src/liquidgl.js, plans/webgl.md) where it cannot, and the post pass follows it
// (src/post.js or src/postgl.js): `chooseLiquid` in src/liquids.js is the rule. `?gl` asks for WebGL2 whatever the browser has, and `?gl=half` keeps
// its counts in 16-bit floats. A WebGL context shares no texture with another canvas's, so with a post pass the WebGL2 liquid is made on the screen
// canvas that pass draws on, and without one (`?flat`, or a post pass that would not start) on the layer under the others. WebGPU's is made on that
// layer and takes its context only once it has a device, so a browser with no WebGPU leaves every canvas free for WebGL2.
const wantsPost = !dry && !query.has('flat');
const makeGL = async (canvas) => (await import('./liquidgl.js')).createLiquidGL(canvas, { size: level.size, acc: query.get('gl') || undefined, view: { w: layers.back.width, h: layers.back.height } });
try {
  if (!dry)
    liquid = await chooseLiquid({
      asked: query.has('gl') ? 'gl' : null,
      soft: query.has('soft'),
      makers: { webgpu: () => createLiquid(layers.water, { software: query.has('soft'), size: level.size }), webgl2: () => makeGL(wantsPost ? layers.screen : layers.water) },
      warn: (why) => console.info(why),
    });
  liquid.reset(particles, returns, level.size);
} catch (err) {
  refuse(err);
  throw err;
}

// What the liquid runs on: 'webgpu', 'webgl2', or 'none' in `?dry`.
const backend = dry ? 'none' : liquid.backend;
const onGL = backend === 'webgl2';
let post = null;
if (wantsPost) {
  try {
    post = onGL ? await (await import('./postgl.js')).createPostGL(liquid, layers, level) : await createPost(liquid, layers, level);
  } catch (err) {
    // The game is whole without the post pass, so a failure here costs the look and nothing else.
    console.warn('post pass unavailable:', err.message);
    if (onGL) {
      // The liquid was made on the screen canvas for the post pass, which is not shown without one: it is let go and made again on the layer under the others.
      try {
        liquid.release?.();
        liquid = await makeGL(layers.water);
        liquid.reset(particles, returns, level.size);
      } catch (again) {
        refuse(again);
        throw again;
      }
    }
  }
}

// The level the post pass was last handed: another is handed to it when a level is chosen, after the liquid is made for it.
const postLevel = { now: level };
const camera = createCamera(layers.front.width, layers.front.height, level.size);
const fx = createFx();
// The effects as the lights are gathered from them: their flashes as strong as motion allows.
const litFx = { view: fx.view, lights: (put) => fx.lights(put, motion) };
const sound = createSound();
const lights = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
// The last few hundred events, kept for a test to read.
const log = [];

// How much the post pass is asked to do: 2 is everything, 1 leaves out what costs most, 0 is
// the least that still reads. The governor picks it from how long frames take, unless the
// address pins it.
const pinnedAt = Number(query.get('quality'));
const pinned = query.has('quality') && [0, 1, 2].includes(pinnedAt) ? pinnedAt : null;
const governor = createGovernor();

// What the player chose of how the game is shown and heard (`src/settings.js`): how much the
// screen moves, the post pass held at a tier or left to the governor, and the sound. The game
// never reads them. A tier the address pins comes before the player's, for the tools.
let settings = loadSettings(store(), { reducedMotion: asksReducedMotion() });
// How much of the screen's motion is shown, from 0 to 1: handed to the camera, and multiplied
// into the shake and the flashes the post pass is passed.
let motion = 1;
const held = () => pinned ?? pictureOf(settings);
let quality = held() ?? 2;
function useSettings(next, keep = true) {
  settings = keep ? saveSettings(next, store()) : next;
  motion = motionOf(settings);
  camera.motion = motion;
  muted = settings.sound === 'off';
  governor.pinned = held() !== null;
  // A tier held is held at once; the governor given back starts from where it had got to.
  quality = held() ?? governor.quality;
}

// What the title shows of every level, worked out once: how many gems and blooms it has, which
// is counted as the game counts them (each kind's `tally`), its medals, and whether it has a
// golden gem at all.
// Every level of the registry, the main run first and the bonus levels after it (`EVERY`): a level's place in these lists is `slot`.
const FACTS = EVERY.map((l) => {
  const built = l.build();
  const count = (name) => built.parts.filter((p) => KINDS[p.kind]?.tally === name).length;
  return { totals: { gems: count('gems'), blooms: count('blooms') }, medals: built.medals ?? [], golden: built.parts.some((p) => p.gold), score: built.score ?? null };
});
// Each level's best as the saved record keeps it, in the registry's order, for the title to list
// and for which are open to be worked out from.
let bests = EVERY.map((l) => loadSave(l.id, store(), sizeOfLevel).best);
// Which levels may be started from the title: those the record says are open, and the one the
// address names, whatever the record says. The address is how the tools reach a level to check
// it (`?level=id`, and `open({ level })` in tools/browser.mjs), so a level named there is open
// for that visit whether or not the one before it has been cleared.
const named = new URLSearchParams(location.search).get('level');
// Each section is open by its own: a level after the first is open once the one before it, in its own list, has been cleared, so nothing in the main run opens
// or shuts a bonus level.
const openNow = () => ({
  main: progress(bests.slice(0, LEVELS.length)).map((p, i) => p.open || LEVELS[i].id === named),
  bonus: progress(bests.slice(LEVELS.length)).map((p, i) => p.open || BONUS[i].id === named),
});
// The session around the game, and what the run being played is judged against. A level of the address that is a bonus one opens the title on the bonus list.
const opened = openNow();
const shell = createShell(
  query.has('play') ? 'playing' : 'title',
  LEVELS.length,
  Math.max(0, LEVELS.findIndex((l) => l.id === askedFor)),
  opened.main,
  matchMedia('(pointer: coarse)').matches,
  BONUS.length ? { levels: BONUS.length, chosen: Math.max(0, BONUS.findIndex((l) => l.id === askedFor)), open: opened.bonus } : null,
  BONUS.some((l) => l.id === askedFor) ? 'bonus' : 'main',
);
// The list the title shows and what is chosen in it; where a level of it sits in the registry's whole list (`slot`, for `FACTS` and `bests`).
const shownList = () => (shell.section === 'bonus' ? BONUS : LEVELS);
const entryAt = (i = shell.chosen) => shownList()[i];
const slot = (i = shell.chosen) => (shell.section === 'bonus' ? LEVELS.length : 0) + i;
const putOpen = () => {
  const now = openNow();
  shell.setOpen('main', now.main);
  shell.setOpen('bonus', now.bonus);
};
// The score now of a level that has one, the share of what its measuring part holds from 0 to 1, or null for a level that has none. The game never reads it.
const scoreNow = () => {
  if (!level.score) return null;
  const out = game.byId[level.score.part]?.out;
  return typeof out === 'number' && Number.isFinite(out) ? Math.min(1, Math.max(0, out)) : 0;
};
// When a start was last asked of a level that is shut, by the shell's clock, for the title to
// say what opens it.
let shutAt = null;
let save = loadSave(level.id, store(), sizeOfLevel);
// Every gift ever found, in any level, for the title to show.
let found = loadFound(store());

// The story's pages (plans/story.md): a painted comic page is told over the title before a level is first started from it, and once only. `?story=0`
// turns that off, for the tools; `sluice.tell(id)` still shows a page. The pages seen are read through `store()` (none where storage is refused, so that
// every page then plays each visit), and a page's painting is fetched and decoded on demand: the one the chosen level plays before is warmed as the title
// is shown, so that it is ready by the time a player has pressed start, and a start pressed before it is ready goes on with no page (and the page is not
// noted as seen, so it plays another time). A painting that fails to load, or a draw that throws, costs the page alone: it is left, the level goes on, the
// error is counted as any other that stops nothing, and that page is not tried again this visit.
const storyAuto = new URLSearchParams(location.search).get('story') !== '0';
let seen = loadStory(store()).seen;
shell.gallery = galleryOf(seen);
// The pages seen, kept in the shell too in the table's order, for the title's STORY plate and its gallery.
const setSeen = (list) => ((seen = list), (shell.gallery = galleryOf(seen)));
const paintings = new Map();
const pageOf = (id) => STORY.find((p) => p.id === id) ?? null;
function loadPainting(page) {
  const had = paintings.get(page.id);
  if (had) return had;
  const entry = { state: 'loading', image: null, done: null };
  paintings.set(page.id, entry);
  try {
    const image = new Image();
    image.src = page.art;
    entry.done = image.decode().then(
      () => ((entry.image = image), (entry.state = 'ready')),
      () => (entry.state = 'failed'),
    );
  } catch {
    entry.state = 'failed';
    entry.done = Promise.resolve();
  }
  return entry;
}
// The painting of the page the chosen level plays before, if it has not been seen: begun as soon as the title can show it.
function warm() {
  const page = storyAuto ? pageFor('before', level.id, seen) : null;
  if (page) loadPainting(page);
}
warm();
let ghost = createGhost(save.ghost, level.size);
let ghostDrawn = false;
let recorder = createRecorder(level.size);
let splits = createSplits(level.splits);
// The best run's splits as they stood when this run began: a run beating them changes the
// save at the exit, and must not be judged against itself.
let against = save.best.splits;
// The split last made, shown for a moment: { i, at, time, delta }.
let lastSplit = null;
// The run as it stood at the exit, for the cleared screen: the game goes on stepping behind
// it, and what is found after the exit is not the run's.
let run = null;
// Whether the player turned the sound off (the settings' sound, which M works too); a pause
// quietens it too without forgetting that.
let muted = false;
// A picture clock: the game's own while playing, and the title's and the cleared screen's
// steps too, so what shimmers in the picture never stops but on the pause.
let shown = 0;
// Where the view came from when play began on the title, eased into the camera's over a moment.
let blend = null;
// The ending, when the level has one (`curtain` on its entry) and it has been won: the line the view climbs (`cur`), the seconds of the game it
// has taken so far (`t`, counted in steps here and not by any clock) and the corner the view is at (`at`). It is handed to the camera and the
// sound from the win until the run is begun again, so that the last screen stands over the end of the climb. Null otherwise.
let ending = null;
// `?curtain=0` is for the tools: no climb, and the view stays on the player as it did before there was one.
const curtainAsked = query.get('curtain') !== '0';
const BLEND = 1.1;
// Every control let go: the cleared screen steps the game with this, so the player lands and
// the jet cuts while the screen is up.
const LET_GO = Object.fromEntries(CONTROLS.map((k) => [k, false]));

const quieten = () => sound.setMuted(muted || shell.state === 'paused' || faults.stopped !== null);
// The settings as they were left, put to use: the camera's motion, the tier, the sound.
useSettings(settings, false);
quieten();

// What the readouts last drew to be touched, and the one a touch landed on, which the touch is
// then said to be on: a level's line on the title, or the next level on the cleared screen.
let targets = [];
let touched = null;
let pressedOn = '';

// Plays another level from the registry: everything made of a level is made again, its record
// is read, and the run begins again on it.
function switchLevel(id) {
  if (id === level.id) return;
  useLevel(id);
  save = loadSave(level.id, store(), sizeOfLevel);
  restart('level');
  warm();
}

// Begins the run again on a new game. `by` is what ended the one before, for the recording: the
// recorder is told of the end before the game is made again and of the beginning after it.
const restart = (by = 'restart') => {
  record.end(by, wall());
  hintWon = null;
  hintEver.clear();
  hintOrder.length = 0;
  game = createGame(level);
  // The seconds in a room are the run's and a restart keeps them; going to the menu or to another level forgets them.
  wipeHints(by === 'menu' || by === 'level' ? 'clear' : 'reset');
  liquid.reset(particles, returns, level.size);
  // The post pass's memory of where water has been and its map of what lets light through are the level's own, made again for
  // another level (and for another size of one) now that the liquid has its grid; and it is told that the level has begun again.
  if (postLevel.now !== level) {
    post?.useLevel(level);
    postLevel.now = level;
  }
  post?.reset?.();
  camera.reset(level.size);
  fx.reset();
  sound.event({ type: 'restart' }, game);
  recorder = createRecorder(level.size);
  splits = createSplits(level.splits);
  against = save.best.splits;
  ghost = createGhost(save.ghost, level.size);
  lastSplit = null;
  run = null;
  blend = null;
  // A bare restart in the middle of the curtain (the test API's, and a kept state put back) leaves it for play.
  ending = null;
  if (shell.state === 'curtain') {
    shell.again();
    document.body.dataset.shell = shell.state;
  }
  record.begin(game, wall());
  send();
};

const buzz = (e) => {
  const pattern = buzzFor(e);
  if (pattern && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // A browser that refuses a buzz loses the buzz and nothing else.
    }
  }
  // A pad rumbles for the same, as strongly as motion allows: not at all with motion still.
  if (pattern) input.rumble(pattern, motion);
};

const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const fullButton = document.querySelector('[data-tap="full"]');
if (fullButton) fullButton.hidden = !canFull;
function toggleFullscreen() {
  if (!canFull) return;
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    return;
  }
  const el = document.documentElement;
  const asked = (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el, { navigationUI: 'hide' });
  // A phone in fullscreen is held on its side if it will let itself be.
  Promise.resolve(asked)
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {});
}

// A level started from the title with a page of the story to play before it: the page told over the title if its painting is decoded, and the level begun
// when it is left. Says whether a page was told. One whose painting is not ready is begun loading for another time, and the level starts with none.
function tellBefore() {
  if (!storyAuto || shell.state !== 'title' || !shell.isOpen(shell.chosen)) return false;
  const page = pageFor('before', level.id, seen);
  if (!page) return false;
  const painting = loadPainting(page);
  return painting.state === 'ready' && told(page.id, 'start');
}
// A page of the story left, by a press, its own end or a fault of its own: noted as seen where it was shown, and what brought it up goes on.
function leaveComic(noted = true) {
  const c = shell.comic;
  if (!c) return;
  shell.untell();
  if (noted) setSeen(noteSeen(seen, c.id, store()));
  if (c.then === 'start' && shell.start()) blend = { view: titleView(), at: shell.clock };
  // A level left by NEXT or MENU goes on, which may tell another page first (the next level's before page, after this level's after page).
  else if (c.then === 'onward' || c.then === 'menu') act(c.then);
}
// A page told, and the recording marked where there is a run to mark (a run is begun behind the title; the one a win ended has none, and the mark is nothing).
function told(id, then, list = null) {
  if (!shell.tell(id, then, { motion, list })) return false;
  record.mark('story', wall());
  return true;
}
// A level on the cleared screen left by NEXT (`'onward'`) or MENU: the page the shell has to tell first, if its painting is decoded, and what was pressed goes on
// when it is left. The level's own after page comes first and then the before page of the level NEXT goes on to, as that page would play from the title; MENU
// tells the after page alone. Never on AGAIN. Says whether a page was told; one whose painting is not ready is begun loading for another time and the press goes on.
function tellAfter(what) {
  if (!storyAuto || shell.state !== 'cleared' || !shell.ready) return false;
  const next = what === 'onward' && shell.nextOpen ? (entryAt(shell.chosen + 1)?.id ?? null) : null;
  const page = what === 'onward' ? pageOnward(level.id, next, seen) : pageFor('after', level.id, seen);
  if (!page) return false;
  const painting = loadPainting(page);
  return painting.state === 'ready' && told(page.id, what);
}
// The paintings a level just cleared may tell are begun loading as it is won, so that they are ready by the time the screen can be left.
function warmAfter() {
  if (!storyAuto) return;
  const next = shell.onward && shell.nextOpen ? (entryAt(shell.chosen + 1)?.id ?? null) : null;
  for (const page of [pageFor('after', level.id, seen), next && pageFor('before', next, seen)]) if (page) loadPainting(page);
}
// The title's STORY plate: the first page seen, told with the list of those seen, which left and right then step through.
function openGallery() {
  if (shell.state !== 'title' || !shell.gallery.length || shell.comic) return false;
  const first = pageOf(shell.gallery[0]);
  if (!first) return false;
  loadPainting(first);
  return told(first.id, null, [...shell.gallery]);
}
// The gallery turned to another page of its list (a left or right, a pad's d-pad or an arrow plate).
function turnGallery({ id, index }) {
  const c = shell.comic;
  const page = pageOf(id);
  if (!c || !c.list || !page) return;
  loadPainting(page);
  shell.comic = { ...openComic(page, { then: null, list: c.list, motion }), index };
}
// The page's clock goes on with the shell's, a step at a time; it ends by itself at its length, except with motion still, where it waits for a press.
function stepStory() {
  const c = shell.comic;
  const page = pageOf(c.id);
  if (!page) return act('leave');
  shell.comic = stepComic(c, page, T.step, motion);
  if (!c.list && finished(page, shell.comic.t, motion)) act('leave');
}

// Does what the shell said a key or a tap means.
function act(what) {
  // A game that has stopped on a fault answers nothing: the message and its button are the page's.
  if (faults.stopped) return;
  const was = shell.state;
  const chosen = () => entryAt().id;
  // The highlight moved on the title: the level chosen is the one shown behind it.
  if ((what === 'onward' || what === 'menu') && tellAfter(what)) {
    // The level's page is up over the cleared screen; what was pressed goes on when it is left.
  } else if (what === 'story') openGallery();
  else if (what && typeof what === 'object' && what.comic && shell.comic) turnGallery(what.comic);
  else if (what && typeof what === 'object' && Number.isInteger(what.choose) && !shell.settings && !shell.help) {
    if (shell.choose(what.choose)) switchLevel(chosen());
  } else if (what && typeof what === 'object' && typeof what.focus === 'string' && !shell.settings && !shell.help) {
    // The key highlight moved to the section's button or back to the grid.
    shell.setFocus(what.focus);
  } else if (what === 'section') {
    // The other section of levels is shown, and the level it had chosen is the one shown behind the title.
    if (shell.switchSection()) switchLevel(chosen());
    shutAt = null;
  } else if (what === 'onward' && shell.nextOpen && shell.choose(shell.chosen + 1)) {
    switchLevel(chosen());
    shell.again();
  } else if (what === 'menu' && shell.menu()) {
    // Back to the title, the level reset behind it and left chosen.
    restart('menu');
    shutAt = null;
  } else if (what === 'start' && tellBefore()) {
    // The level's page is up over the title; the level starts when it is left.
  } else if (what === 'start' && shell.start()) blend = { view: titleView(), at: shell.clock };
  else if (what === 'whole' && shell.comic) shell.comic = skipToWhole(shell.comic, pageOf(shell.comic.id), motion);
  else if (what === 'leave') leaveComic();
  else if (what === 'shut') shutAt = shell.clock;
  else if (what === 'pageOn' || what === 'pageBack') shell.page(what === 'pageOn' ? 1 : -1);
  else if (what === 'skip') {
    // A page of the story is left; or the climb is cut: the view goes to the end and the last screen comes up over it.
    if (shell.comic) leaveComic();
    else if (ending && shell.state === 'curtain') {
      ending.t = ending.cur.of;
      ending.at = ending.cur.end;
      shell.clear();
    }
  } else if (what === 'pause') shell.pause();
  else if (what === 'resume') shell.resume();
  else if (what === 'restart' || what === 'again') {
    restart();
    if (shell.state === 'title') shell.start();
    else shell.again();
  } else if (what === 'note') note();
  else if (what === 'hint') askHint();
  else if (what === 'mute') useSettings(withChoice(settings, 'sound', muted ? 'on' : 'off'));
  else if (what === 'fullscreen') toggleFullscreen();
  else if (what === 'settings') shell.screen();
  else if (what === 'help') shell.guide();
  else if (what === 'back') shell.help ? shell.unguide() : shell.unscreen();
  else if (what === 'putBack') useSettings(putBack(store(), { reducedMotion: asksReducedMotion() }), false);
  else if (what && typeof what === 'object' && shell.help) {
    // What the help screen asked for: the page turned.
    if (what.help) Object.assign(shell.help, what.help);
  } else if (what && typeof what === 'object' && shell.settings) {
    // What the settings screen asked for: a line chosen, a setting moved on or set.
    if (Number.isInteger(what.line)) shell.settings.line = what.line;
    else if (what.screen) Object.assign(shell.settings, what.screen);
    else if (what.bind) {
      // A key given to a control, kept, or refused and said so.
      const given = withKey(settings, what.bind.control, what.bind.slot, what.bind.code);
      shell.settings.controls = { ...shell.settings.controls, waiting: false, said: given.refused ?? null };
      useSettings(given.settings);
    }
    else if (what.change) useSettings(withChoice(settings, what.change, nextChoice(settings, what.change, what.by)));
    else if (what.set) useSettings(withChoice(settings, what.set, what.to));
  }
  quieten();
  document.body.dataset.shell = shell.state;
  document.body.dataset.settings = shell.settings ? 'open' : '';
  document.body.dataset.help = shell.help ? 'open' : '';
  // The recording is told of a pause and of the going on, and posted at a pause: it is where a
  // player stops, and a tab left paused may never be played again.
  if (shell.state === 'paused' && was !== 'paused') {
    record.mark('pause', wall());
    send();
  } else if (was === 'paused' && shell.state === 'playing') record.mark('resume', wall());
}

// The tuning panel, another part's, mounted on `?panel` or the backtick and taken down by the
// backtick again. It is fetched only when asked for, so a game that never asks runs as it did.
// It is handed each module's knobs, the one object of numbers at the top of each, and `stats`,
// which the frame keeps up to date: the wall time since the last frame, the wall time this one
// spent stepping the game and the liquid, how many steps that was, the post pass's quality, and the
// GPU's own time for the post pass and the liquid (`{ post, liquid, now }` in ms, or `{ none }` saying why not).
// And what the liquid runs on (`{ backend, acc }`, or null with none).
const stats = { frames: 0, frameMs: 0, stepMs: 0, steps: 0, quality, gpu: null, liquid: dry ? null : { backend: liquid.backend, acc: liquid.gl?.acc ?? null } };
const knobs = { game: T, sparks: FX, camera: CAM, curtain: CURTAIN, hint: HINT, lights: LIGHTS, lens: P, sound: S, picture: DRAW, rules: ruleKnobs() };
let panel = null;
let panelAsked = false;
async function togglePanel() {
  if (panelAsked) return;
  if (panel) {
    panel.unmount();
    panel = null;
    return;
  }
  panelAsked = true;
  try {
    const { mountPanel } = await import('./panel.js');
    panel = mountPanel({ knobs, stats });
  } catch (err) {
    // The game is whole without its panel: a panel that fails to load costs the panel alone.
    console.warn('panel unavailable:', err.message);
  } finally {
    panelAsked = false;
  }
}
if (query.has('panel')) togglePanel();

const input = createInput({
  // The backtick is the panel's alone: on the title it does not start the game as other keys do;
  // only a control waiting for a key is told of it, to refuse it.
  onKey: (code) => {
    if (code === 'Backquote' && !shell.settings?.controls?.waiting) togglePanel();
    else if (pictureHasInput()) pressPicture();
    else act(shell.key(code));
  },
  keysOf: () => settings.keys,
  onTap: (on) => {
    // While the title's picture is up, a touch is only a press of it.
    if (pictureHasInput()) {
      touched = null;
      pressPicture();
      return;
    }
    // A touch on something the readouts drew is on that thing. A level touched on the title is
    // chosen before the touch starts it.
    const target = on === 'screen' ? touched : null;
    touched = null;
    // A touch lifted on a screen other than the one it went down on is not a tap on it.
    if (on === 'screen' && pressedOn !== `${shell.state}${!!shell.settings}${!!shell.help}${!!shell.comic}`) return;
    if (target && Number.isInteger(target.level) && shell.state === 'title' && shell.choose(target.level)) switchLevel(entryAt().id);
    // A thumb on the section's button is not a key on it: the highlight stays with the grid.
    if (target?.section === true) shell.setFocus('grid');
    // A tap on the page of the story that is on no button of it is a press of Enter.
    act(shell.touch(target ?? (shell.comic && on === 'screen' ? { comic: 'page' } : on)));
  },
  onFirstTouch: () => sound.unlock(),
  // A pad's button freshly pressed, as the shell says it means.
  onPad: (button) => (pictureHasInput() ? pressPicture() : act(shell.pad(button))),
  // A thumb drawn across the screen does nothing but while the title's picture is up.
  onDrag: () => pictureHasInput() && pressPicture(),
});

// The session's recording (`src/record.js`), posted to the dev server that served the page as it
// goes (`serve.mjs`). This is the shell's doing and the only place the recorder meets a clock or
// chance: the wall clock and the session's name are read here and handed in, and the recorder reads
// neither. The game's rules, the ghost and the proof never read the recording, and it never reads a
// setting: it is told what the game did, and nothing on the screen shows that it is there.
const born = Date.now();
const t0 = performance.now();
const DIGITS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const sessionId = `${new Date(born).toISOString().slice(0, 19).replace(/:/g, '-')}-${[...crypto.getRandomValues(new Uint8Array(4))].map((b) => DIGITS[b % DIGITS.length]).join('')}`;
// Milliseconds of the wall clock since the session began.
const wall = () => Math.round(performance.now() - t0);
const whole = (v) => Math.min(20000, Math.max(1, Math.round(v) || 1));
const facts = { input: input.last, view: [whole(innerWidth), whole(innerHeight)], liquid: dry ? 'dry' : onGL ? 'gl' : query.has('soft') ? 'soft' : 'gpu', quality };
// The adapter the liquid runs on, as the browser names it (WebGPU's vendor and architecture, WebGL2's renderer), for the frame times to
// be read against: a short string, and left out where the browser says nothing. Nothing in it names a person.
try {
  const info = liquid?.device?.adapterInfo;
  const said = info ? [info.vendor, info.architecture].filter(Boolean).join(' ') : liquid?.gl?.renderer;
  if (typeof said === 'string' && said.trim()) facts.adapter = said.trim().slice(0, 48);
} catch {
  // An adapter that will not say is left out.
}
const record = createRecording({ id: sessionId, began: born, facts });
record.begin(game, wall());
// How many posts the server kept, whether one is in flight, whether another was asked for while it
// was, and whether the session has stopped posting for good (the server had nowhere to keep it).
let sent = 0;
let sending = false;
let asked = false;
let off = false;
// The notes B has made this session: how many (`n`), how many the server holds (`kept`, the count the newest post it kept covered)
// and the shell's clock when that last grew (`since`), which is when the readouts say NOTED. A note is a mark in the recording and nothing
// more: where nothing keeps recordings (`off`) none is ever kept and nothing is shown.
const noted = { n: 0, kept: 0, since: null };
function note() {
  if (shell.state !== 'playing' || record.full) return;
  record.mark('note', wall());
  if (record.full) return;
  noted.n++;
  send();
}
// Posts the recording as it stands, with a plain fetch: one kept alive past the page may carry 64 KB
// at most, so what was played since the last post is lost if the tab is closed outright. Never two
// at once; one asked for while another is in flight is sent once when that one lands. Anything but
// `{ kept: true }` (a 204 from a server with no folder, a 404 from a host that is not this one's, a
// refusal) stops it for good; a server not reached changes nothing, and the next occasion tries again.
async function send() {
  if (off) return;
  if (sending) {
    asked = true;
    return;
  }
  sending = true;
  let landed = false;
  const covers = noted.n;
  try {
    facts.input = input.last;
    facts.quality = quality;
    const res = await fetch(new URL('recordings', location.href), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(record.finish()) });
    landed = true;
    const said = res.status === 200 ? await res.json().catch(() => null) : null;
    if (said?.kept === true) {
      sent++;
      if (covers > noted.kept) Object.assign(noted, { kept: covers, since: shell.clock });
    } else off = true;
  } catch {
    // Not reached, or not answered: nothing is lost that the next post will not carry.
  } finally {
    sending = false;
    if (asked && landed && !off) {
      asked = false;
      send();
    }
    asked = false;
  }
}
// The game's own steps that were live, for posting every thirty seconds of play and not by a timer.
let liveSteps = 0;
// Where a touch landed on the readouts, found before the input is told of it (this listens on the
// way down, the input on the way back up), in the readouts' own pixels. It is measured on the frame,
// which every layer fills, and never on the readouts' own canvas: with the post pass the layers are
// hidden and drawn onto one screen (src/post.js), and a hidden canvas has no box, so every touch was
// found on nothing and taken for a touch on the screen.
const frameBox = document.getElementById('frame');
addEventListener(
  'pointerdown',
  (e) => {
    const box = frameBox.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * layers.hud.width;
    const y = ((e.clientY - box.top) / box.height) * layers.hud.height;
    touched = targets.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)?.on ?? null;
    pressedOn = `${shell.state}${!!shell.settings}${!!shell.help}${!!shell.comic}`;
  },
  { capture: true },
);
// A hidden tab is paused, and stays paused when it comes back, for the player to go on. It is
// marked in the recording first, so that the pause that follows reads as the tab's doing. A tab
// that was paused already has no pause to post at, and is posted here.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || faults.stopped) return;
  const was = shell.state;
  record.mark('hidden', wall());
  act('pause');
  if (was === 'paused') send();
});
document.body.dataset.shell = shell.state;

// A phone. Its picture starts a tier lower than a desk's, and the governor raises it if the
// frames let it; `?quality=N` still holds. Held upright, the card in index.html asks for it to
// be turned, and a game being played is paused behind it, then goes on when it is turned back,
// as it was: only a pause the turn made is undone by turning back, and a touch on the card is
// not a touch on the game.
if (matchMedia('(pointer: coarse)').matches && pinned === null) quality = governor.quality = 1;
const upright = matchMedia('(pointer: coarse) and (orientation: portrait)');
let turnedAway = false;
const turned = () => {
  if (upright.matches && shell.state === 'playing') {
    act('pause');
    turnedAway = true;
  } else if (!upright.matches && turnedAway) {
    turnedAway = false;
    if (shell.state === 'paused') act('resume');
  }
};
upright.addEventListener('change', turned);
turned();
for (const type of ['pointerdown', 'pointerup']) document.getElementById('rotate').addEventListener(type, (e) => e.stopPropagation());

// The two counts a run is saved with, as so many of so many: none of none for a level without them.
const NONE = { got: 0, total: 0, at: null };
const tallies = () => ({ gems: game.tally.gems ?? NONE, blooms: game.tally.blooms ?? NONE });

// The whole game's figures for the last screen, from the bests as the title lists them and each level's facts. A level with no best is
// left out of its sums and of how many are cleared; what a save says of a level is held to what the level has (a save may say anything).
function lastOf() {
  const got = (i, name) => Math.min(bests[i][name] ?? 0, FACTS[i].totals[name]);
  const done = LEVELS.map((_, i) => bests[i].time !== null && bests[i].time !== undefined);
  const sum = (f) => LEVELS.reduce((n, _, i) => n + f(i), 0);
  return {
    sum: { time: sum((i) => (done[i] ? bests[i].time : 0)), cleared: done.filter(Boolean).length, of: LEVELS.length },
    gems: { got: sum((i) => got(i, 'gems')), of: sum((i) => FACTS[i].totals.gems) },
    blooms: { got: sum((i) => got(i, 'blooms')), of: sum((i) => FACTS[i].totals.blooms) },
    golden: { got: sum((i) => (FACTS[i].golden && bests[i].gold === true ? 1 : 0)), of: sum((i) => (FACTS[i].golden ? 1 : 0)) },
    medals: { got: sum((i) => (medalFor(bests[i].time, FACTS[i].medals) === 'gold' ? 1 : 0)), of: LEVELS.length },
  };
}

function clearRun() {
  hintWon = snapHints();
  wipeHints('clear');
  record.end('win', wall());
  send();
  const prev = { ...save.best };
  const time = game.wonAt;
  const { gems, blooms } = tallies();
  // A level that is scored is judged by its score at the exit: its medal by score and its best by the higher.
  const score = scoreNow();
  run = {
    time,
    score,
    best: isBetter(prev, { time, score }),
    gems: gems.got,
    blooms: blooms.got,
    // The golden gem is whichever part is marked so, taken.
    gold: game.parts.some((m) => m.gold && m.taken),
    totals: { gems: gems.total, blooms: blooms.total },
    splits: [...splits.times],
    prev,
    quicker: prev.time === null || time < prev.time,
    medal: score === null ? medalFor(time, level.medals) : medalForScore(score, level.score.medals),
    next: score === null ? nextMedal(time, level.medals) : null,
  };
  const written = saveRun(level.id, save, { time, score, gems: run.gems, blooms: run.blooms, splits: run.splits, ghost: recorder.finish(), gold: run.gold }, store(), sizeOfLevel);
  // A save that no store would take is held for this visit all the same, and the cleared screens say it was not kept.
  const { unkept, ...kept } = written;
  save = kept;
  if (unkept === true) run.unkept = true;
  run.ghost = !!save.ghost;
  // The four marks this run made, and those it added to the level's record; and the level after
  // it, if this run is what opened it.
  const facts = FACTS[slot()];
  run.marks = marksOf(run, facts.totals, facts.medals, facts.golden);
  run.added = marksAdded(marksOf(prev, facts.totals, facts.medals, facts.golden), marksOf(save.best, facts.totals, facts.medals, facts.golden));
  const wasOpen = shell.isOpen(shell.chosen + 1);
  bests[slot()] = save.best;
  // A level that has an ending says how the game went as a whole, from every level's best: the last screen's figures.
  run.last = level.curtain ? lastOf() : null;
  putOpen();
  warmAfter();
  run.opened = shell.onward && !wasOpen && shell.isOpen(shell.chosen + 1) ? shownList()[shell.chosen + 1].name : null;
  // The ending: the view climbs by itself to where the level says, with the list of the results going up, and then the last screen. With motion
  // still it is cut, the view at the end at once; with `?curtain=0` there is none.
  ending = null;
  if (level.curtain && curtainAsked) {
    const cur = createCurtain({
      from: { x: camera.x, y: camera.y },
      to: { x: level.curtain.x * TILE + TILE / 2 - VIEW_W / 2, y: level.curtain.y * TILE + TILE / 2 - VIEW_H / 2 },
      size: level.size,
      view: { w: VIEW_W, h: VIEW_H },
      lines: LEVELS.length,
    });
    if (motion > 0) {
      ending = { cur, t: 0, at: { x: camera.x, y: camera.y } };
      blend = null;
      shell.curtain();
    } else {
      ending = { cur, t: cur.of, at: cur.end };
      // The cut is made now: the win is noticed after the step has set the view, so without this the last screen is drawn for one frame over the
      // foot of the level, which is a flash for the one player who asked for none. No time passes for the camera in it.
      camera.follow(game, 0, ending.at);
      shell.clear();
    }
  } else shell.clear();
  document.body.dataset.shell = shell.state;
}

const rects = new Float32Array(PROBES * 4);
// Everything but the game's own rules: the liquid, the effects, the sound and the camera. The
// title runs this alone, so the level is alive behind it while its clock stands at nought.
function world() {
  liquid.step({ player: game.player, rects: probeRects(game, rects), mask: game.maskDirty ? game.mask : null });
  game.maskDirty = false;
  fx.update(game, liquid.sensors, T.step);
  // With the ending in hand the view is where the climb is, and what is heard is heard from the middle of it.
  sound.update(game, liquid.sensors, T.step, ending ? { x: ending.at.x + VIEW_W / 2, y: ending.at.y + VIEW_H / 2 } : null);
  camera.follow(game, T.step, ending ? ending.at : null);
}

// One step of the game. A live step is the run itself: it is split, recorded and buzzed for.
// The game is handed the last window of the liquid to land, and what it asked of the liquid in
// the step (a window, an inlet changed) is handed on before the liquid's own step, so that it
// is sent with it. With no table of inlets (`?noreturn`) a changed inlet is not handed on.
function advance(controls, live) {
  step(game, controls, liquid.sensors, liquid.seen, T.step, liquid.window);
  relay(game, liquid, returns !== undefined);
  let won = false;
  for (const e of game.events) {
    fx.event(e, game);
    sound.event(e, game);
    camera.event(e, game);
    log.push(e);
    if (!live) continue;
    const i = splits.note(e, game.time);
    if (i >= 0) lastSplit = { i, at: game.time, time: game.time, delta: splitDelta(splits.times, against, i) };
    buzz(e);
    if (e.type === 'win') won = true;
  }
  if (log.length > 400) log.splice(0, log.length - 400);
  if (live) recorder.sample(game);
  if (live) {
    record.sample(game, controls);
    tickHints();
    if (++liveSteps % 1800 === 0) send();
  }
  if (live) found = noteFound(found, game.kit, level.assumes, store(), sizeOfLevel);
  world();
  if (won) clearRun();
}

// For the tools alone (`sluice.steer`, tools/plays/pilot.js): called with the game once every step of
// it, just before the step, and what it gives is held for that step as `hold` holds it. Unset, nothing
// is called. Once the exit is reached it is still called, and what it gives is not held.
let steer = null;
function tick() {
  shell.tick(T.step);
  // Held upright, a page of the story is held under the card as the curtain is: its clock stands.
  if (shell.comic && !upright.matches) stepStory();
  if (shell.state === 'paused') return;
  // Held upright, the curtain is held under the card: nothing moves, and its clock stands.
  if (shell.state === 'curtain' && upright.matches) return;
  shown += T.step;
  if (shell.state === 'playing') advance(steer ? Object.assign(input.state, steer(game)) : input.state, true);
  else if (shell.state === 'cleared') advance((steer?.(game), LET_GO), false);
  else if (shell.state === 'curtain') {
    // The game goes on behind it as it does behind the cleared screen; the climb is counted in its steps.
    ending.t = Math.min(ending.t + T.step, ending.cur.of);
    ending.at = ending.cur.done(ending.t) ? ending.cur.end : ending.cur.at(ending.t);
    advance((steer?.(game), LET_GO), false);
    if (shell.state === 'curtain' && ending.cur.done(ending.t)) {
      shell.clear();
      document.body.dataset.shell = shell.state;
    }
  } else world();
}

// The title's view: it starts where the player stands and drifts slowly out across the level
// and back, read from the shell's clock, in whole pixels like every other view.
const VIEW_W = layers.front.width;
const VIEW_H = layers.front.height;
// With motion still, the drift stands and the view stays where the player stands.
function titleView() {
  const home = camera.view();
  const maxX = Math.max(0, level.size.pxW - VIEW_W);
  const maxY = Math.max(0, level.size.pxH - VIEW_H);
  const k = motion > 0 ? 0.5 - 0.5 * Math.cos((shell.clock * Math.PI * 2) / 90) : 0;
  return { x: Math.round(home.x + (maxX * 0.62 - home.x) * k), y: Math.round(home.y + (maxY * 0.35 - home.y) * k) };
}
function view() {
  if (shell.state === 'title') return titleView();
  const cam = camera.view();
  if (!blend) return cam;
  const k = Math.min(1, (shell.clock - blend.at) / BLEND);
  if (k >= 1) {
    blend = null;
    return cam;
  }
  const e = k * k * (3 - 2 * k);
  return { x: Math.round(blend.view.x + (cam.x - blend.view.x) * e), y: Math.round(blend.view.y + (cam.y - blend.view.y) * e) };
}

// What the readouts are told about the session, made fresh each frame.
function ui() {
  // The medal still in reach is a clock's: a level scored by what it holds has none to race.
  const reach = level.score ? null : medalFor(Math.max(game.won ? game.wonAt : game.time, T.step), level.medals);
  const { gems, blooms } = tallies();
  return {
    state: shell.state,
    clock: shell.clock,
    since: shell.since,
    ready: shell.ready,
    touch: input.touch,
    muted,
    full: canFull,
    best: save.best,
    medal: medalFor(save.best.time, level.medals),
    medals: level.medals ?? [],
    totals: { gems: gems.total, blooms: blooms.total },
    levels: shownList().map((l) => l.name),
    // Every level of the section shown as the title shows it: its name, its best clock and medal (or, for a level that is scored, its best score
    // and the medal of it), and whether it is open; the first of them on the page shown; and when a start was last refused.
    list: shownList().map((l, i) => {
      const k = slot(i);
      const scored = FACTS[k].score !== null;
      return {
        name: l.name,
        time: bests[k].time,
        medal: scored ? medalForScore(bests[k].score, FACTS[k].score.medals) : medalFor(bests[k].time, FACTS[k].medals),
        open: shell.isOpen(i),
        ...(scored ? { score: bests[k].score } : {}),
      };
    }),
    // Which section of levels is shown, whether there is another to go to, and whether the key highlight is on the button that goes there.
    section: shell.section,
    hasBonus: shell.hasBonus,
    sectionFocus: shell.focus === 'section',
    // The score now, for the readouts, of a level that has one.
    score: scoreNow(),
    top: shell.top,
    shutAt,
    chosen: shell.chosen,
    onward: shell.onward ? shownList()[shell.chosen + 1].name : null,
    // Whether the next level is open, for the cleared screen's NEXT to be shown shut or not.
    nextOpen: shell.nextOpen,
    reach,
    split: lastSplit,
    splits: splits.times,
    against,
    run,
    curtain: shell.state === 'curtain' && ending ? { t: ending.t, of: ending.cur.of, scroll: ending.cur.scroll(ending.t) } : undefined,
    found,
    hint: hintUi(),
    // Whether a page of the story has been seen, for the title's STORY plate.
    story: shell.gallery.length > 0,
    noted: noted.since === null ? null : { n: noted.kept, since: noted.since },
    // How much of the screen's motion is shown: with none, the readouts blink nothing.
    motion,
    // The settings screen, when it is open: the line chosen, the settings, the tier the post pass is at.
    settings: shell.settings && { ...shell.settings, values: settings, quality },
    // The help screen, when it is open: the page and where it was opened from; and what the walls are handed of the controls, so that its lessons and its
    // words are those of the way the player is playing.
    help: shell.help && { ...shell.help },
    controls: controlsShown(input.last, settings.keys),
  };
}

// The page of the story, drawn on its own canvas over the frame (backed at the frame's size in device pixels, 1920 by 1080 at the most, since no other canvas
// can show a painting sharper than the readouts' 480 by 270) with the SKIP plate on a 480 by 270 layer copied over it unsmoothed, so that its target is in
// the readouts' pixels as every other is. While it is up the touch targets are its own. A throw anywhere in it leaves the page and goes on (`leaveComic`).
const comicCanvas = document.getElementById('comic');
const comicCtx = comicCanvas.getContext('2d');
const skipLayer = document.createElement('canvas');
skipLayer.width = 480;
skipLayer.height = 270;
const comicTargets = [];
function drawStory() {
  const c = shell.comic;
  if (!c) {
    if (!comicCanvas.hidden) comicCanvas.hidden = true;
    comicTargets.length = 0;
    return;
  }
  try {
    const page = pageOf(c.id);
    const painting = paintings.get(c.id);
    if (!page || (painting?.state !== 'ready' && painting?.state !== 'loading')) throw new Error(`the page "${c.id}" has no painting to draw`);
    const box = frameBox.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const k = Math.min(1, 1920 / (box.width * dpr), 1080 / (box.height * dpr));
    const w = Math.max(2, Math.round(box.width * dpr * k));
    const h = Math.max(2, Math.round(box.height * dpr * k));
    if (comicCanvas.width !== w || comicCanvas.height !== h) {
      comicCanvas.width = w;
      comicCanvas.height = h;
    }
    drawComic(comicCtx, painting.image, page, c.t, motion, { w, h });
    drawSkip();
    // `drawComic` leaves the camera's transform on the context: the plate is in screen pixels.
    comicCtx.setTransform(1, 0, 0, 1, 0, 0);
    comicCtx.imageSmoothingEnabled = false;
    comicCtx.drawImage(skipLayer, 0, 0, w, h);
    comicCtx.imageSmoothingEnabled = true;
    comicCanvas.hidden = false;
    targets = comicTargets.map((t) => ({ ...t }));
  } catch (error) {
    const painting = paintings.get(c.id);
    if (painting) painting.state = 'failed';
    comicCanvas.hidden = true;
    comicTargets.length = 0;
    hintFault(error);
    leaveComic(false);
    document.body.dataset.shell = shell.state;
  }
}
// The plates over the page, in the readouts' pixels: SKIP at the bottom right, a thumb's size on a phone with the key that does it on a desk, and in the gallery
// BACK there and the arrows at the bottom left (`src/comic-screen.js`).
function drawSkip() {
  const ctx = skipLayer.getContext('2d');
  ctx.clearRect(0, 0, 480, 270);
  const list = shell.comic?.list;
  comicTargets.length = 0;
  drawComicPlates(ctx, input.touch, list ? { index: shell.comic.index, of: list.length } : null, comicTargets);
}

// What the post pass was last passed of the shake and the flashes (see `frame`).
const passed = { shake: 0, flash: 1, wet: 0, motion: 1, yellow: 0, green: 0 };
// What the post pass was last handed of the daylight: the level's sky boxes and the share of the view in day.
const daylight = { boxes: [], share: 0 };

// The game stops, and says so. Called by a graphics device that was lost (whatever its reason) and by a throw anywhere in a frame; the first
// fault is the one told, and a second changes nothing. The message is the page's own element and not a drawn screen, since a frame that threw
// cannot draw; the device is not made again in place, and RELOAD (the button, Enter or Space: index.html's script, which a page that never
// started needs too) begins the page afresh, the save as it was and the run lost. Each part of it is tried alone, so that no failure in
// one keeps the message from the player.
let leaving = false;
addEventListener('pagehide', () => (leaving = true));
addEventListener('pageshow', () => (leaving = false));
function halt(by, error) {
  if (leaving || !faults.stop(by, error)) return;
  const at = faults.stopped;
  try {
    dropPicture();
    document.body.dataset.fault = at.by;
    const msg = document.getElementById('msg');
    const words = document.createElement('p');
    words.textContent = wordsOf(at);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'RELOAD';
    msg.replaceChildren(words, button);
    msg.hidden = false;
    button.focus({ preventScroll: true });
  } catch (err) {
    console.error('the fault could not be shown:', err);
  }
  try {
    sound.setMuted(true);
  } catch {
    // The sound is the least of it.
  }
  try {
    record.mark('fault', wall());
    record.end('fault', wall());
    send();
  } catch {
    // What could not be recorded is not.
  }
  console.error(`the game stopped (${at.by}): ${at.message}`);
}
// A device lost for any reason stops the game, a destroyed one included.
liquid.lost?.then?.((info) => halt('lost', `${info?.reason ?? 'lost'}${info?.message ? `: ${info.message}` : ''}`));
// Every other error is counted and marked in the recording (the first twenty of a session), and stops nothing: a handler that threw leaves the game as it was.
const counted = (error) => {
  try {
    if (faults.note(error)) record.mark('error', wall());
  } catch {
    // Counting is not allowed to throw in its turn.
  }
};
countHere = counted;
for (const error of lateErrors.splice(0)) counted(error);
addEventListener('error', (e) => counted(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => counted(e.reason));

let last = performance.now();
let owed = 0;
let pictureReady = false;
// `?speed=N`, for the tools: N steps are owed for each one, and as many as 3N run in a frame.
const speed = Math.max(1, Math.floor(Number(query.get('speed'))) || 1);
function drawFrame(now) {
  input.poll();
  const ms = now - last;
  last = now;
  // The governor is the one thing that reads the wall clock, and it only ever sets the quality.
  if (held() === null && !document.hidden) quality = governor.feed(ms);
  owed += speed * Math.min(0.1, ms / 1000);
  // A slow frame is caught up three steps at most; beyond that the game slows rather than spirals.
  const stepping = performance.now();
  let n = 0;
  while (owed >= T.step && n < 3 * speed) {
    tick();
    owed -= T.step;
    n++;
  }
  if (n === 3 * speed) owed = 0;
  // Counted, so that whoever reads the stats can tell a new frame from a quiet one whose times happen to match.
  stats.frames++;
  stats.frameMs = ms;
  stats.stepMs = performance.now() - stepping;
  stats.steps = n;
  stats.quality = quality;
  stats.gpu = post ? post.gpu() : { none: dry ? 'no GPU in dry mode' : 'no post pass' };
  // A frame of play is counted in the recording (its time, its steps, its tier): not on the title, a pause or the curtain, and not in a hidden tab.
  if (shell.state === 'playing' && !document.hidden) record.frame(ms, n, quality);

  // The down burn and the placing control have their buttons only while the game wants them.
  input.show('down', game.wants.down);
  input.show('place', game.wants.place);
  // The picture is handed its clock with the view, so that what flickers in it runs on the title.
  // And what the wall picture of the controls is to show: the keys as they are bound, a pad's
  // buttons when a pad was the last thing used, or the on-screen buttons on a phone.
  const cam = { ...view(), clock: shown, controls: controlsShown(input.last, settings.keys), motion };
  drawBack(backCtx, art, game, cam);
  fx.drawBack(backCtx, cam);
  drawFront(frontCtx, art, game, cam);
  ghostDrawn = (shell.state === 'playing' || shell.state === 'paused') && drawGhost(frontCtx, ghost, game.time, cam, game.player);
  fx.drawFront(frontCtx, cam);
  Object.assign(hintPage.out, { plate: false, card: false, marker: null, at: null, plateBox: null, cardBox: null, view: null });
  targets = drawHud(hudCtx, game, ui()) ?? [];
  drawStory();
  // What the post pass is passed of the shake and the flashes is as much as motion allows; it is
  // worked out with no post pass too, for a tool to read (`sluice.passed`).
  passed.shake = camera.shake * motion;
  passed.flash = motion;
  // A player floating with their head out is mostly wet, and the lens should not be: it goes
  // under only over the last quarter, as the head does. Under, the picture is tinted whatever the
  // motion, and wobbles and splits its colour as much as motion allows.
  passed.wet = ending ? 0 : Math.max(0, (game.player.wet - 0.75) * 4);
  // Which liquid they are under: the shares of what their body's sensor counts that are yellow and that are green, kept as they last were
  // while it counts next to nothing, so that the tint does not slip back to water as the player surfaces. A liquid with only water in it
  // reads nought of each.
  const around = liquid.sensors[PROBE.PLAYER * 4];
  if (ending) passed.yellow = passed.green = 0;
  else if (around > 4 && liquid.sensors.length >= TINT + PROBES * 2) {
    passed.yellow = Math.min(1, liquid.sensors[TINT + PROBE.PLAYER * 2] / around);
    passed.green = Math.min(1, liquid.sensors[TINT + PROBE.PLAYER * 2 + 1] / around);
  }
  passed.motion = motion;
  if (post) {
    const lightCount = collectLights(game, litFx, lights);
    // Where the level is open to the sky, and how much of the view is in daylight: read each
    // frame, as the level can change and a box's light is a live number.
    daylight.boxes = skyOf(level);
    daylight.share = daylightIn(level, cam.x, cam.y, 480, 270);
    post.draw({ cam, time: shown, lights, lightCount, shake: passed.shake, wet: passed.wet, motion: passed.motion, quality, sky: daylight.boxes, day: daylight.share, liquidShare: passed });
  } else {
    liquid.draw(cam.x, cam.y, shown);
  }
  // The game is ready once it has drawn a frame; the picture then fades by the frame's own clock.
  if (pic.state !== 'gone') {
    if (!pictureReady) {
      pictureReady = true;
      loading.ready(now / 1000);
    }
    pic = loading.at(now / 1000, motion);
    if (pic.state === 'gone') picture.remove();
    else picture.style.opacity = String(pic.opacity);
  }
  // The test API is published here, after the first frame is drawn and the picture told, and not
  // at the foot of the module: the sign every tool waits for then means "a frame has been drawn",
  // so that a key or a tap a tool sends at once is not taken by the title's picture as a press.
  window.sluice ??= testApi;
  // A page that said it could not start (index.html's script, on an error before the first frame) and has drawn one after all started: the words go.
  if (document.body.dataset.fault === 'start') {
    document.getElementById('msg').hidden = true;
    delete document.body.dataset.fault;
  }
}
// A frame that throws is the end of the game, told; one that does not asks for the next. After a fault no frame is asked for.
function frame(now) {
  if (faults.stopped) return;
  try {
    drawFrame(now);
  } catch (err) {
    halt('error', err);
    return;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The inlets as the liquid has them now, for `kept` in the test API: the table it was last laid with,
// and every change the game has relayed since.
let inlets = [...(returns ?? [])];
const [lay, inlet] = [liquid.reset, liquid.source];
liquid.reset = (p, s = [], size) => ((inlets = [...s]), lay(p, s, size));
liquid.source = (i, e) => ((inlets[i] = e), inlet(i, e));

// The page's side of the service worker (`src/offline.js`): handed what the browser has and a question about the shell, begun
// here and never waited for, so the first frame and the loading picture are not held by it. It decides nothing about the game.
const offline = createOffline({ container: navigator.serviceWorker, address: location.href, reload: () => location.reload(), storage: navigator.storage, onTitle: () => shell.state === 'title' });

// The test API, and the same thing for poking at the game from the console: read the state,
// move the player, hold a control ({ left, right, jet, down, place }), see what has happened, and
// drive the shell.
const testApi = {
  // What the liquid runs on: 'webgpu', 'webgl2', or 'none' in `?dry`.
  backend,
  get game() {
    return game;
  },
  get sensors() {
    return liquid.sensors;
  },
  get particles() {
    return liquid.count;
  },
  // The last window of the liquid's density to land, as the game is handed it each step, or null.
  get window() {
    return liquid.window;
  },
  get best() {
    return save.best;
  },
  // The level being played, `{ id, name }`, and the ids of every level there is, in order.
  get level() {
    return { id: level.id, name: level.name };
  },
  get levels() {
    return LEVELS.map((l) => l.id);
  },
  get posted() {
    return !!post;
  },
  // The title's picture as the last frame left it: its state ('waiting', 'up', 'going' or 'gone'),
  // its opacity, and the hold and the fade it runs on, in seconds.
  get loading() {
    return { state: pic.state, opacity: pic.opacity, hold: holdFrom(new URLSearchParams(location.search)), fade: LOAD.fade };
  },
  log,
  tuning: T,
  camera,
  fx,
  sound,
  restart,
  // The room's hint (plans/hints.md), as plain data for tools; null where the level has none. `hintAsk()` asks for it as the player's key will, and says whether it was on offer.
  get hint() {
    if (!hints) return null;
    const h = hints.state;
    const st = h.step;
    return {
      room: h.room,
      step: st ? { id: st.id, kind: st.kind, how: st.how, box: { ...st.box }, entry: st.entry?.entry?.say ?? null, index: st.index } : null,
      seconds: h.seconds,
      offered: h.offered,
      asked: h.asked,
      done: h.done.map((i) => hints.steps[i].id),
      passed: h.passed.map((i) => hints.steps[i].id),
      steps: hints.steps.map((x) => ({ room: x.room, id: x.id, kind: x.kind, how: x.how })),
      rooms: [...hints.rooms],
      // What the readouts drew in the last frame: the plate, the card and the marker ('over' the place or at the 'edge' of the view), and where the marker stood on the 480 by 270 canvas.
      shown: { plate: hintPage.out.plate, card: hintPage.out.card, marker: hintPage.out.marker },
      at: hintPage.out.at ? { ...hintPage.out.at } : null,
      age: hintPage.age,
      // The boxes of the plate and the card as last drawn, and the corner of the view the marker was placed against, for tools to read pixels by.
      boxes: { plate: hintPage.out.plateBox, card: hintPage.out.cardBox },
      view: hintPage.out.view,
    };
  },
  hintAsk: () => askHint(),
  get hintEver() {
    return { at: [...hintEver], order: hintOrder.map((o) => [...o]), steps: hints ? hints.steps.map((x) => ({ room: x.room, id: x.id, how: x.how, at: x.at ?? null })) : [] };
  },
  get hintWon() {
    return hintWon;
  },
  // The ending's climb while the view is in its hand, from the win until the run begins again: `{ t, of, x, y }`, the seconds it has gone, how many it
  // takes and the corner of the view; null when there is none. And `skip()`, which cuts it as the button does.
  get curtain() {
    return ending ? { t: ending.t, of: ending.cur.of, x: ending.at.x, y: ending.at.y } : null;
  },
  skip() {
    act('skip');
  },
  // The story's page: `{ open, id, t, of, whole, seen, pages, ready, failed, auto, targets }`: whether a page is up over the frame, which, its clock and its
  // length in seconds, whether it is whole, the pages seen, every page there is, the paintings decoded and those that failed, whether a page plays by itself
  // (`?story=0` says false) and the targets it last drew, in the readouts' pixels. And `tell(id)`, for tools alone, which loads a page's painting and tells it
  // over the title or the cleared screen with nothing to do after it; it says whether it was told.
  get story() {
    const c = shell.comic;
    const named = (state) => [...paintings].filter(([, p]) => p.state === state).map(([id]) => id);
    return {
      open: !!c,
      id: c?.id ?? null,
      then: c?.then ?? null,
      t: c?.t ?? null,
      of: c ? (pageOf(c.id)?.length ?? null) : null,
      whole: c?.whole ?? null,
      seen: [...seen],
      gallery: [...shell.gallery],
      list: c?.list ? [...c.list] : null,
      index: c?.list ? c.index : null,
      pages: STORY.map((p) => p.id),
      ready: named('ready'),
      failed: named('failed'),
      auto: storyAuto,
      targets: comicTargets.map((t) => ({ ...t })),
    };
  },
  async tell(id) {
    const page = pageOf(id);
    if (!page || faults.stopped) return false;
    const painting = loadPainting(page);
    await painting.done;
    const told = painting.state === 'ready' && shell.tell(id, null, { motion });
    quieten();
    return told;
  },
  // What has gone wrong, if anything (`src/fault.js`): `{ stopped, errors, count }`, `stopped` null or `{ by: 'lost' | 'error', message }` once the game has stopped
  // and said so, `errors` the messages of the last twenty errors that stopped nothing, `count` how many there have been. And, for tools alone, `lose()`, which destroys
  // the graphics device as a real loss would (false where there is none: `?dry`), and which the game answers as it answers any loss.
  get fault() {
    return { stopped: faults.stopped, errors: faults.errors, count: faults.count };
  },
  lose() {
    if (typeof liquid.lose !== 'function') return false;
    return liquid.lose() !== false;
  },
  // The notes made this session and how many of them the server holds: `{ n, kept }`.
  get noted() {
    return { n: noted.n, kept: noted.kept };
  },
  // What the session has recorded so far (`src/record.js`), as it would be posted, how many posts the
  // dev server kept, whether one is in flight, and whether posting has stopped for good.
  get record() {
    return { recording: record.finish(), sent, sending, off };
  },
  // The service worker as it stands now: `{ state, version, kept }` (`src/offline.js`).
  get offline() {
    return { state: offline.state, version: offline.version, kept: offline.kept };
  },
  teleport(x, y) {
    Object.assign(game.player, { x, y, vx: 0, vy: 0 });
    camera.reset();
  },
  hold(controls) {
    Object.assign(input.state, controls);
  },
  // The controls as they are held now, by the keys, the buttons or `hold`: a copy, to be read.
  get held() {
    return { ...input.state };
  },
  // `(game) => controls | undefined`, called once every step of the game, just before it (see `tick`).
  get steer() {
    return steer;
  },
  set steer(fn) {
    steer = typeof fn === 'function' ? fn : null;
  },
  // The shell: its state ('title', 'playing', 'paused' or 'cleared') and its clock, and the
  // ways out of each, as a key or a tap would take them.
  shell: {
    get state() {
      return shell.state;
    },
    get clock() {
      return shell.clock;
    },
    get since() {
      return shell.since;
    },
  },
  start: () => act('start'),
  // Plays another level of the registry as choosing it on the title does, with no reload and in whatever state the
  // shell is in; for tools/tall/liquid.mjs, which holds that a level of another size is played and that the one before it
  // is played again after it.
  use(id) {
    const main = LEVELS.findIndex((l) => l.id === id);
    const bonus = BONUS.findIndex((l) => l.id === id);
    if (main < 0 && bonus < 0) throw new Error(`there is no level "${id}"`);
    shell.show(main >= 0 ? 'main' : 'bonus');
    shell.choose(main >= 0 ? main : bonus);
    switchLevel(id);
  },
  // The section of levels the title shows ('main' or 'bonus'), and the score now of the level being played: the share its measuring part holds, 0 to 1,
  // or null for a level that has none.
  get section() {
    return shell.section;
  },
  get score() {
    return scoreNow();
  },
  pause: () => act('pause'),
  resume: () => act('resume'),
  again: () => act('again'),
  // Back to the title from the pause or the cleared screen, as the MENU button does.
  menu: () => act('menu'),
  // The ghost being raced, or null, with `at(time)` giving where it is; whether it was drawn
  // last frame; the saved record; the run as it was at the exit, and its splits so far.
  get ghost() {
    return ghost;
  },
  get ghostDrawn() {
    return ghostDrawn;
  },
  get save() {
    return save;
  },
  // Every gift ever found, by name, as the record keeps it.
  get found() {
    return found;
  },
  get run() {
    return run;
  },
  get splits() {
    return splits.times;
  },
  // The quality the post pass was last given, and the governor that picks it (`feed(ms)` to
  // hand it frames, `pinned` when the address fixed it).
  get quality() {
    return quality;
  },
  governor,
  // The player's settings as they stand, and the settings screen, if it is open: `{ motion, picture,
  // sound, open, line, from, motionShown }`. And what the post pass was last passed of the shake and
  // the flashes, how far under, and the motion the wobble and colour split under water are given (`{ shake, flash, wet, motion }`, worked out with no post pass too).
  get settings() {
    return { ...settings, open: !!shell.settings, line: shell.settings?.line ?? null, from: shell.settings?.from ?? null, controls: shell.settings?.controls ?? null, shown: shell.settings?.keys ?? null, motionShown: camera.motion };
  },
  // The help screen: whether it is open, the page it is at, how many pages there are and where it was opened from (null when it is not).
  get help() {
    return { open: !!shell.help, page: shell.help?.page ?? null, pages: PAGES, from: shell.help?.from ?? null };
  },
  get passed() {
    return { ...passed };
  },
  // The daylight the post pass was last handed: the level's sky boxes in level pixels, and the
  // share of the view in day, from 0 to 1 (`src/places.js`).
  get daylight() {
    return { boxes: daylight.boxes.map((b) => ({ ...b })), share: daylight.share };
  },
  // The title's list as it stands: the chosen level's place, the first listed, which levels are
  // open and which cleared, and what the readouts last drew to be touched, each `{ on, x, y, w,
  // h }` in the readouts' pixels.
  get title() {
    return {
      section: shell.section,
      focus: shell.focus,
      chosen: shell.chosen,
      top: shell.top,
      open: shownList().map((l, i) => shell.isOpen(i)),
      cleared: progress(bests.slice(slot(0), slot(0) + shownList().length)).map((p) => p.cleared),
      targets,
    };
  },
  // For tools/wander.mjs, which asks from where a wander has got to whether the player could be
  // stuck, and so needs the game and the water carried out of the page into Node. Both are for the
  // tools alone: the game never calls them, and nothing is read back from the GPU unless one is.
  //
  // The whole game as `snapshot` in src/game.js copies it (and, asked for, the level it is a game
  // of), as JSON text. JSON alone would lose what a snapshot holds that is not plain: a typed
  // array (a field of ice), a Set or a Map, a number that is not finite (a pit's bed), and a key
  // whose value is undefined. Each is written as an object with a `$` naming what it was, which
  // tools/wander/plain.js reads back. The game module is asked for again here, rather than named
  // at the top of this file, and is the same module the page runs.
  async snapshot(withLevel = false) {
    const { snapshot } = await import('./game.js');
    const bytes = (v) => {
      const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      let s = '';
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const plain = (k, v) => {
      if (ArrayBuffer.isView(v)) return { $: v.constructor.name, b64: bytes(v) };
      if (v instanceof Set) return { $: 'Set', v: [...v] };
      if (v instanceof Map) return { $: 'Map', v: [...v] };
      if (v === undefined) return { $: 'undefined' };
      if (typeof v === 'number' && !Number.isFinite(v)) return { $: 'number', v: String(v) };
      return v;
    };
    return JSON.stringify(withLevel ? { snapshot: snapshot(game), level: game.level } : { snapshot: snapshot(game) }, plain);
  },
  // Where the water is, over the whole level: every particle that is alive, counted into the
  // liquid's 2px cells, as `{ w, h, time, particles, cells }`, `cells` a byte a cell, row by row, in
  // base64. Counting particles is cheaper than reading back the blurred density: the particles are
  // 24 bytes each (about 450 KB for level one's 19,000), the grid 16 bytes a cell (about 2.9 MB), and
  // a count of particles in a box is what a sensor reads. It is `readParticles`, which copies the
  // particles off the GPU, so it costs a read-back each time it is asked; with no liquid, no water.
  async water() {
    const { CELL } = await import('./level.js');
    const { gw, gh } = game.size;
    const f = liquid.readParticles ? await liquid.readParticles() : new Float32Array(0);
    const cells = new Uint8Array(gw * gh);
    let particles = 0;
    for (let i = 0; i < f.length; i += 6) {
      if (!(f[i + 5] >= 0.5)) continue;
      const cx = Math.floor(f[i] / CELL);
      const cy = Math.floor(f[i + 1] / CELL);
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) continue;
      const k = cy * gw + cx;
      if (cells[k] < 255) cells[k]++;
      particles++;
    }
    let s = '';
    for (let i = 0; i < cells.length; i += 0x8000) s += String.fromCharCode.apply(null, cells.subarray(i, i + 0x8000));
    return { w: gw, h: gh, time: game.time, particles, cells: btoa(s) };
  },
  // For tools/kept/keep.js alone, which keeps a play at the start of each beat and begins it again
  // there (`node tools/play.mjs --keep`, `--from`): `take()` gives what the page holds of the run
  // beside the game's snapshot (every particle as the liquid has it, the inlets as they are now, the
  // last readings and their boxes, the splits); `put(kept)` begins the run there, as a restart does
  // and then with the game restored, the liquid laid from the particles and given back its readings,
  // the splits and the log as they were. The game never calls either.
  kept: {
    async take() {
      return { particles: liquid.readParticles ? await liquid.readParticles() : new Float32Array(0), sources: inlets.slice(), sensors: liquid.sensors.slice(), seen: liquid.seen.slice(), splits: [...splits.times] };
    },
    async put(k) {
      const { restore } = await import('./game.js');
      restart();
      restore(game, k.snapshot);
      liquid.reset(k.particles, k.sources, level.size);
      liquid.sensors.set(k.sensors);
      liquid.seen.set(k.seen);
      splits.times.splice(0, splits.times.length, ...k.splits);
      log.splice(0, log.length, ...k.log);
      camera.reset();
    },
  },
};
