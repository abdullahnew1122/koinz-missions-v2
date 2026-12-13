// Koinz · live mission map — real streets (OpenStreetMap via OpenFreeMap), restyled as a toy world,
// with the café characters, golden keys, trees and the caged K drawn in 3D on top (three.js custom layer).
import * as THREE from '/map-demo/vendor/three.module.min.js';
import { RoomEnvironment } from '/map-demo/vendor/RoomEnvironment.js';
import { mat, signTexture, roofCharacter, goldKey, glowSprite, checkTexture } from '/live-map/kit.js';

const $ = id => document.getElementById(id);
const ML = window.maplibregl;
const RIYADH = [46.6560, 24.7560]; // Al Muruj, Riyadh (same spot as v1)
let s0 = 3; const rand = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + (b - a) * rand();

/* ---------- the map style: real data, game colours ---------- */
const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name']];
const style = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  light: { anchor: 'viewport', color: '#fff3dc', intensity: .32, position: [1.3, 200, 35] },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#5fae3e' } },
    { id: 'landuse', type: 'fill', source: 'omt', 'source-layer': 'landuse', paint: { 'fill-color': ['match', ['get', 'class'], 'residential', '#6db847', 'commercial', '#7ab94e', 'industrial', '#8fb85a', 'school', '#79c052', 'hospital', '#79c052', '#69b244'], 'fill-opacity': .9 } },
    { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', paint: { 'fill-color': ['match', ['get', 'class'], 'wood', '#2f7a34', 'grass', '#56a83a', 'farmland', '#8bc34a', 'sand', '#e3c286', 'wetland', '#5aa56a', 'rock', '#b8b2a2', '#58a83a'] } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#3f9a3a' } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#4cb4d8' } },
    { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': '#e3c286', 'line-width': 3 } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#4cb4d8', 'line-width': 3 } },
    // dirt roads: a dark rim + a sandy top, widths by road class
    { id: 'road-rim', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['!in', 'class', 'path', 'track', 'rail', 'transit', 'ferry'],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#9c6e40', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 4, 2], 18, ['match', ['get', 'class'], ['motorway', 'trunk'], 70, 'primary', 54, 'secondary', 44, 'tertiary', 36, 28]] } },
    { id: 'road', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['!in', 'class', 'path', 'track', 'rail', 'transit', 'ferry'],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#d8a860', '#e3bf7c'], 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 2.6, 1.2], 18, ['match', ['get', 'class'], ['motorway', 'trunk'], 60, 'primary', 46, 'secondary', 37, 'tertiary', 30, 22]] } },
    { id: 'road-stones', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15.5, filter: ['in', 'class', 'primary', 'secondary', 'tertiary', 'minor', 'residential', 'service'],
      paint: { 'line-color': '#c99a5c', 'line-width': ['interpolate', ['linear'], ['zoom'], 15.5, 1.5, 18, 5], 'line-dasharray': [.4, 3] } },
    { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', 'class', 'path', 'track'], paint: { 'line-color': '#e9cf98', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 1, 18, 6], 'line-dasharray': [1.5, 1] } },
    // buildings: toy houses in warm pastels, each one a different colour
    // far away: flat roofs; near the player the toy houses are built in 3D (see buildHouses)
    { id: 'buildings', type: 'fill', source: 'omt', 'source-layer': 'building', paint: { 'fill-color': '#d9a46a', 'fill-opacity': .85 } },
    { id: 'street-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 15,
      layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-max-angle': 30 },
      paint: { 'text-color': '#6b4423', 'text-halo-color': '#f7e3b6', 'text-halo-width': 2 } },
    { id: 'places', type: 'symbol', source: 'omt', 'source-layer': 'place', maxzoom: 15.5, filter: ['in', 'class', 'suburb', 'neighbourhood', 'quarter'],
      layout: { 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-transform': 'uppercase', 'text-letter-spacing': .12 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#3d7a2c', 'text-halo-width': 2 } },
  ],
};

/* ---------- map ---------- */
const map = new ML.Map({ container: 'map', style, center: RIYADH, zoom: 13.2, pitch: 0, bearing: 0, maxPitch: 68, attributionControl: { compact: true }, antialias: true });
map.dragRotate.enable(); map.touchZoomRotate.enableRotation();

/* ---------- 3D world on top (three.js custom layer) ---------- */
const scene = new THREE.Scene(), cam = new THREE.Camera();
scene.add(new THREE.HemisphereLight('#eaf6ff', '#3f6b2a', 1.1));
const sun = new THREE.DirectionalLight('#ffe2b0', 2.6); sun.position.set(-60, 100, 50); scene.add(sun);
let origin, meter, renderer;
const toLocal = (lng, lat) => { const m = ML.MercatorCoordinate.fromLngLat([lng, lat], 0); return new THREE.Vector3((m.x - origin.x) / meter, 0, (m.y - origin.y) / meter); };
const world3d = {
  id: 'world3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); renderer.autoClear = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  },
  render(gl, matrix) {
    if (!origin) return;
    const l = new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z).scale(new THREE.Vector3(meter, -meter, meter)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    cam.projectionMatrix = new THREE.Matrix4().fromArray(matrix).multiply(l);
    animate(); renderer.resetState(); renderer.render(scene, cam); map.triggerRepaint();
  },
};

/* ---------- mission content ---------- */
const CAFES = [
  { name: 'Bean Hive', kind: 'Coffee · Pastries', emoji: '☕', color: '#7B4A2E', accent: '#F3D9B1', roof: 'cup', key: true, at: [0, 1] },
  { name: 'Donut Dune', kind: 'Donuts · Desserts', emoji: '🍩', color: '#E8588A', accent: '#FFE1EC', roof: 'donut', key: true, at: [1.25, 1] },
  { name: 'Burger Fort', kind: 'Burgers · Fries', emoji: '🍔', color: '#D9481E', accent: '#FFE6B8', roof: 'burger', key: true, at: [2.5, 1] },
  { name: 'Kabsa House', kind: 'Saudi · Rice', emoji: '🍛', color: '#2F7D4F', accent: '#F6E7C4', roof: 'pot', key: false, at: [3.75, 1] },
  { name: 'Juice Oasis', kind: 'Fresh juice', emoji: '🍹', color: '#F2A515', accent: '#FFF4CF', roof: 'glass', key: true, at: [5, 1] },
];
const SCALE = 6, world = new THREE.Group(); scene.add(world);
const S = { keys: 1, center: RIYADH, you: null, follow: false, watch: null };

function cafeModel(c) {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(10, 28), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .18, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .05; g.add(shadow);
  const lot = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, .35, 28), mat('#d9bf8f', { roughness: 1 })); lot.position.y = .2; g.add(lot);
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 4.6, 6.4), mat(c.accent)); body.position.y = 2.6; g.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.3, .7, 6.7), mat(c.color)); base.position.y = .55; g.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.6, .6, 7), mat(c.color)); top.position.y = 5.2; g.add(top);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, .12), mat('#a7def2', { emissive: '#ffd59a', emissiveIntensity: .35, roughness: .1 })); glass.position.set(0, 2.4, 3.22); g.add(glass);
  for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.02, .12, 1.8), mat(i % 2 ? '#ffffff' : c.color)); st.position.set(-3.57 + i * 1.02, 3.95, 4.05); st.rotation.x = .38; g.add(st); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshStandardMaterial({ map: signTexture(c), roughness: .5 })); sign.position.set(0, 6.6, 2.9); g.add(sign);
  const post = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, .3), mat(c.color)); post.position.set(0, 6.6, 2.72); g.add(post);
  const ch = roofCharacter(c.roof, c); ch.position.y = 5.5; ch.scale.setScalar(1.55); g.add(ch); c.char = ch;
  if (c.key) {
    const k = goldKey(); k.position.set(0, 16, 0); k.scale.setScalar(1.9); g.add(k); c.keyObj = k;
    k.traverse(n => { if (n.isMesh) n.material = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: .55, roughness: .28, emissive: '#e08a00', emissiveIntensity: .55 }); });
    const halo = glowSprite('rgba(255,214,90,.9)', 13); halo.position.set(0, 16, 0); g.add(halo); c.halo = halo;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 2.2, 11, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 10.5; g.add(beam); c.beam = beam;
  } else { const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTexture(), depthWrite: false })); d.scale.setScalar(4); d.position.set(0, 13, 0); g.add(d); }
  g.scale.setScalar(SCALE); return g;
}

