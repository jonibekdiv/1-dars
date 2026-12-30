/* Tayyor 3D mashina modellari (.glb / .gltf), three.js r160.
   Kodda chizilgan mashina (js/cars.js) o'chirilmaydi: u darrov ko'rinadi, uzoqdan ko'rinish va salon uchun ishlaydi,
   GLB yuklanmasa zaxira bo'lib qoladi. GLB tayyor bo'lsa, yaqindan qaraganda uning o'rniga chiqadi. */

/* ---------- SOZLASH: qaysi mashina qaysi faylni oladi ---------- */
/* Kalit: js/cars.js dagi CARS nomi (nexia, cobalt, gentra, malibu, ...).
   fayl     GLB manzili
   bur      model teskari yoki yon qarasa, burchak (gradus): 90, 180, -90. Yozilmasa o'zi aniqlaydi
   uzunlik  metrda; yozilmasa CARS dagi haqiqiy uzunlik olinadi
   y        yo'lga nisbatan qo'shimcha balandlik (metr), odatda kerak emas
   gildirak g'ildirak nomi uchun boshqa qolip, masalan /koleso/i
   boyoq    kuzov bo'yog'i materialining nomi, masalan /CarPaint/i: har mashina o'z rangini oladi
   telefon  true bo'lsa, telefonda ham yuklanadi (faqat yengil model uchun) */
const MODEL = {
  konsept: { fayl: 'modellar/konsept.glb', boyoq: /^Kuzov$/ },
  phantom: { fayl: 'modellar/phantom.glb', bur: 0, boyoq: /^Kuzov$/ },
  ghost: { fayl: 'modellar/ghost.glb', bur: 0, boyoq: /^Kuzov$/ },
  maybach: { fayl: 'modellar/maybach.glb', bur: 0, boyoq: /^Kuzov$/ },
  cls: { fayl: 'modellar/cls.glb', bur: 0, boyoq: /^Kuzov$/ },
  bentley: { fayl: 'modellar/bentley.glb', bur: 0, boyoq: /^Kuzov$/ },
  // cobalt: { fayl: 'modellar/cobalt.glb' },
  // malibu: { fayl: 'modellar/malibu.glb', bur: 180, boyoq: /CarPaint/i },
};

const GILDIRAK = /wheel|tire|tyre|(^|[^a-z])rim([^a-z]|$)|g.?ildirak|koleso/i, GILDIRAK_EMAS = /steer|arch|well|spare|zapas|cover_body/i;
const OLDI = /front|oldi|(^|[^a-z])f[lr]?([^a-z]|$)/i, KERAKMAS = /^(ground|shadow|backdrop)/i, BOYOQ = /paint|kuzov|^body|carrosserie|kraska/i;
const SOYASIZ = /^(Xrom|Salon|Rangli|Chiroq|Qizil|Panjara|Loyqora|wheel_(disk|qora|rangli))/; /* mayda qismlar soyasi kuzov soyasi ichida qoladi, chizilmasa tezroq */
const modelT = {}; /* tur -> tayyor qolip. Yo'q bo'lsa zaxira ko'rinadi */

