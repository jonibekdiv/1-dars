/* Onlayn o'yinchilar ovozi. Ikki yo'l: 1) to'g'ridan-to'g'ri (WebRTC); 2) operator tarmog'i bunga yo'l qo'ymasa, server orqali siqilgan ovoz.
   Ikkalasi ham WebAudio orqali chalinadi: iPhone <audio> ovozini bosishsiz yoqmaydi va balandligini o'zgartirmaydi. */
const OVK = { hz: 12e3, n: 2400, uz: 320, K: new Map(), tel: 0, ush: 0, old: null };
/* yaqinda baland, uzoqda ham past bo'lmagan ovozda (ratsiyadek) eshitiladi */
const ovBal = d => d < 18 ? 1 : d < 120 ? lerp(1, .4, (d - 18) / 102) : .4;
function ovChiq(r) { if (!SND.on) return null; if (!r.og) { r.og = SND.a.createGain(); r.og.gain.value = 0; r.og.connect(SND.a.destination); } return r.og; }
function ovUla(r) { if (!r.st || r.src || !ovChiq(r)) return; r.src = SND.a.createMediaStreamSource(r.st); r.src.connect(r.og); }
function ovUz(r) { r.src?.disconnect(); r.src = r.st = null; if (r.au) { r.au.srcObject = null; r.au = null; } }
function ovYop(r) { ovUz(r); ovTark(r.id); r.og?.disconnect(); r.og = null; }
/* telefon ovoz tizimini to'xtatib qo'ysa (qo'ng'iroq, mikrofon ruxsati), keyingi bosishda davom etadi */
for (const v of ['pointerup', 'touchend', 'keydown']) addEventListener(v, () => { if (SND.on && state === 'play' && SND.a.state !== 'running') SND.a.resume().catch(() => { }); }, { capture: true, passive: true });
/* iPhone jimlik tugmasi o'yinchilar ovozini o'chirmasin */
function ovSeans() { try { if (navigator.audioSession) navigator.audioSession.type = !ON.on ? 'auto' : ON.ovoz ? 'play-and-record' : 'playback'; } catch { } }

/* ---------- Siqish: IMA ADPCM, 12 kHz, 4 bit ---------- */
const OVS = Int16Array.from({ length: 89 }, (_, i) => Math.min(32767, Math.floor(7 * 1.1 ** i))), OVI = [-1, -1, -1, -1, 2, 4, 6, 8];
function ovQadam(s, c) { const q = OVS[s.i]; let d = q >> 3; if (c & 4) d += q; if (c & 2) d += q >> 1; if (c & 1) d += q >> 2; s.p = clamp(s.p + (c & 8 ? -d : d), -32768, 32767); s.i = clamp(s.i + OVI[c & 7], 0, 88); return s.p; }
function ovSiq(x, s) { const B = new Uint8Array(3 + (x.length >> 1)); B[0] = s.p & 255; B[1] = s.p >> 8 & 255; B[2] = s.i; for (let k = 0; k < x.length; k++) { let d = x[k] - s.p, c = 0, q = OVS[s.i]; if (d < 0) { c = 8; d = -d; } if (d >= q) { c |= 4; d -= q; } q >>= 1; if (d >= q) { c |= 2; d -= q; } q >>= 1; if (d >= q) c |= 1; ovQadam(s, c); B[3 + (k >> 1)] |= c << (k & 1) * 4; } return btoa(String.fromCharCode(...B)); }
function ovYoy(t) { const b = atob(t), n = (b.length - 3) * 2, s = { p: (b.charCodeAt(0) | b.charCodeAt(1) << 8) << 16 >> 16, i: Math.min(88, b.charCodeAt(2)) }, y = new Float32Array(n * 2); let o = s.p; for (let k = 0; k < n; k++) { const v = ovQadam(s, b.charCodeAt(3 + (k >> 1)) >> (k & 1) * 4 & 15); y[k * 2] = (o + v) / 65536; y[k * 2 + 1] = v / 32768; o = v; } return y; }

