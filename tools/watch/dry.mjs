// The page records a session and posts it by itself, in the real page, in dry mode (no liquid, no
// GPU): a player's keys held and let go, a pause, a resume, a restart, a quit to the menu, a hidden
// tab and a cleared level are each in the file the dev server wrote, with the controls and the
// place; the same by thumb on an emulated phone; thirty seconds of play with nothing pressed
// posts on its own; and a server with no folder (as every tool starts it) is sent one post and no
// more, with no error on the console. What is held here is the page's half of the recording: that
// the recorder gives back what happened is held in Node by tools/watch/check.mjs, and the server's
// by tools/watch/server.mjs. In the full check:
//
// And the frames a run of play took are in it (`frames`, plans/meantime.md part 1).
//
//   node tools/watch/dry.mjs
import '../steady.mjs';
import { open } from '../browser.mjs';
import { readSamples, BIT } from '../../src/record.js';
import { cleanRecording } from '../bound.js';
import { mkdtempSync, readdirSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let failed = 0;
let ran = 0;
const check = (name, ok, detail = '') => {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const dir = mkdtempSync(join(tmpdir(), 'sluice-watch-dry-'));
// The file the server wrote for a session, read as the report reads it, or null.
const kept = (id) => {
  const file = join(dir, `${id}.json`);
  if (!existsSync(file)) return null;
  try {
    return cleanRecording(JSON.parse(readFileSync(file, 'utf8'))).recording ?? null;
  } catch {
    return null;
  }
};
// Waits for a file to say something: the one place a raw timeout is used, a poll on the disk, since
// the server writes the file a moment after the page's post lands.
async function until(id, said, ms = 20000) {
  const end = Date.now() + ms;
  for (;;) {
    const r = kept(id);
    if (r && said(r)) return r;
    if (Date.now() > end) return r;
    await new Promise((done) => setTimeout(done, 100));
  }
}
const marks = (run) => run?.marks.map((m) => m[2]) ?? [];
const bit = (name) => 1 << BIT[name];
const heldWith = (run, name) => !!run?.held.some(([, bits]) => bits & bit(name));
const said = (run, type) => !!run?.events.some((e) => e[3] === type);
const sid = (tool) => tool.read(() => sluice.record.recording.id);
const keyboard = (tool) => tool.page.keyboard;
const state = (tool) => tool.read(() => sluice.shell.state);
// The page counts a post as sent when the server's answer has come back to it, and the server keeps the file before it answers: a count read as
// soon as the file is there may be of a post still in flight. This waits until none is, for five seconds at most.
const answered = (tool) => tool.page.waitForFunction(() => !sluice.record.sending, null, { timeout: 5000 }).then(() => true, () => false);

const a = await open({ mode: 'dry', level: 'one', recordings: dir });
const extra = [];
try {
  const id = await sid(a);
  check('the session has an id of its own shape, before anything is pressed', /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-[a-z0-9]{4}$/.test(id), id);
  check('and nothing is kept for it yet: a recording is posted on an occasion, not on load', kept(id) === null);

  // Walk right, then pause by key.
  const x0 = await a.read(() => sluice.game.player.x);
  await keyboard(a).down('ArrowRight');
  await a.waitGame(1.5);
  await keyboard(a).up('ArrowRight');
  await keyboard(a).press('Escape');
  check('the pause key pauses', (await state(a)) === 'paused');
  let r = await until(id, (r) => marks(r.runs[0]).includes('pause'));
  const one = r?.runs[0];
  check('after a pause by key the folder has one file, named by the session id, and it reads clean', !!r && readdirSync(dir).filter((f) => f.endsWith('.json')).join() === `${id}.json`);
  check('its one run is level one, with samples', r?.runs.length === 1 && one.level === 'one' && one.samples.length >= 7 * 10, `${one?.samples.length / 7} samples`);
  const xs = one ? readSamples(one).map((s) => s.x) : [];
  check('the samples\' x rises, as the player walked right', xs.length > 3 && xs[xs.length - 1] > xs[0] + 20 && xs[0] >= Math.round(x0) - 2, `${xs[0]} to ${xs[xs.length - 1]}`);
  check('held has an entry with the right bit', heldWith(one, 'right'));
  check('and the samples hold the right control as held', !!one && readSamples(one).some((s) => s.held.right));
  check('there is a pause mark', marks(one).includes('pause'), marks(one).join());
  await answered(a);
  const api = await a.read(() => ({ sent: sluice.record.sent, off: sluice.record.off, sending: sluice.record.sending }));
  check('sluice.record says it has sent, once the server has answered, and is not off', api.sent >= 1 && api.off === false && api.sending === false, JSON.stringify(api));

  // Resume, a hop with the jet, a pause.
  await keyboard(a).press('Escape');
  check('the key again resumes', (await state(a)) === 'playing');
  await keyboard(a).down('Space');
  await a.waitGame(0.5);
  await keyboard(a).up('Space');
  await a.waitGame(0.2);
  await keyboard(a).press('Escape');
  r = await until(id, (r) => marks(r.runs[0]).includes('resume') && said(r.runs[0], 'jetOn') && heldWith(r.runs[0], 'jet'));
  const hop = r?.runs[0];
  check('after the next pause the file has a resume mark', marks(hop).includes('resume'), marks(hop).join());
  check('and a jetOn event', said(hop, 'jetOn'));
  check('and a held entry with the jet bit', heldWith(hop, 'jet'));
  check('the marks are in order: pause, resume, pause', marks(hop).join() === 'pause,resume,pause', marks(hop).join());
  await keyboard(a).press('Escape');

  // Restart by key.
  await a.waitGame(0.3);
  await keyboard(a).press('KeyR');
  await a.waitGame(0.5);
  await keyboard(a).press('Escape');
  r = await until(id, (r) => r.runs.length >= 2 && r.runs[0].end);
  check('KeyR ends the first run by a restart', r?.runs[0].end?.by === 'restart', JSON.stringify(r?.runs[0].end));
  check('and a second run has begun, of level one', r?.runs.length >= 2 && r.runs[1].level === 'one' && r.runs[1].samples.length >= 7, `${r?.runs.length} runs`);
  check('the run\'s end is in the wall\'s milliseconds since the session began, and later than its beginning', !!r && r.runs[0].end.wall > r.runs[0].at && r.runs[1].at >= r.runs[0].end.wall, `${r?.runs[0].at}..${r?.runs[0].end.wall} then ${r?.runs[1].at}`);

  // Quit to the menu from the pause, and start again from the title.
  check('the pause is the pause', (await state(a)) === 'paused');
  await keyboard(a).press('KeyQ');
  check('Q on the pause quits to the title', (await state(a)) === 'title');
  r = await until(id, (r) => r.runs.some((x) => x.end?.by === 'menu'));
  check('the run ends by the menu', !!r?.runs.some((x) => x.end?.by === 'menu'), r?.runs.map((x) => x.end?.by ?? 'open').join());
  const runsBefore = r?.runs.length ?? 0;
  await keyboard(a).press('Space');
  check('Space on the title starts the level', (await state(a)) === 'playing');
  await a.waitGame(0.6);
  await keyboard(a).press('Escape');
  r = await until(id, (r) => r.runs.length > runsBefore);
  check('starting again from the title begins another run', (r?.runs.length ?? 0) === runsBefore + 1 && r.runs[runsBefore].samples.length >= 7 && r.runs[runsBefore].end === undefined, `${r?.runs.length} runs`);
  await keyboard(a).press('Escape');

  // The exit reached.
  await a.read(() => {
    const e = sluice.game.byId.exit;
    sluice.teleport(e.x, e.y + e.h - 20);
  });
  const won = await a.waitFor(() => sluice.shell.state === 'cleared', 3);
  check('the exit reached clears the level', won);
  r = await until(id, (r) => r.runs.some((x) => x.end?.by === 'win'));
  check('a run ends by a win', !!r?.runs.some((x) => x.end?.by === 'win'), r?.runs.map((x) => x.end?.by ?? 'open').join());
  check('and it has a win event among its events', !!r?.runs.find((x) => x.end?.by === 'win') && said(r.runs.find((x) => x.end?.by === 'win'), 'win'));

  // A hidden tab.
  await a.read(() => sluice.again());
  await a.waitGame(0.5);
  const asked = await a.read(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    return sluice.shell.state;
  });
  check('a hidden tab pauses the game', asked === 'paused', asked);
  r = await until(id, (r) => marks(r.runs.at(-1)).includes('hidden') && marks(r.runs.at(-1)).includes('pause'));
  const tail = marks(r?.runs.at(-1));
  const at = tail.indexOf('hidden');
  check('the file has a hidden mark, then a pause mark', at >= 0 && tail[at + 1] === 'pause', tail.join());
  check('the session so far is four runs: a restart, a menu, a win, and the one the hidden tab stopped', r?.runs.map((x) => x.end?.by ?? 'open').join() === 'restart,menu,win,open', r?.runs.map((x) => x.end?.by ?? 'open').join());
  check('the facts say the desk: keys, dry, the view of the page', r?.facts.input === 'keys' && r.facts.liquid === 'dry' && r.facts.view[0] === 960 && r.facts.view[1] === 540, JSON.stringify(r?.facts));
  check('no errors on the console', !a.errors.length, a.errors.slice(0, 3).join(' | '));

  // Thirty seconds of play with nothing pressed.
  const b = await open({ mode: 'dry', level: 'one', recordings: dir, speed: 4 });
  extra.push(b);
  const idB = await sid(b);
  const sent0 = await b.read(() => sluice.record.sent);
  await b.waitGame(31);
  await answered(b);
  const quiet = await b.read(() => ({ sent: sluice.record.sent, state: sluice.shell.state, off: sluice.record.off }));
  check('thirty seconds of play with nothing pressed posts by itself', sent0 === 0 && quiet.sent >= 1 && quiet.state === 'playing' && quiet.off === false, `sent ${sent0} then ${quiet.sent}`);
  r = await until(idB, (r) => r.runs[0]?.samples.length >= 7 * 100);
  const quietRun = r?.runs[0];
  check('and the file has the run, with no pause, restart or quit in it', !!quietRun && quietRun.marks.length === 0 && quietRun.end === undefined && r.runs.length === 1, `${quietRun?.samples.length / 7} samples, ${marks(quietRun).join()}`);
  check('and the samples are thirty seconds of play at ten a second, about', !!quietRun && quietRun.samples.length / 7 >= 290, `${quietRun?.samples.length / 7}`);
  // Its frames (plans/meantime.md, part 1): counted while it was played. This page runs at four times speed, so a frame runs up to twelve
  // steps, which the recorder keeps in its last bucket (three or more): the frames are as many as the steps sampled need at twelve a frame.
  const fr = quietRun?.frames;
  const total = (list) => list?.reduce((x, y) => x + y, 0) ?? 0;
  const sampled = (quietRun?.samples.length ?? 0) / 7;
  check('and its frames are counted, by time, steps and tier alike, as many as its steps need', !!fr && total(fr.ms) === total(fr.steps) && total(fr.ms) === total(fr.tiers) && total(fr.ms) >= ((sampled - 1) * 6) / 12 && fr.steps[0] < total(fr.ms) / 10, fr ? `${total(fr.ms)} frames, ${fr.steps.join('/')} by steps, ${sampled} samples` : 'no frames');
  check('no errors on that page either', !b.errors.length, b.errors.slice(0, 3).join(' | '));

  // A phone, by thumb.
  const phone = await open({ mode: 'dry', level: 'one', viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, recordings: dir });
  extra.push(phone);
  const idP = await sid(phone);
  const middle = (id) =>
    phone.page.evaluate((id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, id);
  const right = { ...(await middle('right')), id: 1 };
  const jet = { ...(await middle('jet')), id: 2 };
  const cdp = await phone.page.context().newCDPSession(phone.page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await touch('touchStart', [right]);
  await phone.waitGame(1);
  await touch('touchStart', [right, jet]);
  await phone.waitGame(0.5);
  const heldNow = await phone.read(() => sluice.held);
  await touch('touchEnd', [right, jet]);
  check('a thumb on the right button and then the jet button holds both', heldNow.right && heldNow.jet, JSON.stringify(heldNow));
  await phone.read(() => sluice.pause());
  r = await until(idP, (r) => heldWith(r.runs[0], 'jet') && marks(r.runs[0]).includes('pause'));
  check('the phone\'s file says the input was touch', r?.facts.input === 'touch', JSON.stringify(r?.facts));
  check('and the view is the phone\'s, and the liquid dry', r?.facts.view[0] === 844 && r.facts.view[1] === 390 && r.facts.liquid === 'dry', JSON.stringify(r?.facts.view));
  check('held has the right bit, and then the jet bit with it', !!r && heldWith(r.runs[0], 'right') && r.runs[0].held.some(([, bits]) => bits === (bit('right') | bit('jet'))), JSON.stringify(r?.runs[0].held));
  check('no errors on the phone', !phone.errors.length, phone.errors.slice(0, 3).join(' | '));

  // The note key: B in play is a mark in the recording, posted at once, and said on the readouts once the server has kept it.
  const n = await open({ mode: 'dry', level: 'one', recordings: dir });
  extra.push(n);
  const nid = await sid(n);
  // How many pixels the readouts have lit where NOTED is (their own pixels: the box under the splits' row, 5 to 80 across and 38 to 47 down), and a
  // signature of which and in what colour. Said for 1.5 s of the shell's clock, which a round trip to the tool may outlast: so the page itself
  // looks at every frame, and keeps for each count of kept notes the fullest it saw.
  await n.read(() => {
    window.__seen = {};
    const look = () => {
      const d = document.getElementById('hud').getContext('2d').getImageData(4, 37, 80, 12).data;
      let lit = 0;
      let sig = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) (lit++, (sig = (sig * 31 + i + d[i - 3] * 7 + d[i - 2] * 13 + d[i - 1] * 17) % 1000003));
      const k = sluice.noted.kept;
      if (lit > (window.__seen[k]?.lit ?? 0)) window.__seen[k] = { lit, sig };
      requestAnimationFrame(look);
    };
    look();
  });
  // The count of kept notes turns between two frames, and the readouts say it in the frame after: so the tool waits for the page to have seen
  // it lit (five seconds at the most, and a page that never lights it answers nothing lit), and never reads once on the step the count turned.
  const seen = async (k) => {
    await n.page.waitForFunction((k) => (window.__seen[k]?.lit ?? 0) > 40, k, { timeout: 5000 }).catch(() => {});
    return n.read((k) => window.__seen[k] ?? { lit: 0, sig: 0 }, k);
  };
  const litNow = () =>
    n.read(() => {
      const d = document.getElementById('hud').getContext('2d').getImageData(4, 37, 80, 12).data;
      let lit = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
      return lit;
    });
  await n.waitGame(0.5);
  check('no note is made, kept or shown before B is pressed', JSON.stringify(await n.read(() => sluice.noted)) === '{"n":0,"kept":0}' && (await litNow()) === 0 && kept(nid) === null);
  await keyboard(n).press('KeyB');
  const firstKept = await until(nid, (r) => r.runs.some((x) => marks(x).includes('note')));
  check('B pressed in play puts a note mark in the file the server kept, with no pause after it', marks(firstKept?.runs[0]).join() === 'note' && firstKept.runs[0].end === undefined && (await state(n)) === 'playing', marks(firstKept?.runs[0]).join());
  check('and the note is among the marks at a step of the run and a wall time after the run began', !!firstKept && firstKept.runs[0].marks[0][0] > 0 && firstKept.runs[0].marks[0][1] >= firstKept.runs[0].at, JSON.stringify(firstKept?.runs[0].marks));
  await n.page.waitForFunction(() => sluice.noted.kept === 1, null, { timeout: 5000 }).catch(() => {});
  const first = await n.read(() => sluice.noted);
  check('sluice.noted says one note made and one the server holds', first.n === 1 && first.kept === 1, JSON.stringify(first));
  const shownFirst = await seen(1);
  check('and the readouts show it while it is fresh', shownFirst.lit > 40, `${shownFirst.lit} lit pixels`);
  await n.waitGame(2);
  const gone = await litNow();
  check('and not once HUD.notedFor seconds have gone', gone === 0, `${gone} lit pixels`);
  await keyboard(n).press('KeyB');
  await keyboard(n).press('KeyB');
  const three = await until(nid, (r) => r.runs.some((x) => marks(x).filter((m) => m === 'note').length >= 3));
  check('two presses more are two more marks, in order, and the others between them are not reordered', marks(three?.runs[0]).join() === 'note,note,note', marks(three?.runs[0]).join());
  await n.page.waitForFunction(() => sluice.noted.kept === 3, null, { timeout: 5000 }).catch(() => {});
  const all = await n.read(() => sluice.noted);
  check('all three are kept in the end, though one was asked for while another was in flight', all.n === 3 && all.kept === 3, JSON.stringify(all));
  const shownThree = await seen(3);
  check('and the readouts say NOTED 3: lit, and not the picture of NOTED 1', shownThree.lit > 40 && shownThree.sig !== shownFirst.sig, `${shownThree.lit} lit pixels, ${shownFirst.lit} before; signatures ${shownThree.sig} and ${shownFirst.sig}`);
  await keyboard(n).press('Escape');
  await keyboard(n).press('KeyB');
  check('B on the pause makes no note', (await n.read(() => sluice.noted.n)) === 3 && (await state(n)) === 'paused');
  await keyboard(n).press('Escape');
  check('no errors on the note page', !n.errors.length, n.errors.slice(0, 3).join(' | '));

  // A server with nowhere to keep it.
  const c = await open({ mode: 'dry', level: 'one' });
  extra.push(c);
  await keyboard(c).down('ArrowRight');
  await c.waitGame(0.5);
  await keyboard(c).up('ArrowRight');
  await keyboard(c).press('Escape');
  // The game is paused, so its clock stands still: wait on the page for the answer instead.
  const off = await c.page.waitForFunction(() => sluice.record.off, null, { timeout: 5000 }).then(() => true, () => false);
  check('with no folder the server answers 204 and the page stops: off', off);
  await keyboard(c).press('Escape');
  await keyboard(c).press('KeyR');
  await c.waitGame(0.5);
  await keyboard(c).press('Escape');
  const asks = await c.read(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('recordings')).length);
  const now = await c.read(() => ({ sent: sluice.record.sent, off: sluice.record.off, sending: sluice.record.sending }));
  check('after a pause and a restart, it was asked once only', asks === 1, `${asks} requests`);
  check('and counts nothing as sent', now.sent === 0 && now.off === true && now.sending === false, JSON.stringify(now));
  await keyboard(c).press('Escape');
  await c.waitGame(0.5);
  await keyboard(c).press('KeyB');
  await c.waitGame(0.5);
  const unkept = await c.read(() => ({ noted: sluice.noted, off: sluice.record.off, marks: sluice.record.recording.runs.flatMap((r) => r.marks.map((m) => m[2])) }));
  check('with no folder B still marks the recording, and none is kept: nothing says NOTED', unkept.noted.n === 1 && unkept.noted.kept === 0 && unkept.off === true && unkept.marks.includes('note'), JSON.stringify(unkept));
  const unkeptLit = await c.read(() => {
    const d = document.getElementById('hud').getContext('2d').getImageData(4, 37, 80, 12).data;
    let lit = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
    return lit;
  });
  check('and nothing is drawn where it would be', unkeptLit === 0, `${unkeptLit} lit pixels`);
  check('the page logs no error', !c.errors.length, c.errors.slice(0, 3).join(' | '));
} finally {
  for (const t of [a, ...extra]) await t.close();
  rmSync(dir, { recursive: true, force: true });
}
check('at least 20 checks ran', ran >= 20, `${ran}`);
console.log(failed ? `\n${failed} FAILED` : `\nwatch dry: all ${ran} held`);
process.exit(failed ? 1 : 0);