/* ---------- 1. Yuklash ---------- */
const skript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Fayl topilmadi: ' + src)); }; document.head.append(s); });
async function modelFayl(url) {
  if (!THREE.GLTFLoader) await skript('lib/GLTFLoader.js'); /* yuklagich faqat model bo'lsa olinadi */
  const L = new THREE.GLTFLoader();
  if (location.protocol !== 'file:') return L.loadAsync(url);
  /* index.html ikki marta bosib ochilganda brauzer .glb ni o'qishga ruxsat bermaydi: modellar/qosh.html yasagan .glb.js olinadi */
  await skript(url + '.js'); const b = atob(window.GLB[url.split('/').pop()]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
  return L.parseAsync(a.buffer, '');
}

/* ---------- 2. O'lcham, yo'nalish va yo'lga tegish ---------- */
const _quti = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };
const nomi = o => { let s = ''; for (let q = o; q; q = q.parent) s += '|' + (q.name || ''); return s; }; /* tugunning o'zi va otalari */
const gildirakmi = (o, q) => { for (; o; o = o.parent) if (o.name && q.test(o.name)) return !GILDIRAK_EMAS.test(o.name); return false; };
function qolip(gltf, S, M) {
  const ich = gltf.scene, T = new THREE.Group(), T2 = new THREE.Group(); T.add(T2); T2.add(ich);
  /* chiroq va kamera olinadi: yangi chiroq hamma shaderni qayta yig'dirib, o'yinni qotiradi */
  const ket = []; ich.traverse(o => { if (o.isLight || o.isCamera || KERAKMAS.test(o.name)) ket.push(o); }); ket.forEach(o => o.removeFromParent());
  const G = []; ich.updateMatrixWorld(true); ich.traverse(o => { if (o.isMesh && gildirakmi(o, M.gildirak || GILDIRAK)) G.push(o); });

  let b = _quti(T); if (b.isEmpty()) throw new Error("Model ichida shakl yo'q"); let s = b.getSize(new THREE.Vector3());
  if (M.bur != null) T2.rotation.y = M.bur * Math.PI / 180;
  else { /* o'yinda mashina +z ga qaraydi: uzun tomoni z bo'lsin, nomida "front" bor g'ildirak oldinda tursin */
    if (s.x > s.z) T2.rotation.y = -Math.PI / 2; T.updateMatrixWorld(true);
    const z = L => L.reduce((a, o) => a + new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).z, 0) / L.length, F = G.filter(o => OLDI.test(nomi(o))), R = G.filter(o => !F.includes(o)); if (F.length && R.length && z(F) < z(R)) T2.rotation.y += Math.PI; }
  s = _quti(T).getSize(s); T2.scale.setScalar((M.uzunlik || S.L) / s.z); /* scale: model necha metr yoki santimetrda chizilgani farqsiz */
  b = _quti(T); let past = b.min.y; if (G.length) { const g = new THREE.Box3(); G.forEach(o => g.expandByObject(o, true)); past = g.min.y; }
  T2.position.set(-(b.min.x + b.max.x) / 2, -past + (M.y || 0), (S.zF + S.zR) / 2 - (b.min.z + b.max.z) / 2); /* eng past nuqta (g'ildirak) y = 0, ya'ni yo'l ustida */
  T.updateMatrixWorld(true);

  /* og'ir "Physical" material (shisha sinishi butun sahnani ikkinchi marta chizdiradi) oddiysiga almashadi */
  const MT = new Map(), mat = m => { if (!MT.has(m)) { let n = m; if (m.isMeshPhysicalMaterial) { n = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(n, m); n.defines = { STANDARD: '' }; }
    if (m.transmission > 0 || m.transparent && m.opacity < .95 || /glass|shisha|oyna|window/i.test(m.name) && !m.map && !/light|projector|lamp|trim|frame/i.test(m.name)) { if (n === m) n = m.clone(); n.transparent = true; n.color.setRGB(.012, .018, .02); n.opacity = .6; n.metalness = 0; n.roughness = .06; n.depthWrite = false; } /* oyna: o'yindagidek to'q shisha */ MT.set(m, n); } return MT.get(m); };
  let uch = 0, dona = 0; T.traverse(o => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material); o.castShadow = ![].concat(o.material).some(m => m.transparent) && !SOYASIZ.test(o.name); o.receiveShadow = true; const g = o.geometry; uch += (g.index ? g.index.count : g.attributes.position.count) / 3; dona++; });
  const gl = gildiraklar(G, T);
  if (!gl) console.warn(`[model] ${S.key}: 4 ta g'ildirak ajratilmadi (nomida "wheel" bo'lgan ${G.length} ta shakl topildi), ular aylanmaydi`);
  /* tom balandligi: TAXI yozuvi shu yerga qo'yiladi */
  T.updateMatrixWorld(true); const H = _quti(T).max.y; let tom = new THREE.Raycaster(new THREE.Vector3(.02, 50, -.05), new THREE.Vector3(0, -1, 0)).intersectObject(T, true)[0]?.point.y ?? H; if (tom < H * .8) tom = H; /* tomi ochiq mashina */
  console.info(`[model] ${S.key}: ${Math.round(uch)} uchburchak, ${dona} shakl${uch > 6e4 || dona > 40 ? " (og'ir: 60 000 va 40 dan kam bo'lgani yaxshi)" : ''}`);
  return { T, gl, tom, bq: M.boyoq || BOYOQ };
}

