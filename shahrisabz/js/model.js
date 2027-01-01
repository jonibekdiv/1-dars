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
   raqam    raqam taxtasi joyi: [old y, z, qiyalik, orqa y, z, qiyalik] (metr, radian); yozilmasa chizilgan mashinadagi joyda turadi */
const MODEL = {
  konsept: { fayl: 'modellar/konsept.glb', raqam: [0.42, 2.19, -0.03, 0.675, -2.19, 0.18], boyoq: /^Kuzov$/ },
  phantom: { fayl: 'modellar/phantom.glb', raqam: [0.48, 2.996, -0.04, 0.675, -2.96, 0.24], bur: 0, boyoq: /^Kuzov$/ },
  ghost: { fayl: 'modellar/ghost.glb', raqam: [0.465, 2.781, 0, 0.585, -2.777, 0.03], bur: 0, boyoq: /^Kuzov$/ },
  maybach: { fayl: 'modellar/maybach.glb', raqam: [0.42, 2.735, -0.08, 0.6, -2.726, -0.04], bur: 0, boyoq: /^Kuzov$/ },
  cls: { fayl: 'modellar/cls.glb', raqam: [0.375, 2.492, 0, 0.72, -2.49, 0.22], bur: 0, boyoq: /^Kuzov$/ },
  bentley: { fayl: 'modellar/bentley.glb', raqam: [0.315, 2.196, -0.09, 0.765, -2.141, 0], bur: 0, boyoq: /^Kuzov$/ },
};
/* shahar ko'chalaridagi oddiy mashinalar, taksi va politsiya: [old raqam y, z, qiyalik, orqa y, z, qiyalik] */
const SHAHAR = {
  nexia: [.435, 2.26, -.01, .8, -2.255, -.02], cobalt: [.45, 2.245, -.06, .78, -2.175, -.05], gentra: [.42, 2.261, .02, .72, -2.091, .19], tracker: [.465, 2.118, -.05, .63, -2.068, .37], onix: [.495, 2.221, .07, .5, -2.226, 0], malibu: [.42, 2.47, .02, .81, -2.332, .08],
  matiz: [.435, 1.755, -.02, .7, -1.72, .1], damas: [.54, 1.745, .01, .705, -1.688, 0], jiguli: [.4, 2.03, 0, .585, -1.94, -.3], model3: [.42, 2.347, -.02, .72, -2.291, .28], gelik: [.63, 2.417, .02, .56, -2.19, 0] };
const diskT = T => T.traverse(o => { if (o.isMesh && /^wheel_(yal|rangli)/.test(o.material.name)) o.material.color.setScalar(.42); }); /* kumushrang disk quyoshda oppoq bo'lib ketmaydi */
for (const k in SHAHAR) MODEL[k] = { fayl: `modellar/${k}.glb`, bur: 0, boyoq: /^Kuzov$/, raqam: SHAHAR[k], sozla: /matiz|damas|onix|gelik/.test(k) ? null : diskT };
MODEL.ypx = { ...MODEL.cobalt };
/* bir xil mashinaning tayyor fayli ishlatiladi */
for (const [k, f] of [['m5', 'm5cs'], ['p911', 'p911a']]) MODEL[k] = { fayl: `modellar/${f}.glb`, bur: 0, boyoq: /^Kuzov$/, uzunlik: LYUKS[f][2], raqam: LYUKS[f][16] };
MODEL.sklass = { ...MODEL.maybach, uzunlik: CARS.maybach.L };

for (const k in LYUKS) MODEL[k] = { fayl: `modellar/${k}.glb`, bur: 0, boyoq: /^Kuzov$/, raqam: LYUKS[k][16] }; /* 50 ta qimmat mashina: js/lyuks.js */
/* drift mashinalari: rangi rasmda. Telefonda rasm to'rt barobar kichraytiriladi, xotira tejaladi */
for (const k of DRIFT) MODEL[k].sozla = T => { if (MOBILE) T.traverse(o => { const m = o.material?.map, i = m?.image; if (!i || i.width < 1500) return; const c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close?.(); const t = new THREE.CanvasTexture(c); t.colorSpace = m.colorSpace; t.flipY = false; m.dispose(); o.material.map = t; }); };

