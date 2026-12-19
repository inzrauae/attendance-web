/* Artwork for AttendanceSystem.lk, drawn with the same 3D engine and palette as the site's flight.
   Serve the repository root (not public/) and open tools/cover-art/ to preview a picture.
   1 unit = 10 cm. y = 0 is the surface things stand on. */
import * as THREE from "../../public/assets/js/vendor/three-0.187.0/three.module.min.js";
import { G, PAL, Lines, glows, paint, slab, ridgeArch, envMap, terminal, hand, loadArt, blob, film } from "../../public/assets/js/flight.js";

const { Group, Mesh, Color } = THREE, lerp = (a, b, t) => a + (b - a) * t;
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const col = (hex, k = 1) => { const c = new Color(hex); return [c.r, c.g, c.b, k]; };
const CY = "#22ccdd", ICE = "#a6f6f6", OR = "#d9ffff", OF = "#0f8a9c", GO = "#8af3f3", D = '"Bricolage Grotesque",sans-serif', T = "Geist,sans-serif", M = '"Geist Mono",monospace';
let ENV;
const std = (color, roughness = 0.4, metalness = 0.2, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: ENV, envMapIntensity: 0.9, ...o });
const glow = (hex, k = 1.6) => { const m = new THREE.MeshBasicMaterial({ color: hex }); m.color.multiplyScalar(k); return m; };
const put = (o, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, "YXZ"); o.scale.setScalar(s); return o; };
const box = (w, h, d, mat, r = 0.08) => new Mesh(slab(w, h, d, Math.min(r * 2, w / 2, h / 2), Math.min(r, d / 2.2, w / 3, h / 3)), mat);
const cyl = (a, b, h, mat, n = 40) => new Mesh(new THREE.CylinderGeometry(a, b, h, n), mat);
const grp = (...c) => { const g = new Group(); g.add(...c); return g; };

/* ---------------------------------------------------------------- people: simple clay figures */
const SKIN = "#9a5a33", HAIR = "#0b1116";
function person(o = {}) {
  const { cloth = "#088b9f", legs = "#02333e", hair = "short", sit = true, look = [0, 0], walk = 0, point = 0 } = o;
  const h = sit ? 0 : 3.9, S = [], c = (a, b, r0, r1, k) => S.push([a, b, r0, r1, k]);
  c([0, 4.9 + h, 0], [0, 8.3 + h, 0.2], 1.4, 1.58, cloth);
  c([-1.3, 9.05 + h, 0.1], [1.3, 9.05 + h, 0.1], 0.92, 0.92, cloth);
  c([0, 9.8 + h, 0.1], [0, 11 + h, 0.25], 0.54, 0.5, SKIN);
  const [yw, pt] = look;
  const hd = (x, y, z) => { const Y = y * Math.cos(pt) - z * Math.sin(pt), Z = y * Math.sin(pt) + z * Math.cos(pt); return [x * Math.cos(yw) + Z * Math.sin(yw), 11.2 + h + Y, 0.25 - x * Math.sin(yw) + Z * Math.cos(yw)]; };
  c(hd(0, 0.95, 0.12), hd(0, 1.5, 0.1), 0.95, 1.03, SKIN);
  c(hd(0, 0.45, 0.42), hd(0, 0.5, 0.46), 0.58, 0.58, SKIN);
  c(hd(0, 1.2, 0.86), hd(0, 0.92, 0.92), 0.26, 0.3, SKIN);
  for (const s of [-1, 1]) c(hd(s * 1.0, 1.1, 0), hd(s * 1.02, 1.3, 0), 0.2, 0.22, SKIN);
  c(hd(0, 1.74, -0.12), hd(0, 1.3, -0.45), 1.09, 1.0, HAIR);
  if (hair === "long") c(hd(0, 1.2, -0.62), hd(0, -0.9, -0.75), 0.98, 0.72, HAIR);
  if (hair === "bun") c(hd(0, 1.9, -1.35), hd(0, 2.0, -1.4), 0.55, 0.55, HAIR);
  [[-1, o.L || [-1.5, 7.55 + h, 3.3]], [1, o.R || [1.5, 7.55 + h, 3.3]]].forEach(([s, t]) => {          // arms reach their target
    const a = new THREE.Vector3(s * 1.9, 9.05 + h, 0.1), b = new THREE.Vector3(...t), d = b.clone().sub(a), L = Math.min(d.length(), 5.45);
    d.normalize(); b.copy(a).addScaledVector(d, L);
    const l1 = 2.9, l2 = 2.7, x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = new THREE.Vector3(s * 0.7, -1, -0.35);
    p.addScaledVector(d, -p.dot(d)).normalize();
    const e = a.clone().addScaledVector(d, x).addScaledVector(p, y), f = b.clone().sub(e).normalize(), m = e.clone().lerp(b, 0.45), on = (k) => b.clone().addScaledVector(f, k).toArray();
    c(a.toArray(), e.toArray(), 0.78, 0.64, cloth); c(e.toArray(), m.toArray(), 0.62, 0.55, cloth); c(m.toArray(), b.toArray(), 0.43, 0.34, SKIN); c(b.toArray(), on(0.55), 0.42, 0.34, SKIN);
    if (point === s) c(on(0.5), on(1.45), 0.17, 0.14, SKIN); else c(on(0.45), on(0.95), 0.3, 0.2, SKIN);
  });
  for (const s of [-1, 1]) {
    if (sit) { c([s * 0.85, 4.9, 0], [s * 1.05, 5, 4], 1.02, 0.84, legs); c([s * 1.05, 5, 4], [s * 1.05, 0.8, 4.2], 0.72, 0.5, legs); continue; }
    const w = s * walk;
    c([s * 0.75, 4.9 + h, 0], [s * 0.85, 4.8, w * 1.5 + 0.5], 1.0, 0.78, legs); c([s * 0.85, 4.8, w * 1.5 + 0.5], [s * 0.85, 0.75, w * 2.3 - 0.4], 0.72, 0.5, legs); c([s * 0.85, 0.45, w * 2.3 - 0.4], [s * 0.85, 0.4, w * 2.3 + 1], 0.5, 0.42, HAIR);
  }
  const g = blob(S, [-5.2, -0.4, -2.6], 0.16, [66, sit ? 94 : 118, 60], 0.3), P = g.getAttribute("position"), K = [], cc = S.map((q) => new Color(q[4]));
  for (let i = 0; i < P.count; i++) {                 // colour by the nearest limb
    let m = 1e9, k = 0, m2 = 1e9, k2 = 0; const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    S.forEach(([a, b, r0, r1], j) => {
      const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1)));
      const e = Math.hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t) - lerp(r0, r1, t); if (S[k][4] !== S[j][4] ? e < m : 0) { m2 = m; k2 = k; } else if (S[k][4] !== S[j][4] && e < m2) { m2 = e; k2 = j; } if (e < m) { m = e; k = j; }
    });
    const q = cc[k].clone().lerp(cc[k2], Math.max(0, 0.5 - (m2 - m) / 0.3)); K.push(q.r, q.g, q.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3));
  return new Mesh(g, std("#ffffff", 0.52, 0.05, { vertexColors: true, envMapIntensity: 0.55 }));
}
/* someone behind the desk: the desk top is y = 0, so they sit 7.2 lower, with a chair */
const seated = (o, x, z, ry = 0) => grp(put(grp(person({ ...o, sit: true }), put(box(3.8, 4.6, 0.5, std("#03333d", 0.5, 0.3), 0.2), 0, 8, -2.1)), x, -7.2, z, ry));

