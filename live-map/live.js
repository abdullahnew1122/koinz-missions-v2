// Koinz · live mission map — real streets (OpenStreetMap via OpenFreeMap), restyled as a toy world,
// with the district's real cafés as 3D characters, golden keys, toy houses and trees on top (three.js custom layer).
import * as THREE from '/map-demo/vendor/three.module.min.js';
import { RoomEnvironment } from '/map-demo/vendor/RoomEnvironment.js';
import { mat, signTexture, roofCharacter, goldKey, glowSprite, checkTexture } from '/live-map/kit.js';
import { grassTexture, macroTexture, facadeTexture, roofTexture, tuftTexture } from '/live-map/textures.js';

const $ = id => document.getElementById(id);
const ML = window.maplibregl;
const RIYADH = [46.6560, 24.7560]; // Al Muruj, Riyadh (same spot as v1)
let s0 = 3; const rand = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; const R = (a, b) => a + (b - a) * rand();

/* ---------- the map style: real data, game colours ---------- */
const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name']];
const ROADW = (k) => ['interpolate', ['exponential', 1.6], ['zoom'], 12, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 3 * k, 1.4 * k], 18, ['match', ['get', 'class'], ['motorway', 'trunk'], 64 * k, 'primary', 50 * k, 'secondary', 40 * k, 'tertiary', 33 * k, 25 * k]];
const ROADS = ['!in', 'class', 'path', 'track', 'rail', 'transit', 'ferry'];
const style = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  light: { anchor: 'viewport', color: '#fff3dc', intensity: .3, position: [1.3, 200, 35] },
  sky: { 'sky-color': '#5b9fd6', 'horizon-color': '#e9e4d6', 'fog-color': '#dcd8c8', 'sky-horizon-blend': .55, 'horizon-fog-blend': .8, 'fog-ground-blend': .6, 'atmosphere-blend': 0 },
  layers: [
    // the lawn itself is drawn by the 'ground' layer (three.js, real-scale textures); this colour only shows past its edge
    { id: 'bg', type: 'background', paint: { 'background-color': '#55782f' } },
    { id: 'sand', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', 'class', 'sand', 'rock'], paint: { 'fill-color': '#c9b07c', 'fill-opacity': .55 } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#1f4a12', 'fill-opacity': .22 } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#3e8fae' } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#3e8fae', 'line-width': 3 } },
    // streets: pavement + kerb, asphalt, lane markings
    { id: 'sidewalk', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ROADS, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#c9c2b2', 'line-width': ROADW(1.42) } },
    { id: 'kerb', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ROADS, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#8f8b82', 'line-width': ROADW(1.1) } },
    { id: 'asphalt', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ROADS, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], '#45484d', '#55585d'], 'line-width': ROADW(1) } },
    { id: 'lane', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15, filter: ['in', 'class', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary'],
      paint: { 'line-color': '#e8e4d8', 'line-opacity': .85, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, .6, 18, 2.4], 'line-dasharray': [4, 5] } },
    { id: 'edge', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 16, filter: ['in', 'class', 'motorway', 'trunk', 'primary'],
      paint: { 'line-color': '#d9b54a', 'line-opacity': .8, 'line-width': ['interpolate', ['linear'], ['zoom'], 16, .6, 18, 1.8], 'line-offset': ['interpolate', ['exponential', 1.6], ['zoom'], 16, 2, 18, 8] } },
    { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', 'class', 'path', 'track'], paint: { 'line-color': '#b9a57e', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 1, 18, 5] } },
    // far away the blocks stay flat; near the player they are built in 3D (see buildHouses)
    { id: 'buildings', type: 'fill', source: 'omt', 'source-layer': 'building', paint: { 'fill-color': '#cfc3a9', 'fill-opacity': .9 } },
    { id: 'street-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 15.5,
      layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-max-angle': 30, 'text-letter-spacing': .04 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(20,24,20,.75)', 'text-halo-width': 1.6 } },
    { id: 'places', type: 'symbol', source: 'omt', 'source-layer': 'place', maxzoom: 15.5, filter: ['in', 'class', 'suburb', 'neighbourhood', 'quarter'],
      layout: { 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-transform': 'uppercase', 'text-letter-spacing': .18 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(20,24,20,.7)', 'text-halo-width': 2 } },
  ],
};

/* ---------- map ---------- */
const map = new ML.Map({ container: 'map', style, center: RIYADH, zoom: 13.2, pitch: 0, bearing: 0, maxPitch: 68, attributionControl: { compact: true }, antialias: true });
map.dragRotate.enable(); map.touchZoomRotate.enableRotation();

