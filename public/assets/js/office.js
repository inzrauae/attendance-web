/* AttendanceSystem.lk - the head office: building, forecourt and everything inside it.
   ---------------------------------------------------------------------------------------
   plan() describes every wall, desk, chair and plant in metres. The light on them (lamps, dusk sky,
   soft shadows, colour bouncing between surfaces) was worked out once by tools/office-bake/ and is
   stored in assets/img/flight/office-*.webp, so a phone only has to look it up.
   If anything in plan() is moved, run that tool again: the pictures must match the plan exactly. */
import * as THREE from "./vendor/three-0.187.0/three.module.min.js";

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* c = surface colour (linear), e = light it gives off in the bake, show = how bright it is drawn,
   map/s = pattern and repeats per metre, r = roughness, f = mirror strength head-on */
export const MATS = {
  tile: { c: [0.3, 0.335, 0.345], map: "tile", s: 1 / 2.4, r: 0.1, f: 0.05 },
  carpet: { c: [0.042, 0.125, 0.14], map: "carpet", s: 1, r: 1, f: 0 },
  rug: { c: [0.2, 0.34, 0.35], map: "fabric", s: 2.4, r: 1, f: 0 },
  concrete: { c: [0.17, 0.205, 0.215], map: "concrete", s: 1 / 2.2, r: 0.55, f: 0.035 },
  dark: { c: [0.045, 0.062, 0.068], map: "concrete", s: 1 / 3, r: 0.5, f: 0.035 },
  white: { c: [0.7, 0.745, 0.75], r: 0.8, f: 0.02 },
  stone: { c: [0.62, 0.67, 0.68], map: "stone", s: 0.7, r: 0.12, f: 0.05 },
  wood: { c: [0.25, 0.255, 0.245], map: "wood", s: 1, r: 0.42, f: 0.035 },
  teal: { c: [0.02, 0.26, 0.3], map: "fabric", s: 3, r: 0.95, f: 0.01 },
  fabric: { c: [0.36, 0.43, 0.44], map: "fabric", s: 3, r: 0.95, f: 0.01 },
  black: { c: [0.018, 0.022, 0.024], r: 0.28, f: 0.045 },
  metal: { c: [0.2, 0.22, 0.225], r: 0.28, f: 0.42 },
  plastic: { c: [0.55, 0.6, 0.61], r: 0.35, f: 0.04 },
  paint: { c: [0.5, 0.56, 0.57], r: 0.16, f: 0.07 },
  leaf: { c: [0.035, 0.17, 0.125], leaf: 1, r: 0.4, f: 0.03 },
  soil: { c: [0.03, 0.034, 0.034], r: 1, f: 0 },
  paving: { c: [0.26, 0.3, 0.31], map: "paving", s: 1 / 2.4, r: 0.3, f: 0.05 },
  asphalt: { c: [0.07, 0.085, 0.09], map: "asphalt", s: 0.5, r: 0.55, f: 0.04 },
  grass: { c: [0.028, 0.11, 0.085], map: "grass", s: 0.3, r: 1, f: 0 },
  led: { c: [0.8, 0.8, 0.8], e: [29, 31, 31.5], show: [2.1, 2.4, 2.5] },
  down: { c: [0.8, 0.8, 0.8], e: [250, 270, 275], show: [3, 3.4, 3.5] },
  aqua: { c: [0.3, 0.7, 0.75], e: [1.6, 17, 19.5], show: [0.22, 1.9, 2.15] },
  screen: { c: [0.02, 0.02, 0.02], e: [0.12, 0.42, 0.46], map: "screen", show: [1, 1, 1] },
  view: { c: [0, 0, 0], e: [0.3, 0.62, 0.64], map: "view", show: [1, 1, 1] },
  rooms: { c: [0.02, 0.03, 0.03], e: [0.3, 0.4, 0.41], rooms: 1 },
  lampR: { c: [0.02, 0.005, 0.005], show: [0.5, 1.2, 1.25] }
};

/* ------------------------------------------------------------------ building kit */
export class Kit {
  constructor() { this.P = new Map(); this.charts = []; this.m = new THREE.Matrix4(); this.st = []; this.set = "in"; this.tint = [1, 1, 1]; this.den = 12; this.lights = []; }
  part(mat, mode) { const k = `${this.set}|${mat}|${mode}`; let p = this.P.get(k); if (!p) this.P.set(k, p = { key: k, set: this.set, mat, mode, p: [], n: [], u: [], t: [], s: [], l: [], i: [] }); return p; }
  at(x, y, z, ry, fn) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); this.m = this.st.pop(); }
  vert(q, p, n, u, v, s) {
    const e = this.m.elements, t = (a, w) => [e[0] * a[0] + e[4] * a[1] + e[8] * a[2] + e[12] * w, e[1] * a[0] + e[5] * a[1] + e[9] * a[2] + e[13] * w, e[2] * a[0] + e[6] * a[1] + e[10] * a[2] + e[14] * w];
    const N = t(n, 0), S = t(s || p, 1); q.p.push(...t(p, 1)); q.n.push(...N); q.u.push(u, v); q.t.push(...this.tint); q.s.push(S[0] + N[0] * 0.012, S[1] + N[1] * 0.012, S[2] + N[2] * 0.012);
    return q.p.length / 3 - 1;
  }
  /* flat rectangle: corner o, unit directions a and b, size w x h; faces a x b */
  quad(mat, o, a, b, w, h, opt = {}) {
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], at = (x, y) => [o[0] + a[0] * x + b[0] * y, o[1] + a[1] * x + b[1] * y, o[2] + a[2] * x + b[2] * y];
    const M = MATS[mat], glow = M && (M.show || M.rooms), mode = opt.mode || (glow ? "E" : opt.v || w * h < 0.1 || Math.min(w, h) < 0.05 && !opt.l ? "V" : "L"), q = this.part(mat, mode);
    const u0 = o[0] * a[0] + o[1] * a[1] + o[2] * a[2], v0 = o[0] * b[0] + o[1] * b[1] + o[2] * b[2], uv = opt.uv ? (x, y) => [lerp(opt.uv[0], opt.uv[2], x / w), lerp(opt.uv[1], opt.uv[3], y / h)] : (x, y) => [u0 + x, v0 + y];
    const seg = opt.seg || 0.7, nx = mode === "V" ? Math.max(1, Math.ceil(w / seg)) : 1, ny = mode === "V" ? Math.max(1, Math.ceil(h / seg)) : 1, ix = Math.min(0.03, w * 0.2), iy = Math.min(0.03, h * 0.2), id = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = w * i / nx, y = h * j / ny; id.push(this.vert(q, at(x, y), n, ...uv(x, y), at(clamp(x, ix, w - ix), clamp(y, iy, h - iy)))); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, r = k + nx + 1; q.i.push(id[k], id[k + 1], id[r + 1], id[k], id[r + 1], id[r]); }
    const tr = (p, d) => { const v = new THREE.Vector3(...p); return (d ? v.transformDirection(this.m) : v.applyMatrix4(this.m)).toArray(); };
    if (mode === "L") this.charts.push({ part: q, v: id[0], w, h, d: opt.den || this.den, o: tr(o), a: tr(a, 1), b: tr(b, 1), n: tr(n, 1) });
    if (M && M.e && !M.map && !M.rooms) this.lights.push({ o: tr(o), a: tr(a, 1), b: tr(b, 1), n: tr(n, 1), w, h, e: M.e });
  }
  /* box standing on y, centred on x and z; "no" lists faces nobody can see (F B L R T D) */
  box(mat, w, h, d, x, y, z, opt = {}) {
    const no = opt.no || "", X = x - w / 2, Z = z - d / 2, f = (c, ...r) => { if (!no.includes(c)) this.quad(opt[c] || mat, ...r, opt); };
    f("F", [X, y, Z + d], [1, 0, 0], [0, 1, 0], w, h); f("B", [X + w, y, Z], [-1, 0, 0], [0, 1, 0], w, h); f("R", [X + w, y, Z + d], [0, 0, -1], [0, 1, 0], d, h);
    f("L", [X, y, Z], [0, 0, 1], [0, 1, 0], d, h); f("T", [X, y + h, Z + d], [1, 0, 0], [0, 0, -1], w, d); f("D", [X, y, Z], [1, 0, 0], [0, 0, 1], w, d);
  }
  /* any other shape, lit corner by corner */
  mesh(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, us = 1) {
    const M = MATS[mat], q = this.part(mat, M.show ? "E" : "V"), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z), P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv"), a = new THREE.Vector3(), b = new THREE.Vector3(), base = q.p.length / 3;
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); b.fromBufferAttribute(N, i).transformDirection(m); this.vert(q, [a.x, a.y, a.z], [b.x, b.y, b.z], U ? U.getX(i) * us : 0, U ? U.getY(i) * us : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) q.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) q.i.push(base + i);
  }
  /* give every flat face its own patch in one square light picture per place */
  pack(size) {
    const out = {};
    for (const set of new Set(this.charts.map((c) => this.atlas(c.part.set)))) {
      const cs = this.charts.filter((c) => this.atlas(c.part.set) === set); let k = 1.6;
      for (;; k *= 0.97) {
        for (const c of cs) { c.tw = Math.min(size - 2, Math.max(2, Math.ceil(c.w * c.d * k))); c.th = Math.min(size - 2, Math.max(2, Math.ceil(c.h * c.d * k))); }
        const o = cs.map((c, i) => [c, i]).sort((p, q) => q[0].th - p[0].th || q[0].tw - p[0].tw || p[1] - q[1]); let x = 0, y = 0, row = 0, ok = true;
        for (const [c] of o) { if (x + c.tw + 1 > size) { x = 0; y += row; row = 0; } if (y + c.th + 1 > size) { ok = false; break; } c.x = x; c.y = y; x += c.tw + 1; row = Math.max(row, c.th + 1); }
        if (ok) break;
      }
      for (const c of cs) { const u = (i) => (c.x + 0.5 + i * (c.tw - 1)) / size, v = (j) => (c.y + 0.5 + j * (c.th - 1)) / size, l = c.part.l; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j], n) => { l[(c.v + n) * 2] = u(i); l[(c.v + n) * 2 + 1] = v(j); }); }
      out[set] = { size, k, charts: cs };
    }
    return out;
  }
  atlas(set) { return set === "in" ? "in" : "out"; }
  parts() { return [...this.P.values()]; }
}