/* ---------------------------------------------------------------- pictures on screens and paper */
const bg = (x, w, h, a = "#03414e", b = "#011c22") => { const g = x.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const rr = (x, a, b, w, h, r, f, s, lw = 3) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw; x.stroke(); } };
const tx = (x, s, a, b, size, c = "#ebfdfe", f = D, w = 650, al = "left") => { x.font = `${w} ${size}px ${f}`; x.fillStyle = c; x.textAlign = al; x.fillText(s, a, b); x.textAlign = "left"; };
const tick = (x, a, b, s, c = "#55eeee") => { x.strokeStyle = c; x.lineWidth = s * 0.2; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(a - s * 0.4, b); x.lineTo(a - s * 0.08, b + s * 0.32); x.lineTo(a + s * 0.46, b - s * 0.34); x.stroke(); };
const bar = (x, a, b, w, h, c) => rr(x, a, b, w, h, h / 2, c);
const prints = (x, cx, cy, s, c = "#69f1f7", lw = 6, n = 6) => {
  x.strokeStyle = c; x.lineWidth = lw; x.lineCap = "round";
  for (let i = 1; i <= n; i++) { let pen = 0; x.beginPath(); for (const [a, b] of ridgeArch(i * 0.95 / n)) { if ((a / 0.95) ** 2 + (b / 1.15) ** 2 > 1) { pen = 0; continue; } pen ? x.lineTo(cx + a * s, cy - b * s) : x.moveTo(cx + a * s, cy - b * s); pen = 1; } x.stroke(); }
};
const GL = "rgba(105,241,247,.08)", GB = "rgba(167,247,250,.25)";
const UI = {
  dash(x, w, h) {
    bg(x, w, h); rr(x, 0, 0, w * 0.09, h, 0, "#00232b"); for (let i = 0; i < 6; i++) rr(x, w * 0.028, h * (0.1 + i * 0.13), w * 0.034, w * 0.034, 8, i ? "#195f6a" : OR);
    tx(x, "Attendance today", w * 0.13, h * 0.13, h * 0.062);
    [["214", "Present", "#69f1f7"], ["9", "Late", GO], ["12", "On leave", "#ebfdfe"], ["5", "Absent", "#d9ffff"]].forEach(([n, l, c], i) => { const X = w * (0.13 + i * 0.212); rr(x, X, h * 0.19, w * 0.195, h * 0.22, 16, GL, GB, 2); tx(x, n, X + w * 0.02, h * 0.31, h * 0.105, c, D, 700); tx(x, l, X + w * 0.02, h * 0.375, h * 0.042, "#9cd4d6", T, 500); });
    rr(x, w * 0.13, h * 0.46, w * 0.5, h * 0.46, 16, GL, GB, 2);
    [0.6, 0.78, 0.7, 0.92, 0.82, 0.5].forEach((v, i) => { const g = x.createLinearGradient(0, h * 0.5, 0, h * 0.88); g.addColorStop(0, i === 3 ? GO : "#69f1f7"); g.addColorStop(1, i === 3 ? OR : "#097a8c"); rr(x, w * (0.165 + i * 0.077), h * (0.88 - v * 0.36), w * 0.047, h * v * 0.36, 8, g); });
    rr(x, w * 0.65, h * 0.46, w * 0.31, h * 0.46, 16, GL, GB, 2); UI.donut(x, w * 0.805, h * 0.69, h * 0.15, 0.86, "86%");
  },
  donut(x, cx, cy, r, v, s, c1 = CY, c2 = GO) {
    x.lineWidth = r * 0.32; x.lineCap = "butt"; const a = (f, t, c) => { x.strokeStyle = c; x.beginPath(); x.arc(cx, cy, r, f, t); x.stroke(); };
    a(0, 7, "#14545d"); a(-1.57, -1.57 + 6.283 * v, c1); a(-1.57 + 6.283 * v, -1.57 + 6.283 * Math.min(1, v + 0.09), c2); tx(x, s, cx, cy + r * 0.2, r * 0.56, "#fff", D, 700, "center");
  },
  sheet(x, w, h, o = {}) {
    bg(x, w, h, "#023f4c", "#012830"); rr(x, 0, 0, w, h * 0.13, 0, "#0a6775"); tx(x, o.t || "Attendance sheet", w * 0.035, h * 0.088, h * 0.06);
    const C = 7, R = 8, X0 = w * 0.03, Y0 = h * 0.17, cw = w * 0.94 / C, ch = h * 0.8 / R, r = rng(o.s || 5);
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const X = X0 + i * cw, Y = Y0 + j * ch, bad = o.bad && r() < 0.14 && j && i > 1;
      x.fillStyle = j === 0 ? "rgba(105,241,247,.22)" : bad ? "rgba(217,255,255,.75)" : j % 2 ? "rgba(105,241,247,.05)" : "rgba(105,241,247,.1)"; x.fillRect(X + 1.5, Y + 1.5, cw - 3, ch - 3);
      if (j && i === 0) bar(x, X + cw * 0.12, Y + ch * 0.4, cw * (0.5 + r() * 0.3), ch * 0.2, "#bff1f3"); else if (j === 0) bar(x, X + cw * 0.2, Y + ch * 0.4, cw * 0.5, ch * 0.22, "#ebfdfe"); else bar(x, X + cw * 0.28, Y + ch * 0.41, cw * (0.25 + r() * 0.25), ch * 0.18, bad ? "#fff" : "#4fb2bd");
    }
  },
  check(x, w, h, o = {}) {
    bg(x, w, h, "#044c5c", "#01272f"); tx(x, o.t || "Checklist", w * 0.09, h * 0.13, h * 0.075); const n = o.n || 6, b = h * 0.064;
    for (let i = 0; i < n; i++) {
      const y = h * (0.25 + i * 0.7 / n), d = i < (o.done ?? n - 1), l = (o.l || [])[i]; rr(x, w * 0.09, y - b / 2, b, b, 10, d ? "rgba(85,238,238,.18)" : "rgba(217,255,255,.15)", d ? "#55eeee" : OR, 4); if (d) tick(x, w * 0.09 + b / 2, y, h * 0.045);
      if (l) tx(x, l, w * 0.09 + h * 0.1, y + h * 0.02, h * 0.054, "#e6fbfc", T, 500); else bar(x, w * 0.09 + h * 0.1, y - h * 0.018, w * (0.36 + (i * 37 % 20) / 100), h * 0.034, "#cdf5f7");
    }
  },
  cal(x, w, h, o = {}) {
    bg(x, w, h, "#034f60", "#012d37"); rr(x, 0, 0, w, h * 0.2, 0, o.c || OF); tx(x, o.t || "Leave calendar", w * 0.07, h * 0.135, h * 0.085, "#fff"); const on = o.on || { 9: 1, 10: 1, 11: 1, 17: 2, 23: 1, 24: 1 };
    for (let i = 0; i < 35; i++) { const X = w * (0.055 + (i % 7) * 0.129), Y = h * (0.245 + Math.floor(i / 7) * 0.147), k = on[i]; rr(x, X, Y, w * 0.112, h * 0.122, 10, k === 1 ? "#0696ad" : k === 2 ? OF : "rgba(167,247,250,.1)"); if (i < 31) tx(x, String(i + 1), X + w * 0.056, Y + h * 0.083, h * 0.062, k ? "#fff" : "#bfedef", T, 600, "center"); }
  },
  slip(x, w, h) {
    bg(x, w, h, "#0f5863", "#012b35"); tx(x, "PAYSLIP", w * 0.08, h * 0.1, h * 0.04, GO, M, 600); tx(x, "November", w * 0.08, h * 0.17, h * 0.062); rr(x, w * 0.8, h * 0.06, w * 0.12, w * 0.12, 14, OR);
    [["Basic salary", "100,000", 0], ["Overtime", "5,860", 0], ["EPF 8%", "\u2212 8,000", 1], ["APIT", "0", 0]].forEach(([a, b, n], i) => { const y = h * (0.3 + i * 0.105); tx(x, a, w * 0.08, y, h * 0.044, "#bfeaec", T, 500); tx(x, b, w * 0.92, y, h * 0.044, n ? "#d9ffff" : "#f0fefe", M, 500, "right"); x.fillStyle = "rgba(167,247,250,.18)"; x.fillRect(w * 0.08, y + h * 0.035, w * 0.84, 2); });
    rr(x, w * 0.08, h * 0.75, w * 0.84, h * 0.16, 18, "#00171c", OR, 3); tx(x, "NET PAY", w * 0.13, h * 0.845, h * 0.034, "#9cd4d6", M, 500); tx(x, "97,860", w * 0.87, h * 0.852, h * 0.066, "#fff", D, 700, "right");
  },
  time(x, w, h) {
    bg(x, w, h, "#034f60", "#012d37"); tx(x, "Timesheet", w * 0.06, h * 0.13, h * 0.08); const r = [0.62, 0.66, 0.6, 0.64, 0.5], ot = [0.16, 0, 0.22, 0.1, 0.28];
    "MTWTF".split("").forEach((d, i) => { const y = h * (0.25 + i * 0.14); tx(x, d, w * 0.06, y + h * 0.065, h * 0.06, "#a9e1e3", M, 600); rr(x, w * 0.16, y, w * r[i], h * 0.085, 10, "#11b4cd"); if (ot[i]) rr(x, w * (0.165 + r[i]), y, w * ot[i], h * 0.085, 10, OR); });
  },
  math(x, w, h) {
    bg(x, w, h, "#034f60", "#012d37"); tx(x, "Take-home salary", w * 0.06, h * 0.13, h * 0.075); UI.donut(x, w * 0.27, h * 0.57, h * 0.22, 0.83, "92%");
    [["Income", 0.4, CY], ["EPF", 0.14, GO], ["APIT", 0.08, OR], ["Net", 0.34, "#55eeee"]].forEach(([l, v, c], i) => { const X = w * (0.54 + i * 0.108); rr(x, X, h * (0.82 - v * 1.4), w * 0.075, h * v * 1.4, 10, c); tx(x, l, X + w * 0.037, h * 0.9, h * 0.042, "#cdf5f7", T, 500, "center"); });
  },
  match(x, w, h) {
    bg(x, w, h); prints(x, w * 0.27, h * 0.52, h * 0.3, "#69f1f7", 8, 8); prints(x, w * 0.7, h * 0.52, h * 0.3, "#55eeee", 8, 8); tx(x, "Match", w * 0.5, h * 0.12, h * 0.085, "#ebfdfe", D, 700, "center"); x.strokeStyle = x.fillStyle = GO; x.lineWidth = 3;
    for (const [a, b] of [[-0.3, 0.4], [0.25, 0.1], [-0.1, -0.35], [0.4, -0.2]]) { const X = a * h * 0.3, Y = h * 0.52 - b * h * 0.3; x.beginPath(); x.moveTo(w * 0.27 + X, Y); x.lineTo(w * 0.7 + X, Y); x.stroke(); for (const k of [0.27, 0.7]) { x.beginPath(); x.arc(w * k + X, Y, 9, 0, 7); x.fill(); } }
  },
  records(x, w, h) {
    bg(x, w, h, "#034f60", "#012d37"); tx(x, "Employee records", w * 0.06, h * 0.13, h * 0.075);
    for (let i = 0; i < 4; i++) {
      const y = h * (0.21 + i * 0.185); rr(x, w * 0.06, y, w * 0.88, h * 0.15, 16, GL, GB, 2); x.fillStyle = i % 2 ? OR : CY; x.beginPath(); x.arc(w * 0.13, y + h * 0.075, h * 0.045, 0, 7); x.fill(); bar(x, w * 0.2, y + h * 0.04, w * 0.3, h * 0.028, "#dffafb");
      x.fillStyle = "#4f9ca5"; for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(w * (0.21 + k * 0.026), y + h * 0.105, h * 0.011, 0, 7); x.fill(); }
      rr(x, w * 0.84, y + h * 0.065, w * 0.05, h * 0.05, 6, GO); x.strokeStyle = GO; x.lineWidth = 5; x.beginPath(); x.arc(w * 0.865, y + h * 0.062, w * 0.016, Math.PI, 0); x.stroke();
    }
  },
  map(x, w, h) {
    bg(x, w, h, "#005062", "#002831"); x.strokeStyle = "#177e8d"; x.lineWidth = w * 0.05; for (const [a, b] of [[[0, 0.25], [1, 0.42]], [[0.3, 0], [0.42, 1]], [[0, 0.75], [1, 0.62]], [[0.8, 0], [0.68, 1]]]) { x.beginPath(); x.moveTo(a[0] * w, a[1] * h); x.lineTo(b[0] * w, b[1] * h); x.stroke(); }
    x.strokeStyle = OR; x.lineWidth = w * 0.028; x.setLineDash([w * 0.05, w * 0.035]); x.beginPath(); x.moveTo(w * 0.36, h * 0.78); x.lineTo(w * 0.41, h * 0.68); x.lineTo(w * 0.7, h * 0.64); x.lineTo(w * 0.75, h * 0.4); x.stroke(); x.setLineDash([]);
    x.fillStyle = "rgba(35,217,237,.25)"; x.beginPath(); x.arc(w * 0.75, h * 0.38, w * 0.17, 0, 7); x.fill(); x.fillStyle = OR; x.beginPath(); x.arc(w * 0.75, h * 0.38, w * 0.06, 0, 7); x.fill();
    rr(x, w * 0.07, h * 0.8, w * 0.86, h * 0.15, 26, "#00191e", "#55eeee", 4); tick(x, w * 0.2, h * 0.875, w * 0.09); tx(x, "Checked in", w * 0.31, h * 0.89, w * 0.085);
  },
  app(x, w, h) {
    bg(x, w, h, "#044c5c", "#01222a"); tx(x, "Check in", w * 0.1, h * 0.12, w * 0.11); x.strokeStyle = CY; x.lineWidth = w * 0.03; x.beginPath(); x.arc(w / 2, h * 0.4, w * 0.3, 0, 7); x.stroke(); prints(x, w / 2, h * 0.4, w * 0.2, ICE, w * 0.02, 5);
    rr(x, w * 0.1, h * 0.68, w * 0.8, h * 0.1, 22, OF); tx(x, "08:24", w / 2, h * 0.747, w * 0.1, "#fff", D, 700, "center"); for (let i = 0; i < 2; i++) bar(x, w * 0.1, h * (0.83 + i * 0.05), w * (0.7 - i * 0.2), h * 0.02, "#297d8a");
  },
  cost(x, w, h) {
    bg(x, w, h, "#10626e", "#023540"); tx(x, "Budget", w * 0.08, h * 0.13, h * 0.085); [0.5, 0.36, 0.44, 0.3].forEach((v, i) => { const y = h * (0.26 + i * 0.13); bar(x, w * 0.08, y, w * v, h * 0.035, "#cdf5f7"); bar(x, w * 0.72, y, w * 0.18, h * 0.035, GO); x.fillStyle = "rgba(167,247,250,.2)"; x.fillRect(w * 0.08, y + h * 0.075, w * 0.84, 2); });
    rr(x, w * 0.08, h * 0.79, w * 0.84, h * 0.12, 14, OF); tx(x, "Total", w * 0.13, h * 0.875, h * 0.07, "#fff");
  },
  pay(x, w, h) {
    bg(x, w, h); tx(x, "Payroll", w * 0.06, h * 0.14, h * 0.085); tx(x, "Ready", w * 0.94, h * 0.14, h * 0.06, "#55eeee", T, 600, "right");
    ["EPF", "ETF", "APIT", "Overtime"].forEach((l, i) => { const X = w * (0.06 + (i % 2) * 0.45), Y = h * (0.22 + (i >> 1) * 0.27); rr(x, X, Y, w * 0.42, h * 0.23, 18, GL, GB, 2); tx(x, l, X + w * 0.03, Y + h * 0.135, h * 0.068, "#ebfdfe", T, 600); tick(x, X + w * 0.36, Y + h * 0.115, h * 0.075); });
    rr(x, w * 0.06, h * 0.79, w * 0.87, h * 0.13, 16, OF); tx(x, "Bank file", w * 0.5, h * 0.878, h * 0.065, "#fff", D, 650, "center");
  },
  org(x, w, h) { bg(x, w, h); x.fillStyle = CY; x.beginPath(); x.arc(w / 2, h * 0.34, h * 0.13, 0, 7); x.fill(); x.beginPath(); x.ellipse(w / 2, h * 0.78, h * 0.25, h * 0.2, 0, Math.PI, 0); x.fill(); },
  leave(x, w, h) { bg(x, w, h); tx(x, "Leave", w * 0.1, h * 0.22, h * 0.14); [0.8, 0.55, 0.68].forEach((v, i) => { bar(x, w * 0.1, h * (0.38 + i * 0.17), w * 0.8, h * 0.06, "#14545d"); bar(x, w * 0.1, h * (0.38 + i * 0.17), w * 0.8 * v, h * 0.06, i === 1 ? OR : CY); }); }
};

