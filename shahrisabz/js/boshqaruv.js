/* Sozlamalar, ekrandagi boshqaruv (strelka, rul, joystik, qiyshaytirish) va asboblar paneli. OPT js/util.js da o'qiladi */

/* ---------- Rul turlari ---------- */
let rulX = 0, ekran = false; /* rulX: -1 chap, 1 o'ng */
const RUL = { id: null, a: 0, q: 0, t: 0, sen: false };
function rulTick(dt) { if (OPT.rul === 'rul' && RUL.id == null && RUL.a) { RUL.a *= Math.exp(-9 * dt); if (Math.abs(RUL.a) < .01) RUL.a = 0; rulX = kuch(RUL.a / 1.75); RUL.el.style.transform = `rotate(${RUL.a}rad)`; }
  else if (OPT.kompyuter === 'sichqon' && !ekran && P.car && rulX) { rulX *= Math.exp(-.9 * dt); if (Math.abs(rulX) < .004) rulX = 0; } }
const kuch = x => clamp(x * OPT.sez, -1, 1);
function rulNol() { rulX = 0; RUL.a = 0; RUL.id = null; if (RUL.el) RUL.el.style.transform = ''; for (const b of document.querySelectorAll('#touch button.dn')) if (b.id !== 'tRun') { rel(b.dataset.k); b.classList.remove('dn'); } }
/* telefon qiyaligi: yer tortish yo'nalishining ekrandagi og'ishi */
function qiya(e) { if (e.beta == null) return; RUL.sen = true; if (OPT.rul !== 'qiya' || !ekran) return; const r = Math.PI / 180, b = e.beta * r, g = e.gamma * r, ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), t = (screen.orientation?.angle ?? window.orientation ?? 0) * r, a = Math.asin(clamp(-(ux * Math.cos(t) - uy * Math.sin(t)), -1, 1)), k = Math.max(0, Math.abs(a) - .035) * Math.sign(a); rulX = kuch(k / .5); }
async function qiyaYoq() { try { const D = window.DeviceOrientationEvent; if (D?.requestPermission && await D.requestPermission() !== 'granted') throw 0; if (!RUL.on) { RUL.on = 1; addEventListener('deviceorientation', qiya); } await new Promise(r => setTimeout(r, 1200)); if (!RUL.sen) throw 0; } catch { if (OPT.rul !== 'qiya') return; ozgar('rul', 'strelka'); toast('Qiyshaytirish ishlamadi', 'Qurilma sezgichi topilmadi yoki ruxsat berilmadi. Strelkalar yoqildi.'); } }

