/* always start from the top on refresh (Chrome restores the old scroll position otherwise) */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
scrollTo(0, 0);
addEventListener('pageshow', () => scrollTo(0, 0));
/* Koinz case study — the travelling K, live faces, pinned "Endless ideas", live prototype rows */
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);

/* ---------- characters (eyeless image + live face from the Figma rig) ---------- */
const C = window.CHARS || {};
for (const k in C) if (!C[k].img.startsWith('/')) C[k].img = '/' + C[k].img;
const HERO_FACE = `<svg width="267" height="208" viewBox="0 0 267 208" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="mm__ID__"><path d="M111.117 135.368C111.117 132.611 113.351 130.377 116.107 130.377H150.573C153.329 130.377 155.564 132.611 155.564 135.368C155.564 145.703 147.185 154.082 136.849 154.082H129.831C119.496 154.082 111.117 145.703 111.117 135.368Z"/></clipPath></defs><g><g id="eyeL"><ellipse cx="87.4119" cy="87.412" rx="23.7049" ry="25.9273" fill="#3A2314"/><ellipse cx="87.412" cy="87.412" rx="19.2603" ry="20.7418" fill="#120A06"/><circle cx="96.3014" cy="76.3003" r="7.40779" fill="white"/><circle cx="77.041" cy="98.5237" r="2.96312" fill="white"/></g><g id="eyeR"><ellipse cx="179.269" cy="87.4119" rx="23.7049" ry="25.9273" fill="#3A2314"/><ellipse cx="179.269" cy="87.4119" rx="19.2603" ry="20.7418" fill="#120A06"/><circle cx="188.158" cy="76.3003" r="7.40779" fill="white"/><circle cx="168.898" cy="98.5236" r="2.96312" fill="white"/></g><g id="mouth"><g clip-path="url(#mm__ID__)"><path d="M111.117 135.368C111.117 132.611 113.351 130.377 116.107 130.377H150.573C153.329 130.377 155.564 132.611 155.564 135.368C155.564 145.703 147.185 154.082 136.849 154.082H129.831C119.496 154.082 111.117 145.703 111.117 135.368Z" fill="#4A1A0C"/><ellipse cx="133.34" cy="152.601" rx="11.8525" ry="8.88935" fill="#F0716A"/></g></g></g></svg>`;
// the same happy face, scaled to each pose (face width in Figma / 267)
const happy = (img, pw, ph, rt, fw) => { const k = fw / 267; return { img, pw, ph, svg: HERO_FACE, rt: [[rt[0][0] * k, rt[0][1] * k, rt[0][2]], [rt[1][0] * k, rt[1][1] * k, rt[1][2]]] }; };
const A = '/case-study/assets/';
Object.assign(C, {
  hero: happy(A + 'k-hero.webp', 506, 506, [[0.9919, -0.1271, 150.86], [0.1271, 0.9919, 36.46]], 267),
  talk: happy(A + 'k-talk.webp', 418, 418, [[0.9919, -0.1271, 124.6217], [0.1271, 0.9919, 30.1166]], 221),
  offer: { img: A + 'k-offer.webp', pw: 686, ph: 700, svg: HERO_FACE, rt: [[1.298, -0.2012, 244.56], [0.2012, 1.298, 48.41]] },
  cheer: happy(A + 'k-cheer.webp', 416.11, 418, [[0.9879, -0.1553, 116.1494], [0.1553, 0.9879, 23.9455]], 243),
  event: happy(A + 'k-event.webp', 311.87, 418, [[0.9918, -0.1278, 101.2229], [0.1278, 0.9918, 117.6958]], 157),
  saudi: happy(A + 'k-saudi.webp', 300.44, 418, [[0.9862, -0.1656, 91.141], [0.1656, 0.9862, 59]], 178)
});
// preload only the poses this page uses (the prototype's own screens load inside each phone)
['hero', 'talk', 'offer', 'cheer', 'event', 'saudi', 'jump', 'cage0', 'cage1', 'cage2', 'cage3'].forEach(k => { if (C[k]) { const i = new Image(); i.src = C[k].img; } });
// a phone fades in only once its prototype has loaded and decoded its images
addEventListener('message', e => { if (e.data !== 'ready') return; document.querySelectorAll('.phone iframe').forEach(f => { if (f.contentWindow === e.source) f.closest('.phone').classList.add('ready'); }); });

