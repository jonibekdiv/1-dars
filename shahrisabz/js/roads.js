/* Haqiqiy ko'chalar tarmog'i (OpenStreetMap asosida): tugun, qirra, masofa, marshrut va bo'sh joy hisobi */
const WX0 = -2140, WX1 = 2640, WZ0 = -2340, WZ1 = 3490, WW = WX1 - WX0, WH = WZ1 - WZ0;
const V = MAP.N, E = [], INC = V.map(() => []);
/* toifa: 0 mahalla ichi, 1 tuman ko'chasi, 2 katta ko'cha, 3 magistral. H yarim kenglik, VG yo'l chetidan uy devorigacha */
const HC = [3.3, 4.4, 5, 5], VG = [1.9, 4.3, 6.6, 6.6];
const SH = new Map(), SC = 40, sk = (i, j) => i * 4096 + j;
MAP.R.forEach(([a, b, c, o, nm, q], id) => {
  const p = [V[a]]; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]); p.push(V[b]);
  const e = { id, a, b, c, o, nm: MAP.names[nm], p, H: c === 3 && !o ? 5.6 : HC[c], V: VG[c], cum: [0], n: [], ta: 0, tb: 0, stops: [], sg: [null, null], lim: c === 3 && MAP.names[nm].startsWith('Ipak') ? 70 : 60 };
  const D = []; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = hyp(dx, dz) || .01; D.push([dx / l, dz / l]); e.cum.push(e.cum[i - 1] + l); }
  e.D = D; e.len = e.cum.at(-1);
  for (let i = 0; i < p.length; i++) { const u = D[Math.max(0, i - 1)], v = D[Math.min(D.length - 1, i)]; let mx = -(u[1] + v[1]), mz = u[0] + v[0]; const l = hyp(mx, mz) || 1; mx /= l; mz /= l; const k = 1 / Math.max(.55, -u[1] * mx + u[0] * mz); e.n.push([mx * k, mz * k]); }
  E.push(e); INC[a].push([id, 0]); INC[b].push([id, 1]);
  for (let i = 1; i < p.length; i++) { const x0 = Math.min(p[i][0], p[i - 1][0]) - 12, x1 = Math.max(p[i][0], p[i - 1][0]) + 12, z0 = Math.min(p[i][1], p[i - 1][1]) - 12, z1 = Math.max(p[i][1], p[i - 1][1]) + 12; for (let g = Math.floor((x0 - WX0) / SC) + 4; g <= Math.floor((x1 - WX0) / SC) + 4; g++) for (let h = Math.floor((z0 - WZ0) / SC) + 4; h <= Math.floor((z1 - WZ0) / SC) + 4; h++) { const k = sk(g, h); if (!SH.has(k)) SH.set(k, []); SH.get(k).push([e, i]); } }
});
/* qirradagi nuqta: d metr, off o'ngga siljish (a dan b ga qarab o'ng tomon) */
function at(e, d, off = 0) { const c = e.cum; let i = 1; while (i < c.length - 1 && c[i] < d) i++; const [dx, dz] = e.D[i - 1], t = d - c[i - 1], p = e.p[i - 1]; return [p[0] + dx * t - dz * off, p[1] + dz * t + dx * off, dx, dz]; }
const segD = (e, i, x, z) => { const p = e.p[i - 1], [dx, dz] = e.D[i - 1], l = e.cum[i] - e.cum[i - 1], t = clamp((x - p[0]) * dx + (z - p[1]) * dz, 0, l), px = p[0] + dx * t, pz = p[1] + dz * t; return [hyp(x - px, z - pz), px, pz, e.cum[i - 1] + t, Math.sign((x - px) * -dz + (z - pz) * dx) || 1]; };
/* eng yaqin yo'l */
function snap(x, z, minC = 0) { const gx = Math.floor((x - WX0) / SC) + 4, gz = Math.floor((z - WZ0) / SC) + 4; let b = null;
  for (let r = 0; r < 14; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; for (const [e, k] of SH.get(sk(gx + i, gz + j)) || []) { if (e.c < minC) continue; const s = segD(e, k, x, z); if (!b || s[0] < b.d) b = { d: s[0], x: s[1], z: s[2], t: s[3], side: s[4], e }; } } if (b && b.d < r * SC - 12) break; }
  return b; }
