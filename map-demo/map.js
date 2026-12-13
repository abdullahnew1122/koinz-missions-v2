// Koinz · mission map demo — a small toy world: grass hills, forest, village, cafés with keys, Koinz caged in the middle.
import * as THREE from '/map-demo/vendor/three.module.min.js';
import { OrbitControls } from '/map-demo/vendor/OrbitControls.js';
import { RoomEnvironment } from '/map-demo/vendor/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // fixed seed: same world every time
const R = (a, b) => a + (b - a) * rand();

/* ---------- renderer, scene, camera ---------- */
const canvas = $('world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const SKY = new THREE.Color('#bfe3f0');
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 190, 380);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;

const camera = new THREE.PerspectiveCamera(42, 1, .5, 600);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .08; controls.enabled = false;
controls.minDistance = 30; controls.maxDistance = 230; controls.maxPolarAngle = 1.12; controls.minPolarAngle = .45;
controls.enablePan = true; controls.screenSpacePanning = false;

/* ---------- light ---------- */
scene.add(new THREE.HemisphereLight('#eaf6ff', '#3f6b2a', .85));
const sun = new THREE.DirectionalLight('#ffe2b0', 3.4);
sun.position.set(-60, 90, 40); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 260 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .4;
scene.add(sun);

/* ---------- world layout ---------- */
const CAFES = [
  { id: 'bean',   name: 'Bean Hive',    kind: 'Coffee · Pastries', emoji: '☕', color: '#7B4A2E', accent: '#F3D9B1', roof: 'cup',    angle: -.35, r: 46, key: true },
  { id: 'donut',  name: 'Donut Dune',   kind: 'Donuts · Desserts', emoji: '🍩', color: '#E8588A', accent: '#FFE1EC', roof: 'donut',  angle: .95,  r: 50, key: true },
  { id: 'burger', name: 'Burger Fort',  kind: 'Burgers · Fries',   emoji: '🍔', color: '#D9481E', accent: '#FFE6B8', roof: 'burger', angle: 2.2,  r: 47, key: true },
  { id: 'kabsa',  name: 'Kabsa House',  kind: 'Saudi · Rice',      emoji: '🍛', color: '#2F7D4F', accent: '#F6E7C4', roof: 'pot',    angle: 3.45, r: 50, key: false, visited: true },
  { id: 'juice',  name: 'Juice Oasis',  kind: 'Fresh juice',       emoji: '🍹', color: '#F2A515', accent: '#FFF4CF', roof: 'glass',  angle: 4.7,  r: 46, key: true },
];
CAFES.forEach(c => { c.x = Math.cos(c.angle) * c.r; c.z = Math.sin(c.angle) * c.r; });
const POND = { x: -14, z: 70, r: 13 };

