// Holds the settings and the still screen: the record, the motion the camera and the post pass
// are given, the settings screen and the way to it, the readouts' blinks, and the keys: given to a
// control, swapped, refused, two to a control, put back, read back damaged, and answered in play. The plain logic is
// driven in Node with made-up stores and a made-up player; the rest in a real page in mode `dry`,
// which needs no GPU, so the post pass is not there and what it would have been passed is read
// from `sluice.passed`, which is worked out without it.
//
//   node tools/settings.mjs               the checks, about a minute
//
// In dry mode there is no water, so the splash is said to the camera by hand (`sluice.camera.event`);
// the hard landing and the win are the game's own.
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { open } from './browser.mjs';
import { mkdirSync } from 'node:fs';

// `--shots <folder>` keeps pictures of the list of controls.
const shotsAt = process.argv.indexOf('--shots');
const shots = shotsAt < 0 ? null : process.argv[shotsAt + 1];
if (shots) mkdirSync(shots, { recursive: true });
import { T } from '../src/tuning.js';
import { createCamera, CAM } from '../src/camera.js';
import { createFx } from '../src/fx.js';
import WALL from '../src/pictures/falsewall.js';
import { createGame } from '../src/game.js';
import { buildLevel, sizeOf } from '../src/level.js';
import { createShell } from '../src/shell.js';
import { drawHint } from '../src/hint-screen.js';
import { HUD } from '../src/hud.js';
import { HINT } from '../src/hints.js';
import { C } from '../src/palette.js';
import { entryFor, CHAPTERS } from '../src/pictures/guide.js';
import { SETTINGS, CHOICES, CONTROLS, KEYS, KEPT, start, loadSettings, saveSettings, putBack, nextChoice, withChoice, withKey, cleanKeys, motionOf, pictureOf, cleanSettings } from '../src/settings.js';
import { LINES, refusal, linesOf, screenKey, screenTouch, openScreen, CONTROL_NAMES, SCREEN, SCREEN_TOUCH } from '../src/settings-screen.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A store like localStorage, kept in a Map, that can be made to throw.
const fakeStore = (entries = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    data,
    broken: false,
    getItem(k) {
      if (this.broken) throw new Error('SecurityError');
      return data.has(k) ? data.get(k) : null;
    },
    setItem(k, v) {
      if (this.broken) throw new Error('QuotaExceededError');
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  };
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const WALL_DRAW = WALL.knobs.picture;
const FULL = { motion: 'full', picture: 'auto', sound: 'on', keys: KEYS };
const STILL = { motion: 'still', picture: 'auto', sound: 'on', keys: KEYS };
// The three choices alone, as the page's checks read them.
const FULL3 = { motion: 'full', picture: 'auto', sound: 'on' };
const three = (s) => ({ motion: s.motion, picture: s.picture, sound: s.sound });

console.log('-- the record, from made-up stores');
{
  check('the defaults are full motion, the governor and sound on', same(start(), FULL) && same(loadSettings(fakeStore()), FULL));
  check('a browser that asks for reduced motion starts still', same(start({ reducedMotion: true }), STILL) && same(loadSettings(fakeStore(), { reducedMotion: true }), STILL));
  const store = fakeStore();
  const kept = saveSettings({ motion: 'less', picture: 'high', sound: 'off' }, store);
  check('what is saved is read back', same(loadSettings(store), kept) && same(kept, { motion: 'less', picture: 'high', sound: 'off', keys: KEYS }), store.data.get(SETTINGS.key));
  saveSettings({ motion: 'full', picture: 'auto', sound: 'on' }, store);
  check('a player who chose full keeps it on a browser that asks for reduced motion', loadSettings(store, { reducedMotion: true }).motion === 'full');
  const damaged = ['{not json', '[]', 'null', '7', '"full"', JSON.stringify({ v: 2, motion: 'less' }), JSON.stringify({ motion: 'less' }), JSON.stringify({ v: 1, motion: 'less', pad: 'x'.repeat(SETTINGS.most) })];
  const bad = damaged.filter((text) => !same(loadSettings(fakeStore({ [SETTINGS.key]: text })), FULL));
  check('a damaged record gives every default', bad.length === 0, bad.join(' | '));
  const broken = fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'less' }) });
  broken.broken = true;
  check('a store that cannot be read gives the defaults, and one that cannot be written keeps them for the visit', same(loadSettings(broken, { reducedMotion: true }), STILL) && same(saveSettings({ motion: 'less', picture: 'low', sound: 'on' }, broken), { motion: 'less', picture: 'low', sound: 'on', keys: KEYS }));
  const mixed = loadSettings(fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'wobbly', picture: 'high', sound: 7, extra: 'x' }) }), { reducedMotion: true });
  check('a field that is not one of its choices is its default, field by field', same(mixed, { motion: 'still', picture: 'high', sound: 'on', keys: KEYS }), JSON.stringify(mixed));
  check('a field from the prototype chain or a number is no choice', cleanSettings({ v: 1, motion: 'constructor', picture: 0, sound: 'toString' }).motion === 'full' && cleanSettings({ v: 1, picture: 0 }).picture === 'auto');
  const back = fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'less', picture: 'low', sound: 'off' }) });
  const given = putBack(back);
  check('put back takes the record away and gives the defaults', !back.data.has(SETTINGS.key) && same(given, FULL) && same(putBack(fakeStore(), { reducedMotion: true }), STILL));
  check('a setting goes round its choices either way', nextChoice(FULL, 'motion') === 'less' && nextChoice({ motion: 'still' }, 'motion') === 'full' && nextChoice(FULL, 'motion', -1) === 'still' && nextChoice(FULL, 'sound') === 'off' && nextChoice(FULL, 'picture', -1) === 'high');
  check('a choice that is not one changes nothing', withChoice(FULL, 'motion', 'wobbly') === FULL && withChoice(FULL, 'nothing', 'on') === FULL && withChoice(FULL, 'motion', 'still').motion === 'still');
  check('motion is 1, a half and 0; the picture is the governor or a tier', motionOf(FULL) === 1 && motionOf({ motion: 'less' }) === 0.5 && motionOf(STILL) === 0 && pictureOf(FULL) === null && pictureOf({ picture: 'low' }) === 0 && pictureOf({ picture: 'middle' }) === 1 && pictureOf({ picture: 'high' }) === 2);
  check("the screen's lines are the settings in their order, then the controls, then put back", same(LINES.map((l) => l.id), [...Object.keys(CHOICES), 'controls', 'putBack']));
}