/* ---------- 3D: a real-scale lawn under the streets, and the world on top (two three.js custom layers) ---------- */
const scene = new THREE.Scene(), gscene = new THREE.Scene(), sscene = new THREE.Scene(), cam = new THREE.Camera();
scene.add(new THREE.HemisphereLight('#cfe0ff', '#4d5530', .8));
const SUN = new THREE.Vector3(-80, 50, -22).normalize(); // low afternoon sun from the west, shadows fall to the side of the view
const sun = new THREE.DirectionalLight('#ffdcae', 3.7); sun.position.copy(SUN).multiplyScalar(100); scene.add(sun);
let origin, meter, renderer, TX = {};
const toLocal = (lng, lat) => { const m = ML.MercatorCoordinate.fromLngLat([lng, lat], 0); return new THREE.Vector3((m.x - origin.x) / meter, 0, (m.y - origin.y) / meter); };
function setCam(args) {
  const matrix = args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args;
  const l = new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z).scale(new THREE.Vector3(meter, -meter, meter)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  cam.projectionMatrix = new THREE.Matrix4().fromArray(matrix).multiply(l);
}
function initRenderer(m, gl) {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const an = renderer.capabilities.getMaxAnisotropy();
  TX = { grass: grassTexture(), macro: macroTexture(), facade: facadeTexture(), roof: roofTexture(), tuft: tuftTexture() };
  Object.values(TX).forEach(t => { t.anisotropy = an; });
  TX.facade.repeat.set(1 / 3.6, -1 / 3.4); TX.facade.offset.set(0, 1 / 3.4); // extrude side uvs run v = 1 - height TX.roof.repeat.set(1 / 6, 1 / 6);
  buildGround();
}
const ground3d = {
  id: 'ground3d', type: 'custom', renderingMode: '3d', onAdd: initRenderer,
  render(gl, args) { if (!origin) return; setCam(args); renderer.resetState(); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); renderer.render(gscene, cam); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); },
};
const shade3d = {
  id: 'shade3d', type: 'custom', renderingMode: '3d', onAdd: initRenderer,
  render(gl, args) { if (!origin) return; setCam(args); renderer.resetState(); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); renderer.render(sscene, cam); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); },
};
const world3d = {
  id: 'world3d', type: 'custom', renderingMode: '3d', onAdd: initRenderer,
  render(gl, args) { if (!origin) return; setCam(args); animate(); renderer.resetState(); renderer.render(scene, cam); map.triggerRepaint(); },
};
// the lawn: close-up blade texture every 3.2 m, broken up by two octaves of soft patches and dry yellow spots, so it never looks tiled
function buildGround() {
  const geo = new THREE.PlaneGeometry(7000, 7000); geo.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { d: { value: TX.grass }, mc: { value: TX.macro }, far: { value: new THREE.Color('#55782f') } }, depthWrite: false,
    vertexShader: 'varying vec2 w; void main(){ w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D d, mc; uniform vec3 far; varying vec2 w;
      void main(){
        vec3 c = texture2D(d, w / 3.2).rgb;
        vec3 c2 = texture2D(d, w / 7.9 + .37).rgb; c = mix(c, c2, .35);
        vec4 a = texture2D(mc, w / 190.), b = texture2D(mc, w / 41. + .21);
        c *= .78 + .5 * a.r + .28 * b.b;
        c = mix(c, c * vec3(1.28, 1.15, .62), smoothstep(.35, .8, a.g) * .6);
        c = mix(c, far, smoothstep(1300., 2600., length(w)));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  GROUND = new THREE.Mesh(geo, m); gscene.add(GROUND);
}
// soft cast shadows on the lawn. They share one depth so overlaps never get darker than a single shadow.
const SHADOW = new THREE.MeshBasicMaterial({ color: '#0e1d07', transparent: true, opacity: .42, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide });
let GROUND;

/* ---------- mission content: the real cafés of the district ---------- */
const PALETTE = [['#7B4A2E', '#F3D9B1'], ['#E8588A', '#FFE1EC'], ['#D9481E', '#FFE6B8'], ['#2F7D4F', '#F6E7C4'], ['#F2A515', '#FFF4CF'], ['#4B6FD6', '#E4EBFF'], ['#8b5cc7', '#EFE4FF'], ['#0E8C8C', '#D9F4F1']];
const kindOf = p => {
  const n = ((p['name:en'] || p.name || '') + ' ' + (p.name || '')).toLowerCase(), c = p.class, s = p.subclass;
  if (/juice|عصير|fruit|smoothie/.test(n)) return { roof: 'glass', emoji: '🍹', label: 'Juice' };
  if (/kunaf|konaf|كناف|donut|dessert|sweet|cake|bakery|حلو/.test(n) || c === 'bakery' || c === 'ice_cream' || s === 'ice_cream') return { roof: 'donut', emoji: '🍩', label: 'Desserts' };
  if (c === 'cafe' || /coffee|cafe|café|كوفي|قهوة|java|starbucks|costa|tim hortons|half million/.test(n)) return { roof: 'cup', emoji: '☕', label: 'Coffee' };
  if (/burger|برجر|kudu|كودو|herfy|هرفي|hardee|wendy|mcdonald|chicken|دجاج|albaik|البيك|tazaj|طازج|kfc|shawarma|شاورما|pizza|بيتزا/.test(n) || c === 'fast_food') return { roof: 'burger', emoji: '🍔', label: 'Fast food' };
  return { roof: 'pot', emoji: '🍛', label: 'Restaurant' };
};
let CAFES = [];
const SCALE = 4.4, world = new THREE.Group(); scene.add(world);
const Q = new URLSearchParams(location.search), EMBED = Q.has('embed');
const S = { keys: Q.has('keys') ? Math.max(0, Math.min(3, +Q.get('keys') || 0)) : 1, center: RIYADH, you: null, follow: false, watch: null };
if (EMBED) document.body.classList.add('embed');
const toApp = msg => EMBED && parent !== window && parent.postMessage(msg, '*');
// the mission: (3 - keys) new cafés still hold a key, the cafés you already ordered from show a check
// the keys of this week's mission live in Al Muruj only; anywhere else the cafés are real and orderable, with no keys
const inMission = () => distM(S.center, RIYADH) < 1500;
function assignKeys() { const k = Math.min(3, S.keys), on = inMission(); [0, 2, 3, 1, 4, 5, 6, 7, 8].filter(i => i < CAFES.length).forEach((i, j) => { CAFES[i].key = on && j < 3 - k; CAFES[i].done = on && j >= 3 - k && j < 3; }); }
function placeCafes() { CAFES.forEach(c => { if (c.group) world.remove(c.group); c.keyObj = c.halo = c.beam = null; const g = cafeModel(c); g.position.copy(c.pos); g.rotation.y = c.rot; world.add(g); c.group = g; }); }
window.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'koinz-keys' && d.n !== S.keys) { S.keys = d.n; closeCard(); assignKeys(); placeCafes(); paintKeys(); } });

