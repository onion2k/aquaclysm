// A hunt for places to be stuck. A player that knows nothing plays a level in the real page with the
// real liquid for a set number of minutes, and every few seconds of the game's clock the proof's own
// question is asked from exactly where things stand: with every part as it is now, what is held, and
// the water as it now lies, can every goal still due be got to? tools/reach.mjs proves each of a
// level's stages with the water stood in for by still pools where a part says it holds some, which
// is honest about the level's shape and blind to the liquid: water sloshed somewhere odd, a vessel
// half drained, frost made in a doorway, a crate shoved into a corner. This looks for what that
// cannot see. It runs outside the full check, by hand.
//
//   node tools/wander.mjs                         level one, ten minutes on the GPU, seed 1
//   node tools/wander.mjs --level id              a level of the registry
//   node tools/wander.mjs --lab leak              a made-up one of tools/wander/levels.mjs (leak, sound, nograte, wellstep, pondwell)
//   node tools/wander.mjs --minutes 5 --seed 3    how long, by the wall's clock, and the wanderer's seed
//   node tools/wander.mjs --level two --along     swept along the level's play (tools/plays/<id>.mjs): see below
//   node tools/wander.mjs --carry                 carried along the stages by their goals, whatever the level
//   node tools/wander.mjs --no-carry              the wanderer alone from the level's start, not carried along its stages
//   node tools/wander.mjs --no-sweep              carried, but without the sweep of each stage's resting places
//   node tools/wander.mjs --minutes 0             the sweep alone, with no wandering after it
//   node tools/wander.mjs --cpu                   on the browser's CPU adapter, which plays about a
//                                                 fifth as fast and so covers a fifth of the ground
//   node tools/wander.mjs --speed N               the game N times as fast as real time (`?speed=N`): on
//                                                 the GPU it is SPEED in tools/browser.mjs unless told, on
//                                                 the CPU adapter 1, and along a play that says its own
//                                                 `speed`, that; it says at the start what it runs at
//   node tools/wander.mjs --load <folder>         a finding asked again in Node from its saved files alone
//
// and --trace (every place of a sweep and every asking said as it goes, for a sweep slow to end),
// --every <s> (seconds of the game between askings, 5), --hold <s> (how long a goal must stay
// lost before it is a finding, and the longest the water is waited for to lie still before a stage
// is swept, 45), --trials <n> (flights from each resting place in an asking, 20),
// --workers <n> (threads the askings run on, 4), --out <folder> (tmp/wander/<level>-s<seed>-<time>),
// --most <minutes> (the most the run takes by the wall's clock, 60: then it stops at the next place).
//
// A run that is cut short says so. At `--most` minutes, or stopped by hand (Ctrl-C once: it stops at
// the next place; twice, there and then), no place more is set down at, what was waiting to be asked
// is not asked, the play is stopped at the stage it is at, and the table is printed as far as it got:
// a stage swept to its end, one cut short and after how many of its places, one never come to. It
// then says NOT DONE and names every stage not swept, and exits 2 if it found nothing. "found
// nothing" is said only of a run that swept every one of the level's stages to its end; otherwise
// what was not swept is named beside it. run.json says the same (`done`, `stages`, `verdict`), and is
// written after each stage's sweep, so that a run ended any other way still says what it swept.
//
// Being stuck is being unable to go on with the level, not being unable to get back to a golden gem.
// A stage that says `aside: true` (src/levels/index.js) proves something off the main line, and at
// it the sweep asks the main line's question: what the last stage before it that is not aside asks
// (before it in the play's order, along a play; in the level's list otherwise), from the aside's own
// resting places with the water as the play left it there (`askedAlong` in tools/wander/along.js).
// Carried, the goals due leave an aside out (`dueGoals` in tools/wander/ask.js). And what an aside
// reaches is never asked for as where the level goes on from. The table says whose question was asked.
//
// A target lost from five places running in a stage's sweep (RUNNING in tools/wander/sweep.js, with
// why five), the three stronger searches agreeing at each, is one finding, "cannot be got to from
// anywhere asked at this stage: five of five", in a folder as any finding's is (the last of the five
// places, asked for that target alone, and a picture from going back there), and the target is asked
// for no more in that stage while its other targets go on being asked. So a stage's worst case is
// bounded: a target lost from everywhere costs five places' askings and their stronger searches, and
// then nothing; the stronger searches of a place lost go before the first askings still waiting, so
// that the five are known in the first minutes of the stage and not after every place has been asked.
//
// The wanderer (tools/wander/player.js) plays in the page through the real controls and nothing
// else: it never moves the player and never writes the game. By itself it was seen never to leave
// level one's first room in ten minutes, so a level with stages is wandered carried along them
// (tools/wander/carry.js, and `--carry` asks for it of any level): the minutes are shared among the
// stages in order, and to come to a stage the wanderer is paused and the player set down
// (`sluice.teleport`) on each goal the stage says is worked and is not yet met, and on the plinth of
// each gift it says is held; the real game and its liquid are then left to run until those goals are
// met and the parts the stage's water works have done so (or stopped moving, or `hold` seconds have
// gone), and the wanderer plays on from there for the stage's share. That is the only moving of the
// player, it happens only between wanders, and `run.json` and a finding say what was carried and
// when. The proof shows the carried line can be flown; the wander is for everything off it. A
// stage's share runs on while a goal is being lost, until it is a finding or is got to again.
//
// A wanderer, carried or not, looks at a quarter of a stage's ground in three minutes. So at each
// stage, once the carry has set its goals and waited for its water, comes the sweep
// (tools/wander/sweep.js; `--no-sweep` leaves it out): the player is set down at every place the
// proof finds they can come to rest at that stage, one in each square of 32 pixels, in an order that
// keeps moves short; the real game runs until they have come to rest (or two seconds have gone,
// and then where they came to rest is said); and the proof's question is asked from there with the
// water as it lies, on a thread, without waiting for the answer. A place lost, and still lost by
// the three stronger searches, is gone back to once the stage's sweep is done and asked again with
// the water as it lies then; lost both times, by the stronger searches both times, it is a finding.
// The share of a stage's squares asked from is its coverage. A place set down at is a place the
// proof says can be flown to at that stage, so a finding there is a real place to be stuck with the
// water as it really lay, on one assumption: that the player could have arrived there at that
// moment, with the water as it was then. `--minutes` is the wandering after each stage's sweep, and
// the tool says at the start how long the sweep is expected to take. Before a stage is swept, the
// water is waited for until it lies still (`moving` in tools/wander/sweep.js) or `hold` seconds go.
//
// Along the play (`--along`, and what is done for a level whose stages the plain carry cannot all
// come to: `uncarried` in tools/wander/carry.js; the tool says at the start which it chose and why).
// The carry comes to a stage only by setting the player down on goals, so a stage come to by melting
// ice, or one holding a gift, or one that sets the player down somewhere of its own (`from`), it
// cannot come to. The level's play-through can: it brings the real game to every stage with the real
// water and the real controls, and says where (each of its beats begins at a stage, a name from the
// level's `stages`, tools/beats.js; a name the level does not list is refused). There the play is stopped
// and the game kept as the play left it (put back once the stage is swept, so that the play goes on
// from that and not from the game the wait and the sweep made of it),
// the water waited for as a carry waits for it, the whole game and every particle kept, the stage
// swept as above from the proof's resting places at that stage, the kept game put back after any
// place whose set-down changed what the play depends on and again at the end, the controls the play
// held held again, and the play let go on from exactly the game it had. A stage come to after one of
// the play's own checks failed in the beat that led to it is not swept, and the table says why. Nothing wanders unless `--minutes` asks, and then only once the play has ended.
// What is asked at a stage is the goals the stage the play names says are due, the play believed
// and not the game's state guessed at, and where they give nothing, whether the
// player can still get to where the level goes on from (`askedAt` in tools/wander/along.js): the
// parts to be worked and the places named in the reach of this stage and of those after it, as far
// as the proof's own search got to them at this stage. The sweep must not undo the play, and since
// it keeps the game and puts it back after any real change, a place is left unasked only where no
// player can be (inside something solid now, or sealed off from where the play is) or where the
// set-down would take what putting the game back cannot give back (`leaveAlone` in
// tools/wander/along.js: nothing is in that class now). What a set-down would change (a valve
// opened, a gem taken, a gift picked up) is forecast first in Node with the water as it lies, against
// the same span with the player left where they were, so that a machine moving by itself is not taken
// for the set-down's doing, and the table says how many were forecast so; what each place did change
// is compared after it is captured, the kept game put back, and the place asked as it was captured. A
// set-down that reaches the way out is put back too, and counted as asked: the way out is reached
// from there. The stage's state is compared before and after the sweep. The play's own checks are
// printed as the play prints them.
//
// What it still cannot see, with every place asked from:
//   - water that moves: an asking takes the water as still, so a current that would carry the
//     player off, or a stream that pins them, is not in it (see `exploreFrom` in tools/reach.mjs);
//   - water at any moment but the ones it looked: each place is asked when the sweep comes to it
//     and once more if lost, and a stage is swept once, after its water lies still or the hold has
//     gone. A trap that opens and shuts while the water runs (a vessel full for ten seconds of
//     every minute) is seen only by chance, and a trap of a stage's water still on its way only if
//     it is there when the place is asked;
//   - places the proof does not find: off the proof's stages (the water sent the wrong way, a
//     lever thrown back, a stage the level does not list) there is no place to set the player down,
//     and only the wanderer goes there;
//   - how the player got there: a place is set down at, not flown to, so a trap on the way to it
//     (flying over a mouth that swallows them) is asked only from the places either side.
//
// The game is begun again only when the player has been found stuck or has reached the way out,
// which ends a run; the wanderer is then reseeded with the next seed, and the carry begins again from
// the first stage with any of its share left. The liquid is not repeatable, so a seed does not make a
// wander again: everything the wanderer did and saw is kept (`run.json` in the folder), not only its
// seed.
//
// An asking takes the game across to Node as a snapshot (`sluice.snapshot()`) and the water as a
// count of particles in every cell (`sluice.water()`), and searches from there on a worker thread
// with the game's own rules (`exploreFrom` in tools/reach.mjs), taking the water as still where the
// map says it lies. Which goals are asked about is the level's stages' to say (`dueGoals` in
// tools/wander/ask.js): those the stage the game has come to can get to and that are not yet met.
// A goal the wanderer meets by itself loses nothing: the stage it has come to is what its met goals say.
//
// Water takes its time to do what a valve sets going, and still water does none of it, so a goal is
// lost at one asking whenever a vessel is still filling or a wheel still winding. A finding is a
// goal lost at every asking for `hold` seconds of the game's clock, longer than anything in level
// one takes to fill; it is then asked again with every flight a stage is searched with, from three
// seeds, and is a finding only if all three lose it too. A finding is a folder holding the
// snapshot, the water map, the level, a picture of the screen, the last half minute of what the
// wanderer did and where the player was, which goal was lost, and what was carried; the tool prints
// the command that asks it again.
//
// At the end it says how long it played, how often it asked and what it found, and, stage by stage,
// what was looked at: the share of the resting places tools/reach.mjs finds at that stage (counted in
// the wanderer's own squares of 32 pixels) that the wanderer was in while it wandered the stage,
// beside the ground it ranged over and the goals it met. It exits non-zero if it found anything.
import './steady.mjs';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open, SPEED } from './browser.mjs';
import { openLab } from './kinds/lab.js';
import { exploreEach } from './reach.mjs';
import { createGame } from '../src/game.js';
import { createPool, dueGoals, askOnce, readFinding } from './wander/ask.js';
import { parsePlain, relink, toPlain, waterOf, waterText } from './wander/plain.js';
import { carryPlan, coverage, squareOf, uncarried } from './wander/carry.js';
import { alongGuard, askedAlong as askedAtStage, failedSince, leaveAlone, nameOf, openFrom, predictSettle, sayChanges, stageIndex, stateChanges, sweepAlong, touchState, visitAlong, watchedStages } from './wander/along.js';
import { sweepPlaces, sweepOrder, sweepStage, moving, STILL, RUNNING, verdict } from './wander/sweep.js';
import { wanderer } from './wander/player.js';
import { loadPlay, kitFor, runBeats } from './beats.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const num = (name, fallback) => Number(arg(name, fallback));