// roads: a ring plus a spoke from the plaza to every café
const curves = [];
const ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; ring.push(new THREE.Vector3(Math.cos(a) * 30, 0, Math.sin(a) * 30 * .92)); }
curves.push(new THREE.CatmullRomCurve3(ring, true));
CAFES.forEach(c => {
  const a = c.angle, mid = new THREE.Vector3(Math.cos(a + .18) * 38, 0, Math.sin(a + .18) * 38);
  curves.push(new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 10, 0, Math.sin(a) * 10), new THREE.Vector3(Math.cos(a) * 30, 0, Math.sin(a) * 27.6), mid, new THREE.Vector3(c.x * .86, 0, c.z * .86)]));
});
const roadPts = []; curves.forEach(cv => cv.getSpacedPoints(160).forEach(p => roadPts.push(p)));
const distRoad = (x, z) => { let m = 1e9; for (const p of roadPts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };

/* ---------- terrain ---------- */
const noise = (x, z) => Math.sin(x * .045) * Math.cos(z * .05) * 2.2 + Math.sin(x * .11 + z * .07) * .9 + Math.cos(z * .13 - x * .05) * .7;
function height(x, z) {
  let h = noise(x, z);
  const rc = Math.hypot(x, z); h *= THREE.MathUtils.smoothstep(rc, 16, 30);           // flat plaza
  for (const c of CAFES) h *= THREE.MathUtils.smoothstep(Math.hypot(x - c.x, z - c.z), 7, 13); // flat café lots
  const dp = Math.hypot(x - POND.x, z - POND.z); if (dp < POND.r + 4) h -= (1 - THREE.MathUtils.smoothstep(dp, POND.r - 6, POND.r + 4)) * 2.6;
  const edge = Math.hypot(x, z); if (edge > 105) h += (edge - 105) * .35;             // rim of hills at the edge
  return h;
}
{
  const S = 260, N = 150, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [];
  const grassA = new THREE.Color('#58a83a'), grassB = new THREE.Color('#3d8a2e'), grassC = new THREE.Color('#86c24a'), sand = new THREE.Color('#d9b26a'), mud = new THREE.Color('#8a6a3c');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    const t = (Math.sin(x * .21) * Math.cos(z * .17) + 1) / 2, c = grassA.clone().lerp(grassB, t * .8).lerp(grassC, Math.max(0, Math.sin(x * .07 + z * .09)) * .35);
    const dr = distRoad(x, z), dp = Math.hypot(x - POND.x, z - POND.z);
    if (dr < 4.2) c.lerp(sand, 1 - THREE.MathUtils.smoothstep(dr, 2.4, 4.2));
    if (dp < POND.r + 2) c.lerp(mud, 1 - THREE.MathUtils.smoothstep(dp, POND.r - 2, POND.r + 2));
    if (Math.hypot(x, z) < 17) c.lerp(new THREE.Color('#cfb27c'), 1 - THREE.MathUtils.smoothstep(Math.hypot(x, z), 13, 17));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);
}
// road surface: a ribbon draped on the ground
function ribbon(curve, w, color, y = .06) {
  const pts = curve.getSpacedPoints(220), v = [], idx = [];
  pts.forEach((p, i) => {
    const t = curve.getTangentAt(i / (pts.length - 1)), n = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(w / 2);
    for (const s of [1, -1]) { const x = p.x + n.x * s, z = p.z + n.z * s; v.push(x, height(x, z) + y, z); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true; scene.add(m);
}
curves.forEach(c => ribbon(c, 4.6, '#a8794a', .04)); curves.forEach(c => ribbon(c, 3.4, '#dcb170', .07));
// stepping stones along the roads
{
  const g = new THREE.CylinderGeometry(.42, .5, .18, 6), m = new THREE.MeshStandardMaterial({ color: '#c79a5c', roughness: 1 });
  const pts = []; curves.forEach(cv => cv.getSpacedPoints(60).forEach(p => pts.push(p)));
  const inst = new THREE.InstancedMesh(g, m, pts.length), o = new THREE.Object3D();
  pts.forEach((p, i) => { o.position.set(p.x + R(-.6, .6), height(p.x, p.z) + .12, p.z + R(-.6, .6)); o.rotation.y = R(0, 3); o.scale.setScalar(R(.7, 1.1)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
  inst.receiveShadow = true; scene.add(inst);
}
// pond
{
  const w = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 40), new THREE.MeshStandardMaterial({ color: '#4cb4d8', roughness: .15, metalness: .1, transparent: true, opacity: .88 }));
  w.rotation.x = -Math.PI / 2; w.position.set(POND.x, -.55, POND.z); scene.add(w);
  const lilyG = new THREE.CircleGeometry(.9, 7), lilyM = new THREE.MeshStandardMaterial({ color: '#3f9a4a', roughness: .8 });
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(lilyG, lilyM); l.rotation.x = -Math.PI / 2; const a = R(0, 6.28), r = R(2, POND.r - 3); l.position.set(POND.x + Math.cos(a) * r, -.5, POND.z + Math.sin(a) * r); scene.add(l); }
}

/* ---------- helpers ---------- */
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .75, flatShading: true }, o));
const shadowed = o => { o.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); return o; };
const occupied = [];
const free = (x, z, r) => occupied.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r);

