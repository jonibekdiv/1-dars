/* Shahar: haqiqiy ko'chalar, yodgorliklar, binolar, mahallalar, daraxtlar, tog'lar, osmon */
const scene = new THREE.Scene();
/* ko'rinmayotgan odam va mashinalarning yuzlab bo'g'ini har kadrda hisoblanmaydi */
scene.matrixAutoUpdate = false; scene.updateMatrixWorld = function (f) { f = f === true; for (const c of this.children) if (f || c.visible) c.updateMatrixWorld(f); };
const PLACES = []; /* xaritadagi mashhur joylar */
const addPlace = (id, name, x, z, r, info, big = true) => PLACES.push({ id, name, x, z, r, info, big });
for (const k of ['banna', 'tile', 'lattice', 'romb', 'girih', 'kufi', 'naqsh', 'ganch']) { MAT[k].bumpMap = MAT[k].map; MAT[k].bumpScale = 1.2; }
const BR = 0xf0dcc0, BLUE = 0x1f3f93, TEAL = 0x0f8f86, GREEN = 0x0c7a52, SAND = 0xe2cdaa, PAVE = 0xcfc3ae;
const lamps = [], trees = [], gaps = [], SPOTS = [], PARKS = [], STOPS = [], LOT = {}; /* gaps: daraxt ekilmaydigan kirish joylari; SPOTS: odamlar yig'iladigan joylar */
const inGap = (x, z) => gaps.some(g => hyp(x - g[0], z - g[1]) < g[2]);
const inCity = (x, z) => inPoly(MAP.bound, x, z);

/* ---------- Yo'l lentalari ---------- */
function rib(b, e, o0, o1, d0, d1, y, color, road = 0, us = 0) { /* o'ngga o0..o1 siljigan lenta */
  if (d1 - d0 < .05) return; _c.set(color); const ds = [d0]; for (let i = 1; i < e.cum.length - 1; i++) if (e.cum[i] > d0 + .3 && e.cum[i] < d1 - .3) ds.push(e.cum[i]); ds.push(d1);
  const base = b.p.length / 3; let i = 1; ds.forEach((d, q) => { while (i < e.cum.length - 1 && e.cum[i] < d - .01) i++; const [dx, dz] = e.D[i - 1], t = d - e.cum[i - 1], p = e.p[i - 1], N = q && q < ds.length - 1 ? e.n[i] : [-dz, dx], x = p[0] + dx * t, z = p[1] + dz * t; for (const o of [o0, o1]) { b.p.push(x + N[0] * o, y, z + N[1] * o); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); road ? b.u.push(o, e.H) : b.u.push(d * us, o * us); } if (q) { const k = base + q * 2; b.i.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); }
function face(b, e, o, d0, d1, h, color, s) { /* bordyur yuzi */ _c.set(color); const n = Math.max(1, Math.ceil((d1 - d0) / 12)); for (let q = 0; q < n; q++) { const A = at(e, lerp(d0, d1, q / n), o), C = at(e, lerp(d0, d1, (q + 1) / n), o), k = b.p.length / 3, nx = A[3] * s, nz = -A[2] * s; for (const [p, y] of [[A, 0], [A, h], [C, 0], [C, h]]) { b.p.push(p[0], y, p[1]); b.n.push(nx, 0, nz); b.c.push(_c.r, _c.g, _c.b); b.u.push(0, 0); } if (s > 0) b.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else b.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
function runs(e, o, m = .3, st = 5) { /* boshqa yo'lga tushmaydigan bo'laklar */ const R = [], a = e.ta, b = e.len - e.tb; if (b - a < 1.5) return R; const n = Math.max(1, Math.round((b - a) / st)); let s = null; for (let i = 0; i < n; i++) { const d0 = a + (b - a) * i / n, d1 = a + (b - a) * (i + 1) / n, p = at(e, (d0 + d1) / 2, o), ok = !onRoad(p[0], p[1], e, m); if (ok && s == null) s = d0; if (!ok && s != null) { R.push([s, d0]); s = null; } if (i === n - 1 && s != null) R.push([s, d1]); } return R; }
const lineStrip = (b, p, w, y, col, us) => { /* erkin siniq chiziq */ for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hyp(dx, dz); if (l < .3) continue; place((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2, Math.atan2(dx, dz), () => b.quad(-w / 2, -l / 2 - w * .3, w / 2, l / 2 + w * .3, y, col, us)); } };
function polyFlat(b, p, y, col, us = 0) { const C = []; for (let i = 0; i < p.length; i += 2) C.push(new THREE.Vector2(p[i], p[i + 1])); _c.set(col); const k = b.p.length / 3; for (const c of C) { b.p.push(c.x, y, c.y); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); b.u.push(c.x * us, c.y * us); } for (const [i, j, q] of THREE.ShapeUtils.triangulateShape(C, [])) { const a = C[i], d = C[j], e = C[q]; ((d.x - a.x) * (e.y - a.y) - (d.y - a.y) * (e.x - a.x)) < 0 ? b.i.push(k + i, k + j, k + q) : b.i.push(k + i, k + q, k + j); } }
const RY = c => .035 + c * .011;
/* o'zgaruvchan chetli lenta: f0(d), f1(d) siljishlar */
function ribV(b, e, f0, f1, d0, d1, y, color, st = 6) { if (d1 - d0 < .3) return; _c.set(color); const n = Math.max(1, Math.ceil((d1 - d0) / st)), base = b.p.length / 3; for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n), q = at(e, d); for (const o of [f0(d), f1(d)]) { b.p.push(q[0] - q[3] * o, y, q[1] + q[2] * o); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); b.u.push(0, 0); } if (i) { const k = base + i * 2; b.i.push(k - 2, k - 1, k, k, k - 1, k + 1); } } }
/* siniq chiziq bo'ylab bordyur: ustki yuz va yo'lga qaragan yon yuz (yo'l chiziqning chap tomonida) */
function bordyur(P, h, w, col) { const b = B.plain, n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], l = hyp(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; }); _c.set(col); const k = b.p.length / 3; P.forEach((p, i) => { const [x, z] = N[i]; for (const [o, y, nx, ny, nz] of [[0, 0, -x, 0, -z], [0, h, -x, 0, -z], [0, h, 0, 1, 0], [w, h, 0, 1, 0]]) { b.p.push(p[0] + x * o, y, p[1] + z * o); b.n.push(nx, ny, nz); b.c.push(_c.r, _c.g, _c.b); b.u.push(0, 0); } if (i) { const a = k + i * 4 - 4, q = k + i * 4; b.i.push(a, a + 1, q, q, a + 1, q + 1, a + 2, a + 3, q + 2, q + 2, a + 3, q + 3); } }); }
/* yo'lak burchagi boshqa yo'l ustiga tushib qolsa chizilmaydi */
const devorIchi = P => { const i = P.length >> 1, a = P[i - 1], c = P[i + 1], l = hyp(c[0] - a[0], c[1] - a[1]) || 1, x = P[i][0] - (c[1] - a[1]) / l * 5, z = P[i][1] + (c[0] - a[0]) / l * 5; return !!onRoad(x, z, null, .5); };
function yolakBurchak(P, w0, w1, col) { const b = B.pave, k = b.p.length / 3, n = P.length; _c.set(col); let u = 0; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], l = hyp(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l, nz = (c[0] - a[0]) / l; if (i) u += hyp(p[0] - a[0], p[1] - a[1]); for (const o of [w0, w1]) { b.p.push(p[0] + nx * o, .07, p[1] + nz * o); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); b.u.push(u * .4, o * .4); } if (i) { const q = k + i * 2; b.i.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); }
const YOL = { A: 0x6a6a6e, W: 0xf4f3ee, SAR: 0xf0b41e, K: 0xcfcbc0, GISHT: 0xe8a58c, m: .1 };
function roads() {
  const { A, W, K, GISHT, m } = YOL;
  for (const e of E) { const y = RY(e.c), a = e.ta, b = e.len - e.tb, H = e.H, L = b - a; if (e.id % 3 === 0 && !e.c) rib(B.road, e, -H, H, a, b, y, 0x5d5a55, 1); else { const h = e.H; if (e.o && e.c > 1 && juft(e, (a + b) / 2)) e.H = h + .02; /* shader uchun belgi: chap cheti toza */ rib(B.road, e, -h, h, a, b, y, A, 1); e.H = h; }
    if (!e.c) continue;
    /* qo'sh yo'l o'rtasi: asfalt tutash, o'rtada past beton ajratgich */
    const J = []; if (e.o && e.c > 1 && L > 2) { let s = null; const n = Math.max(1, Math.round(L / 6)); for (let i = 0; i <= n; i++) { const d = a + L * i / n, ok = i < n || s != null ? juft(e, Math.min(b, d)) > 2 * H - .2 : 0; if (ok && s == null) s = d; if ((!ok || i === n) && s != null) { if (d - s > 1) J.push([s, d]); s = null; } } }
    e.J = J; const jd = d => { const g = juft(e, d); return g || jd.o; }; jd.o = 11.6;
    for (const [p, q] of J) { ribV(B.road, e, d => -jd(d) / 2 - .02, () => -H + .02, p, q, y, A); const q0 = p + (p > a + 1 ? 0 : 2), q1 = q - (q < b - 1 ? 0 : 2); if (q1 - q0 > 6) { const P = []; for (let d = q1; d > q0 + 3; d -= 6) { const t = at(e, d, -jd(d) / 2 + .38); P.push([t[0], t[1]]); } const t = at(e, q0, -jd(q0) / 2 + .38); P.push([t[0], t[1]]); if (P.length > 1) bordyur(P, .22, .4, 0xdedad0); } }
    const bor = (d, s) => s < 0 && J.some(([p, q]) => d >= p - .5 && d <= q + .5);
    /* chiziqlar: katta ko'chada har tomonga uch qator, chorraha oldida uzluksiz */
    const cz = Math.min(18, L * .3), chiz = (o, s0, s1) => { for (let d = a + 1; d < b - 1;) { const chet = (s1 && d > b - cz - .1) || (s0 && d < a + cz - .1), l = chet ? Math.min(6, b - 1 - d) : Math.min(3.2, b - 1 - d); if (l > .6) rib(B.mark, e, o - .075, o + .075, d, d + l, m, W, 1); d += chet ? l : 8; } };
    if (L > 6) { if (e.o && e.c > 1) { chiz(-H / 3, !!e.sg[0], !!e.sg[1]); chiz(H / 3, !!e.sg[0], !!e.sg[1]); } else if (e.c > 1) { for (const o of [-.14, .14]) rib(B.mark, e, o - .06, o + .06, a + 1, b - 1, m, W, 1); } else chiz(0, true, true); }
    if (e.c > 1 && L > 3) for (const s of [-1, 1]) for (const [p, q] of runs(e, s * (H - .1), .1, 12)) rib(B.mark, e, s * (H - .3) - .065, s * (H - .3) + .065, p + .5, q - .5, m, W, 1);
    for (const s of [-1, 1]) { for (const [p, q] of runs(e, s * (H + .4))) { if (bor((p + q) / 2, s)) continue; rib(B.plain, e, Math.min(s * H, s * (H + .3)), Math.max(s * H, s * (H + .3)), p, q, .17, K); face(B.plain, e, s * H, p, q, .17, K, s); } const w0 = e.c > 1 ? 3.3 : 1.8, w1 = e.c > 1 ? 6 : 3.6; for (const [p, q] of runs(e, s * (H + (w0 + w1) / 2), 1.2)) if (!bor((p + q) / 2, s)) { rib(B.pave, e, Math.min(s * (H + w0), s * (H + w1)), Math.max(s * (H + w0), s * (H + w1)), p, q, .07, GISHT, 0, .4); if (e.c > 1) for (const o of [w0, w1]) rib(B.plain, e, s * (H + o) - .07, s * (H + o) + .07, p, q, .11, 0xbdb8ac); } }
  }
  /* chorrahalar: burchaklari yumaloq, bordyuri uzluksiz */
  INC.forEach((L, n) => { const F = L.fan, C = [], U = V[n]; if (!F.length) return; const y = RY(Math.max(...F.map(f => f.e.c))) + .002;
    if (F.length === 1) { const f = F[0], R = f.e.H + 1.2; B.road.cyl(U[0], 0, U[1], R, R, y - .004, A, 14, 0, 0); return; }
    const uch = (f, s) => { const e = f.e, d = f.end ? e.len - e.tb : e.ta, q = at(e, d, (f.end ? -s : s) * e.H), k = f.end ? -1 : 1; return [q[0], q[1], q[2] * k, q[3] * k]; };
    F.forEach((f, i) => { const g = F[(i + 1) % F.length], p = uch(f, 1), q = uch(g, -1), P = [[p[0], p[1]]], cr = p[2] * q[3] - p[3] * q[2]; C.push(P[0]);
      if (Math.abs(cr) > .2) { const u = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / cr, v = ((q[0] - p[0]) * p[3] - (q[1] - p[1]) * p[2]) / cr; if (u < 0 && v < 0 && u > -30 && v > -30) { const X = p[0] + p[2] * u, Z = p[1] + p[3] * u; for (let k = 1; k < 6; k++) { const t = k / 6, w = 1 - t; P.push([w * w * p[0] + 2 * w * t * X + t * t * q[0], w * w * p[1] + 2 * w * t * Z + t * t * q[1]]); C.push(P[k]); } } }
      P.push([q[0], q[1]]); C.push(P.at(-1)); if (Math.max(f.e.c, g.e.c) > 0 && Math.min(f.e.c, g.e.c) > 0) { const o = P[P.length >> 1], a = P[(P.length >> 1) - 1], mx = (o[0] + a[0]) / 2, mz = (o[1] + a[1]) / 2; let ichki = false; for (const [h, k] of SH.get(sk(Math.floor((mx - WX0) / SC) + 4, Math.floor((mz - WZ0) / SC) + 4)) || []) if (h !== f.e && h !== g.e && segD(h, k, mx, mz)[0] < h.H + .4) ichki = true; if (!ichki && hyp(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) > .5) { P.reverse(); /* yo'l chap tomonda qolsin */ bordyur(P, .17, .3, K); const w = Math.min(f.e.c, g.e.c) > 1 ? [3.3, 6] : 0; if (w && P.length > 3 && !onRoad(...P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]), null, -1) && !devorIchi(P)) yolakBurchak(P, ...w, GISHT); } } });
    _c.set(A); const b = B.road, k = b.p.length / 3; for (const p of [U, ...C]) { b.p.push(p[0], y, p[1]); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); b.u.push(0, 0); } for (let i = 0; i < C.length; i++) b.i.push(k, k + 1 + (i + 1) % C.length, k + 1 + i); });
  /* to'xtash chizig'i, oq-sariq zebra, yo'nalish o'qlari */
  const strelka = (e, d, o, s, t) => { const q = at(e, d, o), T = (pts) => { const b = B.mark, k = b.p.length / 3; _c.set(W); for (const [x, z] of pts) { b.p.push(q[0] + q[2] * s * z - q[3] * s * x, m, q[1] + q[3] * s * z + q[2] * s * x); b.n.push(0, 1, 0); b.c.push(_c.r, _c.g, _c.b); b.u.push(0, 0); } b.i.push(k, k + 2, k + 1); if (pts.length > 3) b.i.push(k, k + 3, k + 2); }; if (t === 0 || t === 2) { T([[-.08, -2], [-.08, .9], [.08, .9], [.08, -2]]); T([[-.32, .8], [0, 2.2], [.32, .8]]); } if (t) { const g = t === -1 ? -1 : 1; if (t !== 2) T([[-.08, -2], [-.08, .5], [.08, .5], [.08, -2]].map(p => p)); const u = [[0, .2], [g * .55, .75], [g * .55, .95], [0, .5]]; T(g > 0 ? [u[0], u[3], u[2], u[1]] : u); T(g > 0 ? [[g * .5, .45], [g * .5, 1.25], [g * 1.05, .95]] : [[g * .5, 1.25], [g * .5, .45], [g * 1.05, .95]]); } };
  for (const a of APP) { if (a.e.c < 1) continue; const s = a.end ? 1 : -1, e = a.e, seg = (o0, o1, u, v, c = W) => rib(B.mark, e, o0, o1, Math.min(a.sd + s * u, a.sd + s * v), Math.max(a.sd + s * u, a.sd + s * v), m, c), y0 = e.o ? -a.H + .3 : a.end ? .2 : -a.H + .3, y1 = e.o ? a.H - .3 : a.end ? a.H - .3 : -.2; seg(y0, y1, -.1, .35); let k = 0; for (let o = -a.H + .35; o < a.H - .4; o += .56) seg(o, o + .5, 1.3, 4.3, k++ % 2 ? YOL.SAR : W);
    if (e.o && e.c > 1 && e.len - e.ta - e.tb > 30) [-1, 0, 1].forEach(l => { for (const d of [9, 27]) strelka(e, a.sd - s * d, l * a.H * 2 / 3, s, l < 0 ? -1 : l ? 2 : 0); }); }
}
/* yo'l yoqasi: daraxt, chiroq, simyog'och, qor uyumi, bekat, svetofor, kamera */
const sig = [], wires = new Map();
function busStops() { for (const e of E) { if (e.c < 2 || e.len < 70) continue; for (const dir of e.o ? [1] : [1, -1]) for (let d = 45; d < e.len - 30; d += 60) { const o = dir * (e.H + 2.1), q = at(e, d, o); if (!inCity(q[0], q[1]) || onRoad(q[0], q[1], e, 1.5) || STOPS.some(s => hyp(s.x - q[0], s.z - q[1]) < (s.dx * q[2] * dir + s.dz * q[3] * dir > .3 ? 430 : 14)) || CAMS.some(c => hyp(c.x - q[0], c.z - q[1]) < 25)) continue; const s = { e, dir, d, x: q[0], z: q[1], dx: q[2] * dir, dz: q[3] * dir }; STOPS.push(s); e.stops.push(s); gaps.push([q[0], q[1], 8]); const r = Math.atan2(q[3] * dir, -q[2] * dir); /* old tomoni yo'lga */
      place(q[0], q[1], r, () => { B.plain.box(0, 0, -.2, 5.6, .14, 2.1, 0xbdb6a6).box(0, 2.5, -.2, 5.8, .12, 2, 0x1450a0).box(0, 2.62, -.2, 5.4, .06, 1.8, 0xe9edf2).box(0, .5, -.75, 4.4, .07, .45, 0x8a5a30); for (const x of [-2.6, 0, 2.6]) B.plain.box(x, .1, -1.1, .08, 2.4, .08, 0x55606a); B.glass.box(0, .35, -1.12, 5.2, 1.9, .04, 0x7f95a5); label('BEKAT', 0, 2.72, .84, 2.6, .34); B.plain.box(0, 2.55, .82, 2.8, .36, .03, 0x1450a0); col(0, -1.1, 5.4, .3, 2.4); }); SPOTS.push([q[0], q[1], 1.6, 4]); } } }
