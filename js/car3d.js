// =====================================================================
// سيارتك بالـ 3D: مجسم إلنترا 2020 (مقاساتها الحقيقية) تلفه 360 درجة
// الكبوت والشنطة والأبواب تنفتح، الكفرات تطلع، السيارة ترتفع على الرافعة،
// وكل قطعة لها مجسمها ومكانها وحركتها. مبني على three.js
// =====================================================================
import * as T from '../vendor/three-bundle.js';

const L = 4.62;
const WH = { fx: 1.07, rx: 3.46, cz: 0.333, r: 0.333, track: 0.68 };
// مجسم Kenney Car Kit (CC0): التحويل لمقاس الإلنترا
const KS = { l: 4.62 / 2.55, w: 1.8 / 1.5, h: 1.44 / 1.3 };
// إحداثيات السيارة (x من الصدام الأمامي للخلف، y يمين، z فوق) إلى إحداثيات المشهد
const V = (x, y, z) => new T.Vector3(L / 2 - x, z, y);
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// ---------------------------------------------------------------------
// الرسومات على البودي: الزجاج، الأنوار، الشبك، المقابض (أطلس واحد)
// ---------------------------------------------------------------------
const TILES = { // [x px, y px, w px, h px, u0, u1, v0, v1] بالمتر
  sr: [0, 0, 1600, 508, -0.05, 4.67, 0, 1.5],
  sl: [0, 512, 1600, 508, -0.05, 4.67, 0, 1.5],
  top: [0, 1024, 1600, 678, -0.05, 4.67, -1, 1],
  fr: [1600, 0, 448, 336, -1, 1, 0, 1.5],
  re: [1600, 340, 448, 336, -1, 1, 0, 1.5],
};
const belt = x => x < 1.45 ? 0.975 : x > 3.85 ? 1.045 : 0.975 + (x - 1.45) / 2.4 * 0.07;

function buildAtlas() {
  const S = 2048;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const col = mk(), pro = mk();
  const C = col.getContext('2d'), P = pro.getContext('2d');
  // props: r=roughness g=metal b=emissive(0.5 امامي, 1 خلفي) a=زجاج
  const M = {
    glass: { c: '#07090d', p: 'rgba(15,60,0,1)', a: 1 },
    gblack: { c: '#0b0c0f', p: 'rgba(50,0,0,0)' },
    black: { c: '#16181c', p: 'rgba(165,0,0,0)' },
    grille: { c: '#0e1013', p: 'rgba(110,40,0,0)' },
    chrome: { c: '#d9dee5', p: 'rgba(28,255,0,0)' },
    dchrome: { c: '#5a6068', p: 'rgba(45,255,0,0)' },
    lens: { c: '#1a1e25', p: 'rgba(12,90,0,0)' },
    hlb: { c: '#aeb8c6', p: 'rgba(30,230,0,0)' },
    drl: { c: '#f4f8ff', p: 'rgba(20,0,128,0)' },
    proj: { c: '#9fb2c8', p: 'rgba(20,200,128,0)' },
    tail: { c: '#7a0b12', p: 'rgba(25,40,255,0)' },
    tailb: { c: '#ff2a3a', p: 'rgba(25,0,255,0)' },
    amber: { c: '#d97706', p: 'rgba(25,0,0,0)' },
    plate: { c: '#f1f3f5', p: 'rgba(120,0,0,0)' },
    seam: { c: '#050607', p: 'rgba(200,0,0,0)' },
  };
  const tile = (k, fn) => {
    const [px, py, pw, ph, u0, u1, v0, v1] = TILES[k];
    for (const [ctx, isP] of [[C, 0], [P, 1]]) {
      ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      ctx.translate(px, py + ph); ctx.scale(pw / (u1 - u0), -ph / (v1 - v0)); ctx.translate(-u0, -v0);
      const paint = (m, path, opt = {}) => {
        const mm = M[m];
        if (opt.stroke) { ctx.lineWidth = opt.stroke; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = isP ? mm.p : mm.c; ctx.stroke(path); }
        else { ctx.fillStyle = isP ? mm.p : (opt.grad || mm.c); ctx.fill(path); }
      };
      fn(paint, ctx, isP);
      ctx.restore();
    }
  };
  const poly = (pts, close = true) => { const p = new Path2D(); pts.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); if (close) p.closePath(); return p; };
  const smooth = (pts, close = true) => { // منحنى ناعم عبر النقاط
    const p = new Path2D(), n = pts.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!close) { p.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[i + 1])); p.lineTo(...pts[n - 1]); return p; }
    p.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
    p.closePath(); return p;
  };
  const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const mir = pts => pts.map(([a, b]) => [-a, b]);

  // ---- الجنب (يمين ويسار) ----
  for (const k of ['sr', 'sl']) tile(k, (paint, ctx) => {
    const dlo = [[1.47, belt(1.47) + .012], [1.62, 1.085], [1.80, 1.205], [1.97, 1.305], [2.12, 1.36], [2.35, 1.388], [2.65, 1.397], [2.95, 1.384], [3.16, 1.345], [3.36, 1.27], [3.55, 1.17], [3.70, 1.075], [3.66, belt(3.66) + .012], [2.5, belt(2.5) + .012]];
    paint('chrome', smooth(dlo), { stroke: .028 });
    paint('glass', smooth(dlo));
    paint('gblack', poly([[2.495, .99], [2.495, 1.42], [2.565, 1.42], [2.565, .99]])); // العمود B
    paint('gblack', poly([[3.40, 1.0], [3.405, 1.36], [3.44, 1.36], [3.435, 1.0]])); // فاصل الزجاجة الصغيرة
    paint('gblack', poly([[1.47, .99], [1.62, 1.10], [1.60, 1.08], [1.45, 0.98]]));
    // خطوط الأبواب
    const seams = [[[1.405, .30], [1.40, .62], [1.42, .9], [1.47, 1.0], [1.63, 1.11], [1.98, 1.33], [2.15, 1.40]], [[2.52, .30], [2.52, 1.42]], [[2.53, .30], [2.53, 1.42]], [[3.40, .30], [3.30, .52], [3.36, .70], [3.44, .9], [3.62, 1.06], [3.74, 1.1]]];
    for (const s of seams) paint('seam', smooth(s, false), { stroke: .006 });
    // المقابض
    for (const [x, z] of [[2.31, .94], [3.24, .965]]) { paint('seam', rr(x - .005, z - .022, .15, .036, .018)); paint('chrome', rr(x, z - .015, .14, .026, .013)); }
    // الصبغ السفلي والأقواس
    paint('black', poly([[0.3, 0], [0.3, .205], [4.4, .215], [4.4, 0]]));
    // الأنوار اللي تلف على الجنب
    paint('hlb', smooth([[0.03, .64], [0.12, .715], [0.26, .76], [0.36, .775], [0.26, .725], [0.08, .64]]));
    paint('amber', smooth([[0.05, .655], [0.10, .69], [0.15, .705], [0.09, .665]]));
    paint('tail', smooth([[4.30, .955], [4.44, 1.03], [4.585, 1.01], [4.615, .93], [4.61, .885], [4.48, .91]]));
    paint('tailb', smooth([[4.47, .935], [4.56, .965], [4.60, .92], [4.52, .915]]));
    // الصدام الخلفي: عاكس
    paint('tail', rr(4.52, .43, .07, .03, .012));
    // فتحة البنزين (يمين)
    if (k === 'sr') paint('seam', rr(3.88, .80, .17, .12, .03), { stroke: .006 });
  });

  // ---- الواجهة الأمامية ----
  tile('fr', (paint, ctx) => {
    for (const s of [1, -1]) {
      const m = pts => s > 0 ? pts : mir(pts);
      // الأنوار الأمامية: شكل حاد يلف للجنب
      const hl = m([[0.40, .672], [0.60, .695], [0.80, .728], [0.88, .705], [0.86, .64], [0.66, .615], [0.47, .628]]);
      paint('gblack', smooth(hl), { stroke: .012 });
      paint('hlb', smooth(hl));
      paint('lens', smooth(m([[0.50, .66], [0.64, .675], [0.84, .70], [0.84, .675], [0.66, .652], [0.52, .648]])));
      for (const [cy, cz] of [[0.60, .662], [0.71, .675]]) { const c = new Path2D(); c.ellipse(s * cy, cz, .032, .022, 0, 0, Math.PI * 2); paint('gblack', c); const c2 = new Path2D(); c2.ellipse(s * cy, cz, .02, .014, 0, 0, Math.PI * 2); paint('proj', c2); }
      paint('drl', smooth(m([[0.45, .64], [0.62, .628], [0.82, .645], [0.82, .637], [0.62, .62], [0.46, .632]]), false), { stroke: .012 });
      paint('drl', poly(m([[0.46, .64], [0.62, .627], [0.81, .642]]), false), { stroke: .012 });
      // فتحات الهواء الجانبية
      paint('grille', smooth(m([[0.58, .50], [0.80, .52], [0.84, .36], [0.70, .30], [0.56, .33]])));
      paint('drl', poly(m([[0.60, .49], [0.78, .505]]), false), { stroke: .01 });
    }
    // الشبك السداسي الكبير
    const g = [[-0.40, .625], [0.40, .625], [0.47, .56], [0.40, .30], [-0.40, .30], [-0.47, .56]];
    paint('dchrome', poly(g), { stroke: .03 });
    paint('grille', poly(g));
    ctx.save(); ctx.clip(poly(g));
    for (let z = .32; z < .62; z += .04) paint('dchrome', poly([[-.5, z], [.5, z]], false), { stroke: .008 });
    ctx.restore();
    paint('plate', rr(-0.26, .36, .52, .11, .01));
    paint('black', poly([[-0.9, 0], [0.9, 0], [0.9, .24], [-0.9, .24]]));
  });

  // ---- الخلفية ----
  tile('re', (paint, ctx) => {
    for (const s of [1, -1]) {
      const m = pts => s > 0 ? pts : mir(pts);
      paint('tail', smooth(m([[0.40, .985], [0.62, 1.0], [0.84, .975], [0.86, .90], [0.70, .885], [0.42, .91]])));
      paint('tailb', smooth(m([[0.62, .96], [0.80, .965], [0.82, .925], [0.66, .915]])));
      paint('lens', smooth(m([[0.45, .935], [0.58, .94], [0.58, .925], [0.45, .925]])));
      paint('tail', rr(s > 0 ? .62 : -.82, .42, .2, .03, .012));
    }
    paint('chrome', poly([[-0.40, .955], [0.40, .955]], false), { stroke: .014 });
    paint('seam', rr(-0.27, .56, .54, .15, .015));
    paint('plate', rr(-0.26, .57, .52, .13, .01));
    paint('black', poly([[-0.9, 0], [0.9, 0], [0.9, .34], [-0.9, .34]]));
    paint('dchrome', poly([[-0.6, .36], [0.6, .36]], false), { stroke: .01 });
  });

  // ---- فوق: الزجاج الأمامي والخلفي ----
  tile('top', (paint) => {
    for (const y of [-0.06, -0.5]) paint('gblack', poly([[1.37, y], [1.42, y + .55]], false), { stroke: .014 }); // المساحات
    paint('gblack', poly([[1.31, -0.66], [1.31, 0.66]], false), { stroke: .03 });
  });

  const t1 = new T.CanvasTexture(col), t2 = new T.CanvasTexture(pro);
  t1.colorSpace = T.SRGBColorSpace;
  for (const t of [t1, t2]) { t.anisotropy = 4; t.flipY = true; t.needsUpdate = true; }
  return { col: t1, pro: t2 };
}