const GILDIRAK = /wheel|tire|tyre|(^|[^a-z])rim([^a-z]|$)|g.?ildirak|koleso/i, GILDIRAK_EMAS = /steer|arch|well|spare|zapas|cover_body/i;
const OLDI = /front|oldi|(^|[^a-z])f[lr]?([^a-z]|$)/i, KERAKMAS = /^(ground|shadow|backdrop)/i, BOYOQ = /paint|kuzov|^body|carrosserie|kraska/i;
const SOYASIZ = /^(Xrom|Salon|Rangli|Chiroq|Qizil|Panjara|Loyqora|Yaltiroq|wheel_(disk|qora|rangli|yal))/; /* mayda qismlar soyasi kuzov soyasi ichida qoladi, chizilmasa tezroq */
const modelT = {}; /* tur -> tayyor qolip. Yo'q bo'lsa zaxira ko'rinadi */

/* ---------- 1. Yuklash ---------- */
const skript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('Fayl topilmadi: ' + src)); }; document.head.append(s); });
async function modelFayl(url) {
  if (!THREE.GLTFLoader) await skript('lib/GLTFLoader.js'); /* yuklagich faqat model bo'lsa olinadi */
  const L = new THREE.GLTFLoader();
  if (location.protocol !== 'file:') return L.loadAsync(url);
  /* index.html ikki marta bosib ochilganda brauzer .glb ni o'qishga ruxsat bermaydi: modellar/qosh.html yasagan .glb.js olinadi */
  await skript(url + '.js'); const n = url.split('/').pop(), b = atob(window.GLB[n]); delete window.GLB[n]; const a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
  return L.parseAsync(a.buffer, '');
}

/* ---------- 2. O'lcham, yo'nalish va yo'lga tegish ---------- */
/* aniq: har nuqta tekshiriladi (sekin). O'zimizning fayllar o'qlarga parallel, chegarasi faylning o'zida yozilgan */
const _quti = (o, aniq = true) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, aniq); };
const nomi = o => { let s = ''; for (let q = o; q; q = q.parent) s += '|' + (q.name || ''); return s; }; /* tugunning o'zi va otalari */
const gildirakmi = (o, q) => { for (; o; o = o.parent) if (o.name && q.test(o.name)) return !GILDIRAK_EMAS.test(o.name); return false; };
function qolip(gltf, S, M) {
  const aniq = M.bur == null, ich = gltf.scene, T = new THREE.Group(), T2 = new THREE.Group(); T.add(T2); T2.add(ich);
  /* chiroq va kamera olinadi: yangi chiroq hamma shaderni qayta yig'dirib, o'yinni qotiradi */
  const ket = []; ich.traverse(o => { if (o.isLight || o.isCamera || KERAKMAS.test(o.name)) ket.push(o); }); ket.forEach(o => o.removeFromParent());
  const G = []; ich.updateMatrixWorld(true); ich.traverse(o => { if (o.isMesh && gildirakmi(o, M.gildirak || GILDIRAK)) G.push(o); });

  let b = _quti(T, aniq); if (b.isEmpty()) throw new Error("Model ichida shakl yo'q"); let s = b.getSize(new THREE.Vector3());
  if (M.bur != null) T2.rotation.y = M.bur * Math.PI / 180;
  else { /* o'yinda mashina +z ga qaraydi: uzun tomoni z bo'lsin, nomida "front" bor g'ildirak oldinda tursin */
    if (s.x > s.z) T2.rotation.y = -Math.PI / 2; T.updateMatrixWorld(true);
    const z = L => L.reduce((a, o) => a + new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).z, 0) / L.length, F = G.filter(o => OLDI.test(nomi(o))), R = G.filter(o => !F.includes(o)); if (F.length && R.length && z(F) < z(R)) T2.rotation.y += Math.PI; }
  s = _quti(T, aniq).getSize(s); T2.scale.setScalar((M.uzunlik || S.L) / s.z); /* scale: model necha metr yoki santimetrda chizilgani farqsiz */
  b = _quti(T, aniq); let past = b.min.y; if (G.length) { const g = new THREE.Box3(); G.forEach(o => g.expandByObject(o, aniq)); past = g.min.y; }
  T2.position.set(-(b.min.x + b.max.x) / 2, -past + (M.y || 0), (S.zF + S.zR) / 2 - (b.min.z + b.max.z) / 2); /* eng past nuqta (g'ildirak) y = 0, ya'ni yo'l ustida */
  T.updateMatrixWorld(true); M.sozla?.(T);

  /* og'ir "Physical" material (shisha sinishi butun sahnani ikkinchi marta chizdiradi) oddiysiga almashadi */
  const MT = new Map(), mat = m => { if (!MT.has(m)) { let n = m; if (m.isMeshPhysicalMaterial) { n = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(n, m); n.defines = { STANDARD: '' }; }
    if (m.transmission > 0 || m.transparent && m.opacity < .95 || /glass|shisha|oyna|window/i.test(m.name) && !m.map && !/light|projector|lamp|trim|frame/i.test(m.name)) { if (n === m) n = m.clone(); n.transparent = true; n.color.setRGB(.012, .018, .02); n.opacity = .6; n.metalness = 0; n.roughness = .06; n.depthWrite = false; } /* oyna: o'yindagidek to'q shisha */ n.defines = { ...n.defines, MASHINA: 1 }; MT.set(m, n); } return MT.get(m); };
  let uch = 0, dona = 0; T.traverse(o => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material); o.castShadow = ![].concat(o.material).some(m => m.transparent) && !SOYASIZ.test(o.name); o.receiveShadow = true; const g = o.geometry; uch += (g.index ? g.index.count : g.attributes.position.count) / 3; dona++; });
  if (SHAHAR[S.key] || S.key === 'ypx') chiroqAjrat(T, S); const gl = gildiraklar(G, T);
  if (!gl) console.warn(`[model] ${S.key}: 4 ta g'ildirak ajratilmadi (nomida "wheel" bo'lgan ${G.length} ta shakl topildi), ular aylanmaydi`);
  /* tom balandligi: TAXI yozuvi shu yerga qo'yiladi */
  const tomi = () => { const H = _quti(T, aniq).max.y; let y = new THREE.Raycaster(new THREE.Vector3(.02, 50, -.05), new THREE.Vector3(0, -1, 0)).intersectObject(T, true)[0]?.point.y ?? H; return y < H * .8 ? H : y; /* tomi ochiq mashina */ };
  console.info(`[model] ${S.key}: ${Math.round(uch)} uchburchak, ${dona} shakl${uch > 6e4 || dona > 40 ? " (og'ir: 60 000 va 40 dan kam bo'lgani yaxshi)" : ''}`);
  return { T, gl, get tom() { return this._tom ??= tomi(); }, bq: M.boyoq || BOYOQ };
}

