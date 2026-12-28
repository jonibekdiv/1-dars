/* Mashinalar va odamlar modellari */
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .35, envMapIntensity: 1.1 });
const glassM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .6, envMapIntensity: 1.5 });
const lampR = new THREE.MeshBasicMaterial({ color: 0xb01616 }), lampW = new THREE.MeshBasicMaterial({ color: 0xf4f1e2 });
/* uzunlik L, en W, kuzov/kabina chiziqlari (z,y) */
const CARS = {
  nexia: { name: 'Nexia', L: 4.5, W: 1.68, wr: .31, wb: 1.32, top: 41, acc: 7.5, tank: 50, body: [[-2.2, .3], [-2.24, .62], [-2.16, .92], [-1.25, .97], [.95, .93], [2.02, .78], [2.22, .6], [2.22, .3]], cab: [-1.62, 1.02, -1.02, .3, 1.4, .95] },
  cobalt: { name: 'Cobalt', L: 4.48, W: 1.74, wr: .33, wb: 1.36, top: 45, acc: 8.5, tank: 47, body: [[-2.2, .3], [-2.25, .7], [-2.15, 1.03], [-1.35, 1.07], [.95, 1], [1.95, .86], [2.2, .64], [2.2, .3]], cab: [-1.7, 1.12, -1.05, .28, 1.5, 1.04] },
  matiz: { name: 'Matiz', L: 3.5, W: 1.5, wr: .28, wb: 1.14, top: 34, acc: 6, tank: 35, body: [[-1.7, .3], [-1.74, .7], [-1.68, .94], [.75, .92], [1.5, .8], [1.72, .56], [1.72, .3]], cab: [-1.64, .98, -1.4, .25, 1.48, .92] },
  damas: { name: 'Damas', L: 3.5, W: 1.42, wr: .28, wb: 1.1, top: 30, acc: 5.5, tank: 36, body: [[-1.7, .32], [-1.72, 1], [1.45, 1], [1.7, .82], [1.72, .32]], cab: [-1.71, 1.52, -1.66, 1.02, 1.82, .98] },
  jiguli: { name: 'Jiguli', L: 4.1, W: 1.62, wr: .31, wb: 1.2, top: 36, acc: 6, tank: 39, body: [[-2, .32], [-2.04, .66], [-1.98, .93], [2, .9], [2.05, .66], [2.02, .32]], cab: [-1.35, .98, -1.02, .5, 1.43, .92] }
};
CARS.ypx = { ...CARS.cobalt, name: 'YPX', top: 43, acc: 10 };
const _geoCache = {};
function plateTex() { const a = () => 'ABDEFGHKLMN'[Math.floor(Math.random() * 11)]; return canvasTex(256, 56, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#111'; g.font = '700 38px Arial'; g.textBaseline = 'middle'; g.fillText(`70 ${a()} ${100 + Math.floor(Math.random() * 899)} ${a()}${a()}`, 14, 30); g.fillStyle = '#1f9d55'; g.fillRect(228, 10, 18, 36); }, false); }
function carGeo(type, color) {
  const key = type + color; if (_geoCache[key]) return _geoCache[key];
  const S = CARS[type], keep = BASE; BASE = new THREE.Matrix4(); const b = new Batch(), g = new Batch(), r = new Batch(), w = new Batch(), W = S.W, T = 0x15181b;
  const sh = new THREE.Shape(); S.body.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
  const e = new THREE.ExtrudeGeometry(sh, { depth: W - .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 3 }); e.translate(0, 0, -(W - .16) / 2); e.rotateY(-Math.PI / 2); b.add(e, 0, 0, 0, color);
  /* kabina: pastki keng, tepasi tor */
  const [bz0, bz1, tz0, tz1, ty, by] = S.cab, wb = W / 2 - .07, wt = W / 2 - (type === 'damas' ? .13 : .25);
  const q = (B0, a, c, d, f, colr) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...d, ...a, ...d, ...f], 3)); G.computeVertexNormals(); B0.add(G, 0, 0, 0, colr); };
  const p = (s, z, y, wd) => [s * wd, y, z], G0 = 0x0d1418;
  q(g, p(-1, bz1, by, wb), p(1, bz1, by, wb), p(1, tz1, ty, wt), p(-1, tz1, ty, wt), G0); q(g, p(1, bz0, by, wb), p(-1, bz0, by, wb), p(-1, tz0, ty, wt), p(1, tz0, ty, wt), G0);
  q(g, p(1, bz1, by, wb), p(1, bz0, by, wb), p(1, tz0, ty, wt), p(1, tz1, ty, wt), G0); q(g, p(-1, bz0, by, wb), p(-1, bz1, by, wb), p(-1, tz1, ty, wt), p(-1, tz0, ty, wt), G0);
  b.box(0, ty - .02, (tz0 + tz1) / 2, wt * 2 + .05, .07, tz1 - tz0 + .1, color);
  const bar = (a, c, t = .07) => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), l = A.distanceTo(C), h = new THREE.BoxGeometry(t, l, t); h.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), C.clone().sub(A).normalize())); const m = A.add(C).multiplyScalar(.5); b.add(h, m.x, m.y, m.z, color); };
  for (const s of [-1, 1]) { bar(p(s, bz1, by, wb), p(s, tz1, ty, wt)); bar(p(s, bz0, by, wb), p(s, tz0, ty, wt), .1); const m = (bz0 + bz1) / 2 - .1, n = (tz0 + tz1) / 2; bar(p(s, m, by, wb), p(s, n, ty, wt)); if (type === 'damas') bar(p(s, m + .9, by, wb), p(s, n + .7, ty, wt)); }
  const zf = S.body[S.body.length - 2][0], zr = S.body[1][0], yl = S.body[S.body.length - 2][1];
  for (const s of [-1, 1]) {
    b.box(s * (W / 2 - .27), yl - .1, zf + .03, .46, .24, .1, 0x23272b); w.box(s * (W / 2 - .27), yl - .07, zf + .06, .38, .17, .08, 0xffffff); r.box(s * (W / 2 - .24), S.body[1][1] - .04, zr - .05, .36, .2, .07, 0xffffff);
    b.box(s * (W / 2 + .09), by + .02, bz1 - .3, .2, .14, .1, color).box(s * (W / 2 + .005), by - .22, -.15, .02, .03, .16, 0x888888).box(s * (W / 2 + .005), by - .22, -.95, .02, .03, .16, 0x888888).box(s * (W / 2), .3, 0, .06, .1, S.wb * 1.5, T);
    for (const z of [S.wb, -S.wb]) { const c = new THREE.CylinderGeometry(S.wr + .07, S.wr + .07, .12, 20); c.rotateZ(Math.PI / 2); b.add(c, s * (W / 2 - .045), S.wr + .02, z, 0x08090a); }
  }
  b.box(0, .27, zf + .05, W - .1, .2, .14, type === 'jiguli' ? 0xb8bcc0 : T).box(0, .27, zr - .06, W - .1, .2, .14, type === 'jiguli' ? 0xb8bcc0 : T).box(0, yl - .06, zf + .05, W * .42, .13, .06, 0x1b1e22).cyl(.45, .24, zr - .1, .035, .035, .02, 0x666666, 6);
  if (type === 'ypx') { b.box(0, by - .5, 0, W + .015, .16, 3.4, 0x1d4fb8).box(0, ty + .05, -.35, 1.1, .1, .28, 0x222222); }
  BASE = keep; return _geoCache[key] = { b: b.geo(), g: g.geo(), r: r.geo(), w: w.geo() };
}
let wheelG;
function carMesh(type, color) {
  const S = CARS[type], G = carGeo(type, color), o = new THREE.Group(), body = new THREE.Group(); o.add(body); o.body = body;
  for (const [g, m] of [[G.b, paint], [G.g, glassM], [G.r, lampR], [G.w, lampW]]) { const q = new THREE.Mesh(g, m); q.castShadow = g === G.b || g === G.g; body.add(q); }
  if (!wheelG) { const k = BASE; BASE = new THREE.Matrix4(); const b = new Batch(), c = new THREE.CylinderGeometry(1, 1, .19, 22), d = new THREE.CylinderGeometry(.62, .62, .2, 14); c.rotateZ(Math.PI / 2); d.rotateZ(Math.PI / 2); b.add(c, 0, 0, 0, 0x17181a).add(d, 0, 0, 0, 0xb4b8bc); for (let i = 0; i < 5; i++) { const h = new THREE.BoxGeometry(.205, .2, .26); h.translate(0, .36, 0); h.rotateX(i / 5 * TAU); b.add(h, 0, 0, 0, 0x2a2c30); } wheelG = b.geo(); BASE = k; }
  o.wheels = []; for (const z of [S.wb, -S.wb]) for (const s of [-1, 1]) { const w = new THREE.Mesh(wheelG, MAT.plain); w.scale.set(1, S.wr, S.wr); w.position.set(s * (S.W / 2 - .06), S.wr, z); w.rotation.order = 'YXZ'; o.add(w); o.wheels.push(w); }
  const pt = new THREE.MeshStandardMaterial({ map: plateTex() }), zr = S.body[1][0], zf = S.body[S.body.length - 2][0];
  for (const [z, r] of [[zr - .14, Math.PI], [zf + .13, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.52, .115), pt); m.position.set(0, .4, z); m.rotation.y = r; body.add(m); }
  if (type === 'ypx') { o.siren = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.42, .12, .24), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff2020 : 0x2050ff })); m.position.set(s * .32, S.cab[4] + .2, -.35); body.add(m); return m; }); }
  scene.add(o); return o;
}