let uid = 0;
const live = new Set();
function faceHTML(c, s) {
  const [[a, b, tx], [cc, d, ty]] = c.rt;
  return `<div class="face" style="transform:matrix(${a * s},${cc * s},${b * s},${d * s},${tx * s},${ty * s})">${c.svg.replace(/__ID__/g, ++uid)}</div>`;
}
function wireFace(el) {
  el.querySelectorAll('#eyeL,#eyeR').forEach(e => { e.removeAttribute('id'); e.classList.add('eye'); });
  el.querySelectorAll('#mouth').forEach(m => { m.removeAttribute('id'); m.classList.add('mouth'); });
  live.add(el);
}
// width-based; cages are 4 stacked lock states aligned on the cage, so switching only opens a lock
function makeChar(el, key, w) {
  const c = C[key]; if (!c) return;
  const s = w / c.pw, h = w * c.ph / c.pw;
  el.style.width = w + 'px'; el.style.height = h + 'px'; el.dataset.key = key;
  if (key.startsWith('cage')) {
    const base = C.cage0, sb = w / base.pw, st = +key.slice(4);
    el.style.backgroundImage = 'none'; el.style.width = w + 'px'; el.style.height = w * base.ph / base.pw + 'px';
    el.innerHTML = [0, 1, 2, 3].map(i => { const ci = C['cage' + i]; return `<div class="cl" style="left:${(base.rt[0][2] - ci.rt[0][2]) * sb}px;top:${(base.rt[1][2] - ci.rt[1][2]) * sb}px;width:${ci.pw * sb}px;height:${ci.ph * sb}px;background-image:url(${ci.img});opacity:${i === st ? 1 : 0}"></div>`; }).join('') + faceHTML(base, sb);
  } else {
    el.style.backgroundImage = `url(${c.img})`;
    el.innerHTML = faceHTML(c, s);
  }
  wireFace(el);
}
function setCage(el, st) { const ls = el.querySelectorAll('.cl'); if (!ls.length) return; ls[st].style.opacity = 1; setTimeout(() => ls.forEach((l, i) => { if (i !== st) l.style.opacity = 0; }), 200); el.dataset.key = 'cage' + st; }
const blink = el => el.querySelectorAll('.eye').forEach(e => { e.classList.remove('blink'); void e.getBBox(); e.classList.add('blink'); });
const look = (el, dx, dy) => el.querySelectorAll('.eye').forEach(e => e.style.transform = `translate(${dx}px,${dy}px)`);
const talk = (el, ms = 800) => { el.classList.add('talk'); setTimeout(() => el.classList.remove('talk'), ms); };
const onScreen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
setInterval(() => live.forEach(el => { if (onScreen(el) && Math.random() < .5) blink(el); }), 1800);
setInterval(() => live.forEach(el => { if (!onScreen(el)) return; const r = Math.random(); look(el, r < .33 ? -4 : r < .66 ? 4 : 0, Math.random() < .3 ? 2 : 0); }), 2400);
document.querySelectorAll('.ch[data-char]').forEach(el => makeChar(el, el.dataset.char, +el.dataset.w));

