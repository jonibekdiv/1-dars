/* Pages for players (join.html) and viewers (vote.html). They only read the public state and send one request. */
(() => {
  const $ = id => document.getElementById(id), page = document.body.dataset.page;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const room = new URLSearchParams(location.search).get('r') || '';
  let mem = {}; try { mem = JSON.parse(localStorage.getItem('tdm:guest') || '{}'); } catch (e) { /* private mode */ }
  const keep = () => { try { localStorage.setItem('tdm:guest', JSON.stringify(mem)); } catch (e) { /* private mode */ } };
  if (!mem.dev) { mem.dev = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); keep(); }
  let s = null, busy = false, html = '';
  const put = h => { if (h !== html) { html = h; $('main').innerHTML = h; } };
  const say = t => { $('msg').textContent = t; };
  const flag = c => TDM.FLAGS.includes(c) ? `<img src="img/flags/${c}.png" alt="">` : '';

  /* ---- sign-up ---- */
  const same = (p, m) => m && !!m.g && p.g === m.g;
  let me = null;      // {wait, id, pw}: the lobby is given only to the device of an accepted player
  const tgUrl = m => s.tg ? `https://t.me/${s.tg}?text=` + encodeURIComponent(`Assalomu alaykum! Turnirga yozilmoqchiman.\n\nNik: ${m.name}\nPUBG nik: ${m.g}\nBayroq: ${String(m.flag || '').toUpperCase()}\nTurnir: ${s.title}`) : '';
  const tgBtn = m => s.tg ? `<a class="btn go" href="${esc(tgUrl(m))}">✈ Telegramda jo'natish</a>` : '';
  const lobby = plays => me && (me.id || me.pw) ? `<div class="lobby"><h2>Lobbiga kiring</h2>${[['ID', me.id], ['Parol', me.pw]].map(([t, v]) => v ? `<div><small>${t}</small><b>${esc(v)}</b><button data-cp="${esc(v)}">Nusxalash</button></div>` : '').join('')}</div>` : `<p>${plays ? 'Lobby ID va parolini admin berganda shu yerda chiqadi.' : 'Lobby ID va paroli navbatingiz kelganda shu yerda chiqadi.'}</p>`;
  async function who() { if (page !== 'join' || !s || !mem['j:' + room]) return; const r = await TDM.rpc('tdm_me', { r: room, dv: mem.dev }); if (r) { r.n = r.wait ? 0 : ((me && me.n) || 0) + 1; me = r; if (!typing()) join(); } }
  /* a form being filled in is not redrawn */
  const typing = () => { const f = $('f'), m = mem['j:' + room]; return !!f && s.join && (!m || !!m.edit || f.contains(document.activeElement)); };
  /* the whole queue with estimated times */
  const when = i => { const w = TDM.wait(s, i), t = TDM.about(w.ms); return w.live ? t ? `taxminan ${t}dan keyin (~${TDM.clockAt(w.ms)})` : 'tez orada' : `turnir boshlangach taxminan ${t || '5 daqiqa'}dan keyin`; };
  function line() {
    const m = mem['j:' + room], ko = s.br && TDM.koNext(s).map((g, i) => ({ g, i })).filter(x => x.g.a && x.g.b);
    const h = s.br ? ko.length ? `<h2>Keyingi o'yinlar</h2><ol>${ko.map(({ g, i }, k) => { const t = TDM.about(TDM.wait(s, i).ms); return `<li${same(g.a, m) || same(g.b, m) ? ' class="me"' : ''}><i>${k + 1}</i><b>${esc(g.a.name)} — ${esc(g.b.name)}</b><span>${t ? '~' + t : 'tez orada'}</span></li>`; }).join('')}</ol><p>Vaqt taxminiy, duellar tezligiga qarab o'zgaradi.</p>` : '' : s.queue.length ? `<h2>Navbat</h2><ol>${s.queue.map((p, i) => { const w = TDM.wait(s, i), t = TDM.about(w.ms); return `<li${same(p, m) ? ' class="me"' : ''}><i>${i + 1}</i>${flag(p.flag)}<b>${esc(p.name)}</b><span>${t ? '~' + t : 'tez orada'}${w.live && t ? `<small>${TDM.clockAt(w.ms)}</small>` : ''}</span></li>`; }).join('')}</ol><p>${TDM.wait(s, 0).live ? 'Vaqt taxminiy, duellar tezligiga qarab o\'zgaradi.' : 'Vaqt turnir boshlangandan keyin hisoblanadi.'}</p>` : '';
    if ($('line').dataset.h !== h) { $('line').dataset.h = h; $('line').innerHTML = h; }
  }
  function join() {
    $('title').textContent = s.title;
    const m = mem['j:' + room], i = s.queue.findIndex(p => same(p, m)), plays = same(s.a, m) || same(s.b, m);
    if (m && s.br && !plays) {
      const l = TDM.koNext(s), k = l.findIndex(g => (g.a && same(g.a, m)) || (g.b && same(g.b, m)));
      if (k >= 0) { const foe = same(l[k].a || {}, m) ? l[k].b : l[k].a; return put(`<div class="big ok">✅ Setkadasiz</div><p class="when">Siz ${when(k)} o'ynaysiz</p><p>Raqibingiz: ${foe ? esc(foe.name) : 'hali aniqlanmagan'}</p>${lobby(false)}`); }
      if (s.out.some(p => same(p, m))) return put('<div class="big">Turnirdan chiqdingiz</div><p>Ishtirok uchun rahmat!</p>');
      if (i >= 0) return put(`<div class="big ok">✅ Zaxiradasiz: ${i + 1}-o'rin</div><p>Kimdir kelmasa, o'rniga siz kirasiz.</p>${lobby(false)}`);
    }
    if (m && (plays || i >= 0)) return put(`<div class="big ok">${plays ? '⚔ Hozir siz o\'ynaysiz!' : `✅ Navbatdasiz: ${i + 1}-o'rin`}</div>${plays ? '' : `<p class="when">Siz ${when(i)} o'ynaysiz</p>`}<p>${esc(m.name)} · ${esc(m.g)}</p>${lobby(plays)}`);
    if (!s.join) return put('<div class="big">Hozir ro\'yxat yopiq</div><p>Ochilganda shu sahifa o\'zi yangilanadi.</p>');
    if (m && !m.edit && (!me || (!me.wait && me.n < 2))) return put('<div class="big">Tekshirilmoqda…</div>');     // accepted a moment ago: the queue follows
    if (m && !m.edit && me.wait) return put(`<div class="big">⏳ So'rovingiz yuborilgan</div><p>${esc(m.name)} · ${esc(m.g)}</p>${s.tg ? "<p>Telegramda xabar tayyor: faqat jo'natishni bosing.</p>" : ''}${tgBtn(m)}<p>Admin qabul qilsa, shu yerda ko'rinadi. Sahifani yopmang.</p><button data-do="edit">✏ O'zgartirish</button>`);
    const v = m || {};
    put(`${m && !m.edit ? '<p>Siz hozir ro\'yxatda emassiz. Qayta yozilishingiz mumkin.</p>' : ''}<form id="f"><label>O'z nikingiz (efirda chiqadi)<input name="n" maxlength="18" required value="${esc(v.name || '')}" placeholder="Aziz" autocomplete="off"></label>
      <label>PUBG'dagi nikingiz (harfma-harf, o'yindagidek)<input name="g" maxlength="24" required value="${esc(v.g || '')}" placeholder="ZEUSxAZIZ" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Bayroq<select name="f">${TDM.FLAGS.map(c => `<option value="${c}"${c === (v.flag || 'uz') ? ' selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select></label>
      <button class="go">${s.tg ? "✈ Telegramda jo'natish" : 'Yozilish'}</button></form>`);
  }
  const JOIN = { closed: 'Ro\'yxat hozir yopiq', full: 'So\'rovlar juda ko\'p, keyinroq urinib ko\'ring', bad: 'Niklarni tekshiring' };
  document.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; busy = true; say('Yuborilmoqda…');
    const d = new FormData(e.target), m = { name: d.get('n').trim(), g: d.get('g').trim(), flag: d.get('f') };
    const r = await TDM.rpc('tdm_join', { r: room, dv: mem.dev, nm: m.name, fl: m.flag, g: m.g }); busy = false;
    if (r !== 'ok') return say(JOIN[r] || 'Internetni tekshirib, qayta bosing');
    say(''); mem['j:' + room] = m; keep(); me = { wait: true }; join();
    if (s.tg) location.href = tgUrl(m);      // the chat opens with the text ready, the player only presses send
  });

  /* ---- vote ---- */
  let tally = null;
  function vote() {
    $('title').textContent = 'Kim yutadi?';
    const my = mem['v:' + room] && mem['v:' + room].id === s.did ? mem['v:' + room].x : null, open = TDM.voteOpen(s);
    if (!s.vote) return put('<div class="big">Hozir ovoz berish yo\'q</div><p>Boshlanganda shu sahifa o\'zi yangilanadi.</p>');
    const n = x => tally ? tally[TDM.side0(s, x)] : 0, all = n('a') + n('b'), pc = x => all ? x === 'a' ? Math.round(n('a') / all * 100) : 100 - Math.round(n('a') / all * 100) : 0;
    const see = my || !open, b = x => `<button class="pick ${x}${my && TDM.side0(s, x) === my ? ' my' : ''}" data-vote="${x}" ${open ? '' : 'disabled'}>${flag(s[x].flag)}<b>${esc(s[x].name)}</b>${see ? `<strong>${pc(x)}%</strong><i style="width:${pc(x)}%"></i>` : ''}</button>`;
    put(`${b('a')}${b('b')}<p>${open ? my ? `Ovozingiz qabul qilindi ✓ Jami: ${all}` : 'G\'olibni tanlang' : `Ovoz berish tugadi. Jami: ${all}`}</p>`);
  }
  async function count() { if (page !== 'vote' || !s || !s.vote) return; const t = await TDM.rpc('tdm_votes', { r: room, dl: s.did }); if (t) { tally = t; vote(); } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'edit') { mem['j:' + room].edit = 1; html = ''; return join(); }
    if (b.dataset.cp) { try { await navigator.clipboard.writeText(b.dataset.cp); b.textContent = 'Nusxalandi ✓'; } catch (err) { say('Nusxalab bo\'lmadi, qo\'lda yozing'); } return; }
    if (!b.dataset.vote || busy) return;
    busy = true; const x = TDM.side0(s, b.dataset.vote), r = await TDM.rpc('tdm_vote', { r: room, dl: s.did, dv: mem.dev, x }); busy = false;
    if (r === 'ok') { say(''); mem['v:' + room] = { id: s.did, x }; keep(); await count(); } else say(r === 'closed' ? 'Ovoz berish tugadi' : 'Internetni tekshirib, qayta bosing');
  });

  if (page === 'join') setInterval(() => { if (s) line(); }, 5000);
  const draw = () => page === 'join' ? join() : vote();
  if (!/^[a-z0-9]{6,32}$/.test(room)) return put('<div class="big">Havola noto\'g\'ri</div>');
  let did = '', on = '';
  const net = TDM.open(room, n => { s = n; if (page === 'join') line(); if (did !== s.did) { did = s.did; tally = null; count(); } const o = JSON.stringify([s.a.g, s.b.g, s.queue.length, s.join, s.br && s.br.c]); if (o !== on) { on = o; who(); } if (page !== 'join' || !typing()) draw(); }, true);
  const again = async () => { if (!await net.load() && !s) put('<div class="big">Internet yo\'q</div>'); else if (!s) put('<div class="big">Bunday turnir yo\'q</div>'); };
  again(); TDM.syncClock(); setInterval(() => { if (!document.hidden) again(); }, 5000); setInterval(() => { if (!document.hidden) { count(); who(); } }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { again(); who(); } });
})();