function roadside() {
  const L = [], pile = [], D = new THREE.Object3D(), put = (x, z, r) => { if (inGap(x, z)) return; D.position.set(x, -.03, z); D.rotation.y = r + rr(-.12, .12); D.scale.set(rr(.45, .85), rr(.2, .55), rr(1.7, 3.6)); D.updateMatrix(); pile.push(D.matrix.clone()); };
  for (const e of E) { const a = e.ta + 3, b = e.len - e.tb - 3, H = e.H; for (const s of [-1, 1]) { if (s < 0 && e.J?.length) continue; /* o'rtadagi ajratgich tomoni */
      if (e.c) { const big = rr(.95, 1.3); for (let d = a + rr(0, 6); d < b; d += e.c > 1 ? 11 : 13) { const q = at(e, d + rr(-1, 1), s * (H + (e.c > 1 ? 1.9 : 1.05))); if (!inGap(q[0], q[1]) && !onRoad(q[0], q[1], e, 1.2) && occ[oc(q[0], q[1])] !== 3) { const ar = rnd() < .16 ? 1 : 0; trees.push([q[0], q[1], ar ? rr(.38, .5) : big * rr(.75, 1.15), ar]); } }
        for (let d = a + (s > 0 ? 8 : 26); d < b; d += 36) { const q = at(e, d, s * (H + .75)); if (!inGap(q[0], q[1]) && !onRoad(q[0], q[1], e, .6)) lamps.push([q[0], q[1], q[3] * s, -q[2] * s]); } }
      for (let d = a; d < b; d += e.c ? 5 : 11) { if (rnd() < .36) continue; const q = at(e, d, s * (H + (e.c ? .75 : .35))); if (!onRoad(q[0], q[1], e, .5)) put(q[0], q[1], Math.atan2(q[2], q[3])); } }
    if (!e.c && e.len > 45) { const s = e.id % 2 ? 1 : -1; let pr = null; for (let d = a + 6, n = 0; d < b; d += 40, n++) { const q = at(e, d, s * (H + .8)); if (onRoad(q[0], q[1], e, .4) || occ[oc(q[0], q[1])] === 3) { pr = null; continue; } if (n % 2 === 0) lamps.push([q[0], q[1], q[3] * s, -q[2] * s]); const N = [-q[3], q[2]];
        place(q[0], q[1], Math.atan2(q[2], q[3]), () => { B.plain.cyl(.25, 0, 0, .1, .16, 8.6, 0x9b9a94, MOBILE ? 5 : 7).box(.25, 8, 0, 1.7, .1, .1, 0x5b4634); if (!MOBILE) for (const o of [-.5, .25, 1]) B.plain.cyl(o, 8.1, 0, .04, .05, .16, 0xe8e8e0, 5); col(.25, 0, .3, .3, 8); });
        if (pr && hyp(pr[0] - q[0], pr[1] - q[1]) < 46) { const k = chKey(q[0], q[1]); if (!wires.has(k)) wires.set(k, []); const W = wires.get(k); for (const o of [-.75, 0, .75]) for (let i = 0; i < 5; i++) for (const t of [i / 5, (i + 1) / 5]) W.push(lerp(pr[0] + pr[2][0] * o, q[0] + N[0] * o, t), 8.25 - 2.6 * t * (1 - t), lerp(pr[1] + pr[2][1] * o, q[1] + N[1] * o, t)); } pr = [q[0], q[1], N]; } } }
  const wm = new THREE.LineBasicMaterial({ color: 0x1b1d22 }); for (const [k, W] of wires) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); addChunk(k, new THREE.LineSegments(g, wm), .45); }
  const pg = new THREE.SphereGeometry(1, ...(MOBILE ? [7, 3] : ORTA ? [9, 4] : [12, 6]), 0, TAU, 0, Math.PI / 2), PP = pg.attributes.position; for (let i = 0; i < PP.count; i++) { const k = 1 + .13 * Math.sin(PP.getX(i) * 9 + PP.getZ(i) * 5) + .08 * Math.sin(PP.getZ(i) * 17); PP.setXYZ(i, PP.getX(i) * k, PP.getY(i) * k, PP.getZ(i) * k); } pg.computeVertexNormals();
  scatter([[pg, winter(new THREE.MeshStandardMaterial({ roughness: 1 }), 'pile')]], pile, .3, false);
  /* svetoforlar */
  const LB = [0, 1, 2, 3].map(() => [new Batch(), new Batch(), new Batch()]);
  for (const a of APP) { if (a.e.c < 1) continue; const g = LB[(a.k % 2) * 2 + (a.vert ? 0 : 1)], o = (a.end ? 1 : -1) * (a.H + 1), q = at(a.e, a.sd, o), arm = Math.min(a.H + .6, 5);
    place(q[0], q[1], Math.atan2(-a.dx, -a.dz), () => { B.plain.cyl(0, 0, 0, .06, .08, 3.9, 0x3a3f44, 8).box(0, 2.75, .08, .34, 1.02, .26, 0x17191c).cyl(0, 3.8, 0, .05, .06, 1.9, 0x3a3f44, 8).box(-arm / 2, 5.5, 0, arm + .2, .09, .09, 0x3a3f44).box(-arm, 4.75, .08, .36, 1.06, .26, 0x17191c); for (const [x, y] of [[0, 2.75], [-arm, 4.77]]) for (let k = 0; k < 3; k++) g[k].add(new THREE.CircleGeometry(.125, 14), x, y + .84 - k * .32, .225, [0xff2a1c, 0xffb020, 0x2bff7a][k]); col(0, 0, .3, .3, 6); }); }
  /* piyodalar o'tish joyi belgisi va ko'cha nomi yozilgan ko'k lavhalar */
  { const pt = canvasTex(256, 256, (g, w) => { g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 26); g.lineTo(230, 222); g.lineTo(26, 222); g.fill(); g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineCap = 'round'; g.beginPath(); g.arc(134, 88, 11, 0, TAU); g.fill(); g.lineWidth = 13; g.beginPath(); g.moveTo(130, 108); g.lineTo(122, 150); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(122, 150); g.lineTo(146, 176); g.lineTo(150, 196); g.moveTo(122, 150); g.lineTo(108, 176); g.lineTo(92, 194); g.moveTo(129, 112); g.lineTo(152, 134); g.moveTo(129, 112); g.lineTo(104, 134); g.stroke(); g.lineWidth = 5; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(62 + k * 30, 208); g.lineTo(74 + k * 30, 208); g.stroke(); } }, false), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: .5, side: THREE.DoubleSide, emissiveMap: pt, emissive: 0xffffff, emissiveIntensity: .12 }), pg = new THREE.PlaneGeometry(.8, .8), M = [], O = new THREE.Object3D(), nomi = {}; signs.push(pm);
    for (const a of APP) { if (a.e.c < 1) continue; const o = (a.end ? 1 : -1) * (a.H + .55), s = a.end ? 1 : -1, q = at(a.e, clamp(a.sd - s * 1.2, .1, a.e.len - .1), o); if (onRoad(q[0], q[1], a.e, .2)) continue; const r = Math.atan2(-a.dx, -a.dz); place(q[0], q[1], r, () => B.plain.cyl(0, 0, 0, .035, .035, 2.9, 0xa9adb0, 6)); O.position.set(q[0] - a.dx * .06, 2.5, q[1] - a.dz * .06); O.rotation.set(0, r, 0); O.updateMatrix(); M.push(O.matrix.clone());
      if (a.e.c > 1 && a.e.nm) { const t = a.e.nm.replace("Shahrisabz - Kitob aylanma yo'li", "Aylanma yo'l"), m = nomi[t] ||= signMesh(t, 2.6, .46, '#0b4ea2', '#ffffff', '700').material, x = q[0] - a.dz * 0, z = q[1]; const g = new THREE.Mesh(NOMG, m); g.position.set(x - a.dx * .07, 3.2, z - a.dz * .07); g.rotation.y = r + Math.PI / 2; g.updateMatrix(); addChunk(chKey(x, z), g, .5); place(x, z, r, () => B.plain.cyl(0, 2.8, 0, .035, .035, .7, 0xa9adb0, 6)); } }
    scatter([[pg, pm]], M, .5, false); }
  LB.forEach((g, q) => { sig[q] = g.map(b => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); if (b.p.length) split(b, m, false, .8); return m; }); });
  /* tezlik kameralari */
  const lm = {}; for (const c of CAMS) { const w = c.H + 1.4, t = lm[c.lim] ||= signMesh(String(c.lim), 1.1, 1.1, '#ffffff', '#111').material, ring = new THREE.RingGeometry(.44, .58, 30); place(c.x, c.z, Math.atan2(c.dx, c.dz), () => { for (const s of [-1, 1]) { B.plain.cyl(s * w, 0, 0, .13, .17, 6.4, 0x8c939a, 10); col(s * w, 0, .4, .4, 7); } B.plain.box(0, 6.3, 0, w * 2, .22, .22, 0x8c939a); for (const q of [-2.4, 2.4]) B.plain.box(q, 5.85, 0, .3, .34, .62, 0xe9ebee).box(q, 5.93, -.33, .2, .2, .04, 0x111111).box(q, 5.93, .33, .2, .2, .04, 0x111111);
      for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), t), f = new THREE.Mesh(ring, RINGM); for (const [m, z] of [[o, .14], [f, .15]]) { m.position.set(s * (w - 1.3), 5.4, s * z).applyMatrix4(BASE); m.rotation.y = baseR() + (s < 0 ? Math.PI : 0); m.updateMatrix(); addChunk(chKey(c.x, c.z), m, .6); } } }); }
}
const NOMG = (() => { const g = new THREE.PlaneGeometry(2.6, .46), n = i => [...g.attributes[i].array], P = n('position'), Q = P.map((v, i) => i % 3 ? v : -v), r = new THREE.BufferGeometry(); P.forEach((_, i) => { if (i % 3 === 2) { P[i] = .012; Q[i] = -.012; } }); r.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...Q], 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute([...n('normal'), ...n('normal').map(v => -v)], 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute([...n('uv'), ...n('uv')], 2)); r.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]); return r; })(); /* ikki tomoni ham to'g'ri o'qiladi */
const RINGM = new THREE.MeshBasicMaterial({ color: 0xc81e2c, side: THREE.DoubleSide });
function sigTick() { sig.forEach((g, q) => { const c = sigCol(q >> 1, q % 2 === 0); g.forEach((m, k) => m.color.setScalar(k === c ? 2.6 : .07)); }); }
function putSign(text, w, h, bg, fg, x, y, z, ry = 0, font) { const s = signMesh(text, w, h, bg, fg, font); s.position.set(x, y, z).applyMatrix4(BASE); s.rotation.y = baseR() + ry; s.updateMatrix(); addChunk(chKey(s.position.x, s.position.z), s, .9); return s; }


/* ---------- Umumiy sharqona elementlar ---------- */
function dome(x, y, z, r, c = GREEN, ribs = 24, drum = r * .5, dc = SAND, tex = 'plain') {
  B[tex].cyl(x, y, z, r * .97, r * .97, drum, dc, 32, r * TAU / 4, drum / 4);
  B.gold.cyl(x, y + drum - .25, z, r * 1.03, r * 1.03, .3, c, 32);
  const n = Math.max(8, Math.round(r * 1.6));
  if (drum > 1.2) for (let i = 0; i < n; i++) { const a = i / n * TAU; B.plain.add(archGeo(r * .24, drum * .72, .1), x + Math.sin(a) * r * .95, y + drum * .1, z + Math.cos(a) * r * .95, 0x1d2430, a); }
  B.dome.add(domeGeo(r, ribs), x, y + drum, z, c);
  B.gold.cyl(x, y + drum + r * 1.45, z, .05, .09, r * .32 + .6, 0xe0b04a, 6).add(new THREE.SphereGeometry(.12 + r * .035, 10, 8), x, y + drum + r * 1.55, z, 0xe0b04a);
}
/* Peshtoq: koshinli hoshiya va chuqur ravoq */
function pishtoq(z, W, H, aw, ah, d, tex = 'tile', body = 'brick', door = 0x5b3a1e) {
  const t = (W - aw) / 2 * .55;
  B[body].add(portalGeo(W, H, aw, ah, d), 0, 0, z, 0xffffff, 0, .4, .4);
  B[tex].wall(-W / 2 + t / 2 + .25, .8, z + d + .04, t, H - 1.1, .14, 0xffffff, 1.6, 1.6).wall(W / 2 - t / 2 - .25, .8, z + d + .04, t, H - 1.1, .14, 0xffffff, 1.6, 1.6).wall(0, H - t - .5, z + d + .05, W - .5, t, .15, 0xffffff, 1.6, 1.6);
  B[body].wall(0, 0, z + .3, aw + .5, ah + .3, .5, 0xd8c4a8, 2.5, 2.5);
  B.lattice.add(archGeo(aw * .62, ah * .62, .15), 0, 0, z + .55, 0xffffff, 0, .5, .5); B.plain.add(archGeo(aw * .4, ah * .45, .12), 0, 0, z + .7, door);
}
const niches = (z, x0, x1, n, w, h, y, c, rot = 0) => { for (let i = 0; i < n; i++) B.plain.add(archGeo(w, h, .12), lerp(x0, x1, (i + .5) / n), y, z, c, rot); };
function bench(x, z, r = 0) { place(x, z, r, () => { B.plain.box(0, .42, 0, 1.9, .07, .5, 0x8a5a30).box(0, .6, -.26, 1.9, .45, .06, 0x8a5a30).box(-.75, 0, 0, .08, .45, .45, 0x333333).box(.75, 0, 0, .08, .45, .45, 0x333333); }); }

