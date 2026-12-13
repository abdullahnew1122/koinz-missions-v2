/* Koinz · Free Koinz mission — prototype v2 */
const $ = id => document.getElementById(id);
// show any runtime error on screen so it can be reported
function report(e) { try { const t = document.getElementById('toast'); t.textContent = '⚠ ' + (e && e.message || e); t.classList.add('show'); } catch (_) {} }
addEventListener('error', e => report(e.error || e.message));
addEventListener('unhandledrejection', e => report(e.reason));
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- small DS icons ---------- */
const SBI = c => `<svg width="70" height="13" viewBox="0 0 70 13"><g fill="${c}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M32.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2C38 1.6 35.4.6 32.5.6S27 1.6 25 3.6l1.2 1.2c1.7-1.6 3.9-2.5 6.3-2.5zm0 3.4c1.5 0 2.9.6 3.9 1.5l1.2-1.2C36.2 4.7 34.4 4 32.5 4s-3.7.7-5.1 2l1.2 1.2c1-.9 2.4-1.5 3.9-1.5zm0 3.4c.6 0 1.2.2 1.6.6l-1.6 1.6-1.6-1.6c.4-.4 1-.6 1.6-.6z"/><rect x="46" y="2" width="20" height="9" rx="2.5"/></g><rect x="44.5" y=".5" width="23" height="12" rx="3.8" stroke="${c}" stroke-opacity=".4" fill="none"/></svg>`;
document.querySelectorAll('.sbi').forEach(e => e.innerHTML = SBI(e.dataset.c));
// Saudi riyal sign (the ⃁ glyph is missing from most fonts)
const SAR = `<svg width=".8em" height=".9em" viewBox="0 0 20 22" style="display:inline-block;vertical-align:-.1em"><g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M7 2v15.5L3 19M13 4v14"/><path d="M1.5 10.5 18 7M1.5 15.5 18 12M12 21l6-1.3"/></g></svg>`;
document.querySelectorAll('.sar').forEach(e => e.innerHTML = SAR);
// key coins: the DS "Component 1 · lock status" icons, exported as-is from Figma
const coin = (got, s = 36) => `<img src="assets/coin-${got ? 'open' : 'lock'}.svg" width="${s}" height="${s}" alt="">`;
const coins = (n, s) => [0, 1, 2].map(i => coin(i < n, s)).join('');
const GOLDKEY = `<img src="assets/key-gold.webp" height="42" alt="">`; // DS key icon from Figma

function clock() {
  const d = new Date(), t = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
  document.querySelectorAll('.clk').forEach(e => e.textContent = t);
  $('ldate').textContent = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
clock(); setInterval(clock, 15000);

// blurred home behind the "moment" screens
document.querySelectorAll('.mom .bh').forEach(bh => { bh.appendChild($('hhead').cloneNode(true)); bh.insertAdjacentHTML('beforeend', $('hscroll').innerHTML); bh.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); });

/* ---------- characters with live faces ---------- */
const live = new Set();
function makeChar(el, key, w, x, y) {
  const c = CHARS[key], s = w / c.pw, h = w * c.ph / c.pw;
  Object.assign(el.style, { width: w + 'px', height: h + 'px', backgroundImage: `url(${c.img})` });
  if (x != null) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
  const [[a, b, tx], [cc, d, ty]] = c.rt;
  el.innerHTML = `<div class="face" style="transform:matrix(${a * s},${cc * s},${b * s},${d * s},${tx * s},${ty * s})">${c.svg}</div>`;
  el.querySelectorAll('#eyeL,#eyeR').forEach(e => { e.removeAttribute('id'); e.classList.add('eye'); });
  const m = el.querySelector('#mouth'); if (m) { m.removeAttribute('id'); m.classList.add('mouth'); }
  live.add(el); return el;
}
function blink(el) { el.querySelectorAll('.eye').forEach(e => { e.classList.remove('blink'); void e.getBBox(); e.classList.add('blink'); }); }
function look(el, dx, dy) { el.querySelectorAll('.eye').forEach(e => e.style.transform = `translate(${dx}px,${dy}px)`); }
function talk(el, ms = 900) { el.classList.add('talk'); setTimeout(() => el.classList.remove('talk'), ms); }
// faces are always alive: blink + glance around
setInterval(() => live.forEach(el => { if (el.offsetParent && Math.random() < .55) blink(el); }), 1700);
setInterval(() => live.forEach(el => { if (!el.offsetParent) return; const r = Math.random(); look(el, r < .33 ? -2.5 : r < .66 ? 2.5 : 0, Math.random() < .3 ? 1.5 : 0); }), 2300);


