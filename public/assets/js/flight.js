/* AttendanceSystem.lk - one continuous, scroll-driven 3D camera flight behind every page.
   ---------------------------------------------------------------------------------------
   There are no photos and no cross-fades here: it is a single nested 3D world.
   The head office itself (building, rooms, furniture, baked light) lives in office.js.
     0.00 - 0.20  orbit over Sri Lanka, dive to Narammala, down to our street
     0.20 - 0.47  through the door, past the company wall, up to the terminal, thumb scan
     0.47 - 0.72  through the sensor glass, along the fingerprint ridges, which become the
                  data lines that run past each workflow step and up into the cloud
     0.72 - 1.00  out of the cloud, over the connected island
   Every page flies through its own stretch of that path (see ROUTES).
   1 unit = 1 metre at the office. The island is built around Narammala as the origin, so the
   deepest zooms keep full numeric precision. The page copy is never touched. */
import * as THREE from "./vendor/three-0.187.0/three.module.min.js";
import { office as buildOffice, bake, BUDGET, sliced, SKY } from "./office.js?v=a3f21b24de";          // raise this number whenever office.js changes

/* ------------------------------------------------------------------ helpers */
const { Vector3, Color, Group, Mesh } = THREE;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const band = (a, b, c, d, x) => ramp(a, b, x) * (1 - ramp(c, d, x));
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = (hex, k = 1) => { const c = new Color(hex); return [c.r, c.g, c.b, k]; };

/* one palette for the whole site: aqua light on deep teal. "warm" and "gold" are its brightest tints, used to point things out */
export const PAL = { abyss: "#00161b", deep: "#00222a", sea: "#003844", teal: "#118899", cyan: "#22ccdd", ice: "#a6f6f6", warm: "#c4ffff", gold: "#8af3f3", ok: "#55eeee" };
const C = { cyan: rgb(PAL.cyan), ice: rgb(PAL.ice), warm: rgb(PAL.warm), gold: rgb(PAL.gold), teal: rgb("#1199aa") };
const tint = (c, k) => [c[0], c[1], c[2], k];
const FONT = { d: '"Bricolage Grotesque","Segoe UI",system-ui,sans-serif', t: 'Geist,"Segoe UI",system-ui,sans-serif', m: '"Geist Mono",Consolas,monospace' };

/* uniforms every custom material shares */
const VIEW = { dim: 0, side: 0, cap: null };                     // how far the world has stepped back behind page content; 1 = a page heading is on screen
export const G = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uNear: { value: 1 } };
const ASSETS = new URL("../img/flight/", import.meta.url).href;
/* the pictures and data the flight loads; the page head asks for the same names early, so keep them identical there */
export const FILES = { terrain: "terrain.webp?v=6d9749536e", map: "map.json?v=b8ed74ccad", print: "print.webp?v=81f5e5d8f9", logos: "wall-logos.webp?v=1a46c703ec" };
/* the fingerprint: grown by tools/office-bake/print.js, nobody's real print */
export const ART = { img: null, tex: null };
export const loadArt = async () => { if (ART.img) return; ART.img = await new THREE.ImageLoader().loadAsync(ASSETS + FILES.print); const t = ART.tex = new THREE.Texture(ART.img); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; };

/* Lettering is drawn last, on its own layer, at the screen's full resolution and outside the glow:
   it stays sharp while the camera moves, whatever resolution the scene behind it is drawn at. */
const INK = 1, SCR = { value: new THREE.Vector2(1, 1) }, inkK = { value: 1 };
const inkTex = (c, mips = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 16; if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
const ink = (map, o = {}) => new THREE.ShaderMaterial({
  transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, depthTest: o.depthTest ?? true, uniforms: { uT: { value: map }, uO: { value: 1 }, uK: inkK, ...o.uniforms },
  vertexShader: o.vs || "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "uniform sampler2D uT; uniform float uO,uK; varying vec2 v; void main(){ gl_FragColor=texture2D(uT,v,-.6)*uO*uK; }"
});
const cover = (x, y, hw, hh, [X, Y, HW, HH, o]) => { const f = Math.min((Math.min(x + hw, X + HW) - Math.max(x - hw, X - HW)) / (2 * hw), (Math.min(y + hh, Y + HH) - Math.max(y - hh, Y - HH)) / (2 * hh)); return f > 0 ? ramp(0, 0.1, f) * o : 0; };   // how much one box on screen is covered by another
const sheet = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; };

/* ------------------------------------------------------------------ glowing lines (screen-space quads: crisp at any zoom) */
const FX = { slim: false };
const LINE_VS = `
attribute vec3 aA, aB; attribute vec3 aD; attribute vec4 aC;
uniform vec2 uRes; uniform float uNear, uWidth, uMin, uMax;
varying vec4 vC; varying float vS, vD, vK, vR, vZ, vB;
void main(){
  vB = position.x<.5 ? aA.z : aB.z;
  vec4 a = modelViewMatrix*vec4(aA,1.), b = modelViewMatrix*vec4(aB,1.);
  float n = -uNear*1.02, d0 = aD.x, d1 = aD.y;
  if(a.z>n && b.z<n){ float k=(a.z-n)/(a.z-b.z); a=mix(a,b,k); d0=mix(d0,d1,k); }
  else if(b.z>n && a.z<n){ float k=(b.z-n)/(b.z-a.z); b=mix(b,a,k); d1=mix(d1,d0,k); }
  vec4 ca = projectionMatrix*a, cb = projectionMatrix*b;
  vec2 dir = (cb.xy/cb.w-ca.xy/ca.w)*uRes; float l = length(dir); dir = l>1e-5 ? dir/l : vec2(1.,0.);
  vec4 c = position.x<.5 ? ca : cb;
  float sc = length(modelViewMatrix[0].xyz);
  float raw = uWidth*sc*projectionMatrix[1][1]*uRes.y*.5/c.w, px = clamp(raw,uMin,uMax);
  vK = clamp(raw/uMin,.22,1.);
  #ifdef SLIM
  c.xy += vec2(-dir.y,dir.x)*position.y*px*.95/uRes*2.*c.w;
  #else
  c.xy += vec2(-dir.y,dir.x)*position.y*px*1.5/uRes*2.*c.w;
  #endif
  vC = aC; vS = position.y; vD = position.x<.5 ? d0 : d1; vR = aD.z; vZ = c.w/sc;
  gl_Position = (a.z>n && b.z>n) ? vec4(2.,2.,2.,1.) : c;
}`;
const LINE_FS = `
varying vec4 vC; varying float vS, vD, vK, vR, vZ, vB;
uniform float uTime,uPulse,uPeriod,uSpeed,uOpacity,uFar,uBack;
void main(){
  #ifdef SLIM
  float s=abs(vS), core=smoothstep(.68,.16,s), halo=(1.-s)*.1, p=0.;
  #else
  float s=abs(vS), core=smoothstep(.42,.1,s), halo=pow(max(0.,1.-s),2.6)*.3, p=0.;
  #endif
  if(uPulse>0.){ float f=fract(uTime*uSpeed+vR-vD/uPeriod); p=pow(1.-f,18.)*uPulse; }
  float a=(core+halo)*vK*uOpacity*(1.-smoothstep(uFar*.3,uFar,vZ))*smoothstep(-uBack*2.,-uBack,vB);
  gl_FragColor=vec4((vC.rgb*vC.a+mix(vC.rgb,vec3(.7,.95,1.),.45)*p*3.2)*a,1.);
}`;
const QUAD = new THREE.BufferGeometry();
QUAD.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
QUAD.setIndex([0, 1, 2, 0, 2, 3]);
const glowBlend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

export class Lines {
  constructor(seed = 1) { this.a = []; this.b = []; this.d = []; this.c = []; this.r = rng(seed); }
  add(pts, c, closed) {
    const r = this.r(), col = typeof c === "function" ? c : () => c;
    let d = 0;
    const n = pts.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      this.a.push(p[0], p[1], p[2]); this.b.push(q[0], q[1], q[2]); this.d.push(d, d + l, r);
      const k = col(i / n, d); this.c.push(k[0], k[1], k[2], k[3]);
      d += l;
    }
    return this;
  }
  build(o = {}) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = QUAD.index; g.setAttribute("position", QUAD.getAttribute("position"));
    const at = (n, arr, s) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(arr), s));
    at("aA", this.a, 3); at("aB", this.b, 3); at("aD", this.d, 3); at("aC", this.c, 4);
    g.instanceCount = this.a.length / 3;
    const u = { uWidth: 1, uMin: 1.1, uMax: 60, uPulse: 0, uPeriod: 100, uSpeed: 0.2, uOpacity: 1, uFar: 1e6, uBack: 1e6, ...o };
    const uniforms = { ...G };
    for (const k in u) uniforms[k] = { value: u[k] };
    const m = new Mesh(g, new THREE.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, defines: FX.slim ? { SLIM: 1 } : {}, uniforms, side: THREE.DoubleSide, ...glowBlend }));
    m.frustumCulled = false; m.renderOrder = 5;
    m.opacity = (v) => { uniforms.uOpacity.value = v * (o.uOpacity ?? 1); m.visible = v > 0.004; };
    return m;
  }
}

/* ------------------------------------------------------------------ glow points */
export function glows(list, o = {}) {           // [x, y, z, size, [r,g,b,k]]
  const g = new THREE.BufferGeometry(), p = [], s = [], c = [];
  for (const q of list) { p.push(q[0], q[1], q[2]); s.push(q[3]); c.push(...q[4]); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(s, 1));
  g.setAttribute("aC", new THREE.Float32BufferAttribute(c, 4));
  const uniforms = { ...G, uOpacity: { value: 1 }, uMin: { value: o.min ?? 1.5 }, uMax: { value: o.max ?? 140 }, uFar: { value: o.far ?? 1e7 }, uTw: { value: o.twinkle ?? 0 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, ...glowBlend,
    vertexShader: `attribute float aS; attribute vec4 aC; uniform vec2 uRes; uniform float uMin,uMax,uFar,uTime,uTw; varying vec4 vC;
      void main(){ vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float sc=length(modelViewMatrix[0].xyz);
      float raw=aS*sc*projectionMatrix[1][1]*uRes.y*.5/max(gl_Position.w,1e-6), px=clamp(raw,uMin,uMax);
      vC=aC; vC.a*=clamp(raw*raw/(uMin*uMin),.15,1.)*(1.-smoothstep(uFar*.3,uFar,gl_Position.w/sc))*smoothstep(0.,1.,uMax*2./max(raw,uMax));
      vC.a*=1.-uTw*(.5+.5*sin(uTime*2.+position.x*7.+position.z*3.)); gl_PointSize=px*2.; }`,
    fragmentShader: `varying vec4 vC; uniform float uOpacity; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      float a=pow(1.-d,3.)*.55+smoothstep(.26,.05,d)*1.4; gl_FragColor=vec4(vC.rgb*vC.a*a*uOpacity,1.); }`
  }));
  m.frustumCulled = false; m.renderOrder = 6;
  m.opacity = (v) => { uniforms.uOpacity.value = v; m.visible = v > 0.004; };
  return m;
}

/* ------------------------------------------------------------------ canvas textures */
export function paint(w, h, draw, o = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const basic = (o) => new THREE.MeshBasicMaterial(o);
const lit = (hex, k = 1) => { const m = basic({ color: hex }); m.color.multiplyScalar(k); return m; };
const plane = (w, h, mat) => new Mesh(new THREE.PlaneGeometry(w, h), mat);
const box = (w, h, d, x, y, z, mat) => { const m = new Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
export function slab(w, h, d, r, bevel = 0.1, seg = 6) {   // rounded box, front face at z = +d/2
  const s = new THREE.Shape(), a = w / 2 - bevel, b = h / 2 - bevel; r = Math.max(r - bevel, 1e-5);
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - bevel * 2, 1e-5), bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: seg });
  g.translate(0, 0, -d / 2 + bevel);
  return g;
}
const SOFT = () => paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

/* ------------------------------------------------------------------ fingerprint ridges: nested arches whose legs run on forever */
export function ridgeArch(r, wob = 1) {           // polyline in a unit-ish print: centre of the loops at (0,0), legs to y = -1
  const p = [], w = (x, y) => [x + wob * (0.05 * Math.sin(y * 3.1 + 0.8) - 0.035), y + wob * 0.02 * Math.sin(x * 4)];
  for (let y = -1; y < 0; y += 0.1) p.push(w(-r, y));
  for (let i = 0; i <= 24; i++) { const a = Math.PI - Math.PI * i / 24; p.push(w(Math.cos(a) * r, Math.sin(a) * r * 1.18)); }
  for (let y = -0.1; y >= -1.001; y -= 0.1) p.push(w(r, y));
  return p;
}

/* ================================================================== 1. SRI LANKA */
const K = 2900, KX = K * 0.9916, LON = 80.365, LAT = 7.487, EX = 0.26;
const geo = (lon, lat) => [(lon - LON) * KX, -(lat - LAT) * K];
const BB = { w: 79.5, e: 82.05, s: 5.75, n: 9.95 };
const CITY = { Colombo: [79.861, 6.927], Negombo: [79.838, 7.209], Chilaw: [79.796, 7.576], Puttalam: [79.838, 8.036], Kurunegala: [80.365, 7.487], Kuliyapitiya: [80.04, 7.469], Giriulla: [80.128, 7.327], Dankotuwa: [79.883, 7.3], Kegalle: [80.346, 7.252], Kandy: [80.635, 7.291], Matale: [80.623, 7.467], Dambulla: [80.652, 7.86], Anuradhapura: [80.404, 8.311], Vavuniya: [80.498, 8.754], Mannar: [79.93, 8.975], Kilinochchi: [80.377, 9.38], Jaffna: [80.035, 9.68], Mullaitivu: [80.79, 9.26], Trincomalee: [81.195, 8.587], Polonnaruwa: [81.003, 7.94], Batticaloa: [81.67, 7.717], Ampara: [81.672, 7.298], Badulla: [81.057, 6.99], "Nuwara Eliya": [80.789, 6.949], Ratnapura: [80.399, 6.683], Kalutara: [79.985, 6.585], Galle: [80.221, 6.065], Matara: [80.535, 5.965], Hambantota: [81.11, 6.14], Monaragala: [81.35, 6.872], Gampaha: [79.994, 7.084], Avissawella: [80.218, 6.953], Maho: [80.278, 7.823], Narammala: [80.204, 7.431] };
const ROADS = "Colombo-Negombo,Negombo-Dankotuwa,Dankotuwa-Chilaw,Chilaw-Puttalam,Puttalam-Anuradhapura,Anuradhapura-Vavuniya,Vavuniya-Kilinochchi,Kilinochchi-Jaffna,Vavuniya-Mannar,Kilinochchi-Mullaitivu,Vavuniya-Trincomalee,Anuradhapura-Trincomalee,Dambulla-Anuradhapura,Dambulla-Trincomalee,Dambulla-Polonnaruwa,Polonnaruwa-Batticaloa,Batticaloa-Ampara,Ampara-Monaragala,Monaragala-Badulla,Badulla-Nuwara Eliya,Nuwara Eliya-Kandy,Kandy-Matale,Matale-Dambulla,Kandy-Kegalle,Kegalle-Gampaha,Gampaha-Colombo,Colombo-Kalutara,Kalutara-Galle,Galle-Matara,Matara-Hambantota,Hambantota-Monaragala,Colombo-Avissawella,Avissawella-Ratnapura,Ratnapura-Badulla,Ratnapura-Hambantota,Avissawella-Kegalle,Kurunegala-Dambulla,Kurunegala-Kandy,Kurunegala-Maho,Maho-Anuradhapura,Kurunegala-Kegalle,Narammala-Kurunegala,Narammala-Giriulla,Giriulla-Gampaha,Giriulla-Dankotuwa,Narammala-Kuliyapitiya,Kuliyapitiya-Chilaw,Narammala-Dankotuwa,Kuliyapitiya-Maho".split(",").map((s) => s.split("-"));

const GRID = `float gl1(vec2 p,float c){ vec2 q=p/c,w=fwidth(q),g=abs(fract(q-.5)-.5)/max(w,1e-6); return (1.-min(min(g.x,g.y),1.))*(1.-smoothstep(.12,.45,max(w.x,w.y))); }
float gridAll(vec2 p){ return gl1(p,4000.)*.5+gl1(p,800.)*.34+gl1(p,160.)*.24+gl1(p,32.)*.2; }`;