/* ---------- the travelling K: two layers so every change is a smooth crossfade (or a spin in "Endless ideas") ---------- */
const tk = $('tk'), tkin = $('tkin'), LA = [$('tkA'), $('tkB')];
const REF = 300; // built at 300px tall, scaled to each anchor
let front = 0, pose = null, tkc = LA[0];
// line every pose up by its face, so the face stays on the K's path while the pose changes
function faceShift(c) {
  const sw = +(/width="([\d.]+)"/.exec(c.svg) || [0, 0])[1]; if (!sw) return 0;
  const [[a, , tx], [cc]] = c.rt, fw = sw * Math.hypot(a, cc);
  return (c.pw / 2 - (tx + fw / 2)) * REF / c.ph;
}
function buildInto(el, key) { const c = key.startsWith('cage') ? C.cage0 : C[key]; makeChar(el, key, REF * c.pw / c.ph); el.style.translate = `calc(-50% + ${faceShift(c).toFixed(1)}px) 0`; }
tk.style.width = REF + 'px'; tk.style.height = REF + 'px';
let swapT = null;
function setPose(key, how) {
  if (key === pose) return;
  if (pose && pose.startsWith('cage') && key.startsWith('cage')) { setCage(tkc, +key.slice(4)); pose = key; talk(tkc, 500); return; }
  pose = key; clearTimeout(swapT);
  if (how === 'spin') {               // turn away, swap, turn back
    tkin.style.transition = 'transform .22s cubic-bezier(.5,0,.8,.4)'; tkin.style.transform = 'rotateY(90deg)';
    swapT = setTimeout(() => {
      buildInto(tkc, key); tkin.style.transition = 'transform .5s cubic-bezier(.2,1.5,.4,1)'; tkin.style.transform = 'rotateY(0deg)'; talk(tkc, 700); blink(tkc);
    }, 220);
    return;
  }
  tkin.style.transition = 'transform .3s ease'; tkin.style.transform = 'rotateY(0deg)'; // never get stuck mid-spin
  const next = LA[1 - front]; buildInto(next, key);
  next.classList.add('off'); void next.offsetWidth;
  next.classList.remove('off'); LA[front].classList.add('off');
  front = 1 - front; tkc = next; talk(tkc, 700); blink(tkc);
}
LA[1].classList.add('off');