/* one cage with 4 stacked lock states, aligned to the same face → switching only opens the lock (no flicker) */
// load + decode every character up front, so no pose ever pops in late
const PRELOAD = Object.values(CHARS).map(c => { const i = new Image(); i.src = c.img; return i.decode ? i.decode().catch(() => {}) : Promise.resolve(); });
['assets/key-gold.webp', 'assets/coin-open.svg', 'assets/coin-lock.svg'].forEach(s => { const i = new Image(); i.src = s; });
function makeCage(el, w, state = 0) {
  makeChar(el, 'cage0', w);
  el.style.backgroundImage = 'none';
  const s = w / CHARS.cage0.pw, tx0 = CHARS.cage0.rt[0][2], ty0 = CHARS.cage0.rt[1][2];
  const layers = [0, 1, 2, 3].map(i => { const c = CHARS['cage' + i]; return `<div class="cl" style="left:${(tx0 - c.rt[0][2]) * s}px;top:${(ty0 - c.rt[1][2]) * s}px;width:${c.pw * s}px;height:${c.ph * s}px;background-image:url(${c.img});opacity:${i === state ? 1 : 0}"></div>`; }).join('');
  el.insertAdjacentHTML('afterbegin', layers);
  return el;
}
function setCage(el, state) { // the next state fades in on top, then the old one is hidden
  const ls = el.querySelectorAll('.cl'); ls[state].style.opacity = 1;
  setTimeout(() => ls.forEach((l, i) => { if (i !== state) l.style.opacity = 0; }), 200);
}

makeCage($('popChar'), 200);
makeCage($('peekChar'), 112); $('peekChar').style.left = '0px'; $('peekChar').style.top = '0px';
$('peekChar').style.transform = 'translate(-24px,3px) rotate(10deg)'; $('peekChar').style.transformOrigin = '0 0';
makeCage($('detChar'), 158);
makeCage($('keyChar'), 236);
makeChar($('shakeChar'), 'shake', 287);
makeChar($('freeChar'), 'free', 280);
makeChar($('jumpChar'), 'jump', 176);
makeCage($('iconChar'), 31); $('iconChar').style.left = '2px';
makeCage($('barChar'), 31); $('barChar').style.left = '-2px';

