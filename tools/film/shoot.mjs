// Films a level being played: the level's own play (tools/plays/<id>.mjs) run on the machine's GPU at
// the game's real speed, with the picture and the sound recorded as they are made, and beside the
// film a log of what happened in it and when. It is the first of three tools (shoot, sheet, cut): a
// trailer is cut from takes, and a take is made here.
//
//   node tools/film/shoot.mjs --level seven              a take of level seven's whole play
//   node tools/film/shoot.mjs --level seven --from "<stage>"   begun at a beat, from what a play kept there
//                                                        (node tools/play.mjs --gpu --level seven --keep)
//   --dir tmp/film      where takes are kept (takes/<name>.mp4 and takes/<name>.json under it)
//   --name seven-b      what the take is called, if not the level's id
//   --most 90           stop after this many seconds of film, wherever the play has got to
//   --query flat        anything more for the address
//   --readouts          leave the fuel, the counts and the clock on the picture: a take is filmed
//                       without them unless asked, so that a cut has the whole frame to itself
//   --kept <dir>        where the kept states are, if not tmp/kept; --stale as tools/play.mjs has it
//
// A play is used because it is the one thing that works every mechanism of a level and knows when
// each has answered; nothing here knows a level. The play's checks are said as they are made and a
// failed one does not stop the take: this is a camera, not a check, and it exits non-zero only when
// there is no film.
//
// The picture is the post pass's own canvas (`#screen`, 960 by 540), taken as a stream and encoded in
// the page as VP9 at a bit rate high enough to be the picture, and the sound is the game's own graph,
// tapped where it meets the speakers. Both are sent to this tool a second at a time and written as
// they come, so a long take holds nothing in the page. When the play is done the film is written
// again as H.264 at a constant sixty frames a second, which every editor opens and seeks in.
//
// The log (takes/<name>.json, `{ v: 1, ... }`) is what the other two tools and a person find moments
// by, every time in it in seconds of the film:
//
//   beats     each beat of the play, by the stage it began at
//   events    every event the game said (`sluice.log`), by name with its fields
//   samples   sixty times a second: the game's clock and where the player was, so that a jump (a
//             play that moved the player by hand) can be told from a flight, and cut round
//   checks    what the play found, in order
//
// What it does not hold: the same play is not the same film twice (the liquid's readings come when
// the GPU gives them), and a frame the encoder was late for is a frame repeated, which is counted
// from the samples and said at the end.
import '../steady.mjs';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open } from '../browser.mjs';
import { LEVELS } from '../../src/levels/index.js';
import { buildLevel } from '../../src/level.js';
import { loadPlay, kitFor, runBeats } from '../beats.js';
import { KEPT_DIR, digestOf, planFrom, putBack } from '../kept/keep.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const id = arg('--level') ?? LEVELS[0].id;
if (!LEVELS.some((l) => l.id === id)) {
  console.log(`FAIL there is no level "${id}": the levels are ${LEVELS.map((l) => l.id).join(', ')}`);
  process.exit(1);
}
const name = arg('--name') ?? id;
const dir = join(arg('--dir') ?? join('tmp', 'film'), 'takes');
const most = arg('--most') === null ? Infinity : Number(arg('--most'));
const level = buildLevel(id);
const play = await loadPlay(id, (level.stages ?? []).map((s) => s.name));
if (play.refused) {
  console.log(`FAIL ${play.refused}`);
  process.exit(1);
}
const from = arg('--from') === null ? null : planFrom({ id, from: arg('--from'), stages: play.stages, dir: arg('--kept') ?? KEPT_DIR, digest: digestOf(level), level, stale: process.argv.includes('--stale') });
if (from?.refused) {
  console.log(`FAIL ${from.refused}`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
const raw = join(dir, `${name}.webm`);
const film = join(dir, `${name}.mp4`);
const logFile = join(dir, `${name}.json`);
rmSync(raw, { force: true });

// The bit rates the page's encoder is asked for. The picture is flat colour and hard edges with a
// grain over it, and at this rate the encoder's own marks are under the grain.
const RATE = { picture: 40_000_000, sound: 256_000, readouts: process.argv.includes('--readouts') };

console.log(`filming level "${id}"${from ? ` from "${play.stages[from.at]}"` : ''} on the GPU at speed 1, as ${film}`);
const game = await open({ mode: 'gpu', level: id, speed: 1, query: arg('--query') ?? '' });

// Run in the page once the game is there: the sound is tapped, the recorder made and started, and a
// sampler set going beside the page's own frames.
function ROLL(rate) {
  // The sound's graph is made on the first touch, privately; every node that is joined to the
  // speakers from now on is joined to a stream as well, and the first touch is then made.
  const film = (window.__film = { tap: null, samples: [], events: [], began: 0, done: false, sent: 0 });
  const join = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode) {
      film.tap ??= to.context.createMediaStreamDestination();
      join.call(this, film.tap);
    }
    return join.call(this, to, ...rest);
  };
  sluice.sound.unlock();

  // The readouts are drawn on a canvas of their own, by a context the page keeps to itself: the same
  // context is had again by asking, and what it draws with is made to draw nothing. Clearing is left,
  // so the canvas is wiped on the next frame and stays empty.
  if (!rate.readouts) {
    const hud = document.getElementById('hud').getContext('2d');
    for (const draws of ['fillRect', 'strokeRect', 'drawImage', 'fill', 'stroke', 'fillText', 'strokeText', 'putImageData']) hud[draws] = () => {};
  }

  const stream = document.getElementById('screen').captureStream(60);
  for (const track of film.tap?.stream.getAudioTracks() ?? []) stream.addTrack(track);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: rate.picture, audioBitsPerSecond: rate.sound });
  // A chunk is handed on as text, in the order it was made: each waits for the one before it.
  let last = Promise.resolve();
  recorder.ondataavailable = (e) => {
    last = last.then(async () => {
      const bytes = new Uint8Array(await e.data.arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      await window.__filmChunk(btoa(text));
      film.sent += bytes.length;
    });
  };
  recorder.onstop = () => last.then(() => (film.done = true));
  recorder.onstart = () => (film.began = performance.now());
  recorder.start(1000);
  film.stop = () => recorder.state !== 'inactive' && recorder.stop();
  film.now = () => (film.began ? (performance.now() - film.began) / 1000 : 0);

  // Each frame: the film's clock, the game's, and where the player is; and whatever the game has
  // said since the last look, found by the last event seen (the log is cut from its front).
  const plain = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v === null || ['number', 'string', 'boolean'].includes(typeof v)));
  const round = (n, to) => Math.round(n * to) / to;
  let seen = sluice.log[sluice.log.length - 1] ?? null;
  const look = () => {
    if (film.done) return;
    if (film.began) {
      const t = round(film.now(), 1000);
      const g = sluice.game;
      film.samples.push([t, round(g.time, 1000), round(g.player.x, 10), round(g.player.y, 10)]);
      const log = sluice.log;
      const at = seen ? log.lastIndexOf(seen) : -1;
      for (let i = at + 1; i < log.length; i++) film.events.push({ t, ...plain(log[i]) });
      seen = log[log.length - 1] ?? seen;
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  return { sound: Boolean(film.tap), type: recorder.mimeType };
}

await game.page.exposeFunction('__filmChunk', (text) => appendFileSync(raw, Buffer.from(text, 'base64')));
const rolling = await game.read(ROLL, RATE);
await game.page.waitForFunction(() => window.__film.began > 0, null, { timeout: 10000 });
console.log(`rolling: ${rolling.type}${rolling.sound ? '' : ', and NO SOUND: nothing was joined to the speakers'}`);
const filmTime = () => game.read(() => window.__film.now());

const checks = [];
const check = (what, ok, detail = '') => {
  checks.push({ what, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? '   (' + detail + ')' : ''}`);
};
const parts = await game.read(() => sluice.game.level.parts);
const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
const kit = kitFor(play, { ...game, check, shot: async () => {}, parts, byId });
if (from) {
  const back = await putBack(game, from.kept);
  check(`the game put back is the game kept at "${from.kept.stage}"`, back.game && back.particles && back.rest);
}

const beats = [];
// The play, and beside it the clock that stops the take at `--most`: whichever is done first.
let stopped = false;
const playing = runBeats(play, kit, {
  from: from?.at ?? 0,
  before: async (i, beat) => {
    const t = await filmTime();
    beats.push({ stage: beat.stage, t: Math.round(t * 1000) / 1000 });
    console.log(`-- ${t.toFixed(1)}s of film: the beat begun at "${beat.stage}"`);
  },
}).then(
  () => 'the play is done',
  (err) => (stopped ? 'stopped' : `the play threw: ${err.message}`),
);
const clock = (async () => {
  while ((await filmTime()) < most) await new Promise((r) => setTimeout(r, 250));
  return `stopped at --most ${most}`;
})();
const ended = await Promise.race([playing, clock]);
// A second more, so that the last thing the play did is in the film with what answered it.
await new Promise((r) => setTimeout(r, 1000));
await game.read(() => window.__film.stop());
await game.page.waitForFunction(() => window.__film.done, null, { timeout: 30000 });
const taken = await game.read(() => ({ samples: window.__film.samples, events: window.__film.events, sent: window.__film.sent, won: sluice.game.won }));
stopped = true;
const errors = [...new Set(game.errors)];
await game.close().catch(() => {});

// The film as it is kept: H.264, a constant sixty frames a second, the sound as AAC. The times the
// page's encoder gave each frame are kept, so the log's seconds are the film's.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', 'fps=60', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', film]);
rmSync(raw, { force: true });
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,avg_frame_rate', '-of', 'json', film], { encoding: 'utf8' }));
const picture = probe.streams.find((s) => s.codec_type === 'video');
const length = Number(probe.format.duration);

// How steadily it was filmed: the gaps between the page's frames, and how much of the game went by
// in each. A gap of more than a frame and a half is a frame the page was late for.
const gaps = taken.samples.slice(1).map((s, i) => s[0] - taken.samples[i][0]);
const late = gaps.filter((g) => g > 1.5 / 60).length;
// A jump is the player moved further in a frame than they can fly: a play that set them down by hand.
const jumps = taken.samples.slice(1).flatMap((s, i) => (Math.hypot(s[2] - taken.samples[i][2], s[3] - taken.samples[i][3]) > 24 ? [s[0]] : []));

writeFileSync(
  logFile,
  JSON.stringify({
    v: 1,
    name,
    level: id,
    title: LEVELS.find((l) => l.id === id).name ?? id,
    from: from ? play.stages[from.at] : null,
    film: `${name}.mp4`,
    size: { w: picture.width, h: picture.height },
    length,
    ended,
    won: taken.won,
    late,
    beats,
    jumps,
    checks,
    events: taken.events,
    samples: taken.samples,
  }),
);
console.log(`${ended}: ${length.toFixed(1)}s of film, ${picture.width} by ${picture.height} at ${picture.avg_frame_rate}, ${(statSync(film).size / 1e6).toFixed(1)} MB, ${rolling.sound ? 'with' : 'WITHOUT'} sound`);
console.log(`${taken.samples.length} frames seen, ${late} of them late; ${taken.events.length} events, ${beats.length} beats, ${jumps.length} jumps; ${checks.filter((c) => !c.ok).length} of the play's ${checks.length} checks failed${errors.length ? `; on the console: ${errors.slice(0, 3).join(' | ')}` : ''}`);
console.log(`the log: ${logFile}`);
process.exit(length > 0 ? 0 : 1);
