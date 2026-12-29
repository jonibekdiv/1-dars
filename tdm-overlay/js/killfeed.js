/* Auto kills: reads the kill feed ("nick [gun] nick") from a shared screen (OCR in this browser) and gives the kill
   to the right player. It only looks at the picture that is on the screen; nothing touches the game.
   Only two players are in a duel, so a line can mean just two things: a killed b, or b killed a. */
const KillFeed = (() => {
  const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (k, d) => { try { const v = localStorage.getItem('tdm:kf:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem('tdm:kf:' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const st = { on: false, busy: false, mode: get('mode', 'auto'), raw: '', err: '', note: '', prev: '', pend: [], recent: [], frames: 0 };
  let api = null, stream = null, video = null, frame = null, readers = null, clock = null;
  let area = get('area', { x: 0, y: .3, w: .5, h: .16 });                // part of the screen, as fractions; the admin marks it

  /* ---------- names ---------- */
  // letters OCR mixes up, and Cyrillic letters that look Latin, are folded together on both sides
  const FOLD = { '0': 'O', Q: 'O', D: 'O', '1': 'I', L: 'I', '|': 'I', ']': 'I', '[': 'I', '!': 'I', J: 'I', '5': 'S', $: 'S', '6': 'G', '7': 'T', '8': 'B', '2': 'Z', '4': 'A', U: 'V',
    А: 'A', В: 'B', Е: 'E', Ё: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y', Ы: 'BI', З: '3', П: 'N', Л: 'N', И: 'N', Г: 'R', Я: 'R', Ь: 'B' };
  const norm = s => String(s || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}$|\][!]/gu, '').split('').map(c => FOLD[c] || c).join('');
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  const sim = (a, b) => !a || !b ? 0 : 1 - lev(a, b) / Math.max(a.length, b.length);
  function variants(name) {                                         // spellings a name can show up as when its start is hidden
    const out = [], full = String(name || '').trim(), words = full.split(/\s+/);
    if (words.length > 1 && norm(words[words.length - 1]).length >= 4) out.push(norm(words[words.length - 1]));        // "wI LAPLAS" -> LAPLAS
    const m = /^[a-zа-я]{2,6}(?=[A-ZА-Я0-9])/.exec(full.replace(/^\S+\s+/, m2 => (m2.trim().length <= 3 ? '' : m2)));       // clan prefix glued to the name: forceJUMONG77 -> JUMONG77
    if (m) { const rest = full.slice(full.indexOf(m[0]) + m[0].length); if (norm(rest).length >= 4) out.push(norm(rest)); }
    return out;
  }
  const spell = p => { const n = p.g || p.name; return [norm(n)].concat(variants(n)).filter(k => k.length >= 2); };
  /* words of an OCR result with the place of their first and last real letter */
  function places(d) {
    const out = [];
    for (const w of d.words || []) { const l = (w.symbols || []).filter(c => norm(c.text)); if (l.length) out.push({ t: w.text, x0: l[0].bbox.x0, x1: l[l.length - 1].bbox.x1, h: l[0].bbox.y1 - l[0].bbox.y0 }); }
    if (!out.length) return null;
    out.h = Math.max(...out.map(o => o.h)); return out;
  }
  /* one line -> {k: 'a' | 'b' (who killed), sure} or null. The names are looked for in both orders; the better one wins */
  function parse(line, s, at) {                                        // at = [{t, x0, x1}] words with their place, h = height
    const w = at ? at.map(o => o.t) : String(line).split(/\s+/).filter(x => norm(x).length); if (w.length < 2) return null;
    const near = (i, j, keys) => { const t = norm(w.slice(i, j).join('')); return t.length < 2 ? 0 : Math.max(0, ...keys.map(k => sim(t, k))); };
    const A = spell(s.a), B = spell(s.b), top = { a: { sc: 0 }, b: { sc: 0 } };
    for (const [k, X, Y] of [['a', A, B], ['b', B, A]]) {
      const left = [], right = [];
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= Math.min(w.length, i + 4); j++) {
        left.push({ i, j, s: near(i, j, X) }); right.push({ i, j, s: near(i, j, Y) });
      }
      for (const L of left) for (const R of right) if (R.i >= L.j && L.s + R.s > top[k].sc) top[k] = { sc: L.s + R.s, lo: Math.min(L.s, R.s), chat: /[:：]$/.test(w[L.j - 1]) || !!at && R.i === L.j && at[R.i].x0 - at[L.j - 1].x1 < at.h * 1.1 };
    }
    const k = top.a.sc >= top.b.sc ? 'a' : 'b', t = top[k], lead = t.sc - top[k === 'a' ? 'b' : 'a'].sc;
    if (t.sc < 1.15 || lead < .12) return null;
    if (t.chat) return { chat: true };                                  // "nick: text", or no room for a gun between the names
    return { k, sure: t.sc >= 1.4 && t.lo >= .55 && lead >= .25 };
  }

  /* ---------- picture -> rows of clean text ---------- */
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let ink = null, iw = 0, ih = 0;                                      // soft mask of the whole area: 255 = sure letter
  function grab() {
    const { img, W, H } = shot(); if (!W || !H) return null;
    const sx = Math.round(area.x * W), sy = Math.round(area.y * H), sw = Math.max(16, Math.round(area.w * W)), sh = Math.max(16, Math.round(area.h * H));
    const k = Math.min(1, 1400 / sw);                                  // never work on more than ~1400 px wide
    iw = Math.round(sw * k); ih = Math.round(sh * k); cv.width = iw; cv.height = ih;
    cx.imageSmoothingQuality = 'high'; cx.drawImage(img, sx, sy, sw, sh, 0, 0, iw, ih);
    const d = cx.getImageData(0, 0, iw, ih).data, n = iw * ih, lum = new Float32Array(n);
    for (let i = 0, j = 0; j < n; i += 4, j++) lum[j] = Math.max(d[i], d[i + 1], d[i + 2]);      // brightest channel: blue and red team names count like white ones
    // "top-hat": brightness minus its opening. Thin bright strokes (letters) survive, big bright areas
    // (clouds, sky) and their edges do not. The window follows the picture size (strokes are ~W/400 px wide).
    const S = Math.max(3, Math.round(W / 1920 * 11 * k) | 1), r = S >> 1, tmp = new Float32Array(n), op = new Float32Array(n);
    const pass = (src, dst, horiz, isMin) => {
      const len = horiz ? iw : ih, lines = horiz ? ih : iw, step = horiz ? 1 : iw;
      for (let l = 0; l < lines; l++) {
        const base = horiz ? l * iw : l;
        for (let i = 0; i < len; i++) {
          const a = Math.max(0, i - r), b = Math.min(len - 1, i + r); let m = src[base + a * step];
          for (let t = a + 1; t <= b; t++) { const v = src[base + t * step]; if (isMin ? v < m : v > m) m = v; }
          dst[base + i * step] = m;
        }
      }
    };
    pass(lum, tmp, true, true); pass(tmp, op, false, true);             // erosion
    pass(op, tmp, true, false); pass(tmp, op, false, false);            // dilation  -> opening
    ink = ink && ink.length === n ? ink : new Uint8Array(n);
    for (let j = 0; j < n; j++) { const v = (lum[j] - op[j] - 24) * 4; ink[j] = v <= 0 ? 0 : v >= 255 ? 255 : v; }
    // a letter has no horizontal run longer than ~3.5 strokes of height: long bright strips (gaps between plates, gun silhouettes) go
    const runMax = Math.round(S * 3.5);
    for (let y = 0; y < ih; y++) {
      let x = 0; const o = y * iw;
      while (x < iw) {
        if (ink[o + x] <= 100) { x++; continue; }
        let e = x; while (e < iw && ink[o + e] > 100) e++;
        if (e - x > runMax) for (let t = x; t < e; t++) ink[o + t] = 0;
        x = e;
      }
    }
    return true;
  }
  /* rows of the feed, put together from the letters themselves: shapes of letter size -> words (close together, same
     baseline) -> rows (words of one height side by side). Lines and spots of the background do not fit in and stay out.
     A row = [top, bottom, left, right] */
  const mid = (l, k) => { const v = l.map(k).sort((a, b) => a - b); return v[v.length >> 1]; };
  function bands() {
    const n = iw * ih, done = new Uint8Array(n), stack = new Int32Array(n), box = [];
    for (let p = 0; p < n; p++) {
      if (done[p] || ink[p] <= 110) continue;
      let top = 0, x0 = iw, x1 = 0, y0 = ih, y1 = 0; stack[top++] = p; done[p] = 1;
      while (top) {
        const q = stack[--top], x = q % iw, y = (q - x) / iw;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, t = Y * iw + X;
          if (X >= 0 && X < iw && Y >= 0 && Y < ih && !done[t] && ink[t] > 110) { done[t] = 1; stack[top++] = t; }
        }
      }
      const h = y1 - y0 + 1, w = x1 - x0 + 1;
      if (h >= 7 && h <= 48 && w <= h * 7) box.push({ x0, x1, y0, y1, h, c: 1 });
    }
    box.sort((a, b) => a.x0 - b.x0);
    const words = [];
    for (const b of box) {
      let best = null, gap = 1e9;
      for (const w of words) {
        const H = Math.max(w.h, b.h), g = b.x0 - w.x1;
        if (g > H * 1.1 || g < -H * .6 || g >= gap || Math.min(w.h, b.h) < H * .5) continue;
        if (Math.abs(b.y1 - w.y1) <= H * .22 || Math.abs(b.y0 - w.y0) <= H * .22 && b.y1 > w.y1 && b.y1 - w.y1 < H * .4) { best = w; gap = g; }
      }
      if (!best) { words.push({ l: [b], x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, h: b.h }); continue; }
      best.l.push(b); best.x1 = Math.max(best.x1, b.x1); best.y0 = mid(best.l, v => v.y0); best.y1 = mid(best.l, v => v.y1); best.h = best.y1 - best.y0 + 1;
    }
    const rows = [];
    for (const w of words.filter(v => v.x1 - v.x0 >= v.h * 1.6).sort((a, b) => a.x0 - b.x0)) {
      const r = rows.find(v => w.x0 - v.x1 < v.h * 9 && Math.abs(w.y1 - v.y1) <= v.h * .35 && Math.min(w.h, v.h) >= Math.max(w.h, v.h) * .6);
      if (r) { r.x1 = Math.max(r.x1, w.x1); r.n += w.l.length; r.y0 = Math.min(r.y0, w.y0); r.y1 = Math.max(r.y1, w.y1); } else rows.push({ x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1, h: w.h, n: w.l.length });
    }
    return rows.filter(r => r.n >= 4 && r.x1 - r.x0 >= r.h * 4).sort((a, b) => b.n - a.n).slice(0, 9)
      .map(r => { const m = Math.round(r.h * .22); return [Math.max(0, r.y0 - m), Math.min(ih, r.y1 + 1 + m), r.x0, r.x1]; }).sort((a, b) => a[0] - b[0]);
  }
  /* one row -> canvas: black soft letters on white, `th` px tall */
  function rowCanvas(b, th) {
    const pad = 3, y0 = Math.max(0, b[0] - pad), y1 = Math.min(ih, b[1] + pad), h = y1 - y0;
    const xa = Math.max(0, b[2] - 6), xb = Math.min(iw - 1, b[3] + 6); const w = Math.max(8, xb - xa + 1);
    cv.width = w; cv.height = h; const im = cx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, g = 255 - ink[(y + y0) * iw + x + xa]; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; }
    cx.putImageData(im, 0, 0);
    const sc = Math.max(.6, Math.min(5, th / h)), ow = Math.round(w * sc), oh = Math.round(h * sc), m = 14;
    const out = document.createElement('canvas'), ox = out.getContext('2d');     // its own canvas: rows are read in parallel
    out.width = ow + 2 * m; out.height = oh + 2 * m; ox.fillStyle = '#fff'; ox.fillRect(0, 0, out.width, out.height);
    ox.imageSmoothingQuality = 'high'; ox.drawImage(cv, m, m, ow, oh);
    return out;
  }
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Yuklanmadi: ' + src)); document.head.appendChild(s); }); }

  /* the newest picture of the shared screen; read from the track where possible, so it goes on behind other windows */
  const shot = () => frame ? { img: frame, W: frame.displayWidth, H: frame.displayHeight } : { img: video, W: video ? video.videoWidth : 0, H: video ? video.videoHeight : 0 };
  async function follow(track) {
    if (!window.MediaStreamTrackProcessor) return;
    try {
      const r = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader();
      for (;;) { const { value, done } = await r.read(); if (done || !st.on) { if (value) value.close(); break; } if (frame) frame.close(); frame = value; }
    } catch (e) { /* the video element is used instead */ }
    if (frame) { frame.close(); frame = null; }
  }

  /* ---------- lines -> new kills ----------
     The lines on the screen are a queue: new ones come at one end (normally the bottom), old ones leave at the other.
     Every picture is laid over the queue known so far; what is left over at the new end = new kills. That also works
     when the same line stands there several times. `top` = this game adds new lines at the top (found out by itself).
     A line stays for about the same time every time; that time is learned, so a line that is there for too long is known
     to be a new one that took the place of the old one.
     A line is {k: key, name, sure}; k '?' = a line with a player's name that could not be read this time. */
  let queue = [], last = null, off = 0, top = get('top', false), gone = {}, lives = [];
  /* how long a line stays (ms), 0 = not known yet. Remembered on this device; measured again all the time.
     The most common value counts: missed changes make some lives too long, a full list makes some too short */
  const life = () => {
    const near = m => lives.filter(x => Math.abs(x - m) < 350);
    const l = lives.map(near).sort((x, y) => y.length - x.length)[0];
    if (l && l.length >= 3 && l.length * 2 >= lives.length) { const T = l.reduce((x, y) => x + y, 0) / l.length; if (Math.abs(T - get('life', 0)) > 60) put('life', Math.round(T)); return T; }
    return get('life', 0);
  };
  const same = (p, c) => p.k === c.k || p.k === '?' || c.k === '?';
  const fits = (p, c) => p.length === c.length && p.every((x, i) => same(x, c[i]));
  const forget = () => { queue = []; last = null; off = 0; gone = {}; lives = []; };
  /* how the queue goes on in the picture c: [index in the queue for each line of c, or -1 = new, -2 = was only hidden] */
  function lay(p, c, now) {
    const T = life(), ways = [];
    for (let d = 0; d < p.length; d++) { const m = p.length - d; if (m <= c.length && fits(p.slice(d), c.slice(0, m))) ways.push(d); }
    if (ways.length) {
      const old = T ? p.filter(x => now - x.born > T + 500).length : 0;  // this many should have left by now
      let d = ways.find(w => w >= old);
      if (d === undefined) d = old === p.length ? p.length : ways[ways.length - 1];
      if (old > ways[ways.length - 1] && d === p.length && c.some((x, i) => p[i] && p[i].k !== x.k)) d = ways[ways.length - 1];
      return c.map((x, i) => i < p.length - d ? i + d : -1);
    }
    const L = Array.from({ length: p.length + 1 }, () => new Array(c.length + 1).fill(0));      // longest common part
    for (let i = p.length - 1; i >= 0; i--) for (let j = c.length - 1; j >= 0; j--) L[i][j] = same(p[i], c[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const at = c.map(() => -2); let end = -1;
    for (let i = 0, j = 0; i < p.length && j < c.length;) if (same(p[i], c[j]) && L[i][j] === L[i + 1][j + 1] + 1) { at[j] = i; end = j; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    return at.map((x, j) => j > end ? -1 : x);
  }
  function track(lines, now) {
    let c = top ? lines.slice().reverse() : lines;
    const prev = last; last = c;
    if (!prev || !fits(prev, c)) return [];                              // two pictures in a row have to agree
    c = c.map((x, i) => x.k === '?' ? prev[i] : prev[i].k === x.k ? Object.assign({}, x, { sure: x.sure || prev[i].sure }) : x);
    // the newest line (or everything) is missing although the older ones are there: hidden by a flash, not gone. Wait a little
    if (queue.length > c.length && fits(queue.slice(0, c.length), c) && !fits(queue.slice(queue.length - c.length), c) || !c.length && queue.length) {
      off = off || now; if (now - off < (c.length ? 1200 : 500)) return [];
    }
    off = 0;
    const n = c.length - queue.length, k = queue.length;
    if (n > 0 && k && fits(queue, c.slice(n)) && !fits(queue, c.slice(0, k)) && !get('dir', 0) && !c.slice(0, n).some(x => now - (gone[x.k] || 0) < 3000)) {
      top = !top; put('top', top); c.reverse(); queue.reverse();         // the new lines are at the other end
    }
    const at = lay(queue, c, now), out = [], next = c.map((x, i) => {
      const old = at[i] >= 0 ? queue[at[i]] : null, y = old && old.k !== '?' ? Object.assign({}, old, { sure: old.sure || x.k === old.k && x.sure }) : Object.assign({ done: at[i] === -2, born: at[i] === -2 ? 0 : now }, old ? { born: old.born, done: old.done, un: old.un } : {}, x);
      if (y.k === '?') { y.un = (y.un || 0) + 1; if (y.un > 6) y.done = true; }      // never readable: not a kill line
      if (!y.done && y.k !== '?') { y.done = true; out.push(y); }
      return y;
    });
    if (k && at[0] === 0 && at.includes(-1) && !fits(c.slice(c.length - k), queue)) put('dir', 1);      // seen for sure where new lines come
    queue.forEach((x, i) => { if (at.includes(i)) return; gone[x.k] = now; if (x.born && !i) lives = lives.concat(now - x.born).slice(-12); });
    queue = next; last = c;
    return out;
  }
  function take(e) {
    if (st.frames < 4) return;                                           // lines that were there before the screen was connected
    const s = api.state(), side = s.a.name === e.name ? 'a' : s.b.name === e.name ? 'b' : null;
    if (!side || s.done || s.clock.at === null) return;                  // only while the map is being played
    if (st.mode === 'auto' && e.sure) { add(e.name); return; }
    st.pend = st.pend.concat({ id: Date.now() + Math.random(), name: e.name }).slice(-6); draw();
  }
  function add(name) {
    if (!api.kill(name)) return;
    st.recent = [`${new Date().toTimeString().slice(0, 8)} — ${name} +1`].concat(st.recent).slice(0, 5); draw();
  }
  async function tick() {
    if (!st.on || st.busy || !readers) return;
    st.busy = true; const t0 = performance.now();
    try {
      if (grab()) {
        const s = api.state(), lines = [], raw = [];
        await Promise.all(bands().map(async b => {
          let ev = null, text = '';
          for (const th of [44, 32, 58]) {
            const d = (await readers.addJob('recognize', rowCanvas(b, th))).data;
            text = (d.text || '').replace(/\s+/g, ' ').trim(); ev = parse(text, s, places(d));
            if (ev && (ev.sure || ev.chat) || norm(text).length < 4) break;
          }
          if (ev && ev.chat) { raw.push([b[0], text]); return; }
          const who = ev ? s[ev.k].name : '', near = ev || text.split(' ').some(t => norm(t).length > 2 && [...spell(s.a), ...spell(s.b)].some(k => sim(norm(t), k) >= .5));
          if (norm(text).length >= 4) raw.push([b[0], text + (ev ? ` → ${who}` : '')]);
          if (near) lines.push({ y: b[0], k: ev ? who + '>' + s[ev.k === 'a' ? 'b' : 'a'].name : '?', name: who, sure: !!ev && ev.sure });
        }));
        if (!st.on) return;
        lines.sort((x, y) => x.y - y.y);
        track(lines, performance.now()).forEach(take); st.frames++;
        st.raw = raw.sort((x, y) => x[0] - y[0]).map(r => r[1]).join('\n');
        cv.width = iw; cv.height = ih; const im = cx.createImageData(iw, ih);
        for (let j = 0; j < iw * ih; j++) { im.data[j * 4] = im.data[j * 4 + 1] = im.data[j * 4 + 2] = 255 - ink[j]; im.data[j * 4 + 3] = 255; }
        cx.putImageData(im, 0, 0); st.prev = cv.toDataURL('image/png');
      }
      st.err = ''; st.ms = Math.round(performance.now() - t0);
    } catch (e) { st.err = e.message; } finally { st.busy = false; }
    live();
  }

  async function start() {
    st.err = '';
    try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 8 }, audio: false }); } catch (e) { st.err = 'Ekran tanlanmadi'; return draw(); }
    const tr = stream.getVideoTracks()[0];
    video = document.createElement('video'); video.muted = true; video.srcObject = stream; video.play().catch(() => {});
    tr.addEventListener('ended', stop);
    st.on = true; st.frames = 0; forget(); st.pend = []; st.note = 'O\'quvchi yuklanmoqda (bir marta, ~7 MB)…'; draw(); follow(tr);
    try {
      if (!window.Tesseract) await loadScript(TESS);
      if (!readers) {
        const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)), sch = Tesseract.createScheduler(), s = api.state();
        const cyr = [s.a, s.b].concat(s.queue).some(p => /[а-яё]/i.test(p.name + (p.g || '')));
        await Promise.all(Array.from({ length: n }, async () => {
          const w = await Tesseract.createWorker(cyr ? ['eng', 'rus'] : ['eng'], 1, {}, { load_system_dawg: '0', load_freq_dawg: '0' });
          await w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE }); sch.addWorker(w);
        }));
        readers = sch;
      }
      st.note = '';
    } catch (e) { stop(); st.err = 'O\'quvchi yuklanmadi: internetni tekshiring'; return draw(); }
    if (!st.on) return;
    // a timer in a worker keeps its pace when this window is behind others
    clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 300)'], { type: 'text/javascript' }))); clock.onmessage = tick;
    draw();
  }
  function stop() {
    st.on = false; st.note = ''; if (clock) clock.terminate(); clock = null;
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video = null; draw();
  }

  function pickArea() {
    const { img, W, H } = shot(); if (!W) return alert('Avval ekranni ulang');
    const c = document.createElement('canvas');
    c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0);
    const box = document.createElement('div'); box.className = 'akpick';
    box.innerHTML = `<div class="in"><p><b>Kill yozuvlari chiqadigan joyni sichqoncha bilan belgilang</b> (bir nechta qator sig'sin), keyin "Saqlash".</p><div class="pic"><img src="${c.toDataURL('image/jpeg', .8)}"><i class="sel"></i></div><div class="row"><button data-akp="save">Saqlash</button><button data-akp="cancel">Bekor</button></div></div>`;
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
      if (k === 'save' && a.w > .02 && a.h > .02) { area = a; put('area', area); put('picked', 1); }
      box.remove(); draw();
    });
    show();
  }

  /* ---------- the box in the panel ---------- */
  const line = () => {
    if (st.note) return '⏳ ' + st.note;
    if (st.err) return '⚠ ' + st.err;
    if (!st.on) return '';
    const s = api.state();
    return s.done || TDM.matchWinner(s) ? '🟡 Karta tugagan — killar hisoblanmaydi' : s.clock.at === null ? '🟡 Soat yurmayapti — killar hisoblanmaydi. ▶ Boshlash\'ni bosing' : '🟢 O\'qilyapti';
  };
  function live() {
    const l = document.getElementById('kfl'), r = document.getElementById('kfr'), i = document.getElementById('kfi');
    if (l) l.textContent = line(); if (r) r.textContent = st.raw || '— hozir yozuv yo\'q —'; if (i && st.prev) i.src = st.prev;
  }
  function draw() {
    const box = document.getElementById('feed'); if (!box) return;
    if (!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)) { box.innerHTML = '<p class="hint">Buni telefon qila olmaydi: panelni o\'yin yoki OBS ochiq kompyuterda, Chrome\'da oching. Telefondan shu panelni birga boshqaraverasiz.</p>'; return; }
    box.innerHTML = `<div class="row"><button data-kf="${st.on ? 'stop' : 'start'}">${st.on ? '⏹ To\'xtatish' : '🖥 Ekranni ulash'}</button><button data-kf="area" ${st.on ? '' : 'disabled'}>▭ Joyni belgilash</button></div>
      <div class="row"><button data-kf="auto" class="${st.mode === 'auto' ? 'on' : ''}">⚡ To'liq avto</button><button data-kf="ask" class="${st.mode === 'ask' ? 'on' : ''}">✋ Tasdiqlab</button></div>
      <p class="hint" id="kfl">${esc(line())}</p>
      ${st.pend.map(p => `<div class="kfp"><span>${esc(p.name)} +1 ?</span><button data-kf="yes" data-id="${p.id}">✔ Ha</button><button data-kf="no" data-id="${p.id}">✕</button></div>`).join('')}
      ${st.on ? `<img id="kfi" src="${st.prev}" alt=""><pre id="kfr">${esc(st.raw)}</pre>` : ''}
      ${st.recent.map(r => `<p class="hint">${esc(r)}</p>`).join('')}
      ${st.on ? '' : '<p class="hint">Kompyuterda: o\'yin oynasini tanlang. Kill chat joyi klassikadagidek (chapda) tayyor turadi; boshqa joyda bo\'lsa, "Joyni belgilash"ni bosing. Killar faqat soat yurayotganda hisoblanadi. Avto yoniq paytda +1 KILL\'ni qo\'lda bosmang, xatoni "Bekor qilish" bilan tuzating.</p>'}`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-kf]'); if (!b) return;
    const k = b.dataset.kf;
    if (k === 'start') start(); else if (k === 'stop') stop(); else if (k === 'area') pickArea();
    else if (k === 'yes' || k === 'no') { const p = st.pend.find(x => String(x.id) === b.dataset.id); st.pend = st.pend.filter(x => x !== p); if (k === 'yes' && p) add(p.name); draw(); }
    else { st.mode = k; put('mode', k); draw(); }
  });
  return { init(a) { api = a; draw(); }, _parse: parse, _track: track, _st: st, _forget: forget };
})();
