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

