/* Shared helpers and scoring logic for admin + overlay + public table */
const U = {
  /* short team name for narrow places. "TAG" is only the default nobody filled in: then the first word of the name is used */
  noTag(t) { return !t || /^\s*(tag|teg)?\s*$/i.test(t.tag || ''); },
  tag(t) {
    if (!U.noTag(t)) return t.tag;
    const w = String((t && t.name) || '').trim().split(/[\s_|.-]+/).filter(Boolean), i = w.length > 1 && /^team$/i.test(w[0]) ? 1 : 0;
    return (w[i] || (t && t.tag) || '?').toUpperCase().slice(0, 6);
  },
  /* looks of the overlay and the public pages. dir: folder with the theme's own artwork */
  THEMES: { red: 'Suyuq qizil', winter: 'Qish (qor, ajdarho, pingvin)', gold: 'Oltin final', neon: 'Neon shahar' },
  ART: { red: 'img/', gold: 'img/gold/', neon: 'img/neon/' },
  artFile(theme, name) { return theme === 'gold' || theme === 'neon' ? U.ART[theme] + name + '.webp' : 'img/' + name + (/^bg/.test(name) ? '.webp' : '.png'); },
  theme(v) { return Object.prototype.hasOwnProperty.call(U.THEMES, v) ? v : 'red'; },
  /* the class on <html> that switches the styles */
  setTheme(v) { v = U.theme(v); Object.keys(U.THEMES).forEach(k => document.documentElement.classList.toggle(k, k !== 'red' && k === v)); return v; },
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  /* planned games that are not over yet (a game counts as running for 40 minutes) */
  nextGames(c, now) { return (c.sched || []).filter(g => g.at > (now || Date.now()) - 40 * 6e4); },
  MONTHS: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  /* "Bugun", "Ertaga" or "24 dek" */
  day(at, now) {
    const d = new Date(at), a = new Date(now || Date.now()), k = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
    return k === 0 ? 'Bugun' : k === 1 ? 'Ertaga' : k === -1 ? 'Kecha' : d.getDate() + ' ' + U.MONTHS[d.getMonth()];
  },
  hm(at) { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
  uid() { return Math.random().toString(36).slice(2, 9); },
  clone(o) { return JSON.parse(JSON.stringify(o)); },

  defConfig() {
    return {
      title: 'MY TOURNAMENT', stage: 'GRAND FINALS', logo: '', accent: '#d0142c', bg: '', theme: 'red',
      sponsors: [], teams: [],
      stages: null, stageId: 'main',
      points: { place: [10, 6, 5, 4, 3, 2, 1, 1], kill: 1 },
      matchPoint: { on: false, target: 60 },
      brand: { pos: 'tr', size: 'm', name: true },
      layout: { rankTop: 270, twoCol: false },
      streamers: [], streamerId: '',                 // streamers: [{id, name, nicks, logo, logo2}]
      auto: { mvpCard: true, records: true, teamElim: true, stealer: true, firstBlood: true, rampage: 4, domination: 7 },
      zoneShowAt: 10,
      predict: true,                                 // viewers guess the winner of every match (vote.html)
      flow: null, autoFlow: false,                   // broadcast order (ids of U.FLOW_LABELS / 'card:<id>') and auto-advance
      casters: [{ name: '', sub: 'SHARHLOVCHI' }, { name: '', sub: 'SHARHLOVCHI' }],
      cards: []                                      // info cards: prize pool, rewards...  [{id, h1, h2, big, rows:'Label | Value\n...'}]
    };
  },
  normConfig(c) {
    const d = U.defConfig();
    c = Object.assign(d, c || {});
    c.points = Object.assign({ place: [10, 6, 5, 4, 3, 2, 1, 1], kill: 1 }, c.points);
    c.auto = Object.assign(U.defConfig().auto, c.auto);
    c.matchPoint = Object.assign({ on: false, target: 60 }, c.matchPoint);
    c.brand = Object.assign({ pos: 'tr', size: 'm', name: true }, c.brand);
    c.layout = Object.assign({ rankTop: 270, twoCol: false }, c.layout); c.layout.twoCol = !!c.layout.twoCol;                  // ranking: distance from the top of the 1920x1080 picture
    c.layout.rankTop = Math.max(100, Math.min(520, +c.layout.rankTop || 270));
    c.streamers = (Array.isArray(c.streamers) ? c.streamers : []).filter(s => s && s.id).map(s => Object.assign({ name: '', nicks: '', logo: '', logo2: '' }, s));
    if (!c.streamers.some(s => s.id === c.streamerId)) c.streamerId = c.streamers.length ? c.streamers[0].id : '';
    c.teams = c.teams || []; c.sponsors = c.sponsors || [];
    c.cards = (Array.isArray(c.cards) ? c.cards : []).filter(x => x && x.id).map(x => Object.assign({ h1: '', h2: '', big: '', rows: '' }, x));
    c.casters = [0, 1].map(i => Object.assign({ name: '', sub: 'SHARHLOVCHI' }, (c.casters || [])[i]));
    c.flow = (Array.isArray(c.flow) && c.flow.length ? c.flow : U.FLOW_DEF).filter(x => typeof x === 'string');
    c.sched = (Array.isArray(c.sched) ? c.sched : []).filter(x => x && x.id && +x.at).map(x => ({ id: String(x.id), at: +x.at, name: String(x.name || '').slice(0, 40), map: String(x.map || '').toUpperCase().slice(0, 20) })).sort((a, b) => a.at - b.at).slice(0, 60);   // planned games
    c.autoFlow = !!c.autoFlow; c.predict = c.predict !== false;
    c.sceneSec = c.sceneSec && typeof c.sceneSec === 'object' ? c.sceneSec : {};   // seconds a scene stays before it closes by itself (0 / none: until closed)
    c.theme = U.theme(c.theme);
    c.music = Array.isArray(c.music) ? c.music : [];               // playlist: [{id, name, url}]
    c.musicMap = Object.assign({}, U.DEF_MUSIC_MAP, c.musicMap);     // scene -> track that starts by itself
    c.chars = Array.isArray(c.chars) ? c.chars.slice(0, 4) : [];   // admin's own default characters (empty = built-in)
    U._chars = c.chars;
    c.teams.forEach(t => { t.players = t.players || []; });
    // stages (days / groups): each has its own matches and standings
    if (!Array.isArray(c.stages) || !c.stages.length) c.stages = [{ id: 'main', name: c.stage || 'GRAND FINALS', teams: null }];
    if (!c.stages.some(s => s.id === c.stageId)) c.stageId = c.stages[0].id;
    c.stage = U.stage(c).name;                     // display name of the current stage
    return c;
  },
  defLive(no) {
    return {
      matchNo: no || 1, map: 'ERANGEL', startedAt: null,
      players: {}, teams: {}, banners: [], log: [], sk: {},          // sk: kills per streamer in this match
      show: { ranking: true, lower: true, wwcd: false, sound: false, scene: null, sceneTeam: null, sceneTeam2: null, mvp: null, info: null, autoMusic: true, cam: null, poll: null, skSound: true, stinger: true, card: null, split: null, flowI: -1, qr: null, pilot: null },
      zone: null, _s: 0
    };
  },
  normLive(l) {
    const d = U.defLive(1);
    l = Object.assign(d, l || {});
    l.show = Object.assign(U.defLive(1).show, l.show);
    l.show.cam = Object.assign({ on: false, pos: 'bl', size: 'm', name: '', sub: '' }, l.show.cam);
    l.players = l.players || {}; l.teams = l.teams || {}; l.banners = l.banners || []; l.log = l.log || []; l.sk = l.sk || {};
    l._s = l._s || 0;
    return l;
  },
  normHist(h) { h = h || {}; h.matches = h.matches || []; h.trash = Array.isArray(h.trash) ? h.trash : []; return h; },
  /* stable id of a finished match (older records have none) */
  mid(m) { return m.id || (m.at + ':' + m.no); },
  normMaps(m) { m = m || {}; m.list = m.list || []; m.list.forEach(x => { x.drops = x.drops || {}; x.route = Array.isArray(x.route) && x.route.length === 2 ? x.route : null; }); return m; },

  index(cfg) {
    const ix = { p: {}, t: {} };
    cfg.teams.forEach(t => { ix.t[t.id] = t; t.players.forEach(p => { ix.p[p.id] = { p, t }; }); });
    return ix;
  },
  flagUrl(code) {
    return /^[a-z]{2}$/i.test(code || '') ? `img/flags/${code.toLowerCase()}.png` : '';   // bundled: works even where flagcdn.com is blocked
  },
  P(live, pid) { return live.players[pid] || { k: 0, kn: 0, dmg: 0, st: 'a' }; },

  /* ---------- stages ---------- */
  stage(cfg) { return cfg.stages.find(s => s.id === cfg.stageId) || cfg.stages[0]; },
  inStage(cfg, t) { const s = U.stage(cfg); return !s.teams || s.teams.includes(t.id); },
  /* Teams that take part in the current stage (and have players) */
  teams(cfg) { return cfg.teams.filter(t => t.players.length && U.inStage(cfg, t)); },
  /* Finished matches of the current stage, as a history-like object */
  stageHist(cfg, hist) { return { matches: hist.matches.filter(m => (m.sid || 'main') === cfg.stageId) }; },

  /* Live status of one team in the current match */
  teamLive(cfg, live, t) {
    const pl = t.players.map(p => Object.assign({ id: p.id, name: p.name, photo: p.photo }, U.P(live, p.id)));
    const elims = pl.reduce((s, p) => s + (p.k || 0), 0);
    const alive = pl.filter(p => p.st !== 'd').length;
    const place = (live.teams[t.id] || {}).place || null;
    return { t, pl, elims, alive, place, out: pl.length > 0 && alive === 0 };
  },
  placePts(cfg, place) { return place ? (cfg.points.place[place - 1] || 0) : 0; },

  /* In-game ranking: teams still playing first (by elims), eliminated teams below */
  liveRanking(cfg, live) {
    return U.teams(cfg).map(t => U.teamLive(cfg, live, t)).sort((a, b) =>
      (a.out - b.out) || (a.out ? (a.place || 99) - (b.place || 99) : 0) || (b.elims - a.elims) || (b.alive - a.alive));
  },

  /* Points table of one match (live object or saved history record) */
  matchRows(cfg, rec) {
    const isHist = !rec.show;
    return U.teams(cfg).map(t => {
      let place, elims;
      if (isHist) { const r = rec.teams[t.id] || {}; place = r.place || null; elims = r.elims || 0; }
      else { const tl = U.teamLive(cfg, rec, t); place = tl.place; elims = tl.elims; }
      const pp = U.placePts(cfg, place), kp = elims * (cfg.points.kill || 0);
      return { t, place, elims, pp, total: pp + kp, wwcd: place === 1 ? 1 : 0 };
    }).sort((a, b) => (b.total - a.total) || ((a.place || 99) - (b.place || 99)) || (b.elims - a.elims));
  },

  /* Overall standings across the given finished matches (pass U.stageHist for the current stage) */
  overall(cfg, hist) {
    const acc = {};
    U.teams(cfg).forEach(t => { acc[t.id] = { t, wwcd: 0, pp: 0, elims: 0, total: 0, last: 99, n: 0, places: 0 }; });
    hist.matches.forEach(m => U.matchRows(cfg, m).forEach(r => {
      const a = acc[r.t.id]; a.wwcd += r.wwcd; a.pp += r.pp; a.elims += r.elims; a.total += r.total; a.last = r.place || 99;
      if (r.place) { a.n++; a.places += r.place; }
    }));
    return Object.values(acc).sort((a, b) =>
      (b.total - a.total) || (b.wwcd - a.wwcd) || (b.pp - a.pp) || (b.elims - a.elims) || (a.last - b.last));
  },

  /* Match point rule: a team that already reached the target and then wins a match is the champion */
  matchPoint(cfg, hist) {
    const on = !!cfg.matchPoint.on, target = +cfg.matchPoint.target || 0;
    const totals = {}; let champ = null;
    if (on) hist.matches.forEach(m => {
      const rows = U.matchRows(cfg, m), win = rows.find(r => r.place === 1);
      if (!champ && win && (totals[win.t.id] || 0) >= target) champ = win.t.id;
      rows.forEach(r => { totals[r.t.id] = (totals[r.t.id] || 0) + r.total; });
    });
    const mp = {};
    if (on) Object.keys(totals).forEach(id => { if (totals[id] >= target) mp[id] = 1; });
    return { on, target, mp, champ };
  },

  /* Per-player totals: finished matches + (optionally) the current live match */
  playerTotals(cfg, hist, live) {
    const acc = {};
    const add = (pid, s, surv, counted) => {
      const a = acc[pid] || (acc[pid] = { k: 0, kn: 0, dmg: 0, surv: 0, n: 0 });
      a.k += s.k || 0; a.kn += s.kn || 0; a.dmg += +s.dmg || 0;
      if (counted && surv != null) { a.surv += surv; a.n++; }
    };
    hist.matches.forEach(m => Object.keys(m.players || {}).forEach(pid => add(pid, m.players[pid], m.players[pid].surv, true)));
    if (live) Object.keys(live.players).forEach(pid => add(pid, live.players[pid], 0, false));
    return acc;
  },
  /* Best player from a {pid: stats} map: elims, then damage, then knocks */
  /* the best result of the finished matches: one player's and one team's kills in a match */
  records(hist) {
    let p = 0, t = 0;
    hist.matches.forEach(m => { Object.values(m.players || {}).forEach(s => { p = Math.max(p, +s.k || 0); }); Object.values(m.teams || {}).forEach(s => { t = Math.max(t, +s.elims || 0); }); });
    return { player: p, team: t, n: hist.matches.length };
  },
  /* how many matches in a row (the newest ones of the stage) this team has won */
  streak(hist, tid) {
    let n = 0;
    for (let i = hist.matches.length - 1; i >= 0 && ((hist.matches[i].teams || {})[tid] || {}).place === 1; i--) n++;
    return n;
  },
  /* end of the tournament: top three (a match point champion goes first), best player, prizes from the prize card */
  finale(cfg, hist) {
    const mp = U.matchPoint(cfg, hist), top = U.overall(cfg, hist).filter(r => r.total || r.n);
    if (mp.champ) top.sort((a, b) => (b.t.id === mp.champ) - (a.t.id === mp.champ));
    const ix = U.index(cfg), tot = U.playerTotals(cfg, hist, null), pid = U.bestPlayer(tot, ix);
    const isP = c => /prize|sovrin|mukofot/i.test(c.h1 + ' ' + c.h2), rows = c => String(c.rows || '').split('\n').map(x => x.split('|').map(y => y.trim())).filter(x => x[0]);
    const card = cfg.cards.find(isP), R = card ? rows(card) : [], place = n => (R.find(x => new RegExp('^#?' + n + "\\s*([-.)]|st|nd|rd|\\s|$)", 'i').test(x[0])) || [])[1] || '';
    return { top: top.slice(0, 3).map((r, i) => ({ t: r.t, total: r.total, wwcd: r.wwcd, elims: r.elims, prize: place(i + 1) })), mvp: pid && (tot[pid].k || tot[pid].dmg) ? Object.assign({ pid }, tot[pid]) : null, mvpPrize: (R.find(x => /mvp/i.test(x[0])) || [])[1] || '', pool: card ? card.big : '', matches: hist.matches.length };
  },
  bestPlayer(stats, ix) {
    return Object.keys(stats).filter(id => ix.p[id]).sort((a, b) =>
      ((stats[b].k || 0) - (stats[a].k || 0)) || ((+stats[b].dmg || 0) - (+stats[a].dmg || 0)) || ((stats[b].kn || 0) - (stats[a].kn || 0)))[0] || null;
  },
  /* Slim copy of the config for the public standings page (no player photos, no backgrounds) */
  publicConfig(cfg) {
    return {
      title: cfg.title, logo: cfg.logo, accent: cfg.accent, theme: cfg.theme, brand: cfg.brand, stages: cfg.stages, stageId: cfg.stageId,
      points: cfg.points, matchPoint: cfg.matchPoint, archive: !!cfg.archive, sched: cfg.sched, predict: cfg.predict !== false, rot: cfg.rot || '',
      teams: cfg.teams.map(t => ({ id: t.id, tag: t.tag, name: t.name, flag: t.flag, logo: t.logo, players: t.players.map(p => ({ id: p.id, name: p.name })) }))
    };
  },
  /* Player picture: the uploaded photo, otherwise one of the four default characters
     (by the player's place in the team, so the four players of a team look different) */
  DEF_CHARS: ['img/chars/c1.webp', 'img/chars/c2.webp', 'img/chars/c3.webp', 'img/chars/c4.webp'],
  photo(t, p) {
    if (p && p.photo) return { src: p.photo, def: false };
    const i = Math.max(0, t && p ? t.players.findIndex(x => x.id === p.id) : 0);
    const k = i % U.DEF_CHARS.length;
    return { src: (U._chars && U._chars[k]) || U.DEF_CHARS[k], def: true };
  },
  /* original tracks shipped with the site (music/*.mp3): always available, cannot be deleted */
  BUILTIN_MUSIC: [
    { id: 'b-battle', name: 'Jang boshlanishi (tayyor)', url: 'music/battle.mp3', builtin: true },
    { id: 'b-lobby', name: 'Lobbi / tanaffus (tayyor)', url: 'music/lobby.mp3', builtin: true },
    { id: 'b-countdown', name: 'Keyingi match sanog\'i (tayyor)', url: 'music/countdown.mp3', builtin: true },
    { id: 'b-champion', name: 'Chempion fanfarasi (tayyor)', url: 'music/champion.mp3', builtin: true },
    { id: 'b-intro', name: 'Strim intro (tayyor)', url: 'music/intro.mp3', builtin: true }
  ],
  DEF_MUSIC_MAP: { champion: 'b-champion', finale: 'b-champion', soon: 'b-lobby', break: 'b-lobby', next: 'b-countdown', results: '', overall: '', mvp: '', team: '', map: '', vs: '', flight: '', highlights: '', maprot: '', casters: '', roster: '', split: '', sponsors: '', card: '' },
  /* logins without "@" live in Supabase Auth as <login>@pgo.login; people only ever see the login */
  loginEmail(v) { const l = String(v || '').trim().toLowerCase(); return l.includes('@') ? l : l.replace(/\s+/g, '.') + '@pgo.login'; },
  loginName(e) { return String(e || '').replace(/@pgo\.login$/, ''); },
  tracks(c) { return c.music.concat(U.BUILTIN_MUSIC); },
  track(c, id) { return id ? U.tracks(c).find(t => t.id === id) : null; },
  /* which music slot a scene uses: info scenes by kind, both MVP scenes share one */
  /* ---------- broadcast flow: the admin only presses "continue", the screen follows this order ---------- */
  FLOW_DEF: ['flight', 'game', 'champion', 'highlights', 'finish', 'mvp', 'results', 'overall', 'maprot', 'casters'],
  FLOW_LABELS: {
    flight: '✈ Uchish yo\'li', game: '🎮 O\'yin (jonli reyting)', champion: '🏆 Match chempioni', highlights: '🎞 Highlights (yozuv)', finish: '💾 Matchni yakunlash va saqlash',
    mvp: '⭐ Match MVP', results: '📋 Match reytingi', overall: '📊 Umumiy reyting', finale: '🏁 Turnir yakuni (TOP-3)', maprot: '🗺 Map Rotation', casters: '🎙 Ikki sharhlovchi', roster: '👥 Team Roster', sponsors: '🤝 Homiylar',
    split: '↔ Split-screen', stats: '📈 Jonli statistika va prognoz', map: '📍 Xarita (drop)', top: '🔥 Top fraggers', soon: '⏳ Tez orada (sanoq)', next: '⏭ Keyingi match (sanoq)', break: '☕ Tanaffus (sanoq)'
  },
  flowLabel(c, id) { const k = /^card:(.+)$/.exec(id); if (k) { const x = c.cards.find(y => y.id === k[1]); return x ? '🧾 ' + (x.h1 || 'Karta') : null; } return U.FLOW_LABELS[id] || null; },
  ROSTER_PER: 4,
  /* Pages inside one step: the "continue" button first turns these pages, then goes to the next step */
  flowPages(c, id) {
    const n = U.teams(c).length;
    return id === 'roster' ? Math.max(1, Math.ceil(n / U.ROSTER_PER)) : id === 'results' || id === 'overall' ? U.pages(n) : 1;
  },
  musicKey(sh) { return !sh || !sh.scene ? null : sh.scene === 'info' ? (sh.info || {}).kind : sh.scene === 'mvp1' ? 'mvp' : sh.scene; },
  PER_PAGE: 16,                                    // teams per page of a standings scene / picture
  pages(n) { return Math.max(1, Math.ceil(n / U.PER_PAGE)); },
  /* countdowns: 1:05:30 from one hour up, 05:30 below */
  hms(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = String(sec % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : String(m).padStart(2, '0') + ':' + s;
  },
  mmss(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
};
if (typeof module !== 'undefined') module.exports = U;   // the Telegram bot uses the same scoring code
