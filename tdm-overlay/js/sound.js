/* Sound effects, made by the browser itself (no files). OBS plays them through the browser source. */
const Sound = (() => {
  let ac = null, out = null;
  const f = n => 440 * Math.pow(2, (n - 69) / 12);
  function tone(at, note, len, vol, type, to) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f(note), t); if (to) o.frequency.exponentialRampToValueAtTime(f(to), t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
  }
  function noise(at, len, vol, freq, to) {
    const n = Math.ceil(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
    s.buffer = b; q.type = 'bandpass'; q.Q.value = .8; q.frequency.setValueAtTime(freq, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(g).connect(out); s.start(t);
  }
  const boom = (at, v) => { tone(at, 45, .7, v, 'sine', 24); noise(at, .25, v * .5, 900, 120); };
  const chord = (at, notes, len, v) => notes.forEach(n => { tone(at, n, len, v, 'sawtooth'); tone(at, n + .08, len, v, 'sawtooth'); });
  const FX = {
    kill() { tone(0, 88, .09, .25, 'square'); noise(0, .08, .4, 3000, 900); },
    first() { boom(0, .9); noise(0, .7, .35, 300, 4000); chord(.12, [50, 57, 62], .8, .1); },
    /* the longer the streak, the higher it goes */
    streak(n) { const k = Math.min(n, 10); boom(0, .8); for (let i = 0; i < Math.min(k, 5); i++) tone(i * .09, 62 + [0, 3, 7, 10, 12][i] + Math.floor(k / 3), .3, .25, 'square'); chord(.1 + Math.min(k, 5) * .09, [50, 57, 62, 65].map(x => x + Math.floor(k / 3)), .9, .08); },
    map() { boom(0, .7); chord(.05, [55, 62, 67], 1.1, .09); },
    vs() { noise(0, 1, .4, 200, 5000); boom(.9, 1); chord(.95, [38, 50, 57], 1.4, .1); },
    minute() { [0, .22, .44].forEach(t => tone(t, 81, .14, .25, 'square')); },
    win() { boom(0, .9); [[0, [60, 64, 67]], [.2, [60, 64, 67]], [.4, [65, 69, 72]], [.75, [67, 71, 74, 79]]].forEach(([t, c], i) => chord(t, c, i === 3 ? 1.8 : .3, .08)); }
  };
  return {
    play(name, vol, n) {
      if (!vol) return;
      try {
        if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.connect(c).connect(ac.destination); }
        ac.resume(); out.gain.value = vol / 100; FX[name](n);
      } catch (e) { /* no sound here */ }
    },
    names: Object.keys(FX)
  };
})();
