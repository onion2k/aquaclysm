// Holds the film tools to what they say, in Node: the lettering and its PNG, the plan a film's edit
// list is read into (laid to the frame, and refused by name where it asks for what there is not),
// the score (the same twice, never silent, never over full), and then, where ffmpeg is on the path,
// a made-up film cut from a made-up take by the real cutter and read back: its size, its pace, its
// length to the frame, its sound, and that it opens on the picture it was told to open on.
//
//   node tools/film/check.mjs
//
// It does not film anything: tools/film/shoot.mjs wants the GPU and a level's play, and is tried by
// using it. Nor can it say that a film is any good: only a person can.
import '../steady.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { CARD, fitScale, lettering, png, unknownLetters } from './letters.js';
import { FRAME, planFilm, shotArgs } from './plan.js';
import { RATE, VOICES, renderScore, wav } from './score.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// --- The lettering. ---
{
  const lit = (p) => p.rgba.filter((_, i) => i % 4 === 3 && p.rgba[i]).length;
  const a = lettering('A', { edge: null, bold: false });
  check('a letter is its cells, five by seven, and clear round them', a.w === 5 && a.h === 7 && lit(a) === 18, `${a.w} by ${a.h}, ${lit(a)} lit`);
  const bold = lettering('I', { edge: null, bold: true });
  check('drawn bold it is a cell wider, each lit cell with the one to its right', bold.w === 6 && lit(bold) === lit(lettering('I', { edge: null, bold: false })) + 7, `${bold.w} wide, ${lit(bold)} lit`);
  const big = lettering('A', { edge: null, bold: false, scale: 4 });
  check('at four pixels a cell it is sixteen times the pixels', big.w === 20 && lit(big) === 288, `${lit(big)} lit`);
  const edged = lettering('A', { bold: false });
  check('an edge is a cell all round, and inks every cell beside a lit one', edged.w === 7 && edged.h === 9 && lit(edged) > 18, `${edged.w} by ${edged.h}, ${lit(edged)} lit`);
  const plated = lettering('A', { plate: 'pitch' });
  check('a plate is three cells past the words and behind all of them', plated.w === 11 && plated.h === 13 && lit(plated) === 11 * 13, `${plated.w} by ${plated.h}`);
  const two = lettering(['A', 'A'], { edge: null, bold: false, ink: ['yellow', 'white'] });
  check('each line may have an ink of its own', two.rgba[1 * 4 + 2] === 0x75 && two.rgba[((7 + 4) * 5 + 1) * 4 + 2] === 0xf4, `${two.rgba[1 * 4 + 2]} and ${two.rgba[((7 + 4) * 5 + 1) * 4 + 2]} of blue`);
  const card = lettering(['OPEN', 'THE VALVES'], { ground: 'pitch', scale: fitScale(['OPEN', 'THE VALVES']), ...CARD });
  check('a card is the game\'s picture in size, every pixel of it painted', card.w === 480 && card.h === 270 && lit(card) === 480 * 270, `scale ${fitScale(['OPEN', 'THE VALVES'])}`);
  check('small letters are written as capitals', lit(lettering('a', { edge: null, bold: false })) === 18);
  check('a letter the font has not is found', unknownLetters('A@B#').join('') === '@#', unknownLetters('A@B#').join(''));
  let said = '';
  try {
    lettering('50% OFF');
  } catch (err) {
    said = err.message;
  }
  check('and words with one are refused by the letter', said.includes('"%"') && said.includes('50% OFF'), said);
  try {
    said = '';
    lettering('A', { ink: 'puce' });
  } catch (err) {
    said = err.message;
  }
  check('a colour that is none of the palette is refused by name', said.includes('"puce"'), said);
  const file = png(big);
  const rows = inflateSync(file.subarray(file.indexOf('IDAT') + 4, file.indexOf('IEND') - 8));
  check('its PNG is a PNG of that size, and unpacks to its rows', file.readUInt32BE(16) === 20 && file.readUInt32BE(20) === 28 && rows.length === 28 * (20 * 4 + 1), `${file.length} bytes`);
}