/* ---------- village houses ---------- */
function house(x, z, rot, wall, roof, s = 1) {
  const g = new THREE.Group(), w = 4.4 * s, d = 4 * s, h = 3 * s;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(wall)); body.position.y = h / 2; g.add(body);
  const rf = new THREE.Mesh(new THREE.CylinderGeometry(.01, w * .78, 2.4 * s, 4, 1), mat(roof)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, d / w * 1.05); rf.position.y = h + 1.15 * s; g.add(rf);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1 * s, 1.7 * s, .1), mat('#7a4b2c')); door.position.set(0, .85 * s, d / 2 + .02); g.add(door);
  for (const sx of [-1, 1]) { const win = new THREE.Mesh(new THREE.BoxGeometry(.8 * s, .8 * s, .1), mat('#9fd8ef', { emissive: '#3c6f86', emissiveIntensity: .25, roughness: .2 })); win.position.set(sx * 1.4 * s, 1.8 * s, d / 2 + .02); g.add(win); }
  const ch = new THREE.Mesh(new THREE.BoxGeometry(.6 * s, 1.4 * s, .6 * s), mat('#b6553a')); ch.position.set(w * .25, h + 1.4 * s, -d * .15); g.add(ch);
  g.position.set(x, height(x, z), z); g.rotation.y = rot; scene.add(shadowed(g)); occupied.push({ x, z, r: 4.2 * s });
}
const WALLS = ['#fbe7c2', '#f2d3a4', '#ffe1c7', '#e8eef9', '#f6dcc0'], ROOFS = ['#c8401e', '#2d7d92', '#d8731f', '#6a43c0', '#b23a3a'];
{
  let n = 0, tries = 0;
  while (n < 26 && tries++ < 3000) {
    const a = R(0, Math.PI * 2), r = R(18, 92), x = Math.cos(a) * r, z = Math.sin(a) * r, dr = distRoad(x, z);
    if (dr < 5.2 || dr > 11 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 5 || !free(x, z, 4.5) || CAFES.some(c => Math.hypot(c.x - x, c.z - z) < 14) || Math.hypot(x, z) < 20) continue;
    let best = null, bd = 1e9; for (const p of roadPts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p; } }
    house(x, z, Math.atan2(best.x - x, best.z - z), WALLS[n % WALLS.length], ROOFS[(n * 3) % ROOFS.length], R(.85, 1.15)); n++;
  }
}

