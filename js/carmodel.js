// =====================================================================
// مجسم هيونداي النترا 2020 (AD facelift) مبني من صور حقيقية
// الشكل الجانبي مأخوذ من صورة جانبية، والأبعاد الحقيقية:
// الطول 4.62م، العرض 1.80م، الارتفاع 1.44م، قاعدة العجلات 2.70م
// المحور X: من القدام (-) للورا (+)، Y لفوق، Z للجنب
// =====================================================================
import * as T from '../vendor/three-bundle.js';

export const DIM = { L: 4.62, W: 1.80, H: 1.44, WB: 2.70, FA: -1.43, RA: 1.27, WR: 0.317, TRACK: 0.775 };
const XF = -2.31, XR = 2.31;
// مصفوفات إسقاط صورتي القدام والورا على المجسم (محسوبة من مطابقة نقاط في الصور)
const PROJ = { front: [0.485175, -0.156411, 1.090284, 2.002615, 1.268507, 2.078, 0.005047, 2.424698, 0.0, 0.0, 0.0, 0.0, 0.951512, -0.307444, 0.010177, 4.012311], rear: [-0.500704, -0.093404, -1.182259, 2.114337, -1.047622, 2.234473, 0.027922, 1.70816, 0.0, 0.0, 0.0, 0.0, -0.979016, -0.203425, 0.012052, 4.234937] };

