/* Zarar (pachoq, tirnalish, singan chiroq), drift va shina izlari */

/* ---------- Pachoq: har mashinada 5 ta urilish nuqtasi (x, y, z, chuqurlik), kuzov shader ichida eziladi ---------- */
const PACHOQ = 5, yangiPachoq = () => ({ value: Array.from({ length: PACHOQ }, () => new THREE.Vector4(0, .6, 0, 0)) });
const pachoqBor = c => !!c.m.uHt?.value.some(q => q.w > 0);
/* shader bilan bir xil hisob: raqam va chiroq yog'dusi ham kuzov bilan birga siljiydi */
const ezilish = (c, x, y, z) => { let s = 0; for (const h of c.m.uHt.value) { if (h.w <= 0) continue; const R = .34 + h.w * 2.1, d = Math.hypot(x - h.x, (y - h.y) * .8, z - h.z); s += h.w * sst(R, 0, d); } return s; };
function pachoq(c, wx, wz, v) { /* wx, wz: dunyo bo'yicha urilgan nuqta, v: urilish tezligi */
  if (!c.m.uHt || v < 3) return; const S = c.S, [fx, fz] = fwd(c.h), dx = wx - c.x, dz = wz - c.z, hw = S.W / 2;
  let x = clamp(dx * fz - dz * fx, -hw, hw), z = clamp(dx * fx + dz * fz, S.zR, S.zF); if (z > S.zF - .3) { z = S.zF - .03; x += (Math.random() - .5) * .5; } else if (z < S.zR + .3) { z = S.zR + .03; x += (Math.random() - .5) * .5; } else { x = Math.sign(x) * hw; z += (Math.random() - .5) * .3; } x = clamp(x, -hw, hw);
  const w = Math.min(.17, (v - 2) * .011), H = c.m.uHt.value; let q = H.find(h => h.w > 0 && Math.hypot(h.x - x, h.z - z) < .5) || H.find(h => h.w <= 0); if (!q) q = H.reduce((a, b) => b.w < a.w ? b : a); const old = Math.hypot(q.x - x, q.z - z) < .5 ? q.w : 0; if (old) q.w = Math.min(.24, old + w * .55); else q.set(x, rr(.5, .72), z, w);
  joyla(c); if (hyp(c.x - cam.position.x, c.z - cam.position.z) < 50) { const n = Math.min(MOBILE ? 5 : 12, v); for (let i = 0; i < n; i++) puffs.add1(wx, rr(.3, .8), wz, c.vx * .3 + rr(-2.5, 2.5), rr(.5, 2.6), c.vz * .3 + rr(-2.5, 2.5), rr(.3, .8), rr(.03, .07), i % 3 ? .12 : .7, i % 3 ? .85 : .25, i % 3 ? .15 : 1); if (v > 7) { SND.noise(.3, .35, 3800); SND.noise(.5, .2, 5200); } }
}
function joyla(c) { for (const p of c.m.plates || []) { const e = ezilish(c, 0, p.position.y, p.userData.z); p.position.z = p.userData.z - Math.sign(p.userData.z) * e; } c.m.glare?.forEach((g, i) => { const z = i ? c.S.zR : c.S.zF; g.forEach(q => { q.visible = ezilish(c, q.position.x, .7, z) < .045; }); }); }
function tozala(c) { if (!c.m.uHt) return; for (const h of c.m.uHt.value) h.w = 0; joyla(c); }

/* ---------- Drift: qo'l tormozi orqa g'ildirakni bo'shatadi, gaz sirpanishni ushlab turadi, teskari rul to'g'rilaydi ---------- */
const DRF = { m: 0, t: 0 };
function sirpan(c, vf, vs, th, st, hb, SHY, dt) { /* 0 yopishgan, 1 to'liq sirpanish */
  const v = Math.abs(vf), b = Math.atan2(Math.abs(vs), Math.max(v, .1)), yoq = hb && v > 4.5, dav = (c.sir || 0) > .25 && b > .1 && th > .15 && v > 4; const to = yoq ? 1 : dav ? .93 : 0;
  c.sir = ease(c.sir || 0, to, yoq ? 9 : dav ? 5 : SHY ? 2.6 : 1.5, dt); if (c.sir < .01) c.sir = 0; c.bet = b;
  if (c === P.car) { if (c.sir > .3 && b > .2 && v > 5) { DRF.m += v * dt; DRF.t = .7; } else if (DRF.m && (DRF.t -= dt) <= 0) { if (DRF.m > 18) toast(`Drift: ${Math.round(DRF.m)} metr`, ''); DRF.m = 0; } }
  return c.sir;
}

/* ---------- Shina izlari: qorda va yo'lda qoladigan ikki tasma, eng eskisi yangisiga almashadi ---------- */
const izlar = (() => { const n = MOBILE ? 500 : ORTA ? 900 : 2200, g = new THREE.BufferGeometry(), P3 = new Float32Array(n * 12), C4 = new Float32Array(n * 16), I = new Uint16Array(n * 6); for (let i = 0; i < n; i++) I.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6);
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('color', new THREE.BufferAttribute(C4, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; let k = 0, ch = false;
  o.quad = (a, b, al) => { const i = k++ % n; P3.set([...a, ...b], i * 12); for (let j = 0; j < 4; j++) C4.set([.035, .034, .036, j < 2 ? al[0] : al[1]], i * 16 + j * 4); ch = true; }; o.tick = () => { if (ch) { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; ch = false; } }; return o; })();
function izQoldir(c) { /* har .3 m da g'ildirak ostiga bo'lak qo'shiladi */
  const C = cam.position; if (Math.abs(c.x - C.x) > 60 || Math.abs(c.z - C.z) > 60 || c.type === 'bus') { c.iz = null; return; } const men = c === P.car, al = c.skid ? .62 : men ? .15 : 0; if (!al || Math.abs(c.v) + Math.abs(c.vx) < .5) { c.iz = null; return; }
  const [fx, fz] = fwd(c.h), S = c.S, vl = Math.hypot(c.vx, c.vz) || 1, ox = c.vz / vl * .085, oz = -c.vx / vl * .085, W = c.skid || !men ? [[-S.wb, 1], [-S.wb, -1]] : [[-S.wb, 1], [-S.wb, -1]], q = W.map(([z, s]) => { const x = s * (S.W / 2 - .12), X = c.x + fx * z + fz * x, Z = c.z + fz * z - fx * x; return [X + ox, .083, Z + oz, X - ox, .083, Z - oz]; });
  if (c.iz) { const p = c.iz.q[0], d = Math.hypot(q[0][0] - p[0], q[0][2] - p[2]); if (d < .3) return; if (d < 3) q.forEach((b, i) => izlar.quad(c.iz.q[i], b, [c.iz.al, al])); } c.iz = { q, al };
}