/* Odamlar */
const faceTex = {};
function face(skin, female) { const k = skin + '|' + female; return faceTex[k] ||= canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#' + skin.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); const X0 = 64; /* yuz markazi u=.25 → +z */
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X0 + s * 13, 62, 6, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = '#2a170c'; g.beginPath(); g.arc(X0 + s * 13, 62, 3.1, 0, TAU); g.fill(); g.strokeStyle = '#1c120b'; g.lineWidth = female ? 2 : 3.4; g.beginPath(); g.moveTo(X0 + s * 6, 54); g.lineTo(X0 + s * 20, 53); g.stroke(); }
  g.strokeStyle = 'rgba(90,45,25,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, 62); g.lineTo(X0 - 3, 74); g.lineTo(X0 + 3, 75); g.stroke(); g.fillStyle = female ? '#b3423f' : '#a05a48'; g.beginPath(); g.ellipse(X0, 85, 8, 2.6, 0, 0, TAU); g.fill();
  if (!female) { g.fillStyle = 'rgba(40,30,25,.16)'; g.fillRect(X0 - 24, 78, 48, 26); } g.fillStyle = '#17110d'; g.fillRect(100, 26, 156, 58); g.fillRect(0, 26, 28, 58); g.fillRect(0, 0, w, 40); }, false); }
