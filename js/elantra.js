// =====================================================================
// رسمة النترا 2020 (مرسومة يدوياً كـ SVG، الصور الحقيقية مرجع للمقاسات فقط)
// كل جزء طبقة لحاله: الهيكل، الكبوت، الشنطة، الكفرات، والقطع اللي داخل.
// الهيكل مرسوم بإحداثيات الصورة المرجعية ثم ندوّره 1.46 درجة عشان يستوي على الأرض.
// =====================================================================
import { COMPONENTS } from './studiodata.js?v=16';

export const WHEEL_F = [237, 532], WHEEL_R = [944, 532];
export const HOOD_PIVOT = [335, 345], TRUNK_PIVOT = [1060, 323];
const LEVEL = 'rotate(-1.458 237 532)';

// ---------------- أدوات الرسم ----------------
const f1 = n => Math.round(n * 10) / 10;
function curve(pts, move = true) {
  // Catmull-Rom → Bezier
  let d = move ? `M${f1(pts[0][0])} ${f1(pts[0][1])}` : `L${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}
function arcPts(cx, cy, r, a0, a1, step = 5) {
  const out = [], n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
const L = pts => pts.map(p => `L${f1(p[0])} ${f1(p[1])}`).join('');
// نقاط على منحنى السقف عند x معيّن (تقريب خطي)
function topAt(x) {
  for (let i = 0; i < TOP.length - 1; i++) { const a = TOP[i], b = TOP[i + 1]; if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); }
  return TOP[TOP.length - 1][1];
}

// ---------------- الخطوط المرجعية (من صورة جانبية للنترا) ----------------
const TOP = [[82, 451], [86, 425], [104, 401], [129, 386], [160, 373], [197, 362], [247, 354], [297, 348], [335, 345], [372, 320], [435, 289], [497, 262], [545, 246], [580, 241], [700, 240], [790, 243], [847, 248], [900, 263], [953, 283], [1007, 307], [1060, 323], [1113, 337], [1140, 347], [1152, 360], [1157, 379], [1158, 430], [1157, 486], [1150, 520], [1143, 536]];
const BELT = [[343, 339], [400, 352], [620, 356], [713, 350], [847, 337], [913, 327], [950, 310]];
const DLO = [[380, 330], [450, 292], [540, 258], [600, 255], [700, 261], [850, 263], [900, 279], [947, 303]];
const RWC = [944, 550]; // مركز الكفر الخلفي قبل التسوية

function bodyPath() {
  const fa = arcPts(237, 532, 93, 8.66, -188.7);         // قوس الكفر الأمامي (من اليمين لليسار فوق)
  const ra = arcPts(RWC[0], RWC[1], 93, -6.17, -178.8);  // قوس الكفر الخلفي
  return curve(TOP) + L([[1120, 541], [1036.5, 540]]) + L(ra) + `C700 549 500 547 329 546` + L(fa) + L([[121, 545], [100, 541], [82, 532]]) + 'Z';
}
function hoodPath() {
  const seg = TOP.filter(p => p[0] >= 129 && p[0] <= 335);
  const under = seg.map(([x, y]) => [x, y + 7]).reverse();
  return curve(seg) + `L${under[0][0]} ${under[0][1]}` + curve(under, false).slice(curve(under, false).indexOf('C')) + 'Z';
}
function trunkPath() {
  const seg = [[1060, 323], [1113, 337], [1140, 347], [1152, 360], [1157, 379], [1158, 404]];
  return curve(seg) + L([[1150, 405], [1148, 384], [1140, 360], [1112, 347], [1062, 332]]) + 'Z';
}
function dloPath() { return `M343 339L380 330` + curve(DLO, false).slice(curve(DLO, false).indexOf('C')) + `L950 310` + curve(BELT.slice().reverse(), false).slice(curve(BELT.slice().reverse(), false).indexOf('C')) + 'Z'; }

// ---------------- الألوان ----------------
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const mix = (a, b, t) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
export const CAR_COLORS = [['#e9ecf0', 'أبيض'], ['#a9b0b9', 'فضي'], ['#4b5260', 'رمادي'], ['#14161b', 'أسود'], ['#1b2b4d', 'كحلي'], ['#2456c9', 'أزرق'], ['#9e1620', 'أحمر']];
export function paintVars(hex) {
  const c = hex2rgb(hex), lum = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
  const W = [255, 255, 255], K = [4, 6, 10];
  return `--pa:${hex};--pb:${mix(c, W, lum > .7 ? .5 : .32)};--pc:${mix(c, K, lum > .7 ? .32 : .5)};--pd:${mix(c, K, .72)};--pe:${mix(c, W, .75)}`;
}
export function applyPaint(hex = carColor()) {
  // التدرجات في svg مستقل، فالمتغيرات لازم تكون على الصفحة كلها
  paintVars(hex).split(';').forEach(kv => { const [k, v] = kv.split(':'); document.documentElement.style.setProperty(k, v); });
}
export function carColor() { return localStorage.getItem('carColor') && CAR_COLORS.some(c => c[0] === localStorage.getItem('carColor')) ? localStorage.getItem('carColor') : CAR_COLORS[0][0]; }

// ---------------- التدرجات المشتركة (مرة وحدة بالصفحة) ----------------
export function ensureDefs() {
  if (document.getElementById('elDefs')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.id = 'elDefs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true');
  s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  s.innerHTML = `<defs>
    <linearGradient id="elPaint" gradientUnits="userSpaceOnUse" x1="0" y1="238" x2="0" y2="552">
      <stop offset="0" style="stop-color:var(--pe)"/><stop offset=".3" style="stop-color:var(--pb)"/><stop offset=".505" style="stop-color:var(--pb)"/>
      <stop offset=".52" style="stop-color:var(--pa)"/><stop offset=".74" style="stop-color:var(--pa)"/><stop offset=".76" style="stop-color:var(--pc)"/><stop offset="1" style="stop-color:var(--pd)"/></linearGradient>
    <linearGradient id="elPaintH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="elGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4d68"/><stop offset=".55" stop-color="#121a29"/><stop offset="1" stop-color="#070b13"/></linearGradient>
    <linearGradient id="elChrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfdff"/><stop offset=".5" stop-color="#8d97a6"/><stop offset="1" stop-color="#e3e8ee"/></linearGradient>
    <linearGradient id="elTail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a0508"/><stop offset=".55" stop-color="#d0141c"/><stop offset="1" stop-color="#ff5a4f"/></linearGradient>
    <linearGradient id="elHead" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfe6ff"/><stop offset=".4" stop-color="#5d6f86"/><stop offset="1" stop-color="#1a2230"/></linearGradient>
    <radialGradient id="elTyre"><stop offset=".72" stop-color="#2a2e36"/><stop offset=".86" stop-color="#16181d"/><stop offset="1" stop-color="#0b0c10"/></radialGradient>
    <linearGradient id="elRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset=".45" stop-color="#9aa4b2"/><stop offset=".7" stop-color="#d9dee6"/><stop offset="1" stop-color="#5f6875"/></linearGradient>
    <radialGradient id="elDisc"><stop offset=".25" stop-color="#5a616c"/><stop offset=".3" stop-color="#b9c0ca"/><stop offset=".9" stop-color="#8a929e"/><stop offset="1" stop-color="#4b525c"/></radialGradient>
    <radialGradient id="elShadow"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".6" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="elGlow"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#bfe3ff" stop-opacity=".45"/><stop offset="1" stop-color="#7cc4ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="elRed"><stop offset="0" stop-color="#ff4a3d" stop-opacity=".8"/><stop offset="1" stop-color="#ff1a1a" stop-opacity="0"/></radialGradient>
    <linearGradient id="elBeam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#dff1ff" stop-opacity=".7"/><stop offset="1" stop-color="#dff1ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="gM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d5dbe4"/><stop offset=".5" stop-color="#8f99a8"/><stop offset="1" stop-color="#5d6674"/></linearGradient>
    <linearGradient id="gD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5262"/><stop offset="1" stop-color="#1c212b"/></linearGradient>
    <linearGradient id="gBlk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a404c"/><stop offset="1" stop-color="#14171d"/></linearGradient>
    <linearGradient id="gHot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb26b"/><stop offset="1" stop-color="#e2552b"/></linearGradient>
    <linearGradient id="gCool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd8ff"/><stop offset="1" stop-color="#1f8fd6"/></linearGradient>
    <linearGradient id="gOil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36a"/><stop offset="1" stop-color="#c98a12"/></linearGradient>
    <linearGradient id="gFuel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ef0b5"/><stop offset="1" stop-color="#18a36a"/></linearGradient>
    <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6aa8ff"/><stop offset="1" stop-color="#2557c9"/></linearGradient>
    <linearGradient id="gPlastic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f4f8" stop-opacity=".9"/><stop offset="1" stop-color="#b9c3d0" stop-opacity=".75"/></linearGradient>
  </defs>`;
  document.body.appendChild(s);
  applyPaint();
}

// =====================================================================
// رسومات القطع (كل رسمة بمساحة تقريباً من -50 إلى 50)
// الكلاسات a-* حركات تشتغل بس داخل .live
// =====================================================================
const gear = (r, n, cls = 'a-spin', fill = 'url(#gM)') => { const c = 2 * Math.PI * r / n; return `<g class="${cls}"><circle r="${r}" fill="none" stroke="${fill}" stroke-width="7" stroke-dasharray="${f1(c * .5)} ${f1(c * .5)}"/><circle r="${r - 2}" fill="${fill}"/><circle r="${r * .35}" fill="#2a303a"/></g>`; };
const drop = (x, y, s = 1, fill = 'url(#gOil)', cls = 'a-drip') => `<path class="${cls}" transform="translate(${x} ${y}) scale(${s})" d="M0-9C4-3 6 0 6 3a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="${fill}"/>`;
const waves = (x, y, n = 3, color = '#7cc4ff', dir = 1) => Array.from({ length: n }, (_, i) => `<path class="a-wave" style="animation-delay:${i * .25}s" d="M${x + dir * (6 + i * 7)} ${y - 8 - i * 3}a${10 + i * 7} ${10 + i * 7} 0 0 ${dir > 0 ? 1 : 0} 0 ${16 + i * 6}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`).join('');
const snowflake = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#bfe9ff" stroke-width="2" stroke-linecap="round" fill="none"><path d="M0-8v16M-7-4l14 8M7-4l-14 8"/></g>`;

export const DRAW = {
  radiator: () => `<rect x="-26" y="-46" width="52" height="92" rx="5" fill="#1b2230" stroke="#6b7a90" stroke-width="2"/>
    ${Array.from({ length: 13 }, (_, i) => `<path d="M-22 ${-39 + i * 6.3}h44" stroke="#3f4c60" stroke-width="2.2"/>`).join('')}
    <rect x="-30" y="-50" width="60" height="9" rx="3" fill="url(#gD)"/><rect x="-30" y="41" width="60" height="9" rx="3" fill="url(#gD)"/>
    <circle cx="16" cy="-50" r="6" fill="url(#gM)"/>
    <path class="a-flow" d="M30-38C46-38 46-20 52-20M30 38C46 38 46 20 52 20" fill="none" stroke="url(#gCool)" stroke-width="6" stroke-linecap="round" stroke-dasharray="6 6"/>
    <g transform="translate(0 0)" opacity=".9"><g class="a-spin">${Array.from({ length: 5 }, (_, i) => `<path transform="rotate(${i * 72})" d="M0 0C6-6 16-8 20-4C14 0 6 2 0 0z" fill="#9fb0c6"/>`).join('')}<circle r="5" fill="#2a303a"/></g></g>`,
  condenser: () => `<rect x="-10" y="-44" width="20" height="88" rx="3" fill="#232b38" stroke="#8a9ab0" stroke-width="1.6"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M${-7 + i * 2.8}-40v80" stroke="#4d5b70" stroke-width="1.2"/>`).join('')}
    ${snowflake(0, -2, 1.1)}<circle cx="18" cy="-30" r="5" fill="url(#gM)"/><path d="M18-25v12" stroke="#8a9ab0" stroke-width="2"/>
    <g class="a-blink"><circle cx="-2" cy="46" r="4" fill="#ffb347"/></g>`,
  airbox: () => `<rect x="-40" y="-24" width="70" height="48" rx="10" fill="url(#gBlk)" stroke="#59606d" stroke-width="1.5"/>
    <rect x="-32" y="-14" width="54" height="28" rx="4" fill="#efe1b3"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${-30 + i * 6} -12l3 24" stroke="#c9b277" stroke-width="1.4"/>`).join('')}
    <path d="M30-8h12a6 6 0 0 1 0 16H30z" fill="url(#gM)"/><circle cx="44" cy="0" r="9" fill="#2a303a" stroke="url(#gM)" stroke-width="3"/>
    <rect class="a-flap" x="43" y="-8" width="2.4" height="16" rx="1" fill="#d5dbe4"/>
    <path class="a-flow" d="M-60-6h14M-60 6h14" stroke="#9fe0ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"/>`,
  belt: () => `<path class="a-flow" d="M-22-24L14-18L4 20L-8 22L-26-16Z" fill="none" stroke="#14171d" stroke-width="5" stroke-linejoin="round" stroke-dasharray="3 2"/>
    <g transform="translate(-22 -22)">${gear(11, 8, 'a-spin', 'url(#gM)')}</g><g transform="translate(14 -16)">${gear(10, 8, 'a-spin', 'url(#gM)')}</g>
    <g transform="translate(-2 22)"><g class="a-spin"><circle r="15" fill="url(#gD)" stroke="#8f99a8" stroke-width="3"/><path d="M-10 0h20M0-10v20" stroke="#8f99a8" stroke-width="2"/></g></g>
    <g transform="translate(-14 0)"><circle r="6" fill="url(#gM)"/><circle r="2" fill="#333"/></g>`,
  engine: () => `<path d="M-46-14h92v40l-8 10h-76l-8-10z" fill="url(#gM)" stroke="#4c5463" stroke-width="1.5"/>
    <rect x="-42" y="-34" width="84" height="20" rx="8" fill="url(#gBlk)"/><path d="M-34-28h68M-34-22h68" stroke="#555d6b" stroke-width="2"/>
    ${[-30, -10, 10, 30].map((x, i) => `<rect x="${x - 7}" y="-8" width="14" height="26" rx="2" fill="#2b313c"/><rect class="a-pump" style="animation-delay:${[0, .25, .5, .75][[0, 2, 3, 1][i]]}s" x="${x - 6}" y="-2" width="12" height="9" rx="1.5" fill="url(#gHot)"/>`).join('')}
    <path d="M-40 36h80l-6 10h-68z" fill="#1c212b"/><circle cx="-50" cy="12" r="9" fill="url(#gD)" stroke="#8f99a8" stroke-width="2"/>`,
  ignition: () => `<rect x="-9" y="-46" width="18" height="30" rx="4" fill="url(#gBlk)"/><rect x="-12" y="-50" width="24" height="8" rx="2" fill="#3a404c"/>
    <rect x="-5" y="-16" width="10" height="22" rx="3" fill="#f3f5f8"/><path d="M-7 6h14v8h-14z" fill="url(#gM)"/><path d="M-3 14h6v14h-6z" fill="#9aa4b2"/>
    <path d="M0 28v6" stroke="#cbd5e1" stroke-width="2"/>
    <g class="a-spark" transform="translate(0 38)"><path d="M0-6l2 4 5-1-3 4 4 3-5 0-1 5-2-4-4 3 1-5-5-1 5-2z" fill="#ffd84d"/><circle r="4" fill="#fff" opacity=".9"/></g>`,
  oil: () => `<rect x="-16" y="-6" width="32" height="40" rx="6" fill="url(#gBlue)"/>${[2, 10, 18, 26].map(y => `<path d="M-16 ${y}h32" stroke="#1e3f8f" stroke-width="2"/>`).join('')}
    <rect x="-12" y="-12" width="24" height="7" rx="2" fill="url(#gM)"/>
    <g transform="translate(0 -34)"><circle r="11" fill="#f2c14e"/><circle r="6" fill="#d9a12c"/><path d="M-4 0h8" stroke="#8a5a00" stroke-width="2"/></g>
    ${drop(24, -16, 1.1)}${drop(-26, -8, .8, 'url(#gOil)', 'a-drip d2')}`,
  sensor: () => `<rect x="-6" y="-8" width="12" height="30" rx="4" fill="url(#gM)"/><rect x="-11" y="-20" width="22" height="14" rx="3" fill="url(#gBlk)"/>
    <path d="M0-20v-16h20" fill="none" stroke="#e55b4b" stroke-width="3"/><path d="M4-20v-12h16" fill="none" stroke="#3a7bd5" stroke-width="3"/>
    ${waves(10, 18, 3, '#7cc4ff')}`,
  battery: () => `<rect x="-34" y="-22" width="68" height="46" rx="5" fill="url(#gBlk)"/><rect x="-34" y="-26" width="68" height="10" rx="3" fill="#4a5262"/>
    <rect x="-24" y="-34" width="10" height="9" rx="2" fill="#e5484d"/><rect x="14" y="-34" width="10" height="9" rx="2" fill="#2a2f3a" stroke="#8f99a8"/>
    <path d="M-22-30h6M-19-33v6" stroke="#fff" stroke-width="1.6"/><path d="M16-30h6" stroke="#fff" stroke-width="1.6"/>
    <path class="a-blink" d="M2-6l-10 14h8l-4 12 12-16h-8l4-10z" fill="#ffd84d"/>
    <path d="M-19-34C-19-48 -40-48 -46-38" fill="none" stroke="#e5484d" stroke-width="3"/><path d="M19-34C19-48 40-48 46-38" fill="none" stroke="#2a2f3a" stroke-width="3"/>`,
  reservoir: (c = '#f2c14e') => `<path d="M-22-18h44v36a8 8 0 0 1-8 8h-28a8 8 0 0 1-8-8z" fill="url(#gPlastic)" stroke="#9aa6b8" stroke-width="1.5"/>
    <clipPath id="rv${c.slice(1)}"><path d="M-21-17h42v35a7 7 0 0 1-7 7h-28a7 7 0 0 1-7-7z"/></clipPath>
    <g clip-path="url(#rv${c.slice(1)})"><g class="a-level"><path d="M-40 0q10-5 20 0t20 0t20 0t20 0t20 0v40h-100z" fill="${c}" opacity=".85"/></g></g>
    <rect x="-8" y="-28" width="16" height="11" rx="3" fill="#2a2f3a"/><path d="M-18-6h4M-18 6h4" stroke="#56606f" stroke-width="1.5"/>`,
  gearbox: () => `<path d="M-44-26h50l30 14v34l-30 14h-50z" fill="url(#gM)" stroke="#4c5463" stroke-width="1.5"/>
    <g transform="translate(-20 0)">${gear(15, 12, 'a-spin')}</g><g transform="translate(10 4)">${gear(10, 8, 'a-spin-r')}</g>
    ${drop(30, 26, .9, '#e5484d', 'a-drip')}`,
  starter: () => `<rect x="-30" y="-14" width="44" height="28" rx="12" fill="url(#gBlk)"/><rect x="-22" y="-24" width="28" height="12" rx="5" fill="url(#gM)"/>
    <g transform="translate(24 0)">${gear(9, 8, 'a-spin')}</g><path class="a-blink" d="M-12-4l-6 8h5l-3 6 8-9h-5l3-5z" fill="#ffd84d"/>`,
  compressor: () => `<rect x="-30" y="-18" width="44" height="36" rx="8" fill="url(#gM)"/><path d="M-22-18v36M-12-18v36" stroke="#6b7482" stroke-width="2"/>
    <g transform="translate(22 0)"><g class="a-spin"><circle r="18" fill="url(#gD)" stroke="#9aa4b2" stroke-width="3"/><path d="M-12 0h24M0-12v24" stroke="#9aa4b2" stroke-width="2.5"/></g></g>${snowflake(-14, -32, 1)}`,
  horn: () => `<circle r="22" fill="url(#gD)" stroke="#9aa4b2" stroke-width="2"/><circle r="10" fill="url(#gM)"/><path d="M-20 18l-8 14" stroke="#59606d" stroke-width="4"/>
    ${waves(18, 0, 3, '#ffd84d')}`,
  headlight: () => `<path class="a-beam" d="M-28-12L-120-46V40L-28 10z" fill="url(#elBeam)"/><path d="M-34-18C-10-32 30-30 44-20L40 14C20 22-10 20-34 10z" fill="url(#elHead)" stroke="#cbd5e1" stroke-width="1.5"/>
    <circle class="a-glow" cx="-18" cy="-4" r="11" fill="url(#elGlow)"/><circle cx="-18" cy="-4" r="5" fill="#fff"/><path d="M-30 8C-6 16 22 14 38 8" stroke="#bfe3ff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  wheel: () => `<g class="a-spin slow"><circle r="46" fill="url(#elTyre)"/><circle r="45" fill="none" stroke="#333944" stroke-width="2" stroke-dasharray="3 3"/>
    <circle r="32" fill="url(#elRim)"/>${Array.from({ length: 5 }, (_, i) => `<path transform="rotate(${i * 72})" d="M-3-8L-7-29H-1L0-10ZM3-8L7-29H1L0-10Z" fill="#2b313c"/>`).join('')}
    <circle r="9" fill="url(#gM)"/><circle r="3" fill="#3a404c"/></g>`,
  brake: () => `<g class="a-spin slow"><circle r="40" fill="url(#elDisc)"/>${Array.from({ length: 18 }, (_, i) => `<circle transform="rotate(${i * 20})" cx="0" cy="-28" r="1.8" fill="#4b525c"/>`).join('')}
    <circle r="14" fill="url(#gM)" stroke="#4b525c" stroke-width="2"/>${Array.from({ length: 5 }, (_, i) => `<circle transform="rotate(${i * 72})" cx="0" cy="-8" r="2" fill="#2a303a"/>`).join('')}</g>
    <g class="a-press"><path d="M14-40C32-36 42-22 44-8L30-4C28-16 22-24 10-28z" fill="url(#gHot)" stroke="#8a2d16" stroke-width="1"/><path d="M20-30l12 18" stroke="#fff" stroke-opacity=".4" stroke-width="2"/></g>`,
  suspension: () => `<rect x="-8" y="-46" width="16" height="6" rx="2" fill="url(#gM)"/><rect x="-3" y="-42" width="6" height="40" fill="#cbd5e1"/>
    <g class="a-squash"><path d="M-14-36L14-30L-14-22L14-14L-14-6L14 2L-14 10L14 16" fill="none" stroke="#e5484d" stroke-width="4.5" stroke-linecap="round"/></g>
    <rect x="-7" y="-4" width="14" height="40" rx="3" fill="url(#gBlk)"/><circle cy="42" r="6" fill="url(#gM)"/>
    <path d="M-40 44H-6M6 44H40" stroke="#8f99a8" stroke-width="5" stroke-linecap="round"/><circle cx="-40" cy="44" r="4" fill="#2a303a"/><circle cx="40" cy="44" r="4" fill="#2a303a"/>`,
  cv: () => `<path d="M-46 0H46" stroke="url(#gM)" stroke-width="7"/>
    ${[-30, 30].map(x => `<g transform="translate(${x} 0)"><path d="M-12-10l4 10-4 10M-6-12l4 12-4 12M0-13l4 13-4 13M6-11l4 11-4 11" stroke="#1c212b" stroke-width="5" fill="none"/><path d="M-12-10H8V10H-12Z" fill="#20252e" opacity=".9"/>${[-8, -2, 4].map(xx => `<path d="M${xx}-11v22" stroke="#3a404c" stroke-width="2"/>`).join('')}</g>`).join('')}
    <path class="a-flow" d="M-16 0H16" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="3 5"/>`,
  dash: () => `<rect x="-46" y="-24" width="92" height="48" rx="14" fill="#11151c" stroke="#3a4352" stroke-width="2"/>
    ${[-20, 20].map((x, i) => `<g transform="translate(${x} 0)"><circle r="16" fill="#0b0e13" stroke="#4b5a70" stroke-width="2"/><path d="M-12 8A14 14 0 1 1 12 8" fill="none" stroke="#2f6fdb" stroke-width="2" stroke-dasharray="2 2"/><g class="a-needle" style="animation-delay:${i * .6}s"><path d="M0 0L-10 6" stroke="#ff5a4f" stroke-width="2.5" stroke-linecap="round"/></g><circle r="2.5" fill="#cbd5e1"/></g>`).join('')}
    <circle class="a-blink" cx="0" cy="-12" r="3" fill="#ffb347"/><circle class="a-blink d2" cx="0" cy="12" r="3" fill="#e5484d"/>`,
  hvac: () => `<rect x="-42" y="-26" width="40" height="52" rx="6" fill="url(#gBlk)"/>${Array.from({ length: 6 }, (_, i) => `<path d="M${-38 + i * 6}-20l3 40" stroke="#efe1b3" stroke-width="2.5"/>`).join('')}
    <g transform="translate(20 0)"><circle r="22" fill="#1b2230" stroke="#59606d" stroke-width="2"/><g class="a-spin">${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36})" d="M0-6L6-18" stroke="#9fb0c6" stroke-width="3" stroke-linecap="round"/>`).join('')}</g></g>
    <path class="a-flow" d="M44-14h12M44 0h12M44 14h12" stroke="#9fe0ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/>${snowflake(-22, -38, 1)}`,
  pedals: () => `<path d="M-20-44v6" stroke="#59606d" stroke-width="5"/><g class="a-press"><path d="M-20-40l-6 54" stroke="url(#gM)" stroke-width="5"/><rect x="-40" y="12" width="28" height="12" rx="3" fill="url(#gBlk)" stroke="#59606d"/></g>
    <g class="a-press d2"><path d="M20-40l-2 50" stroke="url(#gM)" stroke-width="4"/><rect x="10" y="8" width="16" height="26" rx="3" fill="url(#gBlk)" stroke="#59606d"/></g>
    <circle cx="20" cy="-40" r="6" fill="#2f6fdb"/>${waves(28, -40, 2, '#7cc4ff')}`,
  seat: () => `<path d="M-30 30h44c6 0 8-4 8-8v-4c0-4-2-6-8-6H-24z" fill="url(#gBlk)"/><path d="M-30 30L-40-26c-1-6 2-10 8-10h6c4 0 6 2 7 6l9 40z" fill="url(#gBlk)" stroke="#3a404c"/>
    <rect x="-38" y="-52" width="20" height="14" rx="6" fill="url(#gBlk)"/>
    <path class="a-belt" d="M-30-32L10 22" stroke="#2f6fdb" stroke-width="5" stroke-linecap="round"/><rect x="6" y="16" width="12" height="10" rx="2" fill="url(#gM)"/>`,
  console: () => `<rect x="-40" y="10" width="60" height="18" rx="5" fill="url(#gBlk)"/><g class="a-lever"><path d="M-30 14L10-16" stroke="url(#gM)" stroke-width="7" stroke-linecap="round"/><rect x="2" y="-24" width="16" height="10" rx="5" transform="rotate(-37 10 -19)" fill="#1c212b"/></g>
    <g transform="translate(32 -18)"><rect x="-9" y="-14" width="18" height="28" rx="8" fill="#1c212b" stroke="#59606d"/><circle cy="-4" r="3" fill="#59606d"/><circle cy="5" r="3" fill="#59606d"/></g>${waves(42, -32, 2, '#7cc4ff')}`,
  wiper: () => `<path d="M-46 30C-40-10-10-40 40-44L46 30z" fill="url(#elGlass)" stroke="#59606d" stroke-width="1.5"/><path d="M-30 10C-20-20 0-30 20-34" stroke="#fff" stroke-opacity=".18" stroke-width="6" fill="none"/>
    <g transform="translate(0 30)"><g class="a-wiper"><rect x="0" y="-2.5" width="52" height="5" rx="2" fill="#14171d"/><rect x="8" y="-5" width="44" height="3" rx="1" fill="#3a404c"/></g></g><circle cx="0" cy="30" r="4" fill="url(#gM)"/>`,
  door: () => `<path d="M-40-40H30L40-10V40H-40z" fill="url(#gD)" stroke="#6b7a90" stroke-width="1.5"/><path d="M-34-34H26L34-12H-34z" fill="url(#elGlass)"/>
    <rect x="10" y="0" width="16" height="5" rx="2.5" fill="url(#elChrome)"/>${[-16, 16].map(y => `<rect x="-46" y="${y - 6}" width="8" height="12" rx="2" fill="url(#gM)"/>`).join('')}
    ${drop(-20, 48, .7, 'url(#gCool)')}${drop(10, 48, .7, 'url(#gCool)', 'a-drip d2')}`,
  under: () => `<path d="M-50-10H50" stroke="#59606d" stroke-width="5"/><path d="M-44-6H44l-6 14H-38z" fill="url(#gD)"/><path d="M-30 8h60" stroke="#3a4352" stroke-width="2"/>
    ${drop(-10, 22, 1, 'url(#gOil)')}${drop(14, 24, .8, 'url(#gCool)', 'a-drip d2')}<ellipse cx="0" cy="40" rx="30" ry="4" fill="#3a2e12" opacity=".5"/>`,
  catalyst: () => `<path class="a-flow" d="M-56 0H56" stroke="url(#gM)" stroke-width="8" stroke-dasharray="10 3"/><rect x="-24" y="-14" width="48" height="28" rx="12" fill="url(#gM)"/>
    <g opacity=".55">${Array.from({ length: 7 }, (_, i) => `<path d="M${-18 + i * 6}-10v20" stroke="#4b525c" stroke-width="1.5"/>`).join('')}</g>
    ${[-38, 38].map(x => `<g transform="translate(${x} -6)"><rect x="-4" y="-16" width="8" height="14" rx="2" fill="#2a2f3a"/><path d="M0-16v-8" stroke="#e5484d" stroke-width="2"/></g>`).join('')}`,
  tank: () => `<path d="M-50-14C-50-24-40-26-30-26H34C46-26 50-20 50-10V12C50 22 42 24 32 24H-34C-46 24-50 18-50 8z" fill="url(#gPlastic)" stroke="#6b7a90" stroke-width="1.5"/>
    <clipPath id="tkc"><path d="M-48-12C-48-22-40-24-30-24H34C44-24 48-18 48-10V12C48 20 42 22 32 22H-34C-44 22-48 16-48 8z"/></clipPath>
    <g clip-path="url(#tkc)"><g class="a-level"><path d="M-80 0q10-4 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0v30h-160z" fill="url(#gFuel)" opacity=".9"/></g></g>
    <rect x="-6" y="-36" width="12" height="16" rx="3" fill="#2a2f3a"/><path class="a-flow" d="M0-36V-46H-50" fill="none" stroke="url(#gFuel)" stroke-width="3" stroke-dasharray="4 4"/>
    <g class="a-float"><circle cx="24" cy="2" r="5" fill="#f2c14e"/><path d="M24 2L8-20" stroke="#cbd5e1" stroke-width="2"/></g>`,
  fuelcap: () => `<circle r="26" fill="url(#gD)" stroke="#8f99a8" stroke-width="2"/><circle r="15" fill="url(#gBlk)"/><path d="M-9 0h18" stroke="#8f99a8" stroke-width="4" stroke-linecap="round"/>
    <path class="a-flow" d="M24 10C40 14 44 30 56 34" fill="none" stroke="#9fe0ff" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/>`,
  exhaust: () => `<path d="M-56-6H-20" stroke="url(#gM)" stroke-width="8"/><rect x="-22" y="-18" width="52" height="30" rx="14" fill="url(#gM)" stroke="#4b525c"/><path d="M30 0H48" stroke="url(#gM)" stroke-width="9"/>
    ${[0, .5, 1].map(d => `<circle class="a-puff" style="animation-delay:${d}s" cx="54" cy="0" r="6" fill="#cbd5e1"/>`).join('')}
    ${[-40, 18].map(x => `<path d="M${x}-22v-10" stroke="#1c212b" stroke-width="5" stroke-linecap="round"/>`).join('')}`,
  parking: () => `<path d="M-30-40C-10-40 0-30 0-10V40H-30z" fill="url(#gD)" stroke="#6b7a90"/>${[-14, 10].map(y => `<circle cx="-2" cy="${y}" r="4" fill="#1c212b" stroke="#8f99a8"/>`).join('')}
    ${waves(2, -14, 3, '#7cc4ff')}${waves(2, 10, 3, '#7cc4ff')}`,
  trunk: () => `<path d="M-50-20H50V30H-50z" fill="#11151c" stroke="#3a4352" stroke-width="2"/><g transform="translate(0 6) scale(1,.45)"><g class="a-spin slow"><circle r="36" fill="url(#elTyre)"/><circle r="22" fill="url(#gD)"/></g></g>
    <path d="M-50-20H50" stroke="#2f6fdb" stroke-width="3" stroke-dasharray="6 3"/>`,
};
export function drawComp(c) { const fn = DRAW[c.d]; return fn ? fn(c.color) : ''; }

