/* AttendanceSystem.lk - one continuous, scroll-driven 3D camera flight behind every page.
   ---------------------------------------------------------------------------------------
   There are no photos and no cross-fades here: it is a single nested 3D world.
     0.00 - 0.20  orbit over Sri Lanka, dive to Narammala, down to our street
     0.20 - 0.47  through the door, past the company wall, up to the terminal, thumb scan
     0.47 - 0.72  through the sensor glass, along the fingerprint ridges, which become the
                  data lines that run past each workflow step and up into the cloud
     0.72 - 1.00  out of the cloud, over the connected island
   Every page flies through its own stretch of that path (see ROUTES).
   1 unit = 1 metre at the office. The island is built around Narammala as the origin, so the
   deepest zooms keep full numeric precision. The page copy is never touched. */
import * as THREE from "./vendor/three-0.187.0/three.module.min.js";

/* ------------------------------------------------------------------ helpers */
const { Vector3, Color, Group, Mesh } = THREE;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const band = (a, b, c, d, x) => ramp(a, b, x) * (1 - ramp(c, d, x));
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = (hex, k = 1) => { const c = new Color(hex); return [c.r, c.g, c.b, k]; };

/* one palette for the whole site: deep ocean, cyan light, one warm brand accent */
export const PAL = { abyss: "#030b12", deep: "#06161f", sea: "#0a2836", teal: "#0f4c5f", cyan: "#22d3ee", ice: "#a5f3fc", warm: "#ff8a2a", gold: "#ffc46b", ok: "#34d399" };
const C = { cyan: rgb(PAL.cyan), ice: rgb(PAL.ice), warm: rgb(PAL.warm), gold: rgb(PAL.gold), teal: rgb("#1aa7c4") };
const tint = (c, k) => [c[0], c[1], c[2], k];
const FONT = { d: '"Bricolage Grotesque","Segoe UI",system-ui,sans-serif', t: 'Geist,"Segoe UI",system-ui,sans-serif', m: '"Geist Mono",Consolas,monospace' };

/* uniforms every custom material shares */
const VIEW = { dim: 0, side: 0, cap: null };                     // how far the world has stepped back behind page content; 1 = a page heading is on screen
export const G = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uNear: { value: 1 } };
const ASSETS = new URL("../img/flight/", import.meta.url);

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
const K = 2900, KX = K * 0.9916, LON = 80.204, LAT = 7.431, EX = 0.26;
const geo = (lon, lat) => [(lon - LON) * KX, -(lat - LAT) * K];
const BB = { w: 79.5, e: 82.05, s: 5.75, n: 9.95 };
const CITY = { Colombo: [79.861, 6.927], Negombo: [79.838, 7.209], Chilaw: [79.796, 7.576], Puttalam: [79.838, 8.036], Kurunegala: [80.365, 7.487], Kuliyapitiya: [80.04, 7.469], Giriulla: [80.128, 7.327], Dankotuwa: [79.883, 7.3], Kegalle: [80.346, 7.252], Kandy: [80.635, 7.291], Matale: [80.623, 7.467], Dambulla: [80.652, 7.86], Anuradhapura: [80.404, 8.311], Vavuniya: [80.498, 8.754], Mannar: [79.93, 8.975], Kilinochchi: [80.377, 9.38], Jaffna: [80.035, 9.68], Mullaitivu: [80.79, 9.26], Trincomalee: [81.195, 8.587], Polonnaruwa: [81.003, 7.94], Batticaloa: [81.67, 7.717], Ampara: [81.672, 7.298], Badulla: [81.057, 6.99], "Nuwara Eliya": [80.789, 6.949], Ratnapura: [80.399, 6.683], Kalutara: [79.985, 6.585], Galle: [80.221, 6.065], Matara: [80.535, 5.965], Hambantota: [81.11, 6.14], Monaragala: [81.35, 6.872], Gampaha: [79.994, 7.084], Avissawella: [80.218, 6.953], Maho: [80.278, 7.823], Narammala: [LON, LAT] };
const ROADS = "Colombo-Negombo,Negombo-Dankotuwa,Dankotuwa-Chilaw,Chilaw-Puttalam,Puttalam-Anuradhapura,Anuradhapura-Vavuniya,Vavuniya-Kilinochchi,Kilinochchi-Jaffna,Vavuniya-Mannar,Kilinochchi-Mullaitivu,Vavuniya-Trincomalee,Anuradhapura-Trincomalee,Dambulla-Anuradhapura,Dambulla-Trincomalee,Dambulla-Polonnaruwa,Polonnaruwa-Batticaloa,Batticaloa-Ampara,Ampara-Monaragala,Monaragala-Badulla,Badulla-Nuwara Eliya,Nuwara Eliya-Kandy,Kandy-Matale,Matale-Dambulla,Kandy-Kegalle,Kegalle-Gampaha,Gampaha-Colombo,Colombo-Kalutara,Kalutara-Galle,Galle-Matara,Matara-Hambantota,Hambantota-Monaragala,Colombo-Avissawella,Avissawella-Ratnapura,Ratnapura-Badulla,Ratnapura-Hambantota,Avissawella-Kegalle,Kurunegala-Dambulla,Kurunegala-Kandy,Kurunegala-Maho,Maho-Anuradhapura,Kurunegala-Kegalle,Narammala-Kurunegala,Narammala-Giriulla,Giriulla-Gampaha,Giriulla-Dankotuwa,Narammala-Kuliyapitiya,Kuliyapitiya-Chilaw,Narammala-Dankotuwa,Kuliyapitiya-Maho".split(",").map((s) => s.split("-"));

const GRID = `float gl1(vec2 p,float c){ vec2 q=p/c,w=fwidth(q),g=abs(fract(q-.5)-.5)/max(w,1e-6); return (1.-min(min(g.x,g.y),1.))*(1.-smoothstep(.12,.45,max(w.x,w.y))); }
float gridAll(vec2 p){ return gl1(p,4000.)*.5+gl1(p,800.)*.34+gl1(p,160.)*.24+gl1(p,32.)*.2; }`;