function cafeModel(c) {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(10.5, 28), new THREE.MeshBasicMaterial({ color: '#1d3a12', transparent: true, opacity: .25, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(1.4, .06, 1.4); g.add(shadow);
  const lot = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, .35, 28), mat('#e3c99a', { roughness: 1 })); lot.position.y = .2; g.add(lot);
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 4.6, 6.4), mat(c.accent)); body.position.y = 2.6; g.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.3, .7, 6.7), mat(c.color)); base.position.y = .55; g.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.6, .6, 7), mat(c.color)); top.position.y = 5.2; g.add(top);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, .12), mat('#a7def2', { emissive: '#ffd59a', emissiveIntensity: .35, roughness: .1 })); glass.position.set(0, 2.4, 3.22); g.add(glass);
  for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.02, .12, 1.8), mat(i % 2 ? '#ffffff' : c.color)); st.position.set(-3.57 + i * 1.02, 3.95, 4.05); st.rotation.x = .38; g.add(st); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshStandardMaterial({ map: signTexture(c), roughness: .5 })); sign.position.set(0, 6.6, 2.9); g.add(sign);
  const post = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, .3), mat(c.color)); post.position.set(0, 6.6, 2.72); g.add(post);
  for (const sx of [-1, 1]) { const t = new THREE.Group(); t.position.set(sx * 5.6, .3, 5.6); const leg = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 2.8, 6), mat('#8a6a4a')); leg.position.y = 1.4; t.add(leg); const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, .8, 8), mat(sx > 0 ? c.color : '#ffffff')); um.position.y = 2.9; t.add(um); g.add(t); }
  const ch = roofCharacter(c.roof, c); ch.position.y = 5.5; ch.scale.setScalar(1.55); g.add(ch); c.char = ch;
  if (c.key) {
    const k = goldKey(); k.position.set(0, 16, 0); k.scale.setScalar(1.9); g.add(k); c.keyObj = k;
    k.traverse(n => { if (n.isMesh) n.material = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: .55, roughness: .28, emissive: '#e08a00', emissiveIntensity: .55 }); });
    const halo = glowSprite('rgba(255,214,90,.9)', 13); halo.position.set(0, 16, 0); g.add(halo); c.halo = halo;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 2.2, 11, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 10.5; g.add(beam); c.beam = beam;
  } else if (c.done) { const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTexture(), depthWrite: false })); d.scale.setScalar(4); d.position.set(0, 13, 0); g.add(d); }
  g.scale.setScalar(SCALE); return g;
}

/* ---------- reading the real map: buildings, roads, parks and food places near the player ---------- */
const polyRings = g => g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [];
function geoIndex() {
  const blds = map.querySourceFeatures('omt', { sourceLayer: 'building' }), roads = map.querySourceFeatures('omt', { sourceLayer: 'transportation' }), parks = [...map.querySourceFeatures('omt', { sourceLayer: 'park' }), ...map.querySourceFeatures('omt', { sourceLayer: 'landcover' }).filter(f => ['wood', 'grass'].includes(f.properties.class))];
  const polys = []; blds.forEach(f => polyRings(f.geometry).forEach(r => polys.push(r.map(([x, y]) => toLocal(x, y)))));
  const segs = []; roads.forEach(f => { const g = f.geometry; const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; lines.forEach(l => { for (let i = 1; i < l.length; i++) segs.push([toLocal(...l[i - 1]), toLocal(...l[i])]); }); });
  const greens = []; parks.forEach(f => polyRings(f.geometry).forEach(r => greens.push(r.map(([x, y]) => toLocal(x, y)))));
  const inside = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; };
  const bbox = r => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; r.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }); return { x0, x1, z0, z1 }; };
  // spatial grid so lookups stay fast with thousands of buildings and roads
  const CELL = 60, grid = new Map(), cell = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  const put = (b, item) => { for (let x = Math.floor(b.x0 / CELL); x <= Math.floor(b.x1 / CELL); x++) for (let z = Math.floor(b.z0 / CELL); z <= Math.floor(b.z1 / CELL); z++) { const k = x + ',' + z; (grid.get(k) || grid.set(k, { b: [], s: [] }).get(k))[item.t].push(item.v); } };
  polys.forEach(r => put(bbox(r), { t: 'b', v: { r, b: bbox(r) } }));
  segs.forEach(([a, b]) => put({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }, { t: 's', v: [a, b] }));
  const near = (p, t) => { const out = new Set(), cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL); for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) { const g = grid.get(x + ',' + z); if (g) g[t].forEach(v => out.add(v)); } return out; };
  const inBuilding = (p, pad = 0) => { for (const { r, b } of near(p, 'b')) if (p.x > b.x0 - pad && p.x < b.x1 + pad && p.z > b.z0 - pad && p.z < b.z1 + pad && (pad ? true : inside(p, r))) return true; return false; };
  const roadDist = p => { let m = 3600; for (const [a, b] of near(p, 's')) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L)), x = a.x + dx * t - p.x, z = a.z + dz * t - p.z, d = x * x + z * z; if (d < m) m = d; } return Math.sqrt(m); };
  return { inBuilding, roadDist, greens, inside, bbox, blds, segs };
}

