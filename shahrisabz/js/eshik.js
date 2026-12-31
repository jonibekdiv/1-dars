/* Mashinaga o'tirish va tushish: ochiladigan eshik, gavdaning o'rindiqqa ko'chishi, kuzovning prujinada tebranishi */

/* ---------- Eshik ---------- */
/* eshik o'rni: z oralig'i, pastki chizig'i, tepa chetidan to'rt nuqta */
function eshikJoy(S, rear) { const f = shape(S), van = S.key === 'damas', y0 = S.sill + .07, z1 = rear ? S.zB : S.ws[0] - (van ? .12 : .14), z0 = rear ? (van ? -.7 : -S.wb + .12) : S.zB; return { z0, z1, y0, top: [0, 1, 2, 3].map(i => f.edge(lerp(z0, z1, i / 3)) - .012), x: f.sideX(z1, .6) }; }
function eshikOch(c, side, rear) {
  if (c.dr) { if (c.dr.side === side && c.dr.rear === rear) { c.dr.to = c.dr.max; return c.dr; } eshikYop(c); }
  const S = c.S, m = c.m, G = carGeos[c.type], J = eshikJoy(S, rear), g = new THREE.Group(), in1 = new THREE.Group(), van = S.key === 'damas' && rear; g.position.set(side * J.x, 0, J.z1); in1.position.set(-side * J.x, 0, -J.z1); g.add(in1);
  const U = u => { u.uDr.value.set(J.z0, J.z1, J.y0, side); u.uDt.value.set(...J.top); u.uDw.value.set(S.wb, S.wr); }, mats = [0, 1].map(k => { const t = carMat(c.type, m.mats[k].color.getHex(), c.deco, k); U(t.u); if (m.uHt) t.u.uHt = m.uHt; t.u.uDm.value = 2; t.u.uSn.value = c.sn; const q = new THREE.Mesh(G.b, t); q.castShadow = !k; if (k) q.renderOrder = 2; in1.add(q); U(m.mats[k].u); m.mats[k].u.uDm.value = 1; return t; });
  { /* ichki qoplama, tutqich va cho'ntak */ const b = new Batch(), k = BASE, f = shape(S), za = rear ? Math.max(J.z0, -S.wb + S.wr + .14) : J.z0, zm = (za + J.z1) / 2, L = J.z1 - za - .07, yb = f.belt(zm), x = side * (f.sideX(zm, .7) - .075); BASE = new THREE.Matrix4(); b.box(x, J.y0 + .03, zm, .05, yb - J.y0 - .05, L, 0x2b2e34).box(x - side * .045, yb - .2, zm - .05, .05, .05, L * .55, 0x17191d).box(x - side * .04, J.y0 + .07, zm, .05, .13, L * .7, 0x1d2025).box(x - side * .035, yb - .1, J.z1 - .25, .02, .03, .11, 0xb4b8be); BASE = k; const q = new THREE.Mesh(b.geo(), intM); in1.add(q); }
  /* old eshikda ko'zgu ham birga aylanadi */
  const old = []; if (!rear && G.x.mir) m.near.children.forEach(q => { const i = G.x.indexOf(q.geometry); if (i < 0) return; const [a, n] = G.x.mir[i][side]; if (!n) return; const src = q.geometry, ix = src.index.array, part = L => { const h = new THREE.BufferGeometry(); for (const k in src.attributes) h.setAttribute(k, src.attributes[k]); h.setIndex(L); return h; }, w = new THREE.Mesh(part(Array.from(ix.slice(a, a + n))), q.material); w.castShadow = true; in1.add(w); old.push([q, src]); q.geometry = part([...ix.slice(0, a), ...ix.slice(a + n)]); });
  if (m.live) { old.push([m.live, m.live.geometry]); m.live.geometry = liveGeo(c.type, J, side, 0); const q = new THREE.Mesh(liveGeo(c.type, J, side, 1), m.live.material); q.receiveShadow = true; in1.add(q); }
  m.near.add(g); if (m.glbOn) g.visible = false; c.dr = { g, mats, old, side, rear, van, a: 0, v: 0, max: van ? .95 : rear ? 1.05 : 1.12, to: van ? .95 : rear ? 1.05 : 1.12, len: J.z1 - J.z0 }; SND.noise(.05, .22, 1900); SND.noise(.11, .14, 520); return c.dr; }
