/* Works out the light on the office once and stores it as pictures.
   Serve the repository root (not public/), open tools/office-bake/ and press the button; it takes a few minutes.
   Save the three files in public/assets/img/flight/, then raise ?v= on office.js in flight.js if the plan changed. */
import { plan, MATS, dusk } from "../../public/assets/js/office.js";

export const RANGE = 6, SIZE = 1024;
const enc = (v) => Math.cbrt(Math.min(1, Math.max(0, v) / RANGE)) * 255;

function scene(k) {                                  // every solid surface as triangles, sorted into a tree
  const T = [], N = [], A = [], E = [];
  for (const q of k.parts()) {
    const m = MATS[q.mat]; const hit = m.e && (m.map || m.rooms) ? m.e : [0, 0, 0];
    for (let i = 0; i < q.i.length; i += 3) {
      const [a, b, c] = [q.i[i], q.i[i + 1], q.i[i + 2]], P = (j) => q.p.slice(j * 3, j * 3 + 3), p = P(a), u = P(b), v = P(c), e1 = u.map((x, j) => x - p[j]), e2 = v.map((x, j) => x - p[j]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n); if (l < 1e-10) continue;
      T.push(...p, ...e1, ...e2); N.push(...n.map((x) => x / l)); A.push(...[0, 1, 2].map((j) => Math.min(0.92, m.c[j] * (q.t[a * 3 + j] + q.t[b * 3 + j] + q.t[c * 3 + j]) / 3))); E.push(...hit);
    }
  }
  const n = T.length / 9, lo = new Float64Array(n * 3), hi = new Float64Array(n * 3), id = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const p = T[i * 9 + c], a = p + T[i * 9 + 3 + c], b = p + T[i * 9 + 6 + c]; lo[i * 3 + c] = Math.min(p, a, b); hi[i * 3 + c] = Math.max(p, a, b); }
  const B = [], I = [], order = [];
  const build = (at, list) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], cb = b.slice(); for (const i of list) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], lo[i * 3 + c]); b[c + 3] = Math.max(b[c + 3], hi[i * 3 + c]); const m = (lo[i * 3 + c] + hi[i * 3 + c]) / 2; cb[c] = Math.min(cb[c], m); cb[c + 3] = Math.max(cb[c + 3], m); }
    for (let c = 0; c < 6; c++) B[at * 6 + c] = b[c] + (c < 3 ? -1e-5 : 1e-5); let best = list.length * 1.0, ax = -1, sp = 0; const area = (q) => { const x = q[3] - q[0], y = q[4] - q[1], z = q[5] - q[2]; return x < 0 ? 0 : x * y + y * z + z * x; }, full = area(b) || 1;
    if (list.length > 3) for (let c = 0; c < 3; c++) {
      const w = cb[c + 3] - cb[c]; if (w < 1e-6) continue; const K = 14, bn = Array.from({ length: K }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]);
      for (const i of list) { const s = bn[Math.min(K - 1, Math.floor(((lo[i * 3 + c] + hi[i * 3 + c]) / 2 - cb[c]) / w * K))]; for (let d = 0; d < 3; d++) { s[d] = Math.min(s[d], lo[i * 3 + d]); s[d + 3] = Math.max(s[d + 3], hi[i * 3 + d]); } s[6]++; }
      const acc = (a, s) => { for (let d = 0; d < 3; d++) { a[d] = Math.min(a[d], s[d]); a[d + 3] = Math.max(a[d + 3], s[d + 3]); } a[6] += s[6]; return a.slice(); }, l = [], r = []; let a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]; for (let j = 0; j < K; j++) l[j] = acc(a, bn[j]); a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]; for (let j = K - 1; j >= 0; j--) r[j] = acc(a, bn[j]);
      for (let j = 0; j < K - 1; j++) { const cost = 0.6 + (area(l[j]) * l[j][6] + area(r[j + 1]) * r[j + 1][6]) / full; if (l[j][6] && r[j + 1][6] && cost < best) { best = cost; ax = c; sp = cb[c] + w * (j + 1) / K; } }
    }
    if (ax < 0) { I[at * 2] = order.length; I[at * 2 + 1] = list.length; order.push(...list); return; }
    const l = [], r = []; for (const i of list) ((lo[i * 3 + ax] + hi[i * 3 + ax]) / 2 < sp ? l : r).push(i); if (!l.length || !r.length) { I[at * 2] = order.length; I[at * 2 + 1] = list.length; order.push(...list); return; }
    const kid = B.length / 6; B.length += 12; I.length += 4; I[at * 2] = kid; I[at * 2 + 1] = 0; build(kid, l); build(kid + 1, r);
  };
  B.length = 6; I.length = 2; build(0, id); const pick = (S, w) => { const o = new Float32Array(n * w); order.forEach((s, i) => { for (let c = 0; c < w; c++) o[i * w + c] = S[s * w + c]; }); return o; };
  /* long lights are cut up so that each piece is picked fairly */
  const L = []; for (const l of k.lights) { const a = Math.max(1, Math.ceil(l.w / 1.1)), b = Math.max(1, Math.ceil(l.h / 1.1)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const w = l.w / a, h = l.h / b, c = [0, 1, 2].map((d) => l.o[d] + l.a[d] * w * (i + 0.5) + l.b[d] * h * (j + 0.5) + l.n[d] * 0.004); L.push(...c, ...l.a.map((x) => x * w), ...l.b.map((x) => x * h), ...l.n, ...l.e, (l.e[0] + l.e[1] + l.e[2]) * w * h, w * h, 0); } }
  return { T: pick(T, 9), N: pick(N, 3), A: pick(A, 3), E: pick(E, 3), B: new Float32Array(B), I: new Int32Array(I), L: new Float32Array(L), n };
}

