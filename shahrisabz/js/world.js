/* Shahar: yo'llar, yodgorliklar, uylar, daraxtlar, tog'lar, osmon */
const scene = new THREE.Scene();
const X = [-320, -160, 0, 160, 320], Z = [-400, -240, -80, 80, 240, 400];
const HW = i => i === 2 ? 11 : 7; /* bo'ylama yo'l yarim kengligi */
const HZ = 7;
const VNAME = ["Bog'bon ko'chasi", "Hunarmandlar ko'chasi", "Ipak yo'li ko'chasi", "Amir Temur ko'chasi", "Oqsuv ko'chasi"];
const HNAME = ["Oqsaroy ko'chasi", "Chorsu ko'chasi", "Mustaqillik ko'chasi", "Navro'z ko'chasi", "Ko'k Gumbaz ko'chasi", "Kitob yo'li"];
const PLACES = []; /* xaritadagi mashhur joylar */
const addPlace = (id, name, x, z, r, info, big = true) => PLACES.push({ id, name, x, z, r, info, big });
for (const k of ['banna', 'tile', 'lattice']) { MAT[k].bumpMap = MAT[k].map; MAT[k].bumpScale = 1.2; }

const BR = 0xf0dcc0, BLUE = 0x1f3f93, TEAL = 0x0f8f86, GREEN = 0x0c7a52, SAND = 0xe2cdaa;

/* ---------- Yo'llar ---------- */
const lamps = [], trees = [], gaps = []; /* gaps: daraxt ekilmaydigan kirish joylari */
[[13, 0, 14], [-13, 0, 16], [-13, 160, 26], [13, 160, 26], [-80, -247, 20], [-167, 0, 22], [13, 320, 14], [-13, 320, 14], [167, 30, 18], [-13, -160, 14], [167, 160, 20], [80, 247, 14], [-80, 247, 14]].forEach(g => gaps.push(g));
const inGap = (x, z) => gaps.some(g => hyp(x - g[0], z - g[1]) < g[2]);
function roads() {
  const A = 0x6a6a6e, W = 0xe8e6dc, S = 0xcfc3ae, y = .05, m = .075;
  X.forEach((x, i) => {
    const h = HW(i); B.road.quad(x - h, Z[0] - HZ, x + h, Z[5] + HZ, y, A, .12);
    for (let j = 0; j < 5; j++) {
      const a = Z[j] + HZ + 5, b = Z[j + 1] - HZ - 5;
      for (let z = a; z < b - 3; z += 9) { if (i === 2) for (const o of [-7.3, 7.3]) B.mark.quad(x + o - .08, z, x + o + .08, z + 4, m, W); else B.mark.quad(x - .08, z, x + .08, z + 4, m, W); }
      if (i === 2) for (const o of [-.22, .22]) B.mark.quad(x + o - .08, a, x + o + .08, b, m, W);
      for (const s of [-1, 1]) B.mark.quad(x + s * (h - .45) - .07, a, x + s * (h - .45) + .07, b, m, W);
      for (let q = -h + 1; q < h - .5; q += 1.2) for (const zz of [a - 4, b + 1]) B.mark.quad(x + q, zz, x + q + .6, zz + 3, m, W);
    }
  });
  Z.forEach(z => {
    for (let i = 0; i < 4; i++) {
      const a = X[i] + HW(i), b = X[i + 1] - HW(i + 1); B.road.quad(a, z - HZ, b, z + HZ, y, A, .12);
      for (let x = a + 5; x < b - 7; x += 9) B.mark.quad(x, z - .08, x + 4, z + .08, m, W);
      for (const s of [-1, 1]) B.mark.quad(a + 5, z + s * (HZ - .45) - .07, b - 5, z + s * (HZ - .45) + .07, m, W);
      for (let q = -HZ + 1; q < HZ - .5; q += 1.2) for (const xx of [a + 1, b - 4]) B.mark.quad(xx, z + q, xx + 3, z + q + .6, m, W);
    }
  });
  /* piyodalar yo'lagi, bordyur, daraxt va chiroqlar */
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const x0 = X[i] + HW(i), x1 = X[i + 1] - HW(i + 1), z0 = Z[j] + HZ, z1 = Z[j + 1] - HZ, k = 0xb9b4a8;
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + .3], [x0, z1 - .3, x1, z1], [x0, z0, x0 + .3, z1], [x1 - .3, z0, x1, z1]]) B.plain.box((a + c) / 2, 0, (b + d) / 2, c - a, .16, d - b, k);
    const p = 3.6, q = 6.6;
    B.pave.quad(x0 + p, z0 + p, x1 - p, z0 + q, .06, S, .25); B.pave.quad(x0 + p, z1 - q, x1 - p, z1 - p, .06, S, .25);
    B.pave.quad(x0 + p, z0 + q, x0 + q, z1 - q, .06, S, .25); B.pave.quad(x1 - q, z0 + q, x1 - p, z1 - q, .06, S, .25);
    const main = (a, b) => (a === 2 && b < 0) || (a === 1 && b > 0);
    for (let z = z0 + 12; z < z1 - 8; z += main(i, -1) || main(i, 1) ? 9 : 13) for (const [x, s] of [[x0 + 2, -1], [x1 - 2, 1]]) if (!inGap(x, z)) trees.push([x, z + rr(-1, 1), main(i, s) ? rr(1.15, 1.5) : rr(.75, 1.1)]);
    for (let x = x0 + 12; x < x1 - 8; x += 14) for (const z of [z0 + 2, z1 - 2]) if (!inGap(x, z)) trees.push([x + rr(-1, 1), z, rr(.75, 1.1)]);
    for (let z = z0 + 22; z < z1; z += 38) { lamps.push([x0 + 3, z, -1, 0]); lamps.push([x1 - 3, z + 9, 1, 0]); }
    for (let x = x0 + 30; x < x1; x += 46) lamps.push([x, z0 + 3, 0, -1]);
  }
}