console.log('-- the keys, from made-up settings');
{
  const base = start();
  const keysOf = (r) => JSON.stringify(r.settings.keys);
  check('the keys at first, as they always were: arrows or A and D to walk, up, W or space for the jet, down or S for the down burn, and X or Shift to set a block, and no more', same(base.keys, { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], jet: ['ArrowUp', 'KeyW', 'Space'], down: ['ArrowDown', 'KeyS'], place: ['KeyX', 'ShiftLeft'] }));
  const bound = withKey(base, 'jet', 1, 'KeyK');
  check('a key is given to a control and a slot', !bound.refused && same(bound.settings.keys.jet, ['ArrowUp', 'KeyK', 'Space']) && same(base.keys, KEYS), keysOf(bound));
  const swap = withKey(base, 'jet', 0, 'KeyA');
  check("a key already another control's swaps with it: that control gets this slot's key", !swap.refused && same(swap.settings.keys.jet, ['KeyA', 'KeyW', 'Space']) && same(swap.settings.keys.left, ['ArrowLeft', 'ArrowUp']), keysOf(swap));
  const within = withKey(base, 'jet', 0, 'Space');
  check("a control's own other key given to a slot swaps the two", same(within.settings.keys.jet, ['Space', 'KeyW', 'ArrowUp']), keysOf(within));
  const two = withKey(withKey(base, 'right', 0, 'KeyQ').settings, 'right', 1, 'KeyE');
  check('two keys of the player\'s to one control', same(two.settings.keys.right, ['KeyQ', 'KeyE']) && cleanKeys(two.settings.keys) !== null, keysOf(two));
  const three = withKey(two.settings, 'right', 2, 'KeyZ');
  const past = withKey(two.settings, 'right', 3, 'KeyZ');
  check('an empty third slot takes a key, and there is no fourth', same(three.settings.keys.right, ['KeyQ', 'KeyE', 'KeyZ']) && cleanKeys(three.settings.keys) !== null && past.refused === 'unknown', `${keysOf(three)}; ${past.refused}`);
  const refused = ['Escape', 'Backquote', 'KeyO', 'KeyP', 'KeyR', 'KeyM', 'KeyF', 'KeyN', 'KeyB', 'KeyH', 'KeyT', 'Enter', 'NumpadEnter'].map((code) => [code, withKey(base, 'left', 0, code)]);
  check('Escape, the backtick, O and the keys the shell uses are each refused, and nothing changes', refused.every(([code, r]) => r.refused === code && r.settings === base) && Object.keys(KEPT).length === refused.length, refused.map(([c, r]) => `${c} ${r.refused}`).join(', '));
  const onB = { ...base.keys, right: ['KeyB', 'ArrowRight'] };
  const readB = cleanSettings({ v: 1, motion: 'still', keys: onB }, start());
  check('a record that had a control on B is read as any kept key is: its keys are the defaults, and the rest of the record stands', cleanKeys(onB) === null && same(readB.keys.right, KEYS.right) && readB.motion === 'still', `${cleanKeys(onB)}; ${JSON.stringify(readB.keys)}; ${readB.motion}`);
  check("B's refusal is said in the screen's words", refusal('KeyB') === 'NOT THAT ONE - B MARKS A MOMENT IN THE RECORDING', refusal('KeyB'));
  const onH = { ...base.keys, jet: ['KeyH', 'ArrowUp'] };
  const readH = cleanSettings({ v: 1, motion: 'less', picture: 'high', sound: 'off', keys: onH }, start());
  check('a record that had a control on H, the help\'s key, is read as one with B is: its keys are the defaults, and its motion, picture and sound stand', cleanKeys(onH) === null && same(readH.keys, KEYS) && readH.motion === 'less' && readH.picture === 'high' && readH.sound === 'off', `${cleanKeys(onH)}; ${JSON.stringify(readH)}`);
  check("H's refusal is said in the screen's words, and every kept key is said", refusal('KeyH') === 'NOT THAT ONE - H OPENS THE HELP' && Object.keys(KEPT).every((k) => !refusal(k).endsWith('CANNOT BE GIVEN TO A CONTROL')), refusal('KeyH'));
  const onT = { ...base.keys, place: ['KeyT', 'ShiftLeft'] };
  const readT = cleanSettings({ v: 1, motion: 'less', picture: 'high', sound: 'off', keys: onT }, start());
  check("a record that had a control on T, the story's key, is read as one with H is: its keys are the defaults, and its motion, picture and sound stand", cleanKeys(onT) === null && same(readT.keys, KEYS) && readT.motion === 'less' && readT.picture === 'high' && readT.sound === 'off', `${cleanKeys(onT)}; ${JSON.stringify(readT)}`);
  check("T's refusal is said in the screen's words", refusal('KeyT') === 'NOT THAT ONE - T OPENS THE STORY' && Object.hasOwn(KEPT, 'KeyT'), refusal('KeyT'));
  const unknown = ['Tab', 'F5', 'MetaLeft', 'Backspace', 'CapsLock', 7, null].map((code) => withKey(base, 'left', 0, code));
  check('a key no control may have is refused', unknown.every((r) => r.refused === 'unknown' && r.settings === base));
  const shift = withKey(base, 'jet', 1, 'ShiftRight');
  const shifted = withKey(shift.settings, 'left', 0, 'ShiftRight');
  check('either Shift is the one Shift: given, it is kept as the left one, and the other Shift swaps with it', same(shift.settings.keys.jet, ['ArrowUp', 'ShiftLeft', 'Space']) && same(shift.settings.keys.left, KEYS.left) && same(shifted.settings.keys.left, ['ShiftLeft', 'KeyA']) && same(shifted.settings.keys.jet, ['ArrowUp', 'ArrowLeft', 'Space']), `${keysOf(shift)}; ${keysOf(shifted)}`);
  const one = { ...base, keys: { ...KEYS, jet: ['KeyJ'], right: ['KeyU'] } };
  const last = withKey(one, 'right', 1, 'KeyJ');
  const into = withKey({ ...base, keys: { ...KEYS, right: ['KeyL'] } }, 'right', 1, 'KeyK');
  check("a control's last key is not taken from it, and a second slot left empty takes one", last.refused === 'last' && into.settings.keys.right.join() === 'KeyL,KeyK', `${last.refused}; ${keysOf(into)}`);
  const store = fakeStore();
  saveSettings(two.settings, store);
  check('the keys are kept and read back', same(loadSettings(store).keys, two.settings.keys), store.data.get(SETTINGS.key));
  const back = fakeStore();
  saveSettings(swap.settings, back);
  check('put back puts the keys back too', same(putBack(back).keys, KEYS) && !back.data.has(SETTINGS.key));

  // The fourth control, the down burn, as the others: a key given, a third in its empty slot, one of
  // another's swapped, a kept one refused, its last key not taken by another, and kept.
  const given = withKey(base, 'down', 1, 'KeyG');
  const third = withKey(given.settings, 'down', 2, 'KeyJ');
  const swapped = withKey(base, 'down', 0, 'KeyD');
  const keptOut = ['Escape', 'KeyR', 'Enter'].map((code) => withKey(base, 'down', 0, code));
  const lone = withKey({ ...base, keys: { ...KEYS, down: ['KeyS'] } }, 'jet', 3, 'KeyS');
  const loneTo = withKey({ ...base, keys: { ...KEYS, down: ['KeyS'] } }, 'jet', 2, 'KeyS');
  check(
    'the down burn has its keys as the others do: given, a third, swapped with another, the kept refused, its last not taken',
    same(given.settings.keys.down, ['ArrowDown', 'KeyG']) && same(third.settings.keys.down, ['ArrowDown', 'KeyG', 'KeyJ']) && same(swapped.settings.keys.down, ['KeyD', 'KeyS']) && same(swapped.settings.keys.right, ['ArrowRight', 'ArrowDown']) && keptOut.every((r, i) => r.refused === ['Escape', 'KeyR', 'Enter'][i] && r.settings === base) && lone.refused === 'unknown' && same(loneTo.settings.keys.jet, ['ArrowUp', 'KeyW', 'KeyS']) && same(loneTo.settings.keys.down, ['Space']),
    `${keysOf(given)}; ${keysOf(third)}; ${keysOf(swapped)}; ${keptOut.map((r) => r.refused).join(', ')}; ${keysOf(loneTo)}`,
  );
  const onlyOne = withKey({ ...base, keys: { ...KEYS, jet: ['KeyW', 'KeyE', 'KeyQ'], down: ['KeyS'] } }, 'jet', 3, 'KeyS');
  const takeLast = withKey({ ...base, keys: { ...KEYS, down: ['KeyS'] } }, 'left', 2, 'KeyS');
  check("the down burn's last key is not taken from it", takeLast.refused === 'last' && onlyOne.refused === 'unknown', `${takeLast.refused}; ${onlyOne.refused}`);
  // A map kept before there was a down burn (the three controls, and the freeze tool's, which is gone
  // from the game and is dropped) keeps its keys, and the down burn and the placing control have
  // whichever of their own they leave free; one that took both of the down burn's is no map, and is the
  // default. So is a map of the four kept before the placing control, which keeps its four.
  const before = (keys) => loadSettings(fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'less', keys }) })).keys;
  const four = { left: ['KeyA'], right: ['KeyD'], jet: ['KeyW', 'Space'], freeze: ['KeyX'] };
  const three_ = { left: ['KeyA'], right: ['KeyD'], jet: ['KeyW', 'Space'] };
  const tookS = { ...four, left: ['KeyA', 'KeyS'] };
  const tookBoth = { ...four, left: ['KeyA', 'KeyS'], jet: ['ArrowDown'] };
  const five = { ...four, down: ['ArrowDown', 'KeyS'], left: ['KeyJ'] };
  const own = { down: ['ArrowDown', 'KeyS'], place: ['KeyX', 'ShiftLeft'] };
  check(
    'a map of keys kept before the down burn keeps its keys, and the burn and the placing control have their own that are free',
    same(before(four), { ...three_, ...own }) && same(before(tookS), { ...three_, left: ['KeyA', 'KeyS'], down: ['ArrowDown'], place: own.place }) && same(before(tookBoth), KEYS),
    `${JSON.stringify(before(four))}; ${JSON.stringify(before(tookS))}; ${JSON.stringify(before(tookBoth))}`,
  );
  check('a map kept while there was a freeze tool, with its keys beside the others, is read with its other keys and without it', same(before(five), { ...three_, left: ['KeyJ'], ...own }), JSON.stringify(before(five)));
  // A four-control map kept today, before the placing control: its four are kept and it gains the placing control.
  const today = { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI', 'Space'], down: ['KeyK'] };
  const takenX = { ...today, jet: ['KeyX', 'Space'] };
  const takenBoth = { ...today, jet: ['KeyX', 'Space'], left: ['ShiftLeft'] };
  check(
    'a map of the four controls kept today is read, and gains the placing control with whichever of X and Shift are free',
    same(before(today), { ...today, place: ['KeyX', 'ShiftLeft'] }) && same(before(takenX), { ...takenX, place: ['ShiftLeft'] }) && same(before(takenBoth), KEYS) && same(before(KEYS), KEYS) && same(before({ ...today, place: ['KeyU'] }), { ...today, place: ['KeyU'] }),
    `${JSON.stringify(before(today))}; ${JSON.stringify(before(takenX))}; ${JSON.stringify(before(takenBoth))}`,
  );
  const damaged = [
    'not a map',
    [],
    { left: ['KeyA'], right: ['KeyD'] },
    { left: ['KeyA'], right: ['KeyD'], jet: ['KeyW'], freeze: ['KeyX'], fly: ['KeyF'] },
    { left: ['KeyA'], right: ['KeyD'], jet: ['KeyW'], place: ['KeyU'] },
    { ...KEYS, place: [] },
    { ...KEYS, jet: [] },
    { ...KEYS, jet: ['KeyW', 'KeyE', 'KeyQ', 'KeyZ'] },
    { ...KEYS, jet: ['KeyW', 'Nonsense'] },
    { ...KEYS, jet: ['KeyP'] },
    { ...KEYS, jet: ['Escape'] },
    { ...KEYS, jet: ['ArrowLeft'] },
    { ...KEYS, jet: ['KeyW', 'KeyW'] },
    { ...KEYS, jet: 'KeyW' },
    { ...KEYS, jet: [7] },
    { ...KEYS, jet: ['ShiftRight'] },
  ];
  const kept = damaged.filter((keys) => !same(loadSettings(fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'less', keys }) })), { ...FULL, motion: 'less' }));
  check('a damaged map of keys is the default map, and the rest of the record is still read', kept.length === 0, kept.map((k) => JSON.stringify(k)).join(' | '));
  check('a record with no keys at all has the default map', same(loadSettings(fakeStore({ [SETTINGS.key]: JSON.stringify({ v: 1, motion: 'less', picture: 'auto', sound: 'on' }) })).keys, KEYS));

  // The screen: the controls line, the list, a slot chosen and a key given.
  const desk = openScreen('title');
  const phone = openScreen('title', false);
  check('the controls line is shown where keys can be pressed, and not on a phone only touched', linesOf(desk).some((l) => l.id === 'controls') && !linesOf(phone).some((l) => l.id === 'controls') && screenTouch(phone, { settings: 'controls' }) === null);
  const at = linesOf(desk).findIndex((l) => l.id === 'controls');
  const opened = screenKey({ ...desk, line: at }, 'Enter');
  check('Enter on the controls line opens the list, and a tap on it does', same(opened, { screen: { controls: { row: 0, slot: 0, waiting: false, said: null } } }) && same(screenTouch(desk, { settings: 'controls' }), opened));
  const list = { ...desk, controls: { row: 0, slot: 0, waiting: false, said: 'KeyP' } };
  check('down and right choose a control and its next slot, to the third and no further, and clear what was said', screenKey(list, 'ArrowDown').screen.controls.row === 1 && screenKey(list, 'ArrowRight').screen.controls.slot === 1 && screenKey({ ...list, controls: { ...list.controls, slot: 1 } }, 'ArrowRight').screen.controls.slot === 2 && screenKey({ ...list, controls: { ...list.controls, slot: 2 } }, 'ArrowRight') === null && screenKey({ ...list, controls: { ...list.controls, slot: 2 } }, 'ArrowLeft').screen.controls.slot === 1 && screenKey(list, 'ArrowDown').screen.controls.said === null && screenKey(list, 'ArrowUp') === null && screenKey(list, 'ArrowLeft') === null);
  const lastRow = CONTROLS.length - 1;
  check('the list has a fifth row, the placing control, which down reaches and goes no further than', CONTROLS.length === 5 && CONTROL_NAMES.place === 'BLOCK' && screenKey({ ...list, controls: { ...list.controls, row: 3 } }, 'ArrowDown').screen.controls.row === lastRow && screenKey({ ...list, controls: { ...list.controls, row: lastRow } }, 'ArrowDown') === null && same(screenTouch(list, { settings: { control: 'place', slot: 0 } }), { screen: { controls: { row: lastRow, slot: 0, waiting: true, said: null } } }));
  // Every row fits the panel with room for its note and the way back, on a desk and on a thumb's.
  for (const [name, L] of [['desk', SCREEN], ['touch', SCREEN_TOUCH]]) {
    const rowsEnd = L.firstLine + (CONTROLS.length - 1) * L.gap - 3 + L.plateH;
    const noteAt = L.firstLine + CONTROLS.length * L.gap - (name === 'touch' ? 3 : 4);
    const backAt = L.y + L.h - (name === 'touch' ? L.plateH + 3 : 22);
    check(`on a ${name}, the five rows of the list, the note under them and the way back all fit the panel, one over the next`, rowsEnd + 2 <= noteAt && noteAt + 7 <= backAt && L.y + L.h <= 270, `rows end ${rowsEnd}, the note at ${noteAt}, back at ${backAt}, the panel's foot ${L.y + L.h}`);
  }
  const waiting = screenKey({ ...list, controls: { ...list.controls, row: 2, slot: 1 } }, 'Enter').screen.controls;
  check('Enter waits for a key, and the next key, a kept one too, is the one given', waiting.waiting && same(screenKey({ ...list, controls: waiting }, 'KeyK'), { bind: { control: 'jet', slot: 1, code: 'KeyK' } }) && same(screenKey({ ...list, controls: waiting }, 'Escape'), { bind: { control: 'jet', slot: 1, code: 'Escape' } }));
  check('a tap on a slot waits for a key for it; back leaves the list', same(screenTouch(list, { settings: { control: 'down', slot: 1 } }), { screen: { controls: { row: 3, slot: 1, waiting: true, said: null } } }) && same(screenTouch(list, { settings: 'controlsBack' }), { screen: { controls: null } }) && same(screenKey(list, 'Escape'), { screen: { controls: null } }));
  const sh = createShell('title', 2, 0, null, true);
  sh.screen();
  const hidden = linesOf(sh.settings).some((l) => l.id === 'controls');
  sh.key('ArrowDown');
  check('on a coarse pointer the line is hidden until a key is pressed, then shown', !hidden && linesOf(sh.settings).some((l) => l.id === 'controls'));
  sh.settings.controls = { row: 0, slot: 0, waiting: true, said: null };
  check('a Shift waited for is given, as the shell passes every key while a control waits', same(sh.key('ShiftRight'), { bind: { control: 'left', slot: 0, code: 'ShiftRight' } }) && same(sh.pad('b'), { screen: { controls: { row: 0, slot: 0, waiting: false, said: null } } }) && sh.pad('a') === null);
}

