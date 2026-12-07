/* Koinz · Free Koinz mission — prototype v2 */
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- fit the 375×812 phone to the window ---------- */
function fit() {
  const app = $('app'), w = innerWidth, h = innerHeight;
  const s = w <= 500 ? Math.min(w / 375, h / 812) : Math.min((h - 40) / 812, (w - 40) / 375, 1.15);
  app.style.transform = `scale(${s})`;
}
addEventListener('resize', fit); fit();

/* ---------- status bar ---------- */
const SBI = c => `<svg width="70" height="13" viewBox="0 0 70 13"><g fill="${c}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M32.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2C38 1.6 35.4.6 32.5.6S27 1.6 25 3.6l1.2 1.2c1.7-1.6 3.9-2.5 6.3-2.5zm0 3.4c1.5 0 2.9.6 3.9 1.5l1.2-1.2C36.2 4.7 34.4 4 32.5 4s-3.7.7-5.1 2l1.2 1.2c1-.9 2.4-1.5 3.9-1.5zm0 3.4c.6 0 1.2.2 1.6.6l-1.6 1.6-1.6-1.6c.4-.4 1-.6 1.6-.6z"/><rect x="46" y="2" width="20" height="9" rx="2.5"/></g><rect x="44.5" y=".5" width="23" height="12" rx="3.8" stroke="${c}" stroke-opacity=".4" fill="none"/></svg>`;
document.querySelectorAll('.sb').forEach(sb => { const dark = sb.style.color; sb.lastElementChild.innerHTML = SBI(dark ? '#1C1C1E' : '#fff'); });
function clock() {
  const d = new Date(), t = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
  document.querySelectorAll('.clk').forEach(e => e.textContent = t);
  $('ldate').textContent = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
clock(); setInterval(clock, 15000);

/* ---------- characters with live faces ---------- */
const live = new Set();
function makeChar(el, key, x, y, w) {
  const c = CHARS[key], s = w / c.pw, h = w * c.ph / c.pw;
  Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', backgroundImage: `url(${c.img})` });
  const [[a, b, tx], [cc, d, ty]] = c.rt;
  el.innerHTML = `<div class="face" style="transform:matrix(${a * s},${cc * s},${b * s},${d * s},${tx * s},${ty * s})">${c.svg}</div>`;
  el.querySelectorAll('#eyeL,#eyeR').forEach(e => { e.removeAttribute('id'); e.classList.add('eye'); });
  const m = el.querySelector('#mouth'); if (m) { m.removeAttribute('id'); m.classList.add('mouth'); }
  el.dataset.key = key; live.add(el);
  return el;
}
function blink(el) { el.querySelectorAll('.eye').forEach(e => { e.classList.remove('blink'); void e.getBBox(); e.classList.add('blink'); }); }
function look(el, dx, dy) { el.querySelectorAll('.eye').forEach(e => e.style.transform = `translate(${dx}px,${dy}px)`); }
function talk(el, ms = 900) { el.classList.add('talk'); setTimeout(() => el.classList.remove('talk'), ms); }
// eyes are always alive: blink + glance around
setInterval(() => live.forEach(el => { if (el.offsetParent && Math.random() < .55) blink(el); }), 1700);
setInterval(() => live.forEach(el => { if (!el.offsetParent) return; const r = Math.random(); look(el, r < .33 ? -2.5 : r < .66 ? 2.5 : 0, Math.random() < .3 ? 1.5 : 0); }), 2300);

makeChar($('popChar'), 'wave', 98, 231, 180);
makeChar($('peekChar'), 'wave', 0, 0, 110);
$('peekChar').style.transform = 'translate(-24px,3px) rotate(10deg)'; $('peekChar').style.transformOrigin = '0 0';
makeChar($('detChar'), 'sad', 123, 88, 130);
makeChar($('keyChar'), 'sad', 89, 120, 196);
makeChar($('shakeChar'), 'shake', 44, 113, 287);
makeChar($('freeChar'), 'free', 48, 133, 280);
makeChar($('jumpChar'), 'jump', 99, 43, 176);
makeChar($('iconChar'), 'sad', 8, 2, 25);
makeChar($('barChar'), 'sad', 0, 0, 26);

/* ---------- sound + haptics (synthesized, no files) ---------- */
let AC = null;
const ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; };
function tone(f, t0, dur, type = 'sine', vol = .22, f2) { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime + t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t0 + dur); g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + .01); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t0 + dur); o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + .05); }
function noise(t0, dur, vol = .3, freq = 1200, q = 1) { const a = ac(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = a.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0); }
const SFX = {
  notif() { tone(1318, 0, .22, 'sine', .2); tone(1760, .13, .3, 'sine', .18); tone(2093, .26, .35, 'sine', .12); },
  tap() { noise(0, .04, .35, 3200); },
  pop() { tone(660, 0, .12, 'triangle', .18, 990); },
  whoosh() { noise(0, .35, .35, 900, .6); tone(300, 0, .3, 'sine', .05, 700); },
  shrink() { noise(0, .25, .25, 2200, .8); tone(900, 0, .2, 'sine', .08, 400); },
  key() { noise(0, .06, .4, 4000); [988, 1319, 1568].forEach((f, i) => tone(f, .05 + i * .07, .35, 'triangle', .17)); tone(2637, .3, .5, 'sine', .07); },
  rattle(t, n, vol) { for (let i = 0; i < n; i++) noise(t + i * .06, .05, vol, 1800 + Math.random() * 1500, 3); },
  tick(t, f) { tone(f, t, .18, 'square', .07); tone(f / 2, t, .25, 'sine', .25); },
  crack() { noise(0, .5, .8, 500, .7); tone(140, 0, .6, 'sine', .5, 35); noise(.05, .25, .5, 3500, 2); },
  tada() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .05 + i * .09, .6, 'triangle', .18)); tone(1047, .45, .9, 'sine', .1); },
  coin() { tone(1568, 0, .1, 'square', .06); tone(2093, .08, .4, 'triangle', .14); }
};
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- state + navigation ---------- */
const S = { keys: 0, started: false, done: false, busy: false, tipShown: false };
let cur = 'lock';
function show(id) {
  document.querySelectorAll('.scr').forEach(s => s.classList.remove('on', 'in'));
  const el = $(id); el.classList.add('on', 'in'); cur = id;
  if (id === 'home') onHome();
}
let tt;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- 1 · lock → notification ---------- */
let notifShown = false;
function dropNotif() { if (notifShown) return; notifShown = true; $('hint').style.display = 'none'; $('notif').classList.add('show'); SFX.notif(); buzz([60, 80, 60]); }
$('lock').addEventListener('pointerdown', e => { if (e.target.closest('#notif')) return; const a = ac(); if (a) a.resume(); setTimeout(dropNotif, 500); });
setTimeout(() => { if (AC && AC.state === 'running') dropNotif(); }, 1500);