/* ---------- reading the real map: buildings and roads near the player ---------- */
function geoIndex() {
  const blds = map.querySourceFeatures('omt', { sourceLayer: 'building' }), roads = map.querySourceFeatures('omt', { sourceLayer: 'transportation' }), parks = [...map.querySourceFeatures('omt', { sourceLayer: 'park' }), ...map.querySourceFeatures('omt', { sourceLayer: 'landcover' }).filter(f => ['wood', 'grass'].includes(f.properties.class))];
  const polys = []; blds.forEach(f => { const g = f.geometry; const rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : []; rings.forEach(r => polys.push(r.map(([x, y]) => toLocal(x, y)))); });
  const segs = []; roads.forEach(f => { const g = f.geometry; const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; lines.forEach(l => { for (let i = 1; i < l.length; i++) segs.push([toLocal(...l[i - 1]), toLocal(...l[i])]); }); });
  const greens = []; parks.forEach(f => { const g = f.geometry; const rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : []; rings.forEach(r => greens.push(r.map(([x, y]) => toLocal(x, y)))); });
  const inside = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; };
  const bbox = r => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; r.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }); return { x0, x1, z0, z1 }; };
  const pb = polys.map(r => ({ r, b: bbox(r) }));
  const inBuilding = (p, pad = 0) => pb.some(({ r, b }) => p.x > b.x0 - pad && p.x < b.x1 + pad && p.z > b.z0 - pad && p.z < b.z1 + pad && (pad ? true : inside(p, r)));
  const roadDist = p => { let m = 1e9; for (const [a, b] of segs) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L)), x = a.x + dx * t - p.x, z = a.z + dz * t - p.z, d = x * x + z * z; if (d < m) m = d; } return Math.sqrt(m); };
  return { inBuilding, roadDist, greens, inside, bbox, blds };
}

