/* A made-up match for showing the system to a customer: 22 teams, kills happen by themselves and the screens change one after another.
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
  const screen = $('#screen'), engine = $('#engine'), info = $('#info'), bar = $('#screens');

  /* made-up sponsors, casters, prize card and one already played match, so that no screen is empty */
  const badge = (t, c) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="110"><rect width="300" height="110" rx="14" fill="${c}"/><text x="150" y="70" font-family="Arial" font-size="38" font-weight="bold" fill="#fff" text-anchor="middle">${t}</text></svg>`);
  const config = { title: 'DEMO CUP', stage: 'GRAND FINALS', teams,
    rot: 'ERANGEL, MIRAMAR, SANHOK, VIKENDI',
    sponsors: [badge('BRAND A', '#8f1620'), badge('BRAND B', '#1f4f8f'), badge('BRAND C', '#1f7a4d')],
    casters: [{ name: 'SHARHLOVCHI 1', sub: 'SHARHLOVCHI' }, { name: 'SHARHLOVCHI 2', sub: 'SHARHLOVCHI' }],
    cards: [{ id: 'prize', h1: 'PRIZE POOL', h2: 'GRAND FINALS', big: "1 000 000 so'm", rows: "1-o'rin | 500 000 so'm\n2-o'rin | 300 000 so'm\n3-o'rin | 200 000 so'm" }],
    sp: { a: teams[0].players[0].id, b: teams[1].players[0].id } };
  const history = { matches: [{ id: 'demo-m1', no: 1, map: 'ERANGEL', sid: 'main', at: Date.now() - 36e5,
    teams: Object.fromEntries(teams.map((t, i) => [t.id, { place: (i * 7) % 22 + 1, elims: (i * 5) % 9 }])),
    players: Object.fromEntries(teams.flatMap((t, i) => t.players.map((p, j) => [p.id, { k: j < (i * 5) % 9 % 5 ? 2 : 0, kn: 1, dmg: 100 + (i * 37 + j * 53) % 500, surv: 600 }]))) }] };

  /* drawn maps (no game pictures): an island, roads and a name, with a drop place for every team */
  const island = (name, sea, land) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="${sea}"/><path d="M90 190Q210 40 420 90T730 210Q770 400 690 560T470 740Q250 760 130 620T90 190Z" fill="${land}"/><path d="M120 330Q330 300 400 420T700 470M300 110Q360 330 290 690M560 150Q470 380 560 680" fill="none" stroke="#e8dcc0" stroke-width="7" opacity=".55"/><g fill="#000" opacity=".25">${[[230, 230], [520, 250], [360, 420], [600, 520], [250, 560], [450, 620]].map(c => `<rect x="${c[0]}" y="${c[1]}" width="56" height="42" rx="6"/>`).join('')}</g><text x="400" y="785" font-family="Arial" font-size="34" font-weight="bold" fill="#fff" text-anchor="middle">${name}</text></svg>`);
  const maps = { list: [['ERANGEL', '#1d3b57', '#55724a'], ['MIRAMAR', '#2a4658', '#b08a56'], ['SANHOK', '#14424a', '#3f7a45'], ['VIKENDI', '#31465e', '#b9c6d2']].map(([name, sea, land]) => ({ id: 'demo-' + name, name, img: island(name, sea, land),
    drops: Object.fromEntries(teams.map((t, i) => [t.id, [0.2 + (i % 5) * 0.15 + (i % 2) * 0.03, 0.2 + Math.floor(i / 5) * 0.14]])) })) };

  // a clean start every time: only the demo's own keys are removed
  try {
    Object.keys(localStorage).filter(k => k.startsWith('pgo:demo:')).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('pgo:demo:config', JSON.stringify(config));
    localStorage.setItem('pgo:demo:history', JSON.stringify(history));
    localStorage.setItem('pgo:demo:maps', JSON.stringify(maps));
    localStorage.setItem('pgo:demo:live', JSON.stringify({ matchNo: 2, map: 'MIRAMAR' }));
  } catch (e) { info.textContent = 'Brauzer xotirasi yopiq: oddiy (maxfiy bo\'lmagan) oynada oching'; return; }
  let cleared;
  try { cleared = new Promise(res => { const r = indexedDB.open('pgo', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = res;
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); ['config', 'live', 'history', 'maps'].forEach(k => st.delete('demo:' + k)); tx.oncomplete = tx.onerror = () => { r.result.close(); res(); }; }; }); }
  catch (e) { cleared = Promise.resolve(); }

  /* [button, scene, extra data] */
  const SCREENS = [
    ['🎮 O\'yin', ''], ['✈ Uchish yo\'li', 'flight'], ['📍 Xarita', 'map'], ['👥 Jamoa', 'team'], ['⚔ A vs B', 'vs'], ['🖼 Split', 'split'],
    ['📊 Statistika', 'stats'], ['🎞 Highlights', 'highlights'], ['🧾 Sovrin', 'card', { id: 'prize' }], ['🤝 Homiylar', 'sponsors'],
    ['🎙 Sharhlovchi', 'casters'], ['🗺 Map Rotation', 'maprot'], ['📋 Roster', 'roster'], ['⏳ Tez orada', 'info', { k: 'soon' }],
    ['🥇 Chempion', 'champion'], ['⭐ MVP', 'mvp1', { s: 'match' }], ['🎯 Top fraggers', 'mvp'], ['📋 Natija', 'results'], ['🏆 Reyting', 'overall'], ['🏁 Yakun', 'finale'], ['☕ Tanaffus', 'info', { k: 'break' }]];
  const byName = v => SCREENS.findIndex(x => x[1] === v && (v !== 'info' || x[2].k === 'soon'));
  const TOUR = ['flight', 'team', 'map', 'vs', 'split', 'highlights', 'stats', 'card', 'sponsors', 'casters', 'maprot', 'roster'];
  const AFTER = [['mvp1'], ['mvp'], ['results'], ['overall'], ['finale'], ['info', 'break']];      // shown when a match is over
  const SHOW = 4000, HELD = 10000, PLAY = 4500;                                                    // ms: a screen, a tapped screen, play between screens

  let paused = false, open = '', until = 0, next = 0, tour = 0, after = null, saving = false;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const win = () => engine.contentWindow || {};
  const lead = () => { const r = win().AdminAPI.roster(), up = r.filter(p => win().AdminAPI.alive(p.pid)); return up.length ? up[0].tid : teams[0].id; };

  function show(i, ms) {
    const [label, v, d] = SCREENS[i], D = win().DemoAPI;
    if (open) D.scene({ v: '' });
    open = v;
    const a = v === 'team' || v === 'champion' ? lead() : teams[0].id;
    if (v) D.scene(Object.assign({ v }, d), a, teams[1].id);
    until = v ? Date.now() + ms : 0;
    next = Date.now() + (v ? ms : 0) + PLAY;
    bar.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
    info.textContent = 'Ekran: ' + label;
  }
  const close = () => { show(0, 0); };

  function kill() {
    const api = win().AdminAPI, roster = api.roster();
    const up = roster.filter(p => api.alive(p.pid)), left = new Set(up.map(p => p.tid));
    if (left.size <= 1) return false;
    const live = JSON.parse(localStorage.getItem('pgo:demo:live') || '{}'), down = up.filter(p => p.st === 'k');
    const v = down.length && Math.random() < .55 ? pick(down) : pick(up);
    const foes = up.filter(p => p.tid !== v.tid && p.st === 'a');
    // whoever knocked a player almost always finishes him too: "elim stealer" stays a rare event
    const knocker = v.st === 'k' && ((live.players || {})[v.pid] || {}).by;
    const a = knocker && Math.random() < .92 ? knocker : foes.length ? pick(foes).pid : null;
    api.event(a, v.pid);
    info.textContent = `Soxta match: ${left.size} jamoa, ${up.length} o'yinchi qoldi`;
    return true;
  }

  function step() {
    const again = ms => setTimeout(step, ms);
    if (!win().DemoAPI || !win().AdminAPI || !win().AdminAPI.roster().length) return again(300);
    const now = Date.now();
    if (paused || saving || now < until) return again(200);
    if (after) {                                    // the match is over: champion was shown, now the result screens
      if (!after.length) { after = null; tour = 0; close(); return again(1500); }
      const [v, k] = after.shift();
      show(SCREENS.findIndex(x => x[1] === v && (v !== 'info' || x[2].k === k)), SHOW);
      return again(200);
    }
    if (open) { close(); return again(200); }
    if (now >= next && tour < TOUR.length) { show(byName(TOUR[tour++]), SHOW); return again(200); }
    if (kill()) return again(350 + Math.random() * 350);
    // one team left: champion, save the match, then the result screens and the next match
    if (!saving) {
      saving = true;
      setTimeout(() => {
        show(byName('champion'), SHOW + 1000);
        setTimeout(() => { after = AFTER.map(x => x.slice()); Promise.resolve(win().DemoAPI.finish()).finally(() => { saving = false; }); }, SHOW);
      }, 1500);
    }
    again(200);
  }

  bar.innerHTML = SCREENS.map((s, i) => `<button data-i="${i}">${s[0]}</button>`).join('');
  bar.onclick = e => { const b = e.target.closest('[data-i]'); if (b && win().DemoAPI && !saving) show(+b.dataset.i, HELD); };
  $('#pause').onclick = () => { paused = !paused; if (!paused && open) until = Date.now() + SHOW; $('#pause').textContent = paused ? '▶ Davom etish' : '⏸ To\'xtatish'; };
  $('#again').onclick = () => location.reload();
  cleared.then(() => { screen.src = 'overlay.html?demo=1&preview=1&mute=1'; engine.src = 'admin.html?demo=1'; next = Date.now() + 8000; setTimeout(step, 1200); });
})();