function eshikYop(c) { const d = c.dr; if (!d) return; for (const [q, g] of d.old) { q.geometry.dispose(); q.geometry = g; } c.m.near.remove(d.g); d.g.traverse(o => { if (o.isMesh && o.geometry !== carGeos[c.type].b) o.geometry.dispose(); }); for (const t of d.mats) t.dispose(); for (const k of [0, 1]) c.m.mats[k].u.uDm.value = 0; c.dr = null; }
/* oshiq-moshiq fizikasi: qo'l kuchi, ishqalanish, chekka to'xtatgich, mashina tezlanishi va qulfning taqillashi */
function eshikTick(c, dt, acc) { const d = c.dr; if (!d) return; for (let n = Math.ceil(dt * 90) || 1, h = dt / n; n--;) {
  const yop = d.to < .01, f = yop ? -9 - 5 * (1 - d.a) : (d.to - d.a) * 42; d.v += (f - d.v * (yop ? 1.2 : 7.5) + (d.van ? 0 : clamp(acc, -9, 9) * -.5 * Math.cos(d.a))) * h; d.a += d.v * h;
  if (d.a > d.max) { d.a = d.max; if (d.v > .6) { turtki(c, d.side * -.05, 0, 0); SND.noise(.05, .08, 420); } d.v *= -.25; }
  if (d.a <= 0) { d.a = 0; if (yop) { const k = clamp(Math.abs(d.v) / 5, .35, 1); SND.noise(.13, .5 * k, 190); SND.noise(.05, .25 * k, 1300); turtki(c, d.side * .17 * k, 0, -.05 * k); eshikYop(c); return; } d.v = Math.abs(d.v) * .3; } }
  if (d.van) { d.g.position.z = shiftZ(c, d) - d.a; d.g.position.x = d.side * (eshikJoy(c.S, true).x + Math.min(.075, d.a * .5)); } else d.g.rotation.y = -d.side * d.a; }
const shiftZ = (c, d) => d.z0 ??= d.g.position.z;

/* ---------- Osma: kuzov to'rtta prujina ustida og'adi, sho'ng'iydi va cho'kadi ---------- */
const turtki = (c, roll, pit, y) => { c.rv = (c.rv || 0) + roll; c.pvv = (c.pvv || 0) + pit; c.yv = (c.yv || 0) + y; };
function osma(c, dt, acc, yr) { if (dt <= 0) return; const soft = c.S.H > 1.6 ? 1.25 : c.S.top > 60 ? .62 : 1, van = c.type === 'bus' ? .5 : 1, L = c.load || [0, 0, 0], tr = clamp(yr * c.v * .0062 * soft * van, -.085, .085) + L[0], tp = clamp(-acc * .0052 * soft * van, -.05, .06) + L[1], ty = L[2]; c.sy ??= 0; c.rv ||= 0; c.pvv ||= 0; c.yv ||= 0;
  for (let n = Math.ceil(dt * 90) || 1, h = Math.min(dt, .1) / n; n--;) { c.rv += ((tr - c.roll) * 95 - c.rv * 5.2) * h; c.roll += c.rv * h; c.pvv += ((tp - c.pit) * 115 - c.pvv * 6) * h; c.pit += c.pvv * h; c.yv += ((ty - c.sy) * 150 - c.yv * 6.5) * h; c.sy += c.yv * h; }
  c.roll = clamp(c.roll, -.13, .13); c.pit = clamp(c.pit, -.09, .09); c.sy = clamp(c.sy, -.08, .07); }
/* o'tirganlar og'irligi: haydovchi chapda (+x), orqadagi yo'lovchi o'ngda */
function yuk(c) { let r = 0, p = 0, y = 0; if (c.mode === 'player' || c.drv) { r -= .009; p += .001; y -= .011; } if (c.pax) { r += .008; p -= .005; y -= .011; } c.load = [r, p, y]; }