/* ---------- Sozlamalar ro'yxati ---------- */
const IK = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, FOIZ = v => Math.round(v * 100) + '%';
const SOZ = [
  ['Boshqaruv', IK('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M3.500 11h6M14.500 11h6M12 14.500V21"/>'), () => [
    ['tan', 'rul', 'Rul turi', 'Telefon va sensorli ekranda', [['strelka', 'Strelkalar'], ['rul', 'Aylanma rul'], ['joystik', 'Joystik'], ['qiya', 'Qiyshaytirish']]],
    ['tan', 'kompyuter', 'Kompyuterda rul', 'Sichqoncha tanlansa, mashina sichqoncha bilan buriladi', [['klav', 'Klaviatura'], ['sichqon', 'Sichqoncha']]],
    ['sur', 'sez', 'Rul sezgirligi', '', .5, 1.6], ['sur', 'kam', 'Kamera sezgirligi', '', .4, 2],
    ['tan', 'tugma', 'Ekrandagi tugmalar', '', [['avto', 'Avtomatik'], ['doim', "Doim ko'rinsin"], ['yoq', 'Yashirish']]],
    ['tan', 'tomon', 'Gaz va tormoz tomoni', '', [['ong', "O'ngda"], ['chap', 'Chapda']]],
    ['sur', 'olcham', "Tugmalar o'lchami", '', .8, 1.25], ['sur', 'shaffof', "Tugmalar ko'rinishi", 'Kamaytirilsa, tugmalar shaffofroq', .3, 1],
    ['yoq', 'abs', 'ABS', "Tormozda g'ildirak qulflanmaydi, rul ishlab turadi"], ['yoq', 'tsc', 'TSC', "Gaz bosilganda orqa g'ildirak sirpanmaydi"], ['yoq', 'sh', 'SH: rul yordamchisi', "Tezlikda mashinani yo'lda ushlab turadi"], ['yoq', 'titra', 'Tebranish', "Telefon zarba va tugmada titraydi"]]],
  ['Grafika', IK('<rect x="2.500" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4M6 13.500l4-4 3 3 2-2 3 3"/>'), () => [
    ['tan', 'sifat', 'Sifat', "O'zgarganda o'yin saqlanib, qayta ochiladi", [['past', 'Past'], ['orta', "O'rta"], ['yuqori', 'Yuqori']]],
    ['sur', 'yorug', "Yorug'lik", '', .7, 1.6],
    ['tan', 'tiniq', 'Tiniqlik', "Avtomatik: kadr sekinlashsa, o'zi pasayadi", [['avto', 'Avtomatik'], ['past', 'Past'], ['orta', "O'rta"], ['yuqori', 'Yuqori']]],
    ['tan', 'masofa', "Ko'rish masofasi", '', [['yaqin', 'Yaqin'], ['orta', "O'rta"], ['uzoq', 'Uzoq']]],
    ['tan', 'qor', "Qor va yomg'ir quyuqligi", '', [['yoq', "Yo'q"], ['oz', 'Siyrak'], ['kop', 'Qalin']]],
    ['yoq', 'soya', 'Soyalar', ''], ...(MOBILE || ORTA ? [] : [['yoq', 'aks', "Yo'ldagi aks", '']]), ['yoq', 'xira', 'Tezlikda xiralashish', ''], ['yoq', 'fps', "Kadrlar sonini ko'rsatish", '']]],
  ['Ovoz', IK('<path d="M4 9.500v5h3.500l5.500 4.500V5L7.500 9.500zM17 9a4.500 4.500 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11"/>'), () => [['sur', 'ovoz', 'Umumiy ovoz', '', 0, 1], ['sur', 'dvig', 'Dvigatel', '', 0, 1], ['sur', 'musiqa', 'Radio', '', 0, 1]]],
  ["O'yin", IK('<path d="M7 8h10a5 5 0 0 1 4.900 6l-.6 3a2.400 2.400 0 0 1-4.200 1L15 15.500H9L6.900 18a2.400 2.400 0 0 1-4.200-1l-.6-3A5 5 0 0 1 7 8zM7.500 10.500v3M6 12h3M16 11v0M18 13v0"/>'), () => [
    ['tan', 'kuzat', 'Kamera masofasi', '', [['yaqin', 'Yaqin'], ['orta', "O'rta"], ['uzoq', 'Uzoq']]],
    ['tan', 'vaqt', 'Kun vaqti', '', [['oddiy', 'Almashib turadi'], ['kun', 'Doim kunduz'], ['shom', 'Quyosh botishi'], ['tun', 'Doim tun']]],
    ['tan', 'havo', 'Ob-havo', "Almashib turadi: o'yin davomida o'zi o'zgaradi", [['avto', 'Almashib turadi'], ['ochiq', 'Ochiq'], ['bulut', 'Bulutli'], ['qor', 'Qor'], ['yomgir', "Yomg'ir"], ['tuman', 'Tuman']]],
    ['tan', 'fasl', 'Fasl', "Yozda qor bo'lmaydi, daraxtlar yashil", [['qish', 'Qish'], ['yoz', 'Yoz']]],
    ['yoq', 'shimol', 'Xaritada shimol doim tepada', ''], ['tug', 'asl', "Barcha sozlamalarni asliga qaytarish", 'Pul va yutuqlar saqlanib qoladi', 'Qaytarish']]]];