const islandData = () => Promise.all([new THREE.ImageLoader().loadAsync(ASSETS + FILES.terrain), fetch(ASSETS + FILES.map).then((r) => r.json())]);
async function island(q, renderer, pre) {
  const [img, data] = await (pre || islandData());
  const g = new Group(), tex = new THREE.Texture(img);
  tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  /* CPU copy, so roads and cities sit on the hills */
  const cv = document.createElement("canvas"); cv.width = 320; cv.height = 527;
  const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, 320, 527);
  const px = cx.getImageData(0, 0, 320, 527).data;
  const near0 = (x, z) => ramp(250, 1300, Math.hypot(x, z));
  const alt = (x, z) => {
    const i = clamp(Math.round(((x / KX + LON) - BB.w) / (BB.e - BB.w) * 319), 0, 319), j = clamp(Math.round((BB.n - (LAT - z / K)) / (BB.n - BB.s) * 526), 0, 526), r = px[(j * 320 + i) * 4] / 255;
    return r * r * 2560 * EX * near0(x, z);
  };

  const onLand = (x, z) => px[(clamp(Math.round((BB.n - (LAT - z / K)) / (BB.n - BB.s) * 526), 0, 526) * 320 + clamp(Math.round(((x / KX + LON) - BB.w) / (BB.e - BB.w) * 319), 0, 319)) * 4 + 1] > 200;
  const nx = q.low ? 150 : 270, nz = Math.round(nx * 1.63), geoM = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  const [x0, zN] = geo(BB.w, BB.n), [x1, zS] = geo(BB.e, BB.s);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { pos.push(lerp(x0, x1, i / nx), 0, lerp(zN, zS, j / nz)); uv.push(i / nx, 1 - j / nz); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  geoM.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geoM.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geoM.setIndex(idx);
  /* height, slope and shoreline are worked out once, so the island costs one lookup per pixel */
  const bake = new THREE.WebGLRenderTarget(q.low ? 640 : 1280, q.low ? 1054 : 2108, { type: THREE.HalfFloatType, depthBuffer: false });
  { const s = new THREE.Scene(), m = plane(2, 2, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uMap: { value: tex } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: `uniform sampler2D uMap; varying vec2 v;
      float H(vec2 u){ vec2 e=vec2(1./640.,1./1054.); float r=(texture2D(uMap,u).r*2.+texture2D(uMap,u+e).r+texture2D(uMap,u-e).r+texture2D(uMap,u+vec2(e.x,-e.y)).r+texture2D(uMap,u-vec2(e.x,-e.y)).r)/6.; return r*r*2560.; }
      void main(){ vec2 e=vec2(1.5/640.,1.5/1054.); gl_FragColor=vec4(H(v)/2560.,(H(v+vec2(e.x,0.))-H(v-vec2(e.x,0.)))/256.,(H(v+vec2(0.,e.y))-H(v-vec2(0.,e.y)))/256.,texture2D(uMap,v).g); }` })); m.frustumCulled = false; s.add(m);
    renderer.setRenderTarget(bake); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); m.geometry.dispose(); m.material.dispose(); }
  const uIsl = { uMap: { value: tex }, uBake: { value: bake.texture }, uHaze: { value: 0 }, uPower: { value: 0 }, ...G }; g.U = uIsl;
  const land = new Mesh(geoM, new THREE.ShaderMaterial({
    uniforms: uIsl,
    vertexShader: `uniform sampler2D uMap; uniform float uHaze; varying vec2 vUv; varying vec3 vP; varying float vZ;
      void main(){ vUv=uv; vec3 p=position; vec4 t=texture2D(uMap,uv); float r0=length(p.xz); p.y=t.r*t.r*2560.*${EX}*smoothstep(250.,1300.,r0)*smoothstep(.25,.75,t.g)*(1.-.68*uHaze)-7.*(1.-smoothstep(560.,900.,r0)); vP=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); vZ=gl_Position.w; }`,
    fragmentShader: `uniform sampler2D uBake; uniform float uTime,uPower,uHaze; varying vec2 vUv; varying vec3 vP; varying float vZ; ${GRID}
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec4 b=texture2D(uBake,vUv); float m=b.a; if(m<.5) discard;
        float h=b.r*2560., hx=b.g*256., hy=b.b*256.;
        vec3 n=normalize(vec3(-hx*.055,1.,hy*.055)); float l=clamp(dot(n,normalize(vec3(-.62,.5,-.6))),0.,1.);
        float t=sqrt(h/2500.);
        vec3 col=mix(vec3(.0010,.0120,.0155),vec3(.0035,.042,.051),l*1.15);
        float nearby=1.-smoothstep(2200.,7000.,vZ); col+=vec3(.014,.185,.205)*pow(l,4.)*(.12+t*2.2)*(1.-.72*nearby);
        col+=vec3(.0,.026,.031)*t;
        float c=h/90., w=fwidth(c); float ln=(1.-smoothstep(0.,1.6*max(w,1e-5),abs(fract(c-.5)-.5)))*(1.-smoothstep(.18,.5,w))*smoothstep(20.,90.,h);
        col+=vec3(.026,.35,.39)*ln*.46;
        c=h/15.; w=fwidth(c); col+=vec3(.018,.23,.26)*(1.-smoothstep(0.,1.5*max(w,1e-5),abs(fract(c-.5)-.5)))*(1.-smoothstep(.12,.34,w))*nearby*.5;
        float rim=1.-smoothstep(.5,.96,m); col+=vec3(.05,.60,.67)*rim*rim*.55;
        col+=vec3(.016,.17,.19)*gridAll(vP.xz)*.34;
        /* villages: tiny lights that resolve as the camera drops */
        vec2 cell=floor(vP.xz/38.); float s=hash(cell); vec2 f=fract(vP.xz/38.)-.5-(vec2(hash(cell+7.),hash(cell+13.))-.5)*.6;
        float dens=.965-.05*(1.-smoothstep(0.,2600.,length(vP.xz)))-.03*smoothstep(1.,.2,t);
        float li=step(dens,s)*smoothstep(.16,.0,length(f))*(1.-smoothstep(2500.,9000.,vZ));
        col+=mix(vec3(.12,.80,.88),vec3(.72,1.,1.),step(.5,hash(cell+3.)))*li*1.5;
        col*=1.+uPower*.35; float hz=(1.-exp(-vZ*.0012))*uHaze; col=mix(col+vec3(.012,.052,.052)*uHaze,vec3(.17,.385,.405),hz);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  land.frustumCulled = false; g.add(land);

  /* decode outlines */
  const dec = (r) => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push(geo(79 + x / 1000, 5 + y / 1000)); } return o; };
  const coast = data.coast.map(dec), skirt = [], skC = [];
  for (const l of coast) for (let i = 0; i < l.length - 1; i++) {
    const [ax, az] = l[i], [bx, bz] = l[i + 1], d = -230;
    skirt.push(ax, 4, az, bx, 4, bz, bx, d, bz, ax, 4, az, bx, d, bz, ax, d, az); skC.push(1, 1, 0, 1, 0, 0);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(skirt, 3)); sg.setAttribute("aK", new THREE.Float32BufferAttribute(skC, 1));
  const wall = new Mesh(sg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, vertexShader: "attribute float aK; varying float k; void main(){k=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float k; void main(){ gl_FragColor=vec4(mix(vec3(.001,.022,.028),vec3(.02,.29,.33),k*k*k),.25+.75*k); }" }));
  wall.frustumCulled = false; g.add(wall);

  const cl = new Lines(3); for (const l of coast) cl.add(l.map(([x, z]) => [x, 8, z]), tint(C.ice, 0.95));
  const coastL = cl.build({ uWidth: 15, uMin: 1.5, uMax: 9, uPulse: 0.35, uPeriod: 2600, uSpeed: 0.05 }); g.add(coastL);
  const dense = (l, step) => { const o = []; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } o.push(l[l.length - 1]); return o; };
  const il = new Lines(4); for (const r of data.inner) il.add(dense(dec(r), 60).map(([x, z]) => [x, alt(x, z) + 7, z]), tint(C.teal, 0.42));
  const inner = il.build({ uWidth: 7, uMin: 0.9, uMax: 5 }); g.add(inner);
  const hl = new Lines(5); for (const r of data.home) hl.add(dense(dec(r), 60).map(([x, z]) => [x, alt(x, z) + 10, z]), tint(C.warm, 1));
  const home = hl.build({ uWidth: 12, uMin: 1.4, uMax: 7, uPulse: 0.5, uPeriod: 900, uSpeed: 0.16 }); g.add(home);

  /* roads with traffic */
  const R = rng(11), rl = new Lines(6), nodes = [];
  for (const [a, b] of ROADS) {
    const p = geo(...CITY[a]), s = geo(...CITY[b]), L = Math.hypot(s[0] - p[0], s[1] - p[1]), n = Math.max(6, Math.ceil(L / 55)), nxv = -(s[1] - p[1]) / L, nzv = (s[0] - p[0]) / L;
    const f1 = 1 + R() * 2, f2 = 3 + R() * 4, a1 = (R() - 0.5) * L * 0.1, a2 = (R() - 0.5) * L * 0.045, o = [];
    for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * t), off = e * (a1 * Math.sin(f1 * Math.PI * t) + a2 * Math.sin(f2 * Math.PI * t)), x = lerp(p[0], s[0], t) + nxv * off, z = lerp(p[1], s[1], t) + nzv * off; o.push([x, alt(x, z) + 9, z]); }
    const hub = a === "Kurunegala" || b === "Kurunegala"; rl.add(o, (t, d) => tint(C.cyan, 0.5 * (hub ? ramp(260, 700, d) : 1)));
  }
  const roads = rl.build({ uWidth: 6, uMin: 0.9, uMax: 5, uPulse: 0.8, uPeriod: 1100, uSpeed: 0.16 }); g.add(roads);

  /* lanes and hamlets around Narammala, so the dive never runs out of detail */
  const ll = new Lines(7), ham = [];
  const branch = (x, z, a, len, d) => {
    const o = [[x, 6, z]], n = Math.ceil(len / 26);
    for (let i = 0; i < n; i++) { if (!onLand(x, z)) break; a += (R() - 0.5) * 0.42; x += Math.cos(a) * 26; z += Math.sin(a) * 26; o.push([x, alt(x, z) + 6, z]); if (R() < 0.5) ham.push([x + (R() - 0.5) * 40, alt(x, z) + 9, z + (R() - 0.5) * 40, 5 + R() * 6, tint(R() < 0.45 ? C.gold : C.ice, 0.5 + R() * 0.7)]); if (d > 0 && R() < 0.16) branch(x, z, a + (R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.6), len * 0.5, d - 1); }
    ll.add(o, tint(C.teal, d > 1 ? 0.55 : 0.34));
  };
  for (let i = 0; i < (q.low ? 12 : 20); i++) { const a = i / (q.low ? 12 : 20) * Math.PI * 2 + R() * 0.2; branch(Math.cos(a) * 330, Math.sin(a) * 330, a, 900 + R() * 900, 2); }
  const lanes = ll.build({ uWidth: 3, uMin: 0.8, uMax: 5, uPulse: 0.35, uPeriod: 900, uSpeed: 0.1, uFar: 6500 }); g.add(lanes);
  const hamlets = glows(ham, { min: 1, max: 16, far: 6500, twinkle: 0.35 }); g.add(hamlets);

  for (const n in CITY) { const [x, z] = geo(...CITY[n]); if (n !== "Kurunegala") nodes.push([x, alt(x, z) + 22, z, 62, tint(C.ice, 0.8)]); }
  const cities = glows(nodes, { min: 2.4, max: 22 }); g.add(cities);

  /* beacon over Narammala */
  const beam = new Mesh(new THREE.CylinderGeometry(26, 44, 2600, 24, 1, true), new THREE.ShaderMaterial({ ...glowBlend, side: THREE.DoubleSide, uniforms: { ...G, uO: { value: 1 } }, vertexShader: "varying float h; varying vec3 n,v; void main(){ h=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }", fragmentShader: "uniform float uO,uTime; varying float h; varying vec3 n,v; void main(){ float f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),1.5); gl_FragColor=vec4(vec3(.34,.97,1.)*f*pow(max(1.-h,0.),2.4)*(.85+.15*sin(uTime*3.-h*30.))*.85*uO,1.); }" }));
  beam.position.y = 1300; beam.frustumCulled = false; beam.renderOrder = 7; g.add(beam);
  const hq = glows([[0, 30, 0, 150, tint(C.warm, 1.5)], [0, 30, 0, 46, tint(C.gold, 1.6)]], { min: 7, max: 64 }); g.add(hq);
  const ringMat = new THREE.ShaderMaterial({ ...glowBlend, uniforms: { ...G, uO: { value: 1 } }, vertexShader: "varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u; uniform float uTime,uO; void main(){ float d=length(u),a=0.; for(int i=0;i<3;i++){ float f=fract(uTime*.28+float(i)/3.); a+=smoothstep(.02,.0,abs(d-f))*(1.-f)*1.6; } gl_FragColor=vec4(vec3(.36,1.,1.)*a*uO,1.); }" });
  const rings = plane(1500, 1500, ringMat); rings.rotation.x = -Math.PI / 2; rings.position.y = 34; rings.renderOrder = 7; g.add(rings);

  /* every district connected back to head office */
  const al = new Lines(9);
  for (const n in CITY) {
    if ("Kurunegala,Narammala,Kuliyapitiya,Giriulla,Dankotuwa,Maho,Avissawella".includes(n)) continue;
    const [x, z] = geo(...CITY[n]), L = Math.hypot(x, z), o = [];
    for (let i = 0; i <= 44; i++) { const t = i / 44; o.push([x * t, 30 + Math.sin(Math.PI * t) * L * 0.2 + alt(x, z) * t, z * t]); }
    al.add(o, (t) => { const k = 1 - t; return [lerp(C.cyan[0], C.warm[0], k * k), lerp(C.cyan[1], C.warm[1], k * k), lerp(C.cyan[2], C.warm[2], k * k), 0.55]; });
  }
  const arcs = al.build({ uWidth: 9, uMin: 1.1, uMax: 5, uPulse: 1.2, uPeriod: 1500, uSpeed: 0.24 }); g.add(arcs);

  /* sea: multi-scale grid plus a pool of light under the island */
  const sea = plane(90000, 90000, new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...G }, vertexShader: "varying vec3 p; varying float z; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); z=gl_Position.w; }", fragmentShader: `varying vec3 p; varying float z; ${GRID}
    void main(){ vec2 c=(p.xz-vec2(937.,-938.))/vec2(3900.,6300.); float d=length(c); vec3 col=mix(vec3(.0005,.0068,.0085),vec3(.0012,.040,.048),exp(-d*d*.95));
    col+=vec3(.008,.11,.125)*gridAll(p.xz)*exp(-d*d*.34)*.9; gl_FragColor=vec4(col,1.); }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -40; sea.renderOrder = -5; g.add(sea);

  /* place names, constant size on screen; redrawn for every screen size so one drawn dot is one screen dot */
  const tags = [], lp = V();
  const label = (text, lon, lat, hot, dy = 26) => {
    const size = hot ? 1.15 : 0.9, c = document.createElement("canvas"), t = inkTex(c, false), [x, z] = geo(lon, lat);
    tags.push((k) => {
      c.width = Math.max(2, Math.round(256 * k * size)); c.height = Math.max(2, Math.round(56 * k * size)); const x = c.getContext("2d"); x.scale(c.width / 512, c.height / 112);
      x.font = `600 ${hot ? 50 : 42}px ${FONT.t}`; x.textBaseline = "middle"; const w = x.measureText(text).width; rr(x, 4, 16, w + 52, 80, 22); x.fillStyle = hot ? "#33dddd" : "rgba(0,24,30,.88)"; x.fill(); x.strokeStyle = hot ? "#d9ffff" : "rgba(85,238,238,.5)"; x.lineWidth = 3; x.stroke(); x.fillStyle = hot ? "#00262e" : "#eaffff"; x.fillText(text, 30, 58); m.box = [(34 + w) / 4 * k * size, 14 * k * size, 26 * k * size, dy * k * size];
      t.dispose(); t.needsUpdate = true;
    });
    const m = new Mesh(QUAD, ink(t, { depthTest: false, uniforms: { uScr: SCR, uS: { value: size } }, vs: `uniform vec2 uScr; uniform float uS; varying vec2 v; void main(){ v=vec2(position.x,position.y*.5+.5); vec4 c=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.); float k=uS*min(uScr.y,uScr.x*1.1)/900.; c.xy+=vec2(position.x*256.+14.,position.y*28.+${dy.toFixed(1)})*k/uScr*2.*c.w; gl_Position=c; }` }));
    m.position.set(x, alt(x, z) + 40, z); m.frustumCulled = false; m.renderOrder = 20; m.layers.set(INK); m.free = (cam) => { if (!m.box) return 1; const p = lp.copy(m.position).project(cam), [a, l, b, u] = m.box, W = SCR.value.x / 2, H = SCR.value.y / 2, x = p.x + (l + a) / W; return ramp(-1, -0.95, x - a / W) * (1 - ramp(0.95, 1, x + a / W)) * (VIEW.cap ? 1 - cover(x, p.y + u / H, a / W, b / H, VIEW.cap) : 1); };
    m.o = m.material.uniforms.uO; g.add(m); return m;
  };
  g.fit = (w, h) => tags.forEach((f) => f(Math.min(h, w * 1.1) / 900));
  const names = ["Colombo", "Kandy", "Galle", "Jaffna", "Trincomalee", "Anuradhapura", "Batticaloa"].map((n) => label(n, ...CITY[n], false, n === "Kandy" ? -40 : 26));
  const locals = ["Kuliyapitiya", "Giriulla", "Matale"].map((n) => label(n, ...CITY[n], false));
  const star = label("Kurunegala", LON, LAT, true, 34);

  /* thin cloud layers the camera drops through */
  const puffT = paint(256, 256, (x) => { const r = rng(5); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 62, R2 = 26 + r() * 44, X = 128 + Math.cos(a) * d * 1.2, Y = 128 + Math.sin(a) * d * 0.6, gr = x.createRadialGradient(X, Y, 0, X, Y, R2); gr.addColorStop(0, "rgba(255,255,255,.10)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); } });
  const puffs = new Group(), Rp = rng(21);
  for (let i = 0; i < (q.low ? 8 : 14); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: new Color("#2c8f9a"), transparent: true, opacity: 0.4, depthWrite: false, rotation: Rp() * 6 }));
    const low = i % 2, y = low ? 620 + Rp() * 700 : 2300 + Rp() * 2200, rad = low ? 250 + Rp() * 700 : 900 + Rp() * 2600, a = Rp() * 6.28;
    s.position.set(Math.cos(a) * rad + (low ? 0 : 500), y, Math.sin(a) * rad + (low ? 300 : 900)); s.scale.setScalar(low ? 900 + Rp() * 700 : 2600 + Rp() * 2000); s.renderOrder = 12; s.base = low ? 0.2 + Rp() * 0.16 : 0.1 + Rp() * 0.1; puffs.add(s);
  }
  g.add(puffs);

  g.update = (t, cam) => {
    const d = cam.position.length(), end = ramp(0.72, 0.76, t), dive = 1 - ramp(0.0, 0.1, t);
    const far = ramp(1200, 4200, d);
    coastL.opacity(lerp(0.2, 1, ramp(300, 1600, d))); inner.opacity(0.35 + 0.65 * ramp(500, 2500, d));
    home.opacity(t < 0.5 ? ramp(0.012, 0.05, t) * ramp(500, 1500, d) : 0.55);
    roads.opacity(lerp(0.12, 0.6, ramp(240, 900, d)) + 0.4 * far); cities.opacity(ramp(700, 2600, d));
    beam.material.uniforms.uO.value = ramp(380, 1500, d); hq.opacity(ramp(90, 500, d)); ringMat.uniforms.uO.value = ramp(380, 1500, d) * 0.6;
    arcs.opacity(end * 0.95 + dive * 0.0); uIsl.uPower.value = end;
    const nm = t < 0.5 ? (1 - ramp(0.055, 0.1, t)) * ramp(0.0, 0.008, t + 0.008) : ramp(0.76, 0.8, t);
    const clear = 1 - ramp(0.15, 0.6, VIEW.dim); names.forEach((m) => { m.visible = nm > 0.01; if (m.visible) m.o.value = nm * 0.95 * clear * m.free(cam); });
    const lm = t < 0.5 ? band(0.055, 0.085, 0.118, 0.14, t) : 0; locals.forEach((m) => { m.visible = lm > 0.01; if (m.visible) m.o.value = lm * m.free(cam); });
    const sm = t < 0.5 ? 1 - ramp(0.135, 0.16, t) : ramp(0.76, 0.8, t); star.o.value = sm * (0.35 + 0.65 * clear); star.visible = sm > 0.01;
    lanes.opacity(d < 8000 ? lerp(0.12, 0.8, ramp(220, 1100, d)) : 0); hamlets.opacity(d < 8000 ? lerp(0.16, 0.8, ramp(220, 1100, d)) : 0);
    puffs.children.forEach((s) => { const o = s.base * ramp(150, 900, s.position.distanceTo(cam.position)) * (t < 0.5 ? 1 : 0.6) * (1 - VIEW.dim); s.material.opacity = o; s.visible = o > 0.03; });
  };
  return g;
}

/* ================================================================== 2. NARAMMALA TOWN, at dusk */
const LIT = `float h2(vec2 p){ p=mod(p,1024.); uvec2 q=uvec2(ivec2(floor(p*64.)+65536.)); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15))*2246822519u; return float((n^(n>>13))&0xffffffu)/16777216.; }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
  vec3 sky(vec3 n){ return mix(vec3(.042,.104,.112),vec3(.105,.245,.262),n.y*.5+.5)+vec3(.17,.265,.26)*pow(max(dot(n,normalize(vec3(-.6,.28,-.75))),0.),1.5); }
  uniform float uHaze; vec3 haze(vec3 c,float d){ return mix(c,vec3(.17,.385,.405),(1.-exp(-d*.0012))*uHaze); }
  float lamps(vec2 p){ vec2 q=vec2(abs(mod(p.x+24.,48.)-24.),mod(p.y,24.)-12.), r=vec2(abs(mod(p.y,48.)-24.),mod(p.x,24.)-12.); return exp(-((q.x-4.8)*(q.x-4.8)+q.y*q.y)/34.)+exp(-((r.x-4.8)*(r.x-4.8)+r.y*r.y)/34.); }`;
function town(q, U) {
  const g = new Group(), R = rng(77), RAD = 430, uni = { ...G, uHaze: U.haze };
  const ground = new Mesh(new THREE.CircleGeometry(RAD * 1.5, 72), new THREE.ShaderMaterial({ transparent: true, uniforms: uni, vertexShader: "varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `varying vec2 p; uniform float uTime; ${LIT}
    float ln(float c,float w){ float f=fwidth(c); return (1.-smoothstep(w,w+f*1.5+.01,abs(c)))*min(1.,w*2./max(f,1e-4)); }
    void main(){ if(abs(p.x)<24.&&p.y>-19.85&&p.y<19.2) discard; float d=length(p), dist=length(cameraPosition-vec3(p.x,0.,p.y)), a=1.-smoothstep(${(RAD * 0.8).toFixed(1)},${(RAD * 1.45).toFixed(1)},d);
      vec2 q=vec2(abs(mod(p.x+24.,48.)-24.),abs(mod(p.y,48.)-24.)); float m=min(q.x,q.y), n=n2(p*.35)*.6+n2(p*2.1)*.4, fine=h2(floor(p*9.))*(1.-smoothstep(20.,90.,dist));
      vec2 blk=floor(vec2(p.x/48.,(p.y+24.)/48.)); float green=step(h2(blk*1.7+3.),.30), kind=h2(floor((p+vec2(24.,0.))/24.)*1.3+5.);
      vec3 lot=mix(vec3(.030,.095,.078),mix(vec3(.11,.135,.135),vec3(.06,.105,.092),n),step(.45,kind)*(1.-green))*(.65+.6*n+.25*fine);
      vec3 walk=vec3(.15,.178,.18)*(.85+.2*n)*(1.-.25*ln(fract(p.x*1.2)-.5,.012)-.25*ln(fract(p.y*1.2)-.5,.012)), road=vec3(.052,.064,.067)*(.8+.35*n+.25*fine);
      vec3 c=mix(road,walk,smoothstep(4.2,4.24+fwidth(m),m)); c=mix(c,vec3(.25,.29,.29),ln(m-4.28,.07)); c=mix(c,lot,smoothstep(6.2,6.3+fwidth(m),m));
      float cross=step(q.x,4.6)*step(q.y,4.6), along=q.x<q.y?p.y:p.x, dash=step(.52,fract(along/6.)); c=mix(c,vec3(.46,.52,.52),ln(m,.06)*dash*(1.-cross)*.85); c=mix(c,vec3(.5,.57,.57),ln(m-3.75,.05)*(1.-cross)*.5);
      float zeb=(q.x<q.y?step(abs(q.y-6.2),1.1):step(abs(q.x-6.2),1.1))*step(m,3.6)*step(.5,fract(m*1.05)); c=mix(c,vec3(.55,.62,.62),zeb*.75*(1.-smoothstep(40.,120.,dist)));
      vec3 E=sky(vec3(0.,1.,0.))*.95+vec3(.85,1.,1.)*lamps(p)*.9; c*=E;
      float wet=smoothstep(.42,.75,n2(p*.22+3.))*step(m,6.2); vec3 V=normalize(cameraPosition-vec3(p.x,0.,p.y)); float f=pow(1.-V.y,5.); c+=vec3(.26,.46,.47)*f*(.12+.5*wet);
      gl_FragColor=vec4(haze(c,dist),a); }` }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.renderOrder = 1; g.add(ground);

  /* houses and shop-houses on their plots, behind the pavements */
  /* the same little hash as in the shader, so green blocks stay free of houses */
  const hsh = (x, y) => { const u = (v) => (Math.floor((((v % 1024) + 1024) % 1024) * 64) + 65536) >>> 0; let n = (Math.imul(u(x), 1597334677) ^ Math.imul(u(y), 3812015801)) >>> 0; n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0; return ((n ^ (n >>> 13)) & 0xffffff) / 16777216; }, green = (i, j) => hsh(i * 1.7 + 3, j * 1.7 + 3) <= 0.3;
  const bx = [], roofs = [], clear = (x, z) => Math.abs(x) < 25 && z > -24 && z < 24;
  for (let i = -9; i <= 8; i++) for (let j = -9; j <= 9; j++) for (const [u, v] of [[-8.6, -8.6], [8.6, -8.6], [-8.6, 8.6], [8.6, 8.6]]) {
    const x = i * 48 + 24 + u + (R() - 0.5) * 2, z = j * 48 + v + (R() - 0.5) * 2, w = 9.5 + R() * 5, d = 9.5 + R() * 5, s = R(), e = R(), near = Math.hypot(x, z); if (near > RAD || clear(x, z) || e < 0.12 || green(i, j)) continue; const low = Math.abs(x) < 46 && z > 20 && z < 150;
    const fl = s < 0.5 ? (R() < 0.35 ? 2 : 1) : s < 0.93 || low ? 2 + (low ? 0 : R() * 1.6 | 0) : 4 + (R() * 2 | 0), h = fl * 3.3 + 0.35, type = s < 0.5 ? 0 : s < 0.93 || low ? 1 : 2; bx.push([x, h, z, w, d, type, e]); if (type === 0) roofs.push([x, h, z, w + 1.5, 1.5 + Math.min(w, d) * 0.24, d + 1.5, e]); else if (R() < 0.8) bx.push([x + (R() - 0.5) * w * 0.5, 1.5, z + (R() - 0.5) * d * 0.5, 2.4, 2.4, 3, e, h]);
  }
  const m4 = new THREE.Matrix4(), box1 = new THREE.BoxGeometry(1, 1, 1); box1.setAttribute("aK", new THREE.InstancedBufferAttribute(new Float32Array(bx.flatMap((b) => [b[5], b[6]])), 2));
  const im = new THREE.InstancedMesh(box1, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "attribute vec2 aK; varying vec2 vK; varying vec3 vP,vS,vN,vW; void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vS=s; vP=(position+.5)*s; vN=normal; vK=aK; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: `varying vec2 vK; varying vec3 vP,vS,vN,vW; ${LIT}
    void main(){ float dist=length(cameraPosition-vW), s=vK.y; vec3 n=normalize(vN), E=sky(n)*1.15; vec3 wall=mix(vec3(.52,.58,.585),vec3(.30,.40,.41),step(.4,s)); wall=mix(wall,vec3(.10,.34,.37),step(.72,s)); wall=mix(wall,vec3(.62,.70,.70),step(.86,s)); vec3 c, em=vec3(0.);
      if(abs(n.y)>.5){ c=vec3(.16,.19,.195)*(.75+.4*n2(vW.xz*.8)); vec2 e=min(vP.xz,vS.xz-vP.xz); float m=min(e.x,e.y); c=mix(c,wall,step(m,.28)); c*=mix(.62,1.,smoothstep(.28,1.4,m)); }
      else { float L=abs(n.x)>.5?vS.z:vS.x, x=abs(n.x)>.5?vP.z:vP.x, y=vP.y; c=wall*(.86+.16*n2(vec2(x,y)*vec2(.9,.35)+s*40.)); E*=mix(.55,1.,smoothstep(0.,3.2,y)); E+=vec3(.75,.9,.9)*lamps(vW.xz)*exp(-y*.28)*.42;
        if(vK.x<2.5){ float N=max(1.,floor(L/(vK.x>1.5?1.9:2.9))), bw=L/N, k=x/bw, f=fract(k)*bw, j=floor(y/3.3), fy=y-j*3.3; vec2 id=vec2(floor(k)+step(.5,abs(n.x))*31.+step(0.,n.x+n.z)*57.,j)+floor(s*900.); float shop=step(.5,vK.x)*step(vK.x,1.5)*step(j,.5), on=step(shop>.5?.35:.56,h2(id)), aa=1.-smoothstep(.3,1.1,max(fwidth(x),fwidth(y)));
          vec2 hw=shop>.5?vec2(bw*.5-.16,1.28):vK.x>1.5?vec2(bw*.5-.07,1.25):vec2(min(.72,bw*.32),.66), o=vec2(f-bw*.5,fy-(shop>.5?1.34:vK.x>1.5?1.72:1.72)), a=abs(o)-hw; float b=max(a.x,a.y), w=fwidth(b)+.01, inside=(1.-smoothstep(-w,w,b))*step(y,vS.y-.5);
          vec3 fr=mix(vec3(.6,.67,.67),vec3(.05,.07,.075),step(.5,s)); float rim=(1.-smoothstep(.06,.06+w,abs(b)))*aa; float bars=max(1.-smoothstep(.03,.03+w,abs(o.x)),1.-smoothstep(.025,.025+w,abs(o.y-hw.y*.35)))*aa;
          vec3 V=normalize(vW-cameraPosition), RF=reflect(V,n); vec3 gl=mix(vec3(.02,.045,.05),sky(RF)*1.15,.25+.6*pow(1.-abs(dot(V,n)),3.)); float room=.45+.75*h2(id+4.), cur=step(.5,h2(id+7.))*step(abs(o.x),hw.x)*smoothstep(hw.x*.35,hw.x*.5,abs(o.x));
          vec3 lamp=mix(vec3(.80,1.,.99),vec3(.42,.92,.96),step(.68,h2(id+9.)))*room*(.35+.65*smoothstep(-hw.y,hw.y,o.y))*(1.-.45*cur)*(shop>.5?1.25:.95); float shelf=shop*step(.5,fract(fy*2.4))*step(.3,h2(floor(vec2(x*3.,fy*2.4)))); lamp*=1.-.5*shelf;
          vec3 pane=mix(gl,lamp+gl*.25,on); c=mix(c,pane/max(E,vec3(.05)),inside); c=mix(c,fr,max(rim,bars*inside)*.9); float sill=(1.-smoothstep(.05,.05+w,abs(o.y+hw.y+.1)))*step(abs(o.x),hw.x+.12)*aa; c=mix(c,fr*1.1,sill*(1.-shop));
          c*=1.-.35*smoothstep(.5,.0,o.y-hw.y)*step(hw.y,o.y)*step(abs(o.x),hw.x)*aa; if(shop>.5){ float sg=step(abs(fy-2.95),.26); vec3 sc=mix(vec3(.02,.28,.32),vec3(.55,.68,.68),step(.5,h2(id*1.7))); c=mix(c,sc,sg*aa); em+=sc*sg*aa*.35*on; } float band=1.-smoothstep(.1,.1+w,abs(fy-.1)); c=mix(c,wall*.8,band*step(.5,j)*aa); } else c*=.8; }
      c=c*E+em; gl_FragColor=vec4(haze(c,dist),1.); }` }), bx.length);
  bx.forEach((b, i) => im.setMatrixAt(i, m4.makeScale(b[3], b[1], b[4]).setPosition(b[0], b[1] / 2 + (b[7] || 0), b[2]))); im.frustumCulled = false; g.add(im);
  const rf = new THREE.BufferGeometry(), rp = [], hip = (...p) => p.forEach((v) => rp.push(...v)), A = [-0.5, 0, 0.5], B = [0.5, 0, 0.5], D = [0.5, 0, -0.5], F = [-0.5, 0, -0.5], P = [0, 1, 0.2], Q2 = [0, 1, -0.2]; hip(A, B, P, B, D, Q2, B, Q2, P, D, F, Q2, F, A, P, F, P, Q2, A, D, B, A, F, D); rf.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rf.computeVertexNormals(); rf.setAttribute("aK", new THREE.InstancedBufferAttribute(new Float32Array(roofs.map((r) => r[6])), 1));
  const rm = new THREE.InstancedMesh(rf, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "attribute float aK; varying float vK; varying vec3 vN,vW; void main(){ vK=aK; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(instanceMatrix)*normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))); gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `varying float vK; varying vec3 vN,vW; ${LIT} void main(){ vec3 n=normalize(vN); float d=length(cameraPosition-vW), a=abs(n.x)>abs(n.z)?vW.z:vW.x, f=1.-smoothstep(.1,.4,fwidth(a)+fwidth(vW.y)*2.); vec3 c=mix(vec3(.105,.15,.155),vec3(.22,.28,.285),step(.5,vK)); c*=.8+.3*n2(vW.xz*.7)+(.22*sin(a*21.)+.16*sin(vW.y*26.))*f; if(n.y<0.) c*=.3; gl_FragColor=vec4(haze(c*sky(n)*1.15,d),1.); }` }), roofs.length);
  roofs.forEach((r, i) => rm.setMatrixAt(i, m4.makeScale(r[3], r[4], r[5]).setPosition(r[0], r[1], r[2]))); rm.frustumCulled = false; g.add(rm);

  /* coconut palms: this is the Coconut Triangle. Every frond has real leaflets. */
  const palm = (fronds, leaflets) => {
    const pg = new THREE.BufferGeometry(), pp = [], pk = [], tri = (a, b, c, k) => { pp.push(...a, ...b, ...c); pk.push(...k); }, r = rng(8), bend = (y) => 0.9 * (y / 9) ** 1.8, TR = [0.2, 0.15, 0.13, 0.12, 0.11, 0.12];
    for (let s = 0; s < 5; s++) for (let i = 0; i < 7; i++) { const a = i * 0.8976, b = a + 0.8976, y0 = s * 1.8, y1 = y0 + 1.8, p = (t, y, w) => [bend(y) + Math.cos(t) * w, y, Math.sin(t) * w], l = (t) => 0.06 + 0.14 * (0.5 - 0.5 * Math.cos(t + 2.2)); tri(p(a, y0, TR[s]), p(b, y0, TR[s]), p(b, y1, TR[s + 1]), [l(a), l(b), l(b)]); tri(p(a, y0, TR[s]), p(b, y1, TR[s + 1]), p(a, y1, TR[s + 1]), [l(a), l(b), l(a)]); }
    for (let i = 0; i < fronds; i++) {
      const a = i * 2.4, lay = i / fronds, el = 1.15 - 1.45 * lay, c = Math.cos(a), s = Math.sin(a), len = 3.3 + r() * 0.7, pt = (t) => { const e = el * t - (0.9 + 0.5 * lay) * t * t; return [0.9 + c * len * t * Math.cos(e * 0.7), 9 + len * (el * t * 0.62 - (0.62 + 0.3 * lay) * t * t), s * len * t * Math.cos(e * 0.7)]; }; let p = pt(0);
      for (let k = 1; k <= 5; k++) { const n = pt(k / 5), w = 0.035 * (1.1 - k / 5); tri([p[0] - s * w, p[1], p[2] + c * w], [p[0] + s * w, p[1], p[2] - c * w], n, [0.5, 0.5, 0.6]); p = n; }
      for (let k = 0; k < leaflets; k++) { const t = 0.1 + 0.9 * k / leaflets, b = pt(t), b2 = pt(Math.min(1, t + 0.42 / leaflets)), L = 0.9 * Math.sin(Math.PI * (0.2 + 0.76 * t)) + 0.06; for (const m of [-1, 1]) { const o = [-s * m, 0, c * m], out = 0.5, e = [b[0] + (o[0] * 0.85 + c * out) * L, b[1] - L * (0.42 + 0.5 * r()), b[2] + (o[2] * 0.85 + s * out) * L]; tri(b, b2, e, [0.55, 0.55, 0.75 + 0.35 * r() * (1 - lay)]); } }
    }
    pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute("aK", new THREE.Float32BufferAttribute(pk, 1)); return pg;
  };
  const near = [[-9.6, 17.4], [9.6, 17.4], [-19.5, 5.6], [20, 6], [-16.5, 1], [17, -1], [-22, -6], [22.5, -9]], far = []; for (let z = 34; z < 180; z += 12) for (const s of [-1, 1]) near.push([s * (7 + R() * 0.5), z + (R() - 0.5) * 2]);
  for (let i = 0; i < (q.low ? 160 : 620); i++) { const a = R() * 6.28, r = 34 + R() * 400, x = Math.cos(a) * r, z = Math.sin(a) * r, u = Math.abs((((x + 24) % 48) + 48) % 48 - 24), v = Math.abs(((z % 48) + 48) % 48 - 24); if ((Math.min(u, v) > 5.2 && Math.min(u, v) < 7 || green(Math.floor(x / 48), Math.floor((z + 24) / 48)) && Math.min(u, v) > 6) && !clear(x, z)) far.push([x, z]); }
  const pm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni, vertexShader: "attribute float aK; varying float k,d; varying vec3 w; uniform float uTime; void main(){ k=aK; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); float a=max(0.,position.y-6.)*.02+step(.5,aK)*.05*length(position.xz); p.x+=sin(uTime*.9+p.z*.4+position.y*.4)*a; p.y+=sin(uTime*1.7+p.x*.7)*a*.35; w=p.xyz; d=length(cameraPosition-w); gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: `varying float k,d; varying vec3 w; ${LIT} void main(){ vec3 c=k<.45?vec3(.30,.36,.36)*(k*5.)*(.8+.3*sin(w.y*9.)):mix(vec3(.014,.050,.040),vec3(.060,.170,.132),(k-.5)*1.7); c*=k<.45?sky(vec3(0.,.2,0.))*2.2:sky(vec3(0.,1.,0.))*2.4; c+=c*vec3(.9,1.,1.)*lamps(w.xz)*exp(-w.y*.16)*2.2; gl_FragColor=vec4(haze(c,d),1.); }` });
  const Q = new THREE.Quaternion(), up = V(0, 1, 0); for (const [list, geoP] of [[near, palm(q.low ? 12 : 19, q.low ? 14 : 30)], [far, palm(9, 6)]]) { const ps = new THREE.InstancedMesh(geoP, pm, list.length); list.forEach(([x, z], i) => { const s = 0.78 + R() * 0.4; ps.setMatrixAt(i, m4.compose(V(x, -0.05, z), Q.setFromAxisAngle(up, R() * 6.28), V(s, s, s))); }); ps.frustumCulled = false; g.add(ps); }
  /* round-headed shade trees */
  const tg = new THREE.IcosahedronGeometry(1, 3), tp = tg.getAttribute("position"), tv = V(), tn = []; for (let i = 0; i < tp.count; i++) { tv.fromBufferAttribute(tp, i); const k = 0.8 + 0.28 * Math.sin(tv.x * 4.1 + 1) * Math.sin(tv.y * 3.7) + 0.2 * Math.sin(tv.z * 5.3 + tv.x * 3); tn.push(tv.x, tv.y, tv.z); tp.setXYZ(i, tv.x * k, Math.max(-0.45, tv.y * k * 0.8), tv.z * k); } tg.setAttribute("aN", new THREE.Float32BufferAttribute(tn, 3));
  const ts = []; for (let i = -9; i <= 8; i++) for (let j = -9; j <= 9; j++) { const gr = green(i, j); for (let k = 0; k < (gr ? (q.low ? 7 : 18) : q.low ? 1 : 4); k++) { const e = (R() - 0.5) * 32, f = (R() - 0.5) * (gr ? 32 : 2.4), w = R() < 0.5, x = i * 48 + 24 + (w ? e : f), z = j * 48 + (w ? f : e); if (Math.hypot(x, z) < RAD && !clear(x, z)) ts.push([x, z]); } }
  const tm = new THREE.InstancedMesh(tg, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "attribute vec3 aN; varying vec3 n,w; void main(){ n=aN; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: `varying vec3 n,w; ${LIT} void main(){ float d=length(cameraPosition-w), f=n2(w.xz*3.+w.y*2.)*.6+n2(w.xz*9.+w.y*7.)*.4; vec3 c=vec3(.026,.092,.074)*(.45+1.1*f)*sky(normalize(n))*2.3*mix(.45,1.1,smoothstep(-.4,.6,n.y)); c+=vec3(.02,.05,.045)*lamps(w.xz)*exp(-w.y*.2); gl_FragColor=vec4(haze(c,d),1.); }` }), ts.length);
  ts.forEach(([x, z], i) => { const s = 2 + R() * 2.2; tm.setMatrixAt(i, m4.compose(V(x, s * 0.75, z), Q.setFromAxisAngle(up, R() * 6.28), V(s, s * (0.9 + R() * 0.3), s))); }); tm.frustumCulled = false; g.add(tm);

  /* street lamps, and long-exposure trails of the traffic */
  const lampAt = [], posts = []; for (let i = -8; i <= 8; i++) for (let z = -396; z <= 396; z += 24) for (const [x, y, ry] of [[i * 48 + 4.8, z, 0], [z, i * 48 + 24 + 4.8, 1]]) { if (Math.hypot(x, y) > (q.low ? 160 : 400) || (Math.abs(x) < 24.5 && y > -24 && y < 19) || (Math.abs(x) < 6 && y > 19 && y < 62)) continue; lampAt.push([x - (ry ? 0 : 1.1), 6.4, y - (ry ? 1.1 : 0), 0.8, tint(C.ice, 1.5)]); if (Math.hypot(x, y - 20) < 120) posts.push([x, y, ry]); }
  const pole = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: `varying vec3 w; ${LIT} void main(){ gl_FragColor=vec4(haze(vec3(.02,.034,.037),length(cameraPosition-w)),1.); }` }), posts.length * 2); posts.forEach(([x, z, r], i) => { pole.setMatrixAt(i * 2, m4.makeScale(0.11, 6.5, 0.11).setPosition(x, 0, z)); pole.setMatrixAt(i * 2 + 1, m4.makeScale(r ? 0.09 : 1.3, 0.08, r ? 1.3 : 0.09).setPosition(x - (r ? 0 : 0.62), 6.46, z - (r ? 0.62 : 0))); }); pole.frustumCulled = false; g.add(pole, glows(lampAt, { min: 1.2, max: 46, far: 1500 }));
  const tl = new Lines(8); for (let i = -8; i <= 8; i++) { const x = i * 48, z = i * 48 + 24, Lx = Math.sqrt(Math.max(0, RAD * RAD - x * x)), Lz = Math.sqrt(Math.max(0, RAD * RAD - z * z)); for (const o of [-1.9, 1.9]) { if (i) tl.add(o > 0 ? [[x + o, 0.6, Lx], [x + o, 0.6, -Lx]] : [[x + o, 0.6, -Lx], [x + o, 0.6, Lx]], tint(o > 0 ? C.ice : C.cyan, 0.02)); if (Lz) tl.add(o > 0 ? [[-Lz, 0.6, z + o], [Lz, 0.6, z + o]] : [[Lz, 0.6, z + o], [-Lz, 0.6, z + o]], tint(o > 0 ? C.ice : C.cyan, 0.02)); } }
  const traffic = tl.build({ uWidth: 0.3, uMin: 0.8, uMax: 7, uPulse: 0.5, uPeriod: 150, uSpeed: 0.07 }); g.add(traffic);
  g.update = (t) => { traffic.opacity(1 - ramp(0.24, 0.27, t)); };
  return g;
}
/* the sky over the town: dusk light, with slow cloud streaks */
function heavens() {
  const m = new Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthTest: false, uniforms: { ...G, uO: { value: 0 } }, vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*900.+cameraPosition,1.); }", fragmentShader: `varying vec3 d; uniform float uTime,uO; ${SKY}
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
    void main(){ vec3 D=normalize(d); vec3 c=dusk(D); float y=abs(D.y); vec2 p=D.xz/(y+.16)*vec2(.9,1.7)+vec2(uTime*.012,uTime*.004); float f=0.,k=.5; for(int i=0;i<5;i++){ f+=k*n(p); p=p*2.07+4.1; k*=.5; } float cl=smoothstep(.47,.78,f)*smoothstep(.02,.16,y); vec3 lit=mix(vec3(.11,.27,.295),vec3(.62,.82,.80),smoothstep(.5,.0,y)*(.35+.65*max(dot(normalize(D.xz),normalize(vec2(-.62,-.78))),0.))); c=mix(c,lit*(1.15-.55*smoothstep(.55,.85,f)),cl*.72); gl_FragColor=vec4(c,uO); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* ================================================================== 3. HEAD OFFICE + TERMINAL */
const DEV = V(2.6, 1.5, -2.82);                       // terminal centre, facing +z
export const SENSOR = V(DEV.x + 0.083, DEV.y - 0.088, DEV.z + 0.029);

export function envMap(renderer) {                     // studio reflections in the same palette
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer);
  s.add(new Mesh(new THREE.SphereGeometry(10, 24, 16), basic({ color: "#04191f", side: THREE.BackSide })));
  const add = (w, h, x, y, z, c, k) => { const m = plane(w, h, lit(c, k)); m.material.side = THREE.DoubleSide; m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(3, 9, -6, 2, 4, "#a9f4f5", 5); add(1.2, 8, 6, 1, 4, "#33dddd", 7); add(8, 1, 0, 7, 2, "#e2ffff", 8); add(1, 5, 5, -2, -5, "#22ccdd", 6); add(7, 2, 0, -6, 4, "#0d5a66", 2); add(2, 3, -2, 1, 8, "#aaf6f6", 1.5);
  const t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}

export function screenTexture(ok, part) {             // part: "back" = empty screen, "words" = only what is written on it, nothing = both
  return paint(768, 1200, (x) => {
    const w = 512, h = 800; x.scale(1.5, 1.5);
    if (part !== "words") {
    const g = x.createLinearGradient(0, 0, w * 0.6, h); g.addColorStop(0, "#04333d"); g.addColorStop(1, "#00161b"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(165,243,252,.06)"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.8, 0); x.lineTo(w * 0.28, h); x.lineTo(0, h); x.fill();
    } if (part === "back") return;
    x.textAlign = "left"; x.fillStyle = "#a3dfe2"; x.font = `500 26px ${FONT.t}`; x.fillText("Head Office", 34, 58); x.textAlign = "right"; x.fillText("Wi-Fi", w - 34, 58);
    x.textAlign = "center"; x.fillStyle = "#f1ffff"; x.font = `600 118px ${FONT.d}`; x.fillText("08:24", w / 2, 216); x.font = `500 32px ${FONT.t}`; x.fillStyle = "#a3dfe2"; x.fillText("AM", w / 2, 264);
    x.save(); x.translate(w / 2, 438); const a = "#55eeee"; const gl = x.createRadialGradient(0, 0, 10, 0, 0, 170); gl.addColorStop(0, ok ? "rgba(85,238,238,.62)" : "rgba(34,204,221,.42)"); gl.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gl; x.fillRect(-200, -170, 400, 340);
    x.strokeStyle = a; x.lineWidth = 8; x.lineCap = x.lineJoin = "round";
    if (ok) { x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 86, 0, 6.3); x.stroke(); x.lineWidth = 18; x.beginPath(); x.moveTo(-38, 4); x.lineTo(-10, 34); x.lineTo(42, -30); x.stroke(); }
    else if (ART.img) { const c = document.createElement("canvas"), W = 300, H = 375; c.width = W; c.height = H; const y = c.getContext("2d", { willReadFrequently: true }); y.drawImage(ART.img, 0, 0, 512, 640, -W * 0.5, -H * 0.5, W * 2, H * 2); const im = y.getImageData(0, 0, W, H), d = im.data; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, e = Math.hypot((i / W - 0.5) * 2.08, (j / H - 0.5) * 2.02), v = clamp((d[k] - 118) / 34); d[k] = 120; d[k + 1] = 246; d[k + 2] = 246; d[k + 3] = 255 * v * (1 - ramp(0.86, 1, e)); } y.putImageData(im, 0, 0); x.drawImage(c, -80, -100, 160, 200); }
    else for (let i = 1; i <= 6; i++) { const r = ridgeArch(i * 0.155); x.beginPath(); r.forEach(([X, Y], k) => { if (Y < -0.62 + 0.05 * i) return; k ? x.lineTo(X * 88, -Y * 88 - 12) : x.moveTo(X * 88, -Y * 88 - 12); }); x.stroke(); }
    x.restore(); x.fillStyle = ok ? "#c9ffff" : "#f1ffff"; x.font = `600 46px ${FONT.d}`;
    if (ok) { x.fillText("Verified", w / 2, 640); x.font = `500 32px ${FONT.t}`; x.fillStyle = "#a3dfe2"; x.fillText("Clock-in recorded", w / 2, 696); } else { x.fillText("Place finger", w / 2, 636); x.fillText("on sensor", w / 2, 692); }
  });
}

/* wall terminal; built in metres, centred on its body */
export function terminal(env, split) {
  const g = new Group(), std = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: env, envMapIntensity: 1, ...o });
  g.add(new Mesh(slab(0.318, 0.452, 0.05, 0.034, 0.006, 10), std("#8fa5aa", 0.24, 1)));
  const face = new Mesh(slab(0.302, 0.436, 0.012, 0.028, 0.003, 10), std("#04090c", 0.12, 0.35, { envMapIntensity: 0.55 })); face.position.z = 0.022; g.add(face);
  const part = split ? "back" : undefined, a = screenTexture(false, part), b = screenTexture(true, part), scr = plane(0.148, 0.231, basic({ map: a })); scr.material.color.setScalar(0.66); scr.position.set(-0.062, 0.028, 0.0286); g.add(scr);
  const led = new Mesh(slab(0.2, 0.0085, 0.003, 0.004, 0.0008), lit(PAL.ice, 2.2)); led.position.set(0, 0.185, 0.028); g.add(led);
  /* camera module */
  const ringG = new THREE.TorusGeometry(0.029, 0.0032, 12, 48), ring = new Mesh(ringG, std("#a6babd", 0.2, 1)); ring.position.set(0.083, 0.098, 0.0285); g.add(ring);
  const lens = new Mesh(new THREE.SphereGeometry(0.029, 32, 16, 0, 6.3, 0, 1.2), std("#02060a", 0.04, 0.6, { envMapIntensity: 1.8 })); lens.rotation.x = Math.PI / 2; lens.scale.set(1, 0.5, 1); lens.position.set(0.083, 0.098, 0.018); g.add(lens);
  const iris = new Mesh(new THREE.TorusGeometry(0.013, 0.0012, 8, 32), lit(PAL.cyan, 1.4)); iris.position.set(0.083, 0.098, 0.0335); g.add(iris);
  /* sensor well */
  const sx = 0.083, sy = -0.088;
  const well = new Mesh(slab(0.082, 0.1, 0.004, 0.014, 0.0015), std("#0b161c", 0.35, 0.7)); well.position.set(sx, sy, 0.0272); g.add(well);
  const glassM = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...G, uO: { value: 1 }, uScan: { value: 0 }, uRead: { value: 0 }, uLeft: { value: 0 }, uT: { value: ART.tex } }, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float uO,uScan,uTime,uRead,uLeft; uniform sampler2D uT; varying vec2 u; void main(){ vec2 q=abs(u-.5)*2.; vec2 r=max(q-vec2(.72,.78),0.)/vec2(.28,.22); float d=length(r); if(d>1.) discard;
    vec3 c=mix(vec3(.003,.065,.075),vec3(.03,.50,.55),pow(u.y,1.4)*.5+.12*(1.-d)); c+=vec3(.16,.92,.95)*smoothstep(.8,1.,max(max(q.x,q.y),d*1.02))*.4; float y=.5+.46*cos(uRead*12.566); c+=vec3(.5,1.,1.)*(smoothstep(.04,.0,abs(u.y-y))*2.4+smoothstep(.3,0.,abs(u.y-y))*.4)*uScan;
    float s=texture2D(uT,(u-.5)*vec2(1.16,1.12)+.5).r-.52, w=fwidth(s)*.8+.02, e=1.-smoothstep(.74,.98,length((u-.5)*vec2(2.3,2.1))); c+=vec3(.36,1.,1.)*smoothstep(-w,w,s)*e*uLeft*(1.1+.25*sin(uTime*2.2+u.y*9.)); gl_FragColor=vec4(c,uO); }` });
  const glass = plane(0.056, 0.07, glassM); glass.position.set(sx, sy, 0.0296); g.add(glass);
  const hole = plane(0.056, 0.07, new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u; void main(){ vec2 q=abs(u-.5)*2.; vec2 r=max(q-vec2(.72,.78),0.)/vec2(.28,.22); if(length(r)>1.) discard; gl_FragColor=vec4(.0012,.0055,.0085,1.); gl_FragDepth=1.; }" })); hole.position.set(sx, sy, 0.0294); hole.renderOrder = 3; g.add(hole); glass.renderOrder = 8;
  const rf = paint(256, 128, (x) => { x.strokeStyle = "#a6f6f6"; x.lineWidth = 6; x.lineCap = "round"; x.fillStyle = "#a6f6f6"; x.beginPath(); x.arc(128, 64, 10, 0, 7); x.fill(); for (let i = 1; i < 4; i++) for (const s of [0, Math.PI]) { x.beginPath(); x.arc(128, 64, 12 + i * 15, s - 0.75, s + 0.75); x.stroke(); } });
  const rfid = plane(0.08, 0.04, basic({ map: rf, transparent: true })); rfid.position.set(-0.062, -0.14, 0.0286); g.add(rfid);
  g.screen = scr;
  g.state = (ok, scan, see, read = 0, left = 0) => { glassM.uniforms.uRead.value = read; glassM.uniforms.uLeft.value = left; scr.material.map = ok ? b : a; led.material.color.set(ok ? PAL.ok : PAL.ice).multiplyScalar(ok ? 2.6 : 2.2); glassM.uniforms.uScan.value = scan; glassM.uniforms.uO.value = see; glass.visible = see > 0.01; hole.visible = see < 0.99; };
  return g;
}

/* melts capsules [a, b, r0, r1, colour?] together and skins them (distance field + surface nets) */
export function blob(S, lo, st, N, K = 0.5) {
  const f = (x, y, z) => {
    let d = 1e3;
    for (const [a, b, r0, r1] of S) { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], h = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1)), e = Math.hypot(x - a[0] - X * h, y - a[1] - Y * h, z - a[2] - Z * h) - lerp(r0, r1, h), m = clamp(0.5 + 0.5 * (d - e) / K); d = lerp(d, e, m) - K * m * (1 - m); }
    return d;
  };
  const at = (i, j, k) => i + N[0] * (j + N[1] * k), F = new Float32Array(N[0] * N[1] * N[2]), id = new Int32Array(F.length).fill(-1), P = [], I = [];
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[at(i, j, k)] = f(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    const v = []; let s = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) s++; } if (!s || s === 8) continue;
    let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * st, lo[1] + (j + y / n) * st, lo[2] + (k + z / n) * st);
  }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const o = F[at(i, j, k)] < 0, q = (a, b, c, d, w) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; w ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    if (o !== F[at(i + 1, j, k)] < 0) q(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o);
    if (o !== F[at(i, j + 1, k)] < 0) q(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o);
    if (o !== F[at(i, j, k + 1)] < 0) q(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o);
  }
  const nr = []; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], e = 0.12, v = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); nr.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(I);
  return g;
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
export function* handSteps(light = {}) {
  const st = 0.235, lo = [-3.4, -24, -0.2], N = [60, 112, 44], F = new Float32Array(N[0] * N[1] * N[2]).fill(50), at = (i, j, k) => i + N[0] * (j + N[1] * k);
  const cap = (x, y, z, [a, b, r0, r1]) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], h = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1)); return Math.hypot(x - a[0] - X * h, y - a[1] - Y * h, z - a[2] - Z * h) - lerp(r0, r1, h); };
  for (const s of BONES) { yield; const [a, b, r0, r1, K] = s, r = Math.max(r0, r1) + K + st * 3, lim = [0, 1, 2].map((c) => [Math.max(0, Math.floor((Math.min(a[c], b[c]) - r - lo[c]) / st)), Math.min(N[c] - 1, Math.ceil((Math.max(a[c], b[c]) + r - lo[c]) / st))]); for (let k = lim[2][0]; k <= lim[2][1]; k++) for (let j = lim[1][0]; j <= lim[1][1]; j++) for (let i = lim[0][0]; i <= lim[0][1]; i++) { const o = at(i, j, k), d = F[o], e = cap(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st, s), m = clamp(0.5 + 0.5 * (d - e) / K); F[o] = lerp(d, e, m) - K * m * (1 - m); } }
  for (let k = 0; k < N[2]; k++) { const z = lo[2] + k * st; if (z < 0.6) for (let o = at(0, 0, k), e = o + N[0] * N[1]; o < e; o++) F[o] = Math.max(F[o], 0.04 - z); }                        // the fingertip flattens against the glass
  const S = (x, y, z) => { const a = clamp((x - lo[0]) / st, 0, N[0] - 1.001), b = clamp((y - lo[1]) / st, 0, N[1] - 1.001), c = clamp((z - lo[2]) / st, 0, N[2] - 1.001), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, o = at(i, j, k), X = N[0], Y = N[0] * N[1]; return lerp(lerp(lerp(F[o], F[o + 1], u), lerp(F[o + X], F[o + X + 1], u), v), lerp(lerp(F[o + Y], F[o + Y + 1], u), lerp(F[o + Y + X], F[o + Y + X + 1], u), v), w); };
  const id = new Int32Array(F.length).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < N[2] - 1; k++) { if (k % 6 === 0) yield; for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let s = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) s++; } if (!s || s === 8) continue; let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; } id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * st, lo[1] + (j + y / n) * st, lo[2] + (k + z / n) * st); } }
  for (let k = 1; k < N[2] - 1; k++) { if (k % 6 === 0) yield; for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const o = F[at(i, j, k)] < 0, q = (a, b, c, d, w) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; w ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); }; if (o !== F[at(i + 1, j, k)] < 0) q(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o); if (o !== F[at(i, j + 1, k)] < 0) q(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o); if (o !== F[at(i, j, k + 1)] < 0) q(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o); } }
  const nr = [], ao = []; for (let i = 0; i < P.length; i += 3) { if (i % 2400 === 0) yield; const x = P[i], y = P[i + 1], z = P[i + 2], e = 0.3, n = V(S(x + e, y, z) - S(x - e, y, z), S(x, y + e, z) - S(x, y - e, z), S(x, y, z + e) - S(x, y, z - e)).normalize(); let a = 0; for (const [d, w] of [[0.35, 0.9], [0.8, 0.6], [1.5, 0.4], [2.6, 0.22]]) a += Math.max(0, d - S(x + n.x * d, y + n.y * d, z + n.z * d)) * w / d; nr.push(n.x, n.y, n.z); ao.push(clamp(1.06 - a * 0.62, 0.08, 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute("aO", new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(I);
  const env = light.env || { value: null }, U = { ...G, uO: { value: 1 }, uOk: { value: 0 }, uScan: { value: 0 }, uLine: { value: 0 }, uEnv: env };
  const VSH = "attribute float aO; varying vec3 n,p,w,N0; varying float o; void main(){ p=position; N0=normal; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=normalize(mat3(modelMatrix)*normal); o=aO; gl_Position=projectionMatrix*viewMatrix*q; }";
  const LIGHT = `uniform float uO,uTime,uOk,uScan,uLine; uniform samplerCube uEnv; varying vec3 n,p,w,N0; varying float o;
    float h3(vec3 q){ q=fract(q*.3183099+.1); q*=17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec3 room(vec3 N){ float a=N.y*.5+.5; return mix(vec3(.17,.215,.22),vec3(.80,.93,.94),a*a)+vec3(.55,.62,.62)*pow(max(dot(N,normalize(vec3(-.25,.85,.5))),0.),2.); }
    vec3 pad(vec3 N){ vec3 L=vec3(0.,.25,.25)-p; float d=length(L); return vec3(.10,.86,.95)*(.55+2.6*uScan)*(1./(1.+d*d*.16))*max(0.,dot(N,L/d)*.6+.4); }`;
  const skin = new Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: VSH, fragmentShader: `${LIGHT}
    float seg(vec2 q,vec2 a,vec2 b){ vec2 pa=q-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
    float bumpAt(vec3 q){ /* skin: soft pores and a faint web of lines everywhere, thin folds over the two joints */
      float wv=n3(q*1.6)*.35, h=n3(q*8.)*.012+n3(q*19.)*.005, a=abs(sin(dot(q,vec3(.83,.55,.10))*6.6+wv*4.)), b=abs(sin(dot(q,vec3(-.56,.83,.0))*5.8+wv*3.+1.)); h-=.0045*(smoothstep(.7,1.,a)+smoothstep(.7,1.,b));
      vec3 d1=q-vec3(.28,-2.15,1.34), d2=q-vec3(.82,-4.9,2.6), ax=normalize(vec3(-.2,.86,-.36)); float s1=dot(d1,ax), s2=dot(d2,ax), r1=length(d1), r2=length(d2);
      h-=.042*(exp(-pow((s1-.02+wv-.17)*8.,2.))+.6*exp(-pow((s1+.28+wv-.17)*9.,2.)))*smoothstep(1.5,.8,r1); h-=.028*(exp(-pow((s2+wv-.17)*7.,2.))+.7*exp(-pow((s2+.42+wv-.17)*8.,2.))+.7*exp(-pow((s2-.4+wv-.17)*8.,2.)))*smoothstep(1.9,.9,r2); return h; }
    void main(){ vec3 N=normalize(n), M=normalize(N0), V=normalize(cameraPosition-w);
      /* finger nail on the far side of the tip */
      vec3 ax=normalize(vec3(-.10,.955,-.20)), sd=normalize(cross(ax,vec3(0.,0.,1.))), up=cross(sd,ax), c0=vec3(.04,-.30,1.50); float U1=dot(p-c0,ax), V1=dot(p-c0,sd), top=dot(M,up); vec2 nq=vec2(V1/.60,(U1-.05)/.80); float ed=pow(abs(nq.x),2.6)+pow(abs(nq.y),nq.y<0.?2.2:3.4), nail=(1.-smoothstep(.90,1.0,ed))*smoothstep(.25,.45,top), fold=smoothstep(.86,1.0,ed)*(1.-smoothstep(1.0,1.5,ed))*smoothstep(.15,.4,top);
      float e=.03; vec3 g=vec3(bumpAt(p+vec3(e,0.,0.)),bumpAt(p+vec3(0.,e,0.)),bumpAt(p+vec3(0.,0.,e)))-bumpAt(p); g=(g-M*dot(g,M))/e; vec3 M2=normalize(M-g*(1.-nail)*.62); mat3 B=mat3(normalize(cross(vec3(0.,1.,.01),N)),vec3(0.),N); B[1]=cross(N,B[0]); mat3 A=mat3(normalize(cross(vec3(0.,1.,.01),M)),vec3(0.),M); A[1]=cross(M,A[0]); N=normalize(B*(transpose(A)*M2));
      float fold2=clamp(1.+(bumpAt(p)-.012)*5.,.55,1.1), k=o*mix(fold2,1.,nail);
      /* warm brown skin, redder over the joints and knuckles, a few faint veins on the back of the hand */
      vec3 alb=mix(vec3(.285,.108,.052),vec3(.345,.138,.068),n3(p*.8)); float fl=smoothstep(1.3,.2,length(p-vec3(.28,-2.15,2.1)))*.45+smoothstep(1.5,.2,length(p-vec3(.82,-4.9,3.4)))*.5;
      fl+=.3*(smoothstep(1.5,.3,length(p-vec3(1.7,-8.7,4.4)))+smoothstep(1.5,.3,length(p-vec3(3.75,-8.3,4.6)))+smoothstep(1.5,.3,length(p-vec3(5.7,-8.7,4.4)))+smoothstep(1.4,.3,length(p-vec3(7.45,-9.5,4.0)))); alb=mix(alb,vec3(.40,.125,.062),clamp(fl,0.,.75));
      float vn=min(min(seg(p.xy,vec2(2.7,-10.),vec2(3.5,-14.5)),seg(p.xy,vec2(3.5,-14.5),vec2(4.3,-20.))),min(seg(p.xy,vec2(4.9,-9.8),vec2(5.0,-14.5)),seg(p.xy,vec2(5.0,-14.5),vec2(5.3,-20.))))+(n3(p*1.4)-.5)*.3; alb=mix(alb,alb*vec3(.78,.86,1.02)*.88,smoothstep(.2,.0,vn)*smoothstep(.45,.85,M.z)*smoothstep(-9.5,-12.,p.y)*.5);
      alb*=.94+.12*n3(p*5.); alb=mix(alb,vec3(.46,.20,.17)*(1.+.05*sin(V1*38.)),nail); alb=mix(alb,vec3(.66,.58,.52),nail*smoothstep(.62,.80,nq.y)); alb*=1.-.4*fold;
      /* a warm lamp from above-left, teal light from the sensor and the room */
      vec3 Lk=normalize(vec3(-.35,.85,.55)); float kd=dot(N,Lk), wr=clamp((kd+.4)/1.4,0.,1.); wr=wr*wr*(3.-2.*wr); vec3 key=vec3(1.,.86,.72)*1.5, sky=mix(vec3(.04,.09,.11),vec3(.30,.44,.47),N.y*.5+.5); float ev=1.-max(dot(N,V),0.);
      vec3 c=alb*((key*wr+sky)*k+pad(N)*mix(1.,k,.6)*1.1);
      c+=alb*vec3(.9,.22,.12)*key*smoothstep(-.35,.35,kd)*(1.-smoothstep(.15,.7,kd))*.34*k;                  /* blood under the skin where the light turns away */
      c+=alb*vec3(.85,.25,.12)*pow(ev,2.4)*.5*k*(.4+.6*smoothstep(-.4,.6,kd)); c+=vec3(.05,.42,.48)*pow(ev,3.)*.5*k;   /* glow at thin edges, teal rim */
      float thin=exp(-length(p-vec3(0.,.1,.5))*.95); c+=vec3(.07,.85,.92)*thin*(.10+1.15*uScan)*(.35+.65*pow(ev,1.2));
      vec3 R=reflect(-V,N), H=normalize(Lk+V); float f=.03+.9*pow(ev,5.), gl=mix(.30,.7,nail)*k, nh=max(dot(N,H),0.); c+=(textureLod(uEnv,R,mix(4.6,2.2,nail)).rgb*f*1.2+vec3(1.,.9,.78)*(pow(nh,mix(22.,150.,nail))*mix(.07,.42,nail)+pow(nh,90.)*.03*(1.-nail)))*gl;
      float beam=exp(-pow((p.y-uLine)*3.4,2.))*uScan*smoothstep(2.2,.3,p.z); c+=vec3(.35,1.1,1.15)*beam*1.1; c+=vec3(.12,.9,.95)*uOk*pow(ev,2.5)*.5*smoothstep(-9.,0.,p.y);
      gl_FragColor=vec4(c,uO); }` })); skin.renderOrder = 8;
  /* shirt cuff and jacket sleeve: tubes round the wrist with a few soft folds */
  const sleeve = (a, b, r0, r1, fold, col, seed) => {
    const n = 44, m = 18, pos = [], nor = [], o2 = [], ix = [], d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize(); const s = V().crossVectors(d, V(0, 0, 1)).normalize(), u = V().crossVectors(s, d), R = (t, q) => lerp(r0, r1, t) * (1 + fold * (Math.sin(q * 3 + t * 9 + seed) * Math.sin(t * 11 + q) * 0.6 + 0.5 * Math.sin(t * 23 + 2 * Math.sin(q + seed)))), pt = (t, q, k = 1) => { const r = R(t, q) * k; return [a[0] + d.x * L * t + (s.x * Math.cos(q) * 1.12 + u.x * Math.sin(q) * 0.86) * r, a[1] + d.y * L * t + (s.y * Math.cos(q) * 1.12 + u.y * Math.sin(q) * 0.86) * r, a[2] + d.z * L * t + (s.z * Math.cos(q) * 1.12 + u.z * Math.sin(q) * 0.86) * r]; };
    const rows = [[0.05, 0.86], [0.004, 0.93], [0, 0.985], [0.012, 1]]; for (let i = 1; i <= m; i++) rows.push([0.012 + 0.988 * i / m, 1]);
    rows.forEach(([t, k], i) => { for (let j = 0; j <= n; j++) { const q = j / n * Math.PI * 2, e = 0.01, p = pt(t, q, k), x = pt(t, q + e, k), y = i < 3 ? pt(rows[i + 1][0], q, rows[i + 1][1]) : pt(t + e, q, k), v = V(x[0] - p[0], x[1] - p[1], x[2] - p[2]).cross(V(y[0] - p[0], y[1] - p[1], y[2] - p[2])).normalize(); pos.push(...p); nor.push(v.x, v.y, v.z); o2.push(i === 0 ? 0.15 : i === 1 ? 0.6 : 0.92); if (i < rows.length - 1 && j < n) { const z = i * (n + 1) + j; ix.push(z, z + 1, z + n + 2, z, z + n + 2, z + n + 1); } } });
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g2.setAttribute("aO", new THREE.Float32BufferAttribute(o2, 1)); g2.setIndex(ix);
    const c = new Mesh(g2, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U, vertexShader: VSH, fragmentShader: `${LIGHT} void main(){ vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.); float q=atan(p.x-5.5,p.z-5.), wv=.88+.16*sin((p.x+p.y)*26.)*sin((p.x-p.y)*26.); vec3 c=${col}*wv*(room(N)*o+pad(N)*.7); gl_FragColor=vec4(c,uO*smoothstep(-40.,-33.,p.y)); }` })); c.renderOrder = 8; return c;
  };
  const m = new Group(); m.add(skin, sleeve([5.2, -18.6, 4.7], [7.6, -29, 8.2], 3.05, 3.3, 0.012, "vec3(.60,.68,.69)", 1), sleeve([5.75, -20.9, 5.5], [10.6, -42, 12.6], 3.65, 5.4, 0.035, "vec3(.030,.105,.120)", 4)); m.u = U; m.scale.setScalar(0.01); return m;
}
export const hand = (light) => { const g = handSteps(light); let r; do r = g.next(); while (!r.done); return r.value; };

/* the finger scan on the wall: a whole fingerprint, read line by line, with the points a scanner matches */
const MINU = [[0.3359, -0.1813, 1], [-0.2227, 0.2734, 3], [0.2207, 0.3, 1], [-0.0762, -0.3141, 1], [-0.3301, -0.1, 1], [-0.3477, 0.0172, 1], [0.0762, 0.3984, 3], [0.3086, -0.0453, 3], [0.1992, 0.1828, 3], [0.1016, -0.36, 1]], NET = [[0, 7], [7, 8], [8, 2], [2, 6], [6, 1], [1, 5], [5, 4], [4, 3], [3, 9], [9, 0]];
function printWall(w, h, slim) {
  const u = { ...G, uT: { value: ART.tex || null }, uO: { value: 0 }, uRead: { value: 2 }, uOk: { value: 0 } }, v2 = (a) => `vec2(${(a[0] * w).toFixed(4)},${(a[1] * h).toFixed(4)})`;
  const marks = slim ? "" : MINU.map((m, i) => `{ vec2 q=P-${v2(m)}; float k=smoothstep(${m[1].toFixed(3)}+.03,${m[1].toFixed(3)}-.01,uRead), d=length(q), r=.0135+.02*(1.-k); a+=k*(line(abs(d-r),.0007)*1.7+line(d,.0022)*2.4${i % 2 ? "+line(max(abs(abs(q.x)-.019),abs(q.y)-.005),.0006)*1.2" : ""}); }`).join("\n") + NET.map(([a, b]) => `{ float k=smoothstep(${Math.max(MINU[a][1], MINU[b][1]).toFixed(3)}-.02,${Math.max(MINU[a][1], MINU[b][1]).toFixed(3)}-.10,uRead); vec2 A=${v2(MINU[a])},B=${v2(MINU[b])},e=normalize(B-A); A+=e*.0135; B-=e*.0135; vec2 p=P-A,s=B-A; float t=clamp(dot(p,s)/dot(s,s),0.,1.); a+=k*line(length(p-s*t),.00045)*(.55+.9*exp(-pow((fract(uTime*.35+${(a * 0.37 % 1).toFixed(2)})-t)*7.,2.))); }`).join("\n");
  const m = plane(w, h, new THREE.ShaderMaterial({ ...glowBlend, uniforms: u, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform sampler2D uT; uniform float uO,uRead,uOk,uTime; varying vec2 v; float line(float d,float w){ float f=fwidth(d)+1e-5; return (1.-smoothstep(w,w+f*1.2,d))*min(1.,w*2.4/f+.35); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
    void main(){ vec2 P=(v-.5)*vec2(${w.toFixed(3)},${h.toFixed(3)}), q=(v-.5)*2.; float s=texture2D(uT,v).r-.53, f=fwidth(s)*.9+.02, r=smoothstep(-f,f,s)*(.55+.45*smoothstep(.0,.45,s)); r*=.62+.38*smoothstep(.25,.5,n(v*vec2(90.,110.)));
      float R=length(q*vec2(1.04,1.)), edge=1.-smoothstep(.70,.98,R+.10*(n(v*9.)-.5)), open=smoothstep(uO*1.25,uO*1.25-.22,R); float y=v.y-.5, read=smoothstep(uRead-.004,uRead+.004,y)*step(-.9,uRead);
      float tide=exp(-pow((fract(uTime*.085)*1.8-.4-v.y)*5.,2.)); float a=r*edge*open*(.085+.16*tide+read*(.34+.62*exp(-max(0.,y-uRead)*9.))+uOk*.38), bar=exp(-abs(y-uRead)*120.)*step(-.6,uRead)*step(uRead,.6)*(1.-smoothstep(.75,1.,abs(q.x))); a+=bar*.9+exp(-abs(y-uRead)*18.)*step(-.6,uRead)*step(uRead,.6)*edge*.10;
      ${marks} vec3 c=mix(vec3(.04,.60,.68),vec3(.42,1.,1.),clamp(a*.8,0.,1.)); gl_FragColor=vec4(c*a*1.15,1.); }` }));
  m.renderOrder = 3; m.u = u; return m;
}

async function office(env, q, logo, renderer, breathe, pre, fonts, art) {
  const g = new Group(), of = await buildOffice(renderer, q, ASSETS, G.uTime, breathe, pre, fonts), logos = (await art, await logo), Z0 = 8, Z1 = -9; g.add(of.root); g.U = of.U; g.kit = of; of.U.k.value = 1.2;
  const soft = lit(PAL.cyan, 1.5);
  /* company wall: the real logos on lit plates, with clean lettering */
  const signC = sheet(2048, 1054, (x) => {
    x.textBaseline = "middle"; x.imageSmoothingQuality = "high";
    ["APPLANTICS (PVT) LTD", "POSSYSTEM.LK", "ATTENDANCESYSTEM.LK"].forEach((s, i) => {
      const y = 176 + i * 337, r = 124, X0 = 34; x.save(); x.shadowColor = "rgba(0,12,15,.85)"; x.shadowBlur = 26; x.shadowOffsetY = 12;
      { const p = x.createLinearGradient(0, y - r, 0, y + r); p.addColorStop(0, "#ffffff"); p.addColorStop(1, "#d8ecee"); if (i === 2) { p.addColorStop(0, "#3fdbe5"); p.addColorStop(0.001, "#28c4d2"); p.addColorStop(0.999, "#0b7f91"); } x.fillStyle = p; rr(x, X0, y - r, r * 2, r * 2, 76); x.fill(); }
      x.restore(); if (logos && i < 2) { const e = r * 0.72; x.drawImage(logos, i * 512, 0, 512, 512, X0 + r - e, y - e, e * 2, e * 2); }
      if (i === 2 && logos) { const e2 = r * 0.8; x.drawImage(logos, 30, 512, 326, 326, X0 + r - e2, y - e2, e2 * 2, e2 * 2); }
      x.save(); x.shadowColor = "rgba(0,12,15,.9)"; x.shadowBlur = 14; x.shadowOffsetY = 9; x.fillStyle = "#f4ffff"; if (i === 2 && logos) x.drawImage(logos, 561, 566, 1462, 170, 336, y - 68, 1316, 153); else { x.font = `700 134px ${FONT.d}`; x.fillText(s, 336, y + 8, 1680); } x.restore();
    });
  });
  const signM = ink(inkTex(signC)), sg = plane(4.42, 2.275, signM); sg.position.set(-3.0, 2.15, Z1 + 0.05); sg.layers.set(INK); g.add(sg);
  /* solid things the lettering can be hidden behind */
  const veil = basic({ colorWrite: false }), shade = new Group(), hide = (to, ...b) => { const c = box(...b, veil); c.layers.set(INK); to.add(c); };
  hide(g, 6.22, 3.4, 0.3, 4, 1.7, -3); hide(g, 3.9, 1.1, 1, -3.2, 0.55, -7.5); for (const x of [-4.2, -2.3]) hide(g, 0.52, 0.31, 0.04, x, 1.03, -7.62); hide(g, 0.4, 3.4, 0.4, -4.62, 1.7, -5.7);
  for (const s of [-1, 1]) { hide(shade, 0.12, 3.1, 0.22, s * 1.93, 1.55, 8.1); hide(shade, 0.12, 3.4, 0.12, s * 4.8, 1.7, 11); } hide(shade, 4, 0.2, 0.22, 0, 3.07, 8.1); hide(shade, 22.5, 1, 1, 0, 3.6, 8.1); hide(shade, 10.2, 0.2, 3.1, 0, 3.52, 9.7); for (let i = 0; i <= 18; i++) { const x = lerp(-10.7, 10.7, i / 18); if (Math.abs(x) > 1.8) hide(shade, 0.05, 3.4, 0.14, x, 1.7, 8.12); } hide(shade, 0.4, 3.4, 0.4, -4.62, 1.7, 6.6); g.add(shade);
  const name = sheet(2048, 340, (x) => { x.shadowBlur = 14; x.shadowColor = "rgba(0,16,20,.95)"; x.shadowOffsetY = 7; if (logos) { x.imageSmoothingQuality = "high"; x.drawImage(logos, 0, 512, 2040, 326, 4, 4, 2040, 326); return; } x.font = `700 181px ${FONT.d}`; x.textBaseline = "middle"; let X2 = 102; for (const [s, c] of [["Attendance", "#f6ffff"], ["System", "#55eeee"], [".lk", "#f6ffff"]]) { x.fillStyle = c; x.fillText(s, X2, 152); X2 += x.measureText(s).width; } });
  const ext = new Group(), nm = plane(9.2, 9.2 * 340 / 2048, ink(inkTex(name))); nm.position.set(0.3, 4.3, Z0 + 1.72); nm.layers.set(INK); ext.add(nm); g.add(ext);
  const doorM = new THREE.MeshBasicMaterial({ color: "#8fe6ea", transparent: true, opacity: 0.07, depthWrite: false }), frame = basic({ color: "#1c2a2d" }), doors = [-1, 1].map((s) => { const d = new Group(); d.add(box(1.9, 2.95, 0.03, 0, 1.48, 0, doorM), box(0.045, 2.95, 0.05, -s * 0.93, 1.48, 0, frame), box(0.045, 2.95, 0.05, s * 0.93, 1.48, 0, frame), box(1.9, 0.06, 0.05, 0, 0.03, 0, frame), box(1.9, 0.05, 0.05, 0, 2.94, 0, frame), box(0.03, 0.9, 0.05, -s * 0.84, 1.1, 0.05, lit("#cfeef0", 0.7))); d.position.set(s * 0.95, 0, Z0 + 0.06); d.s = s; g.add(d); return d; });

  /* --- the terminal on its wall */
  await breathe(); const dev = terminal(env, true); await breathe(); dev.position.copy(DEV); g.add(dev);
  const faceA = inkTex(screenTexture(false, "words").image), faceB = inkTex(screenTexture(true, "words").image), face = plane(0.148, 0.231, ink(faceA)); face.position.copy(dev.screen.position); face.layers.set(INK); dev.add(face);
  const glow = plane(1.15, 1.3, basic({ map: SOFT(), color: "#0fa0b0", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(DEV.x, DEV.y, -2.8465); glow.renderOrder = 2; g.add(glow);
  const wallP = printWall(0.74, 0.925, FX.slim); wallP.position.set(DEV.x, DEV.y, -2.8455); g.add(wallP);
  /* a light frame round the glass fills up while the finger is read */
  const ringU = { ...G, uP: { value: 0 }, uO: { value: 0 }, uOk: { value: 0 } }, ring = plane(0.16, 0.18, new THREE.ShaderMaterial({ ...glowBlend, uniforms: ringU, vertexShader: "varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform float uP,uO,uOk,uTime; varying vec2 p; float box(vec2 q,vec2 b,float r){ q=abs(q)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; } void main(){ float d=box(p,vec2(.0405,.0495),.013), f=fwidth(d), a=fract(atan(p.x,p.y)/6.28318+1.), on=1.-smoothstep(uP-.004,uP+.004,a); float l=1.-smoothstep(.0009,.0009+f*1.4,abs(d)); float head=exp(-pow(fract(a-uP+.5)-.5,2.)*900.)*step(.002,uP)*(1.-step(.999,uP));
      float burst=0.; if(uOk>0.){ float r=uOk*.034; burst=exp(-abs(d-r)*900.)*(1.-uOk)*1.6; } vec3 c=vec3(.30,1.,1.)*(l*(.16+on*1.5+head*3.)+exp(-abs(d)*260.)*(on*.35+head*.8)+burst); gl_FragColor=vec4(c*uO,1.); }` })); ring.position.copy(SENSOR).add(V(0, 0, 0.0016)); ring.renderOrder = 7; g.add(ring);

  /* the room is never still: light runs along a floor strip to the terminal, through the gates and along the desk */
  await breathe(); const fl = new Lines(15), path = (x0, o) => { const p = []; for (let i = 0; i <= 44; i++) { const u = i / 44; p.push([lerp(x0, DEV.x + o, ramp(0.42, 0.9, u)), 0.012, lerp(Z0 - 0.4, -2.75, u)]); } return p; };
  fl.add(path(0.98, -0.16), tint(C.cyan, 0.5)).add(path(1.12, 0.16), tint(C.cyan, 0.5));
  const floorL = fl.build({ uWidth: 0.014, uMin: 0.9, uMax: 5, uPulse: 1.1, uPeriod: 4.6, uSpeed: 0.3, uFar: 40 });
  const sl2 = new Lines(16), faint = tint(C.ice, 0.02); sl2.add([[-4.98, 1.03, -7.11], [-1.42, 1.03, -7.11]], faint).add([[-1.42, 0.05, -7.16], [-4.98, 0.05, -7.16]], faint).add([[0.87, 0.02, -2.83], [0.87, 3.38, -2.83]], faint); for (const x of [-2.45, -1.05, 0.35, 1.75]) for (const s of [-1, 1]) sl2.add([[x + s * 0.09, 0.87, 3.15], [x + s * 0.09, 0.87, 1.85]], faint);
  const stripL = sl2.build({ uWidth: 0.022, uMin: 1, uMax: 8, uPulse: 1.5, uPeriod: 2.4, uSpeed: 0.4, uFar: 60 });
  const rd = rng(88), mo = []; for (let i = 0; i < (q.low ? 20 : 46); i++) mo.push([lerp(-6, 8, rd()), 0.4 + rd() * 2.6, lerp(Z1 + 0.6, Z0 - 1, rd()), 0.002 + rd() * 0.003, tint(C.ice, 0.12 + rd() * 0.2)]);
  const motes = glows(mo, { min: 0.8, max: 4, far: 20, twinkle: 0.9 }); g.add(floorL, stripL, motes);

  const hd = await sliced(handSteps({ env: of.U.envIn }), breathe); g.add(hd);
  g.update = (t) => {
    const slim = G.uRes.value.x < G.uRes.value.y * 0.62; sg.scale.setScalar(slim ? 0.8 : 1); sg.position.x = slim ? -2.68 : -3.0;        // narrow phones: the whole sign stays in view
    const G2 = of.G, inside = t < 0.474; signM.uniforms.uO.value = (1 - ramp(0, 0.7, VIEW.side)) * ramp(0.2, 0.232, t); sg.visible = t > 0.2 && t < 0.4 && VIEW.side < 0.7;     // the wall lettering waits until the page heading has scrolled away
    const near = t > 0.185; G2.in.visible = inside; G2.mirIn.visible = near && t < 0.45; G2.out.visible = G2.site.visible = ext.visible = t < 0.262; G2.mirOut.visible = t > 0.15 && t < 0.25; shade.visible = t < 0.262; G2.in.children.forEach((m) => { if (m.name.includes("|view|")) m.visible = t > 0.2; });
    const life = ramp(0.2, 0.245, t); floorL.opacity(life * (1 - ramp(0.36, 0.38, t))); stripL.opacity(life); motes.opacity(life * (1 - ramp(0.43, 0.45, t))); motes.position.set(Math.sin(G.uTime.value * 0.11) * 0.3, Math.sin(G.uTime.value * 0.17) * 0.12, Math.cos(G.uTime.value * 0.09) * 0.3);
    const open = ramp(0.208, 0.235, t); doors.forEach((d) => { d.position.x = d.s * (0.95 + 1.82 * open); d.visible = t > 0.15 && t < 0.27; });
    const on = ramp(0.315, 0.375, t), read = clamp((t - 0.398) / 0.024), ok = t > 0.421, done = clamp((t - 0.421) / 0.016); wallP.visible = on > 0.002; wallP.u.uO.value = on * (1 - ramp(0.455, 0.47, t)); wallP.u.uRead.value = t < 0.398 ? 2 : lerp(0.52, -0.62, read); wallP.u.uOk.value = ramp(0.421, 0.428, t) * (1 - 0.35 * ramp(0.43, 0.45, t)) * (0.85 + 0.15 * Math.sin(G.uTime.value * 1.7)); glow.material.opacity = 0.16 + 0.3 * on;
    const press = band(0.366, 0.397, 0.43, 0.452, t), lift = 1 - press, look = ramp(0, 0.2, press); hd.visible = press > 0.002;
    hd.position.copy(SENSOR).add(V(0.10 * lift, -0.3 * lift, 0.0012 + 0.16 * lift ** 1.4)); hd.rotation.set(-0.12 * lift, 0.1 * lift, 0.42 + 0.12 * lift); hd.u.uO.value = look; hd.u.uOk.value = ramp(0.421, 0.427, t) * (1 - ramp(0.43, 0.445, t)); hd.u.uScan.value = 0.16 * press + band(0.397, 0.4, 0.419, 0.424, t) * 0.84; hd.u.uLine.value = lerp(1.4, -1.6, 0.5 + 0.5 * Math.cos(read * Math.PI * 2));
    ringU.uO.value = ramp(0.35, 0.375, t) * (1 - ramp(0.452, 0.462, t)); ringU.uP.value = t < 0.398 ? 0 : read; ringU.uOk.value = done < 1 ? done : 0; ring.visible = ringU.uO.value > 0.002;
    face.material.uniforms.uT.value = ok ? faceB : faceA; dev.state(ok, band(0.4, 0.406, 0.418, 0.423, t), 1 - 0.97 * ramp(0.441, 0.462, t), read, ramp(0.422, 0.43, t));
  };
  return g;
}

/* ================================================================== 4. INSIDE THE FINGERPRINT: ridges -> data lines -> cloud */
const DS = 0.001;                                     // 1 data unit = 1 mm
const ROAD = new THREE.CatmullRomCurve3([V(0, -30, -20), V(0, -32, -110), V(34, -36, -230), V(-6, -38, -360), V(-46, -32, -480), V(-8, -14, -610), V(26, 12, -720), V(0, 62, -830), V(0, 118, -880)], false, "catmullrom", 0.5);
const roadFrame = (u) => { const p = ROAD.getPointAt(clamp(u)), d = ROAD.getTangentAt(clamp(u)), s = V(-d.z, 0, d.x).normalize(); return { p, d, s, n: V().crossVectors(s, d).normalize() }; };
const CLOUD = V(0, 120, -905);

function dataWorld(q) {
  const g = new Group(); g.position.copy(SENSOR); g.scale.setScalar(DS);
  const N = q.low ? 17 : 25, sp = 24 / N, steps = q.low ? 110 : 190, frames = [];
  for (let i = 0; i <= steps; i++) frames.push(roadFrame(i / steps));
  const L = new Lines(31), R = rng(32);
  const leg = (r, side) => {                          // from the print, round the bend, down the road
    const o = [], x0 = side * r; const kx = -0.925, ky = 0.256 * Math.sin(x0 / 4); for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI / 2, e = 1 - ramp(0, 1, i / 9); o.push([x0 * lerp(1, 1.1, i / 9) + kx * e, -16 - Math.sin(a) * 14 + ky * e, -20 * (1 - Math.cos(a))]); }
    const wv = R() * 6, lift = R();
    for (let i = 1; i <= steps; i++) { const u = i / steps, f = frames[i], w = x0 * lerp(1.1, 2.5, ramp(0, 0.12, u)) * lerp(1, 0.4, ramp(0.8, 1, u)), y = w * w * 0.004 + Math.sin(u * 22 + wv) * 0.5 * lift + Math.pow(Math.abs(w) / 62, 3) * 6; o.push([f.p.x + f.s.x * w + f.n.x * y, f.p.y + f.s.y * w + f.n.y * y, f.p.z + f.s.z * w + f.n.z * y]); }
    return o;
  };
  for (let j = 0; j < N; j++) {
    const r = 1.1 + j * sp, p = ridgeArch(r / 16, 0.8).map(([x, y]) => [x * 16, y * 16, 0]), c = j % 7 === 4 ? tint(C.warm, 0.95) : j % 3 === 1 ? tint(C.ice, 0.62) : tint(C.cyan, 0.72);
    L.add([...leg(r, -1).reverse(), ...p], c); L.add([...p.slice().reverse().slice(0, 1), ...leg(r, 1)], c);
  }
  const ridges = L.build({ uWidth: 0.42, uMin: 1.05, uMax: 11, uPulse: 0.62, uPeriod: 300, uSpeed: 0.15, uFar: 620 }); g.add(ridges);
  /* extra fast packets that ride above the road */
  const F = new Lines(41); for (let i = 0; i < (q.low ? 10 : 22); i++) { const w = (R() - 0.5) * 96, h = 2 + R() * 22, o = []; for (let k = 6; k <= steps; k += 2) { const u = k / steps, f = frames[k], a = w * lerp(1, 0.25, ramp(0.8, 1, u)); o.push([f.p.x + f.s.x * a, f.p.y + h + f.s.y * a, f.p.z + f.s.z * a]); } F.add(o, tint(C.cyan, 0.03)); }
  const late = [], add = (...m) => { late.push(...m); g.add(...m); };
  add(F.build({ uWidth: 0.3, uMin: 1, uMax: 8, uPulse: 1, uPeriod: 240, uSpeed: 0.34, uFar: 460 }));
  /* the tunnel of the print itself */
  const Tn = new Lines(42); for (let k = 0; k < 9; k++) for (let j = 0; j < 4; j++) { const r = 19 + j * 3.4 + k * 0.8, z = -8 - k * 8.5; Tn.add(ridgeArch(r / 16, 0.7).filter(([, y]) => y > -0.75).map(([x, y]) => [x * 16, y * 16 - k * 1.6, z]), tint(j === 1 && k % 3 === 1 ? C.warm : C.cyan, 0.42 - k * 0.03)); }
  add(Tn.build({ uWidth: 0.3, uMin: 1, uMax: 12, uPulse: 0.8, uPeriod: 60, uSpeed: 0.35, uFar: 190 }));

  /* workflow steps beside the road */
  const ICON = {
    print: (x) => { for (let i = 1; i <= 5; i++) { x.beginPath(); ridgeArch(i * 0.19).forEach(([a, b], n) => { if (b < -0.7) return; n ? x.lineTo(a * 62, -b * 62 - 6) : x.moveTo(a * 62, -b * 62 - 6); }); x.stroke(); } },
    check: (x) => { x.beginPath(); x.arc(0, 0, 56, -0.9, 4.9); x.stroke(); x.beginPath(); x.moveTo(-24, 0); x.lineTo(-4, 22); x.lineTo(44, -34); x.stroke(); },
    clock: (x) => { x.beginPath(); x.arc(0, 6, 52, 0, 7); x.moveTo(0, 6); x.lineTo(0, -24); x.moveTo(0, 6); x.lineTo(22, 18); x.moveTo(-14, -62); x.lineTo(14, -62); x.stroke(); },
    calc: (x) => { x.beginPath(); x.roundRect(-42, -58, 84, 116, 12); x.rect(-24, -40, 48, 24); x.stroke(); for (const a of [4, 24, 42]) for (const b of [-22, 0, 22]) { x.beginPath(); x.moveTo(b, a); x.lineTo(b + 1, a); x.stroke(); } },
    pay: (x) => { x.beginPath(); x.moveTo(-42, 58); x.lineTo(-42, -58); x.lineTo(20, -58); x.lineTo(42, -36); x.lineTo(42, 58); x.closePath(); x.moveTo(-20, -18); x.lineTo(20, -18); x.moveTo(-20, 8); x.lineTo(20, 8); x.moveTo(-20, 34); x.lineTo(4, 34); x.stroke(); },
    db: (x) => { x.beginPath(); x.ellipse(0, -38, 44, 16, 0, 0, 7); x.moveTo(-44, -38); x.lineTo(-44, 40); x.ellipse(0, 40, 44, 16, 0, Math.PI, 0, true); x.lineTo(44, -38); x.moveTo(44, 0); x.ellipse(0, 0, 44, 16, 0, 0, Math.PI); x.stroke(); }
  };
  const STEPS = [["print", "Biometric packet", "Verified", 0.2, -1], ["check", "Real-time attendance", "Cloud sync", 0.33, 1], ["clock", "Live overtime (OT)", "Calculated", 0.46, -1], ["calc", "EPF, ETF & APIT", "Automatic", 0.585, 1], ["pay", "Payslips & bank files", "Generated", 0.7, -1], ["db", "Island-wide database", "Connected", 0.8, 1]];
  const bl = new Lines(51), nd = [], cards = [];
  STEPS.forEach(([ic, a, b, u, side], i) => {
    const f = roadFrame(u), t = inkTex(sheet(1536, 512, (x) => {
      const w = 960, h = 320; x.scale(1.6, 1.6);
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "rgba(0,62,74,.97)"); gr.addColorStop(1, "rgba(0,24,30,.97)"); rr(x, 6, 6, w - 12, h - 12, 44); x.fillStyle = gr; x.fill(); x.strokeStyle = "rgba(120,243,243,.9)"; x.lineWidth = 5; x.stroke();
      x.save(); x.translate(150, h / 2); x.strokeStyle = i % 3 === 2 ? "#d9ffff" : "#55eeee"; x.lineWidth = 9; x.lineCap = x.lineJoin = "round"; ICON[ic](x); x.restore();
      x.fillStyle = "#f6feff"; x.font = `700 61px ${FONT.d}`; x.fillText(a, 258, 150, 650); x.fillStyle = "#55eeee"; x.font = `600 52px ${FONT.t}`; x.fillText(b, 258, 226);
    }));
    const c = plane(q.tall ? 27 : 42, q.tall ? 9 : 14, ink(t)); c.layers.set(INK);
    const off = q.tall ? 9.5 : 31, P = f.p.clone().addScaledVector(f.s, side * off).add(V(0, q.tall ? 19 : 17, 0)); c.position.copy(P);
    const look = P.clone().addScaledVector(f.d, -60).addScaledVector(f.s, -side * (q.tall ? 6 : 26)); c.up.set(0, 1, 0); c.lookAt(look); c.renderOrder = 9; g.add(c); cards.push(c);
    const foot = f.p.clone().addScaledVector(f.s, side * off * 0.86); bl.add([[P.x, P.y - (q.tall ? 4.5 : 7), P.z], [foot.x, foot.y + 1.5, foot.z]], tint(C.ice, 0.8)); nd.push([foot.x, foot.y + 1.5, foot.z, 3, tint(i % 3 === 2 ? C.warm : C.ice, 1.5)]);
    /* gate the camera flies through */
    const gate = []; for (let k = 0; k <= 48; k++) { const A = Math.PI * k / 48, gx = Math.cos(A) * 58, gy = Math.sin(A) * 44; gate.push([f.p.x + f.s.x * gx, f.p.y + gy + f.s.y * gx, f.p.z + f.s.z * gx]); } bl.add(gate, tint(i % 3 === 2 ? C.warm : C.cyan, 0.45));
  });
  add(bl.build({ uWidth: 0.45, uMin: 1, uMax: 8, uPulse: 0.6, uPeriod: 90, uSpeed: 0.3, uFar: 420 }), glows(nd, { min: 3, max: 60, far: 500 }));

  const du = []; for (let i = 0; i < (q.low ? 260 : 700); i++) { const u = 0.02 + R() * 0.96, f = roadFrame(u), w = (R() - 0.5) * 260, h = R() * R() * 120 - 6; du.push([f.p.x + f.s.x * w, f.p.y + h, f.p.z + f.s.z * w, 0.35 + R() * 0.9, tint(R() < 0.1 ? C.warm : C.ice, 0.3 + R() * 0.5)]); }
  add(glows(du, { min: 1, max: 26, far: 420, twinkle: 0.5 }));

  /* the cloud: a light mesh around a real server stack */
  const B = [[0, 10, 0, 46], [-44, -6, 4, 32], [44, -4, 2, 34], [-20, 30, -6, 30], [24, 34, 2, 33], [-74, -16, 0, 19], [76, -16, 0, 20], [0, -14, 20, 34]], cp = [], nP = q.low ? 420 : 900;
  while (cp.length < nP) { const b = B[(R() * B.length) | 0], z = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - z * z), p = [b[0] + b[3] * s * Math.cos(a), b[1] + b[3] * z, b[2] + b[3] * s * Math.sin(a)]; if (p[1] < -26 || B.some((o) => o !== b && Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) < o[3] - 0.5)) continue; cp.push(p); }
  const cloud = new Group(); cloud.position.copy(CLOUD); g.add(cloud);
  const web = new Lines(61); cp.forEach((p, i) => { const near = []; for (let j = i + 1; j < cp.length; j++) { const d = Math.hypot(p[0] - cp[j][0], p[1] - cp[j][1], p[2] - cp[j][2]); if (d < 13) near.push([d, cp[j]]); } near.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, o]) => web.add([p, o], tint(C.cyan, 0.4))); });
  cloud.add(web.build({ uWidth: 0.16, uMin: 0.9, uMax: 5, uFar: 900 }), glows(cp.map((p) => [...p, 0.9 + R() * 0.8, tint(R() < 0.08 ? C.warm : C.ice, 0.8)]), { min: 1.4, max: 26, far: 900, twinkle: 0.4 }));
  const sm = new THREE.SpriteMaterial({ map: SOFT(), color: new Color("#0a5a66"), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }); for (const b of B) { const s = new THREE.Sprite(sm); s.position.set(b[0], b[1], b[2]); s.scale.setScalar(b[3] * 3); cloud.add(s); }
  const srv = new Group(), body = basic({ color: "#002b34", transparent: true }); for (let i = 0; i < 6; i++) { const y = -22 + i * 7.4, m = new Mesh(slab(26, 24, 5.6, 3, 0.4), body); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 4; srv.add(m); const sl = new Lines(70 + i), s = 13, e = 12; sl.add([[-s, y, e + 0.2], [s, y, e + 0.2]], tint(i % 3 === 1 ? C.warm : C.ice, 1)); sl.add([[-s + 2, y + 2.9, -e + 2], [s - 2, y + 2.9, -e + 2], [s - 2, y + 2.9, e - 2], [-s + 2, y + 2.9, e - 2]], tint(C.cyan, 0.8), true); srv.add(sl.build({ uWidth: 0.35, uMin: 1, uMax: 8, uPulse: 0.8, uPeriod: 26, uSpeed: 0.7 })); }
  cloud.add(srv);

  const wp = V(), wv = V(); g.update = (t, cam) => { const half = Math.tan(cam.fov * Math.PI / 360), u = ridges.material.uniforms, o = ramp(0.464, 0.484, t); u.uOpacity.value = ramp(0.44, 0.458, t) * lerp(0.62, 1, o); ridges.visible = u.uOpacity.value > 0.004; u.uBack.value = 7 + 1200 * o ** 3; late.forEach((m) => m.opacity(o)); cloud.visible = t > 0.474; srv.rotation.y = G.uTime.value * 0.1 + t * 6;     /* nearest first. A card shows only while its words are large enough to read, nothing nearer covers it, and no page heading is in the way */
    const seen = VIEW.cap ? [VIEW.cap] : []; cards.forEach((c) => {
      const d = c.getWorldPosition(wp).distanceTo(cam.position), ahead = wv.copy(wp).applyMatrix4(cam.matrixWorldInverse).z < 0, hh = c.geometry.parameters.height * DS / 2 / (d * half), hw = c.geometry.parameters.width * DS / 2 / (d * half * cam.aspect); wp.project(cam);
      const clash = VIEW.side * (q.tall ? ramp(-0.35, -0.05, wp.y) : 1 - ramp(0.02, 0.26, wp.x - hw)); let k = ahead ? (1 - clash) * (1 - 0.94 * ramp(0.2, 0.6, VIEW.dim)) * ramp(0.485, 0.5, t) * ramp(0.02, 0.048, d) * ramp(6.5, 9.5, hh * (q.h || 800) * 0.2) : 0;
      for (const s of seen) k *= 1 - cover(wp.x, wp.y, hw, hh, s);
      if (k > 0.01) seen.push([wp.x, wp.y, hw, hh, k]); c.material.uniforms.uO.value = k; c.visible = k > 0.01;
    }); };
  return g;
}

/* ================================================================== 5. CAMERA PATH */
const fromData = (x, y, z) => V(x, y, z).multiplyScalar(DS).add(SENSOR);
const CUT = 0.722;

function makePath(tall) {
  const hermite = (keys) => {                         // smooth through keys placed at uneven times
    const T = keys.map((k) => k[0]), n = keys.length, ch = [1, 2].map((c) => keys.map((k) => k[c]));
    const tan = ch.map((P) => P.map((p, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); if (i === 0 || i === n - 1) return P[b].clone().sub(P[a]).divideScalar(T[b] - T[a]); const s0 = P[i].clone().sub(P[a]).divideScalar(T[i] - T[a]), s1 = P[b].clone().sub(P[i]).divideScalar(T[b] - T[i]), w = (T[b] - T[i]) / (T[b] - T[a]); const m = s0.clone().multiplyScalar(w).add(s1.clone().multiplyScalar(1 - w)); const lim = 2.4 * Math.min(s0.length(), s1.length()); return m.length() > lim ? m.setLength(lim) : m; }));
    return (t) => { let i = 0; while (i < n - 2 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = clamp((t - T[i]) / h), u2 = u * u, u3 = u2 * u; return [0, 1].map((c) => ch[c][i].clone().multiplyScalar(2 * u3 - 3 * u2 + 1).add(tan[c][i].clone().multiplyScalar((u3 - 2 * u2 + u) * h)).add(ch[c][i + 1].clone().multiplyScalar(-2 * u3 + 3 * u2)).add(tan[c][i + 1].clone().multiplyScalar((u3 - u2) * h))); };
  };
  /* A: one unbroken power zoom, orbit -> street */
  const d0 = tall ? 25500 : 16200, d1 = 44, mid = V(1017, 0, -988), foot = V(0, 3.6, 0);
  const dive = (t) => {
    const s = clamp(t / 0.2), e = lerp(s, s * s * (3 - 2 * s), 0.55), d = Math.exp(lerp(Math.log(d0), Math.log(d1), e)), k = (d - d1) / (d0 - d1), look = foot.clone().lerp(mid, k);
    const el = (lerp(62, 48, ramp(0, 0.5, s)) - 41 * ramp(0.52, 1, s)) * Math.PI / 180, az = (lerp(-10, 34, ramp(0, 0.55, s)) - 34 * ramp(0.5, 0.98, s)) * Math.PI / 180;
    return [V(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(look), look];
  };
  const A = (t) => [t, ...dive(t)], S = (dx, dy, dz) => SENSOR.clone().add(V(dx, dy, dz)), D = DEV, far = tall ? 1.5 : 1;
  const B = hermite([A(0.186), A(0.2), [0.222, V(0, 3.3, 24), V(0, 2.5, 0)], [0.243, V(0, 1.95, 11.2), V(-0.5, 1.95, -6)], [0.262, V(tall ? -2.4 : -1.1, 1.75, 5.2), V(tall ? -2.95 : -2.3, 1.95, -9)], [0.295, V(tall ? -2.85 : -1.5, 1.7, tall ? 1.9 : 0.4), V(tall ? -2.95 : -2.2, 1.9, -9)], [0.322, V(0.8, 1.62, 0.3), V(1.8, 1.6, -3.4)],
    [0.352, V(2.5, 1.53, D.z + 1.28 * far), V(D.x, 1.5, D.z)], [0.385, V(2.56, 1.52, D.z + 0.98 * far), V(D.x + 0.01, 1.485, D.z)], [0.412, S(-0.05, 0.075, 0.62 * far), S(-0.028, 0.028, 0)], [0.436, S(-0.03, 0.04, 0.46 * far), S(-0.012, 0.01, 0)], [0.456, S(0, 0.004, 0.15), S(0, 0.0005, 0)], [0.47, fromData(0, 1.5, 52), fromData(0, -2, 0)], [0.484, fromData(0, 0.5, 17), fromData(0, -5, -14)]]);
  const up = tall ? 19 : 14.5, ks = [[0.478, fromData(0, 1, 32), fromData(0, -3, -6)], [0.49, fromData(0, -1.5, 2), fromData(0, -10, -34)], [0.505, fromData(0, -10, -34), fromData(0, -22, -84)]];
  for (let i = 0; i <= 9; i++) { const u = lerp(0.09, 0.83, i / 9), f = roadFrame(u), l = roadFrame(Math.min(1, u + 0.085)), e = lerp(up, 22, ramp(0.7, 0.83, u)); ks.push([lerp(0.53, 0.686, i / 9), fromData(f.p.x, f.p.y + e, f.p.z).addScaledVector(f.s, Math.sin(i * 1.4) * 0.005 * (tall ? 0.2 : 1)), fromData(l.p.x, l.p.y + e * 0.55, l.p.z).lerp(fromData(CLOUD.x, CLOUD.y, CLOUD.z), ramp(0.6, 0.83, u) * 0.75)]); }
  ks.push([0.703, fromData(-18, 112, -838), fromData(0, 122, -905)], [CUT, fromData(-4, 158, -872), fromData(0, 190, -920)]);
  const Cc = hermite(ks), far2 = tall ? 1.55 : 1;
  const SH = V(-463, 0, 162), E1 = hermite([[CUT, V(-2300, 3500 * far2, 6900), V(300, 0, 1500)], [0.765, V(-1750, 2150 * far2, 4300), V(500, 100, 200)], [0.82, V(-900, 1350 * far2, 2050), V(1100, 200, -900)], [0.875, V(950, 1500 * far2, 1150), V(1500, 100, -2700)], [0.93, V(3600, 2900 * far2, -200), V(700, 0, -2300)], [0.972, V(3300, 7200 * far2, 4300), V(1250, 0, -1500)], [1, V(1650, (tall ? 22500 : 14200), 7400), V(1480, 0, -1250)]]), E = (t) => { const [p, l] = E1(t); return [p.add(SH), l.add(SH)]; };
  const raw = (t) => (t < 0.193 ? dive(t) : t < 0.481 ? B(t) : t < CUT ? Cc(t) : E(t));
  /* average a few samples either side: removes any kink where two stretches meet */
  return (t, P, L) => {
    P.set(0, 0, 0); L.set(0, 0, 0); let w = 0; const lo = t < CUT ? 0 : CUT, hi = t < CUT ? CUT - 1e-5 : 1, span = t > 0.15 && t < 0.2 ? 0.003 : 0.0045;
    for (let i = -2; i <= 2; i++) { const k = 3 - Math.abs(i), [p, l] = raw(clamp(t + i * span * 0.5, lo, hi)); P.addScaledVector(p, k); L.addScaledVector(l, k); w += k; }
    P.divideScalar(w); L.divideScalar(w);
  };
}
/* near plane follows the scale of whatever the camera is next to */
const NEAR = [[0.13, 6], [0.17, 1.2], [0.2, 0.35], [0.25, 0.06], [0.36, 0.03], [0.43, 0.008], [0.456, 0.003], [0.472, 0.0009], [0.49, 0.0005], [CUT, 0.0006]];
const nearAt = (t, d) => { if (t >= CUT) return 24; if (t < 0.13) return Math.max(6, d * 0.02); let i = 0; while (i < NEAR.length - 2 && t > NEAR[i + 1][0]) i++; const [a, x] = NEAR[i], [b, y] = NEAR[i + 1]; return Math.exp(lerp(Math.log(x), Math.log(y), clamp((t - a) / (b - a)))); };

/* ================================================================== 6. FILM LOOK: bloom, tone curve, grade */
const FS = "varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }";
export function film(renderer, q) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera(), sc = new THREE.Scene(), quad = new Mesh(tri); quad.frustumCulled = false; sc.add(quad);
  const mk = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const dn = mk("uniform sampler2D t; uniform vec2 px,thr; uniform float first; varying vec2 v; void main(){ vec3 c=(texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb)*.25; if(first>.5){ c=min(c,vec3(9.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(thr.x,thr.y,l); } gl_FragColor=vec4(c,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, thr: { value: new THREE.Vector2(0.42, 1.1) } });
  const upm = mk("uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/16.*.82,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const out = mk(`uniform sampler2D t,b; uniform float dim,mist,time,asp,sh; uniform vec2 px; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c=texture2D(t,v).rgb;
      if(sh>.001){ vec3 n0=texture2D(t,v+vec2(0.,px.y)).rgb,n1=texture2D(t,v-vec2(0.,px.y)).rgb,n2=texture2D(t,v+vec2(px.x,0.)).rgb,n3=texture2D(t,v-vec2(px.x,0.)).rgb; c=clamp(c+(c-(n0+n1+n2+n3)*.25)*sh,min(c,min(min(n0,n1),min(n2,n3))),max(c,max(max(n0,n1),max(n2,n3)))); }
      c+=texture2D(b,v).rgb*.62;
      if(mist>.001){ vec2 p=(v-.5)*vec2(asp,1.)*1.7; mat2 R=mat2(.8,.6,-.6,.8); float f=0.,k=.5; vec2 s=p+vec2(time*.1,0.); vec2 wq=vec2(n(s*1.7),n(s*1.7+9.)); s+=wq*.45; for(int i=0;i<5;i++){ f+=k*n(s*1.6); s=R*s*2.03+3.1; k*=.5; } vec3 m=mix(vec3(.001,.017,.021),vec3(.016,.165,.185),smoothstep(.2,.9,f)); c=mix(c,m,smoothstep(0.,1.,mist*(1.15+.5*f))); }
      c=aces(c*1.12); float l=dot(c,vec3(.2,.7,.1)); c=mix(vec3(l),c,1.08); c=max(c,vec3(.0006,.0050,.0062));
      vec2 q=v-.5; c*=1.-dot(q,q)*.72; c*=pow(1.-dim,1.6)*.98+.02; c.r*=1.-min(.5,dim*1.25); c=pow(c,vec3(1./2.2)); c+=(h(v*911.+fract(time))-.5)*.014; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, b: { value: null }, dim: { value: 0 }, mist: { value: 0 }, time: G.uTime, asp: { value: 1 }, sh: { value: 0 }, px: { value: new THREE.Vector2() } });
  const opt = { type: THREE.HalfFloatType, depthBuffer: false }; let main, small, chain = [];
  const lite = q.soft && mk("uniform sampler2D t,b; uniform float k,mist; varying vec2 v; void main(){ vec3 c=mix(texture2D(t,v).rgb+texture2D(b,v).rgb*.36,vec3(.008,.082,.095),mist)*1.12; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); vec2 q=v-.5; c=max(c*((1.-dot(q,q)*.72)*k)*vec3(1.-(1.-k)*.6,1.,1.),vec3(.0006,.0050,.0062)); gl_FragColor=vec4(sqrt(c),1.); }", { t: { value: null }, b: { value: null }, k: { value: 1 }, mist: { value: 0 } });
  return {
    u: out.uniforms, thr: dn.uniforms.thr.value,
    size(w, h) { main?.dispose(); chain.forEach((r) => r.dispose()); main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.samples ?? (q.soft ? 0 : q.low ? 2 : 4) }); chain = []; let a = q.soft ? w >> 1 : w, b = q.soft ? h >> 1 : h; if (q.soft) { small?.dispose(); small = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); } for (let i = 0; i < (q.soft ? 2 : q.low ? 4 : 6); i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new THREE.WebGLRenderTarget(a, b, opt)); } out.uniforms.asp.value = w / h; out.uniforms.px.value.set(1 / w, 1 / h); },
    render(scene, camera) {
      const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
      renderer.autoClear = true; renderer.setRenderTarget(main); if (typeof scene === "function") scene(); else renderer.render(scene, camera); renderer.autoClear = false;
      let src = main; chain.forEach((r, i) => { dn.uniforms.t.value = src.texture; dn.uniforms.px.value.set(0.5 / src.width, 0.5 / src.height); dn.uniforms.first.value = i ? 0 : 1; pass(dn, r); src = r; });
      for (let i = chain.length - 1; i > 0; i--) { upm.uniforms.t.value = chain[i].texture; upm.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); pass(upm, chain[i - 1]); }
      if (lite) {
        const u = lite.uniforms, gl = renderer.getContext(), st = renderer.state; u.t.value = main.texture; u.b.value = chain[0].texture; u.mist.value = clamp(out.uniforms.mist.value * 1.3); u.k.value = Math.pow(1 - out.uniforms.dim.value, 1.6) * 0.98 + 0.02; pass(lite, small);
        renderer.setRenderTarget(null); st.bindFramebuffer(gl.READ_FRAMEBUFFER, renderer.properties.get(small).__webglFramebuffer); gl.blitFramebuffer(0, 0, small.width, small.height, 0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.COLOR_BUFFER_BIT, gl.LINEAR); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); return;
      }
      out.uniforms.t.value = main.texture; out.uniforms.b.value = chain[0].texture; pass(out, null);
    }
  };
}

