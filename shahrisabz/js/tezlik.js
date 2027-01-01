/* Haqiqiy tezlik, tezlanish va haydash fizikasi (o'yinchi mashinasi).
   HAQ: [eng katta tezlik km/soat, 0-100 km/soat sekund, yuritma (O old, R orqa, T to'liq), old o'qdagi og'irlik ulushi].
   Raqamlar zavod yoki katalog ma'lumoti. Manbalar va taxminiy qolganlari: ISHLAR.md, 42-bo'lim. */
const HAQ = {
  nexia: [175, 12.5, 'O', .6], cobalt: [171, 12.6, 'O', .6], gentra: [170, 13.1, 'O', .6], matiz: [144, 17, 'O', .62], damas: [105, 41, 'R', .52], jiguli: [150, 17.5, 'R', .54], malibu: [209, 8.5, 'O', .6], tracker: [185, 11.1, 'O', .6], spark: [162, 12.9, 'O', .61], onix: [185, 10.5, 'O', .6], ypx: [171, 12.6, 'O', .6],
  m5: [250, 3.4, 'T', .54], m5f90: [305, 3.3, 'T', .54], sklass: [250, 4.8, 'R', .52], gelik: [220, 4.5, 'T', .53], cruiser: [210, 6.7, 'T', .54], model3: [233, 4.4, 'T', .48], song: [180, 7.7, 'O', .56], p911: [308, 3.7, 'R', .39], urakan: [325, 3.2, 'T', .43],
  phantom: [250, 5.3, 'R', .5], ghost: [250, 4.8, 'T', .5], maybach: [250, 4.8, 'T', .52], cls: [250, 4.8, 'T', .53], bentley: [320, 4, 'T', .52], konsept: [320, 3.2, 'T', .43],
  a4l: [250, 6.3, 'O', .57], xj6: [233, 8.1, 'R', .52], eclass: [250, 6.3, 'R', .52], xc60: [220, 6.8, 'T', .54], quattro: [250, 4.8, 'T', .58], bmw7: [250, 5.2, 'R', .51], evo190: [250, 7.1, 'R', .53], r34: [250, 4.9, 'T', .55], deville: [190, 9.8, 'R', .55], bmw6gt: [250, 5.4, 'R', .5], challenger: [320, 3.9, 'R', .57], nissanz: [250, 4.5, 'R', .55], mus15: [250, 4.8, 'R', .53],
  ghibli: [267, 5.5, 'R', .51], gle: [250, 5.7, 'T', .54], glc63: [280, 3.8, 'T', .54], ftype: [300, 4.2, 'R', .52], rrs2: [250, 5.3, 'T', .51], etron: [245, 4.1, 'T', .5], corvc7: [290, 4, 'R', .5], m4comp: [290, 3.9, 'R', .54], gtr1: [315, 2.8, 'T', .54], m5cs: [305, 3, 'T', .54], p930: [260, 5.4, 'R', .39], p911a: [308, 3.7, 'R', .39], amggt: [325, 3.2, 'R', .47], mclgold: [328, 3.2, 'R', .42],
  testarossa: [290, 5.8, 'R', .41], aventb: [350, 2.9, 'T', .43], roadster: [400, 2.1, 'T', .48], m720s: [341, 2.9, 'R', .42], gullwing: [235, 9.3, 'R', .47], xj220: [341, 3.9, 'R', .42], revuelto: [350, 2.5, 'T', .44], carreragt: [330, 3.9, 'R', .41], p918: [345, 2.6, 'T', .43], aventsvj: [350, 2.8, 'T', .43], countach: [355, 2.8, 'T', .43], senna: [335, 2.8, 'R', .42], enzo: [350, 3.65, 'R', .44], centenario: [350, 2.8, 'T', .43], projone: [352, 2.9, 'T', .43], jesco: [434, 2.7, 'R', .44], veyron: [407, 2.5, 'T', .45],
  evo8: [245, 6, 'T', .59], rx7fd: [250, 5.3, 'R', .5], z33q: [250, 5.9, 'R', .53], z33t: [250, 5.9, 'R', .53], s15: [235, 6.4, 'R', .55], rx8: [235, 6.4, 'R', .5],
};
/* dvigatel quvvati shunday topiladi: mashina 0 dan 100 ga aynan jadvaldagi vaqtda chiqadi va jadvaldagi tezlikda to'xtaydi */
const G9 = 9.81, qarsh = (H, v) => .15 + H.k * v * v;
for (const t in HAQ) { const S = CARS[t]; if (!S) continue; const [km, s, y, old] = HAQ[t], T = km / 3.6, Td = km === 250 ? T * 1.1 : T * 1.005, H = { s, orqa: y === 'O' ? 0 : y === 'R' ? 1 : .68, old, k: 0, q: 0, aL: Math.max(y === 'O' ? 4.2 : 4.6, 27.78 / s * 1.16) };
  const vaqt = q => { H.q = q; H.k = Math.max(.00004, (q / Td - .15) / (Td * Td)); let v = 0, e = 0; while (v < 27.78 && e < 90) { v += (Math.min(H.aL, q / Math.max(v, 1)) - qarsh(H, v)) * .02; e += .02; } return e; };
  /* quvvat oshsa havo qarshiligi ham oshadi (eng katta tezlik o'zgarmaydi), shuning uchun eng kichik yetarli quvvat olinadi; yetmasa tishlashish ko'tariladi */
  for (let n = 0; n < 24; n++) { let a = 380 / s, e0 = 99, b = 0; for (let q = a; q < a * 9; q *= 1.07) { const e = vaqt(q); if (e <= s) { b = q; break; } if (e > e0 + .01) break; e0 = e; a = q; } if (!b) { H.aL *= 1.05; continue; } for (let i = 0; i < 9; i++) { const o = (a + b) / 2; vaqt(o) > s ? a = o : b = o; } vaqt(b); break; }
  S.hq = H; S.top = T; }

