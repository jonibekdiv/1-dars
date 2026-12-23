/* Viewers' page: guess the winner of every match and collect points; vote when the admin opens a poll */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  let cfg = null, poll = null, votes = {}, board = null, msg = '', bad = false, busy = false, last = '', tab = '', edit = false;
  const keep = {};
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return keep[k] || ''; } };
  const put = (k, v) => { keep[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const dev = get('pgo:device') || (d => { put('pgo:device', d); return d; })(U.uid() + U.uid() + U.uid());
  const say = (t, err) => { msg = t; bad = !!err; };
  const teamBtn = (t, on, off, bar) => `<button data-t="${esc(t.id)}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off ? 'disabled' : ''}>${bar === null ? '' : `<i style="width:${bar}%"></i>`}${t.logo ? `<img src="${esc(t.logo)}" alt="">` : ''}<b>${esc(t.name || U.tag(t))}</b>${bar === null ? (on ? '<span>✔</span>' : '') : `<span>${bar}%</span>`}</button>`;

  function pollHtml() {
    const total = Object.values(votes).reduce((a, b) => a + b, 0), my = get('pgo:vote:' + poll.id), show = my || !poll.open;
    return `<h2>${poll.open ? 'Kim yutadi?' : 'Ovoz berish yopildi'} · ${total} ta ovoz</h2><div class="vl">` +
      U.teams(cfg).map(t => teamBtn(t, my === t.id, show || busy, show ? (total ? Math.round(100 * (votes[t.id] || 0) / total) : 0) : null)).join('') + '</div>';
  }
  function predHtml() {
    if (!board) return '<p class="hint">Yuklanmoqda…</p>';
    const me = board.me ? `<p class="msg">Sizning natijangiz: <b>${board.me.pos}-o'rin</b>, ${board.me.pts} ochko, ${board.me.hits} ta to'g'ri topilgan</p>` : '';
    if (!board.match) return me + '<h2>Bashorat hozir yopiq</h2><p class="hint">Match ketyapti yoki hali ochilmagan. Keyingi match oldidan yana ochiladi, sahifa o\'zi yangilanadi.</p>';
    const nick = get('pgo:nick'), no = board.match.split(':').pop();
    return me + `<h2>${esc(no)}-matchda kim yutadi?</h2><p class="hint">Topgan jamoangiz 1-o'rin olsa 10 ochko, 2–3-o'rin olsa 3 ochko. Match boshlanguncha o'zgartirsa bo'ladi.${board.count ? ` Hozircha ${board.count} ta bashorat.` : ''}</p>` +
      `<label class="fld"><span>Ismingiz (jadvalda ko'rinadi)</span><input id="nick" maxlength="20" autocomplete="nickname" placeholder="Masalan: Sardor" value="${esc(nick)}"></label>` +
      '<div class="vl">' + U.teams(cfg).map(t => teamBtn(t, board.mine === t.id, busy, null)).join('') + '</div>';
  }
  const topHtml = () => !board ? '<p class="hint">Yuklanmoqda…</p>' : `<h2>Eng yaxshi bashoratchilar</h2>` + (board.top.length ? `<ol class="pb">${board.top.map(x => `<li class="${x.me ? 'me' : ''}"><i>${x.pos}</i><b>${esc(x.nick)}</b><small>${x.hits}/${x.n}</small><em>${x.pts}</em></li>`).join('')}</ol>` : '<p class="hint">Hali hech kim ochko olmagan. Birinchi match tugagach chiqadi.</p>');

  function render() {
    if (!cfg) return;
    U.setTheme(cfg.theme);
    const T = [cfg.predict && ['pred', '🔮 Bashorat'], poll && ['poll', '🗳 Ovoz berish'], cfg.predict && ['top', '🏅 Reyting']].filter(Boolean);
    if (!T.some(t => t[0] === tab)) tab = poll && poll.open && !get('pgo:vote:' + poll.id) ? 'poll' : (T[0] || [''])[0];
    const html = (T.length > 1 ? `<div class="vt">${T.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>` : '') +
      (msg ? `<p class="msg ${bad ? 'err' : 'ok'}" role="status">${esc(msg)}</p>` : '') +
      (tab === 'poll' ? pollHtml() : tab === 'pred' ? predHtml() : tab === 'top' ? topHtml() : '<p class="hint">Hozircha so\'rov yo\'q. Birozdan so\'ng qayta kiring.</p>');
    if (html !== last && !(document.activeElement && document.activeElement.id === 'nick' && !edit)) { last = html; $('main').innerHTML = html; }
    edit = false;
    $('brand').innerHTML = `${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.title)}</b><span>${esc(cfg.stage)}</span></div>`;
  }
  async function refresh() {
    const [l, p, b] = await Promise.all([Store.load('live'), Store.load('pub'), Store.predictBoard(dev)]);
    if (p) cfg = U.normConfig(p);
    if (b) { if (board && board.match !== b.match) msg = ''; board = b; }
    if (l) { const np = (l.show || {}).poll || null; if ((np || {}).id !== (poll || {}).id) { votes = {}; if (tab === 'poll') msg = ''; } poll = np; }
    if (poll) { const v = await Store.votes(poll.id); if (v) votes = v; }
    render();
  }
  $('main').addEventListener('input', e => { if (e.target.id === 'nick') put('pgo:nick', e.target.value); });
  $('main').addEventListener('click', async e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; msg = ''; edit = true; render(); return; }
    const b = e.target.closest('button[data-t]'); if (!b || busy) return;
    const id = b.dataset.t;
    if (tab === 'pred') {
      const n = get('pgo:nick').trim(); if (n.length < 2) { say('Avval ismingizni yozing', true); edit = true; render(); const i = $('nick'); if (i) i.focus(); return; }
      busy = true; edit = true; render();
      const err = await Store.predict(dev, n, id); busy = false;
      const t = cfg.teams.find(x => x.id === id);
      say(err || `Qabul qilindi: ${t ? t.name || U.tag(t) : ''}. Omad!`, err);
    } else {
      busy = true; render();
      const err = await Store.vote(poll.id, dev, id); busy = false;
      say(err || 'Ovozingiz qabul qilindi!', err); if (!err) put('pgo:vote:' + poll.id, id);
    }
    edit = true; const m = msg, w = bad; await refresh(); if (!msg) { say(m, w); render(); }
    scrollTo({ top: 0, behavior: 'smooth' });
  });
  (async () => {
    await Store.init();
    await refresh();
    if (!cfg) $('main').innerHTML = '<p class="hint">Turnir topilmadi.</p>';
    setInterval(() => { if (!document.hidden) refresh(); }, 8000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  })();
})();