// =====================================================================
// الهيكل والتفاصيل
// =====================================================================
function bodyDetails() {
  const crease = TOP.filter(p => p[0] > 180 && p[0] < 1150).length; // eslint fodder
  void crease;
  const lh = (x, y) => `<rect x="${x - 22}" y="${y - 4.5}" width="44" height="9" rx="4.5" fill="url(#elChrome)"/><rect x="${x - 22}" y="${y + 3}" width="44" height="3" rx="1.5" fill="#000" opacity=".25"/>`;
  return `
    <path class="b-line-dark" d="M200 397C400 392 700 392 940 392C1040 392 1120 396 1156 398" />
    <path class="b-line-lite" d="M200 394C400 389 700 389 940 389C1040 389 1120 393 1156 395" />
    <path class="b-line-dark" d="M330 470C500 472 760 480 1000 470" opacity=".5"/>
    <path class="b-cut" d="M352 343C347 380 345 430 349 470C351 500 352 520 352 540"/>
    <path class="b-cut" d="M648 357C646 420 645 480 645 545"/>
    <path class="b-cut" d="M957 307C940 350 918 400 907 436C890 480 868 505 850 521"/>
    <path class="b-cut" d="M335 345C300 349 220 356 129 386" opacity=".55"/>
    <path class="b-cut" d="M1060 323L1062 332C1100 342 1140 355 1148 384L1150 405H1158" opacity=".55"/>
    ${lh(600, 406)}${lh(882, 407)}
    <circle cx="986" cy="393" r="21" fill="none" class="b-cut" opacity=".6"/>
    <path d="M60 0" />
    <path class="b-rocker" d="M330 528C500 531 700 533 860 530L858 546C700 549 500 548 330 546z"/>
    <path class="b-bumper" d="M84 486C92 500 108 520 126 528C130 536 120 545 100 541C88 537 83 520 84 486z"/>
    <path class="b-bumper" d="M1150 470C1152 495 1150 520 1143 536L1110 540C1120 520 1135 500 1150 470z" opacity=".6"/>
    <path d="M85 440C92 446 104 452 118 456L116 470C102 468 90 460 84 452z" fill="#0c0f15" opacity=".85"/>
    <!-- المصابيح -->
    <path class="b-head" d="M84 414C90 400 104 392 128 384C160 375 190 370 206 370L204 381C180 388 150 400 120 418C104 428 92 432 86 432z" fill="url(#elHead)"/>
    <path class="b-drl" d="M96 418C120 404 160 386 200 376" stroke="#eaf6ff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle class="b-headglow" cx="118" cy="408" r="40" fill="url(#elGlow)"/>
    <path class="b-tail" d="M1044 366C1080 368 1120 368 1150 364C1155 372 1157 384 1157 404C1130 403 1090 396 1062 386C1052 382 1046 375 1044 366z" fill="url(#elTail)"/>
    <path d="M1060 378C1090 385 1125 388 1154 388" stroke="#ff9d8f" stroke-width="2" fill="none" opacity=".8"/>
    <circle class="b-tailglow" cx="1130" cy="385" r="36" fill="url(#elRed)"/>
    <!-- المراية -->
    <path d="M398 336C404 326 420 322 432 326C440 330 440 344 432 350C420 354 404 352 398 346z" fill="url(#elPaint)" stroke="var(--pd)" stroke-width="1.2"/>
    <path d="M404 338C410 332 420 330 428 332" stroke="var(--pe)" stroke-width="2" fill="none" opacity=".7"/>
    <path d="M430 350L438 358" stroke="#14171d" stroke-width="5"/>
    <!-- زعنفة الأنتين -->
    <path d="M880 258C890 248 905 246 912 250L916 262L884 262z" fill="#14171d"/>`;
}

