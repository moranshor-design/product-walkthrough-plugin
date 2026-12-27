// The walkthrough player. build.mjs puts DATA (scenes, map, voice lengths) and FILES (pictures, audio) in front of this.
{
const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
all('[data-src]').forEach(e => e.src = FILES[e.dataset.src]);

const paths = Object.fromEntries(DATA.paths.map(p => [p.id, { ...p, scenes: [...DATA.shared, ...p.scenes] }]));
let role = '', i = 0, t = 0, playing = false, waiting = false, last = 0, done = {}, rate = 1;
const S = () => paths[role].scenes;
const key = () => i < DATA.shared.length ? 'shared-' + (i + 1) : role + '-' + (i - DATA.shared.length + 1);

// ---- voice: one MP3 a scene. With no file, or with the voice off, a scene lasts as long as it takes to read
let voice = true, cue = '', ready = false, failed = false, since = 0, readMs = 0;
try { voice = localStorage.getItem('walkthrough-voice') !== 'off' } catch {}
const au = new Audio(); au.preload = 'auto'; au.onplaying = () => ready = true; au.onerror = () => failed = true;
const reading = s => Math.max(4200, s.split(' ').length * 360 + 1800);
const spoken = () => voice && DATA.len[cue] && !failed;
const sceneMs = () => spoken() ? DATA.len[cue] * 1000 + 900 : readMs;
function speak(k, text) {
  cue = k; readMs = reading(text); ready = failed = false; since = performance.now(); au.pause();
  if (!voice || !DATA.len[k]) return;
  au.src = FILES['audio/' + k + '.mp3']; au.defaultPlaybackRate = au.playbackRate = rate;
  au.play().catch(e => { if (e.name !== 'AbortError') failed = true });
}
function setPlay(on) {
  playing = on; last = 0;
  if (!on) au.pause();
  else if (role && voice && !$('player').hidden && au.paused) {
    if (cue.replace(/-(yes|no)$/, '') !== key()) speak(key(), S()[i].text);
    else if (!au.ended && !failed && au.src) au.play().catch(() => { failed = true });
  }
  $('play').classList.toggle('on', on); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
}

// ---- captions light up word by word with the voice
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function words(text) {
  let n = 0; const total = text.length + 12 * (text.match(/[.,?]/g) || []).length;
  return text.split(' ').map(w => { const at = n / total; n += w.length + 1 + (/[.,?]$/.test(w) ? 12 : 0); return `<span data-at="${at.toFixed(3)}">${esc(w)}</span>` }).join(' ');
}
const light = f => { for (const e of $('cap').children) e.classList.toggle('s', +e.dataset.at <= f) };

// ---- the map: one or two lanes of stages on one track. A dot travels along it and lights what it passes
const map = DATA.map, stages = map ? map.lanes.flatMap(l => l.stages) : [];
function mapPlan() {
  const two = map.lanes.length === 2, a = map.lanes[0].stages.length, b = two ? map.lanes[1].stages.length : 0;
  const xs = n => Array.from({ length: n }, (_, k) => 245 + k * 890 / (n - 1));
  return { two, a, y: two ? [215, 665] : [425], x: [...xs(a), ...(two ? xs(b) : [])] };
}
const icon = (p, x, y, k) => `<g class="i" transform="translate(${x - 12 * k} ${y - 12 * k}) scale(${k})" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</g>`;
function buildMap(svg) {
  const { two, a, x, y } = mapPlan(), end = x[x.length - 1];
  const track = two ? `M245 215H1290a60 60 0 0 1 60 60V390a60 60 0 0 1-60 60H150a60 60 0 0 0-60 60V605a60 60 0 0 0 60 60H${end}` : `M245 425H${end}`;
  const many = map.lanes.some(l => l.stages.length > 3); svg.classList.toggle('many', many);
  svg.setAttribute('aria-label', map.lanes.map(l => l.label + ': ' + l.stages.map(s => s.name + (s.hot && map.hotLabel ? ` (${map.hotLabel})` : '')).join(', ') + '.').join(' '));
  const top = two ? [36, 486] : [230], tagW = Math.min(many ? 270 : 348, 60 + (map.hotLabel || '').length * (many ? 13 : 15.5));
  svg.innerHTML = `<defs><linearGradient id="fg-${svg.id}" gradientUnits="userSpaceOnUse" x1="${two ? 0 : 245}" y1="${two ? 215 : 0}" x2="${two ? 0 : end}" y2="${two ? 665 : 0}"><stop style="stop-color:var(--blue)"/><stop offset="1" style="stop-color:var(--glow)"/></linearGradient></defs>`
    + top.map(v => `<g class="lane"><rect class="band" x="36" y="${v}" width="1368" height="${two ? 378 : 440}" rx="36"/></g>`).join('')
    + `<path class="tr" d="${track}"/><path class="go" stroke="url(#fg-${svg.id})" d="${track}"/><circle class="dot" r="19"/>`
    + (two && map.joinLabel ? `<g class="ho"><rect x="600" y="421" width="240" height="58" rx="29"/><text x="720" y="461">${esc(map.joinLabel)}</text></g>` : '')
    + map.lanes.map((l, k) => `<g class="lane" color="#fff"><rect class="chip" x="130" y="${top[k] + 28}" width="56" height="56" rx="14"/>${icon(l.iconPath, 158, top[k] + 56, 1.5)}<text class="who" x="204" y="${top[k] + 69}">${esc(l.label)}</text></g>`).join('')
    + stages.map((s, k) => {
      const cx = x[k], cy = y[k < a ? 0 : 1];
      return `<g class="st${s.hot ? ' ed' : ''}">${s.hot ? `<circle class="halo" cx="${cx}" cy="${cy}" r="62"/>` : ''}<circle cx="${cx}" cy="${cy}" r="62"/>${icon(s.iconPath, cx, cy, 2.5)}<text x="${cx}" y="${cy + 118}">${esc(s.name)}</text>`
        + (s.hot && map.hotLabel ? `<rect class="tag" x="${cx - tagW / 2}" y="${cy + 137}" width="${tagW}" height="48" rx="24"/><text class="tt" x="${cx}" y="${cy + 171}">${esc(map.hotLabel)}</text>` : '') + '</g>';
    }).join('');
  fitTags(svg);
}
// a tag is as wide as its words, in whatever font the product uses
const fitTags = svg => svg.querySelectorAll('.tag').forEach(r => { const words = r.nextElementSibling, n = words.getComputedTextLength(); if (n) { r.setAttribute('width', n + 56); r.setAttribute('x', words.getAttribute('x') - n / 2 - 28) } });
document.fonts?.ready.then(() => all('.fm').forEach(fitTags));
function mapAt(svg, range, e) {
  if (!svg.firstChild) buildMap(svg);
  const { a, x } = mapPlan(), go = svg.querySelector('.go'), total = go.getTotalLength(), [from, to] = range;
  const at = x.map((v, k) => k < a ? v - x[0] : total - (x[x.length - 1] - v)), start = at[from], d = start + (at[to] - start) * e, p = go.getPointAtLength(d);
  go.style.strokeDasharray = `0 ${start} ${d - start} ${total + 9}`;
  const dot = svg.querySelector('.dot'); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
  svg.querySelectorAll('.st').forEach((g, k) => { g.classList.toggle('in', at[k] >= start - 1 && at[k] <= d + 40); g.classList.toggle('off', k < from || k > to) });
  svg.querySelectorAll('.lane').forEach((g, k) => { const second = k % map.lanes.length === 1; g.classList.toggle('off', second ? to < a : from >= a) });
  const join = svg.querySelector('.ho'); if (join) join.style.opacity = from < a && to >= a ? 1 : .32;
}

// ---- drawing a scene
const place = (e, b) => { e.style.left = b[0] + '%'; e.style.top = b[1] + '%'; e.style.width = b[2] + '%'; e.style.height = b[3] + '%' };
let front = 'im';
function picture(name) {
  const f = $(front); if (f.dataset.name === name) return;
  const back = front === 'im' ? 'im2' : 'im', b = $(back);
  b.dataset.name = name; b.src = FILES['img/' + name + '.jpg']; b.classList.add('in'); f.classList.remove('in'); $('cam').insertBefore(b, $('ring')); front = back;
  clearTimeout(picture.t); f.style.opacity = 1; picture.t = setTimeout(() => f.style.opacity = '', 360);
}
function view() {
  const s = S()[i], box = s.select?.box; chrome(true);
  $('start').hidden = $('end').hidden = true; $('player').hidden = false; $('stage').classList.remove('tall');
  $('flow').toggleAttribute('hidden', !s.map); $('cam').hidden = !!s.map;
  if (s.map) mapAt($('flow'), s.map, calm.matches ? 1 : 0);
  else {
    const [x, y, z] = s.focus, clamp = v => Math.max(100 - 100 * z, Math.min(0, v));
    picture(s.image); $('cam').style.transform = `translate(${clamp(50 - x * z)}%,${clamp(50 - y * z)}%) scale(${z})`; $('stage').style.setProperty('--z', z);
    $('ring').hidden = !s.ring; if (s.ring) place($('ring'), s.ring);
  }
  waiting = !done[role + i] && !!(s.select || s.ask);
  $('cur').toggleAttribute('hidden', !box); $('spot').hidden = !box; $('spot').className = ''; $('cur').classList.remove('press');
  if (box) {
    place($('spot'), box); $('spot').setAttribute('aria-label', s.select.name);
    const c = $('cur').style; c.left = '50%'; c.top = '60%';
    requestAnimationFrame(() => { if (waiting) { c.left = Math.max(5, box[0] - 5) + '%'; c.top = box[1] + box[3] + 4 + '%' } else { c.left = box[0] + box[2] / 2 + '%'; c.top = box[1] + box[3] / 2 + '%' } });
  }
  $('cap').innerHTML = words(s.text); const aloud = voice && DATA.len[key()]; light(aloud ? 0 : 1); $('live').textContent = aloud ? '' : s.text;
  $('turn').hidden = !waiting || !!s.ask; $('fb').textContent = ''; $('fb').className = '';
  $('opts').innerHTML = s.ask ? s.ask.options.map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('') : '';
  if ($('nav').dataset.r !== role) {
    $('nav').dataset.r = role;
    $('nav').innerHTML = S().map((x, k) => x.chapter ? `<button type="button" data-i="${k}">${esc(x.chapter)}</button>` : '').join('');
    $('bar').innerHTML = S().map((x, k) => { const act = x.select || x.ask; return `<button type="button" data-i="${k}" class="${x.chapter ? 'ch ' : ''}${act ? 'do' : ''}" aria-label="Scene ${k + 1} of ${S().length}${act ? ', your turn' : ''}"><i><b></b></i></button>` }).join('');
  }
  let ch = i; while (ch > 0 && !S()[ch].chapter) ch--;
  for (const b of $('nav').children) { const on = +b.dataset.i === ch; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on) $('nav').scrollTo({ left: b.offsetLeft - $('nav').offsetLeft - 60, behavior: calm.matches ? 'auto' : 'smooth' }) }
  [...$('bar').children].forEach((b, k) => { b.querySelector('b').style.width = (k < i ? 100 : 0) + '%'; k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current') });
  $('pos').innerHTML = `<span class="n">Scene </span>${i + 1} of ${S().length}` + (DATA.paths.length > 1 ? `<span class="r"> · ${esc(paths[role].name)}</span>` : '');
  $('prev').disabled = i === 0;
}

// ---- moving between scenes and screens
const chrome = on => { $('home').hidden = !on; $('ttl').className = on ? 'sr' : ''; if ($('guide')) $('guide').hidden = true; document.querySelector('main').hidden = false; document.body.classList.remove('read') };
function go(n, still) { if (n >= S().length) return finish(); i = Math.max(0, n); t = 0; view(); au.pause(); cue = ''; if (!still) { speak(key(), S()[i].text); setPlay(true) } }
function begin(r, n) { role = r; done = {}; go(n || 0) }
function clear() { $('nav').innerHTML = ''; $('nav').dataset.r = ''; $('player').hidden = true; $('cam').hidden = false; $('flow').toggleAttribute('hidden', true); $('stage').classList.add('tall') }
function finish() {
  setPlay(false); clear(); const p = paths[role], k = DATA.paths.findIndex(x => x.id === role), other = DATA.paths[(k + 1) % DATA.paths.length];
  $('end').hidden = false; $('endh').textContent = p.end.title; $('endp').textContent = p.end.text; $('endshot').src = FILES['img/' + (p.end.image || [...p.scenes].reverse().find(s => s.image).image) + '.jpg'];
  $('other').hidden = DATA.paths.length < 2; $('other').textContent = p.end.next || 'Watch: ' + other.name; $('other').onclick = () => { begin(other.id, DATA.shared.length); $('play').focus() };
  $('endh').focus();
}
function stop() { setPlay(false); cue = ''; role = ''; clear(); $('end').hidden = true; $('start').hidden = false }
function home() { const from = role || DATA.paths[0].id; stop(); chrome(false); scrollTo(0, 0); document.querySelector(`[data-role="${from}"]`).focus({ preventScroll: true }) }
function hit() {
  const s = S()[i], box = s.select?.box; if (!box || !waiting) return;
  au.pause(); waiting = false; done[role + i] = 1; const c = $('cur').style; c.left = box[0] + box[2] / 2 + '%'; c.top = box[1] + box[3] / 2 + '%';
  $('fb').textContent = ''; $('turn').hidden = true; light(1); $('spot').className = 'hit'; setTimeout(() => $('cur').classList.add('press'), calm.matches ? 0 : 300);
  const at = i, r = role;
  setTimeout(() => { if (at !== i || r !== role) return; go(i + 1); if ($('stage').contains(document.activeElement) || document.activeElement === document.body) ($('spot').hidden ? $('play') : $('spot')).focus() }, calm.matches ? 80 : 560);
}
$('spot').onclick = e => { e.stopPropagation(); hit() };
$('show').onclick = () => { hit(); $('play').focus() };
$('stage').addEventListener('click', e => {
  if (e.target.closest('button,a') || !role || $('player').hidden) return; const s = S()[i];
  if (waiting && s.select) { $('fb').className = 'no'; $('fb').textContent = 'Not there. Look for ' + s.select.name + ', which is outlined.' } else if (!waiting) setPlay(!playing);
});
$('opts').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const a = S()[i].ask, ok = +b.dataset.k === a.right;
  $('fb').className = ok ? 'ok' : 'no'; b.className = ok ? 'yes' : 'nah'; light(1); $('fb').textContent = ok ? a.yes : a.no; speak(key() + (ok ? '-yes' : '-no'), ok ? a.yes : a.no);
  if (!ok && !playing) setPlay(true);
  if (ok && waiting) { waiting = false; done[role + i] = 1; t = 0; setPlay(true) }
};
all('[data-role]').forEach(b => b.onclick = () => { begin(b.dataset.role); $('play').focus() });
all('[data-home]').forEach(b => b.onclick = home);
all('[data-watch]').forEach(b => b.onclick = () => {
  const [r, ch] = b.dataset.watch.split('|'); const n = ch ? paths[r].scenes.findIndex(s => s.chapter === ch) : 0; begin(r, Math.max(0, n)); scrollTo(0, 0); $('play').focus();
});
$('again').onclick = () => { begin(role); $('play').focus() };
$('play').onclick = () => setPlay(!playing); $('prev').onclick = () => go(i - 1); $('next').onclick = () => { done[role + i] = 1; go(i + 1) };
$('speed').onclick = () => { rate = rate === 1 ? 1.5 : rate === 1.5 ? .7 : 1; au.defaultPlaybackRate = au.playbackRate = rate; $('speed').textContent = rate + '×'; $('speed').setAttribute('aria-label', 'Speed ' + rate + ' times') };
const showVoice = () => { $('voice').setAttribute('aria-pressed', voice); $('voice').title = voice ? 'Voice is on' : 'Voice is off' }; showVoice();
if (!Object.keys(DATA.len).length) $('voice').hidden = true;
$('voice').onclick = () => { voice = !voice; try { localStorage.setItem('walkthrough-voice', voice ? 'on' : 'off') } catch {} showVoice(); if (voice) { t = 0; speak(key(), S()[i].text); if (!playing) au.pause() } else { au.pause(); cue = key(); readMs = reading(S()[i].text); light(1) } };
if (!document.fullscreenEnabled) $('fs').hidden = true;
$('fs').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { $('fs').hidden = true }) };
for (const n of ['nav', 'bar']) $(n).onclick = e => { const b = e.target.closest('button'); if (b) { const k = +b.dataset.i; go(k); $(n).querySelector(`[data-i="${k}"]`)?.focus() } };
addEventListener('keydown', e => {
  if (!role || $('player').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); $('next').click() } else if (e.key === 'ArrowLeft') { e.preventDefault(); $('prev').click() } else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); $('play').click() }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) setPlay(false) });

