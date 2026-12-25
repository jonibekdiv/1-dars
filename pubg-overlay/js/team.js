/* The captain fills in the team's name, logo and players (team.html?room=…&k=<secret link>); the admin confirms it */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  const K = new URLSearchParams(location.search).get('k') || '', FLAGS = [['', 'Tanlanmagan'], ['uz', "O'zbekiston"], ['kz', "Qozog'iston"], ['kg', "Qirg'iziston"], ['tj', 'Tojikiston'], ['tm', 'Turkmaniston'], ['ru', 'Rossiya'], ['tr', 'Turkiya'], ['az', 'Ozarbayjon'], ['kr', 'Koreya']];
  let d = { name: '', tag: '', flag: '', logo: '', players: ['', '', '', ''] }, status = 'open', msg = '', bad = false, busy = false;
  let team = '', cfg = null, edit = null;

  /* the logo is made small on the phone: at most 400 px, transparent background stays */
  function shrink(file) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src); res(c.toDataURL('image/webp', .85));
      };
      im.onerror = () => res(''); im.src = URL.createObjectURL(file);
    });
  }
  function render() {
    const st = status === 'sent' ? ["Yuborildi. Admin tasdiqlashini kuting. Kerak bo'lsa, o'zgartirib qayta yuborsa bo'ladi.", 'ok'] : status === 'ok' ? ['Admin tasdiqladi. Jamoangiz turnir jadvalida shu ma\'lumot bilan chiqadi.', 'ok'] : status === 'no' ? ['Admin qaytardi. Ma\'lumotni tekshirib, qayta yuboring.', 'err'] : null;
    $('form-box').innerHTML = `${msg ? `<p class="msg ${bad ? 'err' : 'ok'}" role="status">${esc(msg)}</p>` : st ? `<p class="msg ${st[1]}" role="status">${st[0]}</p>` : '<p class="hint">To\'ldirib, pastdagi tugma bilan yuboring. Admin tasdiqlagach efirda chiqadi.</p>'}<details id="fd" ${edit ? 'open' : ''}><summary>✏️ Jamoa ma'lumotlari${status === 'ok' ? ' · ✅ tasdiqlangan' : ''}</summary>
      <form id="f"><div class="lg-up"><div class="pic">${d.logo ? `<img src="${esc(d.logo)}" alt="Jamoa logosi">` : '🛡'}</div><label>${d.logo ? 'Logoni almashtirish' : 'Logo yuklash'}<input type="file" accept="image/*" id="logo"></label></div>
      <label class="fld"><span>Jamoa nomi</span><input name="name" maxlength="40" required value="${esc(d.name)}"></label>
      <label class="fld"><span>Qisqa nomi (6 belgigacha, ixtiyoriy)</span><input name="tag" maxlength="6" autocapitalize="characters" value="${esc(d.tag)}"></label>
      <label class="fld"><span>Davlat</span><select name="flag">${FLAGS.concat(FLAGS.some(f => f[0] === d.flag) ? [] : [[d.flag, d.flag.toUpperCase()]]).map(f => `<option value="${esc(f[0])}" ${f[0] === d.flag ? 'selected' : ''}>${esc(f[1])}</option>`).join('')}</select></label>
      ${d.players.map((p, i) => `<label class="fld"><span>${i + 1}-o'yinchi niki (o'yindagidek)</span><input data-p="${i}" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(p)}"></label>`).join('')}
      ${d.players.length < 6 ? `<p><button type="button" class="share" id="more">+ Zaxira o'yinchi</button></p>` : ''}
      <button class="big" ${busy ? 'disabled' : ''}>${busy ? 'Yuborilyapti…' : status === 'open' ? 'Adminga yuborish' : 'Qayta yuborish'}</button></form></details>`;
    $('fd').addEventListener('toggle', e => { edit = e.target.open; });
  }
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.p) d.players[+t.dataset.p] = t.value; else if (t.name) d[t.name] = t.value; });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'logo' || !e.target.files[0]) return;
    const s = await shrink(e.target.files[0]); if (s) { d.logo = s; msg = ''; } else { msg = 'Bu rasm ochilmadi. PNG yoki JPG tanlang.'; bad = true; }
    render();
  });
  document.addEventListener('click', e => { if (e.target.id === 'more') { d.players.push(''); render(); const i = document.querySelector(`[data-p="${d.players.length - 1}"]`); if (i) i.focus(); } });
  document.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const pl = d.players.map(x => x.trim()).filter(Boolean);
    if (!d.name.trim() || !pl.length) { msg = !d.name.trim() ? 'Jamoa nomini yozing' : 'Kamida bitta o\'yinchini yozing'; bad = true; render(); scrollTo(0, 0); return; }
    busy = true; render();
    const err = await Store.formSend(K, { name: d.name.trim(), tag: d.tag.trim(), flag: d.flag, logo: d.logo, players: pl });
    busy = false; bad = !!err; msg = err || ''; if (!err) status = 'sent';
    render(); scrollTo({ top: 0, behavior: 'smooth' });
  });
  /* ---------- room ID / password and the statistics of this team (read again every few seconds) ---------- */
  let shownCards = '', shownStats = '';
  const put = (id, html, was) => { if (html !== was) $(id).innerHTML = html; return html; };
  function codesHtml(list, live) {
    const l = (list || []).filter(c => c.no >= live.matchNo);
    if (!l.length) return '<p class="hint">🔑 Room ID va parol admin yuborishi bilan shu yerda chiqadi.</p>';
    const rot = String(cfg.rot || '').split(',').map(x => x.trim().toUpperCase());
    return l.map(c => `<div class="code"><h3>🔑 ${c.no}-match${rot[c.no - 1] ? ' · ' + esc(rot[c.no - 1]) : ''}</h3>${[['Room ID', c.id], ['Parol', c.pw]].filter(x => x[1]).map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><button type="button" class="share" data-copy="${esc(x[1])}">Nusxa</button></div>`).join('')}</div>`).join('');
  }
  function statsHtml(hist, live) {
    const t = cfg.teams.find(x => x.id === team); if (!t) return '';
    const sh = U.stageHist(cfg, hist), rows = U.overall(cfg, sh), rank = rows.findIndex(r => r.t.id === team), me = rows[rank], played = sh.matches.length;
    if (!me) return '<p class="hint">Jamoangiz hozirgi bosqichda qatnashmayapti.</p>';
    const ms = sh.matches.map(m => ({ m, r: U.matchRows(cfg, m).find(x => x.t.id === team), has: !!(m.teams || {})[team] })).filter(x => x.has);
    const tiles = [['Umumiy o\'rin', played ? `${rank + 1} / ${rows.length}` : '-'], ['Jami ochko', me.total], ['Kill', me.elims], ['WWCD', me.wwcd], ['Match', ms.length]];
    let now = '';
    if (Object.keys(live.players).length) {
      const lr = U.liveRanking(cfg, live), i = lr.findIndex(r => r.t.id === team), r = lr[i];
      if (r) now = `<div class="now-match"><h3>🔴 Hozirgi match ${live.matchNo}${live.map ? ' · ' + esc(live.map) : ''}</h3><p>${r.out ? `Jamoa o'yindan chiqdi${r.place ? `, <b>${r.place}-o'rin</b>` : ''}` : `Tirik: <b>${r.alive}</b> o'yinchi · hozir <b>${i + 1}-o'rin</b>`} · Kill: <b>${r.elims}</b></p></div>`;
    }
    const match = ms.length ? `<h3>Matchlar bo'yicha</h3><div class="scroll"><table><tr><th class="l">Match</th><th>O'rin</th><th>Kill</th><th>O'rin bali</th><th>Jami</th></tr>${ms.map(x => `<tr class="${x.r.place === 1 ? 'top' : ''}"><td class="l">${x.m.no} · ${esc(x.m.map || '')}</td><td>${x.r.place || '-'}</td><td>${x.r.elims}</td><td>${x.r.pp}</td><td class="t">${x.r.total}</td></tr>`).join('')}<tr class="sum"><td class="l">Jami</td><td></td><td>${me.elims}</td><td>${me.pp}</td><td class="t">${me.total}</td></tr></table></div>` : '<p class="hint">Hali yakunlangan match yo\'q. Statistika birinchi matchdan keyin chiqadi.</p>';
    const kills = (m, id) => (m.players || {})[id] ? m.players[id].k || 0 : null;
    const players = ms.length ? `<h3>O'yinchilar killari</h3><div class="scroll"><table><tr><th class="l">O'yinchi</th>${ms.map(x => `<th>M${x.m.no}</th>`).join('')}<th>Jami</th></tr>${t.players.map(p => { const k = ms.map(x => kills(x.m, p.id)); return `<tr><td class="l">${esc(p.name)}</td>${k.map(v => `<td>${v === null ? '-' : v}</td>`).join('')}<td class="t">${k.reduce((n, v) => n + (v || 0), 0)}</td></tr>`; }).join('')}</table></div>` : '';
    return `<div class="tiles">${tiles.map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join('')}</div>${now}${match}${players}<p><a class="share" href="table.html?room=${encodeURIComponent(new URLSearchParams(location.search).get('room') || '')}">📊 Umumiy reyting jadvali</a></p>`;
  }
  async function refresh() {
    const [codes, pub, hist, lv] = await Promise.all([Store.codesGet(K), Store.load('pub'), Store.load('history'), Store.load('live')]);
    if (!pub) return;
    cfg = U.normConfig(pub); const live = lv ? U.normLive(lv) : U.defLive(1), h = U.normHist(hist);
    if (codes) shownCards = put('codes-box', codesHtml(codes, live), shownCards);
    shownStats = put('stats-box', statsHtml(h, live), shownStats);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '✔ Olindi'; } catch (x) { prompt('Nusxalab oling:', b.dataset.copy); }
  });
  (async () => {
    const f = K ? await Store.formGet(K) : null, pub = f ? await Store.load('pub') : null;
    if (!f) { $('main').innerHTML = `<p class="msg err">${f === undefined ? 'Internet yo\'q. Sahifani yangilang.' : 'Havola noto\'g\'ri yoki eskirgan. Turnir adminidan yangisini so\'rang.'}</p>`; return; }
    if (pub) {
      cfg = U.normConfig(pub); const t = cfg.teams.find(x => x.id === f.team); team = f.team; U.setTheme(cfg.theme);
      $('brand').innerHTML = `${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.title)}</b><span>${esc(cfg.stage)}</span></div>`;
      if (t) d = { name: t.name || '', tag: U.noTag(t) ? '' : t.tag || '', flag: t.flag || '', logo: /^data:image\/(png|jpeg|webp);base64,/.test(t.logo || '') ? t.logo : '', players: t.players.map(p => /^(p|player ?)\d*$/i.test(p.name) || /_player\d+$/i.test(p.name) ? '' : p.name).slice(0, 6) };
    }
    status = f.status; if (f.data && status !== 'ok') d = Object.assign(d, f.data, { players: f.data.players.slice() });
    while (d.players.length < 4) d.players.push('');
    edit = status === 'open' || status === 'no';
    $('main').innerHTML = `<h2>${esc(d.name || 'Jamoangiz')}</h2><div id="codes-box"></div><div id="stats-box"></div><div id="form-box"></div>`;
    render(); await refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 10000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  })();
})();
