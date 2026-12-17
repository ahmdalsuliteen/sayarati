// Elantra AD (2019-2020) body as a signed distance field. Units: meters.
// Car coords: x = from front bumper (0) to rear (L), y = lateral (+ = right side), z = up.
export const L = 4.62;
export const WHEEL = { fx: 0.93, rx: 3.63, cz: 0.317, r: 0.317, track: 0.785, archR: 0.372, archZ: 0.335 };

export const TOP = [
  [0.00,0.47],[0.012,0.55],[0.04,0.625],[0.09,0.69],[0.17,0.735],[0.35,0.78],[0.65,0.835],[0.95,0.88],[1.18,0.915],[1.30,0.94],
  [1.42,1.005],[1.58,1.11],[1.76,1.23],[1.94,1.335],[2.10,1.398],[2.30,1.432],[2.55,1.445],[2.80,1.44],[3.04,1.414],[3.24,1.37],
  [3.44,1.29],[3.63,1.185],[3.80,1.10],[3.91,1.062],[4.06,1.056],[4.28,1.050],[4.44,1.044],[4.53,1.034],[4.578,1.012],[4.606,0.97],
  [4.618,0.88],[4.62,0.72],[4.605,0.56],[4.57,0.45],[4.51,0.365],[4.44,0.30]
];
export const BOT = [[4.40,0.245],[4.20,0.205],[3.90,0.19],[3.30,0.172],[1.50,0.168],[0.55,0.18],[0.30,0.20],[0.16,0.24],[0.07,0.30],[0.025,0.38]];
const PLAN = [[0,0.52],[0.03,0.67],[0.08,0.765],[0.16,0.83],[0.30,0.872],[0.50,0.893],[0.80,0.90],[3.90,0.90],[4.20,0.89],[4.40,0.868],[4.52,0.83],[4.585,0.77],[4.62,0.67]];

function catmull(pts, n = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const TOPS = catmull(TOP, 10), BOTS = catmull(BOT, 10);
const POLY = [...TOPS, ...BOTS];
const PLANS = catmull(PLAN, 10);

function interp(pts, x) { // pts sorted by x
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1e-9); }
  return pts[pts.length - 1][1];
}
// top z of the silhouette at x (only over monotonic part of TOPS up to the rear face)
const TOPX = TOPS.filter(p => p[0] <= 4.618);
const tab = (f) => { const a = new Float32Array(5001); for (let i = 0; i <= 5000; i++) a[i] = f(-0.1 + i * 0.001); return x => { let u = (x + 0.1) / 0.001; if (u < 0) u = 0; if (u > 4999.999) u = 4999.999; const i = u | 0, t = u - i; return a[i] * (1 - t) + a[i + 1] * t; }; };
export const topZ = tab(x => interp(TOPX, x));
export const planHalf = tab(x => interp(PLANS, x));
export const belt = x => x < 1.45 ? 0.975 : x > 3.85 ? 1.045 : 0.975 + (x - 1.45) / 2.4 * 0.07;

function polySD(px, pz) {
  let d = 1e9, s = 1;
  const n = POLY.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, az] = POLY[j], [bx, bz] = POLY[i];
    const ex = bx - ax, ez = bz - az, wx = px - ax, wz = pz - az;
    const t = Math.max(0, Math.min(1, (wx * ex + wz * ez) / (ex * ex + ez * ez)));
    const dx = wx - ex * t, dz = wz - ez * t;
    d = Math.min(d, dx * dx + dz * dz);
    const c1 = pz >= az, c2 = pz < bz, c3 = ex * wz > ez * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
