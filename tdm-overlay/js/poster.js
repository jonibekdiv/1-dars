/* Result picture (1080x1350, PNG) for Telegram / Instagram, drawn in the browser. */
const Poster = (() => {
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function draw(s) {
    const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    const over = TDM.finished(s), w = TDM.matchWinner(s), list = (w ? TDM.places(s) : [s.a, s.b].concat(s.out.slice().reverse())).slice(0, 7);
    try { await document.fonts.load('700 60px Oswald'); } catch (e) { /* the fallback font is used */ }
    const [bg, ...flags] = await Promise.all([load('img/bg/hero.webp')].concat(list.map(p => p.flag ? load(`img/flags/${p.flag}.png`) : null)));
    const text = (t, x, y, px, color, max, align, gap) => {
      g.textAlign = align || 'left'; g.fillStyle = color; g.letterSpacing = (gap || 0) + 'px'; t = String(t).toUpperCase();
      do { g.font = `700 ${px}px Oswald,'Arial Narrow',sans-serif`; } while (g.measureText(t).width > max && (px -= 2) > 14);
      g.fillText(t, x, y);
    };
    g.fillStyle = '#070b14'; g.fillRect(0, 0, W, H);
    if (bg) { const k = Math.max(W / bg.width, 800 / bg.height); g.drawImage(bg, (W - bg.width * k) / 2, 0, bg.width * k, bg.height * k); }
    let f = g.createLinearGradient(0, 0, 0, 800); f.addColorStop(0, 'rgba(7,11,20,.75)'); f.addColorStop(.3, 'rgba(7,11,20,.1)'); f.addColorStop(.62, 'rgba(7,11,20,.55)'); f.addColorStop(1, '#070b14'); g.fillStyle = f; g.fillRect(0, 0, W, 802);
    g.fillStyle = '#070b14'; g.fillRect(0, 800, W, H - 800);
    text(s.title, W / 2, 92, 54, '#fff', 980, 'center', 6);
    text(new Date(s.tid || Date.now()).toLocaleDateString('ru-RU'), W / 2, 138, 30, '#c9d6ea', 900, 'center', 4);
    text(over ? 'Champion' : 'Results', W / 2, 520, 56, '#ffc53a', 900, 'center', 16);
    text(list[0].name, W / 2, 650, 130, '#fff', 980, 'center', 3);
    const pr = ['p1', 'p2', 'p3'].map(k => (s.prize || {})[k] || '');
    list.forEach((p, i) => {
      const y = 712 + i * 80, gold = over && !i;
      g.fillStyle = gold ? '#7a5200' : '#141c2e'; g.fillRect(60, y, 960, 70); g.fillStyle = gold ? '#ffc53a' : over && i === 1 ? '#dfe7f3' : over && i === 2 ? '#d68b4c' : '#4a5b7c'; g.fillRect(60, y, 8, 70);
      if (w) text(i + 1, 112, y + 50, 40, '#fff', 60, 'center');
      if (flags[i]) g.drawImage(flags[i], 158, y + 18, 51, 34);
      const n = TDM.won(s, p), money = over ? pr[i] || '' : ''; text(p.name, 232, y + 49, 38, '#fff', money ? 330 : 560);
      if (money) text(money, 820, y + 47, 30, '#ffc53a', 240, 'right');
      text(`${n} ${n === 1 ? 'win' : 'wins'}`, 996, y + 48, 34, '#fff', 150, 'right');
    });
    text('TDM DUEL', W / 2, 1320, 26, '#8fa3c4', 900, 'center', 8);
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
  return { draw };
})();