const doppiT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#101214'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f2ee'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 64 + 32, 34); g.beginPath(); g.moveTo(-14, 12); g.bezierCurveTo(-18, -14, 14, -22, 12, 0); g.bezierCurveTo(10, 12, -4, 8, 0, 0); g.stroke(); g.restore(); } g.fillStyle = '#f2f2ee'; for (let i = 0; i < 32; i++) g.fillRect(i * 8 + 2, 56, 4, 4); }, false);
const doppiM = new THREE.MeshStandardMaterial({ map: doppiT, roughness: .8 }), hatTop = new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: .85 });
const charMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
function human(o = {}) {
  const f = !!o.female, skin = o.skin || pick([0xd9a077, 0xc98d64, 0xe0ad86]), shirt = o.shirt ?? pick([0x156f6b, 0x2d4f86, 0xb7b9b4, 0x7c2f33, 0xe6e1d4, 0x3b4a3a, 0xc2873a]), pants = o.pants ?? pick([0x1a1f2b, 0x2d2b2a, 0x26364f, 0x4b4237]), keep = BASE; BASE = new THREE.Matrix4();
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root); g.root = root; const M = (b, par, x, y, z) => { const m = new THREE.Mesh(b.geo(), charMat); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const t = new Batch(), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12), sc = (G, a, b, c) => (G.scale(a, b, c), G);
  t.add(sc(cap(.19, .26), 1.12, 1, .72), 0, .36, 0, shirt).add(sc(cap(.165, .12), 1.08, 1, .8), 0, .1, 0, shirt).add(new THREE.CylinderGeometry(.062, .075, .14, 10), 0, .68, 0, skin).add(new THREE.CylinderGeometry(.09, .105, .06, 12), 0, .635, 0, shirt);
  if (f) t.add(new THREE.CylinderGeometry(.19, .34, .85, 16), 0, -.36, 0, shirt); const T = M(t, root, 0, .95, 0);
  const hd = new THREE.Mesh(sc(new THREE.SphereGeometry(.125, 24, 18), .92, 1.14, 1), new THREE.MeshStandardMaterial({ map: face(skin, f), roughness: .7 })); hd.position.y = .83; hd.castShadow = true; T.add(hd);
  if (f) { const h = new Batch(); h.add(sc(new THREE.SphereGeometry(.142, 18, 12, 0, TAU, 0, 1.75), .98, 1.1, 1.04), 0, .86, -.022, o.scarf ?? pick([0xb52c50, 0xe0a030, 0x2f7f8f, 0x6d3d86])); M(h, T, 0, 0, 0); }
  else if (o.doppi ?? rnd() < .55) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.112, .128, .085, 4, 1, true, Math.PI / 4), doppiM), c = new THREE.Mesh(new THREE.ConeGeometry(.113, .035, 4, 1, false, Math.PI / 4), hatTop); h.geometry = new THREE.CylinderGeometry(.108, .128, .085, 20, 1, true); h.position.y = .945; c.geometry = new THREE.ConeGeometry(.11, .04, 4); c.position.y = .057; h.add(c); T.add(h); }
  g.arms = []; g.legs = [];
  for (const s of [-1, 1]) {
    const ua = new Batch(), la = new Batch(), ul = new Batch(), ll = new Batch();
    ua.add(cap(.056, .22), 0, -.13, 0, shirt); la.add(cap(.045, .19), 0, -.12, 0, o.short ? skin : shirt).add(sc(new THREE.SphereGeometry(.05, 10, 8), .7, 1.25, .95), 0, -.29, 0, skin);
    const A = M(ua, T, s * .225, .53, 0), F = M(la, A, 0, -.27, 0); A.rotation.z = s * .1; g.arms.push([A, F]);
    ul.add(cap(.083, .3), 0, -.2, 0, pants); ll.add(cap(.062, .3), 0, -.2, 0, pants).add(sc(new THREE.SphereGeometry(.085, 12, 8), .62, .55, 1.45), 0, -.425, .045, o.shoe ?? pick([0xe8e8e4, 0x1a1a1c, 0x3d2a1c]));
    const L = M(ul, root, s * .092, .9, 0), K = M(ll, L, 0, -.42, 0); g.legs.push([L, K]);
  }
  BASE = keep; scene.add(g); return g;
}
/* yurish: ph — faza, k — kuch (0 tik, 1 yurish, 2 yugurish) */
function animate(h, ph, k) {
  const a = k > 1 ? .62 + (k - 1) * .33 : k * .55;
  for (let i = 0; i < 2; i++) { const s = Math.sin(ph + i * Math.PI), c = Math.cos(ph + i * Math.PI); h.legs[i][0].rotation.x = -s * a; h.legs[i][1].rotation.x = Math.max(0, c) * a * 1.7 + .03; h.arms[i][0].rotation.x = s * a * .9; h.arms[i][1].rotation.x = -.12 - (k > 1 ? 1.15 * (k - 1) : 0) - a * .2; }
  h.root.position.y = Math.abs(Math.cos(ph)) * .05 * k - .02 * k; h.root.rotation.x = k > 1 ? .13 * (k - 1) : 0;
}
function sit(h) { for (let i = 0; i < 2; i++) { h.legs[i][0].rotation.x = -1.45; h.legs[i][1].rotation.x = 1.3; h.arms[i][0].rotation.x = -.9; h.arms[i][1].rotation.x = -.5; } h.root.position.y = 0; }