/* ---------- cafés: each one has a character on the roof ---------- */
function signTexture(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = c.color; x.beginPath(); x.roundRect(6, 6, 500, 148, 34); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.beginPath(); x.roundRect(14, 14, 484, 132, 28); x.stroke();
  x.fillStyle = '#fff'; x.font = '900 64px Satoshi, "DM Sans", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.name, 256, 84);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function roofCharacter(kind, c) {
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
function goldKey() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: .55, roughness: .28, emissive: '#e08a00', emissiveIntensity: .55, envMapIntensity: 1.4 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.9, .32, 12, 26), gold); bow.position.y = 1.5; g.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 2.6, 10), gold); shaft.position.y = -.3; g.add(shaft);
  for (const [y, w] of [[-1.3, .8], [-.8, .55]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, .32, .32), gold); t.position.set(w / 2, y, 0); g.add(t); }
  const k = new THREE.Mesh(new THREE.TorusGeometry(.38, .1, 8, 16), gold); k.position.y = 1.5; g.add(k);
  return g;
}
function glowSprite(color, size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); s.scale.setScalar(size); return s;
}
const cafeGroups = [];
CAFES.forEach(c => {
  const g = new THREE.Group(); g.position.set(c.x, height(c.x, c.z), c.z); g.rotation.y = Math.atan2(-c.x, 150); g.scale.setScalar(1.3); // fronts turned toward the player's view
  // lot
  const lot = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, .35, 28), mat('#d9bf8f', { roughness: 1 })); lot.position.y = .1; g.add(lot);
  // building
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 4.6, 6.4), mat(c.accent)); body.position.y = 2.6; g.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.3, .7, 6.7), mat(c.color)); base.position.y = .55; g.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.6, .6, 7), mat(c.color)); top.position.y = 5.2; g.add(top);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, .12), mat('#a7def2', { emissive: '#ffd59a', emissiveIntensity: .35, roughness: .1 })); glass.position.set(0, 2.4, 3.22); g.add(glass);
  // striped awning
  for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.02, .12, 1.8), mat(i % 2 ? '#ffffff' : c.color)); st.position.set(-3.57 + i * 1.02, 3.95, 4.05); st.rotation.x = .38; g.add(st); }
  // sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshStandardMaterial({ map: signTexture(c), roughness: .5 })); sign.position.set(0, 6.6, 2.9); g.add(sign);
  const post = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, .3), mat(c.color)); post.position.set(0, 6.6, 2.72); g.add(post);
  // tables & umbrellas
  for (const sx of [-1, 1]) {
    const t = new THREE.Group(); t.position.set(sx * 5.6, .3, 5.6);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 2.8, 6), mat('#8a6a4a')); leg.position.y = 1.4; t.add(leg);
    const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, .8, 8), mat(sx > 0 ? c.color : '#ffffff')); um.position.y = 2.9; t.add(um);
    const tab = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .12, 12), mat('#ffffff')); tab.position.y = 1.05; t.add(tab);
    g.add(t);
  }
  // character on the roof
  const ch = roofCharacter(c.roof, c); ch.position.y = 5.5; ch.scale.setScalar(1.55); g.add(ch); c.char = ch;
  // floating key and a check: both are built, the mission state decides which one shows
  { const k = goldKey(); k.position.set(0, 15, 0); k.scale.setScalar(1.9); g.add(k); c.keyObj = k;
    const halo = glowSprite('rgba(255,214,90,.9)', 13); halo.position.set(0, 15, 0); g.add(halo); c.halo = halo;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 2.2, 10, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 10; g.add(beam); c.beam = beam;
    const done = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTexture(), depthWrite: false })); done.scale.setScalar(4); done.position.set(0, 13, 0); g.add(done); c.chk = done; }
  g.userData.cafe = c; scene.add(shadowed(g)); c.group = g; cafeGroups.push(g);
  occupied.push({ x: c.x, z: c.z, r: 14 });
});
function checkTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#2FB36B'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 14; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(38, 66); x.lineTo(56, 84); x.lineTo(90, 46); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- the plaza: Koinz locked in the middle ---------- */
const plaza = new THREE.Group(); scene.add(plaza);
{
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, .5, 40), mat('#d8bf8e', { roughness: 1 })); p1.position.y = .2; plaza.add(p1);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 1.6, 8), mat('#8b5cc7')); p2.position.y = 1.2; plaza.add(p2);
  const p3 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5, .5, 8), mat('#b48ae6')); p3.position.y = 2.2; plaza.add(p3);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, l = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, 3.6, 6), mat('#6e3fb0')); l.position.set(Math.cos(a) * 10, 1.8, Math.sin(a) * 10); plaza.add(l);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat('#fff3c4', { emissive: '#ffcf66', emissiveIntensity: .8 })); lamp.position.set(Math.cos(a) * 10, 3.8, Math.sin(a) * 10); plaza.add(lamp); }
  shadowed(plaza); occupied.push({ x: 0, z: 0, r: 15 });
}
// the caged K: a billboard built from the cage image + the live face from the face rig
let cageSprite;
(async () => {
  const c = window.CHARS && window.CHARS.cage0; if (!c) return;
  const img = await loadImg('/' + c.img.replace(/^\//, '')), faceImg = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.svg));
  const W = c.pw, H = c.ph, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  const [[a, b, e], [cc, d, f]] = c.rt; x.setTransform(a, cc, b, d, e, f); x.drawImage(faceImg, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  cageSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); const h = 17; cageSprite.scale.set(h * W / H, h, 1); cageSprite.position.set(0, 2.45 + h / 2, 0);
  plaza.add(cageSprite);
  const glow = glowSprite('rgba(185,120,255,.55)', 28); glow.position.set(0, 10, -1); plaza.add(glow);
})();
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

/* ---------- nature: forest, bushes, rocks, flowers, grass ---------- */
const trees = [];
{
  const pineM = [mat('#1f6e3a'), mat('#2a8044'), mat('#1a5f33')], roundM = [mat('#3b8f3a'), mat('#58a83c'), mat('#2f7a34'), mat('#7db43f')], trunkM = mat('#6e4527');
  const pineG = new THREE.ConeGeometry(1.9, 3.6, 7), roundG = new THREE.IcosahedronGeometry(2.1, 0), trunkG = new THREE.CylinderGeometry(.28, .38, 2, 6);
  const spots = [];
  for (let i = 0; i < 2600 && spots.length < 620; i++) {
    const x = R(-125, 125), z = R(-125, 125), r = Math.hypot(x, z);
    if (r > 128) continue; if (distRoad(x, z) < 4.6) continue; if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.5) continue; if (!free(x, z, 1.6)) continue;
    // denser forest toward the edges, clearings inside
    const dens = THREE.MathUtils.smoothstep(r, 25, 85) * .85 + (Math.sin(x * .09) * Math.cos(z * .08) > .35 ? .5 : 0);
    if (rand() > dens) continue;
    spots.push([x, z]); occupied.push({ x, z, r: 1.4 });
  }
  const pine = spots.filter((_, i) => i % 3 !== 0), round = spots.filter((_, i) => i % 3 === 0);
  const trunks = new THREE.InstancedMesh(trunkG, trunkM, spots.length), o = new THREE.Object3D();
  spots.forEach(([x, z], i) => { const s = R(.8, 1.35); o.position.set(x, height(x, z) + 1 * s, z); o.scale.setScalar(s); o.rotation.set(0, 0, 0); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix); });
  trunks.castShadow = true; scene.add(trunks);
  const layerPine = (m, k, y, sc) => { const im = new THREE.InstancedMesh(pineG, m, pine.length); pine.forEach(([x, z], i) => { const s = (.85 + (i * 7 % 5) * .1) * sc; o.position.set(x, height(x, z) + y * s / sc, z); o.rotation.y = i; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); trees.push(im); };
  layerPine(pineM[0], 0, 3.2, 1.15); layerPine(pineM[1], 1, 4.9, .9); layerPine(pineM[2], 2, 6.3, .62);
  roundM.forEach((m, k) => { const part = round.filter((_, i) => i % 4 === k), im = new THREE.InstancedMesh(roundG, m, part.length); part.forEach(([x, z], i) => { const s = R(.85, 1.3); o.position.set(x, height(x, z) + 3.4 * s, z); o.rotation.set(R(0, 3), R(0, 3), 0); o.scale.set(s, s * R(.9, 1.15), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); trees.push(im); });
}
function scatter(geo, material, count, minR, maxR, yOff, sMin, sMax, avoidRoad = 3.2, cast = false) {
  const im = new THREE.InstancedMesh(geo, material, count), o = new THREE.Object3D(); let n = 0, t = 0;
  while (n < count && t++ < count * 20) { const x = R(-maxR, maxR), z = R(-maxR, maxR), r = Math.hypot(x, z); if (r < minR || r > maxR) continue; if (distRoad(x, z) < avoidRoad) continue; if (Math.hypot(x - POND.x, z - POND.z) < POND.r) continue; if (!free(x, z, .4)) continue;
    const s = R(sMin, sMax); o.position.set(x, height(x, z) + yOff * s, z); o.rotation.set(0, R(0, 6), 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }
  im.count = n; im.castShadow = cast; im.receiveShadow = true; scene.add(im); return im;
}
scatter(new THREE.IcosahedronGeometry(1, 0), mat('#3f8a35'), 240, 14, 120, .55, .6, 1.3, 3.4, true);           // bushes
scatter(new THREE.DodecahedronGeometry(1, 0), mat('#a9a9a2'), 90, 16, 120, .3, .4, 1.1, 3.6, true);              // rocks
scatter(new THREE.ConeGeometry(.16, .9, 4), mat('#4f9e34'), 3200, 12, 125, .45, .7, 1.3, 2.6);                   // grass tufts
scatter(new THREE.ConeGeometry(.2, 1.1, 4), mat('#74b843'), 2000, 12, 125, .5, .7, 1.2, 2.6);                    // light grass
['#ffffff', '#ffd23f', '#ff7eb0', '#b48ae6'].forEach(c => scatter(new THREE.SphereGeometry(.22, 6, 4), mat(c, { emissive: c, emissiveIntensity: .15 }), 260, 14, 110, .35, .8, 1.2, 3));  // flowers
// fences along the plaza ring
{
  const g = new THREE.BoxGeometry(.18, 1, .18), m = mat('#c99a63'), pts = curves[0].getSpacedPoints(140), im = new THREE.InstancedMesh(g, m, pts.length * 2), o = new THREE.Object3D(); let n = 0;
  pts.forEach(p => { for (const k of [1.12, .88]) { const x = p.x * k, z = p.z * k; if (!free(x, z, .2) && Math.hypot(x, z) > 16) continue; if (CAFES.some(c => Math.abs(Math.atan2(z, x) - Math.atan2(c.z, c.x)) < .12)) continue; o.position.set(x, height(x, z) + .5, z); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); } });
  im.count = n; im.castShadow = true; scene.add(im);
}
// clouds (soft and low, part of the drop-in)
const clouds = [];
{
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, transparent: true, opacity: .95 });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(R(2.5, 4.5), 1), m); s.position.set(j * 3 - 6 + R(-1, 1), R(-.6, 1.2), R(-1.5, 1.5)); g.add(s); }
    const a = R(0, 6.28), r = R(30, 140); g.position.set(Math.cos(a) * r, R(38, 70), Math.sin(a) * r); g.scale.setScalar(R(.9, 1.6)); g.userData.v = R(.6, 1.4); scene.add(g); clouds.push(g);
  }
}
// "you are here" pin on the road near the plaza
const you = new THREE.Group();
{
  const ringM = new THREE.MeshBasicMaterial({ color: '#ff8a00', transparent: true, opacity: .55, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 32), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = .15; you.add(ring); you.userData.ring = ring;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(.9, 18, 14), mat('#ff8a00', { flatShading: false, emissive: '#ff8a00', emissiveIntensity: .35 })); pin.position.y = 1.6; you.add(pin);
  const p = curves[0].getPointAt(.82); you.position.set(p.x, height(p.x, p.z), p.z); scene.add(shadowed(you));
}

