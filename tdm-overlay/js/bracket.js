/* The knockout bracket as a full screen (1920x1080): four looks, 4 to 32 players. Overlay only. */
const Bracket = (() => {
  const STYLES = ['duel', 'gold', 'blood', 'snow'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const flag = p => p && TDM.FLAGS.includes(p.flag) ? `<img src="img/flags/${p.flag}.png" alt="">` : '';
  /* per size: columns of the left half (the right half mirrors them), their width, row height, middle of each first match, width of the final */
  const SIZE = {
    4: { x: [230], w: 460, h: 66, y: [570], f: 420 },
    8: { x: [110, 520], w: 330, h: 58, y: [400, 740], f: 360 },
    16: { x: [36, 346, 656], w: 260, h: 46, y: [300, 480, 660, 840], f: 320 },
    32: { x: [24, 252, 480, 708], w: 204, h: 38, y: [0, 1, 2, 3, 4, 5, 6, 7].map(i => 252 + i * 98), f: 260 }
  };
  /* the real width of a name, so that long ones stay as large as they can */
  const pen = document.createElement('canvas').getContext('2d');
  const wide = t => { pen.font = "700 100px Oswald,'Arial Narrow',sans-serif"; return pen.measureText(t.toUpperCase()).width / 100; };
  function html(s, prize) {
    const n = s.br.n, z = SIZE[n], v = TDM.koView(s), last = z.x.length, one = s.brs === 'gold', h = z.h, gap = one ? 8 : 4;
    const ys = [z.y]; while (ys[ys.length - 1].length > 1) { const p = ys[ys.length - 1]; ys.push(p.filter((_, i) => i % 2).map((y, i) => (p[i * 2] + y) / 2)); }
    let out = '', lines = '';
    const line = (d, on, c) => { lines += `<path d="${d}" class="${on ? 'on' : ''}" style="--c:${c}"/>`; };
    const slot = (m, k, x, y, w, c, r) => {
      const p = m[k], sc = m['s' + k], mine = k === 'a' ? 0 : 1, st = !p ? 'e' : m.w < 0 ? (m.live ? 'l' : '') : m.w === mine ? 'w' : 'x';
      const fit = fl => p ? Math.min(h * .6, (w - h * (1.45 + fl) - 10 - p.name.length) / wide(p.name)) : h * .6;
      const fl = p && flag(p) && fit(1.32) >= h * .3 ? flag(p) : '', size = fit(fl ? 1.32 : 0);      // a very long name takes the place of the flag
      out += `<div class="p ${st}${r ? ' r' : ''}" style="left:${x}px;top:${y - h / 2}px;width:${w}px;height:${h}px;--h:${h}px;--c:${c}">${fl}<b style="font-size:${size.toFixed(1)}px">${p ? esc(p.name) : m.bye ? '—' : '?'}</b>${p && !m.bye && (m.live || m.w >= 0) ? `<i>${sc}</i>` : ''}</div>`;
    };
    const label = (t, x, y, w, c) => { out += `<div class="lb" style="left:${x}px;top:${y}px;width:${w}px;--c:${c}">${t}</div>`; };
    const live = (x, y, w, tall, c) => { out += `<div class="live" style="left:${x - 6}px;top:${y - tall / 2 - 6}px;width:${w + 12}px;height:${tall + 12}px;--c:${c}"><span>Live</span></div>`; };
    const base = r => n - (n >> r), half = r => n >> (r + 2);            // first match of round r; matches of it on one side
    for (const right of [0, 1]) {
      const ex = x => right ? 1920 - x : x, mx = x => right ? 1920 - x - z.w : x, sg = right ? -1 : 1;
      for (let r = 0; r < last; r++) for (let i = 0; i < half(r); i++) {
        const m = v[base(r) + right * half(r) + i], y = ys[r][i], x = z.x[r], d = one && r ? (ys[r - 1][i * 2 + 1] - ys[r - 1][i * 2]) / 2 : (h + gap) / 2;
        slot(m, 'a', mx(x), y - d, z.w, r, right); slot(m, 'b', mx(x), y + d, z.w, r, right);
        if (!i) label(TDM.koName(n, r), mx(x), y - d - h / 2 - 40, z.w, r);
        if (m.live) { if (one && r) { live(mx(x), y - d, z.w, h, r); live(mx(x), y + d, z.w, h, r); } else live(mx(x), y, z.w, h * 2 + gap, r); }
        const from = x + z.w, on = m.w >= 0, st = r + 1 < last ? (z.x[r + 1] - from) / 2 : 24;
        if (r + 1 < last) {
          const ty = one ? y : ys[r + 1][i >> 1];
          if (one) line(`M${ex(from)} ${y - d}h${sg * st}V${y + d}h${-sg * st}M${ex(from + st)} ${y}H${ex(z.x[r + 1])}`, on, r);
          else line(`M${ex(from)} ${y}h${sg * st}V${ty}H${ex(z.x[r + 1])}`, on, r);
        } else if (one) {
          const fy = 540 + (right ? 1 : -1) * (h + gap) / 2, cx = n > 4 ? x + z.w / 2 : from + st;
          if (n > 4) line(`M${ex(cx)} ${y - d + h / 2}V${y + d - h / 2}M${ex(cx)} ${fy}H${ex(960 - z.f / 2)}`, on, r);
          else line(`M${ex(from)} ${y - d}h${sg * st}V${y + d}h${-sg * st}M${ex(cx)} ${fy}H${ex(960 - z.f / 2)}`, on, r);
        } else line(`M${ex(x + z.w / 2)} ${y + d + h / 2}V790H${ex(960 - z.f / 2)}`, on, r);
      }
    }
    const f = v[n - 2], fy = one ? 540 : 790, fd = (h + gap) / 2, champ = f.w < 0 ? null : f.w ? f.b : f.a;
    slot(f, 'a', 960 - z.f / 2, fy - fd, z.f, last, 0); slot(f, 'b', 960 - z.f / 2, fy + fd, z.f, last, 0);
    label('Grand final', 700, fy - fd - h / 2 - 42, 520, last); if (f.live) live(960 - z.f / 2, fy, z.f, h * 2 + gap, last);
    if (one) line(`M960 ${fy + fd + h / 2}V694`, !!champ, last);
    const name = champ ? champ.name : one ? 'Champion' : '?';
    out += `<div class="ch${champ ? ' on' : ''}" style="--c:${last + 1}"><small>Champion</small><div>${flag(champ)}<b style="font-size:${Math.min(50, 330 / Math.max(4, name.length) / .58).toFixed(1)}px">${esc(name)}</b></div></div>`;
    const cur = v[s.br.c], vs = m => `${esc(m.a.name)} <u>vs</u> ${esc(m.b.name)}`, next = TDM.coming(s).slice(0, 2);
    const foot = (cur.w < 0 ? `<em>Now</em><span>${vs(cur)}</span>` : '') + (next.length ? `<em class="n">Next</em>${next.map(m => `<span>${vs(m)}</span>`).join('<s>▸</s>')}` : '') || (champ ? `<em>Champion</em><span>${esc(champ.name)}</span>` : '');
    const deco = s.brs === 'snow' ? '<div class="ice"></div><div class="pen"></div><div class="flakes">' + Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;--s:${4 + i % 4 * 3}px;--t:${11 + i % 7 * 2}s;--d:${-(i * 1.7).toFixed(1)}s"></i>`).join('') + '</div>' : '';
    const t = s.title, tp = Math.min(100, 900 / Math.max(6, t.length) / .6);
    return `<div class="bgi"></div>${deco}<header><h1 style="font-size:${tp.toFixed(0)}px">${esc(t)}</h1><p>Tournament bracket${prize ? ` <s>▪</s> Prize ${esc(prize)}` : ''}</p></header><svg viewBox="0 0 1920 1080">${lines}</svg>${out}<footer>${foot}</footer>`;
  }
  return { html, STYLES };
})();