function onRoad(x, z, ex, m = 0) { for (const [e, k] of SH.get(sk(Math.floor((x - WX0) / SC) + 4, Math.floor((z - WZ0) / SC) + 4)) || []) if (e !== ex && segD(e, k, x, z)[0] < e.H + m) return e; return null; }
/* qo'sh yo'l: qarama-qarshi yo'nalish yonma-yon bo'lsa, o'qlar orasidagi masofa (haqiqiy ko'chalarda o'rtada tor ajratgich bor) */
function juft(e, d) { if (!e.o || e.c < 2) return 0; const q = at(e, d); let b = 0; for (const [f, k] of SH.get(sk(Math.floor((q[0] - WX0) / SC) + 4, Math.floor((q[1] - WZ0) / SC) + 4)) || []) { if (f === e || !f.o || f.c < 2) continue; const [dx, dz] = f.D[k - 1]; if (dx * q[2] + dz * q[3] > -.9) continue; const s = segD(f, k, q[0], q[1]), l = (s[1] - q[0]) * -q[3] + (s[2] - q[1]) * q[2]; if (l < -7 && l > -17 && Math.abs(s[0] + l) < .8 && (!b || -l < b)) b = -l; } return b; }
/* chorrahada yo'l chetlari kesishadigan joygacha qirqish */
INC.forEach((L, n) => {
  const A = L.map(([id, end]) => { const e = E[id], q = at(e, end ? e.len - Math.min(8, e.len / 2) : Math.min(8, e.len / 2)); return { id, end, e, a: Math.atan2(q[1] - V[n][1], q[0] - V[n][0]), t: L.length > 1 ? .4 : 0 }; }).sort((p, q) => p.a - q.a);
  if (A.length > 1) A.forEach((p, i) => { const q = A[(i + 1) % A.length]; let f = q.a - p.a; if (f <= 0) f += TAU; if (f > 2.9) return; const s = Math.sin(f), c = Math.cos(f); const R = Math.min(p.e.c, q.e.c) > 1 ? 7 : Math.max(p.e.c, q.e.c) > 0 ? 3.6 : 2.2; p.t = Math.max(p.t, Math.min(22, (q.e.H + p.e.H * c) / s + R)); q.t = Math.max(q.t, Math.min(22, (p.e.H + q.e.H * c) / s + R)); }); /* R: burchakdagi bordyur radiusi */
  for (const p of A) { p.t = Math.min(p.t, p.e.len * .46); if (p.end) p.e.tb = p.t; else p.e.ta = p.t; } L.fan = A;
});
/* svetoforli chorrahalar: magistrallar kesishuvi */
const XR = [], APP = [];
for (let n = 0; n < V.length; n++) { const [vx, vz] = V[n]; if (INC[n].filter(([id]) => E[id].c > 1).length < 3 || XR.some(q => hyp(q[0] - vx, q[1] - vz) < 90)) continue;
  let N = V.map((_, i) => i).filter(i => hyp(V[i][0] - vx, V[i][1] - vz) < 30 && INC[i].some(([id]) => E[id].c > 1)), x = 0, z = 0; for (const i of N) { x += V[i][0] / N.length; z += V[i][1] / N.length; }
  const k = XR.length, R = 32, ins = i => hyp(V[i][0] - x, V[i][1] - z) < R, L = []; let ax = null; N = V.map((_, i) => i).filter(ins);
  for (const i of N) for (const [id, end] of INC[i]) { const e = E[id]; if (e.c < 1 || (!end && e.o) || ins(end ? e.a : e.b)) continue; const sd = end ? e.len - e.tb - 5 : e.ta + 5; if (sd < 1 || sd > e.len - 1) continue; const [px, pz, dx, dz] = at(e, sd), s = end ? 1 : -1, d = [dx * s, dz * s]; if (e.c > 1) ax ||= d; L.push({ e, end, k, d, x: px, z: pz, dx: d[0], dz: d[1], H: e.H, sd }); }
  if (!ax) continue; for (const a of L) a.vert = Math.abs(a.d[0] * ax[0] + a.d[1] * ax[1]) > .7; const M = L.filter(a => a.e.c > 1); if (M.length < 3 || !M.some(a => a.vert) || !M.some(a => !a.vert)) continue;
  XR.push([x, z]); for (const a of L) { a.e.sg[a.end] = { k, vert: a.vert, sd: a.sd }; APP.push(a); } }