// --- The plan. ---
const takes = { made: { name: 'made', film: 'made.mp4', length: 4, jumps: [2.5] } };
{
  // Four shots of sixteen and a half frames: laid one at a time they are 64 frames or 68, and the film is 66.
  const halves = { name: 'halves', length: 1.1, shots: [1, 2, 3, 4].map(() => ({ card: 'A', for: 0.275 })) };
  const p = planFilm(halves, takes);
  const sum = p.shots.reduce((n, s) => n + s.frames, 0);
  check('shots are laid by where they start and end, so half frames do not drift', !p.refused.length && sum === 66 && p.frames === 66 && p.shots.every((s) => s.frames === 16 || s.frames === 17) && p.shots[3].frame0 + p.shots[3].frames === 66, `${p.shots.map((s) => s.frames).join()} of ${p.frames}${p.refused.length ? `: ${p.refused[0]}` : ''}`);
  const beats = planFilm({ name: 'beats', length: 2, bpm: 120, shots: [{ card: 'A', beats: 1 }, { take: 'made', at: 0, beats: 3 }] }, takes);
  check('a shot counted in beats is that many of the film\'s', !beats.refused.length && beats.shots[1].start === 0.5 && beats.shots[1].frames === 90, `${beats.shots[1]?.start}s, ${beats.shots[1]?.frames} frames`);
  const refuses = (film, ...words) => {
    const said = planFilm(film, takes).refused.join(' | ');
    return [words.every((w) => said.includes(w)), said];
  };
  const one = (shot, length = 1) => ({ name: 'one', length, shots: [shot] });
  check('a film whose shots do not come to its length is refused with the difference', ...refuses(one({ card: 'A', for: 1.25 }), '0.250s too long'));
  check('a shot that says something a shot does not have is refused by the word', ...refuses(one({ card: 'A', for: 1, zoom: 2 }), '`zoom`'));
  check('a shot that is two kinds at once is refused', ...refuses(one({ card: 'A', take: 'made', at: 0, for: 1 }), 'at once'));
  check('a shot from a take there is not is refused by the take\'s name, with the takes there are', ...refuses(one({ take: 'lost', at: 0, for: 1 }), '"lost"', 'made'));
  check('a shot that runs past the end of its take is refused', ...refuses(one({ take: 'made', at: 3.5, for: 1 }), '4.50s', '4.00s long'));
  check('slow motion is counted in what it takes of the take', !planFilm(one({ take: 'made', at: 3.4, for: 1, speed: 0.5 }), takes).refused.length);
  check('a shot counted in beats in a film with no beat is refused', ...refuses(one({ card: 'A', beats: 2 }), 'no `bpm`'));
  check('a shot with two lengths is refused', ...refuses(one({ card: 'A', for: 1, beats: 2 }), 'once'));
  check('a way in that is none is refused by name', ...refuses(one({ card: 'A', for: 1, in: 'wipe' }), '"wipe"'));
  check('a cue for a voice there is not is refused by name', ...refuses({ ...one({ card: 'A', for: 1 }), score: { cues: [{ at: 0, play: 'kazoo' }] } }, '"kazoo"'));
  const warned = planFilm(one({ take: 'made', at: 2, for: 1 }), takes).warned.join(' | ');
  check('a shot with the player moved by hand inside it is said, not refused', warned.includes('2.50'), warned);
  check('and one that ends before the move says nothing', !planFilm(one({ take: 'made', at: 1, for: 1 }), takes).warned.length);
  const args = shotArgs(planFilm(one({ take: 'made', at: 1, for: 1, speed: 0.5, in: 'flash', push: [1, 1.2] }), takes).shots[0], { source: 'made.mp4', out: 'x.mkv' });
  const filter = args[args.indexOf('-filter_complex') + 1];
  check('a shot at half speed reads half as much of its take, and is exactly its frames long', args[args.indexOf('-t') + 1] === '1' && args[args.indexOf('-frames:v') + 1] === '60' && filter.includes('setpts=(PTS-STARTPTS)/0.5') && filter.includes('atempo=0.5'), args[args.indexOf('-t') + 1]);
  check('a push is made over a picture twice the frame, and a flash is out of white', filter.includes(`scale=${FRAME.w * 2}:${FRAME.h * 2}:flags=neighbor`) && filter.includes('zoompan') && filter.includes('color=white'));
}

// --- The score. ---
{
  const cues = [{ at: 0, play: 'braam', for: 2 }, { at: 0, play: 'pulse', for: 4 }, { at: 2, play: 'riser', for: 2 }];
  const a = wav(renderScore({ seconds: 2, bpm: 120, cues }));
  const b = wav(renderScore({ seconds: 2, bpm: 120, cues }));
  check('the same cues are the same bytes', a.equals(b), `${a.length} bytes`);
  check('and another seed is other noise', !a.equals(wav(renderScore({ seconds: 2, bpm: 120, cues, seed: 2 }))));
  check('a score is as long as it is told to the sample', a.length === 44 + 2 * RATE * 4, `${(a.length - 44) / 4} samples`);
  const loud = (s) => {
    let peak = 0;
    let sum = 0;
    for (let i = 0; i < s.left.length; i++) {
      peak = Math.max(peak, Math.abs(s.left[i]), Math.abs(s.right[i]));
      sum += s.left[i] ** 2;
    }
    return { peak, rms: Math.sqrt(sum / s.left.length), ok: s.left.every(Number.isFinite) && s.right.every(Number.isFinite) };
  };
  for (const voice of Object.keys(VOICES)) {
    // The swish is heard before its cue, so it is cued a beat in.
    const l = loud(renderScore({ seconds: 3, bpm: 120, cues: [{ at: 1, play: voice, for: 3 }] }));
    check(`the ${voice} is heard, is every sample a number, and is never over full`, l.ok && l.rms > 0.01 && l.peak <= 0.9, `peak ${l.peak.toFixed(2)}, rms ${l.rms.toFixed(3)}`);
  }
  const none = loud(renderScore({ seconds: 1, cues: [] }));
  check('a score with no cues is silence, and no cue past the end is a fault', none.peak === 0 && loud(renderScore({ seconds: 1, cues: [{ at: 5, play: 'boom' }] })).peak === 0);
}