/* ---------- O'tirish va tushish harakati ---------- */
const _h1 = new THREE.Vector3(), local = (c, x, y, z) => { const [fx, fz] = fwd(c.h); return [c.x + fx * z + fz * x, y, c.z + fz * z - fx * x]; };
const orindiq = (S, pl) => [pl === 'd' ? S.W * .22 : pl === 'p' ? -S.W * .22 : -S.W * .2, SEAT + .235 + S.dy + .075, seatZ(S) - .07 - (pl === 'b' ? .86 : 0)];
/* eshik oldida turadigan nuqta */
const oldi = (c, side, rear) => { const S = c.S; return local(c, side * (S.W / 2 + .52), 0, rear ? (S.two ? S.zB - .5 : -S.wb + .28) : S.zB - .12); };
const bosh = (c, side, rear) => { const q = oldi(c, side, rear), o = { x: q[0], z: q[2] }; pushOut(o, .28); return hyp(o.x - q[0], o.z - q[2]) < .3; };
/* k: 0 tik turibdi, 1 o'rindiqda. Son suyagi yo'l bo'ylab, gavda egilib kiradi */
function gavda(a, k) { const { h, c, side, rear, pl } = a, e = k * k * (3 - 2 * k), Q = oldi(c, side, rear), T = orindiq(c.S, pl), clip = h.female ? 'fsit' : 'sit'; h.t += .016;
  pose(h, h.female ? 'fidle' : 'idle', h.t); if (e > .001) pose(h, clip, 2, e); flush(h); const h0 = a.in ? a.h0 : c.h + side * .5; h.rotation.y = h0 + angDiff(c.h, h0) * clamp(e * 1.5, 0, 1); h.position.set(Q[0], .06, Q[2]); h.updateMatrixWorld(true);
  const ax = [Math.cos(h.rotation.y), 0, -Math.sin(h.rotation.y)], eg = Math.sin(Math.min(1, k * 1.08) * Math.PI); for (const s of ['L', 'R']) { bend(h, s + '_Thigh', -.16 * e, ax); bend(h, s + '_Calf', -.62 * e, ax); } if (eg > .01) { bend(h, 'Spine', eg * .52, ax); bend(h, 'Neck', -eg * .2, ax); /* tashqi oyoq keyin kiradi */ const o = side > 0 ? 'L' : 'R'; bend(h, o + '_Thigh', eg * .3, ax); }
  const hip = h.bones[0].getWorldPosition(_h1), S = local(c, T[0], T[1] + (c.sy || 0), T[2]), y0 = hip.y, u = clamp(e, 0, 1), m = Math.min(1, u * 1.15); h.position.x += lerp(Q[0], S[0], m) - lerp(Q[0], hip.x, m); h.position.z += lerp(Q[2], S[2], m) - lerp(Q[2], hip.z, m); h.position.y += lerp(y0, S[1], Math.min(1, u * 1.3)) - y0; h.updateMatrixWorld(true); }
/* a: { h, c, side, rear, pl, in, ph, t }. Tugasa true qaytaradi */
function harakat(a, dt) { const { h, c, side, rear } = a; a.t += dt; const Q = oldi(c, side, rear);
  if (a.in) {
    if (a.ph === 0) { /* mashinani aylanib eshikka borish */ if (!a.way) { const [fx, fz] = fwd(c.h), dx = h.position.x - c.x, dz = h.position.z - c.z, lx = dx * fz - dz * fx, lz = dx * fx + dz * fz, w = c.S.W / 2 + .5; a.way = []; if (lx * side < w - .35) { const e = Math.abs(lz) < .3 ? 1 : Math.sign(lz), l = c.S.L / 2 + .5; if (lx * side < -.2 || Math.abs(lz) < l - .3) a.way.push(local(c, Math.sign(lx || -side) * Math.min(w, Math.max(Math.abs(lx), .3)), 0, e * l)); a.way.push(local(c, side * w, 0, e * l)); } a.way.push(Q); }
      const q = a.way[0], d = stepTo(h, q[0], q[2], a.v || 2.7, dt); if (d < .16 || a.t > 5) { a.way.shift(); if (!a.way.length || a.t > 5) { h.position.set(Q[0], .06, Q[2]); a.ph = 1; a.t = 0; a.y0 = h.rotation.y; } } return false; }
    if (a.ph === 1) { const y = Math.atan2(c.x - Q[0], c.z - Q[2]); h.rotation.y = a.y0 + angDiff(y, a.y0) * clamp(a.t / .22, 0, 1); gait(h, 0, dt); h.position.set(Q[0], .06, Q[2]); const J = eshikJoy(c.S, rear), hz = J.z0 + (rear ? .3 : .16), T = local(c, side * (J.x + .03), shape(c.S).belt(hz) - .1, hz); if (a.t > .14) { h.updateMatrixWorld(true); reach(h, side > 0 ? 'L' : 'R', _h1.set(...T).clone()); } if (a.t > .3 && !a.op) { a.op = 1; eshikOch(c, side, rear); } if (a.t > .74) { a.ph = 2; a.t = 0; a.h0 = h.rotation.y; } return false; }
    const k = Math.min(1, a.t / .95); gavda(a, k); if (k > .62 && !a.og) { a.og = 1; turtki(c, -side * .34, rear ? -.05 : .03, -.42); SND.noise(.12, .12, 300); } return k >= 1; }
  /* tushish */
  if (a.ph === 0) { eshikOch(c, side, rear); a.ph = 1; a.t = 0; gavda(a, 1); return false; }
  if (a.ph === 1) { gavda(a, 1); if (a.t > .42) { a.ph = 2; a.t = 0; } return false; }
  const k = 1 - Math.min(1, a.t / .85); gavda(a, k); if (k < .5 && !a.og) { a.og = 1; turtki(c, side * .26, 0, .4); SND.noise(.08, .1, 700); } if (k <= 0) { h.position.set(Q[0], .06, Q[2]); return true; } return false; }