/* ------------------------------------------------------------------ shapes */
const cache = {};
const rbox = (w, h, d, r, s = 2) => cache[`b${[w, h, d, r, s]}`] ||= (() => {      // rounded box
  const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.getAttribute("position"), N = g.getAttribute("normal"), I = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3(), c = new THREE.Vector3();
  const f = (t, half) => { const k = Math.round((t + 0.5) * n); return k <= s ? -half - r + r * (k / s) : half + r * ((k - s - 1) / s); };
  for (let i = 0; i < P.count; i++) { v.set(f(P.getX(i), I[0]), f(P.getY(i), I[1]), f(P.getZ(i), I[2])); c.set(clamp(v.x, -I[0], I[0]), clamp(v.y, -I[1], I[1]), clamp(v.z, -I[2], I[2])); const e = v.clone().sub(c); if (e.lengthSq() < 1e-12) e.set(N.getX(i), N.getY(i), N.getZ(i)); e.normalize(); P.setXYZ(i, c.x + e.x * r, c.y + e.y * r, c.z + e.z * r); N.setXYZ(i, e.x, e.y, e.z); }
  return g;
})();
const cyl = (a, b, h, n = 14, seg = 1) => cache[`c${[a, b, h, n, seg]}`] ||= new THREE.CylinderGeometry(a, b, h, n, seg).translate(0, h / 2, 0);
const ball = (r, n = 14) => cache[`s${r},${n}`] ||= new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const tube = (r, t, n = 24) => cache[`t${r},${t},${n}`] ||= new THREE.TorusGeometry(r, t, 6, n);

/* leaf: a strip folded along its middle, bending over under its own weight */
function leaf(k, x, y, z, az, el, len, wid, droop, shade = 1, seg = 4) {
  const q = k.part("leaf", "V"), ca = Math.cos(az), sa = Math.sin(az), id = [], T = k.tint; k.tint = [shade * 0.9, shade, shade * 0.95]; let px = x, py = y, pz = z;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, e = el - droop * t, w = wid * Math.sin(Math.PI * (0.1 + 0.9 * t) ** 0.8) * 0.5 + 0.002, up = [-Math.sin(e) * ca, Math.cos(e), -Math.sin(e) * sa], f = 0.28;
    for (const s of [-1, 0, 1]) { const n = [up[0] + s * f * sa, up[1], up[2] - s * f * ca], L = Math.hypot(...n); id.push(k.vert(q, [px - sa * w * s + up[0] * w * f * Math.abs(s), py + up[1] * w * f * Math.abs(s), pz + ca * w * s + up[2] * w * f * Math.abs(s)], n.map((v) => v / L), s * 0.5 + 0.5, t)); }
    const st = len / seg; px += Math.cos(e) * ca * st; py += Math.sin(e) * st; pz += Math.cos(e) * sa * st;
  }
  for (let i = 0; i < seg; i++) for (const s of [0, 1]) { const a = i * 3 + s; q.i.push(id[a], id[a + 3], id[a + 4], id[a], id[a + 4], id[a + 1]); }
  k.tint = T;
}
const snake = (k, x, y, z, h, n, R) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * 0.09; leaf(k, x + Math.cos(a) * r, y, z + Math.sin(a) * r, a, 1.25 + R() * 0.25, h * (0.6 + R() * 0.45), 0.065, 0.05, 0.75 + R() * 0.6, 3); } };
const bush = (k, x, y, z, h, n, R, w = 1) => { for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.4 + R() * 0.5, s = 0.35 + 0.65 * t, yy = y + h * (0.12 + 0.6 * t); leaf(k, x + Math.cos(a) * 0.03, yy, z + Math.sin(a) * 0.03, a, 0.35 + 0.95 * t + (R() - 0.5) * 0.3, h * (0.42 + R() * 0.2) * w, h * 0.17 * w, 1 + R() * 0.6, 0.7 + R() * 0.7); } k.mesh("wood", cyl(0.012, 0.018, h * 0.75, 6), x, y, z); };
const pot = (k, x, y, z, r, h, mat = "plastic") => { k.mesh(mat, cyl(r, r * 0.82, h, 18), x, y, z); k.mesh("soil", cyl(r * 0.92, r * 0.92, 0.01, 14), x, y + h - 0.005, z); };

function chair(k, x, z, ry, mat = "teal", arms = true) {
  k.at(x, 0, z, ry, () => {                            // sits facing +z
    k.mesh(mat, rbox(0.5, 0.09, 0.5, 0.04), 0, 0.47, 0); k.mesh(mat, rbox(0.46, 0.56, 0.06, 0.028), 0, 0.86, -0.25, -0.13); k.mesh("black", rbox(0.06, 0.4, 0.03, 0.012, 1), 0, 0.62, -0.27, -0.1);
    k.mesh("metal", cyl(0.025, 0.03, 0.34, 10), 0, 0.1, 0); for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.mesh("black", rbox(0.3, 0.03, 0.045, 0.012, 1), Math.cos(a) * 0.15, 0.09, Math.sin(a) * 0.15, 0, -a); k.mesh("black", ball(0.03, 8), Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29); }
    if (arms) for (const s of [-1, 1]) { k.mesh("black", rbox(0.05, 0.03, 0.26, 0.012, 1), s * 0.29, 0.68, 0); k.mesh("black", rbox(0.03, 0.2, 0.04, 0.012, 1), s * 0.29, 0.57, -0.02); }
  });
}
const SCR = (i) => { const c = i % 2, r = (i >> 1) % 3; return [c / 2 + 0.004, 1 - (r + 1) / 3 + 0.004, (c + 1) / 2 - 0.004, 1 - r / 3 - 0.004]; };
function monitor(k, x, y, z, ry, i, w = 0.61, h = 0.355) {
  k.at(x, y, z, ry, () => { k.box("black", w + 0.02, h + 0.02, 0.022, 0, 0.12, -0.012, { v: 1 }); k.quad("screen", [-w / 2, 0.13, 0.0005], [1, 0, 0], [0, 1, 0], w, h, { uv: SCR(i) }); k.box("black", 0.05, 0.22, 0.015, 0, 0, -0.035, { v: 1 }); k.mesh("black", rbox(0.22, 0.012, 0.17, 0.005, 1), 0, 0.006, -0.02); });
}

/* a person at work, seen from a distance: smooth solid forms, no features */
function worker(k, x, z, ry, R, o = {}) {
  const limb = (mat, a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), g = new THREE.CapsuleGeometry(1, 1, 4, 12), P = g.getAttribute("position"), N = g.getAttribute("normal"), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0] / L, d[1] / L, d[2] / L)), v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const t = P.getY(i) > 0 ? 1 : 0, r = t ? r1 : r0; v.set(P.getX(i) * r, (P.getY(i) - (t ? 0.5 : -0.5)) * r + (t ? L : 0), P.getZ(i) * r * (o.flat && mat === o.flat ? 0.75 : 1)).applyQuaternion(q); P.setXYZ(i, v.x + a[0], v.y + a[1], v.z + a[2]); v.fromBufferAttribute(N, i).applyQuaternion(q); N.setXYZ(i, v.x, v.y, v.z); } k.mesh(mat, g); };
  const T = k.tint, top = o.top || [1, 1, 1], skin = [0.62 + R() * 0.2, 0.4, 0.32], on = (t, f) => { k.tint = t; f(); k.tint = T; };
  k.at(x, 0, z, ry, () => {
    const lean = 0.05; on(top, () => { limb("fabric", [0, 0.6, -0.06], [0, 0.94, -0.03 + lean], 0.145, 0.165); limb("fabric", [-0.13, 1.02, -0.02 + lean], [0.13, 1.02, -0.02 + lean], 0.075, 0.075); for (const s of [-1, 1]) { limb("fabric", [s * 0.19, 1.01, -0.02 + lean], [s * 0.25, 0.76, 0.08], 0.055, 0.045); limb("fabric", [s * 0.25, 0.76, 0.08], [s * 0.17, 0.77, 0.3], 0.042, 0.034); } });
    on(skin, () => { limb("plastic", [0, 1.06, 0.0 + lean], [0, 1.16, 0.02 + lean], 0.05, 0.045); limb("plastic", [0, 1.25, 0.04 + lean], [0, 1.3, 0.035 + lean], 0.085, 0.092); for (const s of [-1, 1]) limb("plastic", [s * 0.17, 0.77, 0.32], [s * 0.14, 0.765, 0.38], 0.032, 0.025); });
    on([0.9, 0.9, 0.95], () => { limb("black", [0, 1.28, -0.005 + lean], [0, 1.335, 0.02 + lean], 0.097, 0.098); if (o.long) limb("black", [0, 1.27, -0.04 + lean], [0, 1.06, -0.09 + lean], 0.085, 0.06); for (const s of [-1, 1]) { limb("black", [s * 0.09, 0.56, 0], [s * 0.1, 0.55, 0.4], 0.085, 0.07); limb("black", [s * 0.1, 0.54, 0.42], [s * 0.1, 0.1, 0.4], 0.06, 0.045); limb("black", [s * 0.1, 0.045, 0.4], [s * 0.1, 0.04, 0.55], 0.045, 0.04); } });
  });
}

function car(k, x, z, ry, tint) {
  const outline = cache.car ||= (() => {
    const s = new THREE.Shape(), R = 0.36; s.moveTo(-2.02, 0.32); s.lineTo(-1.3 - R, 0.24); s.absarc(-1.3, 0.3, R, Math.PI, 0, true); s.lineTo(1.32 - R, 0.24); s.absarc(1.32, 0.3, R, Math.PI, 0, true); s.lineTo(2.02, 0.3);
    s.bezierCurveTo(2.14, 0.4, 2.12, 0.66, 2.0, 0.74); s.bezierCurveTo(1.7, 0.86, 1.3, 0.92, 0.98, 0.95); s.lineTo(-1.75, 1.0); s.bezierCurveTo(-2.02, 0.98, -2.12, 0.8, -2.08, 0.5); s.lineTo(-2.02, 0.32);
    return crease(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.75));
  })(), cabin = cache.cab ||= (() => { const s = new THREE.Shape(); s.moveTo(-1.78, 0.96); s.bezierCurveTo(-1.6, 1.3, -1.35, 1.42, -1.0, 1.44); s.lineTo(-0.1, 1.42); s.bezierCurveTo(0.3, 1.38, 0.7, 1.12, 1.02, 0.93); s.lineTo(-1.78, 0.96); return crease(new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelThickness: 0.16, bevelSize: 0.03, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -0.55)); })();
  k.at(x, 0, z, ry, () => {
    const T = k.tint; k.tint = tint; k.mesh("paint", outline); k.mesh("paint", rbox(1.15, 0.03, 1.12, 0.014, 1), -0.62, 1.465, 0, 0, 0, 0.02); k.tint = T; k.mesh("black", cabin);
    for (const a of [-1.3, 1.32]) for (const s of [-1, 1]) { k.mesh("black", cyl(0.31, 0.31, 0.2, 22), a, 0.31, s * 0.82 - 0.1, Math.PI / 2); k.mesh("metal", cyl(0.19, 0.19, 0.012, 16), a, 0.31, s * 0.825 + (s > 0 ? 0.0 : -0.012), Math.PI / 2); }
    for (const s of [-1, 1]) { k.box("lampR", 0.02, 0.07, 0.34, -2.135, 0.74, s * 0.55, { no: "R" }); k.box("plastic", 0.04, 0.08, 0.3, 2.07, 0.62, s * 0.56, { v: 1 }); k.mesh("black", rbox(0.16, 0.11, 0.2, 0.04, 1), 0.72, 1.0, s * 0.93); }
  });
}
/* keep real edges sharp and smooth everything else */
function crease(g0, cos = 0.72) {
  const g = g0.index ? g0.toNonIndexed() : g0, P = g.getAttribute("position"), n = P.count, F = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), map = new Map(), key = (i) => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); F.push(b.clone().cross(c)); for (let j = 0; j < 3; j++) { const k = key(i + j); (map.get(k) || map.set(k, []).get(k)).push(i / 3); } }
  const U = F.map((f) => f.clone().normalize()), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const f = U[(i / 3) | 0]; a.set(0, 0, 0); for (const j of map.get(key(i))) if (U[j].dot(f) > cos) a.add(F[j]); a.normalize(); N.set([a.x, a.y, a.z], i * 3); }
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); return g;
}