/* ---------- Mashhur joylar ---------- */
function oqsaroy() { /* 1380–1404-yillar: peshtoqning ikki qanoti, oralig'i 22,5 m, balandligi 38 m */
  addPlace('oqsaroy', 'Oqsaroy', 44, -34, 55, "Amir Temur saroyi. 1380-yilda boshlangan, peshtoqi 38 metrga yaqin saqlangan.");
  gaps.push([44, -88, 46], [44, -50, 40]); SPOTS.push([44, -48, 22, 12], [44, 30, 20, 7]);
  place(44, -10, Math.PI, () => {
    B.pave.quad(-42, -34, 42, 52, .05, 0xd9c7a8, .2);
    for (const s of [-1, 1]) {
      const cx = s * 16.6, w = 10.8, F = 7;
      /* asosiy qanot: yemirilgan g'isht poydevor, naqshli tana */
      B.brick.wall(cx, 0, 0, w + .7, 4.6, 14.6, 0xf3e6cf, 2.5, 2.5); B.banna.wall(cx, 4.6, -.1, w, 28.6, 13.8, 0xffffff, 3.6, 3.6);
      /* old tomondagi tik hoshiyalar */
      const strip = (m, x, sw, y, h, u, v, d = .22) => B[m].wall(x, y, F, sw, h, d, 0xffffff, u, v);
      strip('naqsh', cx - s * 4.7, 1.2, 4.8, 27.6, 1.2, 1.2); strip('kufi', cx - s * 3.75, .5, 4.8, 27.2, .5, 1, .3); strip('girih', cx - s * .55, 5.4, 5.4, 25.6, 5.4, 5.4, .16); strip('kufi', cx + s * 2.6, .5, 4.8, 27.2, .5, 1, .3); strip('naqsh', cx + s * 3.7, 1.4, 4.8, 28, 1.4, 1.4); strip('tile', cx + s * 4.8, .7, 4.8, 28.2, .7, .7, .3);
      for (const y of [4.7, 15.4, 25.8]) B.kufi.wall(cx - s * .55, y, F + .1, 5.6, .95, .2, 0xffffff, 7.6, .95);
      B.brick.add(archGeo(3.8, 7.8, .5), cx - s * .55, 5.6, F - .02, 0xd0b896, 0, .4, .4); B.girih.add(archGeo(3.1, 6.9, .1), cx - s * .55, 5.7, F + .46, 0x9fb4c8, 0, .3, .3);
      /* tepasi: qulagan, pog'onali g'isht */
      B.brick.wall(cx, 33.2, -.3, w - .8, 1.6, 12.6, 0xe6d6bd, 2.5, 2.5).wall(cx + s * 1.2, 34.8, .6, w - 4, 1.5, 9, 0xf3e6cf, 2.5, 2.5).wall(cx + s * 2.4, 36.3, -1.2, 5, 1.2, 6, 0xdcc9ad, 2.5, 2.5).wall(cx - s * 3, 34.7, -3.4, 3, .9, 4, 0xf3e6cf, 2.5, 2.5);
      /* ravoq ichki yuzi va qoldig'i */
      B.naqsh.wall(s * 11.12, 4.6, 3.6, .26, 24, 5.4, 0xffffff, 1.35, 1.35); B.girih.wall(s * 11.12, 6, -2.6, .22, 19, 5.6, 0xffffff, 2.8, 2.8);
      for (let i = 0; i < 9; i++) B.brick.wall(s * (11 - i * i * .036 - i * .1), 22 + i * 1.3, .6 - i * .25, 1 + i * .42, 1.34, 11.6 - i * .7, i % 2 ? 0xe6d6bd : 0xf3e6cf, 2.5, 2.5);
      /* burchak minorasi */
      const X = s * 24.4, Z = 4.4, T = (y, h, r0, r1, m, u, v, c = 0xffffff) => B[m].cyl(X, y, Z, r1, r0, h, c, 44, u, v);
      T(0, 4.7, 5, 4.75, 'brick', 12, 2, 0xe6d6bd); T(4.7, .6, 4.86, 4.84, 'tile', 40, .8); T(5.3, 5.6, 4.72, 4.62, 'girih', 7, 1.35); T(10.9, .4, 4.74, 4.73, 'tile', 40, .5); T(11.3, 2.1, 4.66, 4.62, 'kufi', 2.4, 1); T(13.4, .4, 4.72, 4.7, 'tile', 40, .5); T(13.8, 17.4, 4.56, 4.12, 'romb', 6, 3.8); T(31.2, 4.6, 4.12, 3.98, 'brick', 11, 2, 0xe4d2b8);
      for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(3.95, 3.98, rr(.4, 2.2), 6, 1, false, i / 9 * TAU, TAU / 9); B.brick.add(g, X, 36.2, Z, i % 2 ? 0xd8c4a6 : 0xeaDAc2, 0, 2, .5); }
      for (const [a, y, q] of [[.35, 28.4, 3.1], [-.9, 23, 2], [1.4, 18, 1.7]]) { const g = new THREE.SphereGeometry(q, 22, 14); g.scale(1, 1.35, .16); B.brick.add(g, X + Math.sin(a * s) * 4.2, y, Z + Math.cos(a * s) * 4.2, 0xe0cdb0, a * s, .8, .8); } /* silliq yemirilgan joylar */
      /* ichkaridagi past qanotlar */
      B.brick.wall(s * 14.6, 0, -13, 7.4, 17, 9, 0xefe0c8, 2.5, 2.5).wall(s * 15.4, 17, -13.4, 5, 2.2, 7, 0xdcc9ad, 2.5, 2.5).wall(s * 16.4, 19.2, -14, 2.6, 1.3, 4, 0xefe0c8, 2.5, 2.5); B.girih.wall(s * 14.6, 4, -8.46, 5.6, 11, .16, 0xffffff, 2.8, 2.8); B.naqsh.wall(s * 11.05, 3.4, -13, .16, 11.6, 7, 0xffffff, 1.4, 1.4); B.brick.wall(s * 22, 0, -9, 8, 6.5, 6, 0xe6d6bd, 2.5, 2.5);
      col(cx, 0, w + .7, 14.6, 36); col(X, Z, 9, 9, 38); col(s * 14.6, -13, 7.4, 9, 20); col(s * 22, -9, 8, 6, 7);
      for (let i = 0; i < 4; i++) { B.plain.box(s * (9 + i * 6), 0, 14, .5, .35, .4, 0x24282c); B.glow.box(s * (9 + i * 6), .3, 13.9, .42, .06, .3, 0xffc070); }
    }
    for (let i = 0; i < 16; i++) B.brick.wall(rr(-34, 34), 0, -24 - rr(0, 12), rr(3, 8), rr(.4, 1.4), 1.2, 0xdccbb0, 2.5, 2.5);
  });
  temurMaydoni();
}
/* Amir Temur haykali maydoni: qizil granit zinapoya, yuqoriga torayib boruvchi baland poydevor. Haykal saroyga orqa o'girib, janubga qaraydi */
const TM = { x: 26, z: 201, h: 10.9 };
function temurMaydoni() {
  addPlace('temur', 'Amir Temur haykali', TM.x, TM.z, 30, "Oqsaroy ro'parasidagi baland granit poydevorli bronza haykal. Sohibqiron 1336-yilda Shahrisabz yaqinida tug'ilgan."); SPOTS.push([26, 226, 11, 9], [30, 172, 6, 4]);
  for (const [x, z, q] of [[34, 62, 20], [34, 88, 19], [33, 114, 19], [31, 140, 19], [28, 166, 20], [26, 200, 34], [26, 236, 20], [26, 262, 17]]) gaps.push([x, z, q]);
  place(TM.x, TM.z, 0, () => {
    B.pave.cyl(0, 0, 0, 30, 30, .07, 0xd8d0c4, 64, 60, 1); const n = 12, q = .19, Y = n * q, GR = [0x7a6058, 0x84695f];
    /* janubdagi keng zinapoya: tepada tor, pastda keng; pastki uch pog'ona eng keng */
    for (let i = 0; i < n; i++) { const y = Y - (i + 1) * q, z0 = 5 + i * .95, w = i > 8 ? 25 : 10.6 + i * .95; B.granit.box(0, 0, z0 + (i > 8 ? .7 * (i - 8) : 0) + .1, w, y + q, 1.75, GR[i % 2]); B.granit.box(0, y + q - .05, z0 + (i > 8 ? .7 * (i - 8) : 0) + .97, w + .03, .055, .16, 0x5f4b45); col(0, z0 + (i > 8 ? .7 * (i - 8) : 0) + .1, w, 1.75, y + q); }
    B.granit.box(0, 0, -.6, 13, Y, 11.4, 0x7a6058).box(0, Y, -.6, 13.1, .05, 11.5, 0x84695f); col(0, -.6, 13, 11.4, Y);
    /* yon devorlar: zina bilan birga pastlashadi */
    for (const s of [-1, 1]) { const D = (x0, y0, z0, x1, y1, z1, W, c) => { const g = new THREE.BufferGeometry(), P = [], v = (e, l, t) => [e ? x1 + s * l * W : x0 + s * l * W, t ? (e ? y1 : y0) : 0, e ? z1 : z0], F = (a, b, c1, d) => P.push(...a, ...b, ...c1, ...a, ...c1, ...d); const f = (a, b, c1, d) => s > 0 ? F(a, b, c1, d) : F(d, c1, b, a); f(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); f(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); f(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)); f(v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); B.granit.add(g, 0, 0, 0, c); };
      D(s * 5.3, Y + .75, 5, s * 9.6, .95, 13.8, .8, 0x70564d); B.granit.box(s * 10, 0, 14.3, 1.7, 1.15, 1.2, 0x70564d); for (let k = 0; k < 6; k++) col(s * lerp(5.7, 10, (k + .5) / 6), 5 + (k + .5) * 1.47, 1.6, 1.5, 3); }
    /* yon va orqa tomoni qor bosgan nishab tepalik */
    { const g = new THREE.CylinderGeometry(13.4 * Math.SQRT1_2, 27 * Math.SQRT1_2, Y - .06, 4, 1, true).toNonIndexed(); g.rotateY(Math.PI / 4); const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0) P.setZ(i, P.getY(i) > 0 ? 4.9 : 4.9); g.computeVertexNormals(); B.plain.add(g, 0, (Y - .06) / 2, 0, 0xffffff); for (let k = 0; k < 6; k++) { const w = 26 - k * 2.2; col(0, -(w / 2 - 4.9) / 2, w, w / 2 + 4.9, (k + 1) / 6 * Y * .9); } }
    /* poydevor: to'q qizil silliqlangan granit, old tomonida yo'nilmagan tosh bo'lagi qiyalab ko'tarilgan */
    const y = Y + .05, P4 = (y0, h, w1, w0, c) => { const g = new THREE.CylinderGeometry(w1 * Math.SQRT1_2, w0 * Math.SQRT1_2, h, 4, 1).toNonIndexed(); g.rotateY(Math.PI / 4); g.computeVertexNormals(); B.granit.add(g, 0, y0 + h / 2, 0, c); };
    P4(y, 6.35, 2.95, 3.35, 0x74594f); P4(y + 6.35, .1, 2.6, 2.7, 0x8d8a82); col(0, .2, 3.7, 4, 16); TM.h = y + 6.52;
    { const W = 3.75, nx = 30, ny = 34, H = 4.55, Pz = [], I = [], top = u => { const e = [[0, 1.75], [.1, 2.0], [.28, 2.3], [.45, 3.05], [.62, 3.55], [.78, 4.25], [.93, 4.5], [1, 4.42]]; let i = 0; while (i < 6 && e[i + 1][0] < u) i++; return lerp(e[i][1], e[i + 1][1], (u - e[i][0]) / (e[i + 1][0] - e[i][0])) + .06 * Math.sin(u * 31); }, rn = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
      const nq = (x, yy) => { const bx = Math.floor((x + W / 2) / .94), by = Math.floor(yy / .86), fx = (x + W / 2) / .94 - bx, fy = yy / .86 - by, ch = Math.min(fx, 1 - fx, fy, 1 - fy); return (ch < .04 ? -.03 : 0) + (rn(bx, by) - .5) * .07 * (fx - .5) + (rn(by + 5, bx) - .5) * .08 * (fy - .5) + .018 * Math.sin(x * 5 + rn(bx, by) * 9) * Math.sin(yy * 6 + rn(by, bx) * 7) + .035 * rn(bx + 3, by); };
      const vz = (u, yy, side) => { const k = 1 - yy / 26, hw = W / 2 * k; const x = lerp(-hw, hw, u); return [x, y + yy, (1.95 - yy * .055) + nq(x, yy)]; };
      const G = (rows, cols, f) => { const b0 = Pz.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) Pz.push(...f(i / cols, j / rows)); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = b0 + j * (cols + 1) + i, c = a + cols + 1; I.push(a, a + 1, c + 1, a, c + 1, c); } };
      G(ny, nx, (u, v) => vz(u, v * top(u))); /* old yuzi */
      G(ny, 5, (u, v) => { const t = vz(1, v * top(1)); return [t[0] + .05 * Math.sin(v * 19 + u * 5) * u * (1 - u) * 4, t[1], lerp(t[2], -.7, u)]; }); G(ny, 5, (u, v) => { const t = vz(0, v * top(0)); return [t[0] - .05 * Math.sin(v * 17 + u * 6) * u * (1 - u) * 4, t[1], lerp(-.7, t[2], u)]; });
      G(3, nx, (u, v) => { const t = vz(u, top(u)); return [t[0], t[1] + .05 * Math.sin(u * 40) * v, lerp(t[2], 1.2, v)]; });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pz, 3)); g.setIndex(I); const g2 = g.toNonIndexed(); g2.computeVertexNormals(); g2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g2.attributes.position.count * 2), 2)); B.granit.add(g2, 0, 0, 0, 0xa89c94); }
    for (const [t, yy, w] of [['AMIR', 5.62, 1.45], ['TEMUR', 5.12, 1.95]]) { const m = putSign(t, w, .46, '', '#d9c08a', 0, y + yy, 1.50 + (6.35 - yy) * .0315 + .02, 0, 'serif'); m.rotation.x = -.0315; m.updateMatrix(); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) place(sx * 13.6, sz * 12.6, 0, () => gulzor(5.4, 5.4)); /* burchak gulzorlari */
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; if (Math.abs(Math.sin(a)) < .3) continue; bench(Math.sin(a) * 25.6, Math.cos(a) * 25.6, a + Math.PI); chiroqcha(Math.sin(a + .13) * 26.4, Math.cos(a + .13) * 26.4); }
  });
  /* saroydan haykalgacha xiyobon: gulzorlar, past archalar, chiroqlar */
  for (const [z0, z1] of [[58, 88], [99, 121], [124, 148]]) for (const s of [-1, 1]) { const zm = (z0 + z1) / 2, x = lerp(37, 28.5, (zm - 45) / 120) + s * 9; place(x, zm, .07, () => { gulzor(4.4, z1 - z0); for (let k = -1; k < 2; k++) trees.push([...at0(s * 5.6, k * (z1 - z0) * .36), rr(.34, .44), 1]); chiroqcha(-s * 3.4, -(z1 - z0) * .3); chiroqcha(-s * 3.4, (z1 - z0) * .3); }); }
}
/* qishki gulzor: tosh hoshiya, tuproq, past butalar va qizil-sariq gulkaram */
function gulzor(w, d) { B.stuc.box(0, 0, 0, w + .4, .34, d + .4, 0xb9b0a2); B.plain.box(0, .2, 0, w, .2, d, 0x4a3a2c); const nx = Math.max(2, Math.round(w / .95)), nz = Math.max(2, Math.round(d / .95)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const e = i === 0 || j === 0 || i === nx - 1 || j === nz - 1; if (!e && rnd() < .35) continue; const g = new THREE.IcosahedronGeometry(e ? .46 : .3, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = 1 + .16 * Math.sin(P.getX(k) * 23 + P.getY(k) * 31 + P.getZ(k) * 17); P.setXYZ(k, P.getX(k) * q, P.getY(k) * q * .8, P.getZ(k) * q); } B.plain.add(g, (i + .5) / nx * w - w / 2 + rr(-.1, .1), e ? .55 : .5, (j + .5) / nz * d - d / 2 + rr(-.1, .1), e ? 0x33513a : [0x7d2f45, 0x3d5a40, 0x9a7a3a, 0x5a3f62][Math.floor(rnd() * 4)]); } }
function chiroqcha(x, z) { B.plain.cyl(x, 0, z, .05, .09, 3.1, 0x22262b, 8).cyl(x, 0, z, .15, .19, .35, 0x22262b, 10).cyl(x, 3.52, z, .02, .24, .16, 0x22262b, 10); B.glow.add(new THREE.SphereGeometry(.2, 12, 8), x, 3.3, z, 0xffd9a0); }
function jomeMasjid() {
  addPlace('masjid', "Qunduzak masjidi", -281, 1238, 26, "XIX asrda qurilgan, yaqinda qayta tiklangan masjid. Ko'k Gumbaz ro'parasida.");
  B.pave.quad(-303, 1214, -258, 1262, .05, 0xe4d9c4, .2); SPOTS.push([-262, 1238, 5, 5]);
  place(-281, 1238, Math.PI / 2, () => {
    B.plain.box(0, 0, 0, 78, 1, 48, 0xd8cbb2).box(0, 1, 0, 76, 9.5, 46, BR).box(0, 10.5, 0, 77.2, .7, 47.2, SAND).box(0, 11.2, 22.8, 77, .8, .5, SAND).box(0, 11.2, -22.8, 77, .8, .5, SAND).box(38, 11.2, 0, .5, .8, 46, SAND).box(-38, 11.2, 0, .5, .8, 46, SAND);
    for (const s of [-1, 1]) { niches(s * 23 - (s < 0 ? .12 : 0), s * 12, s * 36, 6, 2.5, 6, 2.4, 0x1b2733); niches(-s * 23 - (s > 0 ? .12 : 0), s * 12, s * 36, 6, 2.5, 6, 2.4, 0x1b2733); for (let i = 0; i < 9; i++) B.plain.add(archGeo(2.4, 6, .12), s * 38 - (s < 0 ? .12 : 0), 2.4, -20 + i * 5, 0x1b2733, Math.PI / 2); }
    B.plain.box(0, 1, 23, 21, 13, 3, BR); place(0, 0, 0, () => pishtoq(23.4, 18, 16.5, 9, 13, 2.2, 'tile', 'plain'));
    for (let i = 0; i < 4; i++) B.plain.box(0, 0, 26.5 + i * .5, 24, 1 - i * .25, .6, 0xd8cbb2);
    dome(0, 11, 2, 11.5, GREEN, 28, 6.5); for (const s of [-1, 1]) { dome(s * 26, 11, 9, 5.6, GREEN, 20, 3.4); dome(s * 26, 11, -12, 4.2, GREEN, 18, 2.6); minaret(s * 43, 25, 40, 2.3); }
    col(0, 0, 78, 48, 11); col(0, 24, 21, 5, 16);
  }, .5);
}
function kokGumbaz() { /* Dorut-Tilovat majmuasi: Ko'k Gumbaz (1435, Ulug'bek), Gumbazi Sayidon, Shamsiddin Kulol */
  addPlace('kokgumbaz', "Ko'k Gumbaz", -158, 1212, 34, "Ulug'bek 1435-yilda otasi Shohruh nomidan qurdirgan jome masjidi.");
  addPlace('sayidon', 'Gumbazi Sayidon', -114, 1223, 13, "Dorut-Tilovat majmuasidagi temuriylar maqbarasi, 1438-yil.", false); SPOTS.push([-138, 1215, 9, 6]);
  place(-140, 1214, .24, () => B.pave.quad(-34, -48, 34, 48, .05, 0xdcc7a4, .2));
  place(-160, 1212, Math.PI / 2, () => {
    B.brick.wall(0, 0, 0, 46, 11, 24, 0xffffff, 2.5, 2.5); B.tile.wall(0, 10, 0, 46.3, 1.4, 24.3, 0xffffff, 1.4, 1.4); B.brick.wall(0, 0, 11, 24, 16, 5, 0xffffff, 2.5, 2.5); pishtoq(13.4, 21, 19, 10.5, 15, 2.4);
    for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { B.tile.add(archGeo(4.6, 8, .15), s * (14.5 + i * 5.3), .8, 12, 0xffffff, 0, .5, .5); B.brick.add(archGeo(3.7, 7, .2), s * (14.5 + i * 5.3), .8, 12.1, 0xc7a67c, 0, .4, .4); } B.brick.cyl(s * 23, 0, 12, 1.3, 1.6, 13, 0xe7cfa8, 14, 4, 5); B.dome.add(domeGeo(1.3, 0), s * 23, 13, 12, 0x1583a0); }
    B.brick.wall(0, 11, -1, 19, 3.5, 19, 0xf0dcc0, 2.5, 2.5); dome(0, 14.5, -1, 9.4, 0x1390ab, 0, 5.5, 0xffffff, 'tile'); col(0, 0, 46, 24, 14); col(0, 13, 24, 7, 18);
  });
  place(-117, 1222, -Math.PI / 2, () => {
    for (const [x, r] of [[-9, 5], [9, 4.4]]) { B.brick.wall(x, 0, 0, 13, 7.5, 13, 0xffffff, 2.5, 2.5); B.tile.wall(x, 6.8, 0, 13.2, .9, 13.2, 0xffffff, .9, .9); B.tile.add(archGeo(5, 6, .14), x, .2, 6.5, 0xffffff, 0, .5, .5); B.plain.add(archGeo(3, 4.4, .14), x, .2, 6.62, 0x4d321c); dome(x, 7.5, 0, r, 0x1390ab, 0, 3, 0xffffff, 'tile'); col(x, 0, 13, 13, 9); }
  });
  for (const [a, b] of [[-140, 1180], [-132, 1250], [-126, 1190], [-148, 1256], [-96, 1200], [-92, 1240]]) trees.push([a, b, rr(1, 1.4)]);
}
function dorusSaodat() { /* Jahongir maqbarasi — konussimon gumbaz, Hazrati Imom masjidi */
  addPlace('saodat', 'Dorus-Saodat majmuasi', 70, 1176, 34, "Temuriylar xilxonasi: Jahongir maqbarasi va Hazrati Imom masjidi."); SPOTS.push([42, 1180, 8, 6]);
  place(60, 1176, .25, () => B.pave.quad(-24, -36, 34, 40, .05, 0xdcc7a4, .2));
  place(73, 1187, -Math.PI / 2, () => {
    /* saqlanib qolgan qanot: baland, yemirilgan g'isht ustun, ichida konussimon ko'p qirrali gumbaz */
    const C = 0xe9d0a6, C2 = 0xd6b98c, C3 = 0xf2dfbd; B.loy.wall(0, 0, 0, 15.5, 13, 15.5, C, 2.5, 2.5); for (const r of [0, 1, 2, 3]) place(0, 0, r * Math.PI / 2, () => { B.loy.add(archGeo(7.4, 10.6, .3), 0, .3, 7.75, C2, 0, .4, .4); B.loy.add(archGeo(5.4, 8.6, .16), 0, .3, 8, C3, 0, .4, .4); if (!r) { B.plain.add(archGeo(2.2, 4, .2), 0, .1, 8.15, 0x4d321c); B.lattice.add(archGeo(1.8, 1.5, .1), 0, 4.6, 8.2, 0xffffff, 0, .6, .6); } });
    B.loy.wall(0, 13, 0, 14, 1.6, 14, C2, 2.5, 2.5); B.loy.cyl(0, 14.6, 0, 6, 6.3, 5.4, C3, 16, 13, 2.2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.plain.add(archGeo(1.3, 2.8, .12), Math.sin(a) * 5.98, 15.6, Math.cos(a) * 5.98, 0x3d3226, a); }
    for (let i = 0; i < 9; i++) B.loy.cyl(0, 20 + i * 1.02, 0, 6.05 - (i + 1) * .64, 6.2 - i * .64, 1.04, i % 2 ? C2 : C, 16, 12, .5); B.loy.cyl(0, 29.1, 0, .06, .5, 1.3, C2, 16, 2, .5);
    /* yemirilgan ustun va burchak minorasi */ const X = -5.2, Z = 10.8; B.loy.wall(X, 0, Z, 10.6, 15, 6.4, C, 2.5, 2.5); [[9.8, 5.2], [8.8, 4.2], [7.2, 3.2], [5.4, 2.2], [3.2, 1.5]].forEach(([w, h], i) => { const y = [15, 20.2, 24.4, 27.6, 29.8][i]; B.loy.wall(X - (10.6 - w) * .42, y, Z - i * .22, w, h, 6 - i * .75, i % 2 ? C2 : C, 2.5, 2.5); }); B.loy.add(archGeo(4.6, 9, .3), X, 2, Z + 3.2, C2, 0, .4, .4); B.loy.add(archGeo(3.4, 7.4, .2), X, 2, Z + 3.45, C3, 0, .4, .4); B.romb.wall(X, 11.6, Z + 3.24, 9.6, 2.6, .12, 0xffffff, 2.6, 2.6);
    for (let i = 0; i < 7; i++) B.loy.wall(X + 5 + i * .42, 13.5 + i * 1.35, Z - .4, 1.1 + i * .5, 1.36, 4.6 - i * .4, i % 2 ? C : C2, 2.5, 2.5); /* qulagan ravoq qoldig'i */ B.loy.cyl(X - 5.6, 0, Z + 2.6, 2.1, 2.5, 17, C, 20, 6, 7); B.tile.cyl(X - 5.6, 9.2, Z + 2.6, 2.33, 2.36, 1, 0xffffff, 20, 14, 1); B.romb.cyl(X - 5.6, 10.4, Z + 2.6, 2.26, 2.33, 4.6, 0xffffff, 20, 4, 1.4); B.loy.cyl(X - 5.9, 17, Z + 2.4, 1.3, 2, 1.7, C2, 9, 5, .8);
    col(0, 0, 15.5, 15.5, 22); col(X, Z, 10.6, 6.4, 30); col(X - 5.6, Z + 2.6, 4.4, 4.4, 18); for (let i = 0; i < 9; i++) B.loy.wall(X + rr(-6, 9), 0, Z + rr(4.4, 7), rr(.8, 2), rr(.25, .8), rr(.6, 1.2), C2, 2.5, 2.5);
  });
  place(66, 1163, -Math.PI / 2, () => { /* Hazrati Imom: ustunli ayvon */
    B.plain.box(0, 0, 0, 30, .7, 20, 0xcdbb9a).box(0, .7, -5, 28, 6.5, 9, 0xf4ead6); B.tile.wall(0, 6.3, -.4, 28, .9, .2, 0xffffff, .9, .9); niches(-.5, -12, 12, 5, 2.6, 4.6, .8, 0x6b431f);
    for (let i = 0; i < 6; i++) for (const z of [4, 8.6]) B.plain.cyl(-12.5 + i * 5, .7, z, .17, .3, 6, 0x70451f, 10).box(-12.5 + i * 5, 6.4, z, .9, .4, .9, 0x5d3717);
    B.plain.box(0, 7, 2, 31, .5, 22, 0x7a4c22); B.plain.roof(0, 7.5, 2, 30, 21, 1.6, 0x9d8a6b); dome(0, 8, -5, 4.2, 0x1390ab, 0, 2.2); col(0, -5, 28, 9, 8);
  }, .7);
  /* Amir Temur dahmasi: g'isht devor, yog'och soyabon, yer osti xonasiga zina va tosh sag'ana */
  addPlace('dahma', 'Amir Temur dahmasi', 121, 1211, 10, "Sohibqiron o'zi uchun qurdirgan yer osti maqbarasi. 1943-yilda topilgan, ichida tosh sag'ana bor.", false); SPOTS.push([112, 1213, 2.5, 3]); gaps.push([115, 1211, 9]);
  place(121, 1211, -Math.PI / 2 + .25, () => { const C = 0xe6cda6; B.pave.quad(-5.5, -5.5, 5.5, 7, .05, 0xdcc7a4, .2); for (const [x, z, w, d] of [[0, -4.2, 9, .6], [-4.2, 0, .6, 9], [4.2, 0, .6, 9], [-3, 4.2, 3, .6], [3, 4.2, 3, .6]]) { B.loy.wall(x, 0, z, w, 1.5, d, C, 2.5, 2.5); B.loy.wall(x, 1.5, z, w + .2, .16, d + .2, 0xcfae80, 2.5, 2.5); col(x, z, w, d, 1.6); }
    for (const x of [-1.7, 1.7]) for (const z of [3.2, 5.2]) B.plain.cyl(x, 0, z, .11, .15, 3, 0x6b431f, 10).box(x, 2.7, z, .5, .3, .5, 0x5d3717); B.plain.box(0, 3, 4.2, 4.6, .2, 3.2, 0x7a4c22); B.plain.roof(0, 3.2, 4.2, 4.6, 3.2, .8, 0x8f6b3f, .3); for (const s of [-1, 1]) B.lattice.box(s * 1.35, 0, 4.7, .9, 2, .08, 0x9a6632, -s * .9);
    B.plain.box(0, .06, -.4, 4.4, .05, 5.4, 0x0b0a09); for (let i = 0; i < 5; i++) B.stuc.box(0, .07, 1.9 - i * .55, 2.2, .3 - i * .055, .5, 0xbfb29c); for (const [x, z, w, d] of [[-2.35, -.4, .3, 5.8], [2.35, -.4, .3, 5.8], [0, -3.25, 5, .3]]) { B.stuc.box(x, 0, z, w, .55, d, 0xcdbfa6); col(x, z, w, d, .6); } B.stuc.box(0, .1, -1.9, 1.3, .62, 2.3, 0xb8b2a6).box(0, .72, -1.9, 1.5, .16, 2.5, 0xa39c8f); col(0, -1.9, 1.5, 2.5, .9); label('AMIR TEMUR DAHMASI', 0, 2.72, 5.85, 3.4, .42); });
  for (const [a, b] of [[44, 1150], [40, 1200], [96, 1160], [100, 1190], [52, 1206]]) trees.push([a, b, rr(1.2, 1.7)]);
}
function chorsu() {
  addPlace('chorsu', 'Chorsu savdo gumbazi', -182, 765, 22, "Eski shahar chorrahasidagi XVIII asr usti yopiq savdo rastasi."); SPOTS.push([-182, 786, 7, 5]); gaps.push([-182, 772, 36]);
  place(-182, 765, .12, () => { /* bezaksiz sarg'ish g'isht: to'rt baland peshtoq, yonlarida ikkitadan yopiq ravoq, past keng gumbaz */
    const C = 0xe6cda6, C2 = 0xd9bd92, C3 = 0xf0dcbb; for (const r of [0, 1, 2, 3]) place(0, 0, r * Math.PI / 2, () => {
      B.loy.add(portalGeo(9.6, 10.4, 5, 7.6, 7.4), 0, 0, 5.4, C3, 0, .4, .4); B.loy.wall(0, 10.4, 12.2, 9.9, .35, 1.5, C2, 2.5, 2.5); for (const s of [-1, 1]) { col(s * 3.65, 9.1, 2.3, 7.4, 10); B.loy.add(archGeo(1.25, 2.6, .1), s * 3.65, 5.9, 12.76, C2, 0, .4, .4); B.loy.add(archGeo(1.25, 3.4, .1), s * 3.65, 1, 12.76, C2, 0, .4, .4); }
      B.loy.wall(8.1, 0, 8.1, 6.6, 7.1, 6.6, C, 2.5, 2.5).wall(8.1, 7.1, 8.1, 6.9, .3, 6.9, C2, 2.5, 2.5); col(8.1, 8.1, 6.6, 6.6, 7.4); for (const i of [0, 1]) { B.loy.add(archGeo(2, 4.7, .16), 6.7 + i * 2.7, .9, 11.36, C3, 0, .4, .4); B.loy.add(archGeo(1.5, 4.1, .1), 6.7 + i * 2.7, 1, 11.48, 0xb99a70, 0, .4, .4); B.loy.add(archGeo(2, 4.7, .16), 11.36, .9, 6.7 + i * 2.7, C3, Math.PI / 2, .4, .4); B.loy.add(archGeo(1.5, 4.1, .1), 11.48, 1, 6.7 + i * 2.7, 0xb99a70, Math.PI / 2, .4, .4); } });
    B.loy.wall(0, 7.3, 0, 15.6, 2.6, 15.6, C, 2.5, 2.5); B.loy.cyl(0, 9.9, 0, 7.5, 7.9, 2.6, C3, 16, 16, 1.2); B.loy.cyl(0, 12.4, 0, 7.75, 7.6, .3, C2, 32, 16, .3); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; B.plain.add(archGeo(.85, 1.6, .1), Math.sin(a) * 7.62, 10.35, Math.cos(a) * 7.62, 0x4a3b2a, a); }
    { const g = new THREE.SphereGeometry(7.4, 40, 14, 0, TAU, 0, Math.PI / 2); g.scale(1, .68, 1); B.loy.add(g, 0, 12.6, 0, C3, 0, 18, 5); } B.loy.cyl(0, 17.4, 0, .8, 1.05, .8, C2, 12, 3, .4); B.loy.add(new THREE.SphereGeometry(.8, 14, 8, 0, TAU, 0, Math.PI / 2), 0, 18.2, 0, C3, 0, 2, 1);
  });
  koba();
  addPlace('hammom', 'Qadimgi hammom', -166, 619, 16, "XV asrdan qolgan sharqona hammom.", false);
  place(-166, 619, .2, () => { B.loy.wall(0, 0, 0, 20, 4.6, 19, 0xf0dcc0, 2.5, 2.5); for (const [x, z, r] of [[0, 0, 4.6], [-6.6, -6, 2.4], [6.6, -6, 2.4], [-6.6, 6, 2.4], [6.6, 6, 2.4]]) dome(x, 4.6, z, r, 0xd2b084, 0, .8, 0xf0dcc0, 'loy'); B.loy.add(portalGeo(6, 6.4, 3, 4.6, 1), 0, 0, 9.4, 0xffffff, 0, .4, .4); label('HAMMOM', 0, 5.7, 10.45, 3, .5); col(0, 0, 20, 20, 6); });
  addPlace('malik', 'Malik Ashtar masjidi', -248, 342, 16, "Mahalla ichidagi eski masjid.", false);
  place(-248, 342, Math.PI / 2, () => { B.loy.wall(0, 0, 0, 24, 6, 19, 0xffffff, 2.5, 2.5); pishtoq(8.6, 11, 9.4, 5.4, 7.2, 1.6); dome(0, 6, -1, 5.6, 0x1390ab, 0, 2.6, 0xffffff, 'tile'); minaret(16.5, 6, 20, 1.3, 0x1390ab); col(0, 0, 24, 20, 8); });
}
/* Koba madrasasi (karvonsaroy): bir qavatli, ichki hovlili, kirish peshtoqi koshinli; hozir milliy taomlar oshxonasi */
const KB = { x: -111, z: 609, r: -Math.PI / 2 - .18 };
function koba() {
  addPlace('koba', 'Koba madrasasi', KB.x, KB.z, 24, "XVI asr karvonsaroy madrasasi. Hozir hovlisida milliy taomlar oshxonasi ishlaydi."); SPOTS.push([KB.x, KB.z, 5, 5]); gaps.push([KB.x - 22, KB.z - 4, 15]);
  place(KB.x, KB.z, KB.r, () => {
    const C = 0xefd9b0, C2 = 0xe0c494, W = 35, T = 6.4, H = 5, h = W / 2; B.pave.quad(-h - 2, -h - 2, h + 2, h + 5, .05, 0xdcc7a4, .2);
    const qanot = (r, kir) => place(0, 0, r, () => { for (const [x, w] of kir ? [[-(h + 2.2) / 2, h - 2.2], [(h + 2.2) / 2, h - 2.2]] : [[0, W]]) { B.loy.wall(x, 0, h - T / 2, w, H, T, C, 2.5, 2.5); col(x, h - T / 2, w, T, H); B.loy.wall(x, H, h - T / 2, w + .2, .3, T + .3, C2, 2.5, 2.5); B.naqsh.wall(x, H - .75, h + .03, w - .6, .55, .1, 0xffffff, .9, .9); }
      const n = 5; for (const s of [-1, 1]) for (let i = 0; i < n - 1; i++) { const x = s * (4.9 + i * 2.9); /* tashqi: koshin ustida panjara deraza */ B.loy.add(archGeo(2, 3.3, .12), x, .45, h, C2, 0, .4, .4); B.lattice.add(archGeo(.95, 1.5, .08), x, 1.5, h + .1, 0x3f8fc0, 0, .7, .7); if (x * s < h - T) { B.loy.add(archGeo(2.2, 3.6, .14), x, .1, h - T - .14, C2, Math.PI, .4, .4); B.plain.add(archGeo(1.05, 2.3, .08), x, .1, h - T - .22, 0x5b3418, Math.PI); B.naqsh.wall(x, 3.8, h - T - .06, 2.2, .5, .1, 0xffffff, .8, .8); } }
      for (let i = 0; i < 5; i++) { if (kir && i === 2) continue; const g = new THREE.SphereGeometry(1.9, 20, 8, 0, TAU, 0, Math.PI / 2); g.scale(1, .55, 1); B.loy.add(g, -11 + i * 5.5, H + .3, h - T / 2, C2, 0, 5, 1.4); } });
    qanot(0, true); for (const r of [1, 2, 3]) qanot(r * Math.PI / 2, false);
    /* peshtoq */ B.loy.add(portalGeo(9, 8.6, 4.4, 6.4, 2.6), 0, 0, h - 1.4, C, 0, .4, .4); for (const s of [-1, 1]) { B.naqsh.wall(s * 3.35, .7, h + 1.23, .8, 7.1, .1, 0xffffff, .8, .8); col(s * 3.35, h - .1, 2.3, 2.6, 8); } B.tile.wall(0, 7.1, h + 1.23, 8.4, .9, .1, 0xffffff, .9, .9); B.loy.wall(0, 8.6, h - .1, 9.3, .35, 2.9, C2, 2.5, 2.5); for (const s of [-1, 1]) B.lattice.box(s * 2.0, 0, h + .3, .12, 3.5, 1.5, 0x9a6632, s * .25); label('KOBA MADRASASI', 0, 5.45, h + 1.4, 3.6, .55);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const g = new THREE.SphereGeometry(3, 24, 10, 0, TAU, 0, Math.PI / 2); g.scale(1, .72, 1); B.loy.cyl(x * (h - 3.4), H + .3, z * (h - 3.4), 3, 3.1, .8, C, 24, 7, .4); B.loy.add(g, x * (h - 3.4), H + 1.1, z * (h - 3.4), C2, 0, 8, 2); }
    /* hovli: so'rilar va dasturxon */ for (const [x, z] of [[-6, -5.5], [6, -5.5], [-6, 4], [6, 4]]) { B.plain.box(x, .38, z, 3, .14, 2.4, 0x7a4c22).box(x, .52, z, 2.8, .07, 2.2, 0xa8283a).box(x, .6, z, 1.2, .24, .8, 0x8a5a30).box(x, .84, z, 1.3, .03, .9, 0xe9e2d0); for (const a of [-1.3, 1.3]) for (const b of [-1, 1]) B.plain.cyl(x + a, 0, z + b, .06, .07, .4, 0x5d3717, 6); B.plain.box(x, .59, z - 1.12, 3, .5, .08, 0x7a4c22); col(x, z, 3, 2.4, .6); } B.stuc.cyl(0, 0, -.6, 1.5, 1.6, .6, 0xcbb894, 8); B.plain.cyl(0, .5, -.6, 1.3, 1.3, .12, 0x9cc3d4, 8); col(0, -.6, 2.6, 2.6, .7);
  });
}
function choyxona() { const T = LOT.choy; addPlace('choyxona', 'Milliy choyxona', T.x, T.z, 30, "Osh, somsa, kabob va ko'k choy."); SPOTS.push([...loc(T, 0, 20), 8, 7]);
  place(T.x, T.z, T.r, () => { B.pave.quad(-32, -24, 32, 26, .05, 0xd9cdb8, .2);
    place(0, -10, 0, () => {
      B.plain.box(0, 0, 0, 60, 9.5, 26, 0xe9dcc4).box(0, 9.5, 0, 61, .6, 27, 0xcbb692).box(0, 0, 0, 60.6, 1, 26.6, 0x5d4a3b).box(0, 0, 13, 20, 15, 3, 0xeee2cc).box(0, 15, 13, 21, .7, 4, 0xcbb692);
      B.lattice.add(portalGeo(15, 14, 8.4, 11.5, .5), 0, 0, 14.4, 0xffffff, 0, .35, .35); B.glow.add(archGeo(8.4, 11.5, .1), 0, 0, 14.5, 0xb98a3a); B.plain.add(archGeo(3.6, 5.6, .2), 0, 0, 14.62, 0x6d4520);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (15 + i * 6); B.lattice.add(archGeo(4.4, 7, .2), x, 1.1, 13, 0xffffff, 0, .4, .4); B.glow.add(archGeo(3.2, 5.6, .12), x, 1.4, 13.15, 0xb98a3a); }
      dome(-20, 10, 0, 5, 0x1390ab, 0, 2.4); dome(20, 10, 0, 5, 0x1390ab, 0, 2.4); col(0, 1, 61, 28, 12);
      for (const [x, z] of [[-22, 24], [-13, 28], [13, 28], [22, 24], [-24, 34], [24, 34]]) { /* tapchanlar */
      B.plain.box(x, .45, z, 4, .15, 3.2, 0x7a4a22).box(x, .6, z - 1.5, 4, .5, .1, 0x7a4a22).box(x - 1.95, .6, z, .1, .5, 3.2, 0x7a4a22).box(x + 1.95, .6, z, .1, .5, 3.2, 0x7a4a22).box(x, .6, z - .9, 3.7, .12, 1.1, 0xa3202e).box(x - 1.3, .6, z + .2, 1, .12, 2, 0x8d1a35).box(x + 1.3, .6, z + .2, 1, .12, 2, 0x8d1a35).box(x, .6, z + .3, 1.3, .3, 1.3, 0xe8e0d0).cyl(x, .9, z + .3, .32, .2, .1, 0xe0a33c, 12).cyl(x + .4, .9, z, .08, .1, .16, 0x2563a8, 8);
      for (const a of [-1.9, 1.9]) for (const b of [-1.5, 1.5]) B.plain.cyl(x + a, 0, z + b, .07, .07, 2.7, 0x5e3717, 6); B.plain.roof(x, 2.7, z, 4.2, 3.4, .7, 0x8f4030, .3); col(x, z, 4, 3.2, .6);
      }
      label('MILLIY CHOYXONA', 0, 13.3, 14.56, 13, 1.5);
    });
  }); }