/* ---------- 2b. Faralar va orqa chiroqlar kuzovdan ajratiladi: kechasi yonadi, tormozda yorishadi, ichida reflektor naqshi bor ---------- */
const chiroqM = old => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: old ? .25 : 0, emissive: old ? 0xfff0d2 : 0xff0a03 }); m.defines = { STANDARD: '', MASHINA: 1, USE_UV: '' }; m.name = old ? 'Chiroq_old' : 'Chiroq_orqa';
  m.onBeforeCompile = s => { LU(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', old ? `{vec2 q=vUv;float a=length((q-vec2(.36,.52))*vec2(1.7,1.)),b=length((q-vec2(.74,.5))*vec2(1.7,1.)),h=.5+.5*sin(q.x*64.);diffuseColor.rgb*=.55+.45*h;totalEmissiveRadiance*=.1+2.*exp(-a*a*30.)+.8*exp(-b*b*40.)+.1*h;}`
    : `{vec2 q=vUv;vec2 c=abs(fract(q*vec2(13.,9.))-.5);float k=smoothstep(.5,.12,max(c.x,c.y)),a=length((q-vec2(.68,.56))*vec2(1.3,1.)),b=length((q-vec2(.26,.5))*vec2(1.6,1.)),r=smoothstep(.0,.05,q.y)*smoothstep(1.,.95,q.y);diffuseColor.rgb*=(.45+.75*k)*(.5+.5*r);totalEmissiveRadiance*=(.1+.85*exp(-a*a*10.)+.3*exp(-b*b*18.))*(.25+.75*k)*r;}`); };
  m.customProgramCacheKey = () => 'chiroq' + old; return m; };