/* ---------------------------------------------------------------- props (standing on y = 0) */
/* anything with words on it stays just under the glow, so the letters keep clean edges */
const READ = 0.62, plain = (o) => { const m = new THREE.MeshBasicMaterial(o); m.color.setScalar(READ); return m; };
const screenMat = (fn, w, h, o, k = 1.06) => { const m = new THREE.MeshBasicMaterial({ map: paint(Math.round(w * 170), Math.round(h * 170), (x, a, b) => UI[fn](x, a, b, o)) }); m.color.setScalar(k * READ); return m; };
const flat = (w, h, mat) => new Mesh(new THREE.PlaneGeometry(w, h), mat);
const board = (w, h, fn, o, frame = "#074857") => grp(put(new Mesh(slab(w + 0.28, h + 0.28, 0.24, 0.28, 0.05), std(frame, 0.3, 0.8)), 0, h / 2 + 0.14, 0), put(flat(w, h, screenMat(fn, w, h, o)), 0, h / 2 + 0.14, 0.125));
const paper = (w, d, fn, o) => grp(put(box(w + 0.12, d + 0.12, 0.08, std("#165f6a", 0.6, 0.1), 0.03), 0, 0.04, 0, 0, 1, -Math.PI / 2), put(flat(w, d, screenMat(fn, w, d, o, 0.95)), 0, 0.09, 0, 0, 1, -Math.PI / 2));
function laptop(fn = "dash", o) {
  const metal = std("#5d878c", 0.3, 0.95), keys = new THREE.MeshBasicMaterial({ map: paint(840, 300, (x, w, h) => { x.fillStyle = "#031c21"; x.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) rr(x, 8 + i * 59.4, 8 + j * 58, 51, 48, 8, "#093f4b"); }) });
  const lid = grp(put(box(6.4, 4.2, 0.16, metal, 0.07), 0, 2.1, -0.04), put(flat(6.1, 3.85, screenMat(fn, 6.1, 3.85, o, 1.12)), 0, 2.12, 0.06));
  return grp(put(box(6.4, 4.3, 0.2, metal, 0.08), 0, 0.12, 0, 0, 1, -Math.PI / 2), put(flat(5.6, 2, keys), 0, 0.235, -0.75, 0, 1, -Math.PI / 2), put(lid, 0, 0.2, -2.1, 0, 1, -0.28));
}
function device(ok, stand = true, size = 10, y = 2.5) {
  const t = terminal(ENV); t.state(ok, 0, 1); put(t, 0, y, 0, 0, size, -0.08);
  return stand ? grp(t, put(box(2.2, 0.3, 1.8, std("#073640", 0.35, 0.8), 0.1), 0, 0.15, -0.1), put(box(0.8, 2, 0.3, std("#073640", 0.35, 0.8), 0.1), 0, 1, -0.4)) : grp(t);
}
function clock(hh, mm, r = 2, rim = CY) {
  const face = plain({ map: paint(640, 640, (x) => {
    bg(x, 640, 640, "#0f5965", "#00242c"); x.translate(320, 320); for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); rr(x, -(i % 5 ? 2 : 6), -300, i % 5 ? 4 : 12, i % 5 ? 14 : 38, 3, i % 5 ? "#4fb2bd" : "#ebfdfe"); x.restore(); }
    const hd = (a, l, w, c) => { x.save(); x.rotate(a); rr(x, -w / 2, -l, w, l + 30, w / 2, c); x.restore(); }; hd((hh % 12 + mm / 60) * Math.PI / 6, 160, 24, "#ebfdfe"); hd(mm * Math.PI / 30, 240, 16, OR); x.fillStyle = OR; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill();
  }) });
  return grp(new Mesh(new THREE.TorusGeometry(r, r * 0.09, 20, 90), std("#7facb1", 0.22, 1)), put(cyl(r, r, 0.4, std("#03333d", 0.4, 0.7), 72), 0, 0, 0, 0, 1, Math.PI / 2), put(new Mesh(new THREE.CircleGeometry(r * 0.94, 72), face), 0, 0, 0.22), new Mesh(new THREE.TorusGeometry(r * 1.13, 0.035, 10, 90), glow(rim, 1.7)));
}
const calendar = (w = 4.4, h = 3.9, o) => { const g = board(w, h, "cal", o); for (const s of [-0.3, 0.3]) g.add(put(new Mesh(new THREE.TorusGeometry(0.22, 0.06, 12, 30), std("#cfebec", 0.2, 1)), s * w, h + 0.28, 0.05, Math.PI / 2)); return g; };
const coins = (n, r = 0.62) => { const g = new Group(), m = std("#49b9c2", 0.38, 0.3), R = rng(n); for (let i = 0; i < n; i++) g.add(put(cyl(r, r, 0.15, m, 44), (R() - 0.5) * 0.08, 0.09 + i * 0.17, (R() - 0.5) * 0.08)); return g; };
const calc = () => grp(put(box(2.1, 3, 0.35, std("#05414e", 0.4, 0.6), 0.12), 0, 0.2, 0, 0, 1, -Math.PI / 2), put(flat(1.85, 2.75, plain({ map: paint(370, 550, (x, w) => { x.fillStyle = "#042f39"; x.fillRect(0, 0, w, 550); rr(x, 20, 22, 330, 110, 14, "#bff9fb"); tx(x, "97,860", 332, 102, 70, "#00262f", M, 600, "right"); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) rr(x, 20 + i * 84, 156 + j * 96, 74, 80, 14, i === 3 ? OR : "#16606b"); }) })), 0, 0.385, 0, 0, 1, -Math.PI / 2));
const phone = (fn = "app") => grp(new Mesh(slab(2.1, 4.3, 0.2, 0.32, 0.05, 10), std("#052026", 0.25, 0.9)), put(flat(1.92, 4.1, screenMat(fn, 1.92, 4.1, {}, 1.12)), 0, 0, 0.108));
const pin = () => { const m = std(OR, 0.3, 0.25, { emissive: new Color("#2f9ca6"), emissiveIntensity: 0.6 }); return grp(put(new Mesh(new THREE.SphereGeometry(0.8, 36, 24), m), 0, 2.3, 0), put(new Mesh(new THREE.ConeGeometry(0.7, 1.9, 40, 1, true), m), 0, 1.03, 0, 0, 1, Math.PI), put(new Mesh(new THREE.SphereGeometry(0.34, 24, 16), glow("#f2ffff", 1.4)), 0, 2.36, 0.56)); };
function shield() {
  const s = new THREE.Shape(); s.moveTo(0, 2.6); s.bezierCurveTo(0.8, 2.2, 1.5, 2, 2.1, 1.95); s.bezierCurveTo(2.2, -0.4, 1.4, -1.9, 0, -2.6); s.bezierCurveTo(-1.4, -1.9, -2.2, -0.4, -2.1, 1.95); s.bezierCurveTo(-1.5, 2, -0.8, 2.2, 0, 2.6);
  const edge = new Lines(1).add(s.getPoints(24).map((p) => [p.x * 1.07, p.y * 1.07, 0.52]), col(ICE, 1), true).build({ uWidth: 0.09, uMin: 1.2 });
  return grp(new Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 4 }), std("#097c8e", 0.25, 0.7, { emissive: new Color("#004453"), emissiveIntensity: 0.8 })), edge,
    put(box(1.7, 1.35, 0.4, std(OR, 0.3, 0.4, { emissive: new Color("#2f9ca6"), emissiveIntensity: 0.5 }), 0.12), 0, -0.4, 0.75), put(new Mesh(new THREE.TorusGeometry(0.52, 0.13, 14, 40, Math.PI), std("#e8f9fa", 0.2, 1)), 0, 0.28, 0.75), put(cyl(0.16, 0.16, 0.1, glow("#ffffff", 1.1)), 0, -0.4, 1, 0, 1, Math.PI / 2));
}
function book() {
  const g = grp(put(box(6.3, 4.1, 0.1, std("#0f7a88", 0.6, 0.1), 0.04), 0, 0.02, 0, 0, 1, -Math.PI / 2));
  for (const s of [-1, 1]) {
    const map = paint(600, 780, (x, w, h) => {
      x.fillStyle = "#9fd0d2"; x.fillRect(0, 0, w, h); x.strokeStyle = "#498d98"; x.lineWidth = 3; for (let i = 0; i < 13; i++) { x.beginPath(); x.moveTo(30, 90 + i * 52); x.lineTo(570, 90 + i * 52); x.stroke(); } for (const a of [190, 320, 450]) { x.beginPath(); x.moveTo(a, 40); x.lineTo(a, 720); x.stroke(); }
      const r = rng(s + 3); x.strokeStyle = "#013e4b"; x.lineWidth = 5; x.lineCap = "round"; for (let i = 0; i < 11; i++) for (const a of [40, 205, 335, 465]) { if (r() < 0.2) continue; x.beginPath(); let X = a, Y = 78 + i * 52; x.moveTo(X, Y); for (let k = 0; k < 7; k++) { X += 9 + r() * 5; x.lineTo(X, Y + (r() - 0.5) * 26); } x.stroke(); }
    });
    g.add(put(box(3, 3.9, 0.3, std("#7fb0b5", 0.8, 0), 0.04), s * 1.5, 0.18, 0, 0, 1, -Math.PI / 2), put(flat(3, 3.9, new THREE.MeshStandardMaterial({ roughness: 0.8, map })), s * 1.5, 0.345, 0, 0, 1, -Math.PI / 2));
  }
  const pen = grp(cyl(0.1, 0.1, 2.6, std(OR, 0.3, 0.5)), put(new Mesh(new THREE.ConeGeometry(0.1, 0.35, 20), std("#e8f9fa", 0.2, 1)), 0, -1.45, 0, 0, 1, Math.PI));
  g.add(put(pen, 1.6, 0.5, 0.3, 0.6, 1, 0, 1.5)); return g;
}
function rack(u = 6, w = 4.2) {
  const g = grp(put(box(w + 0.5, u * 1.15 + 0.5, 3.2, std("#042830", 0.4, 0.8), 0.12), 0, u * 0.575 + 0.25, 0));
  for (let i = 0; i < u; i++) { const y = 0.85 + i * 1.15; g.add(put(box(w, 0.95, 0.2, std("#125863", 0.35, 0.85), 0.05), 0, y, 1.62), put(box(1.6, 0.08, 0.05, glow(i % 3 === 1 ? OR : CY, 2), 0.02), -0.9, y, 1.75)); for (let k = 0; k < 4; k++) g.add(put(cyl(0.07, 0.07, 0.05, glow(k === 2 ? GO : "#55eeee", 1.6), 16), 0.8 + k * 0.3, y, 1.74, 0, 1, Math.PI / 2)); }
  return g;
}
function cloud() {
  const g = new Group(), R = rng(8), B = [[0, 1.2, 0, 2.3], [-2.4, 0.2, 0, 1.6], [2.5, 0.3, 0, 1.75], [-1.1, 1.9, -0.4, 1.5], [1.3, 2.1, 0, 1.6]], P = [];
  while (P.length < 620) { const b = B[R() * 5 | 0], z = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - z * z), p = [b[0] + b[3] * q * Math.cos(a), b[1] + b[3] * z, b[2] + b[3] * q * Math.sin(a)]; if (p[1] < -0.9 || B.some((o) => o !== b && Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) < o[3] - 0.03)) continue; P.push(p); }
  const L = new Lines(2); P.forEach((p, i) => { const n = []; for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(p[0] - P[j][0], p[1] - P[j][1], p[2] - P[j][2]); if (d < 0.75) n.push([d, P[j]]); } n.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, o]) => L.add([p, o], col(CY, 0.6))); });
  g.add(L.build({ uWidth: 0.022, uMin: 1 }), glows(P.map((p) => [...p, 0.075, col(R() < 0.1 ? OR : ICE, 1)]), { min: 2, max: 18 }));
  const m = new THREE.MeshStandardMaterial({ color: "#095864", roughness: 0.5, transparent: true, opacity: 0.35, depthWrite: false }); B.forEach((b) => g.add(put(new Mesh(new THREE.SphereGeometry(b[3] * 0.96, 32, 24), m), b[0], b[1], b[2]))); return g;
}
function print3d(s = 4, c = CY) {
  const L = new Lines(3);
  for (let i = 1; i <= 11; i++) { let run = []; const fl = () => { if (run.length > 2) L.add(run, i % 5 === 3 ? col(OR, 1) : col(c, 0.95)); run = []; }; for (const [x, y] of ridgeArch(i * 0.088)) { if ((x / 0.95) ** 2 + (y / 1.15) ** 2 > 1) { fl(); continue; } run.push([x * s, y * s, 0]); } fl(); }
  return L.build({ uWidth: s * 0.034, uMin: 1.4, uMax: 60 });
}
const sewing = () => { const a = std("#9ccdcf", 0.28, 0.35), b = std("#0e545f", 0.35, 0.6), m = std("#e8f9fa", 0.2, 1); return grp(put(box(5, 2.1, 0.5, b, 0.12), 0, 0.28, 0, 0, 1, -Math.PI / 2), put(box(1.2, 2.9, 1.3, a, 0.2), 1.7, 1.8, 0), put(box(4.4, 1.05, 1.15, a, 0.22), 0.1, 3.1, 0), put(box(1.05, 1.5, 1.1, a, 0.2), -1.6, 2.6, 0), put(cyl(0.05, 0.05, 1.2, m), -1.6, 1.4, 0), put(box(0.7, 0.5, 0.08, m, 0.03), -1.6, 0.6, 0, 0, 1, -Math.PI / 2), put(cyl(0.75, 0.75, 0.3, std("#033b48", 0.3, 0.8)), 2.6, 3.1, 0, 0, 1, 0, Math.PI / 2), put(cyl(0.34, 0.34, 0.7, std(OR, 0.6, 0)), 0.9, 4.05, 0), put(box(1.4, 0.1, 0.05, glow(CY, 1.8), 0.02), -0.1, 3.1, 0.6)); };
const card = () => grp(new Mesh(slab(3, 1.9, 0.1, 0.18, 0.03), std("#097c8e", 0.3, 0.4)), put(flat(2.86, 1.76, new THREE.MeshBasicMaterial({ map: paint(572, 352, (x, w, h) => { bg(x, w, h, "#0d9eb5", "#004655"); rr(x, 36, 120, 84, 66, 10, GO); x.strokeStyle = "#ebfdfe"; x.lineWidth = 11; x.lineCap = "round"; for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(400, 130, i * 30, -0.8, 0.8); x.stroke(); } bar(x, 36, 250, 260, 22, "#ebfdfe"); bar(x, 36, 292, 160, 18, "#9be7ea"); }) })), 0, 0, 0.056));
function shelves() {
  const g = new Group(), R = rng(17), w = std("#043d4a", 0.5, 0.4), C = ["#076978", "#0c8496", "#22a5b3", "#004c5d", "#7fd6da", "#3b8e9b"].map((c) => std(c, 0.55, 0.1));
  for (let j = 0; j < 4; j++) { g.add(put(box(34, 0.25, 2.6, w, 0.06), 0, j * 3.1, 0), put(box(34, 0.05, 0.06, glow(j % 2 ? CY : GO, 1.3), 0.02), 0, j * 3.1 - 0.16, 1.3)); for (let x = -16.5; x < 16.5;) { const a = 0.7 + R() * 1.1, b = 0.9 + R() * 1.5; if (R() < 0.86) g.add(put(R() < 0.3 ? cyl(a * 0.42, a * 0.42, b, C[R() * 6 | 0], 28) : box(a, b, 1.3, C[R() * 6 | 0], 0.07), x + a / 2, j * 3.1 + 0.13 + b / 2, 0.2)); x += a + 0.16; } }
  return g;
}
const link = (a, b, c = CY, sag = 0, k = 0.9) => { const o = []; for (let i = 0; i <= 30; i++) { const t = i / 30; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]); } return new Lines(a[0] * 10 | 0).add(o, col(c, k)).build({ uWidth: 0.07, uMin: 1.4, uPulse: 0.8, uPeriod: 5 }); };
const coil = () => { const g = new Group(), m = std("#077586", 0.55, 0.1); for (let i = 0; i < 5; i++) g.add(put(new Mesh(new THREE.TorusGeometry(1.2 - (i % 2) * 0.12, 0.11, 14, 60), m), (i % 2) * 0.05, 0.13 + i * 0.17, 0, 0, 1, Math.PI / 2)); return g; };
const driver = () => grp(cyl(0.28, 0.24, 1.7, std(OR, 0.4, 0.1)), put(cyl(0.085, 0.085, 2.2, std("#cfebec", 0.2, 1)), 0, -1.9, 0));

