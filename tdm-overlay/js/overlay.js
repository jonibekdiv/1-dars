/* The OBS browser source (1920x1080, transparent). Link: overlay.html?r=<room>  (&bg=1 to preview with a background) */
(() => {
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const demo = q.get('bg') === '1'; if (demo) document.body.classList.add('bg');
  const fx = (name, n) => { if (!demo && cur) Sound.play(name, cur.snd, n); };      // the preview in the panel stays silent
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('stage').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
  addEventListener('resize', fit); fit();
  let cur = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const flag = c => TDM.FLAGS.includes(c) ? `img/flags/${c}.png` : '';
  const img = c => flag(c) ? `<img src="${flag(c)}" alt="">` : '';

  /* what is shown now fades away, then it is removed */
  const leave = box => { for (const el of box.children) if (!el.classList.contains('bye')) { el.classList.add('bye'); setTimeout(() => el.remove(), 900); } };

  const room = q.get('r') || TDM.ids().room;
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
    const w = TDM.matchWinner(s);
    if (w && !TDM.matchWinner(o)) fx('win'); else if (s.done && !o.done) fx('map');
    if (s.scene === 'vs' && o.did !== s.did) fx('vs');
    if (!!o.flip !== !!s.flip) return replay($('hud'), 'swap');           // same players, other sides: no kill was made
    const side = s.sa === o.sa + 1 && s.sb === o.sb ? 'a' : s.sb === o.sb + 1 && s.sa === o.sa ? 'b' : null;
    if (!side) { if (s.sa < o.sa || s.sb < o.sb) { queue = []; leave($('banner')); leave($('kill')); } return; }   // undo / new map: drop old banners
    $('hud').classList.remove('swap'); replay($('s' + side), 'pop');
    const name = s[side].name, n = TDM.run(s);
    if (s.done) leave($('kill'));                                         // the result of the map takes the screen
    else if (s.sa + s.sb === 1) { killCard('First blood', name, side, 1); fx('first'); }
    else if (STREAK[n]) { killCard(STREAK[n], name, side, n); fx('streak', n); }
    else fx('kill');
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
  /* 👑 from the second duel in a row */
  const king = (s, x) => { const n = TDM.row(s, x); return n > 1 ? `<u class="king">👑 ${n} wins in a row</u>` : ''; };
  const PLACE = ['1st', '2nd', '3rd'], prizes = s => ['p1', 'p2', 'p3'].map(k => (s.prize || {})[k] || '');
  /* bottom line: who plays next, what is played for */
  function strip(s) {
    const on = s.strip && s.scene === 'game', pr = prizes(s);
    const all = TDM.coming(s), pair = m => m.b ? `${m.a.name} vs ${m.b.name}` : m.a.name, few = s.br ? (all[1] && (pair(all[0]) + pair(all[1])).length < 44 ? 2 : 1) : 3;
    const next = all.slice(0, few).map((m, i) => `<b>${i ? i + 1 + '. ' : ''}${esc(pair(m))}</b><s data-w="${i}"></s>`).join('');
    const html = on ? (next ? `<div class="nx"><i>Next</i>${next}${!s.br && all.length > 3 ? `<em>+${all.length - 3}</em>` : ''}</div>` : '') + (pr.some(Boolean) ? `<div class="pz"><i>Prize</i>${pr.map((t, i) => t ? `<b><small>${PLACE[i]}</small>${esc(t)}</b>` : '').join('')}</div>` : '') : '';
    if ($('strip').dataset.h !== html) { $('strip').dataset.h = html; $('strip').innerHTML = html; }
    times();
  }
  /* only the text changes, so the line does not slide in again */
  function times() { document.querySelectorAll('#strip [data-w]').forEach(e => { const w = TDM.wait(cur, +e.dataset.w), t = w.live ? '~' + (TDM.about(w.ms, true) || '1 min') : ''; if (e.textContent !== t) e.textContent = t; }); }
  /* small list in the corner: the three with the most wins */
  function top3(s) {
    const l = s.scene === 'game' && s.top3 !== 'off' ? TDM.leaders(s) : [], el = $('top3');
    const html = l.length ? `<h4>Top 3</h4>` + l.map((p, i) => `<div class="m${i + 1}"><i>${i + 1}</i>${img(p.flag) || '<img alt="">'}<b>${esc(p.name)}</b><strong>${p.n}</strong></div>`).join('') : '', sig = s.top3 + html;
    if (el.dataset.h !== sig) { el.dataset.h = sig; el.className = s.top3 === 'r' ? 'r' : ''; el.innerHTML = html ? `<section>${html}</section>` : ''; }
  }
  /* sign-up during the game: a small QR and the short link in the lower corner */
  function qr(s) {
    const on = s.scene === 'game' && s.join && (s.jq === 'l' || s.jq === 'r') && s.queue.length + s.out.length < 62, el = $('qr'), sig = on ? s.jq : '';
    if (el.dataset.h === sig) return; el.dataset.h = sig; el.className = sig;
    if (!on) { leave(el); return; }
    const u = new URL(TDM.link('join', room)), box = document.createElement('section');
    box.innerHTML = `<h4>Join now</h4><p>Turnirga yozilish</p>${u.pathname.startsWith('/j/') ? `<small>${esc(u.host)}</small><b>${esc(u.pathname)}</b>` : ''}`;
    box.prepend(TDM.canvasQR(u.href, 380)); el.replaceChildren(box);
  }
  /* sponsors: one card after another during the game, all together on their own screen and in the break */
  let spons = [], sver = -1, sat = 0, snext = 0, sdoc = null;
  async function sponsLoad(s) {
    if (sver === s.spv) return; const v = sver = s.spv;
    const l = v ? await (sdoc || (sdoc = TDM.sponsors(room))).load() : [];
    if (l === null) { if (sver === v) sver = -1; return; }               // no answer: the next state tries again
    if (sver === v) { spons = l; if (cur) full(cur); }
  }
  const logo = p => p.l ? `<span class="lg"><img src="${esc(p.l)}" alt=""></span>` : '';
  const SHOW = 9000;
  function sponCard() {
    const p = spons[snext++ % spons.length], box = document.createElement('section'), el = $('spon'); sat = Date.now();
    el.className = cur.spp + (cur.spp !== 'bc' && (cur.top3 === 'r' ? 'tr' : cur.top3 === 'l' ? 'tl' : '') === cur.spp ? ' low' : '');
    box.innerHTML = `${logo(p)}<div><small>Sponsor</small><b>${esc(p.n)}</b>${p.t ? `<p>${esc(p.t)}</p>` : ''}</div><i></i>`;
    leave(el); el.append(box); setTimeout(() => { if (box.isConnected && !box.classList.contains('bye')) leave(el); }, SHOW);
  }
  function sponTick() {
    if (!cur) return; if (sver !== cur.spv) sponsLoad(cur);
    const on = cur.spg && cur.scene === 'game' && spons.length;
    if (!on) { if ($('spon').querySelector('section:not(.bye)')) leave($('spon')); return; }
    if (Date.now() - sat >= Math.max(SHOW + 700, cur.spe * 1000)) sponCard();
  }
  setInterval(sponTick, 500);
  const wall = () => `<div class="wall n${spons.length}">${spons.map((p, i) => `<div style="--i:${i}">${logo(p) || `<span class="lg nm">${esc(p.n)}</span>`}${p.l ? `<b>${esc(p.n)}</b>` : ''}${p.t ? `<p>${esc(p.t)}</p>` : ''}</div>`).join('')}</div>`;
  /* numbers of the duel for the winner screen */
  function stats(s) {
    const d = TDM.duel(s), x = d.top.a === d.top.b ? null : d.top.a > d.top.b ? 'a' : 'b', cell = (t, v, c) => `<li class="${c || ''}"><small>${t}</small><b>${v}</b></li>`;
    if (!d.maps.length) return '';
    return `<ul>${d.maps.slice(-5).map((m, i) => cell('Map ' + (Math.max(0, d.maps.length - 5) + i + 1), `${m.sa} : ${m.sb}`, m.sa > m.sb ? 'a' : m.sb > m.sa ? 'b' : '')).join('')}${cell('Kills', `${d.a} : ${d.b}`)}${d.first ? cell('First blood', esc(s[d.first].name), d.first) : ''}${cell('Best streak', x ? `×${d.top[x]} ${esc(s[x].name)}` : `×${d.top.a}`, x)}</ul>`;
  }
  /* votes of the viewers, on the VS screen */
  let tally = null, asked = '';
  async function votes() {
    if (!cur || !cur.vote || cur.scene !== 'vs') return;
    const id = cur.did, t = await TDM.rpc('tdm_votes', { r: room, dl: id }); if (t && cur.did === id) { asked = id; tally = t; poll(cur); }
  }
  setInterval(votes, 4000);
  function poll(s) {
    const el = document.querySelector('.vs:not(.bye) .poll'); if (!el) return;
    const ok = asked === s.did && tally, a = ok ? tally[TDM.side0(s, 'a')] : 0, n = ok ? tally.a + tally.b : 0, pa = n ? Math.round(a / n * 100) : 50;
    el.querySelector('.bar').innerHTML = `<i class="a" style="flex:${Math.max(12, pa)}">${n ? pa + '%' : ''}</i><i class="b" style="flex:${Math.max(12, 100 - pa)}">${n ? 100 - pa + '%' : ''}</i>`;
    el.querySelector('em').textContent = n ? `${n} ${n === 1 ? 'vote' : 'votes'}` : 'Scan to vote';
  }
  /* rating over all tournaments: a document of its own, read when its screen opens */
  let rdoc = null; const rnet = () => rating || (rating = TDM.ratings(room)); let rating = null;
  async function loadRating() { rdoc = await rnet().load() || rdoc || {}; if (cur) full(cur); }
  const card = (p, x) => `<div class="half ${x}">${img(p.flag)}<b style="font-size:${fitPx(p.name, 620, 92)}px">${esc(p.name)}</b>${king(cur, x)}</div>`;
  const wins = (s, p) => { const n = TDM.won(s, p); return `<strong>${n}<small>${n === 1 ? 'win' : 'wins'}</small></strong>`; };
  const row = (s, place, p, note, cls) => `<li class="${cls || ''}"><i>${place}</i>${img(p.flag) || '<img alt="">'}<b>${esc(p.name)}</b><em>${note}</em>${wins(s, p)}</li>`;
  function full(s) {
    const all = $('full'), w = TDM.matchWinner(s);
    const kind = s.scene === 'vs' ? 'vs' : s.scene === 'win' && w ? 'win' : s.scene === 'table' ? (s.br ? 'bracket' : 'table') : s.scene === 'final' && TDM.finished(s) ? 'table final'
      : s.scene === 'break' ? 'break' : s.scene === 'rank' || s.scene === 'week' ? 'table rank' : s.scene === 'prize' ? 'table prize' : s.scene === 'join' ? 'join' : s.scene === 'spons' && spons.length ? 'spons' : '';
    if (kind === 'table rank' && all.dataset.kind !== s.scene) { all.dataset.kind = s.scene; rdoc = null; loadRating(); } else if (kind !== 'table rank') all.dataset.kind = '';
    if (kind === 'table rank' && !rdoc) return;
    const rk = kind === 'table rank' ? TDM.rating(rdoc, s, s.scene === 'week').slice(0, 10) : null;
    const nx = TDM.coming(s)[0], sig = kind + JSON.stringify([kind === 'bracket' && [s.brs, TDM.koView(s)], (kind === 'break' || kind === 'vs') && s.br && nx, rk, s.vote && kind === 'vs' && s.did, s.streak, s.prize, kind === 'win' && s.hist, kind === 'break' && s.brk, (kind === 'break' || kind === 'spons') && sver + ':' + spons.length, s.a, s.b, s.title, s.mins, s.maps, kind === 'win' && [w, s.res], kind.startsWith('table') && [s.queue, s.out, w]]);
    if (all.dataset.sig === sig) return;                  // same screen: do not replay its animation
    all.dataset.sig = sig;
    leave(all);                                           // the next screen appears over the old one
    if (!kind) return;
    const box = document.createElement('div');
    box.className = `scr ${kind} ${kind === 'win' ? w : ''}`;
    all.append(box);
    if (kind === 'vs') box.innerHTML = card(s.a, 'a') + card(s.b, 'b') + `<div class="cap">${esc(s.title)}</div>${BOLT}<div class="v">VS</div><div class="cap fmt">${s.br ? TDM.koName(s.br.n, TDM.koRound(s.br.n, s.br.c)) + ' ▪ ' : ''}${s.maps} MAPS ▪ ${s.mins} MIN</div>${s.vote ? '<div class="poll"><div><h3>Who wins?</h3><div class="bar"></div><em></em></div></div>' : ''}`;
    else if (kind === 'bracket') { box.className += ' ' + (Bracket.STYLES.includes(s.brs) ? s.brs : 'duel'); box.innerHTML = Bracket.html(s, prizes(s)[0]); }
    else if (kind === 'break') box.innerHTML = `<div class="cap">${esc(s.title)}</div><h1></h1><div class="left"></div>${nx ? `<p>Next: ${esc(nx.b ? nx.a.name + ' vs ' + nx.b.name : nx.a.name)}</p>` : ''}${spons.length ? wall() : ''}`;
    else if (kind === 'spons') box.innerHTML = `<div class="cap">${esc(s.title)}</div><h1>${spons.length > 1 ? 'Our sponsors' : 'Our sponsor'}</h1>${wall()}`;
    else if (kind === 'join') { box.innerHTML = `<div class="cap">${esc(s.title)}</div><h1>Join the duel</h1><h2>Turnirga yozilish: kamerani QR'ga tuting</h2>`; box.append(TDM.canvasQR(TDM.link('join', room), 1040)); }
    else if (kind === 'table prize') box.innerHTML = `<h1>Prize pool</h1><h2>${esc(s.title)}</h2><ol>${prizes(s).map((t, i) => t ? `<li class="m${i + 1}"><i>${i + 1}</i><b>${PLACE[i]} place</b><strong class="sum">${esc(t)}</strong></li>` : '').join('')}</ol>`;
    else if (kind === 'table rank') box.innerHTML = `<h1>${s.scene === 'week' ? 'Best of the week' : 'All-time ranking'}</h1><h2>${esc(s.title)}</h2><ol>${rk.map((p, i) => `<li class="${i < 3 ? 'm' + (i + 1) : ''}"><i>${i + 1}</i>${img(p.flag) || '<img alt="">'}<b>${esc(p.name)}</b><em>${p.t ? '🏆 ×' + p.t : ''}</em><strong>${p.w}<small>${p.w === 1 ? 'win' : 'wins'}</small></strong></li>`).join('')}</ol>${rk.length ? '' : '<p>No results yet</p>'}`;
    else if (kind === 'win') box.innerHTML = `<small>${TDM.finished(s) ? 'Champion' : 'Winner'}</small><div class="light"></div><div class="who"><div>${img(s[w].flag)}<b style="font-size:${fitPx(s[w].name, 1500, 170)}px">${esc(s[w].name)}</b></div><span>${TDM.wins(s, w)} : ${TDM.wins(s, w === 'a' ? 'b' : 'a')}</span>${king(s, w)}${stats(s)}</div>`;
    else {
      const rows = kind === 'table final'
        ? TDM.places(s).map((p, i) => row(s, i + 1, p, [i ? '' : 'CHAMPION', esc(prizes(s)[i] || '')].filter(Boolean).join('<br>'), i < 3 ? 'm' + (i + 1) : ''))
        : [row(s, '⚔', s.a, 'PLAYING', 'now a'), row(s, '⚔', s.b, 'PLAYING', 'now b')]
          .concat(s.queue.map((p, i) => row(s, i + 1, p, 'NEXT'))).concat(s.out.slice().reverse().map(p => row(s, '✕', p, 'OUT', 'gone')));
      box.innerHTML = `<h1>${kind === 'table final' ? 'Final standings' : 'Tournament'}</h1><h2>${esc(s.title)}</h2><ol class="${rows.length > 10 ? 'two' : ''}">${rows.slice(0, 20).join('')}</ol>${rows.length > 20 ? `<p>+ ${rows.length - 20} more</p>` : ''}`;
    }
    box.querySelectorAll('ol li').forEach((li, i) => li.style.setProperty('--i', i));
    box.querySelectorAll('ol li b').forEach(b => { const k = b.clientWidth / b.scrollWidth; if (k < 1) b.style.fontSize = Math.floor(parseFloat(getComputedStyle(b).fontSize) * k * .98) + 'px'; });      // a long name next to a long prize
    if (kind === 'vs' && s.vote) { box.querySelector('.poll').prepend(TDM.canvasQR(TDM.link('vote', room), 420)); poll(s); votes(); }
  }

  let last = '';
  function tick() {
    if (!cur) return;
    const ms = TDM.left(cur), key = String(cur.clock.at);
    $('rnd').textContent = TDM.mmss(ms);
    $('rnd').className = 'rnd' + (cur.done ? '' : ms < 30000 ? ' hot' : '');
    $('goal').textContent = cur.done === 'd' ? 'Draw' : cur.done ? 'Map over' : !ms ? 'Time is up' : cur.title;
    if (cur.clock.at !== null && !cur.done && ms > 58000 && ms <= 60000 && last !== key) { last = key; banner('Last minute!', 'gold'); fx('minute'); }
    times();
    const bl = document.querySelector('.break:not(.bye) .left');
    if (bl) { const r = TDM.breakLeft(cur); bl.textContent = TDM.mmss(r); bl.previousElementSibling.textContent = r ? 'Tanaffus' : 'Birozdan so\'ng'; }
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
      $('p' + x).innerHTML = Array.from({ length: Math.ceil(s.maps / 2) }, (_, i) => `<i class="${i < TDM.wins(s, x) ? 'on' : ''}"></i>`).join('') + (s.streak.x === x ? `<u>${s.streak.n > 1 ? `👑 ${s.streak.n} WINS IN A ROW` : '1 WIN'}</u>` : '');
    }
    const n = TDM.mapNo(s);
    $('ttl').textContent = n > s.maps ? 'EXTRA MAP' : `MAP ${n}/${s.maps}`;
    tick();
    $('hud').classList.toggle('off', s.scene !== 'game');
    full(s); mapCard(s); strip(s); top3(s); qr(s); sponsLoad(s);
    if (prev) { events(prev, s); if (s.spn !== prev.spn && s.scene === 'game' && spons.length) sponCard(); }
    prev = s; tick();
  }

  render(TDM.fresh()); prev = null;
  TDM.open(room, render).load();
})();