/* ---------- sizing ---------- */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 52 : 40; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- intro: drop in from above the clouds ---------- */
const portrait = () => innerWidth < innerHeight;
const HOME = { get pos() { return portrait() ? new THREE.Vector3(0, 150, 150) : new THREE.Vector3(0, 70, 92); }, target: new THREE.Vector3(0, 0, 6) };
const START = { pos: new THREE.Vector3(-30, 230, 160), target: new THREE.Vector3(0, 0, 0) };
const ease = t => 1 - Math.pow(1 - t, 3);
let flight = null;
function flyTo(pos, target, ms, done) { flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), ms, done }; controls.enabled = false; }
camera.position.copy(START.pos); controls.target.copy(START.target); camera.lookAt(START.target);

/* ---------- interaction ---------- */
const Q = new URLSearchParams(location.search), EMBED = Q.has('embed');
const S = { keys: Q.has('keys') ? Math.max(0, Math.min(3, +Q.get('keys') || 0)) : 1 };
if (EMBED) document.body.classList.add('embed');
const toApp = msg => EMBED && parent !== window && parent.postMessage(msg, '*');
// the mission: (3 - keys) cafés still hold a key, the ones already ordered from show a check, the rest are plain cafés
const ORDER = ['bean', 'donut', 'burger', 'juice', 'kabsa'];
function applyState() { const k = Math.min(3, S.keys);
  ORDER.forEach((id, j) => { const c = CAFES.find(x => x.id === id); c.key = j < 3 - k; c.visited = j >= 3 - k && j < 3;
    const has = c.keyObj.parent === c.group; c.keyObj.visible = c.halo.visible = c.beam.visible = c.key && has; c.chk.visible = !!c.visited; });
}
applyState();
window.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'koinz-keys' && d.n !== S.keys) { S.keys = d.n; closeCard(); applyState(); paintKeys(); } });
document.querySelector('.mission').addEventListener('click', () => toApp({ type: 'koinz-progress' }));
const keyDots = [...$('keys').children]; const paintKeys = () => { keyDots.forEach((k, i) => k.classList.toggle('on', i < S.keys)); $('hudSub').textContent = S.keys >= 3 ? 'Koinz is free 🎉' : `${S.keys} of 3 keys`; };
paintKeys();
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null, current = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || flight) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(cafeGroups, true)[0]; if (!hit) { closeCard(); return; }
  let o = hit.object; while (o && !o.userData.cafe) o = o.parent; if (o) openCafe(o.userData.cafe);
});
function openCafe(c) {
  current = c; $('hint').classList.remove('on');
  // look at the café from the front (the side the player sees), with its key in frame
  const target = new THREE.Vector3(c.x, 9, c.z), back = portrait() ? 1.7 : 1;
  flyTo(target.clone().add(new THREE.Vector3(-c.x * .12, 30 * back, 44 * back)), target.clone().add(new THREE.Vector3(0, 0, portrait() ? 8 : 4)), 1200, () => { controls.enabled = true; });
  $('cLogo').textContent = c.emoji; $('cLogo').style.background = c.accent; $('cName').textContent = c.name;
  $('cMeta').textContent = `${c.kind} · ${(Math.hypot(c.x - you.position.x, c.z - you.position.z) / 30).toFixed(1)} km`;
  const done = !c.key && c.visited, plain = !c.key && !c.visited; $('cTag').style.display = plain ? 'none' : ''; $('cTag').classList.toggle('done', done); $('cTag').querySelector('span').textContent = done ? 'Key collected ✓' : 'New for you · earns a key';
  $('cBtn').disabled = done; $('cBtn').textContent = done ? 'You already got this key' : plain ? 'Order here' : 'Order here · get a key';
  $('card').classList.add('on');
}
function closeCard() { $('card').classList.remove('on'); current = null; }
$('cClose').onclick = () => { closeCard(); flyTo(HOME.pos, HOME.target, 1100, () => { controls.enabled = true; }); };
$('cBtn').onclick = () => {
  const c = current; if (!c) return; if (!c.key) { if (!c.visited) { closeCard(); toast('Order placed ✓', 'This café has no key this week'); } return; }
  c.key = false; c.visited = true; $('card').classList.remove('on');
  // the key lifts off and flies to the cage in the middle
  const k = c.keyObj, from = new THREE.Vector3(); k.getWorldPosition(from); c.group.remove(k); scene.add(k); k.position.copy(from);
  c.halo.visible = false; c.beam.visible = false;
  const to = new THREE.Vector3(0, 12, 0), t0 = performance.now();
  flyTo(new THREE.Vector3(c.x * .55, 52, c.z * .55 + 40), new THREE.Vector3(c.x * .3, 4, c.z * .3), 1100);
  const step = () => { const t = Math.min(1, (performance.now() - t0) / 1400), e = ease(t); k.position.lerpVectors(from, to, e); k.position.y += Math.sin(t * Math.PI) * 14; k.rotation.y += .25; k.scale.setScalar(1.9 * (1 - e * .6));
    if (t < 1) requestAnimationFrame(step); else { scene.remove(k); S.keys = Math.min(3, S.keys + 1); paintKeys(); c.chk.visible = true;
      if (EMBED) { toApp({ type: 'koinz-key', n: S.keys }); setTimeout(() => flyTo(HOME.pos, HOME.target, 1300, () => { controls.enabled = true; }), 900); return; }
      toast(S.keys >= 3 ? 'All 3 keys! 🎉' : `Key ${S.keys} of 3`, S.keys >= 3 ? 'Koinz is breaking free' : 'Flying to the cage…'); setTimeout(() => flyTo(HOME.pos, HOME.target, 1300, () => { controls.enabled = true; }), 900); } };
  requestAnimationFrame(step);
};
let toastT; function toast(a, b) { const t = $('toast'); t.innerHTML = a + (b ? `<small>${b}</small>` : ''); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1600); }

