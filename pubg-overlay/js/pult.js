/* Streamer pult (phone): a live preview of what is on air and big scene buttons.
   Writes live.show through PultCore.createWriter (the same versioned save as the admin panel), so the OBS overlay follows. */
(() => {
  const $ = s => document.querySelector(s);
  const room = Store.roomParam, me = U.uid();
  let cfg = U.normConfig(null), live = U.normLive(null), ready = false, writer = null;
  let msgSrc = '', msgTimer = null;
  /* src tells who wrote the message: a connection "ok" may only clear its own text, never a save error nobody read yet */
  function msg(text, err, src) {
    const m = $('#msg'); clearTimeout(msgTimer);
    m.textContent = text || ''; m.className = err ? 'err' : ''; msgSrc = text ? (src || '') : '';
    if (text && src === 'note') msgTimer = setTimeout(() => { if (msgSrc === 'note') msg(''); }, 4000);
  }
  function onStatus(s, m) {
    if (s === 'error') msg(m || 'Aloqa xatosi', true, 'status');
    else if (s === 'ok' && msgSrc === 'status') msg('');
  }
  window.__pult = { get ready() { return ready; }, live: () => live, writer: () => writer, msg, status: onStatus };

  /* ---------- screen: the buttons are created once and only repainted, so a press in progress is never wiped ---------- */
  function build() {
    $('#grid').innerHTML = PultCore.BUTTONS.map(b => `<button type="button" data-id="${b.id}" disabled><span class="lb">${U.esc(b.label)}</span><small></small></button>`).join('');
  }
  function paint() {
    const sh = live.show;
    $('#now').textContent = 'EFIRDA: ' + PultCore.nowLabel(sh);
    $('#now').classList.toggle('live', !!sh.scene);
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
  Store.onStatus(onStatus);

  /* every document must really be read first: an empty screen after a network error must never be written over real data */
  async function load() {
    for (let i = 0; ; i++) {
      const rs = await Promise.all(['config', 'live'].map(k => Store.loadStrict(k)));
      if (rs.every(r => r.ok)) return rs.map(r => r.data);
      msg('Ma\'lumotlar yuklanmadi — qayta urinilmoqda (' + (i + 1) + ')…', true, 'status');
      await new Promise(r => setTimeout(r, 2500));
    }
  }
  async function start() {
    const [c, l] = await load();
    cfg = U.normConfig(c); live = U.normLive(l);
    writer = PultCore.createWriter({ store: Store, server: live, me });
    ready = true; msg('');
    if (Store.mode === 'supabase') $('#signout').hidden = false;
    Store.poll(10000, ['live']);                                   // safety net when realtime drops (Supabase mode)
    Store.presence(me, 'admin', n => {
      const o = $('#obs'); o.className = 'st ' + (n.overlay ? 'ok' : 'err');
      o.textContent = n.overlay ? '🟢 OBS ulangan' + (n.overlay > 1 ? ' ×' + n.overlay : '') : '🔴 OBS ulanmagan';
    });
    paint();
  }

  /* ---------- presses: a scene button fires only after being held, so a stray touch never changes the air ---------- */
  document.documentElement.style.setProperty('--hold', PultCore.HOLD_MS + 'ms');
  function saved(job, el, note) {
    msg('Saqlanmoqda…', false, 'save');
    job.then(r => {
      if (el) el.classList.remove('busy');
      live = writer.server(); paint();
      if (r.ok) {
        if (r.noop && note) msg(note, false, 'note');
        else if (!writer.pending()) msg('');
      }
      else if (r.code === '42501') { msg('Bu hisobda bu turnirni boshqarishga ruxsat yo\'q yoki kirish muddati tugagan. Chiqib, qayta kiring.', true, 'save'); $('#signout').hidden = false; }
      else msg('Saqlanmadi: ' + r.error + ' — qayta bosing', true, 'save');
    });
  }
  const NOOP = 'Sahna allaqachon o\'zgargan — hech narsa o\'zgarmadi';
  /* what the streamer saw when the press began; a screen that changes during the hold must not flip the meaning */
  const intentOf = el => { const id = el.dataset.id; return { id, on: !!id && PultCore.isOn(id, cfg, live), key: PultCore.sceneKey(live.show) }; };
  function fire(el, it) {
    if (!ready) return;
    if (navigator.vibrate) navigator.vibrate(30);
    el.classList.add('busy');
    const id = it.id;
    // "show" is repeatable and never resets another admin's settings; "off" only closes the scene that was on air at the press
    if (!id) return saved(writer.update(l => PultCore.closeAny(cfg, l)), el, 'Efirda hech narsa yo\'q — hech narsa o\'zgarmadi');
    if (it.on) saved(writer.update(l => PultCore.closeIf(it.key, cfg, l)), el, NOOP);
    else saved(writer.update(l => PultCore.showOnce(id, cfg, l)), el, NOOP);
  }
  const MOVE_PX = 10;
  function bindHold(el) {
    let t = null, it = null, x0 = 0, y0 = 0;
    const stop = () => { clearTimeout(t); t = null; it = null; el.classList.remove('holding'); };
    const begin = () => {
      stop(); it = intentOf(el); el.classList.add('holding');
      const mine = it; t = setTimeout(() => { stop(); fire(el, mine); }, PultCore.HOLD_MS);
    };
    el.addEventListener('pointerdown', e => {
      if (el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      x0 = e.clientX; y0 = e.clientY; begin();
    });
    el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > MOVE_PX) stop(); });   // a drag is a scroll, not a press
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, stop));
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => {                                   // keyboard: hold Enter or Space like a finger
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat && !el.disabled) begin();
    });
    el.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
    el.addEventListener('blur', stop);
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
    if (Store.mode === 'supabase' && !(await Store.user())) { msg('Kirish muddati tugagan. Chiqib, qayta kiring.', true, 'save'); $('#signout').hidden = false; return; }
    const [c, l] = await Promise.all([Store.loadStrict('config'), Store.loadStrict('live')]);
    if (c.ok && c.data) cfg = U.normConfig(c.data);
    if (l.ok && l.data) { writer.adopt(U.normLive(l.data)); live = writer.server(); }
    paint();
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