/* keypad terminal for the "fingerprint machine" picture */
function keypadMachine() {
  const g = grp(new Mesh(slab(6.2, 5, 1.1, 0.6, 0.18, 12), std("#0a3843", 0.36, 0.5)), put(box(5.9, 4.7, 0.1, std("#031f26", 0.2, 0.5), 0.04), 0, 0, 0.53));
  g.add(put(flat(2.7, 1.8, plain({ map: paint(810, 540, (x, w, h) => { bg(x, w, h, "#0f7180", "#002932"); tx(x, "08:24", w * 0.07, h * 0.33, 130, "#fff", D, 700); tx(x, "Place finger", w * 0.07, h * 0.86, 58, "#bdf9fc", T, 500); prints(x, w * 0.77, h * 0.5, h * 0.3, "#69f1f7", 11, 6); }) })), -1.35, 1.2, 0.6));
  const k = std("#28616a", 0.45, 0.3); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.add(put(box(0.58, 0.4, 0.16, i === 3 ? std(j === 3 ? OR : "#14899b", 0.4, 0.2) : k, 0.06), -2.4 + i * 0.7, -0.3 - j * 0.53, 0.66));
  g.add(put(flat(2.8, 2.12, plain({ transparent: true, map: paint(800, 606, (x) => { "1,2,3,\u25b2,4,5,6,\u25bc,7,8,9,\u25c4,*,0,#,OK".split(",").forEach((c, i) => tx(x, c, 100 + (i % 4) * 200, 76 + (i >> 2) * 151.5 + 24, c.length > 1 ? 56 : 72, "#f1fefe", T, 600, "center")); }) })), -1.35, -1.095, 0.755));
  g.add(put(box(2, 2.9, 0.12, std("#052229", 0.3, 0.7), 0.05), 1.75, -0.35, 0.6), put(new Mesh(slab(1.35, 1.85, 0.1, 0.24, 0.03), glow("#06b4cf", 1.15)), 1.75, -0.35, 0.66), put(print3d(0.62, "#ebfdfe"), 1.75, -0.45, 0.74), put(box(1.5, 0.1, 0.06, glow(OR, 2.2), 0.03), 1.75, 1.6, 0.62));
  return g;
}