function pickCafes() {
  const FOOD = ['cafe', 'fast_food', 'restaurant', 'bakery', 'ice_cream'];
  const pois = map.querySourceFeatures('omt', { sourceLayer: 'poi' }).filter(f => FOOD.includes(f.properties.class) && (f.properties['name:en'] || f.properties.name) && f.geometry.type === 'Point');
  const uniq = new Map(); pois.forEach(f => { const n = f.properties['name:en'] || f.properties.name; if (!uniq.has(n)) uniq.set(n, f); });
  const list = [...uniq.values()].map(f => ({ f, p: toLocal(...f.geometry.coordinates) })).filter(x => Math.hypot(x.p.x, x.p.z) < 1100)
    .sort((a, b) => (a.f.properties.class === 'cafe' ? -250 : 0) + Math.hypot(a.p.x, a.p.z) - ((b.f.properties.class === 'cafe' ? -250 : 0) + Math.hypot(b.p.x, b.p.z)));
  const chosen = [];
  for (const x of list) { if (chosen.length >= 9) break; if (chosen.some(c => c.pos.distanceTo(x.p) < 120)) continue;
    const pr = x.f.properties, k = kindOf(pr), pal = PALETTE[chosen.length % PALETTE.length];
    chosen.push({ name: pr['name:en'] || pr.name, ar: pr['name:ar'] && pr['name:ar'] !== pr['name:en'] ? pr['name:ar'] : '', kind: k.label, emoji: k.emoji, roof: k.roof, color: pal[0], accent: pal[1], pos: x.p, lnglat: { lng: x.f.geometry.coordinates[0], lat: x.f.geometry.coordinates[1] } }); }
  // three new cafés hold a key, one is already done (1 of 3 keys)
  return chosen;
}