function avtosalon() { const T = LOT.salon; addPlace('salon', 'Avtosalon', T.x, T.z, 24, "Shahrisabzdan jahongacha: Gentra'dan sportkargacha.", false);
  place(T.x, T.z, T.r, () => { B.road.quad(-26, -3, 26, 17, .06, 0x808084, 0); place(0, -8, Math.PI, () => place(-56, -222, 0, () => {
    B.plain.box(56, 0, 222, 44, .35, 11, 0x2a2d32).box(56, 5.4, 221.5, 46, 1.5, 13, 0x15181d).box(56, .3, 227, 44, 5.2, .4, 0xeceae4).box(34.3, .3, 222, .4, 5.2, 11, 0xeceae4).box(77.7, .3, 222, .4, 5.2, 11, 0xeceae4).box(56, 5.3, 221.4, 45, .12, 12, 0xffffff); for (let i = 0; i < 12; i++) B.plain.box(34.5 + i * 3.91, .3, 216.6, .12, 5.1, .16, 0x2f3338);
    B.glass.box(56, .3, 216.7, 43, 5.1, .06, 0x32414c); for (let i = 0; i < 6; i++) B.glow.box(39 + i * 6.8, 5.2, 219.5, 4.6, .06, .5, 0xfff4e0); B.glow.box(56, 5.42, 214.98, 46, .08, .06, 0xfff4e0); col(56, 222, 44, 11, 7);
    label('AVTOSALON', 56, 6.15, 214.94, 13, 1.2, Math.PI);
  })); }); }
function bozor() { [[LOT.boz1, 'chbozor', 'Chorsu bozori', 'CHORSU BOZORI', "Meva-sabzavot, non, ziravor va mashhur Shahrisabz do'ppilari."], [LOT.boz2, 'yangibozor', 'Yangi Kesh bozori', 'YANGI KESH BOZORI', "Shaharning shimolidagi yangi dehqon bozori."]].forEach(([T, id, nm, lb, inf]) => { addPlace(id, nm, T.x, T.z, 48, inf); for (let i = 0; i < 6; i++) PARKS.push([...loc(T, (i < 3 ? 16 : -26) + i % 3 * 5, 50.5), T.r + Math.PI / 2 * (i % 2)]); SPOTS.push([...loc(T, 0, 40), 12, 12], [...loc(T, -20, -6), 6, 6], [...loc(T, 22, 16), 6, 6]);
  place(T.x, T.z, T.r, () => { B.pave.quad(-47, -48, 47, 54, .05, 0xcfc0a4, .2); place(0, -6, 0, () => { const fr = [0xd8342a, 0xf08a1f, 0xf4c52c, 0x6aa632, 0x7a2850, 0xe8d8a0, 0x9a3b1c];
      for (let r = 0; r < 4; r++) { const z = -40 + r * 22;
      for (let i = 0; i < 7; i++) { const x = -42 + i * 14; B.plain.cyl(x, 0, z - 4, .15, .15, 5, 0x5a6a70, 8).cyl(x, 0, z + 4, .15, .15, 5, 0x5a6a70, 8); }
      B.dome.roof(0, 5, z, 90, 9, 2, [0x2f7fa3, 0x2e8a6a, 0x2f7fa3, 0xb5522e][r]);
      for (let i = 0; i < 12; i++) { const x = -40 + i * 7.2; B.plain.box(x, 0, z, 5.6, .95, 2.4, 0x8a6238).box(x, .95, z, 5.8, .08, 2.6, pick([0xe8e2d4, 0x3c7a58, 0x9c2c34])); for (let k = 0; k < 4; k++) B.plain.add(new THREE.ConeGeometry(.62, .7, 9), x - 2 + k * 1.35, 1.35, z + rr(-.3, .3), pick(fr)); col(x, z, 5.6, 2.4, 1); } }
      place(0, 57, 0, () => { B.brick.add(portalGeo(20, 11, 9, 8.6, 2), 0, 0, 0, 0xffffff, 0, .4, .4); B.tile.wall(0, 9, 2.05, 19, 1.5, .1, 0xffffff, 1.5, 1.5); for (const s of [-1, 1]) { col(s * 7.3, 1, 5.4, 2, 11); dome(s * 8.4, 11, 1, 1.5, 0x1390ab, 0, .8); } });
    label(lb, 0, 9.75, 59.2, 11, 1.2); }); }, .72); }); }
const PK = { x: 304, z: -67 };
/* favvora: havzadagi to'lqinli suv va otilayotgan tomchilar (yo'li shaderda hisoblanadi) */
const FAV = { m: null };
function favvora(x, z) { const R = (r, y) => { const q = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), KOL.suv ||= suvMat()); q.position.set(x, y, z); scene.add(q); }; R(5.62, .425); R(2.2, 2.145); R(1.3, 3.545);
  const J = [[0, 0, 4.85, 4.6, .55, 120]]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; J.push([Math.sin(a) * 4.9, Math.cos(a) * 4.9, .45, 6.6, -2.3, 60, a]); } for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; J.push([Math.sin(a) * 2.42, Math.cos(a) * 2.42, 2.18, .5, .9, 26, a], [Math.sin(a) * 1.44, Math.cos(a) * 1.44, 3.58, .5, .8, 20, a]); }
  const P = [], V = [], K = []; for (const [px, pz, py, vy, vr, n, a] of J) for (let i = 0; i < (MOBILE ? n >> 1 : n); i++) { const b = a ?? rr(0, TAU), r = vr * rr(.86, 1.12); P.push(px, py, pz); V.push(Math.sin(b) * r, vy * rr(.93, 1.05), Math.cos(b) * r); K.push(Math.random(), py > 3 ? (py > 4 ? 3.55 : 2.15) : .43); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('v', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: lit.uT, uS: flakes.u.uS, uC: flakes.u.uC }, transparent: true, depthWrite: false, vertexShader: `attribute vec3 v;attribute vec2 k;uniform float uT,uS;varying float a;void main(){float T=(v.y+sqrt(max(0.,v.y*v.y+19.6*(position.y-k.y))))/9.8,t=mod(uT+k.x*T*7.,T);vec3 p=position+v*t;p.y-=4.9*t*t;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float s=uS*(.035+.05*t/T)/-q.z;gl_PointSize=clamp(s,1.,30.);a=min(1.,s)*(.62-.3*t/T);}`, fragmentShader: `uniform vec3 uC;varying float a;void main(){vec2 p=gl_PointCoord-.5;p.x*=1.7;gl_FragColor=vec4(uC*.95+.04,a*smoothstep(.5,.1,length(p)));}` });
  const o = FAV.m = new THREE.Points(g, m); o.position.set(x, 0, z); o.renderOrder = 4; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 9); scene.add(o); }