console.log('-- the camera, with a made-up player');
// A run of 400 steps: a hard landing, a splash, the win and a softer landing, the player walking
// right all the while. Its numbers at full motion were recorded before part A changed the camera.
const BEFORE = { sha: 'a0522c1974f3c327bc42675748faf1d6a54a0faf1eb768e9fa4a3f0e1e13b3d8', moved: 38, maxShake: 0.51875, sumX: 212492, sumY: 87130 };
const SCRIPT = { 30: { type: 'land', speed: 280 }, 120: { type: 'splash', speed: 250 }, 210: { type: 'win' }, 300: { type: 'land', speed: 200 } };
function cameraRun(motion, each = () => {}) {
  const camera = createCamera(480, 270, sizeOf());
  camera.motion = motion;
  const game = { player: { x: 600, y: 300, vx: 0, vy: 0, facing: 1 }, parts: [] };
  const trace = [];
  for (let i = 0; i < 400; i++) {
    game.player.x = 600 + i * 0.7;
    game.player.vx = 42;
    game.player.vy = i < 30 ? 280 : 0;
    game.player.y = 300 + Math.min(i, 30) * 2;
    if (SCRIPT[i]) camera.event(SCRIPT[i], game);
    camera.follow(game, T.step);
    const v = camera.view();
    trace.push([v.x, v.y, camera.shake, camera.x, camera.y]);
    each(camera, i);
  }
  return trace;
}
const sums = (trace) => ({
  sha: createHash('sha256').update(JSON.stringify(trace)).digest('hex'),
  moved: trace.filter((t) => t[0] !== Math.round(t[3]) || t[1] !== Math.round(t[4])).length,
  maxShake: Math.max(...trace.map((t) => t[2])),
  sumX: trace.reduce((a, t) => a + t[0], 0),
  sumY: trace.reduce((a, t) => a + t[1], 0),
});
{
  const full = sums(cameraRun(1));
  check('with full motion the run gives exactly what it gave before part A', same(full, BEFORE), JSON.stringify(full));
  let off = 0;
  const still = cameraRun(0, (c) => {
    const o = c.offset();
    off = Math.max(off, Math.abs(o.x), Math.abs(o.y));
  });
  const s = sums(still);
  check("with still, the view's offset from its follow is nothing through a hard landing, a splash and the win", off === 0 && s.moved === 0, `largest offset ${off}, ${s.moved} steps off the follow`);
  check('the shake itself is counted the same whatever the motion', same(still.map((t) => t[2]), cameraRun(1).map((t) => t[2])) && s.maxShake === BEFORE.maxShake);

  // Half: the shake's own part of the offset is exactly half, and the lurch is gone. The shake's
  // part is read with the landing's shake taken out, so what is left of a landing is the lurch alone.
  const halves = [];
  cameraRun(1, (c) => {
    const f = c.offset();
    c.motion = 0.5;
    halves.push([f, c.offset()]);
    c.motion = 1;
  });
  const winOnly = halves.slice(210, 290);
  check('with less, the shake is half', winOnly.some(([f]) => f.x !== 0) && winOnly.every(([f, h]) => h.x === f.x / 2 && h.y === f.y / 2));
  const shakeWas = CAM.landShake;
  CAM.landShake = 0;
  let lurchFull = 0;
  let lurchLess = 0;
  cameraRun(1, (c, i) => {
    if (i < 30 || i > 110) return;
    lurchFull = Math.max(lurchFull, Math.abs(c.offset().y));
    c.motion = 0.5;
    lurchLess = Math.max(lurchLess, Math.abs(c.offset().y));
    c.motion = 1;
  });
  CAM.landShake = shakeWas;
  check('with less, there is no lurch', lurchFull > 1 && lurchLess === 0, `a landing lurches ${lurchFull.toFixed(2)}px at full, ${lurchLess} at less`);

  // Motion changed with nothing stepping, as on the pause in the middle of a shake.
  const camera = createCamera(480, 270, sizeOf());
  const game = { player: { x: 600, y: 300, vx: 0, vy: 0, facing: 1 }, parts: [] };
  camera.follow(game, T.step);
  camera.event({ type: 'land', speed: 280 }, game);
  for (let i = 0; i < 3; i++) camera.follow(game, T.step);
  const shaking = camera.offset();
  camera.motion = 0;
  const v = camera.view();
  check('motion changed in the middle of a shake, with no step between, stops it at the next view', Math.hypot(shaking.x, shaking.y) > 1 && same(camera.offset(), { x: 0, y: 0 }) && v.x === Math.round(camera.x) && v.y === Math.round(camera.y));

  // The panel's camera knobs are multiplied by motion, not replaced by it.
  const reach = (pixels, motion) => {
    const was = CAM.shakePixels;
    CAM.shakePixels = pixels;
    const out = [];
    cameraRun(motion, (c) => out.push(c.offset().x));
    CAM.shakePixels = was;
    return out;
  };
  const one = reach(CAM.shakePixels, 1);
  const two = reach(CAM.shakePixels * 2, 1);
  const twoHalf = reach(CAM.shakePixels * 2, 0.5);
  check("the panel's shake still works, and motion multiplies it", one.some((x) => x !== 0) && two.every((x, i) => x === one[i] * 2) && twoHalf.every((x, i) => x === one[i]));
}