let anchors = [], docH = 0, mobile = false, pinRange = [0, -1];
function layout() {
  mobile = innerWidth < 860;
  const vw = document.documentElement.clientWidth, vh = innerHeight, base = mobile ? 90 : Math.min(230, vw * .16);
  anchors = [];
  const pin = $('ideas'), pinTop = pin.getBoundingClientRect().top + scrollY, seg = (pin.offsetHeight - vh) / 5;
  document.querySelectorAll('[data-k]').forEach(el => {
    const r = el.getBoundingClientRect(), top = r.top + scrollY;
    let x = +el.dataset.kx * vw, y;
    if (el.dataset.kgap && !mobile) { const t = el.querySelector('.maptext').getBoundingClientRect(), ph = el.querySelector('.mapphones').getBoundingClientRect(); x = (t.right + ph.left) / 2; el._gap = ph.left - t.right; } else el._gap = 0; // sit in the gap between the text and the phone
    if (el.dataset.demo && !mobile) { const t = el.querySelector('.rtext').getBoundingClientRect(), ph = el.querySelector('.phones').getBoundingClientRect(); x = (t.right < ph.left ? (t.right + ph.left) : (ph.right + t.left)) / 2; }
    let isPin = el.dataset.pin != null, size = base * (+el.dataset.ks || 1);
    if (isPin) { y = pinTop + (+el.dataset.pin + .5) * seg + vh * .5; if (mobile) { x = vw * .5; size = base * 1.9; y -= vh * .02; } }
    else if (el.dataset.ky) y = top + r.height * +el.dataset.ky;
    else if (el.dataset.kyd && !mobile) y = top + r.height * +el.dataset.kyd; // desktop: park beside the heading
    else if (mobile) { y = top + 64; x = vw - 26; size = base * .62; } // phones: the K peeks in from the right edge, clear of the text
    else y = top + r.height * .5;
    if (mobile && el.dataset.ky) { size = base * (+el.dataset.ks || 1) * 1.2; }
    if (el._gap) size = Math.min(size, el._gap * .8); // never wider than the gap it sits in
    if (el.classList.contains('end')) { const h2 = el.querySelector('h2').getBoundingClientRect().top + scrollY; y = Math.min(y, h2 - size * .55 - 6); } // land just above the title
    anchors.push({ el, x, y, size, key: el.dataset.k, pin: isPin, spin: !!el.dataset.kspin });
  });
  anchors.sort((a, b) => a.y - b.y);
  pinRange = [pinTop + vh * .5, pinTop + pin.offsetHeight - vh * .5];
  // the first and last pinned stops sit exactly where the K locks to the screen, so it glides in and out with no jump
  { const ps = anchors.filter(q => q.pin), off = mobile ? -20 : 10; ps.forEach(q => q.py = q.y);
    if (ps.length) { ps[0].y = pinRange[0] + off; ps[ps.length - 1].y = pinRange[1] + off; } }
  $('track').style.height = '0px'; $('props').style.height = '0px';
  docH = document.querySelector('.end').getBoundingClientRect().bottom + scrollY;
  drawTrack();
  update(true);
}
function drawTrack() {
  const svg = $('track'); svg.setAttribute('height', docH); svg.style.height = docH + 'px'; svg.setAttribute('width', document.documentElement.clientWidth);
  // the pinned section keeps its first and last stop, joined by a straight line down the centre
  const pins = anchors.filter(a => a.pin), A = anchors.filter(a => !a.pin || a === pins[0] || a === pins[pins.length - 1]);
  if (A.length < 2) return;
  let d = `M ${A[0].x} ${A[0].y}`; const segs = [];
  for (let i = 0; i < A.length - 1; i++) {
    const p1 = A[i], p2 = A[i + 1], p0 = A[i - 1] || p1, p3 = A[i + 2] || p2, dy = p2.y - p1.y;
    if (p1.pin && p2.pin) { d += ` L ${p2.x} ${p2.y}`; segs.push([[p1.x, p1.y], [p1.x, p1.y], [p2.x, p2.y], [p2.x, p2.y]]); continue; }
    // pinned stops leave and arrive vertically, so the curve meets the straight centre line smoothly
    const c1 = p1.pin ? [p1.x, p1.y + dy / 3] : [p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6];
    const c2 = p2.pin ? [p2.x, p2.y - dy / 3] : [p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6];
    d += ` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2.x} ${p2.y}`; segs.push([[p1.x, p1.y], c1, c2, [p2.x, p2.y]]);
  }
  const path = $('trackPath'); path.setAttribute('d', d);
  // sample the path (y -> x) so the K always walks exactly on the line
  // computed straight from the curve maths (getPointAtLength on a 20,000px path froze the page for seconds)
  LUT = [];
  for (const [P0, P1, P2, P3] of segs) for (let i = 0; i <= 40; i++) {
    const t = i / 40, u = 1 - t, a0 = u * u * u, a1 = 3 * u * u * t, a2 = 3 * u * t * t, a3 = t * t * t;
    LUT.push([a0 * P0[1] + a1 * P1[1] + a2 * P2[1] + a3 * P3[1], a0 * P0[0] + a1 * P1[0] + a2 * P2[0] + a3 * P3[0]]);
  }
}
let LUT = [];
function xOnPath(y) {
  if (LUT.length < 2) return null;
  let lo = 0, hi = LUT.length - 1;
  if (y <= LUT[0][0]) return LUT[0][1]; if (y >= LUT[hi][0]) return LUT[hi][1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (LUT[m][0] < y) lo = m; else hi = m; }
  const [y0, x0] = LUT[lo], [y1, x1] = LUT[hi]; return y1 === y0 ? x0 : x0 + (x1 - x0) * (y - y0) / (y1 - y0);
}
let introDone = false;
function update(force) {
  if (!anchors.length) return;
  const vh = innerHeight, ty = scrollY + vh * .5;
  let i = 0; while (i < anchors.length - 1 && anchors[i + 1].y < ty) i++;
  const a = anchors[i], b = anchors[Math.min(i + 1, anchors.length - 1)];
  let t = a === b ? 0 : clamp((ty - a.y) / (b.y - a.y)); if (ty < anchors[0].y) t = 0;
  const m = ease(clamp((t - .2) / .6));
  let x = a.x + (b.x - a.x) * m, y = a.y + (b.y - a.y) * m, s = (a.size + (b.size - a.size) * m) / REF;
  if (a.pin && b.pin) { x = a.x; y = ty + (mobile ? -20 : 10); s = a.size / REF; }        // pinned: centre stage, spin into each pose
  if (ty < anchors[0].y) { x = anchors[0].x; y = anchors[0].y; s = anchors[0].size / REF; }
  { const px = xOnPath(y); if (px != null && ty >= anchors[0].y) x = px; }   // stay on the dashed line
  // anywhere inside the pinned section the K sits still at centre stage
  const inPin = ty >= pinRange[0] && ty <= pinRange[1];
  let pinAnchor = null;
  if (inPin) { const ps = anchors.filter(q => q.pin); pinAnchor = ps.reduce((best, q) => Math.abs(q.py - ty) < Math.abs(best.py - ty) ? q : best, ps[0]);
    x = pinAnchor.x; y = ty + (mobile ? -20 : 10); s = pinAnchor.size / REF; }
  tgt = { x, y, s, pinned: inPin }; if (force || !cur) cur = { x, y, s };
  const target = inPin ? pinAnchor : (m < .5 ? a : b);
  if (introDone) setPose(target.key, (target.pin && (inPin || a.pin || b.pin)) || target.spin ? 'spin' : 'fade');
  pinUpdate(); widgetsUpdate();
}
let tgt = null, cur = null;
(function tick() { // ease the K toward its target every frame, so it glides instead of jumping
  if (tgt && cur) { const k = .14; cur.x += (tgt.x - cur.x) * k; cur.y += (tgt.y - cur.y) * (tgt.pinned ? 1 : .2); cur.s += (tgt.s - cur.s) * k;
    // in the pinned section the K is fixed to the screen, so it stays perfectly still while the page scrolls under it
    const pinned = !!tgt.pinned && Math.abs(tgt.x - cur.x) < 1 && Math.abs(tgt.s - cur.s) < .005;
    if (pinned !== tk.classList.contains('fixed')) tk.classList.toggle('fixed', pinned);
    const y = pinned ? innerHeight * .5 + (mobile ? -20 : 10) : cur.y;
    tk.style.transform = `translate(${cur.x}px,${y}px) translate(-50%,-50%) scale(${cur.s})`; rowsUpdate(); }
  requestAnimationFrame(tick);
})();
addEventListener('scroll', () => requestAnimationFrame(() => update()), { passive: true });
addEventListener('resize', () => layout());
addEventListener('load', () => layout());
setTimeout(layout, 600);

