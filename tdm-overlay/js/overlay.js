/* The OBS browser source (1920x1080, transparent). Link: overlay.html?r=<room>  (&bg=1 to preview with a background) */
(() => {
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  if (q.get('bg') === '1') document.body.classList.add('bg');
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('stage').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
  addEventListener('resize', fit); fit();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const flag = c => TDM.FLAGS.includes(c) ? `img/flags/${c}.png` : '';
  const img = c => flag(c) ? `<img src="${flag(c)}" alt="">` : '';

  let prev = null, queue = [], showing = false;
  function banner(text, cls) { queue.push([text, cls]); if (!showing) next(); }
  function next() {
    const b = queue.shift(); showing = !!b;
    $('banner').innerHTML = b ? `<div class="${b[1]}">${esc(b[0])}</div>` : '';
    if (b) setTimeout(next, 2800);
  }
  /* how many kills in a row the side that just scored has, from the log */
  const run = s => { const l = s.log.filter(e => e.side); let n = 0; const side = l.length && l[l.length - 1].side; for (let i = l.length - 1; i >= 0 && l[i].side === side; i--) n++; return n; };
  function events(o, s) {
    if (s.res.length === o.res.length + 1 && s.a.name === o.a.name && s.b.name === o.b.name) {
      const r = s.res[s.res.length - 1];
      if (!TDM.matchWinner(s)) banner(r === 'd' ? 'Durang!' : `${s[r].name} kartani oldi`, 'gold');
    }
    const side = s.sa === o.sa + 1 && s.sb === o.sb ? 'a' : s.sb === o.sb + 1 && s.sa === o.sa ? 'b' : null;
    if (!side) { if (s.sa < o.sa || s.sb < o.sb) { queue = []; next(); } return; }   // undo / new map: drop old banners
    const el = $('s' + side); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    if (s.done) return;
    const name = s[side].name, n = run(s);
    if (s.sa + s.sb === 1) banner(`First blood — ${name}`, side);
    else if (n >= 5) banner(`${name} — to'xtatib bo'lmaydi! ${n}`, side);
    else if (n === 3) banner(`${name} — triple kill`, side);
    if (s['s' + side] === s.target - 1) banner(`${name} — bitta kill qoldi!`, 'gold');
  }

  const card = (p, x) => `<div class="half ${x}">${img(p.flag)}<b>${esc(p.name)}</b></div>`;
  const row = (place, p, note, cls) => `<li class="${cls || ''}"><i>${place}</i>${img(p.flag) || '<img alt="">'}<b>${esc(p.name)}</b><em>${note}</em></li>`;
  function full(s) {
    const box = $('full'), w = TDM.matchWinner(s);
    const kind = s.scene === 'vs' ? 'vs' : s.scene === 'win' && w ? 'win' : s.scene === 'table' ? 'table' : s.scene === 'final' && TDM.finished(s) ? 'table final' : '';
    const sig = kind + JSON.stringify([s.a, s.b, s.title, s.target, s.maps, kind === 'win' && [w, s.res], kind.startsWith('table') && [s.queue, s.out, w]]);
    if (box.dataset.sig === sig) return;                  // same screen: do not replay its animation
    box.dataset.sig = sig;
    box.className = kind ? `on ${kind} ${kind === 'win' ? w : ''}` : '';
    if (kind === 'vs') box.innerHTML = card(s.a, 'a') + card(s.b, 'b') + `<div class="cap">${esc(s.title)}</div><div class="v">VS</div><div class="cap fmt">${s.maps} TA KARTA ▪ ${s.target} KILLGACHA</div>`;
    else if (kind === 'win') box.innerHTML = `<small>${TDM.finished(s) ? 'Chempion' : "G'olib"}</small>${img(s[w].flag)}<b>${esc(s[w].name)}</b><span>${TDM.wins(s, w)} : ${TDM.wins(s, w === 'a' ? 'b' : 'a')}</span>`;
    else if (kind) {
      const rows = kind === 'table final'
        ? TDM.places(s).map((p, i) => row(i + 1, p, i ? '' : 'CHEMPION', i < 3 ? 'm' + (i + 1) : ''))
        : [row('⚔', s.a, "O'YNAYAPTI", 'now'), row('⚔', s.b, "O'YNAYAPTI", 'now')]
          .concat(s.queue.map((p, i) => row(i + 1, p, 'NAVBATDA'))).concat(s.out.slice().reverse().map(p => row('✕', p, 'CHIQDI', 'gone')));
      box.innerHTML = `<h1>${kind === 'table final' ? 'Yakuniy o\'rinlar' : 'Turnir holati'}</h1><h2>${esc(s.title)}</h2><ol class="${rows.length > 10 ? 'two' : ''}">${rows.slice(0, 20).join('')}</ol>${rows.length > 20 ? `<p>+ yana ${rows.length - 20}</p>` : ''}`;
    } else box.innerHTML = '';
  }

  function render(s) {
    for (const x of ['a', 'b']) {
      $('n' + x).textContent = s[x].name;
      $('n' + x).style.fontSize = Math.max(22, Math.min(38, 560 / Math.max(1, s[x].name.length))) + 'px';
      if (flag(s[x].flag)) $('f' + x).src = flag(s[x].flag); else $('f' + x).removeAttribute('src');
      $('s' + x).textContent = s['s' + x];
      $('p' + x).innerHTML = Array.from({ length: Math.ceil(s.maps / 2) }, (_, i) => `<i class="${i < TDM.wins(s, x) ? 'on' : ''}"></i>`).join('') + (s.streak.x === x ? `<u>👑 ${s.streak.n} G'ALABA</u>` : '');
    }
    const n = TDM.mapNo(s);
    $('ttl').textContent = s.title;
    $('rnd').textContent = n > s.maps ? 'HAL QILUVCHI' : `KARTA ${n}/${s.maps}`;
    $('goal').textContent = s.done === 'd' ? 'DURANG' : s.target + ' killgacha';
    $('hud').classList.toggle('off', s.scene !== 'game');
    full(s);
    if (prev) events(prev, s);
    prev = s;
  }

  const room = q.get('r') || TDM.ids().room;
  render(TDM.fresh()); prev = null;
  TDM.open(room, render).load();
})();
