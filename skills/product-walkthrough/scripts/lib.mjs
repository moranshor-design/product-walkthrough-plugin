// Shared helpers: loading the walkthrough, resolving boxes, voice lines, finding Playwright.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import { pathToFileURL } from 'url';

export const die = m => { console.error('\n' + m + '\n'); process.exit(1) };
export const readJson = (f, fallback) => { if (!fs.existsSync(f)) { if (fallback !== undefined) return fallback; die('Missing file: ' + f) } try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { die(`${f} is not valid JSON: ${e.message}`) } };

/** Reads walkthrough.json, fills defaults, turns box names into numbers, and lists every problem at once. */
export function load(dir) {
  const w = readJson(path.join(dir, 'walkthrough.json')), boxes = readJson(path.join(dir, 'boxes.json'), {}), bad = [], warn = [];
  w.shared ||= []; const img = n => fs.existsSync(path.join(dir, 'img', n + '.jpg'));
  if (!w.title) bad.push('title is missing'); if (!w.paths?.length) die('walkthrough.json needs at least one entry in "paths"');
  if (w.paths.length > 3) bad.push('use at most 3 paths; the start screen has no room for more');
  const ids = new Set();
  const stages = (w.map?.lanes || []).flatMap(l => l.stages);
  if (w.map) { if (![1, 2].includes(w.map.lanes?.length)) bad.push('map needs 1 or 2 lanes'); for (const l of w.map.lanes || []) if (l.stages.length < 2 || l.stages.length > 4) bad.push(`map lane "${l.label}" needs 2 to 4 stages`) }
  const check = (s, at) => {
    if (!s.text) bad.push(at + ': text is missing');
    else { const n = s.text.split(/\s+/).length; if (n > 24) warn.push(`${at}: ${n} words. Aim for 20 or fewer, or split the scene`) }
    if (s.map) { if (!w.map) bad.push(at + ': uses "map" but the walkthrough has no map'); else if (!(s.map[0] >= 0 && s.map[1] < stages.length && s.map[0] < s.map[1])) bad.push(at + `: map must be [first, last] between 0 and ${stages.length - 1}`); return }
    if (!s.image) { bad.push(at + ': needs "image" or "map"'); return }
    if (!img(s.image)) bad.push(`${at}: img/${s.image}.jpg does not exist`);
    const box = (b, what) => {
      if (typeof b === 'string') { const r = boxes[s.image]?.[b]; if (!r) { bad.push(`${at}: ${what} box "${b}" is not in boxes.json for "${s.image}" (has: ${Object.keys(boxes[s.image] || {}).join(', ') || 'none'})`); return } b = r }
      if (!Array.isArray(b) || b.length !== 4 || b.some(v => typeof v !== 'number') || b[0] < -1 || b[1] < -1 || b[0] + b[2] > 101 || b[1] + b[3] > 101) { bad.push(`${at}: ${what} box must be [left, top, width, height] in percent, inside the picture`); return } return b };
    if (s.ring) s.ring = box(s.ring, 'ring');
    if (s.select) { if (!s.select.name) bad.push(at + ': select needs the visible name of the control'); s.select.box = box(s.select.box, 'select') }
    if (s.ask) { const a = s.ask; if (!(a.options?.length >= 2 && a.options.length <= 4) || !(a.right >= 0 && a.right < a.options.length) || !a.yes || !a.no) bad.push(at + ': ask needs 2 to 4 options, "right" (0 is the first), "yes" and "no"') }
    if (s.ask && s.select) bad.push(at + ': use "ask" or "select", not both');
    const b = s.select?.box || s.ring;
    if (typeof s.focus === 'string') { const f = box(s.focus, 'focus'); s.focus = f ? [f[0] + f[2] / 2, f[1] + f[3] / 2, +Math.max(1, Math.min(2.4, 92 / f[2], 92 / f[3])).toFixed(2)] : [50, 50, 1] }
    if (!s.focus) s.focus = b ? [b[0] + b[2] / 2, b[1] + b[3] / 2, +Math.max(1, Math.min(2, 78 / b[2], 78 / b[3])).toFixed(2)] : [50, 50, 1];
    if (s.focus[2] === undefined) s.focus.push(1.7);
    if (s.select?.box) { const [x, y, z] = s.focus, half = 50 / z, l = Math.max(0, Math.min(100 - 2 * half, x - half)), tp = Math.max(0, Math.min(100 - 2 * half, y - half)), [bl, bt, bw, bh] = s.select.box;
      if (bl < l || bt < tp || bl + bw > l + 2 * half || bt + bh > tp + 2 * half) bad.push(at + ': the control to select is outside the zoomed view. Leave out "focus" to centre it') }
  };
  w.shared.forEach((s, k) => check(s, `shared scene ${k + 1}`));
  w.paths.forEach(p => {
    if (!/^[a-z][a-z0-9]*$/.test(p.id || '')) bad.push(`path id "${p.id}" must be lowercase letters and digits`); if (ids.has(p.id) || p.id === 'shared') bad.push(`path id "${p.id}" is used twice or reserved`); ids.add(p.id);
    for (const f of ['name', 'label', 'line']) if (!p[f]) bad.push(`path "${p.id}": ${f} is missing`); if (!p.end?.title || !p.end?.text) bad.push(`path "${p.id}": end.title and end.text are missing`);
    if (!p.scenes?.some(s => s.image)) bad.push(`path "${p.id}" needs at least one scene with an image`);
    (p.scenes || []).forEach((s, k) => check(s, `${p.id} scene ${k + 1}`));
    if (![...w.shared, ...(p.scenes || [])][0]?.chapter) bad.push(`path "${p.id}": its first scene needs a "chapter"`);
  });
  for (const [at, s] of [...w.shared.map((s, k) => [`shared scene ${k + 1}`, s]), ...w.paths.flatMap(p => p.scenes.map((s, k) => [`${p.id} scene ${k + 1}`, s]))]) if (s.ask?.options) { const o = s.ask.options; if (o.some(x => x.length > 30) || o.join('').length > 66) warn.push(`${at}: the answers are long and may wrap onto a second row. Keep each under about 25 letters`) }
  if (bad.length) die('Fix these in walkthrough.json:\n- ' + bad.join('\n- '));
  return { w, warn, stages, boxes };
}
/** Every line to record: [file name, text to speak, where it is used]. "say" overrides "text" when the voice misreads something. */
export function lines(w) {
  const out = [], add = (k, s, at) => { out.push([k, s.say || s.text, at]); if (s.ask) { out.push([k + '-yes', s.ask.sayYes || s.ask.yes, at + ', right answer']); out.push([k + '-no', s.ask.sayNo || s.ask.no, at + ', wrong answer']) } };
  w.shared.forEach((s, k) => add('shared-' + (k + 1), s, 'every path')); w.paths.forEach(p => p.scenes.forEach((s, k) => add(p.id + '-' + (k + 1), s, p.name))); return out;
}
/** Finds Playwright: --playwright <project folder>, the working folder, this folder, then a global install. */
export async function browser(options = {}) {
  const a = process.argv.indexOf('--playwright'), roots = [a > 0 && process.argv[a + 1], process.env.PLAYWRIGHT_FROM, process.cwd()];
  try { roots.push(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), '..')) } catch {}
  let lib; for (const r of roots.filter(Boolean)) { for (const n of ['playwright', '@playwright/test', 'playwright-core']) { try { lib = await import(pathToFileURL(createRequire(path.resolve(r) + '/x.js').resolve(n)).href); break } catch {} } if (lib) break }
  const chromium = lib?.chromium || lib?.default?.chromium; if (!chromium) die('Playwright was not found. Point to a project that has it with --playwright <folder>, or, with the person\'s OK, install it in the working folder: npm i -D playwright');
  try { return await chromium.launch({ channel: 'chrome', ...options }) } catch { try { return await chromium.launch(options) } catch (e) { die('No browser to run. Install Google Chrome, or run: npx playwright install chromium\n' + e.message.split('\n')[0]) } }
}
