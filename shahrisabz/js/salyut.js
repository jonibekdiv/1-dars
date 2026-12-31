/* Yangi yil salyuti: 2026-12-31 dan 2027-01-01 ga o'tar kechasi, Toshkent vaqti bilan 00:00 dan 01:00 gacha.
   Uchqunlar harakati to'liq videokartada hisoblanadi: protsessor faqat har portlashda bir marta yozadi. Jadval vaqtdan chiqadi, yonma-yon turgan o'yinchilar bir xil salyutni ko'radi.
   Sinab ko'rish: sayt manzili oxiriga #salyut qo'yilsa, o'yin boshlangach 20 soniyadan keyin yarim tun bo'ladi. */
const SALY = { bosh: Date.UTC(2026, 11, 31, 19), dav: 3600, farq: 0, sinov: /[#&]salyut\b/.test(location.hash), t0: null, slot: null, nur: 0, tovush: 0, son: 11, aytdi: false };
/* videoga olishda KINO_MS orqali vaqtni qadamma-qadam yurgizish mumkin */
const salyMs = () => window.KINO_MS ?? performance.now();
/* telefon soati noto'g'ri bo'lsa ham, vaqt saytning o'zidan olinadi */
const salySoat = async (n = 0) => { try { const a = Date.now(), r = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date')); if (d) SALY.farq = d + 500 - (a + Date.now()) / 2; } catch { if (n < 5) setTimeout(() => salySoat(n + 1), 20000); } };
/* yarim tungacha manfiy, keyin musbat soniya */
const salyVaqt = () => SALY.sinov ? SALY.t0 === null ? -1e4 : (salyMs() - SALY.t0) / 1000 - 20 : (Date.now() + SALY.farq - SALY.bosh) / 1000;
const salyKerak = () => { const t = salyVaqt(); return SALY.sinov || t > -86400 && t < SALY.dav; };
const salyut = (() => {
  if (!salyKerak()) return null; salySoat();
  const N = MOBILE ? 7000 : ORTA || ENGIL ? 14000 : 26000, g = new THREE.BufferGeometry(), at = (k, n) => { const b = new THREE.BufferAttribute(new Float32Array(N * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
  const A = [at('position', 3), at('v', 3), at('c', 3), at('d', 4)]; /* d: boshlanish, umr, tur, orqada qolish (iz) */
  for (let i = 0; i < N; i++) A[3].array[i * 4] = -1e4;
  const u = { uT: { value: 0 }, uS: flakes.u.uS }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    /* tur: 0 oddiy, 1 oltin majnuntol, 2 chirsillovchi, 3 yozuv, 4 ko'tarilayotgan raketa, 5 chaqnash */
    vertexShader: `attribute vec3 v,c;attribute vec4 d;uniform float uT,uS;varying vec3 vc;varying float vk;void main(){float t=uT-d.x-d.w,q=t/d.y,T=d.z;if(t<0.||q>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vc=vec3(0.);vk=0.;return;}
      vec3 p=position;float h=fract(sin(dot(v,vec3(12.9,78.2,37.7)))*43758.5),a=1.,s=1.;
      if(T>4.5){a=(1.-q)*(1.-q)*.55;s=uS*.09;}
      else if(T>3.5){float e=1.-min(1.,t/(d.y*.86));p+=v*(1.-e*e);a=(1.-q)*exp(-d.w*5.);}
      else{float k=T>2.5?3.2:T>.5&&T<1.5?1.35:1.9,G=T>2.5?.5:T>.5&&T<1.5?5.2:4.4;p+=v*(1.-exp(-k*t))/k;p.y-=G*(t-(1.-exp(-k*t))/k)/k*1.6;a=pow(1.-q,T>.5&&T<1.5?.8:1.3)*exp(-d.w*(T>.5&&T<1.5?1.7:4.5));
        if(T>1.5&&T<2.5)a*=q>.35?step(.45,fract(h*7.+uT*(9.+h*6.)))*1.7:1.;else if(q>.6)a*=.55+.45*sin(uT*30.+h*40.);}
      vec4 w=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*w;float z=max(1.,-w.z);vk=T>4.5?1.:0.;if(T<4.5){float r=uS*(T>2.5&&T<3.5?1.9:1.7)/z*(d.w>0.?.72:1.);s=max(r,2.4);a*=min(1.,r/2.4+.3);}gl_PointSize=min(s,uS*.12);
      vc=mix(c,vec3(1.),T<3.5?.55*smoothstep(.16,0.,q):0.)*a;}`,
    fragmentShader: `varying vec3 vc;varying float vk;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=vk>.5?(1.-r)*(1.-r):exp(-r*r*3.2)*(1.-r*r)*1.9;gl_FragColor=vec4(vc*a*2.6,1.);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.u = u; o.i = 0; o.N = N; o.A = A; return o; })();
/* ketma-ket joy band qilish: sig'masa boshidan */
function salyJoy(n) { const s = salyut; if (s.i + n > s.N) s.i = 0; const i = s.i; s.i += n; for (const b of s.A) { b.addUpdateRange(i * b.itemSize, n * b.itemSize); b.needsUpdate = true; } return i; }
function salyYoz(i, p, v, c, t, umr, tur, iz) { const [P0, V, C, D] = salyut.A; P0.array.set(p, i * 3); V.array.set(v, i * 3); C.array.set(c, i * 3); D.array[i * 4] = t; D.array[i * 4 + 1] = umr; D.array[i * 4 + 2] = tur; D.array[i * 4 + 3] = iz; }
const SALR = [[1, .12, .1], [.12, 1, .25], [.18, .4, 1], [1, .72, .2], [.85, .2, 1], [.1, .95, 1], [1, .3, .62], [1, .95, .85]];
let salyMatn = null;
function salyHarf() { if (salyMatn) return salyMatn; const c = document.createElement('canvas'); c.width = 60; c.height = 20; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '900 22px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2027', 30, 11); const d = x.getImageData(0, 0, 60, 20).data, r = []; for (let j = 0; j < 20; j += MOBILE ? 1.5 : 1) for (let i = 0; i < 60; i += MOBILE ? 1.5 : 1) if (d[((j | 0) * 60 + (i | 0)) * 4 + 3] > 120) r.push([(i - 30) / 30, (10 - j) / 30]); return salyMatn = r; }
/* bitta salyut: ko'tariladi, portlaydi. T: hozirgi vaqt, k: tasodif urug'i */
function salyOt(T, x, z, k, tur = null) { let q = k * 13.7; const R = () => xesh(q += 1.31), L0 = Math.hypot(x - cam.position.x, z - cam.position.z), H = tur === 9 ? 104 : clamp(L0 * (.33 + R() * .26), 70, 150), kut = 1.5 + R() * .5, dx = x - cam.position.x, dz = z - cam.position.z, L = L0, oldi = (dx * SALY.fx + dz * SALY.fz) / (L || 1) > -.25, xil = tur ?? (R() < .3 ? 0 : R() < .3 ? 1 : R() < .4 ? 2 : R() < .5 ? 5 : R() < .6 ? 6 : 0);
  const c1 = SALR[R() * 8 | 0], c2 = SALR[R() * 8 | 0], t1 = T + kut, os = [x, H, z], kuch = .85 + R() * .4;
  SALY.navbat.push([t1, c1, L, xil]); if (!oldi) return; /* orqadagilar chizilmaydi, lekin yorug'i va ovozi bor */
  { const n = MOBILE ? 14 : 30, i = salyJoy(n), sh = [(R() - .5) * 8, H - 1, (R() - .5) * 8]; for (let j = 0; j < n; j++) salyYoz(i + j, [x - sh[0], 1, z - sh[2]], sh, [1.5, 1, .5], T, kut * 1.05, 4, j * .022); }
  salyYoz(salyJoy(1), os, [0, 0, 0], c1.map(e => e * .7 + .3), t1, .32, 5, 0);
  if (xil === 9) { const M = salyHarf(), i = salyJoy(M.length * 2), ox = -dz / L, oz = dx / L, S = 215; let j = i; for (const [a, b] of M) for (let e = 0; e < 2; e++) salyYoz(j++, os, [ox * a * S, b * S, oz * a * S], SALR[3], t1, 4.6, 3, e * .07); return; }
  const n = MOBILE ? [80, 60, 80, 0, 0, 60, 16][xil] : ORTA || ENGIL ? [130, 95, 130, 0, 0, 90, 22][xil] : [190, 130, 180, 0, 0, 120, 28][xil], iz = MOBILE ? xil === 1 || xil === 6 ? 7 : 4 : xil === 1 || xil === 6 ? 11 : 6, i = salyJoy(n * iz), a0 = R() * 6.28, b0 = (R() - .5) * 1.6; let j = i;
  for (let e = 0; e < n; e++) { let y = 1 - 2 * (e + .5) / n, r = Math.sqrt(1 - y * y), f = e * 2.39996 + a0, vx = Math.cos(f) * r, vz = Math.sin(f) * r, s = (xil === 1 ? 58 : xil === 6 ? 78 : 92) * kuch * (.93 + R() * .1), c = xil === 1 || xil === 6 ? [1.15, .68, .22] : c1;
    if (xil === 5) { if (e < n * .55) { const w = e / (n * .55) * 6.283; vx = Math.cos(w); const v0 = Math.sin(w); y = v0 * Math.sin(b0); vz = v0 * Math.cos(b0); s = 96 * kuch; } else { s *= .42; c = c2; } } else if (xil === 0 && e % 3 === 0) { s *= .5; c = c2; }
    const v = [vx * s, y * s, vz * s], u = (xil === 1 ? 3.9 : xil === 6 ? 3 : 2.3) + R() * .5; for (let h = 0; h < iz; h++) salyYoz(j++, os, v, c, t1, u, xil === 1 || xil === 6 ? 1 : xil === 2 ? 2 : 0, h * (xil === 1 || xil === 6 ? .085 : .045)); } }
SALY.navbat = []; SALY.kech = []; const _sf = new THREE.Vector3();
function salyOvoz(L, xil) { if (!SND.on || state === 'title') return; const t = SND.a.currentTime, v = clamp(150 / (L + 60), .12, .6); if (t - SALY.tovush < .16) return; SALY.tovush = t; const at = t + L / 340; SND.tone(58 + Math.random() * 18, .7, v, 'sine', at); SND.noise(.8, v * .75, 190, at); SND.noise(.16, v * .5, 900, at); if (xil === 2) for (let i = 0; i < 6; i++) SND.noise(.05, v * .3, 3200, at + .5 + i * .11 + Math.random() * .06); }
/* har kadrda, setTime dan oldin: o'yin soati Toshkent vaqtiga keladi */
function salyTick(dt) { if (!salyut) return; if (SALY.sinov && SALY.t0 === null && state === 'play') SALY.t0 = salyMs();
  const t = SALY.t = salyVaqt(), T = salyMs() / 1000; salyut.u.uT.value = T; const ichida = t >= 0 && t < SALY.dav; if (SALY.sinov && t < -1000) return;
  if (ichida) S.t = Math.min(.999, t / 3600); else if (t < 0 && t > -300 && S.t > 5) S.t = Math.min(23.999, S.t + (24 - S.t) * Math.min(1, dt / Math.max(-t, .1)));
  const y = $('yilY'); if (y && (SALY.yN = (SALY.yN || 0) - dt) < 0) { SALY.yN = 1; y.hidden = SALY.sinov || t >= SALY.dav; y.textContent = ichida ? 'Yangi yil salyuti ketmoqda!' : 'Bugun 00:00 da shahar ustida salyut'; }
  if (t < 0 && t > -10.5 && state === 'play') { const n = Math.ceil(-t); if (n < SALY.son && n <= 10) { SALY.son = n; toast(String(n), 'Yangi yilgacha'); SND.on && SND.tone(n < 4 ? 880 : 620, .16, .16, 'triangle'); } }
  if (ichida && !SALY.aytdi && state === 'play') { SALY.aytdi = true; toast('Yangi yilingiz muborak!', '2027'); if (t < 20) SND.win(); }
  cam.getWorldDirection(_sf); { const l = Math.hypot(_sf.x, _sf.z) || 1; SALY.fx = _sf.x / l; SALY.fz = _sf.z / l; }
  if (ichida && t < SALY.dav - 3 && state !== 'pause') { const k = Math.floor(t * 2); if (SALY.slot === null || k - SALY.slot > 4) SALY.slot = k - 1; while (SALY.slot < k) salySlot(++SALY.slot, T, t); } else SALY.slot = null;
  for (let i = SALY.navbat.length; i--;) { const [a, c, L, xil] = SALY.navbat[i]; if (T < a) continue; SALY.navbat.splice(i, 1); const w = clamp(220 / L, .3, 1.2) * .5; SALY.nur = Math.min(1.1, SALY.nur + w); SALY.rang.lerp(_sc.setRGB(...c), .6); salyOvoz(L, xil); }
  SALY.nur *= Math.exp(-dt * 3.4); }
SALY.rang = new THREE.Color(1, 1, 1); const _sc = new THREE.Color();
/* setTime dan keyin: portlash yorug'i qor va devorlarga tushadi */
function salyNur() { if (!salyut || SALY.nur < .01) return; hemi.intensity *= 1 + SALY.nur * .9; hemi.intensity += SALY.nur * .22; hemi.color.lerp(SALY.rang, Math.min(.55, SALY.nur * .6)); }
/* yarim soniyalik bo'lak: shahar 170 metrlik kataklarga bo'lingan, har katak o'z navbati bilan otadi */
function salySlot(k, T, t) { const Q = 170, zo = t < 180 || t > SALY.dav - 240 ? 1 : t % 300 < 25 ? .85 : .42, p = zo * (MOBILE ? .07 : .1), X = Math.round(cam.position.x / Q), Z = Math.round(cam.position.z / Q);
  if (k % 240 === 1) { const b = .12, fx = SALY.fx * Math.cos(b) - SALY.fz * Math.sin(b), fz = SALY.fz * Math.cos(b) + SALY.fx * Math.sin(b); salyOt(T, cam.position.x + fx * 250, cam.position.z + fz * 250, k, 9); }
  /* har o'yinchi qaragan tomonda ham albatta otiladi: bino ortida qolib ketmasin */
  if (zo > .5 || k % 2 === 0) { const b = (xesh(k + .5) - .5) * 1.25, L = 190 + xesh(k + .7) * 130; salyOt(T + xesh(k + .9) * .4, cam.position.x + (SALY.fx * Math.cos(b) - SALY.fz * Math.sin(b)) * L, cam.position.z + (SALY.fz * Math.cos(b) + SALY.fx * Math.sin(b)) * L, k * 3.7 + 11); }
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const s = k * 7.13 + (X + i) * 31.7 + (Z + j) * 57.3; if (xesh(s) > p) continue; const x = (X + i + (xesh(s + 1) - .5) * .8) * Q, z = (Z + j + (xesh(s + 2) - .5) * .8) * Q, L = Math.hypot(x - cam.position.x, z - cam.position.z); if (L > 150 && L < 470) salyOt(T + xesh(s + 3) * .5, x, z, s); } }
/* kamera osmonga ozgina ko'tariladi: sekin yurganda yoki turganda ko'proq, tez haydaganda deyarli yo'q */
let salyK = 0; function salyKam(dt) { if (!salyut) return; const t = salyVaqt(), on = t > -6 && t < SALY.dav && !SD.ichi, v = P.car ? Math.abs(P.car.v) : 0; salyK += ((on ? P.car ? lerp(.17, .05, clamp((v - 3) / 14, 0, 1)) : .24 : 0) - salyK) * Math.min(1, dt * 1.2); if (salyK > .002) { cam.rotateX(salyK); cam.updateMatrixWorld(); } }
