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

  /* what is shown now fades away, then it is removed */
  const leave = box => { for (const el of box.children) if (!el.classList.contains('bye')) { el.classList.add('bye'); setTimeout(() => el.remove(), 900); } };

  let prev = null, queue = [], showing = false;
  /* only the newest banner waits: quick kills must not leave a line of old ones */
  function banner(text, cls) { queue = [[text, cls]]; if (!showing) next(); }
  function next() {
    const b = queue.shift(); showing = !!b;
    $('banner').innerHTML = b ? `<div class="${b[1]}">${esc(b[0])}</div>` : '';
    if (b) setTimeout(next, 4000);
  }
  /* small card on the left, like in the classic overlay; a newer one replaces it at once */
  const STREAK = { 2: 'Double kill', 3: 'Triple kill', 4: 'Quadra kill', 5: 'Unstoppable', 7: 'Dominating', 10: 'Godlike', 15: 'Legendary' };
  let killT = 0;
  function killCard(title, name, side, n) {
    const box = $('kill'), el = document.createElement('div');
    leave(box); clearTimeout(killT);
    el.className = side + (n >= 5 ? ' big' : '');
    el.innerHTML = `<i>${n > 1 ? '×' + n : '☠'}</i><p><b>${esc(title)}</b><span>${esc(name)}</span></p>`;
    box.append(el);
    killT = setTimeout(() => { box.innerHTML = ''; }, 5000);
  }
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el[cls]); el[cls] = setTimeout(() => el.classList.remove(cls), 1200); };
  function events(o, s) {
    if (!!o.flip !== !!s.flip) return replay($('hud'), 'swap');           // same players, other sides: no kill was made
    const side = s.sa === o.sa + 1 && s.sb === o.sb ? 'a' : s.sb === o.sb + 1 && s.sa === o.sa ? 'b' : null;
    if (!side) { if (s.sa < o.sa || s.sb < o.sb) { queue = []; leave($('banner')); leave($('kill')); } return; }   // undo / new map: drop old banners
    $('hud').classList.remove('swap'); replay($('s' + side), 'pop');
    const name = s[side].name, n = TDM.run(s);
    if (s.done) leave($('kill'));                                         // the result of the map takes the screen
    else if (s.sa + s.sb === 1) killCard('First blood', name, side, 1);
    else if (STREAK[n]) killCard(STREAK[n], name, side, n);
    if (!s.done && s.target && s['s' + side] === s.target - 1) banner(`${name} — one kill left`, 'gold');
  }
  /* result of a map, until the next one starts (the last map goes straight to the winner screen) */
  function mapCard(s) {
    const on = s.done && !TDM.matchWinner(s) && s.scene === 'game';
    const p = x => `<div class="${x}${s.done === x || s.done === 'd' ? ' won' : ''}">${img(s[x].flag)}<b>${esc(s[x].name)}</b><strong>${s['s' + x]}</strong><span>Best streak: ${TDM.best(s, x)}</span></div>`;
    const html = on ? `<section><h3>Map ${s.res.length} — ${s.done === 'd' ? 'Draw' : esc(s[s.done].name) + ' wins'}</h3>${p('a')}${p('b')}<h4>Maps ${TDM.wins(s, 'a')} : ${TDM.wins(s, 'b')}</h4></section>` : '';
    if ($('mapcard').dataset.h !== html) { $('mapcard').dataset.h = html; leave($('mapcard')); if (html) { leave($('kill')); $('mapcard').insertAdjacentHTML('beforeend', html); } }
  }

  const fitPx = (name, wide, max) => Math.round(Math.min(max, wide / Math.max(4, name.length) / .56));     // Oswald capitals are about .56 em wide
  const BOLT = '<svg viewBox="0 0 500 1000" fill="none" stroke="#e9f8ff" stroke-linejoin="bevel"><g stroke="#2aa4ff" opacity=".22"><path stroke-width="34" d="M300 0 225 170 290 215 190 420 275 470 205 700 270 735 215 1000"/><path stroke-width="18" d="M225 170 110 260 150 300 40 420M275 470 390 560 350 610 470 740M190 420 95 520M290 215 400 280 380 330 480 390"/></g><path stroke-width="9" d="M300 0 225 170 290 215 190 420 275 470 205 700 270 735 215 1000"/><path stroke-width="4" d="M225 170 110 260 150 300 40 420M275 470 390 560 350 610 470 740M190 420 95 520M290 215 400 280 380 330 480 390"/></svg>';
  const card = (p, x) => `<div class="half ${x}">${img(p.flag)}<b style="font-size:${fitPx(p.name, 620, 92)}px">${esc(p.name)}</b></div>`;
  const wins = (s, p) => { const n = TDM.won(s, p); return `<strong>${n}<small>${n === 1 ? 'win' : 'wins'}</small></strong>`; };
  const row = (s, place, p, note, cls) => `<li class="${cls || ''}"><i>${place}</i>${img(p.flag) || '<img alt="">'}<b>${esc(p.name)}</b><em>${note}</em>${wins(s, p)}</li>`;
  function full(s) {
    const all = $('full'), w = TDM.matchWinner(s);
    const kind = s.scene === 'vs' ? 'vs' : s.scene === 'win' && w ? 'win' : s.scene === 'table' ? 'table' : s.scene === 'final' && TDM.finished(s) ? 'table final' : '';
    const sig = kind + JSON.stringify([s.a, s.b, s.title, s.mins, s.maps, kind === 'win' && [w, s.res], kind.startsWith('table') && [s.queue, s.out, w]]);
    if (all.dataset.sig === sig) return;                  // same screen: do not replay its animation
    all.dataset.sig = sig;
    leave(all);                                           // the next screen appears over the old one
    if (!kind) return;
    const box = document.createElement('div');
    box.className = `scr ${kind} ${kind === 'win' ? w : ''}`;
    all.append(box);
    if (kind === 'vs') box.innerHTML = card(s.a, 'a') + card(s.b, 'b') + `<div class="cap">${esc(s.title)}</div>${BOLT}<div class="v">VS</div><div class="cap fmt">${s.maps} MAPS ▪ ${s.mins} MIN</div>`;
    else if (kind === 'win') box.innerHTML = `<small>${TDM.finished(s) ? 'Champion' : 'Winner'}</small><div class="light"></div><div class="who"><div>${img(s[w].flag)}<b style="font-size:${fitPx(s[w].name, 1500, 170)}px">${esc(s[w].name)}</b></div><span>${TDM.wins(s, w)} : ${TDM.wins(s, w === 'a' ? 'b' : 'a')}</span></div>`;
    else {
      const rows = kind === 'table final'
        ? TDM.places(s).map((p, i) => row(s, i + 1, p, i ? '' : 'CHAMPION', i < 3 ? 'm' + (i + 1) : ''))
        : [row(s, '⚔', s.a, 'PLAYING', 'now a'), row(s, '⚔', s.b, 'PLAYING', 'now b')]
          .concat(s.queue.map((p, i) => row(s, i + 1, p, 'NEXT'))).concat(s.out.slice().reverse().map(p => row(s, '✕', p, 'OUT', 'gone')));
      box.innerHTML = `<h1>${kind === 'table final' ? 'Final standings' : 'Tournament'}</h1><h2>${esc(s.title)}</h2><ol class="${rows.length > 10 ? 'two' : ''}">${rows.slice(0, 20).join('')}</ol>${rows.length > 20 ? `<p>+ ${rows.length - 20} more</p>` : ''}`;
      box.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));
    }
  }

  let cur = null, last = '';
  function tick() {
    if (!cur) return;
    const ms = TDM.left(cur), key = String(cur.clock.at);
    $('rnd').textContent = TDM.mmss(ms);
    $('rnd').className = 'rnd' + (cur.done ? '' : ms < 30000 ? ' hot' : '');
    $('goal').textContent = cur.done === 'd' ? 'Draw' : cur.done ? 'Map over' : !ms ? 'Time is up' : cur.title;
    if (cur.clock.at !== null && !cur.done && ms > 58000 && ms <= 60000 && last !== key) { last = key; banner('Last minute!', 'gold'); }
  }
  setInterval(tick, 200);
  TDM.syncClock(); setInterval(TDM.syncClock, 300000);

  function render(s) {
    cur = s;
    for (const x of ['a', 'b']) {
      $('n' + x).textContent = s[x].name;
      $('n' + x).style.fontSize = fitPx(s[x].name, s[x].flag ? 270 : 330, 44) + 'px';
      if (flag(s[x].flag)) $('f' + x).src = flag(s[x].flag); else $('f' + x).removeAttribute('src');
      if ($('s' + x).textContent !== String(s['s' + x]) || !$('s' + x).children.length) $('s' + x).innerHTML = `<span>${s['s' + x]}</span>`;
      $('p' + x).innerHTML = Array.from({ length: Math.ceil(s.maps / 2) }, (_, i) => `<i class="${i < TDM.wins(s, x) ? 'on' : ''}"></i>`).join('') + (s.streak.x === x ? `<u>👑 ${s.streak.n} WIN${s.streak.n > 1 ? 'S' : ''}</u>` : '');
    }
    const n = TDM.mapNo(s);
    $('ttl').textContent = n > s.maps ? 'EXTRA MAP' : `MAP ${n}/${s.maps}`;
    tick();
    $('hud').classList.toggle('off', s.scene !== 'game');
    full(s); mapCard(s);
    if (prev) events(prev, s);
    prev = s;
  }

  const room = q.get('r') || TDM.ids().room;
  render(TDM.fresh()); prev = null;
  TDM.open(room, render).load();
})();