/* ================================================================== THE PLAN
   x: left (-) to right (+), y: up, z: towards the street (+). The door is at x = 0, z = 8. */
export const TERMINAL = [2.6, 1.5, -2.82];
export const BOX = { in: [[-10.6, 0, -9], [10.6, 3.4, 8.1]], out: [[-60, 0, -6], [60, 60, 90]] };

export function* steps() {
  const k = new Kit(), R = rng(2024), TOP = 3.4, X = 10.6, Z0 = 8.1, Z1 = -9.1;
  const slats = (x0, x1, z, y0, y1, st = 0.1, w = 0.05, d = 0.045) => { for (let x = x0 + st / 2; x < x1; x += st) k.box("wood", w, y1 - y0, d, x, y0, z + d / 2, { v: 1, seg: 0.6, no: "BTD" }); };
  const panels = (xs, ys, z, den) => { for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) k.box("concrete", xs[i + 1] - xs[i] - 0.012, ys[j + 1] - ys[j] - 0.012, 0.04, (xs[i] + xs[i + 1]) / 2, ys[j] + 0.006, z - 0.02, { no: "B", den }); };

  yield;
  /* ---------------- INSIDE ---------------- */
  k.set = "in"; k.den = 12;
  k.quad("tile", [-X, 0, Z0], [1, 0, 0], [0, 0, -1], X * 2, Z0 - Z1, { den: 16 });
  k.quad("white", [-X, TOP, Z1], [1, 0, 0], [0, 0, 1], X * 2, Z0 - Z1, { den: 7 });
  k.quad("white", [-X, 0, Z1], [1, 0, 0], [0, 1, 0], X * 2, TOP);
  k.quad("white", [X, 0, Z0], [0, 0, -1], [0, 1, 0], Z0 - Z1, TOP);
  yield;
  /* window wall on the left: the town at dusk behind it */
  k.quad("view", [-X - 2.2, -0.4, -13], [0, 0, 1], [0, 1, 0], 25, 5.2, { uv: [0, 0, 1, 1] });
  for (let i = 0; i <= 10; i++) k.box("black", 0.12, TOP, 0.06, -X + 0.06, 0, lerp(Z1 + 0.03, Z0 - 0.03, i / 10), { v: 1, seg: 0.6, no: "TD" });
  for (const y of [0, 2.62, TOP - 0.16]) k.box("black", 0.1, y === TOP - 0.16 ? 0.16 : 0.06, Z0 - Z1, -X + 0.05, y, (Z0 + Z1) / 2, { v: 1, seg: 0.9 });
  for (let i = 0; i < 10; i++) { const a = lerp(Z1 + 0.1, Z0 - 0.1, i / 10), h = 0.35 + 0.9 * (i * 7 % 5) / 5; k.box("fabric", 0.008, h, 1.6, -X + 0.16, TOP - 0.18 - h, a + 0.86, { den: 8, no: "FBTD" }); }

  yield;
  /* company wall and reception */
  panels([-6.2, -4, -1.8, 0.4], [0, 1.13, 2.27, TOP], -9, 22); k.box("black", 6.7, TOP, 0.03, -2.9, 0, -9.065, { v: 1, seg: 1, no: "BTD" });
  slats(-X + 0.12, -6.25, -9.08, 0, TOP); slats(0.45, 1.5, -9.08, 0, TOP);
  k.quad("led", [-6.1, TOP - 0.02, -8.36], [1, 0, 0], [0, 0, 1], 6.4, 0.07); k.box("white", 6.6, 0.12, 0.05, -2.9, TOP - 0.12, -8.2, { v: 1 });
  k.box("stone", 3.9, 0.05, 0.42, -3.2, 1.05, -7.3, { den: 26 }); k.box("wood", 3.6, 0.04, 0.8, -3.2, 0.72, -7.75, { den: 18 }); k.box("dark", 3.6, 1.05, 0.06, -3.2, 0, -7.25, { den: 20, no: "TD" });
  for (let x = -4.97; x < -1.42; x += 0.075) k.box("wood", 0.045, 0.9, 0.03, x, 0.1, -7.205, { v: 1, seg: 0.45, no: "BTD" });
  k.quad("aqua", [-4.98, 1.034, -7.12], [1, 0, 0], [0, 0, 1], 3.56, 0.015); k.quad("aqua", [-4.98, 0.05, -7.17], [1, 0, 0], [0, 0, 1], 3.56, 0.02); k.box("black", 3.5, 0.05, 0.05, -3.2, 0.05, -7.2, { v: 1, no: "D" });
  for (const s of [-1.78, 1.78]) k.box("dark", 0.05, 1.05, 0.85, -3.2 + s, 0, -7.65, { den: 20, no: "D" });
  monitor(k, -4.2, 0.76, -7.62, Math.PI, 0, 0.5, 0.29); monitor(k, -2.3, 0.76, -7.62, Math.PI, 1, 0.5, 0.29); chair(k, -4.2, -8.2, 0, "fabric"); worker(k, -4.2, -8.2, 0, R, { top: [0.12, 0.75, 0.8], long: 1 });
  pot(k, -1.62, 1.1, -7.3, 0.07, 0.11); snake(k, -1.62, 1.2, -7.3, 0.2, 14, R); k.box("black", 0.2, 0.012, 0.14, -4.75, 1.1, -7.28, { v: 1 }); k.box("plastic", 0.22, 0.02, 0.3, -2.75, 1.1, -7.3, { v: 1 });
  pot(k, -6.6, 0, -8.2, 0.24, 0.42); bush(k, -6.6, 0.4, -8.2, 1.35, 26, R); pot(k, 0.1, 0, -8.35, 0.22, 0.4); snake(k, 0.1, 0.38, -8.35, 0.95, 24, R);

  yield;
  /* terminal wall */
  panels([0.9, 3.55, 5.2], [0, 0.78, 2.3, TOP], -2.85, 34); k.box("black", 6.2, TOP, 0.22, 4, 0, -3.015, { den: 8, no: "TD" });
  slats(5.24, 7.08, -2.905, 0, TOP, 0.1, 0.055, 0.055); k.box("metal", 0.02, TOP, 0.32, 0.89, 0, -3, { v: 1, seg: 0.5, no: "TD" });
  k.quad("led", [1, TOP - 0.02, -2.28], [1, 0, 0], [0, 0, 1], 6, 0.06); k.box("white", 6.2, 0.12, 0.05, 4, TOP - 0.12, -2.16, { v: 1 }); k.box("aqua", 0.012, TOP, 0.012, 0.876, 0, -2.842, { no: "TD" });
  k.mesh("white", cyl(0.17, 0.17, 0.03, 36), 4.4, 2.75, -2.85, Math.PI / 2); k.mesh("black", tube(0.172, 0.009, 36), 4.4, 2.75, -2.82); k.at(4.4, 2.75, -2.815, 0, () => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.mesh("black", rbox(0.008, 0.024, 0.002, 0.0009, 1), Math.sin(a) * 0.145, Math.cos(a) * 0.145, 0, 0, 0, -a); } for (const [a, l, w] of [[4.398, 0.09, 0.012], [2.513, 0.13, 0.008]]) k.mesh("black", rbox(w, l, 0.003, 0.0012, 1), Math.sin(a) * l / 2, Math.cos(a) * l / 2, 0.004, 0, 0, -a); });
  k.set = "ghost"; k.box("black", 0.318, 0.452, 0.05, TERMINAL[0], TERMINAL[1] - 0.226, TERMINAL[2], { v: 1 }); k.set = "in";    // shades the wall; the real terminal is drawn by flight.js

  yield;
  /* ceiling over the lobby: slats and long lights */
  for (let i = 0; i < 46; i++) { const x = lerp(-4.35, 4.35, i / 45); k.box("wood", 0.05, 0.12, 14.6, x, TOP - 0.14, 0.72, { v: 1, seg: 1.05, no: "FBT" }); }
  for (const [x, z, l] of [[-3.0, 2.0, 7.4], [0.14, 3.0, 7.4], [3.28, 2.4, 7.4]]) { k.box("black", 0.16, 0.05, l + 0.04, x, TOP - 0.185, z, { v: 1, seg: 1.2 }); k.quad("led", [x - 0.05, TOP - 0.186, z - l / 2], [1, 0, 0], [0, 0, 1], 0.1, l); }

  yield;
  /* speed gates */
  for (const x of [-2.45, -1.05, 0.35, 1.75]) {
    k.box("metal", 0.16, 0.94, 1.5, x, 0, 2.5, { den: 14, no: "TD" }); k.box("black", 0.17, 0.035, 1.52, x, 0.94, 2.5, { v: 1, seg: 0.4 }); for (const s of [-1, 1]) k.box("aqua", 0.004, 0.02, 1.3, x + s * 0.083, 0.86, 2.5, { no: s > 0 ? "LFBTD" : "RFBTD" });
    k.box("black", 0.12, 0.006, 0.18, x, 0.976, 3.08, { v: 1 });
  }

  yield;
  /* open office on the left */
  k.box("carpet", 5.6, 0.012, 13.2, -7.55, 0, 0.6, { den: 16, no: "D" });
  let n = 0; const tops = [[0.1, 0.62, 0.68], [0.9, 0.95, 0.95], [0.07, 0.2, 0.24], [0.45, 0.8, 0.82], [0.22, 0.28, 0.3]];
  for (const z0 of [-5.0, 1.0]) {
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      yield;
      const z = z0 + 0.8 + i * 1.6, x = -7.45 + s * 0.42, id = n++;
      k.box("plastic", 0.78, 0.028, 1.56, x, 0.715, z, { den: 16 }); k.at(x + s * 0.02, 0.012, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, () => { });
      monitor(k, x - s * 0.18, 0.743, z - 0.02, s * Math.PI / 2, id); if (id % 3 === 1) monitor(k, x - s * 0.1, 0.743, z - 0.62, s * (Math.PI / 2 + 0.35), id + 3, 0.5, 0.3);
      k.box("black", 0.14, 0.014, 0.42, x + s * 0.14, 0.743, z, { v: 1 }); k.mesh("black", rbox(0.1, 0.025, 0.06, 0.01, 1), x + s * 0.14, 0.755, z + 0.32);
      if (id % 2) { k.mesh("plastic", cyl(0.038, 0.034, 0.09, 12), x + s * 0.05, 0.743, z + 0.55); k.box("plastic", 0.21, 0.01 + 0.02 * R(), 0.3, x + s * 0.16, 0.743, z - 0.48, { v: 1 }); } else { pot(k, x - s * 0.2, 0.743, z + 0.6, 0.055, 0.09); snake(k, x - s * 0.2, 0.82, z + 0.6, 0.18, 10, R); }
      k.box("metal", 0.42, 0.56, 0.5, x + s * 0.12, 0.02, z - 0.5, { den: 12, no: "D" });
      const cx = -7.45 + s * 1.22, seat = [0, 2, 3, 5, 6, 9, 10].includes(id); chair(k, cx + (seat ? 0 : s * 0.12), z + (seat ? 0 : 0.1), -s * Math.PI / 2 + (seat ? 0 : 0.5 * (R() - 0.5)), id % 4 === 2 ? "fabric" : "teal");
      if (seat) worker(k, cx, z, -s * Math.PI / 2, R, { top: tops[id % 5], long: id % 3 === 0 });
    }
    for (const z of [z0 + 0.04, z0 + 1.6, z0 + 3.2, z0 + 4.76]) for (const x of [-8.2, -6.7]) k.box("black", 0.05, 0.715, 0.05, x, 0, z, { v: 1, seg: 0.4, no: "TD" });
    k.box("teal", 0.04, 0.42, 4.76, -7.45, 0.76, z0 + 2.4, { den: 16 });
    k.box("black", 0.12, 0.06, 4.2, -7.45, 2.42, z0 + 2.4, { v: 1, seg: 0.8 }); k.quad("led", [-7.5, 2.419, z0 + 0.35], [1, 0, 0], [0, 0, 1], 0.1, 4.1); for (const z of [z0 + 0.6, z0 + 4.2]) k.mesh("black", cyl(0.004, 0.004, TOP - 2.48, 5), -7.45, 2.48, z);
  }
  yield;
  /* cabinets under the windows */
  for (let i = 0; i < 7; i++) { const z = -5.1 + i * 1.82; k.box("white", 0.42, 0.72, 1.78, -10.22, 0, z, { den: 10, no: "LD" }); k.box("black", 0.01, 0.012, 0.3, -10.004, 0.6, z + 0.45, { v: 1 }); k.box("black", 0.01, 0.012, 0.3, -10.004, 0.6, z - 0.45, { v: 1 }); if (i % 2) { pot(k, -10.2, 0.72, z, 0.1, 0.17); bush(k, -10.2, 0.88, z, 0.5, 14, R); } else for (let j = 0; j < 7; j++) { k.tint = [[0.12, 0.8, 0.85], [1.1, 1.15, 1.15], [0.2, 0.3, 0.32]][(R() * 3) | 0]; k.box("plastic", 0.26, 0.31, 0.055, -10.2, 0.72, z - 0.5 + j * 0.06, { v: 1, no: "D" }); k.tint = [1, 1, 1]; } }
  yield;
  /* planting between lobby and desks */
  for (const z of [-3.9, -1.1, 1.7, 4.5]) { k.box("dark", 0.4, 0.5, 2.1, -4.62, 0, z, { den: 14, no: "D", T: "soil" }); for (let j = 0; j < 4; j++) (j % 2 ? snake(k, -4.62, 0.48, z - 0.78 + j * 0.52, 0.7, 14, R) : bush(k, -4.62, 0.48, z - 0.78 + j * 0.52, 0.75, 16, R, 1.15)); }
  for (const [x, z] of [[-4.62, 6.6], [-4.62, -5.7], [4.9, 6.6]]) k.mesh("concrete", cyl(0.2, 0.2, TOP, 24, 6), x, 0, z, 0, 0, 0, 1.6);

  yield;
  /* lounge on the right */
  k.box("rug", 3.6, 0.014, 4.4, 8.1, 0, 3.9, { den: 14, no: "D" });
  k.at(9.75, 0, 3.9, -Math.PI / 2, () => { k.mesh("teal", rbox(2.5, 0.26, 0.9, 0.05), 0, 0.27, 0); for (const s of [-1, 1]) { k.mesh("teal", rbox(1.06, 0.17, 0.72, 0.06), s * 0.54, 0.46, 0.07); k.mesh("teal", rbox(1.04, 0.46, 0.2, 0.07), s * 0.54, 0.68, -0.26, -0.16); k.mesh("teal", rbox(0.16, 0.46, 0.86, 0.06), s * 1.17, 0.4, 0); k.mesh("fabric", rbox(0.42, 0.4, 0.14, 0.065), s * 0.82, 0.68, -0.06, -0.3, s * 0.2); } k.mesh("black", rbox(2.3, 0.1, 0.7, 0.02, 1), 0, 0.09, 0); });
  for (const z of [2.95, 4.85]) k.at(6.75, 0, z, Math.PI / 2 + (z > 4 ? 0.15 : -0.15), () => { k.mesh("fabric", rbox(0.74, 0.16, 0.7, 0.07), 0, 0.4, 0.02); k.mesh("fabric", rbox(0.74, 0.52, 0.14, 0.065), 0, 0.66, -0.3, -0.2); for (const s of [-1, 1]) { k.mesh("fabric", rbox(0.1, 0.3, 0.66, 0.045), s * 0.38, 0.5, 0); for (const f of [-0.26, 0.28]) k.mesh("wood", cyl(0.02, 0.014, 0.33, 8), s * 0.32, 0, f); } });
  k.mesh("stone", cyl(0.46, 0.46, 0.035, 36), 8.2, 0.37, 3.9); k.mesh("black", cyl(0.035, 0.035, 0.36, 10), 8.2, 0.01, 3.9); k.mesh("black", cyl(0.26, 0.28, 0.02, 24), 8.2, 0.014, 3.9); k.box("plastic", 0.21, 0.02, 0.28, 8.05, 0.406, 3.95, { v: 1 }); pot(k, 8.35, 0.405, 3.75, 0.05, 0.08, "dark"); snake(k, 8.35, 0.48, 3.75, 0.15, 10, R);
  k.mesh("black", cyl(0.15, 0.16, 0.02, 20), 9.9, 0, 5.65); k.mesh("black", cyl(0.012, 0.012, 1.5, 8), 9.9, 0.02, 5.65); k.mesh("led", cyl(0.14, 0.18, 0.24, 20), 9.9, 1.45, 5.65); k.lights.push({ o: [9.75, 1.44, 5.5], a: [1, 0, 0], b: [0, 0, 1], n: [0, -1, 0], w: 0.3, h: 0.3, e: [10, 11, 11.2] });
  pot(k, 9.95, 0, 7.2, 0.26, 0.45, "dark"); bush(k, 9.95, 0.43, 7.2, 1.6, 30, R); pot(k, 7.75, 0, -2.2, 0.25, 0.44); bush(k, 7.75, 0.42, -2.2, 1.45, 28, R);
  k.box("black", 0.05, 1.04, 1.84, X - 0.03, 1.25, 3.9, { den: 10, no: "R" }); k.quad("screen", [X - 0.056, 1.28, 3.0], [0, 0, 1], [0, 1, 0], 1.78, 0.98, { uv: SCR(4) });
  yield;
  /* shelves */
  for (const y of [0, 0.5, 0.95, 1.4, 1.85, 2.3]) k.box("wood", 0.36, 0.035, 3.1, X - 0.19, y, -0.6, { den: 12 }); for (const z of [-2.15, -0.6, 0.95]) k.box("black", 0.36, 2.34, 0.03, X - 0.19, 0, z, { v: 1, seg: 0.5, no: "D" });
  for (const y of [0.035, 0.535, 0.985, 1.435, 1.885]) { let z = -2.05; while (z < 0.85) { const w = 0.03 + R() * 0.04, r = R(); if (r < 0.1 || (z < -0.56 && z + w > -0.66)) { z += 0.14; continue; } k.tint = [[0.08, 0.75, 0.8], [1.15, 1.2, 1.2], [0.16, 0.24, 0.26], [0.5, 0.95, 0.95], [0.03, 0.4, 0.46]][(R() * 5) | 0]; k.box("plastic", 0.2 + R() * 0.05, 0.22 + R() * 0.12, w, X - 0.2, y, z + w / 2, { v: 1, no: "RD" }); k.tint = [1, 1, 1]; z += w + 0.004; } }
  for (const [x, z] of [[6.2, 0.6], [8.4, 0.6], [6.2, 2.9], [8.4, 2.9], [6.2, 5.2], [8.4, 5.2], [0.0, -5.6], [0.0, -7.4]]) k.quad("down", [x - 0.065, TOP - 0.004, z - 0.065], [1, 0, 0], [0, 0, 1], 0.13, 0.13);

  yield;
  /* meeting room behind the terminal wall, glass on two sides */
  for (const z of [-5, -6, -7, -8, -9]) k.box("black", 0.05, TOP, 0.05, 1.6, 0, z, { v: 1, seg: 0.6, no: "TD" }); for (const x of [2.9, 4.2, 5.5, 6.8]) k.box("black", 0.05, TOP, 0.05, x, 0, -5, { v: 1, seg: 0.8, no: "TD" }); k.box("black", 0.05, 0.06, 4, 1.6, 0, -7, { v: 1 }); k.box("black", 0.05, 0.08, 4, 1.6, TOP - 0.08, -7, { v: 1 }); k.box("black", 5.2, 0.08, 0.05, 4.2, TOP - 0.08, -5, { v: 1 });
  k.quad("concrete", [6.8, 0, -5], [0, 0, -1], [0, 1, 0], 4.1, TOP); k.box("rug", 3.8, 0.012, 2.9, 4.1, 0, -7, { no: "D" });
  k.mesh("wood", rbox(2.8, 0.045, 1.15, 0.02, 1), 4.1, 0.74, -7, 0, 0, 0, 1.4); for (const x of [3.2, 5]) k.box("black", 0.08, 0.72, 0.6, x, 0, -7, { v: 1, no: "TD" }); for (const x of [3.1, 4.1, 5.1]) { chair(k, x, -6.1, Math.PI, "fabric"); chair(k, x, -7.9, 0, "fabric"); } monitor(k, 4.1, 0.762, -7, 0.3, 2, 0.34, 0.2);
  k.box("black", 1.7, 0.98, 0.04, 4.1, 1.15, -9.06, { v: 1, no: "B" }); k.quad("screen", [3.28, 1.18, -9.036], [1, 0, 0], [0, 1, 0], 1.64, 0.92, { uv: SCR(5) }); k.box("black", 2.4, 0.05, 0.1, 4.1, 2.35, -7, { v: 1 }); k.quad("led", [2.95, 2.349, -7.04], [1, 0, 0], [0, 0, 1], 2.3, 0.08);

  yield;
  /* ---------------- OUTSIDE ---------------- */
  k.set = "out"; k.den = 7;
  const H = 12, W = 11;
  k.box("dark", 0.3, H, 23.6, W - 0.15, 0, -3.7, { den: 5, no: "D" }); k.box("dark", 0.3, H - TOP, 23.6, 0.15 - W, TOP, -3.7, { den: 5 });
  k.box("dark", 22, H, 0.3, 0, 0, -15.6, { den: 4, no: "FD" }); k.box("dark", 21.4, 0.3, 23.6, 0, H - 0.7, -3.7, { den: 4, no: "D" }); k.box("white", 21.4, 0.36, 23.4, 0, TOP + 0.02, -3.7, { den: 6, no: "LRT" });
  yield;
  /* ground floor: real glass, so the office shows through */
  for (let i = 0; i <= 18; i++) { const x = lerp(-W + 0.3, W - 0.3, i / 18); if (Math.abs(x) < 1.8) continue; k.box("metal", 0.05, TOP, 0.14, x, 0, Z0 + 0.02, { v: 1, seg: 0.6, no: "TD" }); }
  for (const s of [-1, 1]) { k.box("metal", 8.9, 0.06, 0.12, s * 6.35, 2.72, Z0 + 0.02, { v: 1, seg: 0.8 }); k.box("metal", 8.9, 0.1, 0.16, s * 6.35, 0, Z0 + 0.02, { v: 1, seg: 0.8 }); k.box("black", 0.12, 3.1, 0.22, s * 1.93, 0, Z0, { v: 1, seg: 0.5, no: "D" }); }
  k.box("black", 3.98, 0.18, 0.22, 0, 2.98, Z0, { v: 1, seg: 0.6 }); k.quad("led", [-1.8, 2.979, Z0 + 0.03], [1, 0, 0], [0, 0, 1], 3.6, 0.03);
  yield;
  /* upper floors: slabs, recessed glazing with rooms behind it, fins */
  for (const y of [3.4, 7.3, 11.2]) k.box("white", 22.5, y > 11 ? 0.8 : 0.42, 0.95, 0, y, Z0 - 0.02, { den: 11 });
  for (const y of [3.82, 7.72]) {
    yield;
    k.quad("rooms", [-W + 0.3, y, Z0 - 0.35], [1, 0, 0], [0, 1, 0], 21.4, 3.48, { uv: [0, y, 21.4, y + 3.48] });
    for (let i = 0; i <= 20; i++) k.box("metal", 0.05, 3.48, 0.1, lerp(-W + 0.35, W - 0.35, i / 20), y, Z0 - 0.3, { v: 1, seg: 0.9, no: "BTD" }); k.box("metal", 21.4, 0.05, 0.1, 0, y + 0.85, Z0 - 0.3, { v: 1, seg: 1.1 });
    for (let i = 0; i <= 10; i++) { const x = lerp(-4.6, W - 0.45, i / 10); k.box("metal", 0.07, 3.48, 0.5, x, y, Z0 + 0.02, { v: 1, seg: 0.7, no: "TD" }); }
  }
  for (let x = -W + 0.1; x < -5; x += 0.17) k.box("wood", 0.07, 7.4, 0.09, x, 3.82, Z0 + 0.36, { v: 1, seg: 0.8, no: "BTD" });
  yield;
  /* stair tower */
  k.box("concrete", 2.5, 13.6, 3.2, 12.3, 0, Z0 - 1.2, { den: 8, no: "D" }); k.box("aqua", 0.1, 11.2, 0.05, 12.3, 1.2, Z0 + 0.42, { no: "BTD" }); k.box("black", 0.34, 11.3, 0.03, 12.3, 1.15, Z0 + 0.4, { v: 1, no: "B" });
  yield;
  /* canopy */
  k.box("white", 10.2, 0.2, 3.1, 0, 3.42, Z0 + 1.6, { den: 14, D: "wood" }); for (const s of [-1, 1]) k.mesh("metal", cyl(0.06, 0.06, 3.42, 14, 6), s * 4.8, 0, Z0 + 2.9);
  for (const x of [-4, -2.4, -0.8, 0.8, 2.4, 4]) for (const z of [Z0 + 0.9, Z0 + 2.3]) k.quad("down", [x - 0.07, 3.418, z - 0.07], [1, 0, 0], [0, 0, 1], 0.14, 0.14);
  k.box("metal", 9.4, 0.06, 0.08, 0.1, 3.62, Z0 + 1.6, { v: 1 });
  yield;
  /* roof */
  k.box("dark", 7, 2.2, 6, -3, H - 0.4, -6, { den: 4, no: "D" }); for (const x of [2.4, 4.6]) { k.box("metal", 1.5, 1.2, 1.5, x, H - 0.4, -4, { den: 5, no: "D" }); }

  yield;
  /* forecourt, car park, garden */
  k.set = "site";
  k.quad("paving", [-12.5, 0, 19.2], [1, 0, 0], [0, 0, -1], 25, 11.05, { den: 11 }); for (const s of [-1, 1]) k.quad("asphalt", [s < 0 ? -24 : 12.5, -0.02, 19.2], [1, 0, 0], [0, 0, -1], 11.5, 11.05, { den: 7 });
  k.quad("grass", [-24, -0.02, 8.15], [1, 0, 0], [0, 0, -1], 13, 28, { den: 4 }); k.quad("grass", [11, -0.02, 8.15], [1, 0, 0], [0, 0, -1], 13, 28, { den: 4 }); k.quad("grass", [-11, -0.02, -15.7], [1, 0, 0], [0, 0, -1], 22, 4.2, { den: 4 });
  for (const s of [-1, 1]) { k.box("stone", 0.16, 0.12, 11, s * 12.5, -0.02, 13.7, { v: 1, no: "D", seg: 0.8 }); for (let i = 0; i < 4; i++) k.box("stone", 0.1, 0.012, 4.6, s * (13.6 + i * 2.75), -0.02, 12.1, { v: 1, no: "D" }); }
  k.set = "out";
  for (const s of [-1, 1]) {
    yield;
    for (const [z, l] of [[11.4, 3.6], [16.2, 3.6]]) { k.box("concrete", 1.1, 0.5, l, s * 6.6, 0, z, { den: 12, no: "D", T: "soil" }); for (let j = 0; j < 46; j++) { const a = R() * 6.28; leaf(k, s * 6.6 + (R() - 0.5) * 0.8, 0.46, z + (R() - 0.5) * (l - 0.3), a, 0.75 + R() * 0.6, 0.4 + R() * 0.35, 0.1 + R() * 0.05, 1, 0.7 + R() * 0.8, 3); } }
    k.box("wood", 0.5, 0.06, 1.8, s * 5.2, 0.42, 13.8, { den: 14 }); for (const z of [13.1, 14.5]) k.box("black", 0.4, 0.42, 0.06, s * 5.2, 0, z, { v: 1, no: "TD" });
    for (const z of [10.6, 13.8, 17]) { k.mesh("black", cyl(0.06, 0.06, 0.72, 12), s * 3.1, 0, z); k.mesh("led", cyl(0.055, 0.055, 0.09, 12), s * 3.1, 0.72, z); k.mesh("black", cyl(0.065, 0.065, 0.03, 12), s * 3.1, 0.81, z); k.lights.push({ o: [s * 3.1 - 0.12, 0.7, z - 0.12], a: [1, 0, 0], b: [0, 0, 1], n: [0, -1, 0], w: 0.24, h: 0.24, e: [13, 14, 14.3] }); }
    k.box("dark", 8.4, 0.35, 0.7, s * 7.2, 0, 8.75, { den: 10, no: "D", T: "soil" }); for (let j = 0; j < 80; j++) leaf(k, s * 7.2 + (R() - 0.5) * 8.1, 0.32, 8.75 + (R() - 0.5) * 0.45, R() * 6.28, 0.8 + R() * 0.6, 0.3 + R() * 0.25, 0.09, 0.9, 0.7 + R() * 0.8, 3);
  }
  car(k, -14.95, 11.9, -Math.PI / 2, [1.25, 1.3, 1.3]); car(k, -20.5, 12.1, Math.PI / 2, [0.1, 0.55, 0.62]); car(k, 14.95, 12, -Math.PI / 2, [0.14, 0.17, 0.18]); car(k, 17.7, 11.9, -Math.PI / 2, [0.75, 0.85, 0.86]);
  return k;
}
/* all at once (the bake), or a little at a time so the page never freezes */
export const plan = () => { const g = steps(); let r; do r = g.next(); while (!r.done); return r.value; };
/* how long one slice may run before the page gets its turn; the flight shortens it while the user is already scrolling */
export const BUDGET = { ms: 8 };
export const sliced = async (g, pause, ms = BUDGET.ms) => { let t = performance.now(), r; while (!(r = g.next()).done) if (performance.now() - t > ms) { await pause(); t = performance.now(); } return r.value; };

