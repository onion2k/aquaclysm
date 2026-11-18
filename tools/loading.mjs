// Checks the rule of the loading picture, in Node, with made-up times: no page, no GPU. When the
// picture is up, when it begins to go and how long it takes, what a press does, what the clock
// being stood still or half as long does to the fade, and what `?hold=N` may say.
//
//   node tools/loading.mjs
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { LOAD, createLoading, holdFrom } from '../src/loading.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const near = (a, b, by = 1e-9) => Math.abs(a - b) <= by;

const { hold, fade } = LOAD;
const fresh = () => createLoading({ hold, fade });
const state = (l, t, m = 1) => l.at(t, m).state;

console.log('-- when it is up');
{
  check('the numbers are a hold of 1.2 seconds and a fade of 0.4', hold === 1.2 && fade === 0.4, `${hold} and ${fade}`);
  const l = fresh();
  check('it is waiting until the picture is seen, and the input is its own', state(l, 0) === 'waiting' && l.at(0, 1).input && state(l, 50) === 'waiting', state(l, 50));
  l.seen(0.1);
  check('once seen it is up, and the input is still its own', state(l, 0.2) === 'up' && l.at(0.2, 1).input && l.at(0.2, 1).opacity === 1);
  check('seen but with the game not ready, it stays up however long', state(l, 30) === 'up' && l.at(30, 1).opacity === 1);
}
{
  // Ready before seen: the game never waits for the picture.
  const l = fresh();
  l.ready(0.3);
  check('a game ready while the picture is still waiting has it gone at once', state(l, 0.3) === 'gone' && l.at(0.3, 1).opacity === 0 && !l.at(0.3, 1).input);
  l.seen(0.5);
  check('a picture seen after that is ignored', state(l, 0.5) === 'gone' && state(l, 0.6) === 'gone');
}

console.log('-- when it goes');
{
  // Seen at 1, ready at 1.5: it goes at 1 + 1.2 = 2.2, the later of the two.
  const l = fresh();
  l.seen(1);
  l.ready(1.5);
  check('ready early, it is up until the picture has been seen for the hold', state(l, 2.19) === 'up' && l.at(2.19, 1).opacity === 1);
  const mid = l.at(2.2 + fade / 2, 1);
  check('then it fades from 1 to 0 over the fade, and the input is the shell\'s', state(l, 2.2) === 'going' && mid.state === 'going' && near(mid.opacity, 0.5, 1e-9) && !mid.input, `${mid.opacity} half way`);
  check('and is gone at the end of the fade', state(l, 2.2 + fade - 1e-6) === 'going' && state(l, 2.2 + fade + 1e-6) === 'gone' && l.at(2.2 + fade, 1).opacity === 0);
}
{
  // Ready late: seen at 1, ready at 4: it goes at 4, not at 2.2.
  const l = fresh();
  l.seen(1);
  l.ready(4);
  check('ready late, it is up until the game is ready, then begins to go', state(l, 3.99) === 'up' && state(l, 4) === 'going' && near(l.at(4.2, 1).opacity, 0.5));
}
{
  const l = fresh();
  l.seen(1);
  l.ready(1.5);
  check('with no press, the fade does not begin early', state(l, 2.0) === 'up');
}
{
  const l = createLoading({ hold: 0, fade });
  l.seen(1);
  l.ready(1.2);
  check('with a hold of nought it begins to go the moment the game is ready', state(l, 1.2) === 'going');
}