/* ---------- sound + haptics (synthesized) ---------- */
let AC = null;
const ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; };
function tone(f, t0, dur, type = 'sine', vol = .22, f2) { try { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime + t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t0 + dur); g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + .01); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t0 + dur); o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + .05); } catch (e) {} }
function noise(t0, dur, vol = .3, freq = 1200, q = 1) { try { const a = ac(); if (!a) return; const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = a.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0); } catch (e) {} }
const SFX = {
  notif() { tone(1318, 0, .22, 'sine', .2); tone(1760, .13, .3, 'sine', .18); tone(2093, .26, .35, 'sine', .12); },
  tap() { noise(0, .04, .35, 3200); },
  pop() { tone(660, 0, .12, 'triangle', .18, 990); },
  whoosh() { noise(0, .35, .35, 900, .6); tone(300, 0, .3, 'sine', .05, 700); },
  shrink() { noise(0, .25, .25, 2200, .8); tone(900, 0, .2, 'sine', .08, 400); },
  key() { noise(0, .06, .4, 4000); [988, 1319, 1568].forEach((f, i) => tone(f, .05 + i * .07, .35, 'triangle', .17)); tone(2637, .3, .5, 'sine', .07); },
  rattle(n, vol) { for (let i = 0; i < n; i++) noise(i * .06, .05, vol, 1800 + Math.random() * 1500, 3); },
  tick(f) { tone(f, 0, .18, 'square', .07); tone(f / 2, 0, .25, 'sine', .25); },
  crack() { noise(0, .5, .8, 500, .7); tone(140, 0, .6, 'sine', .5, 35); noise(.05, .25, .5, 3500, 2); },
  tada() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .05 + i * .09, .6, 'triangle', .18)); tone(1047, .45, .9, 'sine', .1); },
  coin() { tone(1568, 0, .1, 'square', .06); tone(2093, .08, .4, 'triangle', .14); }
};
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- state + navigation ---------- */
const S = { keys: 0, started: false, done: false, busy: false, tipShown: false };
let cur = 'lock';
const SHEETS = ['details', 'progress'];
function openSheet(id) {
  SHEETS.forEach(s => { if (s !== id) closeSheet(s, true); });
  const el = $(id); el.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
}
function closeSheet(id, now) {
  const el = $(id); if (!el.classList.contains('open')) return;
  el.classList.remove('show'); if (now) el.classList.remove('open'); else setTimeout(() => { if (!el.classList.contains('show')) el.classList.remove('open'); }, 450);
}
function show(id, anim = 'enter') {
  if (SHEETS.includes(id)) { // details + progress are bottom sheets over Home
    if (cur !== 'home') show('home', 'fade');
    openSheet(id); return;
  }
  SHEETS.forEach(s => closeSheet(s, id !== 'home'));
  if (id === cur && id === 'home') { onHome(); return; }
  const prev = cur && $(cur);
  document.querySelectorAll('.scr').forEach(s => { if (!(anim === 'fade' && s === prev)) s.classList.remove('on', 'enter', 'fade', 'under'); });
  const el = $(id); el.classList.remove('under'); el.classList.add('on'); if (anim) el.classList.add(anim); cur = id;
  // crossfade: the old screen stays underneath until the new one is fully in (no blank flash)
  if (anim === 'fade' && prev && prev !== el) { prev.classList.add('under'); setTimeout(() => { if (cur !== prev.id) prev.classList.remove('on', 'enter', 'fade', 'under'); }, 380); }
  if (id === 'home') onHome();
}
let tt;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- 1 · lock → notification ---------- */
let notifShown = false;
function dropNotif() { if (notifShown) return; notifShown = true; $('hint').style.display = 'none'; $('notif').classList.add('show'); SFX.notif(); buzz([60, 80, 60]); }
$('lock').addEventListener('pointerdown', e => { if (e.target.closest('#notif')) return; const a = ac(); if (a) a.resume(); setTimeout(dropNotif, 450); });
setTimeout(() => { if (AC && AC.state === 'running') dropNotif(); }, 1500);

/* ---------- 2 · loader ---------- */
let opened = false;
async function openApp() {
  if (opened) return; opened = true;
  try { $('loader').classList.remove('go'); show('home', 'fade'); } catch (e) { report(e); }
  await wait(450); try { openPopup(); } catch (e) { report(e); }
}
$('notif').addEventListener('click', () => {
  try { const a = ac(); if (a && a.resume) a.resume().catch(() => {}); } catch (e) {}
  buzz(15);
  show('loader', 'fade'); setTimeout(() => $('loader').classList.add('go'), 30);
  setTimeout(openApp, 1900);
});
$('loader').addEventListener('click', openApp); // tap to skip

/* ---------- 3 · home ---------- */
function onHome() {
  $('peek').classList.toggle('hide', S.started || S.done);
  $('mIcon').classList.toggle('on', S.started && !S.done && !S.busy);
  $('iconBadge').textContent = `${S.keys}/3`;
}
function openPopup() { $('popup').classList.add('on'); stopPeek(); SFX.pop(); buzz(20); setTimeout(() => talk($('popChar'), 1200), 500); }
function closePopup() { $('popup').classList.remove('on'); }
$('later').addEventListener('click', () => { closePopup(); startPeek(); });
$('popup').addEventListener('click', e => { if (e.target === $('popup')) { closePopup(); startPeek(); } });
$('seeMission').addEventListener('click', () => { buzz(10); closePopup(); show('details'); });