const sigCol = (k, vert) => { const p = (now + k % 2 * 13) % 26, q = vert ? p : (p + 13) % 26; return q < 10 ? 2 : q < 13 ? 1 : 0; }; /* 0 qizil, 1 sariq, 2 yashil */
/* tezlik kameralari: [x, z] nuqtaga eng yaqin magistral */
const CAMS = [[545, -560], [500, 60], [494, 420], [532, 980], [250, 1590], [-150, -180], [-745, 300], [-700, 1250], [800, 300], [540, -1300], [1500, 560], [-1400, 700], [-1330, 1500], [-1480, 2700], [-600, -1000], [1500, -250], [-900, 2390], [1300, 2200]].map(([x, z]) => { const s = snap(x, z, 2), q = at(s.e, s.t); return { x: s.x, z: s.z, dx: q[2], dz: q[3], e: s.e, lim: s.e.lim, H: s.e.H }; });

/* ---------- Marshrut (Deykstra, bir tomonlama ko'chalarni hisobga oladi) ---------- */
function cut(e, d0, d1) { const r = [], q = d => { const p = at(e, d); return [p[0], p[1]]; }; r.push(q(d0)); if (d1 >= d0) { for (let i = 1; i < e.cum.length - 1; i++) if (e.cum[i] > d0 + .5 && e.cum[i] < d1 - .5) r.push(e.p[i]); } else for (let i = e.cum.length - 2; i > 0; i--) if (e.cum[i] < d0 - .5 && e.cum[i] > d1 + .5) r.push(e.p[i]); r.push(q(d1)); return r; }
function route(ax, az, bx, bz) {
  if (hyp(ax - bx, az - bz) < 26) return [[ax, az], [bx, bz]]; const a = snap(ax, az), b = snap(bx, bz), st = a.d < 6 ? [] : [[ax, az]], en = b.d < 4 ? [] : [[bx, bz]];
  if (a.e === b.e && (!a.e.o || b.t >= a.t)) return [...st, ...cut(a.e, a.t, b.t), ...en];
  const D = new Float64Array(V.length).fill(1e9), Q = new Array(V.length).fill(null), done = new Uint8Array(V.length), H = []; const add = (n, d, from) => { if (d < D[n]) { D[n] = d; Q[n] = from; let i = H.length; H.push([d, n]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p; } } };
  add(a.e.b, a.e.len - a.t, null); if (!a.e.o) add(a.e.a, a.t, null); let best = 1e9, last = null;
  while (H.length) { const [d, n] = H[0], T = H.pop(); if (H.length) { H[0] = T; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; const t = H[c]; H[c] = H[i]; H[i] = t; i = c; } } if (done[n]) continue; done[n] = 1; if (d >= best) break;
    if (n === b.e.a && d + b.t < best) { best = d + b.t; last = [n, 0]; } if (n === b.e.b && !b.e.o && d + b.e.len - b.t < best) { best = d + b.e.len - b.t; last = [n, 1]; }
    for (const [id, end] of INC[n]) { const e = E[id]; if (end && e.o) continue; add(end ? e.a : e.b, d + e.len * [1.35, 1.12, 1, 1][e.c], [n, id, end]); } }
  if (!last) return [[ax, az], [bx, bz]]; const mid = []; let n = last[0], f; while ((f = Q[n])) { const e = E[f[1]]; mid.unshift(...(f[2] ? cut(e, e.len, 0) : cut(e, 0, e.len))); n = f[0]; }
  return [...st, ...cut(a.e, a.t, n === a.e.b ? a.e.len : 0), ...mid, ...(last[1] ? cut(b.e, b.e.len, b.t) : cut(b.e, 0, b.t)), ...en]; }