/* ---------- Umumiy sharqona elementlar ---------- */
function dome(x, y, z, r, c = GREEN, ribs = 24, drum = r * .5, dc = SAND, tex = 'plain') {
  B[tex].cyl(x, y, z, r * .97, r * .97, drum, dc, 32, r * TAU / 4, drum / 4);
  B.gold.cyl(x, y + drum - .25, z, r * 1.03, r * 1.03, .3, c, 32);
  const n = Math.max(8, Math.round(r * 1.6));
  if (drum > 1.2) for (let i = 0; i < n; i++) { const a = i / n * TAU; B.plain.add(archGeo(r * .24, drum * .72, .1), x + Math.sin(a) * r * .95, y + drum * .1, z + Math.cos(a) * r * .95, 0x1d2430, a); }
  B.dome.add(domeGeo(r, ribs), x, y + drum, z, c);
  B.gold.cyl(x, y + drum + r * 1.45, z, .05, .09, r * .32 + .6, 0xe0b04a, 6).add(new THREE.SphereGeometry(.12 + r * .035, 10, 8), x, y + drum + r * 1.55, z, 0xe0b04a);
}
function minaret(x, z, h, r, c = GREEN) {
  B.plain.box(x, 0, z, r * 3, 3.5, r * 3, SAND).cyl(x, 3.5, z, r * .72, r, h * .72, BR, 18);
  for (const k of [.3, .55, .74]) B.dome.cyl(x, 3.5 + h * k, z, r * 1.02, r * 1.0, .5, c, 18);
  const y = 3.5 + h * .72; B.plain.cyl(x, y, z, r * 1.35, r * .75, 1, SAND, 18).cyl(x, y + 1, z, r * 1.4, r * 1.4, .25, SAND, 18);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.plain.cyl(x + Math.sin(a) * r * .85, y + 1.2, z + Math.cos(a) * r * .85, .13, .13, 3, SAND, 6); }
  B.plain.cyl(x, y + 1.2, z, r * .35, r * .35, 3, 0x8a7a62, 8).cyl(x, y + 4.2, z, r * 1.15, r * 1.1, .5, SAND, 18);
  B.dome.add(domeGeo(r * .95, 14), x, y + 4.7, z, c); B.gold.cyl(x, y + 4.7 + r * 1.35, z, .04, .08, 1.3, 0xe0b04a, 6); col(x, z, r * 3, r * 3, h);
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
function oqsaroy() { /* 1380–1404-yillar; ulkan peshtoqning ikki qanoti saqlangan */
  addPlace('oqsaroy', 'Oqsaroy', -80, -325, 48, "Amir Temur saroyi. 1380-yilda boshlangan, peshtoqi 38 metrga yaqin saqlangan.");
  B.pave.quad(-144, -384, -16, -256, .04, 0xd9c7a8, .2);
  for (const [a, b, c, d] of [[-140, -300, -104, -262], [-56, -300, -20, -262], [-140, -380, -112, -308], [-48, -380, -20, -308]]) B.plain.quad(a, b, c, d, .07, 0x6f8a45);
  place(-80, -328, 0, () => {
    for (const s of [-1, 1]) {
      B.brick.wall(s * 17.5, 0, 0, 13, 8, 17, 0xf0e2cc, 2.5, 2.5); B.banna.wall(s * 17.5, 8, 0, 12.6, 25, 16.6, 0xffffff, 4.2, 4.2);
      B.brick.wall(s * 16, 33, -2, 9, 3.2, 11, 0xf4e6d0, 2.5, 2.5).wall(s * 18.5, 33, 3, 6, 1.6, 6, 0xe8d8be, 2.5, 2.5).wall(s * 14.5, 36.2, -4, 4, 1.4, 5, 0xf4e6d0, 2.5, 2.5);
      B.brick.cyl(s * 25.5, 0, 6, 4.6, 5, 8, 0xf0e2cc, 28, 12, 3); B.banna.cyl(s * 25.5, 8, 6, 4.1, 4.55, 28, 0xffffff, 32, 7, 7); B.brick.cyl(s * 25.5, 36, 6, 3.7, 4, 1.3, 0xe8d8be, 20, 9, .5);
      for (const [y, h] of [[9, 7], [18, 7], [27, 4.5]]) { B.tile.wall(s * 17.5, y, 8.45, 9, h, .25, 0xffffff, 2.4, 2.4); B.plain.add(archGeo(4.4, h * .8, .1), s * 17.5, y + .5, 8.6, 0x24324f); B.tile.add(archGeo(3.6, h * .68, .1), s * 17.5, y + .6, 8.7, 0xaab4d8, 0, .5, .5); }
      B.tile.wall(s * 10.9, 8, 0, .3, 22, 13, 0xffffff, 3, 3); /* ravoq ichi */
      for (let i = 0; i < 5; i++) B.brick.wall(s * (10.6 - i * .55), 25 + i * 1.5, -1, 1.5 + i * .5, 1.55, 11 - i, 0xf0e0c8, 2.5, 2.5); /* qulagan ravoq qoldig'i */
      for (let i = 0; i < 9; i++) B.plain.box(s * 17.5 + rr(-5, 5), rr(9, 31), 8.42, rr(.5, 1.6), rr(.4, 1.4), .2, 0xc09d70);
      col(s * 17.5, 0, 13, 17, 34); col(s * 25.5, 6, 8.6, 8.6, 36);
    }
    for (let i = 0; i < 14; i++) B.brick.wall(rr(-48, 48), 0, -26 - rr(0, 22), rr(3, 8), rr(.4, 1.3), 1.2, 0xc9a77c, 2.5, 2.5);
  });
  /* Amir Temur haykali */
  addPlace('temur', 'Amir Temur haykali', -80, -276, 13, "Sohibqiron Amir Temur 1336-yilda Shahrisabz yaqinida tug'ilgan.");
  place(-80, -276, 0, () => {
    B.pave.cyl(0, 0, 0, 8, 8.4, .5, 0xd8d0c4, 36, 14, 1).cyl(0, .5, 0, 6.4, 6.6, .4, 0xe6dfd4, 36, 10, 1); B.plain.box(0, .9, 0, 3.6, 3.6, 3.6, 0x7a3b30).box(0, 4.5, 0, 4, .3, 4, 0x8c4a3d).box(0, .9, 0, 4.2, .5, 4.2, 0x5f2c24);
    col(0, 0, 4.2, 4.2, 11); /* haykalning o'zi: temurStatue() */
  });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bench(-80 + s * 13, -292 + i * 9, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (const [a, b] of [[-132, -270], [-120, -292], [-40, -270], [-28, -292], [-130, -350], [-125, -372], [-30, -350], [-36, -372], [-112, -268], [-50, -285]]) trees.push([a, b, rr(.9, 1.3)]);
}
function jomeMasjid() {
  addPlace('masjid', 'Markaziy jome masjidi', 80, 0, 50, "Yashil gumbazli va baland minorali shahar jome masjidi.");
  B.pave.quad(20, -60, 144, 60, .04, 0xe4d9c4, .2);
  place(88, 0, -Math.PI / 2, () => {
    B.plain.box(0, 0, 0, 78, 1, 48, 0xd8cbb2).box(0, 1, 0, 76, 9.5, 46, BR).box(0, 10.5, 0, 77.2, .7, 47.2, SAND).box(0, 11.2, 22.8, 77, .8, .5, SAND).box(0, 11.2, -22.8, 77, .8, .5, SAND).box(38, 11.2, 0, .5, .8, 46, SAND).box(-38, 11.2, 0, .5, .8, 46, SAND);
    for (const s of [-1, 1]) { niches(s * 23 - (s < 0 ? .12 : 0), s * 12, s * 36, 6, 2.5, 6, 2.4, 0x1b2733); niches(-s * 23 - (s > 0 ? .12 : 0), s * 12, s * 36, 6, 2.5, 6, 2.4, 0x1b2733); for (let i = 0; i < 9; i++) B.plain.add(archGeo(2.4, 6, .12), s * 38 - (s < 0 ? .12 : 0), 2.4, -20 + i * 5, 0x1b2733, Math.PI / 2); }
    B.plain.box(0, 1, 23, 21, 13, 3, BR); place(0, 0, 0, () => pishtoq(23.4, 18, 16.5, 9, 13, 2.2, 'tile', 'plain'));
    for (let i = 0; i < 4; i++) B.plain.box(0, 0, 26.5 + i * .5, 24, 1 - i * .25, .6, 0xd8cbb2);
    dome(0, 11, 2, 11.5, GREEN, 28, 6.5); for (const s of [-1, 1]) { dome(s * 26, 11, 9, 5.6, GREEN, 20, 3.4); dome(s * 26, 11, -12, 4.2, GREEN, 18, 2.6); minaret(s * 43, 25, 40, 2.3); }
    col(0, 0, 78, 48, 11); col(0, 24, 21, 5, 16);
  });
  place(34, 0, 0, () => { B.plain.cyl(0, 0, 0, 5.4, 5.6, .7, 0xe6ddcb, 32); B.dome.cyl(0, .5, 0, 4.9, 4.9, .25, 0x2a8fa8, 32); B.plain.cyl(0, .5, 0, .5, .9, 1.4, 0xe6ddcb, 14).cyl(0, 1.9, 0, 1.6, .3, .35, 0xe6ddcb, 18); col(0, 0, 10, 10, .75); });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) trees.push([30 + i * 9, s * (40 + i * 4), rr(.8, 1.1), 1]);
}
function kokGumbaz() { /* Dorut-Tilovat majmuasi: Ko'k Gumbaz (1435, Ulug'bek), Gumbazi Sayidon, Shamsiddin Kulol */
  addPlace('kokgumbaz', "Ko'k Gumbaz", 84, 312, 36, "Ulug'bek 1435-yilda otasi Shohruh nomidan qurdirgan jome masjidi.");
  addPlace('sayidon', 'Gumbazi Sayidon', 84, 364, 14, "Dorut-Tilovat majmuasidagi temuriylar maqbarasi, 1438-yil.", false);
  B.pave.quad(20, 254, 144, 386, .04, 0xdcc7a4, .2);
  place(100, 312, -Math.PI / 2, () => {
    B.brick.wall(0, 0, 0, 46, 11, 24, 0xffffff, 2.5, 2.5); B.tile.wall(0, 10, 0, 46.3, 1.4, 24.3, 0xffffff, 1.4, 1.4); B.brick.wall(0, 0, 11, 24, 16, 5, 0xffffff, 2.5, 2.5); pishtoq(13.4, 21, 19, 10.5, 15, 2.4);
    for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { B.tile.add(archGeo(4.6, 8, .15), s * (14.5 + i * 5.3), .8, 12, 0xffffff, 0, .5, .5); B.brick.add(archGeo(3.7, 7, .2), s * (14.5 + i * 5.3), .8, 12.1, 0xc7a67c, 0, .4, .4); } B.brick.cyl(s * 23, 0, 12, 1.3, 1.6, 13, 0xe7cfa8, 14, 4, 5); B.dome.add(domeGeo(1.3, 0), s * 23, 13, 12, 0x1583a0); }
    B.brick.wall(0, 11, -1, 19, 3.5, 19, 0xf0dcc0, 2.5, 2.5); dome(0, 14.5, -1, 9.4, 0x1390ab, 0, 5.5, 0xffffff, 'tile'); col(0, 0, 46, 24, 14); col(0, 13, 24, 7, 18);
  });
  place(84, 364, Math.PI, () => {
    for (const [x, r] of [[-9, 5], [9, 4.4]]) { B.brick.wall(x, 0, 0, 13, 7.5, 13, 0xffffff, 2.5, 2.5); B.tile.wall(x, 6.8, 0, 13.2, .9, 13.2, 0xffffff, .9, .9); B.tile.add(archGeo(5, 6, .14), x, .2, 6.5, 0xffffff, 0, .5, .5); B.plain.add(archGeo(3, 4.4, .14), x, .2, 6.62, 0x4d321c); dome(x, 7.5, 0, r, 0x1390ab, 0, 3, 0xffffff, 'tile'); col(x, 0, 13, 13, 9); }
  });
  for (const [a, b] of [[30, 268], [30, 356], [44, 262], [136, 262], [134, 356], [38, 372], [128, 376]]) trees.push([a, b, rr(1, 1.4)]);
  for (let i = 0; i < 3; i++) bench(52, 296 + i * 16, -Math.PI / 2);
}
function dorusSaodat() { /* Jahongir maqbarasi — konussimon gumbaz, Hazrati Imom masjidi */
  addPlace('saodat', 'Dorus-Saodat majmuasi', -80, 318, 40, "Temuriylar xilxonasi: Jahongir maqbarasi va Hazrati Imom masjidi.");
  B.pave.quad(-144, 254, -20, 386, .04, 0xdcc7a4, .2);
  place(-98, 304, Math.PI / 2, () => {
    B.brick.wall(0, 0, 0, 17, 17, 17, 0xf3e0c4, 2.5, 2.5); for (const r of [0, 1, 2, 3]) place(0, 0, r * Math.PI / 2, () => { B.brick.add(archGeo(8, 13, .3), 0, .3, 8.5, 0xcdae84, 0, .4, .4); B.tile.add(archGeo(4.4, 7, .2), 0, .3, 8.75, 0xffffff, 0, .5, .5); if (!r) B.plain.add(archGeo(2.6, 4.6, .2), 0, .3, 8.9, 0x4d321c); });
    B.brick.cyl(0, 17, 0, 7, 7.6, 5, 0xf3e0c4, 16, 14, 2); B.tile.cyl(0, 21.6, 0, 7.15, 7.15, .8, 0xffffff, 16, 24, .5); B.brick.cyl(0, 22.4, 0, .2, 7, 10, 0xd9bd92, 16, 12, 4); B.gold.cyl(0, 32.2, 0, .05, .1, 1.6, 0xe0b04a, 6); col(0, 0, 17, 17, 22);
  });
  place(-98, 346, Math.PI / 2, () => { /* Hazrati Imom: ustunli ayvon */
    B.plain.box(0, 0, 0, 30, .7, 20, 0xcdbb9a).box(0, .7, -5, 28, 6.5, 9, 0xf4ead6); B.tile.wall(0, 6.3, -.4, 28, .9, .2, 0xffffff, .9, .9); niches(-.5, -12, 12, 5, 2.6, 4.6, .8, 0x6b431f);
    for (let i = 0; i < 6; i++) for (const z of [4, 8.6]) B.plain.cyl(-12.5 + i * 5, .7, z, .17, .3, 6, 0x70451f, 10).box(-12.5 + i * 5, 6.4, z, .9, .4, .9, 0x5d3717);
    B.plain.box(0, 7, 2, 31, .5, 22, 0x7a4c22); B.plain.roof(0, 7.5, 2, 30, 21, 1.6, 0x9d8a6b); dome(0, 8, -5, 4.2, 0x1390ab, 0, 2.2); col(0, -5, 28, 9, 8);
  });
  for (const [a, b] of [[-60, 280], [-40, 290], [-58, 350], [-36, 340], [-50, 372], [-34, 268], [-134, 280], [-134, 370]]) trees.push([a, b, rr(1.2, 1.7)]);
  B.plain.box(-56, 0, 318, 14, .6, 14, 0xd8cbb2); B.dome.box(-56, .4, 318, 12.6, .28, 12.6, 0x2a8fa8); col(-56, 318, 14, 14, .7);
}
function chorsu() { /* Chorsu savdo gumbazi va Ko'ba karvonsaroyi */
  addPlace('chorsu', 'Chorsu savdo gumbazi', -52, -160, 24, "Chorrahadagi qadimiy usti yopiq savdo rastasi.");
  addPlace('koba', "Ko'ba karvonsaroyi", -118, -160, 28, "Ipak yo'li savdogarlari to'xtagan karvonsaroy.");
  B.pave.quad(-144, -224, -20, -96, .04, 0xd9c5a2, .2);
  place(-52, -160, 0, () => {
    for (const r of [0, 1, 2, 3]) place(0, 0, r * Math.PI / 2, () => { B.brick.add(portalGeo(12, 9.5, 5.4, 7.2, 8), 0, 0, 5, 0xffffff, 0, .4, .4); B.tile.wall(0, 8, 13.05, 11, .9, .15, 0xffffff, .9, .9); for (const s of [-1, 1]) col(s * 4.4, 9, 3.2, 8, 9); dome(8.6, 6.5, 8.6, 2.6, 0xc9a77c, 0, 1, 0xe4cba2, 'brick'); B.brick.wall(8.6, 0, 8.6, 6.4, 6.5, 6.4, 0xeed8b4, 2.5, 2.5); col(8.6, 8.6, 6.4, 6.4, 8); });
    B.brick.cyl(0, 9.5, 0, 7, 7.4, 3, 0xf0dcc0, 12, 14, 1.2); B.brick.wall(0, 9.4, 0, 14, .4, 14, 0xf0dcc0, 2.5, 2.5); dome(0, 12.5, 0, 6.3, 0xd2b084, 0, 1.8, 0xf0dcc0, 'brick');
  });
  place(-118, -160, Math.PI / 2, () => {
    B.brick.wall(0, 0, 18, 17, 6.5, 7, 0xffffff, 2.5, 2.5); pishtoq(20.8, 13, 11, 6.6, 8.6, 1.6);
    for (const s of [-1, 1]) { B.brick.wall(s * 19, 0, 18, 22, 6.5, 7, 0xffffff, 2.5, 2.5).wall(s * 26.5, 0, -1, 7, 6.5, 45, 0xffffff, 2.5, 2.5); niches(21.5, s * 9, s * 29, 4, 3, 4.4, .4, 0x6a4a2c); for (let i = 0; i < 5; i++) dome(s * 26.5, 6.5, -18 + i * 8.6, 2.4, 0xd2b084, 0, .5, 0xf0dcc0); col(s * 26.5, -1, 7, 45, 8); }
    B.brick.wall(0, 0, -20, 60, 6.5, 7, 0xffffff, 2.5, 2.5); for (let i = 0; i < 5; i++) dome(-18 + i * 9, 6.5, -20, 2.4, 0xd2b084, 0, .5, 0xf0dcc0); col(0, 18, 60, 7, 8); col(0, -20, 60, 7, 8);
  });
  for (const [a, b] of [[-30, -110], [-60, -104], [-90, -112], [-30, -212], [-64, -216], [-92, -210]]) trees.push([a, b, rr(1, 1.4)]);
}
function choyxona() {
  addPlace('choyxona', 'Milliy choyxona', -62, 0, 30, "Osh, somsa, kabob va ko'k choy.");
  B.pave.quad(-144, -62, -20, 62, .04, 0xd9cdb8, .2);
  place(-70, 0, Math.PI / 2, () => {
    B.plain.box(0, 0, 0, 60, 9.5, 26, 0xe9dcc4).box(0, 9.5, 0, 61, .6, 27, 0xcbb692).box(0, 0, 0, 60.6, 1, 26.6, 0x5d4a3b).box(0, 0, 13, 20, 15, 3, 0xeee2cc).box(0, 15, 13, 21, .7, 4, 0xcbb692);
    B.lattice.add(portalGeo(15, 14, 8.4, 11.5, .5), 0, 0, 14.4, 0xffffff, 0, .35, .35); B.glow.add(archGeo(8.4, 11.5, .1), 0, 0, 14.5, 0xb98a3a); B.plain.add(archGeo(3.6, 5.6, .2), 0, 0, 14.62, 0x6d4520);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (15 + i * 6); B.lattice.add(archGeo(4.4, 7, .2), x, 1.1, 13, 0xffffff, 0, .4, .4); B.glow.add(archGeo(3.2, 5.6, .12), x, 1.4, 13.15, 0xb98a3a); }
    dome(-20, 10, 0, 5, 0x1390ab, 0, 2.4); dome(20, 10, 0, 5, 0x1390ab, 0, 2.4); col(0, 1, 61, 28, 12);
    for (const [x, z] of [[-22, 24], [-13, 28], [13, 28], [22, 24], [-24, 34], [24, 34]]) { /* tapchanlar */
      B.plain.box(x, .45, z, 4, .15, 3.2, 0x7a4a22).box(x, .6, z - 1.5, 4, .5, .1, 0x7a4a22).box(x - 1.95, .6, z, .1, .5, 3.2, 0x7a4a22).box(x + 1.95, .6, z, .1, .5, 3.2, 0x7a4a22).box(x, .6, z - .9, 3.7, .12, 1.1, 0xa3202e).box(x - 1.3, .6, z + .2, 1, .12, 2, 0x8d1a35).box(x + 1.3, .6, z + .2, 1, .12, 2, 0x8d1a35).box(x, .6, z + .3, 1.3, .3, 1.3, 0xe8e0d0).cyl(x, .9, z + .3, .32, .2, .1, 0xe0a33c, 12).cyl(x + .4, .9, z, .08, .1, .16, 0x2563a8, 8);
      for (const a of [-1.9, 1.9]) for (const b of [-1.5, 1.5]) B.plain.cyl(x + a, 0, z + b, .07, .07, 2.7, 0x5e3717, 6); B.plain.roof(x, 2.7, z, 4.2, 3.4, .7, 0x8f4030, .3); col(x, z, 4, 3.2, .6);
    }
    const s = signMesh('MILLIY CHOYXONA', 13, 1.5, null, '#ffd77a'); s.position.set(0, 13.2, 15.1).applyMatrix4(BASE); s.rotation.y = Math.PI / 2; scene.add(s);
  });
}
function zapravka() {
  addPlace('zapravka', "Yoqilg'i shoxobchasi", -46, 160, 26, "AI-92, AI-95 va metan.");
  B.road.quad(-100, 126, -11, 194, .045, 0x808084, .12);
  place(-46, 160, Math.PI / 2, () => {
    B.plain.box(0, 6, 8, 34, 1.3, 17, 0xf3f1ec).box(0, 6.25, 8, 34.2, .7, 17.2, 0xc81e2c); for (const x of [-10, 0, 10]) for (const z of [3, 13]) { B.plain.box(x, 0, z, .6, 6, .6, 0xf0eee8).box(x, 0, z, .75, 1.1, .75, 0xc81e2c); B.glow.box(x + 4, 5.93, z, 2.4, .06, 1, 0xfff4d8); col(x, z, .8, .8, 6); }
    for (const x of [-10, 0, 10]) { B.plain.box(x, 0, 8, 1.6, .2, 7, 0xc9c4b8); for (const z of [6, 10]) { B.plain.box(x, .2, z, .9, 1.9, .7, 0xf0eee8).box(x, 1.7, z, .95, .45, .75, 0xc81e2c).box(x + .47, 1.2, z, .03, .35, .5, 0x18222c).box(x - .47, 1.2, z, .03, .35, .5, 0x18222c); } col(x, 8, 1.4, 6, 2); }
    B.plain.box(0, 0, -14, 26, 5, 9, 0xf0ece2).box(0, 4.2, -14, 26.4, .9, 9.4, 0xc81e2c).box(0, .4, -9.4, 18, 3.2, .1, 0x2a3b48); col(0, -14, 26, 9, 5);
    B.plain.box(24, 0, 28, 1.6, 7, .5, 0xc81e2c); const s = signMesh('BENZIN  METAN', 12, 1.2, '#c81e2c', '#fff'); s.position.set(0, 6.65, 16.75).applyMatrix4(BASE); s.rotation.y = Math.PI / 2; scene.add(s);
  });
}
function supermarket() {
  addPlace('market', 'Supermarket', 66, 160, 28, "Oziq-ovqat do'koni.", false);
  B.road.quad(11, 126, 58, 194, .045, 0x808084, .12); for (let i = 0; i < 9; i++) B.mark.quad(42, 130 + i * 7, 54, 130.15 + i * 7, .07, 0xe8e6dc);
  place(84, 160, -Math.PI / 2, () => {
    B.plain.box(0, 0, 0, 56, 9, 36, 0xf1eee6).box(0, 7, 0, 56.5, 2.4, 36.5, 0x0e7c66).box(0, 0, 0, 56.3, .7, 36.3, 0x3b4148).box(0, .7, 18, 40, 5, .2, 0x243542); for (let i = 0; i < 9; i++) B.plain.box(-20 + i * 5, .7, 18.1, .18, 5, .2, 0xd8d8d4); B.glow.box(0, 1, 18.15, 5, 4, .12, 0xcfe3ea); B.plain.box(0, 5.8, 20, 44, .3, 4, 0x0e7c66); col(0, 0, 56, 36, 9);
    const s = signMesh('SUPERMARKET', 20, 2, null, '#ffffff'); s.position.set(0, 8.2, 18.4).applyMatrix4(BASE); s.rotation.y = -Math.PI / 2; scene.add(s);
  });
}
function avtosalon() {
  addPlace('salon', 'Avtosalon', 55, 210, 24, "Shahrisabzdan jahongacha: Gentra'dan sportkargacha.", false); B.road.quad(34, 200, 78, 216, .045, 0x808084, .12);
  B.plain.box(56, 0, 222, 44, .35, 11, 0x2a2d32).box(56, 5.4, 221.5, 46, 1.5, 13, 0x15181d).box(56, .3, 227, 44, 5.2, .4, 0xeceae4).box(34.3, .3, 222, .4, 5.2, 11, 0xeceae4).box(77.7, .3, 222, .4, 5.2, 11, 0xeceae4).box(56, 5.3, 221.4, 45, .12, 12, 0xffffff); for (let i = 0; i < 12; i++) B.plain.box(34.5 + i * 3.91, .3, 216.6, .12, 5.1, .16, 0x2f3338);
  B.glass.box(56, .3, 216.7, 43, 5.1, .06, 0x32414c); for (let i = 0; i < 6; i++) B.glow.box(39 + i * 6.8, 5.2, 219.5, 4.6, .06, .5, 0xfff4e0); B.glow.box(56, 5.42, 214.98, 46, .08, .06, 0xfff4e0); col(56, 222, 44, 11, 7);
  const m = signMesh('AVTOSALON', 15, 1.3, null, '#ffffff'); m.position.set(56, 6.15, 214.94); m.rotation.y = Math.PI; scene.add(m);
}
function bozor() {
  addPlace('bozor', 'Dehqon bozori', -236, 0, 46, "Meva-sabzavot, non, ziravor va mashhur Shahrisabz do'ppilari.");
  B.pave.quad(-304, -62, -170, 62, .04, 0xcfc0a4, .2);
  const fr = [0xd8342a, 0xf08a1f, 0xf4c52c, 0x6aa632, 0x7a2850, 0xe8d8a0, 0x9a3b1c];
  place(-240, 0, Math.PI / 2, () => {
    for (let r = 0; r < 4; r++) { const z = -40 + r * 22;
      for (let i = 0; i < 7; i++) { const x = -42 + i * 14; B.plain.cyl(x, 0, z - 4, .15, .15, 5, 0x5a6a70, 8).cyl(x, 0, z + 4, .15, .15, 5, 0x5a6a70, 8); }
      B.dome.roof(0, 5, z, 90, 9, 2, [0x2f7fa3, 0x2e8a6a, 0x2f7fa3, 0xb5522e][r]);
      for (let i = 0; i < 12; i++) { const x = -40 + i * 7.2; B.plain.box(x, 0, z, 5.6, .95, 2.4, 0x8a6238).box(x, .95, z, 5.8, .08, 2.6, pick([0xe8e2d4, 0x3c7a58, 0x9c2c34])); for (let k = 0; k < 4; k++) B.plain.add(new THREE.ConeGeometry(.62, .7, 9), x - 2 + k * 1.35, 1.35, z + rr(-.3, .3), pick(fr)); col(x, z, 5.6, 2.4, 1); } }
    place(0, 57, 0, () => { B.brick.add(portalGeo(20, 11, 9, 8.6, 2), 0, 0, 0, 0xffffff, 0, .4, .4); B.tile.wall(0, 9, 2.05, 19, 1.5, .1, 0xffffff, 1.5, 1.5); for (const s of [-1, 1]) { col(s * 7.3, 1, 5.4, 2, 11); dome(s * 8.4, 11, 1, 1.5, 0x1390ab, 0, .8); } });
  });
  const s = signMesh('DEHQON BOZORI', 11, 1.2, null, '#ffffff'); s.position.set(-180.8, 9.75, 0); s.rotation.y = Math.PI / 2; scene.add(s);
}
const wheel = { g: new THREE.Group(), x: 240, z: 160, r: 19, y: 22, cabs: [] };
function park() {
  addPlace('park', "Madaniyat bog'i", 240, 160, 40, "Charxpalak, hovuz va soya-salqin daraxtlar.");
  B.pave.quad(176, 153, 304, 167, .05, 0xdccbb0, .25).quad(233, 96, 247, 224, .055, 0xdccbb0, .25); B.pave.cyl(240, 0, 160, 20, 20, .08, 0xdccbb0, 40, 40, 1);
  const wb = new Batch(), R = wheel.r;
  for (const z of [-1.4, 1.4]) { for (const r of [R, R * .62]) wb.add(new THREE.TorusGeometry(r, .16, 6, 60), 0, 0, z, 0xf2f2f2); for (let i = 0; i < 12; i++) { const g = new THREE.BoxGeometry(.16, R, .16); g.translate(0, R / 2, 0); g.rotateZ(i / 12 * TAU); wb.add(g, 0, 0, z, i % 2 ? 0x1b9aaa : 0xf2b632); } }
  { const g = new THREE.CylinderGeometry(.7, .7, 4, 16); g.rotateX(Math.PI / 2); wb.add(g, 0, 0, 0, 0xc81e2c); }
  const w = new THREE.Mesh(wb.geo(), MAT.plain); w.castShadow = true; wheel.g.add(w); wheel.rot = w; wheel.g.position.set(wheel.x, wheel.y, wheel.z); scene.add(wheel.g);
  for (let i = 0; i < 12; i++) { const c = new Batch(); c.box(0, -2.2, 0, 1.9, .9, 1.9, [0xc81e2c, 0x1b9aaa, 0xf2b632][i % 3]).box(0, -.3, 0, 2.1, .14, 2.1, 0xf2f2f2); for (const a of [-.9, .9]) for (const b of [-.9, .9]) c.box(a, -1.4, b, .07, 1.2, .07, 0xdddddd); const m = new THREE.Mesh(c.geo(), MAT.plain); wheel.g.add(m); wheel.cabs.push(m); }
  for (const z of [-3, 3]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.35, .5, 24, 10); g.rotateZ(s * .4); B.plain.add(g, wheel.x + s * 4.8, 11, wheel.z + z, 0xe8e8e8); }
  B.plain.box(240, 0, 160, 6, .5, 5, 0x9aa0a4); for (const s of [-1, 1]) col(240 + s * 9, 160, 1.4, 8, 6);
  B.plain.cyl(205, 0, 190, 14, 14.4, .5, 0xd8cbb2, 40); B.dome.cyl(205, .3, 190, 13.2, 13.2, .22, 0x2a8fa8, 40); col(205, 190, 24, 24, .6);
  for (let i = 0; i < 46; i++) { const a = rr(178, 302), b = rr(98, 222); if (hyp(a - 240, b - 160) > 27 && hyp(a - 205, b - 190) > 18 && Math.abs(b - 160) > 10 && Math.abs(a - 240) > 10) trees.push([a, b, rr(.8, 1.5), rnd() < .3 ? 1 : 0]); }
  for (let i = 0; i < 4; i++) { bench(228, 110 + i * 9, Math.PI / 2); bench(190 + i * 10, 150, 0); }
}

