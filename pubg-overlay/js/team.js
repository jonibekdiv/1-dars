/* The captain fills in the team's name, logo and players (team.html?room=…&k=<secret link>); the admin confirms it */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  const K = new URLSearchParams(location.search).get('k') || '', FLAGS = [['', 'Tanlanmagan'], ['uz', "O'zbekiston"], ['kz', "Qozog'iston"], ['kg', "Qirg'iziston"], ['tj', 'Tojikiston'], ['tm', 'Turkmaniston'], ['ru', 'Rossiya'], ['tr', 'Turkiya'], ['az', 'Ozarbayjon'], ['kr', 'Koreya']];
  let d = { name: '', tag: '', flag: '', logo: '', players: ['', '', '', ''] }, status = 'open', msg = '', bad = false, busy = false;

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
    $('main').innerHTML = `<h2>Jamoangiz ma'lumotlari</h2>${msg ? `<p class="msg ${bad ? 'err' : 'ok'}" role="status">${esc(msg)}</p>` : st ? `<p class="msg ${st[1]}" role="status">${st[0]}</p>` : '<p class="hint">To\'ldirib, pastdagi tugma bilan yuboring. Admin tasdiqlagach efirda chiqadi.</p>'}
      <form id="f"><div class="lg-up"><div class="pic">${d.logo ? `<img src="${esc(d.logo)}" alt="Jamoa logosi">` : '🛡'}</div><label>${d.logo ? 'Logoni almashtirish' : 'Logo yuklash'}<input type="file" accept="image/*" id="logo"></label></div>
      <label class="fld"><span>Jamoa nomi</span><input name="name" maxlength="40" required value="${esc(d.name)}"></label>
      <label class="fld"><span>Qisqa nomi (6 belgigacha, ixtiyoriy)</span><input name="tag" maxlength="6" autocapitalize="characters" value="${esc(d.tag)}"></label>
      <label class="fld"><span>Davlat</span><select name="flag">${FLAGS.concat(FLAGS.some(f => f[0] === d.flag) ? [] : [[d.flag, d.flag.toUpperCase()]]).map(f => `<option value="${esc(f[0])}" ${f[0] === d.flag ? 'selected' : ''}>${esc(f[1])}</option>`).join('')}</select></label>
      ${d.players.map((p, i) => `<label class="fld"><span>${i + 1}-o'yinchi niki (o'yindagidek)</span><input data-p="${i}" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(p)}"></label>`).join('')}
      ${d.players.length < 6 ? `<p><button type="button" class="share" id="more">+ Zaxira o'yinchi</button></p>` : ''}
      <button class="big" ${busy ? 'disabled' : ''}>${busy ? 'Yuborilyapti…' : status === 'open' ? 'Adminga yuborish' : 'Qayta yuborish'}</button></form>`;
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
  (async () => {
    const f = K ? await Store.formGet(K) : null, pub = f ? await Store.load('pub') : null;
    if (!f) { $('main').innerHTML = `<p class="msg err">${f === undefined ? 'Internet yo\'q. Sahifani yangilang.' : 'Havola noto\'g\'ri yoki eskirgan. Turnir adminidan yangisini so\'rang.'}</p>`; return; }
    if (pub) {
      const cfg = U.normConfig(pub), t = cfg.teams.find(x => x.id === f.team); U.setTheme(cfg.theme);
      $('brand').innerHTML = `${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.title)}</b><span>${esc(cfg.stage)}</span></div>`;
      if (t) d = { name: t.name || '', tag: U.noTag(t) ? '' : t.tag || '', flag: t.flag || '', logo: /^data:image\/(png|jpeg|webp);base64,/.test(t.logo || '') ? t.logo : '', players: t.players.map(p => /^(p|player ?)\d*$/i.test(p.name) || /_player\d+$/i.test(p.name) ? '' : p.name).slice(0, 6) };
    }
    status = f.status; if (f.data && status !== 'ok') d = Object.assign(d, f.data, { players: f.data.players.slice() });
    while (d.players.length < 4) d.players.push('');
    render();
  })();
})();
