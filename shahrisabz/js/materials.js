/* Teksturalar — hammasi kodda chiziladi */
function canvasTex(w, h, draw, rep = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function speckle(g, w, h, n, cols, s0, s1) { for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); const s = rr(s0, s1); g.fillRect(rnd() * w, rnd() * h, s, s); } }
function star(g, x, y, r) { for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } }
const litSet = [...Array(16)].map(() => rnd() < .45);
function windowCells(g, w, h, fn) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) fn(i * w / 4, j * h / 4, w / 4, litSet[j * 4 + i], j * 7 + i * 5); }
const TEX = {
  win: canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['rgba(0,0,0,.05)', 'rgba(120,90,50,.06)'], 1, 7);
    for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(60,45,35,.35)'; g.fillRect(0, j * 256 + 247, w, 4); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(60,45,35,.22)'; g.fillRect(i * 256, 0, 3, h); }
    windowCells(g, w, h, (x, y, s, lit, n) => { g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(x + 54, y + 50, 148, 156); g.fillStyle = '#f1efea'; g.fillRect(x + 58, y + 52, 140, 148); const pane = (a, b, c, d) => { const q = g.createLinearGradient(0, y + b, 0, y + b + d); q.addColorStop(0, '#4d5e6d'); q.addColorStop(.5, '#26313b'); q.addColorStop(1, '#141b21'); g.fillStyle = q; g.fillRect(x + a, y + b, c, d); if (n % 3) { g.fillStyle = ['', 'rgba(230,222,205,.5)', 'rgba(170,120,90,.45)'][n % 3]; g.fillRect(x + a, y + b, c * .45, d); } };
      pane(66, 60, 58, 40); pane(66, 106, 58, 86); pane(131, 60, 60, 132); g.fillStyle = '#c8c0b2'; g.fillRect(x + 48, y + 200, 160, 9); g.fillStyle = 'rgba(70,60,50,.3)'; g.fillRect(x + 52, y + 209, 152, 7); for (const k of [60, 120, 180]) { const q = g.createLinearGradient(0, y + 209, 0, y + 256); q.addColorStop(0, 'rgba(70,55,40,.28)'); q.addColorStop(1, 'rgba(70,55,40,0)'); g.fillStyle = q; g.fillRect(x + k, y + 209, 9, 47); }
      if (n % 5 === 2) { g.fillStyle = '#dcdcd8'; g.fillRect(x + 208, y + 150, 42, 34); g.fillStyle = '#8c8f90'; g.beginPath(); g.arc(x + 226, y + 167, 13, 0, TAU); g.fill(); } });
  }),
  winB: canvasTex(512, 512, (g, w, h) => { /* relyef: chuqur oyna, bo'rtgan rom va tokcha, suvoq g'adir-budurligi */
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.08)'], 1, 4); g.fillStyle = '#6a6a6a'; for (let j = 0; j < 4; j++) { g.fillRect(0, j * 128 + 123, w, 2); g.fillRect(j * 128, 0, 2, h); }
    windowCells(g, w, h, (x, y) => { g.fillStyle = '#e8e8e8'; g.fillRect(x + 28, y + 25, 72, 76); g.fillStyle = '#5a5a5a'; g.fillRect(x + 33, y + 30, 29, 20); g.fillRect(x + 33, y + 53, 29, 43); g.fillRect(x + 66, y + 30, 30, 66); g.fillStyle = '#fff'; g.fillRect(x + 24, y + 100, 80, 5); });
  }, true, false),
  winLit: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); windowCells(g, w, h, (x, y, s, lit, n) => { if (lit) { g.fillStyle = ['#ffc070', '#ffd9a0', '#e8efff'][n % 3]; g.fillRect(x + 33, y + 30, 29, 20); g.fillRect(x + 33, y + 53, 29, 43); g.fillRect(x + 66, y + 30, 30, 66); } }); }),
  winR: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#0e0'; g.fillRect(0, 0, w, h); windowCells(g, w, h, (x, y) => { g.fillStyle = '#018'; g.fillStyle = 'rgb(0,18,110)'; g.fillRect(x + 33, y + 30, 29, 66); g.fillRect(x + 66, y + 30, 30, 66); }); }, true, false),
  /* Oqsaroy uslubidagi g'isht va koshin naqshi */
  banna: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d2b083'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c4a072', '#dfc197', '#b99568'], 2, 7);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const a = (i + j) % 16, b = (i - j + 64) % 16; let c = 0; if (a < 2 || b < 2) c = '#1f3f93'; else if ((a === 8 && b > 5 && b < 13) || (b === 8 && a > 5 && a < 13)) c = '#2aa6ad'; if (c) { g.fillStyle = c; g.fillRect(i * 8 + .5, j * 8 + .5, 7, 7); } }
  }),
  tile: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1c3f96'; g.fillRect(0, 0, w, h);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { g.fillStyle = '#e9e2cf'; star(g, x, y, 36); g.fillStyle = '#1b8f9d'; star(g, x, y, 29); g.fillStyle = '#e8b93f'; star(g, x, y, 13); g.fillStyle = '#17307a'; star(g, x, y, 7); }
    g.strokeStyle = '#38b9c0'; g.lineWidth = 5; for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 256, 256); g.moveTo(k * 128 + 256, 0); g.lineTo(k * 128, 256); g.stroke(); }
  }),
  lattice: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8f6b34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6cb93'; g.lineWidth = 9;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (const a of [0, Math.PI / 4]) { g.save(); g.translate(i * 128, j * 128); g.rotate(a); g.strokeRect(-46, -46, 92, 92); g.restore(); }
  }),
  /* Oqsaroy: minoradagi yirik romblar, girih, bitik va lojuvard hoshiya */
  romb: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b98a58'; g.fillRect(0, 0, w, h); speckle(g, w, h, 4500, ['#a97a4a', '#cfa270', '#9c6d40', '#c69663'], 2, 6); g.fillStyle = 'rgba(70,40,20,.22)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1.5);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const d = Math.abs(i - 31.5) + Math.abs(j - 31.5), m = Math.min(d, 64 - d), k = Math.floor(m); let c = 0; if (d > 30 && d < 34) c = '#20284a'; else if (k > 21 && k < 25) c = '#4a2f22'; else if (k > 13 && k < 16) c = '#1f5f74'; else if (k > 5 && k < 8) c = '#3a2a2a'; else if (k < 2 && (i + j) % 2) c = '#1f7f8a'; if (c && rnd() < .94) { g.fillStyle = c; g.fillRect(i * 8 + .5, j * 8 + .5, 7, 6.6); } } }),
  girih: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6d4a30'; g.fillRect(0, 0, w, h); for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * 128 + (j % 2 ? 64 : 0), y = j * 128; g.fillStyle = '#e5dcc6'; star(g, x, y, 50); g.fillStyle = '#17809a'; star(g, x, y, 43); g.fillStyle = '#1b2f6e'; star(g, x, y, 30); g.fillStyle = '#e8dfca'; star(g, x, y, 15); g.fillStyle = '#b8862f'; star(g, x, y, 8); g.fillStyle = '#25a0a6'; g.save(); g.translate(x + 64, y); g.rotate(Math.PI / 4); g.fillRect(-13, -13, 26, 26); g.restore(); } g.strokeStyle = '#efe6d2'; g.lineWidth = 5; for (let k = -4; k < 8; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 512, 512); g.moveTo(k * 128, 512); g.lineTo(k * 128 + 512, 0); g.stroke(); } speckle(g, w, h, 900, ['rgba(120,80,45,.5)'], 2, 7); }),
  kufi: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#16276b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2aa3ac'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 40, 64 + Math.sin(i * 2) * 24, 15, 0, 5); g.stroke(); } g.strokeStyle = '#f2ead6'; g.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = 18 + i * 34; g.lineWidth = 8; g.beginPath(); if (i % 3) { g.moveTo(x, 18 + i % 2 * 12); g.lineTo(x - 3, 88); g.quadraticCurveTo(x - 18, 108, x - 34, 90); } else { g.arc(x, 78, 16, -2.6, 2.4); } g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(x - 8, 58); g.lineTo(x + 24, 50); g.stroke(); } g.fillStyle = '#c99a3d'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); }),
  naqsh: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#152a72'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + 32, y = j * 64 + 32; g.strokeStyle = '#2f9fb0'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 24, i + j, i + j + 4.6); g.stroke(); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#e9e2d0' : '#c99a3d'; g.beginPath(); g.arc(x + Math.cos(k * 1.047) * 10, y + Math.sin(k * 1.047) * 10, 5, 0, TAU); g.fill(); } g.fillStyle = '#1c8f9c'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } }),
  /* oq ganch o'ymakorligi (mehmonxona) */
  ganch: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fbf8f0'; g.lineWidth = 9; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) for (const a of [0, Math.PI / 4]) { g.save(); g.translate(i * 64, j * 64); g.rotate(a); g.strokeRect(-23, -23, 46, 46); g.restore(); } g.fillStyle = '#fbf8f0'; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(i * 64, j * 64, 8, 0, TAU); g.arc(i * 64 + 32, j * 64 + 32, 6, 0, TAU); g.fill(); } }),
  /* qor bosgan yalang'och shox-shabba */
  twig: canvasTex(512, 512, (g, w, h) => { const L = []; const br = (x, y, a, l, t) => { if (l < 20) return; let q = a; for (let i = 0; i < 4; i++) { const nx = x + Math.cos(q) * l / 4, ny = y + Math.sin(q) * l / 4; L.push([x, y, nx, ny, Math.max(1.6, t * (1 - i * .1))]); x = nx; y = ny; q += rr(-.14, .14); if (i > 0) br(x, y, q + (i % 2 ? 1 : -1) * rr(.45, .85), l * rr(.5, .66), t * .62); } br(x, y, q, l * .62, t * .7); };
    br(256, 508, -Math.PI / 2, 165, 7); br(250, 508, -Math.PI / 2 - .55, 135, 5); br(262, 508, -Math.PI / 2 + .55, 135, 5); g.lineCap = 'round'; for (const [c, o, k] of [['#4a3e36', 0, 1.15], ['#f4f7fc', -1.6, .85]]) { g.strokeStyle = c; for (const l of L) { g.lineWidth = l[4] * k + .5; g.beginPath(); g.moveTo(l[0], l[1] + o * l[4] * .3 - (o ? 1 : 0)); g.lineTo(l[2], l[3] + o * l[4] * .3 - (o ? 1 : 0)); g.stroke(); } } }, false),
  /* qorli archa shoxi */
  fir: canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 256; y += 5) { const W = (y / 256) ** .8 * 122; for (let i = 0; i < 26; i++) { const x = 128 + rr(-W, W), s = Math.sign(x - 128); g.strokeStyle = rnd() < .42 ? `hsl(212,30%,${rr(82, 96)}%)` : `hsl(${rr(120, 160)},${rr(18, 32)}%,${rr(12, 25)}%)`; g.lineWidth = rr(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * rr(5, 15), y + rr(6, 16)); g.stroke(); } } }, false)
};
/* ko'cha lavhalari: bitta katta rasmda */
const LABEL = [['DORIXONA', '#0b7a3e'], ['NOVVOYXONA', '#8a4a12'], ["GO'SHT DO'KONI", '#a11422'], ['SOMSA TANDIR', '#b5521b'], ['KAFE', '#3b2a52'], ['MEBEL', '#5a3b1c'], ['TELEFON SERVIS', '#123f86'], ['EHTIYOT QISMLAR', '#22262c'], ['SARTAROSHXONA', '#8c1f4e'], ['GULLAR', '#b0246b'], ['KIYIM-KECHAK', '#1d5a72'], ['KITOBLAR', '#205238'], ['BANK', '#0d3b7a'], ['OSHXONA', '#9c3412'], ['OZIQ-OVQAT', '#157347'], ["DO'PPI VA CHOPON", '#7a1f2b'], ['XOZMOLLAR', '#5b4a14'], ['STOMATOLOGIYA', '#0f7f8f'], ['NON VA PATIR', '#96561a'], ['QURILISH MOLLARI', '#a35a00'], ['SHINA MONTAJ', '#2b2f36'], ["BOLALAR DUNYOSI", '#c2410c'], ['AVTOYUVISH', '#0a5fa8'], ['MILLIY TAOMLAR', '#6b2d12'],
  ['KESH PALACE', '#5b1020'], ['HOTEL BEK', '#123a5a'], ['TUMOR HOTEL', '#3a2a66'], ['SHAHAR HOKIMIYATI', '#0b4f8a'], ['SHAHAR KASALXONASI', '#a8202c'], ['MAKTAB', '#1a5f9e'], ['SHAHRISABZ KINOTEATRI', '#7a1232'], ['TEXNIKUM', '#20558c'], ['PEDAGOGIKA INSTITUTI', '#1b3f77'], ['MADANIYAT SAROYI', '#6b1f2a'], ['RESTORAN KESH', '#7a3a10'], ["TO'YXONA VISOL", '#8c5a12'], ['1000 MAYDA', '#b02a30'], ['SUD', '#2f3b46'], ['RAYHON BOG\'I', '#1f6b3a'], ['YANGI KESH BOZORI', '#0f6b8a'], ['CHORSU BOZORI', '#0f6b8a'], ['AVTOSALON', '#15181d'], ['SUPERMARKET', '#0e7c66'], ['BENZIN  METAN', '#c81e2c'], ['MILLIY CHOYXONA', '#5b3214'], ['OSH MARKAZI', '#8a3b12'], ['BEKAT', '#1450a0'], ['QUVVATLASH', '#0a8a55'], ['UNIVERSITET', '#1b3f77'], ['MASJID', '#0c6b48'], ['HAMMOM', '#5b4a38'], ['POCHTA', '#1a4fa0'], ['OPTIKA', '#1f4f5f'], ['ZARGARLIK', '#6a4a08'], ['PARDALAR', '#6d2a5a'], ["NAVRO'Z BOG'I", '#0f7a4a'], ['ALOQA MARKAZI', '#14577a'], ['MEHMONXONA', '#4a2a66'], ['RESTORAN', '#7a2a14'], ["BOLALAR BOG'CHASI", '#c2560c'], ['SHIFOXONA', '#a8202c'], ['ICHKI ISHLAR', '#173a6b'], ['SOLIQ XIZMATI', '#1f5a4a'], ['MAKTAB BOZORI', '#a84a0a']];
