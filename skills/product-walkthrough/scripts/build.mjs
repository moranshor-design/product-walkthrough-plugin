#!/usr/bin/env node
// Builds the walkthrough: node build.mjs <folder>
//   dist/index.html          one self-contained page, for upload, email or a double-click
//   dist/site/               the same page with separate img/ and audio/ files, for hosts that take a folder
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { load, lines, readJson, die } from './lib.mjs'; import { ratio, hsl, themeFrom } from './brand.mjs';
const dir = path.resolve(process.argv[2] || '.'), assets = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets'), { w, warn, stages, boxes } = load(dir);
const ICONS = {
  home: '<path d="M4 11l8-7 8 7M6.500 9.500V20h11V9.500"/>', play: '<path d="M8 5l11 7-11 7z"/>', book: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>',
  back: '<path d="M18 6l-8 6 8 6zM6 6v12"/>', next: '<path d="M6 6l8 6-8 6zM18 6v12"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  voice: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="w" d="M15.500 9a4.200 4.200 0 010 6M18 6.500a7.800 7.800 0 010 11"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.500v.1"/>', warn: '<path d="M12 4L2.500 20h19zM12 10v4.500M12 17.300v.1"/>',
  clipboard: '<path d="M9 4h6v3H9zM9 5.500H6V20h12V5.500h-3"/><path d="M9 13.500l2.200 2.200L15.500 11"/>', review: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M7.800 10.600l2 2 3.600-3.800"/>',
  search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>', people: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.600 3-5.300 6.500-5.300s5.900 1.700 6.500 5.300M15.500 5.300a3.500 3.500 0 010 6.400M18 14.700c2 .7 3.200 2.300 3.500 4.800"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', pencil: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  empty: '<circle cx="12" cy="12" r="8" stroke-dasharray="3.2 3.1"/>', screen: '<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M9 20.500h6M9 11l2 2 4-4"/>', send: '<path d="M20.500 3.500L10 14M20.500 3.500L14 20.500l-4-6.500-6.500-4z"/>', inbox: '<path d="M4 13l2.500-8h11L20 13v6H4zM4 13h5l1.500 2.500h3L15 13h5"/>', chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', star: '<path d="M12 4l2.500 5.200 5.500.7-4 3.900 1 5.700-5-2.800-5 2.800 1-5.700-4-3.900 5.500-.7z"/>',
};
const svg = (n, s = 22) => { if (!ICONS[n]) die(`Unknown icon "${n}". Use one of: ${Object.keys(ICONS).join(', ')}`); return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>` };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// inline marks in guide text: **control name**, `key`, [words](https://…)
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`([.,;:]?)/g, '<span class="nw"><kbd>$1</kbd>$2</span>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

// ---- theme
// the product's own look, unless walkthrough.json says otherwise
const brand = readJson(path.join(dir, 'brand.json'), null), { font: ownFont, headingFont: ownHead, ...ownColours } = w.theme || {};
// a hand-picked accent brings its own lighter partner with it
const seed = ownColours.accent ? { text: [], art: [], ...brand, action: [ownColours.accent, ...(brand?.action || [])] } : brand;
const T = { accent: '#d6267f', glow: '#ff5fae', dark: '#0c1830', line: '#8fc0ff', ...(seed && themeFrom(seed)), ...ownColours };
for (const [k, v] of Object.entries(T)) if (!/^#[0-9a-f]{6}$/i.test(v)) die(`theme.${k} must be a colour like #1a2b3c`);
if (ratio(T.accent, '#ffffff') < 4.5) die(`theme.accent ${T.accent} is too light for white text (${ratio(T.accent, '#ffffff').toFixed(1)}:1). Darken it to reach 4.5:1`);
if (ratio(T.dark, '#ffffff') < 13) die(`theme.dark ${T.dark} is too light. It is the page background, so pick a near-black version of the brand colour`);
if (ratio(T.glow, T.dark) < 4.5) die(`theme.glow ${T.glow} is hard to read on ${T.dark}. Pick a lighter version of the accent`);

// every panel, rule and quiet text shares the hue of theme.dark: [saturation, lightness], with saturation scaled to how colourful it is
const [hue, sat] = hsl(T.dark);
const tints = Object.entries({ up: [54, 19], up2: [51, 25], up3: [48, 32], rail: [40, 34], edge: [36, 45], dk: [57, 18], mute: [39, 75], unlit: [35, 67], 'soft-ink': [57, 88], press: [90, 94], here: [70, 93], 'sub-ink': [27, 38], tint: [70, 97], rule: [48, 91] }).map(([k, [s, l]]) => `--${k}:hsl(${hue.toFixed(0)} ${Math.min(90, s * Math.min(1.2, sat / .6)).toFixed(0)}% ${l}%)`).join(';');

const font = f => /^[\w\s"',.-]+$/.test(f) ? f : die(`theme font "${f}" has characters a font name can't have`), outfit = 'Outfit, system-ui, sans-serif', bodyFont = font(ownFont || brand?.font || outfit), headFont = font(ownHead || ownFont || brand?.headingFont || bodyFont);
const faces = (brand?.faces || []).filter(f => (bodyFont + headFont).includes(f.family) && fs.existsSync(path.join(dir, f.file))), needsOutfit = /Outfit/.test(bodyFont + headFont) && !faces.some(f => f.family === 'Outfit');
const faceCss = src => faces.map(f => `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:${f.style};font-display:swap;src:url(${src(f.file)})${f.range ? `;unicode-range:${f.range}` : ''}}`).join('\n');

// ---- the written guide
const use = new Set(), pic = (n, alt, extra = '') => { const f = path.join(dir, 'img', n + '.jpg'); if (!fs.existsSync(f)) die(`Guide picture img/${n}.jpg does not exist`); if (!alt) die(`Guide picture "${n}" needs "alt" text`); use.add(n); const [W, H] = size(f); return `<img data-src="img/${n}.jpg" width="${W}" height="${H}" alt="${esc(alt)}"${extra}>` };
function size(f) { const b = fs.readFileSync(f); for (let i = 2; i < b.length;) { if (b[i] !== 255) { i++; continue } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2) } die(f + ' is not a JPEG') }
const note = (t, bad) => `<div class="tip${bad ? ' warn' : ''}">${svg(bad ? 'warn' : 'info', 24)}<p>${md(t)}</p></div>`, watchers = [];
const watch = (p, ch) => { const x = w.paths.find(q => q.id === p); if (!x) die(`Guide: "watch" points to an unknown path "${p}"`); if (ch && !x.scenes.some(s => s.chapter === ch)) die(`Guide: path "${p}" has no chapter "${ch}"`); return esc(p + '|' + (ch || '')) };
const area = (n, b) => { if (typeof b !== 'string') return b; const r = boxes[n]?.[b]; if (!r) die(`Guide: box "${b}" is not in boxes.json for "${n}"`); return r };
const shot = v => { if (!v.crop) return pic(v.name, v.alt); const [x, y, cw, ch] = area(v.name, v.crop), [W, H] = size(path.join(dir, 'img', v.name + '.jpg')); return `<div class="crop" style="aspect-ratio:${(cw * W / (ch * H)).toFixed(3)}">${pic(v.name, v.alt, ` style="width:${(1e4 / cw).toFixed(1)}%;left:${(-100 * x / cw).toFixed(1)}%;top:${(-100 * y / ch).toFixed(1)}%"`)}</div>` };
const BLOCK = {
  lead: v => `<p class="lead">${md(v)}</p>`, text: v => `<p>${md(v)}</p>`, heading: v => `<h4>${md(v)}</h4>`, tip: v => note(v), warning: v => note(v, 1),
  steps: v => `<ol class="steps">${v.map(x => `<li>${md(x)}</li>`).join('')}</ol>`,
  terms: v => `<dl class="two">${v.map(([k, t]) => `<div><dt>${md(k)}</dt><dd>${md(t)}</dd></div>`).join('')}</dl>`,
  cards: v => `<div class="dec">${v.map(x => `<div><h5>${md(x.title)}${x.key ? ` <kbd>${esc(x.key)}</kbd>` : ''}</h5><p>${md(x.text)}</p>${x.extra ? `<p>${md(x.extra)}</p>` : ''}</div>`).join('')}</div>`,
  table: v => `<table class="rt wr"><thead><tr>${v.head.map(h => `<th scope="col">${md(h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => { if (r.length !== v.head.length) die(`Guide table row "${r[0]}" has ${r.length} cells, not ${v.head.length}`); return `<tr>${r.map((c, k) => `<td${k ? ` data-l="${esc(v.head[k])}"` : ''}>${md(c)}</td>`).join('')}</tr>` }).join('')}</tbody></table>`,
  image: v => `<figure${v.crop ? ' class="fit"' : ''}>${shot(v)}</figure>`,
  pins: v => `<figure class="pins">${pic(v.name, v.alt)}${v.at.map(p => area(v.name, p)).map(([x, y], k) => `<span class="pin" style="left:${x}%;top:${y}%" aria-hidden="true">${k + 1}</span>`).join('')}</figure>${(v.labels || []).map(([h, t], k) => `<h4><span class="pin">${k + 1}</span>${md(h)}</h4><p>${md(t)}</p>`).join('')}`,
  beside: v => `<div class="side"><div class="gsub">${blocks(v.blocks)}</div><figure>${shot(v.image)}</figure></div>`,
  watch: v => `<p><button class="watch" type="button" data-watch="${watch(v.path, v.chapter)}">${svg('play', 20)}${esc(v.label)}</button></p>`,
  map: () => { if (!w.map) die('Guide: "map" block, but the walkthrough has no map'); return '<div class="map"><svg id="gmap" class="fm" viewBox="' + (w.map.lanes.length === 1 ? '0 190 1440 520' : '0 0 1440 900') + '" role="img"></svg></div>' },
};
function blocks(list) { return list.map(b => { const [k, v] = Object.entries(b)[0]; if (!BLOCK[k]) die(`Unknown guide block "${k}". Use one of: ${Object.keys(BLOCK).join(', ')}`); return BLOCK[k](v) }).join('') }
const firstImage = w.paths[0].scenes.find(s => s.image).image, cover = w.cover || w.paths.at(-1).scenes.find(s => s.image).image || firstImage; use.add(cover);
const each = (f, cls = 'big') => w.paths.map(p => `<button${cls ? ` class="${cls}"` : ''} type="button" data-watch="${watch(p.id)}">${f(p)}</button>`).join(''); let guide = '';
if (w.guide) {
  const g = w.guide, ids = g.sections.map((s, k) => 'g-' + (k + 1)), many = w.paths.length > 1;
  guide = `<div id="guide" hidden>
<div class="gbar"><div><button class="hm" type="button" data-home>${svg('home', 20)}Main screen</button><div class="wt">${each(p => svg('play', 18) + `<span>${many ? `<span class="x">Watch: </span>${esc(p.name)}` : 'Watch'}</span>`, '')}</div></div></div>
<div class="hero"><div><img class="shot" data-src="img/${cover}.jpg" alt=""><h2 id="gh" tabindex="-1">${esc(g.title)}</h2><p>${md(g.intro)}</p>${g.link ? `<div class="row"><a class="big" href="${esc(g.link.url)}" target="_blank" rel="noopener">${esc(g.link.label)}</a></div>` : ''}</div></div>
<div class="gbody"><nav class="toc" aria-label="Guide sections">${g.sections.map((s, k) => `<a href="#${ids[k]}">${esc(s.short || s.title)}</a>`).join('')}</nav><div class="gmain">${g.sections.map((s, k) => `<section class="gs" id="${ids[k]}" aria-labelledby="h${ids[k]}"><h3 id="h${ids[k]}" tabindex="-1">${esc(s.title)}</h3>${blocks(s.blocks)}</section>`).join('')}</div></div>
<div class="gend"><div><h3>Prefer to see it in action?</h3><div class="row">${each(p => many ? 'Watch: ' + esc(p.name) : 'Watch the walkthrough')}<button class="big alt" type="button" data-home>Main screen</button></div><p class="note">${esc(w.note || '')}</p></div></div>
</div>`;
}

// ---- voice: only use recordings that still match the words
const rec = readJson(path.join(dir, 'audio/lengths.json'), {}), len = {}, stale = [];
for (const [k, t] of lines(w)) { if (rec[k]?.text === t && fs.existsSync(path.join(dir, 'audio', k + '.mp3'))) len[k] = rec[k].s; else stale.push(k) }
if (stale.length) warn.push(Object.keys(len).length ? `${stale.length} lines have no matching recording and will be silent: ${stale.join(', ')}. Run voice.mjs` : 'No voice yet. Run voice.mjs to record it');

// ---- put it together
const scene = ({ say, ...s }) => { if (s.image) use.add(s.image); if (s.ask) { const { sayYes, sayNo, ...a } = s.ask; s.ask = a } return s };
const data = { shared: w.shared.map(scene), paths: w.paths.map(p => { if (p.end.image) use.add(p.end.image); return { id: p.id, name: p.name, end: p.end, scenes: p.scenes.map(scene) } }), len, map: w.map && { ...w.map, lanes: w.map.lanes.map(l => ({ label: l.label, iconPath: ICONS[l.icon] || (svg(l.icon), ''), stages: l.stages.map(s => ({ name: s.name, hot: !!s.hot, iconPath: ICONS[s.icon] || (svg(s.icon), '') })) })) } };
const files = [...[...use].map(n => [`img/${n}.jpg`, 'image/jpeg']), ...Object.keys(len).map(k => [`audio/${k}.mp3`, 'audio/mpeg'])];
const slots = {
  LANG: 'en', TITLE: esc(w.title), DESCRIPTION: esc(w.intro || w.title), HEADING: esc(w.heading || w.title), INTRO: esc(w.intro || 'Watch, then take over when the video stops. Best with sound on.'), NOTE: esc(w.note || ''), COVER: `img/${cover}.jpg`,
  THEME: `:root{--accent:${T.accent};--glow:${T.glow};--dark:${T.dark};--line-color:${T.line};${tints};--font:${bodyFont.replace(/"/g, "'")};--head:${headFont.replace(/"/g, "'")}}`, GUIDE: guide,
  FONT_LINK: needsOutfit ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap">' : '',
  ROLES: w.paths.map(p => `<button class="role" type="button" data-role="${p.id}"><i>${svg(p.icon || 'play')}</i><span><b>${esc(p.label)}</b><small>${esc(p.line)}</small></span></button>`).join(''),
  GUIDE_LINK: guide && `<button class="textlink" type="button" data-guide>${svg('book', 20)}Read the guide</button>`, GUIDE_END: guide && '<button class="big alt" type="button" data-guide>Read the guide</button>',
};
const tpl = fs.readFileSync(path.join(assets, 'player.html'), 'utf8'), js = fs.readFileSync(path.join(assets, 'player.js'), 'utf8'), safe = x => JSON.stringify(x).replace(/</g, '\\u003c');
const page = (list, fontSrc) => tpl.replace(/\{\{ICON:(\w+)\}\}/g, (_, n) => svg(n, n === 'home' ? 20 : 22)).replace(/\{\{(\w+)\}\}/g, (_, n) => n === 'FONTS' ? faceCss(fontSrc) : n === 'SCRIPT' ? `const DATA=${safe(data)};\nconst FILES=${safe(list)};\n${js}` : slots[n] ?? die('Unknown slot ' + n));
const dist = path.join(dir, 'dist'), site = path.join(dist, 'site'); fs.rmSync(site, { recursive: true, force: true }); fs.mkdirSync(path.join(site, 'img'), { recursive: true }); fs.mkdirSync(path.join(site, 'audio'));
for (const [f] of files) fs.copyFileSync(path.join(dir, f), path.join(site, f));
fs.writeFileSync(path.join(site, 'index.html'), page(Object.fromEntries(files.map(([f]) => [f, f])), f => f));
if (faces.length) fs.mkdirSync(path.join(site, 'fonts')); for (const f of faces) fs.copyFileSync(path.join(dir, f.file), path.join(site, f.file));
fs.writeFileSync(path.join(dist, 'index.html'), page(Object.fromEntries(files.map(([f, m]) => [f, `data:${m};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64')])), f => `data:font/${f.split('.').pop()};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64')));
const mb = fs.statSync(path.join(dist, 'index.html')).size / 1e6; if (mb > 9.5) warn.push(`The single page is ${mb.toFixed(1)} MB. Some uploads stop at 10 MB. Lower "quality" or "scale" in capture.json and capture again`);
const secs = [...w.shared, ...w.paths.flatMap(p => p.scenes)].length; console.log(`Built ${secs} scenes${guide ? ` and a guide with ${w.guide.sections.length} sections` : ''}: dist/index.html (${mb.toFixed(1)} MB) and dist/site/ (${files.length + faces.length + 1} files)`); if (warn.length) console.log('Worth a look:\n- ' + warn.join('\n- '));