/* dusk sky, the same one flight.js draws and the bake lights the forecourt with */
export const SKY = `vec3 dusk(vec3 d){ float h=max(abs(d.y),0.); vec3 c=mix(vec3(.40,.70,.70),vec3(.075,.31,.355),smoothstep(0.,.2,h)); c=mix(c,vec3(.010,.066,.085),smoothstep(.1,.7,h));
  float s=max(dot(normalize(d.xz+1e-5),normalize(vec2(-.62,-.78))),0.); return c*(.55+.45*s)+vec3(.55,.72,.68)*pow(s,5.)*exp(-h*8.); }`;
export const dusk = (x, y, z) => {
  const st = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, h = Math.abs(y), a = st(0, 0.2, h), b = st(0.1, 0.7, h), l = Math.hypot(x, z) || 1, s = Math.max(0, (x * -0.6222 + z * -0.7828) / l), g = s ** 5 * Math.exp(-h * 8);
  return [[0.4, 0.075, 0.01, 0.55], [0.7, 0.31, 0.066, 0.72], [0.7, 0.355, 0.085, 0.68]].map(([p, q, r, t]) => lerp(lerp(p, q, a), r, b) * (0.55 + 0.45 * s) + t * g);
};

/* ================================================================== SURFACES: patterns drawn once, in metres */
const FONT = 'Geist,"Segoe UI",system-ui,sans-serif';
function noise(r, s) { const g = new Float32Array(s * s); for (let i = 0; i < g.length; i++) g[i] = r(); return (u, v) => { const a = (u - Math.floor(u)) * s, b = (v - Math.floor(v)) * s, i = a | 0, j = b | 0, f = a - i, k = b - j, A = f * f * (3 - 2 * f), B = k * k * (3 - 2 * k), p = (i + 1) % s, q = (j + 1) % s; return lerp(lerp(g[j * s + i], g[j * s + p], A), lerp(g[q * s + i], g[q * s + p], A), B); }; }
function pixels(name, n) {                           // returns brightness around 1 (stored at half), and shine in the alpha channel
  const d = new Uint8ClampedArray(n * n * 4), r = rng(name.length * 977 + name.charCodeAt(1));
  const px = (f) => { for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const v = f((i + 0.5) / n, (j + 0.5) / n); let t = Array.isArray(v) ? v : [v, v, v, 1]; d[k] = t[0] * 127; d[k + 1] = t[1] * 127; d[k + 2] = t[2] * 127; d[k + 3] = (t[3] ?? 1) * 255; } };
  const a = noise(r, 5), b = noise(r, 16), e = noise(r, 53), g = noise(r, 127);
  if (name === "concrete") px((u, v) => { const s = 0.72 + 0.34 * a(u, v) + 0.2 * b(u, v * 0.7) + 0.1 * e(u, v) + (r() - 0.5) * 0.06, p = 1 - 0.1 * Math.max(0, g(u * 2, v * 2) - 0.8), w = 1 - 0.12 * Math.max(0, b(u * 1.0, v * 0.12) - 0.55) * 2; return [s * p * w * 0.99, s * p * w, s * p * w * 1.005, 0.55 + 0.45 * b(u, v)]; });
  else if (name === "wood") px((u, v) => { const f = noise1(r, u, v, a, e), s = 0.72 + 0.5 * f + (g(u, v * 0.06) - 0.5) * 0.28; return [s * 1.03, s, s * 0.95, 0.8]; });
  else if (name === "tile") { const t = [0, 1, 2, 3].map(() => [0.92 + r() * 0.16, r(), r()]); px((u, v) => { const i = u < 0.5 ? 0 : 1, j = v < 0.5 ? 0 : 1, q = t[j * 2 + i], U = u * 2 - i, V = v * 2 - j, m = Math.min(U, V, 1 - U, 1 - V) * 1.2, s = q[0] * (0.8 + 0.26 * a(u + q[1], v + q[2]) + 0.1 * b(u + q[2], v) + 0.06 * e(u, v)); return m < 0.0035 ? [0.5, 0.52, 0.53, 0] : [s, s, s, 0.82 + 0.18 * b(u, v)]; }); }
  else if (name === "carpet") px((u, v) => { const i = u < 0.5, j = v < 0.5, s = (i !== j ? e(u * 4, v * 0.5) : e(u * 0.5, v * 4)) * 0.5 + 0.55 + r() * 0.35 + (i !== j ? 0.08 : 0); return s; });
  else if (name === "fabric") px((u, v) => { const s = 0.82 + 0.16 * Math.sin(u * 6.2832 * 48) * Math.sin(v * 6.2832 * 48) + 0.2 * e(u, v) + (r() - 0.5) * 0.14; return s; });
  else if (name === "stone") px((u, v) => { const w = Math.abs(a(u + 0.1 * b(u, v), v) - 0.5), s = 0.97 - 0.16 * Math.exp(-w * 60) + 0.05 * b(u, v); return s; });
  else if (name === "paving") { const R2 = {}; px((u, v) => { const J = Math.floor(v * 8), o = J % 2 ? 0.125 : 0, I = Math.floor((u + o) * 4), U = (u + o) * 4 - I, V = v * 8 - J, m = Math.min(Math.min(U, 1 - U) * 0.6, Math.min(V, 1 - V) * 0.3), q = R2[(I % 4) * 9 + J] ??= 0.82 + r() * 0.34, s = q * (0.82 + 0.2 * b(u, v) + 0.14 * e(u, v) + (r() - 0.5) * 0.1); return m < 0.005 ? [0.42, 0.43, 0.43, 0.25] : [s, s, s, 0.2 + 0.8 * a(u, v)]; }); }
  else if (name === "asphalt") px((u, v) => { const s = 0.7 + 0.5 * r() * (0.5 + g(u, v)) + 0.3 * a(u, v); return [s, s, s, 0.2 + 0.8 * a(v, u)]; });
  else if (name === "grass") px((u, v) => { const s = 0.5 + 0.5 * e(u, v) + 0.5 * g(u, v) * r() + 0.3 * a(u, v); return [s * 0.9, s, s * 0.92, 1]; });
  return d;
}
function pattern(name, n, d = pixels(name, n)) {
  const c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").putImageData(new ImageData(d, n, n), 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.premultiplyAlpha = false; return t;
}
const noise1 = (r, u, v, a, e) => { const w = a(u, v * 0.25) * 0.25, s = u * 7 + w * 3, k = s - Math.floor(s); return 0.35 * e(u, v * 0.05) + 0.4 * e(u * 2, v * 0.09 + 0.3) + 0.25 * k * k; };