function park() { /* aylana xiyobonlari xaritadan (MAP.foot); markazda uch qavatli favvora, atrofida gulzor va soyabonli o'rindiqlar */
  addPlace('park', "Madaniyat va istirohat bog'i", PK.x, PK.z, 60, "Oqsaroy sharqidagi halqa xiyobonli bog'. Markazida favvora va gulzorlar."); SPOTS.push([PK.x, PK.z + 13, 5, 6], [PK.x - 14, PK.z - 30, 6, 4]); gaps.push([PK.x, PK.z, 20]);
  favvora(PK.x, PK.z); place(PK.x, PK.z, 0, () => {
    B.pave.cyl(0, 0, 0, 18, 18, .07, 0xdccbb0, 56, 36, 1); const hv = (r, y, h, q = .38) => { const g = new THREE.LatheGeometry([[r - q, 0], [r - q, h], [r - q * .2, h + .06], [r + .06, h], [r, h * .8], [r + .05, 0]].map(p => new THREE.Vector2(...p)).reverse(), 40); B.stuc.add(g, 0, y, 0, 0xd8cdbb); };
    hv(6, 0, .62); B.dome.cyl(0, .05, 0, 5.7, 5.7, .36, 0x9cc3d4, 40); B.stuc.cyl(0, .3, 0, .42, .7, 1.5, 0xcfc3b0, 16); const kosa = (y, r) => { B.stuc.add(new THREE.LatheGeometry([[.3, 0], [r * .55, .12], [r * .92, .4], [r, .52], [r * .93, .5], [0, .34]].map(p => new THREE.Vector2(...p)), 36), 0, y, 0, 0xd8cdbb); B.dome.cyl(0, y + .37, 0, r * .9, r * .9, .06, 0xb9d6e2, 30); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, h = rr(.15, .6), g = new THREE.ConeGeometry(.04, h, 5); g.rotateX(Math.PI); B.lit.add(g, Math.sin(a) * r * .97, y + .46 - h / 2, Math.cos(a) * r * .97, 0xcfe6f2); } };
    kosa(1.7, 2.5); B.stuc.cyl(0, 2, 0, .26, .42, 1.3, 0xcfc3b0, 14); kosa(3.1, 1.5); B.stuc.cyl(0, 3.4, 0, .16, .28, .9, 0xcfc3b0, 12); B.stuc.add(new THREE.SphereGeometry(.36, 14, 10), 0, 4.55, 0, 0xd8cdbb); col(0, 0, 9.4, 9.4, .9); place(0, 0, Math.PI / 4, () => col(0, 0, 9.4, 9.4, .9)); col(0, 0, 1.4, 1.4, 5);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; place(Math.sin(a) * 13.2, Math.cos(a) * 13.2, a, () => { gulzor(4.6, 1.7); bench(0, -2.2, Math.PI); chiroqcha(3.2, 0); }); }
    for (const a of [.55, 2.4, 4.4]) place(Math.sin(a) * 28, Math.cos(a) * 28, a, () => { B.pave.cyl(0, 0, 0, 4, 4, .1, 0xd8cbb2, 24, 8, 1); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; B.plain.cyl(Math.sin(q) * 3, 0, Math.cos(q) * 3, .09, .11, 2.7, 0x6b431f, 8); } B.plain.cyl(0, 2.7, 0, .15, 3.7, 1.5, 0x3a6f78, 6).cyl(0, 2.6, 0, 3.2, 3.2, .14, 0x6b431f, 6); bench(0, -1.4); bench(0, 1.4, Math.PI); });
    for (let i = 0; i < 60; i++) { const a = rr(0, TAU), q = rr(21, 76), x = Math.sin(a) * q, z = Math.cos(a) * q; if (occ[oc(PK.x + x, PK.z + z)] === 4 || [.55, 2.4, 4.4].some(k => hyp(Math.sin(k) * 28 - x, Math.cos(k) * 28 - z) < 6)) continue; trees.push([...at0(x, z), rr(.8, 1.5), rnd() < .35 ? 1 : 0]); }
  });
}
/* Maqom Plaza: burchakli ikki qanot, sakkiz qirrali markaz, oq ganch va qizg'ish poydevor */
const HOTEL = { x: 473, z: -343, r: Math.PI / 4 };
function maqomPlaza() {
  addPlace('maqom', 'Maqom Plaza', 497, -312, 34, "Ipak yo'li ko'chasi, 2-uy. Uch yulduzli mehmonxona, sarguzasht shu yerdan boshlanadi."); SPOTS.push([492, -324, 5, 5]);
  const W0 = 0xf4f1ea, W1 = 0xe9e4d8, SOC = 0x6d3038, bayWin = (x, y, z, w, h) => { B.stuc.box(x, y - .1, z - .06, w + .34, h + .3, .16, 0xfbfaf6); (rnd() < .4 ? B.lit : B.glass).box(x, y, z, w, h, .14, 0x2a3a4a); for (const k of [-.17, .17]) B.stuc.box(x + k * w, y, z + .06, .07, h, .06, 0xffffff); for (const k of [.36, .7]) B.stuc.box(x, y + h * k, z + .06, w, .07, .06, 0xffffff); };
  const wing = (L, D, n) => { const H = 12.6, F = D / 2, st = L / n; B.stuc.box(0, 0, 0, L, H, D, W0).box(0, 0, 0, L + .5, 1.7, D + .5, SOC).box(0, 1.7, 0, L + .3, .2, D + .3, W1).box(0, H - .5, 0, L + .5, .3, D + .5, W1).box(0, H - .2, 0, L + .9, .3, D + .9, W0).box(0, H + .1, F, L, .16, .4, W1).box(0, H + .95, F, L, .14, .3, W1); for (let i = 0; i < L * 1.6; i++) B.stuc.cyl(-L / 2 + .3 + i / 1.6, H + .26, F, .09, .13, .7, W0, 6);
    for (let i = 0; i < n; i++) { const x = (i + .5) * st - L / 2; for (const s of [-1, 1]) { B.stuc.box(x + s * 1.75, 1.7, F + .3, .85, .6, .85, W1).cyl(x + s * 1.75, 2.3, F + .3, .24, .3, 5.5, W0, 14).cyl(x + s * 1.75, 7.6, F + .3, .5, .26, .7, W1, 14); for (const y of [2.6, 3.2, 7.2]) B.stuc.cyl(x + s * 1.75, y, F + .3, .34, .34, .12, W1, 14); }
      B.ganch.wall(x, 1.9, F + .06, 2.4, .9, .14, 0xffffff, 1.2, .9); bayWin(x, 2.95, F + .08, 1.5, 1.75); B.ganch.wall(x, 5, F + .06, 2.4, .85, .14, 0xffffff, 1.2, .85); bayWin(x, 6, F + .08, 1.5, 1.75);
      /* chiqib turgan yuqori qavat va kengayuvchi karniz */
      for (let k = 0; k < 4; k++) B.stuc.box(x, 8.2 + k * .16, F + .35 + k * .1, 3.9 + k * .22, .17, .8 + k * .2, k % 2 ? W1 : W0); B.stuc.box(x, 8.84, F + .5, 4.3, 3.5, 1.1, W0); B.ganch.wall(x, 8.95, F + 1.08, 2.2, .75, .1, 0xffffff, 1.1, .75); bayWin(x, 9.85, F + 1.1, 1.45, 1.6); B.ganch.add(archGeo(1.9, .7, .1), x, 11.55, F + 1.05, 0xffffff, 0, .8, .8); for (const s of [-1, 1]) B.ganch.wall(x + s * 1.6, 9.2, F + 1.06, .5, 2.6, .1, 0xffffff, .5, 1);
      for (let k = 0; k < 7; k++) B.stuc.box(x, 12.34 + k * .3, F - .3 + k * .05, 4.5 + k * k * .055, .31, 2.6 + k * k * .06, k % 2 ? W1 : W0);
      if (i < n - 1) for (const y of [4.6, 8.2]) if (rnd() < .75) for (const o of [-.45, .45]) B.stuc.box(x + st / 2 + o, y, F + .22, .78, .58, .34, 0xe4e4e0).add(new THREE.CircleGeometry(.2, 12), x + st / 2 + o - .1, y + .29, F + .4, 0x55595c); }
    B.stuc.roof(0, H + .1, 0, L, D, 1.6, 0xb9bdc0, 0); col(0, .4, L + .5, D + 1.4, H); };
  /* yon devordagi baland ravoqli oyna */
  const gable = (x, D, r) => place(x, 0, r, () => { B.stuc.add(archGeo(3.9, 9.4, .25), 0, 2, 0, W1); B.glass.add(archGeo(3.2, 8.7, .1), 0, 2.2, .22, 0x26384c); for (const k of [-.8, 0, .8]) B.stuc.box(k, 2.2, .34, .08, 7.4, .05, 0xffffff); for (let y = 3.6; y < 9; y += 1.4) B.stuc.box(0, y, .34, 3.1, .08, .05, 0xffffff); });
  place(475.5, -311, Math.PI / 2, () => { wing(39, 15, 5); gable(-19.6, 15, -Math.PI / 2); });
  place(504.5, -337, 0, () => { wing(38, 15, 5); gable(19.1, 15, Math.PI / 2); });
  place(HOTEL.x, HOTEL.z, HOTEL.r, () => { const o = new THREE.CylinderGeometry(13.2, 13.2, 15.4, 8, 1, false, Math.PI / 8); B.stuc.add(o, 0, 7.7, 0, W0); const oct = (r, y, h, c) => B.stuc.add(new THREE.CylinderGeometry(r, r, h, 8, 1, false, Math.PI / 8), 0, y + h / 2, 0, c); oct(13.5, 0, 1.4, SOC); for (let k = 0; k < 8; k++) oct(13.4 + k * k * .028 + k * .06, 14 + k * .34, .35, k % 2 ? W1 : W0); oct(12.4, 16.7, 1.1, W0); oct(12.9, 17.8, .35, W1); oct(9.5, 18, .8, 0xc9cbcc);
    const F = 12.2; for (const s of [-1, 1]) { for (const x of [2.75, 5.05]) B.stuc.box(s * x, 4.9, F + .2, .34, 8, .4, W1).cyl(s * x, 4.9, F + .35, .2, .24, 7.6, W0, 12).box(s * x, 12.4, F + .3, .7, .5, .7, W1); B.glass.add(archGeo(1.7, 7.6, .1), s * 3.9, 5, F + .12, 0x22344e); for (let y = 6.3; y < 11.4; y += 1.2) B.stuc.box(s * 3.9, y, F + .24, 1.7, .07, .05, 0xe8eef2); }
    B.stuc.add(archGeo(5.2, 9.2, .16), 0, 4.8, F, W1); B.glass.add(archGeo(4.7, 8.7, .1), 0, 5, F + .14, 0x274064); for (const x of [-1.5, -.5, .5, 1.5]) B.stuc.box(x, 5, F + .27, .07, 7.2, .05, 0xe8eef2); for (let y = 6.3; y < 12; y += 1.2) B.stuc.box(0, y, F + .27, 4.6, .07, .05, 0xe8eef2);
    B.ganch.wall(0, 13.1, F + .04, 7.2, 1.2, .2, 0xffffff, 1.2, 1.2);
    putSign('HOTEL', 6.4, 1.15, null, '#6a2bd0', 0, 15.6, F + 1.75); for (let i = -1; i < 2; i++) { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = k % 2 ? .17 : .4; k ? st.lineTo(Math.sin(a) * r, Math.cos(a) * r) : st.moveTo(0, r); } B.glow.add(new THREE.ExtrudeGeometry(st, { depth: .08, bevelEnabled: false }), i * .95, 14.6 - (i ? 0 : .18), F + .95, 0xe0202c); }
    const m = putSign('MAQOM PLAZA', 14.5, 1.75, null, '#e01f3c', 0, 20, F - 3.2); m.material.side = THREE.DoubleSide; for (let i = -5; i < 6; i++) B.stuc.box(i * 1.3, 17.9, F - 3.4, .07, 2.4, .07, 0x9aa0a4);
    /* kirish ayvoni */
    B.stuc.box(0, 0, F + 3.4, 15, .3, 7, 0xb9aa98).box(0, .3, F + 2.6, 13.6, .18, 5.4, 0xc9bca9).box(0, 4.2, F + 2.7, 15, .55, 6.4, W0).box(0, 4.1, F + 2.7, 14.4, .12, 5.8, W1).box(0, 4.75, F + 2.7, 15.6, .22, 7, W1); for (const x of [-5.6, 5.6]) { B.stuc.box(x, .48, F + 5, 1, .5, 1, W1).cyl(x, .98, F + 5, .28, .34, 2.2, W0, 16).cyl(x, 3.1, F + 5, .85, .28, 1, W1, 16); col(x, F + 5, 1, 1, 4); } B.lit.box(0, .48, F + .1, 9, 3.3, .16, 0x3a4650); for (const x of [-4.5, -2.6, -.9, .9, 2.6, 4.5]) B.stuc.box(x, .48, F + .22, .12, 3.4, .1, 0xf2efe8); B.gold.box(-.25, 1.3, F + .3, .06, .9, .08, 0xe0b04a).box(.25, 1.3, F + .3, .06, .9, .08, 0xe0b04a); for (const x of [-4, 0, 4]) B.glow.cyl(x, 4.05, F + 2.8, .35, .35, .06, 0xffe6b8, 14);
    col(0, 0, 24.4, 24.4, 18); });
  /* hovli: yo'lak, panjara, bayroqlar, archalar */
  B.pave.quad(483.5, -328.5, 529, -262, .055, 0xb9b2a6, .3);
  const fence = (x0, z0, x1, z1) => { const l = hyp(x1 - x0, z1 - z0); place((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => { B.stuc.box(0, 0, 0, l, .5, .35, 0x6d4a42); B.stuc.box(0, .7, 0, l, .06, .06, 0x23262a).box(0, 1.35, 0, l, .06, .06, 0x23262a); for (let i = 0; i <= l / .35; i++) B.stuc.box(-l / 2 + i * .35, .5, 0, .03, .95, .03, 0x23262a); for (let i = 0; i <= l / 3; i++) B.gold.add(new THREE.TorusGeometry(.26, .035, 5, 16), -l / 2 + i * 3, 1.02, 0, 0xb58a35); col(0, 0, l, .4, 1.4); }); };
  fence(530, -330, 530, -304); fence(530, -286, 530, -262); fence(484, -261, 512, -261);
  [[0x1eb4e0, 0xffffff, 0x1f9a4a], [0xc81e2c, 0xffffff, 0x1b4fa0], [0x1b4fa0, 0xf2c032, 0x1b4fa0], [0xffffff, 0xc81e2c, 0xffffff], [0x1f9a4a, 0xffffff, 0xc81e2c]].forEach((c, i) => { const x = 527, z = -326 + i * 3; B.stuc.cyl(x, 0, z, .04, .07, 9, 0xe6e8ea, 8); c.forEach((q, k) => { const g = new THREE.PlaneGeometry(1.9, .4, 8, 1), P = g.attributes.position; for (let v = 0; v < P.count; v++) P.setZ(v, Math.sin((P.getX(v) + 1) * 3 + i) * .12); B.stuc.add(g, x, 8.7 - k * .4, z + .96, q, -Math.PI / 2); const h = g.clone(); h.rotateY(Math.PI); B.stuc.add(h, x, 8.7 - k * .4, z + .96, q, -Math.PI / 2); }); col(x, z, .3, .3, 9); });
  for (const [a, b, s] of [[527, -270, 1.15], [526, -277, .9], [520, -265, 1], [510, -265, .8], [499, -265, .9], [488, -266, 1.1], [524, -282, .7]]) trees.push([a, b, s, 1]); for (const z of [-300, -289]) lamps.push([526, z, -1, 0]); lamps.push([489, -285, 1, 0]);
}
/* Rayhon bog'i va boshqa kichik nuqtalar */
function rayhon() { const T = LOT.rayhon; addPlace('rayhon', "Rayhon bog'i", T.x, T.z, 42, "Shaharning janubi-g'arbidagi dam olish bog'i."); SPOTS.push([T.x, T.z, 14, 9]);
  place(T.x, T.z, T.r, () => { B.pave.quad(-4, -34, 4, 36, .05, 0xdccbb0, .25).quad(-40, -3, 40, 3, .055, 0xdccbb0, .25); B.pave.cyl(0, 0, 0, 13, 13, .08, 0xdccbb0, 32, 26, 1); B.plain.cyl(0, 0, 0, 5.4, 5.6, .7, 0xe6ddcb, 32); B.dome.cyl(0, .5, 0, 4.9, 4.9, .25, 0x2a8fa8, 32); B.plain.cyl(0, .5, 0, .5, .9, 1.4, 0xe6ddcb, 14).cyl(0, 1.9, 0, 1.6, .3, .35, 0xe6ddcb, 18); col(0, 0, 10, 10, .75);
    B.brick.add(portalGeo(14, 8, 6, 6.2, 1.2), 0, 0, 35, 0xffffff, 0, .4, .4); label("RAYHON BOG'I", 0, 7, 36.25, 8, 1); for (const s of [-1, 1]) col(s * 5, 35.6, 4, 1.2, 8);
    for (const [x, z] of [[-22, -18], [22, -18], [-22, 18], [22, 18]]) { for (const [a, b] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) B.plain.cyl(x + a, 0, z + b, .1, .12, 3, 0x6b431f, 8); B.plain.roof(x, 3, z, 5.4, 5.4, 1.8, 0x1c7f70, .5).box(x, .45, z, 4, .15, 3.4, 0x7a4a22).box(x, .6, z, 3.6, .1, 3, 0xa3202e); col(x, z, 4, 3.4, .6); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bench(s * 5.4, -30 + i * 11, -s * Math.PI / 2);
    for (let i = 0; i < 60; i++) { const x = rr(-40, 40), z = rr(-33, 33); if (Math.abs(x) < 7 || Math.abs(z) < 6 || hyp(x, z) < 16 || hyp(Math.abs(x) - 22, Math.abs(z) - 18) < 6) continue; const q = at0(x, z); trees.push([q[0], q[1], rr(.8, 1.5), rnd() < .35 ? 1 : 0]); } });
  /* Amir Temur ordeni yodgorligi, janubiy kirish */
  place(-1646, 2813, 0, () => { B.pave.cyl(0, 0, 0, 7, 7.4, .4, 0xd8d0c4, 32, 14, 1); B.plain.cyl(0, .4, 0, 1.1, 1.8, 16, 0xe9e2d4, 8); B.gold.add(new THREE.TorusGeometry(2.1, .3, 8, 30), 0, 18.2, 0, 0xd9a93c).add(new THREE.OctahedronGeometry(1.4), 0, 18.2, 0, 0xe8c35a); col(0, 0, 3.4, 3.4, 16); }); addPlace('orden', 'Amir Temur ordeni', -1646, 2813, 16, "Janubiy darvozadagi yodgorlik.", false);
}

/* ---------- Shahar binolari ---------- */
const WALLC = [0xe9dcc2, 0xdfcba8, 0xd8b88c, 0xe6d6cc, 0xcfd5cf, 0xe3c79b], ROOFC = [0x8c3329, 0x7a2c28, 0x2e4a72, 0x7a5a3c, 0x9b4a30, 0x5c5f63];
const newB = () => { const o = {}; for (const k in B) o[k] = new Batch(); return o; };
/* namuna: bir marta quriladi, minglab joyda takrorlanadi */
function proto(fn) { const old = { ...B }, ob = BASE, nt = trees.length; Object.assign(B, newB()); BASE = new THREE.Matrix4(); noCol = true; fn(); noCol = false; BASE = ob; trees.length = nt; const R = []; for (const k in B) if (B[k]?.p.length) R.push([B[k].geo(), MAT[k], k === 'plain' || k === 'win']); Object.assign(B, old); return R; }
function house(w, d, detail = true) {
  const c = pick(WALLC), rc = pick(ROOFC), h = rnd() < .25 ? 6.4 : 3.6, br = rnd() < .4, ay = h < 5 && rnd() < .7;
  if (br) B.gisht.wall(0, 0, 0, w, h, d, 0xf2e2c6, 2.6, 2.6); else B.plain.box(0, 0, 0, w, h, d, c); B.plain.roof(0, h + .1, 0, w, d, 2 + w * .06, rc, .75); if (!detail) { for (const x of [-.28, .28]) B[x > 0 ? 'lit' : 'glass'].box(x * w, 1, d / 2, 1.3, 1.4, .2, 0x1d262e); return; }
  /* poydevor, karniz, tarnov, mo'ri */
  B.plain.box(0, 0, 0, w + .16, .5, d + .16, 0x8d8272).box(0, h - .32, 0, w + .22, .3, d + .22, 0xf1ebdd).box(0, h - .04, 0, w + 1.5, .16, d + 1.5, 0x4c3a30); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.08, .08, w + 1.5, 8); g.rotateZ(Math.PI / 2); B.plain.add(g, 0, h + .02, s * (d / 2 + .78), 0xc9cdd0).cyl(s * (w / 2 - .5), 0, d / 2 + .08, .055, .055, h, 0xc9cdd0, 8); }
  B.gisht.wall(w * .22, h + .4, -d * .12, .62, 2.1, .62, 0xc98f68, 1.2, 1.2); B.plain.box(w * .22, h + 2.5, -d * .12, .82, .12, .82, 0x6d6a66); { const g = new THREE.SphereGeometry(.46, 14, 6, 0, TAU, 0, 1); g.rotateX(1.1); B.plain.add(g, -w * .36, h + .85, d / 2 - .2, 0xe4e6e8).cyl(-w * .36, h, d / 2 - .2, .03, .03, .9, 0x777b80, 6); }
  for (let y = 1; y < h - 1; y += 3) for (const s of [-1, 1]) { const n = Math.floor(w / 3); for (let i = 0; i < n; i++) { const x = (i + .5) * w / n - w / 2; if (s > 0 && y < 2 && i === (n >> 1)) { B.plain.box(x, 0, d / 2, 1.34, 2.36, .22, 0xefe6d4).box(x, 0, d / 2 + .06, 1.08, 2.2, .16, 0x5b3a1e); for (const k of [.35, 1.3]) B.plain.box(x, k, d / 2 + .15, .74, .72, .05, 0x6f4a28); B.gold.add(new THREE.SphereGeometry(.05, 8, 6), x + .4, 1.12, d / 2 + .19, 0xd0a040); continue; }
    B.plain.box(x, y - .1, s * d / 2, 1.56, 1.66, .2, 0xf7f3ea); (rnd() < .5 ? B.lit : B.glass).box(x, y, s * (d / 2 + .03), 1.2, 1.4, .17, 0x1d262e); B.plain.box(x, y, s * (d / 2 + .1), .07, 1.4, .06, 0xf7f3ea).box(x, y + .92, s * (d / 2 + .1), 1.2, .06, .06, 0xf7f3ea).box(x, y - .2, s * (d / 2 + .13), 1.74, .12, .32, 0xe4dfd4); const a = new THREE.TorusGeometry(.76, .07, 6, 14, Math.PI); a.scale(1, .32, 1); B.plain.add(a, x, y + 1.56, s * (d / 2 + .08), 0xe9dcc2); } }
  if (ay) { /* ayvon: yog'och ustunlar */ const n = Math.max(3, Math.round(w / 2.7)); B.plain.box(0, 0, d / 2 + 1.15, w, .28, 2.2, 0xb9ab95).box(0, h - .42, d / 2 + 2.1, w + .2, .26, .24, 0x6b431f); B.plain.add((() => { const g = new THREE.BoxGeometry(w + .8, .12, 2.5); g.rotateX(.1); return g; })(), 0, h - .06, d / 2 + 1.25, rc); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * (w - .4); B.plain.cyl(x, .28, d / 2 + 2.1, .2, .17, .36, 0x5a3617, 12).cyl(x, .6, d / 2 + 2.1, .075, .13, h - 1.3, 0x7a4d26, 12).cyl(x, h - .72, d / 2 + 2.1, .24, .08, .32, 0x5a3617, 12); } }
}
const CHIM = []; /* tutun chiqadigan mo'rilar */
function hovli(W, D, detail = true) { /* devorli hovli, darvoza ko'chaga (+z) */
  const c = pick(WALLC), H = 2.3, g = rr(-W * .2, W * .2), a = W / 2 + g - 2, b = W / 2 - g - 2;
  B.plain.box(-W / 2 + a / 2, 0, D / 2, a, H, .3, c).box(W / 2 - b / 2, 0, D / 2, b, H, .3, c).box(-W / 2, 0, 0, .3, H, D, c).box(W / 2, 0, 0, .3, H, D, c).box(0, 0, -D / 2, W, H, .3, c).box(g, 0, D / 2, 3.8, 2.7, .16, 0x2a2d31);
  const G0 = pick([0, 1, 2, 4]), gi = Math.floor(xesh(g * 9 + G0) * 8), gt = xesh(g * 5 + 2) < .45; darvoza(gi, g, .06, D / 2 + .09, 3.7, 2.6, 0);
  if (detail) { if (gt) { B.gisht.wall(-W / 2 + a / 2, 0, D / 2 + .08, a, H, .2, 0xf2e2c6, 2.6, 2.6).wall(W / 2 - b / 2, 0, D / 2 + .08, b, H, .2, 0xf2e2c6, 2.6, 2.6); } for (const s of [-1, 1]) { B.gisht.wall(g + s * 2.15, 0, D / 2 + .06, .55, 2.95, .55, gt ? 0xf2e2c6 : 0xd9a98a, 2.6, 2.6); B.plain.box(g + s * 2.15, 2.95, D / 2 + .06, .72, .12, .72, 0xd8d2c4); const n = Math.max(1, Math.floor((s < 0 ? a : b) / 3)); for (let i = 1; i <= n; i++) { const x = s < 0 ? -W / 2 + (i - .5) * a / n - .1 : W / 2 - (i - .5) * b / n + .1; B.plain.box(x, 0, D / 2 + .12, .36, H + .1, .3, gt ? 0xe9dfcb : c).box(x, H + .1, D / 2 + .1, .5, .1, .5, 0xd8d2c4); } }
    B.plain.box(-W / 2 + a / 2, 0, D / 2 + .14, a, .45, .16, 0x8d8272).box(W / 2 - b / 2, 0, D / 2 + .14, b, .45, .16, 0x8d8272); B.plain.box(g, 2.82, D / 2 + .15, 4.4, .16, .9, 0x7a2c28).box(-W / 2 + a / 2, H, D / 2, a, .12, .5, 0x8a4a38).box(W / 2 - b / 2, H, D / 2, b, .12, .5, 0x8a4a38); const p = new THREE.CylinderGeometry(.045, .045, W, 6); p.rotateZ(Math.PI / 2); B.plain.add(p, 0, 3.1, D / 2 + .35, 0xd9a520); for (const x of [-W / 2 + .4, g > 0 ? g - 2.6 : g + 2.6, W / 2 - .4]) B.plain.cyl(x, 0, D / 2 + .35, .045, .045, 3.1, 0xd9a520, 6); }
  place(rr(-1.5, 1.5), -D * .16, 0, () => house(W * rr(.58, .74), D * rr(.36, .46), detail));
}
function flat(W, D, fl, pub = false) {
  const h = fl * 3.2 + .6, c = pub ? pick([0xf4efe4, 0xe9e4da, 0xf3e6c8, 0xdfe6ea]) : pick([0xf0d49a, 0xe9c27c, 0xf3e0b4, 0xe2cba6, 0xe6ddd0]);
  B.win.wall(0, .6, 0, W, fl * 3.2, D, c, 12.8, 12.8); B.plain.box(0, 0, 0, W + .3, .6, D + .3, 0x7f7466).box(0, h, 0, W + .8, .5, D + .8, 0xf1eadc).roof(0, h + .5, 0, W, D, 2.2, pick(ROOFC)); col(0, 0, W, D, h);
  if (pub) { const n = Math.max(2, Math.round(W / 6.4)); for (let i = 0; i <= n; i++) for (const q of [-1, 1]) { const x = Math.round((-W / 2 + W * i / n) * 100) / 100 * (1 - 1.6 / W); B.plain.cyl(x, .6, q * (D / 2 + .02), .26, .3, h - .6, 0xfaf6ee, 12).box(x, h - .45, q * (D / 2 + .05), .8, .4, .7, 0xe9e2d4); } for (let f = 1; f < fl; f++) B.plain.box(0, .45 + f * 3.2, 0, W + .16, .2, D + .16, 0xfaf6ee); return; }
  for (let i = 0; i < Math.floor(W / 13); i++) { const x = -W / 2 + 7 + i * 13; B.plain.box(x, 0, D / 2 + .5, 2.6, 2.6, 1, 0xcbb692).box(x, 2.6, D / 2 + .9, 3.2, .2, 2, 0x8c3329).box(x, .1, D / 2 + 1.02, 1.3, 2.2, .06, 0x4b3325); if (fl > 2) for (let f = 1; f < fl; f++) { const g = new THREE.CylinderGeometry(1.65, 1.65, 1.1, MOBILE ? 8 : 14, 1, false, -Math.PI / 2, Math.PI), r = new THREE.TorusGeometry(1.67, .05, MOBILE ? 3 : 4, MOBILE ? 8 : 14, Math.PI); g.scale(1, 1, .75); r.rotateX(Math.PI / 2); r.scale(1, 1, .75); B.plain.add(g, x + 5, .95 + f * 3.2, D / 2, pick([0xe9e2d2, 0xbfd0d6, 0xd9c6a4])).add(r, x + 5, 1.75 + f * 3.2, D / 2, 0x5c5f63);
      /* har kim balkonini o'zicha yopgan: oq rom, jigarrang rom yoki ochiq; konditsioner va antenna */ const q = xesh(i * 7 + f * 3 + fl), Y = f * 3.2; if (q < .62) { const rc = q < .4 ? 0xf4f4f1 : 0x6d4a34; (q < .25 ? B.lit : B.glass).box(x + 5, 1.9 + Y, D / 2 + .55, 3.1, 1.25, 1.1, 0x33434f); for (const u of [-1.55, -.52, .52, 1.55]) B.plain.yuz('xXz', x + 5 + u, 1.85 + Y, D / 2 + 1.1, .08, 1.35, .08, rc); B.plain.box(x + 5, 1.82 + Y, D / 2 + .58, 3.24, .1, 1.18, rc).box(x + 5, 3.12 + Y, D / 2 + .58, 3.34, .14, 1.24, rc); } else B.plain.box(x + 5, 1.5 + Y, D / 2 + .9, 2, .7, .04, [0xb03a3a, 0x3f6fa8, 0xe8e2d2][f % 3]);
      if (q > .3 && q < .75) { B.plain.box(x + 2.3, 1.0 + Y, D / 2 + .22, .82, .56, .34, 0xe8e8e4).box(x + 2.24, 1.08 + Y, D / 2 + .4, .4, .4, .02, 0x6d7174); } if (q > .8) { const s = new THREE.SphereGeometry(.42, 12, 5, 0, TAU, 0, 1); s.rotateX(1.15); B.plain.add(s, x + 7, 1.9 + Y, D / 2 + .5, 0xdfe2e4); } } B.plain.cyl(x + 2, 0, D / 2 + .1, .07, .07, h, 0xb9bdbf, 6).box(x, 2.8, D / 2 + .52, 1.9, h - 3.4, .06, 0x5f707c); for (let y = 3.6; y < h - .8; y += 1.05) B.plain.yuz('yz', x, y, D / 2 + .55, 1.95, .1, .06, 0xe9e2d2); }
}
const SHOPS = LABEL.slice(0, 24).map(l => l[0]);
function shops(W, D, fl) { /* yonma-yon ikki do'kon */
  for (const s of [-1, 1]) { const w = W / 2, x = s * w / 2, h = fl * 3.4 + .7, F = D / 2, c = pick([0xf0ece2, 0xe2cba6, 0xd9c2a0, 0xe8dccb, 0xc9b79c, 0xd6d9d6]), a = pick([0x8c3329, 0x1d5a72, 0x0e7c66, 0x3a3f44, 0x9c3412]);
    B.plain.box(x, 0, 0, w - .15, h, D, c).box(x, h, 0, w, .5, D + .4, 0xd9d3c6).box(x, 0, 0, w - .05, .5, D + .1, 0x77706a).box(x, 2.5, F + .6, w - 1.4, .08, 1.25, 0xf0ece2).box(x, 3.1, F + .1, w - .8, .95, .16, 0x24282e); { const g = new THREE.CylinderGeometry(1, 1, w - 1.4, 12, 1, false, 0, Math.PI / 2); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.computeBoundingBox(); const q = g.boundingBox; g.translate(0, -q.min.y, -q.min.z); if (q.max.y < q.min.y + .01) g.scale(1, 1, 1); g.scale(1, .5, 1.25); B.plain.add(g, x, 2.56, F, a); } label(pick(SHOPS), x, 3.58, F + .2, w - 1.2, .82);
    for (const o of [-1, 1]) (rnd() < .65 ? B.lit : B.glass).box(x + o * w * .29, .5, F, w * .3, 2.2, .12, 0x26333d); B.plain.box(x, .1, F + .04, 1.3, 2.6, .1, 0x3a3f44); B.lit.box(x, .3, F + .1, 1, 2.2, .06, 0x33414b); if (fl > 1) for (const o of [-.3, 0, .3]) { B.plain.box(x + o * w, 4.75, F, 1.5, 1.6, .1, 0xf3efe6); (rnd() < .5 ? B.lit : B.glass).box(x + o * w, 4.82, F + .03, 1.3, 1.45, .1, 0x1d262e); } if (rnd() < .5) B.plain.box(x + w * .3, 4.3, F + .3, .8, .58, .35, 0xe4e4e0); }
}
/* Jamoat binolari: mehmonxona, maktab, bank va hokazo */
function civic(lb, x, z, W, D, fl, o = {}) {
  const T = o.fl && siteAt(x, z, W + 5, D + 15) || lotNear(x, z, W + 5, D + 15, o.min ?? 0, 3), c = o.c || 0xefe6d6, h = fl * 3.5 + .9; if (!T) return null; const F = D / 2; gaps.push([...loc(T, 0, D / 2 + 9), 7]);
  place(T.x, T.z, T.r, () => { B.pave.quad(-W / 2 - 2, -D / 2 - 6, W / 2 + 2, D / 2 + 7.5, .05, 0xcfc3ae, .25); place(0, -5.5, 0, () => {
    B.win.wall(0, .9, 0, W, fl * 3.5, D, c, 12.8, 14); B.plain.box(0, 0, 0, W + .5, .9, D + .5, o.s || 0x8d8272).box(0, h, 0, W + 1, .6, D + 1, 0xf4efe4).box(0, h + .6, 0, W + .2, .7, D + .2, 0xf4efe4);
    const P = Math.min(W * .42, 18), hp = Math.min(h - .4, 7.4); B.plain.box(0, 0, F + 2.4, P + 1, .5, 5, 0xc9bca9).box(0, hp, F + 2.2, P + 1, .9, 5, 0xf4efe4).box(0, h + .4, F + .2, P, 2, .6, 0xf4efe4); const n = Math.max(2, Math.round(P / 3.6)); for (let i = 0; i <= n; i++) { const q = -P / 2 + P * i / n; B.plain.cyl(q, .5, F + 4.2, .26, .32, hp - .5, 0xfaf6ee, 14).box(q, hp - .35, F + 4.2, .9, .35, .9, 0xe9e2d4).box(q, .5, F + 4.2, .85, .3, .85, 0xe9e2d4); } B.lit.box(0, .5, F + .05, P * .6, 3, .14, 0x3a4650); for (let i = 0; i < 4; i++) B.plain.box(-P * .3 + i * P * .2, .5, F + .14, .1, 3, .1, 0xf2efe8);
    label(lb, 0, h + 1.45, F + .55, Math.min(P - .6, lb.length * .95 + 2), 1.5); if (o.dome) dome(0, h + .6, 0, Math.min(5, D * .3), 0x1390ab, 0, 2.4); if (o.arch) for (let i = 0; i < 2; i++) for (const s of [-1, 1]) B.lattice.add(archGeo(4, h - 2, .15), s * (P / 2 + 3.4 + i * 5.4), .9, F + .02, 0xffffff, 0, .3, .3);
    B.plain.cyl(W / 2 - 1, h, F - 1, .04, .06, 5, 0xdfe2e4, 6); [[0x1eb4e0, 0], [0xffffff, 1], [0x1f9a4a, 2]].forEach(([q, k]) => B.plain.box(W / 2 - .1, h + 4.5 - k * .4, F - 1, 1.8, .4, .04, q)); col(0, 0, W, D, h); }); });
  for (const q of [-W / 2 + 2, W / 2 - 2]) PARKS.push([...loc(T, q, D / 2 + 3.6), T.r]); if (o.id) addPlace(o.id, o.nm, T.x, T.z, Math.max(W, D) / 2 + 12, o.inf, o.big ?? false); if (o.crowd) SPOTS.push([...loc(T, 0, D / 2 + 4), 5, o.crowd]); return T;
}
function landmarks() {
  const R = (x, z, w, d, r = 0) => fill(x, z, w, d, r);
  gaps.push([RING.x, RING.z, 36]); for (const s of [-1, 1]) gaps.push([...loc(NZ, s * 16, 116), 9], [...loc(NZ, s * 6, 122), 11]);
  kolZones(); zooZones(); R(MZ.x + 3, MZ.z, 46, 40); R(NZ.x, NZ.z, 106, 110); R(568, NZ.z, 66, 30); R(495, -312, 78, 112); R(44, 0, 96, 92); R(TM.x, TM.z, 62, 62); R(33, 105, 26, 96); R(-111, 609, 40, 40, -.18); R(121, 1211, 12, 12); R(-140, 1214, 70, 98, .24); R(60, 1176, 74, 80, .25); R(-281, 1238, 48, 50); R(-182, 765, 32, 32); R(-166, 619, 26, 26); R(-248, 342, 24, 40); R(PK.x, PK.z, 60, 60); R(-1646, 2813, 18, 18);
  const L = (k, x, z, w, d, a = 1) => { LOT[k] = lotNear(x, z, w, d, a, 3); gaps.push([...loc(LOT[k], 0, d / 2 + 3), Math.min(w / 2, 16)]); };
  if (LOT.gaz1 = siteAt(1437, 2343, 50, 44)) gaps.push([...loc(LOT.gaz1, 0, 25), 16]); else L('gaz1', 1437, 2343, 58, 50); L('gaz4', 2283, -687, 54, 46, 2); L('gaz2', 560, -800, 58, 50, 2); L('gaz3', -1380, 560, 58, 50, 2); L('boz2', 600, -1950, 70, 76); L('boz1', -170, 1870, 70, 76, 0); LOT.boz1.k = LOT.boz2.k = .72; L('choy', -60, 1040, 68, 62, 1); L('market', -359, 1885, 60, 70); L('media', 505, -1080, 44, 46, 2); L('salon', 620, -470, 56, 38); L('rayhon', -1490, 2481, 84, 74); L('uy', 640, -230, 30, 30, 0); L('sud', -214, 1512, 46, 42, 0);
}
/* Xaritadagi haqiqiy bino topilsa, belgisi o'shanga osiladi; bo'lmasa eng yaqin bo'sh joyga yangi bino quriladi */
const NAMED = new Map(), centre = p => { let x = 0, z = 0, A = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; x += p[i * 2] / n; z += p[i * 2 + 1] / n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return [x, z, Math.abs(A) / 2]; };
function siteAt(x, z, W, D) { /* ko'chadan ichkaridagi bo'sh joy, old tomoni eng yaqin ko'chaga */
  for (let R = 0; R < 66; R += 5) for (let a = 0; a < (R ? 12 : 1); a++) { const X = x + Math.cos(a / 12 * TAU) * R, Z = z + Math.sin(a / 12 * TAU) * R, s = snap(X, Z); if (!s) continue; const r = Math.atan2(s.x - X, s.z - Z); if (eachIn(X, Z, W, D, r, k => k >= 0 && occ[k] !== 1 && occ[k] !== 3)) { fill(X, Z, W, D, r); return { x: X, z: Z, r, W, D }; } } return null;
}
function real(lb, x, z, w, d, o) {
  let b = null, q = -1e9; for (const m of MAP.bl) { if (NAMED.has(m)) continue; const [cx, cz, a] = centre(m[2]); if (Math.abs(cx - x) > w / 2 || Math.abs(cz - z) > d / 2 || a < (o.camp ? 160 : 45) || a > 5000) continue; const k = oc(cx, cz); if (k < 0 || occ[k] === 3) continue; const v = o.camp ? a : inPoly(m[2], x, z) ? 1e6 : -hyp(cx - x, cz - z); if (v > q) { q = v; b = m; } }
  if (b) NAMED.set(b, { lb, x, z, o }); else civic(lb, x, z, o.W, o.D, o.fl, { ...o });
}
function fitPoly(p) { /* ko'cha yoki obida bilan to'qnashsa: suriladi, keyin kichrayadi */
  let P = p.slice(); const n = P.length / 2, need = e => e.c ? e.H + .5 : 2.6; let k = 1, mv = 0;
  for (let it = 0; it < 26; it++) { let W = null, B = false; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = P[i * 2], z0 = P[i * 2 + 1], x1 = P[j * 2], z1 = P[j * 2 + 1], l = hyp(x1 - x0, z1 - z0); const o = oc(x0, z0); if (o < 0 || occ[o] === 3) B = true; for (let d = 0; d < l; d += 2) { const x = x0 + (x1 - x0) * d / l, z = z0 + (z1 - z0) * d / l, s = snap(x, z); if (s) { const g = need(s.e) - s.d; if (g > 0 && (!W || g > W.g)) W = { g, s, x, z }; } } }
    const [cx, cz] = centre(P), s = snap(cx, cz); if (!W && !B) { const o = oc(cx, cz); return o >= 0 && occ[o] !== 3 && !(s && s.d < need(s.e)) ? P : null; }
    if (W && mv < 7 && it % 3 !== 2) { let dx = cx - W.s.x, dz = cz - W.s.z; const l = hyp(dx, dz) || 1, m = Math.min(W.g + .1, 2.5); dx *= m / l; dz *= m / l; mv += m; for (let i = 0; i < n; i++) { P[i * 2] += dx; P[i * 2 + 1] += dz; } }
    else { k *= .94; if (k < .55) return null; for (let i = 0; i < n; i++) { P[i * 2] = cx + (P[i * 2] - cx) * .94; P[i * 2 + 1] = cz + (P[i * 2 + 1] - cz) * .94; } } }
  return null;
}
function belgi(lb, P, h, o) { /* peshtoq yozuvi, kirish ayvoni, bayroq */
  const n = P.length / 2; const [cx, cz] = centre(P), s = snap(cx, cz); let b = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = P[i * 2], z0 = P[i * 2 + 1], x1 = P[j * 2], z1 = P[j * 2 + 1], l = hyp(x1 - x0, z1 - z0); if (l < 4) continue; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (inPoly(P, mx + nx * .5, mz + nz * .5)) { nx = -nx; nz = -nz; } const f = s ? (nx * (s.x - mx) + nz * (s.z - mz)) / (hyp(s.x - mx, s.z - mz) || 1) : 1, v = l * (.25 + Math.max(0, f)); if (!b || v > b.v) b = { v, l, mx, mz, nx, nz }; } if (!b) return;
  const w = Math.min(b.l - 1, lb.length * .8 + 2, 17), H = Math.min(1.5, w / 5.5), P1 = Math.min(b.l * .5, 9); place(b.mx, b.mz, Math.atan2(b.nx, b.nz), () => { B.plain.box(0, h + .35, .3, w + .6, H + .5, .4, 0x24333f); label(lb, 0, h + .6 + H / 2, .54, w, H);
    B.plain.box(0, 0, 1.6, P1 + .8, .35, 3.2, 0xc9bca9).box(0, 3.3, 1.7, P1 + .8, .4, 3.4, 0xf4efe4); for (const k of P1 > 5 ? [-1, -.34, .34, 1] : [-1, 1]) B.plain.cyl(k * P1 / 2, .3, 2.9, .17, .22, 3, 0xfaf6ee, 16); B.lit.box(0, .35, .1, Math.min(P1 - .8, 3.6), 2.6, .16, 0x3a4650); B.plain.box(0, .35, .2, .1, 2.6, .08, 0xf2efe8); if (o.camp) { const X = P1 / 2 + 2.5; B.plain.cyl(X, 0, 3.5, .05, .08, 8, 0xe3e6e8, 10); [0x1eb4e0, 0xffffff, 0x1f9a4a].forEach((c, k) => B.plain.box(X + .95, 7.4 - k * .42, 3.5, 1.8, .42, .05, c)); } });
  const e = [b.mx + b.nx * 6, b.mz + b.nz * 6]; gaps.push([...e, 5]); if (o.crowd) SPOTS.push([...e, 4, o.crowd]); if (o.id) addPlace(o.id, o.nm, ...e, 26, o.inf, false);
}
const MAYDON = [[967, -1833, 24, 46, -1.87], [-152, -254, 23, 42, .13], [-285, -409, 36, 68, -.14], [1879, 91, 36, 71, -.37], [1790, 548, 29, 53, -.21], [643, 1212, 20, 39, 0]];
function minoralar() { /* xaritadagi aloqa minoralari va sport maydonchalari */
  for (const [x, z] of [[536, -126], [573, -179], [571, 135]]) { let X = x, Z = z; for (let r = 0; r < 24; r += 2) { let ok = 0; for (let a = 0; a < 8 && !ok; a++) { X = x + Math.cos(a * .785) * r; Z = z + Math.sin(a * .785) * r; const o = oc(X, Z); ok = o >= 0 && occ[o] !== 1 && occ[o] !== 2 && occ[o] !== 3; } if (ok) break; } fill(X, Z, 6, 6); place(X, Z, 0, () => { const H = 34; for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, g = new THREE.CylinderGeometry(.09, .15, H, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const r = P.getY(i) > 0 ? .45 : 1.7; P.setX(i, P.getX(i) + Math.cos(a) * r); P.setZ(i, P.getZ(i) + Math.sin(a) * r); } B.plain.add(g, 0, H / 2, 0, 0xd9dcde); } for (let y = 1; y < H; y += 1.5) { const r = 1.7 - 1.25 * y / H, g = new THREE.TorusGeometry(r, .05, 5, 3); g.rotateX(Math.PI / 2); B.plain.add(g, 0, y, 0, Math.floor(y / 5) % 2 ? 0xc8322e : 0xeef0f0); } for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.plain.add(new THREE.CapsuleGeometry(.16, 1.8, 4, 10), Math.cos(a) * .95, H - 1.5 - (k % 2) * 3, Math.sin(a) * .95, 0xf2f3f3); } B.glow.add(new THREE.SphereGeometry(.18, 10, 8), 0, H + .3, 0, 0xff4a3a); B.plain.box(0, 0, 0, 4.6, .3, 4.6, 0x9a9da0); col(0, 0, 3.6, 3.6, 20); }); }
  const TF = new Batch(); for (const [x, z, w, d, r] of MAYDON) { let bad = false; eachIn(x, z, w, d, r, k => { if (k < 0 || occ[k] === 1 || occ[k] === 3) bad = true; }); if (bad) continue; fill(x, z, w + 2, d + 2, r); const L = w > d; place(x, z, L ? r : r + Math.PI / 2, () => { const a = Math.max(w, d), b = Math.min(w, d); TF.quad(-a / 2, -b / 2, a / 2, b / 2, .17, 0x4d7a5c); const ln = (X, Z, W, D) => TF.quad(X - W / 2, Z - D / 2, X + W / 2, Z + D / 2, .2, 0xf4f6f4); for (const s of [-1, 1]) { ln(0, s * (b / 2 - 1), a - 2, .14); ln(s * (a / 2 - 1), 0, .14, b - 2); const g = new THREE.TorusGeometry(1, .06, 8, 4); for (const q of [-1.6, 1.6]) B.plain.cyl(s * (a / 2 - 1), 0, q, .06, .06, 2.1, 0xffffff, 10); B.plain.box(s * (a / 2 - 1), 2.05, 0, .12, .12, 3.3, 0xffffff); } ln(0, 0, .14, b - 2); const c = new THREE.RingGeometry(2.9, 3.04, 40); c.rotateX(-Math.PI / 2); TF.add(c, 0, .2, 0, 0xf4f6f4); const m = Math.round((a + b) / 5); for (let i = 0; i < m * 2; i++) { const t = i / (m * 2) * (a + b) * 2, [X, Z] = t < a ? [t - a / 2, -b / 2] : t < a + b ? [a / 2, t - a - b / 2] : t < 2 * a + b ? [a / 2 - (t - a - b), b / 2] : [-a / 2, b / 2 - (t - 2 * a - b)]; B.plain.cyl(X, 0, Z, .04, .05, 2.6, 0x3a6a86, 6); } for (const y of [1.2, 2.55]) for (const s of [-1, 1]) B.plain.box(0, y, s * b / 2, a, .05, .05, 0x3a6a86).box(s * a / 2, y, 0, .05, .05, b, 0x3a6a86); }); }
  { const m = new THREE.Mesh(TF.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; scene.add(m); }
}
function civics() {
  /* masjidlar: nomi va o'rni xaritadan */
  mahallaMasjid(574, -741, "Sirojiddinxon jome masjidi", true); mahallaMasjid(-920, 1141, "To'raboy Oxun jome masjidi", true); mahallaMasjid(-1567, -443, 'Xo\'jaxuroson masjidi'); mahallaMasjid(2162, 1519, 'Tezguzar masjidi');
  for (const [x, z] of [[-2060, 2229], [-996, 196], [-612, 921], [405, -497]]) mahallaMasjid(x, z); mahallaMasjid(177, 567, 'Eshon Pir jome masjidi');
  for (const [lb, x, z, id, nm, inf] of [['MAQOM MUZEYI', 217, 262, 'maqommuzey', '"Maqom" milliy musiqa muzeyi', 'Milliy musiqa san\'ati muzeyi.'], ['KULOLCHILIK GALEREYASI', 1796, 883, 'kulol', 'Muzaffarovlar kulolchilik galereyasi', "Kulollar sulolasining ko'rgazma uyi."], ["JABBOROVLAR QO'RG'ONI", 1372, -1158, 'jabborov', "Jabborovlar qo'rg'oni", "Xaritada muzey sifatida belgilangan."]]) real(lb, x, z, 50, 50, { id, nm, inf, crowd: 4, W: 26, D: 14, fl: 2, c: 0xf0dcb0, arch: true });
  ALOQA = lotNear(RING.x + 22, RING.z - 34, 46, 32, 3, 3) || lotNear(RING.x, RING.z, 46, 32, 0, 3);
  const H = "Haqiqiy xaritadagi mehmonxona.";
  civic('KESH PALACE', 601, 284, 44, 16, 4, { id: 'keshpalace', nm: 'Hotel Kesh Palace', inf: H, c: 0xf0dcb0, s: 0x5b1020, big: true, dome: true, crowd: 4 }); civic('HOTEL BEK', 1704, 695, 30, 15, 4, { id: 'bek', nm: 'Hotel Bek', inf: H, c: 0xe2d3c0, big: true, crowd: 3 }); civic('TUMOR HOTEL', 33, 2035, 28, 14, 3, { id: 'tumor', nm: 'Tumor Hotel', inf: H, c: 0xf2e6cc, big: true, crowd: 3 });
  civic('SHAHAR HOKIMIYATI', -984, 2395, 58, 17, 4, { id: 'hokimiyat', nm: 'Shahar hokimiyati', inf: "Shahrisabz shahar hokimiyati.", c: 0xf4efe4, big: true, arch: true, crowd: 5 });
  civic('SHAHRISABZ KINOTEATRI', 608, -1724, 40, 26, 3, { id: 'kino', nm: 'Shahrisabz kinoteatri', inf: "Yangi Kesh yaqinidagi kinoteatr.", big: true, arch: true, crowd: 6 }); civic('PEDAGOGIKA INSTITUTI', 1981, 288, 62, 17, 4, { id: 'inst', nm: 'Pedagogika instituti', inf: 'Shahrisabz davlat pedagogika instituti.', big: true, arch: true, crowd: 7 }); civic('MADANIYAT SAROYI', 388, -181, 44, 24, 3, { id: 'saroy', nm: 'Madaniyat saroyi', inf: 'Konsert va bayramlar maskani.', arch: true, crowd: 5 }); civic("TO'YXONA VISOL", 1696, 749, 42, 24, 2, { id: 'toy', nm: "Visol to'yxonasi", inf: "To'y va bazmlar.", arch: true, dome: true, crowd: 6 });
  for (const [lb, x, z, id, nm, inf] of [['OQ SAROY HOTEL', -107, 155, 'oqhotel', 'Oq Saroy mehmonxonasi', H], ['CHAMBIL HOTEL', -143, 367, 'chambil', 'Chambil mehmonxonasi', H], ['SANʼAT GALEREYASI', 27, 752, 'galereya', 'Aziz Ahmedov san\'at galereyasi', "Mahalliy rassom ishlari ko'rgazmasi."]]) real(lb, x, z, 34, 34, { id, nm, inf, crowd: 2, W: 20, D: 12, fl: 2, c: 0xf0dcb0, arch: true });
  /* muassasalar: nomi xaritadagi haqiqiy binosiga yoziladi */
  const T = 'TEXNIKUM', M = 'MAKTAB'; for (const [lb, x, z, w, d, id, nm, inf] of [[M, 993, 2261, 159, 145, 'pushkin', 'A. S. Pushkin maktabi'], [M, 966, -1769, 90, 150, 'maktab8', '8-maktab'], [M, 378, 84, 109, 119, 'maktab1', '1-maktab'], [M, -711, -67, 123, 216, 'maktabn', 'Nekuz maktabi'],
    [T, -135, -405, 300, 290, 'tex1', 'Shahrisabz shahar 1-son texnikumi'], [T, 867, -1789, 110, 148, 'tex2', 'Shahrisabz shahar 2-son texnikumi'], [T, 627, 1245, 130, 181, 'tex3', 'Shahrisabz shahar 3-son texnikumi (KOICA)'], [T, 1726, 611, 300, 190, 'textur', 'Turizm va madaniy meros texnikumi'], [T, -1866, 2906, 300, 280, 'texsino', 'Abu Ali ibn Sino texnikumi'], [T, 225, 1621, 186, 234, 'texiqt', 'Shahrisabz iqtisodiyot kolleji'], [T, -1151, 1293, 213, 254, 'texk', 'Kollej'],
    ['UNIVERSITET', 2128, -2039, 223, 236, 'fakultet', 'Oziq-ovqat muhandisligi fakulteti', "1000 o'rinli yangi o'quv binosi 2025-yilda ochilgan."], ["BOLALAR BOG'CHASI", 1987, 709, 114, 133, 'guncha', "G'uncha bog'chasi"], ["BOLALAR BOG'CHASI", -1055, -96, 60, 60, 'umaraka', "Umar aka bog'chasi"], ['SHAHAR KASALXONASI', -44, 2274, 150, 150, 'shifo', 'Shahar kasalxonasi'], ['SHIFOXONA', 418, -937, 90, 130, 'yuqumli', 'Yuqumli kasalliklar shifoxonasi']]) real(lb, x, z, w, d, { id, nm, inf: inf || "Haqiqiy xaritadagi o'rni.", crowd: 5, camp: 1, W: 50, D: 15, fl: 3 });
  for (const [lb, x, z, nm] of [['RESTORAN KESH', 189, 293], ['OSH MARKAZI', -982, 2456], ['MILLIY TAOMLAR', -1687, 2539], ['OSHXONA', -217, 1450], ['1000 MAYDA', -162, 1490], ['POCHTA', -151, -423], ['RESTORAN', 743, 274], ['RESTORAN', 209, 246], ['RESTORAN', 1420, 419], ['RESTORAN', 2049, 428], ['RESTORAN', -743, 1566], ['OSHXONA', -1464, 833], ['RESTORAN', -1146, 2559], ['RESTORAN', -205, 676], ['OSHXONA', -369, 1894], ['MEHMONXONA', 1964, 1119], ['MEHMONXONA', -1374, 2660], ['MEHMONXONA', -531, 710], ['MEHMONXONA', -445, -544], ['MEHMONXONA', -78, -265], ['DORIXONA', 546, 251], ['SUPERMARKET', 580, -381], ['KIYIM-KECHAK', 553, -1537], ['ICHKI ISHLAR', 384, -1621], ['SOLIQ XIZMATI', 2299, -981], ['TELEFON SERVIS', 676, -1645], ['TELEFON SERVIS', 546, -1777], ['TELEFON SERVIS', 312, 1934], ['SARTAROSHXONA', -701, 2371]]) real(lb, x, z, 44, 44, { crowd: 2, W: 22, D: 13, fl: 2 });
  for (const [x, z] of [[-1600, 2868], [1842, 684], [1764, 697], [2136, -1792], [-156, 1446], [-402, 1894], [-539, 2068], [572, -171], [761, -1906], [652, -1923], [530, -1475], [445, -1190], [400, -1711], [-191, -1691], [589, -492], [526, -667], [-206, 1689], [-362, 1916]]) real('BANK', x, z, 44, 44, { crowd: 2, W: 20, D: 13, fl: 3, c: 0xdfe4e8, s: 0x33414f });
}
/* Haritadagi binolar (OpenStreetMap konturlari) */
const HOUSES = [];
function roundPoly(p) { /* ko'pburchak burchaklarini yoy bilan silliqlash: [x, z, yoymi] */
  const n = p.length / 2, P = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (hyp(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]) > .3) P.push([p[i * 2], p[i * 2 + 1]]); } const V = [], m = P.length;
  for (let i = 0; i < m; i++) { const a = P[(i + m - 1) % m], b = P[i], c = P[(i + 1) % m], la = hyp(a[0] - b[0], a[1] - b[1]), lc = hyp(c[0] - b[0], c[1] - b[1]), r = Math.min(1.3, la * .35, lc * .35), A = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], C = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc]; for (let k = 0; k < 4; k++) { const t = k / 4, u = 1 - t; V.push([u * u * A[0] + 2 * u * t * b[0] + t * t * C[0], u * u * A[1] + 2 * u * t * b[1] + t * t * C[1], 1]); } V.push([C[0], C[1], 0]); } return V;
}
const OSMN = [0, 0];
async function osmBuildings() {
  const L = [...NAMED.keys(), ...MAP.bl.filter(b => !NAMED.has(b))]; OSMN[1] = L.length;
  let nq = 0; for (const ob of L) { if (++nq % 150 === 0) await nafas(); const nm = NAMED.get(ob); const area0 = centre(ob[2])[2]; if (area0 < 14) continue; const p = area0 > 5000 ? null : fitPoly(ob[2]); if (!p) { if (nm) civic(nm.lb, nm.x, nm.z, nm.o.W, nm.o.D, nm.o.fl, { ...nm.o }); continue; } OSMN[0]++; const n = p.length / 2, [cx, cz, area] = centre(p); let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
    const fl = nm ? (area < 90 ? 1 : area < 240 ? 2 : 3) : area < 170 ? 1 : area < 420 ? 2 : area < 900 ? 3 : 4; if (nm) belgi(nm.lb, p, (n === 4 ? fl * 3.2 + 1.1 : fl * 3.2 + 1.3), nm.o);
    if (n === 4) { const w = hyp(p[2] - p[0], p[3] - p[1]), d = hyp(p[4] - p[2], p[5] - p[3]); let r = Math.atan2(-(p[3] - p[1]), p[2] - p[0]), W = w, D = d; if (d > w) { W = d; D = w; r += Math.PI / 2; } const s = snap(cx, cz), sx = Math.sin(r), sz = Math.cos(r); if (sx * (s.x - cx) + sz * (s.z - cz) < 0) r += Math.PI; fill(cx, cz, W + 1.5, D + 1.5, r);
      if (area < 260 && !nm) { const m = new THREE.Matrix4().makeRotationY(r); m.scale(new THREE.Vector3(W / 11, area < 40 ? .8 : 1, D / 8)); m.setPosition(cx, 0, cz); HOUSES.push(m); place(cx, cz, r, () => col(0, 0, W, D, 5)); } else place(cx, cz, r, () => flat(W, D, nm ? fl : D > 24 ? 2 : fl, !!nm)); continue; }
    /* murakkab shakl: devorlar va yassi tom */
    const V = roundPoly(p), m = V.length; const h = fl * 3.2 + .6, c = pick([0xf0dcb8, 0xe9d2a8, 0xe6ddd0, 0xd9c2a0, 0xf3e8d4]), cw = A > 0 ? 1 : -1; let u = 0; fillPoly(p, 3);
    for (let i = 0; i < m; i++) { const [x0, z0, arc] = V[i], [x1, z1] = V[(i + 1) % m], l = hyp(x1 - x0, z1 - z0); if (l < .01) continue; const nx = (z1 - z0) / l * cw, nz = -(x1 - x0) / l * cw;
      for (const [b, y0, y1, q, cc] of [[B.win, .6, h, .0, c], [B.plain, 0, .62, .12, 0x7f7466], [B.plain, h, h + .7, .1, 0xf1eadc]]) { _c.set(cc); const v = b.p.length / 3; for (const [x, z, uu] of [[x0, z0, 0], [x1, z1, l]]) for (const y of [y0, y1]) { b.p.push(x + nx * q, y, z + nz * q); b.n.push(nx, 0, nz); b.c.push(_c.r, _c.g, _c.b); b.u.push((u + (arc ? 0 : uu)) / 12.8, (y - .6) / 12.8); } if (cw > 0) b.i.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); else b.i.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
      if (arc) continue; u += Math.round(l / 3.2) * 3.2; place((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => col(0, 0, l, .8, h)); }
    polyFlat(B.plain, V.flatMap(q => [q[0], q[1]]), h + .3, 0x9a9da0);
  }
}
function blockLots() { /* bo'sh joylarni hovli, do'kon va ko'p qavatli uylar bilan to'ldirish */
  const HV = [[], [], [], [], [], [], [], []], SV = Array.from({ length: 10 }, () => []), FV = [[], [], [], []], M = (T, sx) => { const m = new THREE.Matrix4().makeRotationY(T.r); m.scale(new THREE.Vector3(sx, 1, 1)); m.setPosition(T.x, 0, T.z); m.c = new THREE.Color().setHSL(.09, .12, rr(.78, .97)); return m; }, zone = (x, z) => Math.abs(Math.floor(x / CH) * 7 + Math.floor(z / CH) * 13);
  const put = (e, s, d, W, D, ex, kind) => { const T = lotAt(e, d, s, W, D, ex); if (!inCity(T.x, T.z) || !free(T.x, T.z, W, D, T.r)) return false; fill(T.x, T.z, W, D, T.r); const q = zone(T.x, T.z);
    if (kind === 's') { SV[q % 10].push(M(T, (W - .4) / 26)); place(T.x, T.z, T.r, () => col(0, 0, W, D - 2, 6)); } else if (kind === 'f') { FV[q % 4].push(M(T, 1)); place(T.x, T.z, T.r, () => col(0, 0, W - 2, 13, 14)); } else { HV[(q + (rnd() < .5 ? 0 : 3)) % 8].push(M(T, (W - .6) / 16)); place(T.x, T.z, T.r, () => col(0, 0, W - .6, D - .6, 4)); if (rnd() < .5) { const a = loc(T, W * rr(-.35, .35), D * .3); trees.push([a[0], a[1], rr(.5, .8), 0]); } } return true; };
  const row = (e, ex, kind, W0, W1, D, p) => { for (const s of [-1, 1]) for (let d = e.ta + 1; d < e.len - e.tb - 6;) { const W = kind === 'f' ? 54 : rr(W0, W1); if (d + W > e.len - e.tb + 3) break; if (rnd() < p && put(e, s, d + W / 2, W, D, ex, kind)) d += W + .2; else d += kind === 'f' ? 14 : 4; } };
  const by = E.slice().sort((a, b) => b.c - a.c); for (const e of by) { if (e.c >= 2) { row(e, 3, 'f', 0, 0, 17, .16); row(e, 0, 's', 24, 30, 13, .85); } else if (e.c) row(e, -2.4, 's', 22, 27, 13, .3); }
  for (const e of by) row(e, e.c > 1 ? -2 : e.c ? -1.5 : 0, 'h', 14, 18.5, 22, .97); for (const e of by) { row(e, e.c > 1 ? 13 : 22.4, 'h', 14, 18.5, 22, .85); }
  devorlar();
  const same = f => { const s = seed; const a = proto(() => f(true)), z = seed; seed = s; ROUND = false; const b = proto(() => f(false)); ROUND = true; seed = z; return [a, b]; }, ikki = (f, L, far) => { const [a, b] = same(f); scatter(a, L, far, true, b); };
  for (const L of HV) { const [a, b] = same(q => hovli(16, 21.4, q)); scatter(a, L, .95, true, b); } for (const L of SV) { const f = rnd() < .5 ? 2 : 1; ikki(() => shops(26, 11, f), L, .95); } FV.forEach((L, i) => ikki(() => flat(52, 13, [4, 5, 3, 9][i]), L, 1));
  for (const L of HV) for (let i = 0; i < L.length; i += 7) { const e = L[i].elements; CHIM.push([e[12], 6.4, e[14]]); } const G = [[], [], []]; for (const m of HOUSES) { m.c = new THREE.Color().setHSL(.09, .12, rr(.78, .97)); G[zone(m.elements[12], m.elements[14]) % 3].push(m); } for (const L of G) { const [a, b] = same(q => house(11, 8, q)); scatter(a, L, .95, true, b); }
  return [HV, SV, FV, G].map(q => q.reduce((s, l) => s + l.length, 0));
}
/* mahalla ko'chalari: haqiqatdagidek ikki tomoni ham uzluksiz hovli devori va darvozalar */
function devorlar() { const old = ROUND; ROUND = false; const DR = [0xe4cfa6, 0xd9c09a, 0xf0e8d8, 0xd2b08c, 0xe9dcc2, 0xc9bda6], GR = [0x1f6b52, 0x24508a, 0x7a3b22, 0x5b6166, 0x2f7f86];
  for (const e of E) { if (e.c > 1) continue; const off = e.H + e.V + .15, L = e.len - e.ta - e.tb; if (L < 9) continue;
    for (const s of [-1, 1]) { const n = Math.max(1, Math.round((L - 3) / 8)), st = (L - 3) / n; let c = pick(DR), h = rr(2, 2.5), k = Math.floor(rnd() * 3); for (let i = 0; i < n; i++) { const d0 = e.ta + 1.5 + i * st, A = at(e, d0, s * off), Z = at(e, d0 + st, s * off), m = at(e, d0 + st / 2, s * (off + 1.4)), q = oc(m[0], m[1]); if (k++ % 3 === 0) { c = pick(DR); h = rr(2, 2.5); }
        if (q < 0 || occ[q] || !inCity(m[0], m[1]) || inGap(m[0], m[1]) || onRoad(A[0], A[1], e, .9) || onRoad(Z[0], Z[1], e, .9)) continue; let kes = false; for (let q = Math.max(0, d0 - 16); q < Math.min(e.len, d0 + st + 16) && !kes; q += 2) { const o = at(e, q, 0), ux = Z[0] - A[0], uz = Z[1] - A[1], t = Math.min(1, Math.max(0, ((o[0] - A[0]) * ux + (o[1] - A[1]) * uz) / (ux * ux + uz * uz || 1))); kes = hyp(A[0] + ux * t - o[0], A[1] + uz * t - o[1]) < e.H + .35; } if (kes) continue; const x = (A[0] + Z[0]) / 2, z = (A[1] + Z[1]) / 2, l = hyp(Z[0] - A[0], Z[1] - A[1]), r = Math.atan2(Z[0] - A[0], Z[1] - A[1]), g = k % 3 === 1;
        const hs = xesh(Math.floor((k - 1) / 3) * 3.1 + e.len + s), tr = hs < .38 ? 1 : hs < .72 ? 0 : 2, gc = hs < .2 ? 0xf2e2c6 : 0xd9a183;
        place(x, z, r, () => { const P = B.plain, T = 'xXzZ', K = MOBILE ? 'xX' : 'xXy'; if (tr === 1) B.gisht.yuz('xX', 0, 0, 0, .28, h, l + .1, gc, 2.6); else P.yuz('xX', 0, 0, 0, .26, h, l + .1, c); if (tr) for (const q of MOBILE ? [-l / 2] : [-l / 2, 0]) if (q || !g) { tr === 1 ? B.gisht.yuz(T, 0, 0, q, .46, h + .16, .46, gc, 2.6) : P.yuz(T, 0, 0, q, .42, h + .16, .4, 0xf1ebdd); P.yuz(T + 'y', 0, h + .16, q, .6, .1, .6, 0xcfc8b8); } if (tr === 2 && !MOBILE) for (const q of g ? [] : [-l / 4, l / 4]) P.yuz((s > 0 ? 'x' : 'X') + 'yzZ', s * .13, .62, q, .04, h - .95, l / 2 - .9, 0xf1ebdd);
          if (s > 0) { P.yuz(K, s * .34, 2.86, 0, .055, .055, l + .06, 0xd9a520).yuz(MOBILE ? 'xz' : T, s * .34, 0, l / 2 - .3, .05, 2.86, .05, 0xd9a520); if (g && !MOBILE) P.yuz('xyzZ', s * .3, 1.35, l / 2 - .8, .16, .42, .3, 0xd0d3d4); }
          P.yuz('xXy', 0, h, 0, .4, .1, l + .1, tr === 1 ? 0x7a3a2c : 0xb9ab95).yuz(K, 0, 0, 0, .34, .4, l + .1, 0x9c9184); if (g) { pick(GR); const gi = Math.floor(xesh(x * .37 + z * .11) * 8); P.yuz('xXy', 0, 0, 0, .36, 2.62, 3.5, 0x2a2d31).box(s * .2, 2.62, 0, .9, .1, 4.3, 0x7a2c28); for (const q of [-1, 1]) B.gisht.yuz(T, 0, 0, q * 1.95, .56, 2.62, .5, 0xe6c3a4, 2.6); darvoza(gi, s * .2, .06, 0, 3.36, 2.5, s * Math.PI / 2); } col(0, 0, .4, l, h); }); } } }
  ROUND = old; }
function greens() {
  const sv = new Batch(); for (const p of MAP.water) { if (p !== KOL.p) polyFlat(sv, p, .0, 0xffffff); fillPoly(p, 3); }
  for (const [w, p] of MAP.riv) { lineStrip(sv, p, w, .0, 0xffffff, 0); lineStrip(B.pave, p, w + 2.4, -.02, 0x9f9586, .2); for (let i = 0; i + 3 < p.length; i += 2) { const l = hyp(p[i + 2] - p[i], p[i + 3] - p[i + 1]); fill((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2, w + 3, l, Math.atan2(p[i + 2] - p[i], p[i + 3] - p[i + 1]), 4); } }
  if (sv.p.length) { const m = new THREE.Mesh(sv.geo(), KOL.suv ||= suvMat()); m.receiveShadow = true; scene.add(m); } /* daryo va hovuzlar ham to'lqinli suv */
  for (const [k, p] of MAP.area) { const [a, b, c, d] = box4(p); fillPoly(p, 4); if (k === 3) polyFlat(B.plain, p, .02, 0x8fa39a); if (k === 4) polyFlat(B.pave, p, .02, 0xcfc0a4, .2); const n = Math.min(260, (b - a) * (d - c) / (k === 1 ? 38 : 90)); if (k < 3) for (let i = 0; i < n; i++) { const x = rr(a, b), z = rr(c, d); if (!inPoly(p, x, z) || occ[oc(x, z)] !== 4) continue; if (k === 1 && i % 3) B.plain.box(x, 0, z, .7, rr(.8, 1.3), .14, pick([0x8b8d90, 0x5c5f63, 0xb8b2a6]), rr(-.1, .1)); else trees.push([x, z, rr(.7, 1.3), rnd() < .4 ? 1 : 0]); } }
  for (const p of MAP.parks) { const [a, b, c, d] = box4(p); fillPoly(p, 4); for (let i = 0; i < (b - a) * (d - c) / 170; i++) { const x = rr(a, b), z = rr(c, d); if (inPoly(p, x, z) && occ[oc(x, z)] === 4 && !inGap(x, z)) { trees.push([x, z, rr(.7, 1.35), rnd() < .3 ? 1 : 0]); if (i % 9 === 0) bench(x + 3, z, rr(0, TAU)); } } }
  for (const [ped, p] of MAP.foot) { lineStrip(B.pave, p, ped ? 5 : 2.2, .03, PAVE, .25); for (let i = 0; i + 3 < p.length; i += 2) { const l = hyp(p[i + 2] - p[i], p[i + 3] - p[i + 1]); fill((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2, ped ? 6 : 3, l, Math.atan2(p[i + 2] - p[i], p[i + 3] - p[i + 1]), 4); } }
  /* shahar tashqarisi: dalalar va daraxtzorlar */
  for (let k = 0; k < 2600; k++) { const x = rr(WX0 - 350, WX1 + 350), z = rr(WZ0 - 350, WZ1 + 350), q = oc(x, z); if (inCity(x, z) || (q >= 0 && occ[q])) continue; const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) trees.push([x + rr(-7, 7), z + rr(-7, 7), rr(.8, 1.4), rnd() < .25 ? 1 : 0]); }
}
function uy() { const T = LOT.uy; addPlace('uy', 'Sizning uyingiz', ...loc(T, 0, 8), 18, "Dam olish va o'yinni saqlash.", false);
  place(T.x, T.z, T.r, () => { B.pave.quad(-14, -2, 14, 15, .05, 0xcfc3ae, .25); place(0, -7, 0, () => { B.plain.box(0, 0, 0, 24, 6.6, 14, 0xefe3cc).roof(0, 6.6, 0, 24, 14, 3.4, 0x8c3329).box(0, 0, 0, 24.2, .7, 14.2, 0x8d8272).box(0, 3.4, 8.4, 12, .25, 3.4, 0x7a4c22); for (let i = 0; i < 5; i++) B.plain.cyl(-5.6 + i * 2.8, 0, 9.8, .1, .16, 3.4, 0x70451f, 8); B.plain.box(0, 0, 7, 1.4, 2.4, .2, 0x5b3a1e); for (const x of [-9, -5, 5, 9]) for (const y of [1, 4.2]) { B.plain.box(x, y - .06, 7, 1.7, 1.7, .12, 0xf3efe6); B.lit.box(x, y, 7.03, 1.5, 1.55, .13, 0x1d262e); } col(0, 0, 24, 14, 8); }); }); }

/* ---------- Daraxtlar (instanced) ---------- */
function buildTrees() {
  BASE = new THREE.Matrix4(); const card = (g, w, h, x, y, z, ry, tilt) => { const p = new THREE.PlaneGeometry(w, h); p.translate(0, h / 2, 0); p.rotateX(tilt); p.rotateY(ry); g.add(p, x, y, z); };
  /* yalang'och chinor: tana, shoxlar va qorli novdalar */
  const tw = new Batch(), tb = new Batch(), up = new THREE.Vector3(0, 1, 0), limb = (a, b, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 7, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())); const m = a.clone().add(b).multiplyScalar(.5); tb.add(g, m.x, m.y, m.z, 0x54473c, 0, 1, 1); };
  tb.cyl(0, 0, 0, .25, .33, 1.4, 0xd9d8d2, 10).cyl(0, 1.4, 0, .19, .25, 2.4, 0x5b4d41, 10);
  const grow = (a, d, l, r, n) => { const b = a.clone().addScaledVector(d, l); limb(a, b, r, r * .66); if (!n) { for (let i = 0; i < (MOBILE ? 1 : 2); i++) card(tw, 2.7, 2.7, b.x, b.y - .5, b.z, rnd() * TAU, rr(-.6, .6)); return; } for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + rnd(), e = d.clone().add(new THREE.Vector3(Math.cos(q), rr(.1, .5), Math.sin(q)).multiplyScalar(rr(.55, .85))).normalize(); grow(b, e, l * rr(.62, .8), r * .62, n - 1); } };
  for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + .4; grow(new THREE.Vector3(0, 3.7, 0), new THREE.Vector3(Math.cos(q) * .55, 1, Math.sin(q) * .55).normalize(), 1.7, .15, 2); } card(tw, 3.4, 3.4, 0, 5, 0, 0, 0); card(tw, 3.4, 3.4, 0, 5, 0, 1.57, 0);
  /* archa: qatlam-qatlam shoxlar */
  const fr = new Batch(), ft = new Batch(); ft.cyl(0, 0, 0, .1, .2, 5, 0x4a3b30, 8); for (let k = 0; k < 13; k++) { const y = 1 + k * .66, R = 2.45 * (1 - k / 13.6), n = MOBILE ? 6 : 9; for (let i = 0; i < n; i++) { const p = new THREE.PlaneGeometry(R * .95, R * 1.15, 1, 2), P = p.attributes.position; p.translate(0, -R * .55, 0); for (let v = 0; v < P.count; v++) { const q = -P.getY(v) / (R * 1.15); P.setZ(v, q * R * .96); P.setY(v, -q * q * R * .62 - q * .75); } p.computeVertexNormals(); p.rotateY(i / n * TAU + k * .7); fr.add(p, 0, y + .5, 0); } }
  const nrm = (g, y0) => { const G = g.geo(), P = G.attributes.position, N = G.attributes.normal; for (let i = 0; i < P.count; i++) { _v.set(P.getX(i), (P.getY(i) - y0) * .7 + 1.2, P.getZ(i)).normalize(); N.setXYZ(i, _v.x, _v.y, _v.z); } G.deleteAttribute('color'); return G; };
  /* uzoqdan ko'rinadigan sodda daraxt */
  const lw = new Batch(), lf = new Batch(), lt = new Batch(); lt.add(new THREE.CylinderGeometry(.16, .3, 4, 5, 1, true), 0, 2, 0, 0x5b4d41); for (const r of [0, 1.05, 2.1]) card(lw, 6.6, 6.6, 0, 2.6, 0, r, 0); for (const r of [0, 1.05, 2.1]) card(lf, 5, 10, 0, .3, 0, r, 0);
  { const cn = new THREE.ConeGeometry(2.1, 9.6, 9, 4, true); const P = cn.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .14 * Math.sin(i * 2.7); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } cn.computeVertexNormals(); lf.bosh().add(cn, 0, 5.4, 0, 0x2c3f33); }
  const D = new THREE.Object3D(), T = [[], []]; for (const t of trees) { D.position.set(t[0], 0, t[1]); D.rotation.y = t[0] * 7 + t[1]; D.scale.setScalar(t[2]); D.updateMatrix(); T[t[3] ? 1 : 0].push(D.matrix.clone()); if (oc(t[0], t[1]) >= 0) col(t[0], t[1], .7, .7, 5); }
  scatter([[tb.geo(), MAT.plain], [nrm(tw, 5), MAT.leaf]], T[0], .8, true, [[lt.geo(), MAT.plain], [nrm(lw, 5), MAT.leaf]]); scatter([[ft.geo(), MAT.plain], [nrm(fr, 4), MAT.fir]], T[1], .9, true, [[lf.geo(), MAT.plain]]);
}
let lampPools, halo, lampPos; const _glareT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.1, 'rgba(255,255,255,.5)'); q.addColorStop(.35, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, false);
/* eng yaqin chiroqlar haqiqiy nur beradi */
const _lo = [];
function litLamps(x, z) { _lo.length = 0; for (let i = 0; i < lampPos.length; i += 3) { const d = hyp(lampPos[i] - x, lampPos[i + 2] - z); if (d < 95) _lo.push([d, i]); } _lo.sort((a, b) => a[0] - b[0]); const far = _lo[NL]?.[0] ?? 95; lit.uL.value.forEach((v, k) => { const o = _lo[k]; if (!o || nightK < .05) return v.set(0, -99, 0, 0); v.set(lampPos[o[1]], 7, lampPos[o[1] + 2], nightK * 190 * clamp((far - o[0]) / 9, 0, 1)); }); }
function buildLamps() {
  const b = new Batch(), gl = new Batch(); b.cyl(0, 0, 0, .07, .13, 7.5, 0x4a5357, 8).box(0, 7.4, 1.1, .1, .1, 2.4, 0x4a5357).box(0, 7.3, 2.3, .34, .14, .9, 0x4a5357); gl.box(0, 7.24, 2.3, .28, .06, .8, 0xffe2a8);
  const D = new THREE.Object3D(), M = [];
  const pt = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,130,.75)'); q.addColorStop(.4, 'rgba(255,190,110,.3)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false);
  const pg = new THREE.PlaneGeometry(22, 22); pg.rotateX(-Math.PI / 2); pg.translate(0, .13, 3); lampPools = { material: new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }) };
  lamps.forEach((l, i) => { D.position.set(l[0], 0, l[1]); D.rotation.y = Math.atan2(l[2], l[3]); D.updateMatrix(); M.push(D.matrix.clone()); col(l[0], l[1], .3, .3, 7); }); scatter([[b.geo(), MAT.plain]], M, .7); scatter([[gl.geo(), MAT.glow]], M, .9, false); scatter([[pg, lampPools.material]], M, .6, false);
  const hp = new Float32Array(lamps.length * 3); lamps.forEach((l, i) => { const a = Math.hypot(l[2], l[3]); hp.set([l[0] + l[2] / a * 2.3, 7.2, l[1] + l[3] / a * 2.3], i * 3); }); lampPos = hp; const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); halo = new THREE.Points(hg, new THREE.PointsMaterial({ map: _glareT, color: 0xffc27a, size: 5.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.frustumCulled = false; scene.add(halo);
}

/* ---------- Tog'lar, yer, osmon ---------- */
const mountMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
const land = new THREE.Group(), far = new THREE.Group();
function buildLand() {
  const g = new THREE.PlaneGeometry(4400, 4400, 8, 8); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, winter(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 }), 'ground')); m.position.y = -.05; m.receiveShadow = true; m.renderOrder = 2; /* yer oxirida: ustini yo'l va uylar yopgan joy hisoblanmaydi */ land.add(m); scene.add(land, far);
  const n = 260, rows = 9, P = [], C = [], I = [], c = new THREE.Color(), nz = (a, s) => Math.sin(a * 3 + s) * .5 + Math.sin(a * 7 + s * 2.1) * .28 + Math.sin(a * 17 + s * 3.7) * .16 + Math.sin(a * 41 + s * 1.3) * .08 + Math.sin(a * 83 + s) * .05;
  for (let L = 0; L < 2; L++) { const R = L ? 1750 : 2050, H = L ? 240 : 430, b0 = P.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, t = j / rows, top = H * (.62 + .38 * nz(a, L * 5 + 1)) * (.75 + .25 * Math.cos(a - 1.2)), wob = Math.sin(a * 60 + j * 1.7) * 10 + Math.sin(a * 131 + j) * 7; P.push(Math.cos(a) * (R + t * 160 + wob), top * t + (j && j < rows ? wob * .6 : 0) - 6, Math.sin(a) * (R + t * 160 + wob));
      const sh = .5 + .5 * Math.sin(a * 60 + j * 2.3 + Math.sin(a * 23) * 3); c.set(0xc4ccd8).lerp(_c.set(0x59606e), sh * .8 * (1 - t * .5)); if (t > .5 + .2 * sh) c.lerp(_c.set(0xffffff), .85); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mg.setIndex(I); mountMat.side = THREE.DoubleSide;
  mountMat.onBeforeCompile = s => { s.uniforms.haze = hazeU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform vec3 haze;').replace('#include <opaque_fragment>', 'outgoingLight=mix(haze,outgoingLight,smoothstep(-30.,230.,vH)*.86);\n#include <opaque_fragment>'); };
  const mm = new THREE.Mesh(mg, mountMat); mm.frustumCulled = false; far.add(mm);
}
const hazeU = { value: new THREE.Color() };
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, night: { value: 0 }, time: { value: 0 }, tNo: { value: NOI } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}', /* osmon eng oxirida, faqat ochiq qolgan joyga chiziladi */
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sunC;uniform float night,time;
  uniform sampler2D tNo;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float fbm(vec2 p){return texture2D(tNo,p*.021+.13).r*.72+texture2D(tNo,p*.083+.4).r*.28;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.6));float s=max(dot(v,sun),0.);
  c+=sunC*(pow(s,6.)*.22+pow(s,60.)*.5+smoothstep(.9995,.99985,s)*1.)*(1.-night)*.55;
  if(v.y>.015){vec2 p=v.xz/(v.y+.12);float k=fbm(p*1.1+time*.004);float cl=smoothstep(.46,.68,k)*smoothstep(.0,.16,v.y);float l=fbm(p*1.1+sun.xz*.18+time*.004);vec3 cc=mix(hor*1.05+sunC*.4*(1.-night*.93),mix(top,hor,.7)*.85,smoothstep(.45,.8,l));c=mix(c,cc,cl*.85);
  vec2 g=vec2(atan(v.z,v.x)*90.,v.y*150.);float st=step(.9965,h(floor(g)))*smoothstep(.45,.0,length(fract(g)-.5));c+=st*night*(1.-cl)*1.3;}c+=vec3(.06,.032,.014)*night*exp(-y*5.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
sky.frustumCulled = false; sky.renderOrder = 3; scene.add(sky);

const SOYA = MOBILE ? 48 : 75, sunL = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x6b6248, 1);
sunL.castShadow = true; sunL.shadow.mapSize.setScalar(MOBILE || ORTA ? 1024 : 2048); { const s = sunL.shadow.camera; s.left = s.bottom = -SOYA; s.right = s.top = SOYA; s.near = 10; s.far = 420; } sunL.shadow.bias = -.0004; sunL.shadow.normalBias = .06;
scene.add(sunL, sunL.target, hemi); scene.fog = new THREE.Fog(0xffffff, FOG0 * .28, FOG0);
/* soat: tepa, ufq, quyosh rangi, quyosh kuchi, atrof kuchi, tun darajasi */
const PAL = [[0, 0x14203c, 0x35415e, 0xa9bdf0, .85, .95, 1], [4.8, 0x1a2745, 0x3b4663, 0xa9bdf0, .85, .95, 1], [6.4, 0x4a6796, 0xd0a58c, 0xffb888, 1.15, 1.05, .45], [8, 0x3f74b8, 0xc0d6ea, 0xffe6c4, 2.1, 1.3, 0], [13, 0x3570bd, 0xbcd6ee, 0xfff3df, 2.5, 1.35, 0], [16.4, 0x3f72b2, 0xc8d6e2, 0xffe0b8, 2.1, 1.25, 0], [18, 0x4d5f92, 0xd2a08e, 0xffac7c, 1.3, 1.1, .3], [19.2, 0x2b3654, 0x6a6878, 0xb9b0c0, .85, .95, .8], [20.4, 0x14203c, 0x35415e, 0xa9bdf0, .85, .95, 1], [24, 0x14203c, 0x35415e, 0xa9bdf0, .85, .95, 1]];
const _a = new THREE.Color(), _b = new THREE.Color(), GLOWBASE = MAT.glow; let nightK = 0;
function setTime(t, px, pz) {
  land.position.set(Math.round(px / 50) * 50, 0, Math.round(pz / 50) * 50); far.position.set(px * .85 + 38, 0, pz * .85 + 100); sky.position.set(px, 0, pz);
  let i = 0; while (PAL[i + 1][0] < t) i++; const p = PAL[i], q = PAL[i + 1], k = (t - p[0]) / (q[0] - p[0]), mix = (o, n) => o.copy(_a.set(p[n])).lerp(_b.set(q[n]), k), num = n => lerp(p[n], q[n], k);
  mix(skyU.top.value, 1); mix(skyU.hor.value, 2); mix(skyU.sunC.value, 3); mix(sunL.color, 3); nightK = skyU.night.value = num(6); { const kun = 1 - nightK; sunL.intensity = num(4) * (1 + .55 * kun); hemi.intensity = num(5) * (.8 - .02 * kun); } /* kunduzi soya aniq ko'rinsin */
  hemi.color.copy(skyU.top.value).lerp(_a.set(0xffffff), .45); hemi.groundColor.copy(skyU.hor.value).multiplyScalar(.45); scene.fog.color.copy(skyU.hor.value).lerp(skyU.top.value, .12); hazeU.value.copy(skyU.hor.value);
  mountMat.color.copy(sunL.color).multiplyScalar(.12 + .3 * sunL.intensity).lerp(_a.set(0x0a0e18), nightK * .85);
  const a = (t - 6) / 12.8 * Math.PI, day = t > 5.6 && t < 19.4, s = skyU.sun.value; s.set(Math.cos(a), Math.sin(a) * .85, .42).normalize(); const L = day ? _v.set(s.x, Math.max(s.y, .2), s.z).normalize() : _v.set(.45, .75, -.4).normalize();
  const T = SOYA * 2 / 1024, sx = Math.round(px / T) * T, sz = Math.round(pz / T) * T; sunL.target.position.set(sx, 0, sz); sunL.position.set(sx + L.x * 200, L.y * 200, sz + L.z * 200);
  MAT.win.emissiveIntensity = nightK * 1.1; MAT.glow.color.setScalar(.55 + nightK * 2.2); MAT.lit.emissive.setRGB(1, .6, .27).multiplyScalar(nightK * .9); if (lampPools) lampPools.material.opacity = nightK * .3; if (halo) halo.material.opacity = nightK * .85; lit.uNight.value = nightK; carU.night.value = nightK; for (const m of signs) m.emissiveIntensity = .12 + nightK * .9;
}