// precompute side SDF grid
const SG = 0.004, SX0 = -0.2, SZ0 = -0.1, SNX = Math.ceil((L + 0.4) / SG) + 1, SNZ = Math.ceil(1.8 / SG) + 1;
const SIDE = new Float32Array(SNX * SNZ);
for (let k = 0; k < SNZ; k++) for (let i = 0; i < SNX; i++) SIDE[k * SNX + i] = polySD(SX0 + i * SG, SZ0 + k * SG);
function sideSD(x, z) {
  let fx = (x - SX0) / SG, fz = (z - SZ0) / SG;
  if (fx < 0 || fz < 0 || fx >= SNX - 1 || fz >= SNZ - 1) return 0.5;
  const i = fx | 0, k = fz | 0, u = fx - i, v = fz - k, o = k * SNX + i;
  return (SIDE[o] * (1 - u) + SIDE[o + 1] * u) * (1 - v) + (SIDE[o + SNX] * (1 - u) + SIDE[o + SNX + 1] * u) * v;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function section(x, z) {
  const b = belt(x);
  let s = 0.955 + 0.045 * sstep(0.15, 0.32, z);
  s += 0.006 * Math.exp(-(((z - 0.865) / 0.022) ** 2));       // shoulder character line
  s -= 0.012 * ((z - 0.62) / 0.32) ** 2 * (z < 0.62 ? 1 : 0.4); // slight barrel
  const g = sstep(b - 0.012, b + 0.03, z);                     // step in to the glass
  const t = Math.max(0, (z - b) / (1.45 - b));
  const gh = 0.95 - 0.255 * Math.pow(t, 1.15);
  return s * (1 - g) + gh * g;
}
export const halfW = (x, z) => planHalf(x) * section(x, z);
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const smin = (a, b, k) => -smax(-a, -b, k);
function crown(x) { return x < 1.35 ? 0.03 : x < 3.9 ? 0.045 : 0.03; }

// mirror: ellipsoid-ish housing + stalk
function mirror(x, y, z) {
  const ay = Math.abs(y);
  const cx = 1.60, cy = 0.985, cz = 1.075;
  const qx = (x - cx) / 0.085, qy = (ay - cy) / 0.115, qz = (z - cz) / 0.062;
  const e = (Math.sqrt(qx * qx + qy * qy + qz * qz) - 1) * 0.07;
  const sx = Math.abs(x - 1.57) - 0.05, sy = Math.abs(ay - 0.90) - 0.06, sz = Math.abs(z - 1.02) - 0.022;
  const st = Math.min(Math.max(sx, sy, sz), 0) + Math.hypot(Math.max(sx, 0), Math.max(sy, 0), Math.max(sz, 0));
  return smin(e, st, 0.03);
}

export function outer(x, y, z) {
  const hw = halfW(x, z);
  const r = y / hw;
  const dS = sideSD(x, z) + crown(x) * r * r;
  const dP = Math.abs(y) - hw;
  let d = smax(dS, dP, 0.05);
  // wheel arches
  for (const wx of [WHEEL.fx, WHEEL.rx]) {
    const cyl = Math.hypot(x - wx, z - WHEEL.archZ) - WHEEL.archR;
    const cut = Math.max(cyl, 0.47 - Math.abs(y));
    d = smax(d, -cut, 0.012);
  }
  d = Math.min(d, mirror(x, y, z));
  return d;
}

const box = (x, y, z, x0, x1, y0, y1, z0, z1) => Math.max(x0 - x, x - x1, y0 - y, y - y1, z0 - z, z - z1);
export const GAP = 0.0035;
// الباب ياخذ الجنب بس، مو حواف الزجاج الأمامي والخلفي
function sideOnly(x, y, z) { const b = belt(x); return z > b ? (halfW(x, z) - 0.04) - y : 0.30 - y; }
export const REG = {
  hood: (x, y, z) => Math.max(0.17 - x, x - (1.30 - 0.03 * (y / 0.7) ** 2), Math.abs(y) - 0.705, (topZ(x) - 0.11) - z),
  trunk: (x, y, z) => Math.max((3.97 + 0.02 * (y / 0.7) ** 2) - x, x - 4.575, Math.abs(y) - 0.68, (topZ(x) - 0.08) - z),
  doorFR: (x, y, z) => Math.max(1.40 - x, x - 2.52, sideOnly(x, y, z), 0.30 - z, z - Math.min(topZ(x) - 0.035, 1.395)),
  doorRR: (x, y, z) => Math.max(2.525 - x, x - 3.43 - Math.max(0, 0.72 - z) * 0.35, sideOnly(x, y, z), 0.30 - z, z - Math.min(topZ(x) - 0.035, 1.395)),
};
REG.doorFL = (x, y, z) => REG.doorFR(x, -y, z);
REG.doorRL = (x, y, z) => REG.doorRR(x, -y, z);
export const CAV = {
  bay: (x, y, z) => box(x, y, z, 0.24, 1.24, -0.66, 0.66, 0.36, 2),
  boot: (x, y, z) => box(x, y, z, 4.00, 4.52, -0.66, 0.66, 0.48, 2),
  cabin: (x, y, z) => Math.max(outer(x, y, z) + 0.05, 1.46 - x, x - 3.46, 0.33 - z),
};
export const THICK = { hood: 0.022, trunk: 0.022, doorFR: 0.035, doorRR: 0.035, doorFL: 0.035, doorRL: 0.035 };

export function pieceSD(name, x, y, z) {
  const d = outer(x, y, z);
  if (name === 'body') {
    let cut = Math.min(CAV.bay(x, y, z), CAV.boot(x, y, z));
    for (const k in REG) cut = Math.min(cut, REG[k](x, y, z) + GAP);
    if (x > 1.3 && x < 3.6) cut = Math.min(cut, CAV.cabin(x, y, z));
    return smax(d, -cut, 0.008);
  }
  const shell = Math.max(d, -d - THICK[name]);
  return smax(shell, REG[name](x, y, z) + GAP, 0.008);
}
export const PIVOT = {
  hood: [1.30, 0, topZ(1.30) - 0.01],
  trunk: [3.98, 0, topZ(3.98) - 0.01],
  doorFR: [1.41, 0.86, 0], doorRR: [2.53, 0.86, 0], doorFL: [1.41, -0.86, 0], doorRL: [2.53, -0.86, 0],
};
export const BBOX = {
  body: [-0.03, L + 0.03, -1.12, 1.12, 0.12, 1.49],
  hood: [0.14, 1.33, -0.73, 0.73, 0.55, 1.0],
  trunk: [3.94, 4.65, -0.73, 0.73, 0.82, 1.1],
  doorFR: [1.37, 2.55, 0.27, 1.12, 0.27, 1.42], doorRR: [2.49, 3.70, 0.27, 0.95, 0.27, 1.42],
  doorFL: [1.37, 2.55, -1.12, -0.27, 0.27, 1.42], doorRL: [2.49, 3.70, -0.95, -0.27, 0.27, 1.42],
};
