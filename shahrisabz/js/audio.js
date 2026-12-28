/* Ovozlar WebAudio bilan yaratiladi: dvigatel, signal, effektlar, doira va dutor ohangi */
const SND = { on: false, radio: true };
SND.start = () => {
  if (SND.on) { SND.a.resume(); return; } const A = SND.a = new (window.AudioContext || window.webkitAudioContext)(); SND.on = true;
  const M = SND.m = A.createGain(); M.gain.value = OPT.ovoz * .625; M.connect(A.destination);
  const g = SND.eg = A.createGain(), f = SND.ef = A.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 400; f.connect(g); g.connect(M);
  SND.eo = [['sawtooth', 1], ['square', .5], ['sawtooth', 1.51]].map(([t, k]) => { const o = A.createOscillator(); o.type = t; o.k = k; o.connect(f); o.start(); return o; });
  const nb = SND.nb = A.createBuffer(1, A.sampleRate, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const w = A.createBufferSource(); w.buffer = nb; w.loop = true; const wf = SND.wf = A.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 900; const wg = SND.wg = A.createGain(); wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(M); w.start();
  SND.rg = A.createGain(); SND.rg.gain.value = 0; SND.rg.connect(M); SND.next = A.currentTime + .1; SND.step = 0;
};
SND.engine = (v, thr, car, skid, rpm) => { if (!SND.on) return; const t = SND.a.currentTime, gear = rpm != null ? rpm : v < 9 ? v / 9 : v < 18 ? (v - 5) / 13 : v < 28 ? (v - 11) / 17 : (v - 16) / 28, fr = 38 + 75 * gear + thr * 10; for (const o of SND.eo) o.frequency.setTargetAtTime(fr * o.k, t, .08); SND.ef.frequency.setTargetAtTime(260 + 700 * gear * (.4 + thr), t, .1); SND.eg.gain.setTargetAtTime(car ? (.06 + thr * .05) * OPT.dvig * 1.25 : 0, t, .12); SND.wf.frequency.setTargetAtTime(skid ? 1700 : 500, t, .05); SND.wg.gain.setTargetAtTime(car ? Math.min(.09, v * .002) + (skid ? .12 : 0) : 0, t, .08); SND.rg.gain.setTargetAtTime(car && SND.radio ? .5 * OPT.musiqa : 0, t, .2); };
SND.tone = (f, d = .15, v = .2, type = 'sine', at = 0, out) => { if (!SND.on) return; const A = SND.a, t = at || A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(out || SND.m); o.start(t); o.stop(t + d + .02); return o; };
SND.noise = (d, v, fr, at = 0, out) => { if (!SND.on) return; const A = SND.a, t = at || A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = SND.nb; f.type = 'bandpass'; f.frequency.value = fr; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(out || SND.m); s.start(t, Math.random() * .5, d + .02); };
SND.horn = () => { SND.tone(410, .4, .14, 'square'); SND.tone(515, .4, .11, 'square'); };
SND.coin = () => [660, 880, 1320].forEach((f, i) => SND.on && SND.tone(f, .25, .13, 'triangle', SND.a.currentTime + i * .08));
SND.win = () => [523, 659, 784, 1046, 1318].forEach((f, i) => SND.on && SND.tone(f, .5, .15, 'triangle', SND.a.currentTime + i * .11));
SND.fail = () => [330, 262, 196].forEach((f, i) => SND.on && SND.tone(f, .5, .16, 'triangle', SND.a.currentTime + i * .18));
SND.hit = v => { SND.noise(.25, Math.min(.6, v * .04), 500); SND.tone(70, .2, Math.min(.5, v * .03)); };
/* radio: usul (doira) + pentaton emas, frigiycha bezakli kuy; har safar boshqacha */
const SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]; let mel = 4;
SND.tick = car => { if (!SND.on || !car || !SND.radio) { if (SND.on) SND.next = Math.max(SND.next, SND.a.currentTime + .05); return; } while (SND.next < SND.a.currentTime + .25) { const s = SND.step++ % 12, t = SND.next, R = SND.rg; if ([0, 3, 7].includes(s)) SND.tone(82, .28, .7, 'sine', t, R); if ([2, 5, 6, 9, 11].includes(s)) SND.noise(.07, .4, 2600, t, R); if (s === 10) SND.noise(.05, .25, 4200, t, R);
  if (s % 2 === 0 ? Math.random() < .85 : Math.random() < .35) { mel = clamp(mel + Math.floor(Math.random() * 5) - 2, 0, 9); if (s === 0) mel = [0, 4, 7][Math.floor(Math.random() * 3)]; const f = 220 * 2 ** (SCALE[mel] / 12); SND.tone(f, .5, .2, 'sawtooth', t, R); SND.tone(f * 2, .3, .08, 'triangle', t, R); } if (s === 0) SND.tone(110, 1.6, .16, 'sawtooth', t, R); SND.next += .15; } };