function buildWorld() {
  const T0 = performance.now(), lap = n => { (window.__t = window.__t || {})[n] = Math.round(performance.now() - T0); };
  world.clear(); sscene.clear(); const G = geoIndex(); lap('index');
  CAFES = pickCafes(); lap('cafes');
  CAFES.forEach(c => { c.rot = R(-.4, .4); c.group = null; }); assignKeys(); placeCafes();
  // trees: dense in parks, lining the streets, never inside a building or on a road
  const pts = [];
  G.greens.forEach(r => { const b = G.bbox(r), area = (b.x1 - b.x0) * (b.z1 - b.z0), n = Math.min(320, area / 120); for (let i = 0; i < n; i++) { const p = new THREE.Vector3(R(b.x0, b.x1), 0, R(b.z0, b.z1)); if (Math.hypot(p.x, p.z) < 1050 && G.inside(p, r) && G.roadDist(p) > 7 && !G.inBuilding(p)) pts.push(p); } });
  for (let i = 0; i < 11000 && pts.length < 3000; i++) { const a = R(0, 6.28), d = Math.sqrt(rand()) * 1050, p = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), rd = G.roadDist(p); if (rd < 9 || rd > 24 || G.inBuilding(p, 3)) continue; pts.push(p); }
  // street trees: a row on both kerbs, every ~11 m, wherever there is room
  const rows = [], rowSeen = new Set(); for (const [a, b] of G.segs) { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 6 || Math.hypot(a.x, a.z) > 950) continue;
    const nx = -dz / L, nz = dx / L; for (let t = 5; t < L; t += 11) for (const sd of [-1, 1]) { const off = 9.5 + (rand() * 1.5), p = new THREE.Vector3(a.x + dx * t / L + nx * off * sd, 0, a.z + dz * t / L + nz * off * sd);
      const kk = Math.round(p.x / 6) + ',' + Math.round(p.z / 6); if (rowSeen.has(kk)) continue; rowSeen.add(kk); if (rand() < .25 || G.inBuilding(p, 1.5) || G.roadDist(p) < 7.5) continue; rows.push(p); } }
  pts.push(...rows.slice(0, 5000));
  const keep = pts.filter(p => CAFES.every(c => p.distanceTo(c.pos) > 46));
  const palms = keep.filter((_, i) => i % 5 < 2), trees = keep.filter((_, i) => i % 5 >= 2), o = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, m, list, opt = {}) => {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((p, i) => { const sc = (opt.s || 1) * (.8 + ((i * 7919) % 13) / 13 * .45), q = opt.at ? opt.at(p, sc) : p;
      o.position.set(q.x, q.y || 0, q.z); o.rotation.set(opt.flat ? -Math.PI / 2 : 0, opt.flat ? 0 : i * 2.39, 0); o.scale.setScalar(sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      if (opt.tint) { col.set(opt.tint[i % opt.tint.length]).offsetHSL(0, 0, (((i * 31) % 9) - 4) * .012); im.setColorAt(i, col); } });
    (opt.into || world).add(im); return im; };
  const sx = -SUN.x / SUN.y, sz = -SUN.z / SUN.y; // where a shadow falls, per metre of height
  // shadows of trees and palms, stretched away from the sun
  inst(new THREE.CircleGeometry(1, 12), SHADOW, trees, { s: 4.4, flat: true, into: sscene, at: (p, k) => ({ x: p.x + sx * 5 * k / 4.4, y: .04, z: p.z + sz * 5 * k / 4.4 }) });
  inst(new THREE.CircleGeometry(1, 12), SHADOW, palms, { s: 3.6, flat: true, into: sscene, at: (p, k) => ({ x: p.x + sx * 8 * k / 3.6, y: .04, z: p.z + sz * 8 * k / 3.6 }) });
  // broadleaf trees: a lumpy crown of three clusters on a trunk
  const crown = mergeGeos([[2.6, 0, 3.6, 0], [1.9, 1.5, 3.0, .7], [2.0, -1.2, 3.2, -1], [1.7, .2, 4.8, .3]].map(([r, x, y, z]) => { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y + 1.5, z); return g; }));
  inst(new THREE.CylinderGeometry(.22, .4, 4.4, 7).translate(0, 2.2, 0), mat('#5b4330', { roughness: 1 }), trees, { s: 1.1 });
  inst(crown, mat('#ffffff', { roughness: .95 }), trees, { s: 1.1, tint: ['#3d6a26', '#4a7a2d', '#335c20', '#557f30', '#406f2a'] });
  // date palms: a ringed, slightly leaning trunk and a crown of drooping fronds
  inst(new THREE.CylinderGeometry(.26, .4, 8, 8, 6).translate(0, 4, 0), mat('#8a6b48', { roughness: 1 }), palms, { s: 1 });
  inst(palmCrown(), mat('#ffffff', { roughness: .8, flatShading: false, side: THREE.DoubleSide }), palms, { at: p => ({ x: p.x, y: 8, z: p.z }), tint: ['#4f7d2c', '#5a8632', '#46712a', '#6a8c3a'] });
  // grass tufts and low shrubs: parks, verges, and the open ground between houses
  const tufts = [];
  for (let i = 0; i < 4200 && tufts.length < 22000; i++) { const a = R(0, 6.28), d = Math.sqrt(rand()) * 800, c = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), rd = G.roadDist(c); if (rd < 8 || G.inBuilding(c, 1)) continue;
    for (let k = 0; k < 7; k++) { const p = new THREE.Vector3(c.x + R(-5, 5), 0, c.z + R(-5, 5)); if (G.roadDist(p) > 7) tufts.push(p); } }
  const tuftGeo = mergeGeos([0, Math.PI / 3, -Math.PI / 3].map(r => new THREE.PlaneGeometry(1.6, 1.1).translate(0, .55, 0).rotateY(r)), true);
  inst(tuftGeo, new THREE.MeshStandardMaterial({ map: TX.tuft, alphaTest: .45, side: THREE.DoubleSide, roughness: 1 }), tufts.filter(p => CAFES.every(c => p.distanceTo(c.pos) > 40)), { s: 1.4, tint: ['#ffffff', '#e6f0d0', '#d8e6b8', '#f2ecc8'] });
  const shrubs = tufts.filter((_, i) => i % 9 === 0);
  inst(new THREE.IcosahedronGeometry(.9, 1).scale(1, .7, 1).translate(0, .5, 0), mat('#ffffff', { roughness: 1 }), shrubs, { s: 1.3, tint: ['#3b6324', '#476f2a', '#56772f'] });
  ['#e9d44a', '#e27aa6', '#f2f0ea'].forEach((c, k) => inst(new THREE.SphereGeometry(.16, 5, 3), mat(c), tufts.filter((_, i) => i % 23 === k), { at: p => ({ x: p.x + .4, y: .9, z: p.z }) }));
  lap('trees'); buildHouses(G.blds); lap('houses');
  paintKeys();
}
// merge a few geometries into one (positions + normals, and uvs when asked)
function mergeGeos(list, uv) {
  const P = [], U = []; list.forEach(g => { g = g.index ? g.toNonIndexed() : g; P.push(...g.attributes.position.array); if (uv) U.push(...g.attributes.uv.array); });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); out.computeVertexNormals(); return out;
}
function palmCrown() {
  const fronds = [];
  for (let k = 0; k < 14; k++) {
    const g = new THREE.PlaneGeometry(4.6, .9, 10, 2); g.rotateX(-Math.PI / 2); const p = g.attributes.position, up = k % 2 ? .9 : .2;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 2.3, t = x / 4.6, z = p.getZ(i) * (1 - t * .75); p.setXYZ(i, x, up + x * .5 - t * t * 3.4 - Math.abs(z) * .5, z); }
    g.rotateY(k / 14 * Math.PI * 2 + (k % 3) * .15); fronds.push(g);
  }
  return mergeGeos(fronds);
}
// the real building footprints, raised as Riyadh villas and blocks: sand-coloured walls with windows, flat roofs with a parapet,
// water tanks on the roof, and a cast shadow on the lawn
const WALLS = ['#e2cfa8', '#d8c096', '#e9dcc2', '#cdb184', '#dcc6a0', '#c9ab7e', '#e6d4b4', '#bfa077'];
function buildHouses(feats) {
  const seen = new Set(), W = { p: [], u: [], c: [] }, Rf = { p: [], u: [], c: [] }, SH = [], tanks = [], c = new THREE.Color(), RADIUS = 1100;
  const sx = -SUN.x / SUN.y, sz = -SUN.z / SUN.y;
  const add = (geo, pick) => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i += 3) { const ny = n.getY(i), dst = pick(ny); if (!dst) continue;
      for (let j = i; j < i + 3; j++) { dst.T.p.push(p.getX(j), p.getY(j), p.getZ(j)); dst.T.u.push(uv.getX(j), uv.getY(j)); c.set(dst.col); dst.T.c.push(c.r, c.g, c.b); } } };
  for (const f of feats) {
    const g = f.geometry, rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(q => q[0]) : [];
    for (const r of rings) {
      const pts = r.map(([x, y]) => toLocal(x, y)); if (pts.length < 4) continue; pts.pop();
      let cx = 0, cz = 0; pts.forEach(p => { cx += p.x; cz += p.z; }); cx /= pts.length; cz /= pts.length;
      if (Math.hypot(cx, cz) > RADIUS) continue;
      if (CAFES.some(k => k.pos && Math.hypot(k.pos.x - cx, k.pos.z - cz) < 30)) continue;
      const key = Math.round(cx) + ',' + Math.round(cz); if (seen.has(key)) continue; seen.add(key);
      const hash = Math.abs(Math.round(cx * 7 + cz * 13)), h = Math.min(30, Math.max(6.8, +(f.properties.render_height || 7.5))), wall = WALLS[hash % WALLS.length];
      const roofCol = new THREE.Color(wall).lerp(new THREE.Color(hash % 4 ? '#9b9184' : '#b9a68a'), .45).getStyle();
      const v2 = pts.map(p => new THREE.Vector2(p.x, -p.z));
      const body = new THREE.ExtrudeGeometry(new THREE.Shape(v2), { depth: h, bevelEnabled: false }); body.rotateX(-Math.PI / 2);
      add(body, ny => ny > .5 ? { T: Rf, col: roofCol } : ny < -.5 ? null : { T: W, col: wall });
      // parapet around the flat roof
      let rad = 0; pts.forEach(p => { rad += Math.hypot(p.x - cx, p.z - cz); }); rad /= pts.length;
      if (rad > 2.5) { const k = 1 - .45 / rad, sh = new THREE.Shape(v2); sh.holes.push(new THREE.Path(v2.map(v => new THREE.Vector2(cx + (v.x - cx) * k, -cz + (v.y + cz) * k))));
        const par = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); par.rotateX(-Math.PI / 2); par.translate(0, h, 0); add(par, ny => ny < -.5 ? null : { T: Rf, col: wall }); }
      if (rad > 4 && hash % 5 < 3) tanks.push(new THREE.Vector3(cx + (hash % 3 - 1) * rad * .3, h, cz + ((hash >> 2) % 3 - 1) * rad * .3));
      // shadow: the footprint swept away from the sun, in a few steps
      const tri = THREE.ShapeUtils.triangulateShape(v2, []);
      for (const t of [0, .2, .4, .6, .8, 1]) { const ox = sx * h * t, oz = sz * h * t; tri.forEach(([a, b, d]) => [a, b, d].forEach(q => SH.push(pts[q].x + ox, .05, pts[q].z + oz))); }
    }
  }
  const mesh = (T, map) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(T.c, 3)); geo.computeVertexNormals();
    world.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .92, flatShading: true }))); };
  mesh(W, TX.facade); mesh(Rf, TX.roof);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(SH, 3)); sscene.add(new THREE.Mesh(sg, SHADOW));
  // rooftop water tanks and AC units, a familiar sight on Riyadh roofs
  const o = new THREE.Object3D(), put = (geo, m, list, dx) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((p, i) => { o.position.set(p.x + dx, p.y, p.z); o.rotation.y = i; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); world.add(im); };
  put(new THREE.CylinderGeometry(.75, .75, 1.5, 12).translate(0, .75, 0), mat('#f4f4f2', { flatShading: false, roughness: .5 }), tanks, 0);
  put(new THREE.BoxGeometry(1.2, .8, .9).translate(0, .4, 0), mat('#a9adb1', { roughness: .6 }), tanks, 2.2);
}
const toLngLat = p => new ML.MercatorCoordinate(origin.x + p.x * meter, origin.y + p.z * meter, 0).toLngLat();

