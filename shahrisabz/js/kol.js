/* Navro'z bog'i ko'li: suv, sohil yo'lagi va minsa bo'ladigan attraksionlar.
   Ko'l konturi xaritadagi haqiqiy ko'lniki, attraksionlar ko'rinishi bog' videosidan olingan.
   Har bir attraksion: { nm, price, pos, T, Tp, pose(t, len), seat(M) }; seat o'yinchi chanog'ining dunyodagi matritsasi (+z oldinga). */
const KOL = { p: null, x: 448, z: -1437, rides: [], boats: [], extra: [], q: null, W: { value: 0 }, uB: { value: [...Array(4)].map(() => new THREE.Vector4(0, -9999, 0, 0)) }, boat: null, jet: { x: 482, z0: -1447, z1: -1433.4, w: 2.8 }, pier: { x: 440, z: -1451.5, w: 25, d: 12 } };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), YUP = v3(0, 1, 0), QIZIL = 0xb3121c, TOQ = 0x7e1118, SARIQ = 0xf0b31c, OQ = 0xeef0f1, KOK = 0x1457b8, QORA = 0x1b1d20;
const paintM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .12 }), hullM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .05, side: THREE.DoubleSide });
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* ---------- Temir konstruksiya yordamchilari ---------- */
function rod(b, A, C, t, c, seg = 10) { const d = C.clone().sub(A), l = d.length(), g = new THREE.CylinderGeometry(t, t, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(YUP, d.normalize())); b.add(g, (A.x + C.x) / 2, (A.y + C.y) / 2, (A.z + C.z) / 2, c); }
function truss(b, A, C, w, n, c, c2 = c, t = .07) { /* to'rt qirrali panjara ferma */
  const d = C.clone().sub(A).normalize(), u = v3(0, 0, 1).addScaledVector(d, -d.z).normalize(), v = d.clone().cross(u), P = (k, i) => A.clone().lerp(C, i / n).addScaledVector(u, (k & 1 ? 1 : -1) * w / 2).addScaledVector(v, (k & 2 ? 1 : -1) * w / 2);
  for (let k = 0; k < 4; k++) rod(b, P(k, 0), P(k, n), t, c, 8);
  for (let i = 0; i < n; i++) for (const [p, q] of [[0, 1], [2, 3], [0, 2], [1, 3]]) { const f = i % 2; rod(b, P(f ? p : q, i), P(f ? q : p, i + 1), t * .55, c2, 6); rod(b, P(p, i), P(q, i), t * .5, c2, 6); }
}
function moving(x, y, z, fn) { /* harakatlanadigan qism alohida guruhda */
  const keep = BASE; BASE = new THREE.Matrix4(); const b = new Batch(), h = new Batch(), l = new Batch(); fn(b, h, l); BASE = keep; const g = new THREE.Group();
  for (const [q, m, s] of [[b, paintM, 1], [h, hullM, 1], [l, MAT.glow, 0]]) if (q.p.length) { const o = new THREE.Mesh(q.geo(), m); o.castShadow = !!s; o.receiveShadow = !!s; g.add(o); }
  g.position.set(x, y, z); scene.add(g); return g;
}
const fixed = fn => moving(0, 0, 0, fn);
function lavha(text, x, y, z, w, h, r, bg = '#8f1420') { for (const k of [0, Math.PI]) { const m = signMesh(text, w, h, bg, '#fff'); m.position.set(x + Math.sin(r + k) * .07, y, z + Math.cos(r + k) * .07); m.rotation.y = r + k; scene.add(m); } }
function panjara(b, pts, c = 0xdfe3e5, h = 1.05) { /* past temir panjara; juftliklar ketma-ket */
  for (let i = 0; i + 3 < pts.length; i += 2) { const A = v3(pts[i], 0, pts[i + 1]), C = v3(pts[i + 2], 0, pts[i + 3]), l = A.distanceTo(C), n = Math.max(1, Math.round(l / 1.6)); for (const y of [h, h * .55]) rod(b, A.clone().setY(y), C.clone().setY(y), .032, c, 7); for (let k = 0; k <= n; k++) { const q = A.clone().lerp(C, k / n); rod(b, q, q.clone().setY(h), .036, c, 7); }
    place((A.x + C.x) / 2, (A.z + C.z) / 2, Math.atan2(-(C.z - A.z), C.x - A.x), () => col(0, 0, l, .2, h)); }
}
/* o'tirgan odamlar: bir marta qotirilgan geometriya, chanoq nuqtasi (0,0,0) da */
const otirGeo = {};
function otirgan(i) {
  const who = MOBILE ? ['Male_Adult_03', 'Female_Adult_06'][i % 2] : ['Male_Adult_03', 'Female_Adult_06', 'Male_Adult_10', 'Female_Adult_09', 'Male_Adult_05'][i % 5];
  const G = otirGeo[who] ||= (() => { const f = who.startsWith('F'), h = human({ who, female: f, hat: 0, off: 1, size: .97 }); pose(h, f ? 'fsit' : 'sit', 1.3); flush(h); h.updateMatrixWorld(true); const q = h.bones[0].getWorldPosition(v3(0, 0, 0)), g = bake(h); g.translate(-q.x, -q.y, -q.z); g.computeBoundingSphere(); return g; })();
  const m = new THREE.Mesh(G, avatar(who).m); m.castShadow = true; return m;
}
function odam(r, parent, i, x, y, z, ry) { const m = otirgan(i); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); r.riders.push(m); }