// الخط العلوي (من مقدمة السيارة لآخرها) والخط السفلي، بالمتر
const TOP = [[-2.31, 0.589], [-2.30, 0.66], [-2.27, 0.73], [-2.185, 0.781], [-2.043, 0.841], [-1.867, 0.893], [-1.657, 0.939], [-1.392, 0.974], [-1.201, 0.998], [-1.06, 1.012], [-0.914, 1.112], [-0.674, 1.237], [-0.437, 1.345], [-0.254, 1.408], [-0.12, 1.432], [0.338, 1.44], [0.682, 1.436], [0.9, 1.422], [1.102, 1.375], [1.314, 1.306], [1.578, 1.222], [1.836, 1.166], [2.095, 1.122], [2.227, 1.092], [2.29, 1.045], [2.31, 0.967], [2.315, 0.773], [2.312, 0.56], [2.285, 0.43], [2.25, 0.37]];
const BOT = [[2.25, 0.37], [2.12, 0.33], [1.9, 0.27], [1.6, 0.235], [1.1, 0.215], [0, 0.21], [-1.19, 0.215], [-2.0, 0.225], [-2.2, 0.245], [-2.29, 0.29], [-2.31, 0.37], [-2.315, 0.479], [-2.31, 0.589]];
// خط الشبابيك من تحت (الكروم) ومن فوق
const BELT = [[-1.06, 1.012], [-0.9, 1.0], [-0.808, 0.996], [0.033, 1.002], [0.388, 1.034], [0.9, 1.096], [1.152, 1.141], [1.299, 1.209]];
const DLOT = [[-0.884, 1.078], [-0.617, 1.229], [-0.273, 1.367], [-0.044, 1.384], [0.338, 1.371], [0.911, 1.378], [1.102, 1.322], [1.285, 1.235]];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function tab(t, x) {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return t[t.length - 1][1];
}
function chaikin(p, it, closed) {
  for (let k = 0; k < it; k++) {
    const o = []; const n = p.length;
    if (!closed) o.push(p[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i], b = p[(i + 1) % n];
      o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
    }
    if (!closed) o.push(p[n - 1]);
    p = o;
  }
  return p;
}
const POLY = chaikin(TOP.concat(BOT.slice(1, -1)), 3, true);
// أعلى وأسفل الجسم عند نقطة X
export function span(x) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < POLY.length; i++) {
    const a = POLY[i], b = POLY[(i + 1) % POLY.length];
    if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) {
      const y = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
  }
  if (lo > hi) return [0.5, 0.6];
  return [lo, hi];
}
// العرض (نصف العرض) من فوق
const WT = [[-2.31, 0.845], [-1.6, 0.893], [-1.0, 0.9], [0.5, 0.9], [1.3, 0.895], [2.31, 0.865]];
export function halfW(x) {
  let w = tab(WT, x);
  const aF = 0.52, aR = 0.42;
  if (x < XF + aF) { const t = clamp((XF + aF - x) / aF, 0, 1); w *= Math.pow(1 - Math.pow(t, 2.4), 1 / 2.4); }
  if (x > XR - aR) { const t = clamp((x - (XR - aR)) / aR, 0, 1); w *= Math.pow(1 - Math.pow(t, 2.7), 1 / 2.7); }
  return w;
}
const GH0 = -1.06, GH1 = 1.30; // بداية ونهاية الشبابيك
const RWT = [[-1.06, 0.73], [-0.6, 0.665], [-0.2, 0.635], [0.6, 0.635], [1.0, 0.655], [1.30, 0.71]];
export const ARCH_R = 0.375;
export function archY(x) {
  for (const ax of [DIM.FA, DIM.RA]) { const d = x - ax; if (Math.abs(d) < ARCH_R) return DIM.WR + Math.sqrt(ARCH_R * ARCH_R - d * d) * 0.97; }
  return -1;
}
export const belt = x => tab(BELT, x);
export const dloTop = x => tab(DLOT, x);
// المقطع العرضي عند X (نص السيارة اليمين، من تحت الوسط لفوق الوسط)
export function section(x) {
  const xs = clamp(x, -2.3095, 2.3095);
  const [yb, yt] = span(xs);
  const H = halfW(x);
  const inGH = x > GH0 && x < GH1;
  const crown = x < GH0 ? 0.05 : 0.04;
  let ySh = inGH ? Math.min(belt(x), yt - 0.03) : yt - crown - 0.012;
  ySh = Math.max(ySh, yb + 0.06);
  let yE, Rw;
  if (inGH) {
    const g = sm(GH0, GH0 + 0.12, x) * (1 - sm(GH1 - 0.1, GH1, x));
    yE = Math.max(ySh + 0.012, Math.min(yt - 0.035, dloTop(x) + 0.045));
    yE = lerp(yt - crown * 0.4, yE, g);
    Rw = lerp(H * 0.8, tab(RWT, x), g);
  } else { yE = yt - crown * 0.4; Rw = H * 0.8; }
  const P = [];
  const ya = archY(x);
  if (ya > yb + 0.01) {
    P.push([0, yb - 0.012], [H - 0.27, ya - 0.03], [H * 0.975, ya], [H * 1.004, ya + 0.025]);
  } else {
    P.push([0, yb - 0.012], [H * 0.72, yb - 0.012], [H * 0.94, yb], [H * 0.985, yb + 0.045]);
  }
  const lowTop = Math.max(P[3][1] + 0.02, yb + 0.42 * (ySh - yb));
  P.push([H * 1.0, Math.min(lowTop, ySh - 0.2)]);               // 4 أعرض نقطة
  P.push([H * 1.004, Math.max(P[4][1] + 0.01, ySh - 0.165)]);    // 5 خط الكتف (حاد)
  P.push([H * 0.986, Math.max(P[5][1] + 0.008, ySh - 0.15)]);   // 6
  P.push([H * 0.945, ySh]);                                      // 7 حافة الكتف
  P.push([lerp(H * 0.935, H * 0.915, 1), ySh + 0.012]);          // 8 بداية الزجاج / الكبوت
  const mid = [(P[8][0] + Rw) / 2 + 0.012 * (inGH ? 1 : 0), (P[8][1] + yE) / 2];
  P.push(mid);                                                   // 9
  P.push([Rw + 0.018, yE - 0.012]);                              // 10
  P.push([Rw - 0.02, yE + 0.004]);                               // 11 حافة السقف
  P.push([Rw * 0.62, yE + (yt - yE) * 0.72]);                    // 12
  P.push([Rw * 0.3, yt - (yt - yE) * 0.08]);                     // 13
  P.push([0, yt]);                                               // 14
  return P;
}

// محطات على طول السيارة (أكثف عند الأطراف)
function stations(n) {
  const xs = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); xs.push(lerp(XF, XR, 0.5 - 0.5 * Math.cos(Math.PI * u)) * 0.5 + lerp(XF, XR, u) * 0.5); }
  // كثافة إضافية عند أقواس الكفرات
  return xs;
}