export async function bake({ direct = 48, paths = 96, workers = 8, size = SIZE, log = () => {} } = {}) {
  const k = plan(), atlas = k.pack(size), t0 = performance.now(), S = scene(k), jobs = [], pts = [];
  const verts = k.parts().filter((q) => q.mode === "V" && q.set !== "ghost"); for (const q of verts) for (let i = 0; i < q.s.length; i += 3) pts.push(q.s[i], q.s[i + 1], q.s[i + 2], q.n[i], q.n[i + 1], q.n[i + 2], MATS[q.mat].leaf ? 1 : 0); const nv = pts.length / 7;
  for (const a of Object.values(atlas)) for (const c of a.charts) for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) { const u = Math.min(c.w - 0.02, Math.max(0.02, c.w * i / (c.tw - 1))), v = Math.min(c.h - 0.02, Math.max(0.02, c.h * j / (c.th - 1))); for (let d = 0; d < 3; d++) pts.push(c.o[d] + c.a[d] * u + c.b[d] * v + c.n[d] * 0.004); pts.push(...c.n, 0); }
  const total = pts.length / 7; log(`${S.n} triangles, ${S.L.length / 18} lights, ${nv} corners, ${total - nv} texels`);
  const P = new Float32Array(pts), out = new Float32Array(total * 3), step = 1500; for (let i = 0; i < total; i += step) jobs.push([i, Math.min(total, i + step)]); const all = jobs.length; let done = 0;
  await Promise.all(Array.from({ length: workers }, () => new Promise((res, rej) => {
    const w = new Worker(new URL("./trace.js", import.meta.url)); w.onerror = (e) => rej(new Error(e.message)); const { n, ...init } = S; w.postMessage({ init }); let cur;
    const next = () => { cur = jobs.shift(); if (!cur) { w.terminate(); return res(); } w.postMessage({ id: cur[0] / step, pts: P.slice(cur[0] * 7, cur[1] * 7), nd: direct, ni: paths }); };
    w.onmessage = ({ data }) => { out.set(data.out, cur[0] * 3); done++; if (done % 40 === 0) log(`${Math.round(done / all * 100)}% ${Math.round((performance.now() - t0) / 1000)}s`); next(); }; next();
  })));
  const files = {}, dither = () => Math.random() - 0.5, url = (c, t, q) => c.toDataURL(t, q);
  /* corners: one exact dot each */
  { const w = 256, h = Math.ceil(nv / w), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), im = x.createImageData(w, h); im.data.fill(255); for (let i = 0; i < nv; i++) for (let d = 0; d < 3; d++) im.data[i * 4 + d] = Math.round(enc(out[i * 3 + d])); x.putImageData(im, 0, 0); files["office-corners"] = url(c, "image/webp", 1); }
  let at = nv; for (const [name, a] of Object.entries(atlas)) {
    const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"), im = x.createImageData(size, size); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
    for (const h of a.charts) {
      const W = h.tw, H = h.th; let s = new Float32Array(W * H * 3); for (let i = 0; i < s.length; i++) s[i] = enc(out[at * 3 + i]); at += W * H;
      /* a single bright or dark dot is noise, not light: hold it to what its neighbours show */
      for (let pass = 0; pass < 2; pass++) { const o = s.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const m = (j * W + i) * 3, near = []; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const I = i + u, J = j + v; if ((u || v) && I >= 0 && J >= 0 && I < W && J < H) near.push(s[(J * W + I) * 3 + 1]); } if (near.length < 3) continue; near.sort((a, b) => a - b); const e = near.length > 5 ? 2 : 1, y = s[m + 1], t = Math.min(near[near.length - 1 - e] + 1, Math.max(near[e] - 1, y)), f = y > 0.5 ? t / y : 1; for (let d = 0; d < 3; d++) o[m + d] = s[m + d] * f; } s = o; }
      for (const gap of [1, 2, 1]) { const o = new Float32Array(s.length); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const m = (j * W + i) * 3; let r = 0, g = 0, b = 0, t = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const I = i + u * gap, J = j + v * gap; if (I < 0 || J < 0 || I >= W || J >= H) continue; const n = (J * W + I) * 3, e = Math.abs(s[n + 1] - s[m + 1]), w = [6, 4, 1][Math.abs(u)] * [6, 4, 1][Math.abs(v)] * Math.exp(-e * e / 90); r += s[n] * w; g += s[n + 1] * w; b += s[n + 2] * w; t += w; } o[m] = r / t; o[m + 1] = g / t; o[m + 2] = b / t; } s = o; }
      for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) { const X = h.x + i, Y = h.y + j; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const m = (Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 3, p = ((size - 1 - Y) * size + X) * 4, d = dither(); for (let q = 0; q < 3; q++) im.data[p + q] = s[m + q] + d + 0.5; }
    }
    x.putImageData(im, 0, 0); files[`office-light-${name}`] = url(c, "image/webp", 0.93);
  }
  log(`done in ${Math.round((performance.now() - t0) / 1000)}s`); return files;
}
