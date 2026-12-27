#!/usr/bin/env node
// One-time setup of the natural voice (Kokoro, Apache 2.0): about 354 MB of model files plus about 165 MB of Python packages. Ask the person before running this.
import fs from 'fs'; import os from 'os'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process'; import { die } from './lib.mjs';
const home = process.env.KOKORO_HOME || path.join(os.homedir(), '.cache', 'product-walkthrough', 'kokoro'), sh = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'] }); fs.mkdirSync(home, { recursive: true });
const py = ['python3.13', 'python3.12', 'python3.11', 'python3.10', 'python3'].find(p => { try { const [a, b] = execFileSync(p, ['-c', 'import sys;print(*sys.version_info[:2])'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(' ').map(Number); return a === 3 && b >= 10 && b <= 13 } catch { return false } });
if (!py) die('Python 3.10 to 3.13 is needed. On a Mac, with the person\'s OK: brew install python@3.13');
const env = path.join(home, 'env'), pip = process.platform === 'win32' ? path.join(env, 'Scripts/python.exe') : path.join(env, 'bin/python');
if (!fs.existsSync(pip)) sh(py, ['-m', 'venv', env]); sh(pip, ['-m', 'pip', 'install', '-q', 'kokoro-onnx==0.6.1', 'soundfile==0.14.0']);
const base = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/';
const sum = f => new Promise(ok => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))) });
for (const [f, want] of [['kokoro-v1.0.onnx', '7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5'], ['voices-v1.0.bin', 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d']]) {
  const p = path.join(home, f); if (fs.existsSync(p) && await sum(p) === want) { console.log('Already have', f); continue }
  console.log('Downloading', f); sh('curl', ['-L', '--fail', '--progress-bar', '-o', p + '.part', base + f]); if (await sum(p + '.part') !== want) { fs.rmSync(p + '.part'); die(f + ' did not match its expected checksum, so it was removed') } fs.renameSync(p + '.part', p);
}
console.log('The natural voice is ready in', home);
