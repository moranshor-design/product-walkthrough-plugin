#!/usr/bin/env node
// Takes the pictures and measures the controls in one go: node capture.mjs <folder> [--playwright <project>] [--only a,b]
// Reads capture.json, writes img/<name>.jpg and boxes.json (percentages). See references/capture.md.
import fs from 'fs'; import path from 'path'; import { browser, readJson, die } from './lib.mjs'; import { watchFonts, sample, save, themeFrom } from './brand.mjs';
const dir = path.resolve(process.argv[2] || '.'), c = readJson(path.join(dir, 'capture.json')), o = process.argv.indexOf('--only'), only = o > 0 && process.argv[o + 1].split(',');
if (!c.url || !c.shots?.length) die('capture.json needs "url" and "shots"');
fs.mkdirSync(path.join(dir, 'img'), { recursive: true });
const [width, height] = c.viewport || [1440, 900]; if (Math.abs(width / height - 1.6) > .02) die('The viewport must be 16:10, for example [1440, 900], to fill the player');
const b = await browser({ headless: !c.signIn }), boxes = readJson(path.join(dir, 'boxes.json'), {}); let page; const failed = [], seen = { files: new Map(), css: new Map() }, tally = {};
fs.rmSync(path.join(dir, 'capture-problem.png'), { force: true });
const open = async (url = c.url) => {
  const x = await b.newContext({ viewport: { width, height }, deviceScaleFactor: c.scale || 1.5, reducedMotion: 'reduce' }); page = await x.newPage(); page.setDefaultTimeout(10000); watchFonts(page, seen);
  await page.goto(new URL(url, c.url).href, { waitUntil: 'load' });
  if (c.signIn) { console.log('Sign in in the window that opened. Waiting for: ' + c.signIn); await page.locator(c.signIn).first().waitFor({ timeout: 300000 }) }
};
const step = async s => {
  const [k, v] = Object.entries(s)[0], at = x => page.locator(x).first();
  if (k === 'goto') { const to = new URL(v, c.url).href, same = to.split('#')[0] === page.url().split('#')[0]; await page.goto(to, { waitUntil: 'load' }); if (same) await page.reload({ waitUntil: 'load' }) } // a new #hash alone would not reload the app
  else if (k === 'click') await at(v).click(); else if (k === 'hover') await at(v).hover();
  else if (k === 'fill') await at(v[0]).fill(v[1]); else if (k === 'choose') await at(v[0]).selectOption(v[1]);
  else if (k === 'press') await page.keyboard.press(v); else if (k === 'wait') await at(v).waitFor(); else if (k === 'pause') await page.waitForTimeout(v);
  else if (k === 'scroll') typeof v === 'number' ? await page.evaluate(y => scrollTo(0, y), v) : await at(v).scrollIntoViewIfNeeded();
  else die('Unknown step: ' + k);
};
// a box is a selector, {"text": selector} for just the words, or a list of these joined into one area
const measure = async (q, n) => {
  if (Array.isArray(q)) { const r = []; for (const x of q) r.push(await measure(x, n)); const l = Math.min(...r.map(b => b.x)), t = Math.min(...r.map(b => b.y)); return { x: l, y: t, width: Math.max(...r.map(b => b.x + b.width)) - l, height: Math.max(...r.map(b => b.y + b.height)) - t } }
  const e = page.locator(q.text || q).first(); let r = await e.count() ? await e.boundingBox() : null;
  if (r && q.text) r = await e.evaluate(el => { const g = document.createRange(); g.selectNodeContents(el); const b = g.getBoundingClientRect(); return { x: b.x - 6, y: b.y - 4, width: b.width + 12, height: b.height + 8 } });
  if (!r) throw Error(`box "${n}": nothing visible matches ${q.text || q}`); return r;
};
await open();
for (const s of c.shots) {
  try {
    if (s.fresh || s.url) { await page.context().close(); await open(s.url) }
    for (const x of s.do || []) await step(x);
    await page.evaluate(() => document.fonts?.ready); await page.waitForTimeout(s.settle ?? 350);
    await sample(page, tally).catch(() => {});
    const hide = [...(c.hide || []), ...(s.hide || [])], style = await page.addStyleTag({ content: `*{caret-color:transparent!important}${hide.length ? hide.join(',') + '{visibility:hidden!important}' : ''}` });
    const got = {};
    for (const [n, q] of Object.entries(s.boxes || {})) {
      const r = await measure(q, n);
      const l = Math.max(0, r.x), t = Math.max(0, r.y), w = Math.min(width, r.x + r.width) - l, h = Math.min(height, r.y + r.height) - t;
      if (w < 4 || h < 4) throw Error(`box "${n}" is outside the picture. Scroll to it first`);
      got[n] = [l / width, t / height, w / width, h / height].map(v => +(v * 100).toFixed(2));
    }
    if (!only || only.includes(s.name)) { await page.screenshot({ path: path.join(dir, 'img', s.name + '.jpg'), type: 'jpeg', quality: c.quality || 85 }); boxes[s.name] = got; console.log('✓', s.name, Object.keys(got).join(', ')) }
    await style.evaluate(e => e.remove());
  } catch (e) { failed.push(s.name); console.log('✗', s.name, '-', e.message.split('\n')[0]); await page.screenshot({ path: path.join(dir, 'capture-problem.png') }); console.log('  See capture-problem.png for what the page showed. Later shots depend on this one, so stopping.'); break }
}
fs.writeFileSync(path.join(dir, 'boxes.json'), '{\n' + Object.entries(boxes).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
if (!failed.length) { const k = save(dir, tally, seen), t = themeFrom(k); console.log(`Look taken from the app: ${k.font.split(',')[0]}${k.headingFont !== k.font ? ' with ' + k.headingFont.split(',')[0] + ' headings' : ''} (${k.faces.length ? k.faces.length + ' font files' : 'no font files, so it needs the font installed'}), colours ${t.accent ? [t.accent, t.dark, t.line].join(' ') : 'not found, so the default is used'}`) }
// one sheet with every picture and its boxes drawn on, to look over in one go
const sheet = await b.newPage({ viewport: { width: 1860, height: 600 } }), shown = c.shots.filter(s => fs.existsSync(path.join(dir, 'img', s.name + '.jpg')) && boxes[s.name]);
await sheet.setContent(`<style>body{margin:0;background:#666;display:grid;gap:12px;padding:12px;grid-template-columns:repeat(3,1fr);font:600 15px system-ui;color:#fff}div{position:relative}img{width:100%;display:block}i{position:absolute;outline:3px solid #d6267f;font:600 12px system-ui}i b{position:absolute;left:0;bottom:100%;background:#d6267f;padding:1px 5px;white-space:nowrap}</style>${shown.map(s => `<section>${s.name}<div><img src="data:image/jpeg;base64,${fs.readFileSync(path.join(dir, 'img', s.name + '.jpg')).toString('base64')}">${Object.entries(boxes[s.name]).map(([n, r]) => `<i style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"><b>${n}</b></i>`).join('')}</div></section>`).join('')}`);
await sheet.waitForTimeout(400); await sheet.screenshot({ path: path.join(dir, 'capture-sheet.jpg'), type: 'jpeg', quality: 80, fullPage: true }); console.log('Look them over in capture-sheet.jpg');
await b.close(); process.exit(failed.length ? 1 : 0);