export function buildBodyGeometry(n = 190) {
  const xs = stations(n);
  const S = 15, R = S + (S - 2); // حلقة كاملة
  const pos = [];
  for (const x of xs) {
    const P = section(x);
    for (let j = 0; j < S; j++) pos.push(x, P[j][1], P[j][0]);
    for (let j = S - 2; j >= 1; j--) pos.push(x, P[j][1], -P[j][0]);
  }
  const idx = [], hoodIdx = [];
  const isHood = (x, j) => x > -2.16 && x < -1.07 && ((j >= 9 && j <= 14) || (j >= S && j <= S + 5));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) {
    const a = i * R + j, b = i * R + (j + 1) % R, c = (i + 1) * R + j, d = (i + 1) * R + (j + 1) % R;
    const xm = (xs[i] + xs[i + 1]) / 2;
    const L = isHood(xm, j) ? hoodIdx : idx;
    L.push(a, c, b, b, c, d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx.concat(hoodIdx));
  g.computeVertexNormals();
  const body = g.clone(); body.setIndex(idx);
  const hood = g.clone(); hood.setIndex(hoodIdx);
  return { body, hood };
}

// ---------------- رسم تفاصيل الجنب والسقف على قماش ----------------
const SX = [-2.35, 2.35], SY = [0, 1.5];
function sideCanvas() {
  const Wc = 2048, Hc = 656, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
  const x = c.getContext('2d');
  const X = v => (v - SX[0]) / (SX[1] - SX[0]) * Wc, Y = v => (1 - (v - SY[0]) / (SY[1] - SY[0])) * Hc, M = 0.001 * Wc / 4.7 * 1000 / 1000;
  const px = m => m / (SX[1] - SX[0]) * Wc;
  // زجاج الشبابيك
  const top = [], bot = [];
  for (let v = -0.905; v <= 1.29; v += 0.01) { top.push([v, dloTop(v)]); bot.push([v, belt(v) + 0.004]); }
  const glassPath = () => {
    x.beginPath(); x.moveTo(X(-0.93), Y(belt(-0.93) + 0.005));
    for (const p of top) x.lineTo(X(p[0]), Y(p[1]));
    x.lineTo(X(1.30), Y(1.214));
    for (let i = bot.length - 1; i >= 0; i--) x.lineTo(X(bot[i][0]), Y(bot[i][1]));
    x.closePath();
  };
  // إطار أسود حول الزجاج
  glassPath(); x.lineWidth = px(0.05); x.strokeStyle = '#07090d'; x.lineJoin = 'round'; x.stroke();
  glassPath();
  const gg = x.createLinearGradient(0, Y(1.4), 0, Y(1.0)); gg.addColorStop(0, '#2b3442'); gg.addColorStop(0.45, '#121820'); gg.addColorStop(1, '#0a0e14');
  x.fillStyle = gg; x.fill();
  // انعكاس خفيف
  x.save(); glassPath(); x.clip();
  x.fillStyle = 'rgba(160,180,210,.10)'; x.beginPath(); x.moveTo(X(-0.6), Y(1.4)); x.lineTo(X(0.1), Y(1.4)); x.lineTo(X(-0.25), Y(0.98)); x.lineTo(X(-0.95), Y(0.98)); x.fill();
  x.fillStyle = 'rgba(160,180,210,.07)'; x.beginPath(); x.moveTo(X(0.55), Y(1.4)); x.lineTo(X(0.85), Y(1.4)); x.lineTo(X(0.6), Y(0.98)); x.lineTo(X(0.3), Y(0.98)); x.fill();
  x.restore();
  // عمود B وفاصل الزجاج الخلفي
  x.fillStyle = '#05070a';
  x.beginPath(); x.moveTo(X(0.10), Y(1.40)); x.lineTo(X(0.19), Y(1.40)); x.lineTo(X(0.18), Y(0.99)); x.lineTo(X(0.09), Y(0.99)); x.fill();
  x.fillRect(X(0.555), Y(1.39), px(0.024), Y(1.02) - Y(1.39));
  // مثلث المراية
  x.beginPath(); x.moveTo(X(-0.93), Y(1.005)); x.lineTo(X(-0.77), Y(1.005)); x.lineTo(X(-0.79), Y(1.15)); x.lineTo(X(-0.87), Y(1.11)); x.fill();
  // خط الكروم تحت الشبابيك
  x.beginPath(); x.moveTo(X(-0.93), Y(belt(-0.93) - 0.004));
  for (const p of bot) x.lineTo(X(p[0]), Y(p[1] - 0.008));
  x.quadraticCurveTo(X(1.33), Y(1.2), X(1.28), Y(1.245));
  x.lineWidth = px(0.014); x.strokeStyle = '#d9dee6'; x.lineCap = 'round'; x.stroke();
  // فواصل الأبواب
  x.strokeStyle = 'rgba(4,6,10,.85)'; x.lineWidth = px(0.007);
  const line = pts => { x.beginPath(); x.moveTo(X(pts[0][0]), Y(pts[0][1])); for (const p of pts.slice(1)) x.lineTo(X(p[0]), Y(p[1])); x.stroke(); };
  line([[-0.99, 1.0], [-1.0, 0.8], [-1.015, 0.55], [-1.03, 0.34], [-1.03, 0.22]]);       // مقدمة الباب الأمامي
  line([[0.135, 0.99], [0.13, 0.7], [0.12, 0.4], [0.115, 0.21]]);                       // بين البابين
  line([[1.31, 1.215], [1.27, 1.06], [1.2, 0.86], [1.12, 0.71], [1.0, 0.55], [0.93, 0.43], [0.9, 0.32], [0.9, 0.21]]); // نهاية الباب الخلفي
  line([[-1.035, 0.255], [0.9, 0.262]]);                                                // أسفل الأبواب
  // مقابض الأبواب
  for (const [hx, hy] of [[-0.044, 0.81], [1.02, 0.835]]) {
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(X(hx), Y(hy - 0.012), px(0.1), px(0.03), 0, 0, Math.PI * 2); x.fill();
    const hg = x.createLinearGradient(0, Y(hy + 0.02), 0, Y(hy - 0.02)); hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.5, '#b8c0cc'); hg.addColorStop(1, '#6b7280');
    x.fillStyle = hg; x.beginPath(); x.roundRect(X(hx - 0.085), Y(hy + 0.017), px(0.17), px(0.034), px(0.017)); x.fill();
    x.fillStyle = '#1f2937'; x.fillRect(X(hx + 0.05), Y(hy + 0.008), px(0.02), px(0.016));
  }
  // غطا البنزين
  x.strokeStyle = 'rgba(4,6,10,.75)'; x.lineWidth = px(0.006); x.beginPath(); x.arc(X(1.475), Y(0.897), px(0.085), 0, Math.PI * 2); x.stroke();
  // جزء الأنوار الخلفية اللي على الجنب
  const tl = x.createLinearGradient(X(1.7), 0, X(2.31), 0); tl.addColorStop(0, '#5f0b12'); tl.addColorStop(0.5, '#b3141f'); tl.addColorStop(1, '#7a0d16');
  x.fillStyle = tl; x.beginPath();
  x.moveTo(X(1.74), Y(0.965)); x.quadraticCurveTo(X(2.0), Y(1.01), X(2.32), Y(1.0)); x.lineTo(X(2.32), Y(0.875)); x.quadraticCurveTo(X(2.05), Y(0.885), X(1.86), Y(0.915)); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,120,120,.5)'; x.lineWidth = px(0.004); x.stroke();
  // جزء الشمعة الأمامية اللي على الجنب
  const hl = x.createLinearGradient(X(-2.32), 0, X(-1.95), 0); hl.addColorStop(0, '#6b7280'); hl.addColorStop(1, '#1f2937');
  x.fillStyle = hl; x.beginPath();
  x.moveTo(X(-2.33), Y(0.70)); x.lineTo(X(-2.15), Y(0.765)); x.lineTo(X(-1.97), Y(0.84)); x.lineTo(X(-2.0), Y(0.855)); x.lineTo(X(-2.33), Y(0.79)); x.closePath(); x.fill();
  // ريفلكتر الصدام الخلفي
  x.fillStyle = '#7f1d1d'; x.beginPath(); x.roundRect(X(2.12), Y(0.47), px(0.15), px(0.03), px(0.012)); x.fill();
  return c;
}
const TX = [-2.35, 2.35], TZ = [-0.95, 0.95];
function topCanvas() {
  const Wc = 1600, Hc = 648, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
  const x = c.getContext('2d');
  const X = v => (v - TX[0]) / (TX[1] - TX[0]) * Wc, Z = v => (1 - (v - TZ[0]) / (TZ[1] - TZ[0])) * Hc;
  const px = m => m / (TX[1] - TX[0]) * Wc;
  const edge = v => { const P = section(v); return P[11][0]; };
  // الزجاج الأمامي
  const glass = (x0, x1, inset0, inset1, curve) => {
    x.beginPath();
    const n = 30, up = [], dn = [];
    for (let i = 0; i <= n; i++) { const v = lerp(x0, x1, i / n); const w = edge(v) - lerp(inset0, inset1, i / n); up.push([v, w]); dn.push([v, -w]); }
    x.moveTo(X(up[0][0] + curve), Z(0));
    x.quadraticCurveTo(X(up[0][0]), Z(up[0][1] * 0.6), X(up[0][0]), Z(up[0][1]));
    for (const p of up) x.lineTo(X(p[0]), Z(p[1]));
    x.quadraticCurveTo(X(up[n][0]), Z(0), X(dn[n][0]), Z(dn[n][1]));
    for (let i = n; i >= 0; i--) x.lineTo(X(dn[i][0]), Z(dn[i][1]));
    x.quadraticCurveTo(X(dn[0][0]), Z(dn[0][1] * 0.6), X(up[0][0] + curve), Z(0));
    x.closePath();
  };
  const fillGlass = () => {
    x.lineWidth = px(0.045); x.strokeStyle = '#06080c'; x.lineJoin = 'round'; x.stroke();
    const g = x.createLinearGradient(0, Z(0.7), 0, Z(-0.7)); g.addColorStop(0, '#141b25'); g.addColorStop(0.5, '#222c3a'); g.addColorStop(1, '#141b25');
    x.fillStyle = g; x.fill();
  };
  glass(-1.02, -0.2, 0.035, 0.03, -0.06); fillGlass();
  glass(0.86, 1.80, 0.04, 0.06, 0.0); fillGlass();
  // فتحة التهوية تحت الزجاج والمساحات
  x.fillStyle = '#07090d'; x.fillRect(X(-1.09), Z(0.72), px(0.06), Z(-0.72) - Z(0.72));
  x.strokeStyle = '#0b0d11'; x.lineWidth = px(0.018); x.lineCap = 'round';
  x.beginPath(); x.moveTo(X(-1.03), Z(0.48)); x.lineTo(X(-0.98), Z(-0.12)); x.stroke();
  x.beginPath(); x.moveTo(X(-1.03), Z(-0.38)); x.lineTo(X(-0.97), Z(-0.85) + px(0.3)); x.stroke();
  // خطوط الكبوت
  x.strokeStyle = 'rgba(3,5,9,.85)'; x.lineWidth = px(0.007);
  x.beginPath();
  const hx0 = -2.16, hx1 = -1.1;
  for (const s of [1, -1]) {
    x.moveTo(X(hx1), Z(s * section(hx1)[9][0]));
    for (let v = hx1; v >= hx0; v -= 0.02) x.lineTo(X(v), Z(s * section(v)[9][0]));
  }
  x.moveTo(X(hx0), Z(section(hx0)[9][0])); x.quadraticCurveTo(X(hx0 - 0.07), Z(0), X(hx0), Z(-section(hx0)[9][0]));
  x.stroke();
  // الشنطة
  x.strokeStyle = 'rgba(3,5,9,.85)'; x.lineWidth = px(0.007);
  x.beginPath(); x.moveTo(X(1.86), Z(0.62)); x.quadraticCurveTo(X(1.83), Z(0), X(1.86), Z(-0.62));
  x.moveTo(X(1.86), Z(0.62)); x.lineTo(X(2.33), Z(0.66)); x.moveTo(X(1.86), Z(-0.62)); x.lineTo(X(2.33), Z(-0.66)); x.stroke();
  // سبويلر / نور الفرامل الثالث
  x.fillStyle = '#3b0a0f'; x.fillRect(X(1.73), Z(0.16), px(0.03), Z(-0.16) - Z(0.16));
  return c;
}