function glassLayer(u) {
  return `<g class="b-glass">
    <path d="${dloPath()}" fill="url(#elGlass)"/>
    <clipPath id="${u}D"><path d="${dloPath()}"/></clipPath>
    <g clip-path="url(#${u}D)">
      <rect x="641" y="230" width="15" height="140" fill="#07090d"/><rect x="757" y="230" width="5" height="140" fill="#07090d"/>
      <path d="M330 340L420 250L470 250L380 340z" fill="#fff" opacity=".07"/><path d="M520 340L610 250L690 250L600 340z" fill="#fff" opacity=".06"/>
      <path class="b-glint" d="M0 360L80 240L120 240L40 360z" fill="#fff" opacity=".22"/>
    </g>
    <path d="M343 339C400 352 620 356 713 350C800 342 900 330 950 310" stroke="url(#elChrome)" stroke-width="2.4" fill="none" opacity=".85"/>
  </g>`;
}

// الكفر نفسه (يتحرك ويطلع)
function wheelArt() {
  return `<circle r="78" fill="url(#elTyre)"/><circle r="77" fill="none" stroke="#2b3039" stroke-width="2"/>
    <circle r="72" fill="none" stroke="#1a1d23" stroke-width="5" stroke-dasharray="2 4" opacity=".6"/>
    <circle r="56" fill="#15181e"/>
    <g class="w-rim"><circle r="55" fill="none" stroke="url(#elRim)" stroke-width="4"/>
      ${Array.from({ length: 5 }, (_, i) => `<g transform="rotate(${i * 72})"><path d="M-4-12L-12-52L-5-53L1-13Z" fill="url(#elRim)"/><path d="M4-12L12-52L5-53L-1-13Z" fill="url(#elRim)"/><path d="M-1-14L0-51" stroke="#59606d" stroke-width=".8"/></g>`).join('')}
      <circle r="16" fill="url(#elRim)"/><circle r="9" fill="#2b313c"/><circle r="5" fill="#9aa4b2"/>
      ${Array.from({ length: 5 }, (_, i) => `<circle transform="rotate(${i * 72 + 36})" cx="0" cy="-12" r="1.8" fill="#2a303a"/>`).join('')}</g>
    <path d="M-60-34A70 70 0 0 1 34-60" stroke="#fff" stroke-opacity=".08" stroke-width="8" fill="none"/>`;
}