let faraM;
function chiroqAjrat(T, S) {
  const H = S.L / 2, oz = (S.zF + S.zR) / 2, L = [[], []], v = new THREE.Vector3(), nm = new THREE.Matrix3(), C = new THREE.Color(); T.updateMatrixWorld(true);
  T.traverse(o => { const g = o.isMesh && o.geometry, c = g?.attributes.color, I = g?.index; if (!c || !I || /^wheel|Salon/.test(o.material.name)) return; const P = g.attributes.position, N = g.attributes.normal, q = [], tx = o.matrixWorld.determinant() < 0; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), r = c.getX(a), gr = c.getY(a), b = c.getZ(a); v.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld); const z = (v.z - oz) / H, x = Math.abs(v.x) / H, y = v.y / H;
      const k = z < -.7 && x > .1 && y > .16 && r > .15 && gr < r * .3 && b < r * .3 ? 1 : z > .7 && x > .17 && y > .24 && y < .45 && gr >= .5 && b > .45 ? 0 : -1;
      if (k < 0) { q.push(a, I.getX(i + 1), I.getX(i + 2)); continue; }
      for (const t of tx ? [0, 2, 1] : [0, 1, 2]) { const e = I.getX(i + t); v.fromBufferAttribute(P, e).applyMatrix4(o.matrixWorld); const p = [v.x, v.y, v.z]; v.fromBufferAttribute(N, e).applyMatrix3(nm).normalize(); L[k].push([...p, v.x, v.y, v.z, c.getX(e), c.getY(e), c.getZ(e)]); } }
    if (q.length < I.count) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(q); o.geometry = h; } });
  L.forEach((A, k) => { if (A.length < 60) return; let x0 = 9, x1 = 0, y0 = 9, y1 = 0; for (const p of A) { const x = Math.abs(p[0]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const g = new THREE.BufferGeometry(), F = (n, f) => new THREE.Float32BufferAttribute(A.flatMap(f), n); g.setAttribute('position', F(3, p => p.slice(0, 3))); g.setAttribute('normal', F(3, p => p.slice(3, 6))); g.setAttribute('color', F(3, p => p.slice(6, 9))); g.setAttribute('uv', F(2, p => [(Math.abs(p[0]) - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0)]));
    const q = new THREE.Mesh(g, k ? chiroqM(false) : faraM ||= chiroqM(true)); q.name = k ? 'orqaCh' : 'oldCh'; q.receiveShadow = true; T.add(q); const z = A.map(p => p[2]); q.userData.ch = [x0 + (x1 - x0) * (k ? .6 : .4), (y0 + y1) / 2, k ? Math.min(...z) - .03 : Math.max(...z) + .03]; });
}

/* ---------- 3. G'ildiraklar ---------- */
/* Nomi bo'yicha topilgan shakllar to'rt burchakka ajratiladi, har biri o'z markazi atrofida aylanadigan guruhga o'tadi.
   Bitta shaklda ikki yoki to'rt g'ildirak birga bo'lsa ham (tayyor modellarda ko'p uchraydi) uchburchaklari bo'yicha bo'linadi. */
function gildiraklar(G, T) {
  if (!G.length) return null; const hamma = new THREE.Box3(); G.forEach(o => hamma.expandByObject(o, true)); const m = hamma.getCenter(new THREE.Vector3()), v = new THREE.Vector3(), Q = [0, 1, 2, 3].map(() => ({ q: new THREE.Box3(), L: [] })); /* tartib: old chap, old o'ng, orqa chap, orqa o'ng */
  for (const o of G) {
    /* nuqtalar bir marta dunyo o'lchamiga o'tkaziladi, qolgan xossalar umumiy qoladi */
    const e0 = o.geometry, g = new THREE.BufferGeometry(); for (const k in e0.attributes) if (k !== 'tangent') g.setAttribute(k, e0.attributes[k]); g.index = e0.index;
    const ot = (a, kop) => { const F = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); kop(v); F[i * 3] = v.x; F[i * 3 + 1] = v.y; F[i * 3 + 2] = v.z; } return new THREE.BufferAttribute(F, 3); }, NM = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    g.setAttribute('position', ot(e0.attributes.position, q => q.applyMatrix4(o.matrixWorld))); if (e0.attributes.normal) g.setAttribute('normal', ot(e0.attributes.normal, q => q.applyMatrix3(NM).normalize()));
    const P = g.attributes.position, A = P.array, J = g.index?.array, n = J ? J.length : P.count, B = [0, 1, 2, 3].map(() => new Uint32Array(n)), N = [0, 0, 0, 0], teskari = o.matrixWorld.determinant() < 0;
    const C = [0, 1, 2, 3].map(() => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
    for (let i = 0; i + 2 < n; i += 3) { const a = J ? J[i] : i, b = J ? J[i + 1] : i + 1, c = J ? J[i + 2] : i + 2, k = ((A[a * 3 + 2] + A[b * 3 + 2] + A[c * 3 + 2]) / 3 > m.z ? 0 : 2) + ((A[a * 3] + A[b * 3] + A[c * 3]) / 3 > m.x ? 0 : 1), D = B[k], q = C[k]; let w = N[k]; D[w++] = a; D[w++] = teskari ? c : b; D[w++] = teskari ? b : c; N[k] = w; for (let t = w - 3; t < w; t++) for (let x = 0; x < 3; x++) { const y = A[D[t] * 3 + x]; if (y < q[x]) q[x] = y; if (y > q[x + 3]) q[x + 3] = y; } }
    C.forEach((q, k) => { if (N[k]) Q[k].q.expandByPoint(v.set(q[0], q[1], q[2])).expandByPoint(v.set(q[3], q[4], q[5])); });
    B.forEach((D, k) => { if (!N[k]) return; const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(new THREE.BufferAttribute(P.count < 65536 ? Uint16Array.from(D.subarray(0, N[k])) : D.slice(0, N[k]), 1)); h.boundingBox = Q[k].q; h.boundingSphere = new THREE.Sphere(); Q[k].L.push([h, [].concat(o.material)[0]]); }); }
  /* tekshiruv: har burchakda bittadan dumaloq narsa bo'lishi kerak, aks holda hech narsa buzilmaydi */
  const s = new THREE.Vector3(); for (const w of Q) { if (!w.L.length) return null; w.q.getSize(s); if (Math.abs(s.y - s.z) > .25 * s.y || s.x > s.y * 1.3) return null; }
  G.forEach(o => o.removeFromParent()); /* bolasi bo'lsa ham g'ildirak ichida: birga olinadi */
  return Q.map(w => { const c = w.q.getCenter(new THREE.Vector3()), r = w.q.getSize(s).y / 2, ich = new THREE.Group(); for (const [h, mt] of w.L) { w.q.getBoundingSphere(h.boundingSphere); const q = new THREE.Mesh(h, mt); q.position.copy(c).negate(); q.castShadow = !SOYASIZ.test(mt.name); ich.add(q); } return { c, r, ich }; });
}

