// Cuts a film from its edit list: each shot made as a piece of its own (a piece of a take, a still
// or a card of words, moved over, flashed and lettered as the list says), the pieces joined, a score
// made for them and laid under the takes' own sound, and the whole graded and written as one MP4,
// 1920 by 1080 at sixty frames a second. It is the third of the three film tools (shoot, sheet, cut).
//
//   node tools/film/cut.mjs promo         cuts tools/film/films/promo.js into tmp/film/promo.mp4
//   node tools/film/cut.mjs my/film.js    a film by its file
//   --plan            says each shot, where it starts and what it is, and cuts nothing
//   --draft           960 by 540 and quickly encoded, for looking at a cut
//   --dir tmp/film    where the takes are, and where the film and its pieces (cuts/<name>/) are written
//   --web             and a lighter copy beside it, <name>-web.mp4: the same film at eight megabits a second or under,
//                     for sending and for a page (the film itself is some eighteen, as near the takes as it can be kept)
//   --no-sheet        without the sheets of the finished film (<name>-sheet-<n>.png, a picture or three of every shot)
//
// What a film's list may say is at the top of tools/film/plan.js, which reads it; the voices of a
// score are in tools/film/score.js. A list that asks for what there is not (a take not shot, a
// letter the font has not, a length the shots do not come to) is refused by name before anything is
// made. The finished film is then read back and said: its size, its pace, its length to the frame.
//
// It needs ffmpeg and ffprobe on the path, as tools/film/shoot.mjs does.
import '../steady.mjs';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CARD, fitScale, lettering, png } from './letters.js';
import { FRAME, finishArgs, planFilm, sayPlan, shotArgs } from './plan.js';
import { renderScore, wav } from './score.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const dir = arg('--dir') ?? join('tmp', 'film');
const asked = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--dir');
if (!asked) {
  console.log(`FAIL say which film: one of ${readdirSync(join(here, 'films')).map((f) => f.replace(/\.js$/, '')).join(', ')}, or a file`);
  process.exit(1);
}
const file = existsSync(asked) ? resolve(asked) : join(here, 'films', `${asked}.js`);
if (!existsSync(file)) {
  console.log(`FAIL there is no film "${asked}": ${file} is not there`);
  process.exit(1);
}
const film = (await import(pathToFileURL(file).href)).default;

// The takes there are, by name, from their logs.
const takesDir = join(dir, 'takes');
const takes = Object.fromEntries((existsSync(takesDir) ? readdirSync(takesDir) : []).filter((f) => f.endsWith('.json')).map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(takesDir, f), 'utf8'))]));
const plan = planFilm(film, takes);
// The stills are looked for, and the words tried in the film's lettering, before anything is made.
for (const s of plan.shots) {
  if (s.kind === 'picture' && !existsSync(resolve(root, s.picture))) plan.refused.push(`shot ${s.index + 1}'s picture, ${s.picture}, is not there`);
  for (const say of [s.kind === 'card' ? s.card : null, s.words?.say].filter(Boolean)) {
    try {
      lettering(say, s.kind === 'card' && say === s.card ? { scale: s.scale ?? fitScale(say), ground: 'pitch', ink: s.ink ?? 'white', ...CARD } : { ink: s.words.ink ?? 'white', plate: s.words.plate ?? null });
    } catch (err) {
      plan.refused.push(`shot ${s.index + 1}: ${err.message}`);
    }
  }
}
if (plan.refused.length) {
  for (const line of plan.refused) console.log(`FAIL ${line}`);
  process.exit(1);
}
console.log(sayPlan(film, plan));
for (const line of plan.warned) console.log(`NOTE ${line}`);
if (process.argv.includes('--plan')) process.exit(0);

const draft = process.argv.includes('--draft');
const size = draft ? { w: FRAME.w / 2, h: FRAME.h / 2 } : FRAME;
const parts = join(dir, 'cuts', film.name);
rmSync(parts, { recursive: true, force: true });
mkdirSync(parts, { recursive: true });
const began = performance.now();

