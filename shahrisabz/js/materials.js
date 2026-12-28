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
  /* qor bosgan yalang'och shox-shabba */
  twig: canvasTex(512, 512, (g, w, h) => { const L = []; const br = (x, y, a, l, t) => { if (l < 20) return; let q = a; for (let i = 0; i < 4; i++) { const nx = x + Math.cos(q) * l / 4, ny = y + Math.sin(q) * l / 4; L.push([x, y, nx, ny, Math.max(1.6, t * (1 - i * .1))]); x = nx; y = ny; q += rr(-.14, .14); if (i > 0) br(x, y, q + (i % 2 ? 1 : -1) * rr(.45, .85), l * rr(.5, .66), t * .62); } br(x, y, q, l * .62, t * .7); };
    br(256, 508, -Math.PI / 2, 165, 7); br(250, 508, -Math.PI / 2 - .55, 135, 5); br(262, 508, -Math.PI / 2 + .55, 135, 5); g.lineCap = 'round'; for (const [c, o, k] of [['#4a3e36', 0, 1.15], ['#f4f7fc', -1.6, .85]]) { g.strokeStyle = c; for (const l of L) { g.lineWidth = l[4] * k + .5; g.beginPath(); g.moveTo(l[0], l[1] + o * l[4] * .3 - (o ? 1 : 0)); g.lineTo(l[2], l[3] + o * l[4] * .3 - (o ? 1 : 0)); g.stroke(); } } }, false),
  /* qorli archa shoxi */
  fir: canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 256; y += 5) { const W = (y / 256) ** .8 * 122; for (let i = 0; i < 26; i++) { const x = 128 + rr(-W, W), s = Math.sign(x - 128); g.strokeStyle = rnd() < .42 ? `hsl(212,30%,${rr(82, 96)}%)` : `hsl(${rr(120, 160)},${rr(18, 32)}%,${rr(12, 25)}%)`; g.lineWidth = rr(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * rr(5, 15), y + rr(6, 16)); g.stroke(); } } }, false)
};
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, ...o });
const MAT = {
  plain: std({}), dome: std({ roughness: .32, metalness: .08 }), gold: std({ roughness: .3, metalness: .55 }),
  win: std({ map: TEX.win, roughnessMap: TEX.winR, metalnessMap: TEX.winR, metalness: 1, roughness: 1, emissiveMap: TEX.winLit, emissive: 0xffffff, emissiveIntensity: 0 }),
  brick: std({ map: PH.brick[0], normalMap: PH.brick[1] }), lit: std({ roughness: .12, metalness: .3 }), glass: std({ roughness: .06, metalness: .55 }), banna: std({ map: TEX.banna, roughness: .7 }), tile: std({ map: TEX.tile, roughness: .5 }), lattice: std({ map: TEX.lattice, roughness: .6 }),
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