/* ---------- animation ---------- */
const clock = new THREE.Clock(); let flying = [];
function animate() {
  const t = clock.getElapsedTime();
  CAFES.forEach((c, i) => {
    if (c.keyObj && c.keyObj.parent === c.group) { c.keyObj.rotation.y = t * 1.6 + i; c.keyObj.position.y = 16 + Math.sin(t * 2 + i) * .6; c.halo.material.opacity = .7 + Math.sin(t * 3 + i) * .25; }
    if (c.char && c.char.userData.spin) c.char.rotation.y = t * .8;
    c.char && c.char.children.forEach(m => { if (m.userData.steam !== undefined) { const k = (t * .8 + m.userData.steam * .33) % 1; m.position.y = 4 + k * 3; m.material.opacity = .75 * (1 - k); } });
  });
  flying = flying.filter(f => f(t));
}

/* ---------- HUD + interaction ---------- */
const keyDots = [...$('keys').children];
function paintKeys() { paintListCount && CAFES.length && paintListCount(); keyDots.forEach((k, i) => k.classList.toggle('on', i < S.keys)); $('hudSub').textContent = S.keys >= 3 ? 'Koinz is free 🎉' : `${S.keys} of 3 keys`; }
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
  $('cLogo').textContent = c.emoji; $('cLogo').style.background = c.accent; $('cName').textContent = c.name; $('cName').title = c.ar || '';
  const from = S.you || S.center, m = Math.round(distM(from, [c.lnglat.lng, c.lnglat.lat]));
  $('cMeta').textContent = `${c.ar ? c.ar + ' · ' : ''}${c.kind} · ${m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km'} ${S.you ? 'from you' : 'away'}`;
  const done = !c.key && c.done, plain = !c.key && !c.done; $('cTag').style.display = plain ? 'none' : ''; $('cTag').classList.toggle('done', done); $('cTag').querySelector('span').textContent = done ? 'Key collected ✓' : 'New for you · earns a key';
  $('cBtn').disabled = done; $('cBtn').textContent = done ? 'You already got this key' : plain ? 'Order here' : 'Order here · get a key';
  $('card').classList.add('on');
}
function closeCard() { $('card').classList.remove('on'); current = null; }
$('cClose').onclick = closeCard;
document.querySelector('.mission').onclick = () => toApp({ type: 'koinz-progress' });
$('cBtn').onclick = () => {
  const c = current; if (!c) return; if (!c.key) { closeCard(); toast('Order placed ✓', inMission() ? 'This café has no key this week' : 'This week’s keys are in Al Muruj, Riyadh'); return; } c.key = false; c.done = true; closeCard(); paintListCount();
  const k = c.keyObj; c.group.remove(k); world.add(k); c.halo.visible = c.beam.visible = false;
  const from = c.pos.clone().setY(16 * SCALE), t0 = clock.getElapsedTime(); k.position.copy(from); k.scale.setScalar(1.9 * SCALE);
  map.easeTo({ center: c.lnglat, zoom: 16.4, pitch: 58, duration: 1000 });
  // the key spins up into the sky, then lands in the mission bar
  flying.push(t => { const u = Math.min(1, (t - t0) / 1.3), e = u * u; k.position.y = from.y + e * 420; k.rotation.y = t * 8; k.scale.setScalar(1.9 * SCALE * (1 + u * .4));
    if (u >= 1) { world.remove(k); S.keys++; paintKeys(); keyDots[S.keys - 1] && keyDots[S.keys - 1].animate([{ transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.2,1.6,.4,1)' });
      const ck = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTexture(), depthWrite: false })); ck.scale.setScalar(4); ck.position.set(0, 13, 0); c.group.add(ck);
      if (EMBED) toApp({ type: 'koinz-key', n: S.keys }); else toast(S.keys >= 3 ? 'All 3 keys! 🎉' : `Key ${S.keys} of 3`, S.keys >= 3 ? 'Koinz is on his way' : `${3 - S.keys} more to go`); return false; } return true; });
};
let toastT; function toast(a, b) { const t = $('toast'); t.innerHTML = a + (b ? `<small>${b}</small>` : ''); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1700); }
const distM = (a, b) => { const R0 = 6371e3, r = x => x * Math.PI / 180, dLat = r(b[1] - a[1]), dLng = r(b[0] - a[0]), h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(dLng / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(h)); };