// ---------------------------------------------------------------------
// مادة البودي: صبغ + رسومات بالإسقاط من 3 جهات
// ---------------------------------------------------------------------
function bodyMaterial(atlas, U, G = { value: 0 }) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .32, metalness: .55, envMapIntensity: 1.1 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uCol: { value: atlas.col }, uPro: { value: atlas.pro }, uPaint: U.paint, uSee: U.see, uHead: U.head, uTail: U.tail, uGlow: G, uGlowCol: U.glowCol, uT: U.time, uSpot: U.spot });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aMat; varying vec3 vCar; varying vec3 vCN; varying float vMat;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCar = vec3(${(L / 2).toFixed(3)} - position.x, position.z, position.y); vCN = vec3(-normal.x, normal.z, normal.y); vMat = aMat;`);
    const tileFn = (k) => { const [px, py, pw, ph, u0, u1, v0, v1] = TILES[k]; return `vec2((${px.toFixed(1)} + (a - ${u0.toFixed(3)}) / ${(u1 - u0).toFixed(3)} * ${pw.toFixed(1)}) / 2048.0, 1.0 - (${py.toFixed(1)} + (1.0 - (b - ${v0.toFixed(3)}) / ${(v1 - v0).toFixed(3)}) * ${ph.toFixed(1)}) / 2048.0)`; };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uCol, uPro; uniform vec3 uPaint, uGlowCol; uniform float uSee, uHead, uTail, uGlow, uT; uniform vec4 uSpot;
        varying vec3 vCar; varying vec3 vCN; varying float vMat;
        vec2 tSR(float a, float b){ return ${tileFn('sr')}; }
        vec2 tSL(float a, float b){ return ${tileFn('sl')}; }
        vec2 tTP(float a, float b){ return ${tileFn('top')}; }
        vec2 tFR(float a, float b){ return ${tileFn('fr')}; }
        vec2 tRE(float a, float b){ return ${tileFn('re')}; }
        vec4 dCol; vec4 dPro;
        void decal(){
          vec3 n = normalize(vCN);
          float ay = abs(vCar.y), edgeY = 1.0 - smoothstep(.80, .88, ay);
          float fw = (1.0 - smoothstep(.40, .52, vCar.x)) * edgeY * step(n.x, .35);
          float rw = smoothstep(4.22, 4.34, vCar.x) * edgeY * step(-.35, n.x);
          float rest = max(0.0, 1.0 - fw - rw);
          float wy = pow(abs(n.y), 5.0), wz = pow(max(n.z, 0.0), 5.0), ws = wy + wz + 1e-4;
          wy = wy / ws * rest; wz = wz / ws * rest;
          dCol = vec4(0.0); dPro = vec4(0.0);
          vec2 uv;
          if (fw > .001) { uv = tFR(vCar.y, vCar.z); dCol += texture2D(uCol, uv) * fw; dPro += texture2D(uPro, uv) * fw; }
          if (rw > .001) { uv = tRE(-vCar.y, vCar.z); dCol += texture2D(uCol, uv) * rw; dPro += texture2D(uPro, uv) * rw; }
          if (wy > .001) { uv = vCar.y > 0.0 ? tSR(vCar.x, vCar.z) : tSL(vCar.x, vCar.z); dCol += texture2D(uCol, uv) * wy; dPro += texture2D(uPro, uv) * wy; }
          if (wz > .001) { uv = tTP(vCar.x, vCar.y); dCol += texture2D(uCol, uv) * wz; dPro += texture2D(uPro, uv) * wz; }
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        decal();
        // الزجاج الأمامي والخلفي: محسوب من شكل السيارة نفسه
        float bl = vCar.x < 1.45 ? .975 : vCar.x > 3.85 ? 1.045 : .975 + (vCar.x - 1.45) / 2.4 * .07;
        float tt = max(0.0, (vCar.z - bl) / (1.45 - bl));
        float hw = .9 * (.95 - .255 * pow(tt, 1.15));
        float inGh = step(bl + .015, vCar.z);
        float ws = inGh * smoothstep(1.395, 1.425, vCar.x) * (1.0 - smoothstep(2.10, 2.13, vCar.x));
        float rw = inGh * smoothstep(3.08, 3.11, vCar.x) * (1.0 - smoothstep(3.87, 3.90, vCar.x));
        float zone = max(ws, rw) * step(.2, normalize(vCN).z);
        float edge = abs(vCar.y) - (hw - .055);
        float isGlass = zone * (1.0 - smoothstep(-.012, -.006, edge));
        float isFrit = zone * smoothstep(-.012, -.006, edge) * (1.0 - smoothstep(.03, .036, edge));
        dCol = mix(dCol, vec4(.03, .035, .045, 1.0), isGlass); dPro = mix(dPro, vec4(.06, .24, 0.0, 1.0), isGlass);
        dCol = mix(dCol, vec4(.045, .047, .05, 1.0), isFrit); dPro = mix(dPro, vec4(.2, 0.0, 0.0, 0.0), isFrit);
        // وضع المقصورة: نشيل السقف والزجاج عشان تشوف داخل
        if (uSee > .5 && vCar.z > bl + .03 && vCar.x > 1.3 && vCar.x < 3.95) discard;
        float interior = step(.5, vMat);
        float under = step(vCar.z, .215) * step(normalize(vCN).z, -.3);
        vec3 base = mix(uPaint, vec3(.055, .06, .068), max(interior, under));
        diffuseColor.rgb = mix(base, dCol.rgb, dCol.a);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(.3, .85, max(interior, under)), dPro.r, dCol.a);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(mix(.5, 0.0, max(interior, under)), dPro.g, dCol.a);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float headM = step(.3, dPro.b) * step(dPro.b, .7) * dCol.a, tailM = step(.75, dPro.b) * dCol.a;
        totalEmissiveRadiance += dCol.rgb * headM * (0.35 + 3.0 * uHead) + vec3(1.0, .08, .1) * tailM * (0.15 + 2.2 * uTail);
        float pulse = .55 + .45 * sin(uT * 5.0);
        totalEmissiveRadiance += uGlowCol * uGlow * pulse * .6;
        float sp = 1.0 - smoothstep(uSpot.w * .6, uSpot.w, length(vCar - uSpot.xyz));
        totalEmissiveRadiance += uGlowCol * sp * pulse * step(.001, uSpot.w);`);
  };
  m.customProgramCacheKey = () => 'body3d';
  return m;
}