/* what is on the computer screens: charts, rows and clocks, no words */
function screens() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 900; const x = c.getContext("2d"), r = rng(5), A = "#33dddd", B = "#118899", I = "#d9fbfb", D = "#06323c";
  const rr = (a, b, w, h, q, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
  for (let i = 0; i < 6; i++) {
    x.save(); x.translate((i % 2) * 512, Math.floor(i / 2) * 300); rr(0, 0, 512, 300, 0, "#03232b"); rr(0, 0, 512, 26, 0, "#0a4450"); rr(12, 8, 10, 10, 5, A); rr(30, 10, 70, 6, 3, "#8fd"); rr(440, 8, 58, 10, 5, B); rr(0, 26, 58, 274, 0, D); for (let j = 0; j < 7; j++) rr(14, 44 + j * 32, 30, 8, 4, j === i % 5 ? A : "#14606e");
    if (i % 3 === 0) { for (let j = 0; j < 4; j++) { rr(74 + j * 106, 42, 96, 52, 7, D); rr(84 + j * 106, 54, 38, 14, 4, j ? I : A); rr(84 + j * 106, 78, 60, 5, 2, "#2a7f8c"); } rr(74, 106, 270, 178, 7, D); for (let j = 0; j < 14; j++) { const h = 30 + r() * 112; rr(88 + j * 18, 272 - h, 11, h, 3, j === 9 ? I : A); } rr(356, 106, 136, 178, 7, D); x.lineWidth = 18; x.strokeStyle = "#14606e"; x.beginPath(); x.arc(424, 176, 44, 0, 7); x.stroke(); x.strokeStyle = A; x.beginPath(); x.arc(424, 176, 44, -1.57, 3.4); x.stroke(); rr(376, 246, 96, 6, 3, I); rr(376, 262, 70, 6, 3, "#2a7f8c"); }
    else if (i % 3 === 1) for (let j = 0; j < 9; j++) { const y = 40 + j * 28; rr(74, y, 420, 24, 5, j % 2 ? D : "#083c47"); rr(82, y + 5, 14, 14, 7, j % 3 ? B : A); rr(106, y + 9, 60 + r() * 50, 6, 3, I); rr(220, y + 9, 46, 6, 3, "#3aa0ae"); rr(300, y + 9, 46, 6, 3, "#3aa0ae"); rr(400, y + 6, 54, 12, 6, j === 4 ? "#0f6f7e" : A); }
    else { rr(74, 42, 420, 150, 7, D); x.lineWidth = 4; x.lineJoin = "round"; for (const [s, q] of [[A, 0], ["#1a93a3", 34]]) { x.strokeStyle = s; x.beginPath(); for (let j = 0; j <= 14; j++) { const y = 150 - q - Math.sin(j * 0.55 + q) * 26 - j * 3 - r() * 12; j ? x.lineTo(90 + j * 28, y) : x.moveTo(90, y); } x.stroke(); } for (let j = 0; j < 7; j++) for (let l = 0; l < 4; l++) rr(74 + j * 60, 204 + l * 22, 54, 17, 4, r() > 0.75 ? A : r() > 0.5 ? B : D); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* the view through the window wall: drawn once by outlook() and kept as office-view.webp, because its hundreds of soft-edged shapes cost a first visit over a second */
const view = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
/* hills, trees and town lights at dusk, slightly out of focus */
export function outlook() {
  const c = document.createElement("canvas"); c.width = 1280; c.height = 266; const x = c.getContext("2d"), r = rng(12), g = x.createLinearGradient(0, 0, 0, 266); g.addColorStop(0, "#17525c"); g.addColorStop(0.42, "#5fa9ad"); g.addColorStop(0.62, "#b9e2de"); g.addColorStop(1, "#8cc3c3"); x.fillStyle = g; x.fillRect(0, 0, 1280, 266);
  x.filter = "blur(7px)"; for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() > 0.5 ? "214,244,240" : "40,110,120"},${0.1 + r() * 0.16})`; x.beginPath(); x.ellipse(r() * 1280, 20 + r() * 110, 70 + r() * 160, 4 + r() * 9, -0.04, 0, 7); x.fill(); }
  x.filter = "blur(2px)"; for (const [y, a, f] of [[168, 22, "#5d9ea2"], [184, 14, "#3b7b82"]]) { x.fillStyle = f; x.beginPath(); x.moveTo(0, 266); for (let i = 0; i <= 1280; i += 16) x.lineTo(i, y - a * (Math.sin(i * 0.006 + a) + 0.5 * Math.sin(i * 0.017 + a * 2))); x.lineTo(1280, 266); x.fill(); }
  x.filter = "blur(1.6px)"; for (let i = 0; i < 34; i++) { const X = r() * 1280, w = 30 + r() * 56, h = 18 + r() * 46; x.fillStyle = ["#12434c", "#18525b", "#0e3840"][(r() * 3) | 0]; x.fillRect(X, 226 - h, w, h + 40); for (let j = 0; j < 7; j++) { x.fillStyle = r() > 0.45 ? "#e4fffb" : "#0b2d34"; x.fillRect(X + 4 + r() * (w - 10), 230 - h + r() * (h - 6), 5, 5); } }
  for (let i = 0; i < 90; i++) { x.fillStyle = r() > 0.5 ? "#0b333a" : "#0f4046"; x.beginPath(); x.ellipse(r() * 1280, 226 + r() * 24, 14 + r() * 26, 12 + r() * 20, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const HAZE = "uniform float uHaze; vec3 haze(vec3 c,float d){ return mix(c,vec3(.17,.385,.405),(1.-exp(-d*.0012))*uHaze); }";
const VS = (k) => `attribute vec3 aT; ${k === "L" ? "attribute vec2 aL; varying vec2 vL;" : "attribute vec3 aE; varying vec3 vE;"} varying vec3 vP,vN,vT; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vU=uv; vT=aT*2.; ${k === "L" ? "vL=aL;" : "vE=aE*aE*aE*6.;"} gl_Position=projectionMatrix*viewMatrix*w; }`;

/* one shader for every real surface: baked light x colour, plus a reflection of the room or the sky */
function surface(name, mode, o) {
  const m = MATS[name], u = { uC: { value: new THREE.Vector3(...m.c) }, uS: { value: m.s || 1 }, uR: { value: m.r }, uF: { value: m.f }, uLm: { value: o.light }, uMap: { value: o.map }, uEnv: o.env, uK: o.k, uHaze: o.haze, uA: { value: new THREE.Vector3(...o.box[0]) }, uB: { value: new THREE.Vector3(...o.box[1]) }, uO: { value: new THREE.Vector3(...o.from) }, uTime: o.time, uGo: o.go };
  const shine = !o.mirror && m.f > 0 && (!o.lite || o.floor || name === "metal"), floor = o.floor && !o.mirror && !o.lite;      // lite: the processor draws, so only floors and metal reflect
  return new THREE.ShaderMaterial({
    uniforms: u, side: m.leaf ? THREE.DoubleSide : THREE.FrontSide, transparent: !!floor, depthWrite: true, ...(floor ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}), vertexShader: VS(mode),
    fragmentShader: `uniform vec3 uC,uA,uB,uO; uniform float uS,uR,uF,uK,uTime,uGo; uniform sampler2D uLm,uMap; uniform samplerCube uEnv; varying vec3 vP,vN,vT; varying vec2 vU; ${mode === "L" ? "varying vec2 vL;" : "varying vec3 vE;"} ${o.out ? HAZE : ""}
      void main(){ vec3 alb=uC*vT, n=normalize(vN)${m.leaf ? "*(gl_FrontFacing?1.:-1.)" : ""}; float sh=1.; ${mode === "L" ? "vec3 l=texture2D(uLm,vL).rgb; l=l*l*l*6.;" : "vec3 l=vE;"}
        ${m.map ? "vec4 t=texture2D(uMap,vU*uS); alb*=t.rgb*2.; sh=t.a;" : ""} ${m.leaf ? "float v=abs(vU.x-.5); alb*=(.72+.55*smoothstep(.06,.0,v)+.25*vU.y)*(1.+.25*sin(vU.y*70.+v*40.)*smoothstep(.04,.2,v));" : ""}
        vec3 c=alb*l*uK; vec3 V=normalize(cameraPosition-vP); float nv=clamp(dot(n,V),0.,1.); ${shine ? `
        float fr=uF+(1.-uF)*pow(1.-nv,5.)*(1.-uR*.85); vec3 R=reflect(-V,n); ${o.out ? "vec3 Q=R;" : "vec3 a=(uA-vP)/R,b=(uB-vP)/R,x=max(a,b); vec3 Q=vP+R*min(min(x.x,x.y),x.z)-uO;"}
        ${floor ? "" : `vec3 e=textureLod(uEnv,vec3(Q.x,Q.y,Q.z),uR*5.5).rgb; float oc=mix(1.,smoothstep(0.,.35,dot(l,vec3(.33))),.8); c+=e*fr*oc*(.35+.65*sh)${name === "metal" ? "*vec3(.86,.97,1.)" : ""};`}` : ""}
        ${floor ? `float k=fr*(${o.out ? "smoothstep(.32,.72,sh)*.95+.1" : ".86"})*${o.out ? "1." : "sh"}*uGo; c*=1.-k*.5; ${o.out ? "c=haze(c,length(cameraPosition-vP));" : ""} gl_FragColor=vec4(c,1.-k);` : `${o.out ? "c=haze(c,length(cameraPosition-vP));" : ""} gl_FragColor=vec4(c,1.);`} }`
  });
}
/* upstairs windows: every pane is a ray into a furnished room, worked out per dot */
const ROOMS = (o) => new THREE.ShaderMaterial({ uniforms: { uEnv: o.env, uHaze: o.haze, uTime: o.time }, vertexShader: "varying vec3 vP; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `uniform samplerCube uEnv; uniform float uTime; varying vec3 vP; varying vec2 vU; ${HAZE}
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
  void main(){ float W=4.28,H=3.48,Z=5.2, fl=step(7.,vU.y); vec2 id=vec2(floor(vU.x/W),fl); vec3 P=vec3(mod(vU.x,W),vU.y-(fl>.5?7.72:3.82),0.), V=vP-cameraPosition, D=normalize(${o.mirror ? "vec3(V.x,-V.y,V.z)" : "V"}); D.z=min(D.z,-1e-3);
    float r=h(id+3.), on=step(.16,r), tint=h(id+9.), tx=((D.x>0.?W:0.)-P.x)/D.x, ty=((D.y>0.?H:0.)-P.y)/D.y, tz=-Z/D.z, t=min(min(tx,ty),tz); vec3 q=P+D*t; float dp=-q.z/Z;
    vec3 wall=mix(vec3(.62,.70,.71),vec3(.10,.42,.46),step(.62,tint)), c; float lamp=smoothstep(2.4,.2,distance(q,vec3(W*.5,H,-2.3)));
    if(t==ty){ c=D.y>0.?vec3(.62,.68,.69)*(.55+.5*lamp):vec3(.055,.10,.11)*(.6+.8*smoothstep(3.,.3,distance(q.xz,vec2(W*.5,-2.3)))); if(D.y>0.){ vec2 s=abs(vec2(mod(q.x,W*.5)-W*.25,q.z+2.3)); c+=vec3(2.1,2.35,2.4)*step(s.x,.07)*step(s.y,1.35); } }
    else { c=wall*(.28+.5*q.y/H)*(.75+.5*(1.-abs(dp-.45))); if(t==tz){ vec2 g=vec2(q.x/W,q.y/H); float b=step(.12,g.x)*step(g.x,.5)*step(.04,g.y)*step(g.y,.66)*step(.4,h(id+1.)); vec2 s=vec2(fract(g.x*13.),fract(g.y*6.)); c=mix(c,mix(vec3(.10,.13,.135),vec3(.55,.66,.67)*(.3+.7*h(floor(vec2(g.x*26.,g.y*6.))+id)),step(.14,s.y)*step(s.y,.78))*.6,b); float m=step(.6,g.x)*step(g.x,.86)*step(.38,g.y)*step(g.y,.68)*step(.45,h(id+5.)); c=mix(c,vec3(.07,.55,.6),m); } }
    /* desks, screens and people a little way in */
    for(int i=0;i<2;i++){ float z=-1.5-float(i)*1.7, s=z/D.z; if(s<t){ vec3 p=P+D*s; float x=p.x/1.42, k=floor(x), f=fract(x), e=h(id+vec2(k,float(i))*7.); float desk=step(p.y,.76)*step(.7,p.y)+step(p.y,.7)*step(abs(f-.5),.5)*step(.47,abs(f-.5)); float scr=step(.2,f)*step(f,.62)*step(.84,p.y)*step(p.y,1.2)*step(.25,e); float hd=smoothstep(.02,.0,length(vec2((f-.42)*1.42,(p.y-1.28)*.86))-.105), bd=smoothstep(.02,.0,max(abs((f-.42)*1.42)-.2+.12*smoothstep(.95,1.15,p.y),abs(p.y-.9)-.25)), man=max(hd,bd)*step(.55,e); if(man>.5){ c=mix(vec3(.05,.17,.19),vec3(.42,.5,.51),step(.78,e))*(.35+.5*p.y/1.4); t=s; } if(scr>.5){ c=vec3(.03,.04,.045)+vec3(.04,.3,.33)*step(.25,f)*step(f,.57)*step(.88,p.y); t=s; } if(desk>.5){ c=vec3(.5,.57,.58)*.5; t=s; } } }
    c*=mix(.07,.55+.55*h(id+21.),on); float bl=H*mix(.0,.5,h(floor(vec2(vU.x/1.07,fl))+2.)*step(.45,h(id+11.))); if(P.y>H-bl) c=mix(vec3(.10,.16,.165),vec3(.48,.60,.61),on)*(.55+.1*sin(P.y*90.))*(.5+.6*P.y/H);
    ${o.mirror ? "" : "vec3 R=reflect(D,vec3(0.,0.,1.)); float fr=.06+.94*pow(1.-clamp(-D.z,0.,1.),5.); c=c*(1.-fr)*vec3(.82,.95,.96)+textureLod(uEnv,R,.6).rgb*fr*1.1;"} c=haze(c,length(V)); gl_FragColor=vec4(c,1.); }` });

/* builds the meshes. Returns { in, out, floorless mirrors, uniforms, capture() } */
/* the three baked pictures; flight.js asks for them the moment the page starts and hands the promises to office() */
export const bake = (base) => { const v = new URL(import.meta.url).search; return ["office-corners", "office-light-in", "office-light-out", "office-view"].map((n) => new THREE.ImageLoader().loadAsync(base + n + ".webp" + v)); };
/* the plan is worked out first, while the pictures and the fonts are still on their way (ready: a promise for the fonts) */
export async function office(renderer, q, base, time, pause = async () => {}, pre = null, ready = null, haze = { value: 0 }, ahead = null) {
  const n = q.low ? 256 : 512; let work = ahead ? await ahead() : null;      // ahead: asks the worker for its answer, if there is one
  if (!work) { const k = await sliced(steps(), pause); await pause(); k.pack(1024); await pause(); work = { parts: solid(k), maps: {} }; await pause(); }
  const [pc, pi, po, pv] = await Promise.all(pre || bake(base)); await ready;
  const cv = document.createElement("canvas"); cv.width = pc.width; cv.height = pc.height; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(pc, 0, 0); const dots = cx.getImageData(0, 0, pc.width, pc.height).data;
  const tex = (im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, light = { in: tex(pi), out: tex(po) };
  const maps = {}; for (const key of new Set(Object.values(MATS).map((m) => m.map).filter(Boolean))) { maps[key] = key === "screen" ? screens() : key === "view" ? view(pv) : pattern(key, n, work.n === n ? work.maps[key] : undefined); await pause(); }
  const none = new THREE.WebGLCubeRenderTarget(4).texture, U = { envIn: { value: none }, envOut: { value: none }, k: { value: 1 }, kOut: { value: 1.55 }, haze, go: { value: 1 }, wet: { value: 1 } };
  const G = { in: new THREE.Group(), out: new THREE.Group(), site: new THREE.Group(), mirIn: new THREE.Group(), mirOut: new THREE.Group() }, mats = new Map();
  const mat = (p, mirror) => { const key = `${p.set === "in" ? "in" : "out"}|${p.mat}|${p.mode}|${mirror}`; let m = mats.get(key); if (m) return m; const d = MATS[p.mat], out = p.set !== "in";
    if (d.rooms) m = ROOMS({ env: U.envOut, haze: U.haze, time, mirror });
    else if (d.show) { m = new THREE.MeshBasicMaterial({ map: d.map ? maps[d.map] : null }); m.color.setRGB(...d.show); }
    else m = surface(p.mat, p.mode, { light: light[out ? "out" : "in"], map: d.map ? maps[d.map] : null, env: out ? U.envOut : U.envIn, k: out ? U.kOut : U.k, haze: U.haze, box: BOX[out ? "out" : "in"], from: out ? [0, 4, 26] : [-0.6, 1.7, 1.2], time, mirror, out, lite: q.soft, go: out ? U.wet : U.go, floor: p.mat === "tile" || p.mat === "paving" || p.mat === "asphalt" });
    mats.set(key, m); return m; };
  let at = 0, t0 = performance.now();
  for (const p of work.parts) {
    if (performance.now() - t0 > 8) { await pause(); t0 = performance.now(); }
    const nv = p.p.length / 3, lit = p.mode === "V";
    const g = new THREE.BufferGeometry(), add = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); add("position", p.p, 3); add("normal", p.n, 3, true); add("uv", p.u, 2);
    if (p.t) add("aT", p.t, 3, true); if (p.l) add("aL", p.l, 2);
    if (lit) { const e = new Uint8Array(nv * 3); for (let i = 0; i < nv; i++) { const s = (at + i) * 4; e[i * 3] = dots[s]; e[i * 3 + 1] = dots[s + 1]; e[i * 3 + 2] = dots[s + 2]; } add("aE", e, 3, true); at += nv; }
    g.setIndex(new THREE.BufferAttribute(p.i, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat(p, false)), floor = p.mat === "tile" || p.mat === "paving" || p.mat === "asphalt"; m.name = p.key; m.matrixAutoUpdate = false; if (floor) m.renderOrder = 2; (p.set === "in" ? G.in : p.set === "site" ? G.site : G.out).add(m);
    if (!q.soft && p.mat !== "view" && !floor && p.set !== "site") { const c = new THREE.Mesh(g, mat(p, true)); c.scale.y = -1; c.updateMatrix(); c.matrixAutoUpdate = false; (p.set === "in" ? G.mirIn : G.mirOut).add(c); }
  }
  await pause();
  /* glass: only its reflection is drawn */
  const pane = (w, h, x, y, z, ry, env, f = 0.05) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uEnv: env }, vertexShader: "varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `uniform samplerCube uEnv; varying vec3 vP,vN; void main(){ vec3 V=normalize(cameraPosition-vP),n=normalize(vN)*(dot(vN,V)<0.?-1.:1.); float f=${f.toFixed(3)}+${(1 - f).toFixed(3)}*pow(1.-dot(n,V),5.); gl_FragColor=vec4(textureLod(uEnv,reflect(-V,n),.5).rgb*f+vec3(.002,.008,.009),f*.8+.04); }` })); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 4; return m; };
  for (const s of [-1, 1]) G.out.add(pane(8.75, 3.4, s * 6.3, 1.7, 8.14, 0, U.envOut)); G.in.add(pane(4, 3.3, 1.6, 1.7, -7, Math.PI / 2, U.envIn), pane(5.2, 3.3, 4.2, 1.7, -5, 0, U.envIn));
  const root = new THREE.Group(); root.add(G.in, G.out, G.site, G.mirIn, G.mirOut);
  /* photograph the surroundings once, for the reflections */
  const capture = () => ({ shot: async (pos, slot, near, far, scene, size) => {
    const t = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(near, far, t); c.position.set(...pos); c.coordinateSystem = renderer.coordinateSystem; c.updateCoordinateSystem(); c.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) { t.texture.generateMipmaps = i === 5; renderer.setRenderTarget(t, i); renderer.render(scene, c.children[i]); renderer.setRenderTarget(null); await pause(); }        // one side at a time
    slot.value = t.texture;
  } });
  return { root, G, U, capture, corners: at };
}

/* A hand pressing one finger on the glass. Measured in centimetres: the fingertip touches at 0,0,0,
   +y is up the wall, +z comes out of it. Solid shapes melted together (distance field + surface nets). */
const BONES = (() => {
  const S = [], j = (k, ...p) => { for (let i = 0; i < p.length - 1; i++) S.push([p[i].slice(0, 3), p[i + 1].slice(0, 3), p[i][3], p[i + 1][3], k]); };
  j(0.35, [0.0, 0.35, 0.82, 0.74], [0.12, -1.0, 1.0, 0.86], [0.28, -2.15, 1.34, 0.86], [0.55, -3.6, 1.95, 0.87], [0.82, -4.9, 2.6, 0.98], [1.15, -6.4, 3.1, 0.98], [1.7, -8.7, 3.55, 1.12]);                       // the finger that scans
  j(0.3, [3.75, -8.3, 3.9, 1.14], [3.75, -5.9, 3.75, 0.98], [3.7, -4.75, 3.2, 1.0], [3.72, -5.3, 1.95, 0.9], [3.8, -6.8, 1.25, 0.82], [3.85, -7.9, 1.6, 0.76]);
  j(0.3, [5.7, -8.7, 3.75, 1.08], [5.75, -6.5, 3.65, 0.94], [5.72, -5.45, 3.1, 0.95], [5.7, -6.0, 1.9, 0.85], [5.7, -7.4, 1.25, 0.78], [5.65, -8.5, 1.6, 0.72]);
  j(0.3, [7.45, -9.5, 3.3, 0.98], [7.6, -7.7, 3.2, 0.8], [7.6, -6.8, 2.75, 0.8], [7.55, -7.3, 1.75, 0.72], [7.45, -8.4, 1.3, 0.66], [7.4, -9.3, 1.6, 0.62]);
  j(0.6, [2.9, -14.6, 2.9, 1.5], [0.5, -12.2, 2.35, 1.42], [-0.75, -10.2, 2.2, 1.12], [-1.15, -8.3, 2.15, 0.98], [-0.95, -6.9, 2.1, 0.92], [-0.55, -5.7, 2.0, 0.72]);                                              // thumb
  for (const [a, r] of [[[1.7, -8.7, 3.4], 1.1], [[3.75, -8.3, 3.7], 1.18], [[5.7, -8.7, 3.5], 1.14], [[7.45, -9.5, 3.05], 1.0]]) j(0.7, [...a, r], [4.4 + (a[0] - 4.4) * 0.5, -16.4, 3.9, 1.65]);
  j(0.8, [2.6, -11.6, 2.4, 1.25], [4.2, -15.4, 3.0, 1.6]); j(0.8, [6.9, -11.6, 2.3, 1.15], [5.5, -15.6, 3.0, 1.55]); j(0.8, [3.9, -16.2, 3.9, 1.8], [4.9, -21, 5.3, 2.15], [6.2, -27, 7, 2.6]); j(0.8, [5.4, -16.3, 3.9, 1.75], [6.5, -21, 5.3, 2.15], [7.9, -27, 7, 2.6]);
  for (const [x, xe] of [[1.7, 3.05], [3.75, 4.075], [5.7, 5.05], [7.45, 5.925]]) j(0.2, [x + 0.143 * (xe - x), -9.8, 4.5, 0.27], [x + 0.92 * (xe - x), -15.8, 5.2, 0.29]);      // tendons under the skin on the back of the hand
  return S;
})();
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function* handShape() {
  const st = 0.235, lo = [-3.4, -24, -0.2], N = [60, 112, 44], F = new Float32Array(N[0] * N[1] * N[2]).fill(50), at = (i, j, k) => i + N[0] * (j + N[1] * k);
  const cap = (x, y, z, [a, b, r0, r1]) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], h = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1)); return Math.hypot(x - a[0] - X * h, y - a[1] - Y * h, z - a[2] - Z * h) - lerp(r0, r1, h); };
  for (const s of BONES) { yield; const [a, b, r0, r1, K] = s, r = Math.max(r0, r1) + K + st * 3, lim = [0, 1, 2].map((c) => [Math.max(0, Math.floor((Math.min(a[c], b[c]) - r - lo[c]) / st)), Math.min(N[c] - 1, Math.ceil((Math.max(a[c], b[c]) + r - lo[c]) / st))]); for (let k = lim[2][0]; k <= lim[2][1]; k++) for (let j = lim[1][0]; j <= lim[1][1]; j++) for (let i = lim[0][0]; i <= lim[0][1]; i++) { const o = at(i, j, k), d = F[o], e = cap(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st, s), m = clamp(0.5 + 0.5 * (d - e) / K); F[o] = lerp(d, e, m) - K * m * (1 - m); } }
  for (let k = 0; k < N[2]; k++) { const z = lo[2] + k * st; if (z < 0.6) for (let o = at(0, 0, k), e = o + N[0] * N[1]; o < e; o++) F[o] = Math.max(F[o], 0.04 - z); }                        // the fingertip flattens against the glass
  const S = (x, y, z) => { const a = clamp((x - lo[0]) / st, 0, N[0] - 1.001), b = clamp((y - lo[1]) / st, 0, N[1] - 1.001), c = clamp((z - lo[2]) / st, 0, N[2] - 1.001), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, o = at(i, j, k), X = N[0], Y = N[0] * N[1]; return lerp(lerp(lerp(F[o], F[o + 1], u), lerp(F[o + X], F[o + X + 1], u), v), lerp(lerp(F[o + Y], F[o + Y + 1], u), lerp(F[o + Y + X], F[o + Y + X + 1], u), v), w); };
  const id = new Int32Array(F.length).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < N[2] - 1; k++) { if (k % 6 === 0) yield; for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let s = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) s++; } if (!s || s === 8) continue; let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; } id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * st, lo[1] + (j + y / n) * st, lo[2] + (k + z / n) * st); } }
  for (let k = 1; k < N[2] - 1; k++) { if (k % 6 === 0) yield; for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const o = F[at(i, j, k)] < 0, q = (a, b, c, d, w) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; w ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); }; if (o !== F[at(i + 1, j, k)] < 0) q(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o); if (o !== F[at(i, j + 1, k)] < 0) q(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o); if (o !== F[at(i, j, k + 1)] < 0) q(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o); } }
  const nr = [], ao = []; for (let i = 0; i < P.length; i += 3) { if (i % 2400 === 0) yield; const x = P[i], y = P[i + 1], z = P[i + 2], e = 0.3, n = V3(S(x + e, y, z) - S(x - e, y, z), S(x, y + e, z) - S(x, y - e, z), S(x, y, z + e) - S(x, y, z - e)).normalize(); let a = 0; for (const [d, w] of [[0.35, 0.9], [0.8, 0.6], [1.5, 0.4], [2.6, 0.22]]) a += Math.max(0, d - S(x + n.x * d, y + n.y * d, z + n.z * d)) * w / d; nr.push(n.x, n.y, n.z); ao.push(clamp(1.06 - a * 0.62, 0.08, 1)); }
  return { P: new Float32Array(P), nr: new Float32Array(nr), ao: new Float32Array(ao), I: I.some((x) => x >= 65535) ? new Uint32Array(I) : new Uint16Array(I) };
}

/* The plan, the surface patterns and the hand are plain arithmetic, so a second processor core works them out while the page starts:
   this same file is that worker. office() does the work itself when there is no worker. */
const solid = (k) => { const out = []; for (const p of k.parts()) { if (p.set === "ghost") continue; out.push({ key: p.key, set: p.set, mat: p.mat, mode: p.mode, p: new Float32Array(p.p), n: new Int8Array(p.n.map((v) => v * 127)), u: new Float32Array(p.u), t: MATS[p.mat].show ? null : new Uint8Array(p.t.map((v) => clamp(v / 2) * 255)), l: p.mode === "L" ? new Float32Array(p.l) : null, i: p.p.length / 3 > 65535 ? new Uint32Array(p.i) : new Uint16Array(p.i) }); } return out; };
/* ahead(n) starts the work at once and returns ask(): the answer crosses over only when asked for, so it never holds up the first picture */
export const ahead = (n) => { let w; try { w = new Worker(import.meta.url, { type: "module" }); } catch (e) { return () => Promise.resolve(null); }
  const p = new Promise((ok) => { w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.onerror = () => { w.terminate(); ok(null); }; }); let asked = null; w.postMessage(n); return () => (asked ??= (w.postMessage("send"), p)); };
let made = null;
if (typeof document === "undefined" && typeof postMessage === "function") onmessage = (e) => {
  if (e.data === "send") { if (made) postMessage(...made); return; }
  const n = e.data, k = plan(); k.pack(1024); const parts = solid(k), maps = {}, hs = handShape(); let h; do h = hs.next(); while (!h.done); const hand = h.value; for (const key of new Set(Object.values(MATS).map((m) => m.map).filter(Boolean))) if (key !== "screen" && key !== "view") maps[key] = pixels(key, n);
  made = [{ n, parts, maps, hand }, [hand.P.buffer, hand.nr.buffer, hand.ao.buffer, hand.I.buffer, ...parts.flatMap((p) => [p.p, p.n, p.u, p.t, p.l, p.i].filter(Boolean).map((a) => a.buffer)), ...Object.values(maps).map((m) => m.buffer)]];
};