/* ---------- minimap ---------- */
const mini = $('mini').getContext('2d');
function drawMini() {
  const W = 192, sc = W / 250; mini.clearRect(0, 0, W, W); mini.save(); mini.translate(W / 2, W / 2);
  mini.fillStyle = '#8fd06a'; mini.beginPath(); mini.arc(0, 0, W / 2, 0, 7); mini.fill();
  mini.fillStyle = '#4cb4d8'; mini.beginPath(); mini.arc(POND.x * sc, POND.z * sc, POND.r * sc, 0, 7); mini.fill();
  mini.strokeStyle = '#f2dcae'; mini.lineWidth = 4; mini.lineCap = 'round';
  curves.forEach(cv => { mini.beginPath(); cv.getSpacedPoints(40).forEach((p, i) => i ? mini.lineTo(p.x * sc, p.z * sc) : mini.moveTo(p.x * sc, p.z * sc)); mini.stroke(); });
  mini.fillStyle = '#8b5cc7'; mini.beginPath(); mini.arc(0, 0, 7, 0, 7); mini.fill();
  CAFES.forEach(c => { mini.fillStyle = c.key ? '#ffc531' : '#2FB36B'; mini.strokeStyle = '#fff'; mini.lineWidth = 2.5; mini.beginPath(); mini.arc(c.x * sc, c.z * sc, 7, 0, 7); mini.fill(); mini.stroke(); });
  // view cone
  const d = new THREE.Vector3(); camera.getWorldDirection(d); const a = Math.atan2(d.z, d.x), cx = controls.target.x * sc, cz = controls.target.z * sc;
  mini.fillStyle = 'rgba(255,255,255,.35)'; mini.beginPath(); mini.moveTo(you.position.x * sc, you.position.z * sc); mini.arc(you.position.x * sc, you.position.z * sc, 34, a - .5, a + .5); mini.closePath(); mini.fill();
  mini.fillStyle = '#ff8a00'; mini.strokeStyle = '#fff'; mini.lineWidth = 3; mini.beginPath(); mini.arc(you.position.x * sc, you.position.z * sc, 6, 0, 7); mini.fill(); mini.stroke();
  mini.restore();
}

