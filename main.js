// ---------------------------------------------------------------
// Style sample. Hero scores are ILLUSTRATIVE (staged on the clip),
// results numbers are from the arXiv tables (Tab. main, Tab. ood).
// ---------------------------------------------------------------
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// A refresh starts from the top so the intro plays again.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
const onceVisible = (node, fn, threshold = 0.25) => {
  if (reduced) { fn(); return; }
  new IntersectionObserver((es, ob) => es.forEach(e => {
    if (e.isIntersecting) { fn(); ob.disconnect(); }
  }), {threshold}).observe(node);
};

/* ---------- top ruler = scroll progress ---------- */
const fill = document.querySelector('.topruler-fill');
const onScroll = () => {
  const h = document.documentElement;
  fill.style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%';
};
addEventListener('scroll', onScroll, {passive: true}); onScroll();

/* ---------- hero: video + synchronized trace (real Glancer readings) ---------- */
const video = document.getElementById('heroVideo');
const svg = document.getElementById('traceSvg');
const box = document.querySelector('.monitor-video');
const ui = {
  lampDone: document.getElementById('lampDone'), lampAnom: document.getElementById('lampAnom'),
  pDone: document.getElementById('pDone'), pAnom: document.getElementById('pAnom'),
  brain: document.getElementById('brain'), brainText: document.getElementById('brainText'),
  subtask: document.getElementById('subtaskText'), task: document.getElementById('taskText'),
};
let H0 = null, W = 1000, H = 150, g = {};
const X = t => 8 + (W - 16) * t / H0.duration;
const Y = p => 22 + (H - 34) * (1 - p);
const short = s => s.replace(/\.$/, '');
const BLUE = '#3949AB', RED = '#E5383B';

