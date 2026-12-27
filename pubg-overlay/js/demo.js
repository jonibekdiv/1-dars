/* A made-up match for showing the system to a customer: 22 teams, kills happen by themselves.
   The hidden admin panel does the real work (same rules as a live match); both frames are opened with
   ?demo=1, so everything stays in this browser and no real tournament is touched. */
(() => {
  const NAMES = ['QORA BURGUTLAR', 'SAMARQAND LIONS', 'TUNGI OVCHILAR', 'RED WOLVES', 'BUXORO STORM', 'ARSLON TEAM', 'NAVOIY FORCE', 'SHADOW FIVE', 'CHIRCHIQ CREW', 'OLTIN QILICH', 'VODIY BOYS', 'ICE HUNTERS', 'TOSHKENT PRIDE', 'YASHIN', 'DESERT FOX', 'XORAZM UNITED', 'NIGHT RAID', 'ALPOMISH', 'BLACK TIGERS', 'ZARAFSHON', 'PHOENIX UZ', 'BARS CLUB'];
  const NICKS = ['Bek', 'Sardor', 'Ace', 'Jasur', 'Wolf', 'Doni', 'Ghost', 'Aziz', 'Viper', 'Temur', 'Nodir', 'Frost', 'Ali', 'Hawk', 'Otabek', 'Rex'];
  const TAGS = ['QBR', 'SML', 'TOV', 'RWF', 'BXS', 'ARS', 'NVF', 'SH5', 'CCR', 'OQL', 'VDB', 'ICE', 'TSH', 'YSN', 'FOX', 'XRZ', 'NRD', 'ALP', 'BTG', 'ZRF', 'PHX', 'BRS'];
  const FLAGS = ['uz', 'kz', 'tr', 'kg', 'tj'];
  const teams = NAMES.map((name, i) => ({ id: 'dt' + i, tag: TAGS[i], name, flag: FLAGS[i % FLAGS.length], logo: '',
    players: [0, 1, 2, 3].map(j => ({ id: 'dp' + i + '_' + j, name: NICKS[(i * 4 + j) % NICKS.length] + (i + 1), photo: '' })) }));

  const $ = s => document.querySelector(s);
  const screen = $('#screen'), engine = $('#engine'), info = $('#info');

  // a clean start every time: only the demo's own keys are removed
  try {
    Object.keys(localStorage).filter(k => k.startsWith('pgo:demo:')).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('pgo:demo:config', JSON.stringify({ title: 'DEMO CUP', stage: 'GRAND FINALS', teams }));
  } catch (e) { info.textContent = 'Brauzer xotirasi yopiq: oddiy (maxfiy bo\'lmagan) oynada oching'; return; }
  let cleared;
  try { cleared = new Promise(res => { const r = indexedDB.open('pgo', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = res;
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); ['config', 'live', 'history', 'maps'].forEach(k => st.delete('demo:' + k)); tx.oncomplete = tx.onerror = () => { r.result.close(); res(); }; }; }); }
  catch (e) { cleared = Promise.resolve(); }

  let paused = false;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function step() {
    const api = engine.contentWindow && engine.contentWindow.AdminAPI;
    const roster = api ? api.roster() : [];
    if (!roster.length) return setTimeout(step, 400);
    if (paused) return setTimeout(step, 400);
    const up = roster.filter(p => api.alive(p.pid)), left = new Set(up.map(p => p.tid));
    if (left.size <= 1) { const t = teams.find(x => left.has(x.id)); info.textContent = `🏆 ${t ? t.name : ''} g'olib! Qayta boshlanadi…`; return setTimeout(() => location.reload(), 9000); }
    const down = up.filter(p => p.st === 'k'), v = down.length && Math.random() < .6 ? pick(down) : pick(up), foes = up.filter(p => p.tid !== v.tid && p.st === 'a'), a = foes.length ? pick(foes) : null;
    api.event(a && a.pid, v.pid);
    info.textContent = `Soxta match: ${left.size} jamoa, ${up.length} o'yinchi qoldi`;
    setTimeout(step, 1200 + Math.random() * 1500);
  }
  $('#pause').onclick = () => { paused = !paused; $('#pause').textContent = paused ? '▶ Davom etish' : '⏸ To\'xtatish'; };
  $('#again').onclick = () => location.reload();
  cleared.then(() => { screen.src = 'overlay.html?demo=1&preview=1&mute=1'; engine.src = 'admin.html?demo=1'; setTimeout(step, 1500); });
})();
