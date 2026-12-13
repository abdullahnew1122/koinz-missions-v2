// shared 3D pieces (copied from the map demo): café building with its roof character, golden key, glow, sign
import * as THREE from '/map-demo/vendor/three.module.min.js';
let _s = 11; const rand = () => (_s = (_s * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + (b - a) * rand();
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .75, flatShading: true }, o));
export function signTexture(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = c.color; x.beginPath(); x.roundRect(6, 6, 500, 148, 34); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.beginPath(); x.roundRect(14, 14, 484, 132, 28); x.stroke();
  x.fillStyle = '#fff'; x.font = '900 64px Satoshi, "DM Sans", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.name, 256, 84);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function roofCharacter(kind, c) {
  const g = new THREE.Group();
  if (kind === 'cup') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.7, 3.2, 20), mat('#ffffff', { flatShading: false, roughness: .4 })); cup.position.y = 1.6; g.add(cup);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 1.92, 1.1, 20), mat(c.color, { flatShading: false })); band.position.y = 1.4; g.add(band);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(2, 20), mat('#6b3d22', { flatShading: false })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 3.15; g.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.9, .28, 10, 20), mat('#ffffff', { flatShading: false })); handle.position.set(2.2, 1.8, 0); g.add(handle);
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(.45 - i * .08, 10, 8), mat('#ffffff', { transparent: true, opacity: .7 })); st.position.set(Math.sin(i * 2) * .4, 4 + i * .9, 0); st.userData.steam = i; g.add(st); }
  } else if (kind === 'donut') {
    const d = new THREE.Mesh(new THREE.TorusGeometry(1.9, .95, 14, 28), mat('#e9b16a', { flatShading: false })); d.rotation.x = .25; d.position.y = 2.6; g.add(d);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(1.9, .78, 14, 28, Math.PI * 2), mat('#ff7eb0', { flatShading: false, roughness: .35 })); icing.rotation.x = .25; icing.position.set(0, 2.75, .15); g.add(icing);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, sp = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .45), mat(['#fff', '#ffd23f', '#6fd3ff', '#8b5cf6'][i % 4])); sp.position.set(Math.cos(a) * 1.9, 2.75 + Math.sin(a) * 1.9 * Math.sin(.25), Math.sin(a) * 1.9 * Math.cos(.25) + .9); sp.rotation.set(R(0, 3), R(0, 3), 0); g.add(sp); }
    g.userData.spin = true;
  } else if (kind === 'burger') {
    const layers = [['#e9a24c', 1.2, .9, 'bun'], ['#5a3a22', 1.25, .55], ['#ffd23f', 1.3, .2], ['#56b947', 1.32, .25], ['#e9a24c', 1.2, .5, 'bottom']];
    let y = .3; for (const [col, r, h, t] of layers.reverse()) { const m = new THREE.Mesh(t === 'bun' ? new THREE.SphereGeometry(r * 1.7, 18, 12, 0, 6.28, 0, Math.PI / 2) : new THREE.CylinderGeometry(r * 1.7, r * 1.7, h, 18), mat(col, { flatShading: false, roughness: .55 })); m.position.y = t === 'bun' ? y : y + h / 2; g.add(m); y += t === 'bun' ? 0 : h; }
    for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), mat('#fff6d8')); const a = R(0, 6.28), r = R(.3, 1.4); s.position.set(Math.cos(a) * r, 2.3 + (1.8 - r) * .7, Math.sin(a) * r); g.add(s); }
  } else if (kind === 'pot') {
    const pot = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 14, 0, 6.28, Math.PI / 2.4, Math.PI / 1.8), mat('#c58b3a', { metalness: .6, roughness: .35, flatShading: false })); pot.position.y = 2.3; g.add(pot);
    const rice = new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 10, 0, 6.28, 0, Math.PI / 2.6), mat('#f6dea0', { roughness: .9 })); rice.position.y = 2.3; g.add(rice);
    const chicken = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), mat('#b5652b')); chicken.position.set(.3, 3.4, .2); chicken.scale.set(1.2, .8, 1); g.add(chicken);
  } else if (kind === 'glass') {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.1, 4, 20, 1, true), mat('#ffffff', { transparent: true, opacity: .45, roughness: .05, flatShading: false, side: THREE.DoubleSide })); gl.position.y = 2; g.add(gl);
    const juice = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.05, 3.2, 20), mat('#ff9b1f', { flatShading: false, roughness: .3 })); juice.position.y = 1.7; g.add(juice);
    const slice = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .2, 14), mat('#ffd23f')); slice.rotation.z = Math.PI / 2; slice.position.set(1.5, 3.9, 0); g.add(slice);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 3.2, 8), mat('#e8588a')); straw.position.set(-.5, 4.3, 0); straw.rotation.z = .3; g.add(straw);
  }
  return g;
}
export function goldKey() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: .55, roughness: .28, emissive: '#e08a00', emissiveIntensity: .55, envMapIntensity: 1.4 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.9, .32, 12, 26), gold); bow.position.y = 1.5; g.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 2.6, 10), gold); shaft.position.y = -.3; g.add(shaft);
  for (const [y, w] of [[-1.3, .8], [-.8, .55]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, .32, .32), gold); t.position.set(w / 2, y, 0); g.add(t); }
  const k = new THREE.Mesh(new THREE.TorusGeometry(.38, .1, 8, 16), gold); k.position.y = 1.5; g.add(k);
  return g;
}
export function glowSprite(color, size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); s.scale.setScalar(size); return s;
}
export function checkTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#2FB36B'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 14; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(38, 66); x.lineTo(56, 84); x.lineTo(90, 46); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