/* ---------- 2 · loader ---------- */
$('notif').addEventListener('click', async () => {
  ac() && AC.resume(); SFX.tap(); buzz(15);
  show('loader'); requestAnimationFrame(() => requestAnimationFrame(() => $('loader').classList.add('go')));
  await wait(1900); $('loader').classList.remove('go');
  show('home'); await wait(450); openPopup();
});

/* ---------- 3 · home ---------- */
function onHome() {
  $('peek').classList.toggle('hide', S.started || S.done);
  $('mIcon').classList.toggle('on', S.started && !S.done);
}
function openPopup() { $('popup').classList.add('on'); stopPeek(); SFX.pop(); buzz(20); setTimeout(() => talk($('popChar'), 1200), 500); }
function closePopup() { $('popup').classList.remove('on'); }
$('later').addEventListener('click', () => { SFX.tap(); closePopup(); startPeek(); });
$('popup').addEventListener('click', e => { if (e.target.classList.contains('dim')) { closePopup(); startPeek(); } });
$('seeMission').addEventListener('click', () => { SFX.tap(); buzz(15); closePopup(); show('details'); });

// caged K peeks from the bottom corner until the mission starts
let peekT = null;
function startPeek() {
  stopPeek(); if (S.started) return;
  const cycle = async () => {
    if (S.started || cur !== 'home' || $('popup').classList.contains('on')) return;
    $('peek').classList.add('out'); SFX.pop(); talk($('peekChar'), 600);
    look($('peekChar'), 2.5, -1);
    await wait(2600); $('peek').classList.remove('out');
    peekT = setTimeout(cycle, 3200);
  };
  peekT = setTimeout(cycle, 900);
}
function stopPeek() { clearTimeout(peekT); $('peek').classList.remove('out'); }
$('peek').addEventListener('click', () => { SFX.tap(); openPopup(); });

