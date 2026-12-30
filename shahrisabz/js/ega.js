/* Egasining shaxsiy mashinasi: M5 F90 Competition, xrom kuzov va karbon.
   Faqat shaxsiy havola (#ega=...) bilan kirgan odamda bor. Kalitning ochiq yarmi shu yerda, maxfiy yarmi hech qayerda saqlanmaydi:
   onlaynda boshqa o'yinchilar imzoni shu ochiq yarim bilan tekshiradi, soxtasi oddiy mashina bo'lib ko'rinadi. */
const EGAK = { kty: 'EC', crv: 'P-256', x: 'yLyPO68tsjrPDrSZ7FW9DHOPXdnIVRkj6TZAwCB7FdQ', y: '5P_0szJS_kLzx2wTR4_Y9xykunK4SyjU6j6EYh2Qf8I' }, EGAA = { name: 'ECDSA', hash: 'SHA-256' }, EGAM = ['m5f90', 0, 2, 0xcfd4d8], EGAR = '000 JAS'; /* raqami: 70 | 000 JAS */
let EGA = null; /* maxfiy kalit: faqat egasida */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), matn = s => new TextEncoder().encode(s);
const egaImzo = async s => EGA ? b64(await crypto.subtle.sign(EGAA, EGA, matn(s))) : '';
let egaOch; const egaTekshir = async (s, imzo) => { try { egaOch ||= await crypto.subtle.importKey('jwk', EGAK, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await crypto.subtle.verify(EGAA, egaOch, unb64(imzo), matn(s)); } catch { return false; } };
const egaTayyor = (async () => { try { const h = /[#&]ega=([\w-]{40,50})/.exec(location.hash); if (h) { localStorage.setItem('sh-ega', h[1]); history.replaceState(null, '', location.pathname + location.search); } const d = localStorage.getItem('sh-ega'); if (!d) return;
  EGA = await crypto.subtle.importKey('jwk', { ...EGAK, d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); if (!await egaTekshir('sinov', await egaImzo('sinov'))) throw 0; } catch { EGA = null; } })();

chozma('m5f90', 'm5', { name: 'M5 F90 Competition', L: 4.99, W: 1.9, H: 1.465, wb: 1.487, wr: .344, top: 90, acc: 17.4, tank: 68, asos: 'm5' }); Object.assign(CARS.m5f90, { key: 'm5f90', kg: 1850, tor: 14.4, yon: 1.34 }); ZAM.m5f90 = 2;
MODEL.m5f90 = { fayl: 'modellar/m5cs.glb', bur: 0, boyoq: /^$/, raqam: LYUKS.m5cs[16], sozla: m5Sozla };

/* karbon to'qimasi: 2x2 twill */
function karbonMat() { const c = document.createElement('canvas'), n = 64, g = c.getContext('2d'); c.width = c.height = n; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const on = (i + k) % 4 < 2, q = g.createLinearGradient(...(on ? [i * 8, 0, i * 8 + 8, 0] : [0, k * 8, 0, k * 8 + 8])); q.addColorStop(0, on ? '#24272b' : '#0b0c0e'); q.addColorStop(.5, on ? '#4a4f55' : '#1a1c20'); q.addColorStop(1, on ? '#24272b' : '#0b0c0e'); g.fillStyle = q; g.fillRect(i * 8, k * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ name: 'Karbon', map: t, roughness: .16, metalness: .35, envMapIntensity: .9, side: THREE.DoubleSide }); }
/* xrom uchun atrof: osmon, tog'lar, uylar va yo'l. Oddiy osmonda xrom kulrang ko'rinadi, shu rasm tiniq aks beradi */
let XROM = null, xromRT, xromT = -9;
function xromAtrof() {
  if (!XROM || !pmrem || Math.abs(S.t - xromT) < .7) return; xromT = S.t; const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 512, g = c.getContext('2d'), kun = clamp(Math.min(S.t - 5.5, 19.2 - S.t) / 1.6, 0, 1), shom = clamp(1 - Math.abs(S.t - 17.8) / 1.8, 0, 1), qor = lit.uSnow.value, R = (a, b, k) => '#' + _a.setHex(a).lerp(_b.setHex(b), k).getHexString();
  const q = g.createLinearGradient(0, 0, 0, h * .5); q.addColorStop(0, R(0x18233c, 0x3f6fae, kun)); q.addColorStop(.55, R(0x2f3f60, 0xb9d2ea, kun)); q.addColorStop(1, _a.set(kun ? R(0x6a6f86, 0xf6f8fa, kun) : '#6a6f86').lerp(_b.setHex(0xff9a4a), shom * .7).getStyle()); g.fillStyle = q; g.fillRect(0, 0, w, h * .5);
  g.fillStyle = `rgba(255,255,255,${.16 + kun * .5})`; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(xesh(i) * w, h * (.12 + xesh(i + 40) * .26), 40 + xesh(i + 80) * 90, 5 + xesh(i + 9) * 12, 0, 0, TAU); g.fill(); }
  g.fillStyle = R(0x0a0f18, 0x8b9bb0, kun); g.beginPath(); g.moveTo(0, h * .5); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (.462 - .02 * Math.sin(x * .021) - .012 * Math.sin(x * .053 + 1))); g.lineTo(w, h * .5); g.fill();
  for (let i = 0; i < 38; i++) { const x = i * 27 + xesh(i) * 14, k = 18 + xesh(i + 3) * 26, y = h * (.03 + xesh(i + 7) * .085), D = [0x4a4038, 0x6a5a48, 0x39414c, 0x7a6a56][i % 4]; g.fillStyle = R(0x0b0d12, D, kun * .9 + .1); g.fillRect(x, h * .505 - y, k, y); g.fillStyle = kun > .4 ? 'rgba(20,28,40,.7)' : 'rgba(255,196,110,.95)'; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (xesh(i * 9 + a * 3 + b) < .7) g.fillRect(x + 3 + a * k / 3, h * .505 - y + 4 + b * y / 3, k / 6, y / 7); }
  const y = g.createLinearGradient(0, h * .5, 0, h); y.addColorStop(0, R(0x2a2f38, qor > .4 ? 0xaab4c0 : 0x4c4a46, kun)); y.addColorStop(.12, R(0x14171d, 0x23262b, kun)); y.addColorStop(1, R(0x04050a, 0x0f1114, kun)); g.fillStyle = y; g.fillRect(0, h * .505, w, h * .5); g.fillStyle = R(0x20242c, 0xe8ecef, kun); g.fillRect(0, h * .515, w, 3);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const r = pmrem.fromEquirectangular(t); t.dispose(); XROM.envMap = r.texture; xromRT?.dispose(); xromRT = r; XROM.envMapIntensity = 1.15 + shom * .2;
}
/* modelni sozlash: xrom kuzov, qora yaltiroq panjara va dastak, karbon tom, oyna qopqog'i, old lab, yon ostona, diffuzor, spoyler; qora disk, zarhal support */
function m5Sozla(T) {
  const K = karbonMat(), qora = [], U = [], v = new THREE.Vector3(), n = new THREE.Vector3(); XROM ||= new THREE.MeshStandardMaterial({ name: 'Xromlangan', color: 0xe3e8ec, metalness: 1, roughness: .035, side: THREE.DoubleSide }); xromT = -9;
  const L = []; T.traverse(o => { if (o.isMesh) L.push(o); }); const F = [], N = [], UV = [];
  for (const o of L) {
    const g = o.geometry, C = g.attributes.color, nm = o.material.name;
    if (C) { const f = new Float32Array(C.count * 3); for (let i = 0; i < C.count; i++) { let r = C.getX(i), y = C.getY(i), b = C.getZ(i); if (r > .4 && r < .55 && b < .26 && y > .3) r = y = b = .006; /* zarhal: qora yaltiroq */ else if (r > .6 && b < .15 && y > .15 && y < .4) { r = .8; y = .93; b = 1; } /* sariq chiroq: oq-ko'k lazer */ else if (r < .01 && b > .7) { r = .05; y = .42; b = 1; } if (nm === 'wheel_yal') { const k = Math.min(r, .012); r = y = b = k; } f[i * 3] = r; f[i * 3 + 1] = y; f[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); }
    if (/wheel|glass/.test(nm)) { if (nm === 'wheel_yal') { o.material.metalness = .75; o.material.roughness = .22; } continue; }
    const P = g.attributes.position, Q = g.attributes.normal, I = g.index, M = o.matrixWorld, nn = new THREE.Matrix3().getNormalMatrix(M), qol = [], A = new Float32Array(P.count * 6); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(Q, i).applyMatrix3(nn).normalize(); A.set([v.x, v.y, v.z, n.x, n.y, n.z], i * 6); }
    const D = g.attributes.color; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], m = k => (A[t[0] * 6 + k] + A[t[1] * 6 + k] + A[t[2] * 6 + k]) / 3, x = Math.abs(m(0)), y = m(1), z = m(2), ny = m(4), och = D ? Math.max(D.getX(t[0]), D.getY(t[0]), D.getZ(t[0])) : 0; let kb = false;
      if (nm === 'Kuzov') kb = y < .285 && Math.abs(z) < 1.75 && x > .6; else if (och < .06) kb = y > 1.24 && ny > .6 && z < .75 && z > -1.5 || x > .84 && y > .82 && y < 1.22 && z > .2 && z < 1.1 || y < .36 && (z > 1.95 || z < -1.9 || x > .7) || z < -2 && y > .98 && ny > .2 && x < .85;
      if (!kb) { qol.push(...t); continue; } const ax = Math.abs(m(3)), az = Math.abs(m(5)), ay = Math.abs(ny); for (const j of t) { const X = A[j * 6], Y = A[j * 6 + 1], Z = A[j * 6 + 2]; F.push(X, Y, Z); N.push(A[j * 6 + 3], A[j * 6 + 4], A[j * 6 + 5]); ay >= ax && ay >= az ? UV.push(X * 9, Z * 9) : ax > az ? UV.push(Z * 9, Y * 9) : UV.push(X * 9, Y * 9); } }
    g.setIndex(qol); if (nm === 'Kuzov') o.material = XROM; else if (nm === 'Yaltiroq') { o.material.roughness = .1; o.material.metalness = .5; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); const o = new THREE.Mesh(g, K); o.name = 'Karbon'; T.add(o);
  /* zarhal support va qirrali disk: disk ortida turadi, aylanmaydi */ const gm = new THREE.MeshStandardMaterial({ name: 'Support', color: 0xb07a16, metalness: .6, roughness: .3 }), dm = new THREE.MeshStandardMaterial({ name: 'Tormoz', color: 0x8d9399, metalness: .9, roughness: .35 }); for (const z of [1.487, -1.487]) for (const s of [-1, 1]) { const d = new THREE.CylinderGeometry(.185, .185, .03, 32); d.rotateZ(Math.PI / 2); const D = new THREE.Mesh(d, dm); D.position.set(s * .8, .344, z); const c = new THREE.TorusGeometry(.17, .036, 8, 14, 1.5); c.rotateZ(-.75); c.rotateY(Math.PI / 2); c.scale(1.1, 1, 1); if (z < 0) c.rotateY(Math.PI); const q = new THREE.Mesh(c, gm); q.position.set(s * .815, .344, z); q.name = D.name = 'Rangli_support'; T.add(D, q); }
  xromAtrof();
}
/* birinchi kirishda egasiga topshiriladi */
function egaMashina() { if (!EGA) { if (S.car === 'm5f90') S.car = 'nexia'; S.garage = S.garage.filter(t => t !== 'm5f90'); return; } if (!S.garage.includes('m5f90')) { S.garage.push('m5f90'); S.car = 'm5f90'; setTimeout(() => toast('M5 F90 Competition sizniki', "Xrom kuzov va karbon. Bu mashina faqat sizda bor."), 7000); } }