let WSTAT = null;
async function buildWorld(foiz) {
  const Q = [landmarks, async () => { CURV = true; civics(); await osmBuildings(); CURV = false; }, minoralar, roads, busStops, oqsaroy, jomeMasjid, kokGumbaz, dorusSaodat, chorsu, choyxona, zapravka, supermarket, muzey, zooQur, avtosalon, sudBino, bozor, park, maqomPlaza, rayhon, navroz, uy, roadside, greens, () => { CURV = true; WSTAT = blockLots(); CURV = false; }, buildLand, buildTrees, buildLamps];
  for (let i = 0; i < Q.length; i++) { await Q[i](); foiz(i / Q.length); await nafas(); }
  for (const k in B) { await nafas(); if (B[k].p.length) split(B[k], MAT[k], !['road', 'mark', 'pave', 'glow', 'lit', 'glass', 'sgn'].includes(k), k === 'mark' ? .55 : 1); B[k] = null; }
  /* qatnov qismiga chiqib qolgan to'siqlar mashinani to'xtatmasin */
  const off = new Set(); for (const e of E) for (let d = 1; d < e.len; d += 2) for (const s of [-1, 1]) { const q = at(e, d, s * e.H / 2); for (const c of near(q[0], q[1])) if (c.h > .3 && !off.has(c) && inBox(c, q[0], q[1], .9)) off.add(c); }
  for (const c of off) c.h = -1; WSTAT.off = off.size;
}
