/* Yordamchi vositalar: tasodif, geometriya yig'uvchi (Batch), teksturalar, materiallar */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const MOBILE = matchMedia('(pointer: coarse)').matches;

/* Joylashtirish matritsasi: binolar mahalliy koordinatada quriladi (old tomoni +z) */
let BASE = new THREE.Matrix4();
const colliders = [];
const grid = new Map();
const CELL = 20;
function hashAdd(c) {
  for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++)
    for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) {
      const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c);
    }
}
function col(x, z, w, d, h) {
  const a = new THREE.Vector3(x - w / 2, 0, z - d / 2).applyMatrix4(BASE), b = new THREE.Vector3(x + w / 2, 0, z + d / 2).applyMatrix4(BASE);
  const c = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), h };
  colliders.push(c); hashAdd(c);
}
const near = (x, z) => grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [];
function place(x, z, r, fn) {
  const old = BASE;
  BASE = old.clone().multiply(new THREE.Matrix4().makeRotationY(r)).setPosition(new THREE.Vector3(x, 0, z).applyMatrix4(old));
  fn(); BASE = old;
}

const _c = new THREE.Color(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix3();
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, x = 0, y = 0, z = 0, color = 0xffffff, ry = 0, us = 1, vs = 1) {
    _m.makeRotationY(ry).setPosition(x, y, z).premultiply(BASE); _n.getNormalMatrix(_m); _c.set(color);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, b = this.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b); this.u.push(U ? U.getX(k) * us : 0, U ? U.getY(k) * vs : 0);
    }
    if (g.index) for (const q of g.index.array) this.i.push(b + q); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
    return this;
  }
  box(x, y, z, w, h, d, color, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, color, ry); }
  /* Devor: teksturasi metrda o'lchanadi (tw x th metr = bitta takror) */
  wall(x, y, z, w, h, d, color, tw, th) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv;
    for (let k = 0; k < 24; k++) { const f = k >> 2, L = f < 2 ? d : w, H = f === 2 || f === 3 ? 0 : h; U.setXY(k, Math.round(L / tw * 4) / 4 * U.getX(k), H / th * U.getY(k)); }
    return this.add(g, x, y + h / 2, z, color);
  }
  cyl(x, y, z, r1, r0, h, color, seg = 14, us = 1, vs = 1) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), x, y + h / 2, z, color, 0, us, vs); }
  quad(x0, z0, x1, z1, y, color, us = 1) {
    const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0)); g.rotateX(-Math.PI / 2);
    return this.add(g, (x0 + x1) / 2, y, (z0 + z1) / 2, color, 0, us * Math.abs(x1 - x0), us * Math.abs(z1 - z0));
  }
  /* Nishabli tom */
  roof(x, y, z, w, d, h, color, over = .6) {
    const W = w / 2 + over, D = d / 2 + over, alongX = W >= D, k = Math.abs(W - D);
    const r1 = alongX ? [-k, h, 0] : [0, h, -k], r2 = alongX ? [k, h, 0] : [0, h, k];
    const a = [-W, 0, -D], b = [W, 0, -D], c = [W, 0, D], e = [-W, 0, D];
    const t = alongX ? [e, c, r2, e, r2, r1, b, a, r1, b, r1, r2, c, b, r2, a, e, r1] : [e, c, r2, c, b, r1, c, r1, r2, b, a, r1, a, e, r2, a, r2, r1];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals();
    return this.add(g, x, y, z, color);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    return g;
  }
}

/* O'tkir uchli sharqona ravoq */
function archPath(P, w, h, x = 0, y = 0) {
  const r = w / 2, s = h - w * .72;
  P.moveTo(x - r, y); P.lineTo(x - r, y + s);
  P.bezierCurveTo(x - r, y + s + w * .36, x - r * .45, y + h - w * .12, x, y + h);
  P.bezierCurveTo(x + r * .45, y + h - w * .12, x + r, y + s + w * .36, x + r, y + s); P.lineTo(x + r, y); P.closePath();
  return P;
}
const archGeo = (w, h, d = .2) => new THREE.ExtrudeGeometry(archPath(new THREE.Shape(), w, h), { depth: d, bevelEnabled: false, curveSegments: 8 });
function portalGeo(W, H, aw, ah, d) {
  const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(-aw / 2, 0);
  const r = aw / 2, q = ah - aw * .72;
  s.lineTo(-r, q); s.bezierCurveTo(-r, q + aw * .36, -r * .45, ah - aw * .12, 0, ah); s.bezierCurveTo(r * .45, ah - aw * .12, r, q + aw * .36, r, q);
  s.lineTo(r, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
}
function domeGeo(R, ribs = 24) {
  const pr = [[1, 0], [1.05, .14], [1.075, .32], [1.04, .5], [.94, .7], [.78, .9], [.57, 1.08], [.34, 1.24], [.15, 1.36], [.04, 1.46], [0, 1.5]];
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pr.map(p => new THREE.Vector2(p[0] * R, p[1] * R))).getPoints(18), ribs ? ribs * 4 : 32);
  if (ribs) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), k = .96 + .07 * Math.abs(Math.sin(a * ribs / 2)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); }
  return g;
}

