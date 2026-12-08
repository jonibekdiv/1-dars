/* Streamer kill effects, shared by the tournament overlay and the standalone streamer overlay:
   the popup (logos + count + title) and the sounds that grow with the combo. */
const SkFx = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TAG = { gren: 'GRENADE', fire: 'MOLOTOV', knife: 'KNIFE', car: 'VEHICLE', snip: 'SNIPER' };
  const TITLE = ['', 'KILL', 'DOUBLE KILL', 'TRIPLE KILL', 'QUADRA KILL'];

  /* ---------- popup ---------- */
  /* s: {name, logo, logo2}   b: {n, k, w, c, test}   sound(kind) is called for kills (null = silent) */
  function show(el, s, b, sound) {
    if (!s) return;
    const n = Math.max(1, b.n || 1), multi = n >= 5 ? 'RAMPAGE' : TITLE[n];
    const head = b.c ? 'CLUTCH' : multi, sub = [b.c ? multi : '', TAG[b.w] || '', s.name].filter(Boolean).map(esc).join(' · ');
    const okUrl = u => /^data:image\//.test(u) || /^https:\/\//.test(u);                    // the profile may come from the network: images only
    const logos = [s.logo2, s.logo].filter(u => u && okUrl(u)).map(u => `<img src="${esc(u)}" alt="">`).join('') || `<div class="nolg">${esc((s.name || '?').slice(0, 2))}</div>`;
    const html = `<div class="sk-in"><div class="sk-lg">${logos}</div><div class="sk-n">×<b>${n}</b></div><div class="sk-t"><b>${esc(head)}</b><span>${sub}</span></div></div>`;
    const changed = el.__h !== html;
    if (changed) { el.__h = html; el.innerHTML = html; }
    el.classList.remove('hide');
    if (changed || b.k > 0) { const inn = el.firstChild; inn.classList.remove('bump'); void inn.offsetWidth; inn.classList.add('bump'); }
    if ((b.k > 0 || b.test) && sound) { sound('sk' + Math.min(5, n)); if (b.w === 'gren') setTimeout(() => sound('skboom'), 120); }
    clearTimeout(el.__skT); el.__skT = setTimeout(() => el.classList.add('hide'), 5500);        // stays while the combo goes on
  }
  function hide(el) { clearTimeout(el.__skT); el.classList.add('hide'); }

  /* accent colour of the popup (the standalone pages let the streamer pick one) */
  function theme(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return;
    const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, st = document.documentElement.style;
    const mix = k => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
    st.setProperty('--acc', mix(1)); st.setProperty('--acc-l', `rgb(${Math.round(r + (255 - r) * .28)},${Math.round(g + (255 - g) * .28)},${Math.round(b + (255 - b) * .28)})`);
    st.setProperty('--acc-d', mix(.62)); st.setProperty('--acc-dd', mix(.3)); st.setProperty('--acc-k', mix(.16));
  }

  /* ---------- sounds (synthesised, nothing to download) ---------- */
  let ac = null;
  function sound(kind) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + .02, out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
      const tone = (f0, f1, at, dur, type, vol) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
        g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + .02); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
        o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + dur + .05);
      };
      const noise = (at, dur, f0, f1, vol) => {
        const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
        g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
        src.connect(f); f.connect(g); g.connect(out); src.start(t + at);
      };
      if (/^sk[1-5]$/.test(kind)) {                                     // a sharp hit that gets bigger with the combo
        const n = +kind[2];
        for (let i = 0; i < Math.min(n, 4); i++) { tone(1100 + i * 260, 1700 + i * 320, i * .09, .14, 'square', .16); noise(i * .09, .1, 3000, 9000, .12); }
        if (n >= 3) tone(150, 45, 0, .5, 'sine', .55);
        if (n >= 4) noise(0, .6, 600, 7000, .2);
        if (n >= 5) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .25 + i * .08, .5, 'triangle', .22));
      } else if (kind === 'skboom') { noise(0, .55, 1800, 90, .55); tone(95, 32, 0, .6, 'sine', .8); }
    } catch (e) { /* no audio available */ }
  }
  /* browsers keep audio locked until the page is clicked once (OBS does not) */
  const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* ignore */ } };
  document.addEventListener('click', unlock); document.addEventListener('keydown', unlock);
  const locked = () => !!ac && ac.state === 'suspended' || !ac;

  return { show, hide, theme, sound, locked, TAG, TITLE };
})();
