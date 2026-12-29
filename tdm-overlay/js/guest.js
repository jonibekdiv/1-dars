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
  const same = (p, m) => m && p.name === m.name && (p.g || '') === m.g;
  function join() {
    $('title').textContent = s.title;
    const m = mem['j:' + room], i = s.queue.findIndex(p => same(p, m)), plays = same(s.a, m) || same(s.b, m);
    if (m && (plays || i >= 0)) return put(`<div class="big ok">${plays ? '⚔ Hozir siz o\'ynaysiz!' : `✅ Navbatdasiz: ${i + 1}-o'rin`}</div><p>${esc(m.name)} · ${esc(m.g)}</p>`);
    if (!s.join) return put('<div class="big">Hozir ro\'yxat yopiq</div><p>Ochilganda shu sahifa o\'zi yangilanadi.</p>');
    if (m && !m.edit) return put(`<div class="big">⏳ So'rovingiz yuborilgan</div><p>${esc(m.name)} · ${esc(m.g)}</p><p>Admin qabul qilsa, shu yerda ko'rinadi.</p><button data-do="edit">✏ O'zgartirish</button>`);
    const v = m || {};
    put(`<form id="f"><label>O'z nikingiz (efirda chiqadi)<input name="n" maxlength="18" required value="${esc(v.name || '')}" placeholder="Aziz" autocomplete="off"></label>
      <label>PUBG'dagi nikingiz (harfma-harf, o'yindagidek)<input name="g" maxlength="24" required value="${esc(v.g || '')}" placeholder="ZEUSxAZIZ" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Bayroq<select name="f">${TDM.FLAGS.map(c => `<option value="${c}"${c === (v.flag || 'uz') ? ' selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select></label>
      <button class="go">Yozilish</button></form>`);
  }
  const JOIN = { closed: 'Ro\'yxat hozir yopiq', full: 'So\'rovlar juda ko\'p, keyinroq urinib ko\'ring', bad: 'Niklarni tekshiring' };
  document.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; busy = true; say('Yuborilmoqda…');
    const d = new FormData(e.target), m = { name: d.get('n').trim(), g: d.get('g').trim(), flag: d.get('f') };
    const r = await TDM.rpc('tdm_join', { r: room, dv: mem.dev, nm: m.name, fl: m.flag, g: m.g }); busy = false;
    if (r !== 'ok') return say(JOIN[r] || 'Internetni tekshirib, qayta bosing');
    say(''); mem['j:' + room] = m; keep(); join();
  });

  /* ---- vote ---- */
  let tally = null;
  function vote() {
    $('title').textContent = 'Kim yutadi?';
    const my = mem.v && mem.v.id === room + s.did ? mem.v.x : null, open = TDM.voteOpen(s);
    if (!s.vote) return put('<div class="big">Hozir ovoz berish yo\'q</div><p>Boshlanganda shu sahifa o\'zi yangilanadi.</p>');
    const n = x => tally ? tally[TDM.side0(s, x)] : 0, all = n('a') + n('b'), pc = x => all ? x === 'a' ? Math.round(n('a') / all * 100) : 100 - Math.round(n('a') / all * 100) : 0;
    const see = my || !open, b = x => `<button class="pick ${x}${my && TDM.side0(s, x) === my ? ' my' : ''}" data-vote="${x}" ${open ? '' : 'disabled'}>${flag(s[x].flag)}<b>${esc(s[x].name)}</b>${see ? `<strong>${pc(x)}%</strong><i style="width:${pc(x)}%"></i>` : ''}</button>`;
    put(`${b('a')}${b('b')}<p>${open ? my ? `Ovozingiz qabul qilindi ✓ Jami: ${all}` : 'G\'olibni tanlang' : `Ovoz berish tugadi. Jami: ${all}`}</p>`);
  }
  async function count() { if (page !== 'vote' || !s || !s.vote) return; const t = await TDM.rpc('tdm_votes', { r: room, dl: s.did }); if (t) { tally = t; vote(); } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'edit') { mem['j:' + room].edit = 1; html = ''; return join(); }
    if (!b.dataset.vote || busy) return;
    busy = true; const x = TDM.side0(s, b.dataset.vote), r = await TDM.rpc('tdm_vote', { r: room, dl: s.did, dv: mem.dev, x }); busy = false;
    if (r === 'ok') { say(''); mem.v = { id: room + s.did, x }; keep(); await count(); } else say(r === 'closed' ? 'Ovoz berish tugadi' : 'Internetni tekshirib, qayta bosing');
  });

  const draw = () => page === 'join' ? join() : vote();
  if (!/^[a-z0-9]{6,32}$/.test(room)) return put('<div class="big">Havola noto\'g\'ri</div>');
  let did = '';
  const net = TDM.open(room, n => { s = n; if (did !== s.did) { did = s.did; tally = null; count(); } if (!(page === 'join' && $('f') && s.join)) draw(); }, true);
  const again = async () => { if (!await net.load() && !s) put('<div class="big">Internet yo\'q</div>'); else if (!s) put('<div class="big">Bunday turnir yo\'q</div>'); };
  again(); setInterval(() => { if (!document.hidden) again(); }, 5000); setInterval(() => { if (!document.hidden) count(); }, 5000);
})();