let zIdx = 0, zOld = 'title';
function sozChiz() { $('zT').replaceChildren(...SOZ.map(([n, i], k) => { const b = document.createElement('button'); b.innerHTML = i; b.append(n); b.classList.toggle('on', k === zIdx); b.onclick = () => { zIdx = k; sozChiz(); $('zL').scrollTop = 0; }; return b; }));
  const L = SOZ[zIdx][2](); if (!zIdx && !touch) [L[0], L[1]] = [L[1], L[0]];
  $('zL').replaceChildren(...L.map(([t, k, n, izoh, a, b]) => { const r = document.createElement('div'), s = document.createElement('span'); r.className = 'zr' + (t === 'tan' && a.length > 3 ? ' keng' : t === 'yoq' ? ' tg' : ''); s.textContent = n; if (izoh) { const q = document.createElement('small'); q.textContent = izoh; s.append(q); } r.append(s);
    if (t === 'tan') { const g = document.createElement('div'); g.className = 'zs'; for (const [v, l] of a) { const q = document.createElement('button'); q.textContent = l; q.classList.toggle('on', OPT[k] === v); q.setAttribute('aria-pressed', OPT[k] === v); q.onclick = () => ozgar(k, v); g.append(q); } r.append(g); }
    else if (t === 'yoq') { const q = document.createElement('button'); q.className = 'zt' + (OPT[k] ? ' on' : ''); q.setAttribute('role', 'switch'); q.setAttribute('aria-checked', !!OPT[k]); q.setAttribute('aria-label', n); q.onclick = () => ozgar(k, OPT[k] ? 0 : 1); r.append(q); }
    else if (t === 'sur') { const w = document.createElement('div'), q = document.createElement('input'), o = document.createElement('output'); w.className = 'zv'; Object.assign(q, { type: 'range', min: a, max: b, step: .05, value: OPT[k] }); q.setAttribute('aria-label', n); o.textContent = FOIZ(OPT[k]); q.oninput = () => { OPT[k] = +q.value; o.textContent = FOIZ(OPT[k]); qolla(k); saqlaOpt(); }; q.onchange = () => { if (zIdx === 2) SND.horn(); }; w.append(q, o); r.append(w); }
    else { const q = document.createElement('button'); q.textContent = a; q.onclick = () => { const s = OPT.sifat; Object.assign(OPT, OPT0, { sifat: s }); saqlaOpt(); qolla(); sozChiz(); }; r.append(q); } return r; })); }
const saqlaOpt = () => { try { localStorage.setItem('shahrisabz-sozlama', JSON.stringify(OPT)); } catch { } };
function ozgar(k, v) { if (OPT[k] === v) return; OPT[k] = v; saqlaOpt(); if (k === 'sifat') { try { localStorage.setItem('shahrisabz-grafika', v); } catch { } if (zOld !== 'title') save(); location.reload(); return; } qolla(k); if (!$('soz').hidden) { const y = $('zL').scrollTop; sozChiz(); $('zL').scrollTop = y; } if (k === 'rul' && v === 'qiya') qiyaYoq(); }
const UZOQ = { yaqin: .82, orta: 1, uzoq: 1.3 };
function qolla(k) { const h = (...a) => !k || a.includes(k), c = document.body.classList;
  if (h('rul', 'tugma', 'tomon', 'olcham', 'shaffof')) { ekran = OPT.tugma === 'doim' || OPT.tugma === 'avto' && touch; c.toggle('tch', ekran); for (const r of ['strelka', 'rul', 'joystik']) c.toggle('r-' + r, OPT.rul === r); c.toggle('almash', OPT.tomon === 'chap'); document.body.style.setProperty('--tk', OPT.olcham); document.body.style.setProperty('--to', OPT.shaffof); rulNol(); }
  if (h('kompyuter')) rulX = 0;
  if (h('tiniq')) { PR = OPT.tiniq === 'avto' ? PR0() * (MOBILE ? .86 : 1) : Math.max(.5, { past: .6, orta: .85, yuqori: 1.25 }[OPT.tiniq] * PR0()); resize(); }
  if (h('masofa')) { VIEW = Math.round(VIEW0 * { yaqin: .55, orta: .78, uzoq: 1 }[OPT.masofa]); FAR.v = OPT.masofa === 'uzoq' ? FOG0 : VIEW * 1.02; culT = 0; }
  if (h('qor')) { flakes.visible = OPT.qor !== 'yoq'; flakes.geometry.setDrawRange(0, Math.round(flakes.geometry.attributes.position.count * (OPT.qor === 'oz' ? .3 : 1))); }
  if (h('soya')) soyaHol(!!OPT.soya); if (h('aks')) refl.on = !MOBILE && !ORTA && !!OPT.aks; if (h('fps')) $('fps').hidden = !OPT.fps;
  if (h('ovoz')) SND.m?.gain.setTargetAtTime(OPT.ovoz * .625, SND.a.currentTime, .05);
  if (h('vaqt')) vaqtTick(); if (h('havo', 'fasl')) havoTanla(); }