async function island(q, renderer) {
  const base = ASSETS;
  const [img, data] = await Promise.all([
    new THREE.ImageLoader().loadAsync(base + "terrain.webp"),
    fetch(base + "map.json").then((r) => r.json())
  ]);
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
  const uIsl = { uMap: { value: tex }, uBake: { value: bake.texture }, uTown: { value: 0 }, uPower: { value: 0 }, ...G };
  const land = new Mesh(geoM, new THREE.ShaderMaterial({
    uniforms: uIsl,
    vertexShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vP; varying float vZ;
      void main(){ vUv=uv; vec3 p=position; vec4 t=texture2D(uMap,uv); float r0=length(p.xz); p.y=t.r*t.r*2560.*${EX}*smoothstep(250.,1300.,r0)*smoothstep(.25,.75,t.g)-7.*(1.-smoothstep(560.,900.,r0)); vP=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); vZ=gl_Position.w; }`,
    fragmentShader: `uniform sampler2D uBake; uniform float uTime,uPower; varying vec2 vUv; varying vec3 vP; varying float vZ; ${GRID}
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec4 b=texture2D(uBake,vUv); float m=b.a; if(m<.5) discard;
        float h=b.r*2560., hx=b.g*256., hy=b.b*256.;
        vec3 n=normalize(vec3(-hx*.055,1.,hy*.055)); float l=clamp(dot(n,normalize(vec3(-.62,.5,-.6))),0.,1.);
        float t=sqrt(h/2500.);
        vec3 col=mix(vec3(.0016,.0105,.017),vec3(.004,.036,.05),l*1.15);
        float nearby=1.-smoothstep(2200.,7000.,vZ); col+=vec3(.016,.15,.19)*pow(l,4.)*(.12+t*2.2)*(1.-.72*nearby);
        col+=vec3(.0,.02,.03)*t;
        float c=h/90., w=fwidth(c); float ln=(1.-smoothstep(0.,1.6*max(w,1e-5),abs(fract(c-.5)-.5)))*(1.-smoothstep(.18,.5,w))*smoothstep(20.,90.,h);
        col+=vec3(.03,.30,.37)*ln*.42;
        c=h/15.; w=fwidth(c); col+=vec3(.02,.2,.25)*(1.-smoothstep(0.,1.5*max(w,1e-5),abs(fract(c-.5)-.5)))*(1.-smoothstep(.12,.34,w))*nearby*.5;
        float rim=1.-smoothstep(.5,.96,m); col+=vec3(.04,.5,.62)*rim*rim*.55;
        col+=vec3(.02,.16,.2)*gridAll(vP.xz)*.34;
        /* villages: tiny lights that resolve as the camera drops */
        vec2 cell=floor(vP.xz/38.); float s=hash(cell); vec2 f=fract(vP.xz/38.)-.5-(vec2(hash(cell+7.),hash(cell+13.))-.5)*.6;
        float dens=.965-.05*(1.-smoothstep(0.,2600.,length(vP.xz)))-.03*smoothstep(1.,.2,t);
        float li=step(dens,s)*smoothstep(.16,.0,length(f))*(1.-smoothstep(2500.,9000.,vZ));
        col+=mix(vec3(.2,.85,1.),vec3(1.,.55,.18),step(.5,hash(cell+3.)))*li*1.5;
        col*=1.+uPower*.35;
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
  const wall = new Mesh(sg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, vertexShader: "attribute float aK; varying float k; void main(){k=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float k; void main(){ gl_FragColor=vec4(mix(vec3(.002,.02,.03),vec3(.02,.24,.31),k*k*k),.25+.75*k); }" }));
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
    const hub = a === "Narammala"; rl.add(o, (t, d) => tint(C.cyan, 0.5 * (hub ? ramp(260, 700, d) : 1)));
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

  for (const n in CITY) { const [x, z] = geo(...CITY[n]); if (n !== "Narammala") nodes.push([x, alt(x, z) + 22, z, 62, tint(C.ice, 0.8)]); }
  const cities = glows(nodes, { min: 2.4, max: 22 }); g.add(cities);

  /* beacon over Narammala */
  const beam = new Mesh(new THREE.CylinderGeometry(26, 44, 2600, 24, 1, true), new THREE.ShaderMaterial({ ...glowBlend, side: THREE.DoubleSide, uniforms: { ...G, uO: { value: 1 } }, vertexShader: "varying float h; varying vec3 n,v; void main(){ h=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }", fragmentShader: "uniform float uO,uTime; varying float h; varying vec3 n,v; void main(){ float f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),1.5); gl_FragColor=vec4(vec3(1.,.36,.07)*f*pow(max(1.-h,0.),2.4)*(.85+.15*sin(uTime*3.-h*30.))*1.5*uO,1.); }" }));
  beam.position.y = 1300; beam.frustumCulled = false; beam.renderOrder = 7; g.add(beam);
  const hq = glows([[0, 30, 0, 150, tint(C.warm, 1.5)], [0, 30, 0, 46, tint(C.gold, 1.6)]], { min: 7, max: 64 }); g.add(hq);
  const ringMat = new THREE.ShaderMaterial({ ...glowBlend, uniforms: { ...G, uO: { value: 1 } }, vertexShader: "varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u; uniform float uTime,uO; void main(){ float d=length(u),a=0.; for(int i=0;i<3;i++){ float f=fract(uTime*.28+float(i)/3.); a+=smoothstep(.02,.0,abs(d-f))*(1.-f)*1.6; } gl_FragColor=vec4(vec3(1.,.42,.1)*a*uO,1.); }" });
  const rings = plane(1500, 1500, ringMat); rings.rotation.x = -Math.PI / 2; rings.position.y = 34; rings.renderOrder = 7; g.add(rings);

  /* every district connected back to head office */
  const al = new Lines(9);
  for (const n in CITY) {
    if ("Narammala,Kuliyapitiya,Giriulla,Dankotuwa,Maho,Avissawella".includes(n)) continue;
    const [x, z] = geo(...CITY[n]), L = Math.hypot(x, z), o = [];
    for (let i = 0; i <= 44; i++) { const t = i / 44; o.push([x * t, 30 + Math.sin(Math.PI * t) * L * 0.2 + alt(x, z) * t, z * t]); }
    al.add(o, (t) => { const k = 1 - t; return [lerp(C.cyan[0], C.warm[0], k * k), lerp(C.cyan[1], C.warm[1], k * k), lerp(C.cyan[2], C.warm[2], k * k), 0.55]; });
  }
  const arcs = al.build({ uWidth: 9, uMin: 1.1, uMax: 5, uPulse: 1.2, uPeriod: 1500, uSpeed: 0.24 }); g.add(arcs);

  /* sea: multi-scale grid plus a pool of light under the island */
  const sea = plane(90000, 90000, new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...G }, vertexShader: "varying vec3 p; varying float z; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); z=gl_Position.w; }", fragmentShader: `varying vec3 p; varying float z; ${GRID}
    void main(){ vec2 c=(p.xz-vec2(1400.,-1100.))/vec2(3900.,6300.); float d=length(c); vec3 col=mix(vec3(.0012,.0055,.0095),vec3(.0016,.034,.05),exp(-d*d*.95));
    col+=vec3(.01,.1,.13)*gridAll(p.xz)*exp(-d*d*.34)*.9; gl_FragColor=vec4(col,1.); }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -40; sea.renderOrder = -5; g.add(sea);

  /* place names, constant size on screen; redrawn for every screen size so one drawn dot is one screen dot */
  const tags = [], lp = V();
  const label = (text, lon, lat, hot, dy = 26) => {
    const size = hot ? 1.15 : 0.9, c = document.createElement("canvas"), t = inkTex(c, false), [x, z] = geo(lon, lat);
    tags.push((k) => {
      c.width = Math.max(2, Math.round(256 * k * size)); c.height = Math.max(2, Math.round(56 * k * size)); const x = c.getContext("2d"); x.scale(c.width / 512, c.height / 112);
      x.font = `600 ${hot ? 50 : 42}px ${FONT.t}`; x.textBaseline = "middle"; const w = x.measureText(text).width; rr(x, 4, 16, w + 52, 80, 22); x.fillStyle = hot ? "rgba(26,12,2,.92)" : "rgba(3,14,21,.86)"; x.fill(); x.strokeStyle = hot ? "#ff9a3d" : "rgba(103,232,249,.5)"; x.lineWidth = 3; x.stroke(); x.fillStyle = hot ? "#fff0dc" : "#eafbff"; x.fillText(text, 30, 58); m.box = [(34 + w) / 4 * k * size, 14 * k * size, 26 * k * size, dy * k * size];
      t.dispose(); t.needsUpdate = true;
    });
    const m = new Mesh(QUAD, ink(t, { depthTest: false, uniforms: { uScr: SCR, uS: { value: size } }, vs: `uniform vec2 uScr; uniform float uS; varying vec2 v; void main(){ v=vec2(position.x,position.y*.5+.5); vec4 c=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.); float k=uS*min(uScr.y,uScr.x*1.1)/900.; c.xy+=vec2(position.x*256.+14.,position.y*28.+${dy.toFixed(1)})*k/uScr*2.*c.w; gl_Position=c; }` }));
    m.position.set(x, alt(x, z) + 40, z); m.frustumCulled = false; m.renderOrder = 20; m.layers.set(INK); m.free = (cam) => { if (!m.box) return 1; const p = lp.copy(m.position).project(cam), [a, l, b, u] = m.box, W = SCR.value.x / 2, H = SCR.value.y / 2, x = p.x + (l + a) / W; return ramp(-1, -0.95, x - a / W) * (1 - ramp(0.95, 1, x + a / W)) * (VIEW.cap ? 1 - cover(x, p.y + u / H, a / W, b / H, VIEW.cap) : 1); };
    m.o = m.material.uniforms.uO; g.add(m); return m;
  };
  g.fit = (w, h) => tags.forEach((f) => f(Math.min(h, w * 1.1) / 900));
  const names = ["Colombo", "Kandy", "Galle", "Jaffna", "Trincomalee", "Anuradhapura", "Batticaloa"].map((n) => label(n, ...CITY[n], false, n === "Kandy" ? -40 : 26));
  const locals = ["Kurunegala", "Kuliyapitiya", "Giriulla"].map((n) => label(n, ...CITY[n], false));
  const star = label("Narammala", LON, LAT, true, 34);

  /* thin cloud layers the camera drops through */
  const puffT = paint(256, 256, (x) => { const r = rng(5); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 62, R2 = 26 + r() * 44, X = 128 + Math.cos(a) * d * 1.2, Y = 128 + Math.sin(a) * d * 0.6, gr = x.createRadialGradient(X, Y, 0, X, Y, R2); gr.addColorStop(0, "rgba(255,255,255,.10)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); } });
  const puffs = new Group(), Rp = rng(21);
  for (let i = 0; i < (q.low ? 8 : 14); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: new Color("#2b7f95"), transparent: true, opacity: 0.4, depthWrite: false, rotation: Rp() * 6 }));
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
    beam.material.uniforms.uO.value = ramp(380, 1500, d); hq.opacity(ramp(90, 500, d)); ringMat.uniforms.uO.value = ramp(380, 1500, d) * 0.85;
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

/* ================================================================== 2. NARAMMALA TOWN */
function town(q) {
  const g = new Group(), R = rng(77), RAD = 430;
  const ground = new Mesh(new THREE.CircleGeometry(RAD * 1.5, 64), new THREE.ShaderMaterial({ transparent: true, uniforms: G, vertexShader: "varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `varying vec2 p; ${GRID}
    float road(float c,float w){ return 1.-smoothstep(w,w+.04+fwidth(c)*1.5,abs(c)); }
    void main(){ if(p.x>-7.1&&p.x<7.1&&p.y>-12.&&p.y<8.1) discard; float d=length(p); float a=1.-smoothstep(${(RAD * 0.75).toFixed(1)},${(RAD * 1.45).toFixed(1)},d);
      vec3 c=vec3(.003,.018,.026)+vec3(.01,.09,.11)*gl1(p,6.)*.35; vec2 q=abs(mod(p+vec2(24.,10.),48.)-24.);
      float r=max(road(q.x,4.),road(q.y,4.)); r=max(r,road(p.x,6.)); c=mix(c,vec3(.0035,.012,.017),r*.9);
      vec2 kw=max(fwidth(p),vec2(.001)), kd=(1.-smoothstep(vec2(.07),vec2(.07)+kw*1.5,abs(q-4.4)))*min(vec2(1.),.2/kw); c+=vec3(.02,.3,.37)*max(kd.x,kd.y)*.6;
      float dash=step(.5,fract(p.y/6.))*(1.-smoothstep(.13,.14+fwidth(p.x)*1.5,abs(p.x))); c+=vec3(.4,.85,1.)*dash*.35*step(9.,p.y);
      c+=vec3(1.,.42,.12)*exp(-d*.045)*.05; gl_FragColor=vec4(c,a); }` }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.renderOrder = 1; g.add(ground);

  const bx = [];
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
    const cx = i * 48, cz = j * 48 + 14;
    if (Math.hypot(cx, cz) > RAD) continue;
    const n = 2 + (R() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const w = 8 + R() * 11, d = 8 + R() * 11, x = cx + (R() - 0.5) * 22, z = cz + (R() - 0.5) * 22, near = Math.hypot(x, z), h = Math.max(3.4, (4 + R() * 8 + (R() < 0.12 ? 10 : 0)) * (1 - near / RAD * 0.45));
      if (Math.abs(x) < 24 && z > -34 && z < 20) continue;
      if (Math.abs(x) - w / 2 < 8 && z > 0) continue;
      bx.push([x, h, z, w, d, R()]);
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ vertexShader: `varying vec3 vP,vS,vN; varying float vR,vZ; void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vS=s; vP=(position+.5)*s; vN=normal; vR=fract(instanceMatrix[3].x*.713+instanceMatrix[3].z*.317); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); vZ=gl_Position.w; }`,
    fragmentShader: `varying vec3 vP,vS,vN; varying float vR,vZ; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
    void main(){ vec3 q=min(vP,vS-vP); vec2 uv; float e; if(abs(vN.y)>.5){ e=min(q.x,q.z); uv=vec2(0.); } else if(abs(vN.x)>.5){ e=min(q.y,q.z); uv=vP.zy; } else { e=min(q.x,q.y); uv=vP.xy; }
      float w=fwidth(e); float edge=(1.-smoothstep(.04+w*.2,.04+w*1.6,e));
      vec3 c=vec3(.003,.02,.029)*(1.+vP.y*.09); c+=vec3(.015,.28,.35)*edge*(abs(vN.y)>.5?1.:.75);
      if(abs(vN.y)<.5){ vec2 k=uv/vec2(3.1,3.3); vec2 id=floor(k), f=fract(k); float on=step(.7,h(id+vR*91.)); float win=step(.12,f.x)*step(f.x,.88)*step(.3,f.y)*step(f.y,.74); c+=vec3(.004,.04,.052)*win*(1.-on); float aa=1.-smoothstep(.25,.7,max(fwidth(k.x),fwidth(k.y)));
        vec3 lc=mix(vec3(.12,.62,.78),vec3(1.,.5,.17),step(.66,h(id*1.7+vR*13.))); c+=lc*on*mix(.11,win,aa)*.62*(.4+.6*h(id+5.)); }
      gl_FragColor=vec4(c,1.); }` }), bx.length);
  const m4 = new THREE.Matrix4(); bx.forEach((b, i) => im.setMatrixAt(i, m4.makeScale(b[3], b[1], b[4]).setPosition(b[0], b[1] / 2, b[2])));
  im.frustumCulled = false; g.add(im);

  /* coconut palms: this is the Coconut Triangle */
  const pg = new THREE.BufferGeometry(), pp = [], pk = [];
  const tri = (a, b, c, k) => { pp.push(...a, ...b, ...c); pk.push(...k); };
  for (let i = 0; i < 4; i++) { const a = i * 1.571, b = a + 1.571, lo = 0.17, hi = 0.1; const A = [Math.cos(a) * lo, 0, Math.sin(a) * lo], B = [Math.cos(b) * lo, 0, Math.sin(b) * lo], D = [0.5 + Math.cos(a) * hi, 8, Math.sin(a) * hi], E = [0.5 + Math.cos(b) * hi, 8, Math.sin(b) * hi]; tri(A, B, E, [0, 0, 0.35]); tri(A, E, D, [0, 0.35, 0.35]); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, c = Math.cos(a), s = Math.sin(a); let p = [0.5, 8, 0], w0 = 0.12; for (let k = 1; k <= 4; k++) { const r = k * 0.78, y = 8 + 0.75 * Math.sin(k * 0.62) - k * k * 0.09, w = k === 4 ? 0 : 0.34, n = [0.5 + c * r, y, s * r]; tri([p[0] - s * w0, p[1], p[2] + c * w0], [p[0] + s * w0, p[1], p[2] - c * w0], [n[0] + s * w, n[1], n[2] - c * w], [0.5, 0.5, 1]); tri([p[0] - s * w0, p[1], p[2] + c * w0], [n[0] + s * w, n[1], n[2] - c * w], [n[0] - s * w, n[1], n[2] + c * w], [0.5, 1, 1]); p = n; w0 = w; } }
  pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute("aK", new THREE.Float32BufferAttribute(pk, 1));
  const spots = [[-14, 15], [14.5, 14], [-18, 9], [18.5, 8], [-9.5, 26], [10, 29], [-10, 44], [9.5, 47], [-9.4, 63], [10, 70], [-10, 84], [10, 92]];
  for (let i = 0; i < (q.low ? 60 : 170); i++) { const a = R() * 6.28, r = 40 + R() * 380, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 10) spots.push([x, z]); }
  const palms = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "attribute float aK; varying float k; uniform float uTime; void main(){ k=aK; vec4 p=instanceMatrix*vec4(position,1.); p.x+=sin(uTime*.9+p.z)*.12*aK; gl_Position=projectionMatrix*modelViewMatrix*p; }", fragmentShader: "varying float k; void main(){ gl_FragColor=vec4(mix(vec3(.002,.016,.022),vec3(.012,.15,.17),k*k),1.); }", uniforms: G }), spots.length);
  const Q = new THREE.Quaternion(), up = V(0, 1, 0); spots.forEach(([x, z], i) => { const s = 0.8 + R() * 0.5; palms.setMatrixAt(i, m4.compose(V(x, 0, z), Q.setFromAxisAngle(up, R() * 6.28), V(s, s, s))); });
  palms.frustumCulled = false; g.add(palms);

  /* traffic */
  const tl = new Lines(8);
  for (let i = -8; i <= 8; i++) { const L = Math.sqrt(Math.max(0, RAD * RAD - (i * 48) ** 2)); if (i) for (const o of [-1.8, 1.8]) tl.add(o > 0 ? [[i * 48 + o, 0.6, L], [i * 48 + o, 0.6, -L]] : [[i * 48 + o, 0.6, -L], [i * 48 + o, 0.6, L]], tint(i % 3 ? C.cyan : C.warm, 0.05)); for (const o of [-1.8, 1.8]) tl.add(o > 0 ? [[-L, 0.6, i * 48 - 10 + o], [L, 0.6, i * 48 - 10 + o]] : [[L, 0.6, i * 48 - 10 + o], [-L, 0.6, i * 48 - 10 + o]], tint(i % 2 ? C.cyan : C.warm, 0.05)); }
  for (const [o, c] of [[-2.6, C.ice], [2.6, C.warm]]) tl.add(o < 0 ? [[o, 0.6, 12], [o, 0.6, 820]] : [[o, 0.6, 820], [o, 0.6, 12]], tint(c, 0.12));
  const traffic = tl.build({ uWidth: 0.55, uMin: 1, uMax: 9, uPulse: 0.7, uPeriod: 130, uSpeed: 0.12 }); g.add(traffic);
  const lamps = []; for (let z = 18; z < 330; z += 22) for (const x of [-7.4, 7.4]) lamps.push([x, 5.2, z, 1.5, tint(C.gold, 0.8)]);
  g.add(glows(lamps, { min: 1.2, max: 60 }));
  g.update = (t) => { traffic.opacity(1 - ramp(0.24, 0.27, t)); };
  return g;
}

/* ================================================================== 3. HEAD OFFICE + TERMINAL */
const DEV = V(2.6, 1.5, -2.82);                       // terminal centre, facing +z
export const SENSOR = V(DEV.x + 0.083, DEV.y - 0.088, DEV.z + 0.029);

function concrete(w, h, cols, rows, wash, warm) {
  return paint(w, h, (x) => {
    const r = rng(cols * 31 + rows), im = x.createImageData(w, h);
    const n = (s) => { const g = []; for (let i = 0; i < (s + 2) * (s + 2); i++) g.push(r()); return (u, v) => { const a = u * s, b = v * s, i = a | 0, j = b | 0, f = a - i, k = b - j, A = f * f * (3 - 2 * f), B = k * k * (3 - 2 * k), q = s + 2; return lerp(lerp(g[j * q + i], g[j * q + i + 1], A), lerp(g[(j + 1) * q + i], g[(j + 1) * q + i + 1], A), B); }; };
    const n1 = n(5), n2 = n(17), n3 = n(60);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, c = 0.62 + 0.26 * n1(u, v) + 0.16 * n2(u, v) + 0.08 * n3(u, v) + (r() - 0.5) * 0.03, l = c * (0.34 + wash * Math.exp(-v * 3.1)); const k = (j * w + i) * 4; im.data[k] = 30 * l + warm * 26 * Math.exp(-v * 5); im.data[k + 1] = 66 * l + warm * 10 * Math.exp(-v * 5); im.data[k + 2] = 82 * l; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0);
    for (let i = 1; i < cols; i++) { x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(i / cols * w - 1, 0, 2.5, h); x.fillStyle = "rgba(140,230,255,.07)"; x.fillRect(i / cols * w + 1.5, 0, 1, h); }
    for (let j = 1; j < rows; j++) { x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(0, j / rows * h - 1, w, 2.5); x.fillStyle = "rgba(140,230,255,.09)"; x.fillRect(0, j / rows * h + 1.5, w, 1); }
  });
}

export function envMap(renderer) {                     // studio reflections in the same palette
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer);
  s.add(new Mesh(new THREE.SphereGeometry(10, 24, 16), basic({ color: "#05131b", side: THREE.BackSide })));
  const add = (w, h, x, y, z, c, k) => { const m = plane(w, h, lit(c, k)); m.material.side = THREE.DoubleSide; m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(3, 9, -6, 2, 4, "#7fe9fb", 5); add(1.2, 8, 6, 1, 4, "#22d3ee", 7); add(8, 1, 0, 7, 2, "#d8fbff", 8); add(1, 5, 5, -2, -5, "#ff8a2a", 7); add(7, 2, 0, -6, 4, "#0d5468", 2); add(2, 3, -2, 1, 8, "#a5f3fc", 1.5);
  const t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}

export function screenTexture(ok, part) {             // part: "back" = empty screen, "words" = only what is written on it, nothing = both
  return paint(768, 1200, (x) => {
    const w = 512, h = 800; x.scale(1.5, 1.5);
    if (part !== "words") {
    const g = x.createLinearGradient(0, 0, w * 0.6, h); g.addColorStop(0, "#0c2b3a"); g.addColorStop(1, "#051019"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(165,243,252,.06)"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.8, 0); x.lineTo(w * 0.28, h); x.lineTo(0, h); x.fill();
    } if (part === "back") return;
    x.textAlign = "left"; x.fillStyle = "#9fd5e2"; x.font = `500 26px ${FONT.t}`; x.fillText("Head Office", 34, 58); x.textAlign = "right"; x.fillText("Wi-Fi", w - 34, 58);
    x.textAlign = "center"; x.fillStyle = "#f1fcff"; x.font = `600 118px ${FONT.d}`; x.fillText("08:24", w / 2, 216); x.font = `500 32px ${FONT.t}`; x.fillStyle = "#9fd5e2"; x.fillText("AM", w / 2, 264);
    x.save(); x.translate(w / 2, 438); const a = ok ? "#34d399" : "#67e8f9"; const gl = x.createRadialGradient(0, 0, 10, 0, 0, 170); gl.addColorStop(0, ok ? "rgba(52,211,153,.5)" : "rgba(34,211,238,.42)"); gl.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gl; x.fillRect(-200, -170, 400, 340);
    x.strokeStyle = a; x.lineWidth = 8; x.lineCap = x.lineJoin = "round";
    if (ok) { x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 86, 0, 6.3); x.stroke(); x.lineWidth = 18; x.beginPath(); x.moveTo(-38, 4); x.lineTo(-10, 34); x.lineTo(42, -30); x.stroke(); }
    else for (let i = 1; i <= 6; i++) { const r = ridgeArch(i * 0.155); x.beginPath(); r.forEach(([X, Y], k) => { if (Y < -0.62 + 0.05 * i) return; k ? x.lineTo(X * 88, -Y * 88 - 12) : x.moveTo(X * 88, -Y * 88 - 12); }); x.stroke(); }
    x.restore(); x.fillStyle = ok ? "#a7f3d0" : "#f1fcff"; x.font = `600 46px ${FONT.d}`;
    if (ok) { x.fillText("Verified", w / 2, 640); x.font = `500 32px ${FONT.t}`; x.fillStyle = "#9fd5e2"; x.fillText("Clock-in recorded", w / 2, 696); } else { x.fillText("Place finger", w / 2, 636); x.fillText("on sensor", w / 2, 692); }
  });
}

/* wall terminal; built in metres, centred on its body */
export function terminal(env, split) {
  const g = new Group(), std = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: env, envMapIntensity: 1, ...o });
  g.add(new Mesh(slab(0.318, 0.452, 0.05, 0.034, 0.006, 10), std("#7f97a1", 0.26, 1)));
  const face = new Mesh(slab(0.302, 0.436, 0.012, 0.028, 0.003, 10), std("#04090c", 0.12, 0.35, { envMapIntensity: 0.55 })); face.position.z = 0.022; g.add(face);
  const part = split ? "back" : undefined, a = screenTexture(false, part), b = screenTexture(true, part), scr = plane(0.148, 0.231, basic({ map: a })); scr.material.color.setScalar(0.66); scr.position.set(-0.062, 0.028, 0.0286); g.add(scr);
  const led = new Mesh(slab(0.2, 0.0085, 0.003, 0.004, 0.0008), lit(PAL.ice, 2.2)); led.position.set(0, 0.185, 0.028); g.add(led);
  /* camera module */
  const ringG = new THREE.TorusGeometry(0.029, 0.0032, 12, 48), ring = new Mesh(ringG, std("#9fb4bc", 0.2, 1)); ring.position.set(0.083, 0.098, 0.0285); g.add(ring);
  const lens = new Mesh(new THREE.SphereGeometry(0.029, 32, 16, 0, 6.3, 0, 1.2), std("#02060a", 0.04, 0.6, { envMapIntensity: 1.8 })); lens.rotation.x = Math.PI / 2; lens.scale.set(1, 0.5, 1); lens.position.set(0.083, 0.098, 0.018); g.add(lens);
  const iris = new Mesh(new THREE.TorusGeometry(0.013, 0.0012, 8, 32), lit(PAL.cyan, 1.4)); iris.position.set(0.083, 0.098, 0.0335); g.add(iris);
  /* sensor well */
  const sx = 0.083, sy = -0.088;
  const well = new Mesh(slab(0.082, 0.1, 0.004, 0.014, 0.0015), std("#0b161c", 0.35, 0.7)); well.position.set(sx, sy, 0.0272); g.add(well);
  const glassM = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...G, uO: { value: 1 }, uScan: { value: 0 } }, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float uO,uScan,uTime; varying vec2 u; void main(){ vec2 q=abs(u-.5)*2.; vec2 r=max(q-vec2(.72,.78),0.)/vec2(.28,.22); float d=length(r); if(d>1.) discard;
    vec3 c=mix(vec3(.004,.06,.085),vec3(.03,.42,.52),pow(u.y,1.4)*.55+.12*(1.-d)); c+=vec3(.1,.8,1.)*smoothstep(.8,1.,max(max(q.x,q.y),d*1.02))*.5; float y=.5+.48*sin(uTime*3.4); c+=vec3(.5,1.,1.)*(smoothstep(.05,.0,abs(u.y-y))*2.2+smoothstep(.3,0.,abs(u.y-y))*.35)*uScan; gl_FragColor=vec4(c,uO); }` });
  const glass = plane(0.056, 0.07, glassM); glass.position.set(sx, sy, 0.0296); g.add(glass);
  const hole = plane(0.056, 0.07, new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u; void main(){ vec2 q=abs(u-.5)*2.; vec2 r=max(q-vec2(.72,.78),0.)/vec2(.28,.22); if(length(r)>1.) discard; gl_FragColor=vec4(.0012,.0055,.0085,1.); gl_FragDepth=1.; }" })); hole.position.set(sx, sy, 0.0294); hole.renderOrder = 3; g.add(hole); glass.renderOrder = 8;
  const rf = paint(256, 128, (x) => { x.strokeStyle = "#a5f3fc"; x.lineWidth = 6; x.lineCap = "round"; x.fillStyle = "#a5f3fc"; x.beginPath(); x.arc(128, 64, 10, 0, 7); x.fill(); for (let i = 1; i < 4; i++) for (const s of [0, Math.PI]) { x.beginPath(); x.arc(128, 64, 12 + i * 15, s - 0.75, s + 0.75); x.stroke(); } });
  const rfid = plane(0.08, 0.04, basic({ map: rf, transparent: true })); rfid.position.set(-0.062, -0.14, 0.0286); g.add(rfid);
  g.screen = scr;
  g.state = (ok, scan, see) => { scr.material.map = ok ? b : a; led.material.color.set(ok ? PAL.ok : PAL.ice).multiplyScalar(ok ? 2.6 : 2.2); glassM.uniforms.uScan.value = scan; glassM.uniforms.uO.value = see; glass.visible = see > 0.01; hole.visible = see < 0.99; };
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

/* a hand reaching for the sensor */
export function hand() {
  const S = [], cap = (a, b, r0, r1) => S.push([a, b, r0, r1]);
  cap([0, 0, 0.95], [0.25, -0.55, 3.3], 0.84, 0.98); cap([0.25, -0.55, 3.3], [1.15, -1.9, 6.3], 0.9, 1.12); cap([1.15, -1.9, 6.3], [3.1, -3.7, 9.4], 1.35, 2.0);
  const kn = [[2.6, 0.4, 5.6], [4.35, 0.15, 5.3], [5.95, -0.45, 5.6], [7.35, -1.3, 6.2]], wr = [[3.7, -3.0, 12.2], [4.8, -3.1, 12.1], [5.9, -3.4, 12.1], [6.8, -3.8, 12.2]];
  kn.forEach((k, i) => { const r = [1.0, 1.02, 0.97, 0.86][i], x = k[0] - 0.35; cap(k, wr[i], r * 1.05, 1.5); const m = [x, k[1] - 2.5, k[2] - 1.5]; cap(k, m, r, r * 0.92); const e = [x + 0.1, k[1] - 3.9, k[2] + 0.5]; cap(m, e, r * 0.9, r * 0.85); cap(e, [x + 0.25, k[1] - 3.3, k[2] + 2.3], r * 0.85, r * 0.75); });
  cap([5.2, -3.4, 12.4], [8.6, -8.4, 26], 2.35, 3.3); cap([5.9, -3.5, 12.6], [9.4, -8.6, 26], 2.2, 3.1);
  const g = blob(S, [-1.6, -13, -0.5], 0.36, [42, 48, 70]);
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...G, uO: { value: 1 }, uOk: { value: 0 } },
    vertexShader: "varying vec3 n,v,p; void main(){ p=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }",
    fragmentShader: `uniform float uO,uTime,uOk; varying vec3 n,v,p; void main(){ vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.); float f=pow(1.-max(dot(N,normalize(v)),0.),2.1), l=max(dot(N,normalize(vec3(-.45,.7,.35))),0.);
      vec3 hot=mix(vec3(.05,.72,.9),vec3(.08,.85,.5),uOk);
      vec3 c=vec3(.003,.03,.042)+vec3(.012,.15,.19)*l*l+hot*f*1.5; float w=fwidth(p.z*3.2); c+=hot*smoothstep(.5-w,.5,abs(fract(p.z*3.2)-.5)+.06)*.16*(.35+f);
      float tip=smoothstep(2.6,.2,p.z); c+=hot*tip*.35*(.7+.3*sin(uTime*9.));
      c+=vec3(.3,.95,1.)*smoothstep(.35,.0,abs(p.z-mod(uTime*9.,34.)))*.35;
      gl_FragColor=vec4(c,uO*(1.-smoothstep(13.,23.,p.z))); }` });
  const m = new Mesh(g, mat); m.renderOrder = 8; return m;
}