console.log('-- a press');
{
  const l = fresh();
  l.seen(1);
  l.press(1.4);
  l.ready(1.6);
  check('a press before the game is ready does nothing', state(l, 1.6) === 'up' && state(l, 2.19) === 'up' && state(l, 2.2) === 'going');
}
{
  const l = fresh();
  l.seen(1);
  l.ready(1.5);
  l.press(1.8);
  check('a press once ready begins the fade at once', state(l, 1.79) === 'up' && state(l, 1.8) === 'going' && near(l.at(1.8 + fade / 2, 1).opacity, 0.5), state(l, 1.8));
  l.press(1.85);
  check('a second press does not start it again', near(l.at(1.8 + fade / 2, 1).opacity, 0.5));
}
{
  const l = fresh();
  l.seen(1);
  l.ready(1.5);
  l.press(2.25);
  check('a press after it has begun to go changes nothing', state(l, 2.19) === 'up' && state(l, 2.2) === 'going' && near(l.at(2.2 + fade / 2, 1).opacity, 0.5));
}
{
  const l = fresh();
  l.press(0.5);
  l.seen(0.6);
  l.ready(0.7);
  check('a press while it is still waiting does nothing either', state(l, 0.7) === 'up');
}

console.log('-- the motion');
{
  const run = () => {
    const l = fresh();
    l.seen(1);
    l.ready(1.5);
    return l;
  };
  const half = run().at(2.2 + (fade * 0.5) / 2, 0.5);
  check('with less motion the fade is half as long', near(half.opacity, 0.5, 1e-9) && state(run(), 2.2 + fade * 0.5, 0.5) === 'gone', `${half.opacity} half of the way`);
  // Never an opacity between 0 and 1 with motion still.
  const l = run();
  const seen = new Set();
  for (let t = 0; t < 4; t += 0.01) seen.add(l.at(t, 0).opacity);
  check('with motion still it is a cut: the opacity is only ever 1 and then 0', [...seen].every((o) => o === 0 || o === 1) && seen.has(1) && seen.has(0), [...seen].join(' '));
  check('and the cut is at the moment it would have begun to go', state(run(), 2.19, 0) === 'up' && state(run(), 2.2, 0) === 'gone');
  const p = fresh();
  p.seen(1);
  p.ready(1.5);
  p.press(1.6);
  check('a press with motion still is a cut at once', state(p, 1.59, 0) === 'up' && state(p, 1.6, 0) === 'gone');
}

console.log('-- failing');
{
  const l = fresh();
  l.seen(1);
  l.fail();
  check('a failure is gone at once, and the input is the shell\'s', state(l, 0) === 'gone' && state(l, 1) === 'gone' && !l.at(1, 1).input);
  const w = fresh();
  w.fail();
  w.seen(1);
  w.ready(2);
  check('a failure before it was seen stays gone', state(w, 0) === 'gone' && state(w, 3) === 'gone');
}

console.log('-- gone is never left');
{
  const l = fresh();
  l.seen(1);
  l.ready(1.5);
  l.at(3, 1);
  const after = [];
  for (const t of [0, 1, 1.6, 2.3, 3]) for (const m of [0, 0.5, 1]) after.push(state(l, t, m));
  check('once it has been seen gone, no earlier time and no other motion brings it back', after.every((s) => s === 'gone'), after.join(' '));
  l.seen(5);
  l.ready(6);
  l.press(7);
  check('and nothing said after that brings it back', state(l, 7) === 'gone' && state(l, 100) === 'gone');
  const f = fresh();
  f.seen(1);
  f.ready(1.5);
  f.fail();
  check('a failure part-way through the fade is gone, never up again', state(f, 1.6) === 'gone' && state(f, 0) === 'gone');
}

console.log('-- ?hold=N');
{
  const of = (s) => holdFrom(new URLSearchParams(s));
  const rubbish = ['', 'hold=', 'hold=abc', 'hold=NaN', 'hold=-1', 'hold=11', 'hold=1000', 'hold=Infinity', 'hold=-Infinity', 'hold= ', 'hold=1,2', 'hold=%00'];
  const bad = rubbish.filter((s) => of(s) !== LOAD.hold);
  check('a missing, empty, text, negative or huge hold gives the default', bad.length === 0, bad.join(' | '));
  check('a number from 0 to 10 is taken', of('hold=0') === 0 && of('hold=3.5') === 3.5 && of('hold=10') === 10 && of('hold=1e1') === 10, [of('hold=0'), of('hold=3.5'), of('hold=10')].join(' '));
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
