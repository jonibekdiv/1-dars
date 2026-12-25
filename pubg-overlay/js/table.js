/* Public standings page for viewers: read-only, refreshes itself every few seconds */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  let cfg = null, live = U.defLive(1), hist = U.normHist(), tab = 'overall', last = '', shown = '', at = 0;

  const flag = t => { const u = U.flagUrl(t.flag); return u ? `<img class="fl" src="${u}" alt="">` : ''; };
  const logo = t => t.logo ? `<img class="lg" src="${esc(t.logo)}" alt="">` : '<i class="lg"></i>';
  const team = (t, extra) => `<td class="l"><a class="tm" href="#team=${encodeURIComponent(t.id)}">${logo(t)}${flag(t)}<b>${esc(t.name || U.tag(t))}</b><span>${esc(t.name ? U.tag(t) : '')}</span>${extra || ''}</a></td>`;
  const pips = pl => `<span class="pips">${pl.map(p => `<i class="${p.st === 'd' ? '' : p.st === 'k' ? 'k' : 'a'}"></i>`).join('')}</span>`;

  /* the next planned game with a running countdown (filled in by tickNext) */
  function nextBar() {
    const g = U.nextGames(cfg)[0]; if (!g) return '';
    const run = g.at <= Date.now();
    return `<a class="next ${run ? 'run' : ''}" href="#plan"><i>${run ? '🔴' : '🗓'}</i><div><b>${run ? 'Hozir o\'ynalmoqda' : 'Keyingi o\'yin'}: ${esc(g.name || g.map || 'Match')}</b><span>${U.day(g.at)} ${U.hm(g.at)}${g.map && g.name ? ' · ' + esc(g.map) : ''}</span></div>${run ? '' : `<em data-at="${g.at}"></em>`}</a>`;
  }
  const podium = rows => rows.length < 3 || !rows[0].total ? '' : `<div class="pod">${[1, 0, 2].map(i => { const r = rows[i], t = r.t; return `<a class="p${i + 1}" href="#team=${encodeURIComponent(t.id)}"><i>${i + 1}</i>${t.logo ? `<img src="${esc(t.logo)}" alt="">` : `<u>${esc(U.tag(t))}</u>`}<b>${esc(t.name || U.tag(t))}</b><span>${r.total} ochko</span></a>`; }).join('')}</div>`;
  function plan() {
    const now = Date.now(), days = [];
    cfg.sched.forEach(g => { const d = U.day(g.at); let x = days[days.length - 1]; if (!x || x.d !== d) days.push(x = { d, l: [] }); x.l.push(g); });
    if (!days.length) return '<p class="hint">O\'yinlar jadvali hali kiritilmagan.</p>';
    return nextBar() + days.map(x => `<h2>${x.d}</h2><div class="plan">${x.l.map(g => { const st = g.at > now ? '' : g.at > now - 40 * 6e4 ? 'run' : 'old'; return `<div class="${st}"><b>${U.hm(g.at)}</b><span>${esc(g.name || 'Match')}<small>${esc(g.map)}</small></span><em>${st === 'run' ? 'HOZIR' : st === 'old' ? 'TUGAGAN' : ''}</em></div>`; }).join('')}</div>`).join('') + '<p class="hint">Vaqt sizning telefoningiz soati bo\'yicha.</p>' + shareBtn;
  }
  function tickNext() { document.querySelectorAll('[data-at]').forEach(e => { const s = Math.ceil((+e.dataset.at - Date.now()) / 1000); if (s <= 0) return render(); e.textContent = s >= 86400 ? Math.floor(s / 86400) + ' kun' : U.hms(s); }); }
  setInterval(tickNext, 1000);
  function overall() {
    const sh = U.stageHist(cfg, hist), rows = U.overall(cfg, sh), mp = U.matchPoint(cfg, sh);
    const mark = r => mp.champ === r.t.id ? '<em class="ch">CHEMPION</em>' : mp.mp[r.t.id] ? '<em>MATCH POINT</em>' : '';
    return nextBar() + podium(sh.matches.length ? rows : []) + `<h2>${esc(cfg.stage)} · ${sh.matches.length} match${mp.on ? ` · Match point: ${mp.target}` : ''}</h2>
      <table><tr><th>#</th><th class="l">Jamoa</th><th>WWCD</th><th>O'rin</th><th>Kill</th><th>Jami</th></tr>
      ${rows.map((r, i) => `<tr class="${i < 3 ? 'top' : ''}"><td class="n">${i + 1}</td>${team(r.t, mark(r))}<td>${r.wwcd}</td><td>${r.pp}</td><td>${r.elims}</td><td class="t">${r.total}</td></tr>`).join('')}</table>`;
  }
  function liveTab() {
    const rows = U.liveRanking(cfg, live), alive = rows.reduce((n, r) => n + r.alive, 0);
    if (!Object.keys(live.players).length) return `<h2>Match ${live.matchNo} · ${esc(live.map)}</h2><p class="hint">Match hali boshlanmagan.</p>`;
    return `<h2>Match ${live.matchNo} · ${esc(live.map)} · tirik: ${alive} o'yinchi, ${rows.filter(r => !r.out).length} jamoa</h2>
      <table><tr><th>#</th><th class="l">Jamoa</th><th>Holat</th><th>Kill</th></tr>
      ${rows.map((r, i) => `<tr class="${r.out ? 'out' : ''}"><td class="n">${r.out && r.place ? r.place : i + 1}</td>${team(r.t)}<td>${pips(r.pl)}</td><td class="t">${r.elims}</td></tr>`).join('')}</table>
      <p class="hint"><span class="pips"><i class="a"></i></span> tirik · <span class="pips"><i class="k"></i></span> nok · <span class="pips"><i></i></span> o'lgan</p>`;
  }
  function matches() {
    const ms = U.stageHist(cfg, hist).matches.slice().reverse();
    if (!ms.length) return '<p class="hint">Hali yakunlangan match yo\'q.</p>';
    return ms.map((m, k) => `<details ${k === 0 ? 'open' : ''}><summary>Match ${m.no} · ${esc(m.map || '')}</summary>
      <table><tr><th>#</th><th class="l">Jamoa</th><th>O'rin</th><th>Kill</th><th>Jami</th></tr>
      ${U.matchRows(cfg, m).map((r, i) => `<tr class="${r.place === 1 ? 'top' : ''}"><td class="n">${i + 1}</td>${team(r.t)}<td>${r.place || '-'}</td><td>${r.elims}</td><td class="t">${r.total}</td></tr>`).join('')}</table></details>`).join('');
  }
  /* ---------- team and player pages (table.html#team=id, #player=id): all finished matches ---------- */
  const stageName = sid => (cfg.stages.find(s => s.id === (sid || 'main')) || {}).name || '';
  const tiles = a => `<div class="tiles">${a.map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join('')}</div>`;
  function chart(vals, title) {
    if (vals.length < 2) return '';                                 // one point is not a line
    const W = 640, H = 220, max = Math.max(1, ...vals), x = i => vals.length === 1 ? W / 2 : 30 + i * (W - 60) / (vals.length - 1), y = v => H - 34 - v / max * (H - 70);
    const every = Math.ceil(vals.length / 12);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><text x="12" y="20">${esc(title)}</text>` +
      `<polyline fill="none" stroke="var(--acc)" stroke-width="4" stroke-linejoin="round" points="${vals.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>` +
      vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="var(--acc)"/>` + (i % every === 0 || i === vals.length - 1 ? `<text x="${x(i)}" y="${y(v) - 10}" text-anchor="middle">${v}</text><text x="${x(i)}" y="${H - 10}" text-anchor="middle">M${i + 1}</text>` : '')).join('') + '</svg>';
  }
  const shareBtn = '<p><button class="share" data-share="1">🔗 Havolani ulashish</button></p>';
  function teamPage(id) {
    const t = cfg.teams.find(x => x.id === id);
    if (!t) return '<p class="hint">Jamoa topilmadi.</p>';
    const ms = hist.matches.filter(m => m.teams && m.teams[id]).map(m => { const r = m.teams[id], pp = U.placePts(cfg, r.place), kills = r.elims || 0; return { m, place: r.place, kills, total: pp + kills * (cfg.points.kill || 0) }; });
    let sum = 0; const cum = ms.map(x => (sum += x.total));
    const places = ms.filter(x => x.place), tot = U.playerTotals(cfg, hist, null);
    const sh = U.stageHist(cfg, hist), rows = U.overall(cfg, sh), rank = sh.matches.length ? rows.findIndex(r => r.t.id === id) + 1 : 0;
    return `<div class="prof">${t.logo ? `<img src="${esc(t.logo)}" alt="">` : ''}<div><h2>${esc(t.name || U.tag(t))}</h2>${flag(t)} ${esc(U.tag(t) || '')}</div></div>` +
      tiles([['Umumiy o\'rin', rank ? rank + ' / ' + rows.length : '-'], ['Jami ochko', sum], ['Match', ms.length], ['Kill', ms.reduce((n, x) => n + x.kills, 0)], ['WWCD', ms.filter(x => x.place === 1).length], ['O\'rtacha o\'rin', places.length ? (places.reduce((n, x) => n + x.place, 0) / places.length).toFixed(1) : '-']]) +
      chart(cum, 'Ochkolar o\'sishi') +
      `<div class="roster">${t.players.map(p => `<a href="#player=${encodeURIComponent(p.id)}">${esc(p.name)} · ${(tot[p.id] || {}).k || 0} kill</a>`).join('')}</div>` +
      (ms.length ? `<table><tr><th class="l">Match</th><th>O'rin</th><th>Kill</th><th>Jami</th></tr>${ms.map(x => `<tr class="${x.place === 1 ? 'top' : ''}"><td class="l">${x.m.no} · ${esc(x.m.map || '')} <small>${esc(stageName(x.m.sid))}</small></td><td>${x.place || '-'}</td><td>${x.kills}</td><td class="t">${x.total}</td></tr>`).join('')}</table>` : '<p class="hint">Hali match yo\'q.</p>') + shareBtn;
  }
  /* the player's own picture for a story: shared from the phone, or saved as a file */
  async function playerCard(id, btn) {
    const e = U.index(cfg).p[id]; if (!e || btn.disabled) return;
    const label = btn.textContent; btn.disabled = true; btn.textContent = 'Tayyorlanyapti…';
    try {
      const ms = hist.matches.filter(m => m.players && m.players[id]).map(m => ({ m, s: m.players[id] })), sum = k => ms.reduce((n, x) => n + (+x.s[k] || 0), 0);
      const tot = U.playerTotals(cfg, hist, null), all = Object.keys(tot).filter(x => U.index(cfg).p[x]).sort((a, b) => tot[b].k - tot[a].k || tot[b].dmg - tot[a].dmg || tot[b].kn - tot[a].kn), rank = all.indexOf(id) + 1;
      const best = ms.slice().sort((a, b) => (b.s.k || 0) - (a.s.k || 0))[0];
      const blob = await Exporter.player({ theme: cfg.theme, winter: cfg.theme === 'winter', brand: { logo: cfg.logo, title: cfg.title }, sub: [cfg.stage, ms.length + ' MATCH'].join('  ▪  '), name: e.p.name, photo: U.photo(e.t, e.p), team: e.t.name || U.tag(e.t), tlogo: e.t.logo, flag: U.flagUrl(e.t.flag),
        rank: rank && rank <= 10 && tot[id].k ? rank : 0, tiles: [[sum('k'), 'KILL'], [Math.round(sum('dmg')), 'DAMAGE'], [sum('kn'), 'NOK'], [ms.length, 'MATCH']], best: best && best.s.k ? `Eng yaxshi match: ${best.s.k} kill${best.m.map ? ' ▪ ' + best.m.map : ''}` : '' });
      if (!blob) throw new Error('no picture');
      const name = String(e.p.name).replace(/[^\w-]+/g, '_').slice(0, 40) + '-story.png', f = new File([blob], name, { type: 'image/png' });
      if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    } catch (x) { alert('Rasm tayyorlanmadi, qayta urinib ko\'ring'); } finally { btn.disabled = false; btn.textContent = label; }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (b) playerCard(b.dataset.card, b); });
  function playerPage(id) {
    const e = U.index(cfg).p[id];
    if (!e) return '<p class="hint">O\'yinchi topilmadi.</p>';
    const ms = hist.matches.filter(m => m.players && m.players[id]).map(m => ({ m, s: m.players[id] }));
    const sum = k => ms.reduce((n, x) => n + (+x.s[k] || 0), 0), surv = ms.filter(x => x.s.surv != null);
    return `<div class="prof">${e.t.logo ? `<img src="${esc(e.t.logo)}" alt="">` : ''}<div><h2>${esc(e.p.name)}</h2><a class="pl" href="#team=${encodeURIComponent(e.t.id)}">${flag(e.t)} ${esc(e.t.name || U.tag(e.t))} ›</a></div></div>` +
      tiles([['Kill', sum('k')], ['Nok', sum('kn')], ['Damage', Math.round(sum('dmg'))], ['Match', ms.length], ['Eng ko\'p kill', Math.max(0, ...ms.map(x => x.s.k || 0))], ['O\'rtacha yashash', surv.length ? U.mmss(surv.reduce((n, x) => n + x.s.surv, 0) / surv.length) : '-']]) +
      chart(ms.map(x => x.s.k || 0), 'Matchlardagi kill') +
      (ms.length ? `<table><tr><th class="l">Match</th><th>Kill</th><th>Nok</th><th>Damage</th></tr>${ms.map(x => `<tr><td class="l">${x.m.no} · ${esc(x.m.map || '')} <small>${esc(stageName(x.m.sid))}</small></td><td>${x.s.k || 0}</td><td>${x.s.kn || 0}</td><td>${Math.round(+x.s.dmg || 0)}</td></tr>`).join('')}</table><p><button class="share main" data-card="${esc(id)}">📸 Story uchun kartamni olish</button></p>` : '<p class="hint">Hali match yo\'q.</p>') + shareBtn;
  }
  function playersTab() {
    const tot = U.playerTotals(cfg, hist, null), ix = U.index(cfg);
    const ids = Object.keys(ix.p).sort((a, b) => ((tot[b] || {}).k || 0) - ((tot[a] || {}).k || 0) || ((tot[b] || {}).dmg || 0) - ((tot[a] || {}).dmg || 0));
    if (!ids.length) return '<p class="hint">O\'yinchilar hali yo\'q.</p>';
    return `<table><tr><th>#</th><th class="l">O'yinchi</th><th>Kill</th><th>Nok</th><th>Damage</th></tr>${ids.slice(0, 100).map((id, i) => { const e = ix.p[id], s = tot[id] || {}; return `<tr class="${i < 3 ? 'top' : ''}"><td class="n">${i + 1}</td><td class="l"><a class="pl" href="#player=${encodeURIComponent(id)}"><b>${esc(e.p.name)}</b> <small>${esc(U.tag(e.t) || e.t.name)}</small></a></td><td class="t">${s.k || 0}</td><td>${s.kn || 0}</td><td>${Math.round(s.dmg || 0)}</td></tr>`; }).join('')}</table>`;
  }
  const route = () => { const m = /^#(team|player)=(.+)$/.exec(location.hash); return m ? { kind: m[1], id: decodeURIComponent(m[2]) } : null; };
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  document.getElementById('main').addEventListener('click', e => {
    if (!e.target.closest('[data-share]')) return;
    const url = location.href;
    if (navigator.share) navigator.share({ title: document.title, url }).catch(() => { /* closed */ });
    else (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => alert('Havola nusxalandi'), () => prompt('Havola:', url));
  });

  function render() {
    if (!cfg) return;
    U.setTheme(new URLSearchParams(location.search).get('theme') || cfg.theme);
    $('planTab').hidden = !cfg.sched.length;
    if (location.hash === '#plan' && tab !== 'plan') { tab = 'plan'; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.v === tab)); }
    const r = route();
    const html = r ? (r.kind === 'team' ? teamPage(r.id) : playerPage(r.id)) : tab === 'overall' ? overall() : tab === 'live' ? liveTab() : tab === 'players' ? playersTab() : tab === 'plan' ? plan() : matches();
    const key = tab + location.hash + html + cfg.title;
    if (key !== last) {
      last = key;
      const open = [...document.querySelectorAll('#main details')].map(d => d.open);
      $('brand').innerHTML = `${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.title)}</b><span>${esc(cfg.stage)}</span></div>`;
      const view = tab + location.hash; $('main').classList.toggle('in', view !== shown); shown = view;      // the entrance plays when a page is opened, not on every refresh
      $('main').innerHTML = html; tickNext();
      if (tab === 'matches' && open.length) document.querySelectorAll('#main details').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i]; });
      document.title = cfg.title + ' — jonli jadval';
    }
    $('foot').textContent = at ? 'Yangilandi: ' + new Date(at).toLocaleTimeString() : '';
  }
  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    tab = b.dataset.v; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); render();
  });

  Store.on('pub', d => { cfg = U.normConfig(d); at = Date.now(); render(); });
  Store.on('live', d => { if ((d._s || 0) < (live._s || 0)) return; live = U.normLive(d); at = Date.now(); render(); });
  Store.on('history', d => { hist = U.normHist(d); at = Date.now(); render(); });
  (async () => {
    await Store.init();
    const [p, l, h] = await Promise.all([Store.load('pub'), Store.load('live'), Store.load('history')]);
    if (!p) { $('main').innerHTML = '<p class="hint">Turnir hali sozlanmagan.</p>'; }
    else cfg = U.normConfig(p);
    live = U.normLive(l); hist = U.normHist(h); at = Date.now();
    render();
    Store.poll(10000, ['live', 'history']);
    Store.poll(120000, ['pub']);
  })();
})();