console.log('-- the flashes');
{
  const level = buildLevel('one');
  const game = createGame(level);
  const fx = createFx();
  fx.reset();
  fx.event({ type: 'jetOn' }, game);
  const lit = (flash) => {
    const out = [];
    fx.lights((x, y, r, s) => s > 0 && out.push([x, y, r, s]), flash);
    return out;
  };
  const all = lit(undefined);
  const none = lit(0);
  check('with motion still no flash is lit, and the sparks are as they were', all.length === none.length + 1 && none.every((l) => all.some((a) => same(a, l))), `${all.length} lights at full, ${none.length} at still`);
  check('with full motion the flashes are as they were', same(lit(1), all));
}

console.log("-- a false wall's fade and drip");
{
  // Its picture's front, handed a context that notes what is copied and filled, a part found, and a view with motion.
  const frames = [...Array(8).keys()].map((i) => ({ recording: true, i }));
  const own = { x: 0, y: 0, w: 88, h: 40, frames, drip: { x: 20, top: 10, run: 12, lit: false } };
  const drawn = (part, time, motion, clock) => {
    const out = [];
    const ctx = { fillStyle: '', drawImage: (c) => out.push(`image ${c.i}`), fillRect: (x, y, w, h) => out.push(`rect ${x},${y},${w},${h}`) };
    WALL.front(ctx, part, { time }, { x: 0, y: 0, w: 480, h: 270, own, clock, motion, inking: false });
    return out;
  };
  const found = { found: true, foundAt: 10 };
  check('found, with full motion, the cover is copied a frame further on as the game\'s clock runs, and gone after the fade', drawn(found, 10, 1, 0)[0] === 'image 0' && Number(drawn(found, 10.4, 1, 0)[0].slice(6)) > 0 && drawn(found, 10 + WALL_DRAW.wallFade + 0.01, 1, 0).length === 0);
  check('found, with motion still, it is cut at once: nothing is copied on the step it is found', drawn(found, 10, 0, 0).length === 0 && drawn(found, 10.4, 0, 0).length === 0);
  check('and with motion halved the fade is as it is at full', same(drawn(found, 10.2, 0.5, 0), drawn(found, 10.2, 1, 0)));
  const hidden = { found: false, foundAt: -1 };
  check('not found, the cover is whole whatever the motion', drawn(hidden, 99, 1, 0)[0] === 'image 0' && drawn(hidden, 99, 0, 0)[0] === 'image 0');
  const at = (clock) => drawn(hidden, 0, 1, clock).join('|');
  const falling = at(WALL_DRAW.wallDripForm + WALL_DRAW.wallDripFall / 2);
  check('with motion, its drop forms, falls and is gone by the picture\'s clock', at(0.1) !== at(0.8) && falling !== at(0.8) && at(WALL_DRAW.wallDripForm + WALL_DRAW.wallDripFall + 0.2) === 'image 0');
  check('and repeats every wallDrip seconds', at(0.8) === at(0.8 + WALL_DRAW.wallDrip));
  const hang = (clock) => drawn(hidden, 0, 0, clock).join('|');
  check('with motion still the drop hangs where it is and does not move with the clock', hang(0.1) === hang(1.3) && hang(1.3) === hang(3.9) && hang(0.1) !== 'image 0');
}

console.log('-- the shell and the screen, stepped by hand');
{
  const s = createShell('title', 2);
  check('O on the title asks for the settings, and touching its entry does', s.key('KeyO') === 'settings' && s.touch({ settings: 'open' }) === 'settings');
  check('opened, it is over the title, which stays the title', s.screen() && s.state === 'title' && s.settings?.from === 'title' && !s.screen());
  check('while it is open, Escape goes back and no key starts the game', s.key('Escape') === 'back' && s.key('KeyO') === 'back' && ['Space', 'KeyQ', 'Enter', 'KeyR', 'KeyP', 'KeyN', 'ArrowRight', 'ArrowDown'].every((k) => !['start', 'restart', 'pause', 'resume', 'menu', 'onward', 'again'].includes(s.key(k)) && s.key(k)?.choose === undefined));
  check('a stray touch does nothing, and a touch on back goes back', s.touch('screen') === null && s.touch('restart') === null && s.touch('pause') === null && s.touch({ settings: 'back' }) === 'back' && s.touch({ level: 1 }) === null);
  check('a choice touched sets it, and put back touched puts back', same(s.touch({ settings: { name: 'motion', to: 'still' } }), { set: 'motion', to: 'still' }) && s.touch({ settings: 'putBack' }) === 'putBack');
  check('B and RB answer nothing while it is open, and nor do H and LB: the help does not open over it', s.key('KeyB') === null && s.pad('rb') === null && s.key('KeyH') === null && s.pad('lb') === null && s.touch({ help: 'open' }) === null && !s.guide());
  check('M is the sound and F fullscreen while it is open', s.key('KeyM') === 'mute' && s.key('KeyF') === 'fullscreen' && s.touch('mute') === 'mute');
  check('left it, the title is as it was', s.unscreen() && s.settings === null && s.state === 'title' && s.key('Space') === 'start' && !s.unscreen());
  s.start();
  check('playing, O does not open it and its entry is not there to touch', s.key('KeyO') === null && !s.screen());
  s.pause();
  check('paused, O opens it over the pause', s.key('KeyO') === 'settings' && s.screen() && s.settings.from === 'paused' && s.state === 'paused');
  check('a stray touch or key does not go on from the pause under it', s.touch('screen') === null && s.key('Space') !== 'resume');
  s.unscreen();
  check('left, it is the pause again, and Escape goes on', s.state === 'paused' && s.key('Escape') === 'resume');

  const sc = openScreen('title');
  check('down and up choose a line, and stop at the ends', same(screenKey(sc, 'ArrowDown'), { line: 1 }) && screenKey(sc, 'ArrowUp') === null && screenKey({ ...sc, line: LINES.length - 1 }, 'ArrowDown') === null);
  check('right, Enter or Space move a setting on, left back', same(screenKey(sc, 'ArrowRight'), { change: 'motion', by: 1 }) && same(screenKey(sc, 'Enter'), { change: 'motion', by: 1 }) && same(screenKey(sc, 'ArrowLeft'), { change: 'motion', by: -1 }) && same(screenKey({ ...sc, line: 2 }, 'KeyD'), { change: 'sound', by: 1 }));
  check('Enter on put back puts back', screenKey({ ...sc, line: LINES.length - 1 }, 'Enter') === 'putBack' && screenKey({ ...sc, line: LINES.length - 1 }, 'ArrowRight') === null);
  check('and on a phone only touched, put back is the line after sound', screenKey({ ...openScreen('title', false), line: LINES.length - 2 }, 'Enter') === 'putBack');
  check('rubbish touched is nothing', screenTouch(sc, { settings: { name: 7 } }) === null && screenTouch(sc, null) === null && screenTouch(sc, { settings: 'open' }) === null);
}