// اللي ورا الكفر: الهوب والكالبر والمساعد (يبين لما يطلع الكفر)
function hubArt(front) {
  return `<g class="hub">
    <g transform="translate(0 -70) scale(.95)">${DRAW.suspension()}</g>
    <g transform="scale(1.2)">${DRAW.brake()}</g>
    ${front ? `<path d="M30 0H110" stroke="url(#gM)" stroke-width="7"/><g transform="translate(70 0) scale(.6)">${DRAW.cv().replace('M-46 0H46', 'M-20 0H20')}</g>` : `<path d="M-20 -10H-120" stroke="url(#gM)" stroke-width="8"/>`}
  </g>`;
}

// الهيكل الداخلي الشفاف (يبين في وضع الأشعة)
function chassisArt() {
  return `<g class="chassis">
    <path d="M345 360C350 420 352 480 360 540H880C900 520 930 500 980 498C1040 498 1080 520 1100 530L1120 470H1150" />
    <path d="M345 360L250 430" opacity=".5"/>
    <path d="M440 352C460 370 470 380 520 380L530 360" /><circle cx="490" cy="370" r="26" />
    <path d="M560 520L540 400C538 380 545 372 560 372L580 372L612 500" /><path d="M820 520L800 410C798 392 806 384 820 384L840 384L870 500" />
    <path d="M1000 330L1150 330" stroke-dasharray="6 5"/>
  </g>`;
}

