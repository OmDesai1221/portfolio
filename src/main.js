import './style.css';
import { PROJECTS } from './content.js';
import { demos } from './demos.js';
import { createWorld } from './world.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stages = ['storm', 'bottle', 'pages', 'table', 'prism', 'phone', 'word'];
let world = null, paused = calm;

/* 1. The headline: letters arrive scattered, settle, and get out of the cursor's way. */
const h1 = $('h1'), letters = [];
h1.innerHTML = h1.textContent.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="l">${c}</span>`).join('')}</span>`).join(' ');
$$('.l', h1).forEach((n) => letters.push({ n, x: calm ? 0 : (Math.random() - 0.5) * 900, y: calm ? 0 : (Math.random() - 0.5) * 700, r: calm ? 0 : (Math.random() - 0.5) * 300, vx: 0, vy: 0, vr: 0, cx: 0, cy: 0 }));
const mouse = { x: -999, y: -999 };
function measure() { letters.forEach((l) => { l.n.style.transform = 'none'; }); letters.forEach((l) => { const b = l.n.getBoundingClientRect(); l.cx = b.left + b.width / 2; l.cy = b.top + scrollY + b.height / 2; }); }
let lt = performance.now();
function type(now) {
  requestAnimationFrame(type);
  const d = Math.min(0.033, (now - lt) / 1000); lt = now;
  if (scrollY > innerHeight || paused) return;
  for (const l of letters) {
    const dx = l.cx + l.x - mouse.x, dy = l.cy - scrollY + l.y - mouse.y, q = Math.exp(-(dx * dx + dy * dy) / 7000), len = Math.hypot(dx, dy) || 1;
    l.vx += (-l.x * 90 - l.vx * 11 + (dx / len) * q * 9000) * d; l.vy += (-l.y * 90 - l.vy * 11 + (dy / len) * q * 9000) * d; l.vr += (-l.r * 80 - l.vr * 9 + (dx > 0 ? 1 : -1) * q * 3600) * d;
    l.x += l.vx * d; l.y += l.vy * d; l.r += l.vr * d;
    l.n.style.transform = Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.r) < 0.08 ? 'none' : `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) rotate(${l.r.toFixed(2)}deg)`;
  }
}

/* 2. Scroll decides which shape the pieces are building. */
let holds = [];
function layout() {
  const vh = innerHeight; holds = [];
  for (const s of $$('section[data-stage]')) {
    const top = s.getBoundingClientRect().top + scrollY, end = top + s.offsetHeight - vh, names = s.dataset.stage.split(',').map((n) => stages.indexOf(n));
    if (names[0] === 0) holds.push([0, vh * 0.12, 0]);
    else if (names.length === 2) holds.push([top - vh * 0.06, top + (end - top) * 0.3, names[0]], [top + (end - top) * 0.66, end + vh * 0.5, names[1]]);
    else if (names[0] === 6) holds.push([top - vh * 0.7, 1e9, 6]);
    else holds.push([top - vh * 0.06, end + vh * 0.1, names[0]]);
  }
}
// Tell the 3D world how much room there is between the header and the words.
function areas() {
  const top = $('header').getBoundingClientRect().bottom + 8, out = {};
  for (const s of $$('section[data-stage]')) { const box = $('.pin', s) ?? s, c = $('.copy', s).getBoundingClientRect().top - box.getBoundingClientRect().top; for (const n of s.dataset.stage.split(',')) out[n] = [top, Math.max(top + 60, c - 10)]; }
  world?.fit(out);
}
const pins = $$('.project').map((s) => [s, $$('.steps li', s)]), cards = $$('.process li'), solid = $('.solid-part'), proc = $('.process ol');
function onScroll() {
  const y = scrollY, vh = innerHeight; let v = 6;
  for (let i = 0; i < holds.length; i++) { const [a, b, s] = holds[i]; if (y <= b) { if (y >= a || !i) v = s; else { const [, pb, ps] = holds[i - 1]; v = ps + (s - ps) * ((y - pb) / (a - pb)); } break; } }
  world?.to(v);
  for (const [s, li] of pins) { const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue; const p = -r.top / (r.height - vh); li.forEach((n, i) => n.classList.toggle('on', p > 0.02 + i * 0.25)); }
  if (!calm) { const r = proc.getBoundingClientRect(); if (r.top < vh * 1.4 && r.bottom > -vh) cards.forEach((c, i) => c.style.setProperty('--p', Math.max(0, Math.min(1, (vh * 1.02 - r.top - i * 40) / (vh * 0.42))).toFixed(3))); }
  // No need to draw what nobody can see.
  const r = solid.getBoundingClientRect(); const covered = r.top <= vh * 0.3 && r.bottom >= vh * 0.9; $('.hood').classList.toggle('away', covered); run(!(r.top <= 0 && r.bottom >= vh) && !dialog.classList.contains('full'));
}
function run(on) { if (!world || world.running === on) return; on ? world.start() : world.stop(); }

