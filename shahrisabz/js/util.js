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
const COARSE = matchMedia('(pointer: coarse)').matches; let QL = ''; try { QL = localStorage.getItem('shahrisabz-grafika') || ''; } catch { }
const OPT0 = { rul: 'strelka', kompyuter: 'klav', sez: 1, kam: 1, tugma: 'avto', tomon: 'ong', olcham: 1, shaffof: .8, abs: 1, tsc: 1, sh: 1, titra: 1, sifat: '', yorug: 1, tiniq: 'avto', masofa: 'uzoq', qor: 'kop', soya: 1, aks: 1, xira: 1, fps: 0, ovoz: .8, dvig: .8, musiqa: .8, kuzat: 'orta', vaqt: 'oddiy', shimol: 0 }, OPT = { ...OPT0 };
try { const q = JSON.parse(localStorage.getItem('shahrisabz-sozlama') || '{}'); for (const k in OPT0) if (typeof q[k] === typeof OPT0[k]) OPT[k] = q[k]; } catch { }
/* videokarta nomiga qarab boshlang'ich sifat: noutbukdagi o'rnatilgan videokarta "yuqori"ni ko'tara olmaydi */
const GPU = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('webgl2', { powerPreference: 'high-performance' }), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
const KUCH = COARSE || (navigator.hardwareConcurrency || 8) < 4 || /swiftshader|llvmpipe|basic render|(^|[^U])HD Graphics|Mali|Adreno|PowerVR/i.test(GPU) ? 'past' : /RTX|GTX (9[6-9]|1[06])\d|Radeon (RX|Pro) \d|Arc.{0,6} [AB]\d|Apple M\d/i.test(GPU) ? 'yuqori' : 'orta';
const MOBILE = (QL || KUCH) === 'past';
OPT.sifat = QL || KUCH; const ORTA = OPT.sifat === 'orta', ENGIL = OPT.sifat === 'yuqori' && KUCH !== 'yuqori'; /* ENGIL: 'yuqori' tanlangan, lekin videokarta kuchsiz. Chiroyli narsalar qoladi, har kadrdagi ortiqcha ish kesiladi */

/* Joylashtirish matritsasi: binolar mahalliy koordinatada quriladi (old tomoni +z) */
let BASE = new THREE.Matrix4();
const colliders = [];
const grid = new Map();
const CELL = 20;
function hashAdd(c) {
  for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++)
    for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) {
      const k = (i + 2000) * 8192 + j + 2000; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c);
    }
}
/* burilgan to'siq: markaz, yarim o'lchamlar, burchak */
const baseR = () => Math.atan2(BASE.elements[8], BASE.elements[0]), baseS = () => hyp(BASE.elements[0], BASE.elements[2]);
const at0 = (x, z) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(BASE); return [p.x, p.z]; };
let noCol = false;
function col(x, z, w, d, h) {
  if (noCol) return;
  const [px, pz] = at0(x, z), r = baseR(), k = baseS(), c = Math.cos(r), s = Math.sin(r), hw = w / 2 * k, hd = d / 2 * k, ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd;
  const o = { x: px, z: pz, c, s, hw, hd, h: h * k, x0: px - ex, x1: px + ex, z0: pz - ez, z1: pz + ez };
  colliders.push(o); hashAdd(o);
}
const inBox = (c, x, z, m = 0) => { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.c - dz * c.s) < c.hw + m && Math.abs(dx * c.s + dz * c.c) < c.hd + m; };
const NONE = [], near = (x, z) => grid.get((Math.floor(x / CELL) + 2000) * 8192 + Math.floor(z / CELL) + 2000) || NONE;
function place(x, z, r, fn, k = 1) {
  const old = BASE, m = new THREE.Matrix4().makeRotationY(r); if (k !== 1) m.scale(new THREE.Vector3(k, k, k)); m.setPosition(x, 0, z);
  BASE = old.clone().multiply(m); fn(); BASE = old;
}