// ---------------------------------------------------------------------
// قراءة ملف GLB (بدون مكتبات إضافية)
// ---------------------------------------------------------------------
async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer(); const dv = new DataView(buf);
  const jl = dv.getUint32(12, true); const J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const bo = 20 + jl + 8;
  const acc = i => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView]; const C = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType]; const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]; return new C(buf.slice(bo + (bv.byteOffset || 0) + (a.byteOffset || 0), bo + (bv.byteOffset || 0) + (a.byteOffset || 0) + a.count * n * C.BYTES_PER_ELEMENT)); };
  const im = J.images[0];
  const blob = await (await fetch(url.replace(/[^/]+$/, '') + im.uri)).blob();
  const bmp = await createImageBitmap(blob);
  const tex = new T.Texture(bmp); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.NearestFilter; tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
  const nodes = {};
  for (const n of J.nodes) {
    const p = J.meshes[n.mesh].primitives[0], t = n.translation || [0, 0, 0];
    const P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), UV = acc(p.attributes.TEXCOORD_0);
    nodes[n.name] = { P, N, UV, I: acc(p.indices), t };
  }
  return { nodes, tex };
}
// من إحداثيات Kenney إلى المشهد (الأمام +X، الطول ممطوط لمقاس الإلنترا)
function toScene(P, N, t, sc = KS) {
  const n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const kx = P[3 * i] + t[0], ky = P[3 * i + 1] + t[1], kz = P[3 * i + 2] + t[2];
    pos[3 * i] = (kz + .025) * sc.l; pos[3 * i + 1] = ky * sc.h; pos[3 * i + 2] = -kx * sc.w;
    const nx = N[3 * i] / sc.w, ny = N[3 * i + 1] / sc.h, nz = N[3 * i + 2] / sc.l, l = Math.hypot(nx, ny, nz) || 1;
    nor[3 * i] = nz / l; nor[3 * i + 1] = ny / l; nor[3 * i + 2] = -nx / l;
  }
  return { pos, nor };
}
function toyMaterial(tex, U, G = { value: 0 }) {
  const m = new T.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .05, side: T.DoubleSide, envMapIntensity: .9 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uPaint: U.paint, uSee: U.see, uHead: U.head, uTail: U.tail, uGlow: G, uGlowCol: U.glowCol, uT: U.time, uSpot: U.spot });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; varying vec3 vCN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCar = vec3(${(L / 2).toFixed(3)} - position.x, position.z, position.y); vCN = vec3(-normal.x, normal.z, normal.y);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uPaint, uGlowCol; uniform float uSee, uHead, uTail, uGlow, uT; uniform vec4 uSpot;
        varying vec3 vCar; varying vec3 vCN; float kPaint, kGlass, kHead, kTail;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 c = diffuseColor.rgb;
        float back = gl_FrontFacing ? 0.0 : 1.0;
        if (uSee > .5 && vCar.z > .9 && vCar.x > 1.4 && vCar.x < 3.75) discard;
        bool rearF = vCN.x > .5 && vCar.x > 4.2, frontF = vCN.x < -.5 && vCar.x < .45;
        kPaint = (c.r > .45 && c.g < .3 && c.b < .25 && !rearF) ? 1.0 : 0.0;
        kTail = (c.r > .45 && c.g < .35 && rearF) ? 1.0 : 0.0;
        kHead = (c.r > .6 && c.g > .45 && c.b < .3) ? 1.0 : 0.0;
        kGlass = (c.r > .6 && c.g > .6 && c.b > .6 && kHead < .5) ? 1.0 : 0.0;
        if (frontF && c.r > .7 && c.g > .7) { kHead = 1.0; kGlass = 0.0; }
        float sh = clamp(dot(c, vec3(.3, .59, .11)) / .3, .75, 1.2);
        diffuseColor.rgb = mix(c, uPaint * sh, kPaint);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .045, .06), kGlass);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .065, .075), back);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(.6, .28, kPaint), .06, kGlass);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(mix(.05, .45, kPaint), .3, kGlass) * (1.0 - back);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, .95, .8) * kHead * (.25 + 2.5 * uHead) + vec3(1.0, .1, .12) * kTail * (.25 + 2.2 * uTail);
        float pulse = .55 + .45 * sin(uT * 5.0);
        totalEmissiveRadiance += uGlowCol * uGlow * pulse * .6 * (1.0 - back);
        float sp = 1.0 - smoothstep(uSpot.w * .6, uSpot.w, length(vCar - uSpot.xyz));
        totalEmissiveRadiance += uGlowCol * sp * pulse * step(.001, uSpot.w);`);
  };
  m.customProgramCacheKey = () => 'toy3d';
  return m;
}

// ---------------------------------------------------------------------
// أدوات صغيرة لبناء القطع
// ---------------------------------------------------------------------
const MATS = {};
function mat(k) {
  if (MATS[k]) return MATS[k];
  const d = {
    alu: { color: 0x9aa3ad, roughness: .38, metalness: .9 }, steel: { color: 0x6b7280, roughness: .45, metalness: .85 },
    cast: { color: 0x3a3f46, roughness: .7, metalness: .6 }, black: { color: 0x15171b, roughness: .65, metalness: .05 },
    rubber: { color: 0x101114, roughness: .92, metalness: 0 }, gloss: { color: 0x0c0d10, roughness: .2, metalness: .1 },
    chrome: { color: 0xe5e8ec, roughness: .12, metalness: 1 }, rim: { color: 0xc3c9d1, roughness: .22, metalness: .95 },
    red: { color: 0xc81e2b, roughness: .4, metalness: .1 }, yellow: { color: 0xf0b400, roughness: .45, metalness: 0 },
    blue: { color: 0x2563eb, roughness: .45, metalness: 0 }, pink: { color: 0xf472b6, roughness: .25, metalness: 0, transparent: true, opacity: .8 },
    milk: { color: 0xe8e4d8, roughness: .3, metalness: 0, transparent: true, opacity: .85 }, copper: { color: 0xb87333, roughness: .35, metalness: .9 },
    seat: { color: 0x23262c, roughness: .75, metalness: 0 }, dash: { color: 0x1b1d22, roughness: .8, metalness: 0 },
    screen: { color: 0x0a0f18, roughness: .2, metalness: 0, emissive: 0x2a6df0, emissiveIntensity: .45 },
    fins: { color: 0x2c3036, roughness: .6, metalness: .7 }, hose: { color: 0x0f1013, roughness: .6, metalness: 0 },
    tank: { color: 0x22252b, roughness: .7, metalness: .2 }, heat: { color: 0xa8a29e, roughness: .5, metalness: .9 },
  }[k];
  return (MATS[k] = new T.MeshStandardMaterial(d));
}
function mesh(geo, m, pos, rot) { const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m); if (pos) o.position.copy(pos); if (rot) o.rotation.set(...rot); return o; }
const box = (sx, sy, sz, m, x, y, z, rot) => mesh(new T.BoxGeometry(sx, sz, sy), m, V(x, y, z), rot); // الأبعاد: طول، عرض، ارتفاع
function rbox(sx, sy, sz, r, m, x, y, z) { // صندوق بزوايا ناعمة
  const s = new T.Shape(), w = sx / 2 - r, h = sz / 2 - r;
  s.moveTo(-w, -sz / 2); s.lineTo(w, -sz / 2); s.quadraticCurveTo(sx / 2, -sz / 2, sx / 2, -h); s.lineTo(sx / 2, h); s.quadraticCurveTo(sx / 2, sz / 2, w, sz / 2); s.lineTo(-w, sz / 2); s.quadraticCurveTo(-sx / 2, sz / 2, -sx / 2, h); s.lineTo(-sx / 2, -h); s.quadraticCurveTo(-sx / 2, -sz / 2, -w, -sz / 2);
  const g = new T.ExtrudeGeometry(s, { depth: sy - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(sy - 2 * r) / 2);
  return mesh(g, m, V(x, y, z));
}
const cylY = (r, h, m, x, y, z, seg = 24) => mesh(new T.CylinderGeometry(r, r, h, seg), m, V(x, y, z)); // عمودي
const cylLat = (r, h, m, x, y, z, seg = 24) => mesh(new T.CylinderGeometry(r, r, h, seg), m, V(x, y, z), [Math.PI / 2, 0, 0]); // بالعرض
const cylLon = (r, h, m, x, y, z, seg = 24) => mesh(new T.CylinderGeometry(r, r, h, seg), m, V(x, y, z), [0, 0, Math.PI / 2]); // بالطول
function tube(pts, r, m, seg = 40) { const c = new T.CatmullRomCurve3(pts.map(p => V(...p))); return mesh(new T.TubeGeometry(c, seg, r, 10, false), m); }

// ---------------------------------------------------------------------
// الكفر والجنط (17 انش، 225/45)
// ---------------------------------------------------------------------
function makeWheel(side) {
  const g = new T.Group();
  const R = WH.r, W = .225, rim = .216;
  const prof = [];
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; prof.push(new T.Vector2(R - .035 + Math.cos(a) * .035, Math.sin(a) * (W / 2 - .006))); }
  prof.unshift(new T.Vector2(rim + .006, -W / 2 + .012)); prof.push(new T.Vector2(rim + .006, W / 2 - .012));
  const tyre = new T.Mesh(new T.LatheGeometry(prof, 56), mat('rubber'));
  tyre.rotation.x = Math.PI / 2; g.add(tyre);
  // الدعسة: حزوز
  const tread = new T.Mesh(new T.TorusGeometry(R - .002, .004, 4, 80), mat('black'));
  for (const z of [-.05, 0, .05]) { const t = tread.clone(); t.position.z = z; g.add(t); }
  // البرميل
  const barrel = new T.Mesh(new T.CylinderGeometry(rim, rim, W - .03, 40, 1, true), mat('steel'));
  barrel.rotation.x = Math.PI / 2; g.add(barrel);
  // وجه الجنط: 5 أذرع مزدوجة
  const s = new T.Shape(); s.absarc(0, 0, rim - .004, 0, Math.PI * 2, false);
  for (let i = 0; i < 10; i++) {
    const a0 = i * Math.PI / 5 + (i % 2 ? .07 : .045), a1 = (i + 1) * Math.PI / 5 - (i % 2 ? .045 : .07);
    const h = new T.Path(), ri = .075, ro = rim - .028;
    h.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
    h.absarc(0, 0, ro, a0 + .02, a1 - .02, false);
    h.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri);
    h.absarc(0, 0, ri, a1, a0, true);
    s.holes.push(h);
  }
  const face = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 18 }), mat('rim'));
  face.position.z = W / 2 - .045; g.add(face);
  const cap = new T.Mesh(new T.CylinderGeometry(.034, .036, .02, 24), mat('gloss')); cap.rotation.x = Math.PI / 2; cap.position.z = W / 2 - .014; g.add(cap);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3, n = new T.Mesh(new T.CylinderGeometry(.008, .008, .02, 6), mat('chrome')); n.rotation.x = Math.PI / 2; n.position.set(Math.cos(a) * .055, Math.sin(a) * .055, W / 2 - .02); g.add(n); }
  if (side < 0) g.rotation.y = Math.PI; // الجهة اليسار وجهها للخارج
  return g;
}
function makeBrake(side, front) {
  const g = new T.Group();
  const disc = new T.Mesh(new T.CylinderGeometry(front ? .14 : .13, front ? .14 : .13, .024, 40), mat('heat')); disc.rotation.x = Math.PI / 2; g.add(disc);
  const hub = new T.Mesh(new T.CylinderGeometry(.06, .06, .05, 20), mat('cast')); hub.rotation.x = Math.PI / 2; g.add(hub);
  const cal = new T.Mesh(new T.BoxGeometry(.07, .12, .07), mat('cast')); cal.position.set(-.115, .05, 0); cal.rotation.z = .4; g.add(cal);
  g.position.z = side * -.045;
  return g;
}
function spring(x, y) { // نابض ومساعد فوق الكفر
  const g = new T.Group();
  const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5.5; pts.push(new T.Vector3(Math.cos(a) * .065, .38 + i / 120 * .3, Math.sin(a) * .065)); }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 220, .009, 6), mat('red')));
  const strut = new T.Mesh(new T.CylinderGeometry(.028, .028, .5, 14), mat('steel')); strut.position.y = .5; g.add(strut);
  const top = new T.Mesh(new T.CylinderGeometry(.085, .085, .02, 20), mat('cast')); top.position.y = .7; g.add(top);
  g.position.copy(V(x, y, 0)); g.rotation.z = (y > 0 ? 1 : -1) * 0; return g;
}

// ---------------------------------------------------------------------
// القطع حسب المجموعات (نفس مفاتيح studiodata)
// ---------------------------------------------------------------------
function buildParts(S) {
  const C = {}; const add = (k, ...objs) => { C[k] = C[k] || new T.Group(); C[k].name = k; objs.forEach(o => { if (!o.parent) C[k].add(o); o.traverse(m => { m.userData.comp = k; }); }); return C[k]; };
  const anim = S.anim;
  // التبريد: رديتر + مروحة + خزان الماء الوردي
  const radTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const x = c.getContext('2d'); x.fillStyle = '#2a2e34'; x.fillRect(0, 0, 64, 8); x.fillStyle = '#4a5058'; for (let i = 0; i < 64; i += 4) x.fillRect(i, 0, 1, 8); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 1); return t; })();
  const radM = new T.MeshStandardMaterial({ map: radTex, roughness: .6, metalness: .6 });
  add('cooling', box(.05, 1.0, .28, radM, .32, 0, .56), box(.06, 1.06, .035, 'black', .32, 0, .70), box(.06, 1.06, .035, 'black', .32, 0, .42));
  const fan = new T.Group(); fan.position.copy(V(.37, .18, .56));
  for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.BoxGeometry(.012, .13, .045), mat('black')); b.position.y = .065; const p = new T.Group(); p.rotation.x = i / 7 * Math.PI * 2; b.rotation.y = .5; p.add(b); fan.add(p); }
  fan.add(mesh(new T.TorusGeometry(.145, .01, 6, 30), 'black', null, [0, Math.PI / 2, 0]));
  add('cooling', fan); anim.push(t => { fan.rotation.x = t * (S.state.hood ? 9 : 2); });
  const cool = cylY(.055, .12, 'pink', .55, .50, .67); const coolLvl = cylY(.05, .08, new T.MeshStandardMaterial({ color: 0xff4fa3, emissive: 0xff2d8a, emissiveIntensity: .35, roughness: .3 }), .55, .50, .65);
  add('cooling', cool, coolLvl, cylY(.028, .025, 'black', .55, .50, .74), tube([[.36, .25, .66], [.5, .25, .70], [.62, .2, .66]], .02, 'hose'));
  anim.push(t => { coolLvl.scale.y = .92 + .06 * Math.sin(t * 2.2); });
  add('frontAC', box(.02, .96, .25, 'fins', .285, 0, .56), tube([[.29, -.42, .66], [.4, -.48, .62], [.55, -.45, .52]], .01, 'alu'));
  // المكينة
  add('engine', rbox(.36, .56, .28, .03, 'cast', .78, .05, .55), rbox(.24, .52, .07, .025, 'black', .74, .05, .725), box(.3, .5, .05, 'cast', .78, .05, .40));
  for (let i = 0; i < 4; i++) { const y = -.17 + i * .113; add('engine', tube([[.88, y, .70], [.98, y, .67], [1.04, y, .56]], .022, 'alu', 16)); }
  // الإشعال: 4 كويلات تومض
  const coils = [];
  for (let i = 0; i < 4; i++) { const y = -.17 + i * .113; const c = rbox(.06, .045, .035, .008, new T.MeshStandardMaterial({ color: 0x1a1c20, roughness: .4, emissive: 0x6db6ff, emissiveIntensity: 0 }), .72, y, .775); coils.push(c); add('ignition', c, cylY(.012, .03, 'black', .72, y, .755)); }
  const order = [0, 2, 3, 1];
  anim.push(t => { const ph = (t * 4) % 4 | 0; coils.forEach((c, i) => { c.material.emissiveIntensity = order[ph] === i ? 1.6 * (1 - ((t * 4) % 1)) : 0; }); });
  // الزيت: الغطا والعصا
  const cap = cylY(.03, .022, 'yellow', .70, .22, .77); add('oil', cap, mesh(new T.TorusGeometry(.022, .006, 6, 16), 'yellow', V(.93, .05, .76), [0, 0, 0]), cylY(.005, .2, 'steel', .93, .05, .66));
  anim.push(t => { cap.rotation.y = Math.sin(t * 1.3) * .4; });
  // السير والبكرات
  const pul = [[.72, .36, .62, .065], [.62, .38, .45, .06], [.86, .38, .43, .055], [.60, .37, .72, .04]];
  const pulleys = pul.map(([x, y, z, r]) => { const p = cylLat(r, .03, 'steel', x, y, z, 20); p.add(mesh(new T.BoxGeometry(r * 1.6, .034, .012), 'black')); return p; });
  add('belt', ...pulleys, tube([[.72, .385, .69], [.57, .385, .755], [.56, .385, .45], [.64, .385, .39], [.86, .385, .37], [.92, .385, .44], [.78, .385, .67]], .008, 'rubber', 60));
  anim.push(t => pulleys.forEach((p, i) => { p.rotation.y = t * (6 + i); }));
  add('engSensors', cylY(.012, .05, 'black', .62, -.1, .55), cylY(.012, .05, 'black', 1.0, .2, .60), tube([[.62, -.1, .58], [.66, -.2, .66], [.7, -.3, .70]], .005, 'black', 12));
  add('battery', rbox(.25, .17, .19, .01, 'black', .55, -.50, .615), box(.24, .16, .012, 'blue', .55, -.50, .71), cylY(.014, .022, 'red', .47, -.45, .72), cylY(.014, .022, 'black', .47, -.56, .72), tube([[.47, -.45, .73], [.6, -.35, .75], [.8, -.25, .72]], .008, 'red', 12));
  add('battery', rbox(.16, .12, .1, .01, 'black', .88, -.52, .72)); // صندوق الفيوزات
  add('intake', rbox(.30, .22, .15, .03, 'black', .82, -.36, .70), tube([[.36, -.38, .64], [.5, -.38, .68], [.67, -.37, .70]], .042, 'hose', 16), tube([[.97, -.36, .70], [1.02, -.22, .68], [.96, -.1, .66]], .038, 'hose', 16));
  add('brakeMaster', cylY(.04, .09, 'milk', 1.12, -.42, .78), cylY(.03, .025, 'yellow', 1.12, -.42, .835), cylLon(.035, .18, 'alu', 1.14, -.42, .70));
  add('trans', rbox(.32, .22, .26, .05, 'alu', .86, -.32, .50));
  add('starter', cylLat(.045, .16, 'steel', 1.02, -.18, .47));
  add('acComp', cylLat(.06, .14, 'alu', .66, .30, .45));
  add('washer', cylY(.028, .025, 'blue', .40, .55, .69), cylY(.02, .15, 'black', .40, .55, .61));
  add('horn', mesh(new T.CylinderGeometry(.045, .03, .04, 20), 'black', V(.27, -.36, .55), [0, 0, Math.PI / 2]));
  // التعليق والكفرات والفرامل
  const wheels = [];
  for (const [x, front] of [[WH.fx, 1], [WH.rx, 0]]) for (const s of [1, -1]) {
    const pivot = new T.Group(); pivot.position.copy(V(x, s * WH.track, WH.cz));
    const steer = new T.Group(); pivot.add(steer);
    const w = S.makeWheel(s); steer.add(w);
    const br = makeBrake(s, front); br.scale.setScalar(.85); steer.add(br);
    wheels.push({ pivot, steer, w, br, s, front, x });
    add(front ? 'frontWheel' : 'rearWheel', pivot); add(front ? 'frontBrake' : 'rearWheel', br);
    if (front) { add('frontSusp', spring(x, s * .42)); add('cv', tube([[x, s * .1, .36], [x, s * .3, .34], [x, s * .45, .333]], .018, 'steel', 10), mesh(new T.CylinderGeometry(.04, .02, .1, 14), 'rubber', V(x, s * .38, .34), [Math.PI / 2, 0, 0])); }
    else add('rearWheel', spring(x, s * .42));
  }
  S.wheels = wheels;
  // داخل السيارة
  add('dash', rbox(.32, 1.42, .16, .05, 'dash', 1.72, 0, .90), rbox(.16, .26, .08, .02, 'gloss', 1.82, -.37, 1.0), mesh(new T.TorusGeometry(.17, .022, 10, 40), 'dash', V(1.98, -.37, .92), [0, Math.PI / 2, 0]), box(.04, .06, .3, 'dash', 1.92, -.37, .86));
  const scr = box(.02, .24, .12, 'screen', 1.80, .0, 1.0); scr.rotation.z = .3; add('dash', scr);
  add('hvac', box(.02, .16, .04, 'chrome', 1.89, .0, .90), box(.02, .1, .05, 'chrome', 1.88, -.62, .93), box(.02, .1, .05, 'chrome', 1.88, .62, .93), box(.3, .4, .12, 'black', 1.55, .0, .72));
  add('pedals', box(.06, .05, .11, 'steel', 1.88, -.40, .48), box(.06, .09, .07, 'steel', 1.88, -.28, .50));
  for (const s of [1, -1]) add('seat', rbox(.52, .52, .12, .05, 'seat', 2.55, s * .37, .45), mesh(new T.BoxGeometry(.12, .52, .5), 'seat', V(2.82, s * .37, .78), [0, 0, -.18]), rbox(.1, .26, .16, .04, 'seat', 2.92, s * .37, 1.16));
  add('seat', rbox(.5, 1.3, .12, .05, 'seat', 3.35, 0, .46), mesh(new T.BoxGeometry(.12, .48, 1.3), 'seat', V(3.6, 0, .76), [0, 0, -.25]));
  add('console', rbox(.62, .2, .18, .04, 'dash', 2.30, 0, .55), cylY(.012, .1, 'chrome', 2.15, 0, .68), mesh(new T.SphereGeometry(.03, 14, 10), 'gloss', V(2.15, 0, .74)));
  // تحت السيارة
  add('underbody', box(3.6, 1.3, .012, 'tank', 2.3, 0, .17));
  add('catalyst', rbox(.3, .16, .12, .05, 'heat', 1.42, -.05, .23), tube([[1.0, -.15, .32], [1.2, -.08, .25], [1.3, -.05, .23]], .025, 'heat', 12));
  add('fuelTank', rbox(.62, .95, .18, .05, 'tank', 3.15, 0, .28));
  add('exhaust', tube([[1.58, -.05, .23], [2.4, -.03, .20], [3.0, .3, .21], [3.6, .32, .24], [3.9, .32, .26]], .025, 'heat', 40), rbox(.42, .32, .16, .06, 'heat', 4.12, .32, .30), rbox(.3, .14, .1, .04, 'heat', 2.4, -.03, .21));
  // حساسات الخلف
  for (const y of [-.55, -.2, .2, .55]) add('rearSensors', mesh(new T.CylinderGeometry(.012, .012, .01, 14), 'gloss', V(4.605, y, .52), [0, 0, Math.PI / 2]));
  // الاستبني في الشنطة
  const spare = new T.Mesh(new T.TorusGeometry(.2, .06, 10, 30), mat('rubber')); spare.rotation.x = Math.PI / 2; spare.position.copy(V(4.25, 0, .54)); add('trunk', spare, box(.25, .08, .06, 'steel', 4.3, .45, .55));
  return C;
}

// مكان كل مجموعة (للكاميرا والعلامة) بإحداثيات السيارة
export const ANCHOR = {
  cooling: [.36, .1, .66], frontAC: [.29, -.3, .62], intake: [.82, -.38, .80], belt: [.70, .40, .62], engine: [.78, .05, .78], ignition: [.72, 0, .86], oil: [.75, .15, .84],
  engSensors: [.70, -.05, .58], battery: [.55, -.50, .76], brakeMaster: [1.12, -.42, .84], trans: [.86, -.32, .55], starter: [1.02, -.18, .48], acComp: [.66, .30, .46],
  washer: [.40, .55, .72], horn: [.27, -.36, .55], headlight: [.12, .62, .67], frontWheel: [WH.fx, .80, .32], frontBrake: [WH.fx, .70, .32], frontSusp: [WH.fx, .66, .62],
  cv: [WH.fx, .45, .33], rearWheel: [WH.rx, .80, .32], dash: [1.78, -.2, .95], hvac: [1.86, 0, .92], pedals: [1.88, -.34, .5], seat: [2.6, .37, .7], console: [2.3, 0, .62],
  windshield: [1.75, 0, 1.18], doors: [2.4, .88, .8], underbody: [2.3, 0, .16], catalyst: [1.42, -.05, .2], fuelTank: [3.15, 0, .2], fuelDoor: [3.96, .89, .86],
  exhaust: [3.4, .3, .2], rearSensors: [4.6, 0, .52], trunk: [4.25, 0, .9],
};
// من وين نشوف كل مجموعة [زاوية حول السيارة، زاوية من فوق، المسافة]
const VIEW = {
  hood: [28, 36], wheels: [18, 82], cabin: [12, 22], under: [30, 118], out: [68, 80], trunk: [312, 36],
};
const COMP_VIEW = {
  frontWheel: [25, 80, 2.24], frontBrake: [20, 82, 1.82], frontSusp: [28, 72, 2.1], cv: [40, 118, 2.1], rearWheel: [25, 80, 2.24],
  dash: [35, 35, 2.24], hvac: [40, 40, 2.24], pedals: [20, 40, 1.96], seat: [15, 30, 3.4], console: [25, 30, 2.38], windshield: [65, 55, 3.64], doors: [25, 70, 7],
  underbody: [35, 125, 5.88], catalyst: [40, 125, 2.24], fuelTank: [35, 125, 2.8], exhaust: [45, 122, 3.64], fuelDoor: [335, 84, 2.0], rearSensors: [285, 82, 2.8], trunk: [312, 36, 2.8], headlight: [55, 80, 2.24],
  cooling: [38, 36, 2.1], frontAC: [40, 40, 2.0], horn: [40, 42, 1.9],
};

// ---------------------------------------------------------------------
// المشهد
// ---------------------------------------------------------------------
export async function createCar3D(host, opts = {}) {
  const kit = await loadGLB('assets/3d/kenney/sedan.glb?v=17');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const maxDpr = isMobile ? 1.5 : 2; let dpr = Math.min(devicePixelRatio, maxDpr);
  renderer.setPixelRatio(dpr);
  host.appendChild(renderer.domElement);
  renderer.domElement.className = 'c3-canvas';
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture;
  scene.add(new T.HemisphereLight(0xbcd2ff, 0x10131a, .5));
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 4); scene.add(key);
  const rim = new T.DirectionalLight(0x8fb4ff, .8); rim.position.set(-4, 3, -5); scene.add(rim);
  const camera = new T.PerspectiveCamera(32, 1, .05, 60);

  const U = { paint: { value: new T.Color(opts.color || '#e9ecf0') }, see: { value: 0 }, head: { value: 0 }, tail: { value: 0 }, spot: { value: new T.Vector4(0, 0, 0, 0) }, glowCol: { value: new T.Color('#38bdf8') }, time: { value: 0 } };
  const toyMat = toyMaterial(kit.tex, U); const glowU = {};
  const bodyMat = toyMat;
  const S = { anim: [], state: {}, wheels: [] };
  const car = new T.Group(); scene.add(car);
  const lift = new T.Group(); car.add(lift);
  // البودي: نقسمه كبوت وشنطة وباقي
  const B = kit.nodes.body, sb = toScene(B.P, B.N, B.t);
  const UVb = B.UV;
  const parts = { body: [], hood: [], trunk: [] };
  const vx = i => L / 2 - sb.pos[3 * i], vz = i => sb.pos[3 * i + 1], vy = i => sb.pos[3 * i + 2];
  for (let f = 0; f < B.I.length; f += 3) {
    const ids = [B.I[f], B.I[f + 1], B.I[f + 2]];
    const xs = ids.map(vx), zs = ids.map(vz), ys = ids.map(vy).map(Math.abs);
    const ny = (() => { const [a, b, c] = ids.map(i => new T.Vector3().fromArray(sb.pos, 3 * i)); return new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize().y; })();
    const top = ny > .35, inner = Math.max(...ys) < .76;
    let k = 'body';
    if (top && inner && Math.max(...xs) < 1.42 && Math.min(...zs) > .6) k = 'hood';
    else if (top && inner && Math.min(...xs) > 3.62 && Math.min(...zs) > .6) k = 'trunk';
    parts[k].push(...ids);
  }
  const pieces = {};
  const PIV = { hood: [1.42, 0, .9], trunk: [3.62, 0, .88] };
  for (const k in parts) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(sb.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(sb.nor, 3)); g.setAttribute('uv', new T.BufferAttribute(UVb, 2));
    g.setIndex(parts[k]);
    glowU[k] = { value: 0 };
    const m = new T.Mesh(g, k === 'body' ? toyMat : toyMaterial(kit.tex, U, glowU[k])); m.name = k; m.userData.piece = k;
    const holder = new T.Group();
    if (PIV[k]) { const P = V(...PIV[k]); holder.position.copy(P); m.position.copy(P).multiplyScalar(-1); }
    holder.add(m); lift.add(holder); pieces[k] = holder;
  }
  for (const k of ['doorFR', 'doorFL', 'doorRR', 'doorRL']) pieces[k] = new T.Group();
  // الكفرات من نفس المجسم
  const WN = kit.nodes['wheel-front-left'];
  S.makeWheel = side => {
    const sw = toScene(WN.P, WN.N, [0, 0, 0], { l: 1.11, w: 1.11, h: 1.11 });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(sw.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(sw.nor, 3)); g.setAttribute('uv', new T.BufferAttribute(WN.UV, 2)); g.setIndex(new T.BufferAttribute(WN.I, 1));
    g.translate(-.025 * 1.11, -.3 * 1.11 + .0, 0); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(0, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
    const o = new T.Mesh(g, new T.MeshStandardMaterial({ map: kit.tex, roughness: .6, metalness: .1 }));
    if (side > 0) o.rotation.y = Math.PI;
    const grp = new T.Group(); grp.add(o); return grp;
  };
  const comps = buildParts(S);
  for (const k in comps) lift.add(comps[k]);
  S.wheels.forEach(w => { w.base = w.pivot.position.clone(); });
  // الكفرات تبقى على الأرض وقت الرفع؟ لا: الرافعة ترفع كل شي
  // الظل
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d');
  const gr = sx.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sx.fillStyle = gr; sx.fillRect(0, 0, 256, 256);
  const shadow = new T.Mesh(new T.PlaneGeometry(5.6, 2.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .003; car.add(shadow);
  // أرضية دائرية خفيفة
  const ring = new T.Mesh(new T.RingGeometry(2.9, 2.94, 96), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: .18, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .002; car.add(ring);
  // شعاع الأنوار
  const beamM = new T.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  const beams = [1, -1].map(s => { const b = new T.Mesh(new T.ConeGeometry(.9, 3.2, 24, 1, true), beamM); b.rotation.z = Math.PI / 2; b.position.copy(V(-1.55, s * .62, .55)); lift.add(b); return b; });

  // ---------------- الكاميرا والتحكم ----------------
  const ctl = new T.OrbitControls(camera, renderer.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.enablePan = false; ctl.rotateSpeed = isMobile ? .75 : .6;
  ctl.minPolarAngle = .05; ctl.maxPolarAngle = Math.PI - .05; ctl.minDistance = .8; ctl.maxDistance = 22;
  ctl.target.set(0, .6, 0);
  let inset = { b: 0, r: 0 }, insetT = { b: 0, r: 0 };
  let W = 1, H = 1;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setSize(W, H, false); renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
    applyView(); dirty = 3;
  }
  function applyView() {
    camera.aspect = W / H; camera.fov = W / H < .8 ? 44 : W / H < 1.2 ? 38 : 32;
    if (inset.b > 1 || inset.r > 1) camera.setViewOffset(W + inset.r, H + inset.b, inset.r, inset.b, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  // يحسب المسافة اللي تخلي "span" متر يبان كامل في الجزء المكشوف من الشاشة
  function fitDist(span) {
    const vw = W - insetT.r, vh = H - insetT.b;
    const vf = T.MathUtils.degToRad(camera.fov) / 2;
    const vFull = (H + insetT.b);
    const halfH = Math.tan(vf) * (vh / vFull), halfW = halfH * (vw / vh);
    return Math.max(span / 2 / halfW, span * .8 / 2 / halfH) * 1.05;
  }
  let tween = null, auto = 0, lastInput = performance.now(), dirty = 3;
  const sph = new T.Spherical();
  function camTo({ target, az, pol, span, dist }, dur = 1400) {
    const tgt = target instanceof T.Vector3 ? target.clone() : V(...target);
    tgt.y += 1.15 * ease(goal.lift);
    const offs = camera.position.clone().sub(ctl.target); sph.setFromVector3(offs);
    let a0 = sph.theta, a1 = T.MathUtils.degToRad(az);
    while (a1 - a0 > Math.PI) a1 -= Math.PI * 2; while (a1 - a0 < -Math.PI) a1 += Math.PI * 2;
    const from = { t: ctl.target.clone(), th: a0, ph: sph.phi, r: sph.radius, ib: inset.b, ir: inset.r };
    const to = { t: tgt, th: a1, ph: T.MathUtils.degToRad(pol), r: fitDist(span || dist * .55), ib: insetT.b, ir: insetT.r };
    tween = { from, to, t0: performance.now(), dur: opts.calm?.() ? 1 : dur };
    auto = 0;
  }
  function setInset(b, r) { insetT = { b, r }; if (!tween) { inset = { ...insetT }; applyView(); } }
  ctl.addEventListener('start', () => { tween = null; auto = 0; lastInput = performance.now(); inset = { ...insetT }; applyView(); opts.onUser?.(); });
  ctl.addEventListener('change', () => { dirty = 2; });

  // ---------------- الحالات: فتح وقفل وحركة ----------------
  const st = { hood: 0, trunk: 0, doors: 0, wheels: 0, lift: 0, see: 0, head: 0, tail: 0, beam: 0 };
  const goal = { ...st };
  const speed = { hood: 1.1, trunk: 1.1, doors: 1.2, wheels: 1.3, lift: .9, see: 1.5, head: 3, tail: 3, beam: 2 };
  function setState(on = []) {
    goal.hood = +on.includes('hood'); goal.trunk = +on.includes('trunk'); goal.doors = +on.includes('doors'); goal.wheels = +on.includes('wheels');
    goal.lift = on.includes('under') ? 1 : on.includes('wheels') ? .35 : 0;
    goal.see = +on.includes('cabin'); goal.head = +on.includes('lights'); goal.tail = +on.includes('lights'); goal.beam = +on.includes('lights');
    S.state = { hood: !!goal.hood };
  }
  function applyStates(dt) {
    let moving = false;
    for (const k in st) { const d = goal[k] - st[k]; if (Math.abs(d) > .0005) { st[k] += Math.sign(d) * Math.min(Math.abs(d), dt * speed[k]); moving = true; } else st[k] = goal[k]; }
    const e = k => ease(st[k]), b = k => (goal[k] ? easeOutBack : ease)(st[k]);
    pieces.hood.rotation.z = 1.0 * b('hood');
    pieces.trunk.rotation.z = -1.05 * b('trunk');
    const dd = b('doors');
    pieces.doorFR.rotation.y = 0 * dd; pieces.doorFL.rotation.y = -1.05 * dd;
    pieces.doorRR.rotation.y = .95 * Math.max(0, Math.min(1, dd * 1.1 - .1)); pieces.doorRL.rotation.y = -.95 * Math.max(0, Math.min(1, dd * 1.1 - .1));
    lift.position.y = 1.15 * e('lift');
    const wo = b('wheels');
    S.wheels.forEach(w => { w.pivot.position.z = w.base.z + w.s * .42 * wo; w.w.position.z = 0; w.steer.rotation.y = w.front ? .38 * wo * w.s : 0; });
    U.see.value = st.see > .5 ? 1 : 0; U.head.value = Math.max(e('head'), headSel * (.5 + .5 * Math.sin(performance.now() / 160))); U.tail.value = e('tail'); beamM.opacity = .1 * e('beam');
    return moving;
  }

  // ---------------- اختيار قطعة: تنور وتنبض ----------------
  let sel = null, headSel = 0;
  const selMats = new Map();
  function select(k) {
    for (const [m, o] of selMats) { m.emissive.copy(o.e); m.emissiveIntensity = o.i; }
    selMats.clear(); sel = k || null;
    for (const n in glowU) glowU[n].value = 0;
    U.spot.value.set(0, 0, 0, 0); headSel = 0;
    if (!k) return;
    const PG = { doors: ['doorFR', 'doorFL', 'doorRR', 'doorRL'], trunk: ['trunk'] }[k];
    if (PG) PG.forEach(n => { glowU[n].value = 1; });
    const SP = { windshield: [1.75, 0, 1.2, .55], fuelDoor: [3.96, .9, .86, .14], rearSensors: [4.6, 0, .52, .7], underbody: [2.3, 0, .1, 1.6], headlight: [.12, 0, .66, .01] }[k];
    if (SP) U.spot.value.set(...SP);
    if (k === 'headlight') headSel = 1;
    lift.traverse(o => { if (o.isMesh && o.userData.comp === k && o.material !== bodyMat) { if (!selMats.has(o.material)) { o.material = o.material.clone(); selMats.set(o.material, { e: o.material.emissive.clone(), i: o.material.emissiveIntensity }); } } });
  }
  // الهيكل يتوهج بس للقطع اللي هي جزء منه (الأبواب، الشنطة...) - نرجّع الوهج للبودي وقت ما نحتاج

  // ---------------- الضغط على السيارة ----------------
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 500) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(lift, true).find(h => h.object.visible);
    if (!hit) return;
    const comp = hit.object.userData.comp || null;
    const piece = hit.object.userData.piece;
    const p = hit.point.clone(); lift.worldToLocal(p);
    const cx = L / 2 - p.x, cz = p.y;
    opts.onPick?.({ comp, piece, car: [cx, p.z, cz] });
  });

  // ---------------- العلامات على الشاشة ----------------
  const tmp = new T.Vector3();
  function project(carPt) { tmp.copy(V(...carPt)); tmp.y += lift.position.y; tmp.project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, front: tmp.z < 1 }; }

  // ---------------- الحلقة ----------------
  let raf = 0, last = performance.now(), alive = true, frameAcc = 0, fpsLow = 0, intro = null;
  const t0 = performance.now();
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000; U.time.value = t;
    let active = false;
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.dur), e = ease(k), f = tween.from, g = tween.to;
      ctl.target.lerpVectors(f.t, g.t, e);
      sph.set(f.r + (g.r - f.r) * e, f.ph + (g.ph - f.ph) * e, f.th + (g.th - f.th) * e);
      camera.position.copy(ctl.target).add(tmp.setFromSpherical(sph));
      inset = { b: f.ib + (g.ib - f.ib) * e, r: f.ir + (g.ir - f.ir) * e }; applyView();
      camera.lookAt(ctl.target);
      if (k >= 1) tween = null;
      active = true;
    }
    if (intro) { const k = Math.min(1, (now - intro.t0) / intro.dur), e = 1 - Math.pow(1 - k, 3); car.position.x = intro.x0 * (1 - e); S.wheels.forEach(w => w.w.rotation.z = -(intro.x0 * (1 - e)) / WH.r * (w.s > 0 ? 1 : -1)); if (k >= 1) { intro = null; } active = true; }
    if (auto && !tween && now - lastInput > 2500) { sph.setFromVector3(tmp.copy(camera.position).sub(ctl.target)); sph.theta += dt * .12 * auto; camera.position.copy(ctl.target).add(tmp.setFromSpherical(sph)); camera.lookAt(ctl.target); active = true; }
    if (applyStates(dt)) active = true;
    ctl.update();
    // الظل يختفي لما تشوف من تحت
    const under = camera.position.y < lift.position.y + .1;
    shadow.material.opacity = under ? .15 : 1; ring.visible = !under;
    shadow.scale.setScalar(1 - .25 * lift.position.y);
    // تحديد القطعة: نبض
    if (sel) for (const [m] of selMats) { m.emissive.set(0x38bdf8); m.emissiveIntensity = .35 + .3 * Math.sin(t * 5); }
    for (const a of S.anim) a(t, dt);
    // 30 صورة بالثانية لما ما فيه حركة
    frameAcc += dt;
    if (!active && !dirty && frameAcc < 1 / 30) return;
    frameAcc = 0; if (dirty) dirty--;
    renderer.render(scene, camera);
    opts.onFrame?.();
    // ريزولوشن يتأقلم
    if (dt > .045) { if (++fpsLow > 20 && dpr > 1) { dpr = Math.max(1, dpr - .25); renderer.setPixelRatio(dpr); resize(); fpsLow = 0; } } else fpsLow = Math.max(0, fpsLow - 1);
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  // تجهيز الشيدرات قبل أول صورة
  camera.position.set(4, 2, 6); camera.lookAt(0, .5, 0);
  renderer.compile(scene, camera);
  raf = requestAnimationFrame(frame);

  return {
    camera, scene, comps, project, camTo, setInset, setState, select, fitDist,
    get states() { return goal; },
    setPaint(hex) { U.paint.value.set(hex); dirty = 2; },
    setAuto(v) { auto = v; lastInput = performance.now() - 3000; },
    driveIn(ms = 1700) { intro = { x0: -9, t0: performance.now(), dur: ms }; car.position.x = -9; },
    flash() { const h0 = goal.head; goal.head = 1; st.head = 1; setTimeout(() => { goal.head = h0; }, 380); setTimeout(() => { goal.head = 1; }, 600); setTimeout(() => { goal.head = h0; }, 1000); },
    anchorView(k, zoneKey) {
      const a = ANCHOR[k] || [2.3, 0, .7];
      const v = COMP_VIEW[k] || [...(VIEW[zoneKey] || [50, 50]), 1.85];
      return { target: a, az: v[0], pol: v[1], dist: v[2] };
    },
    zoneView(z) { const v = VIEW[z] || [50, 66]; const t = { hood: [.75, 0, .72], wheels: [WH.fx, .8, .38], cabin: [2.4, 0, .85], under: [2.3, 0, .45], out: [.5, 0, .75], trunk: [4.25, 0, .95] }[z]; const span = { hood: 1.6, wheels: 1.4, cabin: 3.4, under: 4.4, out: 2.2, trunk: 2.0 }[z]; return { target: t, az: v[0], pol: v[1], span }; },
    overview() { return { target: [2.31, 0, .62], az: 52, pol: 66, span: 3.9 }; },
    lift() { return lift.position.y; },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); renderer.dispose(); pm.dispose(); renderer.domElement.remove(); },
  };
}