console.log('-- the game never reads it');
{
  const reads = (f) => /settings/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''));
  const game = ['src/game.js', 'src/ghost.js', 'src/level.js', 'src/tuning.js', 'src/save.js', 'tools/reach.mjs', 'tools/golden.mjs', ...readdirSync(new URL('../src/parts/', import.meta.url)).map((f) => `src/parts/${f}`), ...readdirSync(new URL('../src/levels/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `src/levels/${f}`)];
  const readers = game.filter(reads);
  check('the game, its parts and levels, the ghost, the save and the proof never name the settings', readers.length === 0, readers.join(', '));
}

console.log('-- in the page, in mode dry');
// Each frame's motion as it stands, read with the frame: the camera's offset, the view drawn (the
// effects keep it) against the follow, the shake the camera holds and what the post pass is passed.
const FRAMES = async (read, frames) =>
  read(async (frames) => {
    const out = [];
    for (let i = 0; i < frames; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const o = sluice.camera.offset();
      out.push({ ox: o.x, oy: o.y, shake: sluice.camera.shake, passed: sluice.passed.shake, flash: sluice.passed.flash, vx: sluice.fx.view.x, vy: sluice.fx.view.y, fx: Math.round(sluice.camera.x), fy: Math.round(sluice.camera.y), state: sluice.shell.state });
    }
    return out;
  }, frames);
// The readouts' pixels, as a hash.
const hudHash = (read) =>
  read(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const d = document.getElementById('hud').getContext('2d').getImageData(0, 0, 480, 270).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
    return h >>> 0;
  });
// The readouts' pixels on the cleared screen, five times over a second, from when it has stood
// long enough to be dismissed: before the split it shows has gone, and while the new best flashes.
const clearedHashes = async (tool) => {
  while ((await tool.read(() => sluice.shell.since)) < 1.6) await tool.page.waitForTimeout(30);
  const out = [];
  for (let i = 0; i < 5; i++) {
    out.push(await hudHash(tool.read));
    await tool.page.waitForTimeout(220);
  }
  return out;
};
const waitShell = async (tool, seconds) => {
  const until = (await tool.read(() => sluice.shell.clock)) + seconds;
  while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
};
// A target the readouts drew, by what it is on, and a tap or a click on its middle.
const targetOf = (tool, test) => tool.read(async (src) => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets.find(new Function('t', `return (${src})(t)`))), test.toString());
async function tap(tool, test, touchy = false) {
  const t = await targetOf(tool, test);
  if (!t) return false;
  const at = await tool.read((t) => {
    const box = document.getElementById('hud').getBoundingClientRect();
    return { x: box.left + ((t.x + t.w / 2) / 480) * box.width, y: box.top + ((t.y + t.h / 2) / 270) * box.height };
  }, t);
  if (touchy) await tool.page.touchscreen.tap(at.x, at.y);
  else await tool.page.mouse.click(at.x, at.y);
  return true;
}
const reload = async (tool) => {
  await tool.page.reload();
  await tool.page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  await tool.page.waitForTimeout(200);
};