/* Qirralari yumaloqlangan quti: normallar qirra bo'ylab silliq o'tadi */
const RB = (() => { const F = [], K = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], idx = []; const g0 = new THREE.BoxGeometry(2, 2, 2), P = g0.attributes.position; const V = []; for (let k = 0; k < 24; k++) V.push([P.getX(k), P.getY(k), P.getZ(k)]);
  const vat = (c, ax) => { for (let k = 0; k < 24; k++) if (K[k >> 2][0] === ax && V[k][0] === c[0] && V[k][1] === c[1] && V[k][2] === c[2]) return k; }, pos = k => V[k].map((v, a) => a === K[k >> 2][0] ? v : v * .8), tri = (a, b, c) => { const A = pos(a), B1 = pos(b), C = pos(c), u = B1.map((q, i) => q - A[i]), w = C.map((q, i) => q - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; n[0] * A[0] + n[1] * A[1] + n[2] * A[2] + n[0] * C[0] + n[1] * C[1] + n[2] * C[2] > 0 ? idx.push(a, b, c) : idx.push(a, c, b); };
  for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const sb of [-1, 1]) for (const sc of [-1, 1]) { const p = [0, 0, 0], q = [0, 0, 0]; p[ax] = -1; q[ax] = 1; p[b] = q[b] = sb; p[c] = q[c] = sc; tri(vat(p, b), vat(q, b), vat(q, c)); tri(vat(p, b), vat(q, c), vat(p, c)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(vat([x, y, z], 0), vat([x, y, z], 1), vat([x, y, z], 2)); return { K, idx: [...g0.index.array, ...idx] }; })();
let ROUND = true, CURV = false; const YUMA = MOBILE ? .5 : ORTA ? .3 : .16; /* shundan ingichka qirralar yumaloqlanmaydi: farqi ko'rinmaydi, uchburchak esa 4 barobar kam */
/* Burchaklari chinakam yumaloq hajm (bino devori, karniz): uf(tomon uzunligi, ulush) -> tekstura u */
function rGeo(w, h, d, uf = (L, f) => f, vf = v => v) {
  const r = Math.min(1.1, Math.min(w, d) * .11), S = 5, b = Math.min(.1, h * .3), R = [], X = w / 2 - r, Z = d / 2 - r, sd = [[-X, d / 2, X, d / 2, 0, w, X, Z], [w / 2, Z, w / 2, -Z, 1, d, X, -Z], [X, -d / 2, -X, -d / 2, 2, w, -X, -Z], [-w / 2, -Z, -w / 2, Z, 3, d, -X, Z]];
  for (const [x0, z0, x1, z1, k, L, cx, cz] of sd) { const a = k * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), u0 = uf(L, r / L), u1 = uf(L, 1 - r / L); R.push([x0, z0, nx, nz, u0, 1], [x1, z1, nx, nz, u1, 1]); for (let i = 1; i <= S; i++) { const q = a + i / S * Math.PI / 2; R.push([cx + r * Math.sin(q), cz + r * Math.cos(q), Math.sin(q), Math.cos(q), u1, i < S]); } }
  const n = R.length, P = [], N = [], U = [], I = [], row = (y, ins, ny, v) => { const q = Math.sqrt(1 - ny * ny); for (const [x, z, nx, nz, u] of R) { P.push(x - nx * ins, y, z - nz * ins); N.push(nx * q, ny, nz * q); U.push(u, vf(v)); } };
  row(-h / 2, 0, 0, 0); row(h / 2 - b, 0, .1, 1 - b / h); row(h / 2, b, .75, 1); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { if (!R[i][5]) continue; const j = (i + 1) % n, a = k * n; I.push(a + i, a + j, a + n + j, a + i, a + n + j, a + n + i); }
  for (const s of h < 1.8 ? [1, -1] : [1]) { const c = P.length / 3; P.push(0, s * h / 2, 0); N.push(0, s, 0); U.push(0, 0); for (const [x, z, nx, nz] of R) { const q = s > 0 ? b : 0; P.push(x - nx * q, s * h / 2, z - nz * q); N.push(0, s, 0); U.push(0, 0); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; s > 0 ? I.push(c, c + 1 + i, c + 1 + j) : I.push(c, c + 1 + j, c + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const curvy = (w, h, d) => CURV && ROUND && Math.min(w, d) > 3.4 && h > .1;
function boxGeo(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), m = Math.min(w, h, d); if (!ROUND || m < YUMA) return g; const r = Math.min(.17, m * .24), P = g.attributes.position, U = g.attributes.uv, D = [w, h, d]; for (let k = 0; k < 24; k++) { const ax = RB.K[k >> 2][0], [ua, va] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1]; for (const [a, q] of [[ua, 0], [va, 1]]) { P.array[k * 3 + a] -= Math.sign(P.array[k * 3 + a]) * r; const u = U.array[k * 2 + q]; U.array[k * 2 + q] = u + (u > .5 ? -1 : 1) * r / D[a]; } } g.setIndex(RB.idx); return g; }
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
  box(x, y, z, w, h, d, color, ry = 0) { return this.add(curvy(w, h, d) ? rGeo(w, h, d) : boxGeo(w, h, d), x, y + h / 2, z, color, ry); }
  /* Devor: teksturasi metrda o'lchanadi (tw x th metr = bitta takror) */
  wall(x, y, z, w, h, d, color, tw, th) {
    if (curvy(w, h, d)) return this.add(rGeo(w, h, d, (L, f) => Math.round(L / tw * 4) / 4 * f, v => h / th * v), x, y + h / 2, z, color);
    const g = boxGeo(w, h, d), U = g.attributes.uv;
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
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); { const N = g.attributes.normal, M = {}; t.forEach((v, i) => { const q = M[v] ||= [0, 0, 0]; for (let a = 0; a < 3; a++) q[a] += N.array[i * 3 + a]; }); t.forEach((v, i) => { const q = M[v], l = hyp(q[0], q[1], q[2]) || 1; for (let a = 0; a < 3; a++) N.array[i * 3 + a] = N.array[i * 3 + a] * .5 + q[a] / l * .5; }); N.needsUpdate = true; } /* yumshoq tizma */
    return this.add(g, x, y, z, color);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    return g;
  }
}