/* ---------- Turar joylar ---------- */
const WALLC = [0xe9dcc2, 0xdfcba8, 0xd8b88c, 0xe6d6cc, 0xcfd5cf, 0xe3c79b], ROOFC = [0x8c3329, 0x7a2c28, 0x2e4a72, 0x7a5a3c, 0x9b4a30, 0x5c5f63];
function house(w, d, detail = true) {
  const c = pick(WALLC), rc = pick(ROOFC), h = rnd() < .25 ? 6.4 : 3.5;
  B.plain.box(0, 0, 0, w, h, d, c).roof(0, h, 0, w, d, 2 + w * .06, rc); if (!detail) return;
  B.plain.box(0, 0, 0, w + .12, .5, d + .12, 0x8d8272); col(0, 0, w, d, h + 1);
  for (let y = 1; y < h - 1; y += 3) for (const s of [-1, 1]) { const n = Math.floor(w / 3); for (let i = 0; i < n; i++) { const x = (i + .5) * w / n - w / 2; if (s > 0 && y < 2 && i === (n >> 1)) { B.plain.box(x, 0, d / 2, 1.1, 2.2, .14, 0x5b3a1e); continue; } B.plain.box(x, y - .06, s * d / 2, 1.42, 1.56, .12, 0xf3efe6); (rnd() < .5 ? B.lit : B.glass).box(x, y, s * (d / 2 + .02), 1.2, 1.4, .13, 0x1d262e); B.plain.box(x, y, s * (d / 2 + .06), .07, 1.4, .1, 0xf3efe6).box(x, y - .14, s * (d / 2 + .1), 1.6, .07, .24, 0xe4dfd4); } }
}
function hovli(W, D) { /* devorli hovli, darvoza ko'chaga (+z) */
  const c = pick(WALLC), H = 2.3, g = rr(-W * .2, W * .2), a = W / 2 + g - 2, b = W / 2 - g - 2;
  B.plain.box(-W / 2 + a / 2, 0, D / 2, a, H, .3, c).box(W / 2 - b / 2, 0, D / 2, b, H, .3, c).box(-W / 2, 0, 0, .3, H, D, c).box(W / 2, 0, 0, .3, H, D, c).box(0, 0, -D / 2, W, H, .3, c).box(g, 0, D / 2, 3.8, 2.7, .16, pick([0x2f5d4a, 0x27486e, 0x6b3526, 0x1f6d78])).box(g, 2.7, D / 2, 4.4, .25, .7, 0x8c3329);
  for (const s of [-1, 1]) B.gold.box(g + s * .9, .5, D / 2 + .09, 1.3, 1.7, .04, 0xc79a45);
  col(0, D / 2, W, .5, H); col(-W / 2, 0, .5, D, H); col(W / 2, 0, .5, D, H); col(0, -D / 2, W, .5, H);
  place(rr(-2, 2), -D * .14, 0, () => house(W * rr(.55, .7), D * rr(.36, .46)));
  const p = new THREE.Vector3(W * .3, 0, D * .32).applyMatrix4(BASE); trees.push([p.x, p.z, rr(.55, .85)]);
}
function flat(W, D, fl) {
  const h = fl * 3.2 + .6, c = pick([0xf0d49a, 0xe9c27c, 0xf3e0b4, 0xe2cba6, 0xf0d9a4]);
  B.win.wall(0, .6, 0, W, fl * 3.2, D, c, 12.8, 12.8); B.plain.box(0, 0, 0, W + .3, .6, D + .3, 0x7f7466).box(0, h, 0, W + .8, .5, D + .8, 0xf1eadc).roof(0, h + .5, 0, W, D, 2.2, pick(ROOFC)); col(0, 0, W, D, h);
  for (let i = 0; i < Math.floor(W / 13); i++) { const x = -W / 2 + 7 + i * 13; B.plain.box(x, 0, D / 2 + .5, 2.6, 2.6, 1, 0xcbb692).box(x, 2.6, D / 2 + .9, 3.2, .2, 2, 0x8c3329).box(x, .1, D / 2 + 1.02, 1.3, 2.2, .06, 0x4b3325); if (fl > 2) for (let f = 1; f < fl; f++) B.plain.box(x + 5, .4 + f * 3.2, D / 2 + .5, 3, 1.1, 1, pick([0xe9e2d2, 0xbfd0d6])); }
}
function residential() {
  const blk = (i, j) => [X[i] + HW(i) + 8, Z[j] + HZ + 8, X[i + 1] - HW(i + 1) - 8, Z[j + 1] - HZ - 8];
  const houses = (i, j, skip) => { const [x0, z0, x1, z1] = blk(i, j), n = 5, W = (x1 - x0) / n, D = 26;
    for (let k = 0; k < n; k++) for (const [z, r] of [[z0 + D / 2, Math.PI], [z1 - D / 2, 0]]) place(x0 + (k + .5) * W, z, r, () => hovli(W - 1.2, D));
    for (let k = 0; k < 3; k++) for (const [x, r] of [[x0 + D / 2, -Math.PI / 2], [x1 - D / 2, Math.PI / 2]]) { const z = z0 + D + 4 + (k + .5) * (z1 - z0 - 2 * D - 8) / 3; if (!skip || !skip(x, z)) place(x, z, r, () => hovli((z1 - z0 - 2 * D - 8) / 3 - 1.2, D)); }
    for (let k = 0; k < 12; k++) trees.push([rr(x0 + 32, x1 - 32), rr(z0 + 34, z1 - 34), rr(.7, 1.2), rnd() < .3 ? 1 : 0]); };
  const flats = (i, j) => { const [x0, z0, x1, z1] = blk(i, j), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, f = () => pick([3, 4, 4, 5]);
    place(cx, z0 + 10, Math.PI, () => flat(77, 13, f())); place(cx, z1 - 10, 0, () => flat(77, 13, f())); place(x0 + 10, cz, -Math.PI / 2, () => flat(64, 13, f())); place(x1 - 10, cz, Math.PI / 2, () => flat(64, 13, f()));
    B.pave.quad(cx - 18, cz - 18, cx + 18, cz + 18, .04, 0xcfc3ae, .25); for (const [a, b] of [[-8, 0], [8, 0]]) { B.plain.box(cx + a, 0, cz + b, .1, 2.6, .1, 0xc81e2c).box(cx + a, 2.6, cz + b, 2.6, .1, .1, 0xf2b632); }
    for (let k = 0; k < 14; k++) { const a = rnd() * TAU, r = rr(21, 32); trees.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, rr(.8, 1.3)]); } };
  houses(0, 0); houses(0, 1); houses(0, 3); houses(0, 4); houses(3, 0); houses(3, 4); houses(3, 1);
  houses(3, 2, (x, z) => x < 200 && Math.abs(z - 20) < 60); flats(2, 0); flats(2, 1);
  /* zapravka va supermarket orqasidagi uylar */
  for (let k = 0; k < 4; k++) { place(-130, 112 + k * 32, -Math.PI / 2, () => hovli(29, 26)); place(134, 112 + k * 32, Math.PI / 2, () => hovli(29, 26)); }
  /* O'yinchi uyi */
  addPlace('uy', 'Sizning uyingiz', 194, 20, 18, "Dam olish va o'yinni saqlash.", false);
  B.pave.quad(167, 10, 200, 44, .05, 0xcfc3ae, .25);
  place(208, 20, -Math.PI / 2, () => { B.plain.box(0, 0, 0, 24, 6.6, 14, 0xefe3cc).roof(0, 6.6, 0, 24, 14, 3.4, 0x8c3329).box(0, 0, 0, 24.2, .7, 14.2, 0x8d8272).box(0, 3.4, 8.4, 12, .25, 3.4, 0x7a4c22); for (let i = 0; i < 5; i++) B.plain.cyl(-5.6 + i * 2.8, 0, 9.8, .1, .16, 3.4, 0x70451f, 8); B.plain.box(0, 0, 7, 1.4, 2.4, .2, 0x5b3a1e); for (const x of [-9, -5, 5, 9]) for (const y of [1, 4.2]) { B.plain.box(x, y - .06, 7, 1.7, 1.7, .12, 0xf3efe6); B.lit.box(x, y, 7.03, 1.5, 1.55, .13, 0x1d262e); } col(0, 0, 24, 14, 8); });
  for (const [a, b] of [[186, 2], [190, 56], [180, 66]]) trees.push([a, b, rr(.9, 1.2)]);
  /* shahar chetidagi uylar — uzoq manzara uchun */
  for (let k = 0; k < 430; k++) { const a = rnd() * TAU, r = 470 + rnd() * rnd() * 620, x = Math.cos(a) * r * .9, z = Math.sin(a) * r * 1.1; if (Math.abs(x) < 352 && Math.abs(z) < 432) continue; if (Math.abs(x - 392) < 18) continue; place(x, z, pick([0, Math.PI / 2]), () => house(rr(9, 16), rr(8, 11), false)); if (k % 2) trees.push([x + rr(9, 16), z + rr(-9, 9), rr(.8, 1.4), rnd() < .5 ? 1 : 0]); }
}