/* ---------- 3b. Yon bezak: politsiya chizig'i va taksi katagi GLB eshigining o'z egriligiga yopishadi ---------- */
/* Har katakda kuzovning eng tashqi nuqtasi topiladi (nur otilmaydi, uchburchaklar bir marta aylanib chiqiladi: 10 ms atrofida). Pastki chet g'ildirak kamarini aylanib o'tadi */
function yonBezak(t, S, y0, y1, zA, zB) {
  const d = .012, nz = Math.round((zB - zA) / .03), ny = Math.ceil((y1 - y0) / d), X = [1, -1].map(() => new Float32Array((nz + 1) * (ny + 1))), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), dz = (zB - zA) / nz, dy = (y1 - y0) / ny;
  t.T.updateMatrixWorld(true); t.T.traverse(o => { if (!o.isMesh || o.material.transparent || !/Kuzov/.test(o.material.name)) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld); if (Math.max(a.y, b.y, c.y) < y0 || Math.min(a.y, b.y, c.y) > y1) continue;
      const D = (b.z - a.z) * (c.y - a.y) - (c.z - a.z) * (b.y - a.y); if (Math.abs(D) < 1e-9) continue; const M = X[a.x + b.x + c.x > 0 ? 0 : 1], i0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - zA) / dz)), i1 = Math.min(nz, Math.floor((Math.max(a.z, b.z, c.z) - zA) / dz)), j0 = Math.max(0, Math.ceil((Math.min(a.y, b.y, c.y) - y0) / dy)), j1 = Math.min(ny, Math.floor((Math.max(a.y, b.y, c.y) - y0) / dy));
      for (let p = i0; p <= i1; p++) for (let q = j0; q <= j1; q++) { const z = zA + p * dz - a.z, y = y0 + q * dy - a.y, u = (z * (c.y - a.y) - (c.z - a.z) * y) / D, v = ((b.z - a.z) * y - z * (b.y - a.y)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const x = Math.abs(a.x + u * (b.x - a.x) + v * (c.x - a.x)), k = p * (ny + 1) + q; if (x > M[k]) M[k] = x; } } });
  /* eshik va bamper orasidagi tirqishlar to'ldiriladi */ const N = ny + 1; for (const M of X) for (const [sh, n, m] of [[1, ny, nz], [N, nz, ny]]) for (let l = 0; l <= m; l++) { const o = sh === 1 ? l * N : l; for (let i = 1; i < n; i++) if (!(M[o + i * sh] > S.W * .4)) { let e = i; while (e < n && !(M[o + e * sh] > S.W * .4)) e++; const A = M[o + (i - 1) * sh], B = M[o + e * sh]; if (e - i < (sh === 1 ? 6 : 3) && A > S.W * .4 && B > S.W * .4) for (let k = i; k < e; k++) M[o + k * sh] = A + (B - A) * (k - i + 1) / (e - i + 1); i = e; } }
  const P = [], U = [], I = [], r = 7; X.forEach((M, s) => { const sg = s ? -1 : 1, asos = P.length / 3, bor = [];
    for (let p = 0; p <= nz; p++) { const k = p * (ny + 1); let q = ny; while (q > 0 && M[k + q - 1] > S.W * .4 && Math.abs(M[k + q - 1] - M[k + q]) < .045) q--; bor.push(M[k + ny] > S.W * .4 && q < ny - 3); for (let j = 0; j <= r; j++) { const f = q + (ny - q) * j / r, e = Math.floor(f), h = M[k + e] + ((M[k + Math.min(ny, e + 1)] || M[k + e]) - M[k + e]) * (f - e), u = p / nz; P.push(sg * (h + .006), y0 + f * dy, zA + p * dz); U.push(s ? u : 1 - u, f / ny); } }
    for (let p = 0; p < nz; p++) if (bor[p] && bor[p + 1]) for (let j = 0; j < r; j++) { const A = asos + p * (r + 1) + j, B = A + r + 1; s ? I.push(A, B, A + 1, B, B + 1, A + 1) : I.push(A, A + 1, B, B, A + 1, B + 1); } });
  if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let taksiM; const taksiMat = () => taksiM ||= new THREE.MeshStandardMaterial({ roughness: .35, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTex(1024, 64, (g, w, h) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 32; i++) { g.fillStyle = (i + j) % 2 ? '#111' : '#ffc400'; g.fillRect(i * 32, j * 32, 32, 32); } }, false) });