// The speed a level's play says it is played at, or null if it says none or there is no play.
async function playSpeed(playId) {
  const file = playId ? new URL(`./plays/${playId}.mjs`, import.meta.url) : null;
  if (!file || !existsSync(file)) return null;
  const s = (await import(file.href)).speed;
  return Number.isInteger(s) && s >= 1 ? s : null;
}

// A run cut short says so (`--most`, or stopped by hand), and what it swept and what it did not. The
// run sets this to say it, and to write it into run.json, if the run ends some other way than its end.
let unfinished = null;
// Thrown from a stage of the play to stop it there, the run cut short.
class CutShort extends Error {
  constructor() {
    super('the run was cut short');
  }
}
if (arg('--load')) await load(arg('--load'));
else {
  try {
    await wander();
  } catch (e) {
    console.log(`the run stopped: ${e.stack ?? e.message}`);
    unfinished?.(`it stopped: ${e.message}`);
    process.exit(2);
  }
}

// A finding asked again from its folder alone: once as the wander asked it, with its seed and its
// flights, and then with every flight a stage is searched with from three more seeds. Exits
// non-zero when the goal is still lost as it was asked, which is the finding made again.
async function load(dir) {
  const { finding, level, snapText, water, targets } = readFinding(dir);
  // What was asked for: parts by their ids, and places as the stages name them (saved apart, since
  // a place's box may hold a number JSON cannot).
  const wanted = targets ?? finding.wanted;
  const say = (r) => `${r.lost.length ? `lost ${r.lost.join(', ')}` : 'nothing lost'}${r.unsettled ? ' (never came to rest)' : ''}; ${r.rests} resting places, ${r.steps} steps, ${r.ms} ms`;
  console.log(`${finding.level}: from x ${finding.player.x}, y ${finding.player.y} at ${finding.time.toFixed(1)}s of the game, asking for ${wanted.map(nameOf).join(', ')}`);
  if (finding.everywhere) console.log(`  found by the sweep of "${finding.stage}": lost from ${finding.places.length} places running, the stronger searches agreeing at each (${finding.places.map((p) => `${p.x},${p.y} at ${p.t.toFixed(1)}s`).join('; ')}); asked again here from the last of them`);
  else if (finding.by === 'sweep') console.log(`  found by the sweep of "${finding.stage}": set down at ${finding.place.x},${finding.place.y}, lost at ${finding.first.t.toFixed(1)}s from ${finding.first.x},${finding.first.y} and again at ${finding.second.t.toFixed(1)}s from ${finding.second.x},${finding.second.y}`);
  for (const c of finding.carried ?? []) console.log(`  carried to "${c.stage}" at ${c.at.toFixed(1)}s: set down on ${c.setDown.map((s) => s.id).join(', ') || 'nothing'}`);
  for (const a of finding.along ?? []) console.log(`  along the play to "${a.stage}" at ${a.at.toFixed(1)}s`);
  const again = askOnce(level, snapText, water.cells, { wanted, seed: finding.seed, trials: finding.trials });
  console.log(`  as the wander asked it (seed ${finding.seed}, ${finding.trials} flights a place): ${say(again)}`);
  let still = 0;
  for (const seed of [7, 8, 9]) {
    const r = askOnce(level, snapText, water.cells, { wanted, seed, trials: 50 });
    if (r.lost.length) still++;
    console.log(`  seed ${seed}, 50 flights a place: ${say(r)}`);
  }
  console.log(again.lost.length ? `stuck: ${again.lost.join(', ')} cannot be got to from here (${still} of 3 stronger searches agree)` : 'not stuck when asked again');
  process.exit(again.lost.length ? 1 : 0);
}