/* ---------- 3. G'ildiraklar ---------- */
/* Nomi bo'yicha topilgan shakllar to'rt burchakka ajratiladi, har biri o'z markazi atrofida aylanadigan guruhga o'tadi.
   Bitta shaklda ikki yoki to'rt g'ildirak birga bo'lsa ham (tayyor modellarda ko'p uchraydi) uchburchaklari bo'yicha bo'linadi. */
function gildiraklar(G, T) {
  if (!G.length) return null; const hamma = new THREE.Box3(); G.forEach(o => hamma.expandByObject(o, true)); const m = hamma.getCenter(new THREE.Vector3()), v = new THREE.Vector3(), Q = [0, 1, 2, 3].map(() => ({ q: new THREE.Box3(), L: [] })); /* tartib: old chap, old o'ng, orqa chap, orqa o'ng */
  for (const o of G) {
    const g = o.geometry.clone(), fl = (a, n) => { const F = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { F[i * n] = a.getX(i); F[i * n + 1] = a.getY(i); F[i * n + 2] = a.getZ(i); } return new THREE.BufferAttribute(F, n); };
    for (const k of ['position', 'normal']) if (g.attributes[k]) g.setAttribute(k, fl(g.attributes[k], 3)); g.deleteAttribute('tangent'); g.applyMatrix4(o.matrixWorld);
    const P = g.attributes.position, n = g.index ? g.index.count : P.count, I = i => g.index ? g.index.getX(i) : i, B = [[], [], [], []], teskari = o.matrixWorld.determinant() < 0;
    for (let i = 0; i + 2 < n; i += 3) { const a = I(i), b = I(i + 1), c = I(i + 2), x = P.getX(a) + P.getX(b) + P.getX(c), z = P.getZ(a) + P.getZ(b) + P.getZ(c), k = (z / 3 > m.z ? 0 : 2) + (x / 3 > m.x ? 0 : 1); teskari ? B[k].push(a, c, b) : B[k].push(a, b, c); for (const j of [a, b, c]) Q[k].q.expandByPoint(v.fromBufferAttribute(P, j)); }
    B.forEach((ix, k) => { if (!ix.length) return; const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(ix); h.boundingBox = Q[k].q; h.boundingSphere = new THREE.Sphere(); Q[k].L.push([h, [].concat(o.material)[0]]); }); }
  /* tekshiruv: har burchakda bittadan dumaloq narsa bo'lishi kerak, aks holda hech narsa buzilmaydi */
  const s = new THREE.Vector3(); for (const w of Q) { if (!w.L.length) return null; w.q.getSize(s); if (Math.abs(s.y - s.z) > .25 * s.y || s.x > s.y * 1.3) return null; }
  G.forEach(o => o.removeFromParent()); /* bolasi bo'lsa ham g'ildirak ichida: birga olinadi */
  return Q.map(w => { const c = w.q.getCenter(new THREE.Vector3()), r = w.q.getSize(s).y / 2, ich = new THREE.Group(); for (const [h, mt] of w.L) { w.q.getBoundingSphere(h.boundingSphere); const q = new THREE.Mesh(h, mt); q.position.copy(c).negate(); q.castShadow = !SOYASIZ.test(mt.name); ich.add(q); } return { c, r, ich }; });
}