/* Amir Temur haykali: bronza, to'n va toj bilan */
function temurStatue() {
  const br = new THREE.MeshStandardMaterial({ color: 0x6b5a3c, roughness: .42, metalness: .65 }), g = human({ shirt: 0x6b5a3c, pants: 0x6b5a3c, doppi: false, skin: 0xd9a077 }), t = g.root.children[0], keep = BASE; BASE = new THREE.Matrix4();
  const b = new Batch(), robe = new THREE.LatheGeometry([[.2, .62], [.29, .5], [.27, .2], [.25, .02], [.33, -.3], [.44, -.82]].map(p => new THREE.Vector2(...p)).reverse(), 28), P = robe.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + (y < 0 ? .07 * Math.sin(a * 11) : 0); P.setXYZ(i, P.getX(i) * k, y, P.getZ(i) * k * .82); } robe.computeVertexNormals();
  b.add(robe).add(new THREE.CylinderGeometry(.27, .27, .08, 24), 0, .02, 0).add(new THREE.CylinderGeometry(.14, .135, .1, 18), 0, .95, 0).add(new THREE.ConeGeometry(.12, .22, 18), 0, 1.09, 0).add(new THREE.SphereGeometry(.022, 8, 6), 0, 1.21, 0).add(new THREE.ConeGeometry(.075, .16, 10), 0, .7, .075, 0, Math.PI);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(new THREE.ConeGeometry(.03, .1, 4), Math.sin(a) * .13, 1.03, Math.cos(a) * .13); }
  { const q = new THREE.BoxGeometry(.035, .95, .05); q.rotateZ(.25); b.add(q, .36, -.35, .05).box(.27, .02, .05, .16, .03, .05); }
  BASE = keep; t.add(new THREE.Mesh(b.geo(), br)); g.arms[0][0].rotation.set(-.35, 0, -.35); g.arms[0][1].rotation.x = -.9; g.arms[1][0].rotation.z = .3; g.arms[1][1].rotation.x = -.35;
  g.traverse(o => { if (o.isMesh) { o.material = br; o.castShadow = true; } }); g.scale.setScalar(3); g.position.set(-80, 4.75, -276); return g;
}