/* Teksturalar — hammasi kodda chiziladi */
function canvasTex(w, h, draw, rep = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function speckle(g, w, h, n, cols, s0, s1) { for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); const s = rr(s0, s1); g.fillRect(rnd() * w, rnd() * h, s, s); } }
function star(g, x, y, r) { for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } }
const litSet = [...Array(16)].map(() => rnd() < .45);
function windowCells(g, w, h, fn) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) fn(i * w / 4, j * h / 4, w / 4, litSet[j * 4 + i]); }
const TEX = {
  win: canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ['rgba(0,0,0,.05)', 'rgba(120,90,50,.06)'], 1, 5);
    g.fillStyle = 'rgba(90,70,50,.25)'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 128 + 122, w, 5);
    windowCells(g, w, h, (x, y, s) => { g.fillStyle = '#efece4'; g.fillRect(x + 30, y + 26, 68, 74); const q = g.createLinearGradient(0, y + 30, 0, y + 96); q.addColorStop(0, '#5a7488'); q.addColorStop(1, '#1f2c38'); g.fillStyle = q; g.fillRect(x + 35, y + 31, 27, 64); g.fillRect(x + 66, y + 31, 27, 64); g.fillStyle = '#b9ad97'; g.fillRect(x + 26, y + 100, 76, 6); });
  }),
  winLit: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); windowCells(g, w, h, (x, y, s, lit) => { if (lit) { g.fillStyle = '#ffc873'; g.fillRect(x + 17, y + 15, 14, 33); g.fillRect(x + 33, y + 15, 14, 33); } }); }),
  brick: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cdb797'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${rr(30, 38)},${rr(22, 36)}%,${rr(62, 75)}%)`; g.fillRect(i * 32 - (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } }),
  /* Oqsaroy uslubidagi g'isht va koshin naqshi */
  banna: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d2b083'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c4a072', '#dfc197', '#b99568'], 2, 7);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const a = (i + j) % 16, b = (i - j + 64) % 16; let c = 0; if (a < 2 || b < 2) c = '#1f3f93'; else if ((a === 8 && b > 5 && b < 13) || (b === 8 && a > 5 && a < 13)) c = '#2aa6ad'; if (c) { g.fillStyle = c; g.fillRect(i * 8 + .5, j * 8 + .5, 7, 7); } }
  }),
  tile: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1c3f96'; g.fillRect(0, 0, w, h);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { g.fillStyle = '#e9e2cf'; star(g, x, y, 36); g.fillStyle = '#1b8f9d'; star(g, x, y, 29); g.fillStyle = '#e8b93f'; star(g, x, y, 13); g.fillStyle = '#17307a'; star(g, x, y, 7); }
    g.strokeStyle = '#38b9c0'; g.lineWidth = 5; for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 256, 256); g.moveTo(k * 128 + 256, 0); g.lineTo(k * 128, 256); g.stroke(); }
  }),
  lattice: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8f6b34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6cb93'; g.lineWidth = 9;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (const a of [0, Math.PI / 4]) { g.save(); g.translate(i * 128, j * 128); g.rotate(a); g.strokeRect(-46, -46, 92, 92); g.restore(); }
  }),
  leaf: canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 520; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 112; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rnd() * TAU); g.fillStyle = `hsl(${rr(72, 105)},${rr(26, 42)}%,${rr(20, 46)}%)`; g.beginPath(); g.ellipse(0, 0, 10, 4.4, 0, 0, TAU); g.fill(); g.restore(); } }, false),
  grass: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7b8353'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = rr(20, 70), c = pick(['120,118,66', '88,112,56', '142,128,82', '76,100,50']); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } speckle(g, w, h, 9000, ['rgba(50,66,28,.35)', 'rgba(170,166,104,.28)', 'rgba(96,120,58,.4)'], 1, 3); }),
  asphalt: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['rgba(0,0,0,.13)', 'rgba(0,0,0,.07)', 'rgba(255,255,255,.5)'], 1, 3); }),
  pave: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(90,70,50,${rr(.02, .16)})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = 'rgba(60,50,40,.35)'; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64); } })
};
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, ...o });
const MAT = {
  plain: std({}), dome: std({ roughness: .32, metalness: .08 }), gold: std({ roughness: .3, metalness: .55 }),
  win: std({ map: TEX.win, emissiveMap: TEX.winLit, emissive: 0xffffff, emissiveIntensity: 0 }),
  brick: std({ map: TEX.brick }), banna: std({ map: TEX.banna, roughness: .7 }), tile: std({ map: TEX.tile, roughness: .5 }), lattice: std({ map: TEX.lattice, roughness: .6 }),
  road: std({ map: TEX.asphalt, roughness: .95 }), pave: std({ map: TEX.pave }),
  mark: std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }), /* chiroqlar: kechasi yorishadi */
  leaf: new THREE.MeshStandardMaterial({ map: TEX.leaf, alphaTest: .45, side: THREE.DoubleSide, roughness: .95 })
};
MAT.leaf.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
const B = {}; for (const k in MAT) if (k !== 'leaf') B[k] = new Batch();

/* Yozuvli lavha */
function signMesh(text, w, h, bg, fg, font = '900') {
  const t = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .62; g.font = `${font} ${s}px Unbounded, Arial Black, sans-serif`; const m = g.measureText(text).width; if (m > W * .9) { s *= W * .9 / m; g.font = `${font} ${s}px Unbounded, Arial Black, sans-serif`; } g.fillText(text, W / 2, H * .53); }, false);
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .15, transparent: !bg, roughness: .6 }); signs.push(m);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
const signs = [];