/* Ikki o'qli model: har o'qdagi shina og'irlik va sirpanish burchagiga qarab ushlaydi. Gaz orqa shinaning yon ushlashini yeydi,
   qo'l tormozi orqa g'ildirakni qulflaydi, sirpanganda rul o'zi harakat tomonga buriladi (haqiqiy mashinadagidek), haydovchi uni ushlab turadi */
function haydash(c, th, st, hb, dt) {
  const S = c.S, H = S.hq, L = S.wb * 2, b = L * H.old, a = L - b, J = a * b * 1.05, sn = snap(c.x, c.z), yer = sn.d > sn.e.H + 5, mu = clamp(.95 * ushlashi(c), .25, 1.5) * (yer ? .72 : 1), ABS = OPT.abs;
  const butun = (.7 + .3 * Math.min(1, holat(c) / 45)) * kuchi(c) * (yer ? .6 : 1), T = S.top * (c.tikan > now ? .5 : 1), tor = Math.min(mu * G9 * 1.06, (S.tor || 10) ** .5 * 3.05) * texk(c, 'tormoz') * (bez(c).tr ? 1.08 : 1);
  c.gz = clamp((c.gz || 0) + clamp(th - (c.gz || 0), -14 * dt, (th < 0 ? 14 : 4.5) * dt), -1, 1); if (th <= 0 && c.gz > 0) c.gz = Math.max(0, c.gz - 10 * dt); const g = c.gz;
  let fx, fz, u, l; const ol = () => { [fx, fz] = fwd(c.h); u = c.vx * fx + c.vz * fz; l = c.vx * fz - c.vz * fx; }; ol();
  const v0 = Math.hypot(u, l), br = Math.atan2(l - b * (c.w || 0), Math.max(Math.abs(u), 2.5)), sir = u > 3 ? sst(.1, .28, Math.abs(br)) : 0;
  /* qo'l tormozi bilan boshlangan driftda TSC va SH o'chib turadi, mashina to'g'rilangach yana ishlaydi */
  c.drm = hb && u > 4 ? .8 : sir > .4 && g > .25 ? Math.max(c.drm || 0, c.drm > 0 ? .8 : 0) : Math.max(0, (c.drm || 0) - dt); const TSC = OPT.tsc && !c.drm, SHY = OPT.sh && !c.drm, orqa = H.orqa && c.drm ? Math.max(H.orqa, .86) : H.orqa;
  { /* rul: tezlikda shina ushlay oladigandan ortiq burilmaydi; sirpanganda o'zi harakat tomonga qaraydi */
    const mx = Math.min(.62, Math.atan(L * mu * G9 * 1.1 / Math.max(u * u, 1)) + .085), yu = Math.atan2(l + a * (c.w || 0), Math.max(u, 2.5)), kas = sir * clamp(yu, -.75, .75), B = Math.abs(br), dB = dt > 0 ? clamp((B - (c.obr ?? B)) / dt, -4, 4) : 0; c.obr = B;
    /* gaz bosib, rulni burilish tomonga ushlab turilsa: haydovchi sirpanish burchagini rul bilan 20-38 gradus atrofida ushlaydi */
    const ush = g > .35 && orqa && (c.drm || !OPT.tsc) && st * br < 0 ? sst(.15, .8, sir) : 0, to = clamp(lerp(st * lerp(mx, .34, sir) + kas * .92, yu + Math.sign(st) * clamp(1.3 * (.34 + .32 * Math.abs(st) - B) - .28 * dB + .3 * (mu * 7.5 / Math.max(u, 6) - Math.abs(c.w || 0)), -.38, .38), ush), -.72, .72), rk = lerp(2.6, 7, sir) * dt * OPT.sez * clamp((1300 / (S.kg || 1300)) ** .3, .75, 1.15); c.steer += clamp(to - c.steer, -rk, rk); }
  const d = c.steer, sd = Math.sin(d), cd = Math.cos(d), n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; let qulf = false, buk = 0; c.w ||= 0;
  for (let i = 0; i < n; i++) { if (i) ol(); const au = Math.abs(u), su = Math.max(au, 2.5), sg = u < -.3 ? -1 : 1, ax = c.ax || 0, og = clamp(ax * .5 / L, -2.2, 2.2), Nf = G9 * b / L - og, Nr = G9 * a / L + og;
    let F = 0, Tf = 0, Tr = 0; if (g > .02 && u > -.5) F = g * butun * Math.min(H.aL, H.q / Math.max(au, 1)) * (u > T ? 0 : 1); else if (g < -.02 && u < .5) F = g * 3.2 * Math.max(0, 1 + u / 9); else if (g) { const B = Math.abs(g) * tor; Tf = B * .64; Tr = B * .36; }
    let Xr = F * orqa, Xf = F - Xr; const Mf = Math.max(mu * Nf, H.aL * (1 - orqa) * 1.05 * Math.min(1, mu)), Mr = Math.max(mu * Nr, H.aL * orqa * 1.05 * Math.min(1, mu));
    let pf = Math.abs(Xf) / Mf, pr = Math.abs(Xr) / Mr; if (TSC) { const k = lerp(1, .45, sst(.08, .2, Math.abs(br))); pf = Math.min(pf, .8) * k; pr = Math.min(pr, .75) * k; Xr = Math.sign(Xr) * Math.min(Math.abs(Xr), Mr * Math.max(.2, k)); if (g > .3 && au < 9 && k > .9 && H.aL > 5) c.tTsc = now; }
    buk = Math.max(buk, pr); { const ch = lerp(.95, .66, sir); if (pr > ch) Xr *= ch / pr; }
    const om = mu * .95, af = Math.atan2(l + a * c.w, su) - d * sg, ar = Math.atan2(l - b * c.w, su), yon = q => Math.sin(1.45 * Math.atan(12 * q)), lf = Math.sqrt(Math.max(.14, 1 - pf * pf)), lr = Math.sqrt(Math.max(.16, 1 - pr * pr));
    let Yf = -om * Nf * yon(af) * lf, Yr = -mu * Nr * yon(ar) * lr;
    if (Tf) { qulf = !ABS && g < -.6 && au > 4; const k = qulf ? .86 : 1, s0 = Math.sign(u) * Math.min(1, au / .4); Xf -= s0 * Tf * k; Xr -= s0 * Tr * k; if (qulf) Yf *= .38; Yr *= .9; if (ABS && g < -.5 && au > 5) c.tAbs = now; }
    if (hb) { const k = l - b * c.w, q = Math.max(Math.hypot(u, k), 1), m = mu * .82 * Nr; Xr = -m * u / q; Yr = -m * k / q; }
    let X = Xf * cd - Yf * sd + Xr, Y = Yf * cd + Xf * sd + Yr; const dr = qarsh(H, u) + (Math.abs(g) < .05 ? Math.min(1, au / 3) * (.45 + .012 * au) : 0) + (yer ? .5 : 0) + (u > T ? (u - T) * .8 : 0); X -= Math.sign(u) * Math.min(dr, au / h);
    let M = (a * (Yf * cd + Xf * sd) - b * Yr) / J; if (SHY && !hb) { const wr = clamp(u / L * Math.tan(clamp(d, -.3, .3)), -mu * G9 / su, mu * G9 / su); M += (wr - c.w) * 5; }
    if (Math.abs(ar) > .95) M -= c.w * 3.2; else if (sir) M -= c.w * .3 * sir; c.ax = lerp(ax, X, Math.min(1, 9 * h));
    c.vx += (fx * X + fz * Y) * h; c.vz += (fz * X - fx * Y) * h; c.w = clamp(c.w + M * h, -3.4, 3.4); if (au < 1.2) c.w *= Math.exp(-7 * h); c.h += c.w * h; }
  ol(); if (Math.abs(g) < .03 && v0 < .18) { c.vx = c.vz = 0; c.w = 0; u = l = 0; } c.v = u; c.bet = Math.abs(Math.atan2(l, Math.max(Math.abs(u), .1))); c.sir = Math.max(sir, hb && v0 > 4 ? .5 : 0);
  c.skid = v0 > 3.5 && (Math.abs(br) > .15 || hb || qulf) || buk > .97 && g > .75 && u > .4 && u < 13 && H.orqa > 0 && H.s < 6.6;
  if (Math.abs(br) > .2 && u > 5) { DRF.m += v0 * dt; DRF.t = .7; } else if (DRF.m && (DRF.t -= dt) <= 0) { if (DRF.m > 18) toast(`Drift: ${Math.round(DRF.m)} metr`, ''); DRF.m = 0; }
  /* bordyur va notekis yer osmani silkitadi */ const yo = sn.d < sn.e.H + .2, q = Math.min(1, Math.abs(u) / 14); if (yo !== (c.yo ?? yo)) turtki(c, (Math.random() - .5) * .5 * q, .25 * q, .55 * q); c.yo = yo; if (Math.random() < dt * (yo ? 1.6 : 11)) turtki(c, (Math.random() - .5) * .22 * q, (Math.random() - .5) * .14 * q, (yo ? .1 : .26) * q);
  move(c, dt);
}