/* 3. Pointer: push, drag to spin, click to smash. */
const blocked = 'a,button,input,textarea,summary,label,h1,h2,h3,p,li,header,dialog,.solid-part,.hood';
let grab = null;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; world?.point(e.clientX, e.clientY, grab ? 0 : 1);
  if (grab) { const now = performance.now(); world.turn(e.clientX - grab.x, e.pointerType === 'touch' ? 0 : e.clientY - grab.y, (now - grab.t) / 1000); grab.far += Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y); Object.assign(grab, { x: e.clientX, y: e.clientY, t: now }); }
}, { passive: true });
addEventListener('pointerdown', (e) => {
  if (!world || e.button || e.target.closest(blocked)) return;
  if (e.pointerType === 'mouse') e.preventDefault();
  grab = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; world.grab(true); document.documentElement.style.cursor = 'grabbing';
});
const release = (e) => { if (!grab) return; if (e.type === 'pointerup' && grab.far < 8) world.shock(e.clientX, e.clientY); grab = null; world.grab(false); document.documentElement.style.cursor = ''; };
addEventListener('pointerup', release); addEventListener('pointercancel', release);

/* 4. Project pop-ups with working demos. */
const dialog = $('#case'), sheet = $('.sheet-in'); let clean = null, opener = null;
function fill(id) {
  clean?.(); const p = PROJECTS.find((x) => x.id === id), next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
  dialog.style.setProperty('--tint', p.tint); dialog.style.setProperty('--on', p.on); dialog.style.setProperty('--soft', p.soft);
  sheet.innerHTML = `<div class="case-top"><h2 id="case-title">${p.name}</h2><button type="button" class="btn close">Close</button></div><div class="demo"><h3>${p.demoTitle}</h3><div class="stage"></div><p class="note">${p.note}</p></div><div class="story"><div><h3>The problem</h3><p>${p.problem}</p></div><div><h3>What I built</h3><p>${p.built}</p></div><div><h3>For your business</h3><p>${p.business}</p></div><div><h3>Choices that mattered</h3><ul>${p.decisions.map((d) => `<li>${d}</li>`).join('')}</ul></div></div><div class="tools"><p><b>Built with</b> ${p.stack.join(', ')}</p><div>${p.links.map(([t, u]) => `<a class="btn ghost" href="${u}" target="_blank" rel="noopener">${t}</a>`).join('')}<a class="btn solid want" href="https://wa.me/918779971812?text=${encodeURIComponent(`Hi Om, I saw ${p.name} on your site and I'd like something similar for my business.`)}" target="_blank" rel="noopener">I need something like this</a><button type="button" class="btn ghost next">Next: ${next.name}</button></div></div>`;
  clean = demos[id]($('.stage', sheet)); dialog.scrollTop = 0;
  $('.close', sheet).onclick = shut; $('.next', sheet).onclick = () => { fill(next.id); $('.close', sheet).focus(); };
}
let closing = 0;
function open(id, from) {
  clearTimeout(closing); if (dialog.open) dialog.close();
  opener = from; const r = from.getBoundingClientRect(), at = (v, max) => `${Math.max(0, Math.min(max, v))}px`; dialog.style.setProperty('--x', at(r.left + r.width / 2, innerWidth)); dialog.style.setProperty('--y', at(r.top + r.height / 2, innerHeight));
  dialog.classList.remove('in', 'full'); fill(id); world?.zoom(true); dialog.showModal(); document.documentElement.style.overflow = 'hidden';
  // The phone's back button should close the pop-up, not leave the site.
  if (!history.state?.project) { try { history.pushState({ project: true }, ''); } catch { /* not allowed in some previews */ } }
  requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('in')));
  setTimeout(() => { if (dialog.classList.contains('in')) { dialog.classList.add('full'); run(false); } }, calm ? 60 : 650);
}
function hide() {
  if (!dialog.open || !dialog.classList.contains('in')) return;
  dialog.classList.remove('in', 'full'); world?.zoom(false); document.documentElement.style.overflow = ''; onScroll(); clearTimeout(closing);
  closing = setTimeout(() => { dialog.close(); clean?.(); clean = null; sheet.innerHTML = ''; opener?.focus({ preventScroll: true }); }, calm ? 0 : 560);
}
function shut() { hide(); if (history.state?.project) history.back(); }
addEventListener('popstate', () => { if (!history.state?.project) hide(); });
if (history.state?.project) history.replaceState(null, '');
dialog.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
$$('[data-open]').forEach((b) => { b.onclick = () => open(b.dataset.open, b); });

