// =====================================================================
// استكشاف السيارة ثلاثي الأبعاد: 360 درجة، دخول للأقسام، عرض القطع، أصوات
// =====================================================================
import * as T from '../vendor/three-bundle.js';
import { MAT, cyl, box, rbox, helix, partModel } from './models3d.js';
import { Sfx } from './sfx.js';

const { OrbitControls, RoomEnvironment } = T;
const STATUS_COLOR = { overdue: 0xe11d48, urgent: 0xe11d48, soon: 0xf59e0b, ok: 0x22c55e, none: 0x94a3b8 };
const STATUS_ORDER = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

// ---------------- شكل السيارة (من نفس الرسمة الجانبية) ----------------
const K = 4.6 / 692;
const V = (x, y) => [(x - 406) * K, (261 - y) * K];
const HALF = 0.93; // نصف عرض الجسم
function widthFactor(x, y) {
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let f = 1 - 0.2 * sm(0.86, 1.32, y);           // سقف أضيق
  f *= 1 - 0.06 * sm(0.3, 0.04, y);              // أسفل الجسم
  f *= 1 - 0.13 * sm(-1.8, -2.32, x);            // مقدمة
  f *= 1 - 0.09 * sm(1.85, 2.32, x);             // مؤخرة
  return f;
}
function bodyShape() {
  const s = new T.Shape();
  const m = (x, y) => s.moveTo(...V(x, y)), l = (x, y) => s.lineTo(...V(x, y)), q = (cx, cy, x, y) => s.quadraticCurveTo(...V(cx, cy), ...V(x, y));
  m(60, 205); q(50, 176, 72, 160); l(122, 147); q(205, 131, 272, 127); l(342, 80); q(420, 62, 500, 66); q(585, 72, 642, 120);
  l(720, 127); q(750, 132, 752, 160); l(750, 200); q(747, 213, 730, 214); l(650, 214);
  s.absarc(...V(592, 214), 58 * K, 0, Math.PI, false);
  l(230, 214);
  s.absarc(...V(172, 214), 58 * K, 0, Math.PI, false);
  l(76, 214); q(62, 212, 60, 205);
  return s;
}
function taper(geo, half, pad = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (half) p.setZ(i, Math.sign(z || 1) * (half + pad) * widthFactor(x, y));
    else p.setZ(i, z * widthFactor(x, y));
  }
  p.needsUpdate = true;
}
function windowShape(pts) {
  const s = new T.Shape(); s.moveTo(...V(...pts[0]));
  for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...V(...p)) : s.quadraticCurveTo(...V(p[0], p[1]), ...V(p[2], p[3]));
  return s;
}
// شريحة زجاج منحنية بين نقطتين على الجانب (للزجاج الأمامي والخلفي)
function glassStrip(a, b, mat) {
  const A = V(...a), B = V(...b), n = 10, m = 16;
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); const nx = -dy / L, ny = dx / L; // عمودي للخارج
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const u = i / n, v = j / m * 2 - 1;
    const x = A[0] + dx * u, y = A[1] + dy * u;
    const bulge = 0.012 + 0.03 * (1 - v * v);
    const sx = x + nx * bulge * (nx < 0 ? -1 : 1), sy = y + Math.abs(ny) * bulge;
    pos.push(sx, sy, v * HALF * widthFactor(x, y) * 0.97);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a0 = i * (m + 1) + j, b0 = a0 + m + 1; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, mat);
}
function tube(points, r, mat, closed = false) {
  const c = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed);
  return new T.Mesh(new T.TubeGeometry(c, 64, r, 10, closed), mat);
}

