// Reads a recording of a play session and says, in plain words, where the time went and what the
// player was stuck on: for each level played and each stage of it, the room and the action. All in
// Node, from the recording and the level as it is built today; it changes no level and no stage.
//
//   node tools/watch.mjs                 the newest .json in recordings/ (what `node serve.mjs` keeps)
//   node tools/watch.mjs <file>          that recording
//   node tools/watch.mjs --list          what is in recordings/: id, when, runs, levels, minutes played
//   node tools/watch.mjs --level <id>    the report of that level only
//   node tools/watch.mjs --out <dir>     where the report is also written, as report.txt
//                                        (default tmp/watch/<session id>/, made if it is not there)
//
// To make a recording: `node serve.mjs`, play, and the page sends it by itself.
import './steady.mjs';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRecording, analyse } from './watch/read.js';
import { say } from './watch/say.js';
import { writePicture } from './watch/picture.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RECORDINGS = join(ROOT, 'recordings');

const args = process.argv.slice(2);
const value = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};
const flags = new Set(['--level', '--out']);
const file = args.find((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
const fail = (sentence) => {
  console.error(sentence);
  process.exit(1);
};

// The recordings there are, newest first.
function recordings() {
  if (!existsSync(RECORDINGS)) return [];
  return readdirSync(RECORDINGS)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: join(RECORDINGS, f), at: statSync(join(RECORDINGS, f)).mtimeMs }))
    .sort((a, b) => b.at - a.at);
}

const none = () => fail('There are no recordings in recordings/. To make one: run `node serve.mjs`, play, and the page sends it by itself; or give a file: `node tools/watch.mjs <file>`.');

if (args.includes('--list')) {
  const all = recordings();
  if (!all.length) none();
  for (const r of all) {
    let text = '';
    try {
      text = readFileSync(r.file, 'utf8');
    } catch (e) {
      console.log(`${r.file}: cannot be read (${e.message})`);
      continue;
    }
    const got = loadRecording(text);
    if (got.refused) {
      console.log(`${r.file}: refused, ${got.refused}`);
      continue;
    }
    const rec = got.recording;
    const levels = [...new Set(rec.runs.map((run) => run.level))];
    const minutes = rec.runs.reduce((n, run) => n + (run.end?.step ?? run.samples.length / 7 * 6), 0) * rec.step / 60;
    console.log(`${rec.id}  ${new Date(rec.began).toISOString().slice(0, 16).replace('T', ' ')}  ${rec.runs.length} runs  ${levels.join(', ') || 'no levels'}  ${minutes.toFixed(1)} min`);
  }
  process.exit(0);
}

const path = file ?? recordings()[0]?.file;
if (!path) none();
if (!existsSync(path)) fail(`There is no recording at ${path}.`);
const got = loadRecording(readFileSync(path, 'utf8'));
if (got.refused) fail(`${path} is refused: ${got.refused}.`);
const recording = got.recording;

const only = value('--level');
const perLevel = await analyse(recording, { level: only });
if (only && !perLevel.length) fail(`There is no run of level "${only}" in this session.`);
const report = say(recording, perLevel);

const out = value('--out') ?? join(ROOT, 'tmp', 'watch', recording.id);
mkdirSync(out, { recursive: true });
const wrote = join(out, 'report.txt');
writeFileSync(wrote, report);
// A picture of each level played, in `out`, and where each was written; named after the report's
// path, on the screen and at the foot of report.txt.
const pictures = perLevel.filter((entry) => entry.known).map((entry) => writePicture(entry.level, entry.runs, out));
if (pictures.length) appendFileSync(wrote, `${report.endsWith('\n') ? '' : '\n'}${pictures.map((p) => `The picture: ${p}\n`).join('')}`);
console.log(report);
console.log(`The report: ${wrote}`);
for (const p of pictures) console.log(`The picture: ${p}`);