/* ---------- loop ---------- */
const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  if (flight) { const k = Math.min(1, (performance.now() - flight.start) / flight.ms), e = ease(k); camera.position.lerpVectors(flight.p0, flight.p1, e); controls.target.lerpVectors(flight.t0, flight.t1, e); camera.lookAt(controls.target); if (k >= 1) { const d = flight.done; flight = null; d && d(); } }
  else controls.update();
  CAFES.forEach((c, i) => {
    if (c.keyObj && c.keyObj.parent === c.group) { c.keyObj.rotation.y = t * 1.6 + i; c.keyObj.position.y = 15 + Math.sin(t * 2 + i) * .6; c.halo.material.opacity = .7 + Math.sin(t * 3 + i) * .25; }
    if (c.char.userData.spin) c.char.rotation.y = t * .8;
    c.char.children.forEach(m => { if (m.userData.steam !== undefined) { m.position.y = 4 + ((t * .8 + m.userData.steam * .33) % 1) * 3; m.material.opacity = .75 * (1 - ((t * .8 + m.userData.steam * .33) % 1)); } });
  });
  if (cageSprite) cageSprite.position.y = 2.45 + 8.5 + Math.sin(t * 1.6) * .25;
  clouds.forEach(c => { c.position.x += c.userData.v * .02; if (c.position.x > 150) c.position.x = -150; });
  you.userData.ring.scale.setScalar(1 + (t % 1.4) / 1.4 * .9); you.userData.ring.material.opacity = .6 * (1 - (t % 1.4) / 1.4);
  renderer.render(scene, camera); drawMini();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__map = { scene, camera, controls, renderer, openCafe, CAFES };

// start the drop once the first frame is drawn
requestAnimationFrame(() => setTimeout(() => {
  $('loading').classList.add('off'); toApp({ type: 'koinz-map-ready' });
  flyTo(HOME.pos, HOME.target, 3400, () => { controls.enabled = true; $('hud').classList.add('on'); $('hint').classList.add('on'); setTimeout(() => $('hint').classList.remove('on'), 5000); });
}, 250));