// until the mission starts, the caged K peeks in and out of the bottom corner
let peekT = null;
function startPeek() {
  stopPeek(); if (S.started) return;
  const cycle = async () => {
    if (S.started || cur !== 'home' || $('popup').classList.contains('on')) return;
    $('peek').classList.add('out'); talk($('peekChar'), 600); look($('peekChar'), 2.5, -1);
    await wait(2600); $('peek').classList.remove('out');
    peekT = setTimeout(cycle, 3200);
  };
  peekT = setTimeout(cycle, 900);
}
function stopPeek() { clearTimeout(peekT); $('peek').classList.remove('out'); }
$('peek').addEventListener('click', () => { openPopup(); });
$('mIcon').addEventListener('click', () => { buzz(10); $('tip').classList.remove('on'); openProgress(); });

/* ---------- floating bar → icon next to the wallet ---------- */
function renderBar() {
  $('barSub').textContent = `${S.keys}/3 keys · ${[7, 5, 3, 3][S.keys]}d left`;
  $('barDots').innerHTML = [0, 1, 2].map(i => `<i class="dt ${i < S.keys ? 'got' : ''}"></i>`).join('');
  $('barFill').style.width = '0';
  requestAnimationFrame(() => $('barFill').style.width = S.keys <= 1 ? '0' : `calc(${(S.keys - 1) * 50}% - 10px)`);
  $('iconBadge').textContent = `${S.keys}/3`;
}
let barT = null;
async function floatBar() {
  renderBar(); const b = $('bar');
  b.classList.remove('shrink', 'show'); $('mIcon').classList.remove('on');
  await wait(60); b.classList.add('show');
  clearTimeout(barT); barT = setTimeout(tuckBar, 3000);
}
async function tuckBar() {
  const b = $('bar'); if (!b.classList.contains('show')) return;
  b.classList.add('shrink');
  await wait(450); b.classList.remove('show'); $('mIcon').classList.remove('on'); void $('mIcon').offsetWidth; $('mIcon').classList.add('on');
  await wait(650); b.classList.remove('shrink');
  if (!S.tipShown) { S.tipShown = true; $('tip').classList.add('on'); setTimeout(() => $('tip').classList.remove('on'), 3200); }
}
$('bar').addEventListener('click', e => { clearTimeout(barT); if (e.target.closest('#barX')) { tuckBar(); return; } $('bar').classList.remove('show'); $('mIcon').classList.add('on'); openProgress(); });

/* ---------- 5 · progress ---------- */
const COPY = [
  ['3 locks between you and Koinz', 'Order from a café you haven’t tried to get your first key.', '7 days left'],
  ['A lock is open! Keep going', 'Order from another new café to open the second lock.', '5 days left'],
  ['One lock left', 'Your last order frees Koinz, and you get your gift right away.', '3 days left'],
  ['You’ve got all three keys!', 'Hold on… Koinz is breaking free.', '3 days left']];
function openProgress() {
  const n = Math.min(S.keys, 3), c = COPY[n];
  makeCage($('progChar'), 107);
  $('pCoins').innerHTML = coins(0, 36) ; $('pKeys').innerHTML = GOLDKEY.repeat(n).replace(/height="42"/g, 'height="26"');
  $('pChip').textContent = `${n} of 3 keys`; $('pTitle').textContent = c[0]; $('pBody').textContent = c[1]; $('pDays').textContent = c[2];
  $('pOrder').style.display = n === 3 ? 'none' : 'flex';
  show('progress'); setTimeout(() => talk($('progChar'), 700), 400);
}
const ACT = {
  closeDetails() { show('home'); if (!S.started) startPeek(); },
  async letsGo() {
    // start the mission → back to Home → the bar floats in at 0/3, then tucks next to the wallet
    if (S.busy) return; S.busy = true; SFX.coin(); buzz([20, 40, 20]); S.started = true; stopPeek();
    show('home', 'fade'); await wait(450); await floatBar(); S.busy = false;
  },
  home() { show('home'); },
  details() { show('details'); },
  async order() {
    if (S.busy) return; S.busy = true; buzz(15);
    toast('Order placed ✓'); await wait(700);
    show('home', 'fade'); await wait(500);
    S.keys++; await keyMoment();
    if (S.keys < 3) { show('home', 'fade'); await wait(350); await floatBar(); }
    else await breakFree();
    S.busy = false;
  },
  claim() { SFX.coin(); buzz(30); toast('Your voucher is waiting in Gifts 🎁'); S.done = true; setTimeout(() => show('home', 'fade'), 900); },
  backHome() { S.done = true; show('home', 'fade'); },
  openMap() { openMap(); },  // the Map tab and the map icon open the world the user came with
  mapBack() { if (history.state && history.state.map) history.back(); else show('home', 'fade'); }
};

