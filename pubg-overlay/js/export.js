/* Draws a result picture (1920x1080 PNG) for social media, in the look of the stream scene (red or winter).
   The very same file runs in the Telegram bot (Node): there `Exporter.env` is replaced (canvas, image loader, fonts). */
const Exporter = (() => {
  const env = {
    canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
    load: src => new Promise(res => {
      if (!src) return res(null);
      const im = new Image();
      if (!/^data:/.test(src)) im.crossOrigin = 'anonymous';
      im.onload = () => res(im); im.onerror = () => res(null);
      im.src = src;
    }),
    fonts: list => Promise.all(list.map(f => document.fonts.load(f))).catch(() => { /* fall back to system fonts */ }),
    blob: cv => new Promise(res => { try { cv.toBlob(res, 'image/png'); } catch (e) { res(null); } })
  };
  const load = src => env.load(src);
  /* colours of the liquid artwork: red, and its gold and neon versions */
  const PAL = {
    red: { a: '#ff4a5e', b: '#d0142c', c: '#810c1b', d: '#4c0610', e: 'rgba(120,10,25,.75)', f: 'rgba(224,24,48,.55)', f0: 'rgba(224,24,48,0)', s: '#ffd0d6', h: '#ffb9c1' },
    gold: { ink: '#221502', bar: ['#ffe7a0', '#e8b440', '#b77c12'], a: '#ffe08a', b: '#c98f1e', c: '#7a4f08', d: '#3b2604', e: 'rgba(120,80,10,.75)', f: 'rgba(230,165,40,.5)', f0: 'rgba(230,165,40,0)', s: '#ffe7b0', h: '#ffe08a' },
    neon: { a: '#38d8ff', b: '#7a3df0', c: '#c01fa6', d: '#1b0a4a', e: 'rgba(70,20,140,.75)', f: 'rgba(110,60,255,.5)', f0: 'rgba(110,60,255,0)', s: '#bdf6ff', h: '#9ff3ff' }
  };
  let P = PAL.red;
  const art = (theme, name) => theme === 'gold' || theme === 'neon' ? `img/${theme}/${name}.webp` : 'img/' + name + (/^bg/.test(name) ? '.webp' : '.png');
  const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif", NAMEF = "'Saira Extra Condensed', 'Barlow Condensed', 'Arial Narrow', sans-serif", SLAB = "'Alfa Slab One', Rockwell, Georgia, serif";
  function contain(c, im, x, y, w, h) {
    if (!im) return;
    const iw = im.naturalWidth || im.width || w, ih = im.naturalHeight || im.height || h;
    const s = Math.min(w / iw, h / ih), dw = iw * s, dh = ih * s;
    c.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  function coverTop(c, im, x, y, w, h) {                       // like object-fit: cover; object-position: top
    const iw = im.naturalWidth || im.width || w, ih = im.naturalHeight || im.height || h, s = Math.max(w / iw, h / ih);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();      // clip instead of a source rectangle: works for SVG too
    c.drawImage(im, x + (w - iw * s) / 2, y, iw * s, ih * s);
    c.restore();
  }
  let ink = null;                                                       // set while a row on the bright gold bar is written: dark letters, no shadow
  function text(c, str, x, y, font, align, color, maxW) {
    if (ink) { c.save(); c.shadowColor = 'transparent'; const k = ink; ink = null; text(c, str, x, y, font, align, k, maxW); ink = k; c.restore(); c.font = font; return; }
    c.font = font; c.textAlign = align || 'left'; c.fillStyle = color || '#fff'; c.textBaseline = 'middle';
    if (maxW) c.fillText(str, x, y, maxW); else c.fillText(str, x, y);
  }

  /* Liquid band like on the stream: glossy red body with hanging drips and falling drops */
  function liquid(c, x, y, w, h, seed, W) {
    let k = seed >>> 0 || 7; const rnd = () => (k = (Math.imul(k, 1103515245) + 12345) >>> 0) / 4294967296;
    const r = Math.min(10, h / 2);
    const body = () => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const g = c.createLinearGradient(0, y, 0, y + h);
    if (W) { g.addColorStop(0, '#8fd3ff'); g.addColorStop(.46, '#2a78c8'); g.addColorStop(1, '#123c6e'); } else { g.addColorStop(0, P.bar ? P.bar[0] : P.a); g.addColorStop(.46, P.bar ? P.bar[1] : P.b); g.addColorStop(1, P.bar ? P.bar[2] : P.c); }
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
    c.fillStyle = g; body(); c.fill(); c.shadowColor = 'transparent';
    // drips: a neck that widens into a rounded tip, plus a separate falling drop
    const n = W ? 0 : Math.max(3, Math.round(w / 110));   // winter: a clean ice bar, no drips
    for (let i = 0; i < n; i++) {
      const cx = x + w * (.07 + .86 * (i + .15 + rnd() * .7) / n), dw = 10 + rnd() * 9, dh = 12 + rnd() * 22, top = y + h - 3;
      const dg = c.createLinearGradient(cx - dw / 2, 0, cx + dw / 2, 0); dg.addColorStop(0, P.c); dg.addColorStop(.4, P.b); dg.addColorStop(1, P.d);
      c.fillStyle = dg; c.beginPath();
      c.moveTo(cx - dw * .9, top); c.quadraticCurveTo(cx - dw * .35, top + 2, cx - dw * .32, top + dh * .55);
      c.quadraticCurveTo(cx - dw * .52, top + dh, cx, top + dh); c.quadraticCurveTo(cx + dw * .52, top + dh, cx + dw * .32, top + dh * .55);
      c.quadraticCurveTo(cx + dw * .35, top + 2, cx + dw * .9, top); c.closePath(); c.fill();
      if (rnd() > .45) { const dy = top + dh + 6 + rnd() * 16, rr = dw * .3; const rg = c.createRadialGradient(cx - rr * .3, dy - rr * .3, 1, cx, dy, rr * 1.2); rg.addColorStop(0, P.a); rg.addColorStop(1, P.d); c.fillStyle = rg; c.beginPath(); c.ellipse(cx, dy, rr, rr * 1.2, 0, 0, Math.PI * 2); c.fill(); }
    }
    // gloss + sheen
    const gl = c.createLinearGradient(0, y, 0, y + h * .5); gl.addColorStop(0, 'rgba(255,255,255,.5)'); gl.addColorStop(1, 'rgba(255,255,255,.04)');
    c.fillStyle = gl; c.beginPath(); c.roundRect ? c.roundRect(x + w * .025, y + 3, w * .95, h * .44, h * .22) : c.rect(x + w * .025, y + 3, w * .95, h * .44); c.fill();
    const sh = c.createLinearGradient(x + w * .55, 0, x + w * .8, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.2)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sh; body(); c.fill();
    c.restore();
  }

  async function ranking(o) {
    P = PAL[o.theme] || PAL.red;
    if (o.winter && !o.bg) return winter(o);
    await env.fonts([`82px ${SLAB}`, `600 30px ${FONT}`, `700 40px ${FONT}`, `800 40px ${FONT}`, `700 40px ${NAMEF}`]);
    const cv = env.canvas(1920, 1080);
    const c = cv.getContext('2d');
    const own = !!o.bg, W = !!o.winter;
    const [bg, ribbon, brand, hflag, hlogo] = await Promise.all([load(o.bg || (W ? 'img/winter/bg-blur2.webp' : art(o.theme, 'bg-rank'))), load(own || W ? '' : art(o.theme, 'ribbon')), load(o.brand.logo), load(o.hero.flag), load(o.hero.logo)]);
    const phs = o.hero.photos.slice(0, 5).map(p => typeof p === 'string' ? { src: p, def: false } : p);
    const photos = (await Promise.all(phs.map(p => load(p.src)))).map((im, i) => im && { im, def: phs[i].def }).filter(Boolean);
    const sponsors = (await Promise.all(o.sponsors.slice(0, 6).map(load))).filter(Boolean);
    const rowImgs = await Promise.all(o.rows.map(r => Promise.all([load(r.flag), load(r.logo)])));

    c.fillStyle = '#1b1b20'; c.fillRect(0, 0, 1920, 1080);
    if (bg) c.drawImage(bg, 0, 0, 1920, 1080);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 4;

    // brand (position / size / name from the settings)
    const B = Object.assign({ pos: 'tr', size: 'm', name: true }, o.brand), bname = B.name ? o.brand.title : '';
    const SZ = { s: [190, 70, 20], m: [250, 104, 25], l: [300, 140, 30] }[B.size] || [250, 104, 25];
    const fitImg = (im, mw, mh) => { if (!im) return [0, 0]; const iw = im.naturalWidth || im.width || mw, ih = im.naturalHeight || im.height || mh, k = Math.min(mw / iw, mh / ih); return [iw * k, ih * k]; };
    if (B.pos === 'tr' || B.pos === 'tl') {
      const cx = B.pos === 'tr' ? 1600 : 300, [w, h] = fitImg(brand, SZ[0], SZ[1]);
      const total = h + (bname ? (h ? 8 : 0) + SZ[2] : 0); let y = 30 + Math.max(0, (128 - total) / 2);
      if (brand) { c.drawImage(brand, cx - w / 2, y, w, h); y += h + 8; }
      if (bname) text(c, bname.toUpperCase(), cx, y + SZ[2] / 2, `800 ${SZ[2]}px ${FONT}`, 'center', '#fff', SZ[0]);
    } else if (B.pos === 'top') {
      const [w, h] = fitImg(brand, 360, SZ[1] * .62); c.font = `800 ${SZ[2] + 4}px ${FONT}`;
      const tw = bname ? Math.min(600, c.measureText(bname.toUpperCase()).width) : 0, gap = brand && bname ? 16 : 0;
      let x = 960 - (w + gap + tw) / 2; const cy = 18 + Math.max(h, SZ[2] + 4) / 2;
      if (brand) { c.drawImage(brand, x, cy - h / 2, w, h); x += w + gap; }
      if (bname) text(c, bname.toUpperCase(), x, cy, `800 ${SZ[2] + 4}px ${FONT}`, 'left', '#fff', 600);
    }
    // title (moves down under a logo placed at the top centre)
    const corner = B.pos === 'tr' || B.pos === 'tl', topBrand = B.pos === 'top';
    const size = topBrand ? 58 : Math.min(70, Math.floor((corner ? 800 : 1240) / (o.title.length * .8)));
    const ty = topBrand ? 150 : 88;
    text(c, o.title, 960, ty, `${size}px ${SLAB}`, 'center');
    text(c, o.sub.filter(Boolean).join('  ▪  ').split('').join(' '), 960, ty + (topBrand ? 50 : 62), `600 ${topBrand ? 26 : 30}px ${FONT}`, 'center', '#fff', corner ? 820 : 1300);

    // leading team
    const hx = 174, hy = 242, hw = 862, hh = 657;
    if (own) { c.shadowColor = 'transparent'; const g = c.createLinearGradient(0, hy, 0, hy + hh); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(1, W ? 'rgba(18,60,110,.75)' : P.e); c.fillStyle = g; c.fillRect(hx, hy, hw, hh); c.shadowColor = 'rgba(0,0,0,.55)'; }
    c.save(); c.beginPath(); c.rect(hx, hy, hw, hh); c.clip();
    if (photos.length) {
      const n = photos.length, mid = Math.floor((n - 1) / 2), w = hw * (n === 1 ? .52 : .30), step = w * .70, total = step * (n - 1) + w, x0 = hx + (hw - total) / 2;
      const order = photos.map((p, i) => i).sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid));   // centre drawn last = in front
      order.forEach(i => { const h = hh * (1 - Math.abs(i - mid) * .09), p = photos[i];
        if (p.def) { const s = Math.min(w * 1.25 / p.im.width, h / p.im.height), dw = p.im.width * s, dh = p.im.height * s; c.drawImage(p.im, x0 + i * step + (w - dw) / 2, hy + hh - dh, dw, dh); }
        else coverTop(c, p.im, x0 + i * step, hy + hh - h, w, h); });
    } else if (hlogo) contain(c, hlogo, hx + hw * .2, hy + 40, hw * .6, hh * .62);
    else if (o.hero.tag) {
      const pnl = await load(art(o.theme, 'panel'));
      if (pnl) c.drawImage(pnl, hx + hw / 2 - 190, hy + 40, 380, 300);
      text(c, String(o.hero.tag).toUpperCase(), hx + hw / 2, hy + 192, `800 120px ${FONT}`, 'center', '#fff', 320);
    }
    c.restore();
    if (ribbon) c.drawImage(ribbon, 315, 705, 605, 213);
    else { const g = c.createLinearGradient(315, 0, 920, 0); if (W) { g.addColorStop(0, '#8fd3ff'); g.addColorStop(.4, '#2a78c8'); g.addColorStop(1, '#123c6e'); } else { g.addColorStop(0, P.a); g.addColorStop(.4, P.b); g.addColorStop(1, P.c); } c.fillStyle = g; c.fillRect(330, 752, 580, 110); }
    // "#1 | flag NAME" centred on the ribbon
    c.font = `700 54px ${NAMEF}`; const nameW = Math.min(360, c.measureText(o.hero.name.toUpperCase()).width);
    const tot = 96 + 24 + (hflag ? 60 + 18 : 0) + nameW; let x = 618 - tot / 2;
    const rl = '#' + (o.hero.rank || 1); text(c, rl, x, 810, `800 70px ${FONT}`); x += 96;
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x, 772, 2, 76); x += 24;
    if (hflag) { c.drawImage(hflag, x, 790, 60, 40); x += 78; }
    text(c, o.hero.name.toUpperCase(), x, 812, `700 54px ${NAMEF}`, 'left', '#fff', 360);

    // table
    const tx = 1085, tw = 653, n = o.rows.length, th = Math.max(18, Math.min(62, Math.floor(574 / (n + (o.note ? 2 : 1) + .45))));
    const col = { mv: tx + 13, rk: tx + 59, fl: tx + 114, lg: tx + 160, nm: tx + 194, c: [tw - 262, tw - 188, tw - 116, tw - 44].map(v => tx + v) }, nameMax = tw - 262 - 40 - 194;
    let y = 298 + Math.min(th, 44) / 2;
    const hf = `700 16px ${FONT}`;
    text(c, 'RANK', col.rk, y, hf, 'center'); text(c, o.nameHead || 'TEAMS', col.nm, y, hf);
    (o.heads || ['WWCD', 'PLACE PTS.', 'ELIMS.', 'TOTAL PTS.']).forEach((h, i) => text(c, h, col.c[i], y, hf, 'center'));
    y += Math.min(th, 44) / 2;
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(tx, y - 1, tw, 2);
    if (o.note) { text(c, o.note.split('').join(' '), tx + tw / 2, y + th / 2, `700 ${Math.round(th * .42)}px ${FONT}`, 'center', '#ffd24a'); y += th; }
    const fs = Math.round(th * .62);
    o.rows.forEach((r, i) => {
      const cy = y + th / 2, [fl, lg] = rowImgs[i];
      if (i === 0 && o.first !== false) liquid(c, tx - 4, y + 2, tw + 8, th - 4, 12345 + n, W);
      if (r.mark && (i > 0 || o.first === false)) { c.save(); c.shadowColor = 'transparent'; c.fillStyle = r.mark === 'champ' ? 'rgba(255,210,74,.28)' : 'rgba(255,210,74,.13)'; c.fillRect(tx, y + 1, tw, th - 2); c.restore(); }
      if (r.mv !== null) {
        c.save(); c.shadowColor = 'transparent';
        if (r.mv > 0) { c.fillStyle = P.a; c.beginPath(); c.moveTo(col.mv - 8, cy + 6); c.lineTo(col.mv + 8, cy + 6); c.lineTo(col.mv, cy - 7); c.fill(); }
        else if (r.mv < 0) { c.fillStyle = '#9aa0aa'; c.beginPath(); c.moveTo(col.mv - 8, cy - 6); c.lineTo(col.mv + 8, cy - 6); c.lineTo(col.mv, cy + 7); c.fill(); }
        else { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(col.mv - 8, cy - 1, 16, 3); }
        c.restore();
      }
      if (i === 0 && o.first !== false && !W) ink = P.ink || null;
      text(c, '#' + r.rank, col.rk, cy, `800 ${fs}px ${FONT}`, 'center');
      const fw = Math.min(38, th * .66), fh = fw * .66, ls = Math.min(44, th - 10);
      if (fl) c.drawImage(fl, col.fl - fw / 2, cy - fh / 2, fw, fh);
      if (lg) contain(c, lg, col.lg - ls / 2, cy - ls / 2, ls, ls);
      const nm = String(r.name || r.tag).toUpperCase() + (r.mark === 'champ' ? '  ★' : '');
      let nf = fs; c.font = `700 ${nf}px ${NAMEF}`; while (nf > fs * .7 && c.measureText(nm).width > nameMax) { nf -= 1; c.font = `700 ${nf}px ${NAMEF}`; }
      text(c, nm, col.nm, cy + 1, `700 ${nf}px ${NAMEF}`, 'left', r.mark && (i > 0 || o.first === false) ? '#ffd24a' : '#fff', nameMax);
      r.cols.forEach((v, k) => text(c, String(v), col.c[k], cy + 1, `${k === 3 ? 800 : 700} ${fs}px ${FONT}`, 'center'));
      ink = null;
      if ((i > 0 || o.first === false) && i < n - 1) { c.save(); c.shadowColor = 'transparent'; c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(tx, y + th - 1, tw, 1); c.restore(); }
      y += th + (i === 0 && o.first !== false ? Math.round(th * .45) : 0);
    });

    // sponsors
    if (B.pos === 'bottom' && (brand || bname)) sponsors.unshift(brand || null);   // brand leads the sponsor strip
    if (sponsors.length) {
      const sh = 46, gap = 44, ws = sponsors.map(s => s ? Math.min(220, (s.naturalWidth || s.width) * sh / (s.naturalHeight || s.height)) : 0);
      let sx = 967 - (ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1)) / 2;
      sponsors.forEach((s, i) => {
        if (s) contain(c, s, sx, 1008 - sh / 2, ws[i], sh);
        sx += ws[i] + gap;
        if (i === 0 && B.pos === 'bottom' && bname) { c.font = `800 22px ${FONT}`; const tw = c.measureText(bname.toUpperCase()).width; text(c, bname.toUpperCase(), sx - gap + 12, 1008, `800 22px ${FONT}`); sx += tw + 12; }
      });
    }
    return env.blob(cv);
  }

  /* ---------- winter: ice frames, group photo on the left, one or two columns of teams ---------- */
  /* like CSS border-image: s = source slices, d = drawn border widths, both [top, right, bottom, left] */
  function nine(c, im, x, y, w, h, s, d) {
    if (!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const sx = [0, s[3], iw - s[1], iw], sy = [0, s[0], ih - s[2], ih], dx = [x, x + d[3], x + w - d[1], x + w], dy = [y, y + d[0], y + h - d[2], y + h];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
      const sw = sx[q + 1] - sx[q], sh = sy[r + 1] - sy[r], dw = dx[q + 1] - dx[q], dh = dy[r + 1] - dy[r];
      if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c.drawImage(im, sx[q], sy[r], sw, sh, dx[q], dy[r], dw + (q < 2 ? .5 : 0), dh + (r < 2 ? .5 : 0));
    }
  }
  /* biggest font size (down to `min`) at which the text fits */
  function fitText(c, str, weight, family, size, min, maxW) {
    let f = size; c.font = `${weight} ${f}px ${family}`;
    while (f > min && c.measureText(str).width > maxW) { f -= 1; c.font = `${weight} ${f}px ${family}`; }
    return c.font;
  }
  const noShadow = c => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };
  const shadow = (c, blur, dy, col) => { c.shadowColor = col || 'rgba(0,0,0,.6)'; c.shadowBlur = blur; c.shadowOffsetY = dy; };
  async function winter(o) {
    const CIN = `'Cinzel Decorative', ${SLAB}`, I = 'img/winter/';
    await env.fonts([`900 80px ${CIN}`, `600 30px ${FONT}`, `700 40px ${FONT}`, `800 40px ${FONT}`, `700 40px ${NAMEF}`]);
    const cv = env.canvas(1920, 1080), c = cv.getContext('2d');
    const [bg, frame, plate, ice, dragon, tile, brand, hflag, hlogo] = await Promise.all([load(I + 'bg-blur2.webp'), load(I + 'stpw.webp'), load(I + 'plate.webp'), load(I + 'icicles2.webp'), load(I + 'dragon.webp'), load(I + 'tile.webp'), load(o.brand.logo), load(o.hero.flag), load(o.hero.logo)]);
    const phs = o.hero.photos.slice(0, 5).map(p => typeof p === 'string' ? { src: p, def: false } : p);
    const photos = (await Promise.all(phs.map(p => load(p.src)))).map((im, i) => im && { im, def: phs[i].def }).filter(Boolean);
    const sponsors = (await Promise.all(o.sponsors.slice(0, 6).map(load))).filter(Boolean);
    const rowImgs = await Promise.all(o.rows.map(r => Promise.all([load(r.flag), load(r.logo)])));
    c.fillStyle = '#0b1f3c'; c.fillRect(0, 0, 1920, 1080);
    if (bg) c.drawImage(bg, 0, 0, 1920, 1080);
    // light snow (the same dots every time)
    let k = 77; const rnd = () => (k = (Math.imul(k, 1103515245) + 12345) >>> 0) / 4294967296;
    c.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 90; i++) { const x = rnd() * 1920, y = rnd() * 1080, r = 1 + rnd() * 2.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    if (dragon) { shadow(c, 22, 0, 'rgba(120,210,255,.6)'); contain(c, dragon, 1540, 4, 372, 200); noShadow(c); }

    // tournament logo + name: top-left (the dragon owns the right corner), or in the sponsor strip
    const B = Object.assign({ pos: 'tr', size: 'm', name: true }, o.brand), bname = B.name ? String(o.brand.title || '').toUpperCase() : '';
    if (B.pos !== 'none' && B.pos !== 'bottom') {
      const bh = { s: 70, m: 96, l: 124 }[B.size] || 96;
      if (brand) contain(c, brand, 60, 26, 250, bname ? bh : bh + 30);
      if (bname) { shadow(c, 8, 2); fitText(c, bname, 800, FONT, 26, 14, 330); const f = c.font; text(c, bname, brand ? 185 : 70, brand ? 26 + bh + 22 : 46, f, brand ? 'center' : 'left', '#fff', 330); noShadow(c); }
    }
    // title
    let ts = 82; const title = String(o.title).toUpperCase();
    c.font = `900 ${ts}px ${CIN}`; while (ts > 40 && c.measureText(title).width > 1080) { ts -= 2; c.font = `900 ${ts}px ${CIN}`; }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tg = c.createLinearGradient(0, 92 - ts * .45, 0, 92 + ts * .45); [[0, '#fff'], [.45, '#d7f3ff'], [.62, '#7cc7f0'], [1, '#eaf8ff']].forEach(q => tg.addColorStop(q[0], q[1]));
    shadow(c, 18, 0, 'rgba(120,210,255,.75)'); c.fillStyle = tg; c.fillText(title, 960, 92); shadow(c, 0, 3, '#0a1e38'); c.fillText(title, 960, 92); noShadow(c);
    text(c, o.sub.filter(Boolean).join('  ▪  ').split('').join(' '), 960, 166, `600 32px ${FONT}`, 'center', '#a8e6ff', 1100);

    // frames
    const n = o.rows.length, wide = n > 10, per = wide ? Math.ceil(n / 2) : n;
    const H = wide ? { x: 70, y: 228, w: 540 } : { x: 170, y: 228, w: 700 }, T = wide ? { x: 616, y: 228, w: 1240 } : { x: 880, y: 228, w: 870 };
    const S = [150, 80, 70, 80], D = [75, 40, 35, 40], bottom = 916;
    const th = Math.min(66, Math.floor((bottom - T.y - 75 - 60) / (per + (o.note ? 1 : 0)))), tH = Math.min(bottom - T.y, 75 + 22 + 14 + (per + (o.note ? 1 : 0)) * th + 34);
    const pane = (F, h) => { shadow(c, 22, 14, 'rgba(0,0,0,.5)'); nine(c, frame, F.x, F.y, F.w, h, S, D); noShadow(c); };
    pane(H, 740); pane(T, tH);
    // icicles under the table
    if (ice) { const iw = ice.naturalWidth || ice.width, ih = ice.naturalHeight || ice.height, h = 62, w = iw * h / ih; c.save(); c.beginPath(); c.rect(T.x + 14, T.y + tH - 5, T.w - 28, h); c.clip(); c.globalAlpha = .95; for (let x = T.x + 14; x < T.x + T.w; x += w) c.drawImage(ice, x, T.y + tH - 5, w + 1, h); c.restore(); }

    // the leading team: group photo (two in front, two behind), one big player, or the logo
    const ax = H.x + 26, ay = H.y + 84, aw = H.w - 52, ah = 590;
    const fig = (p, cx, base, maxW, h, fade) => {
      const iw = p.im.naturalWidth || p.im.width || 300, ih = p.im.naturalHeight || p.im.height || 400, s = Math.min(h / ih, maxW / iw), w = iw * s, hh = ih * s, x = cx - w / 2, y = base - hh;
      if (!fade) { shadow(c, 14, 4); c.drawImage(p.im, x, y, w, hh); noShadow(c); return; }
      const m = env.canvas(Math.ceil(w), Math.ceil(hh)), g = m.getContext('2d'); g.drawImage(p.im, 0, 0, w, hh);
      const gr = g.createLinearGradient(0, hh * .72, 0, hh); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, hh * .72, w, hh);
      c.drawImage(m, x, y);
    };
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    const base = ay + ah, X = f => ax + aw * f;
    if (photos.length === 1) fig(photos[0], X(.5), base, aw * .98, ah * .96);
    else if (photos.length) {
      const P = photos, back = P.slice(2);
      const bh = ah * (wide ? .56 : .64), fh = ah * (wide ? .56 : .64), bw = aw * .56;
      back.slice(0, 3).forEach((p, i, a) => fig(p, X(a.length === 1 ? .5 : .28 + .44 * i / (a.length - 1)), base - ah * .32, bw, bh, true));
      P.slice(0, 2).reverse().forEach((p, i) => fig(p, X(i ? .27 : .73), base, bw, fh));
    } else if (hlogo) contain(c, hlogo, ax + aw * .15, ay + 40, aw * .7, ah * .66);
    else text(c, String(o.hero.tag || '').toUpperCase(), X(.5), ay + ah * .42, `800 130px ${FONT}`, 'center', '#cfefff', aw * .8);
    c.restore();
    // ice plate: "#1 flag NAME"
    const px = H.x + 14, py = H.y + 672, pw = H.w - 28, ph = 104;
    shadow(c, 16, 10, 'rgba(0,0,0,.5)'); nine(c, plate, px, py, pw, ph, [0, 70, 0, 240], [0, 44, 0, 150]); noShadow(c);
    text(c, '#' + (o.hero.rank || 1), px + 75, py + ph / 2 + 2, `800 44px ${FONT}`, 'center', '#ffd24a', 84);
    let hx = px + 156; if (hflag) { c.drawImage(hflag, hx, py + 32, 60, 40); hx += 78; }
    const hn = String(o.hero.name).toUpperCase(); shadow(c, 8, 3); fitText(c, hn, 800, FONT, 54, 24, px + pw - 48 - hx); text(c, hn, hx, py + ph / 2 + 3, c.font, 'left', '#fff', px + pw - 48 - hx); noShadow(c);

    // table (one or two columns)
    const heads = o.heads || ['WWCD', 'PLACE PTS.', 'ELIMS.', 'TOTAL PTS.'], cols = wide ? 2 : 1, gap = 30, cw = (T.w - 88 - gap * (cols - 1)) / cols;
    const byTeam = !wide && o.rows.some(r => r.team), st = wide ? [218, 160, 100, 36] : byTeam ? [370, 224, 136, 44] : [300, 214, 126, 44], nameX = 172, nameW = cw - st[0] - nameX - (wide ? 30 : byTeam ? 104 : 36), y0 = T.y + 75 + 22, fs = Math.min(wide ? 34 : 38, Math.round(th * .58));
    // one size for all names; only the ones that still do not fit get smaller
    let nf = Math.round(fs * .98); c.font = `700 ${nf}px ${NAMEF}`;
    while (nf > fs * .74 && o.rows.some(r => c.measureText(String(r.name || r.tag).toUpperCase()).width > nameW)) { nf -= 1; c.font = `700 ${nf}px ${NAMEF}`; }
    for (let q = 0; q < cols; q++) {
      const x = T.x + 44 + q * (cw + gap), hy = T.y + 41, hf = `700 ${wide ? 14 : 17}px ${FONT}`;
      text(c, 'RANK', x + 56, hy, hf, 'center', '#ffd24a'); text(c, o.nameHead || 'TEAMS', x + nameX, hy, hf, 'left', '#ffd24a');
      heads.forEach((h, i) => text(c, h, x + cw - st[i], hy, hf, 'center', '#ffd24a'));
    }
    if (o.note) text(c, o.note.split('').join(' '), T.x + T.w / 2, y0 + th / 2, `700 26px ${FONT}`, 'center', '#ffd24a', T.w - 120);
    const top = y0 + (o.note ? th : 0);
    o.rows.forEach((r, i) => {
      const q = Math.floor(i / per), x = T.x + 44 + q * (cw + gap), lead = i === 0 && o.first !== false, y = top + (i % per) * th + (q === 0 && i > 0 && o.first !== false ? 12 : 0), cy = y + th / 2, [fl, lg] = rowImgs[i];
      if (lead) {
        const g = c.createLinearGradient(0, y + 3, 0, y + th - 4); g.addColorStop(0, 'rgba(190,232,255,.62)'); g.addColorStop(.48, 'rgba(70,140,210,.42)'); g.addColorStop(1, 'rgba(20,60,110,.35)');
        c.fillStyle = g; c.beginPath(); c.rect(x - 6, y + 3, cw + 12, th - 7); c.fill();
        if (ice) { const iw = ice.naturalWidth || ice.width, ih = ice.naturalHeight || ice.height, h = 20, w = iw * h / ih; c.save(); c.beginPath(); c.rect(x - 6, y + th - 6, cw + 12, h); c.clip(); for (let z = x - 6; z < x + cw + 6; z += w) c.drawImage(ice, z, y + th - 6, w + 1, h); c.restore(); }
      }
      const gold = r.mark && !lead;
      if (gold) { c.fillStyle = r.mark === 'champ' ? 'rgba(255,210,74,.28)' : 'rgba(255,210,74,.13)'; c.fillRect(x, y + 1, cw, th - 2); }
      if (r.mv !== null && r.mv !== undefined) {
        const ax2 = x + 10; c.beginPath();
        if (r.mv > 0) { c.fillStyle = '#6fc3ff'; c.moveTo(ax2 - 8, cy + 6); c.lineTo(ax2 + 8, cy + 6); c.lineTo(ax2, cy - 7); c.fill(); }
        else if (r.mv < 0) { c.fillStyle = '#9aa0aa'; c.moveTo(ax2 - 8, cy - 6); c.lineTo(ax2 + 8, cy - 6); c.lineTo(ax2, cy + 7); c.fill(); }
        else { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(ax2 - 8, cy - 1, 16, 3); }
      }
      shadow(c, 5, 2);
      text(c, '#' + r.rank, x + 80, cy + 1, `800 ${fs}px ${FONT}`, 'right', '#fff', 56);
      const fw = 34, fh = 22, ls = Math.min(38, th - 14);
      if (fl) c.drawImage(fl, x + 88, cy - fh / 2, fw, fh);
      if (lg) contain(c, lg, x + 128, cy - ls / 2, ls, ls);
      const nm = String(r.name || r.tag).toUpperCase() + (r.mark === 'champ' ? ' ★' : '');
      fitText(c, nm, 700, NAMEF, nf, 15, nameW); text(c, nm, x + nameX, cy + 1, c.font, 'left', gold ? '#ffd24a' : '#fff', nameW);
      r.cols.forEach((v, j) => {
        if (byTeam && !j) { const tn = String(r.team).toUpperCase(); fitText(c, tn, 700, NAMEF, Math.round(fs * .8), 14, 180); return text(c, tn, x + cw - st[0], cy + 1, c.font, 'center', '#cfefff', 180); }
        const cf = fitText(c, String(v), j === 3 ? 800 : 700, FONT, fs, 14, j === 0 ? 70 : 64); text(c, String(v), x + cw - st[j], cy + 1, cf, 'center', j === 3 ? '#fff' : '#eaf6ff');
      });
      noShadow(c);
      if (!lead && i % per < per - 1 && i < n - 1) { c.fillStyle = 'rgba(160,220,255,.2)'; c.fillRect(x, y + th - 1, cw, 1); }
    });

    // sponsors on a small ice panel
    const strip = B.pos === 'bottom' && brand ? [brand].concat(sponsors) : sponsors;
    if (strip.length) {
      const sh = 46, g = 34, ws = strip.map(s => Math.min(190, (s.naturalWidth || s.width) * sh / (s.naturalHeight || s.height))), sum = ws.reduce((a, b) => a + b, 0) + g * (ws.length - 1);
      let sx = 1236 - sum / 2; shadow(c, 14, 8, 'rgba(0,0,0,.5)'); nine(c, tile, sx - 34, 988, sum + 68, 78, [64, 64, 64, 64], [16, 16, 16, 16]); noShadow(c);
      strip.forEach((s, i) => { contain(c, s, sx, 1004, ws[i], sh); sx += ws[i] + g; });
    }
    return env.blob(cv);
  }
  /* A vertical 1080x1920 picture for Instagram / Telegram stories, from the same data as the wide one and with the same artwork.
     Instagram covers the top and bottom edges with its own buttons, so everything important stays between y=90 and y=1840. */
  async function story(o) {
    P = PAL[o.theme] || PAL.red;
    const W = !!o.winter, CIN = W ? `'Cinzel Decorative', ${SLAB}` : SLAB, I = 'img/winter/';
    await env.fonts([`900 80px 'Cinzel Decorative'`, `82px ${SLAB}`, `600 30px ${FONT}`, `800 40px ${FONT}`, `700 40px ${NAMEF}`]);
    const cv = env.canvas(1080, 1920), c = cv.getContext('2d'), rows = o.rows.slice(0, 16);
    const [bg, frame, plate, ice, dragon, brand, hflag, hlogo] = await Promise.all([load(o.bg || (W ? I + 'bg-blur.webp' : art(o.theme, 'bg-clean'))), load(W ? I + 'stpw.webp' : art(o.theme, 'panel')), load(W ? I + 'plate.webp' : art(o.theme, 'ribbon')),
      W ? load(I + 'icicles2.webp') : null, W ? load(I + 'dragon.webp') : null, load(o.brand.logo), load(o.hero.flag), load(o.hero.logo)]);
    const phs = (o.hero.photos || []).slice(0, 4).map(p => typeof p === 'string' ? { src: p, def: false } : p);
    const photos = (await Promise.all(phs.map(p => load(p.src)))).map((im, i) => im && { im, def: phs[i].def }).filter(Boolean);
    const sponsors = (await Promise.all(o.sponsors.slice(0, 5).map(load))).filter(Boolean);
    const imgs = await Promise.all(rows.map(r => Promise.all([load(r.flag), load(r.logo)])));
    const size = im => [im.naturalWidth || im.width, im.naturalHeight || im.height];

    // background: the liquid frame turned upright, or the ice mountain with the dragon in view
    c.fillStyle = W ? '#0b1f3c' : '#1b1b20'; c.fillRect(0, 0, 1080, 1920);
    if (bg && !W && !o.bg) { c.save(); c.translate(1080, 0); c.rotate(Math.PI / 2); c.drawImage(bg, 0, 0, 1920, 1080); c.drawImage(bg, 540, 740, 860, 130, 540, 880, 860, 130); c.restore(); }   // the second copy covers the empty sponsor bar of the wide artwork
    else if (bg) { const [iw, ih] = size(bg), k = Math.max(1080 / iw, 1920 / ih), fx = W && !o.bg ? .66 : .5; c.drawImage(bg, Math.min(0, Math.max(1080 - iw * k, 540 - iw * k * fx)), (1920 - ih * k) / 2, iw * k, ih * k); }
    const sh = c.createLinearGradient(0, 0, 0, 1920), dk = W ? '4,16,36' : '0,0,0';
    sh.addColorStop(0, `rgba(${dk},${W || o.bg ? .5 : .1})`); sh.addColorStop(.35, `rgba(${dk},.1)`); sh.addColorStop(1, `rgba(${dk},.45)`); c.fillStyle = sh; c.fillRect(0, 0, 1080, 1920);
    if (W) {
      let k = 77; const rnd = () => (k = (Math.imul(k, 1103515245) + 12345) >>> 0) / 4294967296;
      c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 130; i++) { const x = rnd() * 1080, y = rnd() * 1920, r = 1 + rnd() * 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    } else {                                                    // warm glow behind the leader
      const g = c.createRadialGradient(540, 560, 40, 540, 560, 520); g.addColorStop(0, P.f); g.addColorStop(1, P.f0); c.fillStyle = g; c.fillRect(0, 40, 1080, 1040);
    }

    // tournament, title
    const bname = o.brand.name !== false ? String(o.brand.title || '').toUpperCase() : '';
    shadow(c, 10, 3, 'rgba(0,0,0,.7)');
    if (brand) contain(c, brand, 390, 84, 300, bname ? 84 : 124);
    if (bname) { fitText(c, bname, 800, FONT, brand ? 32 : 44, 18, 760); text(c, bname, 540, brand ? 192 : 140, c.font, 'center', '#fff', 760); }
    noShadow(c);
    const title = String(o.title).toUpperCase(); let ts = 84; const tf = () => `${W ? '900 ' : ''}${ts}px ${CIN}`;
    c.font = tf(); while (ts > 40 && c.measureText(title).width > 900) { ts -= 2; c.font = tf(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (W) {
      const g = c.createLinearGradient(0, 262 - ts * .45, 0, 262 + ts * .45); [[0, '#fff'], [.45, '#d7f3ff'], [.62, '#7cc7f0'], [1, '#eaf8ff']].forEach(q => g.addColorStop(q[0], q[1]));
      shadow(c, 18, 0, 'rgba(120,210,255,.8)'); c.fillStyle = g; c.fillText(title, 540, 262); shadow(c, 0, 3, '#0a1e38'); c.fillText(title, 540, 262);
    } else { shadow(c, 20, 6, 'rgba(0,0,0,.7)'); c.fillStyle = '#fff'; c.fillText(title, 540, 262); }
    shadow(c, 8, 2, 'rgba(0,0,0,.8)'); text(c, o.sub.filter(Boolean).join('  ▪  '), 540, 334, `700 34px ${FONT}`, 'center', W ? '#a8e6ff' : P.s, 860); noShadow(c);

    // the leader stands behind the ribbon / ice plate
    const base = 772;
    if (W && dragon) { shadow(c, 26, 0, 'rgba(120,210,255,.6)'); c.globalAlpha = .9; contain(c, dragon, 90, 366, 900, 400); c.globalAlpha = 1; noShadow(c); }
    if (photos.length) {
      const n = photos.length, step = n === 1 ? 0 : Math.min(230, 700 / (n - 1)), mid = (n - 1) / 2;
      photos.map((p, i) => i).sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid)).forEach(i => {
        const p = photos[i], [iw, ih] = size(p.im), h = 400 - Math.abs(i - mid) * 26, x = 540 + (i - mid) * step;
        shadow(c, 18, 6, 'rgba(0,0,0,.6)');
        if (p.def) { const k = Math.min(h / ih, 340 / iw); c.drawImage(p.im, x - iw * k / 2, base - ih * k, iw * k, ih * k); }
        else { noShadow(c); const w = n === 1 ? 380 : 260; coverTop(c, p.im, x - w / 2, base - h, w, h); }
        noShadow(c);
      });
    } else if (hlogo) { shadow(c, 24, 6, 'rgba(0,0,0,.6)'); contain(c, hlogo, 340, 390, 400, 340); noShadow(c); }
    else { shadow(c, 18, 5, 'rgba(0,0,0,.6)'); text(c, String(o.hero.tag || o.hero.name || '').toUpperCase(), 540, 570, `800 190px ${FONT}`, 'center', '#fff', 800); noShadow(c); }
    const hn = String(o.hero.name).toUpperCase(), rl = '#' + (o.hero.rank || 1);
    if (W) {
      shadow(c, 18, 10, 'rgba(0,0,0,.55)'); nine(c, plate, 90, 690, 900, 136, [0, 70, 0, 240], [0, 52, 0, 190]); noShadow(c);
      text(c, rl, 185, 761, `800 60px ${FONT}`, 'center', '#ffd24a', 100);
      let x = 296; if (hflag) { c.drawImage(hflag, x, 736, 72, 48); x += 92; }
      shadow(c, 8, 3); fitText(c, hn, 800, FONT, 68, 28, 930 - x); text(c, hn, x, 762, c.font, 'left', '#fff', 930 - x); noShadow(c);
    } else {
      if (plate) { shadow(c, 20, 10, 'rgba(0,0,0,.6)'); c.drawImage(plate, 60, 640, 960, 250); noShadow(c); }
      fitText(c, hn, 800, FONT, 68, 30, 500); const nf = c.font, nw = Math.min(500, c.measureText(hn).width), all = 120 + (hflag ? 92 : 0) + nw; let x = 540 - all / 2;
      shadow(c, 10, 4, 'rgba(0,0,0,.6)'); text(c, rl, x, 762, `800 76px ${FONT}`, 'left', '#fff', 100); x += 120;
      if (hflag) { c.drawImage(hflag, x, 738, 72, 48); x += 92; }
      text(c, hn, x, 763, nf, 'left', '#fff', 500); noShadow(c);
    }

    // table inside the liquid / ice frame
    const n = Math.max(1, rows.length), ty = W ? 846 : 876, end = sponsors.length ? 1716 : 1826, S = W ? [150, 80, 70, 80] : [76, 44, 72, 44], D = W ? [75, 40, 35, 40] : [48, 30, 46, 30];
    const headH = W ? 84 : 66, foot = W ? 42 : 34, noteH = o.note ? 40 : 0, rh = Math.min(78, Math.floor((end - ty - headH - foot - noteH) / n)), th = headH + noteH + n * rh + foot;
    shadow(c, 24, 14, 'rgba(0,0,0,.6)'); nine(c, frame, 50, ty, 980, th, S, D); noShadow(c);
    if (ice) { const [iw, ih] = size(ice), h = 56, w = iw * h / ih; c.save(); c.beginPath(); c.rect(66, ty + th - 5, 948, h); c.clip(); for (let x = 66; x < 1014; x += w) c.drawImage(ice, x, ty + th - 5, w, h); c.restore(); }
    const heads = o.heads || ['WWCD', 'PLACE', 'ELIMS', 'TOTAL'], byTeam = rows.some(r => r.team), at = byTeam ? [630, 752, 852, 950] : [652, 758, 858, 952], fs = Math.min(42, Math.round(rh * .62)), hy = ty + (W ? 42 : 40);
    const short = h => ({ 'PLACE PTS.': 'PLACE', 'ELIMS.': 'ELIMS', 'TOTAL PTS.': 'TOTAL' }[h] || h), hc = W ? '#ffd24a' : P.h, nameX = 250, nameW = at[0] - (byTeam ? 78 : 48) - nameX;
    text(c, o.nameHead || 'TEAMS', nameX, hy, `700 24px ${FONT}`, 'left', hc); heads.forEach((h, i) => text(c, short(h), at[i], hy, `700 22px ${FONT}`, 'center', hc, 96));
    let y = ty + headH;
    if (o.note) { text(c, o.note, 540, y + 16, `700 26px ${FONT}`, 'center', '#ffd24a', 860); y += noteH; }
    rows.forEach((r, i) => {
      const cy = y + rh / 2, [fl, lg] = imgs[i], lead = i === 0 && o.first !== false;
      if (lead && !W) liquid(c, 78, y + 2, 924, rh - 5, 12345 + n, false);
      else if (lead) { const g = c.createLinearGradient(0, y, 0, y + rh); g.addColorStop(0, 'rgba(190,232,255,.7)'); g.addColorStop(.48, 'rgba(70,140,210,.5)'); g.addColorStop(1, 'rgba(20,60,110,.4)'); c.fillStyle = g; c.fillRect(88, y + 2, 904, rh - 5); }
      else { if (r.mark) { c.fillStyle = r.mark === 'champ' ? 'rgba(255,210,74,.28)' : 'rgba(255,210,74,.13)'; c.fillRect(88, y + 1, 904, rh - 2); }
        if (i < n - 1) { c.fillStyle = W ? 'rgba(160,220,255,.22)' : 'rgba(255,255,255,.13)'; c.fillRect(96, y + rh - 1, 888, 1); } }
      shadow(c, 5, 2, 'rgba(0,0,0,.6)');
      if (lead && !W) ink = P.ink || null;
      text(c, '#' + r.rank, 124, cy + 1, `800 ${fs}px ${FONT}`, 'center', '#fff', 64);
      if (fl) c.drawImage(fl, 160, cy - 12, 36, 24);
      if (lg) contain(c, lg, 204, cy - rh * .36, 38, rh * .72);
      const nm = String(r.name || r.tag).toUpperCase() + (r.mark === 'champ' ? ' ★' : '');
      fitText(c, nm, 700, NAMEF, fs, 17, nameW); text(c, nm, nameX, cy + 1, c.font, 'left', r.mark && !lead ? '#ffd24a' : '#fff', nameW);
      r.cols.forEach((v, j) => { const t = byTeam && !j ? String(r.team).toUpperCase() : String(v), mw = byTeam && !j ? 150 : 94; fitText(c, t, j === 3 ? 800 : 700, byTeam && !j ? NAMEF : FONT, byTeam && !j ? Math.round(fs * .72) : fs, 14, mw); text(c, t, at[j], cy + 1, c.font, 'center', byTeam && !j && W ? '#cfefff' : '#fff', mw); });
      ink = null; noShadow(c); y += rh;
    });
    if (sponsors.length) { const w = Math.min(230, 900 / sponsors.length), x0 = 540 - w * sponsors.length / 2; shadow(c, 12, 4, 'rgba(0,0,0,.6)'); sponsors.forEach((p, i) => contain(c, p, x0 + i * w + 12, 1768, w - 24, 76)); noShadow(c); }
    return env.blob(cv);
  }

  /* What to draw for a result picture, from the tournament data. `hist` holds the matches of the current stage only (U.stageHist).
     kind: 'overall' | 'match' | 'frag'; mid: one match (for 'match' without mid - the last one). Returns [{ name, opts }], one per page. */
  /* one player's own card (1080x1920): o = {theme, winter, bg, brand, sub, name, photo:{src, def}, team, tlogo, flag, rank, tiles:[[value, label] x4], best, sponsors} */
  async function player(o) {
    P = PAL[o.theme] || PAL.red;
    const W = !!o.winter, CIN = W ? `'Cinzel Decorative', ${SLAB}` : SLAB, I = 'img/winter/';
    await env.fonts([`900 80px 'Cinzel Decorative'`, `82px ${SLAB}`, `600 30px ${FONT}`, `800 40px ${FONT}`]);
    const cv = env.canvas(1080, 1920), c = cv.getContext('2d'), size = im => [im.naturalWidth || im.width, im.naturalHeight || im.height];
    const [bg, frame, plate, brand, photo, tlogo, flag] = await Promise.all([load(o.bg || (W ? I + 'bg-blur.webp' : art(o.theme, 'bg-clean'))), load(W ? I + 'stpw.webp' : art(o.theme, 'panel')), load(W ? I + 'plate.webp' : art(o.theme, 'ribbon')), load(o.brand.logo), load(o.photo.src), load(o.tlogo), load(o.flag)]);
    c.fillStyle = W ? '#0b1f3c' : P.d; c.fillRect(0, 0, 1080, 1920);
    if (bg && !W && !o.bg) { c.save(); c.translate(1080, 0); c.rotate(Math.PI / 2); c.drawImage(bg, 0, 0, 1920, 1080);
      const q = env.canvas(1100, 190), z = q.getContext('2d'); z.drawImage(bg, 420, 660, 1100, 190, 0, 0, 1100, 190);           // covers the empty sponsor bar of the wide artwork, with soft edges
      z.globalCompositeOperation = 'destination-in'; let m = z.createLinearGradient(0, 0, 1100, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.1, '#000'); m.addColorStop(.9, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = m; z.fillRect(0, 0, 1100, 190);
      m = z.createLinearGradient(0, 0, 0, 190); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.16, '#000'); m.addColorStop(.84, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = m; z.fillRect(0, 0, 1100, 190);
      c.drawImage(q, 420, 850); c.restore(); }
    else if (bg) { const [iw, ih] = size(bg), k = Math.max(1080 / iw, 1920 / ih), fx = W && !o.bg ? .66 : .5; c.drawImage(bg, Math.min(0, Math.max(1080 - iw * k, 540 - iw * k * fx)), (1920 - ih * k) / 2, iw * k, ih * k); }
    const g = c.createRadialGradient(540, 760, 60, 540, 760, 620); g.addColorStop(0, W ? 'rgba(120,210,255,.5)' : P.f); g.addColorStop(1, W ? 'rgba(120,210,255,0)' : P.f0); c.fillStyle = g; c.fillRect(0, 140, 1080, 1240);
    if (W) { const t = c.createLinearGradient(0, 0, 0, 1920); t.addColorStop(0, 'rgba(4,16,36,.72)'); t.addColorStop(.24, 'rgba(4,16,36,.1)'); t.addColorStop(.62, 'rgba(4,16,36,.1)'); t.addColorStop(1, 'rgba(4,16,36,.75)'); c.fillStyle = t; c.fillRect(0, 0, 1080, 1920); }
    const bname = String(o.brand.title || '').toUpperCase();
    shadow(c, 10, 3, 'rgba(0,0,0,.7)');
    if (brand) contain(c, brand, 390, 96, 300, 110);
    fitText(c, bname, 800, FONT, brand ? 36 : 50, 20, 760); text(c, bname, 540, brand ? 238 : 170, c.font, 'center', '#fff', 760);
    text(c, String(o.sub || '').toUpperCase(), 540, brand ? 286 : 226, `700 30px ${FONT}`, 'center', W ? '#fff' : P.s, 800); noShadow(c);
    // the player
    const base = 1180;
    if (photo) {
      const [iw, ih] = size(photo); shadow(c, 34, 10, 'rgba(0,0,0,.65)');
      if (o.photo.def) { const k = Math.min(840 / ih, 820 / iw); c.drawImage(photo, 540 - iw * k / 2, base - ih * k, iw * k, ih * k); }
      else { noShadow(c); coverTop(c, photo, 190, base - 840, 700, 840); }
      noShadow(c);
    }
    if (tlogo) { shadow(c, 16, 5, 'rgba(0,0,0,.6)'); contain(c, tlogo, 130, 350, 170, 170); noShadow(c); }
    if (o.rank) { shadow(c, 14, 5, 'rgba(0,0,0,.7)'); text(c, '#' + o.rank, 860, 410, `96px ${SLAB}`, 'center', '#ffd24a', 260); text(c, 'FRAGGER', 860, 476, `700 30px ${FONT}`, 'center', '#fff', 200); noShadow(c); }
    // name plate
    const nm = String(o.name).toUpperCase();
    shadow(c, 20, 10, 'rgba(0,0,0,.6)');
    if (W) nine(c, plate, 70, 1090, 940, 160, [0, 70, 0, 240], [0, 58, 0, 200]); else if (plate) c.drawImage(plate, 20, 1030, 1040, 290);
    noShadow(c); shadow(c, 10, 4, 'rgba(0,0,0,.6)');
    fitText(c, nm, 800, FONT, 96, 34, W ? 620 : 700); text(c, nm, W ? 620 : 540, 1174, c.font, 'center', '#fff', W ? 620 : 700);
    if (W && flag) c.drawImage(flag, 132, 1140, 96, 64);
    const tn = String(o.team).toUpperCase(); fitText(c, tn, 700, FONT, 46, 24, 760); const tw = c.measureText(tn).width, fw = flag && !W ? 74 : 0;
    if (fw) c.drawImage(flag, 540 - (tw + fw) / 2, 1306, 57, 38);
    text(c, tn, 540 + fw / 2, 1326, c.font, 'center', W ? '#fff' : P.s, 760); noShadow(c);
    // numbers
    const S = W ? [150, 80, 70, 80] : [76, 44, 72, 44], D = W ? [60, 36, 30, 36] : [44, 28, 42, 28];
    o.tiles.slice(0, 4).forEach((t, i) => {
      const x = 80 + (i % 2) * 470, y = 1374 + (i >> 1) * 196; shadow(c, 18, 8, 'rgba(0,0,0,.55)'); nine(c, frame, x, y, 450, 186, S, D); noShadow(c);
      shadow(c, 6, 3, 'rgba(0,0,0,.6)'); text(c, String(t[0]), x + 225, y + (W ? 88 : 76), `800 84px ${FONT}`, 'center', '#fff', 380); text(c, t[1], x + 225, y + (W ? 144 : 134), `700 28px ${FONT}`, 'center', W ? '#ffd24a' : P.h, 380); noShadow(c);
    });
    if (o.best) { shadow(c, 8, 3, 'rgba(0,0,0,.8)'); text(c, String(o.best).toUpperCase(), 540, 1804, `700 34px ${FONT}`, 'center', '#ffd24a', 860); noShadow(c); }
    return env.blob(cv);
  }

  function pictures(U, cfg, hist, kind, mid) {
    const ms = hist.matches, one = mid ? ms.find(m => U.mid(m) === mid) : null;
    if (!ms.length || (mid && !one)) return [];
    const last = one || ms[ms.length - 1], overall = kind === 'overall';
    const base = { theme: cfg.theme, winter: cfg.theme === 'winter', brand: { logo: cfg.logo, title: cfg.title, pos: cfg.brand.pos, size: cfg.brand.size, name: cfg.brand.name }, sponsors: cfg.sponsors, bg: cfg.bg };
    if (kind === 'frag') {
      const ix = U.index(cfg), tot = U.playerTotals(cfg, one ? { matches: [one] } : hist, null);
      const ids = Object.keys(tot).filter(id => ix.p[id] && (tot[id].k || tot[id].dmg || tot[id].kn)).sort((a, b) => (tot[b].k - tot[a].k) || (tot[b].dmg - tot[a].dmg) || (tot[b].kn - tot[a].kn)).slice(0, 10);
      if (!ids.length) return [];
      const e0 = ix.p[ids[0]];
      return [{ name: 'top-fraggers' + (one ? '-match-' + one.no : ''), opts: Object.assign({}, base, {
        title: 'TOP FRAGGERS', sub: one ? [cfg.stage, 'MATCH ' + one.no, one.map] : [cfg.stage, ms.length + ' MATCH'],
        nameHead: 'PLAYERS', heads: ['TEAM', 'KNOCKS', 'DAMAGE', 'ELIMS.'], first: true,
        hero: { rank: 1, name: e0.p.name, tag: U.tag(e0.t), flag: U.flagUrl(e0.t.flag), logo: e0.t.logo, photos: [U.photo(e0.t, e0.p)] },
        rows: ids.map((id, i) => { const e = ix.p[id], st = tot[id]; return { rank: i + 1, mv: null, flag: U.flagUrl(e.t.flag), logo: e.t.logo, name: e.p.name, team: e.t.name || U.tag(e.t), cols: [U.tag(e.t), st.kn, Math.round(st.dmg), st.k] }; })
      }) }];
    }
    const rows = overall ? U.overall(cfg, hist) : U.matchRows(cfg, last), mp = U.matchPoint(cfg, hist), moves = {};
    if (overall && ms.length > 1) { const before = U.overall(cfg, { matches: ms.slice(0, -1) }); rows.forEach((r, i) => { moves[r.t.id] = before.findIndex(x => x.t.id === r.t.id) - i; }); }
    const pages = rows.length ? U.pages(rows.length) : 0, out = [];
    for (let pg = 0; pg < pages; pg++) {
      const off = pg * U.PER_PAGE, part = rows.slice(off, off + U.PER_PAGE), t = part[0].t;
      out.push({ name: (overall ? 'overall' : 'match-' + last.no + (last.map ? '-' + String(last.map).toLowerCase().replace(/[^a-z0-9]+/g, '-') : '')) + (pages > 1 ? '-' + (pg + 1) : ''), opts: Object.assign({}, base, {
        title: overall ? 'OVERALL RANKING' : 'MATCH RESULTS', first: !pg,
        sub: (overall ? [cfg.stage, 'POST MATCH ' + ms.length] : [cfg.stage, 'MATCH ' + last.no, last.map]).concat(pages > 1 ? [(pg + 1) + '/' + pages] : []),
        note: overall && mp.on && !pg ? 'MATCH POINT TARGET ' + mp.target : '',
        hero: { rank: off + 1, name: t.name || U.tag(t), tag: U.tag(t), flag: U.flagUrl(t.flag), logo: t.logo, photos: t.players.map(p => U.photo(t, p)) },
        rows: part.map((r, i) => ({ rank: off + i + 1, mv: overall ? (moves[r.t.id] || 0) : null, flag: U.flagUrl(r.t.flag), logo: r.t.logo, tag: U.tag(r.t), name: r.t.name || U.tag(r.t), mark: overall && mp.champ === r.t.id ? 'champ' : overall && mp.mp[r.t.id] ? 'mp' : '', cols: [overall ? r.wwcd : (r.wwcd ? '●' : '0'), r.pp, r.elims, r.total] }))
      }) });
    }
    return out;
  }
  return { ranking, story, player, pictures, env };
})();
if (typeof module !== 'undefined') module.exports = Exporter;
