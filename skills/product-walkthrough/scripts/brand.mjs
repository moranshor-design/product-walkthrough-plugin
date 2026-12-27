// Reads the product's own fonts and colours while the pictures are taken, and turns them into the walkthrough's look.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';

// ---- colour maths
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = h => { const c = rgb(h).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
export const hsl = h => { const [r, g, b] = rgb(h), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2; return d ? [60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4), d / (1 - Math.abs(2 * l - 1)), l] : [220, 0, l] };
const hex = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(255 * v).toString(16).padStart(2, '0') }; return '#' + f(0) + f(8) + f(4) };
const apart = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) };

// ---- watching the app
export function watchFonts(page, seen) {
  page.on('response', async r => { try { const t = r.request().resourceType(); if (t === 'font') seen.files.set(r.url(), await r.body()); else if (t === 'stylesheet') seen.css.set(r.url(), await r.text()) } catch {} });
}
/** Counts what is on screen: which fonts carry the text, and which colours buttons, links, words and icons use. */
export async function sample(page, tally) {
  const got = await page.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
    const col = c => { if (!c || c === 'none' || c === 'transparent') return; cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; if (d[3] < 250) return; return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('') };
    const out = { font: {}, head: {}, action: {}, text: {}, art: {} }, add = (k, n, v) => { if (n) out[k][n] = (out[k][n] || 0) + v };
    for (const e of document.querySelectorAll('body, body *')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .5) continue;
      const words = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('').length;
      if (words) { add('font', s.fontFamily, words); if (/^H[1-3]$/.test(e.tagName)) add('head', s.fontFamily, words); add('text', col(s.color), words) }
      if (e.matches('button,a,[role=button],[role=tab],input[type=submit]')) { add('action', col(s.backgroundColor), 6 + Math.sqrt(Math.min(r.width * r.height, 12000)) / 8); if (words) add('action', col(s.color), 2) }
      else if (r.width * r.height < 90000) add('art', col(s.backgroundColor), 1);
      if (e.closest('svg')) { add('art', col(s.fill), 2); add('art', col(s.stopColor), e.tagName === 'stop' ? 3 : 0) }
    }
    const sheets = [], read = (s, base) => { try { const f = []; for (const r of s.cssRules) { if (r.type === 5) f.push(r.cssText); else if (r.type === 3) r.styleSheet ? read(r.styleSheet, r.styleSheet.href || base) : sheets.push({ base: new URL(r.href, base).href }) } if (f.length) sheets.push({ base, css: f.join('\n') }) } catch { sheets.push({ base: s.href || base }) } };
    for (const s of document.styleSheets) read(s, s.href || document.baseURI);
    return { ...out, sheets };
  });
  for (const k of ['font', 'head', 'action', 'text', 'art']) for (const [n, v] of Object.entries(got[k])) { tally[k] ||= {}; tally[k][n] = (tally[k][n] || 0) + v } tally.sheets = [...(tally.sheets || []), ...got.sheets];
}
const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]), first = f => (f || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
/** Saves brand.json, plus the font files the app itself loaded, in fonts/. */
export function save(dir, tally, seen) {
  const body = top(tally.font)[0] || 'system-ui', head = top(tally.head)[0] || body, wanted = new Set([first(body), first(head)]), faces = [], had = new Set(), out = path.join(dir, 'fonts'); fs.rmSync(out, { recursive: true, force: true });
  for (const s of tally.sheets || []) for (const [, block] of (s.css || seen.css.get(s.base) || '').matchAll(/@font-face\s*\{([^}]+)\}/g)) {
    const get = n => block.match(new RegExp('(?:^|[;\\s])' + n + '\\s*:\\s*([^;]+)'))?.[1].trim(), family = first(get('font-family')); if (!wanted.has(family)) continue;
    for (const [, , u] of (get('src') || block).matchAll(/url\((["']?)([^"')]+)\1\)/g)) {
      let data, ext = 'woff2'; if (u.startsWith('data:')) { data = Buffer.from(u.slice(u.indexOf(',') + 1), /;base64,/.test(u) ? 'base64' : 'utf8'); if (/woff[;,]/.test(u)) ext = 'woff' }
      else { let url; try { url = new URL(u, s.base).href } catch { continue } data = seen.files.get(url); if (!data && url.startsWith('file:') && fs.existsSync(fileURLToPath(url))) data = fs.readFileSync(fileURLToPath(url)); ext = url.split(/[?#]/)[0].match(/\.(woff2?|ttf|otf)$/)?.[1] || 'woff2' }
      if (!data?.length) continue; const face = { family, weight: get('font-weight') || '400', style: get('font-style') || 'normal', range: get('unicode-range') }, id = JSON.stringify(face); if (had.has(id)) break; had.add(id);
      // one variable font file is often declared once for each weight: keep a single copy that covers the range
      const same = faces.find(f => f.family === family && f.style === face.style && f.range === face.range && fs.readFileSync(path.join(dir, f.file)).equals(data)); if (same) { const all = (same.weight + ' ' + face.weight).split(/\s+/).map(v => ({ normal: 400, bold: 700 })[v] || +v); same.weight = Math.min(...all) + ' ' + Math.max(...all); break }
      fs.mkdirSync(out, { recursive: true }); face.file = `fonts/${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${faces.length + 1}.${ext}`; fs.writeFileSync(path.join(dir, face.file), data); faces.push(face); break;
    }
  }
  const brand = { font: body, headingFont: head, faces, action: top(tally.action).slice(0, 8), text: top(tally.text).slice(0, 8), art: top(tally.art).slice(0, 12) };
  fs.writeFileSync(path.join(dir, 'brand.json'), JSON.stringify(brand, null, 1)); return brand;
}

/** The look: the app's main button colour leads, its darkest coloured text (or that same hue) makes the page, and a second brand colour marks progress. Every pair is adjusted until it is readable. */
export function themeFrom(b) {
  const vivid = c => { const [, s, l] = hsl(c); return s > .3 && l > .15 && l < .85 }, pool = [...b.action, ...b.art].filter(vivid), lead = pool[0]; if (!lead) return {};
  const [h, s, l] = hsl(lead), ink = b.text.find(c => { const [, sat, li] = hsl(c); return sat > .2 && li > .04 && li < .32 }), [dh, ds] = ink ? hsl(ink) : [h, s];
  const dark = hex(dh, Math.max(.25, Math.min(.62, ds)), .115); let accent = lead, x = l; while (ratio(accent, '#ffffff') < 4.6 && x > .1) accent = hex(h, s, x -= .01);
  const light = (hh, ss) => { let li = .68, c = hex(hh, Math.max(.6, ss), li); while (ratio(c, dark) < 6 && li < .95) c = hex(hh, Math.max(.6, ss), li += .01); return c };
  const other = pool.find(c => apart(hsl(c)[0], h) > 40); return { accent, glow: light(h, s), dark, line: other ? light(...hsl(other)) : light((h + 30) % 360, s) };
}