// mission icon next to the wallet
$('mIcon').addEventListener('click', () => { SFX.tap(); buzz(15); $('tip').classList.remove('on'); openProgress(); });

/* ---------- floating bar ---------- */
function renderBar() {
  $('barSub').textContent = `${S.keys}/3 keys · 2d left`;
  $('barDots').innerHTML = [0, 1, 2].map(i => `<i class="dt ${i < S.keys ? 'got' : ''}"></i>`).join('');
  $('barFill').style.width = S.keys <= 1 ? '0px' : (S.keys - 1) * 50 + '%';
  $('iconBadge').textContent = `${S.keys}/3`;
}
let barT = null;
async function floatBar() {
  renderBar(); const b = $('bar');
  b.classList.remove('shrink', 'show'); $('mIcon').classList.remove('on');
  await wait(60); b.classList.add('show'); SFX.whoosh(); buzz(20);
  clearTimeout(barT); barT = setTimeout(tuckBar, 3000);
}
async function tuckBar() {
  const b = $('bar'); if (!b.classList.contains('show')) return;
  b.classList.add('shrink'); SFX.shrink();
  await wait(450); b.classList.remove('show'); $('mIcon').classList.remove('on'); void $('mIcon').offsetWidth; $('mIcon').classList.add('on');
  await wait(650); b.classList.remove('shrink');
  if (!S.tipShown) { S.tipShown = true; $('tip').classList.add('on'); setTimeout(() => $('tip').classList.remove('on'), 3200); }
}
$('bar').addEventListener('click', e => { if (e.target.closest('#barX')) { clearTimeout(barT); tuckBar(); return; } clearTimeout(barT); $('bar').classList.remove('show'); openProgress(); });

/* ---------- 4 · details ---------- */
/* ---------- 5 · progress ---------- */
const P = [{ img: 'p0', key: 'sad', x: 126, w: 123 }, { img: 'p1', key: 'sad', x: 126, w: 123 }, { img: 'p2', key: 'sad', x: 126, w: 123 }, { img: 'p3', key: 'shake', x: 101, w: 172 }];
function openProgress() {
  const p = P[Math.min(S.keys, 3)];
  $('pImg').src = `assets/${p.img}.png`;
  makeChar($('progChar'), p.key, p.x, 106, p.w);
  const last = S.keys >= 3; ['pOrder', 'pMap', 'pDet'].forEach(id => $(id).style.display = last ? 'none' : 'block');
  show('progress'); setTimeout(() => talk($('progChar'), 700), 400);
}
const ACT = {
  closeDetails() { SFX.tap(); show('home'); if (!S.started) startPeek(); },
  letsGo() { SFX.coin(); buzz([20, 40, 20]); S.started = true; stopPeek(); openProgress(); setTimeout(() => toast('Mission started · order from a new café'), 500); },
  home() { SFX.tap(); show('home'); },
  details() { SFX.tap(); show('details'); },
  map() { SFX.tap(); toast('Pick any new café, then tap “Order from a new café”'); },
  async order() {
    if (S.busy) return; S.busy = true; SFX.tap(); buzz(15);
    toast('Order placed ✓'); await wait(700);
    show('home'); await wait(500);
    S.keys++; await keyMoment();
    if (S.keys < 3) { show('home'); await wait(350); await floatBar(); }
    else await breakFree();
    S.busy = false;
  },
  claim() { SFX.coin(); buzz(30); toast('Your SAR 100 voucher is in Gifts 🎁'); S.done = true; setTimeout(() => show('home'), 900); },
  backHome() { SFX.tap(); S.done = true; show('home'); }
};
document.addEventListener('click', e => { const h = e.target.closest('[data-act]'); if (h) ACT[h.dataset.act](); });