// --- A made-up film, cut by the real cutter. ---
const has = (tool) => spawnSync(tool, ['-version']).status === 0;
if (!has('ffmpeg') || !has('ffprobe')) {
  console.log('NOT RUN the cutter itself: ffmpeg and ffprobe are not on the path');
  failed++;
} else {
  const dir = mkdtempSync(join(tmpdir(), 'sluice-film-'));
  const cut = join(dirname(fileURLToPath(import.meta.url)), 'cut.mjs');
  try {
    mkdirSync(join(dir, 'takes'));
    // A take of moving bars and a tone, with the log a take has; and a picture all of one red.
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=960x540:r=60:d=4', '-f', 'lavfi', '-i', 'sine=f=440:d=4', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', join(dir, 'takes', 'made.mp4')]);
    writeFileSync(join(dir, 'takes', 'made.json'), JSON.stringify({ v: 1, name: 'made', level: 'none', film: 'made.mp4', length: 4, jumps: [], events: [], beats: [] }));
    const red = join(dir, 'red.png');
    writeFileSync(red, png({ w: 16, h: 9, rgba: Uint8Array.from({ length: 16 * 9 * 4 }, (_, i) => [200, 20, 20, 255][i % 4]) }));
    const film = (shots, length = 3) => {
      const file = join(dir, 'made-film.js');
      writeFileSync(file, `export default ${JSON.stringify({ name: 'made-film', length, bpm: 120, look: { grain: 0, vignette: 0 }, shots, score: { cues: [{ at: 0, play: 'boom' }, { at: 2, play: 'pulse', for: 4 }] } })};\n`);
      return spawnSync('node', [cut, file, '--dir', dir, '--no-sheet'], { encoding: 'utf8' });
    };
    const shots = [{ picture: red, hard: true, beats: 2, push: [1, 1.1] }, { card: 'GO', beats: 2, in: 'flash' }, { take: 'made', at: 1, beats: 2, in: 'flash', punch: 0.1, shake: 10, words: { say: 'HERE', at: 0.2 } }];
    const ran = film(shots);
    check('the cutter cuts a film of a picture, a card and a piece of a take', ran.status === 0, (ran.stdout + ran.stderr).trim().split('\n').pop());
    const out = join(dir, 'made-film.mp4');
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,nb_read_frames,pix_fmt', '-of', 'json', out], { encoding: 'utf8' }));
    const v = probe.streams.find((s) => s.codec_type === 'video') ?? {};
    check('it is 1920 by 1080, sixteen by nine, at sixty frames a second', v.width === 1920 && v.height === 1080 && v.avg_frame_rate === '60/1', `${v.width} by ${v.height} at ${v.avg_frame_rate}`);
    check('it is as long as its list says, to the frame', Number(v.nb_read_frames) === 180, `${v.nb_read_frames} frames`);
    check('it has sound, and a picture every player can show', probe.streams.some((s) => s.codec_type === 'audio') && v.pix_fmt === 'yuv420p', v.pix_fmt);
    // The colour of the whole frame at a moment, as one pixel.
    const colour = (at) => [...execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(at), '-i', out, '-frames:v', '1', '-vf', 'scale=1:1:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])];
    const first = colour(0.5);
    check('it opens on the picture it was told to open on', first[0] > 140 && first[1] < 70 && first[2] < 70, `rgb ${first.join(',')}`);
    const card = colour(1.6);
    check('the card after it is mostly the dark, with words on it', card.every((c) => c > 20 && c < 110), `rgb ${card.join(',')}`);
    const flash = colour(1.0);
    check('which arrives out of white', flash.every((c) => c > 180), `rgb ${flash.join(',')}`);
    const take = colour(2.6);
    check('and the take after that is neither', !(take[0] > 140 && take[1] < 70) && take.some((c) => c > 60), `rgb ${take.join(',')}`);
    const heard = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/max_volume: (-?[\d.]+) dB/);
    check('its sound is heard and is not over full', heard && Number(heard[1]) > -12 && Number(heard[1]) <= 0, `${heard?.[1]} dB at its loudest`);
    const short = film(shots.slice(0, 2));
    check('a film that is not its length is refused, and nothing is cut', short.status === 1 && short.stdout.includes('too short'), short.stdout.trim().split('\n').pop());
    const lost = film([{ ...shots[0], beats: 4 }, { take: 'lost', at: 0, beats: 2 }]);
    check('and one from a take that was never shot', lost.status === 1 && lost.stdout.includes('"lost"'), lost.stdout.trim().split('\n').pop());
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(failed ? `\n${failed} FAILED` : '\nthe film tools hold');
process.exit(failed ? 1 : 0);