// Monotone cubic (Fritsch–Carlson) through the check points: smooth, no overshoot.
function smoothPath(pts) {
  const n = pts.length; if (n < 2) return '';
  const dx = [], m = [], tg = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  tg[0] = m[0]; tg[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) tg[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { tg[i] = tg[i + 1] = 0; continue; }
    const a = tg[i] / m[i], b = tg[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); tg[i] = t * a * m[i]; tg[i + 1] = t * b * m[i]; }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + h * tg[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * tg[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}
// value of the curve at time t (linear between checks, for the moving dot)
const valAt = (key, t) => {
  const C = H0.checks; if (t <= C[0].t) return C[0][key];
  for (let i = 0; i < C.length - 1; i++) if (t <= C[i + 1].t) {
    const u = (t - C[i].t) / (C[i + 1].t - C[i].t), e = u * u * (3 - 2 * u);
    return C[i][key] + (C[i + 1][key] - C[i][key]) * e;
  }
  return C[C.length - 1][key];
};

function buildTrace() {
  W = svg.clientWidth || 1000; H = svg.clientHeight || 150;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const C = H0.checks, thr = H0.threshold;
  const defs = el('defs', {}, svg);
  const grad = (id, col, a0) => { const lg = el('linearGradient', {id, x1: 0, y1: 0, x2: 0, y2: 1}, defs);
    el('stop', {offset: 0, 'stop-color': col, 'stop-opacity': a0}, lg); el('stop', {offset: 1, 'stop-color': col, 'stop-opacity': 0}, lg); };
  grad('gC', BLUE, .22); grad('gA', RED, .28);
  const clip = el('clipPath', {id: 'reveal'}, defs);
  g.clipR = el('rect', {x: 0, y: 0, width: 0, height: H}, clip);
  const glow = el('filter', {id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%'}, defs);
  el('feGaussianBlur', {stdDeviation: 2.2}, glow);

  H0.labels.forEach(l => {
    el('rect', {x: X(l.t0), y: 14, width: Math.max(2, X(l.t1) - X(l.t0)), height: Y(0) - 14, fill: RED, opacity: .07, rx: 3}, svg);
  });
  g.ticks = C.map(k => el('line', {x1: X(k.t), x2: X(k.t), y1: 2, y2: 10, stroke: '#E4E2DC', 'stroke-width': 1.3, 'stroke-linecap': 'round'}, svg));
  el('line', {x1: X(0), x2: X(H0.duration), y1: Y(0), y2: Y(0), stroke: '#ECEAE4'}, svg);
  el('line', {x1: X(0), x2: X(H0.duration), y1: Y(thr), y2: Y(thr), stroke: '#B9B7B0', 'stroke-dasharray': '2 5', 'stroke-width': 1}, svg);
  const lab = el('text', {x: X(0) + 2, y: Y(thr) - 5, 'font-size': 9.5, fill: '#9A9993', 'font-family': 'JetBrains Mono'}, svg);
  lab.textContent = 'flag at ' + thr;

  const P = key => C.map(k => [X(k.t), Y(k[key])]);
  const layer = el('g', {'clip-path': 'url(#reveal)'}, svg);
  const area = (key, fill) => { const d = smoothPath(P(key)); el('path', {d: d + ` L${X(C[C.length - 1].t)},${Y(0)} L${X(C[0].t)},${Y(0)} Z`, fill}, layer); return d; };
  const dC = area('c', 'url(#gC)'), dA = area('a', 'url(#gA)');
  el('path', {d: dC, fill: 'none', stroke: BLUE, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, layer);
  el('path', {d: dA, fill: 'none', stroke: RED, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, layer);

  // flags: ruler pennants + pulse rings at the crossing point
  g.flags = [];
  const flag = (t, col, val) => {
    const f = el('g', {opacity: 0}, svg);
    el('line', {x1: X(t), x2: X(t), y1: 1, y2: 12, stroke: col, 'stroke-width': 1.6}, f);
    el('path', {d: `M${X(t)},1 l7,2.8 l-7,2.8 z`, fill: col}, f);
    const ring = el('circle', {cx: X(t), cy: Y(val), r: 4, fill: 'none', stroke: col, 'stroke-width': 2, opacity: 0}, svg);
    const dot = el('circle', {cx: X(t), cy: Y(val), r: 3, fill: '#fff', stroke: col, 'stroke-width': 2, opacity: 0}, svg);
    g.flags.push({t, f, ring, dot});
  };
  H0.advances.forEach(e => flag(e.t, BLUE, C.find(k => Math.abs(k.t - e.t) < 1e-6).c));
  flag(H0.anomaly_t, RED, C.find(k => Math.abs(k.t - H0.anomaly_t) < 1e-6).a);

  g.ph = el('line', {y1: 14, y2: Y(0), stroke: '#16181D', 'stroke-width': 1, opacity: .18}, svg);
  g.haloC = el('circle', {r: 7, fill: BLUE, opacity: .25, filter: 'url(#glow)'}, svg);
  g.haloA = el('circle', {r: 7, fill: RED, opacity: .25, filter: 'url(#glow)'}, svg);
  g.dc = el('circle', {r: 3.6, fill: BLUE, stroke: '#fff', 'stroke-width': 1.5}, svg);
  g.da = el('circle', {r: 3.6, fill: RED, stroke: '#fff', 'stroke-width': 1.5}, svg);
}

let lastFlagKey = '';
const monitorEl = document.querySelector('.monitor');
function render(now) {
  if (!H0) return;
  // soft loop seam: fade the whole monitor out over the last 0.5 s and back in over the first 0.4 s
  const dur = video.duration || H0.duration;
  const fade = Math.min(1, Math.max(0, (dur - now) / 0.5), Math.max(0, now / 0.4));
  monitorEl.style.setProperty('--seam', (0.25 + 0.75 * fade).toFixed(3));
  const C = H0.checks, thr = H0.threshold;
  const last = C.filter(k => k.t <= now + 1e-6).pop() || C[0];
  g.clipR.setAttribute('width', X(now));
  g.ticks.forEach((tk, i) => tk.setAttribute('stroke', C[i].t <= now ? '#9AA3D6' : '#E4E2DC'));
  const vc = valAt('c', now), va = valAt('a', now);
  for (const [d, h, v] of [[g.dc, g.haloC, vc], [g.da, g.haloA, va]]) {
    d.setAttribute('cx', X(now)); d.setAttribute('cy', Y(v)); h.setAttribute('cx', X(now)); h.setAttribute('cy', Y(v));
  }
  g.ph.setAttribute('x1', X(now)); g.ph.setAttribute('x2', X(now));
  g.flags.forEach(f => {
    const age = now - f.t;
    f.f.setAttribute('opacity', age >= 0 ? 1 : 0);
    f.dot.setAttribute('opacity', age >= 0 ? 1 : 0);
    if (age >= 0 && age < 0.9) { const u = age / 0.9; f.ring.setAttribute('r', 4 + 14 * u); f.ring.setAttribute('opacity', (1 - u) * .9); }
    else f.ring.setAttribute('opacity', 0);
  });

  const adv = H0.advances.filter(e => e.t <= now + 1e-6).pop();
  const done = !!adv && now - adv.t < 0.7;
  const anom = now >= H0.anomaly_t;
  ui.lampDone.classList.toggle('on', done && !anom);
  ui.lampAnom.classList.toggle('on', anom);
  ui.pDone.textContent = 'p = ' + last.c.toFixed(2);
  ui.pAnom.textContent = 'p = ' + last.a.toFixed(2);
  box.classList.toggle('flag-done', done && !anom);
  box.classList.toggle('flag-anom', anom);
  ui.subtask.textContent = short(last.sub);
  // overlay chip on the video
  const key = anom ? 'anom' : done ? 'done' + adv.t : '';
  if (key !== lastFlagKey) {
    lastFlagKey = key;
    chip.className = 'vchip' + (anom ? ' anom show' : done ? ' done show' : '');
    chip.innerHTML = anom ? '<b>Gone wrong</b><span>p = ' + last.a.toFixed(2) + '</span>' : done ? '<b>✓ Done</b><span>' + short(adv.done) + '</span>' : chip.innerHTML;
  }
  let b = 'idle — not called', on = false;
  if (done && !anom) { b = 'called: next subtask'; on = true; }
  if (anom) { b = 'called: planning a recovery…'; on = true; }
  ui.brainText.textContent = b; ui.brain.classList.toggle('on', on);
}
const chip = document.createElement('div'); chip.className = 'vchip'; box.appendChild(chip);

fetch('data/hero_tower.json').then(r => r.json()).then(d => {
  H0 = d; ui.task.textContent = d.task;
  buildTrace();
  addEventListener('resize', () => { buildTrace(); render(video.currentTime || 0); });
  const loop = () => { render(video.currentTime || 0); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
// The hero clip plays even with reduced motion on: it is the main content, not decoration.
{
  // The hero clip must start on its own. A single play() call can be rejected or dropped
  // (slow first load, background tab, Safari power saving), so keep asking until it plays.
  const startAt = performance.now() + 1300;          // start after the title intro
  let started = false, heroVisible = true;
  video.pause();
  const want = () => heroVisible && performance.now() >= startAt;
  const kick = () => {
    if (!want() || !video.paused) return;
    if (!started) { started = true; try { video.currentTime = 0; } catch (e) {} }
    const p = video.play(); if (p) p.catch(() => {});
  };
  setTimeout(kick, 1300);
  ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough'].forEach(ev => video.addEventListener(ev, kick));
  const watch = setInterval(kick, 400);               // retry for the first 20 s
  setTimeout(() => clearInterval(watch), 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  addEventListener('pageshow', kick);
  // last resort: if the browser still blocks autoplay, the first touch, click, key or scroll starts it
  ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'].forEach(ev =>
    addEventListener(ev, kick, {passive: true}));
  // keep looping while visible; pause when scrolled away
  new IntersectionObserver(es => es.forEach(e => {
    heroVisible = e.isIntersecting;
    if (heroVisible) kick(); else video.pause();
  }), {threshold: 0.15}).observe(document.querySelector('.monitor'));
}

/* ---------- 01 speed: ticks show how many checks fit in one second ---------- */
(() => {
  const box = document.querySelector('.speed'); if (!box) return;
  box.querySelectorAll('.sp-ticks').forEach((t, r) => {
    const ms = +t.dataset.ms;
    for (let k = 0; k * ms <= 1000; k++) {
      const b = document.createElement('b');
      b.style.left = `calc(${(k * ms / 10).toFixed(2)}% - ${k * ms >= 1000 ? 1.4 : 0}px)`;
      b.style.transitionDelay = (0.5 + r * 0.2 + k * ms / 1000 * 0.9).toFixed(2) + 's';
      t.appendChild(b);
    }
  });
  const x = document.getElementById('spX');
  onceVisible(box, () => {
    if (reduced) return;
    const t0 = performance.now(), D = 1400;
    const step = now => { const u = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - u, 3);
      x.textContent = (1 + 6.3 * e).toFixed(1); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, 0.3);
})();

/* ---------- dividers: ruler lights up once in view ---------- */
// Ticks sit on the same 12 px grid as the fixed top ruler, and the flag sits where the
// top ruler's fill will be when this divider reaches the top of the screen, so the two line up.
const DIVS = [...document.querySelectorAll('.divider')];
const STEP = 12;
const drawDividers = () => {
  const de = document.documentElement, vw = de.clientWidth;
  const maxS = Math.max(1, de.scrollHeight - de.clientHeight);
  DIVS.forEach(d => {
    const r = d.querySelector('.divider-ruler');
    const box = r.getBoundingClientRect(), left = box.left, w = box.width;
    r.setAttribute('viewBox', `0 0 ${w} 40`);
    r.setAttribute('preserveAspectRatio', 'none');   // x is 1:1 with screen px; only y is squeezed
    r.replaceChildren();
    const top = box.top + scrollY;
    const fillX = Math.min(1, Math.max(0, top / maxS)) * vw;          // viewport px
    const m0 = Math.ceil((left - 0.6) / STEP), m1 = Math.floor((left + w - 1.5) / STEP);
    const flagM = Math.min(m1, Math.max(m0, Math.floor(fillX / STEP)));
    for (let m = m0, i = 0; m <= m1; m++, i++) {
      const x = m * STEP + 0.6 - left;
      const big = m % 8 === 0;
      const t = el('line', {x1: x, x2: x, y1: big ? 18 : 24, y2: 36, class: 'tk' + (big ? ' big' : '') + (m <= flagM ? ' past' : '')}, r);
      t.style.transitionDelay = (i * 9) + 'ms';
      if (m === flagM) {
        const f = el('g', {class: 'flag'}, r);
        f.style.transitionDelay = (i * 9 + 120) + 'ms';
        el('line', {x1: x, x2: x, y1: 2, y2: 36, stroke: '#3949AB', 'stroke-width': 1.6}, f);
        el('path', {d: `M${x},2 l14,5 l-14,5 z`, fill: '#3949AB'}, f);
      }
    }
  });
};
drawDividers();
let divT = 0;
const redrawDividers = () => { clearTimeout(divT); divT = setTimeout(drawDividers, 120); };
addEventListener('resize', redrawDividers);
addEventListener('load', drawDividers);
new ResizeObserver(redrawDividers).observe(document.body);
DIVS.forEach(d => {
  if (reduced) { d.classList.add('lit'); return; }
  new IntersectionObserver((es, ob) => es.forEach(e => {
    if (e.isIntersecting) { d.classList.add('lit'); ob.disconnect(); }
  }), {threshold: 0.6}).observe(d);
});

/* ---------- results ---------- */
// model order, latency (s/call, Tab. main)
const MODELS = [
  ['TypeSafe Jev 1.14 †', 0.68], ['Gemini Decision †', 3.20], ['JEV-27B-VL', 1.02],
  ['Qwen3.8-27B', 1.04], ['Valen-4B', 0.60], ['Robometer', 0.22],
  ['Qwen3.5-4B (base)', 0.33, 'base'], ['Glancer (4B)', 0.33, 'ours'], ['Glancer, streaming', 0.029, 'ours2'],
];
// [BA x9], [AUC x9] in MODELS order. ‡ marks sets in Robometer's training data.
const SETS = [
  {id: 'sub-id', kind: 'c', label: 'Subtask · seen sources', info: '<b>Subtask completion</b>, held-out videos of the 11 training sources.',
   ba: [60.2, 58.3, 58.4, 58.6, 55.9, 56.3, 54.4, 86.4, 86.2], auc: [64.2, 62.8, 62.1, 63.1, 59.5, 63.0, 55.3, 93.5, 93.6]},
  {id: 'lib', kind: 'c', label: 'Subtask · LIBERO', info: '<b>Subtask completion</b> on LIBERO, a source with no training data.', rm: true,
   ba: [82.0, 73.0, 83.0, 84.0, 72.8, 86.0, 65.8, 95.8, 95.3], auc: [91.5, 86.0, 92.6, 93.5, 79.3, 92.4, 74.1, 99.4, 99.3]},
  {id: 'rcer', kind: 'c', label: 'Subtask · RoboCerebra', info: '<b>Subtask completion</b> on RoboCerebra, a source with no training data.',
   ba: [73.3, 68.3, 73.8, 68.1, 67.1, 70.1, 56.2, 79.7, 71.5], auc: [83.4, 77.3, 82.6, 77.7, 75.4, 78.4, 60.6, 88.5, 80.9]},
  {sep: true},
  {id: 'wfb-id', kind: 'a', label: 'Anomaly · seen tasks', info: '<b>Execution anomaly</b>, WorldFailBench RoboTwin tasks seen in training.',
   ba: [75.2, 63.0, 67.3, 61.0, 53.2, 66.7, 49.8, 82.3, 80.6], auc: [83.7, 85.3, 79.4, 70.1, 69.0, 78.8, 59.0, 90.4, 90.6]},
  {id: 'rdojo', kind: 'a', label: 'Anomaly · RoboDojo unseen tasks', info: '<b>Execution anomaly</b> on four RoboDojo tasks never seen in training.',
   ba: [67.2, 52.0, 61.7, 55.2, 52.3, 61.5, 49.8, 79.2, 76.5], auc: [74.6, 56.3, 75.2, 59.6, 72.7, 72.9, 54.6, 88.3, 86.4]},
  {id: 'wfb-un', kind: 'a', label: 'Anomaly · WFB-RT unseen tasks', info: '<b>Execution anomaly</b>, WorldFailBench RoboTwin tasks never seen in training.',
   ba: [88.0, 57.1, 69.6, 62.3, 50.0, 80.4, 47.3, 89.0, 94.1], auc: [93.1, 71.6, 90.1, 80.9, 63.3, 85.5, 55.4, 92.1, 94.7]},
  {id: 'wfb-lib', kind: 'a', label: 'Anomaly · WFB-LIBERO', info: '<b>Execution anomaly</b> on LIBERO rollouts, a source with no training data.', rm: true,
   ba: [79.5, 69.1, 69.1, 68.8, 58.5, 65.6, 58.7, 84.3, 84.4], auc: [88.3, 78.3, 79.0, 70.9, 74.2, 76.0, 63.3, 92.2, 92.1]},
];
let cur = 'sub-id', metric = 'ba';
const chips = document.getElementById('setChips');
SETS.forEach(s => {
  if (s.sep) { const d = document.createElement('span'); d.className = 'chip-sep'; chips.appendChild(d); return; }
  const b = document.createElement('button');
  b.className = 'chip'; b.dataset.id = s.id;
  b.innerHTML = `<span class="k ${s.kind}"></span>${s.label}`;
  b.onclick = () => { cur = s.id; draw(); };
  chips.appendChild(b);
});
document.querySelectorAll('#metricSeg button').forEach(b => b.onclick = () => {
  metric = b.dataset.m;
  document.querySelectorAll('#metricSeg button').forEach(x => x.classList.toggle('on', x === b));
  draw();
});

const bars = document.getElementById('bars');
const LO = 40, HI = 100; // axis range in %
const rows = MODELS.map(([n, lat, cls]) => {
  const r = document.createElement('div');
  r.className = 'row' + (cls ? ' ' + cls : '') + (cls === 'base' ? ' sep' : '');
  r.innerHTML = `<div class="name">${n}</div><div class="track"><div class="fill"></div><div class="val"></div></div><div class="lat">${lat < 0.1 ? (lat * 1000).toFixed(0) + ' ms' : lat.toFixed(2) + ' s'}</div>`;
  bars.appendChild(r);
  return r;
});
const axis = document.createElement('div');
axis.className = 'axis';
axis.innerHTML = `<div></div><div class="ticks">${[40, 50, 60, 70, 80, 90, 100].map(v => `<span>${v}</span>`).join('')}</div><div style="text-align:right">latency</div>`;
bars.appendChild(axis);

function draw() {
  const s = SETS.find(x => x.id === cur);
  chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.id === cur));
  document.getElementById('setInfo').innerHTML = s.info;
  const vals = s[metric];
  const best = Math.max(...vals);
  rows.forEach((r, i) => {
    const v = vals[i];
    const w = Math.max(0, (v - LO) / (HI - LO)) * 100;
    r.querySelector('.fill').style.width = w + '%';
    const val = r.querySelector('.val');
    val.style.left = w + '%';
    val.textContent = v.toFixed(1) + (s.rm && i === 5 ? ' ‡' : '') + (v === best ? '  best' : '');
  });
}
let resultsShown = false;
document.getElementById('setInfo').innerHTML = SETS[0].info;
chips.querySelector('.chip').classList.add('on');
const _draw = draw;
draw = function () { if (resultsShown) _draw(); };
onceVisible(document.getElementById('results'), () => { resultsShown = true; setTimeout(_draw, 250); }, 0.3);

/* ---------- generic reveal ---------- */
document.querySelectorAll('[data-reveal]').forEach(n => onceVisible(n, () => n.classList.add('shown'), 0.2));

/* ---------- 04: play the clip, pull out the frames Glancer reads ---------- */
const GEX = [
  {id: 'g_cup', kind: 'c', tab: 'Cup on plate', head: '“Place the drinking cup onto the ceramic plate.”',
   key: 3.14, caps: [-1.5, -1.0, -0.5, 0], p: 'p > 0.99', note: 'complete — 0.9 s earlier, p < 0.01', aspect: '4 / 3'},
  {id: 'g_tblock', kind: 'c', tab: 'T-block', head: '“Place the blue T-shaped block on the left side.”',
   key: 3.3, caps: [-1.5, -1.0, -0.5, 0], p: 'p = 0.999', note: 'complete'},
  {id: 'g_cover', kind: 'a', tab: 'Cup slips', head: 'Held-out task: cover blocks.',
   key: 3.3, caps: [-1.75, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0], p: 'p = 0.99', note: 'the cup slips out of the gripper'},
  {id: 'g_pickup', kind: 'a', tab: 'Bottle falls', head: 'Held-out task: general pickup.',
   key: 3.3, caps: [-1.75, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0], p: 'p = 0.99', note: 'the bottle slips and falls over'},
];
const gv = document.getElementById('gVideo'), gBox = document.getElementById('gVideoBox');
const gStrip = document.getElementById('gStrip'), gStage = document.querySelector('.g-stage');
const gTabs = document.getElementById('gTabs');
let gi = 0, gRun = 0, gAuto = true, gStarted = false;
GEX.forEach((e, i) => {
  const b = document.createElement('button');
  b.className = 'chip g-chip'; b.innerHTML = `<span class="k ${e.kind}"></span>${e.tab}<i class="prog"></i>`;
  b.onclick = () => play(i);
  gTabs.appendChild(b);
});
const finder = document.createElement('div'); finder.className = 'finder'; gBox.appendChild(finder);
const gChip = document.createElement('div'); gChip.className = 'vchip'; gBox.appendChild(gChip);

function play(i) {
  const run = ++gRun, e = GEX[i]; gi = i;
  gTabs.querySelectorAll('.chip').forEach((c, j) => { c.classList.toggle('on', j === i); const pb = c.querySelector('.prog'); if (pb) pb.style.width = '0'; });
  const kind = document.getElementById('gKind');
  kind.className = 'g-kind mono ' + e.kind;
  kind.textContent = e.kind === 'c' ? 'Subtask complete?  ·  4 frames, 0.5 s apart' : 'Gone wrong?  ·  8 frames, 0.25 s apart';
  document.getElementById('gHead').textContent = e.head;
  const P = document.getElementById('gP'); P.className = 'g-p mono ' + e.kind; P.textContent = e.p;
  document.getElementById('gNote').textContent = e.note;
  const verdict = document.getElementById('gVerdict'); verdict.classList.remove('in');
  gBox.classList.remove('flag-c', 'flag-a'); gChip.className = 'vchip';
  gStrip.className = 'g-strip n' + e.caps.length; gStrip.innerHTML = '';
  const slots = e.caps.map((c, j) => {
    const s = document.createElement('div'); s.className = 'g-slot';
    s.innerHTML = `<img src="assets/strip/${e.id}_${j}.jpg" alt=""><span class="t">${c === 0 ? 't' : c.toFixed(2).replace(/0$/, '') + ' s'}</span>`;
    gStrip.appendChild(s); return s;
  });
  // start a bit before the first glance
  const t0 = Math.max(0, e.key + e.caps[0] - 1.2);
  gv.src = `assets/${e.id}.mp4`;
  gv.onloadedmetadata = () => { gv.currentTime = t0; gv.play().catch(() => {}); };
  let next = 0;
  const tick = () => {
    if (run !== gRun) return;
    const t = gv.currentTime;
    document.getElementById('gClock').textContent = `t = ${(t - e.key).toFixed(1)} s`;
    while (next < e.caps.length && t >= e.key + e.caps[next] - 0.001) { fly(slots[next], next === e.caps.length - 1); next++; }
    if (next >= e.caps.length || t >= e.key) {
      while (next < e.caps.length) { fly(slots[next], false); next++; }
      gv.pause();
      gBox.classList.add(e.kind === 'c' ? 'flag-c' : 'flag-a');
      gChip.className = 'vchip show ' + (e.kind === 'c' ? 'done' : 'anom');
      gChip.innerHTML = (e.kind === 'c' ? '<b>✓ Done</b>' : '<b>Gone wrong</b>') + '<span>' + e.p + '</span>';
      setTimeout(() => { if (run === gRun) verdict.classList.add('in'); }, 350);
      const HOLD = 4200, t0h = performance.now();
      const bar = gTabs.querySelectorAll('.chip')[i].querySelector('.prog');
      const hold = () => {
        if (run !== gRun) return;
        const u = Math.min(1, (performance.now() - t0h) / HOLD);
        if (bar) bar.style.width = (u * 100) + '%';
        if (u < 1) requestAnimationFrame(hold); else play((i + 1) % GEX.length);
      };
      requestAnimationFrame(hold);
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function fly(slot, last) {
  // Light touch: the video keeps playing untouched. A thin viewfinder blinks on the
  // video frame, and a slot-sized thumbnail slides out from the video's right edge.
  const img = slot.querySelector('img');
  if (reduced) { img.classList.add('in'); return; }
  finder.animate([{opacity: 1}, {opacity: 0}], {duration: 380, easing: 'ease-out'});
  const sr = gStage.getBoundingClientRect(), vr = gBox.getBoundingClientRect(), tr = slot.getBoundingClientRect();
  const f = document.createElement('img'); f.src = img.src; f.className = 'g-flyer';
  const x0 = vr.right - sr.left + 6, y0 = vr.top - sr.top + vr.height / 2 - tr.height / 2;
  Object.assign(f.style, {left: x0 + 'px', top: y0 + 'px', width: tr.width + 'px', height: tr.height + 'px'});
  gStage.appendChild(f);
  const dx = tr.left - sr.left - x0, dy = tr.top - sr.top - y0;
  f.animate([
    {transform: 'translate(0,0) scale(.6)', opacity: 0},
    {transform: 'translate(0,0) scale(.85)', opacity: 1, offset: .25},
    {transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1},
  ], {duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards'}).onfinish = () => { img.classList.add('in'); f.remove(); };
}
onceVisible(document.getElementById('glance'), () => { gStarted = true; play(0); }, 0.35);

/* =========================================================
   01  Query format: frames slide onto the ruler
   ========================================================= */
(() => {
  const Q = {
    c: {offs: [-1.5, -1.0, -0.5, 0], img: i => `assets/strip/g_tblock_${i}.jpg`, win: '4 frames · 0.5 s apart',
        ctx: [['task', 'the full instruction'], ['done', 'subtasks finished so far'], ['now', '“Place the blue T-shaped block on the left side.”']],
        p: 'p = 0.999', act: 'p ≥ τ → the brain moves to the next subtask'},
    a: {offs: [-1.75, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0], img: i => `assets/strip/g_cover_${i}.jpg`, win: '8 frames · 0.25 s apart',
        ctx: [['task', 'the instruction only, here “cover blocks”']],
        p: 'p = 0.99', act: 'p ≥ τ, two checks in a row → the brain plans a recovery'},
  };
  const X = off => 6 + (2 + off) / 2 * 88;                 // % across the ruler
  const axis = document.getElementById('qAxis'), frames = document.getElementById('qFrames');
  const ruler = document.getElementById('qRuler'), seg = document.getElementById('qSeg');
  const ticks = [];
  for (let i = 0; i <= 16; i++) {
    const off = -2 + i * 0.125, x = X(off) * 10, big = i % 2 === 0;
    ticks.push({off, n: el('line', {x1: x, x2: x, y1: big ? 8 : 16, y2: 32, class: 'tk'}, axis)});
  }
  el('line', {x1: X(-2) * 10, x2: X(0) * 10, y1: 32, y2: 32, class: 'tk'}, axis);
  let cur = null, auto = true, timer = 0;
  function show(k) {
    if (k === cur) return; cur = k; const q = Q[k];
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    ruler.classList.toggle('a', k === 'a');
    ticks.forEach(t => t.n.classList.toggle('sel', q.offs.includes(t.off)));
    document.getElementById('qWin').textContent = q.win;
    frames.querySelectorAll('.q-fr').forEach(f => { f.classList.add('gone'); setTimeout(() => f.remove(), 500); });
    q.offs.forEach((off, i) => {
      const f = document.createElement('div'); f.className = 'q-fr gone';
      const gap = frames.clientWidth * 0.88 * (q.offs.length === 8 ? 0.125 : 0.25);
      f.style.height = Math.min(84, gap * 0.94 / 1.5) + 'px';
      f.style.left = X(0) + '%'; f.style.zIndex = 10 + i;
      f.innerHTML = `<img src="${q.img(i)}" alt="">`;
      frames.appendChild(f);
      setTimeout(() => { f.classList.remove('gone'); f.style.left = X(off) + '%'; }, 80 + (q.offs.length - 1 - i) * 70);
    });
    document.getElementById('qCtx').innerHTML = q.ctx.map(([a, b]) => `<span class="ctx-line"><span class="ctx-k">${a}</span>${b}</span>`).join('');
    const P = document.getElementById('qP'); P.textContent = q.p; P.classList.remove('tick'); void P.offsetWidth; P.classList.add('tick');
    document.getElementById('qOut').classList.toggle('a', k === 'a');
    document.getElementById('qAct').textContent = q.act;
  }
  seg.querySelectorAll('button').forEach(b => b.onclick = () => { auto = false; clearInterval(timer); show(b.dataset.k); });
  show('c');
  onceVisible(ruler, () => { timer = setInterval(() => { if (auto) show(cur === 'c' ? 'a' : 'c'); }, 5000); });
})();

/* =========================================================
   02  Failure types: share of events (all 50,817 events)
   ========================================================= */
(() => {
  const T = [   // id, name, count, q1, median, q3 (s), example
    ['missed_grasp', 'Missed grasp', 19158, 2.0, 3.6, 5.8, 'The gripper closes on the bread but does not lift it.'],
    ['unintended_contact', 'Unintended contact', 13676, 1.0, 1.6, 3.0, 'Pressing the controls pushes the whole oven to the right.'],
    ['slip_or_drop', 'Slip or drop', 6714, 0.6, 0.9, 1.6, 'The bread slips out and falls outside the skillet.'],
    ['misalignment', 'Misalignment', 5655, 1.6, 2.4, 5.0, 'The second slice lies across the slots instead of in one.'],
    ['other', 'Other', 3079, 1.6, 3.2, 8.91, 'The liquid spills onto the table.'],
    ['premature_release', 'Premature release', 2535, 0.64, 0.96, 1.4, 'The gripper opens before the blue block is on the green one.'],
  ];
  const box = document.getElementById('ftypes');
  box.innerHTML = T.map(([id, name, n, , , , cap]) => `
    <div class="ft"><div class="ft-img"><img src="assets/ftypes/${id}.jpg" alt="${name}" loading="lazy"></div>
      <div class="ft-name">${name}<span class="mono">${(100 * n / 50817).toFixed(1)}% of events</span></div>
      <p class="ft-cap">${cap}</p></div>`).join('');
  onceVisible(box, () => box.classList.add('shown'), 0.2);
})();

/* =========================================================
   05  LoadTrain: judges compared at their test setting; check-rate ablation
   ========================================================= */
(() => {
  const RATE = {10: 41, 5: 36, 2: 21, 1: 6};                  // k = 2, Tab. LoadTrain
  const ROWS = [
    {n: 'Oracle trigger', v: 50, l: '—', c: 'ref'},
    {n: 'Fixed timer', v: 37, l: '—', c: 'ref'},
    {n: 'GPT-6 Astra, every 3 s', v: 0, l: '6230', c: 'api'},
    {n: 'Qwen3.8-27B', v: 15, l: '150'},
    {n: 'Robometer', v: 22, l: '121'},
    {n: 'JEV-27B-VL', v: 23, l: '227'},
    {n: 'Qwen3.5-4B (base)', v: 26, l: '67'},
    {n: 'Valen-4B', v: 38, l: '258'},
    {n: 'Glancer', v: 41, l: '67', c: 'ours sep', id: 'ltOurs'},
  ];
  const bars = document.getElementById('ltBars');
  bars.innerHTML = ROWS.map(r => `<div class="lb ${r.c || ''}" ${r.id ? `id="${r.id}"` : ''}><span class="n">${r.n}</span>
     <span class="tr"><i class="f"></i><span class="v">${r.v}</span></span><span class="l">${r.l === '—' ? '' : r.l + ' ms'}</span></div>`).join('');
  const setBar = (row, v) => { row.querySelector('.f').style.width = (2 * v) + '%'; const t = row.querySelector('.v'); t.style.left = (2 * v) + '%'; t.textContent = v; };
  onceVisible(bars, () => bars.querySelectorAll('.lb').forEach((r, i) => setBar(r, ROWS[i].v)), 0.3);

  // check-rate ablation: Glancer only, k = 2 (Tab. LoadTrain)
  const rate = document.getElementById('ltRate');
  rate.innerHTML = [[10, 41], [5, 36], [2, 21], [1, 6]].map(([h, v]) =>
    `<div class="rb${h === 10 ? ' top' : ''}"><span class="n mono">${h} Hz</span><span class="tr"><i class="f" style="--w:${2 * v}%"></i><span class="v mono" style="--w:${2 * v}%">${v}/50</span></span></div>`).join('');
  onceVisible(rate, () => rate.classList.add('shown'), 0.4);
})();

/* =========================================================
   05  CaP-X bars
   ========================================================= */
(() => {
  const G = [['Stack', [['Open loop', 75, 'none'], ['Valen-4B (0.5)', 73, ''], ['Glancer (0.8)', 86, 'ours']]],
             ['Restack', [['Open loop', 0, 'none'], ['Valen-4B (0.5)', 7, ''], ['Glancer (0.8)', 22, 'ours']]]];
  const box = document.getElementById('capBars');
  box.innerHTML = G.map(([t, rows]) => `<div class="cap-g"><div class="cap-t">${t}</div>${rows.map(([n, v, c]) =>
    `<div class="cap-r ${c}" data-v="${v}"><span>${n}</span><span class="tr"><i class="f"></i><span class="v">${v}</span></span></div>`).join('')}</div>`).join('');
  onceVisible(box, () => box.querySelectorAll('.cap-r').forEach(r => {
    const v = +r.dataset.v; r.querySelector('.f').style.width = v + '%'; r.querySelector('.v').style.left = v + '%'; }), 0.3);
})();

/* =========================================================
   06  Real robot: severe failures caught vs false alarms
   ========================================================= */
fetch('data/realrobot_fa.json').then(r => r.json()).then(D => {
  const svg = document.getElementById('faSvg');
  const L = 52, R = 540, T = 16, B = 318, N = 126;
  const sx = n => L + (R - L) * Math.sqrt(n / N), sy = s => B - (B - T) * s / 27;
  const g = el('g', {class: 'grid'}, svg), ax = el('g', {class: 'ax'}, svg);
  [0, 1, 5, 10, 25, 50, 100].forEach(p => { const x = sx(p / 100 * N);
    el('line', {x1: x, x2: x, y1: T, y2: B}, g); el('text', {x, y: B + 16, 'text-anchor': 'middle'}, ax).textContent = p + '%'; });
  [0, 9, 18, 27].forEach(s => { const y = sy(s);
    el('line', {x1: L, x2: R, y1: y, y2: y}, g); el('text', {x: L - 8, y: y + 4, 'text-anchor': 'end'}, ax).textContent = s; });
  el('text', {x: (L + R) / 2, y: B + 36, 'text-anchor': 'middle', class: 'axt'}, svg).textContent = 'failure-free rollouts with a false alarm (of 126)';
  el('text', {x: 14, y: (T + B) / 2, 'text-anchor': 'middle', class: 'axt', transform: `rotate(-90 14 ${(T + B) / 2})`}, svg).textContent = 'severe failures caught (of 27)';
  const clip = el('clipPath', {id: 'faClip'}, el('defs', {}, svg));
  const cr = el('rect', {x: 0, y: 0, width: 0, height: 360}, clip);
  const M = [['base', 'Qwen3.5-4B (base)', '#D5D3CC', '4 3'], ['robometer', 'Robometer', '#C2B9A3', ''], ['valen', 'Valen-4B', '#B8B6AE', '2 3'],
             ['qwen', 'Qwen3.8-27B', '#9A9993', ''], ['autotrust', 'JEV-27B-VL', '#6E6C66', ''], ['glancer', 'Glancer (ours)', '#3949AB', '']];
  const curves = el('g', {'clip-path': 'url(#faClip)'}, svg);
  M.forEach(([k, name, col, dash]) => {
    const p = D[k].pts; let d = `M${sx(p[0][0])},${sy(p[0][1])}`;
    for (let i = 1; i < p.length; i++) d += ` H${sx(p[i][0])} V${sy(p[i][1])}`;
    el('path', {d, class: 'cv' + (k === 'glancer' ? ' ours' : ''), stroke: col, 'stroke-dasharray': dash}, curves);
  });
  // 24/27 comparison
  const y24 = sy(24), xa = sx(3), xb = sx(49);
  const ann = el('g', {opacity: 0, style: 'transition: opacity .6s'}, svg);
  el('line', {x1: xa, x2: xb, y1: y24, y2: y24, stroke: '#16181D', 'stroke-width': 1, 'stroke-dasharray': '3 3'}, ann);
  el('circle', {cx: xa, cy: y24, r: 5, fill: '#3949AB', stroke: '#fff', 'stroke-width': 2}, ann);
  el('circle', {cx: xb, cy: y24, r: 4.5, fill: '#6E6C66', stroke: '#fff', 'stroke-width': 2}, ann);
  el('text', {x: xa - 6, y: y24 - 10, 'text-anchor': 'middle', class: 'mk', fill: '#3949AB', 'font-weight': 600}, ann).textContent = '2.4%';
  el('text', {x: xb + 10, y: y24 + 4, 'text-anchor': 'start', class: 'mk', fill: '#6E6C66', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke'}, ann).textContent = '38.9% · JEV-27B-VL';
  document.getElementById('faLegend').innerHTML = M.slice().reverse().map(([k, n, c, d]) =>
    `<span class="${k === 'glancer' ? 'ours' : ''}"><i style="background:${d ? `repeating-linear-gradient(90deg,${c} 0 3px,transparent 3px 6px)` : c};${k === 'glancer' ? 'height:3px' : ''}"></i>${n}</span>`).join('');
  onceVisible(svg, () => {
    const t0 = performance.now();
    const step = now => { const u = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - u, 3);
      cr.setAttribute('width', 560 * e); if (u < 1) requestAnimationFrame(step); else ann.setAttribute('opacity', 1); };
    requestAnimationFrame(step);
  }, 0.3);
});

/* ---------- BibTeX copy ---------- */
document.getElementById('bibCopy').onclick = e => {
  navigator.clipboard.writeText(document.getElementById('bibText').textContent).then(() => {
    e.target.textContent = 'copied'; setTimeout(() => e.target.textContent = 'copy', 1500); });
};

/* =========================================================
   03b ROC curves (paper Fig. ROC data, envelope on a 161-point FPR grid)
   ========================================================= */
fetch('data/roc.json').then(r => r.json()).then(D => {
  const NAME = {main: 'Glancer', typesafe: 'TypeSafe Jev 1.14', autotrust: 'JEV-27B-VL', qwen: 'Qwen3.8-27B',
                gemini: 'Gemini Decision', valen: 'Valen-4B', robometer: 'Robometer', robometer_full: 'Robometer, full subtask history'};
  const COL = {main: '#3949AB', typesafe: '#D08A55', autotrust: '#6FA58A', qwen: '#C9A54A',
               gemini: '#C98AA6', valen: '#8E86C2', robometer: '#9A8569', robometer_full: '#9A8569'};
  const grid = document.getElementById('rocGrid');
  const S = 240, L = 30, T = 8, W = S - L - 8, H = 200;
  const sx = f => L + W * f, sy = t => T + H * (1 - t);
  const panels = D.panels.map(P => {
    const box = document.createElement('div'); box.className = 'roc-p';
    box.innerHTML = `<p class="t"><b>${P.sub}</b> · n = ${P.n}</p>`;
    const svg = el('svg', {viewBox: `0 0 ${S} ${T + H + 24}`}); box.appendChild(svg); grid.appendChild(box);
    const gl = el('g', {class: 'gl'}, svg), ax = el('g', {class: 'ax'}, svg);
    [0, .5, 1].forEach(v => {
      el('line', {x1: sx(v), x2: sx(v), y1: T, y2: T + H}, gl); el('line', {x1: L, x2: L + W, y1: sy(v), y2: sy(v)}, gl);
      el('text', {x: sx(v), y: T + H + 14, 'text-anchor': 'middle'}, ax).textContent = v * 100;
      el('text', {x: L - 5, y: sy(v) + 3.5, 'text-anchor': 'end'}, ax).textContent = v * 100;
    });
    el('line', {x1: sx(0), y1: sy(0), x2: sx(1), y2: sy(1), class: 'diag'}, svg);
    // band
    const b = P.band; let bd = `M${sx(b.g[0])},${sy(b.hi[0])}`;
    b.g.forEach((g, i) => bd += ` L${sx(g)},${sy(b.hi[i])}`);
    for (let i = b.g.length - 1; i >= 0; i--) bd += ` L${sx(b.g[i])},${sy(b.lo[i])}`;
    el('path', {d: bd + 'Z', class: 'band'}, svg);
    const order = Object.keys(P.models).filter(m => m !== 'main').concat('main');
    const paths = [];
    order.forEach(m => {
      const tp = P.models[m].tpr; let d = `M${sx(0)},${sy(tp[0])}`;
      D.grid.forEach((f, i) => { if (i) d += ` H${sx(f).toFixed(1)} V${sy(tp[i]).toFixed(1)}`; });
      const p = el('path', {d, class: 'cv ' + m, stroke: COL[m], 'data-m': m}, svg); paths.push(p);
    });
    order.forEach(m => { const [fa, rc] = P.models[m].op;
      el('circle', {cx: sx(fa), cy: sy(rc), r: m === 'main' ? 4.5 : 3.5, fill: COL[m], class: 'op', 'data-m': m}, svg); });
    // gain arrow at TypeSafe's false-positive rate
    const [gf, g0, g1] = P.gain, gx = sx(gf), ga = el('g', {class: 'gain'}, svg);
    el('line', {x1: gx, x2: gx, y1: sy(g0) - 5, y2: sy(g1) + 6, stroke: '#16181D', 'stroke-width': 1.2}, ga);
    el('path', {d: `M${gx - 3.5},${sy(g1) + 8} L${gx},${sy(g1) + 2} L${gx + 3.5},${sy(g1) + 8}Z`, fill: '#16181D'}, ga);
    el('text', {x: gx + 6, y: (sy(g0) + sy(g1)) / 2 + 4}, ga).textContent = P.gainLabel;
    // AUROC of Glancer, bottom right
    const at = el('text', {x: L + W - 2, y: T + H - 8, 'text-anchor': 'end', class: 'auc', fill: '#3949AB'}, svg);
    at.textContent = `AUROC ${P.models.main.auc.toFixed(1)}`;
    return {box, paths};
  });
  // legend + hover highlight
  const leg = document.getElementById('rocLegend');
  // ordered by mean AUROC over the four panels
  ['main', 'typesafe', 'autotrust', 'robometer', 'gemini', 'qwen', 'valen'].forEach(m => {
    const s = document.createElement('span'); if (m === 'main') s.className = 'main';
    s.innerHTML = m === 'robometer' ? `<i style="background:${COL[m]}"></i><i class="dash" style="color:${COL[m]}"></i>${NAME[m]}` : `<i style="background:${COL[m]}"></i>${NAME[m]}`;
    s.onmouseenter = () => { grid.classList.add('hl'); grid.querySelectorAll('[data-m]').forEach(n => n.classList.toggle('on', n.dataset.m === m || n.dataset.m === m + '_full')); };
    s.onmouseleave = () => grid.classList.remove('hl');
    leg.appendChild(s);
  });
  // draw-in animation: baselines first, then Glancer, then band, dots, arrow
  onceVisible(grid, () => panels.forEach(({box, paths}, k) => {
    paths.forEach((p, i) => {
      const len = p.getTotalLength(), main = p.classList.contains('main');
      if (p.classList.contains('robometer_full')) { setTimeout(() => p.classList.add('in'), (k * 0.12 + 0.5) * 1000); return; }
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = `stroke-dashoffset ${main ? 1.4 : 1.0}s cubic-bezier(.3,.6,.2,1) ${k * 0.12 + (main ? 0.7 : i * 0.06)}s, opacity .25s, stroke-width .25s`;
      p.style.strokeDashoffset = 0;
    });
    setTimeout(() => box.classList.add('drawn'), 1900 + k * 120);
  }), 0.25);
});

/* =========================================================
   05  Recorded loop clips with timed overlays (times from the clip JSONs)
   ========================================================= */
const chipOn = (box, cls, html) => { let c = box.querySelector('.vchip'); if (!c) { c = document.createElement('div'); box.appendChild(c); }
  c.className = 'vchip show ' + cls; c.innerHTML = html; };
const chipOff = box => { const c = box.querySelector('.vchip'); if (c) c.className = 'vchip'; };
(() => {   // LoadTrain pair, played in sync
  const b1 = document.getElementById('ltV1'), b2 = document.getElementById('ltV2');
  const v1 = b1.querySelector('video'), v2 = b2.querySelector('video');
  const E1 = [[5.474, () => chipOn(b1, 'done', '<b>Release</b><span>p = 0.82</span>')], [5.85, () => { b1.classList.add('ok'); chipOn(b1, 'done', '<b>In a red wagon</b><span>p = 0.82</span>'); }]];
  const E2 = [[6.66, () => chipOn(b2, '', '<b>Release</b><span>too late</span>')], [7.4, () => { b2.classList.add('bad'); chipOn(b2, 'anom', '<b>Too late</b><span>all three wagons have passed</span>'); }]];
  let i1 = 0, i2 = 0;
  const reset = () => { i1 = i2 = 0; [b1, b2].forEach(b => { b.classList.remove('ok', 'bad'); chipOff(b); }); };
  const tick = () => {
    while (i1 < E1.length && v1.currentTime >= E1[i1][0]) E1[i1++][1]();
    while (i2 < E2.length && v2.currentTime >= E2[i2][0]) E2[i2++][1]();
    if (Math.abs(v2.currentTime - v1.currentTime) > 0.15) v2.currentTime = v1.currentTime;
    requestAnimationFrame(tick);
  };
  v1.addEventListener('ended', () => setTimeout(() => { reset(); v1.currentTime = 0; v2.currentTime = 0; v1.play(); v2.play(); }, 1200));
  v2.addEventListener('ended', () => {});
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { v1.play(); v2.play(); } else { v1.pause(); v2.pause(); }
  }), {threshold: 0.4}).observe(b1);
  requestAnimationFrame(tick);
})();
(() => {   // CaP-X: Restack r93, Stack r72
  const C = [
    {src: 'assets/loop/cx_restack-r93.mp4', poster: 'assets/loop/cx_restack-r93.jpg', alarm: 2.125, p: '0.90', ok: 10.375,
     cap: 'Restack, test episode 93. The arm knocks over the stack; Glancer raises an alarm and Astra rewrites the program once. Red ends up on green.'},
    {src: 'assets/loop/cx_stack-r72.mp4', poster: 'assets/loop/cx_stack-r72.jpg', alarm: 5.625, p: '0.98', ok: 10.75,
     cap: 'Stack, test episode 72. The red cube slips out of the gripper; Glancer raises an alarm and Astra rewrites the program to grasp it again.'},
  ];
  const box = document.getElementById('cxBox'), v = document.getElementById('cxV'), tabs = document.getElementById('cxTabs');
  let cur = 0, st = 0, auto = true, visible = false;
  function load(i) {
    cur = i; st = 0; const c = C[i];
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
    box.classList.remove('alarm', 'ok'); chipOff(box);
    v.src = c.src; v.poster = c.poster; document.getElementById('cxCap').textContent = c.cap;
    if (visible) v.play();
  }
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => { auto = false; load(+b.dataset.i); });
  const tick = () => {
    const c = C[cur], t = v.currentTime;
    if (st === 0 && t >= c.alarm) { st = 1; box.classList.add('alarm'); chipOn(box, 'anom', `<b>Gone wrong · p = ${c.p}</b><span>Astra rewrites the program</span>`); }
    if (st === 1 && t >= c.alarm + 1.6) { st = 2; box.classList.remove('alarm'); chipOff(box); }
    if (st === 2 && t >= c.ok) { st = 3; box.classList.add('ok'); chipOn(box, 'done', '<b>✓ Task done</b><span>after 1 rewrite</span>'); }
    requestAnimationFrame(tick);
  };
  v.addEventListener('ended', () => setTimeout(() => { if (auto) load((cur + 1) % C.length); else { load(cur); } }, 1400));
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; visible ? v.play() : v.pause(); }), {threshold: 0.4}).observe(box);
  load(0); requestAnimationFrame(tick);
})();

/* =========================================================
   06  Real-robot examples: four checks around each failure
   (frames + Glancer anomaly scores from figures/src/plot_real_robot_examples.py)
   ========================================================= */
(() => {
  const ROWS = [
    ['Luminol experiment', 'The beaker drops and spills', 'lumina', 29.36, [[28.5, 0.01], [29.0, 0.07], [29.5, 0.99], [30.0, 1.00]],
      {'29.5': [305, 272, 565, 380], '30.0': [195, 268, 585, 405]}],
    ['Toast bread', 'The toast falls onto the table', 'toast', 31.09, [[30.5, 0.03], [31.0, 0.85], [31.5, 0.98], [32.0, 0.98]],
      {'31.5': [328, 243, 448, 314], '32.0': [328, 243, 448, 314]}],
    ['Get a drink', 'The cup slips out of the gripper', 'water', 14.86, [[14.0, 0.22], [14.5, 0.32], [15.0, 0.97], [15.5, 1.00]],
      {'15.0': [114, 162, 196, 224], '15.5': [112, 162, 192, 226]}],
  ];
  const TAU = 0.95, box = document.getElementById('rxRows');
  box.innerHTML = ROWS.map(([task, what, key, tf, checks, boxes]) => `
    <div class="rx-row">
      <div class="rx-task"><b>${task}</b><span>${what}</span></div>
      <div class="rx-strip">${checks.map(([t, sc], j) => {
        const dt = t - tf, alarm = j === checks.length - 1, hi = sc >= TAU, k = t.toFixed(1), bb = boxes[k];
        return `${j === 2 ? '<div class="rx-onset" aria-hidden="true"><i></i><span>failure</span></div>' : ''}
        <div class="rx-cell${alarm ? ' alarm' : ''}${hi ? ' hi' : ''}" style="--d:${j * 0.35}s">
          <div class="rx-img"><img src="assets/real/${key}_${k}.jpg" alt="" loading="lazy">
            ${bb ? `<span class="rx-bb" style="left:${bb[0] / 6.4}%;top:${bb[1] / 4.8}%;width:${(bb[2] - bb[0]) / 6.4}%;height:${(bb[3] - bb[1]) / 4.8}%"></span>` : ''}
            ${alarm ? '<span class="rx-chip">Alarm</span>' : ''}</div>
          <div class="rx-meta mono"><span>${dt < 0 ? '−' : '+'}${Math.abs(dt).toFixed(1)} s</span><span class="rx-sc">${sc.toFixed(2)}</span></div>
          <div class="rx-meter"><i style="--w:${sc * 100}%"></i><b style="left:${TAU * 100}%"></b></div>
        </div>`;
      }).join('')}</div>
    </div>`).join('');
  box.querySelectorAll('.rx-row').forEach(r => onceVisible(r, () => r.classList.add('shown'), 0.35));
})();
