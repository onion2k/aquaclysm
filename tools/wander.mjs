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
//   node tools/wander.mjs --lab leak              a made-up one of tools/wander/levels.mjs (leak, sound, nograte)
//   node tools/wander.mjs --minutes 5 --seed 3    how long, by the wall's clock, and the wanderer's seed
//   node tools/wander.mjs --cpu                   on the browser's CPU adapter, which plays about a
//                                                 fifth as fast and so covers a fifth of the ground
//   node tools/wander.mjs --load <folder>         a finding asked again in Node from its saved files alone
//
// and --every <s> (seconds of the game between askings, 5), --hold <s> (how long a goal must stay
// lost before it is a finding, 45), --trials <n> (flights from each resting place in an asking, 20),
// --workers <n> (threads the askings run on, 4), --out <folder> (tmp/wander/<level>-s<seed>-<time>).
//
// The wanderer (tools/wander/player.js) plays in the page through the real controls and nothing
// else: it never moves the player, never writes the game, and the game is begun again only when the
// player has been found stuck, or has reached the way out, which ends a run. The liquid is not
// repeatable, so a seed does not make a wander again: everything the wanderer did and saw is kept
// (`run.json` in the folder), not only its seed.
//
// An asking takes the game across to Node as a snapshot (`sluice.snapshot()`) and the water as a
// count of particles in every cell (`sluice.water()`), and searches from there on a worker thread
// with the game's own rules (`exploreFrom` in tools/reach.mjs), taking the water as still where the
// map says it lies. Which goals are asked about is the level's stages' to say (`dueGoals` in
// tools/wander/ask.js): those the stage the game has come to can get to and that are not yet met.
//
// Water takes its time to do what a valve sets going, and still water does none of it, so a goal is
// lost at one asking whenever a vessel is still filling or a wheel still winding. A finding is a
// goal lost at every asking for `hold` seconds of the game's clock, longer than anything in level
// one takes to fill; it is then asked again with every flight a stage is searched with, from three
// seeds, and is a finding only if all three lose it too. A finding is a folder holding the
// snapshot, the water map, the level, a picture of the screen, the last half minute of what the
// wanderer did and where the player was, and which goal was lost; the tool prints the command that
// asks it again. At the end it says how long it played, how often it asked, what it found, and
// exits non-zero if it found anything.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './browser.mjs';
import { openLab } from './kinds/lab.js';
import { createPool, dueGoals, askOnce, readFinding } from './wander/ask.js';
import { parsePlain, relink, toPlain, waterOf, waterText } from './wander/plain.js';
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
  await read(wanderer, { seed });
  console.log(`wandering ${id} on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} for ${minutes} minutes, seed ${seed}: an asking every ${every}s of the game on ${workers} threads, a goal lost for ${hold}s is a finding; into ${out}`);

  // Everything the wanderer did and saw, by the run it was in (a run ends at a restart).
  const journal = { level: id, mode, seed, every, hold, trials, workers, minutes, did: [], where: [], asks: [], findings: [], restarts: [] };
  let run = 0;
  let nextAsk = every;
  const captures = new Map();
  const results = new Map();
  let processed = 0;
  let asked = 0;
  let busy = 0;
  let skipped = 0;
  let confirming = false;
  // For each goal lost at the last asking of this run, when it was first lost, and at how many askings since.
  let streaks = new Map();
  const capMs = [];
  const readMs = [];
  // How many steps of the game passed between asking for the water and taking the snapshot.
  const apart = [];

  const restart = async (why) => {
    journal.restarts.push({ run, why, at: (await read(() => sluice.game.time)) });
    await read(() => (sluice.shell.state === 'cleared' ? sluice.again() : sluice.restart()));
    run++;
    nextAsk = every;
    streaks = new Map();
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
      const ask = { i, run: cap.run, t: cap.t, x: cap.x, y: cap.y, due: cap.due, met: cap.met, stages: cap.stages, seed: cap.seed, apart: cap.apart, ...r };
      delete ask.touched;
      journal.asks.push(ask);
      if (cap.run !== run || r.error) {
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
      trials,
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
    console.log(`FINDING ${n}: ${goal} cannot be got to from x ${cap.x}, y ${cap.y} (lost for ${(cap.t - streak.since).toFixed(0)}s of the game, ${streak.asks} askings, and by 3 of 3 stronger searches)\n  ${finding.command}`);
    await restart(`stuck: ${goal} lost from ${cap.x},${cap.y}`);
    confirming = false;
  };

  const began = Date.now();
  const end = began + minutes * 60000;
  let gameTime = 0;
  let played = 0;
  let lastT = 0;
  const inflight = new Set();
  while (Date.now() < end) {
    await page.waitForTimeout(200);
    const st = await read(() => ({ t: sluice.game.time, state: sluice.shell.state, did: window.__wander.did.splice(0), where: window.__wander.where.splice(0) }));
    for (const row of st.did) journal.did.push({ run, row });
    for (const row of st.where) journal.where.push({ run, row });
    played += Math.max(0, st.t - lastT);
    lastT = st.t;
    gameTime = st.t;
    if (st.state === 'cleared') {
      console.log(`  the wanderer reached the way out at ${st.t.toFixed(1)}s: begun again`);
      await restart('reached the way out');
      lastT = 0;
      continue;
    }
    if (confirming || st.t < nextAsk) continue;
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
    const i = asked++;
    apart.push(cap.apart);
    const entry = { i, run, t: cap.t, x: Math.round(snap.player.x), y: Math.round(snap.player.y), due: due.due, met: due.met, stages: due.stages, seed: seed * 100000 + i, apart: cap.apart, snapText: cap.s, cells: water.cells, water: cap.w, picture };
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
    findings: found.length,
    doubted: doubted.length,
  };
  // The journal without the captures' bulk: a finding's folder holds those it needs.
  writeFileSync(join(out, 'run.json'), JSON.stringify(journal));
  const s = journal.summary;
  console.log(`\nplayed ${(wall / 60).toFixed(1)} minutes by the wall and ${(played / 60).toFixed(1)} of the game's, in ${journal.restarts.length + 1} runs`);
  console.log(`asked ${s.asked} times (${s.answered - s.unsettled} answered, ${s.unsettled} where the player never came to rest, ${s.nothingDue} with nothing due, and ${s.busy} times every thread was still busy)`);
  console.log(`an asking took ${s.askMs.median} ms (median), ${s.askMs.p90} ms (one in ten longer), ${s.askMs.max} ms at most; reading the water back ${s.readMs.median} ms, and the whole capture with the picture ${s.captureMs.median} ms; the water and the game were taken ${s.stepsApart.median} steps apart (${s.stepsApart.max} at most)`);
  console.log(`a goal was lost at ${s.lostAtAnAsking} askings; ${doubted.length} long losses were found by a stronger search`);
  // How far it got, so that finding nothing is read against what was covered.
  const metAll = [...new Set(journal.asks.flatMap((a) => a.met ?? []))];
  const xs = journal.where.map((w) => w.row[1]);
  const ys = journal.where.map((w) => w.row[2]);
  journal.summary.covered = { met: metAll, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
  const out_ = journal.restarts.filter((r) => r.why === 'reached the way out').length;
  console.log(`it met ${metAll.length ? metAll.join(', ') : 'no goal'} by an asking, reached the way out ${out_} times, and went from x ${Math.min(...xs)} to ${Math.max(...xs)} and y ${Math.min(...ys)} to ${Math.max(...ys)}`);
  if (!found.length) console.log('found nothing');
  for (const f of found) console.log(`FINDING: ${f.goal} cannot be got to from x ${f.player.x}, y ${f.player.y} at ${f.time.toFixed(1)}s\n  ${f.command}`);
  console.log(`everything it did and saw: ${join(out, 'run.json')}`);
  process.exit(found.length ? 1 : 0);
}
