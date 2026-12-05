// Holds the tuning panel, in a real page in mode `dry`, which needs no GPU at all: that it
// opens and closes, lists every number in every knob object, changes the live game, keeps
// what was changed for the next visit on which it is opened (and only then), reads back
// rubbish without harm, resets to the files' values, copies exactly what changed, keeps the
// keys typed into it from the game, and will not change what must not change while running.
//
//   node tools/panel.mjs        about half a minute
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { open } from './browser.mjs';
import { T } from '../src/tuning.js';
import { CAM } from '../src/camera.js';
import { LIGHTS } from '../src/lights.js';
import { gpuLine, liquidLine } from '../src/panel.js';

// The key the panel keeps its changes under, said here rather than imported, so that a panel
// that lost or renamed it fails here instead of passing against itself.
const STORE = 'sluice.panel.v1';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// The files' own values, as Node reads them, which nothing in the page can have changed.
const FILE = { gravity: T.gravity, maxFall: T.maxFall, step: T.step, ease: CAM.ease, lampRgb: [...LIGHTS.lamp.rgb] };

const tool = await open({ mode: 'dry' });
const { page, read } = tool;
// A control that is not there fails the check in seconds, not after half a minute.
page.setDefaultTimeout(5000);
const asked = [];
page.on('request', (r) => r.url().includes('/src/panel.js') && asked.push(r.url()));
const base = new URL(page.url());
const visit = async (panel) => {
  const url = new URL(base.href);
  url.search = `?dry&play&quality=2${panel ? '&panel' : ''}`;
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  if (panel) await page.waitForSelector('#sluice-panel', { timeout: 10000 }).catch(() => {});
};
const mounted = () => read(() => !!document.querySelector('#sluice-panel'));
// A control is reached as a person would reach it: the groups it is folded into are opened first.
const unfold = (sel) =>
  read((sel) => {
    for (let d = document.querySelector(sel)?.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  }, sel);
const at = async (sel) => {
  await unfold(sel);
  return page.locator(sel);
};
const box = (id) => at(`#sluice-panel input[type=number][data-path="${id}"]`);
const slider = (id) => at(`#sluice-panel input[type=range][data-for="${id}"]`);
const resetOf = (id) => at(`#sluice-panel [data-reset="${id}"]`);
const live = (id) =>
  read(async (id) => {
    const mods = { game: 'tuning', sparks: 'fx', camera: 'camera', hint: 'hints', lights: 'lights', lens: 'post', sound: 'sound', picture: 'draw' };
    const names = { game: 'T', sparks: 'FX', camera: 'CAM', hint: 'HINT', lights: 'LIGHTS', lens: 'P', sound: 'S', picture: 'DRAW' };
    const [mod, ...path] = id.split('.');
    let v = mod === 'rules' ? (await import('/src/game.js')).ruleKnobs() : (await import(`/src/${mods[mod]}.js`))[names[mod]];
    for (const p of path) v = v[p];
    return v;
  }, id);
const stored = () => read((key) => localStorage.getItem(key), STORE);
const setStored = (text) => read(([key, text]) => localStorage.setItem(key, text), [STORE, text]);
// The player let fall from high in the air for half a second of the game's clock: how far they went.
const fall = async () => {
  const at = await read(() => ({ x: sluice.game.level.start.x, y: sluice.game.level.start.y - 70 }));
  await tool.teleport(at.x, at.y);
  await tool.waitGame(0.5);
  return (await read(() => sluice.game.player.y)) - at.y;
};

console.log('-- opening and closing');
await tool.page.waitForTimeout(500);
check('without ?panel or the backtick there is no panel, and its module is never fetched', !(await mounted()) && asked.length === 0);
await page.keyboard.press('Backquote');
await page.waitForSelector('#sluice-panel', { timeout: 10000 }).catch(() => {});
check('the backtick opens it', (await mounted()) && asked.length === 1);
await page.keyboard.press('Backquote');
await page.waitForTimeout(200);
check('the backtick again closes it, style and all', !(await mounted()) && !(await read(() => !!document.querySelector('#sluice-panel-style'))));
await visit(true);
check('?panel opens it from the start', await mounted());
await page.keyboard.press('Backquote');
await page.waitForTimeout(200);
check('and the backtick closes that one too', !(await mounted()));
await page.keyboard.press('Backquote');
await page.waitForSelector('#sluice-panel', { timeout: 10000 }).catch(() => {});

console.log('-- every number, listed');
{
  // Counted here by walking every path to a number, which is what the panel is to list: a
  // row of numbers is one number for each place in it, and an object reached by two paths is
  // counted under both.
  const got = await read(async () => {
    const files = { game: ['tuning', 'T'], sparks: ['fx', 'FX'], camera: ['camera', 'CAM'], curtain: ['curtain', 'CURTAIN'], hint: ['hints', 'HINT'], lights: ['lights', 'LIGHTS'], lens: ['post', 'P'], sound: ['sound', 'S'], picture: ['draw', 'DRAW'] };
    const want = [];
    const walk = (v, path) => {
      if (typeof v === 'number') want.push(path);
      else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
    };
    for (const [mod, [file, name]] of Object.entries(files)) walk((await import(`/src/${file}.js`))[name], mod);
    // The rules' numbers are each kind's, gathered.
    walk((await import('/src/game.js')).ruleKnobs(), 'rules');
    const shown = [...document.querySelectorAll('#sluice-panel input[type=number][data-path]')].map((el) => el.dataset.path);
    const fixed = [...document.querySelectorAll('#sluice-panel input[type=number][data-path]:disabled')].map((el) => el.dataset.path);
    const per = {};
    for (const id of want) {
      const m = id.split('.')[0];
      per[m] = per[m] ?? { want: 0, shown: 0, fixed: 0 };
      per[m].want++;
    }
    for (const id of shown) per[id.split('.')[0]].shown++;
    for (const id of fixed) per[id.split('.')[0]].fixed++;
    const s = new Set(shown);
    return { want: want.length, shown: shown.length, missing: want.filter((id) => !s.has(id)), extra: shown.filter((id) => !want.includes(id)), per, groups: document.querySelectorAll('#sluice-panel details').length, open: document.querySelectorAll('#sluice-panel details[open]').length };
  });
  for (const [m, n] of Object.entries(got.per)) console.log(`     ${m.padEnd(8)} ${String(n.want).padStart(4)} numbers, ${String(n.shown).padStart(4)} shown, ${String(n.fixed).padStart(3)} read-only`);
  check('every number in every knob object has a control, and nothing else does', got.want > 0 && got.want === got.shown && got.missing.length === 0 && got.extra.length === 0, `${got.shown} of ${got.want}; missing ${got.missing.slice(0, 5).join(', ')}; extra ${got.extra.slice(0, 5).join(', ')}`);
  check('grouped by module and by object, and all folded shut', got.groups >= 8 + 10 && got.open === 0, `${got.groups} groups, ${got.open} open`);
  const rules = ['rules.heat.near', 'rules.heat.cool', 'rules.tip.full', 'rules.tip.lean.2', 'rules.swing.swing', 'rules.gifts.twin.fuelSeconds', 'rules.magnet.reach', 'rules.pickup.reach'];
  const listed = await read(() => [...document.querySelectorAll('#sluice-panel input[type=number][data-path^="rules."]')].map((el) => el.dataset.path));
  check('the rules lend their numbers to a group of their own: the melting, the tipper, the flap, the gifts, the magnet', rules.every((id) => listed.includes(id)), `${listed.length} of them`);
}

console.log("-- the hint's numbers (plans/hints.md, part 2b)");
{
  const ids = ['hint.after', 'hint.cardFor', 'hint.fade', 'hint.pulse', 'hint.pulseRate', 'hint.bob', 'hint.bobRate'];
  const listed = await read(() => [...document.querySelectorAll('#sluice-panel input[type=number][data-path^="hint."]')].map((el) => el.dataset.path));
  check('the hint\'s numbers are listed', ids.every((id) => listed.includes(id)), `${listed.length} of them`);
  await (await box('hint.cardFor')).fill('7');
  check('typing 7 for hint.cardFor sets the live HINT.cardFor at once, and its reset puts it back', (await live('hint.cardFor')) === 7 && ((await (await resetOf('hint.cardFor')).click(), await live('hint.cardFor')) === 12));
}

console.log('-- a rule\'s number changes the live rule');
{
  await (await box('rules.magnet.reach')).fill('70');
  const reach = await read(async () => (await import('/src/parts/gem.js')).MAGNET.reach);
  check('typing 70 for rules.magnet.reach sets the gem rule\'s own MAGNET.reach at once', reach === 70 && (await live('rules.magnet.reach')) === 70, String(reach));
  await (await resetOf('rules.magnet.reach')).click();
  check('and it is put back by its reset', (await read(async () => (await import('/src/parts/gem.js')).MAGNET.reach)) === 44);
}

console.log('-- a control changes the live game');
{
  await read((key) => localStorage.removeItem(key), STORE);
  const before = await fall();
  await (await box('game.gravity')).fill('0');
  const now = await live('game.gravity');
  const floated = await fall();
  check('typing 0 for game.gravity sets the live T.gravity at once', now === 0 && (await read(() => sluice.tuning.gravity)) === 0, String(now));
  check('and the player, let go in the air, no longer falls', before > 20 && Math.abs(floated) < 0.5, `fell ${before.toFixed(1)}px before, ${floated.toFixed(1)}px with no gravity`);
  await (await slider('camera.ease')).fill('14');
  check('a slider changes its knob too', (await live('camera.ease')) === 14 && (await (await box('camera.ease')).inputValue()) === '14');
  await (await resetOf('game.gravity')).click();
  await (await resetOf('camera.ease')).click();
  const again = await fall();
  check('reset gives back the file’s value, and the player falls as before', (await live('game.gravity')) === FILE.gravity && (await live('camera.ease')) === FILE.ease && again > 20, `gravity ${await live('game.gravity')}, fell ${again.toFixed(1)}px`);
}

console.log('-- kept for the next visit on which the panel is opened');
{
  await (await box('game.gravity')).fill('900');
  await (await box('lights.lamp.rgb.1')).fill('0.5');
  const kept = JSON.parse((await stored()) ?? 'null');
  check('the change is kept under its own key, only what changed', kept?.v === 1 && Object.keys(kept.set).sort().join() === 'game.gravity,lights.lamp.rgb.1' && kept.set['game.gravity'] === 900, JSON.stringify(kept));
  await visit(true);
  check('a reload with the panel puts it back, in the game and in the control', (await live('game.gravity')) === 900 && (await live('lights.lamp.rgb.1')) === 0.5 && (await (await box('game.gravity')).inputValue()) === '900');
  const fetched = asked.length;
  await visit(false);
  check('a reload without the panel leaves the files’ values, and never fetches it', (await live('game.gravity')) === FILE.gravity && (await live('lights.lamp.rgb.1')) === FILE.lampRgb[1] && asked.length === fetched && !(await mounted()));
  await page.keyboard.press('Backquote');
  await page.waitForSelector('#sluice-panel', { timeout: 10000 }).catch(() => {});
  check('opening it later on that visit puts the change back then', (await live('game.gravity')) === 900);
  await (await resetOf('game.gravity')).click();
  check('reset restores the file’s value, and forgets the change', (await live('game.gravity')) === FILE.gravity && !(JSON.parse(await stored()).set['game.gravity'] !== undefined));
  await (await box('game.maxFall')).fill('333');
  await page.locator('[data-act="reset-all"]').click();
  check('reset all restores every one and keeps nothing', (await live('game.maxFall')) === FILE.maxFall && (await live('lights.lamp.rgb.1')) === FILE.lampRgb[1] && Object.keys(JSON.parse(await stored()).set).length === 0);
}

console.log('-- rubbish in storage');
{
  const zeros = `[${new Array(300000).fill(0).join(',')}]`;
  const many = JSON.stringify({ v: 1, set: Object.fromEntries(Array.from({ length: 10000 }, (_, i) => [`game.x${i}`, i])) });
  const mixed =
    '{"v":1,"set":{"game.nope":3,"nope.gravity":1,"game.gravity":"900","game.thrust":null,"game.maxRun":1e400,"game.maxRise":"NaN","lights.lamp.rgb":[1,2,3],' +
    '"game.step":0.5,"game.substeps":2.5,"__proto__":{"polluted":1},"constructor.prototype.polluted":1,"lights.lamp":{"radius":5},"game.maxFall":300}}';
  const cases = [
    ['not JSON', 'not json {'],
    ['an array', '[1,2,3]'],
    ['null', 'null'],
    ['another version', '{"v":2,"set":{"game.gravity":900}}'],
    ['a set that is an array', '{"v":1,"set":[900]}'],
    ['a huge array', `{"v":1,"set":{"game.gravity":${zeros}}}`],
    ['a huge array alone', zeros],
    ['ten thousand entries', many],
  ];
  for (const [name, text] of cases) {
    await setStored(text);
    await visit(true);
    const ok = (await mounted()) && (await live('game.gravity')) === FILE.gravity && tool.errors.length === 0;
    check(`${name}: dropped, and the panel opens with no errors`, ok, tool.errors.slice(-2).join(' | '));
  }
  await setStored(mixed);
  await visit(true);
  const after = await read(() => ({ polluted: {}.polluted, step: sluice.tuning.step, thrust: sluice.tuning.thrust, maxRun: sluice.tuning.maxRun, maxRise: sluice.tuning.maxRise, substeps: sluice.tuning.substeps }));
  check(
    'a missing path, a string, null, Infinity, "NaN", a whole row, a read-only knob, a fraction for a count and __proto__ are each dropped',
    (await live('game.gravity')) === FILE.gravity && after.thrust === T.thrust && after.maxRun === T.maxRun && after.maxRise === T.maxRise && after.step === FILE.step && after.substeps === T.substeps && after.polluted === undefined && (await live('lights.lamp.rgb.0')) === FILE.lampRgb[0],
    JSON.stringify(after),
  );
  check('while the one good entry among them is applied', (await live('game.maxFall')) === 300);
  check('and the record is written again without the rubbish', (await stored()) === '{"v":1,"set":{"game.maxFall":300}}', await stored());
  // A record kept while the game had a freeze tool names knobs that are gone: the panel opens, the
  // knobs that are still there are applied, and the record is written again without the others.
  await setStored('{"v":1,"set":{"rules.freeze.charges":2,"rules.freeze.lasts":30,"rules.freeze.margin":1,"game.maxFall":300}}');
  await visit(true);
  check('a record naming rules.freeze.* opens the panel, with its other knob applied and the gone ones dropped', (await mounted()) && (await live('game.maxFall')) === 300 && (await stored()) === '{"v":1,"set":{"game.maxFall":300}}' && tool.errors.length === 0, `${await stored()}; ${tool.errors.slice(-2).join(' | ')}`);
  check('no errors on the console', tool.errors.length === 0, tool.errors.join(' | '));
  await page.locator('[data-act="reset-all"]').click();
}

console.log('-- the copied text');
{
  await (await box('game.gravity')).fill('600');
  await (await box('lights.lamp.rgb.1')).fill('0.5');
  await (await slider('camera.ease')).fill('9');
  // A value typed and then put back by hand is not a change.
  await (await box('game.thrust')).fill('1200');
  await (await box('game.thrust')).fill(String(T.thrust));
  await page.locator('[data-act="copy"]').click();
  const text = await page.locator('#sluice-panel textarea').inputValue();
  const lines = text.split('\n').filter((l) => l && !l.startsWith('//'));
  const want = [`gravity: 600,   // was ${FILE.gravity}`, `ease: 9,   // was ${FILE.ease}`, `lamp.rgb: [${FILE.lampRgb[0]}, 0.5, ${FILE.lampRgb[2]}],   // was [${FILE.lampRgb.join(', ')}]`];
  check('it names exactly the changed knobs, each new value beside the old', lines.length === 3 && want.every((w) => lines.includes(w)), JSON.stringify(lines));
  check('grouped under the file each is in', /\/\/ src\/tuning\.js, in T\ngravity/.test(text) && /\/\/ src\/camera\.js, in CAM\nease/.test(text) && /\/\/ src\/lights\.js, in LIGHTS\nlamp\.rgb/.test(text), JSON.stringify(text));
  await page.locator('[data-act="reset-all"]').click();
}

console.log('-- keys typed into the panel');
{
  await tool.teleport(...(await read(() => [sluice.game.level.start.x, sluice.game.level.start.y])));
  await tool.waitGame(0.6);
  const x0 = await read(() => sluice.game.player.x);
  const openBefore = await read(() => document.querySelectorAll('#sluice-panel details[open]').length);
  await page.locator('#sluice-panel input[type=search]').click();
  await page.keyboard.down('KeyD');
  await tool.waitGame(0.5);
  await page.keyboard.up('KeyD');
  // Read before anything else is typed: a restart typed next would put the player back where they were.
  const x1 = await read(() => sluice.game.player.x);
  check('a key held in the search box does not move the player', Math.abs(x1 - x0) < 0.01, `moved ${(x1 - x0).toFixed(2)}px`);
  const t0 = await read(() => sluice.game.time);
  await page.keyboard.type('rd pa');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  const state = await read(() => ({ shell: sluice.shell.state, time: sluice.game.time, x: sluice.game.player.x, typed: document.querySelector('#sluice-panel input[type=search]').value }));
  check('letters typed there restart nothing, pause nothing and go into the box', state.shell === 'playing' && state.time >= t0 && Math.abs(state.x - x1) < 0.01 && state.typed.endsWith('rd pa '), JSON.stringify(state));
  await page.locator('#sluice-panel input[type=search]').fill('gravity');
  const shown = await read(() => [...document.querySelectorAll('#sluice-panel .sp-knob')].filter((k) => k.offsetParent !== null).map((k) => k.dataset.row));
  check('the search box filters by name, and opens what it finds', shown.length >= 1 && shown.every((id) => id.toLowerCase().includes('gravity')) && shown.includes('game.gravity'), shown.join(', '));
  await page.locator('#sluice-panel input[type=search]').fill('');
  check('and clearing it folds the panel back as it was', (await read(() => document.querySelectorAll('#sluice-panel details[open]').length)) === openBefore);
  await page.keyboard.press('Escape');
  await page.keyboard.down('KeyD');
  await tool.waitGame(0.5);
  await page.keyboard.up('KeyD');
  const x2 = await read(() => sluice.game.player.x);
  check('once the box lets go of the keys, the same key moves the player', x2 - x1 > 5, `moved ${(x2 - x1).toFixed(1)}px`);
  // A press on the panel is the panel's: on the title it must not start the game.
  await visit(true);
  await page.goto(page.url().replace('&play', ''));
  await page.waitForSelector('#sluice-panel', { timeout: 10000 }).catch(() => {});
  await page.locator('#sluice-panel summary').first().click();
  check('a click on the panel over the title does not start the game', (await read(() => sluice.shell.state)) === 'title');
}

console.log("-- the GPU's time in the readout");
{
  check('the GPU\'s time is said beside the parts of it, and where there is none, why', gpuLine({ post: 1.234, liquid: 0.5 }) === 'gpu 1.73 ms (post 1.23, liquid 0.50)' && gpuLine({ none: 'not offered by this adapter' }) === 'gpu: not offered by this adapter');
  check('rubbish for the GPU\'s time is said as not timed', [null, undefined, {}, { post: NaN, liquid: 1 }, { none: 7 }, 'fast'].every((g) => gpuLine(g) === 'gpu: not timed'));
  check('what the liquid runs on is said, and how WebGL2 keeps its counts', liquidLine({ backend: 'webgpu', acc: null }) === 'liquid on WebGPU' && liquidLine({ backend: 'webgl2', acc: 'half' }) === 'liquid on WebGL2, counts half' && liquidLine(null) === 'liquid: none');
  check('rubbish for the liquid is said as not said', [undefined, {}, { backend: 'wet' }, 'fast'].every((l) => liquidLine(l) === 'liquid: not said') && liquidLine({ backend: 'webgl2', acc: 'quarter' }) === 'liquid on WebGL2');
  await tool.page.waitForTimeout(300);
  const figs = await read(() => document.querySelector('#sluice-panel .sp-figs')?.textContent ?? '');
  check('in dry mode the readout says there is no GPU to time, beside the frame and the steps', /frame [\d.]+ ms/.test(figs) && /steps [\d.]+ ms/.test(figs) && figs.includes('gpu: no GPU in dry mode') && figs.includes('liquid: none'), figs.replace(/\n/g, ' | '));
}

console.log('-- read-only knobs');
{
  const fixed = await read(() => [...document.querySelectorAll('#sluice-panel input[type=number][data-path]:disabled')].map((el) => el.dataset.path));
  check('game.step, the particle pools and the sizes of the post pass’s textures are shown read-only', ['game.step', 'game.playerW', 'sparks.particles', 'lights.gathered', 'lens.lightScale'].every((id) => fixed.includes(id)), `${fixed.length} read-only`);
  // The lens is handed to its shaders each frame: only what sizes its textures waits for a reload.
  const lensFixed = fixed.filter((id) => id.startsWith('lens.'));
  check('of the lens, only the three numbers that size its textures are read-only', lensFixed.sort().join() === 'lens.casters,lens.lightScale,lens.shadowAngles', lensFixed.join(', '));
  // A disabled control cannot be typed into; a script that forces an input event through it
  // is the hardest anything on the page could push, and must still change nothing.
  await read(() => {
    const el = document.querySelector('#sluice-panel input[data-path="game.step"]');
    el.value = '0.5';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const r = document.querySelector('#sluice-panel input[data-for="game.step"]');
    r.value = r.max;
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  check('and cannot be changed, even by a forced input', (await read(() => sluice.tuning.step)) === FILE.step && !(JSON.parse((await stored()) ?? '{"set":{}}').set['game.step'] !== undefined));
}

check('no errors on the console', tool.errors.length === 0, tool.errors.join(' | '));
await read((key) => localStorage.removeItem(key), STORE);
await tool.close();
console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