function vaqtTick() { if (OPT.vaqt === 'kun' && (S.t > 17 || S.t < 8)) S.t = 8; else if (OPT.vaqt === 'shom' && (S.t < 17.2 || S.t > 18.3)) S.t = 17.3; else if (OPT.vaqt === 'tun' && S.t > 5 && S.t < 20.5) S.t = 20.5; }
function soz(on = true) { if (on) { if (state === 'soz') return; if (!['play', 'pause', 'title'].includes(state)) return; zOld = state; state = 'soz'; document.exitPointerLock?.(); for (const k in K) K[k] = 0; rulNol(); SND.engine(0, 0, false, false); $('soz').hidden = false; if (zOld !== 'play') $('title').style.visibility = 'hidden'; sozChiz(); $('zX').focus({ preventScroll: true }); }
  else if (state === 'soz') { state = zOld; $('soz').hidden = true; $('title').style.visibility = ''; } }

/* ---------- Mashina holati, ta'mir, yo'lga qaytish ---------- */
const holat = c => c.hol ?? 100, narx = c => Math.ceil((100 - holat(c)) * 4) * 1000;
function zarar(c, v) { if (v > 3.5) c.hol = Math.max(5, holat(c) - (v - 2.5) * 1.3); if (OPT.titra) navigator.vibrate?.(Math.min(120, v * 9)); }
function tamir() { const c = P.car; if (!c || holat(c) > 99) return; if (Math.abs(c.v) > 1) return toast("Avval to'xtang", ''); const n = narx(c); if (S.money < n) return toast('Pul yetmaydi', `Ta'mir narxi ${fmt(n)} so'm`); S.money -= n; c.hol = 100; tozala(c); SND.coin(); SND.noise(.2, .2, 900); toast("Mashina ta'mirlandi", `-${fmt(n)} so'm`); }
function yolga() { const c = P.car; if (!c || state !== 'play') return; if (Math.abs(c.v) > 3) return toast("Avval to'xtang", ''); if (mission?.race) return toast("Poyga paytida bo'lmaydi", ''); const s = snap(c.x, c.z); if (!s) return; const e = s.e, f = fwd(c.h); for (const o of [0, 9, -9, 18, -18, 27, -27]) { const t = clamp(s.t + o, Math.min(e.ta + 2, e.len / 2), Math.max(e.len - e.tb - 2, e.len / 2)), q0 = at(e, t), dir = e.o || q0[2] * f[0] + q0[3] * f[1] > 0 ? 1 : -1, q = at(e, t, legO(e, dir, 1)); if (cars.some(k => k !== c && hyp(k.x - q[0], k.z - q[1]) < 6)) continue; Object.assign(c, { x: q[0], z: q[1], h: Math.atan2(q[2] * dir, q[3] * dir), vx: 0, vz: 0, w: 0, v: 0, steer: 0 }); P.x = c.x; P.z = c.z; yaw = c.h + Math.PI; syncCar(c, 0); return; } toast("Yo'l band", 'Birozdan keyin qayta bosing.'); }

/* ---------- Uzatma va aylanishlar ---------- */
const UZ = [.13, .26, .42, .63, 9];
function uzatma(c, th, dt) { const T = c.S.top, v = Math.abs(c.v); if (c.v < -.4) c.gr = -1; else if (c.S.ev) c.gr = 1; else { if (!(c.gr > 0)) c.gr = 1; while (c.gr < 5 && v > UZ[c.gr - 1] * T) { c.gr++; if (th > .3) turtki(c, 0, .05, 0); } while (c.gr > 1 && v < UZ[c.gr - 2] * T * .8) c.gr--; }
  const g = Math.max(1, c.gr), hi = c.S.ev ? T : g === 5 ? T * 1.02 : UZ[g - 1] * T, lo = c.S.ev || g === 1 ? 0 : hi * .42, r = c.fuel <= 0 ? 0 : clamp(.14 + .8 * clamp((v - lo) / (hi - lo), 0, 1) + (v < 1.5 ? .22 * Math.abs(th) : .04 * Math.abs(th)), 0, 1); c.rpm = lerp(c.rpm ?? .14, r, 1 - Math.exp(-11 * dt)); return c.rpm; }
