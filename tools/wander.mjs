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
//   node tools/wander.mjs --cpu                   on the browser's CPU adapter, which plays about a
//                                                 fifth as fast and so covers a fifth of the ground
//   node tools/wander.mjs --load <folder>         a finding asked again in Node from its saved files alone
//
// and --every <s> (seconds of the game between askings, 5), --hold <s> (how long a goal must stay
// lost before it is a finding, 45), --trials <n> (flights from each resting place in an asking, 20),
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
import { carryPlan, coverage } from './wander/carry.js';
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
  await read(wanderer, { seed });
  console.log(
    `wandering ${id} on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} for ${minutes} minutes, seed ${seed}${carrying ? `, carried along ${plan.length} stages, ${(share / 1000).toFixed(0)}s each` : ', not carried'}: an asking every ${every}s of the game on ${workers} threads, a goal lost for ${hold}s is a finding; into ${out}`,
  );

  // Everything the wanderer did and saw, by the run it was in (a run ends at a restart) and the stage.
  const journal = { level: id, mode, seed, every, hold, trials, workers, minutes, carrying, plan, did: [], where: [], asks: [], findings: [], restarts: [], carries: [] };
  let run = 0;
  // A leg is a stretch of wandering from one carry or restart to the next: an asking taken in one
  // leg is not counted towards a goal's loss in the next, since the player was moved in between.
  let leg = 0;
  let nextAsk = every;
  const captures = new Map();
  const results = new Map();
  let processed = 0;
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
    const t = await read(() => sluice.game.time);
    // What happened while it was carried is the carry's and not the wander's.
    await read(() => {
      window.__wander.did.length = 0;
      window.__wander.where.length = 0;
      window.__wander.squares.clear();
      window.__wander.paused = false;
    });
    const where = await read(() => ({ x: Math.round(sluice.game.player.x), y: Math.round(sluice.game.player.y) }));
    const entry = { run, stage: s.name, at, setDown, waited: +(t - begun).toFixed(1), water: outs, from: where };
    journal.carries.push(entry);
    console.log(`  carried to "${s.name}" at ${at.toFixed(1)}s: set down on ${setDown.map((d) => `${d.id}${d.met ? '' : ' (not met)'}`).join(', ') || 'nothing'}, then ${entry.waited}s for ${s.water.join(', ') || 'nothing'}; wandering from ${where.x},${where.y}`);
    leg++;
    streaks = new Map();
    nextAsk = t + every;
  };
  // The first stage with any of its share left, from `i` on, or the number of stages if none has.
  const nextWith = (i) => {
    while (i < plan.length && spent[i] >= share) i++;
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
      since: streak.since,
      asks: streak.asks,
      player: { x: cap.x, y: cap.y },
      met: cap.met,
      stages: cap.stages,
      seed: cap.seed,
      wanderSeed: seed + run,
      trials,
      // Every time the player was set down in this run, before the finding: what was carried, and when.
      carried: journal.carries.filter((c) => c.run === run),
      strong: answers.map((a, k) => ({ seed: 7 + k, lost: a.lost, rests: a.rests, steps: a.steps, ms: a.ms })),
      command: `node tools/wander.mjs --load ${dir}`,
    };
    writeFileSync(join(dir, 'finding.json'), JSON.stringify(finding, null, 2));
    writeFileSync(join(dir, 'snapshot.json'), cap.snapText);
    writeFileSync(join(dir, 'water.json'), waterText(cap.water));
    writeFileSync(join(dir, 'level.json'), levelText);
    writeFileSync(join(dir, 'picture.png'), cap.picture);
    const recent = (rows) => rows.filter((r) => r.run === run && r.row[0] >= cap.t - 30 && r.row[0] <= cap.t).map((r) => r.row);
    writeFileSync(join(dir, 'recent.json'), JSON.stringify({ did: { columns: 't left right jet freeze x y why steps-of-each-move', rows: recent(journal.did) }, where: { columns: 't x y vx vy onGround wet fuel', rows: recent(journal.where) } }));
    journal.findings.push({ ...finding, run, dir });
    console.log(`FINDING ${n}: ${goal} cannot be got to from x ${cap.x}, y ${cap.y} at ${cap.t.toFixed(1)}s (lost for ${(cap.t - streak.since).toFixed(0)}s of the game, ${streak.asks} askings, and by 3 of 3 stronger searches)\n  ${finding.command}`);
    await restart(`stuck: ${goal} lost from ${cap.x},${cap.y}`);
    confirming = false;
  };

  const began = Date.now();
  // Uncarried, the wander ends at the wall's minutes; carried, once every stage has had its share,
  // with a stage's share running on while a goal is being lost, so the wall's end is a backstop.
  const end = began + minutes * 60000 + (carrying ? plan.length * (hold + 30) * 1000 : 0);
  let played = 0;
  let lastT = 0;
  let lastWall = Date.now();
  const inflight = new Set();
  if (carrying) await carryTo(stage);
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
      await carryTo(stage);
      lastT = await read(() => sluice.game.time);
      lastWall = Date.now();
      continue;
    }
    if (st.t < nextAsk) continue;
    nextAsk = st.t + every;
    if (!pool.free()) {
      busy++;
      continue;
    }
    // The water is read first and the game straight after it lands, so that the two are a step or
    // two apart at most; the picture follows.
    const t0 = performance.now();
    const cap = await read(async () => {
      const a = performance.now();
      const asked = sluice.game.time;
      const w = await sluice.water();
      const b = performance.now();
      const s = await sluice.snapshot();
      return { w, s, t: sluice.game.time, ms: b - a, apart: Math.round((sluice.game.time - asked) * 60) };
    });
    const picture = await page.screenshot();
    capMs.push(performance.now() - t0);
    readMs.push(cap.ms);
    const water = waterOf(cap.w);
    const snap = relink(level, parsePlain(cap.s).snapshot);
    if (snap.won) continue;
    const due = dueGoals(level, snap);
    // Uncarried, the stage being wandered is the one the met goals say.
    if (!carrying) {
      const k = plan.findIndex((s) => s.name === due.stages.at(-1));
      if (k >= 0) stage = k;
    }
    for (const g of due.met) metIn[stage]?.add(g);
    const i = asked++;
    apart.push(cap.apart);
    const entry = { i, run, leg, stage, t: cap.t, x: Math.round(snap.player.x), y: Math.round(snap.player.y), due: due.due, met: due.met, stages: due.stages, seed: seed * 100000 + i, apart: cap.apart, snapText: cap.s, cells: water.cells, water: cap.w, picture };
    captures.set(i, entry);
    if (!due.due.length) {
      skipped++;
      results.set(i, { lost: [], rests: 0, steps: 0, ms: 0, nothing: true });
      await settle();
      continue;
    }
    const p = pool.ask(cap.s, water.cells, { wanted: due.due, seed: entry.seed, trials }).then(async (r) => {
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

  // What was looked at, stage by stage, against the resting places the proof finds at each: the
  // stages are searched once the page is shut, so that the search does not take the machine from
  // the wander.
  const stages = (level.stages ?? []).filter((s) => !s.from);
  const proofs = stages.length ? await exploreEach(level, stages) : [];
  const looked = plan.map((s, i) => {
    const rows = journal.where.filter((w) => w.stage === i).map((w) => w.row);
    const xs = rows.map((r) => r[1]);
    const ys = rows.map((r) => r[2]);
    const c = coverage(proofs[i]?.rested ?? [], seen[i]);
    return { stage: s.name, seconds: Math.round(spent[i] / 1000), ...c, x: xs.length ? [Math.min(...xs), Math.max(...xs)] : null, y: ys.length ? [Math.min(...ys), Math.max(...ys)] : null, met: [...metIn[i]] };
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
  console.log(`asked ${s.asked} times (${s.answered - s.unsettled} answered, ${s.unsettled} where the player never came to rest, ${s.nothingDue} with nothing due, and ${s.busy} times every thread was still busy)`);
  console.log(`an asking took ${s.askMs.median} ms (median), ${s.askMs.p90} ms (one in ten longer), ${s.askMs.max} ms at most; reading the water back ${s.readMs.median} ms, and the whole capture with the picture ${s.captureMs.median} ms; the water and the game were taken ${s.stepsApart.median} steps apart (${s.stepsApart.max} at most)`);
  console.log(`a goal was lost at ${s.lostAtAnAsking} askings; ${doubted.length} long losses were found by a stronger search; the way out was reached ${s.wins} times`);
  const range = (r) => (r ? `${r[0]}..${r[1]}` : '-');
  console.log(`\nwhat was looked at, stage by stage: the resting places the proof finds there, by squares of 32 pixels, that the wanderer was in`);
  console.log(`  ${'stage'.padEnd(26)} ${'wandered'.padStart(8)} ${'places'.padStart(6)} ${'looked'.padStart(6)} ${'share'.padStart(5)}   ${'x'.padEnd(10)} ${'y'.padEnd(9)} goals met`);
  for (const l of looked) console.log(`  ${l.stage.padEnd(26)} ${`${l.seconds}s`.padStart(8)} ${String(l.places).padStart(6)} ${String(l.looked).padStart(6)} ${`${Math.round(l.share * 100)}%`.padStart(5)}   ${range(l.x).padEnd(10)} ${range(l.y).padEnd(9)} ${l.met.join(', ') || '-'}`);
  if (!found.length) console.log('\nfound nothing');
  for (const f of found) console.log(`FINDING: ${f.goal} cannot be got to from x ${f.player.x}, y ${f.player.y} at ${f.time.toFixed(1)}s\n  ${f.command}`);
  console.log(`everything it did and saw: ${join(out, 'run.json')}`);
  process.exit(found.length ? 1 : 0);
}