/* ---------- the live mission map (same cycle: a new café gives a key) ---------- */
// two worlds share the Map tab: the live map (real streets) and the custom world (a game map we design)
const WORLDS = { live: ['mapFrame', '/live-map/'], world: ['worldFrame', '/map-demo/'] };
let mapWorld = 'live';
function mapFrame() { return $(WORLDS[mapWorld][0]); }
function openMap(world) {
  if (S.busy) return; buzz(10);
  if (world) mapWorld = world;
  Object.entries(WORLDS).forEach(([k, [id]]) => { $(id).style.display = k === mapWorld ? 'block' : 'none'; });
  const f = mapFrame();
  if (!f.src) { $('mapLoading').classList.remove('off'); f.src = `${WORLDS[mapWorld][1]}?embed=1&keys=${S.keys}`; } else f.contentWindow.postMessage({ type: 'koinz-keys', n: S.keys }, '*');
  show('mapScr', 'fade');
  if (!(history.state && history.state.map)) history.pushState({ map: 1 }, '');
}
// the phone's back (or the browser's) from the map goes to Home, like a real app
window.addEventListener('popstate', () => { if (cur === 'mapScr' && !S.busy) show('home', 'fade'); });
// ?open=map: straight to the map (used by "Try it live" in the case study); Back goes to Home
{ const q = new URLSearchParams(location.search);
  const o = q.get('open'); if ((o === 'map' || o === 'world') && !q.get('demo')) { opened = true; notifShown = true; S.started = true; stopPeek(); history.replaceState({ home: 1 }, ''); show('home', null); onHome(); openMap(o === 'world' ? 'world' : 'live'); } }
window.addEventListener('message', async e => {
  const d = e.data || {};
  if (d.type === 'koinz-map-ready' && e.source === mapFrame().contentWindow) $('mapLoading').classList.add('off');
  if (d.type === 'koinz-progress') openProgress();
  if (d.type === 'koinz-key' && !S.busy && S.keys < 3) {
    // the key flew out of the map → the same key moment as ordering from the mission
    S.busy = true; S.started = true; stopPeek();
    S.keys++; await keyMoment();
    if (S.keys < 3) { show('home', 'fade'); await wait(350); await floatBar(); }
    else await breakFree();
    S.busy = false;
  }
});
document.addEventListener('click', e => { const h = e.target.closest('[data-act]'); if (h) ACT[h.dataset.act](); });

/* ---------- 6 · key collected ---------- */
const KEYCOPY = [['First key!', '1 of 3'], ['Second key!', '2 of 3'], ['And the third!', '3 of 3']];
async function keyMoment() {
  const n = S.keys;
  $('kCoins').innerHTML = coins(0, 36); // the locks stay closed until all 3 keys are in
  $('kIcons').innerHTML = GOLDKEY.repeat(n); // keys collected so far
  $('kTitle').textContent = KEYCOPY[n - 1][0]; $('kSub').textContent = KEYCOPY[n - 1][1];
  show('key', 'fade');
  const last = $('kCoins').children[n - 1]; last.classList.add('bounceIn');
  SFX.key(); buzz([30, 50, 60]); burst(30);
  setTimeout(() => talk($('keyChar'), 800), 300);
  await wait(2300);
}