// ---------------- الخامة مع الملصقات والإسقاط من الصور ----------------
export function makePaint(opts) {
  const side = new T.CanvasTexture(sideCanvas()); side.colorSpace = T.SRGBColorSpace; side.anisotropy = 4;
  const top = new T.CanvasTexture(topCanvas()); top.colorSpace = T.SRGBColorSpace; top.anisotropy = 4;
  const M4 = a => new T.Matrix4().fromArray(a).transpose();
  const U = {
    tSide: { value: side }, tTop: { value: top },
    tFront: { value: opts.front || side }, mFront: { value: opts.mFront || M4(PROJ.front) }, hasF: { value: opts.front ? 1 : 0 },
    tRear: { value: opts.rear || side }, mRear: { value: opts.mRear || M4(PROJ.rear) }, hasR: { value: opts.rear ? 1 : 0 },
    uHead: { value: 0.0 }, uTail: { value: 0.0 },
  };
  const m = new T.MeshStandardMaterial({ color: opts.color ?? 0x1b2946, metalness: 0.6, roughness: 0.28, envMapIntensity: 1.0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vOP;\nvarying vec3 vON;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = `varying vec3 vOP;\nvarying vec3 vON;\nuniform sampler2D tSide, tTop, tFront, tRear; uniform mat4 mFront, mRear; uniform float hasF, hasR, uHead, uTail; float photoA = 0.0; vec3 lightGlow = vec3(0.0);
vec3 repaint(vec3 c, vec3 paint){ float bl = smoothstep(0.012, 0.035, c.b - max(c.r, c.g)) * (1.0 - smoothstep(0.25, 0.5, max(c.r, c.g))); float l = dot(c, vec3(0.3,0.59,0.11)); return mix(c, paint * clamp(l / 0.035, 0.35, 2.5), bl); }
vec4 projS(sampler2D t, mat4 M, vec3 p){ vec4 q = M * vec4(p,1.0); vec2 uv = q.xy / q.w; float ok = step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0)*step(0.0,q.w); vec4 c = texture2D(t, clamp(uv,0.0,1.0)); c.a *= ok; return c; }
` + sh.fragmentShader
      .replace('#include <map_fragment>', `
  vec3 nn = normalize(vON);
  vec3 an = abs(nn);
  vec3 ww = pow(an, vec3(6.0)); ww /= (ww.x + ww.y + ww.z + 1e-5);
  vec4 cS = texture2D(tSide, vec2((vOP.x + 2.35) / 4.7, vOP.y / 1.5));
  vec4 cT = texture2D(tTop, vec2((vOP.x + 2.35) / 4.7, (vOP.z + 0.95) / 1.9));
  vec4 dec = cS * ww.z + cT * (ww.y + ww.x);
  dec.rgb /= max(dec.a, 1e-4);
  if (hasF > 0.5 && vOP.x < -1.55) { vec4 f = projS(tFront, mFront, vOP); f.rgb = repaint(f.rgb, diffuseColor.rgb); f.a *= smoothstep(0.18, 0.5, -nn.x); dec.rgb = mix(dec.rgb, f.rgb, f.a); dec.a = max(dec.a, f.a); photoA = f.a; float fl = dot(f.rgb, vec3(0.3,0.59,0.11)); lightGlow += f.rgb * f.a * smoothstep(0.55, 0.85, fl) * uHead; }
  if (hasR > 0.5 && vOP.x > 1.55) { vec4 r = projS(tRear, mRear, vOP); r.rgb = repaint(r.rgb, diffuseColor.rgb); r.a *= smoothstep(0.18, 0.5, nn.x); dec.rgb = mix(dec.rgb, r.rgb, r.a); dec.a = max(dec.a, r.a); photoA = r.a; float red = r.r - max(r.g, r.b); lightGlow += vec3(1.0, 0.08, 0.1) * r.a * smoothstep(0.12, 0.35, red) * uTail; }
  float decA = clamp(dec.a, 0.0, 1.0);
  float decL = dot(dec.rgb, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb = mix(diffuseColor.rgb, dec.rgb, decA);
`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(0.05, 0.28, smoothstep(0.08, 0.3, decL)), decA); roughnessFactor = mix(roughnessFactor, 0.32, photoA);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, smoothstep(0.55, 0.85, decL) * 0.6, decA); metalnessFactor = mix(metalnessFactor, 0.1, photoA);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lightGlow;');
  };
  m.customProgramCacheKey = () => 'elantra-paint';
  m.userData.U = U;
  return m;
}

