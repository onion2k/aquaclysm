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
//   node tools/wander.mjs --lab leak              a made-up one of tools/wander/levels.mjs (leak, sound, nograte, wellstep)
//   node tools/wander.mjs --minutes 5 --seed 3    how long, by the wall's clock, and the wanderer's seed
//   node tools/wander.mjs --no-carry              the wanderer alone from the level's start, not carried along its stages
//   node tools/wander.mjs --no-sweep              carried, but without the sweep of each stage's resting places
//   node tools/wander.mjs --minutes 0             the sweep alone, with no wandering after it
//   node tools/wander.mjs --cpu                   on the browser's CPU adapter, which plays about a
//                                                 fifth as fast and so covers a fifth of the ground
//   node tools/wander.mjs --load <folder>         a finding asked again in Node from its saved files alone
//
// and --every <s> (seconds of the game between askings, 5), --hold <s> (how long a goal must stay
// lost before it is a finding, and the longest the water is waited for to lie still before a stage
// is swept, 45), --trials <n> (flights from each resting place in an asking, 20),
// --workers <n> (threads the askings run on, 4), --out <folder> (tmp/wander/<level>-s<seed>-<time>).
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
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';
import { openLab } from './kinds/lab.js';
import { exploreEach } from './reach.mjs';
import { createGame } from '../src/game.js';
import { createPool, dueGoals, askOnce, readFinding } from './wander/ask.js';
import { parsePlain, relink, toPlain, waterOf, waterText } from './wander/plain.js';
import { carryPlan, coverage, squareOf } from './wander/carry.js';
import { sweepPlaces, sweepOrder, sweepStage, moving, STILL } from './wander/sweep.js';
import { wanderer } from './wander/player.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const num = (name, fallback) => Number(arg(name, fallback));

if (arg('--load')) await load(arg('--load'));
else await wander();