/* ---------- game compass (top strip) ---------- */
const cmp = $('cmp'), PX = 3.2;
{ let h = ''; const L = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -360; d <= 720; d += 15) { const n = ((d % 360) + 360) % 360; h += `<span style="left:${(d + 360) * PX}px" class="${L[n] !== undefined ? 'big' : ''}${n === 0 ? ' n' : ''}">${L[n] !== undefined ? L[n] : n}</span>`; }
  cmp.innerHTML = h; }
const paintCompass = () => { const b = ((map.getBearing() % 360) + 360) % 360; cmp.style.transform = `translateX(${-(b + 360) * PX}px)`; $('deg').textContent = Math.round(b) + '°'; };
map.on('rotate', paintCompass); map.on('load', paintCompass);

/* ---------- list of cafés that still hold a key (bottom sheet) ---------- */
const fmtM = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
function paintListCount() { const n = CAFES.filter(c => c.key).length; $('fListN').textContent = n || ''; }
function openList() {
  closeCard(); const from = S.you || S.center;
  const list = CAFES.filter(c => c.key).map(c => ({ c, d: distM(from, [c.lnglat.lng, c.lnglat.lat]) })).sort((a, b) => a.d - b.d);
  $('lSub').textContent = list.length ? `${list.length} ${list.length > 1 ? 'cafés' : 'café'} left · ${3 - Math.min(3, S.keys)} key${3 - S.keys === 1 ? '' : 's'} to free Koinz` : '';
  $('llist').innerHTML = list.length ? list.map(({ c, d }, i) => `<button class="lrow" data-i="${CAFES.indexOf(c)}"><span class="lg" style="background:${c.accent}">${c.emoji}</span><span class="ln"><b>${c.name}</b><small>${c.ar ? c.ar + ' · ' : ''}${c.kind} · ${fmtM(d)}${S.you ? ' from you' : ' away'}</small></span><span class="kk"><img src="/assets/key-gold.webp" alt="">Key</span></button>`).join('')
    : inMission() ? '<div class="lempty">You got all the keys 🎉<br>Koinz is free.</div>' : '<div class="lempty">No keys around you this week.<br>This week’s keys are in Al Muruj, Riyadh.</div>';
  $('lsheet').classList.add('on');
}
const closeList = () => $('lsheet').classList.remove('on');
$('fList').onclick = () => $('lsheet').classList.contains('on') ? closeList() : openList();
$('ldim').onclick = closeList; $('lClose').onclick = closeList;
$('llist').onclick = e => { const r = e.target.closest('.lrow'); if (!r) return; const c = CAFES[+r.dataset.i]; closeList(); setTimeout(() => openCafe(c), 250); };