/* ---------- Daraxtlar (instanced) ---------- */
function buildTrees() {
  BASE = new THREE.Matrix4(); const card = (g, w, h, x, y, z, ry, tilt) => { const p = new THREE.PlaneGeometry(w, h); p.translate(0, h / 2, 0); p.rotateX(tilt); p.rotateY(ry); g.add(p, x, y, z); };
  /* yalang'och chinor: tana, shoxlar va qorli novdalar */
  const tw = new Batch(), tb = new Batch(), up = new THREE.Vector3(0, 1, 0), limb = (a, b, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 7, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())); const m = a.clone().add(b).multiplyScalar(.5); tb.add(g, m.x, m.y, m.z, 0x54473c, 0, 1, 1); };
  tb.cyl(0, 0, 0, .25, .33, 1.4, 0xd9d8d2, 10).cyl(0, 1.4, 0, .19, .25, 2.4, 0x5b4d41, 10);
  const grow = (a, d, l, r, n) => { const b = a.clone().addScaledVector(d, l); limb(a, b, r, r * .66); if (!n) { for (let i = 0; i < (MOBILE ? 1 : 2); i++) card(tw, 2.7, 2.7, b.x, b.y - .5, b.z, rnd() * TAU, rr(-.6, .6)); return; } for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + rnd(), e = d.clone().add(new THREE.Vector3(Math.cos(q), rr(.1, .5), Math.sin(q)).multiplyScalar(rr(.55, .85))).normalize(); grow(b, e, l * rr(.62, .8), r * .62, n - 1); } };
  for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + .4; grow(new THREE.Vector3(0, 3.7, 0), new THREE.Vector3(Math.cos(q) * .55, 1, Math.sin(q) * .55).normalize(), 1.7, .15, 2); } card(tw, 3.4, 3.4, 0, 5, 0, 0, 0); card(tw, 3.4, 3.4, 0, 5, 0, 1.57, 0);
  /* archa: qatlam-qatlam shoxlar */
  const fr = new Batch(), ft = new Batch(); ft.cyl(0, 0, 0, .1, .2, 5, 0x4a3b30, 8); for (let k = 0; k < 9; k++) { const y = 1 + k * .92, R = 2.5 * (1 - k / 9.8), n = MOBILE ? 6 : 9; for (let i = 0; i < n; i++) { const p = new THREE.PlaneGeometry(R * .95, R * 1.15, 1, 2), P = p.attributes.position; p.translate(0, -R * .55, 0); for (let v = 0; v < P.count; v++) { const q = -P.getY(v) / (R * 1.15); P.setZ(v, q * R * .96); P.setY(v, -q * q * R * .42); } p.computeVertexNormals(); p.rotateY(i / n * TAU + k * .7); fr.add(p, 0, y + .5, 0); } }
  const nrm = (g, y0) => { const G = g.geo(), P = G.attributes.position, N = G.attributes.normal; for (let i = 0; i < P.count; i++) { _v.set(P.getX(i), (P.getY(i) - y0) * .7 + 1.2, P.getZ(i)).normalize(); N.setXYZ(i, _v.x, _v.y, _v.z); } G.deleteAttribute('color'); return G; };
  const D = new THREE.Object3D(), mk = (g, m, L, sh) => { const q = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, i) => { D.position.set(t[0], 0, t[1]); D.rotation.y = t[0] * 7 + t[1]; D.scale.setScalar(t[2]); D.updateMatrix(); q.setMatrixAt(i, D.matrix); }); q.castShadow = sh; q.receiveShadow = true; scene.add(q); return q; };
  const gT = tb.geo(), gW = nrm(tw, 5), gF = nrm(fr, 4), gS = ft.geo(); /* hududlarga bo'lingan: ko'rinmaydiganlari chizilmaydi */
  const cells = new Map(); for (const t of trees) { const far = Math.abs(t[0]) > 345 || Math.abs(t[1]) > 425, k = (far ? 'f' + Math.floor(t[0] / 500) + Math.floor(t[1] / 500) : Math.floor((t[0] + 320) / 160) + ',' + Math.floor((t[1] + 400) / 160)) + (t[3] || 0); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); if (!far) col(t[0], t[1], .7, .7, 5); }
  for (const [k, L] of cells) { const c = k.endsWith('1'), s = k[0] !== 'f'; mk(c ? gS : gT, MAT.plain, L, s); mk(c ? gF : gW, c ? MAT.fir : MAT.leaf, L, s); }
}
let lampPools, halo, lampPos; const _glareT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.1, 'rgba(255,255,255,.5)'); q.addColorStop(.35, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, false);
/* eng yaqin chiroqlar haqiqiy nur beradi */
const _lo = [];
function litLamps(x, z) { _lo.length = 0; for (let i = 0; i < lampPos.length; i += 3) { const d = hyp(lampPos[i] - x, lampPos[i + 2] - z); if (d < 95) _lo.push([d, i]); } _lo.sort((a, b) => a[0] - b[0]); const far = _lo[NL]?.[0] ?? 95; lit.uL.value.forEach((v, k) => { const o = _lo[k]; if (!o || nightK < .05) return v.set(0, -99, 0, 0); v.set(lampPos[o[1]], 7, lampPos[o[1] + 2], nightK * 190 * clamp((far - o[0]) / 9, 0, 1)); }); }
function buildLamps() {
  const b = new Batch(), gl = new Batch(); b.cyl(0, 0, 0, .07, .13, 7.5, 0x4a5357, 8).box(0, 7.4, 1.1, .1, .1, 2.4, 0x4a5357).box(0, 7.3, 2.3, .34, .14, .9, 0x4a5357); gl.box(0, 7.24, 2.3, .28, .06, .8, 0xffe2a8);
  const m = new THREE.InstancedMesh(b.geo(), MAT.plain, lamps.length), h = new THREE.InstancedMesh(gl.geo(), MAT.glow, lamps.length), D = new THREE.Object3D();
  const pt = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,130,.75)'); q.addColorStop(.4, 'rgba(255,190,110,.3)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false);
  const pg = new THREE.PlaneGeometry(22, 22); pg.rotateX(-Math.PI / 2); pg.translate(0, .13, 3); lampPools = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), lamps.length);
  lamps.forEach((l, i) => { D.position.set(l[0], 0, l[1]); D.rotation.y = Math.atan2(l[2], l[3]); D.updateMatrix(); for (const q of [m, h, lampPools]) q.setMatrixAt(i, D.matrix); col(l[0], l[1], .3, .3, 7); }); m.castShadow = true; scene.add(m, h, lampPools);
  const hp = new Float32Array(lamps.length * 3); lamps.forEach((l, i) => { const a = Math.hypot(l[2], l[3]); hp.set([l[0] + l[2] / a * 2.3, 7.2, l[1] + l[3] / a * 2.3], i * 3); }); lampPos = hp; const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); halo = new THREE.Points(hg, new THREE.PointsMaterial({ map: _glareT, color: 0xffc27a, size: 5.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.frustumCulled = false; scene.add(halo);
}

/* ---------- Tog'lar, yer, osmon ---------- */
const mountMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
function buildLand() {
  const g = new THREE.PlaneGeometry(4400, 4400, 8, 8); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, winter(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 }), 'ground')); m.position.y = -.05; m.receiveShadow = true; scene.add(m);
  B.dome.quad(383, -2000, 401, 2000, .06, 0x3f5f6c); for (const x of [381.5, 402.5]) B.plain.box(x, 0, 0, 3, .5, 1100, 0xb8a98c);
  const n = 260, rows = 9, P = [], C = [], I = [], c = new THREE.Color(), nz = (a, s) => Math.sin(a * 3 + s) * .5 + Math.sin(a * 7 + s * 2.1) * .28 + Math.sin(a * 17 + s * 3.7) * .16 + Math.sin(a * 41 + s * 1.3) * .08 + Math.sin(a * 83 + s) * .05;
  for (let L = 0; L < 2; L++) { const R = L ? 1750 : 2050, H = L ? 240 : 430, b0 = P.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, t = j / rows, top = H * (.62 + .38 * nz(a, L * 5 + 1)) * (.75 + .25 * Math.cos(a - 1.2)), wob = Math.sin(a * 60 + j * 1.7) * 10 + Math.sin(a * 131 + j) * 7; P.push(Math.cos(a) * (R + t * 160 + wob), top * t + (j && j < rows ? wob * .6 : 0) - 6, Math.sin(a) * (R + t * 160 + wob));
      const sh = .5 + .5 * Math.sin(a * 60 + j * 2.3 + Math.sin(a * 23) * 3); c.set(0xc4ccd8).lerp(_c.set(0x59606e), sh * .8 * (1 - t * .5)); if (t > .5 + .2 * sh) c.lerp(_c.set(0xffffff), .85); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mg.setIndex(I); mountMat.side = THREE.DoubleSide;
  mountMat.onBeforeCompile = s => { s.uniforms.haze = hazeU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform vec3 haze;').replace('#include <opaque_fragment>', 'outgoingLight=mix(haze,outgoingLight,smoothstep(-30.,230.,vH)*.86);\n#include <opaque_fragment>'); };
  const mm = new THREE.Mesh(mg, mountMat); mm.frustumCulled = false; scene.add(mm);
}
const hazeU = { value: new THREE.Color() };
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, night: { value: 0 }, time: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sunC;uniform float night,time;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.6));float s=max(dot(v,sun),0.);
  c+=sunC*(pow(s,6.)*.22+pow(s,60.)*.5+smoothstep(.9995,.99985,s)*1.)*(1.-night)*.55;
  if(v.y>.015){vec2 p=v.xz/(v.y+.12);float k=fbm(p*1.1+time*.004);float cl=smoothstep(.22,.55,k)*smoothstep(.0,.12,v.y);float l=fbm(p*1.1+sun.xz*.18+time*.004);vec3 cc=mix(hor*1.1+sunC*.35*(1.-night*.93),mix(top,hor,.5)*.75,smoothstep(.4,.85,l));c=mix(c,cc,cl*.9);
  vec2 g=vec2(atan(v.z,v.x)*90.,v.y*150.);float st=step(.9965,h(floor(g)))*smoothstep(.45,.0,length(fract(g)-.5));c+=st*night*(1.-cl)*1.3;}c+=vec3(.06,.032,.014)*night*exp(-y*5.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

const sunL = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x6b6248, 1);
sunL.castShadow = true; sunL.shadow.mapSize.setScalar(MOBILE ? 1024 : 2048); { const s = sunL.shadow.camera; s.left = s.bottom = -75; s.right = s.top = 75; s.near = 10; s.far = 420; } sunL.shadow.bias = -.0004; sunL.shadow.normalBias = .06;
scene.add(sunL, sunL.target, hemi); scene.fog = new THREE.Fog(0xffffff, 30, 620);
/* soat: tepa, ufq, quyosh rangi, quyosh kuchi, atrof kuchi, tun darajasi */
const PAL = [[0, 0x05080f, 0x151a26, 0x8fa8e0, .3, .32, 1], [4.8, 0x080c17, 0x1c2130, 0x8fa8e0, .3, .34, 1], [6.6, 0x46536b, 0x9c8a86, 0xffb48a, .7, .7, .5], [8.2, 0x6f7f94, 0xb4bcc6, 0xffe9d2, 1.5, 1.25, 0], [13, 0x7587a0, 0xc2cad4, 0xfff4e8, 1.9, 1.4, 0], [15.6, 0x6b7b92, 0xb9bcc4, 0xffe6cc, 1.6, 1.2, 0], [17.2, 0x434d66, 0x9a9294, 0xf0b08c, .95, .8, .35], [18.4, 0x1c2438, 0x50525f, 0xa89aa0, .45, .5, .85], [19.6, 0x070b16, 0x1b202d, 0x8fa8e0, .3, .32, 1], [24, 0x05080f, 0x151a26, 0x8fa8e0, .3, .32, 1]];
const _a = new THREE.Color(), _b = new THREE.Color(), GLOWBASE = MAT.glow; let nightK = 0;
function setTime(t, px, pz) {
  let i = 0; while (PAL[i + 1][0] < t) i++; const p = PAL[i], q = PAL[i + 1], k = (t - p[0]) / (q[0] - p[0]), mix = (o, n) => o.copy(_a.set(p[n])).lerp(_b.set(q[n]), k), num = n => lerp(p[n], q[n], k);
  mix(skyU.top.value, 1); mix(skyU.hor.value, 2); mix(skyU.sunC.value, 3); mix(sunL.color, 3); sunL.intensity = num(4); hemi.intensity = num(5) * .8; nightK = skyU.night.value = num(6);
  hemi.color.copy(skyU.top.value).lerp(_a.set(0xffffff), .45); hemi.groundColor.copy(skyU.hor.value).multiplyScalar(.45); scene.fog.color.copy(skyU.hor.value).lerp(skyU.top.value, .12); hazeU.value.copy(skyU.hor.value);
  mountMat.color.copy(sunL.color).multiplyScalar(.12 + .3 * sunL.intensity).lerp(_a.set(0x0a0e18), nightK * .85);
  const a = (t - 6) / 12.8 * Math.PI, day = t > 5.6 && t < 19.4, s = skyU.sun.value; s.set(Math.cos(a), Math.sin(a) * .85, .42).normalize(); const L = day ? _v.set(s.x, Math.max(s.y, .2), s.z).normalize() : _v.set(.45, .75, -.4).normalize();
  const T = 150 / 1024, sx = Math.round(px / T) * T, sz = Math.round(pz / T) * T; sunL.target.position.set(sx, 0, sz); sunL.position.set(sx + L.x * 200, L.y * 200, sz + L.z * 200);
  MAT.win.emissiveIntensity = nightK * 1.1; MAT.glow.color.setScalar(.55 + nightK * 2.2); MAT.lit.emissive.setRGB(1, .6, .27).multiplyScalar(nightK * .9); lampPools.material.opacity = nightK * .3; if (halo) halo.material.opacity = nightK * .85; lit.uNight.value = nightK; carU.night.value = nightK; for (const m of signs) m.emissiveIntensity = .12 + nightK * .9;
}

