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

  function tick() {
    const s = state, ms = TDM.left(s), closed = !!(s.done || TDM.matchWinner(s)), up = !ms && !closed;
    $('time').textContent = TDM.mmss(ms);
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
    $('next').disabled = !s.done || !!mw;
    $('foe').disabled = !mw || !s.queue.length;
    $('winbtn').disabled = !mw; $('finalbtn').disabled = !over;
    const n = TDM.mapNo(s), draws = s.res.filter(r => r === 'd').length;
    $('note').textContent = over ? `🏆 Chempion: ${s[mw].name}` : mw ? `${s[mw].name} yutdi — "Keyingi raqib"ni bosing`
      : s.done ? (s.done === 'd' ? 'Durang' : `${s[s.done].name} kartani oldi`) + ' — "Keyingi karta"ni bosing'
      : (n > s.maps ? 'Hal qiluvchi karta' : `Karta ${n}/${s.maps}`) + (draws ? ` · durang: ${draws}` : '');
    $('queue').textContent = s.queue.length ? `Navbatda (${s.queue.length}): ${s.queue.map(p => p.name).join(', ')}` : 'Navbatda hech kim yo\'q';
    all('[data-act="scene"]').forEach(b => b.classList.toggle('on', b.dataset.v === s.scene));
    all('[data-f]').forEach(el => {
      if (el === document.activeElement) return;
      const [x, y] = el.dataset.f.split('.'); el.value = y ? s[x][y] : s[x];
    });
    tick();
  }

  const net = TDM.open(room, s => { if (!dirty && !saving) { state = s; render(); } });

  /* one save at a time; fast taps are kept and go out with the next save */
  async function flush() {
    if (saving) return;
    saving = true;
    while (dirty) {
      dirty = false;
      const sent = JSON.parse(JSON.stringify(state)), r = await net.save(key, sent);
      if (r === 'ok') status(TDM.local ? 'Faqat shu brauzerda' : 'Saqlandi ✓');
      else if (r === 'offline') { status('Internet yo\'q — qayta urinyapman', true); dirty = true; await new Promise(f => setTimeout(f, 2000)); }
      else if (r === 'stale') { status('Boshqa qurilma o\'zgartirdi — yangilandi, qayta bosing', true); await net.load(true); }
      else { denied = r === 'denied'; status(denied ? 'Bu havolada yozish huquqi yo\'q' : 'Saqlanmadi: ' + r, true); }
    }
    saving = false; render();
  }
  function act(name, a, b) {
    const s = JSON.parse(JSON.stringify(state));
    if (TDM.ACT[name](s, a, b) === false) return;
    s.v = Math.max(Date.now(), state.v + 1);
    state = s; dirty = true; render(); flush();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) {
      const u = b.dataset.copy === 'obs' ? obsUrl : panelUrl, old = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = 'Nusxalandi ✓'; setTimeout(() => { b.textContent = old; }, 1500); }, () => prompt('Havola:', u));
      return;
    }
    if (b.id === 'start') {
      const text = $('list').value;
      if (text.split('\n').filter(l => l.split(',')[0].trim()).length < 2) return alert('Kamida 2 ta o\'yinchi yozing');
      if (confirm('Yangi turnir boshlansinmi? Hozirgi hisob o\'chadi.')) act('start', text);
      return;
    }
    if (b.dataset.act) act(b.dataset.act, b.dataset.v);
  });
  document.addEventListener('change', e => {
    const f = e.target.dataset.f; if (!f) return;
    let v = e.target.value.trim();
    if (f === 'target') v = Math.max(0, Math.min(99, Math.round(+v) || 0));
    if (f === 'mins') v = Math.max(1, Math.min(60, Math.round(+v) || 10));
    if (f === 'maps') v = +v;
    if (f.endsWith('.name') && !v) v = f[0] === 'a' ? 'PLAYER 1' : 'PLAYER 2';
    act('set', f, v);
  });

  all('select[data-f$=".flag"]').forEach(el => { el.innerHTML = '<option value="">—</option>' + TDM.FLAGS.map(c => `<option value="${c}">${c.toUpperCase()}</option>`).join(''); });
  $('prev').src = obsUrl + '&bg=1';
  render();
  net.load().then(ok => {
    if (!ok) return status('Serverga ulanib bo\'lmadi', true);
    status(TDM.local ? 'Faqat shu brauzerda' : 'Ulandi ✓');
    if (!state.v) { state.v = Date.now(); dirty = true; flush(); }        // first visit: claim the room
  });
})();