/* ---------- live location: only when the user asks for it ---------- */
let youMarker;
function showYou(ll) {
  S.you = ll;
  if (!youMarker) { const el = document.createElement('div'); el.className = 'you'; youMarker = new ML.Marker({ element: el }).setLngLat(ll).addTo(map); } else youMarker.setLngLat(ll);
  if (S.follow) map.easeTo({ center: ll, duration: 800 });
}
function status(on, txt) { $('status').classList.toggle('on', on); $('status').querySelector('span').textContent = txt; }
function startGps() {
  if (!navigator.geolocation) { toast('Location is not available', 'in this browser'); return; }
  status(false, 'Finding you…'); let first = true;
  S.watch = navigator.geolocation.watchPosition(p => {
    const ll = [p.coords.longitude, p.coords.latitude]; status(true, `Live · ±${Math.round(p.coords.accuracy)} m`);
    if (first) { first = false; S.follow = true; $('fGps').classList.add('live'); showYou(ll);
      // far from the current world? build the map around the user, with the cafés near them
      if (distM(ll, S.center) > 1500) begin(ll, true); else map.flyTo({ center: ll, zoom: 16.6, pitch: 60, duration: 1600 }); }
    else showYou(ll);
  }, err => { S.watch = null; status(false, 'Location off · Al Muruj, Riyadh'); toast('Location is off', err.code === 1 ? 'Allow it in your browser to see your area' : 'Could not find you'); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
}
$('fGps').onclick = () => {
  if (S.watch === null) { startGps(); return; }
  S.follow = !S.follow; $('fGps').classList.toggle('live', S.follow); if (S.you && S.follow) map.easeTo({ center: S.you, zoom: 16.6, pitch: 60, duration: 900 });
};
map.on('dragstart', () => { S.follow = false; $('fGps').classList.remove('live'); });

/* ---------- start: drop from the sky onto Al Muruj ---------- */
let mapReady = false, pending = null;
map.on('load', () => { mapReady = true; map.addLayer(ground3d, 'sand'); map.addLayer(shade3d, 'buildings'); map.addLayer(world3d); if (pending) begin(...pending); });
function begin(center, keepYou) {
  if (!mapReady) { pending = [center, keepYou]; return; } pending = null;
  closeCard(); S.center = center; origin = ML.MercatorCoordinate.fromLngLat(center, 0); meter = origin.meterInMercatorCoordinateUnits();
  map.jumpTo({ center, zoom: 15.4, pitch: 0, bearing: 0 }); // load the tiles around the spot first
  const tIdle = performance.now();
  map.once('idle', () => {
    (window.__t = window.__t || {}).idle = Math.round(performance.now() - tIdle); buildWorld(); $('loading').classList.add('off'); toApp({ type: 'koinz-map-ready' });
    map.jumpTo({ center, zoom: 13.6, pitch: 0, bearing: 0 });
    map.flyTo({ center, zoom: 16.3, pitch: 62, bearing: -22, duration: 3400, curve: 1.3, essential: true });
  });
}
status(false, 'Al Muruj, Riyadh');
begin(RIYADH);
window.__live = { sscene, scene, map, get CAFES() { return CAFES; }, openCafe, begin, S };