/* ---------- 02 · pinned "Endless ideas" ---------- */
const SLIDES = [
  ['Talk', 'Talks to you on screen', 'Instead of a cold message, Koinz does the talking.', 'Hey! Your order is on its way.', '#FFE9D2'],
  ['Offers', 'Explains new offers', 'A new deal or mission, told by Koinz, not a banner.', 'New mission this week. Want to try?', '#FFE1C2'],
  ['Wins', 'Cheers when you win', 'Every reward gets a small celebration.', 'You did it! Here is your gift.', '#EFE4FF'],
  ['Events', 'Stars in seasonal events', 'Like this week’s mission: Free Koinz.', 'Free Koinz week starts now!', '#FFF0C9'],
  ['Saudi', 'Greets you on occasions', 'National Day, Ramadan and Eid, in a Saudi look.', 'Happy Saudi National Day!', '#DDF1E2']];
let slide = -1;
function pinUpdate() {
  const pin = $('ideas'), vh = innerHeight, seg = (pin.offsetHeight - vh) / 5;
  const idx = clamp(Math.floor(-pin.getBoundingClientRect().top / seg), 0, 4);
  if (idx === slide) return; slide = idx;
  const [w, t, p, bub, bg] = SLIDES[idx];
  $('sNum').textContent = `0${idx + 1} / 05`; $('sTitle').textContent = t; $('sBody').textContent = p; $('bubble').textContent = bub; $('bigword').textContent = w;
  pin.style.background = bg;
  ['slideTxt', 'bubble', 'bigword'].forEach(id => { const e = $(id); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); });
  [...$('sDots').children].forEach((d, i) => d.classList.toggle('on', i === idx));
  slideProps(idx);
}

