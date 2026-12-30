/* Control panel (computer or phone). Link: index.html#r=<room>&k=<secret> */
(() => {
  const $ = id => document.getElementById(id);
  const all = s => document.querySelectorAll(s);
  const { room, key } = TDM.ids();
  const extra = TDM.local ? '?local=1' : '';
  const panelUrl = `${location.origin}${location.pathname}${extra}#r=${room}&k=${key}`;
  const obsUrl = new URL(`overlay.html?r=${room}${TDM.local ? '&local=1' : ''}`, location.href).href;
  history.replaceState(null, '', panelUrl); TDM.cupKeep(room, key);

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
  const TABS = ['game', 'screen', 'people', 'cup', 'spons', 'setup'];
  function tab(t) {
    if (!TABS.includes(t)) t = 'game';
    document.body.dataset.tab = t; try { localStorage.setItem('tdm:tab', t); } catch (e) { /* private mode */ }
    all('#tabs button').forEach(b => { if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0); if (t === 'cup') setTimeout(peekAll);
  }
  { let t = ''; try { t = localStorage.getItem('tdm:tab'); } catch (e) { /* private mode */ } tab(t); }

  /* several tournaments side by side: each is a room of its own, this page controls one of them */
  const urlOf = c => `${location.origin}${location.pathname}${extra}#r=${c.room}&k=${c.key}`, obsOf = c => new URL(`overlay.html?r=${c.room}${TDM.local ? '&local=1' : ''}`, location.href).href;
  const go = c => { if (dirty || saving) return alert('Oxirgi o\'zgarish saqlanmoqda, bir soniyadan keyin bosing'); location.hash = urlOf(c).split('#')[1]; location.reload(); };
  const info = {};
  function showCups() {
    const l = TDM.cups(), nm = c => c.room === room ? state.title : c.name || c.room;
    if (document.activeElement !== $('cups')) { list('cups', l.map(c => `<option value="${c.room}">${esc(nm(c))}</option>`).join('') + '<option value="+">+ Yangi turnir</option>'); $('cups').value = room; }
    list('cuplist', l.map(c => { const s = c.room === room ? state : info[c.room]; return `<li${c.room === room ? ' class="me"' : ''}><span>${esc(nm(c))}<small>${s ? `${esc(s.a.name)} ${s.sa} : ${s.sb} ${esc(s.b.name)} · navbatda ${s.queue.length}` : s === null ? 'Topilmadi' : '…'}</small></span>${c.room === room ? '<em>ochiq</em>' : `<button data-cup="${c.room}" class="on">Ochish</button><button data-cupx="${c.room}" aria-label="Ro'yxatdan olib tashlash">✕</button>`}</li>`; }).join(''));
  }
  async function peekAll() {
    if (document.hidden || document.body.dataset.tab !== 'cup') return;
    await Promise.all(TDM.cups().filter(c => c.room !== room).map(async c => { const s = await TDM.peek(c.room); if (s) { info[c.room] = Object.assign(TDM.fresh(), s); TDM.cupKeep(c.room, c.key, s.title); } }));
    showCups();
  }
  setInterval(peekAll, 8000);
  addEventListener('hashchange', () => { const h = new URLSearchParams(location.hash.slice(1)); if ((h.get('r') && h.get('r') !== room) || h.get('all')) location.reload(); });   // another control link opened in this tab
  async function newCup(b) {
    const name = $('cupname').value.trim(); if (!name) return $('cupname').focus();
    if (TDM.cups().some(c => (c.room === room ? state.title : c.name).toLowerCase() === name.toLowerCase())) return alert('Bunday nomli turnir bor. Adashmaslik uchun boshqa nom yozing.');
    if (TDM.cups().length >= 40) return alert('Ro\'yxat to\'la (40 ta). Keraksizini olib tashlang.');
    b.disabled = true; const c = await TDM.cupNew(name, { s: state, spons }); b.disabled = false;
    if (!c) return alert('Ochilmadi, internetni tekshirib qayta bosing');
    try { localStorage.setItem('tdm:tab', 'people'); } catch (e) { /* private mode */ }
    go(c);
  }

  /* sponsors */
  const sp = TDM.sponsors(room, key); let spons = [], sver = null;
  function showSpons() {
    list('splist', spons.map((p, i) => `<li>${p.l ? `<img class="logo" src="${esc(p.l)}" alt="">` : ''}<span>${esc(p.n || 'Logotip')}${p.t ? `<small>${esc(p.t)}</small>` : ''}</span><button data-spx="${i}" aria-label="Homiyni o'chirish">✕</button></li>`).join('') || '<li class="none">Hali homiy yo\'q</li>');
    $('spnow').disabled = $('sponbtn').disabled = !spons.length; $('spadd').disabled = spons.length >= 6;
  }
  async function loadSpons() { if (sver === state.spv) return; const v = sver = state.spv, l = v ? await sp.load() : []; if (l) { if (sver === v) { spons = l; showSpons(); } } else if (sver === v) sver = null; }
  setInterval(loadSpons, 4000);
  async function saveSpons(fn, done) {
    $('spst').textContent = 'Saqlanmoqda…'; const v = await sp.change(fn);
    if (!v) { $('spst').textContent = '⚠ Saqlanmadi, qayta bosing'; return false; }
    $('spst').textContent = done; act('set', 'spv', v); sver = null; await loadSpons(); return true;
  }
  /* the logo is made small enough to travel with the rest: at most about 10 KB */
  async function shrink(file) {
    const url = URL.createObjectURL(file), im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
    if (!im || !im.naturalWidth && !im.width) { URL.revokeObjectURL(url); return null; }
    const w = im.naturalWidth || 300, h = im.naturalHeight || 300; let out = null, clear = false;
    for (const box of [360, 300, 240, 200, 160, 130, 100, 80]) {
      const k = Math.min(box / w, box * .6 / h, file.type === 'image/svg+xml' ? 99 : 1), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      if (box === 360) { const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break; } }
      const tries = [c.toDataURL('image/webp', .85), clear ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .85)].filter(u => u.length <= 13500 && /^data:image\/(webp|png|jpeg)/.test(u));
      if (tries.length) { out = tries.sort((x, y) => x.length - y.length)[0]; break; }
    }
    URL.revokeObjectURL(url); return out;
  }
  async function addSpon(b) {
    const n = $('spname').value.trim(), t = $('sptext').value.trim(), f = $('splogo').files[0]; let l = '';
    if (!n && !f) return alert('Homiy nomini yozing yoki logotip tanlang');
    b.disabled = true;
    try {
      if (f) { l = await shrink(f); if (!l) { $('spst').textContent = '⚠ Bu rasm ochilmadi. PNG yoki JPG tanlang'; return; } }
      if (await saveSpons(x => x.concat({ n, t, l }), 'Homiy qo\'shildi ✓')) $('spname').value = $('sptext').value = $('splogo').value = '';
    } finally { b.disabled = spons.length >= 6; }
  }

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

  const KO = { 'Quarter final': 'Chorak final', 'Semi final': 'Yarim final', 'Grand final': 'Final' };
  function render() {
    const s = state, mw = TDM.matchWinner(s), over = TDM.finished(s);
    for (const x of ['a', 'b']) {
      $('n' + x).textContent = s[x].name; $('s' + x).textContent = s['s' + x];
      $('r' + x).textContent = 'Karta: ' + TDM.wins(s, x);
    }
    all('.kill').forEach(b => { b.disabled = !!(s.done || mw) || denied; });
    $('draw').disabled = $('end').disabled = !!(s.done || mw);
    $('mna').textContent = s.a.name; $('mnb').textContent = s.b.name; $('msc').textContent = `${s.sa} : ${s.sb}`; $('njoin').hidden = !s.join || !joins.length;
    if (s.v) TDM.cupKeep(room, key, s.title); showCups(); $('joinurl').textContent = TDM.link('join', room);
    $('next').disabled = !s.done || !!mw; $('next').classList.toggle('on', !!s.done && !mw); $('foe').classList.toggle('on', !!mw && !!TDM.coming(s).length);
    $('foe').disabled = !mw || !TDM.coming(s).length; $('foe').textContent = s.br ? '⚔ Keyingi juftlik' : '⚔ Keyingi raqib'; $('kohint').hidden = s.fmt !== 'k';
    all('[data-brs]').forEach(b => { b.classList.toggle('on', b.dataset.brs === s.brs); b.setAttribute('aria-pressed', b.dataset.brs === s.brs); });
    $('prizebtn').disabled = !Object.values(s.prize || {}).some(Boolean);
    all('[data-sw]').forEach(el => { el.checked = !!s[el.dataset.sw]; }); $('votelink').hidden = !s.vote; $('joinbox').hidden = !s.join; $('rest').classList.toggle('on', s.scene === 'break');
    $('winbtn').disabled = !mw; $('finalbtn').disabled = !over;
    $('maps').textContent = Math.max(s.maps, TDM.mapNo(s)); $('less').disabled = s.maps <= TDM.fewest(s);
    const n = TDM.mapNo(s), draws = s.res.filter(r => r === 'd').length;
    $('note').textContent = over ? `🏆 Chempion: ${s[mw].name}` : mw ? `${s[mw].name} yutdi — "${s.br ? 'Keyingi juftlik' : 'Keyingi raqib'}"ni bosing`
      : s.done ? (s.done === 'd' ? 'Durang' : `${s[s.done].name} kartani oldi`) + ' — "Keyingi karta"ni bosing'
      : (n > s.maps ? 'Hal qiluvchi karta' : `Karta ${n}/${s.maps}`) + (draws ? ` · durang: ${draws}` : '');
    const li = (p, act, i, label) => `<li><span>${esc(p.name)}${p.g ? `<small>${esc(p.g)}</small>` : ''}${act === 'drop' && !s.br ? `<small class="w" data-w="${i}"></small>` : ''}</span><em>${TDM.won(s, p)} g'alaba</em>${s.br && act === 'again' ? '' : `<button data-act="${act}" data-v="${i}">${label}</button>`}</li>`;
    $('ko').hidden = !s.br; $('qh').textContent = s.br ? 'Setka o\'yinlari' : 'Navbat';
    if (s.br) {
      const free = !!mw || !(s.res.length || s.sa || s.sb || s.clock.at !== null), nm = p => p ? esc(p.name) : '?';
      list('kolist', TDM.koNext(s).map(m => `<li><span>${nm(m.a)} — ${nm(m.b)}<small>${KO[TDM.koName(s.br.n, m.r)] || TDM.koName(s.br.n, m.r).replace('Round of ', '') + ' talik'}</small></span>${m.a && m.b ? `<button data-act="koGo" data-v="${m.i}"${free ? '' : ' disabled'}>⚔ Hozir shu</button>` : ''}</li>`).join('') || '<li class="none">Oxirgi o\'yin</li>');
    }
    list('queue', s.queue.map((p, i) => li(p, 'drop', i, '✕')).join('') || '<li class="none">Hech kim yo\'q</li>');
    const lost = mw && s[mw === 'a' ? 'b' : 'a'];
    list('out', ((lost ? li(lost, 'again', 'now', '↩') : '') + s.out.map((p, i) => li(p, 'again', i, '↩')).reverse().join('')) || '<li class="none">Hech kim yo\'q</li>');
    const opts = `<option value="">${s.queue.length ? (s.br ? 'Zaxiradan almashtirish' : 'Navbatdan tanlash') : (s.br ? 'Zaxira bo\'sh' : 'Navbat bo\'sh')}</option>` + s.queue.map((p, i) => `<option value="${i}">${i + 1}. ${esc(p.name)}</option>`).join('');
    all('[data-pick]').forEach(el => { if (el !== document.activeElement) list(el.id, opts); el.disabled = !s.queue.length || mw === el.dataset.pick || !!(mw && s.br); });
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
    if (b.dataset.cup) return go(TDM.cups().find(c => c.room === b.dataset.cup));
    if (b.dataset.cupx) {
      const c = TDM.cups().find(x => x.room === b.dataset.cupx);
      if (c && confirm(`"${c.name || c.room}" shu ro'yxatdan olib tashlansinmi? Turnirning o'zi o'chmaydi, lekin boshqaruv linki saqlanmagan bo'lsa, uni qayta ocholmaysiz.`)) { TDM.cupDrop(c.room); showCups(); }
      return;
    }
    if (b.id === 'cupnew') return newCup(b);
    if (b.dataset.spx) { const p = spons[b.dataset.spx]; if (p && confirm(`"${p.n || 'Logotip'}" o'chirilsinmi?`)) { b.disabled = true; let gone = false; if (!await saveSpons(l => l.filter(x => gone || !(gone = x.n === p.n && x.t === p.t && x.l === p.l)), 'O\'chirildi ✓')) b.disabled = false; } return; }
    if (b.id === 'spadd') return addSpon(b);
    if (b.id === 'spnow') { if (state.scene !== 'game' && !confirm('Ekran "Hisob"ga o\'tkazilsinmi? Homiy kartasi o\'yin ekranida chiqadi.')) return; if (state.scene !== 'game') act('scene', 'game'); return act('set', 'spn', state.spn + 1); }
    if (b.id === 'cupmove' && !confirm('Bu linkda HAMMA turnirlaringizning boshqaruv kaliti bor. Uni faqat o\'zingizga yuboring.')) return;
    if (b.id === 'cupall' || b.id === 'cupmove') {
      const l = TDM.cups(), u = b.id === 'cupmove' ? `${location.origin}${location.pathname}${extra}#all=${l.map(c => c.room + '.' + c.key).join('~')}`
        : l.map(c => `${c.room === room ? state.title : c.name || c.room}\nOBS: ${obsOf(c)}\nYozilish: ${TDM.link('join', c.room)}`).join('\n\n'), t = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = 'Nusxalandi ✓'; setTimeout(() => { b.textContent = t; }, 1500); }, () => prompt('Havola:', u));
      return;
    }
    if (b.dataset.copy) {
      const u = b.dataset.copy === 'chat' ? `🎮 ${state.title} turniriga yozilish ochiq! Shu link orqali yoziling: ${TDM.link('join', room)}` : b.dataset.copy === 'obs' ? obsUrl : b.dataset.copy === 'panel' ? panelUrl : TDM.link(b.dataset.copy, room), old = b.textContent;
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
    if (b.dataset.brs) return act('set', 'brs', b.dataset.brs);
    const lines = () => $('list').value.split('\n').filter(l => l.split(',')[0].trim());
    if (b.id === 'fill') {
      const l = [state.a, state.b].concat(state.queue).filter(p => !/^PLAYER [12]$/.test(p.name)).map(p => [p.name.replace(/,/g, ' '), p.flag, p.g].filter(Boolean).join(', '));
      if (!l.length) return alert('Navbatda hech kim yo\'q');
      if (lines().length && !confirm('Yozilgan ro\'yxat navbatdagilar bilan almashtirilsinmi?')) return;
      $('list').value = l.join('\n'); return;
    }
    if (b.id === 'mix') { const l = lines(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } $('list').value = l.join('\n'); return; }
    if (b.id === 'start') {
      const text = $('list').value, ko = state.fmt === 'k', n = lines().length;
      if (n < (ko ? 3 : 2)) return alert(ko ? 'Setka uchun kamida 3 ta o\'yinchi yozing' : 'Kamida 2 ta o\'yinchi yozing');
      if (ko && n > 32 && !confirm(`Setkaga 32 ta o'yinchi sig'adi. Qolgan ${n - 32} tasi zaxirada turadi. Davom etilsinmi?`)) return;
      if (!confirm(`"${state.title}" turniri (${ko ? 'Setka' : 'Navbat'}) shu ro'yxat bilan boshidan boshlansinmi? Hozirgi natijasi "Oldingi turnirlar"ga saqlanadi.`)) return;
      b.disabled = true;
      const ok = !TDM.played(state) || (await rate.add(state) && await old.add(TDM.summary(state)));
      b.disabled = false;
      if (!ok && !confirm('Eski turnir natijasini saqlab bo\'lmadi (internet?). Baribir boshlansinmi?')) return;
      act(ko ? 'startKo' : 'start', text); showOld(); loadRating(); tab('game');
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
    if (e.target.id === 'cups') {
      const v = e.target.value, c = TDM.cups().find(x => x.room === v); e.target.value = room; e.target.blur();
      if (v === '+') { tab('cup'); return $('cupname').focus(); }
      if (c && v !== room) go(c); return;
    }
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
    if (f === 'snd' || f === 'spe') v = +v;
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
  showSpons(); render(); showOld(); showJoins(); loadRating();
  net.load().then(ok => {
    if (!ok) return status('Serverga ulanib bo\'lmadi', true);
    status(TDM.local ? 'Faqat shu brauzerda' : 'Ulandi ✓'); loadJoins(); lobby(); loadSpons();
    if (!state.v) { state.v = nextV(0); dirty = true; flush(); }        // first visit: claim the room
  });
})();