// =====================================================================
// السيارة كاملة
// opts.internals: يرسم القطع اللي داخل (للاستوديو)
// =====================================================================
let UID = 0;
export function carSVG({ internals = false, cls = '', vb = '40 200 1160 440' } = {}) {
  const u = 'el' + (++UID);
  const comps = internals ? COMPONENTS.filter(c => !['frontBrake', 'frontSusp', 'cv', 'rearWheel', 'frontWheel'].includes(c.k)) : [];
  return `<svg class="el-car ${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-label="رسمة سيارتك إلنترا 2020" role="img">
    <g class="el-world">
      <ellipse class="el-shadow" cx="600" cy="612" rx="590" ry="26" fill="url(#elShadow)"/>
      <ellipse cx="${WHEEL_F[0]}" cy="612" rx="96" ry="10" fill="#000" opacity=".55"/><ellipse cx="${WHEEL_R[0]}" cy="612" rx="96" ry="10" fill="#000" opacity=".55"/>
      <circle cx="${WHEEL_F[0]}" cy="${WHEEL_F[1]}" r="91" fill="#06080c"/><circle cx="${WHEEL_R[0]}" cy="${WHEEL_R[1]}" r="91" fill="#06080c"/>
      ${internals ? `<g class="el-hubs"><g class="hub-f" transform="translate(${WHEEL_F[0]} ${WHEEL_F[1]})">${hubArt(true)}</g>
        <g class="hub-r" transform="translate(${WHEEL_R[0]} ${WHEEL_R[1]})">${hubArt(false)}</g></g>` : ''}
      ${internals ? `<g class="el-inside">
        ${chassisArt()}
        <path class="pipe exh" d="M335 470C345 520 360 548 420 552H1000C1040 552 1080 545 1110 540" />
        <path class="pipe fuel" d="M760 500C700 498 600 515 520 512C430 510 360 480 300 400" />
        <path class="pipe cool" d="M130 420C170 410 190 396 220 398M130 480C160 490 190 470 215 440" />
        ${comps.map(c => `<g class="el-comp" data-k="${c.k}" transform="translate(${c.x} ${c.y}) scale(${c.s})"><circle class="c-halo" r="62"/>${drawComp(c)}</g>`).join('')}
      </g>` : ''}
      <g class="el-body" transform="${LEVEL}">
        <clipPath id="${u}B"><path d="${bodyPath()}"/></clipPath>
        <path class="b-paint" d="${bodyPath()}" fill="url(#elPaint)"/>
        <g clip-path="url(#${u}B)" class="b-shade">
          <path d="M60 0" />
          <rect class="b-sweep" x="-300" y="200" width="260" height="400" fill="url(#elPaintH)" opacity=".35" transform="skewX(-20)"/>
          <path d="M80 548C300 520 900 520 1160 540V560H80z" fill="#000" opacity=".22"/>
        </g>
        ${glassLayer(u)}
        <g class="b-details">${bodyDetails()}</g>
        <path class="b-outline" d="${bodyPath()}"/>
        <path class="b-outline thin" d="${dloPath()}"/>
        <g class="el-trunk" data-pivot="${TRUNK_PIVOT}"><path d="${trunkPath()}" fill="url(#elPaint)" stroke="var(--pd)" stroke-width="1"/><path d="M1062 326C1100 336 1130 346 1146 358" stroke="var(--pe)" stroke-width="2" fill="none" opacity=".6"/></g>
        <line class="el-rod" x1="150" y1="420" x2="150" y2="392" stroke="url(#gM)" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
        <g class="el-hood" data-pivot="${HOOD_PIVOT}"><path d="${hoodPath()}" fill="url(#elPaint)" stroke="var(--pd)" stroke-width="1"/><path d="M140 384C200 364 270 354 330 348" stroke="var(--pe)" stroke-width="2.5" fill="none" opacity=".7"/></g>
      </g>
      <g class="el-wheel wf" transform="translate(${WHEEL_F[0]} ${WHEEL_F[1]})"><g class="w-spin">${wheelArt()}</g></g>
      <g class="el-wheel wr" transform="translate(${WHEEL_R[0]} ${WHEEL_R[1]})"><g class="w-spin">${wheelArt()}</g></g>
    </g>
  </svg>`;
}
export { topAt };
