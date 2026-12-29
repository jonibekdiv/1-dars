/* Control panel (computer or phone). Link: index.html#r=<room>&k=<secret> */
(() => {
  const $ = id => document.getElementById(id);
  const all = s => document.querySelectorAll(s);
  const { room, key } = TDM.ids();
  const extra = TDM.local ? '?local=1' : '';
  const panelUrl = `${location.origin}${location.pathname}${extra}#r=${room}&k=${key}`;
  const obsUrl = new URL(`overlay.html?r=${room}${TDM.local ? '&local=1' : ''}`, location.href).href;
  history.replaceState(null, '', panelUrl);

  let state = TDM.fresh(), dirty = false, saving = false, denied = false;
  const status = (t, bad) => { $('status').textContent = t; $('status').className = bad ? 'bad' : ''; };

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const list = (id, html) => { if ($(id).dataset.h !== html) { $(id).dataset.h = html; $(id).innerHTML = html; } };
  const old = TDM.archive(room, key);
  async function showOld() {
    const l = await old.load();
    if (!l) return list('old', '<p class="hint">O\'qib bo\'lmadi</p>');
    list('old', l.map(t => `<details><summary>${new Date(t.at).toLocaleDateString('ru-RU')} · ${esc(t.title)} · ${t.over ? '🏆 ' + esc(t.list[0][0]) : 'tugamagan'}</summary><ol>${t.list.map(p => `<li>${esc(p[0])}<em>${p[1]} g'alaba</em></li>`).join('')}</ol></details>`).join('') || '<p class="hint">Hali yo\'q. Yangi turnir boshlasangiz, eskisining natijasi shu yerda saqlanadi.</p>');
  }

  /* sections: one at a time on a phone; on a wide screen the game stays on the left */
  const TABS = ['game', 'screen', 'people', 'cup', 'setup'];
  function tab(t) {
    if (!TABS.includes(t)) t = 'game';
    document.body.dataset.tab = t; try { localStorage.setItem('tdm:tab', t); } catch (e) { /* private mode */ }
    all('#tabs button').forEach(b => { if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
  }
  { let t = ''; try { t = localStorage.getItem('tdm:tab'); } catch (e) { /* private mode */ } tab(t); }

  /* rating over all tournaments, this one included */
  const rate = TDM.ratings(room, key); let rdoc = null;
  async function loadRating() { const d = await rate.load(); if (d) rdoc = d; showRating(); }
  function showRating() {
    if (!rdoc) return list('rating', '<p class="hint">O\'qib bo\'lmadi</p>');
    const rows = weekly => TDM.rating(rdoc, state, weekly).slice(0, 20).map(p => `<li>${esc(p.name)}<em>${p.w} g'alaba${p.t ? ` · 🏆 ${p.t}` : ''}</em></li>`).join('');
    const all = rows(false);
    list('rating', all ? `<details><summary>Hamma vaqt</summary><ol>${all}</ol></details><details><summary>Shu hafta</summary><ol>${rows(true) || '—'}</ol></details>` : '<p class="hint">Hali g\'alabalar yo\'q.</p>');
  }

  /* requests from the sign-up page */
  let joins = [];
  function showJoins() {
    $('njoin').textContent = joins.length; $('njoin').hidden = !state.join || !joins.length;
    list('joins', joins.map(p => `<li><span>${esc(p.name)}<small>${esc(p.g)}${p.flag ? ' · ' + esc(p.flag.toUpperCase()) : ''}</small></span><button data-join="${p.id}" class="on">✔ Qabul</button><button data-join="${p.id}" data-no="1">✕</button></li>`).join('') || '<li class="none">Hali so\'rov yo\'q</li>');
  }
  async function loadJoins() { if (!state.join || document.hidden) return; const r = await TDM.rpc('tdm_joins', { r: room, k: key }); if (Array.isArray(r)) { joins = r; showJoins(); } }
  setInterval(loadJoins, 5000);
  async function answer(b) {
    const p = joins.find(x => String(x.id) === b.dataset.join); if (!p) return;
    if (!b.dataset.no && state.queue.length + state.out.length > 61) return alert('Navbat to\'la');
    b.disabled = true;
    const r = await TDM.rpc(b.dataset.no ? 'tdm_join_done' : 'tdm_join_ok', { r: room, k: key, i: p.id });
    if (r === null) { b.disabled = false; return alert('Internet yo\'q, qayta bosing'); }
    joins = joins.filter(x => x !== p); showJoins();
    if (r === true && !b.dataset.no) act('add', { name: p.name, flag: p.flag, g: p.g });      // false: another device was faster
  }

  /* lobby ID and password: kept apart from the public state, given only to accepted players */
  async function lobby(d) {
    const r = await TDM.rpc('tdm_lobby', { r: room, k: key, d: d || null });
    if (!r) { if (d) $('lst').textContent = '⚠ Saqlanmadi, qayta bosing'; return; }
    const has = !!(r.id || r.pw), f = document.activeElement;
    if (d || (f !== $('lid') && f !== $('lpw'))) { $('lid').value = r.id || ''; $('lpw').value = r.pw || ''; $('lall').checked = !!r.all; }
    $('lst').textContent = has ? `✓ O'yinchilar ko'ryapti: ID ${r.id || '—'}, parol ${r.pw || '—'}` : 'Hozir berilmagan';
  }

  let pic = null;
  async function poster(b) {
    b.disabled = true; const blob = await Poster.draw(state); b.disabled = false;
    if (pic) URL.revokeObjectURL(pic.url);
    const file = new File([blob], 'tdm-natija.png', { type: 'image/png' }), can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    pic = { file, url: URL.createObjectURL(blob) };
    $('pic').innerHTML = `<img src="${pic.url}" alt="Natija rasmi"><div class="row"><a href="${pic.url}" download="tdm-natija.png">⬇ Yuklab olish</a>${can ? '<button id="share">📤 Ulashish</button>' : ''}</div>`;
  }

  function tick() {
    const s = state, ms = TDM.left(s), closed = !!(s.done || TDM.matchWinner(s)), up = !ms && !closed;
    $('time').textContent = $('mt').textContent = TDM.mmss(ms);
    all('#queue [data-w]').forEach(e => { const w = TDM.wait(s, +e.dataset.w), t = TDM.about(w.ms), x = '⏱ ' + (t ? '~' + t + (w.live ? ` · ${TDM.clockAt(w.ms)}` : ' (boshlangach)') : 'tez orada'); if (e.textContent !== x) e.textContent = x; });
    $('clkl').textContent = closed ? '' : up ? 'Vaqt tugadi' : s.clock.at !== null ? '⏸ Pauza' : ms < s.mins * 60000 ? '▶ Davom' : '▶ Boshlash';
    $('clk').className = up ? 'zero' : s.clock.at !== null ? 'run' : ''; $('clk').disabled = closed || up || denied;
    $('end').classList.toggle('on', up);
    if (up) $('note').textContent = 'Vaqt tugadi — oxirgi killarni tekshirib, "Kartani yakunlash"ni bosing';
  }
  setInterval(tick, 200);
  TDM.syncClock(); setInterval(TDM.syncClock, 300000);

  function render() {
    const s = state, mw = TDM.matchWinner(s), over = TDM.finished(s);
    for (const x of ['a', 'b']) {
      $('n' + x).textContent = s[x].name; $('s' + x).textContent = s['s' + x];
      $('r' + x).textContent = 'Karta: ' + TDM.wins(s, x);
    }
    all('.kill').forEach(b => { b.disabled = !!(s.done || mw) || denied; });
    $('draw').disabled = $('end').disabled = !!(s.done || mw);
    $('mna').textContent = s.a.name; $('mnb').textContent = s.b.name; $('msc').textContent = `${s.sa} : ${s.sb}`; $('njoin').hidden = !s.join || !joins.length;
    $('next').disabled = !s.done || !!mw; $('next').classList.toggle('on', !!s.done && !mw); $('foe').classList.toggle('on', !!mw && !!s.queue.length);
    $('foe').disabled = !mw || !s.queue.length;
    $('prizebtn').disabled = !Object.values(s.prize || {}).some(Boolean);
    all('[data-sw]').forEach(el => { el.checked = !!s[el.dataset.sw]; }); $('votelink').hidden = !s.vote; $('joinbox').hidden = !s.join; $('rest').classList.toggle('on', s.scene === 'break');
    $('winbtn').disabled = !mw; $('finalbtn').disabled = !over;
    $('maps').textContent = Math.max(s.maps, TDM.mapNo(s)); $('less').disabled = s.maps <= TDM.fewest(s);
    const n = TDM.mapNo(s), draws = s.res.filter(r => r === 'd').length;
    $('note').textContent = over ? `🏆 Chempion: ${s[mw].name}` : mw ? `${s[mw].name} yutdi — "Keyingi raqib"ni bosing`
      : s.done ? (s.done === 'd' ? 'Durang' : `${s[s.done].name} kartani oldi`) + ' — "Keyingi karta"ni bosing'
      : (n > s.maps ? 'Hal qiluvchi karta' : `Karta ${n}/${s.maps}`) + (draws ? ` · durang: ${draws}` : '');
    const li = (p, act, i, label) => `<li><span>${esc(p.name)}${p.g ? `<small>${esc(p.g)}</small>` : ''}${act === 'drop' ? `<small class="w" data-w="${i}"></small>` : ''}</span><em>${TDM.won(s, p)} g'alaba</em><button data-act="${act}" data-v="${i}">${label}</button></li>`;
    list('queue', s.queue.map((p, i) => li(p, 'drop', i, '✕')).join('') || '<li class="none">Hech kim yo\'q</li>');
    const lost = mw && s[mw === 'a' ? 'b' : 'a'];
    list('out', ((lost ? li(lost, 'again', 'now', '↩') : '') + s.out.map((p, i) => li(p, 'again', i, '↩')).reverse().join('')) || '<li class="none">Hech kim yo\'q</li>');
    const opts = `<option value="">${s.queue.length ? 'Navbatdan tanlash' : 'Navbat bo\'sh'}</option>` + s.queue.map((p, i) => `<option value="${i}">${i + 1}. ${esc(p.name)}</option>`).join('');
    all('[data-pick]').forEach(el => { if (el !== document.activeElement) list(el.id, opts); el.disabled = !s.queue.length || mw === el.dataset.pick; });
    all('[data-act="scene"]').forEach(b => b.classList.toggle('on', b.dataset.v === s.scene));
    all('[data-f]').forEach(el => {
      if (el === document.activeElement) return;
      const [x, y] = el.dataset.f.split('.'); el.value = (y ? s[x][y] : s[x]) ?? '';
    });
    if (rdoc) showRating();
    tick();
  }

  /* base = the version on the server that `state` was made from; todo = what was done here since then. If another
     device was faster, its state is loaded and the todo list is done again on top of it: no kill gets lost */
  const mark = Math.floor(Math.random() * 999 + 1) / 1000;               // versions of two devices are never equal
  const nextV = v => Math.max(Date.now(), Math.floor(v) + 1) + mark;
  let base = 0, todo = [], newer = null, tried = 0;
  const AGAIN = ['kill', 'killBy', 'set', 'add', 'scene', 'endMap', 'draw', 'nextMap', 'nextFoe', 'rest'];
  const net = TDM.open(room, s => { if (dirty || saving) { newer = s; return; } state = s; base = s.v; render(); });

  /* one save at a time; fast taps are kept and go out with the next save */
  async function flush() {
    if (saving) return;
    saving = true;
    while (dirty) {
      dirty = false;
      const sent = JSON.parse(JSON.stringify(state)), n = todo.length, r = await net.save(key, sent, base);
      if (r === 'ok') { base = sent.v; todo = todo.slice(n); tried = 0; if (newer && newer.v <= sent.v) newer = null; }
      if (r === 'ok') status(TDM.local ? 'Faqat shu brauzerda' : 'Saqlandi ✓');
      else if (r === 'offline') { status('Internet yo\'q — qayta urinyapman', true); dirty = true; tried = sent.v; await new Promise(f => setTimeout(f, 2000)); }
      else if (r === 'stale') {
        newer = null; await net.load(true);
        if (!newer) { dirty = true; await new Promise(f => setTimeout(f, 1000)); continue; }
        base = newer.v;
        if (newer.v === tried) { dirty = true; continue; }               // it was this device: only the answer got lost
        const list = todo, s = JSON.parse(JSON.stringify(newer)); state = newer; newer = null; todo = [];
        const lost = list.filter(([name, a, b]) => !AGAIN.includes(name) || TDM.ACT[name](s, a, b) === false);
        if (lost.length < list.length) { todo = list.filter(x => !lost.includes(x)); s.v = nextV(s.v); state = s; dirty = true; }
        status(lost.length ? 'Boshqa qurilma o\'zgartirdi — yangilandi, qayta bosing' : 'Yangilandi ✓', !!lost.length); render();
      }
      else { denied = r === 'denied'; status(denied ? 'Bu havolada yozish huquqi yo\'q' : 'Saqlanmadi: ' + r, true); }
    }
    saving = false;
    if (newer) { state = newer; base = newer.v; newer = null; }            // came in while the last save was on its way
    render();
  }
  function act(name, a, b) {
    const s = JSON.parse(JSON.stringify(state));
    if (TDM.ACT[name](s, a, b) === false) return false;
    todo.push([name, a, b]);
    s.v = nextV(state.v);
    state = s; dirty = true; render(); flush();
    return true;
  }
  KillFeed.init({ state: () => state, kill: name => act('killBy', name) });

  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) {
      const u = b.dataset.copy === 'obs' ? obsUrl : b.dataset.copy === 'panel' ? panelUrl : TDM.link(b.dataset.copy, room), old = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = 'Nusxalandi ✓'; setTimeout(() => { b.textContent = old; }, 1500); }, () => prompt('Havola:', u));
      return;
    }
    if (b.dataset.tab) return tab(b.dataset.tab);
    if (b.dataset.join) return answer(b);
    if (b.id === 'rest') return act('rest', $('restmin').value);
    if (b.id === 'sndtest') { let i = 0; for (const [n, k] of [['first'], ['streak', 3], ['win']]) setTimeout(() => Sound.play(n, state.snd || 60, k), 1500 * i++); return; }
    if (b.id === 'lset') { if (!$('lid').value.trim() && !$('lpw').value.trim()) return alert('ID yoki parolni yozing'); return lobby({ id: $('lid').value, pw: $('lpw').value, all: $('lall').checked }); }
    if (b.id === 'ldel') return lobby({});
    if (b.id === 'poster') return poster(b);
    if (b.id === 'share') return navigator.share({ files: [pic.file] }).catch(() => {});
    if (b.id === 'start') {
      const text = $('list').value;
      if (text.split('\n').filter(l => l.split(',')[0].trim()).length < 2) return alert('Kamida 2 ta o\'yinchi yozing');
      if (!confirm('Yangi turnir boshlansinmi? Hozirgisining natijasi "Oldingi turnirlar"ga saqlanadi.')) return;
      b.disabled = true;
      const ok = !TDM.played(state) || (await rate.add(state) && await old.add(TDM.summary(state)));
      b.disabled = false;
      if (!ok && !confirm('Eski turnir natijasini saqlab bo\'lmadi (internet?). Baribir boshlansinmi?')) return;
      act('start', text); showOld(); loadRating(); tab('game');
      return;
    }
    if (b.id === 'add') {
      const v = $('addName').value.trim(), g = $('addNick').value.trim();
      if (v) { act('add', [v, $('addFlag').value, g].filter(Boolean).join(', ')); $('addName').value = $('addNick').value = ''; }
      return;
    }
    if (b.dataset.act === 'scene' && b.dataset.v === 'join' && !state.join) act('set', 'join', true);     // the QR must lead to an open list
    if (b.dataset.act) act(b.dataset.act, b.dataset.v);
  });
  document.addEventListener('change', e => {
    const w = e.target.dataset.sw; if (w) { act('set', w, e.target.checked); if (w === 'join') loadJoins(); return; }
    const x = e.target.dataset.pick;
    if (x) {
      const i = e.target.value, p = state.queue[i], label = e.target.selectedOptions[0].textContent; e.target.value = ''; e.target.blur();
      if (!p || !label.endsWith('. ' + p.name)) return render();         // the queue changed meanwhile
      const on = !TDM.matchWinner(state) && (state.res.length || state.sa || state.sb);
      if (!on || confirm(`${state[x].name} o'rniga ${p.name} kirsinmi? Bu duel hisobi 0 dan boshlanadi.`)) act('pick', x, i);
      return render();
    }
    const f = e.target.dataset.f; if (!f) return;
    let v = e.target.value.trim();
    if (f === 'snd') v = +v;
    if (f === 'tg') {
      v = v.replace(/^(https?:\/\/)?(t\.me|telegram\.me)\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
      if (v && !/^[a-z]\w{3,31}$/i.test(v)) { alert('Telegram username noto\'g\'ri. Masalan: Rangerbek'); e.target.value = state.tg || ''; return; }
      e.target.value = v;
    }
    if (f === 'target') v = Math.max(0, Math.min(99, Math.round(+v) || 0));
    if (f === 'mins') v = Math.max(1, Math.min(60, Math.round(+v) || 10));
    if (f.endsWith('.name') && !v) v = f[0] === 'a' ? 'PLAYER 1' : 'PLAYER 2';
    act('set', f, v);
  });

  all('select[data-f$=".flag"], #addFlag').forEach(el => { el.innerHTML = '<option value="">—</option>' + TDM.FLAGS.map(c => `<option value="${c}">${c.toUpperCase()}</option>`).join(''); });
  $('prev').src = obsUrl + '&bg=1';
  for (const id of ['addName', 'addNick']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('add').click(); });
  render(); showOld(); showJoins(); loadRating();
  net.load().then(ok => {
    if (!ok) return status('Serverga ulanib bo\'lmadi', true);
    status(TDM.local ? 'Faqat shu brauzerda' : 'Ulandi ✓'); loadJoins(); lobby();
    if (!state.v) { state.v = nextV(0); dirty = true; flush(); }        // first visit: claim the room
  });
})();