function bezakQoy(c, t, k) { const S = c.S, ypx = c.type === 'ypx'; if (!ypx && !(c.deco === 'taxi' && SHAHAR[c.type])) return; const z = (S.zF + S.zR) / 2; t.bezak ??= (ypx ? yonBezak(t, S, .36, .84, z - 1.8, z + 1.78) : yonBezak(t, S, .62, .73, -S.wb + .42, S.wb - .42)) || 0; if (!t.bezak) return; if (ypx) liveT(); const q = new THREE.Mesh(t.bezak, ypx ? liveM : taksiMat()); q.receiveShadow = true; k.add(q); }

/* ---------- 4. Mashinaga qo'yish ---------- */
function modelQoy(c) {
  const t = modelT[c.type], m = c.m; if (!t || m.glb) return; const k = t.T.clone(true); /* shakl va rasm umumiy, xotira bir marta ketadi */
  m.glb = k; m.near.add(k); bezakQoy(c, t, k);
  /* bo'yoq: rasmsiz kuzov materiali har mashinada alohida nusxa bo'ladi */
  let bm; k.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !t.bq.test(o.material.name) || o.material.map) return; bm ||= new Map(); if (!bm.has(o.material)) bm.set(o.material, o.material.clone()); o.material = bm.get(o.material); }); m.glbBoyoq = bm ? [...bm.values()] : []; m.glbBoyoq.forEach(q => { q.defines = { STANDARD: '', MASHINA: 1 }; /* clone() defines ni tashlab yuboradi */ q.color.copy(m.mats[0].color); q.metalness = m.mats[0].metalness; if (!q.roughnessMap) q.roughness = Math.min(q.roughness, .2); });
  if (k.getObjectByName('orqaCh')) { const q = k.getObjectByName('orqaCh'); m.orqaCh = q.material = chiroqM(false); }
  /* aylantirish game.js dagi syncCar da: rotation.x = yurgan masofa / radius, oldingi ikkitasida rotation.y = rul */
  if (t.gl) m.g1 = t.gl.map(w => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.position.copy(w.c); g.add(w.ich.clone(true)); return g; });
  m.g0 = m.wheels; m.wr1 = t.gl?.[0].r; m.tomF = m.body.children.some(o => o !== m.near && o !== m.far && !o.isSprite && o.position.y > c.S.H - .02) ? t.tom - c.S.H : 0; m.glbOn = false;
}
/* GLB ni ko'rsatish yoki chizilgan mashinaga qaytish. Salon ko'rinishida (C) doim chizilgani */
function modelHolat(c, on) {
  const m = c.m; if (!m.glb) return; const kor = on && !m.ichkari;
  if (on !== m.glbOn) { m.glbOn = on; const G = on && m.g1 ? m.g1 : m.g0; m.wheels.forEach(w => w.removeFromParent()); m.wheels = G; G.forEach(w => m.add(w)); m.wr = on && m.wr1 ? m.wr1 : 0; if (!m.g1) G.forEach(w => w.children.forEach(q => q.scale.setScalar(on ? 0 : 1)));
    m.body.children.forEach(o => { if (o !== m.near && o !== m.far && !o.isSprite && o.position.y > c.S.H - .02 + (on ? 0 : m.tomF)) o.position.y += on ? m.tomF : -m.tomF; }); /* TAXI yozuvi va YPX chirog'i tomga tushadi */ }
  /* yog'du GLB chirog'ining o'z joyidan chiqadi */ m.glare?.forEach((g, i) => { const q = m.glb.getObjectByName(i ? 'orqaCh' : 'oldCh')?.userData.ch; if (!q || g.length !== 2) return; g.forEach((s, j) => { const j0 = s.userData.j0 ||= [Math.abs(s.position.x), s.position.y, s.position.z, s.scale.x]; const [x, y, z] = kor ? q : j0; s.position.set((j ? 1 : -1) * x, y, z); s.scale.setScalar(j0[3] * (kor ? .72 : 1)); }); });
  m.glb.visible = kor; m.tabiiy ||= m.near.children.filter(o => o !== m.glb && o !== c.drv && o !== c.pax && o !== c.c1 && o !== c.dr?.g && o !== SL.g && o !== oynaO.g && o !== arM && !m.plates?.includes(o)); m.tabiiy.forEach(o => o.visible = !kor); if (c.dr) c.dr.g.visible = !kor;
  const J = MODEL[c.type].raqam, oz = (c.S.zF + c.S.zR) / 2; m.plates?.forEach((p, i) => { p.userData.j ||= [p.position.y, p.userData.z, 0]; const [y, z, q] = kor && J ? [J[i * 3], J[i * 3 + 1] + oz, J[i * 3 + 2]] : p.userData.j; p.position.y = y; p.position.z = p.userData.z = z; p.rotation.order = 'YXZ'; p.rotation.x = -q; }); if (c.m.uHt) joyla(c);
}
function modelKor(c) { if (modelKor.c === c) return; for (const [q, ich] of [[modelKor.c, false], [c, true]]) { if (!q) continue; q.m.ichkari = ich; modelHolat(q, !!q.m.glbOn); } modelKor.c = c; }