const menu = $('.menu'), nav = $('#nav'), showMenu = (v) => { menu.setAttribute('aria-expanded', v); nav.classList.toggle('show', v); };
menu.onclick = () => showMenu(!nav.classList.contains('show'));
nav.addEventListener('click', () => showMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('show')) { showMenu(false); menu.focus(); } });
addEventListener('pointerdown', (e) => { if (!e.target.closest('header')) showMenu(false); });

/* 5. Contact: type it, watch it get built, send it. */
const mess = $('#mess'); let wait;
function build() {
  const t = mess.value.trim(); world?.say(t || 'hello');
  const m = t ? `Hi Om, this is messy in my business: ${t}. I'd like to book a free call.` : "Hi Om, I'd like to book a free call about a project.";
  $('#wa').href = `https://wa.me/918779971812?text=${encodeURIComponent(m)}`; $('#mail').href = `mailto:omdesai02@gmail.com?subject=${encodeURIComponent('A project for you')}&body=${encodeURIComponent(m)}`;
}
mess.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(build, 350); });
$('#say').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(wait); build(); world?.shock(innerWidth / 2, innerHeight * 0.37); });

/* 6. Under the hood. */
const toggle = (id, on, off, fn) => { const b = $(id); b.onclick = () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); b.textContent = v ? off : on; fn(v); }; };
toggle('#drop', 'Turn on gravity', 'Turn off gravity', (v) => world?.drop(v)); toggle('#wire', 'Show wireframe', 'Hide wireframe', (v) => world?.wire(v));
const pb = $('#pause'), setPause = (v) => { paused = v; world?.pause(v); pb.setAttribute('aria-pressed', v); pb.textContent = v ? 'Play motion' : 'Pause motion'; if (v) letters.forEach((l) => { l.n.style.transform = 'none'; Object.assign(l, { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }); }); };
pb.onclick = () => setPause(!paused);
$('#boom').onclick = () => { const [x, y] = innerWidth / innerHeight < 1.12 ? [0.5, 0.27] : [0.7, 0.5]; world?.shock(innerWidth * x, innerHeight * y); };
$('#hoodbtn').onclick = (e) => { const p = $('#hood'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
setInterval(() => { if (world && !$('#hood').hidden) { $('#fps').textContent = world.stats.fps; $('#n').textContent = world.stats.count.toLocaleString('en'); } }, 500);

/* Start */
const fonts = Promise.race([document.fonts.load('800 100px "Mona Sans Variable"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
layout(); fonts.then(() => { measure(); layout(); onScroll(); requestAnimationFrame(type); });
addEventListener('scroll', onScroll, { passive: true });
// Phones resize the page whenever the address bar slides away; only react to real changes.
let lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => { const real = innerWidth !== lastW || Math.abs(innerHeight - lastH) > 130; if (real) { lastW = innerWidth; lastH = innerHeight; measure(); areas(); } layout(); onScroll(); });
new ResizeObserver(() => { layout(); onScroll(); }).observe(document.body);
fonts.then(() => {
  try { world = createWorld($('#world'), { reduced: calm }); window.world = world; setPause(paused); world.start(); areas(); layout(); onScroll(); }
  catch (e) { console.warn('3D is not available here:', e.message); $('.hood').hidden = true; $('.hint').hidden = true; $('#world').hidden = true; }
});
