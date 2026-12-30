/* CarConcept (CC BY 4.0) -> o'yin uchun yengil nusxa */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dedup,flatten,join,weld,simplifyPrimitive,prune,textureCompress} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const [,,kir,chiq]=process.argv,io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(kir),r=d.getRoot();
for(const e of r.listExtensionsUsed())if(/variants|iridescence|clearcoat|emissive_strength/.test(e.extensionName))e.dispose();
for(const n of r.listNodes()){if(/^License/i.test(n.getName()))n.setMesh(null);const m=n.getMesh();if(m)for(const p of m.listPrimitives())if(p.getMaterial()?.getName()==='License')p.dispose()}
for(const m of r.listMaterials()){const k=m.getName();m.setOcclusionTexture(null);
 if(/^Tireside/.test(k))m.setBaseColorTexture(null).setNormalTexture(null).setBaseColorFactor([.012,.012,.012,1]).setRoughnessFactor(.7);
 if(!k||/^(Interior|Floormat|Hardware|Mechanical|Panel)/.test(k)){m.setNormalTexture(null).setMetallicRoughnessTexture(null)}
 if(/^Paint/.test(k)){m.setNormalTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(.42).setRoughnessFactor(.25)}
 if(k==='Rim1')m.setBaseColorFactor([.02,.02,.022,1]);
 if(k==='Rim2')m.setMetallicFactor(.6).setRoughnessFactor(.35).setBaseColorFactor([.5,.51,.53,1]);
 if(k==='Brake')m.setMetallicFactor(.3).setRoughnessFactor(.4);if(k==='Disc')m.setMetallicFactor(.5).setBaseColorFactor([.4,.4,.4,1]);
 if(k==='Paint 1 Carmine')m.setName('Kuzov');}
const ota=new Map();for(const n of r.listNodes())for(const c of n.listChildren())ota.set(c,n);for(const n of r.listNodes())if(n.getMesh()&&!nomG(n)){let q=n;while(q&&!nomG(q))q=ota.get(q);if(q)n.setName(q.getName()+'Shina')}
/* g'ildirak bo'laklari birga, qolgani birga qo'shiladi */
await d.transform(prune(),dedup(),flatten(),weld(),soddala,join({keepNamed:false,filter:n=>!nomG(n)}),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:82}));
/* kuzov va shina deyarli tegilmaydi (cheti buzilmasin), salon va disk ko'proq soddalashadi */
async function soddala(d){await MeshoptSimplifier.ready;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const k=p.getMaterial()?.getName()||'',o=/^(Kuzov|Paint)/.test(k)?[.45,.0006,true]:/^(Glass|Tire|Head|Brakelight|Signal|Mirror)/.test(k)?null:/^Rim/.test(k)?[.2,.01,false]:[.1,.02,false];if(o)simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:o[0],error:o[1],lockBorder:o[2]})}}
function nomG(n){return /wheel(front|rear)/i.test(n.getName())}
let t=0,c=0;const N=[];for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;N.push(n.getName());for(const p of m.listPrimitives()){c++;t+=p.getIndices().getCount()/3}}
console.log(t,c,N.join());console.log(r.listTextures().map(t=>t.getSize()+':'+t.getImage().length).join(' '));await io.write(chiq,d);