/* ---------- 5. Faqat kerakligini yuklash ---------- */
/* 50 ta model birdan yuklansa kuchsiz kompyuter va telefon qotadi. Shuning uchun:
   - yaqinlashilgan mashinaning modeli yuklanadi, bir vaqtda bittadan;
   - eng yaqin bir nechtasi GLB bo'lib ko'rinadi, qolgani yengil chizilgan holda turadi;
   - uzoqda qolganlari xotiradan o'chiriladi. */
/* chizilgan mashina yaqindan 50 000 uchburchak, tayyor model 30-45 ming: tayyori yengilroq, shuning uchun ko'proq ko'rsatiladi */
const MSON = MOBILE ? Math.max(0, 5 - XTR) : ORTA || ENGIL ? 9 : 16, MRK = ORTA || ENGIL ? 28 : 99 /* ko'chadagi mashina: bundan narida yengil shakli yetarli */, MR = MOBILE ? 24 : ORTA || ENGIL ? 40 : 58, MXOTIRA = MOBILE ? Math.max(1, 5 - XTR) : 20, modelX = {}; let mTv = 0, mBand = false;
function modelTick(dt) {
  if ((mTv -= dt) > 0) return; mTv = .4; const L = [];
  for (const c of cars) if (MODEL[c.type]) { c.mD = c === P.car ? -2 : c === own ? hyp(c.x - cam.position.x, c.z - cam.position.z) - 6 : hyp(c.x - cam.position.x, c.z - cam.position.z) - (c.m.glbOn ? 1.5 : 0); if (c.mD < MR * 1.5) L.push(c); }
  L.sort((a, b) => a.mD - b.mD); const kor = new Set(L.filter(c => c.mD < (c.vit ? MR : Math.min(MR, MRK)) && modelT[c.type]).slice(0, MSON));
  for (const c of cars) if (c.m.glbOn && !kor.has(c)) modelHolat(c, false); for (const c of kor) { modelQoy(c); if (!c.m.glbOn) modelHolat(c, true); }
  if (mBand) return; const k = L.slice(0, Math.min(MSON + 2, MXOTIRA)).find(c => !modelT[c.type] && (modelX[c.type] || 0) < 2); if (k) { mBand = true; modelYukla(k.type).finally(() => { mBand = false; mTv = ORTA || ENGIL || MOBILE ? .7 : .2; /* yuklanishlar orasida o'yin nafas oladi */ }); return; }
  const T = Object.keys(modelT); if (T.length > MXOTIRA) { const yaqin = {}; for (const c of cars) if (modelT[c.type]) yaqin[c.type] = Math.min(yaqin[c.type] ?? 1e9, c.mD); const t = T.sort((a, b) => (yaqin[b] ?? 1e9) - (yaqin[a] ?? 1e9))[0]; if ((yaqin[t] ?? 1e9) > MR * 1.3 || MOBILE && !cars.some(c => c.type === t && c.m.glbOn)) modelOchir(t); }
}
function modelOchir(tur) { const t = modelT[tur]; delete modelT[tur]; for (const c of cars) if (c.type === tur && c.m.glb) { modelHolat(c, false); c.m.glb.removeFromParent(); c.m.glbBoyoq.forEach(q => q.dispose()); c.m.orqaCh?.dispose(); c.m.glb = c.m.g1 = c.m.glbBoyoq = c.m.orqaCh = null; }
  const M = new Set(), f = o => { if (!o.isMesh) return; o.geometry.dispose(); [].concat(o.material).forEach(m => M.add(m)); }; t.T.traverse(f); t.bezak?.dispose?.(); t.gl?.forEach(w => w.ich.traverse(f)); M.forEach(m => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); }); }
