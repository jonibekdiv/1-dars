/* Auto kills: reads the kill feed from the observer screen (screen share + OCR) and turns
   "Attacker [gun] [icon] Victim" lines into knocks / kills. Nothing touches the game itself:
   it only looks at the picture the admin already has on screen.
   Knock or kill is decided by the game rules (see AdminAPI.event), not by the icon. */
const AutoKill = (() => {
  const { esc } = U;
  const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const st = { on: false, busy: false, mode: 'confirm', fps: 0, raw: '', err: '', prev: '', pend: [], recent: [], frames: 0, q: [], rowH: 0 };
  let stream = null, video = null, worker = null, timer = null;          // worker: {recognize} that spreads rows over a few readers
  const LS = k => 'pgo:ak:' + k;
  const get = (k, d) => { try { const v = localStorage.getItem(LS(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(LS(k), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  st.mode = get('mode', 'confirm'); st.ai = get('ai', false); if (st.ai === true) st.ai = 'help';      // false | 'help' (only unsure rows) | 'main' (every new row)
  st.aiN = 0; st.aiBusy = 0; st.aiErr = '';
  const costKey = () => 'cost:' + new Date().toISOString().slice(0, 10);   // AI money spent today, counted on this device
  // kill-feed area as fractions of the frame (left side, under the team list) — the admin can redraw it
  let area = get('area', { x: 0, y: .3, w: .5, h: .16 });

  /* ---------- name matching ---------- */
  // letters OCR mixes up, and Cyrillic letters that look Latin, are folded together on both sides
  const FOLD = { '0': 'O', Q: 'O', D: 'O', '1': 'I', L: 'I', '|': 'I', ']': 'I', '[': 'I', '!': 'I', J: 'I', '5': 'S', $: 'S', '6': 'G', '7': 'T', '8': 'B', '2': 'Z', '4': 'A', U: 'V',
    А: 'A', В: 'B', Е: 'E', Ё: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y', Ы: 'BI', З: '3', П: 'N', Л: 'N', И: 'N', Г: 'R', Я: 'R', Ь: 'B' };
  const norm = s => String(s || '').toUpperCase().replace(/[^\p{L}\p{N}$|\][!]/gu, '').split('').map(c => FOLD[c] || c).join('');
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  const sim = (a, b) => !a || !b ? 0 : 1 - lev(a, b) / Math.max(a.length, b.length);
  let keys = [];                                                    // [{pid, tid, k:[normalized forms]}]
  function variants(name) {                                         // spellings a name can show up as when its start is hidden
    const out = [], full = String(name || '').trim(), words = full.split(/\s+/);
    if (words.length > 1 && norm(words[words.length - 1]).length >= 4) out.push(norm(words[words.length - 1]));        // "wI LAPLAS" -> LAPLAS
    const m = /^[a-zа-я]{2,6}(?=[A-ZА-Я0-9])/.exec(full.replace(/^\S+\s+/, m2 => (m2.trim().length <= 3 ? '' : m2)));       // clan prefix glued to the name: forceJUMONG77 -> JUMONG77
    if (m) { const rest = full.slice(full.indexOf(m[0]) + m[0].length); if (norm(rest).length >= 4) out.push(norm(rest)); }
    return out;
  }
  function buildKeys() {
    keys = AdminAPI.roster().map(r => ({ pid: r.pid, tid: r.tid, k: [norm(r.tag + r.name), norm(r.name + r.tag), norm(r.name), r.nick && norm(r.nick), r.nick && norm(r.tag + r.nick)].concat(variants(r.name), r.nick ? variants(r.nick) : []).filter((x, i, a) => x && x.length >= 3 && a.indexOf(x) === i) }));
  }
  /* best roster match for a piece of text + how close the runner-up (another player) is: close = ambiguous */
  function best(text) {
    const t = norm(text); if (t.length < 3) return null;                 // 1-2 characters are icon / weapon noise, never a name
    const per = {};
    for (const r of keys) for (const k of r.k) { const s = sim(t, k); if (!per[r.pid] || s > per[r.pid].s) per[r.pid] = { pid: r.pid, tid: r.tid, s }; }
    let b = null, b2 = 0, p2 = null;
    for (const pid in per) { const c = per[pid]; if (!b || c.s > b.s) { if (b && b.s > b2) { b2 = b.s; p2 = b.pid; } b = c; } else if (c.s > b2) { b2 = c.s; p2 = c.pid; } }
    return b && Object.assign({ s2: b2, p2 }, b);
  }
  const T = .66;                                                    // how similar each name must be (a pair also needs a high total)
  const AMB = .13;                                                  // winner closer than this to the runner-up = could be either player
  /* one feed line -> {a, v, sa, sv, amb}   attacker -> victim (weapon, car, grenade, fire, knife: only names matter)
                    -> {a:null, v, one}     a victim alone (zone, fall…); `clean` = nothing else readable is on the line,
                                            otherwise the attacker's name was probably just misread, so it is only suggested */
  function parse(line) {
    const w = line.split(/\s+/).filter(x => norm(x).length);
    if (!w.length) return null;
    const spans = [];
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= Math.min(w.length, i + 4); j++) {
      const m = best(w.slice(i, j).join('')); if (m && m.s >= T) spans.push({ i, j, m });
    }
    let pair = null;
    for (const A of spans) for (const V of spans) {
      if (V.i < A.j || A.m.tid === V.m.tid) continue;
      const sc = A.m.s + V.m.s;
      if (sc >= 1.5 && (!pair || sc > pair.sc)) {
        const aa = A.m.s - A.m.s2 < AMB && A.m.s2 >= T ? A.m.p2 : null, av = V.m.s - V.m.s2 < AMB && V.m.s2 >= T ? V.m.p2 : null;
        pair = { sc, a: A.m.pid, v: V.m.pid, sa: A.m.s, sv: V.m.s, amb: !!(aa || av), alts: [aa && { a: aa, v: V.m.pid }, av && { a: A.m.pid, v: av }].filter(Boolean) };
      }
    }
    if (pair) return pair;
    const one = spans.slice().sort((x, y) => y.m.s - x.m.s)[0];
    if (!one || one.m.s < .85) return null;
    const used = new Array(w.length).fill(false);
    spans.forEach(sp => { for (let k = sp.i; k < sp.j; k++) used[k] = true; });
    const rest = w.reduce((n, t, k) => n + (used[k] ? 0 : norm(t).length), 0);
    const alt = one.m.s - one.m.s2 < AMB && one.m.s2 >= T ? one.m.p2 : null;
    return { a: null, v: one.m.pid, one: true, clean: rest <= 2, sa: 1, sv: one.m.s, amb: !!alt, alts: alt ? [{ a: null, v: alt }] : [] };
  }

  /* ---------- picture -> rows of clean text ----------
     1. crop the marked area; 2. keep only letters: whitish AND brighter than their surroundings (clouds, bright
     sky and the plate behind the text drop out); 3. cut the area into feed rows; 4. every row becomes its own
     picture, scaled to a size the reader likes, soft edges kept. */
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let ink = null, iw = 0, ih = 0, geo = null;                                      // soft mask of the whole area: 255 = sure letter
  function grab() {
    const W = video.videoWidth, H = video.videoHeight; if (!W || !H) return null;
    const sx = Math.round(area.x * W), sy = Math.round(area.y * H), sw = Math.max(16, Math.round(area.w * W)), sh = Math.max(16, Math.round(area.h * H));
    const k = Math.min(1, 1400 / sw);                                  // never work on more than ~1400 px wide
    geo = { sx, sy, sw, sh, k };
    iw = Math.round(sw * k); ih = Math.round(sh * k); cv.width = iw; cv.height = ih;
    cx.imageSmoothingQuality = 'high'; cx.drawImage(video, sx, sy, sw, sh, 0, 0, iw, ih);
    const d = cx.getImageData(0, 0, iw, ih).data, n = iw * ih, lum = new Float32Array(n), wmin = new Uint8Array(n);
    for (let i = 0, j = 0; j < n; i += 4, j++) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); lum[j] = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; wmin[j] = (110 - (mx - mn)) + 55; }     // wmin: "how white", fades gently with colour
    // "white top-hat": brightness minus its opening. Thin bright strokes (letters) survive, big bright areas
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
    for (let j = 0; j < n; j++) { const v = Math.min((lum[j] - op[j] - 14) * 5, (wmin[j] - 115) * 5); ink[j] = v <= 0 ? 0 : v >= 255 ? 255 : v; }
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
  /* rows of the feed = runs of horizontal lines that contain letters */
  function bands() {
    const prof = new Float32Array(ih), need = Math.max(2, iw * .004);
    for (let y = 0; y < ih; y++) { let c = 0; for (let x = 0; x < iw; x++) if (ink[y * iw + x] > 110) c++; prof[y] = c; }
    const sm = Array.from(prof, (v, y) => Math.max(v, prof[y - 1] || 0, prof[y + 1] || 0));       // bridge 1px gaps inside letters
    const out = []; let s0 = -1;
    for (let y = 0; y <= ih; y++) {
      const on = y < ih && sm[y] >= need;
      if (on && s0 < 0) s0 = y; else if (!on && s0 >= 0) {
        let tot = 0; for (let t = s0; t < y; t++) tot += prof[t];
        if (y - s0 >= 7 && tot >= iw * (y - s0) * .02) out.push([s0, y]);        // enough ink to be text, not a sliver
        s0 = -1;
      }
    }
    const merged = [];
    out.forEach(b => { const l = merged[merged.length - 1]; if (l && b[0] - l[1] <= 3) l[1] = b[1]; else merged.push(b.slice()); });
    // dragons / flames / dotted lines make a band taller than the letters: keep the dense core around the busiest line
    merged.forEach(b => {
      let mx = 0, at = b[0]; for (let y = b[0]; y < b[1]; y++) if (sm[y] > mx) { mx = sm[y]; at = y; }
      let a = at, z = at; while (a > b[0] && sm[a - 1] >= mx * .42) a--; while (z < b[1] - 1 && sm[z + 1] >= mx * .42) z++;
      if (z - a + 1 >= 7 && (b[1] - b[0]) > (z - a + 1) * 1.25) { b[0] = Math.max(b[0], a - 2); b[1] = Math.min(b[1], z + 3); }
    });
    if (merged.length > 1) {                                           // rows blurred together: cut tall bands in equal parts
      const hs = merged.map(b => b[1] - b[0]).sort((a, c) => a - c), med = hs[Math.floor(hs.length / 2)];
      const cut = []; merged.forEach(b => { const h = b[1] - b[0], n = Math.max(1, Math.round(h / med)); if (h > med * 1.7 && n > 1) for (let i = 0; i < n; i++) cut.push([b[0] + Math.round(h * i / n), b[0] + Math.round(h * (i + 1) / n)]); else cut.push(b); });
      return cut;
    }
    return merged;
  }
  /* one row -> canvas: black soft letters on white, `th` px tall */
  function rowCanvas(b, th) {
    const pad = 3, y0 = Math.max(0, b[0] - pad), y1 = Math.min(ih, b[1] + pad), h = y1 - y0;
    let xa = iw, xb = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < iw; x++) if (ink[y * iw + x] > 110) { if (x < xa) xa = x; if (x > xb) xb = x; }
    xa = Math.max(0, xa - 8); xb = Math.min(iw - 1, xb + 8); const w = Math.max(8, xb - xa + 1);
    cv.width = w; cv.height = h; const im = cx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, g = 255 - ink[(y + y0) * iw + x + xa]; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; }
    cx.putImageData(im, 0, 0);
    const sc = Math.max(.6, Math.min(5, th / h)), ow = Math.round(w * sc), oh = Math.round(h * sc), m = 14;
    const out = document.createElement('canvas'), ox = out.getContext('2d'); out.inkW = w - 16;     // its own canvas: rows are read in parallel
    out.width = ow + 2 * m; out.height = oh + 2 * m; ox.fillStyle = '#fff'; ox.fillRect(0, 0, out.width, out.height);
    ox.imageSmoothingQuality = 'high'; ox.drawImage(cv, m, m, ow, oh);
    return out;
  }
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Yuklanmadi: ' + src)); document.head.appendChild(s); }); }

  /* ---------- feed lines -> new events ----------
     A line stays on screen for a few seconds, so it is read in many frames. A line counts once, when it was read
     the same way in at least VOTES of the last WIN frames (one lucky misread never makes an event); a second
     identical line while the first is still there counts again; it is forgotten ~3 s after it left the screen. */
  const WIN = 10, need = k => k.startsWith('-') ? 3 : 2;               // frames that must agree: a pair of two matched names 2, a lone name (zone) 3
  const seen = {};                                                    // key -> {n, hist[], last, c[] confidences, amb}
  const quality = () => { const a = st.q; return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  function track(evs) {
    const now = Date.now(), cnt = {}, info = {};
    evs.forEach(e => { const k = (e.a || '-') + '>' + e.v; cnt[k] = (cnt[k] || 0) + 1; (info[k] = info[k] || []).push(e); });
    const out = [];
    Object.keys(cnt).forEach(k => {
      const s = seen[k] || (seen[k] = { n: 0, hist: [], last: now, conf: [], amb: [] });
      s.last = now; s.e = info[k][0];                                   // remembered: the vote may complete in a frame where the line is not read
      info[k].forEach(e => { s.conf.push(Math.min(e.sa, e.sv)); s.amb.push(e.amb ? 1 : 0); });
      s.conf = s.conf.slice(-12); s.amb = s.amb.slice(-12);
    });
    Object.keys(seen).forEach(k => {
      const s = seen[k]; s.hist.push(cnt[k] || 0); if (s.hist.length > WIN) s.hist.shift();
      for (;;) {                                                      // enough frames with one more row than already counted?
        const votes = s.hist.filter(c => c >= s.n + 1).length;
        if (votes < need(k)) break;
        const e = Object.assign({}, s.e);
        e.conf = s.conf.reduce((x, y) => x + y, 0) / Math.max(1, s.conf.length); e.ambig = s.amb.filter(Boolean).length > s.amb.length / 3;
        out.push(e); s.n++; s.hist = s.hist.map(c => Math.min(c, s.n));   // those votes are used up
      }
      if (!cnt[k] && now - s.last > 3000) delete seen[k];
    });
    return out;
  }
  const pw = [];                                                      // widths of recent attacker->victim rows
  const SURE = .78;                                                   // average similarity needed for a fully automatic entry
  const taken = {};                                                  // "a>v" -> {t, ai}: the same line read by the local reader AND the AI counts once
  function take(e) {
    const key = (e.a || '-') + '>' + e.v, now = Date.now(), prev = taken[key];
    if (prev && now - prev.t < 7000 && prev.ai !== !!e.ai) return;
    taken[key] = { t: now, ai: !!e.ai };
    const lbl = AdminAPI.label, doubtful = e.ambig || e.conf < SURE || (e.a && !AdminAPI.alive(e.a));
    if (st.mode === 'auto' && e.a && !doubtful) {
      const kind = AdminAPI.event(e.a, e.v);
      if (kind) st.recent.unshift({ t: Date.now(), txt: `${lbl(e.a)} ${kind === 'kill' ? '☠' : 'N'} ${lbl(e.v)}` });
      st.recent = st.recent.slice(0, 5); return;
    }
    if (st.mode === 'auto' && !e.a && e.clean && e.narrow && !doubtful) {         // zone / fall: nobody to credit (a knocked victim goes to who knocked him)
      const kind = AdminAPI.event(null, e.v);
      if (kind) { st.recent.unshift({ t: Date.now(), txt: `Zona ${kind === 'kill' ? '☠' : 'N'} ${lbl(e.v)}` }); st.recent = st.recent.slice(0, 5); }
      return;
    }
    // everything doubtful waits for a tap: unsure spelling, two players that look alike, a dead "attacker"…
    if (st.pend.some(p => p.a === e.a && p.v === e.v)) return;
    st.pend.push({ id: U.uid(), a: e.a, v: e.v, t: Date.now(), alts: e.alts || [], why: e.ambig ? 'ikki o\'yinchi o\'xshash' : e.conf < SURE ? 'ism noaniq o\'qildi' : e.a && !AdminAPI.alive(e.a) ? 'hujumchi allaqachon o\'lgan' : '' });
    st.pend = st.pend.slice(-8); AdminAPI.render();
  }

  /* does this text look like it holds a player name (so that another try at another size is worth the time)? */
  const plausible = text => text.split(/\s+/).some(w => { const m = best(w); return m && m.s >= .5; });
  async function readRow(b) {
    let text = '', ev = null, w = 0;
    for (const th of [44, 32, 58]) {
      const c = rowCanvas(b, th), t1 = performance.now(); w = c.inkW; if (window.__akdbg && window.__akdbg.rows && th === 44) window.__akdbg.rows.push(c.toDataURL('image/png')); const r = await worker.addJob('recognize', c);
      if (st.ms) st.ms.ocr = Math.round(performance.now() - t1);
      text = (r.data.text || '').replace(/\s+/g, ' ').trim(); ev = parse(text);
      if (ev || !plausible(text)) break;                               // read, or nothing like a name here: no more tries
    }
    return { text, ev, w, b };
  }


  /* ---------- Claude vision (optional): rows the local reader could not make sense of ----------
     The server function /api/read-feed keeps the API key secret. Only NEW unread rows are sent (a row that looks
     like one already sent is skipped), so the cost stays small; the answer goes through the same checks as the
     local reader (names must match the roster) and the same game rules decide knock or kill. */
  const aiSeen = {}, aiRecent = {}, localSaw = {};
  function colorRow(b) {                                              // the row as it is on the screen (icons included), not the black/white mask
    const pad = 4, y0 = Math.max(0, b[0] - pad), y1 = Math.min(ih, b[1] + pad);
    const sy = geo.sy + y0 / geo.k, sh = Math.max(8, (y1 - y0) / geo.k);
    const sc = Math.max(.5, Math.min(3, 56 / sh, 1500 / geo.sw));   // letters ~40 px tall: small feeds are enlarged, the picture stays under ~1500 px
    const c = document.createElement('canvas'); c.width = Math.round(geo.sw * sc); c.height = Math.round(sh * sc);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(video, geo.sx, sy, geo.sw, sh, 0, 0, c.width, c.height); return c;
  }
  function sigOf(b) {                                                 // position-independent fingerprint of the ink of a row
    let xa = iw, xb = 0; const y0 = b[0], y1 = b[1];
    for (let y = y0; y < y1; y++) for (let x = 0; x < iw; x++) if (ink[y * iw + x] > 110) { if (x < xa) xa = x; if (x > xb) xb = x; }
    const w = Math.max(1, xb - xa + 1); let out = '';
    for (let by = 0; by < 3; by++) for (let bx = 0; bx < 32; bx++) {
      let n = 0, t = 0;
      for (let y = y0 + Math.floor((y1 - y0) * by / 3); y < y0 + Math.floor((y1 - y0) * (by + 1) / 3); y++) for (let x = xa + Math.floor(w * bx / 32); x < xa + Math.floor(w * (bx + 1) / 32); x++) { t++; if (ink[y * iw + x] > 110) n++; }
      out += t ? Math.min(3, Math.floor(n / t * 6)) : 0;
    }
    return out;
  }
  const sameSig = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a.charCodeAt(i) - b.charCodeAt(i)); return d <= 14; };
  function aiApply(row) {                                             // one answer of the AI -> take()
    if (!row || !row.victim || row.victim === '?') return false;
    const v = best(row.victim), zone = row.type === 'zone' || !row.attacker || row.attacker === 'null';
    if (!v || v.s < .75) return false;
    const key = (zone ? '-' : row.attacker) + '>' + v.pid + ':' + (row.type === 'knock' ? 'n' : 'k'), now = Date.now();     // knock, then finish of the same victim = two rows
    if (aiRecent[key] && now - aiRecent[key] < 8000) return false; aiRecent[key] = now;
    const conf = Math.max(0, Math.min(1, +row.conf || .8));
    if (zone) { take({ a: null, v: v.pid, one: true, clean: true, narrow: true, sa: 1, sv: v.s, conf: Math.min(conf, v.s), ambig: false, alts: [], ai: true }); return true; }
    const a = row.attacker === '?' ? null : best(row.attacker);
    if (!a || a.s < .75 || a.tid === v.tid) return false;             // attacker unreadable / same team: never guess
    const both = localSaw[a.pid + '>' + v.pid] && now - localSaw[a.pid + '>' + v.pid] < 6000;      // the local reader read the same pair: sure
    take({ a: a.pid, v: v.pid, sa: a.s, sv: v.s, conf: both ? Math.max(.95, Math.min(a.s, v.s)) : Math.min(conf, a.s, v.s), ambig: false, alts: [], ai: true });
    return true;
  }
  /* rows wait a moment and go together (up to 6 per request, 2 requests at a time): fewer, faster calls */
  let aiQ = [], aiT = null;
  function aiRead(b) {
    const sg = sigOf(b), now = Date.now();
    for (const k of Object.keys(aiSeen)) if (now - aiSeen[k].t > 25000) delete aiSeen[k];
    if (Object.values(aiSeen).some(x => sameSig(x.sg, sg))) return;
    aiSeen[sg + now] = { sg, t: now };
    aiQ.push(colorRow(b).toDataURL('image/jpeg', .9));
    if (aiQ.length >= 6) aiFlush(); else if (!aiT) aiT = setTimeout(aiFlush, 350);
  }
  async function aiFlush() {
    clearTimeout(aiT); aiT = null;
    if (!aiQ.length) return;
    if (st.aiBusy >= 2) { aiT = setTimeout(aiFlush, 250); return; }
    const imgs = aiQ.splice(0, 6);
    st.aiBusy++;
    try {
      if (Store.mode !== 'supabase') throw Object.assign(new Error('AI faqat internet (Supabase) rejimida ishlaydi'), { off: 1 });
      const ros = AdminAPI.roster(), names = [...new Map(ros.map(r => [r.name, { name: r.name, tag: r.tag }])).values()];
      const r = await fetch('/api/read-feed', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await Store.token()) }, body: JSON.stringify({ images: imgs, roster: names }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.error === 'no_key' ? 'AI kaliti Vercel\'da sozlanmagan (ANTHROPIC_API_KEY)' : j.error === 'daily_cap' ? 'AI kunlik limiti tugadi' : j.error === 'login' ? 'Admin sifatida qayta kiring' : j.error === 'not_staff' ? 'Bu hisob turnir xodimi emas' : 'AI xatosi: ' + (j.error || r.status)), { off: r.status === 503 || r.status === 429 || r.status === 401 || r.status === 403 });
      st.aiN = j.used || (st.aiN + imgs.length); st.aiErr = ''; st.aiOk = Date.now();
      if (j.cost > 0) put(costKey(), get(costKey(), 0) + j.cost);
      (j.rows || []).forEach(aiApply);
    } catch (e) { st.aiErr = e.message; if (e.off) { st.ai = false; put('ai', false); } }
    st.aiBusy--; AdminAPI.render();
    if (aiQ.length) aiFlush();
  }

  async function tick() {
    if (!st.on || st.busy || !video) return;
    st.busy = true; const t0 = performance.now();
    try {
      const tg0 = performance.now();
      if (grab()) {
        const tg = performance.now() - tg0;
        buildKeys();
        const bs = bands(), evs = [], raw = []; let texty = 0, hit = 0; st.ms = { grab: Math.round(tg), rows: bs.length };
        const rs = await Promise.all(bs.slice(0, 9).map(readRow));
        rs.forEach(r => { if (r.ev && r.ev.a) { pw.push(r.w); if (pw.length > 40) pw.shift(); } });
        const med = pw.length >= 3 ? pw.slice().sort((x, y) => x - y)[pw.length >> 1] : 0;
        rs.forEach(r => {
          raw.push(r.text);
          if (norm(r.text).length >= 8) { texty++; if (r.ev) hit++; }
          if (r.ev) { if (!r.ev.a) r.ev.narrow = med > 0 && r.w < med * .72; evs.push(r.ev); }     // a zone line has no attacker and no weapon: clearly shorter
        });
        if (window.__akdbg) (window.__akdbg.frames = window.__akdbg.frames || []).push({ t: Math.round(performance.now()), rows: rs.map(r => r.text), ev: rs.filter(r => r.ev).map(r => (r.ev.a || '-') + '>' + r.ev.v) });
        st.raw = raw.filter(Boolean).join(' ⏎ ');
        if (texty) { st.q.push(hit / texty); st.q = st.q.slice(-40); }
        st.rowH = bs.length ? Math.round(bs.map(b => b[1] - b[0]).sort((a, c) => a - c)[Math.floor(bs.length / 2)] / Math.min(1, 1400 / Math.max(16, Math.round(area.w * video.videoWidth)))) : st.rowH;
        st.ms.total = Math.round(performance.now() - t0);
        const nowT = Date.now(); evs.forEach(e => { if (e.a) localSaw[e.a + '>' + e.v] = nowT; });
        // AI as the main reader: the local reader only confirms what the AI says, unless the AI has stopped answering
        const aiMain = st.ai === 'main' && !st.aiErr && (!st.aiOk || nowT - st.aiOk < 15000 || st.aiBusy);
        track(evs).forEach(e => { if (!aiMain) take(e); });
        if (st.ai === 'main') rs.forEach(r => { if (r.b && (r.ev || norm(r.text).length >= 4)) aiRead(r.b); });   // every new row (the same row is sent once)
        else if (st.ai) rs.forEach(r => { const sure = r.ev && r.ev.a && !r.ev.amb && Math.min(r.ev.sa, r.ev.sv) >= SURE; if (!sure && norm(r.text).length >= 5 && r.b) aiRead(r.b); });      // only rows the local reader is not sure about
        const pv = document.createElement('canvas'); pv.width = iw; pv.height = ih; const px = pv.getContext('2d'), im = px.createImageData(iw, ih);
        for (let j = 0; j < iw * ih; j++) { im.data[j * 4] = im.data[j * 4 + 1] = im.data[j * 4 + 2] = 255 - ink[j]; im.data[j * 4 + 3] = 255; }
        px.putImageData(im, 0, 0); st.prev = pv.toDataURL('image/png'); st.frames++;
        st.fps = Math.round(1000 / (performance.now() - t0) * 10) / 10;
        status();
      }
    } catch (e) { st.err = e.message; status(); }
    st.busy = false;
  }
  function status() {
    const el = document.getElementById('akStat'); if (el) el.innerHTML = statHtml();
    const im = document.getElementById('akPrev'); if (im && st.prev) im.src = st.prev;
  }
  function qualityHtml() {
    const q = quality(); if (q === null) return '';
    const lvl = q >= .85 ? ['🟢', 'yaxshi'] : q >= .6 ? ['🟡', 'o\'rtacha'] : ['🔴', 'past'];
    const tips = [];
    if (st.rowH && st.rowH < 14) tips.push('yozuv juda mayda: ekranni kattaroq (1080p) ulang yoki joyni qatorlarga torroq belgilang');
    if (q < .6) tips.push('tasvir xira yoki joy noto\'g\'ri: joyni qayta belgilang, tiniqroq tasvir bering');
    return `<br><small>Sifat: ${lvl[0]} ${lvl[1]} (${Math.round(q * 100)}%) · qator balandligi ${st.rowH || '?'} px${tips.length ? ' — ' + tips.join('; ') : ''}</small>`;
  }
  const statHtml = () => st.note ? `⏳ ${esc(st.note)}` : st.err ? `<b class="bad">⚠ ${esc(st.err)}</b>` : st.on
    ? `🟢 O'qilyapti · ${st.fps} kadr/s${qualityHtml()}<br><small>${esc(st.raw.slice(0, 200)) || '— hozir yozuv yo\'q —'}</small>` : '⚪ O\'chiq';

  async function start() {
    st.err = '';
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
    } catch (e) { st.err = 'Ekran tanlanmadi'; AdminAPI.render(); return; }
    video = document.createElement('video'); video.muted = true; video.srcObject = stream; await video.play().catch(() => {});
    stream.getVideoTracks()[0].addEventListener('ended', stop);
    st.on = true; st.note = 'O\'quvchi yuklanmoqda (bir marta, ~5 MB)…'; AdminAPI.render();
    try {
      if (!window.Tesseract) await loadScript(TESS);
      if (!worker) {
        // several readers share the rows (about one per spare processor core); dictionaries are off: nicknames are not words
        const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)), sch = Tesseract.createScheduler();
        const cyr = AdminAPI.roster().some(r => /[а-яё]/i.test(r.name + r.tag + (r.nick || '')));
        for (let i = 0; i < n; i++) {
          const w = await Tesseract.createWorker(cyr ? ['eng', 'rus'] : ['eng'], 1, {}, { load_system_dawg: '0', load_freq_dawg: '0' });
          await w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE }); sch.addWorker(w);
        }
        worker = sch;
      }
      st.note = '';
    } catch (e) { st.note = ''; st.err = 'O\'quvchi yuklanmadi: internetni tekshiring'; stop(); return; }
    clearInterval(timer); timer = setInterval(tick, 350); AdminAPI.render();
  }
  function stop() {
    st.on = false; clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video = null;
    Object.keys(seen).forEach(k => delete seen[k]); AdminAPI.render();
  }

  /* ---------- choosing the kill-feed area on a still of the screen ---------- */
  function pickArea() {
    if (!video || !video.videoWidth) return alert('Avval ekranni ulang');
    const W = video.videoWidth, H = video.videoHeight, c = document.createElement('canvas');
    c.width = W; c.height = H; c.getContext('2d').drawImage(video, 0, 0);
    const box = document.createElement('div'); box.className = 'akpick';
    box.innerHTML = `<div class="in"><p><b>Kill yozuvlari chiqadigan joyni sichqoncha bilan belgilang</b> (bir nechta qator sig'sin), keyin "Saqlash".</p><div class="pic"><img src="${c.toDataURL('image/jpeg', .8)}"><i class="sel"></i></div><div class="row"><button class="pri" data-akp="save">Saqlash</button><button data-akp="cancel">Bekor</button></div></div>`;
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
      if (k === 'save' && a.w > .02 && a.h > .02) { area = a; put('area', area); }
      box.remove(); AdminAPI.render();
    });
    show();
  }

  /* ---------- panel ---------- */
  function html() {
    const lbl = AdminAPI.label;
    const pend = st.pend.map(p => {
      const kind = AdminAPI.kind(p.a, p.v);
      const alts = (p.alts || []).map((x, i) => { const kk = AdminAPI.kind(x.a, x.v); return kk ? `<div class="akp alt"><span>yoki: ${x.a ? esc(lbl(x.a)) : '<i>Zona</i>'} <b class="${kk === 'kill' ? 'k' : 'n'}">${kk === 'kill' ? '☠' : 'N'}</b> ${esc(lbl(x.v))}</span><button data-ak="oka" data-id="${p.id}" data-i="${i}">✔</button></div>` : ''; }).join('');
      return `<div class="akp"><span>${p.a ? esc(lbl(p.a)) : '<i>Zona / ?</i>'} <b class="${kind === 'kill' ? 'k' : 'n'}">${kind === 'kill' ? '☠' : kind === 'knock' ? 'N' : '–'}</b> ${esc(lbl(p.v))}${p.why ? ` <small class="hint" style="margin:0">(${esc(p.why)})</small>` : ''}</span>${kind ? `<button class="pri" data-ak="ok" data-id="${p.id}">✔</button>` : ''}<button data-ak="no" data-id="${p.id}">✕</button></div>${alts}`;
    }).join('');
    return `<div class="box ak"><h3>🤖 Avto-kill (ekrandan o'qish)</h3>
      <div class="row">${st.on ? '<button data-ak="stop">⏹ To\'xtatish</button>' : '<button class="pri" data-ak="start" style="flex:1">🖥 Ekranni ulash</button>'}<button data-ak="area" ${st.on ? '' : 'disabled'}>▭ Joyni belgilash</button></div>
      <div class="row"><button class="${st.mode === 'confirm' ? 'on' : ''}" data-ak="mode" data-v="confirm">✋ Tasdiqlab</button><button class="${st.mode === 'auto' ? 'on' : ''}" data-ak="mode" data-v="auto">⚡ To'liq avto</button></div>
      <div class="row"><button class="${!st.ai ? 'on' : ''}" data-ak="ai" data-v="" title="Faqat kompyuterdagi o'quvchi">AI o'chiq</button><button class="${st.ai === 'help' ? 'on' : ''}" data-ak="ai" data-v="help" title="Kompyuter tushunmagan qatorlarni Claude o'qiydi (arzon)">🧠 Yordamchi</button><button class="${st.ai === 'main' ? 'on' : ''}" data-ak="ai" data-v="main" title="Har bir yangi qatorni Claude o'qiydi, kompyuter tasdiqlaydi (eng aniq)">🧠 Asosiy (aniq)</button></div>
      ${get(costKey(), 0) || (st.ai && st.aiN) ? `<p class="hint" style="margin:2px 0">${st.aiN ? `AI bugun ${st.aiN} qator o'qidi. ` : ''}${get(costKey(), 0) ? `Bugungi xarajat (shu qurilmada): ≈ $${get(costKey(), 0).toFixed(3)}` : ''}</p>` : ''}
      ${st.aiErr ? `<p class="hint bad" style="margin:2px 0">⚠ ${esc(st.aiErr)}</p>` : ''}
      <div id="akStat" class="hint" style="margin:4px 0">${statHtml()}</div>
      ${st.on ? `<img id="akPrev" class="akprev" src="${st.prev || ''}" alt="">` : ''}
      ${pend ? `<div class="akl">${pend}</div><div class="row"><button data-ak="okAll" class="pri">✔ Hammasini tasdiqlash</button><button data-ak="noAll">✕ Hammasini rad</button></div>` : ''}
      ${st.recent.length ? `<div class="akl">${st.recent.map(r => `<div class="akp"><span>${esc(r.txt)}</span></div>`).join('')}</div>` : ''}
      ${st.on ? '' : '<p class="hint">Observer ekranini (yoki OBS proyektorini) tanlang, keyin kill yozuvlari chiqadigan joyni belgilang. Nok yoki kill o\'yin qoidasidan aniqlanadi. Xato bo\'lsa "Oxirgi harakatlar"dan tuzating.</p>'}</div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ak]'); if (!b) return;
    const k = b.dataset.ak, id = b.dataset.id;
    if (k === 'start') start();
    else if (k === 'stop') stop();
    else if (k === 'area') pickArea();
    else if (k === 'ai') { st.ai = b.dataset.v || false; st.aiErr = ''; put('ai', st.ai); AdminAPI.render(); }
    else if (k === 'mode') { st.mode = b.dataset.v; put('mode', st.mode); AdminAPI.render(); }
    else if (k === 'oka') { const p = st.pend.find(x => x.id === id), x = p && p.alts[+b.dataset.i]; st.pend = st.pend.filter(y => y.id !== id); if (x) AdminAPI.event(x.a, x.v); AdminAPI.render(); }
    else if (k === 'ok' || k === 'no') { const p = st.pend.find(x => x.id === id); st.pend = st.pend.filter(x => x.id !== id); if (k === 'ok' && p) AdminAPI.event(p.a, p.v); AdminAPI.render(); }
    else if (k === 'okAll') { const l = st.pend; st.pend = []; l.forEach(p => AdminAPI.event(p.a, p.v)); AdminAPI.render(); }
    else if (k === 'noAll') { st.pend = []; AdminAPI.render(); }
  });
  return { html, _parse: line => { buildKeys(); return parse(line); }, _norm: norm, _pend: () => st.pend.flatMap(p => [{ a: p.a, v: p.v }].concat((p.alts || []).map(x => ({ a: x.a, v: x.v })))), _quality: quality, _ms: () => st.ms, _ai: row => { buildKeys(); return aiApply(row); } };
})();