/* ================================================================== 7. THE FLIGHT */
async function start(el) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement, coarse = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const canvas = document.createElement("canvas"), home = document.querySelector(".fly"), everything = el.dataset.all !== undefined;
  /* which parts of the world this page can ever show: its stretch of the flight decides (the home page, and the picture tools, build it all) */
  const span = ROUTES[el.dataset.route] || ROUTES.default, lo = everything ? 0 : calm ? (home ? 0 : span[0]) : Math.min(span[0], span[1]), hi = everything ? 1 : calm ? lo : Math.max(span[0], span[1]);
  const need = { isl: lo < 0.262 || hi >= CUT, off: lo < 0.484 && hi > 0.085, dat: hi > 0.4 && lo < CUT, stars: lo < 0.16 || hi >= CUT };
  /* everything this page needs is asked for the moment it starts, all at once, while the graphics chip wakes up */
  const early = {}, fonts = Promise.race([Promise.all(["700 40px \"Bricolage Grotesque\"", "600 40px Geist"].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  if (need.isl) early.isl = islandData();
  if (need.off) { early.art = loadArt().catch(() => {}); early.logos = new THREE.ImageLoader().loadAsync(ASSETS + FILES.logos).catch(() => null); early.bake = bake(ASSETS); }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }); } catch (e) { root.classList.add("flight-off"); return; }
  root.classList.add("flight-on");
  const gl = renderer.getContext(), dbg = gl.getExtension("WEBGL_debug_renderer_info"), card = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
  const soft = el.dataset.q ? el.dataset.q === "soft" : /basic render|swiftshader|llvmpipe|software/i.test(card);   // no working graphics chip: the processor draws
  const q = { soft, low: soft || coarse || (navigator.hardwareConcurrency || 8) < 4, tall: innerHeight > innerWidth * 1.15 };
  /* most dots on the screen (lettering, final picture), and most dots the scene itself is drawn with */
  if (soft) root.classList.add("flight-soft");
  q.screen = soft ? 2.1e6 : q.low ? 2.6e6 : 4.2e6; q.budget = soft ? 0.5e6 : q.low ? 1.5e6 : 2.4e6;
  renderer.setClearColor(PAL.abyss, 1); renderer.info.autoReset = true; FX.slim = soft;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 1e5), post = film(renderer, q), env = need.off ? envMap(renderer) : null;
  const bell = new MessageChannel(), wait = [], breathe = () => new Promise((r) => { wait.push(r); bell.port2.postMessage(0); }); bell.port1.onmessage = () => wait.shift()();      // build in slices so the page stays responsive
  /* a part this page never shows is a stand-in that draws nothing, so the rest of the code does not have to ask */
  const ghost = () => ({ visible: false, position: { copy() {} }, update() {}, fit() {}, U: { haze: { value: 0 }, uHaze: { value: 0 }, go: { value: 0 }, wet: { value: 0 } }, material: { uniforms: { uO: { value: 0 } } } });
  let isl = ghost(), twn = ghost(), air = ghost(), off = ghost(), dat = ghost(), stars = ghost();
  /* the home page shows the island at once and builds the town, the office and the data world while the visitor reads; the camera waits at the edge of the island until they are ready */
  const staged = !!home && !calm && !everything && need.off;
  let limit = staged ? 0.08 : 1, capturing = false;
  const grow = {
    async isl() { const pre = await early.isl; await fonts; isl = await island(q, renderer, pre); scene.add(isl); },
    stars() { const R = rng(99), st = []; for (let i = 0; i < 900; i++) { const a = R() * 6.28, y = R() * 0.9 + 0.02, s = Math.sqrt(1 - y * y); st.push([Math.cos(a) * s * 60000, y * 60000, Math.sin(a) * s * 60000, 60, tint(C.ice, 0.25 + R() * 0.6)]); } stars = glows(st, { min: 1.1, max: 3 }); scene.add(stars); },
    async off() { off = await office(env, q, early.logos, renderer, breathe, early.bake, fonts, early.art); scene.add(off); await breathe(); twn = town(q, off.U); air = heavens(); scene.add(twn, air); },
    dat() { dat = dataWorld(q); scene.add(dat); }
  };
  const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), prepare = async () => { for (const o of [isl, twn, air, off, dat, stars]) if (o.isObject3D) o.visible = true; renderer.setRenderTarget(tiny); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await p.catch(() => {}); };
  /* then their settings and pictures go to the graphics chip one by one */
  const warm = async () => { const done = new Set(); let t = performance.now(); const tick = async () => { if (performance.now() - t > BUDGET.ms) { await breathe(); t = performance.now(); } }, list = []; scene.traverse((o) => { if (o.material) list.push(o.material); });
    for (const m of list) { if (done.has(m)) continue; done.add(m); const p = renderer.properties.get(m).currentProgram; if (p && !done.has(p)) { done.add(p); p.getUniforms(); p.getAttributes(); await tick(); }
      for (const x of [m.map, ...Object.values(m.uniforms || {}).map((u) => u && u.value)]) if (x && x.isTexture && !x.isRenderTargetTexture && x.image && !done.has(x)) { done.add(x); renderer.initTexture(x); await tick(); } } };
  /* photograph the street and the rooms once, for glass, floors and metal to reflect */
  const cubes = async () => {
    capturing = true;
    try {
    const cam = off.kit.capture(), K = off.kit.G, hid = [K.mirIn, K.mirOut], lay = (v) => { air.visible = twn.visible = K.out.visible = K.site.visible = v; }; stars.visible = isl.visible = dat.visible = false; off.visible = true; hid.forEach((m) => (m.visible = false)); off.U.haze.value = 1; air.material.uniforms.uO.value = 1; off.U.go.value = off.U.wet.value = 0; off.update(0.19); hid.forEach((m) => (m.visible = false)); G.uRes.value.set(256, 256); lay(true); await cam.shot([0, 5, 26], off.U.envOut, 0.2, 1200, scene, soft || q.low ? 128 : 256); lay(false); off.update(0.3); hid.forEach((m) => (m.visible = false)); await cam.shot([-0.6, 1.7, 1.2], off.U.envIn, 0.05, 60, scene, soft || q.low ? 128 : 256); off.U.go.value = off.U.wet.value = 1; await breathe();
    } finally { capturing = false; }
  };
  const stage = async (names) => { for (const n of names) { await grow[n](); await breathe(); } await prepare(); await warm(); if (names.includes("off")) await cubes(); };
  await stage([...(need.isl ? ["isl"] : []), ...(need.off && !staged ? ["off"] : []), ...(need.dat && !staged ? ["dat"] : []), ...(need.stars ? ["stars"] : [])]);
  el.appendChild(canvas);

  let path = makePath(q.tall), T = 0, want = 0, dim = 0, dimWant = 0, shift = 0, forced = null, paused = false, bare = false;
  const P = V(), L = V(), side = V(), [a, b] = ROUTES[el.dataset.route] || ROUTES.default;

  /* scroll -> place on the path */
  const KEYS = [[0, 0], [0.27, 0.205], [0.42, 0.3], [0.5, 0.352], [0.64, 0.44], [0.7, 0.485], [1, 0.712]];
  const along = (p) => { let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++; const [x0, y0] = KEYS[i], [x1, y1] = KEYS[i + 1]; return lerp(y0, y1, clamp((p - x0) / (x1 - x0))); };
  let heroH = 1, total = 1, flyTop = 0, flyLen = 0, solids = [];
  const topOf = (n) => { let t = 0; while (n) { t += n.offsetTop; n = n.offsetParent; } return t; };
  const measure = () => {
    total = Math.max(1, root.scrollHeight - innerHeight);
    if (home) { flyTop = topOf(home); flyLen = home.offsetHeight - innerHeight; }
    const h = document.querySelector("main > section"); heroH = home ? innerHeight * 0.6 : h ? h.offsetHeight : innerHeight;
    solids = [...document.querySelectorAll("main > section, main > article, main > nav, footer")].filter((s) => !s.querySelector(".fly")).map((s) => { const c = s.querySelector(".container") || s, ch = c.offsetHeight; return { el: c, top: topOf(c), h: ch, deep: s.tagName === "SECTION" && s !== h && ch < innerHeight * 2.4 && !s.querySelector(".toc, .trust-intro") }; }).filter((s) => s.h);
  };
  const onScroll = () => {
    const y = scrollY, vh = innerHeight; let d = 0;
    if (home) { const p = (y - flyTop) / flyLen; want = p < 1 ? along(clamp(p)) : lerp(0.712, 1, clamp((y - flyTop - flyLen) / Math.max(1, total - flyTop - flyLen))); }
    else want = lerp(a, b, clamp(y / total));
    if (calm) want = home ? 0 : a;
    if (want > limit) want = limit;
    /* the world steps back while there is something to read, and comes forward in between */
    for (const s of solids) { const c = clamp((Math.min(y + vh * 0.86, s.top + s.h) - Math.max(y + vh * 0.14, s.top)) / (vh * 0.42)); d = Math.max(d, c); }
    dimWant = home && y < flyTop + flyLen ? 0 : home ? d * 0.8 : lerp(0.18, 0.82, ramp(0.05, 0.75, y / heroH)) * Math.max(d, 0.25);
    shift = 1 - ramp(0, 1, y / heroH);
    if (!calm) for (const s of solids) if (s.deep) { const k = clamp((y + vh - s.top) / (vh * 0.62)), e = 1 - k; if (s.k === k) continue; s.k = k; s.el.style.transform = k >= 1 ? "" : `translateY(${Math.round(e * e * 72)}px)`; }
    ui(want, y); wake();
  };

  /* home page cards, progress and cue */
  const cards = home ? [...home.querySelectorAll(".fly-card")] : [], WIN = [[0.035, 0.1], [0.312, 0.368], [0.404, 0.445], [0.645, 1]];
  let hud, count, cue, copy;
  if (home && !calm) {
    const mk = (c, p) => { const n = document.createElement("div"); n.className = c; n.setAttribute("aria-hidden", "true"); p.appendChild(n); return n; };
    const stage = home.querySelector(".fly-stage"); hud = mk("fly-progress", stage); hud.innerHTML = "<span></span><i><u></u></i>"; count = hud.firstChild; cue = mk("fly-cue", stage); copy = document.querySelector(".cinematic-hero > .hero-grid");
  }
  const ui = (t, y) => {
    if (!home || calm) return;
    VIEW.cap = null; cards.forEach((c, i) => { const w = WIN[i], o = ramp(w[0], w[0] + 0.012, t) * (1 - ramp(w[1], w[1] + 0.012, t)), s = c.dataset.side === "left" ? -1 : 1; c.style.opacity = o; c.style.visibility = o > 0.01 ? "visible" : "hidden"; c.style.transform = o < 1 ? `translateX(${Math.round(s * 60 * (1 - o))}px)` : ""; if (o > 0.01) { const r = c.getBoundingClientRect(), W = innerWidth / 2, H = innerHeight / 2; VIEW.cap = [(r.left + r.width / 2) / W - 1, 1 - (r.top + r.height / 2) / H, (r.width / 2 + 14) / W, (r.height / 2 + 14) / H, Math.min(1, o * 6)]; } });
    const p = clamp((y - flyTop) / flyLen); count.textContent = "0" + (t < 0.205 ? 1 : t < 0.375 ? 2 : t < 0.485 ? 3 : 4) + " / 04"; hud.style.setProperty("--p", p.toFixed(4)); cue.style.opacity = p < 0.04 ? 1 : 0;
    const f = 1 - ramp(0.25, 0.75, (y - Math.max(0, copy.offsetHeight - innerHeight)) / innerHeight); copy.style.opacity = f; copy.style.visibility = f > 0.01 ? "visible" : "hidden";
  };

  let w = 0, h = 0, booting = true, level = 0;
  /* [scene resolution, edge smoothing], lighter step by step for weaker graphics chips; lettering always keeps the full resolution */
  const LEVELS = soft ? [[1, 0]] : q.low ? [[1, 2], [0.86, 2], [0.74, 2]] : [[1, 4], [1, 2], [0.86, 2], [0.74, 2]];
  if (!q.low && el.dataset.q !== "full" && /intel|radeon(\(tm\))?( rx)?( vega)?( \d+)? graphics/i.test(card)) level = 1;      // graphics built into the processor
  const setScene = () => { const k = Math.min(1, Math.sqrt(q.budget / (canvas.width * canvas.height))) * LEVELS[level][0], sw = Math.round(canvas.width * k), sh = Math.round(canvas.height * k); q.samples = LEVELS[level][1]; G.uRes.value.set(sw, sh); post.size(sw, sh); post.u.sh.value = k < 0.97 ? 0.9 : 0; };
  const setSize = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(q.screen / (w * h)))); renderer.setSize(w, h, false); SCR.value.set(canvas.width, canvas.height); q.h = h; isl.fit(canvas.width, canvas.height); setScene(); };
  const resize = () => {
    const same = w === el.clientWidth && h === el.clientHeight && !booting; w = el.clientWidth; h = el.clientHeight; booting = false; const tall = h > w * 1.15; if (tall !== q.tall) { q.tall = tall; path = makePath(tall); }
    if (!same) setSize();
    const asp = w / h, ref = q.tall ? 50 : 42; camera.aspect = asp; camera.fov = asp > 16 / 9 ? 2 * Math.atan(Math.tan(ref * Math.PI / 360) * (16 / 9) / asp) * 180 / Math.PI : ref; measure(); onScroll();
  };
  const draw = () => {
    const t = forced ?? T, s = G.uTime.value; path(t, P, L); const away = P.distanceTo(L), drift = calm ? 0 : away * (1 - band(0.425, 0.452, 0.495, 0.53, t));
    side.subVectors(L, P).cross(camera.up.set(0, 1, 0)).normalize(); P.addScaledVector(side, drift * 0.034 * Math.sin(s * 0.42)).addScaledVector(camera.up, drift * 0.016 * Math.sin(s * 0.31 + 1)); camera.position.copy(P); camera.lookAt(L); el.frames = (el.frames || 0) + 1;
    VIEW.dim = dim; const d = P.length(); camera.near = nearAt(t, d); camera.far = t < 0.2 || t >= CUT ? 160000 : t < 0.45 ? Math.max(camera.near * 4e5, 900) : 40; G.uNear.value = camera.near;
    const k = shift * (1 - ramp(0.02, 0.07, t) * (home ? 1 : 0)); if (q.tall) camera.setViewOffset(w, h, 0, -h * (home && w > 700 ? 0.275 : 0.205) * k * (t < 0.2 || t >= CUT ? 1 : 0.7), w, h); else camera.setViewOffset(w, h, -w * 0.2 * k, 0, w, h);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); VIEW.side = home ? 0 : shift;
    isl.visible = t < 0.262 || t >= CUT; twn.visible = t > 0.085 && t < 0.262; off.visible = t > 0.1 && t < 0.484; dat.visible = t > 0.4 && t < CUT; stars.visible = t < 0.16 || t >= CUT; stars.position.copy(P);
    const down = t < 0.5 ? ramp(0.1, 0.165, t) : 0, real = t < 0.5 ? ramp(0.12, 0.18, t) * (1 - ramp(0.45, 0.474, t)) : 0; isl.U.uHaze.value = off.U.haze.value = down; air.visible = down > 0.01 && t < 0.262; air.material.uniforms.uO.value = down; post.thr.set(lerp(0.42, 0.95, real), lerp(1.1, 2.3, real));
    if (isl.visible) isl.update(t, camera); if (twn.visible) twn.update(t); if (off.visible) off.update(t); if (dat.visible) dat.update(t, camera);
    post.u.mist.value = t < CUT ? ramp(0.704, CUT - 0.002, t) : 1 - ramp(CUT + 0.002, 0.752, t); post.u.dim.value = dim; post.render(scene, camera);
    inkK.value = Math.pow(Math.pow(1 - dim, 1.6) * 0.98 + 0.02, 0.45) * (1 - ramp(0.2, 0.42, dim)) * (1 - clamp(post.u.mist.value * 1.4)); if (bare || inkK.value < 0.01) return;
    camera.layers.set(INK); scene.matrixWorldAutoUpdate = false; renderer.clearDepth(); renderer.render(scene, camera); camera.layers.set(0); scene.matrixWorldAutoUpdate = true;
  };
  let raf = 0, last = 0, idle = 0, skip = false, gaps = [], good = 0, tried = -1, best = level, from = 0;
  /* a weaker graphics chip gets a slightly lighter scene; a step back up is tried later, once */
  const pace = (ms, now) => {
    if (now - from < 1500 || ms > 250) return; gaps.push(ms); if (gaps.length < 45) return; const mid = gaps.sort((x, y) => x - y)[22]; gaps = [];
    if (mid > (LEVELS[level][1] === 4 ? 19 : 23) && level < LEVELS.length - 1) { if (tried === level) best = level + 1; level++; good = 0; setScene(); from = now - 1000; }
    else if (mid < 18.5 && level > best && ++good > 8) { level--; tried = level; good = 0; setScene(); from = now - 1000; }
  };
  const still = () => Math.abs(want - T) < 1e-5 && Math.abs(dimWant - dim) < 0.002;
  const frame = (now) => {
    raf = 0; if (document.hidden) return; const gap = now - last, dt = clamp(gap / 1000, 0.001, soft ? 0.25 : 0.1); last = now; idle += dt;
    T += (want - T) * (1 - Math.exp(-dt * (calm ? 30 : 4.6))); dim += (dimWant - dim) * (1 - Math.exp(-dt * 5)); const rest = still();
    if (!calm && !paused) G.uTime.value += dt;
    const half = q.low && !soft && rest && idle > 2.5; skip = !skip;          // phones: half the frames while nobody is scrolling
    if (!capturing && (!half || skip)) draw();
    if ((calm || paused) && rest && idle > 1) return;                         // paused: nothing left to draw until the next scroll
    if (!soft && !half) pace(gap, now);
    if (soft && rest && idle > 1) { raf = 1; setTimeout(() => { raf = requestAnimationFrame(frame); }, 50); } else raf = requestAnimationFrame(frame);
  };
  const wake = () => { idle = 0; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  el.level = () => LEVELS[level].join(" x");
  el.settled = () => Math.abs(want - T) < 1e-4 && Math.abs(dimWant - dim) < 0.004;

  /* pause button: stops everything that moves by itself; scrolling still flies the camera */
  if (!calm) {
    try { paused = localStorage.getItem("flight-paused") === "1"; } catch (e) { /* private mode */ }
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "flight-toggle"; btn.setAttribute("data-nosnippet", "");
    const show = () => { root.classList.toggle("flight-paused", paused); btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="${paused ? "M7 4.5v15l12-7.5z" : "M6 4.5h4v15H6zM14 4.5h4v15h-4z"}"/></svg><span>${paused ? "Play" : "Pause"}</span>`; btn.title = (paused ? "Play" : "Pause") + " background animation"; btn.setAttribute("aria-label", btn.title); };
    btn.addEventListener("click", () => { paused = !paused; try { localStorage.setItem("flight-paused", paused ? "1" : "0"); } catch (e) { /* private mode */ } show(); wake(); }); show(); document.body.appendChild(btn);
  }
  el.seek = (t, o = {}) => { forced = t; bare = !!o.bare;      // bare: no lettering, for the still pictures shown while a page opens
    if (o.time !== undefined) G.uTime.value = o.time; dim = dimWant = o.dim ?? 0; shift = o.shift ?? 0; draw(); };

  /* compile and upload everything up front, so nothing stutters half way through the flight */
  w = el.clientWidth; h = el.clientHeight; G.uRes.value.set(64, 36); renderer.setSize(64, 36, false); post.size(64, 36);
  const PROBE = [0.03, 0.13, 0.19, 0.25, 0.42, 0.46, 0.55, 0.7, 0.74, 0.85], spots = (x, y) => (everything || (x <= 0.03 && y >= 0.85) ? PROBE : [x, ...PROBE.filter((t) => t > x && t < y), y]).filter((t) => (staged ? !(t > 0.085 && t < CUT) : true));
  await prepare();
  for (const t of spots(lo, hi)) { forced = t; draw(); await breathe(); } forced = null;
  resize(); T = want; dim = dimWant; draw(); el.classList.add("ready"); from = performance.now(); wake();
  if (!staged) { tiny.dispose(); el.classList.add("whole"); }
  else {
    BUDGET.ms = 4;
    await stage(["off", "dat"]); setScene(); await prepare(); tiny.dispose();
    for (const t of PROBE) { forced = t; draw(); } forced = null; draw();             // every part is drawn once in one go, so nothing stutters on the way
    limit = 1; BUDGET.ms = 8; el.classList.add("whole"); onScroll();
  }
  addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", wake);
  let tm; new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(() => { if (el.clientWidth !== w || el.clientHeight !== h) resize(); else { measure(); onScroll(); } }, 160); }).observe(document.body);
  addEventListener("resize", () => { clearTimeout(tm); tm = setTimeout(resize, 160); });
  canvas.addEventListener("webglcontextlost", () => { el.classList.remove("ready"); });
}

/* which stretch of the flight each kind of page covers: [top of page, bottom of page] */
const ROUTES = {
  home: [0, 1], default: [0.735, 1], machines: [0.335, 0.62], shop: [0.27, 0.45], product: [0.345, 0.57], biometric: [0.33, 0.66], face: [0.33, 0.52], attendance: [0.5, 0.79],
  payroll: [0.55, 0.9], hr: [0.6, 0.95], pricing: [0.64, 1], industries: [0.02, 0.245], contact: [0.06, 0.33], guides: [0.74, 1], guide: [0.52, 0.71], blog: [0.76, 1],
  "post-a": [0.505, 0.712], "post-b": [0.0, 0.2], "post-c": [0.755, 1], "post-d": [0.34, 0.6], lost: [0.95, 0.74]
};
const el = document.querySelector(".flight");
if (el) start(el).catch((e) => console.warn("flight", e));
