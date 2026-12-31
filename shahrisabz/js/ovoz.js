/* Odamlar ovozi: haqiqiy ovozda yozilgan gaplar (assets/ovoz, asbob/ovoz.py kesgan) va olomon shovqini.
   Yozuvi yo'q gap faqat pufakda chiqadi. Fayl birinchi kerak bo'lganda yuklanadi. */
const OVZ = { m: new Map(), t: 0, G: null };
const OVZ_G = ['Assalomu alaykum! Yaxshimisiz?', 'Assalomu alaykum, aka! Charchamang!', 'Salom! Ishlar qalay?', "Assalomu alaykum! Xush ko'rdik!", 'Va alaykum assalom!', 'Va alaykum assalom, rahmat!', "Xayr, omon bo'ling!", "Yaxshi boring, ko'rishguncha!", "Yo'lingiz oq bo'lsin!", 'Uydagilar yaxshimi? Hammaga salom ayting!', "Taksidamisiz? Mijoz ko'p bo'lsin!", "Voy, zo'r raqs-ku! Qoyil!"];
const OVZ_E = { "Mashina zo'r ekan, aka!": 'e12', 'Hoy, sekinroq haydang!': 'e13' }, OVZ_A = { "Ehtiyot bo'lsangiz-chi!": 'a12', "Qor boboga she'r aytib bering, sovg'a beradi!": 'a13' };
const OVZ_X = { 'Assalomu alaykum! Yangi yilingiz muborak!': 'b0', "Barakalla! Juda chiroyli she'r! Mana sizga sovg'a!": 'b1', 'Hozirgina aytdingiz-ku! Birozdan keyin yana keling.': 'b2', "She'rni oxirigacha ayting-da!": 'b3', "Ho-ho-ho! Zo'r otdingiz!": 'b4', 'Assalomu alaykum, Shahrisabz! Qani, qarsaklar!': 'g0', 'Yangi yil hammamizga omad olib kelsin!': 'g1', 'Yarim tunda birga salyut tomosha qilamiz!': 'g2' };
function ovozFayl(txt, ayol) { const i = OVZ_G.indexOf(txt); return OVZ_X[txt] || (i >= 0 ? (ayol ? 'a' : 'e') + i : (ayol ? OVZ_A : OVZ_E)[txt]); }
/* telefonda xotira tejaladi: ko'pi bilan 6 ta gap ochiq turadi */
function ovozOl(f) { let p = OVZ.m.get(f); if (p) { OVZ.m.delete(f); OVZ.m.set(f, p); return p; } p = fetch(`assets/ovoz/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((q, x) => SND.a.decodeAudioData(b, q, x))).catch(() => null); OVZ.m.set(f, p); if (OVZ.m.size > (MOBILE ? 6 : 24)) OVZ.m.delete(OVZ.m.keys().next().value); return p; }
function ovozAyt(txt, ayol, tus = 1, uz = 2) { if (!SND.on || uz > 26) return; const f = ovozFayl(txt, ayol); if (!f) return; const t0 = performance.now();
  ovozOl(f).then(b => { if (!b || performance.now() - t0 > 1500) return; const A = SND.a, s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = /^[ea]/.test(f) ? 1 + clamp(tus - 1, -.14, .14) * .4 : 1; g.gain.value = (f[0] === 'g' ? 1.5 : 1.25) / (1 + (uz / (f[0] === 'g' ? 14 : 5)) ** 2); s.connect(g); g.connect(SND.m); s.start(); }); }
/* olomon: konsert oldida va gavjum joyda hamma birdan gaplashadi */
function olomonTick(dt) { if (!SND.on || (OVZ.t -= dt) > 0) return; OVZ.t = .4; let n = 0; for (const p of peds) if (p.h.visible && Math.abs(p.x - P.x) < 18 && Math.abs(p.z - P.z) < 18) n++;
  const k = state !== 'play' ? 0 : (P.car ? .4 : 1) * Math.max(clamp((n - 2) * .03, 0, .16), BAY.dav?.length ? .42 * clamp(1.1 - hyp(P.x - KON.x, P.z - KON.z + 9) / 40, 0, 1) : 0);
  if (!OVZ.G) { if (k < .02) return; const G = OVZ.G = SND.a.createGain(); G.gain.value = 0; G.connect(SND.m); ovozOl('olomon').then(b => { if (!b) return; const s = SND.a.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; s.connect(G); s.start(); }); }
  OVZ.G.gain.setTargetAtTime(k, SND.a.currentTime, .5); }