function buildWorld() {
  world.clear(); const G = geoIndex();
  // a free spot near a target: off the buildings, close to a road
  const spot = (x, z, clear) => { for (let r = 0; r < 160; r += 8) for (let a = 0; a < 6.28; a += .5) { const p = new THREE.Vector3(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); if (!G.inBuilding(p, clear) && G.roadDist(p) < 45 && G.roadDist(p) > clear * .7) return p; } return new THREE.Vector3(x, 0, z); };
  // Koinz in his cage, a short walk away
  const cp = spot(80, -140, 40); const plaza = new THREE.Group(); plaza.position.copy(cp); world.add(plaza); S.cage = cp;
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, .5, 40), mat('#d8bf8e', { roughness: 1 })); p1.position.y = .25; plaza.add(p1);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 1.6, 8), mat('#8b5cc7')); p2.position.y = 1.2; plaza.add(p2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, l = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, 3.6, 6), mat('#6e3fb0')); l.position.set(Math.cos(a) * 10, 1.8, Math.sin(a) * 10); plaza.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat('#fff3c4', { emissive: '#ffcf66', emissiveIntensity: .8 })); b.position.set(Math.cos(a) * 10, 3.8, Math.sin(a) * 10); plaza.add(b); }
  plaza.scale.setScalar(SCALE * .9); cageSprite && plaza.add(cageSprite);
  const glow = glowSprite('rgba(185,120,255,.55)', 30); glow.position.set(0, 10, -1); plaza.add(glow);
  // cafés in a ring around the player, each on a free lot by a road
  CAFES.forEach((c, i) => { const a = -1.2 + c.at[0], d = 260 + (i % 2) * 140; const p = spot(Math.cos(a) * d, Math.sin(a) * d, 45); const g = cafeModel(c); g.position.copy(p); g.rotation.y = R(-.3, .3); world.add(g); c.group = g; c.pos = p; c.lnglat = toLngLat(p); });
  // trees: dense in parks, scattered along the streets, never inside a building or on a road
  const pts = [];
  G.greens.forEach(r => { const b = G.bbox(r), area = (b.x1 - b.x0) * (b.z1 - b.z0), n = Math.min(260, area / 160); for (let i = 0; i < n; i++) { const p = new THREE.Vector3(R(b.x0, b.x1), 0, R(b.z0, b.z1)); if (Math.hypot(p.x, p.z) < 950 && G.inside(p, r) && G.roadDist(p) > 7) pts.push(p); } });
  for (let i = 0; i < 4500 && pts.length < 1800; i++) { const a = R(0, 6.28), d = Math.sqrt(rand()) * 900, p = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), rd = G.roadDist(p); if (rd < 8 || rd > 22 || G.inBuilding(p, 3)) continue; pts.push(p); }
  const keep = pts.filter(p => CAFES.every(c => p.distanceTo(c.pos) > 50) && p.distanceTo(S.cage) > 70);
  const pine = keep.filter((_, i) => i % 3), round = keep.filter((_, i) => !(i % 3)), o = new THREE.Object3D();
  const inst = (geo, m, list, y, sc) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((p, i) => { const s = sc * (.85 + (i * 7 % 6) * .07); o.position.set(p.x, y * s, p.z); o.rotation.set(0, i, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); world.add(im); };
  const T = 3; // trees a bit bigger than life, like a game
  inst(new THREE.CylinderGeometry(.28, .38, 2, 6), mat('#6e4527'), keep, 1, T);
  inst(new THREE.ConeGeometry(1.9, 3.6, 7), mat('#1f6e3a'), pine, 2.9, T); inst(new THREE.ConeGeometry(1.5, 3, 7), mat('#2a8044'), pine, 4.4, T); inst(new THREE.ConeGeometry(1.05, 2.3, 7), mat('#1a5f33'), pine, 5.7, T);
  [['#3b8f3a', 0], ['#58a83c', 1], ['#7db43f', 2]].forEach(([c, k]) => inst(new THREE.IcosahedronGeometry(2.1, 0), mat(c), round.filter((_, i) => i % 3 === k), 3.3, T));
  // bushes and flowers along the pavements
  const small = []; for (let i = 0; i < 3000 && small.length < 900; i++) { const a = R(0, 6.28), d = Math.sqrt(rand()) * 700, p = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), rd = G.roadDist(p); if (rd < 6 || rd > 13 || G.inBuilding(p, 1)) continue; small.push(p); }
  inst(new THREE.IcosahedronGeometry(1, 0), mat('#3f8a35'), small.filter((_, i) => i % 2), .5, 2);
  ['#ffd23f', '#ff7eb0', '#ffffff'].forEach((c, k) => inst(new THREE.SphereGeometry(.4, 6, 4), mat(c, { emissive: c, emissiveIntensity: .2 }), small.filter((_, i) => i % 6 === k * 2), .4, 2));
  buildHouses(G.blds);
  paintKeys();
}
// the real building footprints, raised as toy houses: pastel walls, a coloured roof with an overhang
const WALLS = ['#fbe7c2', '#f6d9b4', '#ffe7cf', '#f3ecdf', '#f7dfc9', '#fdeec4'], ROOFS = ['#d36a45', '#c45a3c', '#dd8a52', '#e3a35f', '#b9614a', '#d36a45', '#7d9fb0', '#a678c9'];
function buildHouses(feats) {
  const seen = new Set(), pos = [], col = [], c = new THREE.Color(), RADIUS = 1100;
  const addGeo = (geo, wall, roof) => { const g = geo.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); c.set(n.getY(i) > .5 ? roof : wall); col.push(c.r, c.g, c.b); } };
  for (const f of feats) {
    const g = f.geometry, rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(q => q[0]) : [];
    for (const r of rings) {
      const pts = r.map(([x, y]) => toLocal(x, y)); if (pts.length < 4) continue;
      let cx = 0, cz = 0; pts.forEach(p => { cx += p.x; cz += p.z; }); cx /= pts.length; cz /= pts.length;
      if (Math.hypot(cx, cz) > RADIUS) continue;
      if (CAFES.some(k => k.pos && Math.hypot(k.pos.x - cx, k.pos.z - cz) < 48) || (S.cage && Math.hypot(S.cage.x - cx, S.cage.z - cz) < 60)) continue;
      const key = Math.round(cx) + ',' + Math.round(cz); if (seen.has(key)) continue; seen.add(key);
      const h = Math.min(22, Math.max(5, +(f.properties.render_height || 7))) * 1.1, hash = Math.abs(Math.round(cx * 7 + cz * 13));
      const wall = WALLS[hash % WALLS.length], roof = ROOFS[(hash >> 3) % ROOFS.length]; // mostly warm terracotta, a few blue and lilac roofs
      const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x, -p.z)));
      const body = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); body.rotateX(-Math.PI / 2); addGeo(body, wall, roof);
      // roof slab with a small overhang, so each house reads as a toy block with a coloured lid
      const grow = pts.map(p => new THREE.Vector2(cx + (p.x - cx) * 1.06, -(cz + (p.z - cz) * 1.06)));
      const lid = new THREE.ExtrudeGeometry(new THREE.Shape(grow), { depth: 1.2, bevelEnabled: false }); lid.rotateX(-Math.PI / 2); lid.translate(0, h, 0); addGeo(lid, roof, roof);
      if (hash % 3 === 0) { const ch = new THREE.BoxGeometry(1.6, 3, 1.6); ch.translate(cx + 2, h + 2.2, cz); addGeo(ch, '#b6553a', '#8a3a24'); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  world.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 })));
}
const toLngLat = p => new ML.MercatorCoordinate(origin.x + p.x * meter, origin.y + p.z * meter, 0).toLngLat();