/* ---------------------------------------------------------------- the studio: night office, polished surface */
function studio(o = {}) {
  const S = new THREE.Scene(), g = new Group(); S.add(g); S.g = g;
  S.add(new THREE.HemisphereLight("#a0f6fa", "#052026", 0.75));
  for (const [c, k, x, y, z] of [["#e5fdfe", 2.3, -9, 14, 18], ["#8fe9ec", 1.7, 17, 8, -9], [CY, 2.1, -17, 9, -9]]) { const d = new THREE.DirectionalLight(c, k); d.position.set(x, y, z); S.add(d); }
  const z = -17, wallOn = o.back === "wall";
  const tex = paint(1800, 680, (x, w, h) => {
    const r = rng(o.seed || 4), q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#00181d"); q.addColorStop(0.55, "#003e4c"); q.addColorStop(0.82, "#0a515c"); q.addColorStop(1, "#002730"); x.fillStyle = q; x.fillRect(0, 0, w, h);
    if (wallOn) { for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(0,18,23,${0.42 + 0.2 * r()})`; x.fillRect(i * w / 90, 0, w / 200, h); } return; }
    for (let i = 0; i < 70; i++) { const H = 60 + r() * 260, q2 = r(); x.fillStyle = `rgba(0,${28 + q2 * 30 | 0},${35 + q2 * 34 | 0},.9)`; x.fillRect(r() * w, h * 0.84 - H, 30 + r() * 60, H); }
    for (let i = 0; i < 300; i++) { const X = r() * w, Y = h * (0.4 + r() * 0.44), R2 = 3 + r() * 11, c = r() < 0.42 ? "214,255,255" : "70,220,232", p = x.createRadialGradient(X, Y, 0, X, Y, R2); p.addColorStop(0, `rgba(${c},${0.35 + r() * 0.45})`); p.addColorStop(0.7, `rgba(${c},.2)`); p.addColorStop(1, `rgba(${c},0)`); x.fillStyle = p; x.beginPath(); x.arc(X, Y, R2, 0, 7); x.fill(); }
    x.fillStyle = "#001a20"; for (let i = 0; i <= 9; i++) x.fillRect(i * w / 9 - 5, 0, 10, h); x.fillRect(0, h * 0.3, w, 7);
  });
  g.add(put(flat(90, 34, new THREE.MeshBasicMaterial({ map: tex })), 0, 11, z), put(box(70, 0.1, 0.1, glow(CY, 1.5), 0.04), 0, wallOn ? 14.5 : 0.1, z + 0.4));
  if (wallOn) for (const [x, c] of [[-13, CY], [13.5, OR]]) g.add(put(box(0.14, 30, 0.1, glow(c, 1.9), 0.04), x, 8, z + 0.3));
  const fl = flat(120, 80, new THREE.ShaderMaterial({ transparent: true, vertexShader: "varying vec3 p,v; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec3 p,v; void main(){ float f=pow(1.-abs(normalize(v).y),2.); vec3 c=mix(vec3(.003,.046,.055),vec3(.001,.016,.020),smoothstep(2.,30.,length(p.xz))); gl_FragColor=vec4(c,mix(.94,.74,f)); }" }));
  put(fl, 0, 0, 10, 0, 1, -Math.PI / 2); fl.renderOrder = 1; S.add(fl);
  const soft = paint(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(0,0,0,.85)"); q.addColorStop(0.5, "rgba(0,0,0,.45)"); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  /* place a prop (x, y, z, turn, scale, tilt) and give it a contact shadow when it stands on the surface */
  S.put = (obj, ...p) => {
    const holder = p.length ? put(grp(obj), ...p) : obj; g.add(holder); holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(holder), w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    if (b.min.y < 0.6 && b.min.y > -1 && w < 14) { const m = flat(w * 1.45 + 0.6, d * 1.6 + 0.8, new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })); put(m, (b.max.x + b.min.x) / 2, 0.012, (b.max.z + b.min.z) / 2, 0, 1, -Math.PI / 2); m.renderOrder = 2; S.add(m); }
    return holder;
  };
  S.cam = o.cam || [0, 5.2, 23, 0, 3.6, 0]; S.fov = o.fov || 28; return S;
}

/* ---------------------------------------------------------------- the pictures */
const C1 = "#086474", C2 = "#a3c6c9", C3 = "#134b55", C4 = "#2c7f8b";
export const COVERS = {
  "blog-access-control"() {
    const s = studio({ back: "wall", cam: [0, 5.2, 21, 0.2, 4.3, 0] }), fr = std("#216069", 0.3, 0.9), gl = new THREE.MeshBasicMaterial({ color: "#2bc3d4", transparent: true, opacity: 0.17, depthWrite: false });
    s.put(grp(put(box(6.6, 0.3, 0.5, fr), 0, 12.2, 0), put(box(0.3, 12.3, 0.5, fr), -3.3, 6.1, 0), put(box(0.3, 12.3, 0.5, fr), 3.3, 6.1, 0), put(box(6.2, 11.9, 0.12, gl, 0.04), 0, 6, 0), put(box(0.16, 3.4, 0.3, std("#e8f9fa", 0.2, 1), 0.06), 2.6, 5.4, 0.45), put(box(6.2, 0.07, 0.07, glow(CY, 1.8), 0.02), 0, 11.95, 0.3)), -5.4, 0, -4, 0.22);
    s.put(shield(), -5.7, 6.6, -3.2, 0.22, 0.72); s.put(device(true, false, 13, 0), 1.2, 4.6, 0, -0.16);
    s.put(person({ cloth: C2, sit: false, look: [-0.3, 0.1], R: [0.2, 13.9, 5] }), 7.5, -9.3, 1.6, -1.2); s.put(card(), 2.75, 4.65, 1.7, -0.35, 0.62, 0, 0.1); return s;
  },
  "blog-attendance-sheet-excel"() { const s = studio({ cam: [0, 6.6, 22, 0, 3, 0] }); s.put(seated({ cloth: C1, hair: "long", look: [0.45, 0.28], R: [2.2, 7.6, 4.4] }, -4.6, -3.6, 0.3)); s.put(board(9, 6, "sheet"), 4.1, 0.3, -2, -0.22, 1, -0.06); s.put(book(), -3.9, 0, 3.4, 0.25, 0.92); return s; },
  "blog-biometric-data-privacy"() { const s = studio({ back: "wall", cam: [0, 6.2, 22.5, 0, 3.4, 0] }); s.put(seated({ cloth: "#084552", look: [0.5, 0.15], R: [2.4, 7.7, 4] }, -5.8, -3.4, 0.35)); s.put(board(7.4, 5.4, "records"), 1.8, 0.2, -2.6, -0.12, 1, -0.05); s.put(shield(), 4.3, 1.75, 1, -0.2, 0.56); s.put(device(true), 7.7, 0, 1.2, -0.4, 0.92); return s; },
  "blog-choose-fingerprint-machine"() {
    const s = studio({ back: "wall", cam: [0, 5.6, 21, 0, 3.2, 0] }), ped = (h, c) => grp(put(cyl(2.4, 2.6, h, std("#05414e", 0.3, 0.7), 64), 0, h / 2, 0), put(new Mesh(new THREE.TorusGeometry(2.42, 0.05, 10, 80), glow(c, 2)), 0, h, 0, 0, 1, Math.PI / 2));
    s.put(ped(0.9, CY), -6.4, 0, -0.8); s.put(ped(1.9, OR), 0, 0, -1.4); s.put(ped(0.9, CY), 6.4, 0, -0.8); s.put(keypadMachine(), -6.4, 2.75, -0.6, 0.35, 0.66, -0.12); s.put(device(true), 0, 1.9, -1.2, 0, 1.12); s.put(device(false), 6.4, 0.9, -0.6, -0.35, 0.8); return s;
  },
  "blog-cloud-vs-onpremise"() { const s = studio({ back: "wall", cam: [0, 5.8, 22, 0, 4.2, 0] }); s.put(cloud(), -5.2, 4.6, -0.5, 0, 1.15); s.put(rack(6), 5.6, 0, -1.2, -0.35, 0.98); s.put(laptop("dash"), -5, 0, 3.4, 0.28, 0.72); for (const [y, c] of [[3.2, CY], [4.4, OR], [5.6, ICE]]) s.put(link([-1.6, y + 0.4, 0], [3.4, y - 0.5, 0.2], c, 0.7)); return s; },
  "blog-fingerprint-system-cost"() { const s = studio({ cam: [0, 8.4, 20, 0.2, 1.9, 0] }); s.put(device(false), -4.4, 0, -1.4, 0.35, 1.16); s.put(paper(4.6, 5.8, "cost"), 2.2, 0, 0.6, -0.22); s.put(coil(), 6.9, 0, -0.8, 0, 1.25); s.put(driver(), -0.6, 0.32, 4.1, 0, 1, 0, 1.35); s.put(coins(7), 5.6, 0, 3); s.put(coins(4), 7, 0, 3.3); s.put(calc(), -5, 0, 4.2, 0.3, 0.82); return s; },
  "blog-fingerprint-vs-face"() {
    const s = studio({ back: "wall", cam: [0, 5.4, 22, 0, 4.4, 0] }), R2 = rng(4), P = [], p = person({ sit: false, look: [-0.12, 0], L: [-2, 8, 1], R: [2, 8, 1] }), a = p.geometry.getAttribute("position"); s.put(print3d(3.6), -5.5, 4.5, 0.4, 0.16);
    for (let i = 0; i < a.count; i++) if (a.getY(i) > 13 && R2() < 0.75) P.push([a.getX(i), a.getY(i), a.getZ(i), 0.028, col(R2() < 0.05 ? OR : R2() < 0.4 ? ICE : CY, 0.95)]);
    s.put(grp(glows(P, { min: 1.8, max: 12 }), new Mesh(p.geometry, std("#003946", 0.4, 0.3))), 5.4, -25.4, -0.6, -0.28, 1.95);
    const f = new Lines(5), b = 3.2, t = 0; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.add([[x * b, t + y * b * 1.1 - y * 1.2, 0], [x * b, t + y * b * 1.1, 0], [x * b - x * 1.2, t + y * b * 1.1, 0]], col(OR, 1.1)); f.add([[-b * 0.95, 0.3, 0], [b * 0.95, 0.3, 0]], col(ICE, 1.1));
    s.put(f.build({ uWidth: 0.11, uMin: 1.5 }), 5.1, 4.8, 3); s.put(box(0.06, 9.4, 0.06, glow(ICE, 1.2), 0.02), 0, 4.8, 0); return s;
  },
  "blog-garment-shifts"() {
    const s = studio({ back: "wall", cam: [0, 6.4, 22.5, 0, 4, 0] });
    [[-7, 0.15, C1, "bun"], [0, 0, C2, "long"], [7, -0.15, C4, "bun"]].forEach(([x, r, c, h]) => { s.put(seated({ cloth: c, hair: h, look: [0, 0.42], L: [-1.2, 7.9, 3.6], R: [1.3, 7.9, 3.4] }, x, -3.2, r)); s.put(sewing(), x, 0, 1.6, r, 0.86); });
    s.put(clock(6, 0, 1.35, CY), -7, 9.3, -5); s.put(clock(14, 0, 1.35, OR), 0, 9.3, -5); s.put(clock(22, 0, 1.35, ICE), 7, 9.3, -5); return s;
  },
  "blog-gps-mobile-attendance"() {
    const s = studio({ cam: [0, 6, 21, 0, 3.8, 0] }); s.put(phone("map"), -0.6, 4.3, 0, 0.28, 1.95, -0.05); s.put(pin(), 5.2, 0, -0.5, 0, 1.5); s.put(pin(), 8.4, 0, -4, 0, 0.95);
    const K = [[-11, 0.05, 5], [-5, 0.05, 4.2], [0, 0.05, 4.6], [4, 0.05, 2.4], [5.2, 0.05, -0.5]], rd = new THREE.CatmullRomCurve3(K.map((p) => new THREE.Vector3(...p))).getPoints(60).map((p) => p.toArray());
    s.put(new Lines(6).add(rd, col(OR, 1)).build({ uWidth: 0.16, uMin: 1.5, uPulse: 1, uPeriod: 6 })); s.put(person({ cloth: C1, sit: false, walk: 0.55, look: [0.2, 0.2], R: [1.4, 11.6, 3.2] }), -6.6, 0, -1.6, 0.9, 0.48);
    for (const r of [1.4, 2.2, 3.1]) s.put(new Mesh(new THREE.TorusGeometry(r, 0.04, 8, 80), glow(r > 3 ? "#088b9f" : CY, 1.4)), 5.2, 0.05, -0.5, 0, 1, Math.PI / 2); return s;
  },
  "blog-how-fingerprint-attendance-works"() { const s = studio({ back: "wall", cam: [0, 5, 21, 0, 3.9, 0] }); s.put(board(8.2, 5.4, "match"), 4.6, 1.2, -2.4, -0.2); s.put(device(true, false, 16, 0), -5, 4.2, 0, 0.22); const h = hand(); h.u.uOk.value = 1; h.u.uScan.value = 0.35; s.g.add(put(h, -3.6, 2.79, 0.185, 0.22, 0.16, 0, 0.42)); return s; },
  "blog-hr-system-questions"() { const s = studio({ cam: [0, 6.2, 23, 0, 3.6, 0] }); s.put(seated({ cloth: C2, hair: "bun", look: [0.8, 0.05], R: [3, 8.3, 3.6] }, -7, -2.6, 0.5)); s.put(seated({ cloth: C3, look: [-0.8, 0.05], L: [-3, 8.3, 3.6] }, 7, -2.6, -0.5)); s.put(board(5.8, 6, "check", { t: "HR software", l: ["EPF and ETF", "Leave rules", "Biometric sync", "Local support", "Data backup"], n: 5, done: 4 }), 0, 0.2, -3.2, 0, 1.08); s.put(laptop("dash"), 4.6, 0, 3.2, -0.55, 0.6); s.put(paper(2.8, 3.6, "check", { t: "Questions", n: 5, done: 3 }), -3.8, 0, 3.3, 0.35); return s; },
  "blog-late-coming-absenteeism"() { const s = studio({ back: "wall", cam: [0, 5.8, 22, 0, 4.2, 0] }); s.put(clock(8, 47, 3.5, OR), -0.2, 5.4, -3.4); s.put(person({ cloth: C1, sit: false, walk: 0.8, look: [-0.1, 0.02], L: [-2.4, 10.4, -1.6], R: [1.8, 11.4, 2.8] }), -6.5, 0, 0, 1.05, 0.49); s.put(device(false), 6.4, 0, 1, -0.35, 1.2); s.put(link([-4.8, 0.08, 1.4], [4.6, 0.08, 1.4], OR, 0)); return s; },
  "blog-leave-policy"() { const s = studio({ cam: [0, 6, 22.5, 0, 3.9, 0] }); s.put(calendar(8, 6.6), 3.6, 0.2, -2.6, -0.18); s.put(seated({ cloth: C2, hair: "long", look: [0.55, 0], R: [3.4, 8.9, 3.4] }, -5.4, -2.6, 0.28)); s.put(paper(3, 3.9, "leave"), -3.2, 0, 3.4, 0.3); s.put(calc(), 6.2, 0, 3.4, -0.3, 0.7); return s; },
  "blog-manual-vs-biometric"() {
    const s = studio({ cam: [0, 7.4, 20.5, 0, 2.8, 0] }), st = new Group(); s.put(book(), -5, 0, 1, 0.22, 1.18); for (let i = 0; i < 5; i++) st.add(put(box(5.2, 3.8, 0.55, std(["#0f7a88", "#0e545f", "#3fb3bd", "#043d4a", "#0f7a88"][i], 0.7, 0.05)), (i % 2) * 0.25, 0.3 + i * 0.58, 0, 0, 1, -Math.PI / 2));
    s.put(st, -7.4, 0, -5.4, 0.3); s.put(device(true), 5, 0, 0.4, -0.25, 1.5); s.put(link([-1, 0.1, 2.4], [2.8, 0.1, 2.4], CY, 0)); return s;
  },
  "blog-overtime-calculation"() { const s = studio({ cam: [0, 6.2, 22, 0, 3.4, 0] }); s.put(seated({ cloth: C1, look: [0.35, 0.35], R: [1.6, 7.7, 4.6] }, -5.2, -3, 0.28)); s.put(board(6.6, 5, "time"), 2.4, 0.2, -2.6, -0.12); s.put(grp(put(clock(18, 35, 1.75, OR), 0, 2.15, 0), put(box(1.8, 0.3, 1.2, std("#0e545f", 0.35, 0.7), 0.1), 0, 0.15, 0)), 7.5, 0, 0.2, -0.35, 0.9); s.put(calc(), -3.4, 0, 3.6, 0.25, 0.9); return s; },
  "blog-payroll-checklist"() {
    const s = studio({ back: "wall", cam: [0, 6, 21.5, 0, 3.6, 0] }), b = board(5.6, 6.8, "check", { t: "Payroll run", l: ["Lock attendance", "Check overtime", "EPF and ETF", "APIT tax", "Payslips", "Bank file"], n: 6, done: 5 }, "#0f7a88"); b.add(put(box(1.9, 0.55, 0.4, std("#cfebec", 0.2, 1), 0.12), 0, 7.2, 0.15)); s.put(b, 0, 0.1, -1.4);
    s.put(calendar(4.4, 3.8, { t: "Pay day", on: { 24: 2, 23: 1, 22: 1 }, c: "#088b9f" }), 6.5, 0.1, -1.6, -0.35, 1.05); [[-6.6, 0, 9], [-5.2, 0.9, 6], [-7.9, 1, 4], [-6.3, 2.2, 3]].forEach(([x, z, n]) => s.put(coins(n, 0.75), x, 0, z)); s.put(calc(), 5, 0, 3.8, -0.2, 0.85); return s;
  },
  "blog-payroll-software-features"() { const s = studio({ cam: [0, 6.2, 22.5, 0, 3.7, 0] }); s.put(board(8.8, 5.8, "pay"), 3.4, 0.3, -2.8, -0.16); s.put(seated({ cloth: C3, look: [0.15, 0.4], L: [-1, 8.4, 3.4], R: [1.2, 8.4, 3.4] }, -5.8, -2.6, 0.3)); s.put(board(2.6, 3.2, "check", { t: "Features", n: 5, done: 4 }), -4.9, 0.9, 1.4, 0.2, 0.8, -0.9); s.put(coins(6), 8.9, 0, 2.2); s.put(coins(3), 7.6, 0, 3); return s; },
  "blog-payroll-vs-excel"() {
    const s = studio({ back: "wall", cam: [0, 5.8, 22, 0, 3.8, 0] }), a = new THREE.Shape(); s.put(board(7, 5.4, "sheet", { t: "Excel payroll", bad: 1, s: 9 }, "#0f7a88"), -5.3, 0.8, -0.8, 0.26); s.put(board(7, 5.4, "pay"), 5.3, 0.8, -0.8, -0.26);
    [[-1.2, -0.35], [0.2, -0.35], [0.2, -0.95], [1.3, 0], [0.2, 0.95], [0.2, 0.35], [-1.2, 0.35]].forEach(([x, y], i) => (i ? a.lineTo(x, y) : a.moveTo(x, y))); s.put(new Mesh(new THREE.ExtrudeGeometry(a, { depth: 0.3, bevelSize: 0.08, bevelThickness: 0.08 }), std(OR, 0.3, 0.3, { emissive: new Color("#2f9ca6"), emissiveIntensity: 0.7 })), 0, 3.8, 1.4); return s;
  },
  "blog-payslip-format"() { const s = studio({ cam: [0, 6.2, 23, 0, 3.7, 0] }); s.put(seated({ cloth: C4, look: [0.7, 0.15], R: [2.8, 8, 3.8] }, -6.8, -2.6, 0.45)); s.put(seated({ cloth: C2, hair: "long", look: [-0.7, 0.1], L: [-2.6, 8.6, 3.6] }, 7.1, -2.6, -0.45)); s.put(board(4.9, 6.4, "slip"), 0, 0.2, -2.2, 0, 1.05); s.put(calc(), 3.6, 0, 3.8, -0.3, 0.75); s.put(coins(5), -3.6, 0, 3.4); return s; },
  "blog-salary-calculation"() { const s = studio({ cam: [0, 6.2, 22.5, 0, 3.5, 0] }); s.put(board(8.6, 5.6, "math"), 3.2, 0.3, -2.8, -0.16); s.put(seated({ cloth: C2, hair: "bun", look: [0.3, 0.35], R: [1.9, 7.7, 4.6] }, -5.8, -2.8, 0.3)); s.put(calc(), -3.2, 0, 3.4, 0.25, 0.95); s.put(coins(8, 0.7), 7.6, 0, 2); s.put(coins(5, 0.7), 9, 0, 2.6); s.put(coins(2, 0.7), 6.4, 0, 3.2); return s; },
  "blog-small-business-payroll"() { const s = studio({ back: "wall", cam: [0, 6, 23, 0, 3.8, 0] }); s.put(shelves(), 0, 0.4, -9.5); s.put(seated({ cloth: C2, look: [0.5, 0.25], R: [1.1, 7.6, 3.6] }, -5, -2.8, 0.25)); s.put(seated({ cloth: C1, hair: "long", look: [-0.5, 0.25], L: [-1.1, 7.6, 3.6] }, 5, -2.8, -0.25)); s.put(laptop("pay"), 0, 0, 1.4, 0, 0.86); s.put(paper(2.6, 3.4, "slip"), 5.6, 0, 3.2, -0.3); s.put(coins(4), -5.2, 0, 3); return s; },
  "blog-what-is-hr-system"() {
    const s = studio({ back: "wall", cam: [0, 5.6, 22, 0, 4.3, 0] }); s.put(board(5.8, 4.2, "dash"), 0, 2.2, 0, 0, 1.12);
    [[-7.3, 6.1, "org", 0.35], [-7.3, 1.2, "leave", 0.35], [7.3, 6.1, "pay", -0.35], [7.3, 1.2, "time", -0.35]].forEach(([x, y, f, r]) => { s.put(board(3.3, 2.5, f), x, y, -0.6, r); s.put(link([Math.sign(x) * 3.4, 4.8, 0.1], [x - Math.sign(x) * 1.7, y + 1.4, -0.4], y > 3 ? CY : OR, 0.25)); }); return s;
  },
  "attendance-system-sri-lanka-hero"() { const s = studio({ cam: [0.6, 5.6, 19, 0.6, 2.9, 0] }); s.put(laptop("dash"), -2.3, 0, 0.4, 0.2, 1.32); s.put(device(true), 5.6, 0, -0.6, -0.32, 1.12); s.put(phone("app"), 3.5, 0.16, 2.9, -0.2, 0.76, -Math.PI / 2 + 0.02); return s; },
  "attendance-system-sri-lanka-office"() {
    const s = studio({ cam: [0, 6.6, 23.5, 0, 3.6, 0], fov: 33 }); s.put(seated({ cloth: C2, hair: "long", look: [0.45, 0.3], R: [1.1, 7.6, 3.6] }, -5.6, -2.6, 0.3)); s.put(seated({ cloth: C1, look: [-0.05, 0.3], L: [-1.6, 7.7, 1.8], R: [1.6, 7.7, 1.8] }, 0.3, -4.2, 0)); s.put(seated({ cloth: C4, hair: "bun", look: [-0.5, 0.25], L: [-1.1, 7.6, 3.6] }, 6.1, -2.6, -0.3));
    s.put(laptop("dash"), 0.2, 0, 2.2, 0, 0.95); s.put(device(true), -7.2, 0, 3, 0.45, 0.88); s.put(paper(2.8, 3.6, "math"), 5.6, 0, 3.6, -0.3); return s;
  },
  "fingerprint-machine-sri-lanka"() { const s = studio({ back: "wall", cam: [0, 4.6, 17.5, 0, 2.7, 0], fov: 27 }); s.put(grp(keypadMachine(), put(box(3.4, 0.4, 2.6, std("#073640", 0.35, 0.8), 0.12), 0, -2.55, -0.6)), 0, 2.85, 0, -0.36, 1, -0.16); return s; }
};
export const SIZE = { "attendance-system-sri-lanka-hero": [1400, 788], "attendance-system-sri-lanka-office": [1536, 1024], "fingerprint-machine-sri-lanka": [960, 760] };

let R, post, size = "";
export async function draw(name, scale = 2) {
  const [w, h] = SIZE[name] || [1200, 675];
  if (!R) {
    await Promise.all(['700 40px "Bricolage Grotesque"', "600 40px Geist", '600 40px "Geist Mono"'].map((f) => document.fonts.load(f)));
    await loadArt(); R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setClearColor(PAL.abyss, 1); ENV = envMap(R); post = film(R, { low: false }); document.body.appendChild(R.domElement);
  }
  const W = Math.round(w * scale), H = Math.round(h * scale); if (size !== W + "x" + H) { R.setSize(W, H, false); post.size(W, H); size = W + "x" + H; }
  R.domElement.style.aspectRatio = w + "/" + h; G.uRes.value.set(W, H); G.uTime.value = 1.7; G.uNear.value = 0.1;
  const s = COVERS[name](), cam = new THREE.PerspectiveCamera(s.fov, w / h, 0.1, 300), c = s.cam; cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]);
  const above = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], below = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)], rest = s.children.filter((o) => o !== s.g && !o.isLight), show = (v) => rest.forEach((o) => (o.visible = v));
  post.u.dim.value = post.u.mist.value = 0;
  post.render(() => {                                 // the mirror image, then the surface, then the real thing
    show(false); s.g.scale.y = -1; R.clippingPlanes = below; R.render(s, cam);
    s.g.scale.y = 1; s.g.visible = false; show(true); R.autoClear = false; R.clearDepth(); R.clippingPlanes = []; R.render(s, cam);
    s.g.visible = true; show(false); R.clippingPlanes = above; R.render(s, cam); R.clippingPlanes = [];
  }, cam);
  return R.domElement;
}
