#!/usr/bin/env node
// Records the narration: node voice.mjs <folder> [--voice af_heart] [--script] [--lengths]
//   --script   only write voice-script.md, for a person to read
//   --lengths  only measure the MP3s already in audio/, after a person recorded them
// Only lines whose words or voice changed are recorded again.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFile } from 'child_process'; import { promisify } from 'util'; import { fileURLToPath } from 'url'; import { load, lines, readJson, die } from './lib.mjs';
const run = promisify(execFile), args = process.argv.slice(2), dir = path.resolve(args[0] || '.'), v = args.indexOf('--voice'), voice = v > 0 ? args[v + 1] : 'af_heart', here = path.dirname(fileURLToPath(import.meta.url));
const { w } = load(dir), list = lines(w), out = path.join(dir, 'audio'), file = path.join(out, 'lengths.json');
fs.writeFileSync(path.join(dir, 'voice-script.md'), '# Voice-over script\n\nRead each line naturally, with a short pause at each full stop. Save each one as its own MP3 with the file name shown.\n\n| File | Used in | Line |\n| --- | --- | --- |\n' + list.map(([k, t, at]) => `| ${k}.mp3 | ${at} | ${t.replace(/\|/g, '\\|')} |`).join('\n') + '\n');
if (args.includes('--script')) { console.log('Wrote voice-script.md with', list.length, 'lines'); process.exit() }
for (const x of ['ffmpeg', 'ffprobe']) await run(x, ['-version']).catch(() => die(x + ' is needed to make MP3s. On a Mac, with the person\'s OK: brew install ffmpeg'));
fs.mkdirSync(out, { recursive: true }); const old = readJson(file, {}), measure = args.includes('--lengths'), now = {};
const todo = list.filter(([k, t]) => !(old[k]?.text === t && old[k]?.voice === voice && fs.existsSync(path.join(out, k + '.mp3')))), kokoro = /^[a-z]{2}_/.test(voice);
const seconds = async f => +(+(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])).stdout).toFixed(2);
if (measure) { const gone = list.filter(([k]) => !fs.existsSync(path.join(out, k + '.mp3'))); if (gone.length) die('Missing recordings: ' + gone.map(x => x[0] + '.mp3').join(', ')); for (const [k, t] of list) now[k] = { s: await seconds(path.join(out, k + '.mp3')), text: t, voice: 'recorded' } }
else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'walkthrough-'));
  if (todo.length && kokoro) {
    const home = process.env.KOKORO_HOME || path.join(os.homedir(), '.cache', 'product-walkthrough', 'kokoro'), py = [path.join(home, 'env/bin/python'), path.join(home, 'env/Scripts/python.exe')].find(fs.existsSync);
    if (!py || !fs.existsSync(path.join(home, 'kokoro-v1.0.onnx'))) die(`The natural voice is not set up in ${home}.\nIt is a one-time download of about 520 MB, so ask the person first, then run: node ${path.join(here, 'setup-voice.mjs')}\nOn a Mac you can use a built-in, more robotic voice now: --voice Samantha`);
    fs.writeFileSync(path.join(tmp, 'lines.json'), JSON.stringify(todo.map(([k, t]) => [k, t.replace(/’/g, "'")])));
    await run(py, [path.join(here, 'record.py'), voice, path.join(tmp, 'lines.json'), tmp, home], { maxBuffer: 1e8 }).catch(e => die('Recording failed: ' + (e.stderr || e.message).slice(-600)));
  } else if (todo.length && process.platform !== 'darwin') die('Built-in voices only work on a Mac. Use a natural voice such as af_heart');
  const q = todo.slice();
  await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const [k, t] = q.shift(), raw = path.join(tmp, k + (kokoro ? '.wav' : '.aiff')); if (!kokoro) await run('say', ['-v', voice, '-r', '170', '-o', raw, t]); await run('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-ac', '1', '-b:a', '80k', path.join(out, k + '.mp3')]) } }));
  for (const [k, t] of list) now[k] = { s: await seconds(path.join(out, k + '.mp3')), text: t, voice }; fs.rmSync(tmp, { recursive: true });
}
fs.writeFileSync(file, JSON.stringify(now, null, 1)); console.log(measure ? 'Measured' : `Recorded ${todo.length} of`, list.length, 'lines,', Math.round(Object.values(now).reduce((a, x) => a + x.s, 0)), 'seconds in all');
