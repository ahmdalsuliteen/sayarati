// مجسمات بسيطة لكل نوع قطعة (للعرض الخاص بالقطعة) + مواد مشتركة
import * as T from '../vendor/three-bundle.js';

export const MAT = {
  metal: () => new T.MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.85, roughness: 0.28 }),
  dark: () => new T.MeshStandardMaterial({ color: 0x23272f, metalness: 0.3, roughness: 0.6 }),
  rubber: () => new T.MeshStandardMaterial({ color: 0x15171b, metalness: 0, roughness: 0.92 }),
  plastic: (c = 0x30343c) => new T.MeshStandardMaterial({ color: c, metalness: 0.05, roughness: 0.55 }),
  color: (c, m = 0.2, r = 0.45) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r }),
  glow: (c) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.3 }),
  clear: (c = 0xe8f2ff, o = 0.55) => new T.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.15, transmission: 0.6, transparent: true, opacity: o })
};

const cyl = (rt, rb, h, m, seg = 32) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m);
const box = (x, y, z, m) => new T.Mesh(new T.BoxGeometry(x, y, z), m);
function rbox(w, h, d, r, m) {
  const s = new T.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 4, curveSegments: 8 });
  g.translate(0, 0, -(d - r * 2) / 2);
  return new T.Mesh(g, m);
}
export { cyl, box, rbox };

export function helix(r, h, turns, tube, m) {
  class H extends T.Curve { getPoint(t) { const a = t * Math.PI * 2 * turns; return new T.Vector3(Math.cos(a) * r, t * h - h / 2, Math.sin(a) * r); } }
  return new T.Mesh(new T.TubeGeometry(new H(), 200, tube, 8, false), m);
}