/* ---------- 6 · key collected ---------- */
const KEYCOPY = [['First key!', '1 of 3'], ['Second key!', '2 of 3'], ['And the third!', '3 of 3']];
async function keyMoment() {
  const n = S.keys; $('kRow').src = `assets/keys${n}.png`;
  $('kTitle').textContent = KEYCOPY[n - 1][0]; $('kSub').textContent = KEYCOPY[n - 1][1];
  // remaining keys shown under the coins (2 → 1 → none)
  const ki = $('kIcons'); ki.style.display = n < 3 ? 'block' : 'none'; ki.style.width = (n === 1 ? 112 : 56) + 'px'; ki.style.left = (n === 1 ? 132 : 160) + 'px';
  show('key'); $('kRow').classList.remove('bounceIn'); void $('kRow').offsetWidth; $('kRow').classList.add('bounceIn');
  SFX.key(); buzz([30, 50, 60]); burst(28);
  setTimeout(() => talk($('keyChar'), 800), 300);
  await wait(2300);
}

/* ---------- 7 · shake → break ---------- */
async function breakFree() {
  const ch = $('shakeChar'), c = $('count');
  show('break'); await wait(300);
  const steps = [['3…', 'shakeS', 523, [40]], ['2…', 'shakeM', 659, [60, 40, 60]], ['1…', 'shakeL', 784, [90, 30, 90, 30, 90]]];
  for (const [t, cls, f, vib] of steps) {
    c.textContent = t; c.classList.remove('bounceIn'); void c.offsetWidth; c.classList.add('bounceIn');
    ch.classList.remove('shakeS', 'shakeM', 'shakeL'); ch.classList.add(cls);
    SFX.tick(0, f); SFX.rattle(0, 14, cls === 'shakeL' ? .55 : cls === 'shakeM' ? .4 : .25); buzz(vib);
    talk(ch, 800); await wait(950);
  }
  // the cage breaks
  ch.classList.remove('shakeS', 'shakeM', 'shakeL');
  SFX.crack(); buzz([200, 40, 120]); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
  shards(); await wait(380);
  show('free'); $('freeChar').classList.remove('bounceIn'); void $('freeChar').offsetWidth; $('freeChar').classList.add('bounceIn');
  SFX.tada(); confetti(2600); setTimeout(() => talk($('freeChar'), 1400), 500);
  await wait(2600);
  show('gift'); SFX.coin(); confetti(2200); setTimeout(() => talk($('jumpChar'), 900), 400);
}
function shards() {
  const app = $('app');
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('div'); s.className = 'shard'; app.appendChild(s);
    const x = 140 + Math.random() * 95, y = 200 + Math.random() * 200, a = Math.random() * Math.PI * 2, d = 220 + Math.random() * 260;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 300}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

/* ---------- confetti ---------- */
const cv = $('confetti'), cx = cv.getContext('2d'); let parts = [], raf = null;
const COLS = ['#FF9000', '#470C79', '#FDD46A', '#FFFFFF', '#8B3FD9', '#28C76F', '#FF5C8A'];
function spawn(n, fromTop) { for (let i = 0; i < n; i++) parts.push({ x: fromTop ? Math.random() * 750 : 375 + (Math.random() - .5) * 120, y: fromTop ? -20 - Math.random() * 300 : 700, vx: fromTop ? (Math.random() - .5) * 3 : (Math.random() - .5) * 18, vy: fromTop ? 2 + Math.random() * 4 : -12 - Math.random() * 12, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 8 + Math.random() * 8, h: 5 + Math.random() * 6, c: COLS[i % COLS.length] }); }
function loop() {
  cx.clearRect(0, 0, 750, 1624);
  parts.forEach(p => { p.vy += .25; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); cx.restore(); });
  parts = parts.filter(p => p.y < 1700);
  raf = parts.length ? requestAnimationFrame(loop) : null;
}
function confetti(ms) { const end = Date.now() + ms; spawn(90, true); const iv = setInterval(() => { if (Date.now() > end) return clearInterval(iv); spawn(14, true); }, 120); if (!raf) loop(); }
function burst(n) { spawn(n, false); if (!raf) loop(); }

/* ---------- restart ---------- */
$('restart').addEventListener('click', () => location.reload());
