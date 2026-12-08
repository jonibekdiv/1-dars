/* Streamer control page: profile, OBS link, screen reading (streamer.js) and the manual buttons.
   Works for any streamer, with no tournament and no account. Events go to the streamer's own OBS overlay. */
(() => {
  const $ = s => document.querySelector(s);
  const LS = k => 'pgo:skp:' + k;
  const get = (k, d) => { try { const v = localStorage.getItem(LS(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(LS(k), JSON.stringify(v)); } catch (e) { alert('Brauzer xotirasi to\'ldi (logo juda katta)'); } };

  /* the private key of this streamer: from the link (?k=…) when opened on another device, else the saved one, else a new one */
  const q = new URLSearchParams(location.search);
  let token = SkNet.cleanToken(q.get('k'));
  if (!SkNet.validToken(token)) token = get('token', '');
  if (!SkNet.validToken(token)) token = SkNet.newToken();
  put('token', token);
  const base = location.href.replace(/strimer\.html.*$/, '');
  const hasProfile = () => !!(profile.name || profile.logo || profile.logo2);

  let profile = Object.assign({ name: '', logo: '', logo2: '', accent: '#d0142c' }, get('profile', {}));
  let sound = get('sound', true), obs = 0; const total = { k: 0 };
  const canCapture = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);

  /* ---------- channel ---------- */
  const net = SkNet.join(token, 'ctl', {
    msg(ev) { if (ev === 'hello') sendProfile(); },                      // an overlay just opened: give it the name and logos
    presence(n) { obs = n.overlay; paintObs(); },
    open() { sendProfile(); }
  });
  function sendProfile() { if (hasProfile()) net.send('profile', profile); }
  setInterval(sendProfile, 30000);
  function paintObs() {
    const el = $('#obs'); el.className = 'st ' + (obs ? 'ok' : 'err');
    el.textContent = obs ? '🟢 OBS ulangan' + (obs > 1 ? ' ×' + obs : '') : '🔴 OBS ulanmagan';
    el.title = obs ? 'Overlay hozir ochiq' : 'OBS\'dagi overlay havolasi ochiq emas';
  }

  /* ---------- what the Streamer module needs from its host ---------- */
  const preview = () => $('#sk');
  window.AdminAPI = {
    streamer: () => ({ id: 'me', name: profile.name || 'STRIMER', logo: profile.logo, logo2: profile.logo2 }),
    skSound: () => sound,
    skToggleSound: () => { sound = !sound; put('sound', sound); renderDyn(); },
    skEvent: (sid, k, n, w, c, test) => {
      if (k > 0) total.k += k;
      const ev = { id: Math.random().toString(36).slice(2, 10), k, n, w: w || '', c: !!c, test: !!test, sound };
      net.send('kill', ev);
      SkFx.show(preview(), profile, ev, null);                           // the small preview here is always silent
      renderDyn();
    },
    skFix: (sid, d) => { total.k = Math.max(0, total.k + d); renderDyn(); },
    render: () => renderDyn(),
    room: () => token
  };

  /* ---------- screen ---------- */
  function renderDyn() {
    const cap = canCapture ? Streamer.html()
      : '<div class="nocap">📱 <b>Bu qurilmada ekranni ulab bo\'lmaydi</b> (telefon brauzerlari ekran ulashni qo\'llamaydi). Telefonni <b>pult</b> sifatida ishlating: kill va belgi tugmalari ishlaydi. Raqamni avtomatik o\'qish uchun bu sahifani <b>kompyuterda</b> oching.</div>';
    const html = `<div class="cols"><div>${Streamer.mini()}<div class="tot">Bu seansdagi killlar: <b>${total.k}</b></div></div><div>${cap}</div></div>`;
    const dyn = $('#dyn'), a = document.activeElement;
    if (a && dyn.contains(a) && /INPUT/.test(a.tagName)) return;          // do not wipe a field that is being typed in
    dyn.innerHTML = html;
  }

  /* ---------- profile ---------- */
  function readImage(file, max) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src);
        res(c.toDataURL('image/webp', .86));                            // keeps transparency, small enough to send
      };
      im.onerror = () => res('');
      im.src = URL.createObjectURL(file);
    });
  }
  function paintProfile() {
    $('#pname').value = profile.name; $('#pcolor').value = profile.accent || '#d0142c';
    ['logo', 'logo2'].forEach((k, i) => { const im = $('#pl' + (i + 1)); if (profile[k]) im.src = profile[k]; else im.removeAttribute('src'); });
    SkFx.theme(profile.accent);
  }
  function saveProfile() { put('profile', profile); SkFx.theme(profile.accent); sendProfile(); renderDyn(); }
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.logo) { const f = el.files[0]; el.value = ''; if (!f) return; const src = await readImage(f, 256); if (!src) return alert('Rasm o\'qilmadi'); profile[el.dataset.logo] = src; paintProfile(); saveProfile(); }
    else if (el.id === 'pcolor') { profile.accent = el.value; saveProfile(); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'pname') { profile.name = e.target.value; clearTimeout(window.__pT); window.__pT = setTimeout(saveProfile, 500); } });

  /* ---------- links ---------- */
  function paintLinks() {
    const o = base + 'strimer-overlay.html?k=' + token;
    $('#olink').value = o; $('#oprev').href = o + '&preview'; $('#clink').value = base + 'strimer.html?k=' + token;
  }
  document.addEventListener('click', e => {
    const pv = e.target.closest('[data-pv]'), ln = e.target.closest('[data-ln]');
    if (pv) SkFx.show(preview(), profile.name || profile.logo ? profile : { name: 'STRIMER' }, { n: 3, k: 0, w: '', c: false, test: true }, null);
    if (ln) {
      const k = ln.dataset.ln;
      if (k === 'copy-o' || k === 'copy-c') { const v = $(k === 'copy-o' ? '#olink' : '#clink').value; if (navigator.clipboard) navigator.clipboard.writeText(v).catch(() => {}); ln.textContent = '✔ Nusxalandi'; setTimeout(() => { ln.textContent = k === 'copy-o' ? '📋 Havolani nusxalash' : '📋 Nusxalash'; }, 1500); }
      else if (k === 'new' && confirm('Yangi havola yaratilsinmi? OBS\'dagi eski havola ishlamay qoladi — uni yangisiga almashtirishingiz kerak.')) { put('token', SkNet.newToken()); location.href = location.pathname; }
    }
  });
  function fitPreview() { const b = $('#pvbox'); if (b) $('#pvstage').style.transform = `scale(${b.clientWidth / 1920})`; }
  addEventListener('resize', fitPreview);

  paintProfile(); paintLinks(); paintObs(); renderDyn(); fitPreview();
  window.__skp = { token, mode: SkNet.mode, profile: () => profile, total };   // for tests
})();