/* ---------- O'yinchi ---------- */
function otir(c) { if (c.sal) return salonOch(c.type); if (c.locked) return toast('Qulflangan', c.locked); if (hyp(c.vx, c.vz) > 7) return toast("Mashina tez ketyapti", "To'xtashini kuting."); if (c.mode === 'traffic') c.stun = 9; const side = bosh(c, 1, false) || !bosh(c, -1, false) ? 1 : -1; c.vx = c.vz = 0; P.act = { h: body, c, side, rear: false, pl: 'd', in: true, ph: 0, t: 0 }; P.vx = P.vz = P.vy = 0; P.y = 0; }
function tush() { const c = P.car; if (Math.abs(c.v) > 6) return toast("Avval sekinlashing", ''); P.act = { h: body, c, in: false, ph: -1, t: 0, pl: 'd', rear: false }; }
function actTick(dt) { const a = P.act, c = a.c, tez = hits.has('KeyF') && a.t + a.ph > .25; hits.delete('KeyF'); if (c.mode === 'traffic') c.stun = 9; SND.engine(a.in ? 0 : Math.abs(c.v), 0, !a.in && a.ph < 1, false);
  if (a.in) { let tayyor = tez || !cars.includes(c); if (!tayyor) { const w = a.ph; tayyor = harakat(a, dt); if (w === 1 && a.ph === 2 && c.mode === 'traffic') haydovchiTush(c); } P.x = body.position.x; P.z = body.position.z; P.h = body.rotation.y; if (tayyor) { P.act = null; if (!cars.includes(c)) return ayt(); if (tez && !a.og) turtki(c, -a.side * .3, 0, -.35); enter(c); if (c.dr) c.dr.to = 0; motor(); } return; }
  if (a.ph < 0) { /* to'liq to'xtaguncha tormoz */ if (Math.abs(c.v) > .35) { drive(c, c.v > 0 ? -1 : 0, 0, true, dt); carVsCars(c); Object.assign(P, { x: c.x, z: c.z, vx: c.vx, vz: c.vz, h: c.h }); return; } c.vx = c.vz = c.v = 0; a.side = bosh(c, 1, false) || !bosh(c, -1, false) ? 1 : -1; a.ph = 0; a.t = 0; leave(); body.visible = true; }
  const tayyor = tez || harakat(a, dt); if (tayyor) { const q = { x: oldi(c, a.side, false)[0], z: oldi(c, a.side, false)[2] }; pushOut(q, .34); body.position.set(q.x, .06, q.z); ayt(); if (c.dr) c.dr.to = 0; P.act = null; } P.x = body.position.x; P.z = body.position.z; P.h = body.rotation.y; }
function ayt() { P.x = body.position.x; P.z = body.position.z; P.y = P.vy = P.vx = P.vz = 0; P.h = body.rotation.y; body.root.rotation.x = 0; body.position.y = .06; }
const motor = () => { SND.noise(.5, .12, 240); SND.tone(58, .55, .16, 'sawtooth'); };
function haydovchiTush(c) { const o = human({ who: MEN[Math.floor(Math.random() * 7)] }), q = local(c, c.S.W / 2 + 1.5, 0, -1.3), sn = snap(c.x, c.z); setDriver(c); const sd = quruq(...yolak(sn.e, sn.t, sn.side)) ? sn.side : -sn.side; peds.push({ h: o, sp: 1.5, x: q[0], z: q[2], fall: 0, off: 0, e: sn.e, t: sn.t, dir: 1, sd, via: [yolak(sn.e, sn.t, sd)], zb: 1 }); c.haydalgan = 1; }