/* ---------- 06 · live prototype rows: play only while the K is beside them ---------- */
const rows = [...document.querySelectorAll('.row[data-demo]')];
// a phone plays only while the travelling K is actually standing next to it
function rowsUpdate() {
  if (!cur) return;
  rows.forEach(r => {
    const rr = r.getBoundingClientRect(), top = rr.top + scrollY, bot = top + rr.height;
    const kInRow = cur.y > top + rr.height * .15 && cur.y < bot - rr.height * .15;
    const arrived = tgt && Math.abs(tgt.y - cur.y) < 60 && Math.abs(tgt.x - cur.x) < 60;
    const near = introDone && kInRow && arrived;
    if (Math.abs(rr.top) < innerHeight * 2.5) r.querySelectorAll('iframe').forEach(f => { if (!f.src) f.src = f.dataset.src; });
    if (near !== r.classList.contains('playing')) {
      r.classList.toggle('playing', near);
      r.querySelectorAll('iframe').forEach(f => { const send = () => { try { f.contentWindow.postMessage(near ? 'play' : 'pause', '*'); } catch (e) {} }; send(); if (near) f.addEventListener('load', send, { once: true }); });
    }
  });
}

/* ---------- 07 · floating bar demo ---------- */
let barBusy = false;
async function widgetsUpdate() {
  const d = $('barDemo'); if (barBusy || !onScreen(d)) return; barBusy = true;
  d.classList.remove('show', 'tucked'); await wait(500); d.classList.add('show'); await wait(3000); d.classList.add('tucked'); await wait(2600);
  d.classList.remove('show', 'tucked'); await wait(800); barBusy = false; if (onScreen(d)) widgetsUpdate();
}

/* ---------- 00 · intro: coin spins faster and faster → puff → Koinz ---------- */
const sm = $('smoke');
sm.innerHTML = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, d = 50 + Math.random() * 90, s = 30 + Math.random() * 35;
  return `<span style="--s:${s}%;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 20}px;--dl:${Math.random() * .12}s"></span>`; }).join('') +
  Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + .3, d = 140 + Math.random() * 80;
  return `<i class="spark" style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--dl:${.05 + Math.random() * .15}s"></i>`; }).join('');
let run = 0;
// once the intro is done, warm up every phone in the background, one after another
function warmPhones() { const fs = [...document.querySelectorAll('.phone iframe')].filter(f => !f.src); let i = 0;
  const next = () => { if (i >= fs.length) return; const f = fs[i++]; if (!f.src) f.src = f.dataset.src; f.addEventListener('load', () => setTimeout(next, 150), { once: true }); };
  (window.requestIdleCallback || (cb => setTimeout(cb, 300)))(next); }
function reveal() { setTimeout(warmPhones, 600); introDone = true; lockScroll(false); const k = anchors.length ? pick() : 'hero'; if (k !== pose) setPose(k, 'fade'); tk.classList.add('on');  $('copy').classList.add('in'); $('scrollHint').classList.add('in'); }
function pick() { const ty = scrollY + innerHeight * .5; let i = 0; while (i < anchors.length - 1 && anchors[i + 1].y < ty) i++; return anchors[i].key; }
async function play() {
  const id = ++run; introDone = false; tk.classList.remove('on'); lockScroll(true);
  const coin = $('coin'), wrap = $('coinWrap');
  $('copy').classList.remove('in'); $('scrollHint').classList.remove('in'); sm.classList.remove('go');
  wrap.style.transition = 'none'; wrap.style.opacity = 1; wrap.style.transform = 'none'; wrap.style.filter = 'none';
  coin.classList.add('spin');
  for (const [t, ms] of [[1.6, 900], [0.9, 600], [0.5, 500], [0.28, 450], [0.16, 420], [0.1, 380]]) {
    coin.style.setProperty('--t', t + 's'); if (t < .3) wrap.style.filter = `blur(${(0.3 - t) * 10}px)`;
    await wait(ms); if (id !== run) return;
  }
  sm.classList.add('go');
  wrap.style.transition = 'transform .25s ease-in, opacity .25s'; wrap.style.transform = 'scale(.4)'; wrap.style.opacity = 0;
  await wait(260); if (id !== run) return;
  coin.classList.remove('spin'); reveal();
}
$('replay').addEventListener('click', () => { scrollTo({ top: 0 }); play(); });
// scrolling before the intro ends skips it
// no scrolling until the coin has turned into Koinz
const lockKeys = e => { if (!introDone && ['ArrowDown','ArrowUp','PageDown','PageUp','Space',' ','End','Home'].includes(e.key)) e.preventDefault(); };
const lockWheel = e => { if (!introDone) e.preventDefault(); };
function lockScroll(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; document.body.style.overflow = on ? 'hidden' : ''; if (on) scrollTo(0, 0); }
addEventListener('wheel', lockWheel, { passive: false }); addEventListener('touchmove', lockWheel, { passive: false }); addEventListener('keydown', lockKeys);
// eyes follow the pointer on desktop
addEventListener('pointermove', e => {
  const r = tkc.getBoundingClientRect(); if (!r.width) return;
  look(tkc, clamp((e.clientX - (r.left + r.width / 2)) / 300, -1, 1) * 5, clamp((e.clientY - (r.top + r.height * .35)) / 300, -1, 1) * 3);
});
buildInto(LA[0], 'hero'); pose = 'hero';
// start the coin as soon as it can be drawn; don't wait for every image further down the page
(function startIntro() {
  let started = false; const go = () => { if (started) return; started = true; layout(); play(); };
  const img = new Image(); img.src = '/case-study/assets/coin.svg';
  const ready = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => setTimeout(go, 120));
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready, { once: true }); else ready();
  setTimeout(go, 1200); // safety net
})();

