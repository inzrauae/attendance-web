/* Worker: follows light paths through the office triangles. Returns light per point (irradiance / pi). */
let T, N, A, E, B, I, L, W, nl, cdf;
const SKY = {};
const st = (a, b, v) => { let t = (v - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
function sky(x, y, z, o) {
  if (y < 0) { o[0] = 0.02; o[1] = 0.045; o[2] = 0.05; return; }
  const a = st(0, 0.2, y), b = st(0.1, 0.7, y), l = Math.hypot(x, z) || 1, s = Math.max(0, (x * -0.6222 + z * -0.7828) / l), g = s * s * s * s * s * Math.exp(-y * 8), k = 0.55 + 0.45 * s;
  o[0] = ((0.4 + (0.075 - 0.4) * a) * (1 - b) + 0.01 * b) * k + 0.55 * g; o[1] = ((0.7 + (0.31 - 0.7) * a) * (1 - b) + 0.066 * b) * k + 0.72 * g; o[2] = ((0.7 + (0.355 - 0.7) * a) * (1 - b) + 0.085 * b) * k + 0.68 * g;
}
const stack = new Int32Array(64); let hitT = 0, hitI = -1;
function hit(ox, oy, oz, dx, dy, dz, tmax, any) {
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, n = 0; hitT = tmax; hitI = -1;
  for (;;) {
    const b = n * 6; let t0 = (B[b] - ox) * ix, t1 = (B[b + 3] - ox) * ix; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; }
    let a = (B[b + 1] - oy) * iy, c = (B[b + 4] - oy) * iy; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c;
    a = (B[b + 2] - oz) * iz; c = (B[b + 5] - oz) * iz; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c;
    if (t1 >= t0 && t1 > 0 && t0 < hitT) {
      const cnt = I[n * 2 + 1];
      if (cnt) {
        for (let i = I[n * 2], e = i + cnt; i < e; i++) {
          const k = i * 9, ax = T[k + 3], ay = T[k + 4], az = T[k + 5], bx = T[k + 6], by = T[k + 7], bz = T[k + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz;
          if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, sx = ox - T[k], sy = oy - T[k + 1], sz = oz - T[k + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
          const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
          const t = (bx * qx + by * qy + bz * qz) * inv; if (t > 1e-4 && t < hitT) { hitT = t; hitI = i; if (any) return true; }
        }
      } else { const l = I[n * 2]; stack[sp++] = l + 1; n = l; continue; }
    }
    if (!sp) break; n = stack[--sp];
  }
  return hitI >= 0;
}
let seed = 1; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
/* one light sample at a point, lights picked by how much they can matter there */
function direct(x, y, z, nx, ny, nz, o) {
  let s = 0; for (let i = 0; i < nl; i++) { const k = i * 18, dx = L[k] - x, dy = L[k + 1] - y, dz = L[k + 2] - z, d2 = dx * dx + dy * dy + dz * dz, cl = -(dx * L[k + 9] + dy * L[k + 10] + dz * L[k + 11]); let w = 0; if (cl > -0.6) { const d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; if (c > -0.5) w = L[k + 15] * Math.max(0.05, cl / d) * Math.max(0.08, c) / Math.max(d2, 0.04); } s += w; cdf[i] = s; }
  if (s <= 0) return; let r = rnd() * s, i = 0; while (i < nl - 1 && cdf[i] < r) i++; const p = (cdf[i] - (i ? cdf[i - 1] : 0)) / s; if (p <= 0) return;
  const k = i * 18, u = rnd() - 0.5, v = rnd() - 0.5, dx = L[k] + L[k + 3] * u + L[k + 6] * v - x, dy = L[k + 1] + L[k + 4] * u + L[k + 7] * v - y, dz = L[k + 2] + L[k + 5] * u + L[k + 8] * v - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d, cl = -(dx * L[k + 9] + dy * L[k + 10] + dz * L[k + 11]) / d;
  if (c <= 0 || cl <= 0 || hit(x, y, z, dx / d, dy / d, dz / d, d - 0.006, true)) return;
  const f = c * cl * L[k + 16] / (Math.max(d2, 1e-4) * p * Math.PI); o[0] += L[k + 12] * f; o[1] += L[k + 13] * f; o[2] += L[k + 14] * f;
}
const q = [0, 0, 0], dr = [0, 0, 0];
function cosdir(nx, ny, nz, u, v) { const r = Math.sqrt(u), a = 6.2831853 * v, x = r * Math.cos(a), y = r * Math.sin(a), z = Math.sqrt(1 - u), s = nz >= 0 ? 1 : -1, m = -1 / (s + nz), b = nx * ny * m; dr[0] = x * (1 + s * nx * nx * m) + y * b + z * nx; dr[1] = x * s * b + y * (s + ny * ny * m) + z * ny; dr[2] = -x * s * nx - y * ny + z * nz; }
function path(x, y, z, u, v, nx, ny, nz, out) {
  let r = 1, g = 1, b = 1; const s = [0, 0, 0]; cosdir(nx, ny, nz, u, v);
  for (let d = 0; d < 5; d++) {
    const dx = dr[0], dy = dr[1], dz = dr[2];
    if (!hit(x, y, z, dx, dy, dz, 1e6, false)) { sky(dx, dy, dz, q); s[0] += r * q[0]; s[1] += g * q[1]; s[2] += b * q[2]; break; }
    const i = hitI * 3, t = hitT; let mx = N[i], my = N[i + 1], mz = N[i + 2]; const f = dx * mx + dy * my + dz * mz;
    if (f < 0) { s[0] += r * E[i]; s[1] += g * E[i + 1]; s[2] += b * E[i + 2]; } else { mx = -mx; my = -my; mz = -mz; }
    x += dx * t + mx * 1e-3; y += dy * t + my * 1e-3; z += dz * t + mz * 1e-3; r *= A[i]; g *= A[i + 1]; b *= A[i + 2]; if (r + g + b < 0.01) break;
    q[0] = q[1] = q[2] = 0; direct(x, y, z, mx, my, mz, q); s[0] += r * q[0]; s[1] += g * q[1]; s[2] += b * q[2]; cosdir(mx, my, mz, rnd(), rnd());
  }
  const m = Math.max(s[0], s[1], s[2]), c = m > 10 ? 10 / m : 1; out[0] += s[0] * c; out[1] += s[1] * c; out[2] += s[2] * c;
}
onmessage = ({ data: m }) => {
  if (m.init) { ({ T, N, A, E, B, I, L } = m.init); nl = L.length / 18; cdf = new Float64Array(nl); return; }
  const { id, pts, nd, ni } = m, n = pts.length / 7, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = i * 7; seed = (Math.imul(id * 65537 + i + 1, 2654435761) ^ 0x9e3779b9) | 1; for (let j = 0; j < 4; j++) rnd(); const a = [0, 0, 0], d = [0, 0, 0], ra = rnd(), rb = rnd(), sides = pts[k + 6] ? 2 : 1;
    for (let s = 0; s < sides; s++) {
      const f = s ? -1 : 1, nx = pts[k + 3] * f, ny = pts[k + 4] * f, nz = pts[k + 5] * f, x = pts[k] - (s ? pts[k + 3] * 0.024 : 0), y = pts[k + 1] - (s ? pts[k + 4] * 0.024 : 0), z = pts[k + 2] - (s ? pts[k + 5] * 0.024 : 0);
      for (let j = 0; j < nd / sides; j++) direct(x, y, z, nx, ny, nz, d); for (let j = 0; j < ni / sides; j++) path(x, y, z, (ra + j * 0.7548776662) % 1, (rb + j * 0.5698402910) % 1, nx, ny, nz, a);
    }
    for (let c = 0; c < 3; c++) out[i * 3 + c] = d[c] / nd + a[c] / ni;
  }
  postMessage({ id, out }, [out.buffer]);
};