/* ---------- Server orqali: har so'zlovchining o'z kanali, faqat eshitadiganlar kiradi ---------- */
const ovTop = id => 'realtime:ovoz-' + ON.xona + '-' + id;
function ovYubor(t, event, payload) { const k = OVK.K.get(t); if (!k || ON.ws?.readyState !== 1) return; ON.ws.send(JSON.stringify({ topic: t, event, payload, ref: event === 'phx_join' ? k.jr : String(++ON.ref), join_ref: k.jr })); }
function ovKir(id) { const t = ovTop(id); if (OVK.K.has(t) || ON.hol !== 'ulandi') return; OVK.K.set(t, { jr: String(++ON.ref), id, ok: false, t: onMs() }); ovYubor(t, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [], private: false } }); }
function ovTark(id) { for (const [t, k] of OVK.K) if (k.id === id) { ovYubor(t, 'phx_leave', {}); OVK.K.delete(t); } }
function ovXabar(m) { const k = OVK.K.get(m.topic); if (!k) return; if (m.event === 'phx_reply' && m.ref === k.jr) { if (m.payload?.status === 'ok') k.ok = true; else k.xato = onMs(); } else if (m.event === 'phx_error' || m.event === 'phx_close') { if (m.join_ref == null || m.join_ref === k.jr) OVK.K.delete(m.topic); } else if (m.event === 'broadcast' && k.id !== ONID && m.payload?.event === 'ov') { const r = ON.R.get(k.id), a = m.payload.payload?.a; if (r && !r.dcOk && typeof a === 'string' && a.length > 40 && a.length < 6e3) try { ovChal(r, ovYoy(a)); } catch { } } }
function ovChal(r, y) { if (ON.jim.has(r.id) || !ovChiq(r) || SND.a.state !== 'running') return; const A = SND.a, b = A.createBuffer(1, y.length, OVK.hz * 2), s = A.createBufferSource(), t = A.currentTime; b.getChannelData(0).set(y); s.buffer = b; s.connect(r.og); if (!(r.vt > t + .01)) r.vt = t + .22; else if (r.vt > t + 1.2) return; s.start(r.vt); r.vt += b.duration; }
/* yarim sekundda bir: kim kimni qaysi yo'l bilan eshitadi */
function ovTick() { const t = onMs(); let zax = 0; for (const [q, k] of OVK.K) if (!k.ok && t - k.t > 15e3) { ovYubor(q, 'phx_leave', {}); OVK.K.delete(q); }
  for (const r of ON.R.values()) { const d = onUzoq(r), l = r.b.at(-1), yaq = !r.dcOk && d < OVK.uz && r.sT && t - r.sT < 5e3; if (r.dcOk) r.vt = 0; if (yaq) zax++; if (yaq && l[1] & 4 && !ON.jim.has(r.id)) ovKir(r.id); else if (!yaq || !(l[1] & 4) || ON.jim.has(r.id)) ovTark(r.id); ovUla(r); if (r.og) r.og.gain.setTargetAtTime(ON.jim.has(r.id) || state !== 'play' ? 0 : ovBal(d) * Math.min(1.5, OPT.ovoz * 1.6), SND.a.currentTime, .15); }
  OVK.zax = zax; if (ON.ovoz && zax) ovKir(ONID); else ovTark(ONID); }
/* sizni hozir necha kishi eshita oladi */
const ovNecha = () => { let n = 0; for (const r of ON.R.values()) if (r.dcOk || onUzoq(r) < OVK.uz && r.b.length) n++; return n; };

/* ---------- Mikrofondan olish (faqat zaxira yo'l uchun) ---------- */
const OVW = `registerProcessor('ov',class extends AudioWorkletProcessor{constructor(){super();this.b=new Int16Array(${OVK.n});this.n=0;this.f=0;this.s=0;this.c=0}process(I){const x=I[0][0];if(x)for(const v of x){this.s+=v;this.c++;this.f+=${OVK.hz}/sampleRate;if(this.f>=1){this.f-=1;this.b[this.n++]=Math.max(-1,Math.min(1,this.s/this.c))*32767;this.s=this.c=0;if(this.n===${OVK.n}){this.port.postMessage(this.b);this.n=0}}}return true}})`;
async function ovMik(C, src) { if (!C.audioWorklet) return; if (!C.ovw) { const u = URL.createObjectURL(new Blob([OVW], { type: 'text/javascript' })); try { await C.audioWorklet.addModule(u); C.ovw = 1; } finally { URL.revokeObjectURL(u); } } const w = new AudioWorkletNode(C, 'ov', { numberOfOutputs: 0 }); w.port.onmessage = e => ovBlok(e.data); src.connect(w); }
function ovBlok(x) { const k = OVK.K.get(ovTop(ONID)); if (!ON.ovoz || !k?.ok) { OVK.old = null; return; } let e = 0; for (const v of x) e += v * v; e = Math.sqrt(e / x.length) / 32768; if (e > .008) { if (OVK.tel <= 0 && OVK.old) ovKet(OVK.old); OVK.tel = 4; } if (OVK.tel-- > 0) { ovKet(x); OVK.old = null; } else OVK.old = x; }
const ovSt = { p: 0, i: 0 };
function ovKet(x) { const y = x; ovYubor(ovTop(ONID), 'broadcast', { type: 'broadcast', event: 'ov', payload: { a: ovSiq(y, ovSt) } }); }