// Each shot as a piece, four being made at a time; a card's picture and a shot's words are written
// first, as PNGs in the film's lettering.
const run = (args) => new Promise((done, fail) => execFile('ffmpeg', args, { maxBuffer: 1 << 26 }, (err, _out, said) => (err ? fail(new Error(`ffmpeg: ${said || err.message}`)) : done())));
const pieces = plan.shots.map((s) => join(parts, `${String(s.index + 1).padStart(2, '0')}.mkv`));
const make = async (s) => {
  let source = s.kind === 'take' ? join(takesDir, takes[s.take].film) : s.kind === 'picture' ? resolve(root, s.picture) : join(parts, `${s.index + 1}-card.png`);
  if (s.kind === 'card') writeFileSync(source, png(lettering(s.card, { scale: s.scale ?? fitScale(s.card), ground: 'pitch', ink: s.ink ?? 'white', ...CARD })));
  let words = null;
  if (s.words) {
    words = join(parts, `${s.index + 1}-words.png`);
    writeFileSync(words, png(lettering(s.words.say, { ink: s.words.ink ?? 'white', plate: s.words.plate ?? null })));
  }
  await run(shotArgs(s, { source, words, out: pieces[s.index], size, sound: film.sound ?? 0.5 }));
};
const waiting = [...plan.shots];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s = waiting.shift(); s; s = waiting.shift()) await make(s);
}));

// The score, and the pieces joined under it.
const score = join(parts, 'score.wav');
writeFileSync(score, wav(renderScore({ seconds: plan.seconds, bpm: film.bpm ?? null, root: film.score?.root, wet: film.score?.wet, cues: film.score?.cues ?? [] })));
const list = join(parts, 'list.txt');
writeFileSync(list, pieces.map((p) => `file '${resolve(p).replace(/'/g, "'\\''")}'`).join('\n') + '\n');
const out = join(dir, `${film.name}${draft ? '-draft' : ''}.mp4`);
const finish = finishArgs(film, plan, { list, score, out });
if (draft) finish.splice(finish.indexOf('slow'), 1, 'veryfast');
await run(finish);

// The film read back: what it is, said from the file and not from the plan.
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames', '-of', 'json', out], { encoding: 'utf8' }));
const picture = probe.streams.find((s) => s.codec_type === 'video');
const sound = probe.streams.find((s) => s.codec_type === 'audio');
console.log(`${out}: ${picture.width} by ${picture.height} (${(picture.width / picture.height).toFixed(3)}), ${picture.avg_frame_rate} frames a second, ${picture.nb_read_frames} frames (${(Number(picture.nb_read_frames) / FRAME.fps).toFixed(3)}s), ${picture.codec_name}${sound ? ` with ${sound.codec_name} sound` : ' and NO SOUND'}, ${(statSync(out).size / 1e6).toFixed(1)} MB, cut in ${((performance.now() - began) / 1000).toFixed(0)}s`);
const wrong = Number(picture.nb_read_frames) !== plan.frames || !sound || picture.width * 9 !== picture.height * 16;
if (wrong) console.log(`FAIL the film is not what was planned: ${plan.frames} frames, 16 by 9, with sound`);

// The lighter copy: the same frames and the same sound, the picture encoded again more tightly.
if (process.argv.includes('--web')) {
  const web = join(dir, `${film.name}-web.mp4`);
  await run(['-y', '-loglevel', 'error', '-i', out, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '8M', '-bufsize', '16M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', web]);
  console.log(`${web}: the lighter copy, ${(statSync(web).size / 1e6).toFixed(1)} MB`);
}

// Sheets of the finished film, for looking at the cut as stills: a picture from the middle of every
// shot, and from near each end of one a second long or more, each with its time, twenty to a sheet.
if (!process.argv.includes('--no-sheet')) {
  const near = Math.round(FRAME.fps * 0.15);
  const picks = plan.shots.flatMap((s) => (s.frames >= FRAME.fps ? [s.frame0 + near, s.frame0 + (s.frames >> 1), s.frame0 + s.frames - near] : [s.frame0 + (s.frames >> 1)]));
  const stamp = `drawtext=font=Menlo:text='%{eif\\:trunc(t)\\:d}.%{eif\\:mod(trunc(t*100)\\,100)\\:d\\:2}':fontcolor=white:fontsize=h/10:x=h/36:y=h/36:box=1:boxcolor=black@0.7:boxborderw=8`;
  const sheets = [];
  for (let n = 0; n * 20 < picks.length; n++) {
    const these = picks.slice(n * 20, n * 20 + 20);
    const sheet = join(dir, `${film.name}-sheet-${n + 1}.png`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `select='${these.map((f) => `eq(n\\,${f})`).join('+')}',${stamp},scale=384:216,tile=5x${Math.ceil(these.length / 5)}`, '-frames:v', '1', '-fps_mode', 'vfr', sheet]);
    sheets.push(sheet);
  }
  console.log(`its sheets: ${sheets.join(', ')}`);
}
process.exit(wrong ? 1 : 0);
