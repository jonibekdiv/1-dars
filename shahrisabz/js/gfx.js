/* Grafika yadrosi: ko'cha chiroqlari nuri, qorli materiallar, ho'l yo'l aksi, yog'ayotgan qor va kino effektlari */
const NL = MOBILE ? 3 : ORTA ? 5 : ENGIL ? 6 : 10;
const lit = { uL: { value: [...Array(NL)].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uLc: { value: new THREE.Color(1, .68, .36) }, uT: { value: 0 }, uSnow: { value: 1 }, uNight: { value: 0 } };
/* ---------- Yumshoq soya: to'siq yaqin bo'lsa chegarasi tiniq, uzoq bo'lsa yoyiladi. 16 ta oddiy namuna o'rniga aylanma disk ---------- */
{ const SN = MOBILE ? 4 : ORTA ? 6 : ENGIL ? 8 : 14, SB = MOBILE ? 0 : ORTA ? 2 : ENGIL ? 3 : 6, q = THREE.ShaderChunk.shadowmap_pars_fragment, k = 'float getShadow( sampler2D shadowMap', i = q.indexOf(k); if (i > 0) THREE.ShaderChunk.shadowmap_pars_fragment = q.slice(0, i) + `
  vec2 sVog(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.399963+a;return r*vec2(cos(t),sin(t));}
  float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){shadowCoord.xyz/=shadowCoord.w;vec3 X=dFdx(shadowCoord.xyz),Y=dFdy(shadowCoord.xyz);float D=X.x*Y.y-X.y*Y.x;vec2 G=abs(D)<1e-12?vec2(0.):vec2(Y.y*X.z-X.y*Y.z,X.x*Y.z-Y.x*X.z)/D;G=clamp(G,-3.,3.);shadowCoord.z+=shadowBias;vec2 u=shadowCoord.xy;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||shadowCoord.z>1.)return 1.;
   vec2 e=1./shadowMapSize;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,r=${MOBILE ? '1.3' : '1.4'};
   ${SB ? `float zs=0.,n=0.;for(int i=0;i<${SB};i++){vec2 o=sVog(i,${SB}.,a)*e*${ORTA ? '4.' : '7.'};float d=unpackRGBAToDepth(texture2D(shadowMap,u+o));if(d<shadowCoord.z+dot(o,G)){zs+=d;n+=1.;}}if(n<.5)return 1.;r=clamp((shadowCoord.z-zs/n)*410.*.045*shadowMapSize.x*${(1 / 150).toFixed(5)},${ORTA ? '.8,1.7' : '1.1,8.'});` : ''}
   float s=0.;for(int i=0;i<${SN};i++){vec2 o=sVog(i,${SN}.,a)*e*r;s+=texture2DCompare(shadowMap,u+o,shadowCoord.z+dot(o,G));}
   vec2 q=min(u,1.-u);return mix(1.,s/${SN}.,smoothstep(0.,.06,min(q.x,q.y)));}
` + q.slice(i).replace(k, 'float getShadowEski( sampler2D shadowMap'); }
/* yengil videokartalar: yonmagan fara uchun hisob qilinmaydi, atrof yorug'ligi aralashmaning bitta qatlamidan olinadi */
{ const C = THREE.ShaderChunk, a = C.lights_fragment_begin, i = a.indexOf('getSpotLightInfo('), j = a.indexOf('RE_Direct(', i); if (i > 0 && j > 0) C.lights_fragment_begin = a.slice(0, j) + 'if(directLight.color.r>0.)' + a.slice(j);
  if (MOBILE || ORTA) C.envmap_physical_pars_fragment = C.envmap_physical_pars_fragment.replace('#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\n#ifdef ENVMAP_TYPE_CUBE_UV\nvec4 tCUV1(sampler2D e,vec3 d,float r){return vec4(bilinearCubeUV(e,d,floor(clamp(roughnessToMip(r),cubeUV_m0,CUBEUV_MAX_MIP)+.5)),1.);}\n#endif').replace(/textureCubeUV\(/g, 'tCUV1('); }
const LU = s => Object.assign(s.uniforms, lit);
THREE.ShaderChunk.lights_pars_begin += `\nuniform vec4 uL[${NL}];uniform vec3 uLc;`;
THREE.ShaderChunk.lights_fragment_end = `
#if defined( RE_Direct )
for(int i=0;i<${NL};i++){ if(uL[i].w<=0.)continue; vec3 lv=(viewMatrix*vec4(uL[i].xyz,1.)).xyz-geometryPosition; float d2=dot(lv,lv); if(d2<1150.){ IncidentLight dl; dl.direction=lv/sqrt(d2); float a=clamp(1.-d2/1150.,0.,1.); dl.color=uLc*uL[i].w*a*a/(d2+3.); dl.visible=true; RE_Direct(dl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
#endif
` + THREE.ShaderChunk.lights_fragment_end;
THREE.MeshStandardMaterial.prototype.onBeforeCompile = LU;

const photo = (n, i) => { const t = _tx(PHOTO[n][i], !i, i || n !== 'asphalt'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOBILE ? 2 : ORTA ? 4 : 8; return t; };
var imgLeft = 0;
/* telefonda rasmlar birma-bir ochiladi: hammasi birdan ochilsa xotira yetmaydi */
const NVB = [], navb = () => { if (NVB.on) (NVB.shift() || (() => { NVB.on = 0; }))(); };
/* telefonda katta rasmlar ikki barobar kichraytiriladi, videokartaga yuborilgach asli bo'shatiladi */
function _tx(src, srgb, kich = 1) { const t = new THREE.Texture(), i = new Image(); const ok = () => { t.image = i; if (MOBILE && (kich || TEJAM) && i.width >= 640) { const c = document.createElement('canvas'), k = TEJAM ? 2 : 1; c.width = i.width >> k; c.height = i.height >> k; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); t.image = c; i.onload = i.onerror = null; i.src = ''; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; } t.needsUpdate = true; imgLeft--; navb(); }; i.onload = () => i.decode ? i.decode().then(ok, ok) : ok(); i.onerror = () => { imgLeft--; navb(); }; imgLeft++; if (MOBILE) { NVB.push(() => i.src = src); if (!NVB.on) { NVB.on = 1; setTimeout(navb); } } else i.src = src; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const PH = {}; for (const k in PHOTO) PH[k] = [photo(k, 0), photo(k, 1)];

/* tayyor shovqin rasmi: har piksel uchun o'nlab hisob o'rniga bitta o'qish (tez chiziladi va tez yig'iladi) */
const NOI = (() => { const N = 512, d = new Uint8Array(N * N), O = [[32, .5], [64, .28], [128, .15], [256, .07]]; const L = O.map(([n]) => Float32Array.from({ length: n * n }, Math.random)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; O.forEach(([n, w], k) => { const u = x / N * n, t = y / N * n, i = u | 0, j = t | 0; let f = u - i, g = t - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); const A = L[k], a = j * n, b = (j + 1) % n * n, c = (i + 1) % n; v += w * ((A[a + i] * (1 - f) + A[a + c] * f) * (1 - g) + (A[b + i] * (1 - f) + A[b + c] * f) * g); }); d[y * N + x] = v * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
const NOISE = `uniform sampler2D tNo;\nfloat fb(vec2 p){return texture2D(tNo,p*.03125).r;}\n#define ns(p) fb(p)\n`;
/* m: material, k: turi. Barcha sirtlarda dunyo koordinatasi bo'yicha detal va qor */
const WORN = ['banna', 'romb', 'girih', 'kufi', 'naqsh'];
function winter(m, k) {
  m.onBeforeCompile = s => { LU(s); s.uniforms.tNo = { value: NOI }; s.uniforms.tP = { value: PH.plaster[0] }; s.uniforms.tPn = { value: PH.plaster[1] }; s.uniforms.tSn = { value: PH.snow[0] }; s.uniforms.tSnn = { value: PH.snow[1] }; s.uniforms.tA = { value: PH.asphalt[0] }; s.uniforms.tAn = { value: PH.asphalt[1] }; s.uniforms.tRo = { value: PH.roof[0] }; Object.assign(s.uniforms, refl.u, { uHrz: skyU.hor, uTp: skyU.top });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;varying vec4 vRP;varying vec2 vRd;uniform mat4 uRM;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 MM=modelMatrix;\n#ifdef USE_INSTANCING\nMM=modelMatrix*instanceMatrix;\n#endif\nvWP=(MM*vec4(position,1.)).xyz;vWN=mat3(MM)*objectNormal;vRP=uRM*vec4(vWP,1.);vRd=uv;`);
    const P = '#include <common>\nvarying vec3 vWP,vWN;varying vec4 vRP;varying vec2 vRd;uniform vec3 uHrz,uTp;uniform sampler2D tP,tPn,tSn,tSnn,tA,tAn,tRo,tR;uniform float uRk,uNight,uSnow;float sSnow=0.,sWet=0.,sRef=0.;vec3 sN=vec3(0.);\n' + NOISE;
    let col = '', nor = '';
    if (k === 'road' || k === 'mark') {
      /* katta ko'chalar tozalangan: to'q asfalt, qor faqat bordyur tagida; mahalla ko'chasida g'ildirak izlari orasida qor qoladi */
      col = `vec2 w=vWP.xz;float a=abs(vRd.x),H=vRd.y;bool lane=H>.5,kat=H>3.9;if(H>5.01&&H<5.05&&vRd.x<0.)a=0.;
      float n=fb(w*.35),n2=fb(w*1.7+9.),tr=0.,slush;if(lane){float tc=abs(a-H*.5);tr=exp(-pow((tc-.76)/.4,2.));slush=kat?smoothstep(H-.75+n*.55,H-.05,a+n2*.35)*.95:smoothstep(H-1.3+n*1.1,H-.2,a+n2*.45)+(1.-tr)*smoothstep(.5,.7,n2*.6+n*.4)*.55;}else slush=smoothstep(.62,.8,n*.55+n2*.45)*.4;slush=clamp(slush*uSnow,0.,1.);
      vec3 as=texture2D(tA,w*.22).rgb*(.72+.5*texture2D(tA,w*.043+.3).g);vec3 bc=${k === 'mark' ? 'vColor.rgb*(.8+.25*n2)*(1.-.3*smoothstep(.55,.75,fb(w*3.1)))' : 'as*vec3(.47,.485,.51)*(1.-.12*tr)'};
      ${k === 'road' ? 'float yam=smoothstep(.485,.5,abs(fract(fb(floor(w*.11))*7.)-.5));bc*=1.-.1*yam;float dz=abs(fb(w*.55+5.)-.5);bc*=1.-.5*smoothstep(.006,.0,dz)*step(.52,n);' : ''}
      vec3 sc=texture2D(tSn,w*.3).rgb*vec3(1.02,1.06,1.13);sc=mix(sc*.62*vec3(.95,.93,.9),sc*1.12,smoothstep(.55,1.,slush));diffuseColor.rgb=mix(bc,sc,slush*${k === 'mark' ? '.8' : '.95'});sSnow=slush;sWet=1.-slush;float pud=smoothstep(.66,.76,fb(w*.16+31.));sRef=(1.-smoothstep(.05,.55,slush))*mix(.16,1.,pud);
      sN=mix((texture2D(tAn,w*.22).xyz*2.-1.)*mix(.4,.06,pud),(texture2D(tSnn,w*.33).xyz*2.-1.)*1.2,slush);`;
      nor = 'vec3 wn=normalize(vec3(sN.x,1.,-sN.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);';
    } else if (k === 'ground' || k === 'pile') {
      col = `vec2 w=vWP.xz;float n=fb(w*.045),n2=fb(w*.6);vec3 sc=texture2D(tSn,w*.13).rgb*.6+texture2D(tSn,w*.031+.4).rgb*.55;sc*=vec3(.98,1.03,1.12);float ea=smoothstep(.62,.74,n*.5+n2*.5)*${k === 'pile' ? '0.' : '.75'};diffuseColor.rgb=mix(sc*(.86+.2*n2),vec3(.17,.14,.10)*(.6+n2),ea);${k === 'pile' ? 'diffuseColor.rgb*=mix(.62,1.05,smoothstep(.0,.55,vWP.y+n2*.2));' : ''}sSnow=1.-ea;sN=(texture2D(tSnn,w*.16).xyz*2.-1.)*.9+(texture2D(tSnn,w*.04).xyz*2.-1.)*.7;`;
      nor = k === 'pile' ? 'normal=normalize(normal+(viewMatrix*vec4(sN.x,0.,-sN.y,0.)).xyz*.5);' : 'vec3 wn=normalize(vec3(sN.x,1.,-sN.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);';
    } else if (k === 'pave') {
      col = `vec2 w=vWP.xz;float n=fb(w*.21),n2=fb(w*1.5);float sl=smoothstep(.56,.7,n*.65+n2*.35)*.85*uSnow;vec3 sc=texture2D(tSn,w*.27).rgb*vec3(1.0,1.05,1.13);diffuseColor.rgb=mix(diffuseColor.rgb*1.25,sc*(.8+.25*n2),sl*.93);sSnow=sl;sRef=(1.-sl)*.35;sN=(texture2D(tSnn,w*.3).xyz*2.-1.)*sl;`;
      nor = 'normal=normalize(mix(normal,normalize((viewMatrix*vec4(sN.x,1.,-sN.y,0.)).xyz),sSnow));';
    } else {
      const det = k === 'plain' || k === 'dome';
      col = `vec3 N=normalize(vWN),an=abs(N);vec2 tq=an.y>.6?vWP.xz:an.x>an.z?vWP.zy:vWP.xy;float n=fb(tq*.9),n2=fb(vWP.xz*1.3+vWP.y*.2);
      ${k === 'gisht' ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.2,1.02,.84),diffuseColor.rgb,.42);' : ''}
      ${k === 'loy' ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.13,1.,.80),diffuseColor.rgb,.28);' : ''}
      ${k === 'plain' ? `if(an.y>.35&&an.y<.98&&vWP.y>2.4){float al=abs(N.x)>abs(N.z)?vWP.z:vWP.x,up=abs(N.x)>abs(N.z)?vWP.x:vWP.z;diffuseColor.rgb*=texture2D(tRo,vec2(al,up)*.42).rgb*1.7;}else{vec3 pl=texture2D(tP,tq*.27).rgb;diffuseColor.rgb*=.62+pl.g*.62;diffuseColor.rgb*=.86+.2*n;float st=fb(vec2(tq.x*1.3,tq.y*.4));diffuseColor.rgb*=1.-.1*smoothstep(.45,.85,st)*step(an.y,.5);}sN=texture2D(tPn,tq*.27).xyz*2.-1.;` : k === 'dome' ? '' : 'diffuseColor.rgb*=.84+.26*n;'}
      diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,1.1+n*.6,vWP.y+.15+an.y*.6));
      sSnow=uSnow*max(smoothstep(.58,.86,N.y+(n2-.5)*${k === 'dome' ? '.75' : '.45'}),step(an.y,.5)*smoothstep(.22+n2*.28,.02,vWP.y)*.9);${k === 'leaf' ? 'sSnow=0.;' : ''}${k === 'granit' ? `{float dn=fb(tq*31.),sl=step(vColor.r,.24);diffuseColor.rgb*=.72+.56*dn;vec2 q=an.y>.6?vec2(vWP.x/1.2,vWP.z/.95):vec2(tq.x/.95,(vWP.y-2.33)/.79),e=abs(fract(q)-.5);diffuseColor.rgb*=1.-.38*sl*step(.492,max(e.x,e.y));if(sl<.5){vec2 g=abs(fract(vec2(tq.x/.94+.51+.06*fb(tq*2.),(vWP.y-2.33)/.86+.05*fb(tq*2.+4.)))-.5);diffuseColor.rgb*=(.84+.3*fb(floor(vec2(tq.x/.94+.51,(vWP.y-2.33)/.86))*3.7))*(1.-.5*smoothstep(.47,.492,max(g.x,g.y))*step(an.y,.6));}sSnow=uSnow*step(.6,N.y)*smoothstep(.5,.66,n*.5+n2*.5)*.85;}` : ''}
      vec3 sc=vec3(.80,.85,.93)*(.9+.2*n2);diffuseColor.rgb=mix(diffuseColor.rgb,sc,sSnow);`;
      nor = det && k === 'plain' ? 'if(sSnow<.5){vec3 aa=abs(vWN);vec3 t=aa.y>.6?vec3(sN.x,0.,-sN.y):aa.x>aa.z?vec3(0.,sN.y,sN.x):vec3(sN.x,sN.y,0.);normal=normalize(normal+(viewMatrix*vec4(t,0.)).xyz*.35);}' : '';
    }
    if (WORN.includes(k)) col += 'float er=smoothstep(.565,.61,fb(tq*.21+vec2(3.1,7.7))*.72+fb(tq*1.1)*.28);vec3 br=vec3(.60,.43,.27)*(.72+.45*fb(tq*vec2(2.,6.)));diffuseColor.rgb=mix(diffuseColor.rgb,br,er*(1.-sSnow));';
    if (k === 'brick' || k === 'loy' || k === 'tile' || WORN.includes(k)) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*uNight*(.8*exp(-max(vWP.y,0.)*.045)+.06)*(1.-.75*step(.6,abs(normalize(vWN).y)));'); /* tungi yoritish */
    if (k === 'stuc' || k === 'romb') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.80,.56)*uNight*(.34*exp(-max(vWP.y,0.)*.09)+.07)*(1.-.8*step(.6,abs(normalize(vWN).y)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', P).replace('#include <color_fragment>', '#include <color_fragment>\n{' + col + '}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,sSnow);${k === 'road' || k === 'mark' ? 'roughnessFactor=mix(mix(.78,.2,sRef),.88,sSnow);' : k === 'pave' ? 'roughnessFactor=mix(.5,.9,sSnow);' : k === 'granit' ? 'roughnessFactor=mix(vWN.y>.6?.27:.42,.9,sSnow);' : ''}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-sSnow;')
      .replace('#include <opaque_fragment>', `${k === 'road' || k === 'mark' || k === 'pave' ? 'if(uRk>0.&&sRef>.01){vec2 ru=vRP.xy/vRP.w+sN.xy*.035;float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);vec3 rc=texture2D(tR,ru).rgb*.4+texture2D(tR,ru+vec2(0.,.012)).rgb*.3+texture2D(tR,ru-vec2(0.,.016)).rgb*.3;outgoingLight=mix(outgoingLight,rc,uRk*sRef*(.06+.72*fr));}else if(sRef>.01){vec3 V=normalize(vViewPosition);float fr=pow(1.-clamp(dot(V,normal),0.,1.),4.);outgoingLight=mix(outgoingLight,mix(uHrz,uTp,.35)*.8,sRef*sRef*(.03+.55*fr));}' : ''}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'w_' + (XIL[k] || k); return m;
}

/* ---------- Yo'ldagi aks (tekis ko'zgu, past o'lchamda) ---------- */
const XIL = { gold: 'lit', glass: 'lit', dar: 'lattice', ganch: 'lattice', girih: 'naqsh', banna: 'naqsh', kufi: 'naqsh' }; /* dastur matni bir xil bo'lgan sirtlar bitta dasturni ishlatadi */
const refl = { n: 0, on: !MOBILE && !ORTA, u: { tR: { value: null }, uRM: { value: new THREE.Matrix4() }, uRk: { value: 0 } }, cam: new THREE.PerspectiveCamera() };
refl.render = (r, scn, c, hide) => {
  if (!refl.on) { refl.u.uRk.value = 0; return; } if (refl.rt && ++refl.n % (ENGIL ? 4 : 2)) { refl.u.uRk.value = 1; return; } /* aks har kadrda emas: oldingi rasm o'z matritsasi bilan qoladi, shuning uchun siljimaydi */
  refl.rt ||= new THREE.WebGLRenderTarget(ENGIL ? 384 : 640, ENGIL ? 192 : 320, { type: THREE.HalfFloatType });
  const v = refl.cam, y = .06, p = c.position, d = _v.set(0, 0, -1).applyQuaternion(c.quaternion); v.position.set(p.x, 2 * y - p.y, p.z); v.up.set(0, -1, 0).applyQuaternion(c.quaternion); v.up.y *= -1; v.up.set(0, 1, 0).applyQuaternion(c.quaternion); v.up.y *= -1; v.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); v.projectionMatrix.copy(c.projectionMatrix); v.updateMatrixWorld(); v.projectionMatrixInverse.copy(c.projectionMatrixInverse);
  refl.u.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; refl.u.uRk.value = 0; refl.u.tR.value = null; const fa = []; for (const q of CG.values()) if (q.g.visible && hyp(q.x - p.x, q.z - p.z) > (ENGIL ? 170 : 330)) { q.g.visible = false; fa.push(q.g); } r.setRenderTarget(refl.rt); r.clear(); r.render(scn, v); for (const q of fa) q.visible = true; r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => o.visible = vis[i]); refl.u.tR.value = refl.rt.texture; refl.u.uRk.value = 1;
};

/* ---------- Yog'ayotgan qor ---------- */
const flakes = (() => { const n = MOBILE ? 6000 : ORTA ? 11000 : ENGIL ? 14000 : 26000, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 60; p[i * 3 + 1] = Math.random() * 26; p[i * 3 + 2] = Math.random() * 60; k[i] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const u = { uT: lit.uT, uC: { value: new THREE.Color() }, uS: { value: 600 }, uV: { value: new THREE.Vector3() }, uW: { value: new THREE.Vector4() }, uCv: { value: new THREE.Vector3() }, uL: lit.uL, uLc: lit.uLc }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    /* uW: shamolning yig'ilgan siljishi (xy) va hozirgi tezligi (zw); uCv: kamera tezligi. Tez harakatda uchqun chiziqqa cho'ziladi */
    vertexShader: `attribute float k;uniform float uT,uS;uniform vec3 uV,uCv;uniform vec4 uW,uL[${NL}];uniform vec3 uLc;varying float a,vb;varying vec3 vL,vd;void main(){float yr=k*k*k,fall=.95+k*.9+yr*.5;vec3 p=position;p.y-=uT*fall;p.xz+=uW.xy*(1.15-.45*k);float f1=uT*(1.1+k)+k*40.,f2=uT*(.8+k*.7)+k*70.;p.x+=sin(f1)*.3+sin(f1*2.3)*.09;p.z+=cos(f2)*.3;vec3 c=cameraPosition,b=vec3(60.,26.,60.);p=mod(p-c+b*.5,b)-b*.5+c;
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;vec3 vel=vec3(uW.z*(1.15-.45*k)+cos(f1)*.35,-fall,uW.w*(1.15-.45*k))-uCv;vec4 q=projectionMatrix*(viewMatrix*vec4(p-vel*.022,1.));vec2 s=gl_Position.xy/gl_Position.w-q.xy/max(q.w,.05);s*=uS*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.)*.45;
      float r=uS*(.016+.030*k+.05*yr)/d,blr=smoothstep(1.7,.5,d)*uS*.012,R=clamp(r+blr,1.6,46.),l=min(length(s),R*4.+10.);if(q.w<.05)l=0.;gl_PointSize=R+l;vd=vec3(l>.5?normalize(s)*vec2(1.,-1.):vec2(1.,0.),l/(R+l));vb=clamp(blr/R,0.,1.);
      a=smoothstep(.3+uV.x,1.4+uV.x,d)*smoothstep(30.,15.,length(p-c))*(.5+.5*k)*step(.12,p.y)*min(1.,r/1.6)*(1.-.75*vb)*mix(1.,.5,l/(R+l));vL=vec3(0.);for(int i=0;i<${NL};i++){vec3 l2=uL[i].xyz-p;vL+=uLc*uL[i].w/(dot(l2,l2)+6.)*.16;}}`,
    fragmentShader: `uniform vec3 uC;varying float a,vb;varying vec3 vL,vd;void main(){vec2 p=gl_PointCoord-.5;float t=dot(p,vd.xy),h=vd.z*.5;p-=vd.xy*clamp(t,-h,h);float r=length(p)/max(1.-vd.z,.02);gl_FragColor=vec4(uC+vL,a*smoothstep(.5,mix(.12,-.1,vb),r));}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.u = u; return o; })();

/* ---------- Zarrachalar: tutun, bug', g'ildirak ostidan sachragan qor ---------- */
const shamol = (() => { let t = 0; const o = new THREE.Vector3(); let bor = false; return dt => { if (dt <= 0) return; t += dt; const g = .55 + .45 * Math.sin(t * .23) + Math.max(0, Math.sin(t * .61 + 2 * Math.sin(t * .17))) ** 3 * 2.1, a = .35 + .5 * Math.sin(t * .071), w = flakes.u.uW.value, C = cam.position, v = flakes.u.uCv.value; w.z = Math.cos(a) * (.7 + g); w.w = Math.sin(a) * (.7 + g); w.x = (w.x + w.z * dt) % 6000; w.y = (w.y + w.w * dt) % 6000;
  if (bor && dt < .2) { _v.copy(C).sub(o).divideScalar(dt); if (_v.lengthSq() > 6400) _v.set(0, 0, 0); v.lerp(_v, .35); } o.copy(C); bor = true; }; })(); /* shabada va qor uyurmasi */
const puffs = (() => { const n = MOBILE ? 110 : 340, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), A = new Float32Array(n * 3), L = []; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { uS: flakes.u.uS, uC: flakes.u.uC }, transparent: true, depthWrite: false, vertexShader: `attribute vec3 a;uniform float uS;varying vec2 v;void main(){vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(uS*a.x/-q.z,0.,260.);v=vec2(a.y*smoothstep(.25,1.6,-q.z),a.z);}`, fragmentShader: `uniform vec3 uC;varying vec2 v;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float s=smoothstep(.5,.0,r);s*=s*(.8+.2*sin(p.x*17.+v.x*30.)*cos(p.y*15.));gl_FragColor=vec4(mix(uC*.55,uC*1.02,v.y),v.x*s);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; let k = 0; for (let i = 0; i < n; i++) L.push({ t: 1, l: 1 });
  o.add1 = (x, y, z, vx, vy, vz, l, s0, s1, al, wh) => { const q = L[k++ % n]; Object.assign(q, { x, y, z, vx, vy, vz, l, t: 0, s0, s1, al, wh }); };
  o.tick = dt => { for (let i = 0; i < n; i++) { const q = L[i]; if (q.t >= q.l) { A[i * 3 + 1] = 0; A[i * 3] = 0; continue; } q.t += dt; const u = Math.min(1, q.t / q.l), dr = Math.exp(-1.6 * dt); q.vx = q.vx * dr + .5 * dt; q.vz *= dr; q.vy *= dr; q.x += q.vx * dt; q.y = Math.max(.08, q.y + q.vy * dt); q.z += q.vz * dt; P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; A[i * 3] = q.s0 + (q.s1 - q.s0) * Math.sqrt(u); A[i * 3 + 1] = q.al * Math.min(1, u * 8) * (1 - u) ** 1.4; A[i * 3 + 2] = q.wh; } g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; }; return o; })();

/* ---------- Kino effektlari: AO, bloom, rang, vinyetka, don ---------- */
const post = { q: null };
{
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sc = new THREE.Scene(), cm = new THREE.Camera(), q = new THREE.Mesh(tri); q.frustumCulled = false; sc.add(q);
  const V = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, uniforms: un, depthTest: false, depthWrite: false }), U = v => ({ value: v });
  const aoM = mk(`uniform sampler2D tD;uniform vec2 px;uniform vec4 pr;uniform float nr,fr;float z(vec2 p){float d=texture2D(tD,p).x;return nr*fr/(fr-d*(fr-nr));}vec3 P(vec2 p,float d){return vec3((p*2.-1.)*pr.xy*d,-d);}
   void main(){float d=z(u);if(d>140.){gl_FragColor=vec4(1.);return;}vec3 p=P(u,d);vec3 dx=P(u+vec2(px.x,0.),z(u+vec2(px.x,0.)))-p,dx2=p-P(u-vec2(px.x,0.),z(u-vec2(px.x,0.)));vec3 dy=P(u+vec2(0.,px.y),z(u+vec2(0.,px.y)))-p,dy2=p-P(u-vec2(0.,px.y),z(u-vec2(0.,px.y)));if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;vec3 n=normalize(cross(dx,dy));
   float r=.55,o=0.,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;float s=min(r/(d*pr.x*2.),.09);for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;a+=2.4;vec2 q=u+vec2(cos(a),sin(a)*pr.x/pr.y)*s*f;vec3 v=P(q,z(q))-p;float l=length(v);o+=max(0.,dot(v,n)/(l+.001)-.12)*smoothstep(r*1.6,r*.3,l);}
   gl_FragColor=vec4(clamp(1.-o*.21,0.,1.));}`, { tD: U(), px: U(new THREE.Vector2()), pr: U(new THREE.Vector4()), nr: U(.1), fr: U(1) });
  const dnM = mk('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=(texture2D(t,u+px*vec2(1,1)).rgb+texture2D(t,u+px*vec2(-1,1)).rgb+texture2D(t,u+px*vec2(1,-1)).rgb+texture2D(t,u-px).rgb)*.25;c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=th>0.?smoothstep(th,th*2.2,l):1.;gl_FragColor=vec4(c,1.);}', { t: U(), px: U(new THREE.Vector2()), th: U(0) });
  const upM = mk('uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 d=vec2(cos(a),sin(a));c+=texture2D(t,u+px*d*1.6).rgb*2.+texture2D(t,u+px*vec2(d.x-d.y,d.x+d.y)*1.2).rgb;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*.85,1.);}', { t: U(), b: U(), px: U(new THREE.Vector2()) });
  const fin = mk(`uniform sampler2D t,b,ao,tD;uniform vec2 px,sx;uniform float ex,ti,sp,nk,aoK,fl;vec3 K(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
   /* chetlarni silliqlash (FXAA) va tiniqlashtirish bitta o'tishda; siqilgan oraliqda, shuning uchun yorug' chetlarda halqa bo'lmaydi */
   vec3 tin(vec2 p){vec3 m=K(texture2D(t,p).rgb),n=K(texture2D(t,p-vec2(0.,sx.y)).rgb),s=K(texture2D(t,p+vec2(0.,sx.y)).rgb),w=K(texture2D(t,p-vec2(sx.x,0.)).rgb),e=K(texture2D(t,p+vec2(sx.x,0.)).rgb);const vec3 L=vec3(.3,.59,.11);float lm=dot(m,L),ln=dot(n,L),ls=dot(s,L),lw=dot(w,L),le=dot(e,L),mn=min(lm,min(min(ln,ls),min(lw,le))),mx=max(lm,max(max(ln,ls),max(lw,le))),q=mx-mn;
    vec3 r=m;\n#ifdef FX\nif(q>max(.02,mx*.16)){vec2 g=vec2(ln-ls,le-lw);float gl=length(g);if(gl>1e-4){g=g/gl*sx;vec3 a=K(texture2D(t,p+g*.45).rgb),b=K(texture2D(t,p-g*.45).rgb);r=mix(m,(a+b)*.5,.75);}}else\n#endif\n{float k=.62*(1.-smoothstep(.0,.5,q));r=clamp(m+(4.*m-n-s-w-e)*.25*k*1.6,min(m,min(min(n,s),min(w,e))),max(m,max(max(n,s),max(w,e))));}
    return r/max(1.-max(r.r,max(r.g,r.b)),.004);}
   vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
   void main(){vec2 c=u-.5;float r=dot(c,c);vec3 o=tin(u);float y=sp*smoothstep(.12,.45,r);if(y>.02){vec3 q=vec3(0.);for(int i=0;i<5;i++)q+=texture2D(t,.5+c*(1.-y*.022*float(i))).rgb;o=mix(o,q*.2,min(1.,y*1.6));}
   if(aoK>0.){float a=0.;for(int i=0;i<4;i++){a+=texture2D(ao,u+px*(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)*1.3).r;}o*=mix(1.,a*.25,aoK);}
   o+=texture2D(b,u).rgb*mix(.05,.13,nk);o*=ex;o=aces(o);float l=dot(o,vec3(.2126,.7152,.0722));o=mix(vec3(l),o,mix(1.12,1.08,nk));o=mix(o,o*vec3(.93,.99,1.09),(1.-l)*.5);o=mix(o,o*vec3(1.06,1.01,.93),l*.6);o=pow(o,vec3(.4545));o=mix(o,o*o*(3.-2.*o),.28);o*=1.-r*mix(.28,.7,nk);o+=(fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5)-.5)*.01;o=mix(o,vec3(1.),fl);gl_FragColor=vec4(o,1.);}`, { t: U(), b: U(), ao: U(), tD: U(), px: U(new THREE.Vector2()), sx: U(new THREE.Vector2()), ex: U(1), ti: U(0), sp: U(0), nk: U(0), aoK: U(1), fl: U(0) });
  post.fin = fin; if (MOBILE || ORTA || ENGIL) fin.defines = { FX: 1 }; const H = { type: THREE.HalfFloatType, depthBuffer: false };
  post.size = (w, h) => { post.dispose?.(); post.ao = null; const rt = post.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: MOBILE || ORTA || ENGIL ? 0 : post.oddiy ? 2 : 4 }); if (!MOBILE && !ORTA && !post.oddiy) { rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); post.ao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); } post.m = (MOBILE || ORTA ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]).map(i => new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), H)); post.up = post.m.slice(0, -1).map(r => r.clone()); post.dispose = () => { for (const r of [rt, post.ao, ...post.m, ...post.up]) r?.dispose(); rt.depthTexture?.dispose(); }; };
  const pass = (r, m, t) => { q.material = m; r.setRenderTarget(t); r.render(sc, cm); };
  /* effekt dasturlarini oldindan yig'ish */
  post.warm = r => { const h = [post.m[0], post.m[1]]; for (const [m, t] of [[dnM, h[0]], [upM, h[1]], [fin, null], ...(post.ao ? [[aoM, post.ao]] : [])]) { q.material = m; r.setRenderTarget(t); r.compile(sc, cm); } r.setRenderTarget(null); };
  post.render = (r, scn, c, k) => { const rt = post.rt, w = rt.width, h = rt.height; r.setRenderTarget(rt); r.render(scn, c); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (post.ao) { const u = aoM.uniforms, t = Math.tan(c.fov * Math.PI / 360); u.tD.value = rt.depthTexture; u.px.value.set(2 / w, 2 / h); u.pr.value.set(t * c.aspect, t, 0, 0); u.nr.value = c.near; u.fr.value = c.far; pass(r, aoM, post.ao); }
    let s = rt.texture; post.m.forEach((m, i) => { dnM.uniforms.t.value = s; dnM.uniforms.px.value.set(.5 / m.width, .5 / m.height); dnM.uniforms.th.value = i ? 0 : k.th ?? 1; pass(r, dnM, m); s = m.texture; });
    for (let i = post.up.length - 1; i >= 0; i--) { upM.uniforms.t.value = s; upM.uniforms.b.value = post.m[i].texture; upM.uniforms.px.value.set(1 / post.m[i + 1].width, 1 / post.m[i + 1].height); pass(r, upM, post.up[i]); s = post.up[i].texture; }
    const u = fin.uniforms; u.t.value = rt.texture; u.b.value = s; u.ao.value = post.ao?.texture; u.aoK.value = post.ao ? .9 : 0; u.px.value.set(2 / w, 2 / h); u.sx.value.set(1 / w, 1 / h); u.ti.value = Math.random() * 90; u.ex.value = k.ex; u.sp.value = k.sp; u.nk.value = k.nk; u.fl.value = k.fl || 0; pass(r, fin, null); r.shadowMap.autoUpdate = au; };
}
