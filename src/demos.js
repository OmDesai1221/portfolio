// Four small working demos, one for each project. Each returns a cleanup function.
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
async function copy(text, button, done) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = done; }
  catch { button.textContent = 'Copying is blocked here'; }
  setTimeout(() => { button.textContent = was; }, 1800);
}

/* Prism: a rough idea becomes a structured prompt. */
const MODES = {
  Build: (i) => [['Role', 'Act as a senior product engineer.'], ['Context', `I want to build ${i}.`], ['Task', 'List the screens, the data to store and a first milestone.'], ['Limits', 'Keep the first version small enough to test in a week.'], ['Output', 'Requirements, a data model, then a week-by-week plan.']],
  Write: (i) => [['Role', 'Act as an experienced editor.'], ['Context', `I am writing about ${i}.`], ['Task', 'Write a clear first draft that leads with the main point.'], ['Limits', 'Plain words, short paragraphs and no clichés.'], ['Output', 'A draft, then three possible titles.']],
  Decide: (i) => [['Role', 'Act as a careful adviser.'], ['Context', `I am deciding about ${i}.`], ['Task', 'Compare the realistic options and say what each one costs.'], ['Limits', 'Mark anything you are unsure about.'], ['Output', 'A comparison table, then one recommendation with reasons.']],
  Research: (i) => [['Role', 'Act as a research analyst.'], ['Context', `I need to understand ${i}.`], ['Task', 'Find what is known, what is disputed and what is missing.'], ['Limits', 'Link every claim to a source.'], ['Output', 'A one-page summary, then a list of sources.']],
};
function prism(root) {
  let mode = 'Build', timer;
  const ui = el(`<div class="d-prism"><div class="d-in"><label for="idea">Your rough idea</label><textarea id="idea" rows="3" maxlength="160">an app for daily tiffin orders</textarea><div class="chips" role="group" aria-label="Kind of help">${Object.keys(MODES).map((m) => `<button type="button" aria-pressed="${m === mode}">${m}</button>`).join('')}</div><button type="button" class="btn solid go">Write the prompt</button></div><div class="d-out" aria-live="polite"></div></div>`);
  const idea = ui.querySelector('textarea'), out = ui.querySelector('.d-out');
  const run = () => {
    clearInterval(timer);
    const rows = MODES[mode](idea.value.trim().replace(/[.!?]+$/, '') || 'something new');
    out.innerHTML = rows.map(([k, v]) => `<div class="prow"><b>${k}</b><p aria-label="${esc(v)}"></p></div>`).join('') + '<button type="button" class="btn line">Copy the prompt</button>';
    out.querySelector('.btn').onclick = (e) => copy(rows.map(([k, v]) => `${k}: ${v}`).join('\n'), e.currentTarget, 'Copied');
    const ps = [...out.querySelectorAll('p')];
    if (calm()) { ps.forEach((p, i) => { p.textContent = rows[i][1]; }); return; }
    let n = 0; const total = Math.max(...rows.map((r) => r[1].length)) + rows.length * 9;
    // Letters start scrambled and settle, like the pieces do.
    timer = setInterval(() => {
      n += 2;
      ps.forEach((p, i) => { const t = rows[i][1], k = Math.max(0, n - i * 9); p.textContent = t.slice(0, k) + (k < t.length && k > 0 ? t.slice(k, k + 7).split('').sort(() => Math.random() - 0.5).join('') : ''); });
      if (n > total) clearInterval(timer);
    }, 24);
  };
  ui.querySelectorAll('.chips button').forEach((b) => { b.onclick = () => { mode = b.textContent; ui.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', x === b)); run(); }; });
  ui.querySelector('.go').onclick = run;
  root.append(ui); run();
  return () => clearInterval(timer);
}

/* Framewise: line up the shot, get coached, take the photo. */
const scene = (id) => `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb877"/><stop offset="1" stop-color="#fff0cf"/></linearGradient></defs><g class="scene"><rect x="-500" y="-400" width="1800" height="1300" fill="url(#${id}s)"/><circle cx="610" cy="130" r="58" fill="#fff"/><path d="M-500 330 L-220 170 L0 300 L190 150 L400 310 L640 190 L860 330 L1300 200 V900 H-500Z" fill="#ec8558"/><path d="M-500 400 Q-200 300 60 380 T560 360 T1300 390 V900 H-500Z" fill="#b1464c"/><path d="M-500 470 Q100 430 500 470 T1300 460 V900 H-500Z" fill="#5c2145"/><g transform="translate(400 0)"><path d="M-92 560 V356 Q-92 292 -28 284 H28 Q92 292 92 356 V560Z" fill="#17456b"/><rect x="-20" y="244" width="40" height="52" fill="#8f5633"/><ellipse cy="208" rx="50" ry="60" fill="#a5673f"/><path d="M-56 206 Q-62 134 0 134 Q62 134 56 206 Q34 166 0 170 Q-34 166 -56 206Z" fill="#231726"/></g></g>`;
function framewise(root) {
  let pan = 150, tilt = 9, good = false, shots = 0, tries = 0;
  const ui = el(`<div class="d-frame"><div class="finder"><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A camera view of a person in front of hills">${scene('v')}<g stroke="#fff" stroke-width="2" opacity=".75"><path d="M267 0V500M533 0V500M0 167H800M0 333H800"/></g><path class="target" d="M187 150V120H217M317 120H347V150M347 290V320H317M217 320H187V290" fill="none" stroke="#fff" stroke-width="6"/><g class="horizon"><path d="M340 440H460" stroke="#fff" stroke-width="5"/></g><path d="M330 440H314M470 440H486" stroke="#ffcd29" stroke-width="5"/></svg><div class="flash"></div><p class="coach" role="status"></p></div><div class="controls"><label>Turn the camera<input type="range" name="pan" min="-200" max="200" value="${pan}"></label><label>Tilt the phone<input type="range" name="tilt" min="-14" max="14" step="0.5" value="${tilt}"></label><button type="button" class="btn solid shutter">Take the photo</button></div><div class="strip" aria-live="polite"></div></div>`);
  const g = ui.querySelector('.scene'), horizon = ui.querySelector('.horizon'), target = ui.querySelector('.target'), coach = ui.querySelector('.coach'), P = ui.querySelector('[name=pan]'), T = ui.querySelector('[name=tilt]');
  const place = () => `rotate(${tilt} 400 250) translate(${-133 + pan} 0) scale(1)`;
  const draw = () => {
    g.setAttribute('transform', place()); horizon.setAttribute('transform', `rotate(${tilt} 400 440)`); P.value = pan; T.value = tilt;
    let say = 'Good framing. Take the photo.'; good = false;
    if (Math.abs(tilt) > 1.5) say = tilt > 0 ? 'Turn the phone clockwise' : 'Turn the phone anticlockwise';
    else if (pan > 22) say = 'Point the camera right'; else if (pan < -22) say = 'Point the camera left'; else good = true;
    if (coach.textContent !== say) coach.textContent = say;
    ui.classList.toggle('good', good); target.setAttribute('stroke', good ? '#3ed598' : '#fff');
  };
  P.oninput = () => { pan = +P.value; draw(); }; T.oninput = () => { tilt = +T.value; draw(); };
  const f = ui.querySelector('.finder'); let from = null;
  f.onpointerdown = (e) => { from = [e.clientX, e.clientY, pan, tilt]; f.setPointerCapture(e.pointerId); };
  f.onpointermove = (e) => { if (!from) return; const k = 800 / f.clientWidth; pan = Math.max(-200, Math.min(200, from[2] + (e.clientX - from[0]) * k)); tilt = Math.max(-14, Math.min(14, from[3] + (e.clientY - from[1]) * 0.07)); draw(); };
  f.onpointerup = f.onpointercancel = () => { from = null; };
  ui.querySelector('.shutter').onclick = () => {
    tries++; const fl = ui.querySelector('.flash'); if (!calm()) fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    const pic = el(`<figure><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene('p' + tries)}</svg><figcaption>${good ? 'Well framed' : Math.abs(tilt) > 1.5 ? 'Tilted' : 'Off to one side'}</figcaption></figure>`);
    pic.querySelector('.scene').setAttribute('transform', place());
    const strip = ui.querySelector('.strip'); strip.prepend(pic); while (strip.children.length > 4) strip.lastChild.remove();
    if (!calm()) pic.animate([{ transform: 'translateY(-60px) rotate(-7deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    if (good) shots++;
  };
  root.append(ui); draw();
  return () => {};
}

/* Water delivery: a small dispatch simulation. Click a house, watch the truck route itself. */
function delivery(root) {
  const COLS = 9, ROWS = 6, U = 90, W = COLS * U, H = ROWS * U, depot = [0, 5];
  const ui = el(`<div class="d-map"><div class="map"><svg viewBox="-30 -30 ${W - U + 60} ${H - U + 60}" role="group" aria-label="Map of houses"></svg></div><div class="log"><div class="logtop"><b>Orders</b><button type="button" class="btn line many">Place five orders</button></div><ol aria-live="polite"></ol></div></div>`);
  const svg = ui.querySelector('svg'), log = ui.querySelector('ol');
  const at = ([c, r]) => [c * U, r * U];
  let roads = ''; for (let c = 0; c < COLS; c++) roads += `M${c * U} 0V${(ROWS - 1) * U}`; for (let r = 0; r < ROWS; r++) roads += `M0 ${r * U}H${(COLS - 1) * U}`;
  const skip = new Set(['2,1', '5,3', '6,0', '3,4']), houses = [];
  for (let c = 0; c < COLS - 1; c++) for (let r = 0; r < ROWS - 1; r++) if (!skip.has(`${c},${r}`)) houses.push([c, r]);
  svg.innerHTML = `<path d="${roads}" stroke="#fff" stroke-width="20" stroke-linecap="square" fill="none"/><path d="${roads}" stroke="#a6dfec" stroke-width="2" stroke-dasharray="8 9" fill="none"/><g>${[...skip].map((k) => { const [c, r] = k.split(',').map(Number); return `<rect x="${c * U + 16}" y="${r * U + 16}" width="58" height="58" rx="5" fill="#8edc9f"/><circle cx="${c * U + 34}" cy="${r * U + 36}" r="9" fill="#3aa35a"/><circle cx="${c * U + 56}" cy="${r * U + 54}" r="11" fill="#3aa35a"/>`; }).join('')}</g><path class="route" fill="none" stroke="#1d6bf2" stroke-width="7" stroke-linejoin="round"/><g class="houses"></g><g transform="translate(${depot[0] * U} ${depot[1] * U})"><rect x="-22" y="-22" width="44" height="44" rx="4" fill="#14172b"/><path d="M0 -13C6 -4 10 1 10 5A10 10 0 0 1-10 5C-10 1-6 -4 0 -13Z" fill="#2fc1df"/></g><g class="truck"><g><rect x="-20" y="-11" width="26" height="22" rx="3" fill="#fff" stroke="#14172b" stroke-width="2.5"/><rect x="6" y="-10" width="14" height="20" rx="4" fill="#ff6a45" stroke="#14172b" stroke-width="2.5"/></g></g>`;
  const hs = svg.querySelector('.houses'), truck = svg.querySelector('.truck'), route = svg.querySelector('.route');
  const orders = []; let n = 0, pos = at(depot), path = [], job = null, raf, last = performance.now(), angle = 0;
  const node = houses.map(([c, r], i) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${c * U + 45} ${r * U + 45})`); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `House ${i + 1}, place an order`);
    g.innerHTML = '<rect x="-33" y="-33" width="66" height="66" fill="transparent"/><path class="home" d="M-22 -2L0 -22L22 -2V22H-22Z"/><rect x="-6" y="6" width="12" height="16" fill="#14172b"/>';
    const go = () => place(i); g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    hs.append(g); return g;
  });
  const STATES = ['Placed', 'Assigned', 'On the way', 'Delivered'];
  function place(i) {
    if (orders.some((o) => o.i === i && o.s < 3)) return;
    const o = { id: ++n, i, qty: 1 + ((i * 7 + n) % 4), s: 0 }; orders.push(o);
    o.li = el(`<li><div><b>House ${i + 1}</b> <span>${o.qty} × 19 L</span></div><div class="track">${STATES.map(() => '<i></i>').join('')}</div><em></em></li>`);
    log.prepend(o.li); while (log.children.length > 6) log.lastChild.remove(); set(o, 0);
    setTimeout(() => { if (o.s === 0) set(o, 1); }, 700);
  }
  function set(o, s) { o.s = s; o.li.querySelector('em').textContent = STATES[s]; o.li.querySelectorAll('.track i').forEach((x, k) => x.classList.toggle('on', k <= s)); node[o.i].dataset.s = s; if (s === 3) setTimeout(() => { if (!orders.some((x) => x.i === o.i && x.s < 3)) delete node[o.i].dataset.s; }, 1800); }
  const corner = () => [Math.round(pos[0] / U), Math.round(pos[1] / U)];
  function plan() {
    // Nearest waiting house next, along the roads.
    const [c, r] = corner(), open = orders.filter((o) => o.s === 1); if (!open.length) return null;
    const best = open.map((o) => { const [hc, hr] = houses[o.i]; return [[hc, hr], [hc + 1, hr], [hc, hr + 1], [hc + 1, hr + 1]].map((k) => ({ o, k, d: Math.abs(k[0] - c) + Math.abs(k[1] - r) })).sort((a, b) => a.d - b.d)[0]; }).sort((a, b) => a.d - b.d)[0];
    return best;
  }
  const line = () => { route.setAttribute('d', path.length ? `M${pos}L${path.map((p) => p.join(' ')).join('L')}` : ''); };
  function frame(now) {
    raf = requestAnimationFrame(frame); const d = Math.min(0.05, (now - last) / 1000); last = now;
    if (!job && !path.length) { job = plan(); if (job) { const [c] = corner(), y = corner()[1]; path = [[job.k[0] * U, y * U], [job.k[0] * U, job.k[1] * U]].filter((p, i, a) => i === 0 ? p[0] !== c * U : p[1] !== a[0][1]); if (job.d === 0) path = []; set(job.o, 2); } }
    let go = d * 230;
    while (go > 0 && path.length) { const [x, y] = path[0], dx = x - pos[0], dy = y - pos[1], L = Math.hypot(dx, dy); if (L > 0.1) { const want = Math.atan2(dy, dx) * 180 / Math.PI; const da = ((want - angle + 540) % 360) - 180; angle += da * Math.min(1, d * 14); } if (L <= go) { pos = [x, y]; path.shift(); go -= L; } else { pos = [pos[0] + dx / L * go, pos[1] + dy / L * go]; go = 0; } }
    if (job && !path.length) { job.wait = (job.wait ?? 0.55) - d; if (job.wait <= 0) { set(job.o, 3); job = null; } }
    truck.setAttribute('transform', `translate(${pos}) rotate(${angle})`); line();
  }
  ui.querySelector('.many').onclick = () => { const free = houses.map((_, i) => i).filter((i) => !orders.some((o) => o.i === i && o.s < 3)).sort(() => Math.random() - 0.5).slice(0, 5); free.forEach((i, k) => setTimeout(() => place(i), k * 160)); };
  root.append(ui); raf = requestAnimationFrame(frame); setTimeout(() => place(14), 500); setTimeout(() => place(27), 900);
  return () => cancelAnimationFrame(raf);
}

/* Document tool: real extraction with pattern rules, entirely in the page. */
const RULES = [
  ['Email', '#1d6bf2', /[\w.+-]+@[\w-]+\.[\w.-]*\w/g],
  ['Reference', '#d92f7d', /\b(?:PO|INV|REF|SO|Order|Invoice)[\s#:.-]*(?:no\.?\s*)?[A-Z]{0,3}[-/]?\d[\w/-]*/gi],
  ['Date', '#4b2bea', /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+\d{4})?|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)\b/gi],
  ['Phone', '#0b8f6b', /\+?\d[\d\s-]{8,14}\d/g],
  ['Amount', '#c93d17', /(?:₹|\$|€|£|Rs\.?|INR|USD|SAR)\s?\d[\d,]*(?:\.\d+)?/gi],
  ['Terms', '#8a5a00', /\b(?:\d+\s+days?(?:\s+(?:credit|payment))?|advance payment|cash on delivery)\b/gi],
  ['Quantity', '#14172b', /\b\d+\s*(?:x|×|nos\.?|pcs|pieces|boxes|bottles|units|vials|caps|packs|kg|litres?)\b(?:\s+(?:of\s+)?(?:the\s+)?[a-z0-9 ]{2,22}?(?=[,.\n;]|\sat\s|\sand\s|\sby\s|$))?/gi],
];
export function extract(text) {
  const taken = [], found = [];
  for (const [field, color, re] of RULES) for (const m of text.matchAll(re)) {
    const a = m.index, b = a + m[0].length; if (taken.some(([x, y]) => a < y && b > x)) continue;
    taken.push([a, b]); found.push({ field, color, value: m[0].trim(), a, b });
  }
  return found.sort((x, y) => x.a - y.a);
}
const SAMPLES = {
  'An order': 'Hi team, as we spoke please send 40 vials of the 5 ml amber and 12 boxes of caps by 14 January. Rate same as last time, Rs 85 each. Our ref PO-2231. Gate 2 at the Navi Mumbai plant, ask for the store. Payment 30 days. Any issue mail stores@example.com',
  'A complaint': 'Sir, only 18 bottles came on Friday but we paid ₹4,200 for 24 bottles, see invoice INV-0917. Please send the rest before 9 Jan 2027 or refund. My number is 98765 43210. Thanks',
  'A quote': 'Dear all, quote for the hall as asked. 120 units of chairs at ₹45, 14 units of tables at ₹350. Valid till 28/02/2027, advance payment needed. Write to hello@example.com quoting REF 7781.',
};
function documents(root) {
  let rows = [], timers = [];
  const ui = el(`<div class="d-doc"><div class="paper"><div class="chips" role="group" aria-label="Sample documents">${Object.keys(SAMPLES).map((s, i) => `<button type="button" aria-pressed="${!i}">${s}</button>`).join('')}</div><label for="doc">Unstructured text</label><div class="sheet"><textarea id="doc" spellcheck="false"></textarea><div class="marked" hidden></div></div><button type="button" class="btn solid go">Structure it</button></div><div class="result"><div class="logtop"><b>Structured result</b><button type="button" class="btn line csv">Copy as CSV</button></div><table><thead><tr><th scope="col">Field</th><th scope="col">Value</th></tr></thead><tbody></tbody></table><p class="found" role="status"></p></div></div>`);
  const ta = ui.querySelector('textarea'), marked = ui.querySelector('.marked'), body = ui.querySelector('tbody'), go = ui.querySelector('.go'), found = ui.querySelector('.found');
  const edit = () => { marked.hidden = true; ta.hidden = false; go.textContent = 'Structure it'; };
  function run() {
    timers.forEach(clearTimeout); timers = []; rows = extract(ta.value);
    let h = '', at = 0; rows.forEach((r, i) => { h += esc(ta.value.slice(at, r.a)) + `<mark data-i="${i}" style="background:${r.color}">${esc(ta.value.slice(r.a, r.b))}</mark>`; at = r.b; });
    marked.innerHTML = h + esc(ta.value.slice(at)); marked.hidden = false; ta.hidden = true; go.textContent = 'Edit the text';
    body.innerHTML = rows.map((r, i) => `<tr data-i="${i}"><th scope="row"><span style="color:${r.color}">${r.field}</span></th><td>${esc(r.value)}</td></tr>`).join('');
    found.textContent = rows.length ? `${rows.length} detail${rows.length === 1 ? '' : 's'} found` : 'No details found. Try text with a date, an amount or a quantity.';
    if (calm()) return;
    // Each value lifts out of the text and lands in its row.
    rows.forEach((r, i) => {
      const m = marked.querySelector(`[data-i="${i}"]`), tr = body.children[i], td = tr.lastElementChild; tr.style.opacity = 0;
      timers.push(setTimeout(() => {
        const A = m.getBoundingClientRect(), B = td.getBoundingClientRect(), host = ui.getBoundingClientRect(), fly = el(`<span class="fly" style="background:${r.color}">${esc(r.value)}</span>`);
        fly.style.left = `${A.left - host.left}px`; fly.style.top = `${A.top - host.top}px`; ui.append(fly);
        fly.animate([{ transform: 'none' }, { transform: `translate(${(B.left - A.left) * 0.4}px, ${(B.top - A.top) * 0.4 - 50}px) rotate(-5deg) scale(1.08)`, offset: 0.45 }, { transform: `translate(${B.left - A.left}px, ${B.top - A.top}px)` }], { duration: 640, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { fly.remove(); tr.style.opacity = 1; };
      }, 120 + i * 130));
    });
  }
  const link = (e, on) => { const i = e.target.closest?.('[data-i]')?.dataset.i; ui.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit')); if (on && i !== undefined) ui.querySelectorAll(`[data-i="${i}"]`).forEach((x) => x.classList.add('lit')); };
  ui.addEventListener('pointerover', (e) => link(e, true)); ui.addEventListener('pointerleave', (e) => link(e, false));
  go.onclick = () => (ta.hidden ? (edit(), ta.focus()) : run());
  ui.querySelectorAll('.chips button').forEach((b) => { b.onclick = () => { ui.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', x === b)); ta.value = SAMPLES[b.textContent]; edit(); run(); }; });
  ui.querySelector('.csv').onclick = (e) => copy('Field,Value\n' + rows.map((r) => `${r.field},"${r.value.replace(/"/g, '""')}"`).join('\n'), e.currentTarget, 'Copied');
  ta.value = SAMPLES['An order']; root.append(ui); timers.push(setTimeout(run, 700));
  return () => timers.forEach(clearTimeout);
}
export const demos = { prism, framewise, delivery, documents };