// A finding asked again from its folder alone: once as the wander asked it, with its seed and its
// flights, and then with every flight a stage is searched with from three more seeds. Exits
// non-zero when the goal is still lost as it was asked, which is the finding made again.
async function load(dir) {
  const { finding, level, snapText, water } = readFinding(dir);
  const wanted = finding.wanted;
  const say = (r) => `${r.lost.length ? `lost ${r.lost.join(', ')}` : 'nothing lost'}${r.unsettled ? ' (never came to rest)' : ''}; ${r.rests} resting places, ${r.steps} steps, ${r.ms} ms`;
  console.log(`${finding.level}: from x ${finding.player.x}, y ${finding.player.y} at ${finding.time.toFixed(1)}s of the game, asking for ${wanted.join(', ')}`);
  if (finding.by === 'sweep') console.log(`  found by the sweep of "${finding.stage}": set down at ${finding.place.x},${finding.place.y}, lost at ${finding.first.t.toFixed(1)}s from ${finding.first.x},${finding.first.y} and again at ${finding.second.t.toFixed(1)}s from ${finding.second.x},${finding.second.y}`);
  for (const c of finding.carried ?? []) console.log(`  carried to "${c.stage}" at ${c.at.toFixed(1)}s: set down on ${c.setDown.map((s) => s.id).join(', ') || 'nothing'}`);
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
  const minutes = num('--minutes', 10);
  const seed = num('--seed', 1);
  const every = num('--every', 5);
  const hold = num('--hold', 45);

  const trials = num('--trials', 20);
  const workers = num('--workers', 4);
  const mode = process.argv.includes('--cpu') ? 'soft' : 'gpu';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const out = arg('--out', join('tmp', 'wander', `${id}-s${seed}-${stamp}`));
  mkdirSync(out, { recursive: true });

  const tool = lab ? await openLab({ levels: [{ from: 'tools/wander/levels.mjs', name: lab }], level: lab, mode }) : await open({ mode, level: id });
  const { page, read } = tool;
  // The level as the page built it, carried across once: the workers and every finding hold it.
  const first = parsePlain(await read(() => sluice.snapshot(true)));
  const level = first.level;
  const levelText = toPlain(level);
  const pool = createPool(levelText, workers);
  // The stages it is carried along, and what each goal's `out` is when a game is made, by which a
  // goal is met once it is not.
  const plan = carryPlan(level);
  const carrying = !process.argv.includes('--no-carry') && plan.length > 0;
  const outAtFirst = Object.fromEntries(createGame(level).parts.map((p) => [p.id, p.out]));
  const share = (minutes * 60000) / Math.max(1, plan.length);
  const sweeping = carrying && !process.argv.includes('--no-sweep');
  // The resting places the proof finds at each stage, which the sweep sets the player down at and
  // the coverage is counted against. They are searched before the wanderer starts, with the page
  // standing still, so that the search does not take the machine from the wander.
  const stagesOf = (level.stages ?? []).filter((s) => !s.from);
  const searched = performance.now();
  const proofs = stagesOf.length ? await exploreEach(level, stagesOf) : [];
  const toSweep = proofs.map((f) => sweepPlaces(f.rested));
  const placesInAll = toSweep.reduce((n, l) => n + l.length, 0);
  await read(wanderer, { seed });
  console.log(
    `wandering ${id} on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} for ${minutes} minutes, seed ${seed}${carrying ? `, carried along ${plan.length} stages, ${(share / 1000).toFixed(0)}s of wandering each` : ', not carried'}: an asking every ${every}s of the game on ${workers} threads, a goal lost for ${hold}s is a finding; into ${out}`,
  );
  // A place was seen to take about 0.9 seconds of the wall's clock on level one on the GPU, setting
  // down, coming to rest, reading and handing over its asking; and each stage's water may be waited
  // for up to the hold before its sweep. So that is the guess, and the most it would be.
  if (sweeping) {
    const low = (placesInAll * 0.9) / 60;
    const high = low + (plan.length * hold) / 60;
    console.log(`sweeping ${placesInAll} places (${toSweep.map((l) => l.length).join(', ')} by stage; the proof's places searched in ${((performance.now() - searched) / 1000).toFixed(0)}s): expected to take ${Math.round(low)} to ${Math.round(high)} minutes besides the wandering, the more the less the water lies still`);
  }

  // Everything the wanderer did and saw, by the run it was in (a run ends at a restart) and the stage.
  const journal = { level: id, mode, seed, every, hold, trials, workers, minutes, carrying, sweeping, plan, did: [], where: [], asks: [], findings: [], restarts: [], carries: [], sweeps: [] };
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
    let stilled = null;
    if (sweeping && !swept[i]) {
      const t0 = await read(() => sluice.game.time);
      let prev = waterOf(await read(() => sluice.water()));
      for (;;) {
        await tool.waitGame(1);
        const now = waterOf(await read(() => sluice.water()));
        const share = moving(prev.cells, now.cells, now.w);
        const t1 = await read(() => sluice.game.time);
        prev = now;
        if (share < STILL || t1 - t0 >= hold) {
          stilled = { seconds: +(t1 - t0).toFixed(1), still: share < STILL, moving: +share.toFixed(3) };
          break;
        }
      }
    }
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
      const ask = { i, run: cap.run, leg: cap.leg, stage: plan[cap.stage]?.name ?? null, t: cap.t, x: cap.x, y: cap.y, due: cap.due, met: cap.met, stages: cap.stages, seed: cap.seed, apart: cap.apart, ...r };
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
      strong.push(pool.ask(cap.snapText, cap.cells, { wanted: [goal], seed: s, trials: 50 }));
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
      wanted: cap.due,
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
      command: `node tools/wander.mjs --load ${dir}`,
    };
    writeFileSync(join(dir, 'finding.json'), JSON.stringify(finding, null, 2));
    writeFileSync(join(dir, 'snapshot.json'), cap.snapText);
    writeFileSync(join(dir, 'water.json'), waterText(cap.water));
    writeFileSync(join(dir, 'level.json'), levelText);
    if (cap.picture) writeFileSync(join(dir, 'picture.png'), cap.picture);
    const recent = (rows) => rows.filter((r) => r.run === run && r.row[0] >= cap.t - 30 && r.row[0] <= cap.t).map((r) => r.row);
    writeFileSync(join(dir, 'recent.json'), JSON.stringify({ did: { columns: 't left right jet freeze x y why steps-of-each-move', rows: recent(journal.did) }, where: { columns: 't x y vx vy onGround wet fuel', rows: recent(journal.where) } }));
    journal.findings.push({ ...finding, run, dir });
    return { n, dir, finding };
  };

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
    const due = dueGoals(level, snap);
    const i = asked++;
    return { i, run, leg, stage, t: c.t, x: Math.round(snap.player.x), y: Math.round(snap.player.y), won: snap.won, due: due.due, met: due.met, stages: due.stages, seed: seed * 100000 + i, apart: c.apart, snapText: c.s, cells: water.cells, water: c.w, picture: shot };
  };

  // Askings handed to the threads in the order they were made, each as soon as one is free, without
  // waiting for the answer: the promise given back is of the answer.
  let queue = Promise.resolve();
  const askFree = (cap, opts) => {
    const handed = queue.then(async () => {
      while (!pool.free()) await new Promise((r) => setTimeout(r, 20));
      return { answer: pool.ask(cap.snapText, cap.cells, opts) };
    });
    queue = handed;
    return handed.then((h) => h.answer);
  };

  // The sweep of a stage: the player set down at each of the proof's resting places there in turn,
  // asked from where they come to rest, and every place lost gone back to once all have been asked.
  const settleThere = () =>
    new Promise((done) => {
      const t0 = sluice.game.time;
      let calm = 0;
      const look = () => {
        const p = sluice.game.player;
        const still = (p.onGround && Math.abs(p.vx) < 1 && Math.abs(p.vy) < 1) || (p.wet > 0.4 && Math.abs(p.vy) < 15);
        calm = still ? calm + 1 : 0;
        if (calm >= 10 || sluice.game.time - t0 >= 2 || sluice.shell.state !== 'playing') done({ x: p.x, y: p.y, rested: calm >= 10, state: sluice.shell.state });
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  const sweepAt = async (i) => {
    const s = plan[i];
    const began = Date.now();
    const from = await read(() => ({ x: sluice.game.player.x, y: sluice.game.player.y }));
    const places = sweepOrder(toSweep[i], from);
    await read(() => (window.__wander.paused = true));
    const seenTimes = new Map();
    const record = [];
    const visit = async (place) => {
      const again = (seenTimes.get(place.square) ?? 0) + 1;
      seenTimes.set(place.square, again);
      await read(([x, y]) => sluice.teleport(x, y), [place.x, place.y]);
      const at = await read(settleThere);
      const came = { x: Math.round(at.x), y: Math.round(at.y), square: squareOf(at.x + 5, at.y + 7), rested: at.rested };
      if (at.state !== 'playing') {
        record.push({ square: place.square, place: { x: place.x, y: place.y }, came, asked: false, why: 'the way out was reached there' });
        await restart(`reached the way out when set down at ${place.x},${place.y}`);
        recarry = false;
        await carryTo(i);
        await read(() => (window.__wander.paused = true));
        return null;
      }
      const cap = await capture(again > 1);
      cap.place = place;
      cap.came = came;
      if (!cap.due.length) {
        record.push({ square: place.square, place: { x: place.x, y: place.y }, came, asked: false, why: 'nothing due' });
        return null;
      }
      const row = { square: place.square, place: { x: place.x, y: place.y }, came, asked: true, again: again > 1 };
      record.push(row);
      cap.row = row;
      return cap;
    };
    const ask = async (cap) => {
      const r = await askFree(cap, { wanted: cap.due, seed: cap.seed, trials });
      cap.lostThen = r.lost;
      Object.assign(cap.row, { lost: r.lost, unsettled: r.unsettled, ms: r.ms, rests: r.rests });
      return r;
    };
    const strong = async (cap, goals) => {
      const answers = await Promise.all([7, 8, 9].map((sd) => askFree(cap, { wanted: goals, seed: sd, trials: 50 })));
      cap.strongAnswers = answers.map((a, k) => ({ seed: 7 + k, lost: a.lost, rests: a.rests, steps: a.steps, ms: a.ms }));
      return goals.filter((g) => answers.every((a) => a.lost.includes(g)));
    };
    const r = await sweepStage(places, { visit, ask, strong });
    const firsts = record.filter((x) => !x.again);
    const inSquare = firsts.filter((x) => x.asked && x.came.square === x.square).length;
    const elsewhere = firsts.filter((x) => x.asked && x.came.square !== x.square);
    const unasked = firsts.filter((x) => !x.asked);
    const seconds = Math.round((Date.now() - began) / 1000);
    const said = (c) => ({ x: c.x, y: c.y, t: c.t, place: c.place, came: c.came, lost: c.lostThen, strong: c.strongAnswers });
    for (const f of r.findings) {
      for (const goal of f.goals) {
        const { n, finding } = writeFinding(f.second.cap, goal, { by: 'sweep', stage: s.name, place: f.place, first: said(f.first.cap), second: said(f.second.cap), strong: f.second.cap.strongAnswers });
        console.log(`FINDING ${n}: ${goal} cannot be got to from x ${f.second.cap.x}, y ${f.second.cap.y}, set down at ${f.place.x},${f.place.y} in the sweep of "${s.name}" (lost at ${f.first.cap.t.toFixed(1)}s and again at ${f.second.cap.t.toFixed(1)}s, and by 3 of 3 stronger searches both times)\n  ${finding.command}`);
      }
    }
    const wait = journal.carries.filter((c) => c.stage === s.name).at(-1)?.stilled ?? null;
    const entry = { run, stage: s.name, seconds, wait, places: places.length, inSquare, elsewhere: elsewhere.length, unasked: unasked.length, keptOnce: r.kept.length, findings: r.findings.length, record };
    journal.sweeps.push(entry);
    swept[i] = entry;
    console.log(
      `  swept "${s.name}" in ${seconds}s: ${places.length} places, asked from ${inSquare} in their square${elsewhere.length ? `, ${elsewhere.length} where the player came to rest elsewhere (${elsewhere.slice(0, 4).map((x) => `${Math.round(x.place.x)},${Math.round(x.place.y)} to ${x.came.x},${x.came.y}`).join('; ')})` : ''}${unasked.length ? `, ${unasked.length} not asked (${[...new Set(unasked.map((x) => x.why))].join(', ')})` : ''}; ${r.kept.length} lost once and gone back to, ${r.findings.length} findings`,
    );
    await read(() => {
      window.__wander.did.length = 0;
      window.__wander.where.length = 0;
      window.__wander.squares.clear();
      window.__wander.paused = false;
    });
    leg++;
    streaks = new Map();
    nextAsk = (await read(() => sluice.game.time)) + every;
  };
  const swept = plan.map(() => null);

  const began = Date.now();
  // Uncarried, the wander ends at the wall's minutes; carried, once every stage has had its share,
  // with a stage's share running on while a goal is being lost, so the wall's end is a backstop.
  const end = carrying ? Infinity : began + minutes * 60000;
  let played = 0;
  let lastT = 0;
  let lastWall = Date.now();
  const inflight = new Set();
  // Each stage is swept once, after the carry that first comes to it.
  const arrive = async (i) => {
    await carryTo(i);
    if (sweeping && !swept[i]) await sweepAt(i);
    lastT = await read(() => sluice.game.time);
    lastWall = Date.now();
  };
  if (carrying) await arrive(stage);
  while (Date.now() < end) {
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
  await read(() => (window.__wander.running = false));
  await Promise.all(inflight);
  const wall = (Date.now() - began) / 1000;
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
  };
  // The journal without the captures' bulk: a finding's folder holds those it needs.
  writeFileSync(join(out, 'run.json'), JSON.stringify(journal));
  const s = journal.summary;
  console.log(`\nplayed ${(wall / 60).toFixed(1)} minutes by the wall and ${(played / 60).toFixed(1)} of the game's, in ${journal.restarts.length + 1} runs, ${journal.carries.length} carries`);
  if (sweeping) {
    const rows = journal.sweeps.flatMap((w) => w.record).filter((r) => r.asked && r.ms !== undefined);
    const sms = rows.map((r) => r.ms).sort((a, b) => a - b);
    const took = journal.sweeps.reduce((n, w) => n + w.seconds, 0);
    const waited = journal.carries.reduce((n, c) => n + (c.stilled?.seconds ?? 0), 0);
    s.sweep = { asked: rows.length, lost: rows.filter((r) => r.lost?.length).length, seconds: took, waited: Math.round(waited), askMs: { median: pct(sms, 0.5), p90: pct(sms, 0.9), max: sms.at(-1) ?? 0 } };
    writeFileSync(join(out, 'run.json'), JSON.stringify(journal));
    console.log(`the sweep asked from ${rows.length} places (${s.sweep.lost} lost at the first asking) in ${(took / 60).toFixed(1)} minutes, besides ${(waited / 60).toFixed(1)} waiting for the water; an asking took ${s.sweep.askMs.median} ms (median), ${s.sweep.askMs.p90} ms (one in ten longer), ${s.sweep.askMs.max} ms at most`);
  }
  console.log(`the wander asked ${journal.asks.length} times (${s.answered - s.unsettled} answered, ${s.unsettled} where the player never came to rest, ${s.nothingDue} with nothing due, and ${s.busy} times every thread was still busy)`);
  console.log(`an asking took ${s.askMs.median} ms (median), ${s.askMs.p90} ms (one in ten longer), ${s.askMs.max} ms at most; reading the water back ${s.readMs.median} ms, and the whole capture with the picture ${s.captureMs.median} ms; the water and the game were taken ${s.stepsApart.median} steps apart (${s.stepsApart.max} at most)`);
  console.log(`a goal was lost at ${s.lostAtAnAsking} askings; ${doubted.length} long losses were found by a stronger search; the way out was reached ${s.wins} times`);
  const range = (r) => (r ? `${r[0]}..${r[1]}` : '-');
  if (sweeping) {
    console.log(`\nwhat was swept, stage by stage: the proof's resting places, one a square of 32 pixels, set down at and asked from`);
    console.log(`  ${'stage'.padEnd(26)} ${'wait'.padStart(5)} ${'water'.padStart(6)} ${'moving'.padStart(6)} ${'time'.padStart(6)} ${'squares'.padStart(7)} ${'asked'.padStart(5)} ${'share'.padStart(5)} ${'elsewhere'.padStart(9)} ${'unasked'.padStart(7)} ${'kept'.padStart(9)} findings`);
    for (const l of looked) {
      const w = l.sweep;
      if (!w) {
        console.log(`  ${l.stage.padEnd(26)} not swept`);
        continue;
      }
      const askedFrom = w.inSquare + w.elsewhere;
      console.log(`  ${l.stage.padEnd(26)} ${`${Math.round(w.wait?.seconds ?? 0)}s`.padStart(5)} ${(w.wait ? (w.wait.still ? 'still' : 'limit') : '-').padStart(6)} ${`${((w.wait?.moving ?? 0) * 100).toFixed(1)}%`.padStart(6)} ${`${w.seconds}s`.padStart(6)} ${String(w.squares).padStart(7)} ${String(w.inSquare).padStart(5)} ${`${Math.round((w.squares ? w.inSquare / w.squares : 0) * 100)}%`.padStart(5)} ${String(w.elsewhere).padStart(9)} ${String(w.squares - askedFrom).padStart(7)} ${String(w.keptOnce).padStart(9)} ${w.findings}`);
    }
  }
  console.log(`\nwhat was looked at, stage by stage: the resting places the proof finds there, by squares of 32 pixels, that the wanderer was in`);
  console.log(`  ${'stage'.padEnd(26)} ${'wandered'.padStart(8)} ${'places'.padStart(6)} ${'looked'.padStart(6)} ${'share'.padStart(5)}   ${'x'.padEnd(10)} ${'y'.padEnd(9)} goals met`);
  for (const l of looked) console.log(`  ${l.stage.padEnd(26)} ${`${l.seconds}s`.padStart(8)} ${String(l.places).padStart(6)} ${String(l.looked).padStart(6)} ${`${Math.round(l.share * 100)}%`.padStart(5)}   ${range(l.x).padEnd(10)} ${range(l.y).padEnd(9)} ${l.met.join(', ') || '-'}`);
  if (!found.length) console.log('\nfound nothing');
  for (const f of found) console.log(`FINDING: ${f.goal} cannot be got to from x ${f.player.x}, y ${f.player.y} at ${f.time.toFixed(1)}s\n  ${f.command}`);
  console.log(`everything it did and saw: ${join(out, 'run.json')}`);
  process.exit(found.length ? 1 : 0);
}