// ---- the written guide
if ($('guide')) {
  const links = all('.toc a');
  const spy = () => {
    if ($('guide').hidden) return; let k = 0; links.forEach((a, n) => { if ($(a.hash.slice(1)).getBoundingClientRect().top < innerHeight * .35) k = n });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = links.length - 1;
    links.forEach((a, n) => { if (n !== k) a.removeAttribute('aria-current'); else if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'true'); a.parentNode.scrollTo({ left: a.offsetLeft - 40 }) } });
  };
  addEventListener('scroll', spy, { passive: true });
  links.forEach(a => a.onclick = e => { e.preventDefault(); const s = $(a.hash.slice(1)); s.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); s.querySelector('h3').focus({ preventScroll: true }) });
  all('[data-guide]').forEach(b => b.onclick = () => {
    stop(); document.querySelector('main').hidden = true; $('guide').hidden = false; document.body.classList.add('read');
    if ($('gmap') && !$('gmap').firstChild) mapAt($('gmap'), [0, stages.length - 1], 1);
    scrollTo(0, 0); $('gh').focus({ preventScroll: true }); spy();
  });
}

// ---- the clock
function tick(n) {
  if (role && !$('player').hidden) {
    const s = S()[i];
    if (voice && cue === key() && DATA.len[cue]) light(failed || au.ended ? 1 : au.currentTime / DATA.len[cue] * 1.04);
    if (s.map && playing) { const d = Math.min(1, t / (sceneMs() * .72)); mapAt($('flow'), s.map, calm.matches ? 1 : d * d * (3 - 2 * d)) }
    if (playing && !waiting) {
      const held = spoken() && !ready && n - since < 3000; if (last && !held) t += (n - last) * rate; last = n;
      $('bar').children[i].querySelector('b').style.width = Math.min(100, 100 * t / sceneMs()) + '%';
      if (t >= sceneMs() && (au.paused || au.ended || t >= sceneMs() + 4000)) go(i + 1);
    } else last = 0;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
for (const p of DATA.paths) for (const s of p.scenes) if (s.image) new Image().src = FILES['img/' + s.image + '.jpg'];

// keeps the viewer's place when a claude.ai artifact reloads
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ role, i: $('player').hidden ? -1 : i }));
const boot = d => { if (d && paths[d.role] && d.i >= 0) { role = d.role; go(Math.min(d.i, S().length - 1), true); setPlay(false) } };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
