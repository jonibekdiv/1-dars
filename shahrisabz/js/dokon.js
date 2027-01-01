/* Avtosalon: har mashinaning rasmli kartasi, bepul sinov haydovi va sotib olish.
   Rasmlar rasm/avto/<tur>.webp, asbob/studiya.js yasaydi. Sinov mashinasi alohida turadi: garaj, pul va saqlangan o'yin o'zgarmaydi. */
const SINOV = 180; let SNV = null, dFil = 'hammasi'; /* SNV: { c, tur, t, x, z, h } */
const DFIL = [['hammasi', 'Hammasi'], ['comfort', 'Comfort'], ['biznes', 'Biznes'], ['drift', 'Drift'], ['meniki', 'Meniki']];
const dRoy = () => [...(EGA ? [EGAM] : []), ['nexia', 0, 0, 0xf4f4f1], ...AUTO], dBor = t => S.garage.includes(t);
const dMos = ([t, , k]) => dFil === 'hammasi' || (dFil === 'meniki' ? dBor(t) : dFil === 'drift' ? DRIFT.includes(t) : KL[k].toLowerCase() === dFil && !DRIFT.includes(t));
const dEl = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function salonOch(tur) { if (P.sud || P.act || P.rd || P.ride) return; if (SNV) return toast('Sinov haydovi ketyapti', "Avval mashinani qaytaring."); state = 'shop'; document.exitPointerLock?.(); for (const k in K) K[k] = 0; if (tur) dFil = 'hammasi'; $('avto').hidden = false; salonChiz(tur); }
function salonYop() { $('avto').hidden = true; if (state === 'shop') state = 'play'; }
function salonChiz(tur) {
  $('avPul').textContent = fmt(S.money) + " so'm";
  $('avFil').replaceChildren(...DFIL.map(([k, n]) => { const b = dEl('button', '', n); b.setAttribute('aria-pressed', dFil === k); b.onclick = () => { dFil = k; salonChiz(); $('avRoy').scrollTop = 0; }; return b; }));
  const L = dRoy(), eT = Math.max(...L.map(q => CARS[q[0]].top)), eA = Math.min(...L.map(q => CARS[q[0]].hq?.s || 99)); let mos;
  $('avRoy').replaceChildren(...L.filter(dMos).map(q => { const [t, narx, k] = q, C = CARS[t], bor = dBor(t), li = dEl('li', S.car === t ? 'hoz' : ''), im = dEl('img');
    im.loading = 'lazy'; im.decoding = 'async'; im.width = 640; im.height = 360; im.alt = C.name; im.src = `rasm/avto/${t}.webp`;
    const bar = (n, v, s) => { const d = dEl('div', 'dx'), u = dEl('u'), i = dEl('i'); i.style.width = Math.round(v * 100) + '%'; u.append(i); d.append(dEl('span', '', n), u, dEl('b', '', s)); return d; };
    const pas = dEl('div', 'db'), sin = dEl('button', 'sin', "Sinab ko'rish"), ol = dEl('button', 'ol', S.car === t ? 'Haydayapsiz' : bor ? 'Tanlash' : 'Sotib olish'); ol.disabled = S.car === t || !bor && narx > S.money; sin.onclick = () => sinovOl(q);
    ol.onclick = () => { if (!bor && !ol.classList.contains('ishon')) { for (const b of document.querySelectorAll('#avRoy .ishon')) { b.classList.remove('ishon'); b.textContent = 'Sotib olish'; } ol.classList.add('ishon'); ol.textContent = 'Tasdiqlaysizmi?'; return; } mashinaOl(q); }; pas.append(sin, ol);
    const ma = dEl('div', 'dm'), sar = dEl('div', 'ds'); sar.append(dEl('h3', '', C.name), dEl('em', '', DRIFT.includes(t) ? 'Drift' : KL[k]));
    ma.append(sar, bar('Tezlik', C.top / eT, Math.round(C.top * 3.6) + ' km/soat'), bar('0–100', C.hq ? (eA / C.hq.s) ** .6 : .1, C.hq ? String(C.hq.s).replace('.', ',') + ' s' : ''), dEl('strong', '', bor ? 'Sizniki' : fmt(narx) + " so'm"), dEl('small', '', !bor && narx > S.money ? `Yana ${fmt(narx - S.money)} so'm kerak` : '')); li.append(im, ma, pas); if (t === tur) { li.classList.add('tan'); mos = li; } return li; }));
  if (!$('avRoy').children.length) $('avRoy').append(dEl('li', 'bosh', "Bu bo'limda mashina yo'q."));
  if (dFil === 'meniki' && !EGA) { const li = dEl('li', 'hav'), i = dEl('input'), b = dEl('button', 'sin', 'Ochish'); i.placeholder = 'Shaxsiy havola'; i.setAttribute('aria-label', 'Shaxsiy havola'); b.onclick = () => { const m = /[#&]ega=([\w-]{40,50})/.exec(i.value); if (!m) return i.focus(); try { localStorage.setItem('sh-ega', m[1]); } catch { } save(); location.reload(); }; li.append(dEl('p', '', "Shaxsiy mashina havolangiz bo'lsa, shu yerga qo'ying."), i, b); $('avRoy').append(li); }
  mos?.scrollIntoView({ block: 'center' });
}
function mashinaOl([t, narx, k]) { const bor = dBor(t); if (!bor && narx > S.money) return; if (mission) { salonYop(); return toast('Avval buyurtmani tugating', ''); }
  if (!bor) { S.money -= narx; S.garage.push(t); } S.car = t; if (hyp(P.x - SALON[0], P.z - SALON[1]) < 60) { const q = loc(LOT.salon, -14, 12); Object.assign(own, { x: q[0], z: q[1], h: LOT.salon.r }); }
  egaBosh(); upgrade(); SND.coin(); save(); salonYop(); hud(); toast(CARS[t].name, bor ? 'Mashina tayyor.' : k ? `Sizniki! Endi ${KL[k]} buyurtmalar ham keladi.` : 'Sizniki! Taksi tayyor.'); }
function sinovOl([t, , , rang]) { if (mission) { salonYop(); return toast('Avval buyurtmani tugating', "Keyin bemalol sinab ko'rasiz."); } if (S.wanted) { salonYop(); return toast('YPX sizni qidiryapti', 'Avval qutuling.'); }
  salonYop(); if (offer) closeOffer(); if (P.car) { const c = P.car; c.v = c.vx = c.vz = 0; leave(); }
  const J = [-14, -9, -19, -4, 1, 6].map(x => loc(LOT.salon, x, 12)).concat([20, 28, 36].map(z => loc(LOT.salon, -14, z))), q = J.find(q => !cars.some(c => hyp(c.x - q[0], c.z - q[1]) < 4.2)) || J[0];
  SNV = { tur: t, t: SINOV, x: P.x, z: P.z, h: P.h }; const c = SNV.c = addCar(t, rang, q[0], q[1], LOT.salon.r, 'parked', ''); c.fuel = 1; c.sn = 0; c.sinov = 1; raqamQoy(c.m, t === EGAM[0] ? EGAR : 'A 777 AA');
  P.x = q[0]; P.z = q[1]; enter(c); motor(); $('sinov').hidden = false; $('snN').textContent = c.S.name; toast("Sinov haydovi, bepul", "3 daqiqa haydab ko'ring."); }
function sinovTugat(och = true) { if (!SNV) return; const { c, tur, x, z, h } = SNV; SNV = null; $('sinov').hidden = true; if (P.act?.c === c) { P.act = null; P.car = P.car === c ? c : null; }
  if (P.car === c) { c.v = c.vx = c.vz = 0; leave(); } if (c.dr) eshikYop(c); scene.remove(c.m); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1);
  Object.assign(P, { x, z, h, y: 0, vx: 0, vz: 0, vy: 0 }); body.visible = true; body.position.set(x, .06, z); body.rotation.y = h; yaw = h + Math.PI; waitM = 8; if (och) salonOch(tur); }
function sinovTick(dt) { if (!SNV) return; waitM = Math.max(waitM, 6); if (P.sud) return; SNV.t -= dt; const s = Math.max(0, Math.ceil(SNV.t)), m = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if ($('snT').textContent !== m) $('snT').textContent = m; if (SNV.t <= 0) sinovTugat(); }
/* egasining M5 i boshqa mashina haydalayotganda ham Maqom Plaza oldida turadi */
let egaQ = null; function egaBosh() { if (egaQ && P.car !== egaQ) { scene.remove(egaQ.m); const i = cars.indexOf(egaQ); if (i >= 0) cars.splice(i, 1); egaQ = null; } if (!EGA || S.car === EGAM[0] || egaQ) return; egaQ = addCar(EGAM[0], EGAM[3], 507.2, -303.6, 2.2, 'parked', ''); egaQ.sn = 0; egaQ.fuel = 1; raqamQoy(egaQ.m, EGAR); }
$('avX').onclick = salonYop; $('snQ').onclick = () => { if (state === 'play' && !P.sud) sinovTugat(); }; $('bAvto').onclick = () => { if (state === 'pause') { pause(false); salonOch(); } };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('avto').hidden) salonYop(); });
addEventListener('hashchange', () => { if (/[#&]ega=[\w-]{40,50}/.test(location.hash)) { if (state !== 'title') save(); location.reload(); } }); /* shaxsiy havola ochiq sahifaga qo'yilsa ham ishlaydi */