{
  // A browser that asks for reduced motion.
  const tool = await open({ mode: 'dry', title: true, context: { reducedMotion: 'reduce' } });
  const { read } = tool;
  await read(() => localStorage.clear());
  await reload(tool);
  const s = await read(() => sluice.settings);
  check('a page that reports reduced motion starts still', s.motion === 'still' && s.motionShown === 0, JSON.stringify(s));
  const a = await read(() => ({ ...sluice.fx.view }));
  await waitShell(tool, 3);
  const b = await read(() => ({ ...sluice.fx.view }));
  check("with still, the title's drift stands", a.x === b.x && a.y === b.y, `${a.x},${a.y} then ${b.x},${b.y}`);
  const titles = [];
  for (let i = 0; i < 5; i++) {
    titles.push(await hudHash(read));
    await waitShell(tool, 0.25);
  }
  check('with still, the title is the same pixels over a second: nothing blinks, the water in the name stands', new Set(titles).size === 1, `${new Set(titles).size} pictures in five`);
  check('no errors with reduced motion', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

{
  const tool = await open({ mode: 'dry', title: true, governor: true });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await reload(tool);
  const st = () => read(() => sluice.settings);
  check('a page that does not ask starts at full motion, the governor and sound on', (await st()).motion === 'full' && (await st()).picture === 'auto' && (await st()).sound === 'on');
  const a = await read(() => ({ ...sluice.fx.view }));
  await waitShell(tool, 3);
  const b = await read(() => ({ ...sluice.fx.view }));
  check('with full, the title drifts as it did', a.x !== b.x || a.y !== b.y, `${a.x},${a.y} then ${b.x},${b.y}`);
  const blinkA = await hudHash(read);
  await waitShell(tool, 0.55);
  const blinkB = await hudHash(read);
  check('with full, the title blinks as it did', blinkA !== blinkB);

  // Reached and left from the title, by key and by tap.
  await page.keyboard.press('KeyO');
  let s = await st();
  check('O on the title opens the settings, over the title', s.open && s.from === 'title' && (await read(() => sluice.shell.state)) === 'title', JSON.stringify(s));
  await page.keyboard.press('Escape');
  s = await st();
  check('Escape goes back to the title, which is not started', !s.open && (await read(() => sluice.shell.state)) === 'title');
  check('the title draws an entry for the settings, to be touched', await tap(tool, (t) => t.on.settings === 'open'));
  check('a click on it opens the settings', (await st()).open);
  await page.mouse.click(5, 5);
  check('a click anywhere else does nothing', (await st()).open && (await read(() => sluice.shell.state)) === 'title');
  check('the back target is drawn, and a click on it goes back to the title', (await tap(tool, (t) => t.on.settings === 'back')) && !(await st()).open && (await read(() => sluice.shell.state)) === 'title');

  // Each line changes its setting, and it is kept across a reload.
  await page.keyboard.press('KeyO');
  await page.keyboard.press('ArrowRight');
  check('right on motion moves it on to less', (await st()).motion === 'less' && (await read(() => sluice.camera.motion)) === 0.5);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  const frames0 = await read(() => sluice.governor.frames);
  await page.waitForTimeout(600);
  const held = await read(() => ({ q: sluice.quality, frames: sluice.governor.frames, pinned: sluice.governor.pinned }));
  check('right on the picture holds it low, and the governor stops', (await st()).picture === 'low' && held.q === 0 && held.frames === frames0 && held.pinned, JSON.stringify(held));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  check('Enter on sound turns it off, as M does', (await st()).sound === 'off' && (await read(() => sluice.sound.muted)) === true);
  await reload(tool);
  s = await st();
  check('every setting is kept across a reload', s.motion === 'less' && s.picture === 'low' && s.sound === 'off' && (await read(() => sluice.quality)) === 0 && (await read(() => sluice.sound.muted)) === true, JSON.stringify(s));
  await page.keyboard.press('KeyM');
  check('M turns the sound back on, and the setting with it, kept', (await st()).sound === 'on' && JSON.parse(await read(() => localStorage.getItem('sluice.settings.v1'))).sound === 'on');
  await page.keyboard.press('KeyO');
  check('a tap on a choice sets it: still', (await tap(tool, (t) => t.on.settings?.name === 'motion' && t.on.settings.to === 'still')) && (await st()).motion === 'still');
  check('a tap on a choice sets it: high', (await tap(tool, (t) => t.on.settings?.name === 'picture' && t.on.settings.to === 'high')) && (await read(() => sluice.quality)) === 2);
  check('a tap on auto gives the picture back to the governor', (await tap(tool, (t) => t.on.settings?.name === 'picture' && t.on.settings.to === 'auto')) && !(await read(() => sluice.governor.pinned)));
  const f0 = await read(() => sluice.governor.frames);
  await page.waitForTimeout(500);
  check('and the governor counts frames again', (await read(() => sluice.governor.frames)) > f0);
  check('a tap on put back puts every setting back', (await tap(tool, (t) => t.on.settings === 'putBack')) && same(await read(() => ({ motion: sluice.settings.motion, picture: sluice.settings.picture, sound: sluice.settings.sound })), FULL3) && (await read(() => localStorage.getItem('sluice.settings.v1'))) === null);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  check('the line chosen goes down to put back, and Enter on it puts back', (await st()).sound === 'off' && (await page.keyboard.press('Enter'), (await st()).sound === 'on'));
  await page.keyboard.press('Escape');
  await reload(tool);
  check('put back holds across a reload', same(await read(() => ({ motion: sluice.settings.motion, picture: sluice.settings.picture, sound: sluice.settings.sound })), FULL3));

  // A damaged record in the page.
  await read(() => localStorage.setItem('sluice.settings.v1', '{"v":1,"motion":"spin","picture":{"x":1},"sound":"loud"'));
  await reload(tool);
  check('a damaged record in the page gives the defaults', same(await read(() => ({ motion: sluice.settings.motion, picture: sluice.settings.picture, sound: sluice.settings.sound })), FULL3));
  await read(() => localStorage.clear());

  // Reached and left from the pause, by key and by tap.
  await page.keyboard.press('Space');
  await page.keyboard.press('KeyP');
  await page.keyboard.press('KeyO');
  s = await st();
  check('O on the pause opens the settings, over the pause', s.open && s.from === 'paused' && (await read(() => sluice.shell.state)) === 'paused');
  const t0 = await read(() => sluice.game.time);
  await page.mouse.click(5, 260);
  await waitShell(tool, 0.3);
  check("a click anywhere else does not go on, and the game's clock stands", (await st()).open && (await read(() => sluice.shell.state)) === 'paused' && (await read(() => sluice.game.time)) === t0);
  await page.keyboard.press('Escape');
  check('Escape goes back to the pause', !(await st()).open && (await read(() => sluice.shell.state)) === 'paused');
  check('the pause draws an entry for the settings, and a click on it opens them', (await tap(tool, (t) => t.on.settings === 'open')) && (await st()).open && (await st()).from === 'paused');
  check('a click on back goes back to the pause', (await tap(tool, (t) => t.on.settings === 'back')) && !(await st()).open && (await read(() => sluice.shell.state)) === 'paused');
  const p1 = await hudHash(read);
  await page.keyboard.press('KeyO');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  const p2 = await hudHash(read);
  await waitShell(tool, 1);
  const p3 = await hudHash(read);
  check('with still, the pause is the same pixels a second apart', p2 === p3 && p1 !== null);
  await page.keyboard.press('Escape');
  check('Escape then goes on', (await read(() => sluice.shell.state)) === 'playing');

  // With still: a hard landing, a splash and the win, frame by frame.
  const start = await read(() => ({ x: sluice.game.level.start.x, y: sluice.game.level.start.y }));
  const logged = await read(() => sluice.log.length);
  await tool.teleport(start.x, start.y - 80);
  const fall = await FRAMES(read, 60);
  const land = await read((n) => sluice.log.slice(n).find((e) => e.type === 'land'), logged);
  await read(() => sluice.camera.event({ type: 'splash', speed: 280 }, sluice.game));
  const splash = await FRAMES(read, 30);
  const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await tool.teleport(exit.x + 4, exit.y + 10);
  const win = await FRAMES(read, 60);
  const all = [...fall, ...splash, ...win];
  const offAt = all.filter((f) => f.ox !== 0 || f.oy !== 0 || f.vx !== f.fx || f.vy !== f.fy);
  check('with still, a hard landing happened, and the splash and win shook the camera', land?.speed > CAM.landFrom && Math.max(...splash.map((f) => f.shake)) > 0.2 && Math.max(...win.map((f) => f.shake)) > 0.3 && win.some((f) => f.state === 'cleared'), `landed at ${land?.speed?.toFixed(0)}`);
  check("with still, the view's offset from its follow is nothing through them all", offAt.length === 0, `${offAt.length} of ${all.length} frames off; ${JSON.stringify(offAt[0] ?? null)}`);
  check('with still, the post pass is passed no jolt and no flash', all.every((f) => f.passed === 0 && f.flash === 0));
  const still = await clearedHashes(tool);
  check('with still, the cleared screen with a new best is the same pixels a second apart', new Set(still).size === 1 && (await read(() => sluice.run.quicker)) === true, `${new Set(still).size} pictures in five`);
  await read(() => localStorage.removeItem('sluice.settings.v1'));
  await read(() => localStorage.removeItem('sluice.save.v2'));
  await reload(tool);

  // With full: the same run shakes, lurches and is passed the shake as it was.
  await page.keyboard.press('Space');
  await tool.teleport(start.x, start.y - 80);
  const fallFull = await FRAMES(read, 60);
  await read(() => sluice.camera.event({ type: 'splash', speed: 280 }, sluice.game));
  const splashFull = await FRAMES(read, 30);
  await tool.teleport(exit.x + 4, exit.y + 10);
  const winFull = await FRAMES(read, 60);
  const allFull = [...fallFull, ...splashFull, ...winFull];
  check('with full, the view is moved off its follow and the post pass is passed the camera\'s shake whole', allFull.filter((f) => f.vx !== f.fx || f.vy !== f.fy).length > 5 && allFull.every((f) => f.passed === f.shake && f.flash === 1) && allFull.some((f) => f.passed > 0.3));
  const blinking = await clearedHashes(tool);
  check('with full, the cleared screen with a new best still blinks', new Set(blinking).size > 1 && (await read(() => sluice.run.quicker)) === true, `${new Set(blinking).size} pictures in five`);

  // The setting changed while paused in the middle of a shake. R on the cleared screen is AGAIN.
  await waitShell(tool, 1.5);
  await page.keyboard.press('KeyR');
  await read(() => localStorage.removeItem('sluice.settings.v1'));
  await tool.teleport(start.x, start.y);
  await tool.waitGame(0.5);
  await read(async () => {
    sluice.camera.event({ type: 'land', speed: 280 }, sluice.game);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    sluice.pause();
  });
  const before = await FRAMES(read, 10);
  await page.keyboard.press('KeyO');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const after = await FRAMES(read, 2);
  check('paused in the middle of a shake, the view stands off its follow', before.every((f) => f.state === 'paused' && f.vy !== f.fy && f.oy === before[0].oy), JSON.stringify(before[0]));
  check('the setting changed to still while paused stops the shake at the next frame', (await st()).motion === 'still' && after.every((f) => f.ox === 0 && f.oy === 0 && f.vx === f.fx && f.vy === f.fy && f.passed === 0), JSON.stringify(after[0]));
  check('no errors on a desk', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

{
  // Going under: the post pass is handed how far under the player is (the tint) whole, and the motion
  // its wobble and colour split under water are multiplied by. There is no water in dry mode, so the
  // player is put under by hand, paused, where the game does not step to dry them off.
  const tool = await open({ mode: 'dry' });
  const { read } = tool;
  const handed = {};
  for (const motion of ['full', 'less', 'still']) {
    await read((m) => localStorage.setItem('sluice.settings.v1', JSON.stringify({ v: 1, motion: m, picture: 'auto', sound: 'on' })), motion);
    await reload(tool);
    handed[motion] = await read(async () => {
      sluice.pause();
      sluice.game.player.wet = 1;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { ...sluice.passed, setting: sluice.settings.motion };
    });
  }
  const said = Object.entries(handed).map(([m, p]) => `${m}: wet ${p.wet}, motion ${p.motion}`).join('; ');
  check('under water, the post pass is handed the tint whole at every motion, and the motion for its wobble and colour split', ['full', 'less', 'still'].every((m) => handed[m].setting === m && handed[m].wet === 1) && handed.full.motion === 1 && handed.less.motion === 0.5 && handed.still.motion === 0, said);
  await read(() => localStorage.clear());
  check('no errors going under', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

{
  // The keys, on a desk: given on the settings screen, answered in play, refused and said so.
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await reload(tool);
  const st = () => read(() => sluice.settings);
  const press = async (...codes) => {
    for (const c of codes) await page.keyboard.press(c);
  };
  await press('KeyO', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  let s = await st();
  check('Enter on the controls line opens the list of controls', s.controls && s.controls.row === 0 && !s.controls.waiting, JSON.stringify(s.controls));
  const listHash = await hudHash(read);
  await press('ArrowDown', 'ArrowDown', 'ArrowRight', 'Enter');
  s = await st();
  check('the jet\'s second slot chosen, Enter waits for a key', s.controls.row === 2 && s.controls.slot === 1 && s.controls.waiting);
  await press('KeyK');
  s = await st();
  check('the key pressed is given to it, in place of W, and kept', same(s.keys.jet, ['ArrowUp', 'KeyK', 'Space']) && !s.controls.waiting && JSON.parse(await read(() => localStorage.getItem('sluice.settings.v1'))).keys.jet.join() === 'ArrowUp,KeyK,Space', JSON.stringify(s.keys));
  const refusedSaid = [];
  for (const code of ['Escape', 'Backquote', 'KeyO', 'KeyP', 'KeyR', 'KeyM', 'KeyF', 'KeyN', 'Enter']) {
    await press('Enter');
    const before = await hudHash(read);
    await press(code);
    s = await st();
    const after = await hudHash(read);
    refusedSaid.push({ code, ok: s.controls?.said === code && !s.controls.waiting && same(s.keys.jet, ['ArrowUp', 'KeyK', 'Space']) && s.open && before !== after && (await read(() => sluice.shell.state)) === 'title' });
  }
  const panelShown = await read(() => !!document.querySelector('[data-panel], #panel, .panel'));
  check('each kept key is refused there, the list says so, and none does its own work', refusedSaid.every((r) => r.ok) && !panelShown && (await st()).sound === 'on', refusedSaid.filter((r) => !r.ok).map((r) => r.code).join(', ') || 'all nine');
  if (shots) await tool.shot(`${shots}/controls-refused-960.png`);
  await press('ArrowUp', 'ArrowLeft', 'Enter', 'KeyK');
  s = await st();
  check('a key given to another control swaps with it', same(s.keys.right, ['KeyK', 'KeyD']) && same(s.keys.jet, ['ArrowUp', 'ArrowRight', 'Space']), JSON.stringify(s.keys));
  await press('ArrowDown', 'ArrowDown', 'Enter', 'KeyQ', 'ArrowRight', 'Enter', 'KeyE');
  s = await st();
  check('down the list is the fourth control, the down burn, and two keys of the player\'s to it', same(s.keys.down, ['KeyQ', 'KeyE']) && s.controls.row === 3, JSON.stringify(s.keys.down));
  await press('ArrowRight', 'Enter', 'KeyZ');
  s = await st();
  check('and the empty third slot given a third', same(s.keys.down, ['KeyQ', 'KeyE', 'KeyZ']), JSON.stringify(s.keys.down));
  await press('ArrowDown', 'Enter', 'KeyV');
  s = await st();
  check('the fifth row is the placing control, X and Shift to begin with, and a third key given to it', s.controls.row === 4 && same(s.keys.place, ['KeyX', 'ShiftLeft', 'KeyV']) && same(s.keys.down, ['KeyQ', 'KeyE', 'KeyZ']), JSON.stringify(s.keys.place));
  await press('ArrowDown', 'Enter', 'KeyN');
  s = await st();
  check('there is no row past it, and a kept key given it is refused', s.controls.row === 4 && s.controls.said === 'KeyN' && same(s.keys.place, ['KeyX', 'ShiftLeft', 'KeyV']), JSON.stringify(s.controls));
  if (shots) await tool.shot(`${shots}/controls-960.png`);
  check('the list was drawn, and changed as keys were given', listHash !== (await hudHash(read)));
  await press('Escape');
  check('Escape leaves the list for the settings, still open', (await st()).open && !(await st()).controls);
  await press('Escape', 'Space');
  // In play: the new keys answer, the old ones do not.
  const holds = async (code) => {
    await page.keyboard.down(code);
    await page.waitForTimeout(60);
    const h = await read(() => sluice.held);
    await page.keyboard.up(code);
    await page.waitForTimeout(60);
    return Object.keys(h).filter((k) => h[k]).join('+') || 'nothing';
  };
  const answers = { KeyK: await holds('KeyK'), ArrowRight: await holds('ArrowRight'), KeyQ: await holds('KeyQ'), KeyE: await holds('KeyE'), KeyZ: await holds('KeyZ'), KeyX: await holds('KeyX'), ShiftLeft: await holds('ShiftLeft'), KeyV: await holds('KeyV'), KeyW: await holds('KeyW'), Space: await holds('Space'), ArrowUp: await holds('ArrowUp'), KeyG: await holds('KeyG'), ArrowDown: await holds('ArrowDown'), KeyS: await holds('KeyS') };
  check('in play the game answers the new keys and no longer the old, and the placing control is answered by X, Shift and its third key', answers.KeyK === 'right' && answers.ArrowRight === 'jet' && answers.KeyQ === 'down' && answers.KeyE === 'down' && answers.KeyZ === 'down' && answers.KeyX === 'place' && answers.ShiftLeft === 'place' && answers.KeyV === 'place' && answers.KeyW === 'nothing' && answers.Space === 'jet' && answers.ArrowUp === 'jet', JSON.stringify(answers));
  check('and the keys the down burn had are answered no more', answers.KeyG === 'nothing' && answers.ArrowDown === 'nothing' && answers.KeyS === 'nothing', JSON.stringify(answers));
  await page.keyboard.down('KeyQ');
  await page.keyboard.down('KeyE');
  await page.keyboard.up('KeyQ');
  await page.waitForTimeout(60);
  const oneOfTwo = (await read(() => sluice.held)).down;
  await page.keyboard.up('KeyE');
  check("both of a control's keys held, one let go leaves it held", oneOfTwo === true && (await read(() => sluice.held)).down === false);
  await reload(tool);
  check('the keys are kept across a reload', same((await st()).keys.down, ['KeyQ', 'KeyE', 'KeyZ']) && (await holds('KeyQ')) === 'down');
  // Enter starts the game from the title, and the settings are opened from the pause.
  await press('Enter', 'KeyP', 'KeyO');
  check('a tap on put back puts the keys back too', (await tap(tool, (t) => t.on.settings === 'putBack')) && same((await st()).keys, KEYS));
  // Escape leaves the settings for the pause, and Escape again goes on.
  await press('Escape', 'Escape');
  check('and the old keys answer again, W among them', (await holds('Space')) === 'jet' && (await holds('KeyW')) === 'jet' && (await holds('KeyK')) === 'nothing' && (await holds('ArrowDown')) === 'down' && (await holds('ShiftRight')) === 'place' && (await holds('KeyV')) === 'nothing');
  await read(() => localStorage.setItem('sluice.settings.v1', JSON.stringify({ v: 1, motion: 'less', keys: { left: ['KeyA'], right: ['KeyA'], jet: ['KeyW'], freeze: ['KeyX'] } })));
  await reload(tool);
  s = await st();
  check('a damaged map in the page is the default map, the rest still read', same(s.keys, KEYS) && s.motion === 'less', JSON.stringify(s.keys));
  await read(() => localStorage.setItem('sluice.settings.v1', JSON.stringify({ v: 1, motion: 'still', keys: { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], freeze: ['KeyX', 'ShiftLeft'], down: ['KeyK'] } })));
  await reload(tool);
  s = await st();
  check('a map kept with the freeze tool\'s keys in it is read in the page with the others kept, and the placing control has those keys', same(s.keys, { left: ['KeyJ'], right: ['KeyL'], jet: ['KeyI'], down: ['KeyK'], place: ['KeyX', 'ShiftLeft'] }) && s.motion === 'still' && (await holds('KeyX')) === 'place' && (await holds('KeyK')) === 'down', JSON.stringify(s.keys));
  check('no errors with the keys', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

{
  // On a phone, by touch, from the title and from the pause.
  const tool = await open({ mode: 'dry', title: true, viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await reload(tool);
  const st = () => read(() => sluice.settings);
  check('on a phone, a tap on the title\'s entry opens the settings', (await tap(tool, (t) => t.on.settings === 'open', true)) && (await st()).open && (await read(() => sluice.shell.state)) === 'title');
  check('on a phone only touched, there is no controls line', !(await targetOf(tool, (t) => t.on.settings === 'controls')) && (await st()).shown === false);
  check('on a phone, a tap on a choice sets it', (await tap(tool, (t) => t.on.settings?.name === 'motion' && t.on.settings.to === 'less', true)) && (await st()).motion === 'less');
  check('on a phone, a tap on back goes back to the title', (await tap(tool, (t) => t.on.settings === 'back', true)) && !(await st()).open && (await read(() => sluice.shell.state)) === 'title');
  // Level one's button on the title starts it; then the pause button pauses it.
  check('on a phone, a tap on level one starts it', (await tap(tool, (t) => t.on.level === 0, true)) && (await read(() => sluice.shell.state)) === 'playing');
  const box = await page.locator('[data-tap="pause"]').boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('on a phone, a tap on the pause\'s entry opens the settings', (await read(() => sluice.shell.state)) === 'paused' && (await tap(tool, (t) => t.on.settings === 'open', true)) && (await st()).from === 'paused');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('on a phone, the pause button does not go on from under the settings', (await st()).open && (await read(() => sluice.shell.state)) === 'paused');
  check('on a phone, a tap on back goes back to the pause', (await tap(tool, (t) => t.on.settings === 'back', true)) && !(await st()).open && (await read(() => sluice.shell.state)) === 'paused');
  await reload(tool);
  check('on a phone, the setting is kept across a reload', (await st()).motion === 'less');
  await page.keyboard.press('KeyO');
  check('on a phone with a key pressed, the controls line is shown, and a tap opens the list', !!(await targetOf(tool, (t) => t.on.settings === 'controls')) && (await tap(tool, (t) => t.on.settings === 'controls', true)) && !!(await st()).controls);
  check('and a tap on a slot waits for a key', (await tap(tool, (t) => t.on.settings?.control === 'jet' && t.on.settings.slot === 0, true)) && (await st()).controls.waiting);
  await page.keyboard.press('KeyJ');
  check('which is given to it', same((await st()).keys.jet, ['KeyJ', 'KeyW', 'Space']));
  if (shots) await tool.shot(`${shots}/controls-844x390.png`);
  check('no errors on a phone', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log("-- the curtain and the last screen (Sluice cleared), with motion still and full");
for (const motion of ['still', 'full']) {
  const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true, context: motion === 'still' ? { reducedMotion: 'reduce' } : {} });
  const { read } = tool;
  await read(() => localStorage.clear());
  await reload(tool);
  await tool.waitGame(0.3);
  const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  // The view as every frame from the win on leaves it, kept in the page: a look from here lands on one frame in three or four, and the frame
  // of the win itself is the one a cut can be late by.
  await read(() => {
    window.__views = [];
    const tick = () => {
      if (sluice.shell.state !== 'playing' && sluice.curtain) window.__views.push({ state: sluice.shell.state, x: sluice.camera.x, y: sluice.camera.y, to: sluice.curtain.y });
      if (window.__views.length < 12) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await tool.teleport(exit.x + 4, exit.y + 10);
  // The foot is the exit's own place, not a look at the view after the set-down: the win comes a step after it, and with still the view is cut in
  // that step, so a look 20 ms late read the end of the climb as the foot (y 5 for 1,164.5) and the check under it failed with nothing wrong.
  const foot = { x: exit.x, y: exit.y };
  await tool.waitFor(() => sluice.shell.state !== 'playing', 3);
  if (motion === 'still') {
    await tool.page.waitForFunction(() => window.__views.length >= 12, null, { timeout: 5000 }).catch(() => {});
    const views = await read(() => window.__views);
    const late = views.filter((v) => v.state !== 'cleared' || Math.abs(v.y - v.to) > 0.01);
    check('with still the cut is made in the frame of the win: no frame of the cleared screen leaves the view anywhere but the end of the climb', views.length === 12 && late.length === 0, `${late.length} of ${views.length} frames elsewhere; the first three at y ${views.slice(0, 3).map((v) => v.y).join(', ')}`);
  }
  const view = () => read(() => ({ state: sluice.shell.state, x: sluice.camera.x, y: sluice.camera.y, curtain: sluice.curtain, motion: sluice.settings.motion }));
  const first = await view();
  if (motion === 'still') {
    // A cut: the last screen at the win, the view at the end at once, and the readouts' pixels stand.
    check('with still there is no curtain: the win is the cleared screen, the view at the end of the climb at once', first.motion === 'still' && first.state === 'cleared' && first.curtain && first.y < foot.y - 1000 && first.curtain.t === first.curtain.of, JSON.stringify({ foot, first }));
    const hashes = await clearedHashes(tool);
    const sure = await read(() => ({ last: !!sluice.run.last, quicker: sluice.run.quicker }));
    check('with still, the last screen is the same pixels a second apart, the view standing at the end: the figures stand at their values and nothing blinks', new Set(hashes).size === 1 && sure.last && sure.quicker === true && Math.abs((await view()).y - first.y) < 0.01, `${new Set(hashes).size} pictures in five`);
  } else {
    // The climb moves the view; and after a skip the last screen counts up and its new best blinks.
    await tool.page.waitForTimeout(500);
    const second = await view();
    check('with full the win is the curtain and the view moves', first.motion === 'full' && first.state === 'curtain' && second.y < first.y - 0.5, JSON.stringify({ first, second }));
    await waitShell(tool, 1.4 + 0.2);
    await tool.page.keyboard.press('Enter');
    const early = [];
    for (let i = 0; i < 5; i++) {
      early.push(await hudHash(read));
      await tool.page.waitForTimeout(120);
    }
    const after = await view();
    check('with full, skipped, the last screen moves (its figures count up and its new best blinks) over the view at the end', after.state === 'cleared' && new Set(early).size > 1, `${after.state}; ${new Set(early).size} pictures in five`);
  }
  check(`no errors in the curtain with ${motion}`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log("-- the hint's plate, card and marker (plans/hints.md, part 2b)");
{
  // `drawHint` handed a context that notes every rectangle with its colour and its alpha, at a clock and a motion.
  const picture = (state, clock, motion, extra = {}) => {
    const out = [];
    const ctx = {
      canvas: { width: 480, height: 270 },
      fillStyle: '',
      globalAlpha: 1,
      save() {},
      restore() {},
      fillRect: (x, y, w, h) => out.push(`${x},${y},${w},${h},${ctx.fillStyle},${ctx.globalAlpha}`),
    };
    const hint = { offered: true, asked: false, step: null, card: null, view: { x: 0, y: 0 }, look: HINT, out: {}, ...state };
    drawHint(ctx, { hint, clock, motion, touch: false, controls: null, ...extra }, HUD, []);
    return { out, drawn: hint.out };
  };
  const entry = entryFor('valve').entry;
  const asked = { asked: true, step: { box: { x: 200, y: 120, w: 16, h: 16 } }, card: { entry, age: 3 } };
  const key = (p) => p.out.join('|');
  // The plate pulses with motion and stands with none.
  check('the plate, at full motion, pulses on the shell\'s clock', key(picture({}, 0, 1)) !== key(picture({}, 0.6, 1)));
  check('the plate, with motion still, stands: the same at any clock', key(picture({}, 0, 0)) === key(picture({}, 0.6, 0)) && key(picture({}, 0, 0)) === key(picture({}, 17.3, 0)));
  const rim = (motion) => Math.min(...picture({}, 0.5 / HINT.pulseRate, motion).out.map((r) => r.split(',')).filter((r) => r[4].startsWith('rgba(255')).map((r) => Number(r[7].replace(')', ''))));
  check('and its rim is dimmed at the beat by `HINT.pulse` of its brightness at full motion, by half of that at half, and not at all with none', Math.abs(rim(1) - (1 - HINT.pulse)) < 0.01 && Math.abs(rim(0.5) - (1 - HINT.pulse / 2)) < 0.01 && rim(0) === 1, `${rim(1)}, ${rim(0.5)}, ${rim(0)}`);
  // The marker bobs with motion and stands with none.
  const bob = (clock, motion) => picture(asked, clock, motion).out.join('|');
  check('the marker, at full motion, bobs on the shell\'s clock', bob(0, 1) !== bob(0.25 / HINT.bobRate, 1));
  check('the marker, with motion still, stands: the same at any clock, bar the lesson in the card (which is the picture\'s and moves)', [0.25, 0.75, 3.3].every((q) => picture({ ...asked, card: null }, 0, 0).out.join('|') === picture({ ...asked, card: null }, q / HINT.bobRate, 0).out.join('|')) && picture({ ...asked, card: null }, 0.25 / HINT.bobRate, 1).out.join('|') !== picture({ ...asked, card: null }, 0, 1).out.join('|'));
  check('and its place is the same at any clock, whatever the motion', same(picture(asked, 0, 1).drawn.at, picture(asked, 1.1, 1).drawn.at) && same(picture(asked, 0, 1).drawn.at, picture(asked, 0, 0).drawn.at));
  // The card cuts with motion still and fades with it.
  const fading = { ...asked, card: { entry, age: HINT.cardFor - HINT.fade / 2 } };
  const alphas = (state, motion) => new Set(picture(state, 0, motion).out.map((r) => r.split(',').at(-1)));
  check('the card fades over `HINT.fade` at full motion (its alpha is under 1)', [...alphas(fading, 1)].some((a) => Number(a) < 1), [...alphas(fading, 1)].join());
  check('and with motion still it does not fade: it is whole until it is cut', [...alphas(fading, 0)].every((a) => a === '1'), [...alphas(fading, 0)].join());
  // Every entry of the guide, in each way of playing, makes a card that fits: on the screen, centred, clear of the readouts' band and of a phone's buttons.
  {
    const bad = [];
    let widest = 0;
    let tallest = 0;
    for (const c of CHAPTERS) {
      for (const e of c.entries) {
        for (const show of ['keys', 'pad', 'thumbs']) {
          const box = picture({ ...asked, card: { entry: e, age: 1 } }, 0, 1, { controls: { show, caps: {} }, touch: show === 'thumbs' }).drawn.cardBox;
          widest = Math.max(widest, box.w);
          tallest = Math.max(tallest, box.h);
          const keep = HUD.hintKeepOut.some((r) => box.x < r.x + r.w && r.x < box.x + box.w && box.y < r.y + r.h && r.y < box.y + box.h);
          if (box.x < 0 || box.x + box.w > 480 || box.y < HUD.cardY || Math.abs(box.x + box.w / 2 - 240) > 1 || keep) bad.push(`${e.say} ${show} ${JSON.stringify(box)}`);
        }
      }
    }
    check('every entry of the guide, in keys, pad and thumbs, makes a card that is centred, on the screen, under the readouts\' band and clear of a phone\'s buttons', bad.length === 0, bad.slice(0, 3).join('; ') || `the widest ${widest}, the tallest ${tallest}`);
  }
  // The arrow at the edge reads as the way it points, at any slant: its filled pixels lie along that way (their long axis within 15 degrees of it, and
  // a quarter as long again as wide or more, by their spread each way), narrow at the front and wide at the back. A triangle nearly as wide as it is
  // long has three corners alike and its longest side reads as its base: seen on Coldstore, 2026-12-04, the place down and to the right and the arrow,
  // 8 long and 10 wide, a pyramid that pointed up (its spread 0.88 as long as wide, its long axis square to the way it pointed).
  {
    const bad = [];
    let least = Infinity;
    let most = 0;
    for (let a = 0; a < 360; a += 7.5) {
      const rad = (a * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const p = picture({ asked: true, step: { box: { x: 240 + ux * 900, y: 135 + uy * 900, w: 0, h: 0 } }, card: null }, 0, 0);
      const cells = [];
      for (const r of p.out.map((q) => q.split(','))) if (r[4] === C.yellow) for (let y = +r[1]; y < +r[1] + +r[3]; y++) for (let x = +r[0]; x < +r[0] + +r[2]; x++) cells.push([x + 0.5, y + 0.5]);
      if (p.drawn.marker !== 'edge' || cells.length < 12) {
        bad.push(`${a}: no arrow`);
        continue;
      }
      const mx = cells.reduce((n, c) => n + c[0], 0) / cells.length;
      const my = cells.reduce((n, c) => n + c[1], 0) / cells.length;
      const at = cells.map((c) => ({ f: (c[0] - mx) * ux + (c[1] - my) * uy, s: -(c[0] - mx) * uy + (c[1] - my) * ux }));
      const along = at.reduce((n, q) => n + q.f * q.f, 0);
      const across = at.reduce((n, q) => n + q.s * q.s, 0);
      const both = at.reduce((n, q) => n + q.f * q.s, 0);
      const long = Math.sqrt(along / across);
      const off = Math.abs((0.5 * Math.atan2(2 * both, along - across) * 180) / Math.PI);
      const wide = (list) => Math.max(...list.map((q) => q.s)) - Math.min(...list.map((q) => q.s));
      const front = wide(at.filter((q) => q.f > Math.max(...at.map((o) => o.f)) - 2));
      const back = wide(at.filter((q) => q.f < Math.min(...at.map((o) => o.f)) + 2));
      least = Math.min(least, long);
      most = Math.max(most, off);
      if (long < 1.25 || off > 15 || front * 2 > back) bad.push(`${a} degrees: ${long.toFixed(2)} as long as wide, its long axis ${off.toFixed(0)} degrees off, ${front.toFixed(1)} wide at the front and ${back.toFixed(1)} at the back`);
    }
    check('the arrow at the edge reads as the way it points, all the way round: longer than wide along that way, narrow at the front, wide at the back', bad.length === 0, bad.slice(0, 3).join('; ') || `the least ${least.toFixed(2)} as long as wide, its long axis ${most.toFixed(1)} degrees off at the most`);
  }
  check('and gone at `HINT.cardFor`, whatever the motion', picture({ ...asked, card: { entry, age: HINT.cardFor } }, 0, 1).drawn.card !== true && picture({ ...asked, card: { entry, age: HINT.cardFor } }, 0, 0).drawn.card !== true);
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
