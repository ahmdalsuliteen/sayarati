import fs from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { pieceSD, outer, BBOX, PIVOT } from './shape.mjs';

const only = process.argv[2];
const RES = { body: 0.009, hood: 0.006, trunk: 0.006 };
const ERR = { body: 0.0002 };

function nets(f, bb, h) {
  const [x0, x1, y0, y1, z0, z1] = bb;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const V = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const cellV = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const vals = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { vals[c] = V[id(i + C[c][0], j + C[c][1], k + C[c][2])]; if (vals[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EDG) {
      const va = vals[a], vb = vals[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
    }
    let px = x0 + (i + sx / n) * h, py = y0 + (j + sy / n) * h, pz = z0 + (k + sz / n) * h;
    // project to surface, stay near the cell
    const cx = px, cy = py, cz = pz;
    for (let it = 0; it < 4; it++) {
      const d = f(px, py, pz), e = h * 0.05;
      const gx = (f(px + e, py, pz) - f(px - e, py, pz)) / (2 * e), gy = (f(px, py + e, pz) - f(px, py - e, pz)) / (2 * e), gz = (f(px, py, pz + e) - f(px, py, pz - e)) / (2 * e);
      const g2 = gx * gx + gy * gy + gz * gz; if (g2 < 1e-6) break;
      px -= d * gx / g2; py -= d * gy / g2; pz -= d * gz / g2;
    }
    if (Math.hypot(px - cx, py - cy, pz - cz) > h * 0.9) { px = cx; py = cy; pz = cz; }
    cellV[id(i, j, k)] = pos.length / 3;
    pos.push(px, py, pz);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = V[id(i, j, k)] < 0;
    if (i < nx - 1 && v0 !== (V[id(i + 1, j, k)] < 0)) quad(cellV[id(i, j - 1, k - 1)], cellV[id(i, j, k - 1)], cellV[id(i, j, k)], cellV[id(i, j - 1, k)], !v0);
    if (j < ny - 1 && v0 !== (V[id(i, j + 1, k)] < 0)) quad(cellV[id(i - 1, j, k - 1)], cellV[id(i - 1, j, k)], cellV[id(i, j, k)], cellV[id(i, j, k - 1)], !v0);
    if (k < nz - 1 && v0 !== (V[id(i, j, k + 1)] < 0)) quad(cellV[id(i - 1, j - 1, k)], cellV[id(i, j - 1, k)], cellV[id(i, j, k)], cellV[id(i - 1, j, k)], !v0);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

function grad(f, x, y, z, e = 0.002) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l];
}

function finish(pos, idx, f) {
  // fix winding against sdf gradient
  const nt = idx.length / 3;
  const fn = new Float32Array(nt * 3);
  for (let t = 0; t < nt; t++) {
    const a = idx[3 * t] * 3, b = idx[3 * t + 1] * 3, c = idx[3 * t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (pos[a] + pos[b] + pos[c]) / 3, my = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, mz = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
    const g = grad(f, mx, my, mz);
    if (nx * g[0] + ny * g[1] + nz * g[2] < 0) { const tmp = idx[3 * t + 1]; idx[3 * t + 1] = idx[3 * t + 2]; idx[3 * t + 2] = tmp; nx = -nx; ny = -ny; nz = -nz; }
    fn[3 * t] = nx; fn[3 * t + 1] = ny; fn[3 * t + 2] = nz; // area weighted
  }
  // vertex -> faces
  const nv = pos.length / 3;
  const cnt = new Uint32Array(nv + 1);
  for (let i = 0; i < idx.length; i++) cnt[idx[i] + 1]++;
  for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const fill = cnt.slice(0, nv), vf = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) vf[fill[idx[i]]++] = (i / 3) | 0;
  const outP = [], outN = [], outM = [], outI = new Uint32Array(idx.length);
  const map = new Map();
  const COS = Math.cos(48 * Math.PI / 180);
  for (let t = 0; t < nt; t++) {
    let ax = fn[3 * t], ay = fn[3 * t + 1], az = fn[3 * t + 2]; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    for (let c = 0; c < 3; c++) {
      const v = idx[3 * t + c];
      let sx = 0, sy = 0, sz = 0;
      for (let q = cnt[v]; q < cnt[v + 1]; q++) {
        const u = vf[q]; const bx = fn[3 * u], by = fn[3 * u + 1], bz = fn[3 * u + 2]; const bl = Math.hypot(bx, by, bz) || 1;
        if ((bx * ax + by * ay + bz * az) / bl > COS) { sx += bx; sy += by; sz += bz; }
      }
      const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
      const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2];
      const gp = grad(f, x, y, z, 0.0015);
      if (gp[0] * ax + gp[1] * ay + gp[2] * az > 0.85 && gp[0] * sx + gp[1] * sy + gp[2] * sz > 0.9) { sx = gp[0]; sy = gp[1]; sz = gp[2]; }
      const go = grad(outer, x, y, z);
      const ext = Math.abs(outer(x, y, z)) < 0.007 && (ax * go[0] + ay * go[1] + az * go[2]) > 0.15 ? 0 : 1;
      const key = v + ':' + Math.round(sx * 20) + ',' + Math.round(sy * 20) + ',' + Math.round(sz * 20) + ':' + ext;
      let o = map.get(key);
      if (o === undefined) { o = outP.length / 3; map.set(key, o); outP.push(x, y, z); outN.push(sx, sy, sz); outM.push(ext); }
      outI[3 * t + c] = o;
    }
  }
  return { pos: new Float32Array(outP), nor: new Float32Array(outN), mat: new Uint8Array(outM), idx: outI };
}

await MeshoptSimplifier.ready;
const names = only ? [only] : Object.keys(BBOX);
const meta = { pieces: [] }; const bufs = []; let off = 0;
const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; bufs.push(b, Buffer.alloc(pad)); const o = off; off += b.length + pad; return o; };
for (const name of names) {
  const f = (x, y, z) => pieceSD(name, x, y, z);
  const h = RES[name] || 0.011;
  console.time(name);
  let { pos, idx } = nets(f, BBOX[name], h);
  const n0 = idx.length / 3;
  const [sidx] = MeshoptSimplifier.simplify(idx, pos, 3, 0, ERR[name] || 0.00025, ['LockBorder']);
  const m = finish(pos, new Uint32Array(sidx), f);
  console.timeEnd(name);
  console.log(name, 'tris', n0, '->', m.idx.length / 3, 'verts', m.pos.length / 3);
  // quantize
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], m.pos[i]); mx[i % 3] = Math.max(mx[i % 3], m.pos[i]); }
  const q = new Uint16Array(m.pos.length);
  for (let i = 0; i < m.pos.length; i++) { const a = i % 3; q[i] = Math.round((m.pos[i] - mn[a]) / ((mx[a] - mn[a]) || 1) * 65535); }
  const nm = new Int8Array(m.pos.length / 3 * 4);
  for (let v = 0; v < m.pos.length / 3; v++) { for (let a = 0; a < 3; a++) nm[4 * v + a] = Math.round(m.nor[3 * v + a] * 127); nm[4 * v + 3] = m.mat[v] ? 127 : 0; }
  const big = m.pos.length / 3 > 65535;
  const ii = big ? m.idx : Uint16Array.from(m.idx);
  meta.pieces.push({ name, nv: m.pos.length / 3, ni: m.idx.length, min: mn, max: mx, pivot: PIVOT[name] || null, big, op: push(q), on: push(nm), oi: push(ii) });
}
fs.writeFileSync(only ? `/tmp/car-${only}.bin` : 'out/elantra.bin', Buffer.concat(bufs));
fs.writeFileSync(only ? `/tmp/car-${only}.json` : 'out/elantra.json', JSON.stringify(meta));
console.log('bytes', off);