/* Mahalla tafsilotlari: sariq gaz quvuri, simyog'och, qor uyumlari, svetofor va kameralar */
const sig = [], CAMS = [[0, 160, 1], [0, -160, -1], [160, 0, 1], [-160, 160, -1]];
const sigCol = (n, vert) => { const p = (now + (Math.floor(n / 6) + n % 6) % 2 * 13) % 26, q = vert ? p : (p + 13) % 26; return q < 10 ? 2 : q < 13 ? 1 : 0; }; /* 0 qizil, 1 sariq, 2 yashil */
function details() {
  const y = 0xd9a520; for (const i of [0, 1, 3]) for (const j of [0, 1, 3, 4]) { if ((i === 1 && j === 0) || (i === 1 && j === 1) || (i === 1 && j === 4) || (i === 1 && j === 3)) continue; const x0 = X[i] + HW(i) + 7.3, x1 = X[i + 1] - HW(i + 1) - 7.3; for (const z of [Z[j] + HZ + 7.3, Z[j + 1] - HZ - 7.3]) for (let x = x0; x < x1 - 1; x += 14) { const up = Math.round(x / 14) % 3 === 0 ? 4 : 2.7, w = Math.min(14, x1 - x), g = new THREE.CylinderGeometry(.045, .045, w, 6); g.rotateZ(Math.PI / 2); B.plain.add(g, x + w / 2, up, z, y).cyl(x, 0, z, .05, .05, 4, y, 6); } }
  /* simyog'ochlar */
  const L = []; for (const [i, s] of [[0, 1], [1, -1], [3, 1], [4, -1]]) { let pr = null; for (let z = -396; z < 400; z += 40) { if (Z.some(q => Math.abs(q - z) < 11)) { continue; } const x = X[i] + s * (HW(i) + 3.4); B.plain.cyl(x, 0, z, .11, .17, 8.6, 0x9b9a94, 8).box(x, 8, z, 1.7, .1, .1, 0x5b4634); for (const o of [-.75, 0, .75]) B.plain.cyl(x + o, 8.1, z, .04, .05, .16, 0xe8e8e0, 6); col(x, z, .3, .3, 8); if (pr != null) for (const o of [-.75, 0, .75]) for (let k = 0; k < 8; k++) { const f = t => [x + o, 8.25 - 2.6 * t * (1 - t), lerp(pr, z, t)]; L.push(...f(k / 8), ...f((k + 1) / 8)); } pr = z; } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1b1d22 })));
  /* bordyur bo'ylab qor uyumlari */
  const pg = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2), PP = pg.attributes.position; for (let i = 0; i < PP.count; i++) { const k = 1 + .13 * Math.sin(PP.getX(i) * 9 + PP.getZ(i) * 5) + .08 * Math.sin(PP.getZ(i) * 17); PP.setXYZ(i, PP.getX(i) * k, PP.getY(i) * k, PP.getZ(i) * k); } pg.computeVertexNormals();
  const M = [], D = new THREE.Object3D(); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x0 = X[i] + HW(i), x1 = X[i + 1] - HW(i + 1), z0 = Z[j] + HZ, z1 = Z[j + 1] - HZ, put = (x, z, r) => { if (inGap(x, z) || rnd() < .3) return; D.position.set(x, -.03, z); D.rotation.y = r + rr(-.12, .12); D.scale.set(rr(.45, .8), rr(.22, .55), rr(1.7, 3.6)); D.updateMatrix(); M.push(D.matrix.clone()); }; for (let z = z0 + 9; z < z1 - 8; z += 4.6) { put(x0 + 1, z, 0); put(x1 - 1, z, 0); } for (let x = x0 + 9; x < x1 - 8; x += 4.6) { put(x, z0 + 1, Math.PI / 2); put(x, z1 - 1, Math.PI / 2); } }
  const im = new THREE.InstancedMesh(pg, winter(new THREE.MeshStandardMaterial({ roughness: 1 }), 'pile'), M.length); M.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; scene.add(im);
  /* svetoforlar */
  const LB = [0, 1, 2, 3].map(() => [new Batch(), new Batch(), new Batch()]); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const hx = HW(i), px = X[i] - dx * (hx + 1) - dz * (hx + 1.1), pz = Z[j] - dz * (HZ + 1) + dx * (HZ + 1.1); if (dx && ((dx > 0 && !i) || (dx < 0 && i === 4))) continue; if (dz && ((dz > 0 && !j) || (dz < 0 && j === 5))) continue; const vert = dz !== 0, g = LB[((i + j) % 2) * 2 + (vert ? 0 : 1)];
    place(px, pz, Math.atan2(-dx, -dz), () => { B.plain.cyl(0, 0, 0, .06, .08, 3.9, 0x3a3f44, 8).box(0, 2.75, .08, .34, 1.02, .26, 0x17191c).box(0, 5.2, 0, .1, .1, .1, 0x3a3f44); B.plain.cyl(0, 3.8, 0, .05, .06, 1.9, 0x3a3f44, 8).box(-1.6, 5.5, 0, 3.3, .09, .09, 0x3a3f44).box(-3.1, 4.75, .08, .36, 1.06, .26, 0x17191c); for (const [x, y] of [[0, 2.75], [-3.1, 4.77]]) for (let k = 0; k < 3; k++) { const c = new THREE.CircleGeometry(.115, 16); g[k].add(c, x, y + .84 - k * .32, .225, [0xff2a1c, 0xffb020, 0x2bff7a][k]); } col(0, 0, .3, .3, 6); }); }
  LB.forEach((g, q) => { sig[q] = g.map(b => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), o = new THREE.Mesh(b.geo(), m); scene.add(o); return m; }); });
  /* tezlik kameralari */
  for (const [x, z, d] of CAMS) { const w = (x ? 7 : 11) + 1.4; for (const s of [-1, 1]) { B.plain.cyl(x + s * w, 0, z, .13, .17, 6.4, 0x8c939a, 10); col(x + s * w, z, .4, .4, 7); } B.plain.box(x, 6.3, z, w * 2, .22, .22, 0x8c939a); for (const q of x ? [-3.6, 3.6] : [-8, -3.6, 3.6, 8]) B.plain.box(x + q, 5.85, z, .3, .34, .62, 0xe9ebee).box(x + q, 5.93, z - .33 * Math.sign(q), .2, .2, .04, 0x111111); const s = signMesh('60', 1.1, 1.1, '#ffffff', '#111'); s.position.set(x + w - 1.2, 5.4, z + .14); scene.add(s); const r = new THREE.Mesh(new THREE.RingGeometry(.44, .58, 30), new THREE.MeshBasicMaterial({ color: 0xc81e2c, side: THREE.DoubleSide })); r.position.set(x + w - 1.2, 5.4, z + .15); scene.add(r); const e = s.clone(), f = r.clone(); e.rotation.y = f.rotation.y = Math.PI; e.position.set(x - w + 1.2, 5.4, z - .14); f.position.set(x - w + 1.2, 5.4, z - .15); scene.add(e, f); }
}
function sigTick() { sig.forEach((g, q) => { const n = q >> 1, c = sigCol(n, q % 2 === 0); g.forEach((m, k) => m.color.setScalar(k === c ? 2.6 : .07)); }); }
function buildWorld() {
  roads(); details(); oqsaroy(); jomeMasjid(); kokGumbaz(); dorusSaodat(); chorsu(); choyxona(); zapravka(); supermarket(); avtosalon(); bozor(); park(); residential(); buildLand(); buildTrees(); buildLamps();
  for (const k in B) { const m = new THREE.Mesh(B[k].geo(), MAT[k]); m.receiveShadow = true; m.castShadow = !['road', 'mark', 'pave', 'glow', 'lit', 'glass'].includes(k); scene.add(m); B[k] = null; }
}