// ---------------- مجسم لكل نوع ----------------
const G = {
  layers() { // فلتر
    const g = new T.Group();
    const body = cyl(0.42, 0.42, 0.55, MAT.color(0x2f5bea, 0.4, 0.35)); g.add(body);
    const base = cyl(0.44, 0.44, 0.06, MAT.metal()); base.position.y = -0.3; g.add(base);
    const ring = new T.Mesh(new T.TorusGeometry(0.2, 0.03, 12, 32), MAT.rubber()); ring.rotation.x = Math.PI / 2; ring.position.y = -0.34; g.add(ring);
    for (let i = 0; i < 24; i++) { const p = box(0.02, 0.5, 0.08, MAT.color(0xf1e7c8, 0, 0.9)); const a = i / 24 * Math.PI * 2; p.position.set(Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43); p.rotation.y = -a; g.add(p); }
    return g;
  },
  drop() { // عبوة سائل
    const g = new T.Group();
    const b = rbox(0.6, 0.8, 0.3, 0.08, MAT.color(0xf8fafc, 0, 0.4)); g.add(b);
    const neck = cyl(0.08, 0.1, 0.14, MAT.color(0xf8fafc, 0, 0.4)); neck.position.set(0.15, 0.47, 0); g.add(neck);
    const cap = cyl(0.1, 0.1, 0.08, MAT.color(0xe11d48)); cap.position.set(0.15, 0.57, 0); g.add(cap);
    const label = box(0.5, 0.35, 0.32, MAT.color(0x2f5bea)); label.position.y = -0.05; g.add(label);
    return g;
  },
  zap() { // بوجي
    const g = new T.Group(), m = MAT.metal();
    const ins = cyl(0.12, 0.14, 0.55, MAT.color(0xf8fafc, 0, 0.25)); ins.position.y = 0.35; g.add(ins);
    for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.TorusGeometry(0.135, 0.015, 8, 24), MAT.color(0xf8fafc, 0, 0.25)); r.rotation.x = Math.PI / 2; r.position.y = 0.18 + i * 0.07; g.add(r); }
    const hex = cyl(0.2, 0.2, 0.18, m, 6); hex.position.y = 0.0; g.add(hex);
    const th = cyl(0.11, 0.11, 0.35, m, 16); th.position.y = -0.26; g.add(th);
    const tip = cyl(0.02, 0.02, 0.12, MAT.color(0xd4a017, 0.9, 0.3)); tip.position.y = -0.48; g.add(tip);
    const top = cyl(0.05, 0.05, 0.1, m); top.position.y = 0.67; g.add(top);
    return g;
  },
  disc() { // هوب + كالبر
    const g = new T.Group();
    const d = cyl(0.55, 0.55, 0.06, MAT.metal(), 48); d.rotation.x = Math.PI / 2; g.add(d);
    const hat = cyl(0.25, 0.28, 0.16, MAT.color(0x6b7280, 0.7, 0.4)); hat.rotation.x = Math.PI / 2; hat.position.z = 0.08; g.add(hat);
    for (let i = 0; i < 5; i++) { const s = cyl(0.025, 0.025, 0.12, MAT.metal(), 8); const a = i / 5 * Math.PI * 2; s.rotation.x = Math.PI / 2; s.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.2); g.add(s); }
    const cal = rbox(0.28, 0.42, 0.22, 0.05, MAT.color(0xe11d48, 0.3, 0.4)); cal.position.set(0.42, 0.3, 0.02); cal.rotation.z = -0.6; g.add(cal);
    return g;
  },
  tyre() {
    const g = new T.Group();
    const t = new T.Mesh(new T.TorusGeometry(0.42, 0.17, 24, 64), MAT.rubber()); g.add(t);
    const rim = cyl(0.33, 0.33, 0.2, MAT.metal(), 48); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 5; i++) { const s = box(0.06, 0.3, 0.06, MAT.color(0xe5e7eb, 0.8, 0.3)); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.12); s.rotation.z = a - Math.PI / 2; g.add(s); }
    const hub = cyl(0.07, 0.07, 0.06, MAT.dark()); hub.rotation.x = Math.PI / 2; hub.position.z = 0.14; g.add(hub);
    return g;
  },
  battery() {
    const g = new T.Group();
    const b = rbox(0.9, 0.62, 0.55, 0.04, MAT.color(0x1f2937, 0.1, 0.6)); g.add(b);
    const top = box(0.92, 0.06, 0.57, MAT.color(0x2f5bea, 0.1, 0.5)); top.position.y = 0.32; g.add(top);
    const p = cyl(0.06, 0.06, 0.12, MAT.color(0xe11d48, 0.5, 0.3)); p.position.set(-0.3, 0.4, 0.12); g.add(p);
    const n = cyl(0.06, 0.06, 0.12, MAT.color(0x111827, 0.5, 0.3)); n.position.set(0.3, 0.4, 0.12); g.add(n);
    return g;
  },
  gear() {
    const g = new T.Group(), m = MAT.metal();
    const c = cyl(0.4, 0.4, 0.18, m, 48); c.rotation.x = Math.PI / 2; g.add(c);
    for (let i = 0; i < 18; i++) { const t = box(0.1, 0.12, 0.18, m); const a = i / 18 * Math.PI * 2; t.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0); t.rotation.z = a; g.add(t); }
    const h = cyl(0.1, 0.1, 0.3, MAT.dark()); h.rotation.x = Math.PI / 2; g.add(h);
    return g;
  },
  spring() {
    const g = new T.Group();
    g.add(helix(0.28, 0.9, 6, 0.04, MAT.color(0x2f5bea, 0.5, 0.35)));
    const s = cyl(0.09, 0.09, 1.1, MAT.metal()); g.add(s);
    const top = cyl(0.32, 0.32, 0.05, MAT.dark()); top.position.y = 0.48; g.add(top);
    const bot = cyl(0.32, 0.32, 0.05, MAT.dark()); bot.position.y = -0.48; g.add(bot);
    return g;
  },
  refresh() { // سير وبكرات
    const g = new T.Group();
    const pts = [[-0.45, -0.3, 0.22], [0.45, -0.25, 0.18], [0.1, 0.4, 0.16]];
    pts.forEach(([x, y, r]) => { const p = cyl(r, r, 0.12, MAT.metal(), 40); p.rotation.x = Math.PI / 2; p.position.set(x, y, 0); g.add(p); });
    const curve = new T.CatmullRomCurve3([new T.Vector3(-0.68, -0.3, 0), new T.Vector3(-0.45, -0.53, 0), new T.Vector3(0.45, -0.44, 0), new T.Vector3(0.64, -0.25, 0), new T.Vector3(0.26, 0.4, 0), new T.Vector3(0.1, 0.57, 0), new T.Vector3(-0.08, 0.42, 0), new T.Vector3(-0.68, -0.3, 0)], true);
    g.add(new T.Mesh(new T.TubeGeometry(curve, 120, 0.03, 8, true), MAT.rubber()));
    return g;
  },
  gauge() { // حساس
    const g = new T.Group();
    const body = cyl(0.14, 0.14, 0.5, MAT.color(0x1f2937, 0.2, 0.5), 24); g.add(body);
    const hex = cyl(0.2, 0.2, 0.12, MAT.metal(), 6); hex.position.y = -0.3; g.add(hex);
    const tip = cyl(0.08, 0.06, 0.25, MAT.metal(), 16); tip.position.y = -0.48; g.add(tip);
    const con = rbox(0.3, 0.2, 0.22, 0.04, MAT.color(0x374151)); con.position.y = 0.32; g.add(con);
    const curve = new T.CatmullRomCurve3([new T.Vector3(0, 0.4, 0), new T.Vector3(0, 0.6, 0.1), new T.Vector3(0.3, 0.7, 0.2), new T.Vector3(0.6, 0.6, 0.1)]);
    g.add(new T.Mesh(new T.TubeGeometry(curve, 40, 0.025, 8, false), MAT.rubber()));
    const led = new T.Mesh(new T.SphereGeometry(0.04, 12, 12), MAT.glow(0x22d3ee)); led.position.set(0, 0.32, 0.12); g.add(led);
    return g;
  },
  snow() { // كمبروسر
    const g = new T.Group();
    const b = cyl(0.3, 0.3, 0.7, MAT.metal(), 32); b.rotation.z = Math.PI / 2; g.add(b);
    const p = cyl(0.26, 0.26, 0.12, MAT.dark(), 32); p.rotation.z = Math.PI / 2; p.position.x = -0.42; g.add(p);
    for (let i = 0; i < 6; i++) { const f = box(0.68, 0.02, 0.62, MAT.metal()); f.position.y = -0.18 + i * 0.07; f.visible = false; g.add(f); }
    const port = cyl(0.07, 0.07, 0.2, MAT.color(0x2f5bea)); port.position.set(0.15, 0.35, 0); g.add(port);
    return g;
  },
  wiper() {
    const g = new T.Group();
    const arm = box(1.2, 0.05, 0.06, MAT.dark()); arm.rotation.z = 0.25; g.add(arm);
    const blade = box(1.3, 0.04, 0.1, MAT.rubber()); blade.position.set(0.1, 0.12, 0.05); blade.rotation.z = 0.25; g.add(blade);
    const piv = cyl(0.07, 0.07, 0.1, MAT.metal()); piv.rotation.x = Math.PI / 2; piv.position.set(-0.6, -0.15, 0); g.add(piv);
    return g;
  },
  light() {
    const g = new T.Group();
    const b = new T.Mesh(new T.SphereGeometry(0.3, 32, 32), MAT.clear(0xfffbe6, 0.7)); b.position.y = 0.15; g.add(b);
    const f = new T.Mesh(new T.SphereGeometry(0.06, 12, 12), MAT.glow(0xffd54a)); f.position.y = 0.15; g.add(f);
    const base = cyl(0.14, 0.14, 0.3, MAT.metal()); base.position.y = -0.25; g.add(base);
    return g;
  },
  engine() {
    const g = new T.Group();
    const blk = rbox(1.0, 0.6, 0.6, 0.04, MAT.color(0x9ca3af, 0.6, 0.4)); g.add(blk);
    const cov = rbox(0.95, 0.12, 0.5, 0.04, MAT.color(0x1f2937)); cov.position.y = 0.36; g.add(cov);
    for (let i = 0; i < 4; i++) { const c = cyl(0.06, 0.06, 0.12, MAT.color(0xe11d48)); c.position.set(-0.33 + i * 0.22, 0.47, 0); g.add(c); }
    const pul = cyl(0.18, 0.18, 0.06, MAT.metal()); pul.rotation.z = Math.PI / 2; pul.position.set(-0.53, -0.1, 0); g.add(pul);
    return g;
  },
  fuel() {
    const g = new T.Group();
    g.add(rbox(1.2, 0.35, 0.8, 0.1, MAT.dark()));
    const neck = cyl(0.07, 0.07, 0.6, MAT.metal()); neck.position.set(0.5, 0.3, 0.3); neck.rotation.z = -0.6; g.add(neck);
    return g;
  },
  road() { // شكمان
    const g = new T.Group();
    const m = cyl(0.25, 0.25, 0.8, MAT.metal(), 32); m.rotation.z = Math.PI / 2; g.add(m);
    const p = cyl(0.06, 0.06, 0.6, MAT.metal()); p.rotation.z = Math.PI / 2; p.position.x = -0.7; g.add(p);
    const t = cyl(0.08, 0.08, 0.25, MAT.metal()); t.rotation.z = Math.PI / 2; t.position.x = 0.5; g.add(t);
    return g;
  },
  steering() {
    const g = new T.Group();
    const r = new T.Mesh(new T.TorusGeometry(0.5, 0.06, 16, 64), MAT.dark()); g.add(r);
    const hub = cyl(0.16, 0.16, 0.1, MAT.color(0x2f5bea)); hub.rotation.x = Math.PI / 2; g.add(hub);
    [[0, -0.25, 0], [-0.25, 0.05, 1.6], [0.25, 0.05, -1.6]].forEach(([x, y, a]) => { const s = box(0.08, 0.45, 0.05, MAT.dark()); s.position.set(x, y, 0); s.rotation.z = a; g.add(s); });
    return g;
  },
  door() { const g = new T.Group(); g.add(rbox(0.8, 0.9, 0.08, 0.03, MAT.color(0x2f5bea, 0.6, 0.3))); const h = box(0.2, 0.04, 0.06, MAT.metal()); h.position.set(0.2, 0.1, 0.06); g.add(h); return g; },
  shield() { const g = new T.Group(); const s = new T.Mesh(new T.IcosahedronGeometry(0.45, 1), MAT.color(0x16a34a, 0.3, 0.3)); s.material.flatShading = true; g.add(s); return g; },
  zapWire() { return G.gauge(); },
  bell() { const g = new T.Group(); const c = cyl(0.15, 0.45, 0.4, MAT.metal(), 32); g.add(c); const d = cyl(0.45, 0.45, 0.05, MAT.dark(), 32); d.position.y = -0.22; g.add(d); return g; },
  car() { const g = new T.Group(); g.add(rbox(1.2, 0.3, 0.6, 0.1, MAT.color(0x2f5bea, 0.6, 0.3))); return g; },
  alert() { return G.gauge(); }, sparkles() { return G.engine(); }, calendar() { return G.shield(); }, wrench() { return G.gear(); }
};

export function partModel(iconName) {
  const fn = G[iconName] || G.shield;
  const g = fn();
  // توسيط وتحجيم
  const b = new T.Box3().setFromObject(g); const s = new T.Vector3(); b.getSize(s); const c = new T.Vector3(); b.getCenter(c);
  g.children.forEach(ch => ch.position.sub(c));
  const k = 1.4 / Math.max(s.x, s.y, s.z); g.scale.setScalar(k);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