/* ---------- Bo'sh joylar to'ri (2 m) ---------- */
const OW = Math.ceil(WW / 2), OH = Math.ceil(WH / 2), occ = new Uint8Array(OW * OH);
const oc = (x, z) => { const i = Math.floor((x - WX0) / 2), j = Math.floor((z - WZ0) / 2); return i < 0 || j < 0 || i >= OW || j >= OH ? -1 : j * OW + i; };
function eachIn(x, z, w, d, r, fn) { const c = Math.cos(r), s = Math.sin(r), nx = Math.ceil(w / 1.7), nz = Math.ceil(d / 1.7); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const lx = -w / 2 + w * i / nx, lz = -d / 2 + d * j / nz; if (fn(oc(x + lx * c + lz * s, z - lx * s + lz * c)) === false) return false; } return true; }
const free = (x, z, w, d, r) => eachIn(x, z, w, d, r, k => k >= 0 && !occ[k]), fill = (x, z, w, d, r = 0, v = 3) => eachIn(x, z, w, d, r, k => { if (k >= 0 && (v !== 4 || !occ[k])) occ[k] = v; });
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
function box4(p) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; }
function fillPoly(p, v) { const [a, b, c, d] = box4(p); for (let x = a; x <= b; x += 2) for (let z = c; z <= d; z += 2) if (inPoly(p, x, z)) { const k = oc(x, z); if (k >= 0 && (v !== 4 || !occ[k])) occ[k] = v; } }
/* yo'l yoqasidagi bo'sh uchastka: old tomoni (+z) yo'lga qaragan */
function lotAt(e, d, side, W, D, extra = 0) { const q = at(e, d, side * (e.H + e.V + D / 2 + extra)), nx = -q[3] * side, nz = q[2] * side; return { x: q[0], z: q[1], r: Math.atan2(-nx, -nz), e, d, side }; }
function lotNear(x, z, W, D, minC = 1, maxC = 3) { let b = null; for (const e of E) { if (e.c < minC || e.c > maxC || e.len < 12 || hyp(e.p[0][0] - x, e.p[0][1] - z) > 420 + e.len) continue; for (let d = e.ta + 3; d <= e.len - e.tb - 3; d += 4) for (const s of [-1, 1]) { const L = lotAt(e, d, s, W, D), q = hyp(L.x - x, L.z - z); if ((!b || q < b.q) && eachIn(L.x, L.z, W, D, L.r, k => k >= 0 && occ[k] !== 1 && occ[k] !== 3)) b = { ...L, q }; } } if (!b || b.q > 420) return null; fill(b.x, b.z, b.W = W, b.D = D, b.r); return b; }
const loc = (T, x, z) => { x *= T.k || 1; z *= T.k || 1; const c = Math.cos(T.r), s = Math.sin(T.r); return [T.x + x * c + z * s, T.z - x * s + z * c]; };
E.forEach(e => { for (let d = 0; d <= e.len; d += 1.5) for (let o = -e.H - e.V; o <= e.H + e.V; o += 1.5) { const p = at(e, d, o), k = oc(p[0], p[1]); if (k >= 0) occ[k] = Math.abs(o) <= e.H + .5 ? 1 : occ[k] || 2; } });
