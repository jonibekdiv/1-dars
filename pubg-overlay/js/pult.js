/* Streamer pult (phone): a live preview of what is on air and big scene buttons.
   Writes live.show through PultCore.createWriter (the same versioned save as the admin panel), so the OBS overlay follows. */
(() => {
  const $ = s => document.querySelector(s);
  const room = Store.roomParam, me = U.uid();
  let cfg = U.normConfig(null), live = U.normLive(null), ready = false, writer = null;
  window.__pult = { get ready() { return ready; }, live: () => live, writer: () => writer };

  function msg(text, err) { const m = $('#msg'); m.textContent = text || ''; m.className = err ? 'err' : ''; }

  /* ---------- screen: the buttons are created once and only repainted, so a press in progress is never wiped ---------- */
  function build() {
    $('#grid').innerHTML = PultCore.BUTTONS.map(b => `<button type="button" data-id="${b.id}" disabled><span class="lb">${U.esc(b.label)}</span><small></small></button>`).join('');
  }
  function paint() {
    const sh = live.show;
    $('#now').textContent = 'EFIRDA: ' + PultCore.nowLabel(sh);
    document.querySelectorAll('#grid button[data-id]').forEach(el => {
      const id = el.dataset.id, patch = PultCore.showPatch(id, cfg, live);
      el.disabled = !ready || !patch;
      el.classList.toggle('on', ready && PultCore.isOn(id, cfg, live));
      el.title = patch ? '' : "1-o'rin jamoasi yo'q — avval match natijasini yakunlang";
      el.querySelector('small').textContent = ready && !patch ? "1-o'rin jamoasi yo'q" : '';
    });
    const pi = PultCore.pageInfo(cfg, sh);
    $('#pager').hidden = !ready || pi.pages < 2;
    $('#pg-label').textContent = (pi.page + 1) + ' / ' + pi.pages;
    $('#pg-prev').disabled = pi.page <= 0;
    $('#pg-next').disabled = pi.page >= pi.pages - 1;
    $('#close').disabled = !ready;
  }

  /* ---------- state ---------- */
  Store.on('live', d => { if (!ready) return; writer.adopt(d); live = writer.server(); paint(); });
  Store.on('config', d => { if (!ready) return; cfg = U.normConfig(d); paint(); });
  Store.onStatus((s, m) => { if (s === 'error') msg(m || 'Aloqa xatosi', true); else if (s === 'ok' && $('#msg').classList.contains('err')) msg(''); });

  /* every document must really be read first: an empty screen after a network error must never be written over real data */
  async function load() {
    for (let i = 0; ; i++) {
      const rs = await Promise.all(['config', 'live'].map(k => Store.loadStrict(k)));
      if (rs.every(r => r.ok)) return rs.map(r => r.data);
      msg('Ma\'lumotlar yuklanmadi — qayta urinilmoqda (' + (i + 1) + ')…', true);
      await new Promise(r => setTimeout(r, 2500));
    }
  }
  async function start() {
    const [c, l] = await load();
    cfg = U.normConfig(c); live = U.normLive(l);
    writer = PultCore.createWriter({ store: Store, server: live, me });
    ready = true; msg('');
    Store.poll(10000, ['live']);                                   // safety net when realtime drops (Supabase mode)
    Store.presence(me, 'admin', n => {
      const o = $('#obs'); o.className = 'st ' + (n.overlay ? 'ok' : 'err');
      o.textContent = n.overlay ? '🟢 OBS ulangan' + (n.overlay > 1 ? ' ×' + n.overlay : '') : '🔴 OBS ulanmagan';
    });
    paint();
  }

  /* ---------- presses: a scene button fires only after being held, so a stray touch never changes the air ---------- */
  document.documentElement.style.setProperty('--hold', PultCore.HOLD_MS + 'ms');
  function saved(job, el) {
    msg('Saqlanmoqda…');
    job.then(r => {
      if (el) el.classList.remove('busy');
      live = writer.server(); paint();
      if (r.ok) { if (!writer.pending()) msg(''); }
      else if (r.code === '42501') { msg('Bu hisobda bu turnirni boshqarishga ruxsat yo\'q yoki kirish muddati tugagan. Chiqib, qayta kiring.', true); $('#signout').hidden = false; }
      else msg('Saqlanmadi: ' + r.error + ' — qayta bosing', true);
    });
  }
  function fire(el) {
    if (!ready) return;
    if (navigator.vibrate) navigator.vibrate(30);
    el.classList.add('busy');
    const id = el.dataset.id;
    // the intent is fixed by what the streamer sees now, so a retry after a conflict never flips a scene:
    // "show" is repeatable, "off" only closes the very scene that was on air when the button was held
    if (!id) return saved(writer.update(l => PultCore.close(cfg, l)), el);                // ✕ O'yinga qaytish: nothing on air, always
    if (PultCore.isOn(id, cfg, live)) { const key = PultCore.sceneKey(live.show); saved(writer.update(l => PultCore.closeIf(key, cfg, l)), el); }
    else saved(writer.update(l => PultCore.show(id, cfg, l)), el);
  }
  function bindHold(el) {
    let t = null;
    const stop = () => { clearTimeout(t); t = null; el.classList.remove('holding'); };
    el.addEventListener('pointerdown', e => {
      if (el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      stop(); el.classList.add('holding');
      t = setTimeout(() => { stop(); fire(el); }, PultCore.HOLD_MS);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, stop));   // lifted, scrolled or slid off
    el.addEventListener('contextmenu', e => e.preventDefault());                                    // no long-press menu on the phone
  }
  function turn(d) {
    if (!ready) return;
    saved(writer.update(l => PultCore.turnPage(cfg, l, d)));
  }
  $('#pg-prev').addEventListener('click', () => turn(-1));
  $('#pg-next').addEventListener('click', () => turn(1));
  /* a phone that slept: take the newest state when the page is back */
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !ready) return;
    const r = await Store.loadStrict('live');
    if (r.ok && r.data) { writer.adopt(U.normLive(r.data)); live = writer.server(); paint(); }
  });

  /* ---------- access ---------- */
  async function enter() {
    $('#rname').textContent = '📱 ' + room.toUpperCase();
    if (Store.mode === 'supabase') {
      const who = await Store.me();
      if (!who) return location.reload();
      let list = [];
      try { list = await Store.rooms(); } catch (e) { return msg('Turnirlar yuklanmadi: ' + e.message, true); }
      const r = list.find(x => x.room === room);
      if (!r) return msg('Bu turnirga ruxsatingiz yo\'q yoki u o\'chirilgan: ' + room, true);
      $('#rname').textContent = '📱 ' + r.name; document.title = r.name + ' — Pult';
      await Store.init();                                         // realtime only after access to the tournament is confirmed
    }
    $('#preview iframe').src = 'overlay.html?room=' + encodeURIComponent(room) + '&preview&mute';
    await start();
  }
  function login() {
    $('#login').hidden = false;
    $('#signUp').addEventListener('click', async () => {
      const f = $('#loginForm'); if (!f.reportValidity()) return;
      const r = await Store.signUp(f.email.value, f.password.value);
      if (r.error) { $('#loginErr').textContent = r.error; return; }
      if (r.needConfirm) { $('#loginErr').textContent = 'Bu email hali hech qaysi turnirga qo\'shilmagan. Asosiy admin sizni qo\'shgach, qayta urinib ko\'ring.'; return; }
      $('#login').hidden = true; enter();
    });
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, err = await Store.signIn(f.email.value, f.password.value);
      if (err) { $('#loginErr').textContent = err === 'Email not confirmed' ? 'Bu email hali tasdiqlanmagan yoki turnirga qo\'shilmagan.' : err; return; }
      $('#login').hidden = true; enter();
    });
  }

  build(); paint();
  document.querySelectorAll('#grid button[data-id], #close').forEach(bindHold);
  $('#signout').addEventListener('click', async () => { await Store.signOut(); location.reload(); });
  (async () => {
    if (!room) { msg('Havola noto\'g\'ri: manzilda ?room=TURNIR_KODI bo\'lishi kerak. Admin sahifadagi Turnirlar bo\'limidan "Pult havolasi"ni nusxalang.', true); return; }
    if (Store.mode === 'supabase') { Store.connect(); if (!(await Store.user())) return login(); } else await Store.init();
    enter();
  })();
})();