/* ---------- background props per section (from Figma "Props · background") ---------- */
const P = '/case-study/assets/props/';
// [section selector, [prop, x(0-1), y(0-1 of section), width px, rotation, blur px, opacity, parallax speed]]
const PROPS = [
  ['#story', [['lock', .1, .25, 120, -12, 0, .95, .25], ['key', .32, .8, 90, 22, 1, .8, .4], ['lock', .9, .82, 80, 10, 4, .5, .6]]],
  ['#goals', [['key', .08, .2, 100, -18, 0, .9, .3], ['key', .93, .3, 70, 28, 3, .6, .5], ['lockopen', .9, .85, 120, 8, 0, .9, .2]]],
  ['.exp', [['smoke', .06, .08, 160, 0, 2, .7, .3], ['key', .95, .32, 80, 20, 1, .8, .4], ['lockopen', .04, .62, 110, -10, 1, .8, .3], ['confetti', .94, .9, 170, 12, 0, .9, .25], ['gift', .5, .99, 120, -6, 2, .7, .4]]],
  ['#ideas', null],
  ['#widgets', [['gift', .94, .15, 110, 12, 2, .7, .4], ['coupon', .04, .9, 120, -14, 1, .8, .3]]],
  ['#summary', [['confetti', .92, .2, 150, -8, 1, .8, .3], ['gift', .06, .8, 120, 8, 0, .9, .25]]],
  ['.end', [['confetti', .15, .2, 200, -10, 0, .9, .3], ['confetti', .85, .15, 170, 14, 2, .7, .5], ['gift', .8, .7, 140, -8, 0, .95, .2], ['key', .2, .72, 100, 20, 1, .9, .35], ['smoke', .5, .08, 180, 0, 3, .5, .4]]]
];
const propEls = [];
function placeProps() {
  const host = $('props'); host.innerHTML = ''; propEls.length = 0; host.style.height = '0px'; host.style.height = (document.querySelector('.end').getBoundingClientRect().bottom + scrollY) + 'px'; host.style.overflow = 'hidden';
  const vw = document.documentElement.clientWidth;
  PROPS.forEach(([sel, list]) => { if (!list) return; const sec = document.querySelector(sel); if (!sec) return;
    const top = sec.getBoundingClientRect().top + scrollY, h = sel === '#ideas' ? innerHeight : sec.offsetHeight;
    list.forEach(([name, x, y, w, r, b, o, sp], i) => {
      if (mobile) { w *= .6; if (sel === '.end') y *= .5; } // phones: smaller props, and keep the end title clear
      const img = new Image(); img.src = P + 'prop-' + name + '.webp'; img.alt = '';
      img.style.cssText = `--w:${w}px;--r:${r}deg;--b:${b}px;--o:${o};--d:${5 + i}s;left:${x * vw - w / 2}px;top:${top + y * h - w / 2}px`;
      img.onerror = () => img.remove();
      host.appendChild(img); propEls.push({ img, sec, sp, pinned: sel === '#ideas', y0: top + y * h });
    });
  });
  propsTick();
}
function propsTick() {
  const vh = innerHeight;
  propEls.forEach(p => {
    const r = p.sec.getBoundingClientRect(), vis = r.top < vh * .85 && r.bottom > vh * .15;
    let py = (scrollY + vh / 2 - p.y0) * -p.sp;            // parallax drift
    if (p.pinned) { const into = clamp(-r.top, 0, r.height - vh); py = into; } // ride along while pinned
    p.img.style.setProperty('--py', py.toFixed(1) + 'px');
    p.img.classList.toggle('in', vis); p.img.classList.toggle('float', vis);
  });
}
addEventListener('scroll', () => requestAnimationFrame(propsTick), { passive: true });
addEventListener('resize', placeProps); addEventListener('load', () => setTimeout(placeProps, 700));