// the caged K: the cage image with the live face from the face rig
let cageSprite;
async function makeCage() {
  const c = window.CHARS && window.CHARS.cage0; if (!c) return;
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const img = await load('/' + c.img.replace(/^\//, '')), face = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.svg));
  const cv = document.createElement('canvas'); cv.width = c.pw; cv.height = c.ph; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, c.pw, c.ph);
  const [[a, b, e], [cc, d, f]] = c.rt; x.setTransform(a, cc, b, d, e, f); x.drawImage(face, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  cageSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); const h = 17; cageSprite.scale.set(h * c.pw / c.ph, h, 1); cageSprite.position.set(0, 11, 0);
}

/* ---------- animation ---------- */
const clock = new THREE.Clock(); let flying = [];
function animate() {
  const t = clock.getElapsedTime();
  CAFES.forEach((c, i) => {
    if (c.keyObj && c.keyObj.parent === c.group) { c.keyObj.rotation.y = t * 1.6 + i; c.keyObj.position.y = 16 + Math.sin(t * 2 + i) * .6; c.halo.material.opacity = .7 + Math.sin(t * 3 + i) * .25; }
    if (c.char && c.char.userData.spin) c.char.rotation.y = t * .8;
    c.char && c.char.children.forEach(m => { if (m.userData.steam !== undefined) { const k = (t * .8 + m.userData.steam * .33) % 1; m.position.y = 4 + k * 3; m.material.opacity = .75 * (1 - k); } });
  });
  if (cageSprite) cageSprite.position.y = 11 + Math.sin(t * 1.6) * .3;
  flying = flying.filter(f => f(t));
}

/* ---------- HUD + interaction ---------- */
const keyDots = [...$('keys').children];
function paintKeys() { keyDots.forEach((k, i) => k.classList.toggle('on', i < S.keys)); $('hudSub').textContent = S.keys >= 3 ? 'Koinz is free 🎉' : `${S.keys} of 3 keys`; }
let current = null;
map.on('click', e => {
  // the cafés are tall, so a tap anywhere from the lot up to the key counts
  let best = null, bd = 1e9;
  CAFES.forEach(c => { if (!c.lnglat) return; const p = map.project(c.lnglat), dx = e.point.x - p.x, dy = e.point.y - p.y, h = 60 + 140 * map.getPitch() / 60; if (Math.abs(dx) < 50 && dy < 30 && dy > -h) { const d = Math.abs(dx) + Math.abs(dy) * .3; if (d < bd) { bd = d; best = c; } } });
  if (best) openCafe(best); else closeCard();
});
function openCafe(c) {
  current = c; S.follow = false; $('fGps').classList.remove('live');
  map.easeTo({ center: c.lnglat, zoom: 17.4, pitch: 60, duration: 1100, offset: [0, innerHeight * .12] });
  $('cLogo').textContent = c.emoji; $('cLogo').style.background = c.accent; $('cName').textContent = c.name;
  const from = S.you || S.center, m = Math.round(distM(from, [c.lnglat.lng, c.lnglat.lat]));
  $('cMeta').textContent = `${c.kind} · ${m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km'} away`;
  const done = !c.key; $('cTag').classList.toggle('done', done); $('cTag').querySelector('span').textContent = done ? 'Key collected ✓' : 'New for you · earns a key';
  $('cBtn').disabled = done; $('cBtn').textContent = done ? 'You already got this key' : 'Order here · get a key';
  $('card').classList.add('on');
}
function closeCard() { $('card').classList.remove('on'); current = null; }
$('cClose').onclick = closeCard;
$('cBtn').onclick = () => {
  const c = current; if (!c || !c.key) return; c.key = false; closeCard();
  const k = c.keyObj; c.group.remove(k); world.add(k); c.halo.visible = c.beam.visible = false;
  const from = c.pos.clone().setY(16 * SCALE), to = S.cage.clone().setY(30 * SCALE * .9), t0 = clock.getElapsedTime(); k.scale.setScalar(1.9 * SCALE);
  map.easeTo({ center: toLngLat(new THREE.Vector3().lerpVectors(c.pos, S.cage, .5)), zoom: 16, pitch: 55, duration: 1200 });
  flying.push(t => { const u = Math.min(1, (t - t0) / 1.6), e = 1 - Math.pow(1 - u, 3); k.position.lerpVectors(from, to, e); k.position.y += Math.sin(u * Math.PI) * 120; k.rotation.y = t * 6;
    if (u >= 1) { world.remove(k); S.keys++; paintKeys(); const ck = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTexture(), depthWrite: false })); ck.scale.setScalar(4); ck.position.set(0, 13, 0); c.group.add(ck); toast(S.keys >= 3 ? 'All 3 keys! 🎉' : `Key ${S.keys} of 3`, S.keys >= 3 ? 'Koinz is breaking free' : 'It flew to the cage'); return false; } return true; });
};
let toastT; function toast(a, b) { const t = $('toast'); t.innerHTML = a + (b ? `<small>${b}</small>` : ''); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1700); }
const distM = (a, b) => { const R0 = 6371e3, r = x => x * Math.PI / 180, dLat = r(b[1] - a[1]), dLng = r(b[0] - a[0]), h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(dLng / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(h)); };