TEX.sgn = canvasTex(2048, 1024, g => { LABEL.forEach(([t, c], i) => { const x = i % 4 * 512, y = (i >> 2) * 64; g.fillStyle = c; g.fillRect(x, y, 512, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 38px Arial Black, Arial, sans-serif'; g.fillText(t, x + 256, y + 34, 480); }); }, false);
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, ...o });
const MAT = {
  plain: std({}), dome: std({ roughness: .32, metalness: .08 }), gold: std({ roughness: .3, metalness: .55 }),
  win: std({ bumpMap: TEX.winB, bumpScale: 2.2, map: TEX.win, roughnessMap: TEX.winR, metalnessMap: TEX.winR, metalness: 1, roughness: 1, emissiveMap: TEX.winLit, emissive: 0xffffff, emissiveIntensity: 0 }),
  brick: std({ map: PH.brick[0], normalMap: PH.brick[1] }), gisht: std({ map: PH.brick[0], normalMap: PH.brick[1] }), lit: std({ roughness: .12, metalness: .3 }), glass: std({ roughness: .06, metalness: .55 }), banna: std({ bumpMap: TEX.banna, bumpScale: .9, map: TEX.banna, roughness: .7 }), tile: std({ bumpMap: TEX.tile, bumpScale: .7, map: TEX.tile, roughness: .5 }), lattice: std({ bumpMap: TEX.lattice, bumpScale: 1.6, map: TEX.lattice, roughness: .6 }),
  stuc: std({ roughness: .85 }), romb: std({ map: TEX.romb, roughness: .75 }), girih: std({ map: TEX.girih, roughness: .5 }), kufi: std({ map: TEX.kufi, roughness: .5 }), naqsh: std({ map: TEX.naqsh, roughness: .5 }), ganch: std({ map: TEX.ganch, roughness: .8 }), sgn: std({ map: TEX.sgn, emissiveMap: TEX.sgn, emissive: 0xffffff, emissiveIntensity: .1, roughness: .5 }),
  road: std({}), pave: std({ map: PH.pavers[0], normalMap: PH.pavers[1] }),
  mark: std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }), /* chiroqlar: kechasi yorishadi */
  leaf: new THREE.MeshStandardMaterial({ map: TEX.twig, alphaTest: .22, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .95 }), fir: new THREE.MeshStandardMaterial({ map: TEX.fir, alphaTest: .3, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .95 })
};
for (const k in MAT) if (k !== 'glow') winter(MAT[k], k === 'fir' ? 'leaf' : k);
const B = {}; for (const k in MAT) if (k !== 'leaf' && k !== 'fir') B[k] = new Batch();

/* Yozuvli lavha */
function signMesh(text, w, h, bg, fg, font = '900') {
  const t = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .62; g.font = `${font} ${s}px Unbounded, Arial Black, sans-serif`; const m = g.measureText(text).width; if (m > W * .9) { s *= W * .9 / m; g.font = `${font} ${s}px Unbounded, Arial Black, sans-serif`; } g.fillText(text, W / 2, H * .53); }, false);
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .15, transparent: !bg, roughness: .6 }); signs.push(m);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
const signs = [];
function label(t, x, y, z, w, h, ry = 0) { const i = LABEL.findIndex(l => l[0] === t); if (i < 0) return putSign(t, w, h, '#24333f', '#fff', x, y, z, ry); const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv; for (let k = 0; k < 4; k++) U.setXY(k, (i % 4 + .004 + U.getX(k) * .992) / 4, 1 - ((i >> 2) + .03 + (1 - U.getY(k)) * .94) / 16); B.sgn.add(g, x, y, z, 0xffffff, ry); }