/* Endless ideas: each slide brings its own props around the K (x%, y%, width, rotation, blur, opacity) */
const SLIDE_PROPS = [
  [],                                                                                               // talks: nothing
  [['coupon', 28, 32, 150, -16, 0, 1], ['coupon', 72, 72, 110, 14, 2, .85], ['coupon', 22, 76, 90, 22, 3, .7]],          // coupon K: tickets only
  [['gift', 28, 32, 130, -12, 0, 1], ['confetti', 72, 70, 160, 14, 1, .9], ['gift', 22, 76, 100, 10, 2, .8]],             // cheering: gifts + confetti
  [['flag', 28, 32, 140, -8, 0, 1], ['flag', 72, 72, 110, 10, 2, .85]],                                                   // holding the flag: flags only
  [['shemagh', 28, 32, 150, -8, 0, 1], ['shemagh', 72, 72, 120, 10, 2, .85], ['flag', 22, 78, 110, -6, 1, .9], ['flag', 76, 30, 100, 12, 2, .8]]]; // Saudi look: shemaghs + flags
let pslide = -1;
function slideProps(idx) {
  if (idx === pslide) return; pslide = idx;
  const host = $('pprops');
  host.querySelectorAll('img').forEach(i => { i.classList.remove('in'); i.classList.add('out'); setTimeout(() => i.remove(), 550); });
  SLIDE_PROPS[idx].forEach(([n, x, y, w, r, b, o], i) => {
    const img = new Image(); img.src = P + 'prop-' + n + '.webp'; img.alt = '';
    const fx = (x < 50 ? -1 : 1) * 160, fy = (y < 50 ? -1 : 1) * 120;
    img.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}px;--r:${r}deg;--b:${b}px;--o:${o};--fx:${fx}px;--fy:${fy}px;--d:${4 + i * 1.3}s`;
    host.appendChild(img); setTimeout(() => img.classList.add('in'), 120 + i * 90);
  });
}
/* 08 · scale the coded widget screens to their card */
function fitEscr() { document.querySelectorAll('.escr').forEach(e => { const s = e.clientWidth / 300; e.firstElementChild.style.transform = `scale(${s})`; }); }
addEventListener('resize', fitEscr); fitEscr(); addEventListener('load', fitEscr);

/* when content below loads (images, phones) the page gets taller: re-measure the K's stops, the path and the props */
let lastH = 0, reT;
new ResizeObserver(() => {
  const h = document.querySelector('main').offsetHeight;
  if (Math.abs(h - lastH) < 2) return; lastH = h;
  clearTimeout(reT); reT = setTimeout(() => { layout(); placeProps(); }, 120);
}).observe(document.querySelector('main'));
/* "See the story" glides to section 2 (One character. Endless ideas.) */
$('toStory').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: $('ideas').getBoundingClientRect().top + scrollY, behavior: 'smooth' }); });