/* ---------- live location ---------- */
let youMarker;
function showYou(ll) {
  S.you = ll;
  if (!youMarker) { const el = document.createElement('div'); el.className = 'you'; youMarker = new ML.Marker({ element: el }).setLngLat(ll).addTo(map); } else youMarker.setLngLat(ll);
  if (S.follow) map.easeTo({ center: ll, duration: 800 });
}
function startGps(first) {
  if (!navigator.geolocation) { status(false, 'No GPS in this browser'); first && begin(RIYADH); return; }
  S.watch = navigator.geolocation.watchPosition(p => {
    const ll = [p.coords.longitude, p.coords.latitude]; status(true, `Live · ±${Math.round(p.coords.accuracy)} m`);
    if (first) { first = false; S.follow = true; $('fGps').classList.add('live'); begin(ll); }
    showYou(ll);
  }, () => { status(false, 'Location off · showing Riyadh'); if (first) { first = false; begin(RIYADH); } }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 12000 });
}
function status(on, txt) { $('status').classList.toggle('on', on); $('status').querySelector('span').textContent = txt; }
$('fGps').onclick = () => { if (S.watch === null) { startGps(false); } S.follow = !S.follow || !S.you; $('fGps').classList.toggle('live', S.follow); if (S.you && S.follow) map.easeTo({ center: S.you, zoom: 16.6, pitch: 60, duration: 900 }); };
$('fCage').onclick = () => { if (S.cage) { S.follow = false; $('fGps').classList.remove('live'); map.easeTo({ center: toLngLat(S.cage), zoom: 17, pitch: 60, duration: 1000 }); } };
map.on('dragstart', () => { S.follow = false; $('fGps').classList.remove('live'); });

/* ---------- start: drop from the sky onto the player ---------- */
let mapReady = false, pending = null;
map.on('load', () => { mapReady = true; map.addLayer(world3d); if (pending) begin(pending); });
async function begin(center) {
  if (!mapReady) { pending = center; return; } pending = null;
  S.center = center; origin = ML.MercatorCoordinate.fromLngLat(center, 0); meter = origin.meterInMercatorCoordinateUnits();
  await makeCage();
  map.jumpTo({ center, zoom: 15.6, pitch: 0 }); // load the tiles around the player first
  map.once('idle', () => {
    buildWorld();
    map.jumpTo({ center, zoom: 13.4, pitch: 0, bearing: 0 });
    map.flyTo({ center, zoom: 16.4, pitch: 62, bearing: -22, duration: 3600, curve: 1.3, essential: true });
  });
}
$('askGo').onclick = () => { $('ask').classList.add('off'); startGps(true); };
$('askSkip').onclick = () => { $('ask').classList.add('off'); status(false, 'Location off · showing Riyadh'); begin(RIYADH); };
window.__live = { map, CAFES, openCafe, begin, S };