// =====================================================================
export function openExplore(api, startArea = null) {
  const sfx = new Sfx();
  const root = document.createElement('div');
  root.className = 'xp';
  root.innerHTML = `
    <canvas class="xp-canvas"></canvas>
    <div class="xp-markers"></div>
    <header class="xp-top">
      <button class="xp-btn" data-x="close" aria-label="إغلاق">${api.icon('x')}</button>
      <nav class="xp-crumbs"></nav>
      <button class="xp-btn" data-x="spin" aria-label="لف 360">${api.icon('refresh')}<span>360</span></button>
      <button class="xp-btn" data-x="sound" aria-label="الصوت">${api.icon(sfx.on ? 'bell' : 'minus')}</button>
    </header>
    <p class="xp-hint">اسحب عشان تلف السيارة 360 درجة، واضغط على أي نقطة تدخل لها</p>
    <div class="xp-bottom"></div>
    <div class="xp-show hidden"><canvas class="xp-show-canvas"></canvas><div class="xp-show-info"></div></div>
    <div class="xp-loader"><div class="xp-load-ring"></div><span>تجهيز السيارة...</span></div>`;
  document.body.appendChild(root);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => root.classList.add('open'));
  const $ = s => root.querySelector(s);

  // ---------------- المشهد ----------------
  const canvas = $('.xp-canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  // دقة متكيفة: نبدأ بدقة مريحة للجوال، ونخففها تلقائياً إذا الجهاز تعب عشان تبقى الحركة ناعمة
  const MOBILE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  const DPR_MAX = Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2), DPR_MIN = Math.min(1, DPR_MAX);
  let dpr = DPR_MAX;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = false;
  const scene = new T.Scene();
  scene.background = new T.Color(0x0b1220);
  scene.fog = new T.Fog(0x0b1220, 14, 32);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new T.PerspectiveCamera(38, 1, 0.05, 100);
  camera.position.set(-9, 3.4, 9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.minDistance = 2.2; controls.maxDistance = 11; controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 0.55, 0); controls.enablePan = false;
  controls.autoRotateSpeed = 0.7;

  // إضاءة
  scene.add(new T.HemisphereLight(0xbcd2ff, 0x101522, 0.55));
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); scene.add(key);
  const rim = new T.DirectionalLight(0x60a5fa, 1.4); rim.position.set(5, 3, -6); scene.add(rim);
  const under = new T.PointLight(0x38bdf8, 0, 6); under.position.set(0, 0.2, 0); scene.add(under);

  // أرضية ومنصة دوارة
  const floor = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: 0x0e1628, metalness: 0.2, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const plat = new T.Mesh(new T.CylinderGeometry(3.3, 3.4, 0.06, 96), new T.MeshStandardMaterial({ color: 0x16203a, metalness: 0.25, roughness: 0.7 }));
  plat.position.y = -0.03; plat.receiveShadow = true; scene.add(plat);
  const ringMat = new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
  const ringMesh = new T.Mesh(new T.TorusGeometry(3.36, 0.012, 8, 160), ringMat); ringMesh.rotation.x = Math.PI / 2; ringMesh.position.y = 0.005; scene.add(ringMesh);
  // ظل ناعم تحت السيارة
  const shCan = document.createElement('canvas'); shCan.width = shCan.height = 128;
  { const x = shCan.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const shadow = new T.Mesh(new T.PlaneGeometry(5.6, 2.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(shCan), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.006; scene.add(shadow);
  const grid = new T.PolarGridHelper(12, 24, 12, 96, 0x1e2b4a, 0x16213a); grid.position.y = -0.059; scene.add(grid);
  // رافعة (تظهر عند رفع السيارة)
  const liftGroup = new T.Group(); scene.add(liftGroup); liftGroup.visible = false;
  [-0.9, 0.9].forEach(x => [-1, 1].forEach(z => {
    const p = cyl(0.06, 0.06, 1, MAT.color(0xf59e0b, 0.5, 0.4)); p.position.set(x, 0.5, z * 0.55); liftGroup.add(p);
  }));
  const liftPad = box(2.4, 0.05, 1.3, MAT.color(0xf59e0b, 0.5, 0.4)); liftGroup.add(liftPad);

  // ---------------- السيارة ----------------
  const car = new T.Group(); scene.add(car);
  const body = new T.Group(); car.add(body);
  const paint = new T.MeshStandardMaterial({ color: 0x2f5bea, metalness: 0.72, roughness: 0.24, envMapIntensity: 1.25, transparent: true, opacity: 1 });
  const glassMat = new T.MeshStandardMaterial({ color: 0x0b1220, metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.88, side: T.DoubleSide });
  const W = 1.62;
  const bodyGeo = new T.ExtrudeGeometry(bodyShape(), { depth: W, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 5, curveSegments: 28, steps: 1 });
  bodyGeo.translate(0, 0, -W / 2); taper(bodyGeo);
  const bodyMesh = new T.Mesh(bodyGeo, paint); bodyMesh.castShadow = true; body.add(bodyMesh);
  const edges = new T.LineSegments(new T.EdgesGeometry(bodyGeo, 28), new T.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0 }));
  body.add(edges);
  // الزجاج الجانبي
  const w1 = windowShape([[290, 126], [346, 86], [420, 71, 446, 72], [446, 124]]);
  const w2 = windowShape([[456, 72], [540, 74, 606, 122], [456, 124]]);
  [w1, w2].forEach(s => { const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -W / 2); taper(g, HALF, 0.006); body.add(new T.Mesh(g, glassMat)); });
  body.add(glassStrip([274, 126], [343, 81], glassMat));
  body.add(glassStrip([584, 73], [641, 119], glassMat));
  // الإضاءة والتفاصيل
  const headMat = new T.MeshStandardMaterial({ color: 0xeaf4ff, emissive: 0xcfe3ff, emissiveIntensity: 0.4, metalness: 0.2, roughness: 0.1 });
  const tailMat = new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xe11d48, emissiveIntensity: 0.6, roughness: 0.3 });
  [-1, 1].forEach(z => {
    const h = rbox(0.3, 0.07, 0.42, 0.02, headMat); h.position.set(-2.12, 0.66, z * 0.6); h.rotation.z = -0.25; h.rotation.y = z * 0.25; body.add(h);
    const t = rbox(0.12, 0.09, 0.42, 0.02, tailMat); t.position.set(2.24, 0.77, z * 0.6); t.rotation.y = -z * 0.3; body.add(t);
    const mir = rbox(0.14, 0.1, 0.18, 0.03, paint); mir.position.set(-0.72, 0.93, z * 0.98); body.add(mir);
    [0.02, 1.1].forEach(x => { const hd = box(0.17, 0.03, 0.02, MAT.metal()); hd.position.set(x, 0.79, z * 0.93 * widthFactor(x, 0.79) + z * 0.01); body.add(hd); });
  });
  const grille = rbox(0.06, 0.16, 1.0, 0.02, MAT.color(0x0f172a, 0.6, 0.3)); grille.position.set(-2.27, 0.42, 0); body.add(grille);
  const plate = box(0.02, 0.1, 0.32, MAT.color(0xf8fafc)); plate.position.set(2.31, 0.42, 0); body.add(plate);

  // الكبوت (يفتح)
  const hoodPivot = new T.Group(); hoodPivot.position.set(...V(272, 127), 0); body.add(hoodPivot);
  {
    const s = new T.Shape(); const P = (x, y) => { const v = V(x, y); return [v[0] - hoodPivot.position.x, v[1] - hoodPivot.position.y]; };
    s.moveTo(...P(124, 148)); s.quadraticCurveTo(...P(205, 131.5), ...P(272, 127.2)); s.lineTo(...P(272, 130.5)); s.quadraticCurveTo(...P(205, 135), ...P(124, 151.5)); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 1.66, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 });
    g.translate(0, 0.004, -0.83);
    const hood = new T.Mesh(g, paint); hood.castShadow = true; hoodPivot.add(hood);
  }

  // الكفرات
  const wheels = [];
  const WX = [V(172, 214)[0], V(592, 214)[0]], WR = 47 * K;
  WX.forEach((x, fi) => [-1, 1].forEach(z => {
    const steer = new T.Group(); steer.position.set(x, WR, z * 0.8); car.add(steer);
    const spin = new T.Group(); steer.add(spin);
    const tyre = new T.Mesh(new T.TorusGeometry(WR * 0.78, WR * 0.24, 20, 48), MAT.rubber()); tyre.scale.z = 1.25; tyre.castShadow = true; spin.add(tyre);
    const rimM = MAT.color(0xd1d5db, 0.9, 0.25);
    const rimDisc = cyl(WR * 0.62, WR * 0.62, 0.05, MAT.color(0x374151, 0.6, 0.4), 36); rimDisc.rotation.x = Math.PI / 2; rimDisc.position.z = -z * 0.02; spin.add(rimDisc);
    for (let i = 0; i < 5; i++) { const sp = box(0.045, WR * 1.15, 0.03, rimM); const a = i / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * WR * 0.3, Math.sin(a) * WR * 0.3, z * 0.06); sp.rotation.z = a - Math.PI / 2; spin.add(sp); }
    const lip = new T.Mesh(new T.TorusGeometry(WR * 0.6, 0.014, 8, 48), rimM); lip.position.z = z * 0.07; spin.add(lip);
    const hub = cyl(0.045, 0.045, 0.04, MAT.dark()); hub.rotation.x = Math.PI / 2; hub.position.z = z * 0.08; spin.add(hub);
    // فرامل (ما تلف مع الكفر)
    const disc = cyl(WR * 0.5, WR * 0.5, 0.025, MAT.metal(), 32); disc.rotation.x = Math.PI / 2; disc.position.z = -z * 0.03; steer.add(disc);
    const cal = rbox(0.09, 0.13, 0.07, 0.015, MAT.color(0xe11d48, 0.3, 0.4)); cal.position.set(0.1, 0.06, -z * 0.03); cal.rotation.z = -0.5; steer.add(cal);
    wheels.push({ steer, spin, front: fi === 0, z, disc, cal });
  }));

  // ---------------- القطع الداخلية (تبان في وضع الأشعة) ----------------
  const comps = []; // { obj, area, parts, mats }
  const inside = new T.Group(); car.add(inside);
  function comp(obj, area, parts, pos, rot) {
    if (pos) obj.position.set(...pos); if (rot) obj.rotation.set(...rot);
    const meshes = [];
    obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.userData.baseEmissive = o.material.emissive ? o.material.emissive.getHex() : 0; o.userData.baseEI = o.material.emissiveIntensity ?? 1; if (o.material.emissive) meshes.push(o); } });
    inside.add(obj); const c = { obj, area, parts, meshes }; comps.push(c); return c;
  }
  const G = () => new T.Group();
  // المحرك
  { const g = G(); const blk = rbox(0.5, 0.38, 0.66, 0.03, MAT.color(0x9ca3af, 0.6, 0.4)); g.add(blk);
    for (let i = 0; i < 4; i++) { const c = cyl(0.035, 0.035, 0.08, MAT.color(0x111827)); c.position.set(0, 0.24, -0.24 + i * 0.16); g.add(c); }
    comp(g, 'engine', ['oil', 'oilLevel', 'valves', 'timingChain', 'mounts', 'valveCover', 'pcv', 'throttle'], [-1.45, 0.5, 0.02]); }
  comp(rbox(0.46, 0.07, 0.6, 0.03, MAT.color(0x1f2937)), 'engine', ['valveCover', 'coils', 'sparkPlugs'], [-1.45, 0.73, 0.02]);
  { const g = G(); for (let i = 0; i < 4; i++) { const c = cyl(0.025, 0.025, 0.1, MAT.color(0xe11d48)); c.position.set(0, 0, -0.24 + i * 0.16); g.add(c); } comp(g, 'engine', ['sparkPlugs', 'coils'], [-1.45, 0.8, 0.02]); }
  comp(rbox(0.3, 0.14, 0.34, 0.03, MAT.color(0x111827)), 'engine', ['airFilter'], [-1.15, 0.74, -0.55]);
  comp(tube([[-1.15, 0.74, -0.38], [-1.2, 0.76, -0.2], [-1.3, 0.72, -0.1]], 0.045, MAT.rubber()), 'engine', ['throttle', 'airFilter']);
  comp(cyl(0.05, 0.05, 0.11, MAT.color(0x2563eb, 0.4, 0.4)), 'engine', ['oilFilter'], [-1.62, 0.3, 0.38], [Math.PI / 2, 0, 0]);
  comp(rbox(0.05, 0.36, 1.32, 0.015, MAT.color(0x334155, 0.5, 0.5)), 'engine', ['coolant', 'coolingSystem', 'hoses', 'radiatorCap'], [-2.02, 0.48, 0]);
  comp(cyl(0.16, 0.16, 0.03, MAT.dark(), 24), 'engine', ['fan'], [-1.94, 0.48, -0.3], [0, 0, Math.PI / 2]);
  comp(rbox(0.12, 0.14, 0.12, 0.02, MAT.clear(0xf0fdf4, 0.8)), 'engine', ['coolantLevel', 'coolant'], [-1.85, 0.72, 0.55]);
  comp(tube([[-1.98, 0.62, 0.3], [-1.8, 0.66, 0.25], [-1.62, 0.6, 0.2]], 0.03, MAT.rubber()), 'engine', ['hoses', 'thermostat']);
  comp(cyl(0.06, 0.06, 0.06, MAT.metal()), 'engine', ['waterPump'], [-1.45, 0.45, -0.4], [Math.PI / 2, 0, 0]);
  { const c = new T.CatmullRomCurve3([[-1.5, 0.3, 0], [-1.3, 0.55, 0], [-1.5, 0.68, 0], [-1.68, 0.45, 0]].map(p => new T.Vector3(p[0], p[1], p[2])), true);
    const m = new T.Mesh(new T.TubeGeometry(c, 60, 0.012, 6, true), MAT.rubber()); m.position.z = -0.38; comp(m, 'engine', ['driveBelt', 'beltReplace', 'tensioner']); }
  // الكهرباء
  { const g = G(); g.add(rbox(0.22, 0.18, 0.17, 0.02, MAT.color(0x1f2937)));
    const p = cyl(0.02, 0.02, 0.04, MAT.color(0xe11d48)); p.position.set(-0.06, 0.11, 0.05); g.add(p);
    comp(g, 'electrical', ['battery', 'batteryCheck', 'batteryCables'], [-1.22, 0.62, 0.62]); }
  comp(cyl(0.06, 0.06, 0.1, MAT.metal()), 'electrical', ['alternator'], [-1.32, 0.62, -0.38], [Math.PI / 2, 0, 0]);
  comp(cyl(0.045, 0.045, 0.14, MAT.color(0x6b7280, 0.6, 0.4)), 'electrical', ['starter'], [-1.18, 0.3, -0.3], [0, 0, Math.PI / 2]);
  comp(rbox(0.14, 0.06, 0.18, 0.015, MAT.color(0x0f172a)), 'electrical', ['fuses', 'electrical', 'wiring'], [-1.15, 0.68, 0.33]);
  comp(tube([[-1.22, 0.7, 0.55], [-1.3, 0.75, 0.3], [-1.6, 0.72, 0.2], [-1.95, 0.65, 0.5], [-2.08, 0.63, 0.55]], 0.01, MAT.color(0x111827)), 'electrical', ['wiring']);
  [-1, 1].forEach(z => comp(new T.Mesh(new T.SphereGeometry(0.05, 12, 12), MAT.glow(0xfffbe6)), 'electrical', ['bulbs', 'headlightLens'], [-2.15, 0.66, z * 0.6]));
  // القير
  comp(cyl(0.18, 0.12, 0.42, MAT.color(0xa1a1aa, 0.7, 0.35), 24), 'transmission', ['atf', 'atfCheck'], [-1.42, 0.38, -0.52], [Math.PI / 2, 0, 0]);
  [-1, 1].forEach(z => {
    comp(cyl(0.025, 0.025, 0.5, MAT.metal()), 'transmission', ['cvAxles'], [-1.5, 0.31, z * 0.5], [Math.PI / 2, 0, 0]);
    comp(cyl(0.05, 0.03, 0.09, MAT.rubber()), 'transmission', ['cvBoots'], [-1.53, 0.31, z * 0.68], [Math.PI / 2 * z, 0, 0]);
  });
  // التعليق
  wheels.forEach(w => {
    const g = G(); g.add(helix(0.075, 0.28, 5, 0.012, MAT.color(0x2f5bea, 0.5, 0.35))); const s = cyl(0.025, 0.025, 0.36, MAT.metal()); g.add(s);
    comp(g, 'wheels', ['shocks', 'strutMounts'], [w.steer.position.x, 0.58, w.z * 0.62]);
    if (w.front) comp(box(0.4, 0.03, 0.05, MAT.dark()), 'wheels', ['bushings', 'ballJoints', 'links'], [w.steer.position.x + 0.05, 0.22, w.z * 0.6], [0, 0.4 * w.z, 0]);
  });
  comp(box(0.06, 0.06, 1.3, MAT.dark()), 'wheels', ['rearAxle'], [WX[1] - 0.1, 0.28, 0]);
  comp(cyl(0.02, 0.02, 0.62, MAT.metal()), 'wheels', ['steering'], [-1.42, 0.3, 0], [Math.PI / 2, 0, 0]);
  // المقصورة
  { const seatM = MAT.color(0x1e293b, 0.05, 0.8);
    [-1, 1].forEach(z => { const g = G(); const b = rbox(0.44, 0.1, 0.42, 0.04, seatM); g.add(b); const bk = rbox(0.1, 0.55, 0.42, 0.04, seatM); bk.position.set(0.22, 0.28, 0); bk.rotation.z = -0.2; g.add(bk); comp(g, 'cabin', ['seatbelts'], [0.15, 0.42, z * 0.38]); });
    const rear = G(); const rb = rbox(0.42, 0.1, 1.3, 0.04, seatM); rear.add(rb); const rbk = rbox(0.1, 0.5, 1.3, 0.04, seatM); rbk.position.set(0.24, 0.26, 0); rbk.rotation.z = -0.25; rear.add(rbk); comp(rear, 'cabin', ['seatbelts'], [1.05, 0.42, 0]);
    comp(rbox(0.32, 0.22, 1.56, 0.05, MAT.color(0x111827, 0.1, 0.6)), 'cabin', ['acCompressor', 'acGas'], [-0.62, 0.78, 0]);
    comp(rbox(0.14, 0.04, 0.24, 0.01, MAT.color(0xf1e7c8, 0, 0.9)), 'cabin', ['cabinFilter', 'evaporator'], [-0.5, 0.62, -0.32]);
    comp(rbox(0.12, 0.05, 0.6, 0.02, MAT.color(0x94a3b8, 0.6, 0.4)), 'cabin', ['condenser', 'acGas'], [-2.08, 0.48, 0]);
    const sw = new T.Mesh(new T.TorusGeometry(0.17, 0.022, 12, 40), MAT.dark()); comp(sw, 'cabin', ['steering'], [-0.42, 0.9, 0.38], [0, Math.PI / 2, 0.45]);
  }
  // الزجاج والهيكل
  [-1, 1].forEach(z => comp(box(0.03, 0.02, 0.55, MAT.rubber()), 'glass', ['wipers'], [-0.88, 0.9, z * 0.33], [0, z * 0.25, 0.5]));
  comp(rbox(0.14, 0.18, 0.14, 0.02, MAT.clear(0x93c5fd, 0.8)), 'glass', ['washer'], [-1.9, 0.6, -0.6]);
  // الوقود والعادم
  comp(rbox(0.6, 0.2, 1.0, 0.06, MAT.dark()), 'fuel', ['fuelFilter', 'fuelTankAirFilter', 'fuelLines'], [0.9, 0.2, 0]);
  comp(tube([[1.55, 0.32, 0.6], [1.7, 0.6, 0.8], [1.78, 0.74, 0.86]], 0.035, MAT.metal()), 'fuel', ['vapor'], null);
  comp(tube([[-1.55, 0.3, 0.1], [-1.2, 0.14, 0.12], [0.2, 0.12, 0.18], [1.6, 0.14, 0.3], [2.25, 0.17, 0.4]], 0.03, MAT.metal()), 'fuel', ['exhaust', 'exhaustMounts']);
  comp(cyl(0.08, 0.08, 0.36, MAT.metal(), 24), 'fuel', ['catalyst'], [-0.8, 0.13, 0.12], [0, 0, Math.PI / 2]);
  comp(cyl(0.12, 0.12, 0.5, MAT.metal(), 24), 'fuel', ['exhaust'], [1.75, 0.16, 0.32], [0, 0, Math.PI / 2]);
  // الحساسات (نقاط مضيئة)
  const SENS = [
    ['mapSensor', [-1.32, 0.78, -0.12]], ['mapClean', [-1.32, 0.78, -0.12]], ['crankSensor', [-1.62, 0.32, 0.25]], ['camSensors', [-1.24, 0.78, 0.35]],
    ['o2Up', [-1.25, 0.16, 0.12]], ['o2Down', [-0.55, 0.13, 0.14]], ['knockSensor', [-1.45, 0.45, 0.35]], ['coolantTempSensor', [-1.6, 0.66, 0.2]],
    ['oilPressureSwitch', [-1.6, 0.35, -0.2]], ['ambientSensor', [-2.28, 0.3, -0.5]], ['acPressure', [-2.0, 0.6, -0.5]], ['throttleSensor', [-1.3, 0.72, -0.1]],
    ['pedalSensor', [-0.6, 0.42, 0.38]], ['brakeSwitch', [-0.6, 0.5, 0.3]], ['steeringAngle', [-0.5, 0.82, 0.38]], ['fuelLevel', [0.9, 0.32, 0.2]], ['obdScan', [-0.4, 0.55, 0.2]]
  ];
  const sensorMeshes = [];
  SENS.forEach(([id, p]) => { const m = new T.Mesh(new T.SphereGeometry(0.035, 14, 14), MAT.glow(0x22d3ee)); const c = comp(m, 'sensors', [id], p); sensorMeshes.push(c); });
  wheels.forEach(w => { const m = new T.Mesh(new T.SphereGeometry(0.03, 12, 12), MAT.glow(0x22d3ee)); comp(m, 'sensors', ['absSensors', 'absSensorReplace', 'tpms'], [w.steer.position.x + 0.12, WR + 0.12, w.z * 0.72]); });
  [-0.5, -0.17, 0.17, 0.5].forEach(z => { const m = new T.Mesh(new T.SphereGeometry(0.025, 12, 12), MAT.glow(0x22d3ee)); comp(m, 'sensors', ['parkingSensors', 'parkingSensorReplace'], [2.3, 0.36, z]); });
  inside.visible = false;

  // ---------------- حالات القطع والمناطق ----------------
  const statusOf = id => api.rows.find(r => r.part.id === id)?.status || 'none';
  const worst = ids => ids.map(statusOf).reduce((w, s) => STATUS_ORDER[s] < STATUS_ORDER[w] ? s : w, 'none');
  comps.forEach(c => { c.status = worst(c.parts); });

  // ---------------- مواقع الكاميرا لكل قسم ----------------
  const LIFT = 1.05;
  const VIEWS = {
    home:         { pos: [-5.6, 2.3, 5.6], tgt: [0, 0.55, 0] },
    engine:       { pos: [-3.7, 2.5, 2.3], tgt: [-1.45, 0.55, 0], hood: true, xray: true },
    electrical:   { pos: [-3.4, 2.2, 3.0], tgt: [-1.4, 0.6, 0.3], hood: true, xray: true },
    transmission: { pos: [-3.7, 0.35, 3.2], tgt: [-1.2, 0.35 + LIFT, 0], lift: true, xray: true },
    wheels:       { pos: [-2.6, 0.9, 2.8], tgt: [-1.4, 0.35, 0.7], xray: true, steer: true },
    cabin:        { pos: [1.9, 2.5, 1.7], tgt: [-0.2, 0.7, 0], xray: true },
    glass:        { pos: [-3.6, 2.2, 1.3], tgt: [-0.7, 0.95, 0], hood: false },
    fuel:         { pos: [3.8, 0.3, 3.5], tgt: [0.9, 0.3 + LIFT, 0], lift: true, xray: true },
    sensors:      { pos: [-4.0, 2.8, 3.8], tgt: [-0.4, 0.45, 0], xray: true, sensors: true }
  };
  const MARKERS = {
    engine: [-1.45, 0.98, 0], electrical: [-2.15, 0.72, 0.75], transmission: [-1.42, 0.38, -0.95], wheels: [WX[0], WR, 1.02],
    cabin: [0.3, 1.18, 0], glass: [-0.62, 1.08, 0], fuel: [1.95, 0.72, 0.95], sensors: [2.33, 0.38, 0.6]
  };

  const fitK = () => { const a = canvas.clientWidth / Math.max(1, canvas.clientHeight); return a < 1 ? Math.min(2.1, 0.78 / a) : 1; };
  // ---------------- أدوات الحركة ----------------
  const tweens = [];
  const tween = (dur, fn, e = ease) => new Promise(res => tweens.push({ t0: performance.now(), dur, fn, e, res }));
  const state = { level: 'intro', area: null, part: null, xray: 0, hood: 0, lift: 0, steer: 0, busy: false, spinning: false };
  function setXray(v) {
    state.xray = v; inside.visible = v > 0.02;
    paint.opacity = 1 - v * 0.86; paint.depthWrite = v < 0.5;
    glassMat.opacity = 0.88 - v * 0.78;
    edges.material.opacity = v * 0.45;
    bodyMesh.castShadow = v < 0.5;
  }
  async function animTo(view, dur = 1300) {
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const t1 = new T.Vector3(...view.tgt);
    // على الجوال (شاشة طولية) نبعد الكاميرا عشان السيارة تدخل كاملة
    const p1 = new T.Vector3(...view.pos).sub(t1).multiplyScalar(view.inside ? 1 : fitK()).add(t1);
    const xr0 = state.xray, xr1 = view.xray ? 1 : 0, h0 = state.hood, h1 = view.hood ? 1 : 0, l0 = state.lift, l1 = view.lift ? 1 : 0, s0 = state.steer, s1 = view.steer ? 1 : 0;
    // قوس بسيط في الطريق
    const mid = p0.clone().lerp(p1, 0.5); mid.y += 0.6 + p0.distanceTo(p1) * 0.08;
    controls.enabled = false;
    if (h1 !== h0) setTimeout(() => sfx.hood(), dur * 0.3);
    if (l1 > l0) sfx.lift(dur / 1000); else if (l1 < l0) sfx.whoosh(0.8, false);
    await tween(dur, k => {
      const a = p0.clone().lerp(mid, k), b = mid.clone().lerp(p1, k); camera.position.copy(a.lerp(b, k));
      controls.target.copy(t0.clone().lerp(t1, k));
      setXray(xr0 + (xr1 - xr0) * k);
      state.hood = h0 + (h1 - h0) * k; hoodPivot.rotation.z = -1.05 * easeOut(state.hood);
      state.lift = l0 + (l1 - l0) * k; car.position.y = LIFT * state.lift; liftGroup.visible = state.lift > 0.01; liftGroup.scale.y = Math.max(0.01, state.lift); liftPad.position.y = LIFT * state.lift - 0.03; liftGroup.children.forEach(c => { if (c !== liftPad) { c.scale.y = 1; c.position.y = (LIFT * state.lift) / 2; c.scale.set(1, Math.max(0.01, LIFT * state.lift), 1); } });
      state.steer = s0 + (s1 - s0) * k;
      under.intensity = state.lift * 18;
    });
    const inside = !!view.inside;
    controls.minDistance = inside ? 0.3 : view.lift ? 1.5 : 1.6; controls.maxDistance = inside ? 2.2 : 11 * fitK();
    controls.maxPolarAngle = view.lift ? Math.PI * 0.62 : Math.PI * 0.49;
    controls.enabled = true;
  }

  // ---------------- العلامات (HTML) ----------------
  const markersEl = $('.xp-markers');
  function areaWorst(area) { return worst(api.parts.filter(p => p.area === area).map(p => p.id)); }
  function buildMarkers() {
    markersEl.innerHTML = Object.entries(MARKERS).map(([a], i) => {
      const st = areaWorst(a);
      return `<button class="xp-mk st-${st}" data-area="${a}" style="--i:${i}"><i></i><span>${api.icon(api.areas[a].icon)}</span><em>${api.areas[a].name}</em></button>`;
    }).join('');
    markersEl.querySelectorAll('.xp-mk').forEach(b => {
      b.onclick = () => goArea(b.dataset.area);
      b.onpointerenter = () => sfx.tick();
    });
    mkEls = [...markersEl.querySelectorAll('.xp-mk')].map(el => ({ el, p: new T.Vector3(...MARKERS[el.dataset.area]), x: null, y: null, b: null }));
  }

  const tmpV = new T.Vector3(), CENTER = new T.Vector3(0, 0.6, 0);
  let mkEls = [], mkOff = null, VW = 1, VH = 1;
  function placeMarkers() {
    const off = state.level !== 'home';
    if (off !== mkOff) { markersEl.classList.toggle('off', off); mkOff = off; }
    if (off) return;
    const centerD = camera.position.distanceTo(CENTER) + 0.35;
    for (const m of mkEls) {
      tmpV.copy(m.p).applyMatrix4(car.matrixWorld);
      // نخفي العلامة إذا كانت ورا السيارة
      const behind = tmpV.distanceTo(camera.position) > centerD;
      tmpV.project(camera);
      const x = Math.round((tmpV.x * 0.5 + 0.5) * VW), y = Math.round((-tmpV.y * 0.5 + 0.5) * VH);
      if (x !== m.x || y !== m.y) { m.x = x; m.y = y; m.el.style.translate = `${x}px ${y}px`; }
      if (behind !== m.b) { m.b = behind; m.el.classList.toggle('dim', behind); }
    }
  }

  // ---------------- واجهة المستويات ----------------
  const bottom = $('.xp-bottom'), crumbs = $('.xp-crumbs'), show = $('.xp-show');
  function setCrumbs() {
    const c = [`<button data-go="home">${api.icon('car')}<span>السيارة</span></button>`];
    if (state.area) c.push(`<button data-go="area">${api.areas[state.area].name}</button>`);
    if (state.part) c.push(`<span>${api.partById(state.part).name}</span>`);
    crumbs.innerHTML = c.join(`<i>${api.icon('chevronLeft')}</i>`);
    crumbs.querySelectorAll('[data-go]').forEach(b => b.onclick = () => b.dataset.go === 'home' ? goHome() : goArea(state.area));
  }
  function homeUI() {
    bottom.innerHTML = `<div class="xp-chips">${Object.keys(MARKERS).map((a, i) => `<button class="xp-chip st-${areaWorst(a)}" data-area="${a}" style="--i:${i}">${api.icon(api.areas[a].icon)}<span>${api.areas[a].name}</span><i></i></button>`).join('')}</div>`;
    bottom.querySelectorAll('[data-area]').forEach(b => b.onclick = () => goArea(b.dataset.area));
  }
  function areaUI(area) {
    const rows = api.rows.filter(r => r.part.area === area).sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.ratio - b.ratio);
    bottom.innerHTML = `<div class="xp-panel">
      <div class="xp-panel-head"><span class="xp-pi st-${areaWorst(area)}">${api.icon(api.areas[area].icon)}</span><div><b>${api.areas[area].name}</b><small>${rows.length} قطعة · اضغط على أي قطعة تشوفها</small></div></div>
      <div class="xp-list">${rows.map((r, i) => `<button class="xp-row st-${r.status}" data-part="${r.part.id}" style="--i:${i}"><i></i><span><b>${r.part.name}</b><small>${api.remainText(r)}</small></span>${api.icon('chevronLeft')}</button>`).join('')}</div>
    </div>`;
    bottom.querySelectorAll('[data-part]').forEach(b => { b.onclick = () => goPart(b.dataset.part); b.onpointerenter = () => sfx.tick(); });
  }

  // ---------------- العرض الخاص بالقطعة ----------------
  const showCanvas = $('.xp-show-canvas');
  const sr = new T.WebGLRenderer({ canvas: showCanvas, antialias: true, alpha: true });
  sr.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2)); sr.outputColorSpace = T.SRGBColorSpace; sr.toneMapping = T.ACESFilmicToneMapping;
  const sScene = new T.Scene(); sScene.environment = scene.environment;
  const sCam = new T.PerspectiveCamera(32, 1, 0.1, 50); sCam.position.set(0, 0.5, 4.2); sCam.lookAt(0, 0, 0);
  sScene.add(new T.HemisphereLight(0xffffff, 0x334155, 0.9)); const sl = new T.DirectionalLight(0xffffff, 2); sl.position.set(2, 3, 4); sScene.add(sl);
  const sRing = new T.Mesh(new T.TorusGeometry(1.05, 0.015, 8, 96), new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8 })); sRing.rotation.x = Math.PI / 2; sRing.position.y = -0.85; sScene.add(sRing);
  const sDisc = new T.Mesh(new T.CircleGeometry(1.0, 48), new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.12 })); sDisc.rotation.x = -Math.PI / 2; sDisc.position.y = -0.86; sScene.add(sDisc);
  let sModel = null, sIntro = 0;
  function showPart(id) {
    const p = api.partById(id), r = api.rows.find(x => x.part.id === id);
    if (sModel) { sScene.remove(sModel); }
    sModel = partModel(p.icon); sScene.add(sModel); sIntro = performance.now();
    const col = STATUS_COLOR[r?.status || 'none']; sRing.material.color.setHex(col); sDisc.material.color.setHex(col);
    $('.xp-show-info').innerHTML = `
      <span class="pill st-${r?.status || 'none'}">${api.statusLabel(r?.status || 'none')}</span>
      <h3>${p.name}</h3>
      <p class="xp-remain">${r ? api.remainText(r) : ''}</p>
      <p class="xp-note">${(p.note || '').split('.').slice(0, 2).join('.')}</p>
      <div class="xp-show-btns"><button class="btn soft sm" data-a="info">${api.icon('info')} التفاصيل والمصدر</button><button class="btn primary sm" data-a="log">${api.icon('check')} سجّلت</button></div>`;
    show.classList.remove('hidden'); requestAnimationFrame(() => show.classList.add('on'));
    show.querySelector('[data-a=info]').onclick = () => api.openPart(id);
    show.querySelector('[data-a=log]').onclick = () => api.logPart(id);
    resizeShow();
  }
  function hideShow() { show.classList.remove('on'); setTimeout(() => { if (!show.classList.contains('on')) show.classList.add('hidden'); }, 350); }
  function resizeShow() { const r = showCanvas.getBoundingClientRect(); if (r.width) { sr.setSize(r.width, r.height, false); sCam.aspect = r.width / r.height; sCam.updateProjectionMatrix(); } }

  // ---------------- التنقل ----------------
  let highlight = null; // { comps, color }
  function setHighlight(list) { highlight = list; comps.forEach(c => c.meshes.forEach(o => { o.material.emissive.setHex(o.userData.baseEmissive); o.material.emissiveIntensity = o.userData.baseEI; o.userData.hc = null; })); }
  async function goHome(first = false) {
    if (state.busy) return; state.busy = true;
    state.level = 'go'; state.area = null; state.part = null; hideShow(); setHighlight(null);
    sfx.whoosh(0.9, false); setCrumbs(); homeUI(); root.dataset.level = 'home';
    await animTo(VIEWS.home, first ? 1600 : 1300);
    state.level = 'home'; state.busy = false; controls.autoRotate = true;
  }
  async function goArea(area) {
    if (state.busy) return; state.busy = true; controls.autoRotate = false;
    sfx.click(); sfx.whoosh(1.1, true);
    state.level = 'go'; state.area = area; state.part = null; hideShow();
    root.dataset.level = 'area'; setCrumbs(); areaUI(area);
    setHighlight(comps.filter(c => c.area === area));
    await animTo(VIEWS[area] || VIEWS.home);
    state.level = 'area'; state.busy = false;
    const st = areaWorst(area); if (st === 'overdue' || st === 'urgent') sfx.chime(false);
  }
  async function goPart(id) {
    if (state.busy) return; state.busy = true; sfx.click();
    const p = api.partById(id);
    if (!state.area || state.area !== p.area) { state.area = p.area; areaUI(p.area); }
    state.part = id; root.dataset.level = 'part'; setCrumbs();
    const mine = comps.filter(c => c.parts.includes(id));
    setHighlight(mine.length ? mine : comps.filter(c => c.area === p.area));
    showPart(id);
    if (mine.length) {
      const b = new T.Box3(); mine.forEach(c => b.expandByObject(c.obj)); const ctr = new T.Vector3(); b.getCenter(ctr);
      const v = VIEWS[p.area] || VIEWS.home; const dir = new T.Vector3(...v.pos).sub(new T.Vector3(...v.tgt)).normalize();
      const dist = v.inside ? 0.9 : 1.9;
      const pos = ctr.clone().add(dir.multiplyScalar(dist)); if (!v.lift) pos.y = Math.max(pos.y, 0.25);
      sfx.whoosh(0.7, true);
      await animTo({ ...v, pos: pos.toArray(), tgt: ctr.toArray() }, 1000);
    }
    state.level = 'part'; state.busy = false;
    sfx.chime(!['overdue', 'urgent'].includes(statusOf(id)));
  }
  async function spin360() {
    if (state.busy || state.spinning) return; state.spinning = true; controls.autoRotate = false; sfx.whoosh(1.6, true);
    const t = controls.target.clone(), off = camera.position.clone().sub(t), a0 = Math.atan2(off.x, off.z), r = Math.hypot(off.x, off.z), y = off.y;
    controls.enabled = false;
    await tween(2400, k => { const a = a0 + k * Math.PI * 2; camera.position.set(t.x + Math.sin(a) * r, t.y + y, t.z + Math.cos(a) * r); });
    controls.enabled = true; state.spinning = false; if (state.level === 'home') controls.autoRotate = true;
  }

  // ---------------- الدخول (السيارة تجي وتوقف) ----------------
  async function intro() {
    car.position.x = 11; setXray(0); headMat.emissiveIntensity = 0.2;
    sfx.engine(3.2);
    camera.position.set(-6.5 * fitK(), 1.6 * fitK(), 6.8 * fitK()); controls.target.set(0, 0.55, 0);
    await tween(2300, k => {
      const prev = car.position.x; car.position.x = 11 * (1 - easeOut(k));
      const dx = car.position.x - prev; wheels.forEach(w => w.spin.rotation.z -= dx / WR);
      body.rotation.z = (k > 0.75 ? Math.sin((k - 0.75) / 0.25 * Math.PI) * -0.025 : 0); // انخفاض بسيط عند الوقوف
    }, t => t);
    // وميض الأنوار
    for (let i = 0; i < 2; i++) { headMat.emissiveIntensity = 3; await tween(120, () => { }); headMat.emissiveIntensity = 0.4; await tween(120, () => { }); }
    $('.xp-hint').classList.add('on'); setTimeout(() => $('.xp-hint').classList.remove('on'), 4500);
    if (startArea && api.areas[startArea]) { state.level = 'home'; root.dataset.level = 'home'; homeUI(); setCrumbs(); goArea(startArea); }
    else await goHome(true);
  }

  // ---------------- الحلقة ----------------
  let raf = 0, alive = true, last = performance.now();
  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    VW = w; VH = h; mkEls.forEach(m => { m.x = null; });
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 600 ? 50 : 38; camera.updateProjectionMatrix();
    resizeShow();
  }
  // مراقبة سرعة الإطارات: إذا نزلت نخفف الدقة شوي، وإذا الجهاز مرتاح نرجعها
  let fpsT = 0, fpsN = 0, settle = 0, lastInput = performance.now(), skip = false;
  function adapt(now, rawDt) {
    if (document.hidden) return;
    fpsT += rawDt; fpsN++;
    if (fpsT < 1 || now - settle < 1500) return;
    const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
    let nd = dpr;
    if (fps < 48 && dpr > DPR_MIN) nd = Math.max(DPR_MIN, dpr - 0.25);
    else if (fps > 58 && dpr < DPR_MAX) nd = Math.min(DPR_MAX, dpr + 0.125);
    if (nd !== dpr) { dpr = nd; renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false); settle = now; }
  }
  const markInput = () => { lastInput = performance.now(); };
  function frame(now) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const rawDt = (now - last) / 1000;
    // وقت الهدوء (ما فيه لمس ولا حركة كاميرا) نرسم 30 إطار بالثانية بس عشان الجوال ما يسخن ويبطّئ
    const idle = !tweens.length && !controls.autoRotate && !state.spinning && now - lastInput > 2500;
    if (idle) { skip = !skip; if (skip) return; }
    const dt = Math.min(0.05, rawDt); last = now;
    if (!idle) adapt(now, rawDt);
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i]; const k = Math.min(1, (now - tw.t0) / tw.dur); tw.fn(tw.e(k));
      if (k >= 1) { tweens.splice(i, 1); tw.res(); }
    }
    controls.update();
    // حركات مستمرة
    const tt = now / 1000;
    ringMat.opacity = 0.35 + Math.sin(tt * 2) * 0.2;
    wheels.forEach(w => { if (w.front) w.steer.rotation.y = state.steer * Math.sin(tt * 1.2) * 0.45; if (state.level === 'area' && state.area === 'wheels') w.spin.rotation.z -= dt * 3; });
    if (highlight) {
      const pulse = 0.55 + Math.sin(tt * 4) * 0.45;
      for (const c of highlight) { const col = STATUS_COLOR[c.status], on = c.parts.includes(state.part), ei = on ? 0.3 + pulse * 1.5 : 0.08 + pulse * 0.22; for (const o of c.meshes) { if (o.userData.hc !== col) { o.material.emissive.setHex(col); o.userData.hc = col; } o.material.emissiveIntensity = ei; } }
    }
    if (state.area === 'sensors' || state.xray > 0.5) sensorMeshes.forEach((c, i) => c.obj.scale.setScalar(1 + Math.sin(tt * 5 + i) * 0.25));
    shadow.position.x = car.position.x; shadow.material.opacity = 1 - state.lift * 0.6;
    placeMarkers();
    renderer.render(scene, camera);
    if (sModel && !show.classList.contains('hidden')) {
      const k = Math.min(1, (now - sIntro) / 700);
      sModel.rotation.y += dt * 0.9; sModel.rotation.x = Math.sin(tt * 0.8) * 0.15;
      sModel.position.y = Math.sin(tt * 1.6) * 0.06 + (1 - easeOut(k)) * -0.6;
      const s0 = sModel.userData.s || (sModel.userData.s = sModel.scale.x); sModel.scale.setScalar(s0 * (0.6 + 0.4 * easeOut(k)));
      sr.render(sScene, sCam);
    }
  }

  // ---------------- أزرار ----------------
  root.querySelector('[data-x=close]').onclick = close;
  root.querySelector('[data-x=spin]').onclick = spin360;
  root.querySelector('[data-x=sound]').onclick = e => { const on = sfx.toggle(); e.currentTarget.innerHTML = api.icon(on ? 'bell' : 'minus'); if (on) sfx.click(); };
  const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.sheet-wrap')) { if (state.part) goArea(state.area); else if (state.area) goHome(); else close(); } };
  document.addEventListener('keydown', onKey);
  controls.addEventListener('start', () => { controls.autoRotate = false; markInput(); $('.xp-hint').classList.remove('on'); });
  controls.addEventListener('change', markInput);
  canvas.addEventListener('pointermove', markInput, { passive: true });
  // ضغط على قطعة داخل المشهد
  const ray = new T.Raycaster(), ptr = new T.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || state.busy) return;
    const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    if (state.xray > 0.5) {
      const hits = ray.intersectObjects(inside.children, true);
      if (hits.length) { const c = comps.find(c => { let o = hits[0].object; while (o) { if (o === c.obj) return true; o = o.parent; } return false; }); if (c) { const id = c.parts.find(p => api.partById(p)?.area === (state.area || c.area)) || c.parts[0]; if (api.partById(id)) goPart(id); return; } }
    }
    if (state.level === 'home') {
      const h = ray.intersectObject(bodyMesh, false)[0]; if (!h) return;
      const lp = car.worldToLocal(h.point.clone());
      // أقرب منطقة للنقطة اللي انضغطت
      let best = null, bd = 9; for (const [a, p] of Object.entries(MARKERS)) { const d = lp.distanceTo(new T.Vector3(...p)); if (d < bd) { bd = d; best = a; } }
      if (best) goArea(best);
    }
  });
  window.addEventListener('resize', resize);

  function close() {
    alive = false; cancelAnimationFrame(raf); sfx.stopEngine(); sfx.whoosh(0.5, false);
    document.removeEventListener('keydown', onKey); window.removeEventListener('resize', resize);
    root.classList.remove('open');
    setTimeout(() => {
      renderer.dispose(); sr.dispose(); pmrem.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
      root.remove(); document.body.classList.remove('xp-on'); if (!document.querySelector('.sheet-wrap')) document.body.classList.remove('no-scroll');
      api.onClose && api.onClose();
    }, 380);
  }

  // تحديث البيانات من بره (بعد تسجيل تغيير مثلاً)
  function update(rows) {
    api.rows = rows; comps.forEach(c => { c.status = worst(c.parts); }); buildMarkers();
    if (state.level === 'home') homeUI(); else if (state.area) { areaUI(state.area); if (state.part) showPart(state.part); }
  }

  // تشغيل
  resize(); buildMarkers(); setCrumbs(); root.dataset.level = 'intro';
  // نجهز كل الشيدرات مرة وحدة من البداية (القطع الداخلية، الرافعة، الشفافية) عشان ما يصير تعليق أول مرة تدخل منطقة
  try {
    const vis = [inside.visible, liftGroup.visible, edges.visible];
    inside.visible = liftGroup.visible = edges.visible = true;
    renderer.compile(scene, camera);
    [inside.visible, liftGroup.visible, edges.visible] = vis;
  } catch (e) { }
  document.body.classList.add('xp-on');
  window.__xpInfo = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, progs: renderer.info.programs?.length, dpr });
  raf = requestAnimationFrame(frame);
  // نعطي المتصفح لحظة يرسم أول إطار، بعدين نشيل شاشة التحميل
  setTimeout(() => { $('.xp-loader').classList.add('done'); intro(); }, 250);
  return { close, update };
}
