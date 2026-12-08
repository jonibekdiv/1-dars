/* Streamer mode: the admin shares the streamer's game screen; the kill counter in the corner of that picture
   is read (digits only, the most reliable thing on screen). When the number goes up the overlay plays a sound and
   pops up the streamer's logos with the kill count (x2 DOUBLE KILL …). The admin can tag the combo
   (grenade, molotov, knife …, CLUTCH) with one tap, and can always add / remove a kill by hand. */
const Streamer = (() => {
  const { esc } = U;
  const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const TAGS = [['', '🔫 Oddiy'], ['gren', '💣 Granata'], ['fire', '🔥 Olov'], ['knife', '🔪 Pichoq'], ['car', '🚗 Mashina'], ['snip', '🎯 Snayper']];
  const LS = k => 'pgo:sk:' + k;
  const get = (k, d) => { try { const v = localStorage.getItem(LS(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(LS(k), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  // where the kill counter is on the shared picture (fractions of the frame); the admin marks it once
  let area = get('area', { x: .86, y: .02, w: .08, h: .06 });
  const st = { on: false, note: '', err: '', val: null, read: '', prev: '', fps: 0, win: get('win', 10), tag: '', clutch: false, log: [] };
  const combo = { n: 0, at: 0 };
  let stream = null, video = null, worker = null, timer = null, tEnd = 0, busy = false, cand = { v: null, n: 0 };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const cv2 = document.createElement('canvas'), cx2 = cv2.getContext('2d');

  const me = () => AdminAPI.streamer();
  const say = txt => { st.log.unshift({ t: Date.now(), txt }); st.log = st.log.slice(0, 6); };
  const comboLive = () => combo.n > 0 && Date.now() - combo.at < st.win * 1000;

  /* ---------- kills ---------- */
  /* k > 0: kills just happened; k = 0: only the label of the running combo changed */
  function emit(k, test) {
    const s = me(); if (!s) return;
    if (k > 0 && !test) {
      if (Date.now() - combo.at > st.win * 1000) combo.n = 0;
      combo.n += k; combo.at = Date.now();
      clearTimeout(tEnd);
      tEnd = setTimeout(() => { combo.n = 0; st.tag = ''; st.clutch = false; AdminAPI.render(); }, st.win * 1000 + 400);   // tags belong to one combo
    } else if (!test && !comboLive()) return;
    const n = test ? 3 : combo.n;
    AdminAPI.skEvent(s.id, test ? 0 : k, n, st.tag, st.clutch, !!test);
    if (k > 0 || test) say(`${test ? 'Sinov' : '+' + k + ' kill'} · combo x${n}${st.tag ? ' · ' + st.tag : ''}`);
    AdminAPI.render();
  }
  /* a number read from the screen, already confirmed over several frames */
  function feed(v) {
    if (st.val === null) { st.val = v; return; }                        // first value = where the match stands now
    if (v > st.val && v - st.val <= 10) { const k = v - st.val; st.val = v; emit(k); }
    else if (v !== st.val) { st.val = v; combo.n = 0; }                // new match (0) / a steady big jump: just follow it, no event
  }
  /* the same number in 2 frames in a row (3 for a big jump or a drop) is real; one odd frame is a misread */
  function confirm(v) {
    if (cand.v === v) cand.n++; else cand = { v, n: 1 };
    // 2 frames for +1 / +2; 3 for a bigger jump or a reset to 0. The counter never goes down except to 0 (a new match), so any other
    // drop is a misread (11 read as 1 …) and is ignored; a jump over 10 must stay for ~4 seconds before it is followed (no kills)
    const d = st.val === null ? 0 : v - st.val;
    const need = st.val === null ? 2 : (v === 0 && st.val > 0) ? 3 : d < 0 ? 1e9 : d > 10 ? 12 : d >= 3 ? 3 : 2;
    if (cand.n === need) feed(v);
  }

  /* ---------- picture -> digits ---------- */
  function otsu(h, total) {
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * h[i];
    let sb = 0, wb = 0, best = 0, th = 128;
    for (let t = 0; t < 256; t++) {
      wb += h[t]; if (!wb) continue; const wf = total - wb; if (!wf) break;
      sb += t * h[t]; const mb = sb / wb, mf = (sum - sb) / wf, v = wb * wf * (mb - mf) * (mb - mf);
      if (v > best) { best = v; th = t; }
    }
    return th;
  }
  /* Picture -> clean black digits on white: threshold, throw away pieces of neighbouring icons (they touch the
     left / right edge of the marked box), cut to the digits and scale them to one size */
  function grab() {
    const W = video.videoWidth, H = video.videoHeight; if (!W || !H) return null;
    const sx = Math.round(area.x * W), sy = Math.round(area.y * H), sw = Math.max(8, Math.round(area.w * W)), sh = Math.max(8, Math.round(area.h * H));
    const k = Math.max(1, Math.min(8, 90 / sh));
    const w = Math.round(sw * k), h = Math.round(sh * k);
    cv.width = w; cv.height = h; cx.imageSmoothingQuality = 'high'; cx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h).data, n = w * h, lum = new Uint8Array(n), hist = new Array(256).fill(0);
    for (let i = 0, j = 0; j < n; i += 4, j++) { const l = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; lum[j] = l; hist[l]++; }
    const th = otsu(hist, n); let bright = 0; for (let j = 0; j < n; j++) if (lum[j] > th) bright++;
    const textBright = bright < n / 2;                                  // digits are the smaller part of the picture
    const m = new Uint8Array(n); for (let j = 0; j < n; j++) m[j] = (textBright ? lum[j] > th : lum[j] <= th) ? 1 : 0;
    // connected pieces
    const lab = new Int32Array(n), comps = [], stack = [];
    for (let j = 0; j < n; j++) {
      if (!m[j] || lab[j]) continue;
      const id = comps.length + 1, c = { id, x0: w, x1: 0, y0: h, y1: 0, a: 0 }; stack.push(j); lab[j] = id;
      while (stack.length) {
        const q = stack.pop(), x = q % w, y = (q - x) / w; c.a++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
        if (x > 0 && m[q - 1] && !lab[q - 1]) { lab[q - 1] = id; stack.push(q - 1); }
        if (x < w - 1 && m[q + 1] && !lab[q + 1]) { lab[q + 1] = id; stack.push(q + 1); }
        if (y > 0 && m[q - w] && !lab[q - w]) { lab[q - w] = id; stack.push(q - w); }
        if (y < h - 1 && m[q + w] && !lab[q + w]) { lab[q + w] = id; stack.push(q + w); }
      }
      comps.push(c);
    }
    let keep = comps.filter(c => c.a >= 12 && c.x0 > 1 && c.x1 < w - 2);            // not touching the left / right edge
    if (!keep.some(c => c.y1 - c.y0 >= h * .45)) keep = comps.filter(c => c.a >= 12);   // a tight box: digits may touch the sides
    if (!keep.length) return null;
    const ok = new Set(keep.map(c => c.id));
    const x0 = Math.min(...keep.map(c => c.x0)), x1 = Math.max(...keep.map(c => c.x1)), y0 = Math.min(...keep.map(c => c.y0)), y1 = Math.max(...keep.map(c => c.y1));
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, im = cx2.createImageData(bw, bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const on = ok.has(lab[(y + y0) * w + x + x0]), o = (y * bw + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = on ? 0 : 255; im.data[o + 3] = 255; }
    cv.width = bw; cv.height = bh; cx.putImageData(im, 0, 0);
    return cv;                                                          // just the digits, black on white
  }
  /* The reader is best with small digits and thin strokes (heavy game fonts confuse it): a few variants, first answer wins */
  const VARIANTS = [[36, 1], [48, 1], [30, 1], [40, 0]];
  function variant(h, r) {
    const pad = Math.round(h * .5), ow = Math.max(1, Math.round(cv.width * h / cv.height));
    cv2.width = ow + 2 * pad; cv2.height = h + 2 * pad; cx2.fillStyle = '#fff'; cx2.fillRect(0, 0, cv2.width, cv2.height);
    cx2.imageSmoothingQuality = 'high'; cx2.drawImage(cv, pad, pad, ow, h);
    if (r > 0) {                                                        // thinner strokes: every pixel takes the lightest value around it
      const im = cx2.getImageData(0, 0, cv2.width, cv2.height), src = im.data, w = cv2.width, hh = cv2.height, out = new Uint8ClampedArray(src.length);
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
        let m = 0; for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy < 0 || yy >= hh) { m = 255; continue; } for (let dx = -r; dx <= r; dx++) { const xx = x + dx; const v = xx < 0 || xx >= w ? 255 : src[(yy * w + xx) * 4]; if (v > m) m = v; } }
        const o = (y * w + x) * 4; out[o] = out[o + 1] = out[o + 2] = m; out[o + 3] = 255;
      }
      im.data.set(out); cx2.putImageData(im, 0, 0);
    }
    return cv2;
  }
  async function tick() {
    if (!st.on || busy || !video || !worker) return;
    busy = true; const t0 = performance.now();
    try {
      const c = grab();
      if (c) {
        let m = null, shown = null;
        for (const [h, rad] of VARIANTS) {
          const vc = variant(h, rad); shown = shown || vc;
          const r = await worker.recognize(vc); m = /\d{1,3}/.exec(r.data.text || '');
          if (m) { shown = vc; break; }
        }
        st.read = m ? m[0] : '';
        if (m) confirm(+m[0]); else cand = { v: null, n: 0 };
        st.prev = shown.toDataURL('image/png'); st.fps = Math.round(1000 / (performance.now() - t0) * 10) / 10;
        paint();
      }
    } catch (e) { st.err = e.message; paint(); }
    busy = false;
  }
  function paint() {
    const el = document.getElementById('skStat'); if (el) el.innerHTML = statHtml();
    const im = document.getElementById('skPrev'); if (im && st.prev) im.src = st.prev;
    const mi = document.getElementById('skMini'); if (mi) mi.innerHTML = miniStat();
  }
  const miniStat = () => `Hisoblagich: <b>${st.val === null ? '–' : st.val}</b> · combo: <b>${comboLive() ? 'x' + combo.n : '–'}</b>`;
  const statHtml = () => st.note ? `⏳ ${esc(st.note)}` : st.err ? `<b class="bad">⚠ ${esc(st.err)}</b>` : st.on
    ? `🟢 O'qilyapti · ${st.fps} kadr/s · ko'rilgan raqam: <b>${st.read || '—'}</b> · hisob: <b>${st.val === null ? '…' : st.val}</b>` : '⚪ O\'chiq';

  /* ---------- screen ---------- */
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Yuklanmadi')); document.head.appendChild(s); }); }
  async function start() {
    st.err = '';
    try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false }); }
    catch (e) { st.err = 'Ekran tanlanmadi'; AdminAPI.render(); return; }
    video = document.createElement('video'); video.muted = true; video.srcObject = stream; await video.play().catch(() => {});
    stream.getVideoTracks()[0].addEventListener('ended', stop);
    st.on = true; st.val = null; cand = { v: null, n: 0 }; st.note = 'O\'quvchi yuklanmoqda (bir marta, ~5 MB)…'; AdminAPI.render();
    try {
      if (!window.Tesseract) await loadScript(TESS);
      if (!worker) { worker = await Tesseract.createWorker(['eng']); await worker.setParameters({ tessedit_char_whitelist: '0123456789', tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE }); }
      st.note = '';
    } catch (e) { st.note = ''; st.err = 'O\'quvchi yuklanmadi: internetni tekshiring'; stop(); return; }
    clearInterval(timer); timer = setInterval(tick, 350); AdminAPI.render();
  }
  function stop() {
    st.on = false; clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video = null; AdminAPI.render();
  }
  function pickArea() {
    if (!video || !video.videoWidth) return alert('Avval strimer ekranini ulang');
    const W = video.videoWidth, H = video.videoHeight, c = document.createElement('canvas');
    c.width = W; c.height = H; c.getContext('2d').drawImage(video, 0, 0);
    const box = document.createElement('div'); box.className = 'akpick';
    box.innerHTML = `<div class="in"><p><b>Kill hisoblagichi turgan joyni belgilang</b> — faqat raqamning o'zi (belgi yoki yozuvsiz, kichkina to'rtburchak), keyin "Saqlash".</p><div class="pic"><img src="${c.toDataURL('image/jpeg', .8)}"><i class="sel"></i></div><div class="row"><button class="pri" data-akp="save">Saqlash</button><button data-akp="cancel">Bekor</button></div></div>`;
    document.body.appendChild(box);
    const pic = box.querySelector('.pic'), sel = box.querySelector('.sel');
    let a = Object.assign({}, area), drag = null;
    const show = () => Object.assign(sel.style, { left: a.x * 100 + '%', top: a.y * 100 + '%', width: a.w * 100 + '%', height: a.h * 100 + '%' });
    const pos = e => { const r = pic.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; };
    pic.addEventListener('pointerdown', e => { drag = pos(e); pic.setPointerCapture(e.pointerId); e.preventDefault(); });
    pic.addEventListener('pointermove', e => { if (!drag) return; const p = pos(e); a = { x: Math.min(p.x, drag.x), y: Math.min(p.y, drag.y), w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y) }; show(); });
    pic.addEventListener('pointerup', () => { drag = null; });
    box.addEventListener('click', e => {
      const k = e.target.dataset.akp; if (!k) return;
      if (k === 'save' && a.w > .005 && a.h > .005) { area = a; put('area', area); st.val = null; cand = { v: null, n: 0 }; }
      box.remove(); AdminAPI.render();
    });
    show();
  }

  /* ---------- panels ---------- */
  const tagBtns = () => TAGS.map(([k, l]) => `<button class="${st.tag === k ? 'on' : ''}" data-skx="tag" data-v="${k}">${l}</button>`).join('');
  function mini() {
    const s = me(); if (!s) return '';
    return `<div class="box sk"><h3>🎮 Strimer: ${esc(s.name || '—')}</h3>
      <div class="g3"><button class="pri" data-skx="plus">+1 kill</button><button data-skx="minus">−1</button><button class="${st.clutch ? 'on' : ''}" data-skx="clutch">⚡ Clutch</button></div>
      <div class="g3" style="margin-top:6px">${tagBtns()}</div>
      <div class="row" style="margin-top:6px"><button data-skx="test">▶ Sinov</button><button data-skx="reset">↺ Combo</button><span id="skMini" class="hint" style="margin:0;flex:1;text-align:right">${miniStat()}</span></div></div>`;
  }
  function html() {
    return `<div class="box ak sk"><h3>🖥 Strimer ekrani (kill hisoblagichini o'qish)</h3>
      <div class="row">${st.on ? '<button data-skx="stop">⏹ To\'xtatish</button>' : '<button class="pri" data-skx="start" style="flex:1">🖥 Strimer ekranini ulash</button>'}<button data-skx="area" ${st.on ? '' : 'disabled'}>▭ Hisoblagich joyi</button><button data-skx="rebase" ${st.on ? '' : 'disabled'} title="Hisobni hozirgi raqamdan qayta boshlash (kill yozilmaydi)">↻</button></div>
      <div id="skStat" class="hint" style="margin:4px 0">${statHtml()}</div>
      ${st.on ? `<img id="skPrev" class="akprev" src="${st.prev || ''}" alt="">` : ''}
      <div class="row"><label style="flex:1">Combo oynasi (soniya)<input type="number" min="3" max="40" data-skin="win" value="${st.win}"></label>
        <button class="${AdminAPI.skSound() ? 'on' : ''}" data-skx="sound" style="align-self:flex-end">${AdminAPI.skSound() ? '🔊 Kill ovozi yoqilgan' : '🔇 Kill ovozi o\'chiq'}</button></div>
      <p class="hint">Strimerning o'yin ekranini (yoki uning strimini) ulang, so'ng <b>kill soni</b> yozilgan kichik joyni belgilang. Raqam oshganda overlay'da ovoz chiqadi va strimer logolari bilan "×N KILL" banneri chiqadi. Combo oynasi — shu soniya ichidagi killlar birga sanaladi (DOUBLE, TRIPLE…).</p></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-skx]'); if (!b) return;
    const k = b.dataset.skx;
    if (k === 'start') start(); else if (k === 'stop') stop(); else if (k === 'area') pickArea();
    else if (k === 'rebase') { st.val = null; cand = { v: null, n: 0 }; combo.n = 0; AdminAPI.render(); }
    else if (k === 'plus') emit(1);
    else if (k === 'minus') { const s = me(); if (s) { AdminAPI.skFix(s.id, -1); combo.n = Math.max(0, combo.n - 1); say('−1 kill'); AdminAPI.render(); } }
    else if (k === 'tag') { st.tag = b.dataset.v; emit(0); AdminAPI.render(); }
    else if (k === 'clutch') { st.clutch = !st.clutch; emit(0); AdminAPI.render(); }
    else if (k === 'test') emit(0, true);
    else if (k === 'reset') { combo.n = 0; st.tag = ''; st.clutch = false; clearTimeout(tEnd); AdminAPI.render(); }
    else if (k === 'sound') AdminAPI.skToggleSound();
  });
  document.addEventListener('change', e => {
    const el = e.target; if (el.dataset.skin === 'win') { st.win = Math.max(3, Math.min(40, +el.value || 10)); put('win', st.win); }
  });
  return { html, mini, TAGS, _feed: confirm, _state: () => Object.assign({ combo: Object.assign({}, combo) }, st), _area: () => area };
})();