/* ---------- Mashinaga qo'yish ---------- */
function modelQoy(c) {
  const t = modelT[c.type], m = c.m; if (!t || m.glb) return; const k = t.T.clone(true); /* shakl va rasm umumiy, xotira bir marta ketadi */
  m.tabiiy = m.near.children.filter(o => o !== c.drv && o !== c.pax && o !== c.c1 && o !== c.dr?.g && o !== SL.g && o !== oynaO.g && o !== arM); m.glb = k; m.near.add(k); if (c.dr) c.dr.g.visible = false;
  /* bo'yoq: rasmsiz kuzov materiali har mashinada alohida nusxa bo'ladi */
  let bm; k.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !t.bq.test(o.material.name) || o.material.map) return; bm ||= new Map(); if (!bm.has(o.material)) bm.set(o.material, o.material.clone()); o.material = bm.get(o.material); }); m.glbBoyoq = bm ? [...bm.values()] : []; m.glbBoyoq.forEach(q => q.color.copy(m.mats[0].color));
  if (t.gl) { /* aylantirish game.js dagi syncCar da: rotation.x = yurgan masofa / radius, oldingi ikkitasida rotation.y = rul */
    m.wheels.forEach(w => w.removeFromParent()); m.wr = t.gl[0].r; m.wheels = t.gl.map(w => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.position.copy(w.c); g.add(w.ich.clone(true)); m.add(g); return g; }); } else m.wheels.forEach(w => w.children.forEach(q => q.scale.setScalar(0)));
  const d = t.tom - c.S.H; m.body.children.forEach(o => { if (o !== m.near && o !== m.far && !o.isSprite && o.position.y > c.S.H) o.position.y += d; }); /* TAXI yozuvi va YPX chirog'i tomga tushadi */
  k.visible = m.ichkari !== true; m.tabiiy.forEach(o => o.visible = !k.visible);
}
/* salon ko'rinishida (C) kodda chizilgan mashina, tashqarida GLB ko'rinadi */
function modelKor(c) { if (modelKor.c === c) return; for (const [q, ich] of [[modelKor.c, false], [c, true]]) { if (!q) continue; q.m.ichkari = ich; if (!q.m.glb) continue; q.m.glb.visible = !ich; q.m.tabiiy.forEach(o => o.visible = ich); } modelKor.c = c; }

/* O'yin ochilgach, orqa fonda birma-bir yuklanadi: o'yin kutib turmaydi va xato bo'lsa ham davom etadi */
async function modelYukla() {
  for (const tur in MODEL) { const M = MODEL[tur], S = CARS[tur]; if (MOBILE && !M.telefon) continue;
    try {
      if (!S?.pt) throw new Error(`"${tur}" nomli yengil mashina CARS da yo'q`);
      const t = qolip(await modelFayl(M.fayl), S, M), sh = new THREE.Group(); sh.add(t.T.clone(true)); t.gl?.forEach(w => sh.add(w.ich.clone(true)));
      /* shader va rasmlar oldindan tayyorlanadi, mashina chiqqanda kadr to'xtamaydi */
      renderer.setRenderTarget(post.rt); const p = renderer.compileAsync(sh, cam, scene); renderer.setRenderTarget(null); await p;
      const R = new Set(); sh.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k in m) if (m[k]?.isTexture) R.add(m[k]); }); for (const x of R) { renderer.initTexture(x); await nafas(); }
      modelT[tur] = t; cars.forEach(c => { if (c.type === tur) modelQoy(c); });
    } catch (e) { /* zaxira: kodda chizilgan mashina joyida qoladi */
      console.warn(`[model] ${tur}: ${M.fayl} yuklanmadi, zaxira mashina ko'rsatilyapti.`, e);
      if (/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) toast(`${S?.name || tur}: 3D model yuklanmadi`, "Zaxira mashina ko'rsatilyapti"); /* faqat o'z kompyuteringizda chiqadi */
    } }
}