async function modelYukla(tur) {
  const M = MODEL[tur], S = CARS[tur];
  try {
    if (!S?.pt) throw new Error(`"${tur}" nomli yengil mashina CARS da yo'q`);
    const f = await modelFayl(M.fayl); await nafas(); const t = qolip(f, S, M), sh = new THREE.Group(); await nafas(); sh.add(t.T.clone(true)); t.gl?.forEach(w => sh.add(w.ich.clone(true)));
    /* shader va rasmlar oldindan tayyorlanadi, mashina chiqqanda kadr to'xtamaydi */
    renderer.setRenderTarget(post.rt); const p = renderer.compileAsync(sh, cam, scene); renderer.setRenderTarget(null); await p;
    const R = new Set(); sh.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k in m) if (m[k]?.isTexture) R.add(m[k]); }); for (const x of R) { renderer.initTexture(x); await nafas(); }
    modelT[tur] = t;
  } catch (e) { /* zaxira: kodda chizilgan mashina joyida qoladi */
    modelX[tur] = (modelX[tur] || 0) + 1; console.warn(`[model] ${tur}: ${M.fayl} yuklanmadi, zaxira mashina ko'rsatilyapti.`, e);
    if (/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) toast(`${S?.name || tur}: 3D model yuklanmadi`, "Zaxira mashina ko'rsatilyapti"); /* faqat o'z kompyuteringizda chiqadi */
  }
}