function office(env, q, logos) {
  const g = new Group(), room = new Group(), dark = basic({ color: "#040d13" }), slat = basic({ color: "#0a222d" }), slatB = basic({ color: "#0d2c39" }), slatG = basic({ map: paint(4, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#0c2b38"); g.addColorStop(0.5, "#061a23"); g.addColorStop(0.86, "#0b1c22"); g.addColorStop(1, "#5a3214"); x.fillStyle = g; x.fillRect(0, 0, 4, 256); }) });
  const X = 7, TOP = 3.4, Z0 = 8, Z1 = -9;
  /* --- walls (light is painted in, so it costs nothing at run time) */
  const back = plane(X * 2, TOP, basic({ map: concrete(1024, 256, 5, 3, 1.5, 0) })); back.position.set(0, TOP / 2, Z1); room.add(back);
  const part = box(6.2, TOP, 0.3, 4.0, TOP / 2, -3.0, dark); part.material = [dark, slat, dark, dark, basic({ map: concrete(1024, 560, 3, 3, 1.25, 0.5) }), dark]; room.add(part);
  const edge = box(0.02, TOP, 0.02, 0.9, TOP / 2, -2.85, lit(PAL.cyan, 1.1)); room.add(edge);
  for (const s of [-1, 1]) {
    const w = plane(Z0 - Z1, TOP, basic({ color: "#05131b" })); w.position.set(s * X, TOP / 2, (Z0 + Z1) / 2); w.rotation.y = -s * Math.PI / 2; room.add(w);
  }
  const N = 60, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, TOP, 0.1), slatG, N * 2), m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) { const z = lerp(Z0 - 0.3, Z1 + 0.2, i / N); sl.setMatrixAt(i, m4.makeTranslation(-X + 0.08, TOP / 2, z)); sl.setMatrixAt(i + N, m4.makeTranslation(X - 0.08, TOP / 2, z)); }
  sl.frustumCulled = false; room.add(sl);
  const ceil = plane(X * 2, Z0 - Z1, basic({ color: "#030a0f" })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, TOP, (Z0 + Z1) / 2); room.add(ceil);
  const cs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.12, Z0 - Z1), slat, 64); for (let i = 0; i < 64; i++) cs.setMatrixAt(i, m4.makeTranslation(lerp(-X, X, i / 63), TOP - 0.06, (Z0 + Z1) / 2)); cs.frustumCulled = false; room.add(cs);
  /* linear lights + cove */
  const white = lit("#c9f8ff", 2.1), soft = lit(PAL.cyan, 1.5), warm = lit(PAL.warm, 1.7);
  for (const [x, z, l] of [[-3.6, 2.2, 7], [0.2, 3.2, 6.4], [3.9, 1.2, 6]]) room.add(box(0.09, 0.03, l, x, TOP - 0.13, z, white));
  room.add(box(X * 2 - 0.3, 0.025, 0.03, 0, TOP - 0.15, Z1 + 0.06, soft), box(6.2, 0.02, 0.02, 4, TOP - 0.15, -2.82, soft), box(0.03, 0.025, Z0 - Z1, -X + 0.18, 0.06, -0.5, warm), box(0.03, 0.025, Z0 - Z1, X - 0.18, 0.06, -0.5, warm), box(X + 0.9, 0.02, 0.03, -3.05, 0.04, Z1 + 0.05, soft));
  /* company wall: the real logos on lit plates, with clean lettering */
  const signC = sheet(2048, 1054, (x) => {
    x.textBaseline = "middle"; x.imageSmoothingQuality = "high";
    ["APPLANTICS (PVT) LTD", "POSSYSTEM.LK", "ATTENDANCESYSTEM.LK"].forEach((s, i) => {
      const y = 176 + i * 337, r = 124, X0 = 34; x.save(); x.shadowColor = "rgba(0,8,14,.8)"; x.shadowBlur = 30; x.shadowOffsetY = 10;
      if (logos && i < 2) { const p = x.createLinearGradient(0, y - r, 0, y + r); p.addColorStop(0, "#ffffff"); p.addColorStop(1, "#dce8ed"); x.fillStyle = p; rr(x, X0, y - r, r * 2, r * 2, 76); x.fill(); }
      if (logos && i === 2) x.drawImage(logos, 1024, 0, 512, 512, X0, y - r, r * 2, r * 2);
      x.restore(); if (logos && i < 2) { const e = r * 0.72; x.drawImage(logos, i * 512, 0, 512, 512, X0 + r - e, y - e, e * 2, e * 2); }
      x.save(); x.shadowColor = "rgba(0,8,14,.9)"; x.shadowBlur = 12; x.shadowOffsetY = 5; x.fillStyle = "#f6feff"; x.font = `700 134px ${FONT.d}`; x.fillText(s, 336, y + 8, 1680); x.restore();
    });
  });
  const signM = ink(inkTex(signC)), sg = plane(4.7, 2.419, signM); sg.position.set(-2.95, 2.04, Z1 + 0.05); sg.layers.set(INK); g.add(sg);
  const wash = plane(6.6, 3.5, basic({ map: SOFT(), color: "#0d647b", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); wash.position.set(-2.95, 1.9, Z1 + 0.03); room.add(wash);
  /* reception desk */
  const desk = box(3.6, 1.02, 0.7, -3.2, 0.51, Z1 + 1.5, basic({ map: concrete(512, 160, 4, 1, 0.7, 0) })), deskTop = box(3.7, 0.05, 0.8, -3.2, 1.04, Z1 + 1.5, slatB); room.add(desk, box(3.6, 0.02, 0.02, -3.2, 0.9, Z1 + 1.86, soft), deskTop);
  g.add(room);
  /* real reflection: the same room, mirrored under a polished floor */
  const mir = room.clone(); mir.scale.y = -1; g.add(mir);
  /* walls the lettering can be hidden behind */
  const veil = basic({ colorWrite: false }), shade = new Group(), hide = (m, to) => { const c = new Mesh(m.geometry, veil); c.position.copy(m.position); c.rotation.copy(m.rotation); c.layers.set(INK); to.add(c); };
  hide(part, g); hide(desk, g); hide(deskTop, g);
  const floor = plane(X * 2, Z0 - Z1, new THREE.ShaderMaterial({ transparent: true, vertexShader: "varying vec3 p; varying vec3 v; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `varying vec3 p,v; ${GRID} void main(){ float f=pow(1.-abs(normalize(v).y),3.); vec3 c=vec3(.0045,.02,.028)+vec3(.01,.07,.09)*gl1(p.xz+vec2(.5),1.4)*.5; gl_FragColor=vec4(c,mix(.93,.62,f)); }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.002, (Z0 + Z1) / 2); floor.renderOrder = 2; g.add(floor);

  /* --- the building outside */
  const H = 11.4, ext = new Group(), facT = paint(1024, 512, (x, w, h) => {
    x.fillStyle = "#04121a"; x.fillRect(0, 0, w, h); const r = rng(9), cw = w / 14, rows = 2, ch = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < 14; i++) { const on = r(), gr = x.createLinearGradient(0, j * ch, 0, (j + 1) * ch); gr.addColorStop(0, on > 0.72 ? "#ffb066" : on > 0.3 ? "#2fa6bf" : "#0b3040"); gr.addColorStop(1, on > 0.72 ? "#5a2c0c" : "#072530"); x.fillStyle = gr; x.fillRect(i * cw + 3, j * ch + 12, cw - 6, ch - 26); x.fillStyle = "rgba(2,10,15,.55)"; x.fillRect(i * cw + 3, (j + 0.72) * ch, cw - 6, 3 + r() * 30); }
    x.fillStyle = "#0a2835"; for (let j = 0; j <= rows; j++) x.fillRect(0, j * ch - 8, w, 16);
  });
  const fac = plane(22, 7.6, basic({ map: facT })); fac.position.set(0, 3.8 + 3.8, Z0 + 0.12); ext.add(fac);
  ext.add(box(22, H - 3.5, 23.6, 0, 3.5 + (H - 3.5) / 2, -3.75, dark), box(0.3, 3.8, 23.6, -11, 1.9, -3.75, dark), box(0.3, 3.8, 23.6, 11, 1.9, -3.75, dark));
  for (const s of [-1, 1]) { const w = plane(9.2, 3.6, basic({ map: facT })); w.material.color.setScalar(0.42); w.position.set(s * 6.5, 1.8, Z0 + 0.1); ext.add(w); }
  ext.add(box(22.6, 0.3, 1.9, 0, 3.72, Z0 + 0.7, dark), box(22.6, 0.05, 0.05, 0, 3.58, Z0 + 1.64, soft), box(0.5, H + 1.4, 1.5, 11.2, (H + 1.4) / 2, Z0 + 0.2, lit(PAL.warm, 0.6)), box(22.4, 0.12, 0.12, 0, H + 0.02, Z0 + 0.1, soft), box(3.9, 0.09, 0.16, 0, 3.0, Z0 + 0.15, white));
  for (const s of [-1, 1]) ext.add(box(0.09, 3, 0.16, s * 1.95, 1.5, Z0 + 0.15, white));
  ext.children.forEach((m) => hide(m, shade)); g.add(shade);
  const name = sheet(2048, 292, (x) => { x.font = `700 181px ${FONT.d}`; x.textBaseline = "middle"; x.shadowBlur = 16; x.shadowColor = "rgba(0,8,14,.9)"; let X2 = 102; for (const [s, c] of [["Attendance", "#f6feff"], ["System", "#ff9a3d"], [".lk", "#f6feff"]]) { x.fillStyle = c; x.fillText(s, X2, 152); X2 += x.measureText(s).width; } });
  const nm = plane(9.2, 1.312, ink(inkTex(name))); nm.position.set(0.3, 4.55, Z0 + 1.7); nm.layers.set(INK); ext.add(nm);
  const nmGlow = plane(11, 3.4, basic({ map: SOFT(), color: "#0d647b", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); nmGlow.position.set(0, 4.5, Z0 + 1.66); ext.add(nmGlow);
  g.add(ext);
  const doorM = new THREE.MeshBasicMaterial({ color: "#3cc4dd", transparent: true, opacity: 0.16, depthWrite: false }), doors = [-1, 1].map((s) => { const d = new Group(); d.add(box(1.9, 2.95, 0.03, 0, 1.48, 0, doorM), box(0.03, 2.95, 0.05, -s * 0.93, 1.48, 0, soft)); d.position.set(s * 0.95, 0, Z0 + 0.02); d.s = s; g.add(d); return d; });

  /* --- the terminal on its wall */
  const dev = terminal(env, true); dev.position.copy(DEV); g.add(dev);
  const faceA = inkTex(screenTexture(false, "words").image), faceB = inkTex(screenTexture(true, "words").image), face = plane(0.148, 0.231, ink(faceA)); face.position.copy(dev.screen.position); face.layers.set(INK); dev.add(face);
  const glow = plane(1.9, 2.1, basic({ map: SOFT(), color: "#0c6f88", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(DEV.x, DEV.y, -2.8465); g.add(glow);
  const halo = new Group(); halo.position.set(DEV.x, DEV.y, -2.838); g.add(halo);
  const arc = (r, a, b, k, c = C.cyan) => { const o = []; for (let i = 0; i <= 60; i++) { const t = lerp(a, b, i / 60); o.push([Math.cos(t) * r, Math.sin(t) * r, 0]); } return [o, tint(c, k)]; };
  const h1 = new Lines(2), h2 = new Lines(2), h3 = new Lines(2);
  h1.add(...arc(0.37, 0, 6.283, 0.75)); h2.add(...arc(0.4, 0.3, 1.4, 0.9)).add(...arc(0.4, 2.2, 3.6, 0.9)).add(...arc(0.4, 4.3, 5.2, 1, C.warm)); h3.add(...arc(0.445, -0.4, 1.9, 0.4, C.ice)).add(...arc(0.445, 2.7, 4.9, 0.4, C.ice));
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; h3.add([[Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0], [Math.cos(a) * 0.438, Math.sin(a) * 0.438, 0]], tint(C.cyan, 0.5)); }
  const H1 = h1.build({ uWidth: 0.004, uMin: 1.2, uMax: 8 }), H2 = h2.build({ uWidth: 0.009, uMin: 1.2, uMax: 14 }), H3 = h3.build({ uWidth: 0.002, uMin: 0.9, uMax: 5 }); halo.add(H1, H2, H3);
  const pr = new Lines(14); for (let i = 1; i <= 15; i++) { const p = ridgeArch(i * 0.066).filter(([x, y]) => (x / 0.95) ** 2 + (y / 1.12) ** 2 < 1); if (p.length > 3) pr.add(p.map(([x, y]) => [x * 0.33, y * 0.33, 0]), tint(C.teal, 0.5)); }
  const PR = pr.build({ uWidth: 0.0062, uMin: 1, uMax: 12, uPulse: 0.5, uPeriod: 0.8, uSpeed: 0.2 }); halo.add(PR); for (const m of [H1, H2, H3, PR, glow]) m.renderOrder = 2;

  /* the room is never still: light runs across the floor to the terminal and along every strip */
  const fl = new Lines(15);
  [[-1.5, C.cyan, -0.62], [-1.05, C.ice, -0.36], [-0.6, C.cyan, -0.12], [0.6, C.cyan, 0.12], [1.05, C.warm, 0.36], [1.5, C.cyan, 0.62]].forEach(([x0, c, o]) => { const p = []; for (let i = 0; i <= 44; i++) { const u = i / 44; p.push([lerp(x0, DEV.x + o, ramp(0.3, 0.82, u)), 0.014, lerp(Z0 - 0.1, -2.8, u)]); } fl.add(p, tint(c, 0.2)); });
  const floorL = fl.build({ uWidth: 0.016, uMin: 1, uMax: 6, uPulse: 1.1, uPeriod: 4.2, uSpeed: 0.34, uFar: 40 });
  const sl2 = new Lines(16), faint = (c) => tint(c, 0.02);
  sl2.add([[-X + 0.2, TOP - 0.15, Z1 + 0.09], [X - 0.2, TOP - 0.15, Z1 + 0.09]], faint(C.ice)).add([[-5, 0.9, Z1 + 1.88], [-1.4, 0.9, Z1 + 1.88]], faint(C.ice)).add([[X - 0.2, 0.05, Z1 + 0.08], [-X + 0.2, 0.05, Z1 + 0.08]], faint(C.ice)).add([[0.95, TOP - 0.15, -2.8], [X - 0.1, TOP - 0.15, -2.8]], faint(C.ice));
  for (const s of [-1, 1]) sl2.add([[s * (X - 0.19), 0.07, Z0], [s * (X - 0.19), 0.07, Z1]], faint(C.gold));
  const stripL = sl2.build({ uWidth: 0.03, uMin: 1.2, uMax: 9, uPulse: 1.3, uPeriod: 5, uSpeed: 0.26, uFar: 60 });
  const rd = rng(88), mo = []; for (let i = 0; i < (q.low ? 60 : 150); i++) mo.push([lerp(-X, X, rd()) * 0.95, 0.3 + rd() * 2.9, lerp(Z1 + 0.6, Z0, rd()), 0.006 + rd() * 0.008, tint(rd() < 0.2 ? C.gold : C.ice, 0.35 + rd() * 0.5)]);
  const motes = glows(mo, { min: 1, max: 7, far: 26, twinkle: 0.9 }); g.add(floorL, stripL, motes);

  const hd = hand(); hd.scale.setScalar(0.0215); g.add(hd);
  const pulseM = new THREE.ShaderMaterial({ ...glowBlend, uniforms: { ...G, uO: { value: 0 }, uOk: { value: 0 } }, vertexShader: "varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u; uniform float uTime,uO,uOk; void main(){ float d=length(u),a=0.; for(int i=0;i<3;i++){ float f=.22+.78*fract(uTime*.75+float(i)/3.); a+=smoothstep(.022,.0,abs(d-f))*(1.-f)*1.5; } gl_FragColor=vec4(mix(vec3(.12,.85,1.),vec3(.1,1.,.6),uOk)*a*uO,1.); }" });
  const pulse = plane(0.34, 0.34, pulseM); pulse.position.copy(SENSOR).add(V(0, 0, 0.003)); pulse.renderOrder = 7; g.add(pulse);

  g.update = (t) => {
    signM.uniforms.uO.value = (1 - ramp(0, 0.7, VIEW.side)) * ramp(0.226, 0.246, t); sg.visible = t > 0.226 && t < 0.4 && VIEW.side < 0.7;     // the wall lettering waits until the page heading has scrolled away
    const life = ramp(0.2, 0.245, t); floorL.opacity(life); stripL.opacity(life); motes.opacity(life * (1 - ramp(0.43, 0.45, t))); motes.position.set(Math.sin(G.uTime.value * 0.11) * 0.3, Math.sin(G.uTime.value * 0.17) * 0.12, Math.cos(G.uTime.value * 0.09) * 0.3);
    const open = ramp(0.208, 0.235, t); doors.forEach((d) => { d.position.x = d.s * (0.95 + 1.75 * open); d.visible = t < 0.27; });
    ext.visible = shade.visible = t < 0.262; mir.visible = t < 0.45; halo.visible = t > 0.22;
    const on = ramp(0.31, 0.35, t), k = G.uTime.value; H1.opacity(on); H2.opacity(on); H3.opacity(on); PR.opacity(on * 0.9); glow.material.opacity = 0.5 * on; H2.rotation.z = k * 0.14 + t * 9; H3.rotation.z = -k * 0.07 - t * 5;
    const press = band(0.374, 0.402, 0.432, 0.452, t), ok = t > 0.421; hd.visible = press > 0.002;
    hd.position.copy(SENSOR).add(V(0.15 * (1 - press), -0.24 * (1 - press), 0.001 + 0.34 * (1 - press) ** 1.3)); hd.rotation.set(0.18 - 0.2 * (1 - press), 0.16, 0.12); hd.material.uniforms.uO.value = ramp(0, 0.25, press); hd.material.uniforms.uOk.value = ramp(0.418, 0.424, t);
    pulseM.uniforms.uO.value = band(0.398, 0.405, 0.436, 0.446, t) * 1.3; pulse.visible = pulseM.uniforms.uO.value > 0.01; pulseM.uniforms.uOk.value = ok ? 1 : 0;
    face.material.uniforms.uT.value = ok ? faceB : faceA; dev.state(ok, band(0.4, 0.406, 0.418, 0.423, t), 1 - 0.97 * ramp(0.441, 0.462, t));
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
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "rgba(10,52,68,.97)"); gr.addColorStop(1, "rgba(4,18,27,.97)"); rr(x, 6, 6, w - 12, h - 12, 44); x.fillStyle = gr; x.fill(); x.strokeStyle = "rgba(165,243,252,.85)"; x.lineWidth = 5; x.stroke();
      x.save(); x.translate(150, h / 2); x.strokeStyle = i % 3 === 2 ? "#ffb066" : "#67e8f9"; x.lineWidth = 9; x.lineCap = x.lineJoin = "round"; ICON[ic](x); x.restore();
      x.fillStyle = "#f6feff"; x.font = `700 61px ${FONT.d}`; x.fillText(a, 258, 150, 650); x.fillStyle = "#6ff0da"; x.font = `600 52px ${FONT.t}`; x.fillText(b, 258, 226);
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
  const sm = new THREE.SpriteMaterial({ map: SOFT(), color: new Color("#0b5266"), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }); for (const b of B) { const s = new THREE.Sprite(sm); s.position.set(b[0], b[1], b[2]); s.scale.setScalar(b[3] * 3); cloud.add(s); }
  const srv = new Group(), body = basic({ color: "#072633", transparent: true }); for (let i = 0; i < 6; i++) { const y = -22 + i * 7.4, m = new Mesh(slab(26, 24, 5.6, 3, 0.4), body); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 4; srv.add(m); const sl = new Lines(70 + i), s = 13, e = 12; sl.add([[-s, y, e + 0.2], [s, y, e + 0.2]], tint(i % 3 === 1 ? C.warm : C.ice, 1)); sl.add([[-s + 2, y + 2.9, -e + 2], [s - 2, y + 2.9, -e + 2], [s - 2, y + 2.9, e - 2], [-s + 2, y + 2.9, e - 2]], tint(C.cyan, 0.8), true); srv.add(sl.build({ uWidth: 0.35, uMin: 1, uMax: 8, uPulse: 0.8, uPeriod: 26, uSpeed: 0.7 })); }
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
  const d0 = tall ? 25500 : 16200, d1 = 44, mid = V(1480, 0, -1150), foot = V(0, 3.6, 0);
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
  const E = hermite([[CUT, V(-2300, 3500 * far2, 6900), V(300, 0, 1500)], [0.765, V(-1750, 2150 * far2, 4300), V(500, 100, 200)], [0.82, V(-900, 1350 * far2, 2050), V(1100, 200, -900)], [0.875, V(950, 1500 * far2, 1150), V(1500, 100, -2700)], [0.93, V(3600, 2900 * far2, -200), V(700, 0, -2300)], [0.972, V(3300, 7200 * far2, 4300), V(1250, 0, -1500)], [1, V(1650, (tall ? 22500 : 14200), 7400), V(1480, 0, -1250)]]);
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
  const dn = mk("uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 v; void main(){ vec3 c=(texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb)*.25; if(first>.5){ c=min(c,vec3(9.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.42,1.1,l); } gl_FragColor=vec4(c,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  const upm = mk("uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/16.*.82,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const out = mk(`uniform sampler2D t,b; uniform float dim,mist,time,asp,sh; uniform vec2 px; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c=texture2D(t,v).rgb;
      if(sh>.001){ vec3 n0=texture2D(t,v+vec2(0.,px.y)).rgb,n1=texture2D(t,v-vec2(0.,px.y)).rgb,n2=texture2D(t,v+vec2(px.x,0.)).rgb,n3=texture2D(t,v-vec2(px.x,0.)).rgb; c=clamp(c+(c-(n0+n1+n2+n3)*.25)*sh,min(c,min(min(n0,n1),min(n2,n3))),max(c,max(max(n0,n1),max(n2,n3)))); }
      c+=texture2D(b,v).rgb*.62;
      if(mist>.001){ vec2 p=(v-.5)*vec2(asp,1.)*1.7; mat2 R=mat2(.8,.6,-.6,.8); float f=0.,k=.5; vec2 s=p+vec2(time*.1,0.); vec2 wq=vec2(n(s*1.7),n(s*1.7+9.)); s+=wq*.45; for(int i=0;i<5;i++){ f+=k*n(s*1.6); s=R*s*2.03+3.1; k*=.5; } vec3 m=mix(vec3(.002,.014,.022),vec3(.018,.14,.185),smoothstep(.2,.9,f)); c=mix(c,m,smoothstep(0.,1.,mist*(1.15+.5*f))); }
      c=aces(c*1.12); float l=dot(c,vec3(.2,.7,.1)); c=mix(vec3(l),c,1.08); c=max(c,vec3(.0012,.0042,.0065));
      vec2 q=v-.5; c*=1.-dot(q,q)*.72; c*=pow(1.-dim,1.6)*.98+.02; c=pow(c,vec3(1./2.2)); c+=(h(v*911.+fract(time))-.5)*.014; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, b: { value: null }, dim: { value: 0 }, mist: { value: 0 }, time: G.uTime, asp: { value: 1 }, sh: { value: 0 }, px: { value: new THREE.Vector2() } });
  const opt = { type: THREE.HalfFloatType, depthBuffer: false }; let main, small, chain = [];
  const lite = q.soft && mk("uniform sampler2D t,b; uniform float k,mist; varying vec2 v; void main(){ vec3 c=mix(texture2D(t,v).rgb+texture2D(b,v).rgb*.36,vec3(.009,.07,.095),mist)*1.12; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); vec2 q=v-.5; c=max(c*((1.-dot(q,q)*.72)*k),vec3(.0012,.0042,.0065)); gl_FragColor=vec4(sqrt(c),1.); }", { t: { value: null }, b: { value: null }, k: { value: 1 }, mist: { value: 0 } });
  return {
    u: out.uniforms,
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
  const canvas = document.createElement("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }); } catch (e) { root.classList.add("flight-off"); return; }
  root.classList.add("flight-on");
  const gl = renderer.getContext(), dbg = gl.getExtension("WEBGL_debug_renderer_info"), card = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
  const soft = el.dataset.q ? el.dataset.q === "soft" : /basic render|swiftshader|llvmpipe|software/i.test(card);   // no working graphics chip: the processor draws
  const home = document.querySelector(".fly"), q = { soft, low: soft || coarse || (navigator.hardwareConcurrency || 8) < 4, tall: innerHeight > innerWidth * 1.15 };
  /* most dots on the screen (lettering, final picture), and most dots the scene itself is drawn with */
  if (soft) root.classList.add("flight-soft");
  q.screen = soft ? 2.1e6 : q.low ? 2.6e6 : 4.2e6; q.budget = soft ? 0.5e6 : q.low ? 1.5e6 : 2.4e6;
  renderer.setClearColor(PAL.abyss, 1); renderer.info.autoReset = true; FX.slim = soft;
  await Promise.race([Promise.all(["700 40px \"Bricolage Grotesque\"", "600 40px Geist"].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 1e5), post = film(renderer, q), env = envMap(renderer);
  const breathe = () => new Promise((r) => setTimeout(r, 0));      // build in slices so the page stays responsive
  const signs = new THREE.ImageLoader().loadAsync(ASSETS + "wall-logos.webp").catch(() => null);
  const isl = await island(q, renderer); await breathe(); const twn = town(q); await breathe(); const off = office(env, q, await signs); await breathe(); const dat = dataWorld(q); await breathe();
  const R = rng(99), st = []; for (let i = 0; i < 900; i++) { const a = R() * 6.28, y = R() * 0.9 + 0.02, s = Math.sqrt(1 - y * y); st.push([Math.cos(a) * s * 60000, y * 60000, Math.sin(a) * s * 60000, 60, tint(C.ice, 0.25 + R() * 0.6)]); }
  const stars = glows(st, { min: 1.1, max: 3 }); scene.add(stars, isl, twn, off, dat);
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
    solids = [...document.querySelectorAll("main > section, main > nav, footer")].filter((s) => !s.querySelector(".fly")).map((s) => { const c = s.querySelector(".container") || s, ch = c.offsetHeight; return { el: c, top: topOf(c), h: ch, deep: s.tagName === "SECTION" && s !== h && ch < innerHeight * 2.4 && !s.querySelector(".toc, .trust-intro") }; }).filter((s) => s.h);
  };
  const onScroll = () => {
    const y = scrollY, vh = innerHeight; let d = 0;
    if (home) { const p = (y - flyTop) / flyLen; want = p < 1 ? along(clamp(p)) : lerp(0.712, 1, clamp((y - flyTop - flyLen) / Math.max(1, total - flyTop - flyLen))); }
    else want = lerp(a, b, clamp(y / total));
    if (calm) want = home ? 0 : a;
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
    VIEW.cap = null; cards.forEach((c, i) => { const w = WIN[i], o = ramp(w[0], w[0] + 0.012, t) * (1 - ramp(w[1], w[1] + 0.012, t)), s = c.dataset.side === "left" ? -1 : 1; c.style.opacity = o; c.style.visibility = o > 0.01 ? "visible" : "hidden"; c.style.transform = o < 1 ? `translateX(${Math.round(s * 60 * (1 - o))}px)` : ""; if (o > 0.01) { const r = c.getBoundingClientRect(), W = innerWidth / 2, H = innerHeight / 2; VIEW.cap = [(r.left + r.width / 2) / W - 1, 1 - (r.top + r.height / 2) / H, (r.width / 2 + 14) / W, (r.height / 2 + 14) / H, o]; } });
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
    isl.visible = t < 0.262 || t >= CUT; twn.visible = t > 0.085 && t < 0.285; off.visible = t > 0.125 && t < 0.484; dat.visible = t > 0.4 && t < CUT; stars.visible = isl.visible; stars.position.copy(P);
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
    if (!half || skip) draw();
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
  await renderer.compileAsync(scene, camera).catch(() => {});
  for (const t of [0.03, 0.13, 0.19, 0.25, 0.42, 0.46, 0.55, 0.7, 0.74, 0.85]) { forced = t; draw(); await breathe(); } forced = null;
  resize(); T = want; dim = dimWant; draw(); el.classList.add("ready"); from = performance.now(); wake();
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
if (el) { const go = () => start(el).catch((e) => console.warn("flight", e)); if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true }); }