const rg2 = { k: -1 };
function rpmChiz(r) { const n = 46, k = Math.round(r * n), g = rg2.g ||= $('rpm').getContext('2d'); if (k === rg2.k) return; rg2.k = k; g.clearRect(0, 0, 720, 52); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, x = 8 + i / n * 704, y = 4 + 12 * u * u, on = i < k; g.fillStyle = on ? i > n * .86 ? '#ff5a4a' : i > n * .74 ? '#ffd23f' : '#7fdcff' : 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 13.5, y); g.lineTo(x + 10.5, y + 32); g.lineTo(x, y + 32); g.fill(); } }
let hc2 = {}; const cls = (id, c, v) => { const k = id + c; if (hc2[k] !== v) { hc2[k] = v; $(id).classList.toggle(c, v); } };
function panel(c) { $('spd').hidden = !c; $('holat').hidden = !c; $('bYol').style.visibility = c ? '' : 'hidden'; if (!c) return; const v = Math.abs(c.v); set('kmh', Math.round(v * 3.6)); set('gear', c.gr < 0 ? 'R' : v < .3 && !K.KeyW ? 'N' : c.S.ev ? 'D' : c.gr || 1); rpmChiz(c.rpm || 0); set('fuelT', Math.ceil(c.fuel * c.S.tank) + (c.S.ev ? ' kVt·s' : ' litr')); $('fuel').style.width = c.fuel * 100 + '%'; $('fuel').style.background = c.fuel < .15 ? '#ff4a4a' : '';
  cls('lAbs', 'on', !!OPT.abs); cls('lTsc', 'on', !!OPT.tsc); cls('lSh', 'on', !!OPT.sh); cls('lAbs', 'ish', !!OPT.abs && now - (c.tAbs ?? -9) < .15 && now % .24 < .15); cls('lTsc', 'ish', !!OPT.tsc && now - (c.tTsc ?? -9) < .15 && now % .24 < .15); cls('lDr', 'ish', !!c.skid);
  const h = Math.round(holat(c)); set('holN', h); const rang = h > 70 ? '#c4f000' : h > 35 ? '#ffb52e' : '#ff4a4a'; if (hc2.r !== rang) { hc2.r = rang; $('shina').setAttribute('fill', rang); } const tk = h < 85 && v < 1; if (hc2.t !== tk) { hc2.t = tk; $('tamir').hidden = !tk; } if (tk) set('tamN', fmt(narx(c))); }

/* ---------- Ulash (js/game.js chaqiradi) ---------- */
function boshqaruvUla() {
  const el = RUL.el = $('rul').firstElementChild, W = $('rul'), bur = e => { const r = W.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)); };
  W.addEventListener('pointerdown', e => { e.preventDefault(); if (RUL.id != null) return; RUL.id = e.pointerId; RUL.q = bur(e); try { W.setPointerCapture(e.pointerId); } catch { } });
  W.addEventListener('pointermove', e => { if (e.pointerId !== RUL.id) return; const q = bur(e); RUL.a = clamp(RUL.a + angDiff(q, RUL.q), -1.75, 1.75); RUL.q = q; rulX = kuch(RUL.a / 1.75); el.style.transform = `rotate(${RUL.a}rad)`; });
  for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) W.addEventListener(v, e => { if (e.pointerId === RUL.id) RUL.id = null; });
  $('bSoz').onclick = $('bSoz0').onclick = () => soz(); $('zX').onclick = () => soz(false); $('soz').addEventListener('pointerdown', e => { if (e.target === $('soz')) soz(false); });
  $('bYol').onclick = yolga; $('tamir').onclick = tamir; for (const [i, k] of [['lAbs', 'abs'], ['lTsc', 'tsc'], ['lSh', 'sh']]) $(i).onclick = () => ozgar(k, OPT[k] ? 0 : 1);
  if (OPT.rul === 'qiya') $('go').addEventListener('click', () => qiyaYoq(), { once: true }); qolla(); }