/* ---------- Ko'l geometriyasi ---------- */
const kolPoly = () => KOL.p ||= MAP.water.find(p => { const q = box4(p); return q[0] > 300 && q[1] < 560 && q[3] < -1300; });
function sohil(o) { /* konturdan o metr tashqariga siljigan chiziq */
  const p = kolPoly(), n = p.length / 2, R = []; for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, c = (i + 1) % n, e = (s, t) => { const dx = p[t * 2] - p[s * 2], dz = p[t * 2 + 1] - p[s * 2 + 1], l = hyp(dx, dz) || 1; return [dz / l, -dx / l]; }, A = e(a, i), C = e(i, c); let nx = A[0] + C[0], nz = A[1] + C[1]; const l = hyp(nx, nz) || 1; nx /= l; nz /= l; const k = 1 / Math.max(.55, nx * A[0] + nz * A[1]); R.push([p[i * 2], p[i * 2 + 1], nx * k, nz * k]); }
  const s = inPoly(p, R[2][0] + R[2][2], R[2][1] + R[2][3]) ? -1 : 1; return R.map(q => [q[0] + q[2] * o * s, q[1] + q[3] * o * s]);
}
const qirraD = (x, z) => { const p = kolPoly(), n = p.length / 2; let d = 1e9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], ex = p[j * 2] - ax, ez = p[j * 2 + 1] - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); d = Math.min(d, hyp(x - ax - ex * t, z - az - ez * t)); } return inPoly(p, x, z) ? d : -d; };
const qutiD = (x, z, cx, cz, w, d) => { const a = Math.abs(x - cx) - w / 2, b = Math.abs(z - cz) - d / 2; return a > 0 && b > 0 ? hyp(a, b) : Math.max(a, b); };
/* qayiq uchun bo'sh suv: qirg'oq, kema supasi va iskalagacha masofa */
const suvD = (x, z) => Math.min(qirraD(x, z), qutiD(x, z, KOL.pier.x, KOL.pier.z, KOL.pier.w, KOL.pier.d), qutiD(x, z, KOL.jet.x, (KOL.jet.z0 + KOL.jet.z1) / 2, KOL.jet.w, KOL.jet.z1 - KOL.jet.z0));
function kolZones() { /* landmarks() chaqiradi: joyni uylar va daraxtlardan band qilish */
  fillPoly(kolPoly(), 3); fillPoly(sohil(7).flat(), 3); fill(487, -1526, 84, 88, 0, 3); fill(420, -1486, 36, 20, 0, 3); fill(413, -1521, 14, 16, 0, 3); fill(506, -1463, 14, 14, 0, 3); fill(439, -1540, 7, 130, 0, 3); fill(525, -1424, 34, 6, 0, 3);
  gaps.push([439, -1600, 5], [437, -1618, 5], [420, -1486, 20], [413, -1521, 9]);
}
function suvMat() { /* yashil to'lqinli suv: tekislikdagi aks, qayiq izi */
  const m = new THREE.MeshStandardMaterial({ color: 0x1f4638, roughness: .16, metalness: 0 });
  m.onBeforeCompile = s => { LU(s); Object.assign(s.uniforms, refl.u, { uW: KOL.W, uB: KOL.uB, uHrz: skyU.hor, uTp: skyU.top, uSd: skyU.sun, uSc: skyU.sunC, uNi: skyU.night, tNo: { value: NOI } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec4 vRP;uniform mat4 uRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vRP=uRM*vec4(vWP,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;varying vec4 vRP;uniform sampler2D tR;uniform vec3 uHrz,uTp,uSd,uSc;uniform float uRk,uW,uNi;uniform vec4 uB[4];vec3 wN=vec3(0.,1.,0.);float foam=0.;\n${NOISE}
      float sw(vec2 p){float t=uW,h=ns(p*.55+vec2(t*.35,t*.22))*.5+ns(p*1.7-vec2(t*.6,-t*.45))*.24+ns(p*4.3+vec2(t*1.1,t*.8))*.1;
        for(int i=0;i<4;i++){vec2 d=p-uB[i].xy;float r=length(d);if(r>16.)continue;vec2 f=vec2(sin(uB[i].z),cos(uB[i].z));float a=-dot(d,f),l=abs(d.x*f.y-d.y*f.x),v=uB[i].w;h+=v*step(-1.2,a)*exp(-max(a,0.)*.2)*exp(-pow((l-a*.36-.55)/.38,2.))*.42;}
        return h;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec2 w=vWP.xz;float e=.09,h=sw(w),hx=sw(w+vec2(e,0.)),hz=sw(w+vec2(0.,e));float far=1.-smoothstep(40.,190.,length(vViewPosition));vec2 g=vec2(hx-h,hz-h)/e*(.17+.2*far);wN=normalize(vec3(-g.x,1.,-g.y));
        for(int i=0;i<4;i++){vec2 d=w-uB[i].xy;float r=length(d);if(r>9.)continue;vec2 f=vec2(sin(uB[i].z),cos(uB[i].z));float a=-dot(d,f),l=abs(d.x*f.y-d.y*f.x);foam+=uB[i].w*.5*step(1.,a)*exp(-(a-1.)*.55)*exp(-l*l*1.4)*smoothstep(.35,.75,ns(w*5.+uW));}
        foam=clamp(foam,0.,.6);diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.5*fb(w*.06)),vec3(.62,.72,.68),foam);}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(wN,0.)).xyz);')
      .replace('#include <opaque_fragment>', `vec3 V=normalize(cameraPosition-vWP);float fr=.025+.975*pow(1.-clamp(dot(V,wN),0.,1.),5.);vec3 Rw=reflect(-V,wN);Rw.y=abs(Rw.y);vec3 rc=mix(uHrz*1.02,uTp*.85,pow(smoothstep(0.,.8,Rw.y),.6));rc=mix(rc,uHrz*vec3(.30,.34,.36),(1.-step(.5,uRk))*smoothstep(.13,.05,Rw.y+ns(vWP.xz*.11)*.05)*.75);float ko=clamp(fr*1.15+.05,0.,.92)*(1.-foam);if(uRk>0.){vec2 ru=vRP.xy/vRP.w+wN.xz*vec2(.16,.3);vec2 rq=clamp(ru,.002,.998);vec3 m=texture2D(tR,rq).rgb*.5+texture2D(tR,rq+vec2(0.,.009)).rgb*.25+texture2D(tR,rq-vec2(0.,.009)).rgb*.25;rc=mix(rc,m,.9);}
        float tr=pow(1.-clamp(dot(V,wN),0.,1.),2.);outgoingLight=mix(outgoingLight*vec3(.8,1.02,1.),outgoingLight+uHrz*vec3(.01,.045,.04),tr);outgoingLight=mix(outgoingLight,rc*vec3(.93,1.,.97),ko);float gs=max(dot(Rw,normalize(uSd)),0.);outgoingLight+=uSc*(pow(gs,420.)*2.6+pow(gs,40.)*.1)*(1.-uNi)*(1.-foam);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'kolsuv'; return m;
}
function sohilQur() {
  const p = kolPoly(), n = p.length / 2, C = []; for (let i = 0; i < n; i++) C.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
  { const g = new THREE.BufferGeometry(), P = [], N = []; for (const c of C) { P.push(c.x, .075, c.y); N.push(0, 1, 0); } const I = []; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(C, [])) { const A = C[a], D = C[b], E1 = C[c]; (D.x - A.x) * (E1.y - A.y) - (D.y - A.y) * (E1.x - A.x) < 0 ? I.push(a, b, c) : I.push(a, c, b); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, suvMat()); m.receiveShadow = true; scene.add(m); KOL.mesh = m; }
  /* beton bordyur: iskala joyida ochiq */
  const J = KOL.jet; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, l = hyp(dx, dz), r = Math.atan2(-dz, dx), m = Math.max(1, Math.round(l / 2.4)); for (let k = 0; k < m; k++) { const t = (k + .5) / m, x = ax + dx * t, z = az + dz * t; if (Math.abs(x - J.x) < 2.3 && z < -1436) continue; place(x, z, r, () => { B.plain.box(0, -.1, 0, l / m + .06, .46, .5, k % 2 ? 0xb9b8b2 : 0xc3c1ba); col(0, 0, l / m + .1, .4, 1); }); } }
  /* sohil yo'lagi */
  const A = sohil(.3), D = sohil(5), q = B.pave, k0 = q.p.length / 3; _c.set(0xcbb9a2); for (let i = 0; i < n; i++) for (const [x, z] of [A[i], D[i]]) { q.p.push(x, .06, z); q.n.push(0, 1, 0); q.c.push(_c.r, _c.g, _c.b); q.u.push(x * .25, z * .25); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k0 + i * 2, b = a + 1, c = k0 + j * 2, d = c + 1, P = q.p.a, cr = (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]); cr < 0 ? q.i.push(a, b, c, b, d, c) : q.i.push(a, c, b, b, c, d); }
  const yoq = (x, z, m) => qutiD(x, z, 439, -1470, 6, 14) < m || qutiD(x, z, 420, -1482, 34, 16) < m || qutiD(x, z, 506, -1463, 13, 13) < m || qutiD(x, z, 520, -1424, 40, 6) < m || Math.abs(x - J.x) < 4 && z < -1436;
  { const L = sohil(5.6), M = sohil(10); let run = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = hyp(L[j][0] - L[i][0], L[j][1] - L[i][1]); for (let s = 0; s < l; s += 3) { const t = s / l, x = lerp(L[i][0], L[j][0], t), z = lerp(L[i][1], L[j][1], t), X = lerp(M[i][0], M[j][0], t), Z = lerp(M[i][1], M[j][1], t), h = Math.atan2(x - X, z - Z), nr = snap(x, z), ok = !nr || nr.d > nr.e.H + 2.5; run++; if (!ok || yoq(x, z, 1)) continue;
      if (run % 6 === 0) { B.plain.cyl(x, 0, z, .055, .1, 3.7, 0x23282c, 12).cyl(x, 0, z, .17, .2, .4, 0x23282c, 12); B.glow.add(new THREE.SphereGeometry(.24, 16, 12), x, 3.9, z, 0xffe6b8); col(x, z, .3, .3, 4); lamps.push([x, z, Math.sin(h), Math.cos(h)]); } else if (run % 6 === 3) bench(x, z, h);
      const s2 = snap(X, Z); if (run % 2 && (!s2 || s2.d > s2.e.H + 3) && !yoq(X, Z, 3) && !qurilgan(X, Z)) trees.push([X + rr(-1, 1), Z + rr(-1, 1), rr(.85, 1.35), rnd() < .25 ? 1 : 0]); } } }
  /* bog' markazidan ko'lga va Ipak yo'li ko'chasidan sohilga yo'laklar */
  lineStrip(B.pave, [444, -1636, 437, -1622, 436.5, -1604, 439, -1590, 439, -1468], 4.4, .045, 0xdccbb0, .25); lineStrip(B.pave, [534.5, -1424, 505, -1424], 4, .045, 0xdccbb0, .25);
  B.pave.quad(441, -1528, 451.6, -1500, .05, 0xdccbb0, .25).quad(408, -1477.6, 437, -1472, .05, 0xdccbb0, .25).quad(417.6, -1482, 422.4, -1477.6, .05, 0xdccbb0, .25).quad(410.6, -1516, 437, -1511.6, .05, 0xdccbb0, .25);
  for (let i = trees.length - 1; i >= 0; i--) { const [x, z] = trees[i]; if (x > 431 && x < 444 && z > -1640 && z < -1465) trees.splice(i, 1); }
  for (let z = -1598; z < -1475; z += 17) { B.plain.cyl(442.2, 0, z, .055, .1, 3.7, 0x23282c, 12); B.glow.add(new THREE.SphereGeometry(.24, 16, 12), 442.2, 3.9, z, 0xffe6b8); col(442.2, z, .3, .3, 4); lamps.push([442.2, z, -1, 0]); }
}
const qurilgan = (x, z) => qutiD(x, z, 487, -1526, 84, 88) < 1 || qutiD(x, z, 413, -1521, 14, 16) < 1;

/* ---------- 1. Amerika tepaligi ---------- */
function tepalik() {
  const PT = [[456, 1.5, -1500], [456, 1.5, -1512], [456, 1.5, -1526], [458.4, 1.6, -1541], [466, 1.9, -1553], [479, 3.6, -1557.5], [492, 8.6, -1558], [505, 12.6, -1557], [515.5, 13, -1550], [520, 10.4, -1538], [519.5, 4.4, -1527], [515, 2.1, -1517], [509, 5.8, -1507], [500, 8.4, -1499.5], [490.5, 5.6, -1498.5], [482.5, 2.3, -1504], [476.5, 5, -1513], [475, 7.6, -1524], [481, 6.6, -1535], [491, 4.2, -1538], [500, 2.2, -1531.5], [502.5, 4.2, -1521], [497, 6.4, -1511.5], [488.5, 7, -1505.5], [479.5, 6.6, -1498], [469, 4.4, -1490.5], [460.5, 2.2, -1491]];
  const C = new THREE.CatmullRomCurve3(PT.map(p => v3(...p)), true, 'centripetal'); C.arcLengthDivisions = 1600; const N = 960, L = C.getLength(), ds = L / N; let Q = C.getSpacedPoints(N).slice(0, N), s0 = 0, best = 1e9; Q.forEach((q, i) => { const d = hyp(q.x - 456, q.z + 1518); if (d < best) { best = d; s0 = i; } }); Q = Q.slice(s0).concat(Q.slice(0, s0)); const W = i => ((i % N) + N) % N;
  const T = Q.map((_, i) => Q[W(i + 1)].clone().sub(Q[W(i - 1)]).normalize()); let lift = 0, top = 0, b1 = 1e9; Q.forEach((q, i) => { if (q.y > Q[top].y) top = i; const d = hyp(q.x - 472, q.z + 1556); if (d < b1) { b1 = d; lift = i; } });
  /* tezlik energiya saqlanishi bo'yicha, oxirida tormoz */
  const V = Q.map((q, i) => { let v = i < lift ? Math.min(3.8, Math.sqrt(2 * .9 * i * ds) + .5) : i <= top ? 3.8 : Math.sqrt(14 + 2 * 9.81 * .8 * Math.max(0, Q[top].y - q.y)); if (i > top) v = Math.min(Math.max(3.4, v), Math.sqrt(2 * 3.4 * (N - i) * ds) + .35); return v; }), TM = [0]; for (let i = 0; i < N; i++) TM.push(TM[i] + ds / V[i]); const lap = TM[N];
  const psi = i => Math.atan2(T[W(i)].x, T[W(i)].z), kap = Q.map((_, i) => angDiff(psi(i + 2), psi(i - 2)) / (4 * ds)), raw = kap.map((k, i) => clamp(Math.atan(-k * V[i] * V[i] / 9.8) * .8, -.95, .95)), bank = raw.map((_, i) => { let s = 0; for (let k = -16; k <= 16; k++) s += raw[W(i + k)]; return s / 33; });
  const U = Q.map((_, i) => { const S1 = T[i].clone().cross(YUP).normalize(), u = S1.clone().cross(T[i]); return u.multiplyScalar(Math.cos(bank[i])).addScaledVector(S1, Math.sin(bank[i])).normalize(); }), X = Q.map((_, i) => U[i].clone().cross(T[i]).normalize());
  const line = (ox, oy, r, seg, n) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, k) => { const i = Math.round(k * N / n); return Q[W(i)].clone().addScaledVector(X[W(i)], ox).addScaledVector(U[W(i)], oy); }), true); return new THREE.TubeGeometry(c, n, r, seg, true); };
  fixed((b, _h, gl) => {
    for (const s of [-1, 1]) b.add(line(s * .5, 0, .065, 7, 320), 0, 0, 0, TOQ); b.add(line(0, -.42, .13, 8, 320), 0, 0, 0, TOQ);
    const tie = Math.max(1, Math.round(1.3 / ds)); for (let i = 0; i < N; i += tie) { const q = Q[i], a = q.clone().addScaledVector(X[i], -.5), c = q.clone().addScaledVector(X[i], .5), m = q.clone().addScaledVector(U[i], -.42); rod(b, a, m, .035, TOQ, 5); rod(b, c, m, .035, TOQ, 5); if (i > lift && i < top) b.box(q.x, q.y - .05, q.z, .16, .05, .16, QORA); }
    /* oq ustunlar: pastdagi yo'lga tegmasin */
    const step = Math.round(6.4 / ds), boshqa = (x, z, y, i) => Q.some((q, j) => { const d = Math.min(W(i - j), W(j - i)) * ds; return d > 7 && q.y < y && hyp(q.x - x, q.z - z) < 1.35; });
    for (let i = 0; i < N; i += step) { let k = i; const P = j => Q[W(j)].clone().addScaledVector(U[W(j)], -.5); for (const o of [0, 5, -5, 9, -9]) if (!boshqa(P(i + o).x, P(i + o).z, P(i + o).y - .3, W(i + o))) { k = i + o; break; } const q = P(k), y = q.y; if (boshqa(q.x, q.z, y - .3, W(k)) || y < .9) continue;
      if (y < 4.4) { rod(b, v3(q.x, 0, q.z), q, .12, OQ, 14); b.cyl(q.x, 0, q.z, .3, .34, .25, 0x9ea3a6, 14); col(q.x, q.z, .4, .4, y); } else { const x = X[W(k)], h = hyp(x.x, x.z) || 1, w = .5 + y * .1, F = [-1, 1].map(s => v3(q.x + x.x / h * w * s, 0, q.z + x.z / h * w * s)); if (F.some(f => boshqa(f.x, f.z, y * .6, W(k)))) { rod(b, v3(q.x, 0, q.z), q, .15, OQ, 14); col(q.x, q.z, .4, .4, y); } else { for (const f of F) { rod(b, f, q, .12, OQ, 14); b.cyl(f.x, 0, f.z, .3, .34, .25, 0x9ea3a6, 14); col(f.x, f.z, .4, .4, 3); } for (let t = .3; t < .85; t += .27) rod(b, F[0].clone().lerp(q, t), F[1].clone().lerp(q, t), .055, OQ, 8); } } }
    for (let i = 0; i < N; i += Math.round(2.1 / ds)) { const q = Q[i].clone().addScaledVector(U[i], -.6); gl.add(new THREE.SphereGeometry(.075, 8, 6), q.x, q.y, q.z, Math.floor(i / 40) % 2 ? 0xff4fc8 : 0x9a55ff); }
    /* bekat: supa, zinapoya, soyabon */
    b.box(453.4, 0, -1516, 3.4, 1.25, 22, 0x9da3a8).box(453.4, 1.25, -1516, 3.5, .08, 22.1, 0x5d6468).box(455.05, 1.33, -1516, .22, .02, 22, SARIQ); for (let k = 0; k < 4; k++) b.box(451.5 - k * .34, 0, -1512, .36, 1 - k * .26, 2.6, 0x878d92);
    for (const z of [-1525.5, -1519.3, -1512.8, -1506.5]) for (const x of [452, 458.6]) b.cyl(x, x < 455 ? 1.3 : 0, z, .07, .09, x < 455 ? 3.4 : 4.7, OQ, 12); { /* yupqa ravoq tom */ const S1 = new THREE.Shape(), R0 = 5.4, a = .74; S1.absarc(0, 0, R0, Math.PI / 2 - a, Math.PI / 2 + a, false); S1.absarc(0, 0, R0 - .16, Math.PI / 2 + a, Math.PI / 2 - a, true); const g = new THREE.ExtrudeGeometry(S1, { depth: 23, bevelEnabled: false, curveSegments: 28 }); b.add(g, 455.3, .75, -1527.5, 0x1c86b8); for (const z of [-1525.5, -1519.3, -1512.8, -1506.5]) rod(b, v3(452, 4.68, z), v3(458.6, 4.68, z), .06, OQ, 8); }
    for (let z = -1526; z <= -1506; z += 2.5) for (const x of [452, 458.6]) gl.add(new THREE.SphereGeometry(.09, 8, 6), x, 4.5, z, 0xffe2a0);
    col(453.4, -1516, 3.4, 22, 5); panjara(b, [451.8, -1510.4, 451.8, -1487, 487, -1486.6, 523.6, -1487, 523.6, -1524, 523.6, -1561.6, 487, -1561.6, 451.8, -1561.6, 451.8, -1513.6]);
    for (let k = 0; k < 26; k++) { const x = rr(462, 518), z = rr(-1555, -1492); if (Q.every(q => hyp(q.x - x, q.z - z) > 4.6)) trees.push([x, z, rr(.5, .85), 1]); }
  });
  lavha('AMERIKA TEPALIGI', 451.6, 5.7, -1516, 8.4, 1.1, -Math.PI / 2);
  const car = c => moving(0, -99, 0, b => { /* vagon: silliq tumshuq, ikki o'rindiq, tutqich */
    const pr = (pts, w, x, cc, bv = .07) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length > 2 ? s.quadraticCurveTo(...q) : s.lineTo(...q); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelThickness: bv, bevelSize: bv, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); b.add(g, x, 0, 0, cc); };
    pr([[-1, .12], [1, .12], [1.28, .2, 1.2, .5], [1.02, .82, .5, .88], [.4, .4], [-.62, .4], [-1, .5]], 1.1, 0, c); for (const s of [-1, 1]) pr([[-1, .14], [1, .14], [1.3, .24, 1.15, .52], [.9, .84, .45, .92], [.1, .72, -.3, .8], [-.7, 1, -1.05, .96]], .06, s * .62, c); pr([[-1.02, .42], [-.6, .42], [-.72, 1.48], [-.86, 1.58, -1, 1.48]], 1.02, 0, QORA, .05);
    for (const s of [-1, 1]) { b.box(s * .3, .44, -.28, .5, .13, .62, 0x2a2d31).box(s * .3, .9, -.66, .46, .56, .12, 0x33373c); b.add(new THREE.SphereGeometry(.12, 14, 10), s * .42, .6, 1.12, 0xfff4d2); for (const z of [-.7, .75]) { const g = new THREE.CylinderGeometry(.13, .13, .12, 16); g.rotateZ(Math.PI / 2); b.add(g, s * .5, .14, z, QORA); } } rod(b, v3(-.58, .95, .12), v3(.58, .95, .12), .035, SARIQ, 10); for (const s of [-1, 1]) rod(b, v3(s * .58, .6, .3), v3(s * .58, .95, .12), .03, SARIQ, 8); });
  const cars1 = [0x1f9a4a, KOK, 0xd9222c, 0xf0a81c].map(car), M1 = new THREE.Matrix4(), at1 = (i, M) => { const a = Math.floor(i), f = i - a, A = W(a), B1 = W(a + 1); const p = Q[A].clone().lerp(Q[B1], f), t = T[A].clone().lerp(T[B1], f).normalize(), x = X[A].clone().lerp(X[B1], f).normalize(), u = t.clone().cross(x).normalize(); return M.makeBasis(x, u, t).setPosition(p); };
  const r = { nm: 'Amerika tepaligi', price: 30000, x: 448.6, z: -1512, r: 3.4, T: lap, Tp: lap, chase: 1, D: 5.4, riders: [], g: cars1, c: v3(487, 5, -1526), wind: 1, s: 0, lap, len: L,
    pose(t) { let a = 0, b = N; const q = clamp(t, 0, lap - 1e-4); while (b - a > 1) { const m = (a + b) >> 1; TM[m] <= q ? a = m : b = m; } r.s = t <= 0 ? 0 : a + (q - TM[a]) / (TM[a + 1] - TM[a]); r.zanjir = t > 0 && r.s > lift && r.s < top; cars1.forEach((g, i) => { at1(r.s - i * 2.55 / ds, M1); M1.decompose(g.position, g.quaternion, g.scale); }); },
    seat(M) { return at1(r.s, M).multiply(M1.makeTranslation(.3, .62, -.32)); } };
  cars1.forEach((g, i) => { if (i) odam(r, g, i * 2, .3, .62, -.32, 0); if (i !== 2) odam(r, g, i * 2 + 1, -.3, .62, -.32, 0); }); return r;
}
/* ---------- 2. Uchuvchi kema: suv ustidagi supada ---------- */
function kema() {
  const { x, z, w, d } = KOL.pier, H = 12, R1 = 9.2;
  fixed((b, h, gl) => {
    b.box(x, .22, z, w, .3, d, 0x8b9196).box(x, .52, z - d / 2 + .15, w, .1, .3, SARIQ).box(x, .52, z + d / 2 - .15, w, .1, .3, SARIQ); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.cyl(x - w / 2 + 1 + i * (w - 2) / 5, -.2, z + s * (d / 2 - .8), .28, .28, .5, 0x6b7176, 12);
    for (const s of [-1, 1]) { const Z = z + s * 3.3, P = v3(x, H, Z); for (const k of [-1, 1]) { const F = v3(x + k * 6.6, .5, z + s * 4.1); rod(b, F, P, .27, TOQ, 16); b.cyl(F.x, .5, F.z, .55, .7, .7, QORA, 18); rod(b, v3(x + k * 3.6, 6, Z + s * .4), v3(x + k * 3.6, .6, Z + s * .5), .12, TOQ, 10); } rod(b, v3(x - 3.6, 6, Z + s * .4), v3(x + 3.6, 6, Z + s * .4), .16, TOQ, 12); rod(b, P, v3(x, H, Z + s * .5), .42, SARIQ, 18); for (let k = 0; k < 9; k++) for (const q of [-1, 1]) { const g = v3(x + q * 6.6, .5, z + s * 4.1).lerp(P, .1 + k * .1); gl.add(new THREE.SphereGeometry(.1, 8, 6), g.x, g.y, g.z + s * .3, k % 2 ? 0xffe08a : 0xff5a4a); } }
    rod(b, v3(x, H, z - 3.4), v3(x, H, z + 3.4), .24, 0x4a4f54, 16);
    panjara(b, [x - w / 2 + .2, z - d / 2 + .3, x - w / 2 + .2, z + d / 2 - .3, x + w / 2 - .2, z + d / 2 - .3, x + w / 2 - .2, z - d / 2 + .3], OQ, 1.6);
    /* sohildagi kassa va chiroqli ravoqlar */
    const kx = x + 8.6, kz = -1469.4; b.box(kx, 0, kz, 2.4, 2.7, 2.2, 0xf2f3f2).box(kx, 2.7, kz, 2.9, .22, 2.7, KOK).box(kx, 1.1, kz + 1.12, 1.6, 1.1, .06, 0x1d2a35).box(kx, .98, kz + 1.24, 1.8, .07, .4, 0xd8dbdc); col(kx, kz, 2.4, 2.2, 3);
    for (const X of [x - 2.2, x + 2.2]) { b.cyl(X, 0, -1466.3, .09, .12, 2.6, SARIQ, 12); col(X, -1466.3, .3, .3, 3); } b.add(new THREE.TorusGeometry(2.2, .09, 10, 30, Math.PI), x, 2.6, -1466.3, SARIQ); for (let i = 1; i < 14; i++) { const a = i / 14 * Math.PI; gl.add(new THREE.SphereGeometry(.09, 8, 6), x + Math.cos(a) * 2.2, 2.6 + Math.sin(a) * 2.2, -1466.15, i % 2 ? 0xffe08a : 0x7fd0ff); }
    b.box(x, .1, -1459.8, 3, .3, 5, 0x9aa0a4);
  });
  lavha('UCHUVCHI KEMA', x, 3.1, -1466.3, 3.6, .62, 0);
  /* korpus: yarim oy shaklidagi qayiq */
  const HL = 5.8, rim = u => -R1 + 2.5 * u * u, keel = u => -R1 - 1.6 + 3.85 * Math.pow(Math.abs(u), 2.5), wid = u => 1.5 * (1 - .82 * Math.pow(Math.abs(u), 3.4));
  const shell = (v0, v1, k, dy) => { const nu = 44, nv = 8, P = [], I = [], a = Math.PI; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, f = lerp(v0, v1, j / nv) * a, D = rim(u) - keel(u); P.push(u * HL * (1 - .02 * (1 - k)), rim(u) - D * k * Math.pow(Math.sin(f), .72) + dy, wid(u) * k * Math.cos(f)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const g = moving(x, H, z, (b, h, gl) => {
    for (const [a, c, k] of [[0, .1, 0xe87817], [.1, .17, 0x2a1a16], [.17, .3, SARIQ], [.3, .36, QIZIL], [.36, .64, SARIQ], [.64, .7, QIZIL], [.7, .83, SARIQ], [.83, .9, 0x2a1a16], [.9, 1, 0xe87817]]) h.add(shell(a, c, 1, 0), 0, 0, 0, k); h.add(shell(0, 1, .92, .02), 0, 0, 0, 0x8a5a30);
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return v3(u * HL, rim(u) + .03, s * wid(u)); })); b.add(new THREE.TubeGeometry(c, 60, .085, 8), 0, 0, 0, QIZIL); for (let i = 1; i < 24; i++) { const u = i / 12 - 1; gl.add(new THREE.SphereGeometry(.06, 6, 5), u * HL, rim(u) - .22, s * (wid(u) + .03), 0xffe39a); }
      /* tumshuqdagi burama bezak */ const T1 = new THREE.CatmullRomCurve3([v3(s * 5.7, rim(1) - .1, 0), v3(s * 6.5, rim(1) + .9, 0), v3(s * 6.2, rim(1) + 1.9, 0), v3(s * 5.5, rim(1) + 1.7, 0), v3(s * 5.6, rim(1) + 1.2, 0)]); b.add(new THREE.TubeGeometry(T1, 30, .17, 10), 0, 0, 0, SARIQ); b.add(new THREE.SphereGeometry(.24, 14, 10), s * 5.6, rim(1) + 1.2, 0, QIZIL); }
    for (const s of [-1, 1]) { for (const k of [-1, 1]) truss(b, v3(k * .25, -.1, s * 1.75), v3(k * 3.5, rim(.6) + .05, s * 1.42), .34, 9, QIZIL, QIZIL, .06); rod(b, v3(-1.6, -4.3, s * 1.62), v3(1.6, -4.3, s * 1.62), .08, SARIQ, 10); const q = new THREE.CylinderGeometry(.62, .62, .3, 24); q.rotateX(Math.PI / 2); b.add(q, 0, 0, s * 1.75, QIZIL); }
    for (const u of [-.8, -.62, -.44, -.26, .26, .44, .62, .8]) { const y = keel(u) + .62, W2 = wid(u) * 1.55, s = Math.sign(u); b.box(u * HL, y, 0, .42, .1, W2, 0x3b2a20).box(u * HL + s * .24, y + .05, 0, .09, .62, W2, QIZIL); rod(b, v3(u * HL - s * .42, y + .55, -W2 / 2), v3(u * HL - s * .42, y + .55, W2 / 2), .035, OQ, 8); }
  });
  const y1 = u => keel(u) + .84, r = { nm: 'Uchuvchi kema', price: 25000, x, z: -1467.6, r: 3.6, T: 34, Tp: 42, D: 13, mix: .55, riders: [], g: [g], c: v3(x, 5, z), wind: 1.3, A: 1.24,
    pose(t, len) { const e = smooth(0, 13, t) * smooth(0, 10, len - t); r.th = r.A * e * Math.sin(t * TAU / 6.1); g.rotation.z = r.th; },
    seat(M) { return M.makeRotationZ(r.th || 0).setPosition(x, H, z).multiply(KM.makeRotationY(-Math.PI / 2).setPosition(.8 * HL, y1(.8), 0)); } };
  let i = 0; for (const [u, q] of [[-.8, 0], [-.62, .5], [-.62, -.5], [-.44, .55], [-.26, -.5], [.26, .5], [.44, -.55], [.44, .5], [.62, -.45]]) odam(r, g, i++, u * HL, y1(u), q, u > 0 ? -Math.PI / 2 : Math.PI / 2); return r;
}
const KM = new THREE.Matrix4();
/* ---------- 3. Mayatnik: aylanadigan halqa o'rindiqlar ---------- */
function mayatnik() {
  const x = 420, z = -1486, H = 14.6, R1 = 11.4;
  fixed((b, h, gl) => {
    b.cyl(x, 0, z, 6, 6.3, .3, 0x9aa0a4, 48).cyl(x, .3, z, 4.6, 4.8, .3, QIZIL, 48).cyl(x, .6, z, 3.9, 3.9, .06, 0x5a6065, 48); { const t = new THREE.TorusGeometry(6.1, .09, 8, 60); t.rotateX(Math.PI / 2); b.add(t, x, .3, z, SARIQ); }
    for (const s of [-1, 1]) { const P = v3(x, H, z + s * 3.9); for (const k of [-1, 1]) { const F = v3(x + k * 6.9, .5, z + s * 6.1); rod(b, F, P, .3, QIZIL, 18); b.box(F.x, 0, F.z, 1.5, .55, 1.5, QORA).box(F.x, .55, F.z, 1.2, .1, 1.2, SARIQ); col(F.x, F.z, 1.4, 1.4, 6); for (let q = 0; q < 10; q++) { const g = F.clone().lerp(P, .08 + q * .09); gl.add(new THREE.SphereGeometry(.1, 8, 6), g.x, g.y, g.z + s * .33, q % 2 ? 0xffe08a : 0x6fd0ff); } } rod(b, v3(x - 3.3, 7.9, z + s * 4.95), v3(x + 3.3, 7.9, z + s * 4.95), .2, SARIQ, 14); b.add(new THREE.SphereGeometry(.62, 22, 16), P.x, P.y, P.z, SARIQ); }
    rod(b, v3(x, H, z - 3.9), v3(x, H, z + 3.9), .36, SARIQ, 20);
    panjara(b, [x - 2, z + 8.2, x - 9.5, z + 8.2, x - 9.5, z - 8, x + 9.5, z - 8, x + 9.5, z + 8.2, x + 2, z + 8.2], QIZIL);
    for (const s of [-1, 1]) b.cyl(x + s * 2, 0, z + 8.2, .09, .11, 3, SARIQ, 12); b.box(x, 3, z + 8.2, 4.6, .16, .3, SARIQ); b.box(x + 4.6, 0, z + 6.6, 1.8, 2.5, 1.7, 0xf2f3f2).box(x + 4.6, 2.5, z + 6.6, 2.2, .18, 2.1, QIZIL).box(x + 4.6, 1.1, z + 7.46, 1.2, 1, .06, 0x1d2a35); col(x + 4.6, z + 6.6, 1.8, 1.7, 3);
  });
  lavha('MAYATNIK', x, 3.75, z + 8.2, 4.2, .85, 0);
  const arm = moving(x, H, z, (b, h, gl) => { truss(b, v3(0, -.2, 0), v3(0, -R1 + .5, 0), .95, 10, QIZIL, QIZIL, .1); for (const s of [-1, 1]) { const q = new THREE.CylinderGeometry(.7, .7, .3, 26); q.rotateX(Math.PI / 2); b.add(q, 0, 0, s * .75, QIZIL); } b.box(0, .5, 0, 1.1, 1.3, 1, 0x3a3f44); for (let i = 1; i < 10; i++) for (const s of [-1, 1]) gl.add(new THREE.SphereGeometry(.09, 8, 6), 0, -i * 1.05, s * .58, i % 2 ? 0xff5fd0 : 0xffe08a); });
  const disk = moving(0, -R1, 0, (b, h, gl) => { const D = new THREE.SphereGeometry(1.15, 32, 18); D.scale(1, .62, 1); b.add(D, 0, 0, 0, QIZIL).cyl(0, .1, 0, .5, .8, .9, SARIQ, 24); const t = new THREE.TorusGeometry(2.45, .17, 12, 64); t.rotateX(Math.PI / 2); b.add(t, 0, .05, 0, QIZIL); const t2 = new THREE.TorusGeometry(2.55, .06, 8, 64); t2.rotateX(Math.PI / 2); b.add(t2, 0, 1.12, 0, SARIQ);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, s = Math.sin(a), c = Math.cos(a); if (i % 2) rod(b, v3(s * .9, .05, c * .9), v3(s * 2.45, .05, c * 2.45), .09, SARIQ, 10); const o = (y, q, wd, ht, dp, cc) => { const g = boxGeo(wd, ht, dp); b.add(g, s * q, y, c * q, cc, a); }; o(-.02, 2.95, .62, .14, .56, QORA); o(.5, 2.66, .6, 1, .16, i % 2 ? QIZIL : KOK); o(1.08, 2.66, .34, .3, .16, QORA); for (const k of [-1, 1]) { const A = v3(s * 2.66 + c * k * .22, 1.02, c * 2.66 - s * k * .22), E1 = v3(s * 3.1 + c * k * .22, .86, c * 3.1 - s * k * .22), G = v3(s * 3.16 + c * k * .2, .32, c * 3.16 - s * k * .2); rod(b, A, E1, .045, SARIQ, 8); rod(b, E1, G, .045, SARIQ, 8); } gl.add(new THREE.SphereGeometry(.07, 8, 6), s * 2.62, 1.28, c * 2.62, i % 2 ? 0xffe08a : 0xff5a4a); } });
  arm.add(disk);
  const r = { nm: 'Mayatnik', eye: [0, .8, .46], price: 25000, x, z: z + 9.6, r: 3.2, T: 32, Tp: 42, D: 12, mix: .5, riders: [], g: [arm], c: v3(x, 7, z), wind: 1.4, A: 1.45, ph: 0,
    pose(t, len) { const e = smooth(0, 14, t) * smooth(0, 10, len - t); r.th = r.A * e * Math.sin(t * TAU / 6.4); r.ph = t * .55 * smooth(0, 6, t) * 1; arm.rotation.z = r.th; disk.rotation.y = r.ph; },
    seat(M) { return M.makeRotationZ(r.th || 0).setPosition(x, H, z).multiply(KM.makeRotationY(r.ph).setPosition(0, -R1, 0)).multiply(KM.makeTranslation(0, .16, 2.96)); } };
  for (let i = 1; i < 16; i += MOBILE ? 4 : 2) { const a = i / 16 * TAU; odam(r, disk, i >> 1, Math.sin(a) * 2.96, .16, Math.cos(a) * 2.96, a); } return r;
}
/* ---------- 4. Tushish minorasi ---------- */
function minora() {
  const x = 413, z = -1521, H = 29;
  fixed((b, h, gl) => {
    b.cyl(x, 0, z, 4.4, 4.7, .35, 0x9aa0a4, 48); for (let k = 0; k < 7; k++) truss(b, v3(x, .3 + k * 4, z), v3(x, 4.3 + k * 4, z), 1.15, 4, k % 2 ? OQ : QIZIL, k % 2 ? OQ : QIZIL, .085);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rod(b, v3(x, H - .6, z), v3(x + Math.sin(a) * 1.5, H + .5, z + Math.cos(a) * 1.5), .07, SARIQ, 8); rod(b, v3(x + Math.sin(a) * 1.5, H + .5, z + Math.cos(a) * 1.5), v3(x + Math.sin(a) * .9, H + 1.9, z + Math.cos(a) * .9), .06, SARIQ, 8); gl.add(new THREE.SphereGeometry(.16, 10, 8), x + Math.sin(a) * 1.5, H + .55, z + Math.cos(a) * 1.5, i % 2 ? 0xffe08a : 0xff5a4a); } gl.add(new THREE.SphereGeometry(.42, 18, 12), x, H + 2.2, z, 0xfff0c0);
    for (let y = 3; y < H; y += 2) for (const [a, c] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) gl.add(new THREE.SphereGeometry(.09, 8, 6), x + a * .68, y, z + c * .68, y % 4 > 2 ? 0x6fd0ff : 0xff5fd0);
    panjara(b, [x - 1.5, z + 5.2, x - 5.2, z + 5.2, x - 5.2, z - 5.2, x + 5.2, z - 5.2, x + 5.2, z + 5.2, x + 1.5, z + 5.2], OQ); col(x, z, 3.6, 3.6, 6);
  });
  lavha('TUSHISH MINORASI', x, 3.1, z + 5.2, 4.6, .7, 0); { const b = B.plain; for (const s of [-1, 1]) b.cyl(x + s * 1.9, 0, z + 5.2, .07, .09, 3.4, SARIQ, 12); }
  const g = moving(x, 1.5, z, (b, h, gl) => { for (const s of [-1, 1]) { b.box(s * .95, 0, 0, .3, .9, 2.2, SARIQ).box(0, 0, s * .95, 2.2, .9, .3, SARIQ); } for (let f = 0; f < 4; f++) for (const s of [-.42, .42]) { const a = f * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), P = (l, d) => [l * c + d * n, -l * n + d * c], o = (l, d, y, w, ht, dp, cc) => { const q = P(l, d); b.add(boxGeo(w, ht, dp), q[0], y, q[1], cc, a); }; o(s, 1.42, .12, .6, .14, .6, QORA); o(s, 1.2, .72, .6, 1.2, .16, f % 2 ? KOK : QIZIL); for (const k of [-.2, .2]) { const A = P(s + k, 1.22), E1 = P(s + k, 1.62); rod(b, v3(A[0], 1.24, A[1]), v3(E1[0], 1.02, E1[1]), .045, SARIQ, 8); rod(b, v3(E1[0], 1.02, E1[1]), v3(E1[0], .48, E1[1]), .045, SARIQ, 8); } } });
  /* sekin ko'tarilish, erkin tushish, ikki marta sakrash */
  const K1 = []; let T1 = 0, y0 = 1.5; const seg = (y, d, k) => { K1.push([T1, d, y0, y, k]); T1 += d; y0 = y; }, tush = (y, yb) => { const d = Math.sqrt(2 * (y0 - y) / 9.8), v = 9.8 * d; seg(y, d, 'f'); seg(yb, 2 * (y - yb) / v, 'b'); };
  seg(1.5, 1.5, 'e'); seg(25.5, 13, 'e'); seg(25.5, 2.2, 'e'); tush(8, 3.6); seg(17, 4, 'e'); tush(7.5, 4.6); seg(11, 2.6, 'e'); tush(6, 4.4); seg(1.5, 3, 'e'); seg(1.5, .8, 'e');
  const r = { nm: 'Tushish minorasi', eye: [0, .8, .5], price: 20000, x, z: z + 6.6, r: 3, T: T1, Tp: T1, D: 7.5, mix: 1, riders: [], g: [g], c: v3(x, 12, z), wind: 1,
    pose(t) { const k = K1.find(q => t <= q[0] + q[1]) || K1[K1.length - 1], f = clamp((t - k[0]) / k[1], 0, 1); g.position.y = lerp(k[2], k[3], k[4] === 'e' ? f * f * (3 - 2 * f) : k[4] === 'f' ? f * f : 1 - (1 - f) * (1 - f)); },
    seat(M) { return M.makeTranslation(x + .42, g.position.y + .28, z + 1.44); } };
  odam(r, g, 3, -.42, .28, 1.44, 0); odam(r, g, 0, 1.44, .28, .42, Math.PI / 2); odam(r, g, 1, -1.44, .28, -.42, -Math.PI / 2); return r;
}
/* ---------- 5. Xonqizi karuseli (bolalar uchun, doim aylanadi) ---------- */
function xonqizi() {
  const x = 506, z = -1463; fixed((b, h, gl) => { b.cyl(x, 0, z, 4.9, 5.1, .28, 0xe9e2d2, 48); { const t = new THREE.TorusGeometry(4.95, .1, 8, 60); t.rotateX(Math.PI / 2); b.add(t, x, .28, z, QIZIL); } }); col(x, z, 7.4, 7.4, 3);
  const g = moving(x, .28, z, (b, h, gl) => { b.cyl(0, 0, 0, .55, .8, 2.7, SARIQ, 24); for (let i = 0; i < 8; i++) { const q = new THREE.CylinderGeometry(.25, 1.9, .8, 6, 1, false, i / 8 * TAU, TAU / 8); b.add(q, 0, 3.05, 0, i % 2 ? OQ : QIZIL); gl.add(new THREE.SphereGeometry(.09, 8, 6), Math.sin(i / 8 * TAU) * 1.9, 2.6, Math.cos(i / 8 * TAU) * 1.9, 0xffe08a); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, X = Math.sin(a) * 3.35, Z = Math.cos(a) * 3.35, h1 = a + Math.PI / 2, c = i % 2 ? 0xe8641a : 0xcf1f28, y = .55 + (i % 2) * .22, fx = Math.sin(h1), fz = Math.cos(h1), o = (g1, f, yy, s, cc) => b.add(g1, X + fx * f + fz * s, y + yy, Z + fz * f - fx * s, cc, h1); rod(b, v3(Math.sin(a) * .6, .5, Math.cos(a) * .6), v3(X, y, Z), .08, SARIQ, 10);
      { const q = new THREE.SphereGeometry(.78, 26, 16); q.scale(.86, .72, 1.12); o(q, 0, .3, 0, c); } { const q = new THREE.TorusGeometry(.42, .09, 10, 26); q.rotateX(Math.PI / 2); o(q, -.1, .82, 0, OQ); } { const q = new THREE.CylinderGeometry(.38, .38, .1, 24); o(q, -.1, .79, 0, 0x2a2d31); } o(new THREE.SphereGeometry(.36, 20, 14), .92, .34, 0, QORA); for (const s of [-1, 1]) { o(new THREE.SphereGeometry(.09, 12, 8), 1.2, .46, s * .15, 0xffffff); o(new THREE.SphereGeometry(.05, 8, 6), 1.28, .47, s * .15, 0x111111); rod(b, v3(X + fx * .95 + fz * s * .12, y + .62, Z + fz * .95 - fx * s * .12), v3(X + fx * 1.15 + fz * s * .24, y + .98, Z + fz * 1.15 - fx * s * .24), .022, QORA, 6); o(new THREE.SphereGeometry(.06, 8, 6), 1.15, 1, s * .24, SARIQ); for (const [f, yy] of [[.35, .62], [-.45, .58], [-.05, .28]]) { const q = new THREE.SphereGeometry(.14, 12, 8); q.scale(.5, 1, 1); o(q, f, yy - (Math.abs(f) < .1 ? 0 : .1), s * (Math.abs(f) < .1 ? .655 : .53), QORA); } } } });
  KOL.extra.push(dt => { g.rotation.y += dt * .5; });
}
/* ---------- 6. Suv velosipedlari ---------- */
function qayiqGeo(c) { return moving(0, .075, 0, b => {
  for (const s of [-1, 1]) { const g = new THREE.CapsuleGeometry(.27, 2.3, 8, 18); g.rotateX(Math.PI / 2); b.add(g, s * .66, .17, 0, c); for (const z of [-1, 0, 1]) { const t = new THREE.TorusGeometry(.275, .02, 6, 20); b.add(t, s * .66, .17, z, 0xdfe5ea); } for (const z of [-.85, .8]) rod(b, v3(s * .66, .4, z), v3(s * .5, .86, z * .8), .035, c, 8); rod(b, v3(s * .5, .86, -.68), v3(s * .5, .86, .64), .035, c, 8); }
  for (const z of [-.85, .1, .8]) rod(b, v3(-.66, .42, z), v3(.66, .42, z), .04, c, 8);
  for (const s of [-1, 1]) { b.box(s * .36, .72, -.42, .52, .09, .5, OQ).box(s * .36, .8, -.7, .52, .56, .08, OQ); rod(b, v3(s * .36 - .16, .55, .5), v3(s * .36 + .16, .55, .5), .025, QORA, 8); for (const k of [-1, 1]) b.box(s * .36 + k * .17, .53 + k * .1, .5 + k * .08, .12, .035, .2, QORA); { const t = new THREE.TorusGeometry(.13, .018, 6, 22); t.rotateY(Math.PI / 2); b.add(t, s * .36, .55, .5, QORA); } }
  { const w = new THREE.CylinderGeometry(.36, .36, .5, 12); w.rotateZ(Math.PI / 2); b.add(w, 0, .28, -1.02, 0x39424a); } rod(b, v3(0, .45, .35), v3(0, 1.02, .16), .025, 0xdfe5ea, 8); { const t = new THREE.TorusGeometry(.12, .02, 6, 20); t.rotateX(Math.PI / 2 - .4); b.add(t, 0, 1.03, .16, QORA); } }); }
function qayiqlar() {
  const J = KOL.jet, z = (J.z0 + J.z1) / 2, l = J.z1 - J.z0; for (let i = 0; i < l / .34; i++) B.plain.box(J.x, .13, J.z0 + .17 + i * .34, J.w, .09, .31, [0x9a6a3a, 0x8d5f33, 0xa47443][i % 3]); col(J.x, z, J.w, l, .22);
  fixed(b => { for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const Z = J.z0 + 1.6 + i * (l - 2) / 4; b.cyl(J.x + s * J.w / 2, -.2, Z, .1, .1, 1.35, 0x5b3d20, 12); b.add(new THREE.SphereGeometry(.12, 12, 8), J.x + s * J.w / 2, 1.17, Z, OQ); } } });
  for (const s of [-1, 1]) col(J.x + s * J.w / 2, z + .6, .1, l - 1.2, 1); col(J.x, J.z1, J.w, .1, 1);
  fixed((b, h, gl) => { const X = 486.8, Z = -1449.4; b.box(X, 0, Z, 2.2, 2.5, 2, 0xf2f3f2).box(X, 2.5, Z, 2.7, .2, 2.5, KOK).box(X - 1.12, 1.05, Z, .06, 1.1, 1.3, 0x1d2a35); col(X, Z, 2.2, 2, 3); });
  lavha('QAYIQLAR', 486.8, 3.15, -1449.4, 3, .72, -Math.PI / 2, '#1457b8');
  KOL.boats = [[KOK, J.x + 2.5, -1438.5, Math.PI / 2 * .15], [0x2f9a4c, 462, -1424, 1], [KOK, 430, -1431, 2.6], [0xe08a1a, 414, -1420, -.6]].slice(0, MOBILE ? 3 : 4).map(([c, x, z, h], i) => { const b = { m: qayiqGeo(c), x, z, h, v: 0, w: 0, k: i, riders: [], tx: x, tz: z, t: rr(0, 9) }; if (i) for (const s of [-1, 1]) odam(b, b.m, i * 2 + s, s * .36, .9, -.36, 0); return b; }); KOL.boat = KOL.boats[0]; KOL.boat.home = [KOL.boat.x, KOL.boat.z, KOL.boat.h];
}
function boatMove(b, th, st, dt) { /* th: pedal, st: rul; qirg'oq va supalardan qaytadi */
  b.v += (th * (th > 0 ? 1.25 : .8) - b.v * .42) * dt; b.w += (st * (.35 + Math.min(1, Math.abs(b.v)) * .5) * (b.v < -.1 ? -1 : 1) - b.w * 1.6) * dt * 1.6; b.h += b.w * dt; b.x += Math.sin(b.h) * b.v * dt; b.z += Math.cos(b.h) * b.v * dt;
  const M = 1.75, d = suvD(b.x, b.z); if (d < M) { const e = .2, gx = suvD(b.x + e, b.z) - suvD(b.x - e, b.z), gz = suvD(b.x, b.z + e) - suvD(b.x, b.z - e), l = hyp(gx, gz) || 1; b.x += gx / l * (M - d); b.z += gz / l * (M - d); const hit = -(Math.sin(b.h) * gx + Math.cos(b.h) * gz) / l * b.v; if (hit > .5 && b === KOL.boat && P.rd) { SND.hit(hit * 2); shake = Math.max(shake, .06); } b.v *= Math.max(0, 1 - Math.max(0, hit) * 2.2 * dt - 1.5 * dt); }
  for (const o of KOL.boats) if (o !== b) { const dx = b.x - o.x, dz = b.z - o.z, q = hyp(dx, dz); if (q < 2.6 && q > .01) { b.x += dx / q * (2.6 - q) * .5; b.z += dz / q * (2.6 - q) * .5; b.v *= 1 - 1.4 * dt; } }
}
function boatsTick(dt) {
  KOL.boats.forEach((b, i) => { b.t += dt; if (i || !(P.rd && P.rd.boat)) { if (i) { if (hyp(b.tx - b.x, b.tz - b.z) < 4 || b.t > 40) { b.t = 0; const q = box4(kolPoly()); for (let k = 0; k < 20; k++) { const x = lerp(q[0], q[1], Math.random()), z = lerp(q[2], q[3], Math.random()); if (suvD(x, z) > 5) { b.tx = x; b.tz = z; break; } } } const a = angDiff(Math.atan2(b.tx - b.x, b.tz - b.z), b.h); let st = clamp(a * 1.3, -1, 1), th = Math.abs(a) > 1.6 ? .35 : .75; const f = suvD(b.x + Math.sin(b.h) * 5, b.z + Math.cos(b.h) * 5); if (f < 1.8) { st = st < 0 ? -1 : 1; th = .3; } boatMove(b, th, st, dt); } else boatMove(b, 0, 0, dt); }
    const t = KOL.W.value * 1.4 + i * 2; b.m.position.set(b.x, .055 + Math.sin(t) * .02, b.z); b.m.rotation.set(Math.sin(t * .8) * .016 - b.v * .008, b.h, Math.sin(t * .63 + 1) * .022 + b.w * .05, 'YXZ'); KOL.uB.value[i].set(b.x, b.z, b.h, clamp(b.v / 2, 0, 1)); });
}

/* ---------- Minish, navbat, tushish ---------- */
function kolQur() {
  const s = seed; addPlace('kol', "Navro'z bog'i ko'li", KOL.x, KOL.z, 62, "Suv velosipedi, uchuvchi kema, Amerika tepaligi, mayatnik va tushish minorasi."); SPOTS.push([440, -1468, 5, 5], [420, -1474, 5, 4], [447, -1512, 4, 5], [484, -1451, 5, 5], [512, -1424, 5, 4], [470, -1400, 5, 3], [498, -1452, 4, 4]);
  sohilQur(); xonqizi(); KOL.rides = [tepalik(), kema(), mayatnik(), minora()]; qayiqlar();
  { /* karusel: otga minish */ const M2 = new THREE.Matrix4(), c = at => at; KOL.rides.push({ nm: 'Karusel', price: 10000, x: NZ.x + 8, z: NZ.z - 39, r: 10.5, T: 1e9, Tp: 45, D: 7, mix: 1, always: 1, riders: [], g: [carousel.g], c: v3(NZ.x + 8, 2, NZ.z - 39), wind: .3, run: true, t: 0, len: 1e9, pose() { }, seat(M) { carousel.g.updateMatrix(); return M.copy(carousel.g.matrix).multiply(M2.makeRotationY(Math.PI / 2).setPosition(0, 1.92, 4.4)); } }); }
  for (const r of KOL.rides) if (!r.always) { r.run = false; r.t = 0; r.rest = rr(0, 5); r.pose(0, r.T); }
  KOL.boatRide = { nm: 'Suv velosipedi', price: 20000, x: KOL.jet.x, z: -1437, r: 5, boat: 1, always: 1, D: 6.5, chase: 1, riders: [], wind: .2, t: 0, len: 1e9, c: v3(KOL.x, 0, KOL.z), seat(M) { const m = KOL.boat.m; m.updateMatrix(); return M.copy(m.matrix).multiply(KM.makeTranslation(.36, .88, -.36)); } }; seed = s;
}
const yaqin = r => !P.car && !P.ride && hyp(P.x - r.x, P.z - r.z) < r.r + 1.5;
function kolPOI() { return [...KOL.rides, KOL.boatRide].map(r => ({ x: r.x, z: r.z, r: r.r, get tip() { return KOL.q === r ? 'Navbatni bekor qilish' : `${r.nm} (${fmt(r.price)} so'm)`; }, act: () => navbat(r) })); }
function navbat(r) {
  if (KOL.q === r) { KOL.q = null; S.money += r.price; return toast('Navbat bekor qilindi', 'Pul qaytarildi'); } if (KOL.q) return toast('Siz boshqa navbatdasiz', KOL.q.nm); if (S.money < r.price) return toast('Pul yetmaydi', `${r.nm}: ${fmt(r.price)} so'm`);
  S.money -= r.price; SND.coin(); if (r.always || !r.run) return minish(r); KOL.q = r; toast('Chipta olindi', `Navbatingiz ${Math.ceil(r.len - r.t)} soniyadan keyin. Shu yerda kuting.`);
}
let hipV = null; const RM = new THREE.Matrix4(), rP = new THREE.Vector3(), rQ = new THREE.Quaternion(), rS = new THREE.Vector3(), rF = new THREE.Vector3();
function minish(r) {
  KOL.q = null; KOL.back = { x: P.x, z: P.z, h: P.h }; P.rd = r; P.ride = 1e9; P.rt = 0; P.vx = P.vz = P.vy = 0; if (!r.always) { r.run = true; r.t = 0; r.len = r.Tp; }
  if (r.boat) { const b = KOL.boat; [b.x, b.z, b.h] = b.home; b.v = b.w = 0; boatsTick(0); toast('Suv velosipedi', ekran ? "Joystik: oldinga va burilish. Qirg'oqda «Amal»: tushish" : "W: pedal, A/D: burilish, S: orqaga. Qirg'oqda E: tushish"); } else toast(r.nm, ekran ? "Kamera tugmasi: o'z ko'zingiz bilan ko'rish" : "C: o'z ko'zingiz bilan ko'rish"); 
  if (!hipV) { const p = body.position.clone(), q = body.quaternion.clone(); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); sit(body); body.updateMatrixWorld(true); hipV = body.bones[0].getWorldPosition(v3(0, 0, 0)).negate(); body.position.copy(p); body.quaternion.copy(q); }
  r.seat(RM).decompose(rP, rQ, rS); rF.set(0, 0, 1).applyQuaternion(rQ); yaw = Math.atan2(rF.x, rF.z) + Math.PI; if (!r.chase && !r.always) yaw += r.mix < 1 ? Math.PI * .5 : Math.PI * .8; pitch = r.lap ? .62 : r.chase ? .2 : .08; KOL.y0 = Math.atan2(rF.x, rF.z) + Math.PI; lookT = r.chase ? -9 : now; KOL.lp = rP.clone(); KOL.ct = null; document.body.classList.add('attr'); SND.noise(.15, .25, 420);
}
function tushish(x, z) { const r = P.rd, b = KOL.back; hits.delete('KeyE'); /* shu bosishning o'zi qayta chipta olmasin */ P.rd = null; P.ride = 0; P.x = x ?? b.x; P.z = z ?? b.z; P.y = P.vy = 0; P.h = b.h; body.rotation.set(0, P.h, 0); body.visible = true; document.body.classList.remove('attr'); S.food = Math.max(0, S.food - 1); SND.engine(0, 0, false, false); if (!r.boat) toast(r.nm, 'Sayr tugadi'); }
function rideTip() { const r = P.rd; if (r.boat) return qirraD(KOL.boat.x, KOL.boat.z) < 3.4 || suvD(KOL.boat.x, KOL.boat.z) < 2.6 ? 'Qirg\'oqqa tushish' : ''; return r.always ? 'Tushish' : ''; }
function rideStep(dt) { /* o'yinchi attraksionda: tana, tovush, tugash */
  const r = P.rd, E1 = hits.has('KeyE') && P.rt > .4; P.rt += dt;
  if (r.boat) { const b = KOL.boat, f = clamp((K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - jy, -1, 1), t = clamp((K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) - jx, -1, 1); boatMove(b, f, t, dt); KOL.ped = (KOL.ped || 0) + dt * (Math.abs(f) * 5 + Math.abs(b.v)); if (Math.abs(f) > .2 && (KOL.spl = (KOL.spl || 0) - dt) < 0) { KOL.spl = .42; SND.noise(.22, .07, 750); SND.noise(.1, .04, 2300); }
    if (E1) { if (!rideTip()) toast("Avval qirg'oqqa yaqinlashing"); else { const J = KOL.jet; if (qutiD(b.x, b.z, J.x, (J.z0 + J.z1) / 2, J.w, J.z1 - J.z0) < 4) return tushish(J.x, clamp(b.z, J.z0 + 1, J.z1 - 1)); const e = .2, d = Math.max(qirraD(b.x, b.z), 0) + 1.6; let gx = qirraD(b.x + e, b.z) - qirraD(b.x - e, b.z), gz = qirraD(b.x, b.z + e) - qirraD(b.x, b.z - e); const l = hyp(gx, gz) || 1; const o = { x: b.x - gx / l * d, z: b.z - gz / l * d }; pushOut(o, .4); return tushish(o.x, o.z); } }
  } else if (r.always) { if (E1 || P.rt > r.Tp) return tushish(); } else if (!r.run) return tushish();
  r.seat(RM).decompose(rP, rQ, rS); body.quaternion.copy(rQ); body.position.copy(hipV).applyQuaternion(rQ).add(rP); sit(body); if (r.boat) { body.updateMatrixWorld(true); const h = KOL.boat.h, a = [Math.cos(h), 0, -Math.sin(h)]; for (const [s, k] of [['L', 0], ['R', Math.PI]]) { const q = Math.sin(KOL.ped + k); bend(body, s + '_Thigh', q * .16, a); bend(body, s + '_Calf', -.35 - q * .22, a); } }
  const v = rP.distanceTo(KOL.lp) / Math.max(dt, .001); KOL.lp.copy(rP); KOL.v = lerp(KOL.v || 0, Math.min(v, 30), Math.min(1, 5 * dt)); P.x = rP.x; P.z = rP.z; P.y = rP.y - .5;
  if (SND.on) { const t = SND.a.currentTime; SND.eg.gain.setTargetAtTime(0, t, .1); SND.wf.frequency.setTargetAtTime(350 + KOL.v * 45, t, .08); SND.wg.gain.setTargetAtTime(Math.min(.22, KOL.v * .011 * r.wind), t, .08); if (r.zanjir && (KOL.zn = (KOL.zn || 0) - dt) < 0) { KOL.zn = .17; SND.noise(.05, .16, 1500); } if (r.lap && !r.zanjir && KOL.v > 5 && (KOL.zn = (KOL.zn || 0) - dt) < 0) { KOL.zn = 1.7 / KOL.v; SND.noise(.06, .08, 260); } }
}
function rideCam(dt) {
  const r = P.rd, inn = S.view === 1; r.seat(RM).decompose(rP, rQ, rS); if (camera.inn !== 'ride' + inn) { camera.inn = 'ride' + inn; cam.near = inn ? .08 : .3; cam.updateProjectionMatrix(); } body.visible = !inn; shake *= Math.exp(-5 * dt); rF.set(0, 0, 1).applyQuaternion(rQ);
  if (inn) { cam.position.set(...(r.eye || [0, .74, .14])).applyQuaternion(rQ).add(rP); const a = rQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(pitch - .12), Math.PI + angDiff(yaw, KOL.y0), 0, 'YXZ'))); cam.quaternion.copy(a); if (now - lookT > 2.5) { yaw += angDiff(KOL.y0, yaw) * Math.min(1, 2 * dt); pitch = lerp(pitch, .16, Math.min(1, 2 * dt)); } }
  else { if (r.chase && now - lookT > 1.4) { yaw += angDiff(Math.atan2(rF.x, rF.z) + Math.PI, yaw) * Math.min(1, 3.2 * dt); if (!r.boat) pitch = lerp(pitch, clamp(.62 - rF.y * .4, .25, 1), Math.min(1, 3 * dt)); }
    const m = r.mix ?? 1, tx = lerp(r.c.x, rP.x, m), ty = lerp(r.c.y, rP.y, m) + .7, tz = lerp(r.c.z, rP.z, m), C = KOL.ct ||= v3(tx, ty, tz), k = 1 - Math.exp(-13 * dt); C.x += (tx - C.x) * k; C.y += (ty - C.y) * k; C.z += (tz - C.z) * k; const p = clamp(pitch, -.2, 1.25), D = r.D * (cam.aspect < .8 ? 1.25 : 1); cam.position.set(C.x + Math.sin(yaw) * Math.cos(p) * D, Math.max(.5, C.y + Math.sin(p) * D), C.z + Math.cos(yaw) * Math.cos(p) * D); cam.lookAt(C.x, C.y, C.z); }
  const f = (inn ? 72 : cam.aspect < .8 ? 74 : 60) + Math.min(12, (KOL.v || 0) * .5); if (Math.abs(f - cam.fov) > .05) { cam.fov = lerp(cam.fov, f, Math.min(1, 4 * dt)); cam.updateProjectionMatrix(); } Object.assign(ce, { x: P.x, y: P.y + 1.55, z: P.z, yaw, pit: pitch });
}
function kolTick(dt) { /* har kadrda: hamma attraksion harakati */
  KOL.W.value = (KOL.W.value + dt) % 3600; const far1 = hyp(cam.position.x - KOL.x, cam.position.z - KOL.z) > 700, C = cam.position; for (const f of KOL.extra) f(dt);
  for (const r of KOL.rides) { const d = hyp(C.x - r.c.x, C.z - r.c.z); for (const g of r.g) g.visible = d < 560; const n = d < (MOBILE ? 60 : 130); if (r.near !== n) { r.near = n; for (const m of r.riders) m.visible = n; } if (r.always || far1 && P.rd !== r) continue;
    if (r.run) { r.t += dt; if (r.t >= r.len) { r.run = false; r.rest = 0; r.t = 0; } r.pose(r.t, r.len); } else if (P.rd !== r) { r.rest += dt; if (KOL.q === r && r.rest > 1.2) { if (yaqin(r)) minish(r); else { KOL.q = null; S.money += r.price; toast("Navbat o'tib ketdi", 'Pul qaytarildi'); } } else if (r.rest > 6 && !yaqin(r)) { r.run = true; r.t = 0; r.len = r.T; } } }
  if (!far1) { boatsTick(dt); for (const b of KOL.boats) { const n = hyp(C.x - b.x, C.z - b.z) < (MOBILE ? 60 : 130); if (b.near !== n) { b.near = n; for (const m of b.riders) m.visible = n; } } }
  if (!P.ride && !P.car && P.y < .15 && Math.abs(P.x - KOL.x) < 80 && Math.abs(P.z - KOL.z) < 60 && qirraD(P.x, P.z) > .3) { /* suvga tushib ketdi */ const J = KOL.jet; if (qutiD(P.x, P.z, J.x, (J.z0 + J.z1) / 2, J.w, J.z1 - J.z0) > .1) { const e = .2, d = qirraD(P.x, P.z) + 1; const gx = qirraD(P.x + e, P.z) - qirraD(P.x - e, P.z), gz = qirraD(P.x, P.z + e) - qirraD(P.x, P.z - e), l = hyp(gx, gz) || 1; P.x -= gx / l * d; P.z -= gz / l * d; P.vx = P.vz = 0; SND.noise(.5, .3, 600); toast('Suv muzdek!', "Ko'lda qayiqda suzing"); } }
}