async function wander() {
  const lab = arg('--lab');
  const id = lab ?? arg('--level', 'one');
  const labEntry = lab ? (await import('./wander/levels.mjs')).default.find((l) => l.id === lab) : null;
  const seed = num('--seed', 1);
  const every = num('--every', 5);
  const hold = num('--hold', 45);

  const trials = num('--trials', 20);
  const workers = num('--workers', 4);
  // The most the run takes by the wall's clock, from its start: then it stops at the next place, as
  // it does when stopped by hand (Ctrl-C once; twice stops it there and then), and says what it swept.
  const most = num('--most', 60);
  if (!(most > 0)) {
    console.log(`FAIL --most is a number of minutes over nought, not "${arg('--most')}"`);
    process.exit(1);
  }
  const wallBegan = Date.now();
  let stopped = null;
  const stopNow = () => {
    if (!stopped && Date.now() - wallBegan >= most * 60000) stopped = `at ${most} minutes of the wall, --most`;
    return !!stopped;
  };
  process.on('SIGINT', () => {
    if (stopped) {
      unfinished?.('stopped by hand, twice');
      process.exit(130);
    }
    stopped = 'stopped by hand';
    console.log('\nstopping at the next place (stop again to stop now)');
  });
  const mode = process.argv.includes('--cpu') ? 'soft' : 'gpu';
  // A play that says the speed it is played at (`speed` in tools/plays/<id>.mjs) is played at it
  // when the wander may go along it, unless told a speed: level three's pilot steers once a frame.
  const playAt = await playSpeed(lab ? (labEntry?.play ?? null) : id);
  const mayGoAlong = process.argv.includes('--along') || !['--carry', '--no-carry', '--no-sweep'].some((f) => process.argv.includes(f));
  const speed = num('--speed', mayGoAlong && playAt ? playAt : mode === 'gpu' ? SPEED : 1);
  if (!Number.isInteger(speed) || speed < 1) {
    console.log(`FAIL --speed is a whole number of 1 or more, not "${arg('--speed')}"`);
    process.exit(1);
  }
  const onWhat = `on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at speed ${speed}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const out = arg('--out', join('tmp', 'wander', `${id}-s${seed}-${stamp}`));
  mkdirSync(out, { recursive: true });

  const tool = lab ? await openLab({ levels: [{ from: 'tools/wander/levels.mjs', name: lab }], level: lab, mode, speed }) : await open({ mode, level: id, speed });
  const { page, read } = tool;
  // The level as the page built it, carried across once: the workers and every finding hold it.
  const first = parsePlain(await read(() => sluice.snapshot(true)));
  const level = first.level;
  const levelText = toPlain(level);
  const pool = createPool(levelText, workers);
  // The stages it is carried along, and what each goal's `out` is when a game is made, by which a
  // goal is met once it is not.
  const plan = carryPlan(level);
  // Carried along the stages by their goals, or swept along the level's play: along when asked, and
  // when the plain carry cannot come to every stage and there is a play to come to them by.
  const playId = lab ? (labEntry?.play ?? null) : id;
  const playFile = playId ? new URL(`./plays/${playId}.mjs`, import.meta.url) : null;
  const hasPlay = !!playFile && existsSync(playFile);
  const cannot = uncarried(level);
  const askedAlong = process.argv.includes('--along');
  const told = ['--carry', '--no-carry', '--no-sweep'].some((f) => process.argv.includes(f));
  const along = askedAlong || (!told && cannot.length > 0 && hasPlay);
  if (along && !hasPlay) {
    console.log(`FAIL ${id} has no play to be swept along: tools/plays/${playId ?? id}.mjs is not there`);
    process.exit(1);
  }
  const sayCannot = cannot.map((c) => `"${c.stage}" (${c.why})`).join('; ');
  if (along) console.log(`${id}: swept along its play, tools/plays/${playId}.mjs, ${askedAlong ? 'as asked' : 'since the plain carry cannot come to'}${cannot.length ? `${askedAlong ? '; the plain carry could not come to' : ''} ${sayCannot}` : ''}`);
  else if (cannot.length) console.log(`${id}: carried, though the plain carry cannot come to ${sayCannot}${hasPlay ? '' : ', and there is no play to sweep it along'}`);
  // Along the play, nothing wanders unless asked to, and then only after the play has ended.
  const minutes = num('--minutes', along ? 0 : 10);
  const carrying = !along && !process.argv.includes('--no-carry') && plan.length > 0;
  const outAtFirst = Object.fromEntries(createGame(level).parts.map((p) => [p.id, p.out]));
  const share = (minutes * 60000) / Math.max(1, plan.length);
  const sweeping = along || (carrying && !process.argv.includes('--no-sweep'));
  // The resting places the proof finds at each stage, which the sweep sets the player down at and
  // the coverage is counted against. They are searched before the wanderer starts, with the page
  // standing still, so that the search does not take the machine from the wander.
  const stagesOf = (level.stages ?? []).filter((s) => !s.from);
  const searched = performance.now();
  const proofs = stagesOf.length && !along ? await exploreEach(level, stagesOf) : [];
  const toSweep = proofs.map((f) => sweepPlaces(f.rested));
  // Along the play, every stage of the level, `from` or not, is searched, watching every part that
  // could be asked for at any of them, so that what is asked at a stage is only what its proof gets to.
  const proofsAll = along ? await exploreEach(level, watchedStages(level)) : [];
  const toSweepAll = proofsAll.map((f) => sweepPlaces(f.rested));
  const placesInAll = (along ? toSweepAll : toSweep).reduce((n, l) => n + l.length, 0);
  if (!along) await read(wanderer, { seed });
  if (along)
    console.log(
      `sweeping ${id} ${onWhat} along its play, at each stage the play says it has come to (the level lists ${(level.stages ?? []).length}), on ${workers} threads${minutes > 0 ? `, then wandering ${minutes} minutes from the start, seed ${seed}` : ', and no wandering'}; into ${out}`,
    );
  else
    console.log(
      `wandering ${id} ${onWhat} for ${minutes} minutes, seed ${seed}${carrying ? `, carried along ${plan.length} stages, ${(share / 1000).toFixed(0)}s of wandering each` : ', not carried'}: an asking every ${every}s of the game on ${workers} threads, a goal lost for ${hold}s is a finding; into ${out}`,
    );
  // A place was seen to take about 0.9 seconds of the wall's clock on level one on the GPU, setting
  // down, coming to rest, reading and handing over its asking; and each stage's water may be waited
  // for up to the hold before its sweep. So that is the guess, and the most it would be.
  if (sweeping) {
    const low = (placesInAll * 0.9) / 60;
    const high = low + ((along ? toSweepAll : plan).length * hold) / 60;
    console.log(`sweeping ${placesInAll} places (${(along ? toSweepAll : toSweep).map((l) => l.length).join(', ')} by stage; the proof's places searched in ${((performance.now() - searched) / 1000).toFixed(0)}s): expected to take ${Math.round(low)} to ${Math.round(high)} minutes besides the wandering, the more the less the water lies still`);
  }

  // Everything the wanderer did and saw, by the run it was in (a run ends at a restart) and the stage.
  const journal = { level: id, mode, speed, seed, every, hold, trials, workers, minutes, carrying, come: along ? 'along the play' : carrying ? 'carried' : 'not carried', play: along ? `tools/plays/${playId}.mjs` : null, uncarried: cannot, sweeping, plan, did: [], where: [], asks: [], findings: [], restarts: [], carries: [], sweeps: [], along: [] };
  let run = 0;
  // A leg is a stretch of wandering from one carry or restart to the next: an asking taken in one
  // leg is not counted towards a goal's loss in the next, since the player was moved in between.
  let leg = 0;
  let nextAsk = every;
  const captures = new Map();
  const results = new Map();
  let processed = 0;
  let wanderAsked = 0;
  let asked = 0;
  let busy = 0;
  let skipped = 0;
  let confirming = false;
  // Set by a restart: the carry is to begin again before the wanderer plays on.
  let recarry = false;
  // For each goal lost at the last asking of this leg, when it was first lost, and at how many askings since.
  let streaks = new Map();
  const capMs = [];
  const readMs = [];
  // How many steps of the game passed between asking for the water and taking the snapshot.
  const apart = [];
  // Each stage's wall-clock time wandered so far, the squares the wanderer was in while it wandered
  // it, and the goals met by an asking during it. `stage` is the one being wandered, by its place in
  // the plan; uncarried, the one the last asking's met goals say.
  const spent = plan.map(() => 0);
  const seen = plan.map(() => new Set());
  const metIn = plan.map(() => new Set());
  let stage = 0;

  const restart = async (why) => {
    journal.restarts.push({ run, why, at: await read(() => sluice.game.time) });
    await read(() => (sluice.shell.state === 'cleared' ? sluice.again() : sluice.restart()));
    run++;
    leg++;
    await read((n) => window.__wander.reseed(n), seed + run);
    nextAsk = every;
    streaks = new Map();
    recarry = carrying;
  };

  // Waits for the water to lie still, or for `hold` seconds of the game: see the carry below.
  const waitStill = async () => {
    const t0 = await read(() => sluice.game.time);
    let prev = waterOf(await read(() => sluice.water()));
    for (;;) {
      await tool.waitGame(1);
      const now = waterOf(await read(() => sluice.water()));
      const share = moving(prev.cells, now.cells, now.w);
      const t1 = await read(() => sluice.game.time);
      prev = now;
      if (share < STILL || t1 - t0 >= hold) return { seconds: +(t1 - t0).toFixed(1), still: share < STILL, moving: +share.toFixed(3) };
    }
  };

  // Comes to a stage: the wanderer paused, the player set down on each of the stage's goals not
  // yet met in turn, and the game left to run until they are and the water has done its work.
  const carryTo = async (i) => {
    const s = plan[i];
    await read(() => (window.__wander.paused = true));
    const at = await read(() => sluice.game.time);
    const setDown = [];
    for (const goal of s.setDown) {
      const before = await read((id) => sluice.game.byId[id].out, goal);
      if (before !== outAtFirst[goal]) continue;
      await read(async (id) => {
        const K = await import('/src/parts/index.js');
        const p = sluice.game.byId[id];
        const b = K[p.kind].box(p);
        sluice.teleport(b.x + b.w / 2 - sluice.tuning.playerW / 2, b.y + b.h / 2 - sluice.tuning.playerH / 2);
      }, goal);
      const met = await tool.waitFor(new Function(`return sluice.game.byId[${JSON.stringify(goal)}].out !== ${JSON.stringify(outAtFirst[goal])}`), 3);
      setDown.push({ id: goal, met, at: await read(() => sluice.game.time) });
    }
    // The water's parts are waited for until each is all the way (an `out` of 0.98 or more), or
    // `hold` seconds have gone. Nothing shorter will do: a bucket's `out` stays at nought for as
    // long as it is filling, and only rises once it is full and sinks.
    const begun = await read(() => sluice.game.time);
    let outs = {};
    while (s.water.length) {
      outs = await read((ids) => Object.fromEntries(ids.map((id) => [id, sluice.game.byId[id].out])), s.water);
      const now = await read(() => sluice.game.time);
      if (Object.values(outs).every((o) => o >= 0.98) || now - begun >= hold) break;
      await tool.waitGame(0.5);
    }
    // Before a sweep, the water is waited for until it lies still as well: until fewer than 2 in a
    // hundred of its particles change square of 32 pixels in a second of the game (`moving` in
    // tools/wander/sweep.js), or `hold` seconds have gone. A leak, a vessel draining, a flood
    // spreading, all go on after the parts the stage names have done their work, and the sweep asks
    // about the water as it comes to lie. A level with a tank that never empties or a fountain
    // running is never still, and then the limit is the rule.
    const stilled = sweeping && !swept[i] ? await waitStill() : null;
    const t = await read(() => sluice.game.time);
    // What happened while it was carried is the carry's and not the wander's.
    await read(() => {
      window.__wander.did.length = 0;
      window.__wander.where.length = 0;
      window.__wander.squares.clear();
      window.__wander.paused = false;
    });
    const where = await read(() => ({ x: Math.round(sluice.game.player.x), y: Math.round(sluice.game.player.y) }));
    const entry = { run, stage: s.name, at, setDown, waited: +(t - begun).toFixed(1), water: outs, stilled, from: where };
    journal.carries.push(entry);
    console.log(
      `  carried to "${s.name}" at ${at.toFixed(1)}s: set down on ${setDown.map((d) => `${d.id}${d.met ? '' : ' (not met)'}`).join(', ') || 'nothing'}, then ${(stilled ? entry.waited - stilled.seconds : entry.waited).toFixed(1)}s for ${s.water.join(', ') || 'nothing'}${stilled ? `, and ${stilled.seconds}s for the water to lie still: ${stilled.still ? 'it did' : 'it never did, and the limit was the rule'} (${(stilled.moving * 100).toFixed(1)}% of it moving a second when the sweep began)` : ''}; on from ${where.x},${where.y}`,
    );
    leg++;
    streaks = new Map();
    nextAsk = t + every;
  };
  // The first stage from `i` on with any of its share of wandering left, or still to be swept; the
  // number of stages if none is.
  const nextWith = (i) => {
    while (i < plan.length && spent[i] >= share && (!sweeping || swept[i])) i++;
    return i;
  };

  // A run's askings are taken in the order they were made, whatever order their answers come in,
  // and one at a time: an answer that lands while another is being taken waits for the loop below.
  let settling = false;
  const settle = async () => {
    if (settling) return;
    settling = true;
    try {
      await settleAll();
    } finally {
      settling = false;
    }
  };
  const settleAll = async () => {
    while (results.has(processed)) {
      const i = processed++;
      const r = results.get(i);
      results.delete(i);
      const cap = captures.get(i);
      const ask = { i, run: cap.run, leg: cap.leg, stage: plan[cap.stage]?.name ?? null, t: cap.t, x: cap.x, y: cap.y, due: cap.due.map(nameOf), met: cap.met, stages: cap.stages, seed: cap.seed, apart: cap.apart, ...r };
      delete ask.touched;
      journal.asks.push(ask);
      if (cap.leg !== leg || r.error) {
        if (r.error) console.log(`asking ${i} failed: ${r.error}`);
        captures.delete(i);
        continue;
      }
      if (r.unsettled) continue;
      for (const g of [...streaks.keys()]) if (!r.lost.includes(g)) streaks.delete(g);
      for (const g of r.lost) {
        const s = streaks.get(g) ?? { since: cap.t, asks: 0 };
        s.asks++;
        s.last = i;
        streaks.set(g, s);
      }
      const ripe = [...streaks].find(([, s]) => cap.t - s.since >= hold && s.asks >= 3);
      if (ripe && !confirming) await confirm(ripe[0], ripe[1], cap);
      // Captures no streak can still want are let go: only the last of a streak is ever saved.
      for (const k of [...captures.keys()]) if (k < processed - 1 && ![...streaks.values()].some((s) => s.last === k)) captures.delete(k);
    }
  };

  // A goal lost for long enough is asked again harder before it is believed, then saved, and the
  // player, stuck, is begun again.
  const confirm = async (goal, streak, cap) => {
    confirming = true;
    const strong = [];
    for (const s of [7, 8, 9]) {
      while (!pool.free()) await new Promise((r) => setTimeout(r, 50));
      strong.push(pool.ask(cap.snapText, cap.cells, { wanted: named(cap, [goal]), seed: s, trials: 50 }));
    }
    const answers = await Promise.all(strong);
    const agree = answers.filter((a) => a.lost.includes(goal)).length;
    if (agree < 3) {
      console.log(`  ${goal} lost from ${cap.x},${cap.y} for ${(cap.t - streak.since).toFixed(0)}s, but found by ${3 - agree} of 3 stronger searches: not a finding`);
      journal.findings.push({ doubted: true, goal, run, t: cap.t, x: cap.x, y: cap.y, since: streak.since, agree });
      streaks.delete(goal);
      confirming = false;
      return;
    }
    const { n, finding } = writeFinding(cap, goal, {
      by: 'wander',
      since: streak.since,
      asks: streak.asks,
      strong: answers.map((a, k) => ({ seed: 7 + k, lost: a.lost, rests: a.rests, steps: a.steps, ms: a.ms })),
    });
    console.log(`FINDING ${n}: ${goal} cannot be got to from x ${cap.x}, y ${cap.y} at ${cap.t.toFixed(1)}s (lost for ${(cap.t - streak.since).toFixed(0)}s of the game, ${streak.asks} askings, and by 3 of 3 stronger searches)\n  ${finding.command}`);
    await restart(`stuck: ${goal} lost from ${cap.x},${cap.y}`);
    confirming = false;
  };

  // A finding's folder, whether a wander or a sweep found it: `cap` is the asking it is saved from,
  // and `more` says how it was found.
  const writeFinding = (cap, goal, more) => {
    const n = journal.findings.filter((f) => !f.doubted).length + 1;
    const dir = join(out, `finding-${n}`);
    mkdirSync(dir, { recursive: true });
    const finding = {
      level: id,
      lab: lab ? 'tools/wander/levels.mjs' : null,
      mode,
      goal,
      wanted: cap.due.map(nameOf),
      lost: cap.lostThen ?? [goal],
      time: cap.t,
      player: { x: cap.x, y: cap.y },
      met: cap.met,
      stages: cap.stages,
      seed: cap.seed,
      wanderSeed: seed + run,
      trials,
      ...more,
      // Every time the player was set down in this run, before the finding: what was carried, and when.
      carried: journal.carries.filter((c) => c.run === run),
      // Every stage the play had been swept at, before the finding, when swept along a play.
      along: journal.along.map(({ stage, at }) => ({ stage, at })),
      command: `node tools/wander.mjs --load ${dir}`,
    };
    writeFileSync(join(dir, 'finding.json'), JSON.stringify(finding, null, 2));
    writeFileSync(join(dir, 'snapshot.json'), cap.snapText);
    if (cap.due.some((t) => typeof t !== 'string')) writeFileSync(join(dir, 'targets.json'), toPlain(cap.due));
    writeFileSync(join(dir, 'water.json'), waterText(cap.water));
    writeFileSync(join(dir, 'level.json'), levelText);
    if (cap.picture) writeFileSync(join(dir, 'picture.png'), cap.picture);
    const recent = (rows) => rows.filter((r) => r.run === run && r.row[0] >= cap.t - 30 && r.row[0] <= cap.t).map((r) => r.row);
    writeFileSync(join(dir, 'recent.json'), JSON.stringify({ did: { columns: 't left right jet freeze x y why steps-of-each-move', rows: recent(journal.did) }, where: { columns: 't x y vx vy onGround wet fuel', rows: recent(journal.where) } }));
    journal.findings.push({ ...finding, run, dir });
    return { n, dir, finding };
  };

  // What is asked for from a snapshot: the goals the stages say are due, unless a stage swept along
  // the play has said otherwise for as long as it is swept.
  const dueAsStages = (snap) => {
    const d = dueGoals(level, snap);
    return { ...d, by: 'due' };
  };
  let dueNow = dueAsStages;
  // Of the targets a capture was asked for, those named.
  const named = (cap, names) => cap.due.filter((t) => names.includes(nameOf(t)));

  // Takes the water and then the game, a step or two apart at most, and the picture if asked for:
  // all that an asking needs, and a finding's folder holds.
  const capture = async (picture) => {
    const t0 = performance.now();
    const c = await read(async () => {
      const a = performance.now();
      const asked = sluice.game.time;
      const w = await sluice.water();
      const b = performance.now();
      const s = await sluice.snapshot();
      return { w, s, t: sluice.game.time, ms: b - a, apart: Math.round((sluice.game.time - asked) * 60) };
    });
    const shot = picture ? await page.screenshot() : null;
    capMs.push(performance.now() - t0);
    readMs.push(c.ms);
    apart.push(c.apart);
    const water = waterOf(c.w);
    const snap = relink(level, parsePlain(c.s).snapshot);
    const due = dueNow(snap);
    const i = asked++;
    return { i, run, leg, stage, t: c.t, x: Math.round(snap.player.x), y: Math.round(snap.player.y), won: snap.won, due: due.due, by: due.by, met: due.met, stages: due.stages, question: due.question ?? (due.stages?.join(' / ') || null), seed: seed * 100000 + i, apart: c.apart, snapText: c.s, snap, cells: water.cells, water: c.w, picture: shot };
  };

  // Askings handed to the threads in the order they were made, each as soon as one is free, without
  // waiting for the answer: the promise given back is of the answer. The stronger searches of a place
  // lost (`first`) go before the first askings still waiting, so that a target lost from five places
  // running is known after those five, not after every place of the stage has been asked once. What
  // is asked is decided as it is handed over (`opts()`), so that a target given up on meanwhile is
  // left out; `{ skip }` there, and it is not asked at all.
  const jobs = [];
  let handed = 0;
  let handing = false;
  const handOver = async () => {
    if (handing) return;
    handing = true;
    try {
      while (jobs.length) {
        while (!pool.free()) await new Promise((r) => setTimeout(r, 20));
        jobs.sort((a, b) => b.first - a.first || a.n - b.n);
        jobs.shift().start();
      }
    } finally {
      handing = false;
    }
  };
  const askFree = (cap, opts, first = false) =>
    new Promise((done, fail) => {
      jobs.push({
        n: handed++,
        first,
        start: () => {
          const o = opts();
          if (o.skip) return done({ lost: [], asked: [], skipped: o.skip, rests: 0, steps: 0, ms: 0 });
          pool.ask(cap.snapText, cap.cells, o).then((r) => done({ ...r, asked: o.wanted.map(nameOf) }), fail);
        },
      });
      handOver();
    });
  // What is left to ask of a capture's targets (`among`, its own if not said), the given up left out.
  const toAsk = (cap, dropped, among = cap.due) => {
    if (stopNow()) return { skip: `the run was cut short (${stopped}) before it was asked` };
    const wanted = among.filter((t) => !dropped.has(nameOf(t)));
    return wanted.length ? { wanted } : { skip: `given up in this stage: ${among.map(nameOf).join(', ')} lost from ${RUNNING} places running` };
  };

  // The sweep of a stage: the player set down at each of the proof's resting places there in turn,
  // asked from where they come to rest, and every place lost gone back to once all have been asked.
  // Come to rest is still for ten frames at speed 1: as many of the game's steps at any speed.
  const settleThere = (speed) =>
    new Promise((done) => {
      const t0 = sluice.game.time;
      const enough = Math.ceil(10 / speed);
      let calm = 0;
      const look = () => {
        const p = sluice.game.player;
        const still = (p.onGround && Math.abs(p.vx) < 1 && Math.abs(p.vy) < 1) || (p.wet > 0.4 && Math.abs(p.vy) < 15);
        calm = still ? calm + 1 : 0;
        if (calm >= enough || sluice.game.time - t0 >= 2 || sluice.shell.state !== 'playing') done({ x: p.x, y: p.y, rested: calm >= enough, state: sluice.shell.state });
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  // `guard`, along a play: `before(place)`, why a place is to be left alone (or null), tried before
  // the player is set down there; `after(cap)`, what being set down there changed of what the play
  // depends on, the game kept at the start of the sweep put back before it says so. A place that
  // changed anything is put back and asked as it was captured, and the way out reached there is put
  // back and counted as asked (`visitAlong` in tools/wander/along.js); carried, it is begun again.
  const sweepAt = async ({ name, list, wait = null, guard = null, recome = null }) => {
    const began = Date.now();
    const from = await read(() => ({ x: sluice.game.player.x, y: sluice.game.player.y }));
    const places = sweepOrder(list, from);
    await read(() => window.__wander && (window.__wander.paused = true));
    const seenTimes = new Map();
    const record = [];
    let ended = null;
    const visit = async (place) => {
      const again = (seenTimes.get(place.square) ?? 0) + 1;
      seenTimes.set(place.square, again);
      const here = { square: place.square, place: { x: place.x, y: place.y } };
      if (ended) {
        record.push({ ...here, came: null, asked: false, again: again > 1, why: 'the way out had been reached in this sweep' });
        return null;
      }
      // Along a play: left alone only where no player can be; the way out reached is put back and
      // counted asked; any other change is put back and the place asked as it was captured.
      if (guard) {
        const r = await visitAlong(place, {
          guard,
          setDown: async (p) => {
            await read(([x, y]) => sluice.teleport(x, y), [p.x, p.y]);
            const at = await read(settleThere, speed);
            return { state: at.state, came: { x: Math.round(at.x), y: Math.round(at.y), square: squareOf(at.x + 5, at.y + 7), rested: at.rested } };
          },
          capture: () => capture(again > 1),
        });
        const forecast = forecasts.get(place.square);
        const row = { ...here, ...r.row, again: again > 1, ...(forecast?.length ? { forecast: sayChanges(forecast) } : {}) };
        if (r.cap && !r.cap.due.length) Object.assign(row, { asked: false, why: row.why ? `${row.why}; nothing to ask` : 'nothing to ask' });
        record.push(row);
        trace(`set down at ${place.x},${place.y}: ${row.asked ? 'to be asked' : 'not asked'}${row.why ? ` (${row.why})` : ''}`);
        if (!r.cap || !r.cap.due.length) return null;
        r.cap.place = place;
        r.cap.came = row.came;
        Object.assign(row, { due: r.cap.due.map(nameOf), by: r.cap.by, question: r.cap.question });
        r.cap.row = row;
        return r.cap;
      }
      const why = guard?.before(place);
      if (why) {
        record.push({ ...here, came: null, asked: false, again: again > 1, kept: true, why });
        return null;
      }
      await read(([x, y]) => sluice.teleport(x, y), [place.x, place.y]);
      const at = await read(settleThere, speed);
      const came = { x: Math.round(at.x), y: Math.round(at.y), square: squareOf(at.x + 5, at.y + 7), rested: at.rested };
      if (at.state !== 'playing') {
        record.push({ ...here, came, asked: false, again: again > 1, why: 'the way out was reached there' });
        if (guard) {
          ended = { place: here.place, came };
          return null;
        }
        await restart(`reached the way out when set down at ${place.x},${place.y}`);
        recarry = false;
        await recome();
        await read(() => window.__wander && (window.__wander.paused = true));
        return null;
      }
      const cap = await capture(again > 1);
      cap.place = place;
      cap.came = came;
      const changed = (await guard?.after(cap)) ?? [];
      if (changed.length) {
        record.push({ ...here, came, asked: false, again: again > 1, kept: true, changes: changed, why: `set down there, it changed ${sayChanges(changed)}` });
        return null;
      }
      if (!cap.due.length) {
        record.push({ ...here, came, asked: false, again: again > 1, why: guard ? 'nothing to ask' : 'nothing due' });
        return null;
      }
      const row = { ...here, came, asked: true, again: again > 1, due: cap.due.map(nameOf), by: cap.by, question: cap.question };
      record.push(row);
      cap.row = row;
      return cap;
    };
    // `--trace`: every place and every asking said as it goes, for a sweep that is slow to end.
    const trace = process.argv.includes('--trace') ? (m) => console.log(`    [${name}] ${m}`) : () => {};
    const ask = async (cap, dropped) => {
      const r = await askFree(cap, () => {
        const o = toAsk(cap, dropped);
        return o.skip ? o : { wanted: o.wanted, seed: cap.seed, trials };
      });
      if (r.skipped) {
        trace(`not asked from ${cap.x},${cap.y}: ${r.skipped}`);
        // The first asking alone says whether a place was asked; going back to it does not unsay it.
        if (!cap.row.again && cap.row.ms === undefined) Object.assign(cap.row, { asked: false, why: r.skipped });
        return r;
      }
      trace(`asked from ${cap.x},${cap.y} for ${r.asked.join(', ')}: ${r.lost?.length ? `lost ${r.lost.join(', ')}` : 'nothing lost'}${r.unsettled ? ', unsettled' : ''} in ${r.ms} ms`);
      cap.lostThen = r.lost;
      Object.assign(cap.row, { due: r.asked, lost: r.lost, unsettled: r.unsettled, ms: r.ms, rests: r.rests });
      return r;
    };
    const strong = async (cap, goals, dropped) => {
      trace(`the stronger searches from ${cap.x},${cap.y} for ${goals.join(', ')}`);
      const answers = await Promise.all(
        [7, 8, 9].map((sd) =>
          askFree(
            cap,
            () => {
              const o = toAsk(cap, dropped, named(cap, goals));
              return o.skip ? o : { wanted: o.wanted, seed: sd, trials: 50 };
            },
            true,
          ),
        ),
      );
      trace(`the stronger searches from ${cap.x},${cap.y}: ${answers.map((a) => (a.skipped ? 'not asked' : `${a.lost.length ? 'lost' : 'found'} in ${a.ms} ms`)).join(', ')}`);
      cap.strongAnswers = answers.map((a, k) => ({ seed: 7 + k, lost: a.lost, rests: a.rests, steps: a.steps, ms: a.ms, ...(a.skipped ? { skipped: a.skipped } : {}) }));
      return goals.filter((g) => answers.every((a) => !a.skipped && a.lost.includes(g)));
    };
    const r = await sweepStage(places, { visit, ask, strong, stop: stopNow });
    const firsts = record.filter((x) => !x.again);
    const inSquare = firsts.filter((x) => x.asked && x.came.square === x.square).length;
    const elsewhere = firsts.filter((x) => x.asked && x.came.square !== x.square);
    const unasked = firsts.filter((x) => !x.asked);
    const keptOut = unasked.filter((x) => x.kept);
    const nothing = unasked.filter((x) => /nothing (to ask|due)$/.test(x.why ?? ''));
    // Along a play: the places put back after their set-down changed something, the way out reached
    // among them, and those the forecast in Node said would change something.
    const putBack = firsts.filter((x) => x.putBack);
    const won = firsts.filter((x) => x.won);
    const forecast = firsts.filter((x) => x.forecast);
    const askedFor = [...new Set(firsts.filter((x) => x.asked).flatMap((x) => x.due ?? []))];
    const seconds = Math.round((Date.now() - began) / 1000);
    const said = (c) => ({ x: c.x, y: c.y, t: c.t, place: c.place, came: c.came, lost: c.lostThen, strong: c.strongAnswers });
    for (const f of r.findings) {
      for (const goal of f.goals) {
        const { n, finding } = writeFinding(f.second.cap, goal, { by: 'sweep', stage: name, place: f.place, first: said(f.first.cap), second: said(f.second.cap), strong: f.second.cap.strongAnswers });
        console.log(`FINDING ${n}: ${goal} cannot be got to from x ${f.second.cap.x}, y ${f.second.cap.y}, set down at ${f.place.x},${f.place.y} in the sweep of "${name}" (lost at ${f.first.cap.t.toFixed(1)}s and again at ${f.second.cap.t.toFixed(1)}s, and by 3 of 3 stronger searches both times)\n  ${finding.command}`);
      }
    }
    // A target lost from five places running is one finding: the last of the five is gone back to for
    // a picture of it (unless the run is stopping), and saved as it was asked the first time, asking
    // for that target alone, so that `--load` asks it again.
    for (const e of r.everywhere) {
      const last = e.places.at(-1).cap;
      const shot = stopped ? null : await visit(e.places.at(-1).place);
      const cap = { ...last, due: named(last, [e.target]), lostThen: [e.target], picture: shot?.picture ?? null };
      const { n, finding } = writeFinding(cap, e.target, { by: 'sweep', everywhere: true, stage: name, place: e.places.at(-1).place, places: e.places.map((p) => said(p.cap)), strong: last.strongAnswers });
      console.log(`FINDING ${n}: ${e.target} cannot be got to from anywhere asked at this stage: five of five, in the sweep of "${name}" (${e.places.map((p) => `${p.cap.x},${p.cap.y}`).join('; ')}, by 3 of 3 stronger searches at each); not asked for again in this stage\n  ${finding.command}`);
    }
    // Whose question was asked: the stages the asked places' targets were the question of.
    const question = [...new Set(record.filter((x) => x.question).map((x) => x.question))];
    // Cut short: the sweep stopped visiting, or every place was visited and some were never asked, the
    // run stopping while their askings waited for a thread.
    const leftWaiting = firsts.filter((x) => /^the run was cut short/.test(x.why ?? '')).length;
    const cut = r.cut ? { ...r.cut, why: stopped } : leftWaiting ? { at: places.length - leftWaiting, of: places.length, again: false, why: stopped } : null;
    const entry = { run, stage: name, seconds, wait, places: places.length, inSquare, elsewhere: elsewhere.length, unasked: unasked.length, keptOut: keptOut.length, nothing: nothing.length, askedFor, question, keptOnce: r.kept.length, findings: r.findings.length + r.everywhere.length, everywhere: r.everywhere.map((e) => e.target), putBack: putBack.length, won: won.length, forecast: forecast.length, cut, ended, record };
    journal.sweeps.push(entry);
    const whys = (list) => [...new Set(list.map((x) => x.why.replace(/ \(.*$/, '').replace(/:.*$/, '')))].slice(0, 8).join('; ');
    console.log(
      `  swept "${name}" in ${seconds}s${cut ? ` and CUT SHORT (${stopped}) after ${cut.again ? `all ${cut.of} places, going back to ${cut.left} lost once` : `${cut.at} of its ${cut.of} places`}` : ''}${question.length && question.join() !== name ? `, asking the question of "${question.join('", "')}"` : ''}: ${places.length} places, asked from ${inSquare} in their square${elsewhere.length ? `, ${elsewhere.length} where the player came to rest elsewhere (${elsewhere.slice(0, 4).map((x) => `${Math.round(x.place.x)},${Math.round(x.place.y)} to ${x.came.x},${x.came.y}`).join('; ')})` : ''}${unasked.length ? `, ${unasked.length} not asked (${whys(unasked)})` : ''}; asked for ${askedFor.join(', ') || 'nothing: nothing to ask'}; ${r.kept.length} lost once (${r.again.length} gone back to), ${r.findings.length + r.everywhere.length} findings${r.everywhere.length ? ` (${r.everywhere.map((e) => `${e.target}, lost from five places running`).join('; ')})` : ''}${guard ? `; the kept game put back after ${putBack.length} (the way out reached from ${won.length}), ${forecast.length} forecast to change something` : ''}`,
    );
    await read(() => {
      if (!window.__wander) return;
      window.__wander.did.length = 0;
      window.__wander.where.length = 0;
      window.__wander.squares.clear();
      window.__wander.paused = false;
    });
    leg++;
    streaks = new Map();
    nextAsk = (await read(() => sluice.game.time)) + every;
    return entry;
  };
  const swept = plan.map(() => null);
  // What the forecast in Node said each place's set-down would change, by its square, for the stage
  // being swept along a play.
  const forecasts = new Map();

  // The play's own checks, as it makes them (see below).
  const playChecks = [];
  // Along the play: each of the level's stages, and how it was come to and swept.
  const alongRows = (level.stages ?? []).map((s) => ({ stage: s.name, from: !!s.from, come: null, entry: null }));
  // The play stopped at a stage it says it has come to: the water waited for, the game kept, the
  // stage swept from the proof's places there, and the kept game put back (`sweepAlong` in
  // tools/wander/along.js), so that the play goes on from exactly the game it had. A stage come to
  // after one of the play's own checks failed in the beat that led to it is not swept.
  let checksAtLast = 0;
  const pausedFor = async (work) => {
    const was = await read(() => sluice.shell.state);
    if (was === 'playing') await read(() => sluice.pause());
    try {
      return await work();
    } finally {
      if (was === 'playing') await read(() => sluice.resume());
    }
  };
  // The whole game, every particle, the log and the splits, kept in the page, as tools/kept/keep.js
  // keeps them; and how long the play's own record in the page (`window.__rec`, where it keeps one)
  // was, so that what the sweep added to it is cut away when the game is put back.
  // `slot` is where in the page it is kept: the sweep's own, or the play's, kept as the play left it.
  const takeGame = (slot) =>
    pausedFor(() =>
      read(async (slot) => {
        const k = await sluice.kept.take();
        window[slot] = { text: await sluice.snapshot(), ...k, log: JSON.parse(JSON.stringify(sluice.log)), rec: Array.isArray(window.__rec) ? window.__rec.length : null };
        return window[slot].text;
      }, slot),
    );
  const keepGame = () => takeGame('__sweepKept').then((text) => (keptState = touchState(level, relink(level, parsePlain(text).snapshot))));
  // What the play depends on in the game as the sweep kept it: what each place, and the end of the
  // sweep, is compared with.
  let keptState = null;
  const putGame = (slot = '__sweepKept') =>
    pausedFor(() =>
      read(async (slot) => {
        const { parseSnapshot } = await import('/tools/kept/page.js');
        const { relink } = await import('/tools/wander/plain.js');
        const k = window[slot];
        // The way out reached by a set-down has cleared the run: begun again first, then put back.
        if (sluice.shell.state === 'cleared') sluice.again();
        await sluice.kept.put({ snapshot: relink(sluice.game.level, parseSnapshot(k.text).snapshot), particles: k.particles.slice(), sources: k.sources, sensors: k.sensors, seen: k.seen, splits: k.splits, log: JSON.parse(JSON.stringify(k.log)) });
        if (k.rec !== null && Array.isArray(window.__rec) && window.__rec.length > k.rec) window.__rec.length = k.rec;
        return sluice.snapshot();
      }, slot),
    ).then((text) => (putLast = text));
  // The game as it was put back, read before a step is taken: what the end of a sweep is compared by,
  // since a machine that moves by itself (a tipper swinging) has moved again a few steps later.
  let putLast = null;
  // The stages the play has come to, by their index, in its order.
  const cameTo = [];
  // Each of the level's stages, swept to its end or not and why not: what the end of the run says,
  // and run.json, as the run goes.
  const stageStatus = () =>
    (level.stages ?? []).map((st, k) => {
      const cutWhy = (w) => `cut short (${w.cut.why}) ${w.cut.again ? `going back to ${w.cut.left} places lost once` : `after ${w.cut.at} of its ${w.cut.of} places`}`;
      if (along) {
        const r = alongRows[k];
        if (r.entry?.cut) return { name: st.name, swept: false, why: cutWhy(r.entry) };
        if (r.entry) return { name: st.name, swept: true };
        return { name: st.name, swept: false, why: r.why ?? (stopped ? `not come to: the run was cut short (${stopped})` : 'not come to by the play') };
      }
      const j = plan.findIndex((c) => c.name === st.name);
      if (j < 0) return { name: st.name, swept: false, why: 'not carried to: a place of its own' };
      const w = swept[j];
      if (w?.cut) return { name: st.name, swept: false, why: cutWhy(w) };
      if (w) return { name: st.name, swept: true };
      return { name: st.name, swept: false, why: stopped ? `not come to: the run was cut short (${stopped})` : sweeping ? 'not come to' : 'not swept: --no-sweep' };
    });
  const foundSoFar = () => journal.findings.filter((f) => !f.doubted).length;
  // run.json as it stands, written after each stage's sweep, so that a run stopped some other way
  // than its end still says what it swept and what it did not.
  const progress = () => writeFileSync(join(out, 'run.json'), JSON.stringify({ ...journal, done: false, stages: stageStatus() }));
  unfinished = (why) => {
    const v = verdict(stageStatus(), foundSoFar(), why);
    writeFileSync(join(out, 'run.json'), JSON.stringify({ ...journal, done: false, stages: stageStatus(), verdict: v }));
    console.log(`\n${v.line}\neverything it did and saw: ${join(out, 'run.json')}`);
  };
  const stageHook = async (name) => {
    const i = stageIndex(level, name);
    const row = alongRows[i];
    const at = await read(() => sluice.game.time);
    const failedHere = failedSince(playChecks, checksAtLast);
    checksAtLast = playChecks.length;
    if (row.come) {
      console.log(`  the play says "${name}" again at ${at.toFixed(1)}s: it was swept the first time`);
      journal.along.push({ stage: name, at, again: true });
      return;
    }
    // The stages the play came to before this one, in its order: whose question an aside asks.
    const before = cameTo.slice();
    cameTo.push(i);
    if (failedHere) {
      Object.assign(row, { come: 'along', entry: null, changes: null, at, why: `not swept: the play's own check failed before it: ${failedHere}` });
      journal.along.push({ stage: name, at, notSwept: failedHere });
      console.log(`  along the play to "${name}" at ${at.toFixed(1)}s: ${row.why}`);
      return;
    }
    // Cut short: the play is stopped here, and this stage and those after it are named as not swept.
    if (stopNow()) {
      Object.assign(row, { come: 'along', entry: null, changes: null, at, why: `not swept: the run was cut short (${stopped}) before it` });
      throw new CutShort();
    }
    stage = i;
    const back = await read(() => ({ player: { ...sluice.game.player }, held: { ...sluice.held } }));
    // The game as the play left it, kept before anything is let go of: the play goes on from this,
    // and not from the game after the wait for the water and the sweep. Waited for with the controls
    // let go, a player the play had in flight falls (at level five's "the pump turned", to the floor
    // by the first lever, which the play's walk to the lift then threw back: the pump stopped, and
    // every beat after it failed).
    const asLeft = touchState(level, relink(level, parsePlain(await takeGame('__playKept')).snapshot));
    await read(() => sluice.hold({ left: false, right: false, jet: false, freeze: false }));
    const stilled = await waitStill();
    // What the play depends on, as the game's own snapshot has it, before the sweep.
    const snap0 = relink(level, parsePlain(await read(() => sluice.snapshot())).snapshot);
    const water0 = waterOf(await read(() => sluice.water()));
    const state0 = touchState(level, snap0);
    const g = createGame(level);
    const open = openFrom(g, snap0);
    forecasts.clear();
    keptState = null;
    // At an aside stage, the main line's question (`askedAlong` in tools/wander/along.js).
    dueNow = (snap) => {
      const a = askedAtStage(level, i, snap, proofsAll, before);
      return { due: a.asked, by: a.by, met: a.met, stages: [name], question: level.stages[a.question].name };
    };
    let done;
    try {
      done = await sweepAlong({
        keep: keepGame,
        put: () => putGame(),
        sweep: (undo) =>
          sweepAt({
            name,
            list: toSweepAll[i],
            wait: stilled,
            guard: alongGuard({
              // The forecast in Node, against the same span with the player left where they were:
              // what it says the set-down would change is kept for the table, and leaves the place
              // alone only if putting the game back could not give it back (`leaveAlone`).
              before(place) {
                const r = predictSettle(level, g, snap0, water0.cells, place, undefined, undefined, open);
                forecasts.set(place.square, r.changes);
                return leaveAlone(r);
              },
              stateOf: (cap) => touchState(level, cap.snap),
              start: keptState ?? state0,
              undo,
            }),
          }),
      });
    } finally {
      dueNow = dueAsStages;
      // And the game as the play left it put back, whatever the sweep did.
      await putGame('__playKept');
    }
    // The controls the play held, held again: the game is the one the play left.
    await read((h) => sluice.hold(h), back.held);
    const entry = done.entry;
    // What differs from the game the play left, once the kept game is back, as it was put back:
    // nothing, if it was put back.
    const snap1 = relink(level, parsePlain(putLast ?? (await read(() => sluice.snapshot()))).snapshot);
    const changes = stateChanges(asLeft, touchState(level, snap1));
    const p1 = snap1.player;
    const putBacks = done.puts - 1;
    Object.assign(row, { come: 'along', entry, changes, at, putBacks });
    journal.along.push({ stage: name, at, stilled, back: { x: Math.round(p1.x), y: Math.round(p1.y) }, changes, putBacks, keptOut: entry.record.filter((x) => x.kept && !x.again).map((x) => ({ place: x.place, why: x.why })) });
    console.log(
      `  along the play to "${name}" at ${at.toFixed(1)}s: ${stilled.seconds}s for the water to lie still (${stilled.still ? 'it did' : 'it never did, and the limit was the rule'}); the kept game put back ${putBacks ? `after ${putBacks} place${putBacks > 1 ? 's' : ''} that changed what the play depends on, and ` : ''}at the end, the player at ${Math.round(p1.x)},${Math.round(p1.y)}; ${changes.length ? `and still it differs: ${sayChanges(changes)}` : 'nothing the play depends on differs'}`,
    );
    progress();
    if (entry.cut) throw new CutShort();
  };

  // The play itself, with the kit tools/play.mjs hands it, its checks printed as it prints them.
  let playError = null;
  if (along) {
    const play = await loadPlay(playId);
    if (play.refused) {
      console.log(`FAIL ${play.refused}`);
      process.exit(1);
    }
    const parts = await read(() => sluice.game.level.parts);
    const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
    const check = (name, ok, detail = '') => {
      playChecks.push({ name, ok: !!ok, detail });
      console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
    };
    const playBegan = Date.now();
    try {
      await runBeats(play, kitFor(play, { ...tool, check, shot: async () => {}, parts, byId }), { hook: stageHook });
    } catch (e) {
      if (e instanceof CutShort) console.log(`the play stopped: the run was cut short (${stopped})`);
      else {
        playError = e.message;
        console.log(`the play stopped: ${e.message}`);
      }
    }
    journal.playSeconds = Math.round((Date.now() - playBegan) / 1000);
    if (minutes > 0 && !stopped) {
      await read(wanderer, { seed });
      if ((await read(() => sluice.shell.state)) === 'cleared') await restart('the play reached the way out');
    }
  }

  const began = Date.now();
  // Uncarried, the wander ends at the wall's minutes; carried, once every stage has had its share,
  // with a stage's share running on while a goal is being lost, so the wall's end is a backstop.
  // Along a play it wanders only after the play, and only for the minutes asked for.
  const end = carrying ? Infinity : along && minutes <= 0 ? 0 : began + minutes * 60000;
  let played = 0;
  let lastT = along ? await read(() => sluice.game.time) : 0;
  let lastWall = Date.now();
  const inflight = new Set();
  // Each stage is swept once, after the carry that first comes to it.
  const arrive = async (i) => {
    await carryTo(i);
    if (sweeping && !swept[i]) {
      const wait = journal.carries.filter((c) => c.stage === plan[i].name).at(-1)?.stilled ?? null;
      swept[i] = await sweepAt({ name: plan[i].name, list: toSweep[i], wait, recome: () => carryTo(i) });
      progress();
    }
    lastT = await read(() => sluice.game.time);
    lastWall = Date.now();
  };
  if (carrying && !stopNow()) await arrive(stage);
  while (Date.now() < end && !stopNow()) {
    await page.waitForTimeout(200);
    const st = await read(() => {
      const W = window.__wander;
      const squares = [...W.squares];
      W.squares.clear();
      return { t: sluice.game.time, state: sluice.shell.state, did: W.did.splice(0), where: W.where.splice(0), squares };
    });
    const wall = Date.now();
    for (const row of st.did) journal.did.push({ run, stage, row });
    for (const row of st.where) journal.where.push({ run, stage, row });
    for (const k of st.squares) seen[stage]?.add(k);
    if (!confirming && !recarry) spent[stage] += wall - lastWall;
    lastWall = wall;
    played += Math.max(0, st.t - lastT);
    lastT = st.t;
    if (st.state === 'cleared') {
      console.log(`  the wanderer reached the way out at ${st.t.toFixed(1)}s: begun again`);
      await restart('reached the way out');
      lastT = 0;
    }
    if (confirming) continue;
    if (carrying && (recarry || (spent[stage] >= share && !streaks.size))) {
      // Begun again, the carry starts over from the first stage with any share left; otherwise it
      // goes on to the next stage that has.
      const next = nextWith(recarry ? 0 : stage + 1);
      recarry = false;
      if (next >= plan.length) break;
      stage = next;
      await arrive(stage);
      continue;
    }
    if (st.t < nextAsk) continue;
    nextAsk = st.t + every;
    if (!pool.free()) {
      busy++;
      continue;
    }
    const entry = await capture(true);
    if (entry.won) continue;
    // Uncarried, the stage being wandered is the one the met goals say.
    if (!carrying) {
      const k = plan.findIndex((s) => s.name === entry.stages.at(-1));
      if (k >= 0) entry.stage = stage = k;
    }
    for (const g of entry.met) metIn[stage]?.add(g);
    // The wander's askings are taken in their own order, counted apart from the sweep's: they are
    // judged one after another from the first, and a sweep's asking is never one of them.
    const i = (entry.i = wanderAsked++);
    captures.set(i, entry);
    if (!entry.due.length) {
      skipped++;
      results.set(i, { lost: [], rests: 0, steps: 0, ms: 0, nothing: true });
      await settle();
      continue;
    }
    const p = pool.ask(entry.snapText, entry.cells, { wanted: entry.due, seed: entry.seed, trials }).then(async (r) => {
      entry.lostThen = r.lost;
      results.set(i, r);
      inflight.delete(p);
      await settle();
    });
    inflight.add(p);
  }
  await read(() => window.__wander && (window.__wander.running = false));
  await Promise.all(inflight);
  const wall = (Date.now() - began) / 1000;
  const consoleErrors = [...new Set(tool.errors)];
  await tool.close();
  await pool.close();

  // What was looked at, stage by stage, against the resting places the proof finds at each.
  const looked = plan.map((s, i) => {
    const rows = journal.where.filter((w) => w.stage === i).map((w) => w.row);
    const xs = rows.map((r) => r[1]);
    const ys = rows.map((r) => r[2]);
    const c = coverage(proofs[i]?.rested ?? [], seen[i]);
    const sw = swept[i];
    const sweep = sw ? { seconds: sw.seconds, wait: sw.wait, squares: sw.places, inSquare: sw.inSquare, elsewhere: sw.elsewhere, unasked: sw.unasked, keptOnce: sw.keptOnce, findings: sw.findings } : null;
    return { stage: s.name, sweep, seconds: Math.round(spent[i] / 1000), ...c, x: xs.length ? [Math.min(...xs), Math.max(...xs)] : null, y: ys.length ? [Math.min(...ys), Math.max(...ys)] : null, met: [...metIn[i]] };
  });

  const done = journal.asks.filter((a) => !a.nothing && !a.error);
  const ms = done.map((a) => a.ms).sort((a, b) => a - b);
  const pct = (list, k) => (list.length ? Math.round(list[Math.min(list.length - 1, Math.floor(list.length * k))]) : 0);
  const sorted = (l) => [...l].sort((a, b) => a - b);
  const found = journal.findings.filter((f) => !f.doubted);
  const doubted = journal.findings.filter((f) => f.doubted);
  journal.summary = {
    wall,
    played,
    asked,
    answered: done.length,
    nothingDue: skipped,
    busy,
    unsettled: done.filter((a) => a.unsettled).length,
    lostAtAnAsking: done.filter((a) => a.lost?.length && !a.unsettled).length,
    askMs: { median: pct(ms, 0.5), p90: pct(ms, 0.9), max: ms.at(-1) ?? 0 },
    readMs: { median: pct(sorted(readMs), 0.5), max: Math.round(Math.max(0, ...readMs)) },
    captureMs: { median: pct(sorted(capMs), 0.5), max: Math.round(Math.max(0, ...capMs)) },
    stepsApart: { median: pct(sorted(apart), 0.5), max: Math.max(0, ...apart) },
    restarts: journal.restarts.length,
    wins: journal.restarts.filter((r) => r.why === 'reached the way out').length,
    findings: found.length,
    doubted: doubted.length,
    looked,
    play: along ? { seconds: journal.playSeconds, checks: playChecks.length, failed: playChecks.filter((c) => !c.ok).map((c) => c.name), stopped: playError, consoleErrors } : null,
  };
  // What was swept and what was not, stage by stage, and whether the run was done or cut short.
  const closing = verdict(stageStatus(), found.length, stopped);
  Object.assign(journal, { done: closing.done, cut: stopped, stages: stageStatus(), verdict: closing });
  // The journal without the captures' bulk: a finding's folder holds those it needs.
  writeFileSync(join(out, 'run.json'), JSON.stringify(journal));
  const s = journal.summary;
  if (along) {
    const failed = playChecks.filter((c) => !c.ok);
    console.log(`\nthe play took ${(journal.playSeconds / 60).toFixed(1)} minutes with its sweeps: ${playChecks.length - failed.length} of its ${playChecks.length} checks passed${failed.length ? `; FAILED: ${failed.map((c) => c.name).join(' | ')}` : ''}${playError ? `; it stopped: ${playError}` : ''}${consoleErrors.length ? `; errors on the console: ${consoleErrors.slice(0, 3).join(' | ')}` : ''}`);
  }
  console.log(`\nplayed ${(wall / 60).toFixed(1)} minutes by the wall and ${(played / 60).toFixed(1)} of the game's, in ${journal.restarts.length + 1} runs, ${journal.carries.length} carries`);
  if (sweeping) {
    const rows = journal.sweeps.flatMap((w) => w.record).filter((r) => r.asked && r.ms !== undefined);
    const sms = rows.map((r) => r.ms).sort((a, b) => a - b);
    const took = journal.sweeps.reduce((n, w) => n + w.seconds, 0);
    const waited = journal.carries.reduce((n, c) => n + (c.stilled?.seconds ?? 0), 0) + journal.along.reduce((n, a) => n + (a.stilled?.seconds ?? 0), 0);
    s.sweep = { asked: rows.length, lost: rows.filter((r) => r.lost?.length).length, seconds: took, waited: Math.round(waited), askMs: { median: pct(sms, 0.5), p90: pct(sms, 0.9), max: sms.at(-1) ?? 0 } };
    writeFileSync(join(out, 'run.json'), JSON.stringify(journal));
    console.log(`the sweep asked from ${rows.length} places (${s.sweep.lost} lost at the first asking) in ${(took / 60).toFixed(1)} minutes, besides ${(waited / 60).toFixed(1)} waiting for the water; an asking took ${s.sweep.askMs.median} ms (median), ${s.sweep.askMs.p90} ms (one in ten longer), ${s.sweep.askMs.max} ms at most`);
  }
  console.log(`the wander asked ${journal.asks.length} times (${s.answered - s.unsettled} answered, ${s.unsettled} where the player never came to rest, ${s.nothingDue} with nothing due, and ${s.busy} times every thread was still busy)`);
  console.log(`an asking took ${s.askMs.median} ms (median), ${s.askMs.p90} ms (one in ten longer), ${s.askMs.max} ms at most; reading the water back ${s.readMs.median} ms, and the whole capture with the picture ${s.captureMs.median} ms; the water and the game were taken ${s.stepsApart.median} steps apart (${s.stepsApart.max} at most)`);
  console.log(`a goal was lost at ${s.lostAtAnAsking} askings; ${doubted.length} long losses were found by a stronger search; the way out was reached ${s.wins} times`);
  const range = (r) => (r ? `${r[0]}..${r[1]}` : '-');
  if (sweeping) {
    // One line a stage of the level, how it was come to, and what was asked for at it. A stage
    // where nothing could be asked says so: that is not the same as having found nothing there.
    const table = (level.stages ?? []).map((st, k) => {
      if (along) {
        const r = alongRows[k];
        return { stage: st.name, come: r.come ?? 'never', w: r.entry, changes: r.changes ?? null, why: r.why ?? null };
      }
      const j = plan.findIndex((c) => c.name === st.name);
      return { stage: st.name, come: j < 0 ? 'never' : 'carried', w: j < 0 ? null : swept[j], changes: null };
    });
    console.log(`\nwhat was swept, stage by stage: the proof's resting places, one a square of 32 pixels, set down at and asked from`);
    console.log(
      `  ${'stage'.padEnd(30)} ${'come'.padEnd(7)} ${'wait'.padStart(5)} ${'water'.padStart(5)} ${'moving'.padStart(6)} ${'time'.padStart(5)} ${'squares'.padStart(7)} ${'asked'.padStart(5)} ${'share'.padStart(5)} ${'elsewhere'.padStart(9)} ${'unasked'.padStart(7)} ${'left'.padStart(4)} ${'kept'.padStart(4)} ${'findings'.padStart(8)} ${'changed'.padStart(7)}  asked for`,
    );
    for (const l of table) {
      const w = l.w;
      if (!w) {
        const why = along ? (l.come === 'never' ? 'not come to by the play' : (l.why ?? 'not swept')) : l.come === 'never' ? 'not carried to: a place of its own' : 'not swept';
        console.log(`  ${l.stage.padEnd(30)} ${l.come.padEnd(7)} ${why}`);
        continue;
      }
      const askedFrom = w.inSquare + w.elsewhere;
      // Whose question it was: the stage's own, or (an aside's) the main line's.
      const whose = w.question?.length && w.question.join() !== l.stage ? ` (the question of "${w.question.join('", "')}")` : '';
      const askedFor = `${w.cut ? `CUT SHORT after ${w.cut.at} of ${w.cut.of}; ` : ''}${w.askedFor.length ? w.askedFor.join(', ') : w.nothing ? 'nothing to ask' : '-'}${whose}${w.everywhere?.length ? `; lost from five running: ${w.everywhere.join(', ')}` : ''}`;
      console.log(
        `  ${l.stage.padEnd(30)} ${l.come.padEnd(7)} ${`${Math.round(w.wait?.seconds ?? 0)}s`.padStart(5)} ${(w.wait ? (w.wait.still ? 'still' : 'limit') : '-').padStart(5)} ${`${((w.wait?.moving ?? 0) * 100).toFixed(1)}%`.padStart(6)} ${`${w.seconds}s`.padStart(5)} ${String(w.places).padStart(7)} ${String(askedFrom).padStart(5)} ${`${Math.round((w.places ? w.inSquare / w.places : 0) * 100)}%`.padStart(5)} ${String(w.elsewhere).padStart(9)} ${String(w.places - askedFrom).padStart(7)} ${String(w.keptOut).padStart(4)} ${String(w.keptOnce).padStart(4)} ${String(w.findings).padStart(8)} ${(l.changes === null ? '-' : l.changes.length ? String(l.changes.length) : 'none').padStart(7)}  ${askedFor}`,
      );
    }
    console.log(`  (asked: places asked from, wherever the player came to rest; share: of the squares, asked from in their own square; left: places left alone, where no player can be; kept: lost once and gone back to; changed: what the play depends on that differed after the sweep, the kept game put back)`);
    for (const l of table) {
      const left = (l.w?.record ?? []).filter((x) => x.kept && !x.again);
      if (left.length) {
        const by = new Map();
        for (const x of left) by.set(x.why.replace(/:.*$/, ''), [...(by.get(x.why.replace(/:.*$/, '')) ?? []), `${x.place.x},${x.place.y}`]);
        console.log(`  "${l.stage}" left alone: ${[...by].map(([why, at]) => `${at.length} where ${why} (${at.slice(0, 3).join(' ')}${at.length > 3 ? ' ...' : ''})`).join('; ')}`);
      }
      if (l.changes?.length) console.log(`  "${l.stage}" changed by its sweep: ${sayChanges(l.changes)}`);
      if (l.w?.ended) console.log(`  "${l.stage}": the way out was reached when set down at ${l.w.ended.place.x},${l.w.ended.place.y}`);
    }
  }
  if (!along || minutes > 0) console.log(`\nwhat was looked at, stage by stage: the resting places the proof finds there, by squares of 32 pixels, that the wanderer was in`);
  if (!along || minutes > 0) console.log(`  ${'stage'.padEnd(26)} ${'wandered'.padStart(8)} ${'places'.padStart(6)} ${'looked'.padStart(6)} ${'share'.padStart(5)}   ${'x'.padEnd(10)} ${'y'.padEnd(9)} goals met`);
  if (!along || minutes > 0) for (const l of looked) console.log(`  ${l.stage.padEnd(26)} ${`${l.seconds}s`.padStart(8)} ${String(l.places).padStart(6)} ${String(l.looked).padStart(6)} ${`${Math.round(l.share * 100)}%`.padStart(5)}   ${range(l.x).padEnd(10)} ${range(l.y).padEnd(9)} ${l.met.join(', ') || '-'}`);
  // "found nothing" only of a run that swept every stage to its end; a run cut short says it is not
  // done, and names what it did not sweep.
  console.log(`\n${closing.line}`);
  for (const f of found) console.log(`FINDING: ${f.goal} cannot be got to from ${f.everywhere ? `anywhere asked at "${f.stage}": five of five, the last at` : ''} x ${f.player.x}, y ${f.player.y} at ${f.time.toFixed(1)}s\n  ${f.command}`);
  console.log(`everything it did and saw: ${join(out, 'run.json')}`);
  const playFailed = along && (playError || playChecks.some((c) => !c.ok) || consoleErrors.length);
  // Non-zero if it found anything or the play failed; 2 if it found nothing but was not done.
  process.exit(found.length || playFailed ? 1 : closing.done ? 0 : 2);
}
