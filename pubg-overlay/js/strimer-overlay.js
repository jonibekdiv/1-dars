/* Standalone streamer overlay (OBS browser source): listens on the streamer's private channel and shows
   the kill popup + plays the sounds. Nothing here is tied to a tournament. */
(() => {
  const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
  const token = SkNet.cleanToken(q.get('k'));
  const preview = q.has('preview');
  if (preview) document.body.classList.add('preview');
  function fit() {                                                       // the 1920x1080 picture is scaled and centred in any source size
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $('stage').style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  const hint = t => { $('hint').textContent = preview ? t : ''; };
  if (!SkNet.validToken(token)) { hint('Havola noto\'g\'ri: strimer paneldan yangi havolani nusxalang'); return; }

  const KEY = 'pgo:sko:profile:' + token;
  let profile = null; try { profile = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* none yet */ }
  if (profile) SkFx.theme(profile.accent);
  const done = {};
  window.__sk = { events: [], profile: () => profile };                  // for tests

  const net = SkNet.join(token, 'overlay', {
    msg(ev, p) {
      if (ev === 'profile' && p) {
        profile = { name: String(p.name || '').slice(0, 40), logo: p.logo || '', logo2: p.logo2 || '', accent: p.accent || '' };
        try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch (e) { /* storage full: still works until reload */ }
        SkFx.theme(profile.accent);
      } else if (ev === 'kill' && p) {
        if (p.id && done[p.id]) return; if (p.id) done[p.id] = 1;
        window.__sk.events.push(p);
        SkFx.show($('sk'), profile || { name: '' }, p, p.sound === false ? null : SkFx.sound);
      }
    },
    open() { net.send('hello', {}); }                                    // asks the control page for the profile (logos, name)
  });
  setInterval(() => { if (preview && SkFx.locked()) hint('🔇 Ovozni eshitish uchun sahifani bir marta bosing (OBS\'da kerak emas)'); else hint(''); }, 1500);
})();