// ---------------- الكفرات ----------------
function tyreGeo() {
  const R = DIM.WR, r = 0.218, w = 0.225, pts = [];
  const prof = [[r, -w * 0.42], [r + 0.02, -w * 0.5], [R - 0.035, -w * 0.5], [R - 0.01, -w * 0.45], [R, -w * 0.36], [R, w * 0.36], [R - 0.01, w * 0.45], [R - 0.035, w * 0.5], [r + 0.02, w * 0.5], [r, w * 0.42]];
  for (const [a, b] of prof) pts.push(new T.Vector2(a, b));
  const g = new T.LatheGeometry(pts, 56); g.rotateX(Math.PI / 2); // المحور على Z
  return g;
}
function rimGeo() {
  const g = new T.CircleGeometry(0.222, 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / 0.222; p.setZ(i, -0.035 * (1 - r) * (1 - r) + 0.0); }
  g.computeVertexNormals();
  return g;
}

export function buildCar(opts = {}) {
  const car = new T.Group();
  const shell = new T.Group(); car.add(shell);
  const paint = makePaint(opts);
  const { body, hood } = buildBodyGeometry(opts.stations || 190);
  const bodyMesh = new T.Mesh(body, paint); shell.add(bodyMesh);
  const hoodPivot = new T.Group(); hoodPivot.position.set(-1.08, section(-1.08)[14][1] - 0.01, 0); shell.add(hoodPivot);
  const hoodMesh = new T.Mesh(hood, paint); hoodMesh.position.copy(hoodPivot.position).multiplyScalar(-1); hoodPivot.add(hoodMesh);
  const black = new T.MeshStandardMaterial({ color: 0x0b0d12, metalness: 0.2, roughness: 0.45 });
  const blackGloss = new T.MeshStandardMaterial({ color: 0x07090c, metalness: 0.3, roughness: 0.18 });
  // بطانة أقواس الكفرات
  for (const ax of [DIM.FA, DIM.RA]) {
    const lg = new T.CylinderGeometry(ARCH_R * 0.99, ARCH_R * 0.99, 1.56, 28, 1, true, -Math.PI / 2, Math.PI);
    lg.rotateX(Math.PI / 2); lg.rotateZ(Math.PI / 2);
    const liner = new T.Mesh(lg, new T.MeshStandardMaterial({ color: 0x050608, roughness: 0.9, side: T.BackSide }));
    liner.position.set(ax, DIM.WR, 0); shell.add(liner);
  }
  // المرايات
  for (const s of [1, -1]) {
    const mg = new T.SphereGeometry(1, 20, 14);
    const p = mg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
      X = X * 0.085 + (Z * s > 0 ? 0.03 * Z * s : 0); Y *= 0.065; Z *= 0.12;
      if (X > 0) X *= 0.6;
      p.setXYZ(i, X, Y, Z);
    }
    mg.computeVertexNormals();
    const mir = new T.Mesh(mg, paint); mir.position.set(-0.80, 1.05, s * 0.97); shell.add(mir);
    const back = new T.Mesh(new T.BoxGeometry(0.02, 0.08, 0.2), blackGloss); back.position.set(-0.77, 1.05, s * 0.97); shell.add(back);
    const arm = new T.Mesh(new T.BoxGeometry(0.12, 0.035, 0.1), blackGloss); arm.position.set(-0.82, 1.015, s * 0.88); shell.add(arm);
  }
  // الشارك فن
  {
    const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.05, 0.06, 0.16, 0.065); s.lineTo(0.17, 0); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3 }); g.translate(0, 0, -0.025);
    const fin = new T.Mesh(g, blackGloss); fin.position.set(0.92, span(1.0)[1] - 0.02, 0); shell.add(fin);
  }
  // الكفرات
  const tyreMat = new T.MeshStandardMaterial({ color: 0x16181c, metalness: 0, roughness: 0.88 });
  const rimTex = opts.rim || null;
  const rimMat = new T.MeshStandardMaterial({ color: rimTex ? 0xffffff : 0x9ca3af, map: rimTex, metalness: 0.35, roughness: 0.38, alphaTest: 0.5 });
  const inner = new T.MeshStandardMaterial({ color: 0x1a1d22, metalness: 0.4, roughness: 0.6, side: T.DoubleSide });
  const tg = tyreGeo(), rg = rimGeo();
  const wheels = [];
  for (const [fi, ax] of [[0, DIM.FA], [1, DIM.RA]]) for (const s of [1, -1]) {
    const steer = new T.Group(); steer.position.set(ax, DIM.WR, s * DIM.TRACK); car.add(steer);
    const spin = new T.Group(); steer.add(spin);
    spin.add(new T.Mesh(tg, tyreMat));
    const barrel = new T.Mesh(new T.CylinderGeometry(0.218, 0.218, 0.18, 32, 1, true), inner); barrel.rotation.x = Math.PI / 2; spin.add(barrel);
    const back = new T.Mesh(new T.CircleGeometry(0.218, 32), inner); back.position.z = -s * 0.04; spin.add(back);
    const rim = new T.Mesh(rg, rimMat); rim.position.z = s * 0.085; if (s < 0) rim.rotation.y = Math.PI; spin.add(rim);
    wheels.push({ steer, spin, front: fi === 0, side: s, z: s });
  }
  const U = paint.userData.U;
  function setTextures(t) {
    if (t.front) { U.tFront.value = t.front; U.hasF.value = 1; }
    if (t.rear) { U.tRear.value = t.rear; U.hasR.value = 1; }
    if (t.rim) { rimMat.map = t.rim; rimMat.needsUpdate = true; }
  }
  return {
    car, shell, paint, bodyMesh, hoodMesh, hoodPivot, wheels, rimMat, setTextures,
    setPaint: c => paint.color.set(c),
    set head(v) { U.uHead.value = v; }, get head() { return U.uHead.value; },
    set tail(v) { U.uTail.value = v; }, get tail() { return U.uTail.value; },
  };
}

