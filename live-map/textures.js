// procedural textures for the game look: lawn, macro variation, Riyadh facades, roof concrete, grass tufts.
// Everything is drawn on canvases in the browser, so nothing extra is downloaded.
import * as THREE from '/map-demo/vendor/three.module.min.js';

let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
// draw something, repeated across the edges so the texture tiles without seams
const wrap = (sz, x, y, pad, f) => { for (const dx of [0, -sz, sz]) for (const dy of [0, -sz, sz]) { if ((dx && Math.abs(x + dx - sz / 2) > sz / 2 + pad) || (dy && Math.abs(y + dy - sz / 2) > sz / 2 + pad)) continue; f(x + dx, y + dy); } };
function tex(c, { srgb = true, repeat = true } = {}) { const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }

// close-up lawn: thousands of short blades over mottled soil-green
export function grassTexture() {
  const S = 512, [c, x] = canvas(S);
  x.fillStyle = '#4a7428'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const px = R(0, S), py = R(0, S), r = R(6, 26), col = pick(['rgba(70,110,35,.25)', 'rgba(110,140,50,.18)', 'rgba(40,75,25,.25)', 'rgba(120,110,60,.12)']);
    wrap(S, px, py, r, (X, Y) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }); }
  const greens = ['#355e1c', '#3f6b22', '#4b7a29', '#5a8a30', '#6c9a38', '#7da843', '#8fb54d', '#5f8f2e', '#a3bd5a'];
  x.lineCap = 'round';
  for (let i = 0; i < 16000; i++) {
    const px = R(0, S), py = R(0, S), a = R(0, 6.283), l = R(2.5, 7.5), col = pick(greens), w = R(.8, 1.7);
    wrap(S, px, py, 9, (X, Y) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); });
  }
  for (let i = 0; i < 260; i++) { x.fillStyle = pick(['#7a6a45', '#8d7c52', '#6b5c3c']); x.globalAlpha = .55; x.fillRect(R(0, S), R(0, S), R(1, 2.5), R(1, 2.5)); }
  x.globalAlpha = 1; return tex(c, { srgb: false });
}

// large soft blobs in three channels: R = light/dark, G = dry yellow patches, B = second octave
export function macroTexture() {
  const S = 256, [c, x] = canvas(S); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter';
  const blobs = (n, rgb, r0, r1, a) => { for (let i = 0; i < n; i++) { const px = R(0, S), py = R(0, S), r = R(r0, r1);
    wrap(S, px, py, r, (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }); } };
  blobs(70, '255,0,0', 18, 60, .2); blobs(26, '0,255,0', 14, 46, .55); blobs(90, '0,0,255', 8, 30, .4);
  return tex(c, { srgb: false });
}

// one bay of a Riyadh villa / apartment facade: 4 m wide, 3.4 m tall, white so the vertex colour tints the wall
export function facadeTexture() {
  const W = 160, H = 136, [c, x] = canvas(W, H);
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${pick(['120,100,70', '255,255,255', '90,80,60'])},${R(.03, .09)})`; x.fillRect(R(0, W), R(0, H), R(1, 4), R(1, 4)); }
  x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, H - 6, W, 3); // floor line
  const ao = x.createLinearGradient(0, H - 22, 0, H); ao.addColorStop(0, 'rgba(70,55,35,0)'); ao.addColorStop(1, 'rgba(70,55,35,.18)'); x.fillStyle = ao; x.fillRect(0, H - 22, W, 22); // grime under each floor
  const wx = 30, wy = 24, ww = 100, wh = 78;
  x.fillStyle = 'rgba(60,45,25,.22)'; x.fillRect(wx - 5, wy - 6, ww + 10, wh + 14); // recess shadow
  x.fillStyle = '#d9d2c4'; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); // stone frame
  const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#7fa3ba'); g.addColorStop(.4, '#2c4352'); g.addColorStop(1, '#141e26');
  x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
  x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + 26, wy); x.lineTo(wx, wy + 34); x.fill(); // reflection
  x.fillStyle = '#e9e3d6'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + 22, ww, 3); // mullions
  x.fillStyle = '#efe9dc'; x.fillRect(wx - 7, wy + wh + 3, ww + 14, 6); // sill
  return tex(c);
}

// flat roof: light concrete with stains
export function roofTexture() {
  const S = 128, [c, x] = canvas(S); x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${pick(['90,80,60', '255,255,255', '140,120,90'])},${R(.04, .12)})`; x.fillRect(R(0, S), R(0, S), R(1, 3), R(1, 3)); }
  x.strokeStyle = 'rgba(80,70,50,.12)'; x.lineWidth = 1; for (let i = 0; i <= S; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.moveTo(0, i); x.lineTo(S, i); x.stroke(); }
  return tex(c);
}

// a tuft of grass blades on a transparent background, for the crossed-plane tufts
export function tuftTexture() {
  const W = 128, H = 128, [c, x] = canvas(W, H);
  for (let i = 0; i < 46; i++) {
    const bx = R(18, 110), h = R(55, 122), lean = R(-30, 30), w = R(2.5, 5.5), g = x.createLinearGradient(0, H, 0, H - h);
    g.addColorStop(0, '#2f5418'); g.addColorStop(.6, pick(['#5e8f2c', '#6d9c34', '#557f28'])); g.addColorStop(1, pick(['#a9c35c', '#8fb24a', '#c2c870']));
    x.fillStyle = g; x.beginPath(); x.moveTo(bx - w, H); x.quadraticCurveTo(bx + lean * .3, H - h * .6, bx + lean, H - h); x.quadraticCurveTo(bx + lean * .3 + w * .4, H - h * .6, bx + w, H); x.fill();
  }
  return tex(c, { repeat: false });
}