/* Katta to'plamni hududlarga bo'lish: uzoqdagilari chizilmaydi */
const CH = 240, CG = new Map();
const chKey = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
/* og'ir ish orasida sahifaga nafas berish: brauzer "javob bermayapti" demaydi, foiz yangilanadi */
const nafas = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
function split(b, mat, cast, far = 1) {
  const cells = new Map(), P = b.p, I = b.i; for (let t = 0; t < I.length; t += 3) { const k = chKey((P[I[t] * 3] + P[I[t + 1] * 3] + P[I[t + 2] * 3]) / 3, (P[I[t] * 3 + 2] + P[I[t + 1] * 3 + 2] + P[I[t + 2] * 3 + 2]) / 3); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(I[t], I[t + 1], I[t + 2]); }
  const map = new Int32Array(P.length / 3);
  for (const [k, L] of cells) { map.fill(-1); let n = 0; const id = [], ix = new Uint32Array(L.length); for (let i = 0; i < L.length; i++) { const v = L[i]; if (map[v] < 0) { map[v] = n++; id.push(v); } ix[i] = map[v]; }
    const g = new THREE.BufferGeometry(), f = (src, s) => { const a = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) a[i * s + q] = src[id[i] * s + q]; return new THREE.BufferAttribute(a, s); };
    g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(b.n, 3)); g.setAttribute('color', f(b.c, 3)); g.setAttribute('uv', f(b.u, 2)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix) : ix, 1)); ixcham(g);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = cast; m.matrixAutoUpdate = false; addChunk(k, m, far); }
}
/* telefon xotirasi: normal va rang ixcham saqlanadi, videokartaga yuborilgach asl nusxa bo'shatiladi */
function ixcham(g) {
  g.computeBoundingSphere(); const pack = (k, T, m) => { const s = g.attributes[k].array, n = s.length / 3, a = new T(n * 4).fill(m); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) a[i * 4 + q] = Math.round(clamp(s[i * 3 + q], -1, 1) * m); g.setAttribute(k, new THREE.BufferAttribute(a, 4, true)); };
  pack('normal', Int8Array, 127); pack('color', Uint16Array, 65535); const bosh = function () { this.array = new this.array.constructor(0); }; for (const k in g.attributes) g.attributes[k].onUpload(bosh);
}
function addChunk(k, m, far, lod = 0) { let c = CG.get(k); if (!c) { const [i, j] = k.split(',').map(Number); CG.set(k, c = { g: new THREE.Group(), x: (i + .5) * CH, z: (j + .5) * CH, L: [] }); c.g.matrixAutoUpdate = false; c.g.updateMatrixWorld = function (f) { if (f === true) THREE.Object3D.prototype.updateMatrixWorld.call(this, true); }; /* binolar qimirlamaydi: har kadrda qayta hisoblanmaydi */ scene.add(c.g); } m.matrixAutoUpdate = false; m.visible = false; /* ko'rinishga kelganda oz-ozdan yuklanadi, ochilishda butun shahar emas */ c.g.add(m); c.L.push({ m, far, lod }); }
/* bir xil narsalar: matritsalar ro'yxatidan hududma-hudud; low — uzoqdan ko'rinadigan sodda shakl */
function scatter(parts, L, far, cast = true, low = null) {
  const cells = new Map(); for (const m of L) { const k = chKey(m.elements[12], m.elements[14]); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(m); }
  for (const [k, M] of cells) for (const [set, lod] of low ? [[parts, 1], [low, 2]] : [[parts, 0]]) for (const [g, mat, tint] of set) { const q = new THREE.InstancedMesh(g, mat, M.length); M.forEach((m, i) => { q.setMatrixAt(i, m); if (tint && m.c) q.setColorAt(i, m.c); }); q.castShadow = cast; q.receiveShadow = true; q.computeBoundingSphere(); if (lod) { q.M = M; q.tint = tint; } addChunk(k, q, far, lod); }
}
const VIEW0 = MOBILE ? 360 : ORTA ? 480 : ENGIL ? 470 : 660, FOG0 = VIEW0 * .94; let VIEW = VIEW0;
const LODD = MOBILE ? 26 : ORTA ? 45 : ENGIL ? 48 : 75;
/* har bir daraxt va uy alohida: yaqindagisi batafsil, uzoqdagisi sodda shaklda */
function lodBol(o, x, z) { const q = o.m, y = o.lod === 1; let n = 0; for (const m of q.M) if (hyp(m.elements[12] - x, m.elements[14] - z) < LODD === y) { q.setMatrixAt(n, m); if (q.tint && m.c) q.setColorAt(n, m.c); n++; } q.count = n; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; return n > 0; }
/* yangi hudud shakllari videokartaga oz-ozdan yuboriladi: birdaniga yuborilsa kadr to'xtab qolardi */
const NAV = [], YUK = new WeakSet(), uchlar = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const korin = (o, d, v) => { if (v && !o.up) { if (d < 40) o.up = 1; else { if (!o.nv) { o.nv = 1; o.d = d; NAV.push(o); } v = false; } } o.m.visible = v; };
function shaklYukla(byudjet) { let n = 0; const L = []; if (NAV.length > 1) NAV.sort((a, b) => b.d - a.d); while (NAV.length && n < byudjet) { const o = NAV.pop(); o.nv = 0; o.up = 1; const g = o.m.geometry; n += YUK.has(g) ? 150 : uchlar(g) + 1500; YUK.add(g); o.m.visible = true; if (o.m.frustumCulled) { o.m.frustumCulled = false; L.push(o.m); } } return L; }
function cullChunks(x, z) { for (const c of CG.values()) { const d = hyp(Math.max(0, Math.abs(c.x - x) - CH / 2), Math.max(0, Math.abs(c.z - z) - CH / 2)); if (!(c.g.visible = d < VIEW)) continue; for (const o of c.L) { const v = d < VIEW * o.far; korin(o, d, v); if (!v || !o.lod || !o.up) continue; if (d < LODD) { o.m.visible = lodBol(o, x, z); o.b = 1; } else { if (o.b) { lodBol(o, 1e6, 1e6); o.b = 0; } o.m.visible = o.lod === 2; } } } }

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