// ---------------- إضاءة استوديو للانعكاسات (أخف وأحلى من الغرفة) ----------------
export function studioEnv(renderer) {
  const s = new T.Scene();
  const g = new T.SphereGeometry(30, 48, 24);
  const cols = [], p = g.attributes.position, c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 30;
    if (y < -0.05) c.setRGB(0.025, 0.028, 0.035);
    else if (y < 0.18) c.setRGB(0.10 + y * 1.2, 0.115 + y * 1.25, 0.14 + y * 1.3);
    else c.setRGB(0.20 - (y - 0.18) * 0.12, 0.22 - (y - 0.18) * 0.12, 0.26 - (y - 0.18) * 0.12);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
  const box = (w, h, x, y, z, k, rx = 0, ry = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k * 1.04), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(16, 3, 0, 14, 0, 3.2);           // شريط فوق
  box(10, 2, -6, 12, 5, 2.2);
  box(10, 2, 6, 12, -5, 2.2);
  box(14, 2.2, 0, 5, 16, 1.6);         // جانب
  box(14, 2.2, 0, 5, -16, 1.3);
  box(6, 3, -16, 4, 0, 1.4);           // قدام
  box(6, 3, 16, 4, 0, 1.0);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture;
  pm.dispose(); g.dispose();
  return tex;
}

// تحميل صور التلبيس (القدام، الورا، الجنط)
export function loadCarTextures(base) {
  const tl = new T.TextureLoader();
  const one = (f, srgb = true) => new Promise(res => tl.load(base + f, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null)));
  return Promise.all([one('front.webp'), one('rear.webp'), one('rim.webp')]).then(([front, rear, rim]) => ({ front, rear, rim }));
}