/* ---------- 7 · shake → break → 8 · free → 9 · gift ---------- */
async function breakFree() {
  // all 3 keys collected → the cage still has 3 closed locks → each key opens one lock → the open cage shakes hard → Koinz breaks out
  const ch = $('shakeChar');
  makeCage(ch, 236, 0);
  $('bCoins').innerHTML = coins(0, 36);
  $('bKeys').innerHTML = GOLDKEY.repeat(3);
  $('bTitle').textContent = 'Unlocking the cage…'; $('bSub').textContent = '3 keys, 3 locks';
  show('break', 'fade'); await wait(700);
  const app = $('app'), k = app.offsetWidth / app.getBoundingClientRect().width;
  const keys = [...$('bKeys').children], locks = [...$('bCoins').children];
  for (let i = 0; i < 3; i++) {
    const kr = keys[i].getBoundingClientRect(), lr = locks[i].getBoundingClientRect();
    const dx = ((lr.left + lr.width / 2) - (kr.left + kr.width / 2)) * k, dy = ((lr.top + lr.height / 2) - (kr.top + kr.height / 2)) * k;
    await keys[i].animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) rotate(-20deg) scale(.7)` }], { duration: 520, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished;
    keys[i].style.opacity = 0;
    locks[i].outerHTML = coin(true, 36); const opened = $('bCoins').children[i]; opened.classList.add('bounceIn');
    setCage(ch, i + 1); // same cage, only this lock opens
    SFX.key(); buzz([25, 30, 40]); talk(ch, 400);
    await wait(380);
    if (i < 2) locks[i + 1] = $('bCoins').children[i + 1];
  }
  $('bTitle').textContent = 'All locks are open!'; $('bSub').textContent = 'Koinz is breaking free';
  await wait(600);
  // the open cage shakes harder and harder
  // the cage with all 3 locks open shakes hard
  for (const [cls, vib, vol] of [['shakeS', [40], .25], ['shakeM', [60, 40, 60], .4], ['shakeL', [90, 30, 90, 30, 90], .6]]) {
    ch.classList.remove('shakeS', 'shakeM', 'shakeL'); ch.classList.add(cls);
    SFX.rattle(14, vol); buzz(vib); talk(ch, 700);
    await wait(800);
  }
  ch.classList.remove('shakeS', 'shakeM', 'shakeL');
  SFX.crack(); buzz([200, 40, 120]); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
  shards(ch); await wait(380);
  show('free', 'fade'); $('freeChar').classList.remove('bounceIn'); void $('freeChar').offsetWidth; $('freeChar').classList.add('bounceIn');
  SFX.tada(); confetti(2600); setTimeout(() => talk($('freeChar'), 1400), 500);
  await wait(2700);
  show('gift', 'fade'); SFX.coin(); confetti(2200); setTimeout(() => talk($('jumpChar'), 900), 400);
}
function shards(ch) {
  const app = $('app'), r = ch.getBoundingClientRect(), a0 = app.getBoundingClientRect(), k = app.offsetWidth / a0.width;
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('div'); s.className = 'shard'; app.appendChild(s);
    const x = (r.left - a0.left) * k + r.width * k * (.25 + Math.random() * .5), y = (r.top - a0.top) * k + r.height * k * (.2 + Math.random() * .6);
    const a = Math.random() * Math.PI * 2, d = 220 + Math.random() * 260;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 300}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

/* ---------- confetti ---------- */
const cv = $('confetti'), cx = cv.getContext('2d'); let parts = [], raf = null, W = 0, H = 0;
function size() { W = cv.width = $('app').offsetWidth * 2; H = cv.height = $('app').offsetHeight * 2; }
addEventListener('resize', size); size();
const COLS = ['#FF9000', '#470C79', '#FDD46A', '#FFFFFF', '#8B3FD9', '#28C76F', '#FF5C8A'];
function spawn(n, top) { for (let i = 0; i < n; i++) parts.push({ x: top ? Math.random() * W : W / 2 + (Math.random() - .5) * 120, y: top ? -20 - Math.random() * 300 : H * .45, vx: top ? (Math.random() - .5) * 3 : (Math.random() - .5) * 18, vy: top ? 2 + Math.random() * 4 : -12 - Math.random() * 12, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 8 + Math.random() * 8, h: 5 + Math.random() * 6, c: COLS[i % COLS.length] }); }
function loop() {
  cx.clearRect(0, 0, W, H);
  parts.forEach(p => { p.vy += .25; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); cx.restore(); });
  parts = parts.filter(p => p.y < H + 60);
  raf = parts.length ? requestAnimationFrame(loop) : null;
}
function confetti(ms) { size(); const end = Date.now() + ms; spawn(90, true); const iv = setInterval(() => { if (Date.now() > end) return clearInterval(iv); spawn(14, true); }, 120); if (!raf) loop(); }
function burst(n) { size(); spawn(n, false); if (!raf) loop(); }

$('restart').addEventListener('click', () => location.reload());

/* ---------- demo mode (embedded in the case study): ?demo=discover|start|track|win&n=1|2 ----------
   The case study plays each phone only while the travelling K is next to it (postMessage play / pause). */
(() => {
  const q = new URLSearchParams(location.search), demo = q.get('demo'), n = q.get('n') || '1';
  if (!demo) return;
  document.documentElement.classList.add('demo');
  for (const k in SFX) SFX[k] = () => {};
  try { Object.defineProperty(navigator, 'vibrate', { value: null, configurable: true }); } catch (e) {}
  $('hint').style.display = 'none';
  let playing = false, gen = 0;
  const step = async ms => { const g = gen; await wait(ms); if (g !== gen || !playing) throw 'stop'; };
  const tap = async el => { if (!el) return; const r = el.getBoundingClientRect(), a = $('app').getBoundingClientRect(), k = $('app').offsetWidth / a.width;
    const d = document.createElement('i'); d.className = 'tapfx'; d.style.left = (r.left - a.left + r.width / 2) * k + 'px'; d.style.top = (r.top - a.top + r.height / 2) * k + 'px'; $('app').appendChild(d); setTimeout(() => d.remove(), 700); await step(450); };
  function reset() {
    S.keys = 0; S.started = false; S.done = false; S.busy = false; clearTimeout(barT); stopPeek();
    $('bar').className = ''; $('popup').classList.remove('on'); $('notif').classList.remove('show'); notifShown = false;
    SHEETS.forEach(s => closeSheet(s, true)); document.querySelectorAll('.scr').forEach(s => s.classList.remove('on', 'enter', 'fade')); cur = null; opened = false; $('loader').classList.remove('go');
  }
  const SEQ = {
    // 01 Discover: notification → opens Home → the caged K peeks in and out of the corner
    discover: async () => { show('lock', null); await step(1000); dropNotif(); await step(3400); await tap($('notif')); await step(400); },
    peek: async () => { show('home', null); onHome(); await step(600); startPeek(); await step(9500); stopPeek(); await step(600); },
    // 02 Start: the popup → See the mission → Let's go (the mission starts)
    start: async () => { show('home', null); onHome(); openPopup(); await step(2200); await tap($('seeMission')); closePopup(); show('details'); await step(2200);
      await tap($('details').querySelector('[data-act=letsGo]')); S.started = true; closeSheet('details'); await step(600); show('home', 'fade'); toast('Mission started'); await step(1600); },
    // 03 Track: the floating bar slides in on Home, then shrinks next to the wallet
    track: async () => { S.started = true; S.keys = 1; show('home', null); onHome(); $('mIcon').classList.remove('on'); await step(700); await floatBar(); await step(4200); await step(1500); },
    // 04 Win: the 3 keys open the 3 locks, the cage shakes and breaks, Koinz wins
    win: async () => { S.started = true; S.keys = 3; await breakFree(); await step(2600); }
  };
  async function loop() { const g = ++gen; while (playing && g === gen) { reset(); try { await SEQ[demo](); } catch (e) { if (e !== 'stop') console.error(e); return; } } }
  addEventListener('message', e => { if (e.data === 'play' && !playing) { playing = true; loop(); } if (e.data === 'pause') { playing = false; gen++; } });
  reset(); // first frame of each demo, shown still until the K arrives
  // tell the case study when every image is decoded, so the phone never shows a blank screen
  Promise.race([Promise.all([...PRELOAD, new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))]), new Promise(r => setTimeout(r, 4000))])
    .then(() => { try { parent.postMessage('ready', '*'); } catch (e) {} });
  ({ discover: () => show('lock', null), peek: () => { show('home', null); onHome(); }, start: () => { show('home', null); $('popup').classList.add('on'); }, track: () => { S.started = true; S.keys = 1; show('home', null); onHome(); }, win: () => { show('break', null); $('bCoins').innerHTML = coins(0, 36); $('bKeys').innerHTML = GOLDKEY.repeat(3); makeCage($('shakeChar'), 236, 0); } })[demo]?.();
  function keyMomentStatic() { $('kCoins').innerHTML = coins(0, 36); $('kIcons').innerHTML = GOLDKEY; }
})();
