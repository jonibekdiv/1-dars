/* Shared by the control panel and the OBS overlay: match state, rules and sync.
   ?local=1 keeps everything in this browser (for trying out; nothing reaches the server). */
const TDM = (() => {
  const C = window.OVERLAY_CONFIG || {};
  const q = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
  const local = q.get('local') === '1' || !(C.supabaseUrl && C.supabaseKey && window.supabase);
  const FLAGS = ['uz', 'kz', 'kg', 'tj', 'tm', 'ru', 'tr', 'az', 'af'];
  const MAPS = 3;                                                        // every duel starts with these; more are added one by one
  /* "king of the hill": a map can be a draw; the winner stays, the next one from the
     queue comes in, the loser is out. Whoever wins the last duel is 1st; the others are placed by when they left. */
  /* w = duels won (3:0 or 1:0 is one win). It belongs to this entry, not to the name: a player sent back to the
     queue keeps it, a new entry with the same name is another person and starts from 0 */
  /* g = nick in the game, as it stands in the kill feed ('' = the same as the name) */
  const who = (name, flag, g) => ({ name, flag: flag || '', g: g || '', w: 0 });
  /* "name", "name, uz", "name, uz, game nick" (flag and nick in any order) */
  const parse = line => {
    const p = String(line).split(',').map(x => x.trim()), at = p.findIndex((x, i) => i && FLAGS.includes(x.toLowerCase()));
    return who(p[0].slice(0, 18), at > 0 ? p[at].toLowerCase() : '', p.filter((x, i) => i && i !== at && x).join(',').slice(0, 24));
  };
  const fresh = () => ({ v: 0, title: 'TDM DUEL', a: who('PLAYER 1', 'uz'), b: who('PLAYER 2', 'kz'), queue: [], out: [],
    mins: 10, clock: { at: null, left: 600000 }, target: 40, maps: MAPS, sa: 0, sb: 0, seq: '', res: [], done: null, streak: { x: null, n: 0 }, scene: 'game', log: [], back: null,
    hist: [], did: '0', tid: 0,                                          // finished maps of this duel; id of the duel; when the tournament started
    tg: 'Rangerbek', vote: false, join: false, strip: true, top3: 'l', jq: 'r', spv: 0, spg: true, spe: 60, spp: 'tr', spn: 0, snd: 60, prize: { p1: '', p2: '', p3: '' }, brk: 0, br: null, fmt: 'q', brs: 'duel',
    dt: 0, pt: 0, durs: [] });                                           // first start of the clock in this duel / in the one before; how long the last duels took
  const wins = (s, x) => s.res.filter(r => r === x).length;
  /* decided as soon as the other side can no longer catch up; level after all maps = one more map */
  const matchWinner = s => { const d = wins(s, 'a') - wins(s, 'b'), left = Math.max(0, s.maps - s.res.length); return d > left ? 'a' : -d > left ? 'b' : null; };
  const mapNo = s => s.res.length + (s.done ? 0 : 1);
  /* map clock: running = {at: when it was started, left: ms it had then}; paused = {at: null, left} */
  let skew = 0;                                                          // this device's clock against the server's
  const now = () => Date.now() + skew;
  const left = s => Math.max(0, s.clock.at === null ? s.clock.left : s.clock.left - (now() - s.clock.at));
  const mmss = ms => { const t = Math.ceil(ms / 1000); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const full = s => ({ at: null, left: s.mins * 60000 });
  const syncClock = async () => {
    try {
      const t = Date.now(), r = await fetch('config.js?t=' + t, { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date'));
      const off = d + 500 - (t + Date.now()) / 2;                        // the header has whole seconds only
      if (d) skew = Math.abs(off) > 1500 ? off : 0;
    } catch (e) { /* keep this device's clock */ }
  };

  /* knockout bracket: br = {n: 4|8|16|32, pl: [players], m: [[player A, player B, maps A, maps B, winner 0|1|-1]], c: match on
     screen, a, b: the players on side a / b}. Player -1 = not known yet, -2 = nobody (the other one goes on without playing).
     Matches stand round after round; the queue of the room holds the reserves meanwhile */
  const koOff = (n, r) => n - (n >> r), koRound = (n, i) => { let r = 0; while (i >= koOff(n, r + 1)) r++; return r; };
  const koPut = (br, i, w) => { const r = koRound(br.n, i), j = i - koOff(br.n, r), m = br.m[i]; m[4] = w; if (i < br.n - 2) br.m[koOff(br.n, r + 1) + (j >> 1)][j & 1] = m[w]; };
  const koP = (s, i) => i < 0 ? null : i === s.br.a ? s.a : i === s.br.b ? s.b : s.br.pl[i];
  /* the bracket as it stands now, the duel on screen included */
  function koNow(s) {
    const o = s.br, br = { n: o.n, m: o.m.map(x => x.slice()) }, m = br.m[o.c], w = matchWinner(s), rev = o.a !== m[0];
    m[2] = wins(s, rev ? 'b' : 'a'); m[3] = wins(s, rev ? 'a' : 'b'); if (w) koPut(br, o.c, (w === 'a') !== rev ? 0 : 1);
    return br;
  }
  const koView = s => koNow(s).m.map((m, i) => ({ i, r: koRound(s.br.n, i), a: koP(s, m[0]), b: koP(s, m[1]), bye: m[0] === -2 || m[1] === -2, sa: m[2], sb: m[3], w: m[4], live: i === s.br.c && m[4] < 0 }));
  const koNext = s => koView(s).filter(m => m.w < 0 && m.i !== s.br.c);
  const koName = (n, r) => ({ 2: 'Grand final', 4: 'Semi final', 8: 'Quarter final' })[n >> r] || 'Round of ' + (n >> r);
  /* who plays after the present duel: [{a, b}] in a bracket, [{a}] in the queue */
  const coming = s => s.br ? koNext(s).filter(m => m.a && m.b) : s.queue.map(p => ({ a: p }));
  const everyone = s => s.br ? s.br.pl.map((p, i) => koP(s, i)) : [s.a, s.b].concat(s.queue, s.out.slice().reverse());
  const finished = s => !!matchWinner(s) && (s.br ? s.br.c === s.br.n - 2 : !s.queue.length);
  /* places when the tournament is over: champion, the last loser, then the earlier ones */
  const places = s => {
    const w = matchWinner(s) || 'a';
    if (s.br) {                                                          // by the round a player reached; 3rd = who lost the semi final to the champion
      const v = koView(s), at = p => { const l = v.filter(m => m.a === p || m.b === p).pop(); return l.r * 2 + (l.w >= 0 && (l.w ? l.b : l.a) === p ? 1 : 0) + (l.w >= 0 && (l.w ? l.b : l.a) === s[w] ? .5 : 0); };
      return everyone(s).map(p => [p, at(p)]).sort((x, y) => y[1] - x[1]).map(x => x[0]);
    } return [s[w], s[w === 'a' ? 'b' : 'a']].concat(s.out.slice().reverse()); };

  /* seq = who made each kill of this map, in order ("aab…"): streaks come from it */
  const run = s => { const m = /(a+|b+)$/.exec(s.seq); return m ? m[0].length : 0; };
  const best = (s, x) => Math.max(0, ...((s.seq || '').match(new RegExp(x + '+', 'g')) || []).map(r => r.length));

  /* duels won so far; the duel on screen counts as soon as it is decided */
  const won = (s, p) => (p.w || 0) + (matchWinner(s) && s[matchWinner(s)] === p ? 1 : 0);
  /* most duels won so far in this tournament; equal wins: whoever is still in comes first */
  const leaders = s => everyone(s).map(p => ({ name: p.name, flag: p.flag, n: won(s, p) })).filter(p => p.n).sort((x, y) => y.n - x.n).slice(0, 3);
  const played = s => s.out.length > 0 || s.res.length > 0;
  /* numbers of the whole duel; the map being played counts too */
  const duel = s => {
    const m = s.hist.concat(s.done || !s.seq ? [] : [{ sa: s.sa, sb: s.sb, seq: s.seq }]), sum = k => m.reduce((n, h) => n + h[k], 0);
    const top = x => Math.max(0, ...m.map(h => best(h, x))), first = (m.find(h => h.seq) || { seq: '' }).seq[0] || null;
    return { maps: s.hist, a: sum('sa'), b: sum('sb'), top: { a: top('a'), b: top('b') }, first };
  };
  /* duels won in a row, the one on screen included */
  const row = (s, x) => (s.streak.x === x ? s.streak.n : 0) + (matchWinner(s) === x ? 1 : 0);
  const breakLeft = s => Math.max(0, s.brk - now());

  /* about how long until the player at place i of the queue plays. One duel = the median of the last ones (from start to
     start, pauses included); a guess of 2.5 maps counts along until three are known. live = the tournament is running */
  function wait(s, i) {
    const min = 60000, guess = 2.5 * (s.mins + 2) * min, d = s.durs.length < 3 ? s.durs.concat(guess) : s.durs.slice();
    d.sort((x, y) => x - y); const n = d.length, one = n % 2 ? d[(n - 1) / 2] : (d[n / 2 - 1] + d[n / 2]) / 2;
    const rest = matchWinner(s) ? min : s.dt ? Math.max(one - (now() - s.dt), s.done ? 2 * min : left(s), 2 * min) : one;
    return { ms: rest + i * one + (s.scene === 'break' ? breakLeft(s) : 0), live: !!(s.dt || s.pt || s.res.length || s.out.length) };
  }
  /* rounded to 5 minutes; null = any moment now */
  const about = (ms, en) => { const m = Math.round(ms / 300000) * 5, h = Math.floor(m / 60), r = m % 60; return !m ? null : (en ? (h ? h + 'h ' : '') + (r ? r + (h ? 'm' : ' min') : '') : (h ? h + ' soat ' : '') + (r ? r + ' daqiqa' : '')).trim(); };
  const clockAt = ms => { const d = new Date(Math.round((Date.now() + ms) / 300000) * 300000); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* rating over all tournaments. A player is known by the nick in the game: the same display name can be another
     person, so entries without that nick are not counted. doc.p[nick] = [name, flag, wins, titles, week, wins that week] */
  const nick = p => String(p.g || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const week = t => { const d = new Date(t + 5 * 3600000); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
  function rate(doc, s) {
    const p = Object.assign({}, doc && doc.p), ids = (doc && doc.ids) || [];
    if (s && s.tid && !ids.includes(s.tid) && played(s)) {
      const wk = week(s.tid), champ = finished(s) ? places(s)[0] : null;
      for (const e of everyone(s)) {
        const k = nick(e), n = won(s, e); if (!k || !n) continue;
        const o = p[k] || ['', '', 0, 0, '', 0];
        p[k] = [e.name, e.flag, o[2] + n, o[3] + (e === champ ? 1 : 0), o[4] > wk ? o[4] : wk, o[4] === wk ? o[5] + n : o[4] > wk ? o[5] : n];
      }
    }
    return p;
  }
  const rating = (doc, s, weekly) => { const wk = week(now()); return Object.values(rate(doc, s)).filter(e => !weekly || e[4] === wk).map(e => ({ name: e[0], flag: e[1], w: weekly ? e[5] : e[2], t: weekly ? 0 : e[3] })).sort((x, y) => y.w - x.w || y.t - x.t); };

  /* what is kept of a tournament when the next one starts */
  const summary = s => ({ at: Date.now(), title: s.title, over: finished(s), list: (s.br || matchWinner(s) ? places(s) : [s.a, s.b].concat(s.out.slice().reverse())).map(p => [p.name, won(s, p)]) });

  /* rules: every change goes through these, on a copy of the state */
  const remember = (s, side) => { s.log = s.log.concat([Object.assign({ side, sa: s.sa, sb: s.sb, res: s.res.slice(), done: s.done, scene: s.scene, maps: s.maps }, side ? {} : { clock: s.clock, seq: s.seq })]).slice(-40); };
  const endMap = (s, r) => { if (!s.tid) s.tid = Date.now(); s.clock = { at: null, left: left(s) }; s.done = r; s.res = s.res.concat(r); s.hist = s.hist.concat({ sa: s.sa, sb: s.sb, seq: s.seq }); if (matchWinner(s)) s.scene = 'win'; };
  const reset = s => { s.sa = s.sb = 0; s.seq = ''; s.res = []; s.done = null; s.log = []; s.hist = []; s.dt = s.pt = 0; s.did = now().toString(36) + Math.floor(Math.random() * 1296).toString(36); s.maps = MAPS; s.clock = full(s); };
  const keep = s => { s.back = JSON.parse(JSON.stringify({ br: s.br, a: s.a, b: s.b, queue: s.queue, out: s.out, sa: s.sa, sb: s.sb, seq: s.seq, res: s.res, done: s.done, clock: s.clock, streak: s.streak, log: s.log.slice(-12), scene: s.scene, maps: s.maps, hist: s.hist, did: s.did, dt: s.dt, pt: s.pt, durs: s.durs })); };
  const empty = p => /^PLAYER [12]$/.test(p.name) && !p.w;               // nobody was entered here yet
  /* put match i on the screen */
  function koLoad(s, i) { const b = s.br, dt = s.dt; b.c = i; [b.a, b.b] = b.m[i]; s.a = b.pl[b.a]; s.b = b.pl[b.b]; s.streak = { x: null, n: 0 }; reset(s); s.pt = dt; s.scene = 'vs'; }
  const koKeep = s => { s.br.pl[s.br.a] = s.a; s.br.pl[s.br.b] = s.b; };   // names corrected during the duel, wins
  const fewest = s => Math.max(MAPS, mapNo(s));
  const ACT = {
    kill(s, x) {
      if (s.done || matchWinner(s)) return false;
      remember(s, x); s['s' + x]++; s.seq += x; s.scene = 'game';
      if (s.target && s['s' + x] >= s.target) endMap(s, x);
    },
    killBy(s, name) { return s.a.name === name ? ACT.kill(s, 'a') : s.b.name === name ? ACT.kill(s, 'b') : false; },
    clock(s) {
      if (s.done || matchWinner(s) || !left(s)) return false;
      if (!s.dt) { const d = now() - s.pt; if (s.pt && d > 180000 && d < 5400000) s.durs = s.durs.concat(d).slice(-5); s.dt = now(); }
      s.clock = s.clock.at === null ? { at: now(), left: s.clock.left } : { at: null, left: left(s) };
      s.scene = 'game';
    },
    addTime(s, sec) { if (s.done) return false; s.clock = { at: s.clock.at === null ? null : now(), left: Math.max(0, left(s) + sec * 1000) }; },
    /* time is up: the higher score takes the map, level = draw */
    endMap(s) { if (s.done || matchWinner(s)) return false; remember(s, null); endMap(s, s.sa > s.sb ? 'a' : s.sb > s.sa ? 'b' : 'd'); },
    draw(s) { if (s.done || matchWinner(s)) return false; remember(s, null); endMap(s, 'd'); },
    nextMap(s) { if (!s.done || matchWinner(s)) return false; remember(s, null); s.sa = s.sb = 0; s.seq = ''; s.done = null; s.clock = full(s); s.scene = 'game'; },
    undo(s) {
      const p = s.log[s.log.length - 1];
      if (p) { s.log = s.log.slice(0, -1); s.sa = p.sa; s.sb = p.sb; s.res = p.res; s.done = p.done; s.scene = p.scene; s.maps = p.maps || s.maps; s.hist = s.hist.slice(0, s.res.length); if (p.side) s.seq = s.seq.slice(0, -1); else { s.clock = p.clock; s.seq = p.seq; } return; }
      if (!s.back) return false;                                        // right after "next opponent": bring the old duel back
      Object.assign(s, s.back); s.back = null;
    },
    nextFoe(s, stay, go) {                                                   // stay: the loser goes to the end of the queue instead of out
      const w = matchWinner(s);
      if (s.br) {                                                        // bracket: the winner goes one round on, the next pair comes in
        const n = w && !stay && coming(s), i = n && (go === undefined ? n[0] : n.find(m => m.i === +go)); if (!i) return false;
        keep(s); const m = koNow(s).m; s[w] = Object.assign({}, s[w], { w: (s[w].w || 0) + 1 }); koKeep(s);
        s.br.m = m; s.out = s.out.concat(s[w === 'a' ? 'b' : 'a']); koLoad(s, i.i); return;
      }
      if (!w || !(s.queue.length || stay)) return false;
      const l = w === 'a' ? 'b' : 'a';
      keep(s);
      s.streak = { x: w, n: s.streak.x === w ? s.streak.n + 1 : 1 };
      s[w] = Object.assign({}, s[w], { w: (s[w].w || 0) + 1 });
      if (stay) s.queue = s.queue.concat(s[l]); else s.out = s.out.concat(s[l]);
      s[l] = s.queue[0]; s.queue = s.queue.slice(1);
      const dt = s.dt; reset(s); s.pt = dt; s.scene = 'vs';
    },
    /* the players change sides; kills, maps, wins and the history go with them */
    swap(s) {
      const o = { a: 'b', b: 'a' }, f = x => o[x] || x, turn = t => t.replace(/[ab]/g, f);
      const both = e => { [e.sa, e.sb] = [e.sb, e.sa]; e.res = e.res.map(f); e.done = f(e.done); if (e.side) e.side = f(e.side); if (e.seq) e.seq = turn(e.seq); return e; };
      both(s); [s.a, s.b] = [s.b, s.a]; if (s.br) [s.br.a, s.br.b] = [s.br.b, s.br.a]; s.streak = { x: f(s.streak.x), n: s.streak.n };
      s.log = s.log.map(e => both(Object.assign({}, e)));
      s.hist = s.hist.map(h => ({ sa: h.sb, sb: h.sa, seq: turn(h.seq) })); s.flip = !s.flip;
    },
    /* one more map for this duel (a decided one goes on), or one less */
    moreMap(s) { if (s.maps >= 15) return false; remember(s, null); s.maps = Math.max(s.maps, s.res.length) + 1; if (s.scene === 'win') s.scene = 'game'; },
    lessMap(s) { if (s.maps <= fewest(s)) return false; remember(s, null); s.maps--; if (matchWinner(s)) s.scene = 'win'; },
    /* put somebody from the queue on side x; whoever stood there takes the place in the queue. After a decided
       duel this is "next opponent" with the chosen one, so the win is counted */
    pick(s, x, i) {
      const p = s.queue[i], w = matchWinner(s); if (!p || w === x) return false;
      if (w && s.br) return false;
      if (w) { s.queue = [p].concat(s.queue.filter((y, j) => j !== +i)); return ACT.nextFoe(s); }
      keep(s);
      s.queue = empty(s[x]) ? s.queue.filter((y, j) => j !== +i) : s.queue.map((y, j) => j === +i ? s[x] : y);
      s[x] = p; if (s.br) koKeep(s); if (s.streak.x === x) s.streak = { x: null, n: 0 };
      reset(s); if (s.scene !== 'vs') s.scene = 'game';
    },
    /* "name" or "name, kz" per line, in the order they play */
    start(s, text) {
      const list = String(text).split('\n').map(parse).filter(p => p.name).slice(0, 64);
      if (list.length < 2) return false;
      s.br = null; s.fmt = 'q'; s.a = list[0]; s.b = list[1]; s.queue = list.slice(2); s.out = []; s.streak = { x: null, n: 0 }; s.back = null; s.tid = Date.now(); reset(s); s.scene = 'vs';
    },
    /* bracket: neighbours in the list play each other; free places are spread over the bracket */
    startKo(s, text) {
      const all = String(text).split('\n').map(parse).filter(p => p.name), list = all.slice(0, 32); if (list.length < 3) return false;
      let n = 4; while (n < list.length) n *= 2;
      const h = n / 2, bits = Math.log2(h), byes = Array.from({ length: h }, (_, i) => h - 1 - parseInt(i.toString(2).padStart(bits, '0').split('').reverse().join(''), 2)).slice(0, n - list.length);
      const br = { n, pl: list, m: Array.from({ length: n - 1 }, () => [-1, -1, 0, 0, -1]), c: 0, a: 0, b: 0 }; let k = 0;
      for (let i = 0; i < h; i++) { br.m[i][0] = k++; br.m[i][1] = byes.includes(i) ? -2 : k++; }
      byes.forEach(i => koPut(br, i, 0));
      s.br = br; s.fmt = 'k'; s.queue = all.slice(32, 90); s.out = []; s.back = null; s.tid = Date.now(); s.dt = 0; koLoad(s, br.m.findIndex(m => m[4] < 0 && m[0] >= 0 && m[1] >= 0));
    },
    /* another pair plays first: only before the present duel has begun, or after it is decided */
    koGo(s, i) {
      if (!s.br) return false; if (matchWinner(s)) return ACT.nextFoe(s, false, i);
      if (s.res.length || s.sa || s.sb || s.clock.at !== null || !coming(s).some(m => m.i === +i)) return false;
      keep(s); koKeep(s); koLoad(s, +i);
    },
    /* line = text, or {name, flag, g} from the sign-up page */
    add(s, line) { const p = typeof line === 'object' ? who(line.name, FLAGS.includes(line.flag) ? line.flag : '', line.g) : parse(line); if (!p.name || s.queue.length + s.out.length > 61) return false; s.queue = s.queue.concat(p); s.back = null; },
    again(s, i) { if (s.br) return false; if (i === 'now') return ACT.nextFoe(s, true); const p = s.out[i]; if (!p) return false; s.out = s.out.filter((x, j) => j !== +i); s.queue = s.queue.concat(p); s.back = null; },
    drop(s, i) { if (!s.queue[i]) return false; s.queue = s.queue.filter((x, j) => j !== +i); s.back = null; },
    scene(s, v) { s.scene = v; },
    /* break: countdown on the screen; a running map clock is stopped */
    rest(s, min) { if (s.clock.at !== null) s.clock = { at: null, left: left(s) }; s.brk = now() + Math.max(1, Math.min(60, +min || 5)) * 60000; s.scene = 'break'; },
    set(s, path, v) { const [x, y] = path.split('.'); if (y) s[x][y] = v; else s[x] = v; if (x === 'mins') s.durs = []; if (x === 'mins' && s.clock.at === null && !s.done) s.clock = full(s); }
  };

  /* room + key: from the link, else the ones this browser used before, else new ones */
  const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  /* the tournaments this browser controls: [{room, key, name}]. Each one is a room of its own, nothing is shared between them */
  const CUPS = 'tdm:cups' + (local ? ':local' : ''), okRoom = r => /^[a-z0-9]{6,32}$/.test(r || '');
  const cups = () => { try { return JSON.parse(localStorage.getItem(CUPS) || '[]').filter(c => c && okRoom(c.room) && c.key); } catch (e) { return []; } };
  const cupsSave = l => { try { localStorage.setItem(CUPS, JSON.stringify(l.slice(0, 40))); } catch (e) { /* private mode */ } };
  function cupKeep(room, key, name) {                                    // add it, or give it its new name
    const l = cups(), c = l.find(x => x.room === room);
    if (!c) l.push({ room, key, name: name || '' }); else { if (c.key === key && (!name || c.name === name)) return; c.key = key; if (name) c.name = name; }
    cupsSave(l);
  }
  const cupDrop = room => cupsSave(cups().filter(c => c.room !== room));
  /* a new tournament takes the settings and the sponsors of the present one, but no players and no results */
  async function cupNew(name, from) {
    const s = fresh(), room = rnd(8), key = rnd(24);
    for (const k of ['tg', 'mins', 'target', 'snd', 'top3', 'jq', 'strip', 'vote', 'brs', 'fmt', 'spg', 'spe', 'spp']) s[k] = from.s[k];
    s.title = name; s.clock = full(s); s.v = Date.now();
    if (from.spons && from.spons.length) s.spv = s.v;
    const r = await open(room, () => {}, true).save(key, s); if (r !== 'ok') return null;
    if (s.spv && await open(room + 's', () => {}, true).save(key, { v: s.v, list: from.spons }) !== 'ok') { s.spv = 0; }
    cupKeep(room, key, name); return { room, key };
  }
  const peek = async room => { if (local) { try { return JSON.parse(localStorage.getItem('tdm:room:' + room)); } catch (e) { return null; } } return rpc('tdm_get', { r: room }); };
  function ids() {
    for (const p of (hash.get('all') || '').split('~')) { const [r, k] = p.split('.'); if (okRoom(r) && k && k.length >= 16) { cupKeep(r, k); if (!hash.get('r')) { hash.set('r', r); hash.set('k', k); } } }
    let room = hash.get('r') || q.get('r') || '', key = hash.get('k') || '';
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('tdm:me') || '{}'); } catch (e) { /* private mode */ }
    /* iPhone home-screen app: it always starts at the address it was added with. After the first start it opens the
       tournament that was used last instead */
    try { if (navigator.standalone && !sessionStorage.getItem('tdm:open')) { sessionStorage.setItem('tdm:open', '1'); if (saved.room && saved.key) { room = saved.room; key = saved.key; } } } catch (e) { /* private mode */ }
    if (!room) { room = saved.room || rnd(8); key = saved.key || rnd(24); }
    if (!key && saved.room === room) key = saved.key;
    if (!key) key = (cups().find(c => c.room === room) || {}).key || '';
    try { localStorage.setItem('tdm:me', JSON.stringify({ room, key })); } catch (e) { /* private mode */ }
    return { room, key };
  }

  /* sync: the database holds the state; a broadcast "ping" only says "read it again" */
  function open(room, onState, quiet) {                                  // quiet: read and write only, no live updates
    const lsKey = 'tdm:room:' + room;
    let sb = null, ch = null, bc = null, seen = -1;
    const emit = s => { if (s && s.v !== seen) { seen = s.v; const n = Object.assign(fresh(), s); if (s.mins === undefined) n.target = 40; onState(n); } };
    async function load(again) {                                         // again: report the state even if it was seen before
      if (again === true) seen = -1;
      if (local) { try { emit(JSON.parse(localStorage.getItem(lsKey))); } catch (e) { /* none yet */ } return true; }
      try { const { data, error } = await sb.rpc('tdm_get', { r: room }); if (error) return false; emit(data); return true; } catch (e) { return false; }
    }
    if (local) {
      bc = new BroadcastChannel(lsKey); bc.onmessage = load;
    } else {
      sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'tdm-auth' } });
      if (!quiet) ch = sb.channel('tdm-' + room).on('broadcast', { event: 'ping' }, load).subscribe(st => { if (st === 'SUBSCRIBED') load(); });
      if (!quiet) setInterval(load, 3000);                                            // safety net if a ping is lost
    }
    return {
      load,
      /* base = the version this change was made on; if the room holds another one the answer is 'stale' */
      async save(key, s, base) {                                          // 'ok' | 'stale' | 'denied' | 'offline' | ...
        if (local) {
          let cur = null; try { cur = JSON.parse(localStorage.getItem(lsKey)); } catch (e) { /* none */ }
          if (base !== undefined && cur && cur.v !== base && cur.v !== s.v) return 'stale';
          localStorage.setItem(lsKey, JSON.stringify(s)); seen = s.v; bc.postMessage(1); return 'ok';
        }
        try {
          const { data, error } = await sb.rpc('tdm_save', { r: room, k: key, d: base === undefined ? s : Object.assign({ base }, s) });
          if (error) return 'offline';
          if (data === 'ok') { seen = s.v; if (ch) ch.send({ type: 'broadcast', event: 'ping', payload: {} }); }
          return data;
        } catch (e) { return 'offline'; }
      }
    };
  }
  /* finished and interrupted tournaments: {v, list: [newest first]}, a document of its own next to the room */
  function archive(room, key) {
    let list = [];
    const doc = open(room + 'h', d => { list = d.list || []; }, true);
    return {
      load: async () => await doc.load() ? list : null,
      async add(x) {
        for (let i = 0; i < 3; i++) {
          if (!await doc.load()) return false;
          let next = [x].concat(list);
          while (next.length > 1 && new Blob([JSON.stringify(next)]).size > 15000) next.pop();   // the document may hold 20 KB: the oldest go first
          const r = await doc.save(key, { v: Date.now() + i, list: next });
          if (r === 'ok') { list = next; return true; }
          if (r !== 'stale') return false;
        }
        return false;
      }
    };
  }
  /* sponsors: {v, list: [{n: name, t: text, l: logo as a data link}]}, a document of its own (room + 's') because of the logos */
  const LOGO = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
  function sponsors(room, key) {
    let cur = null;
    const doc = open(room + 's', d => { cur = d; }, true), clean = () => ((cur && cur.list) || []).filter(x => x && (x.n || x.l)).slice(0, 6).map(x => ({ n: String(x.n || ''), t: String(x.t || ''), l: LOGO.test(x.l || '') ? x.l : '' }));
    return {
      load: async () => await doc.load(true) ? clean() : null,
      async change(fn) {                                                 // fn: list -> new list; gives the version saved, or null
        for (let i = 0; i < 3; i++) {
          if (!await doc.load(true)) return null;
          const n = { v: Math.max(Date.now(), ((cur && cur.v) || 0) + 1), list: fn(clean()).slice(0, 6) }, r = await doc.save(key, n, cur ? cur.v : undefined);
          if (r === 'ok') { cur = n; return n.v; }
          if (r !== 'stale') return null;
        }
        return null;
      }
    };
  }
  /* the rating is a document of its own (room + 'r'); a tournament is added once, when the next one starts */
  function ratings(room, key) {
    let cur = null;
    const doc = open(room + 'r', d => { cur = d; }, true);
    return {
      load: async () => await doc.load() ? cur || {} : null,
      async add(s) {
        for (let i = 0; i < 3; i++) {
          if (!await doc.load(true)) return false;
          if (cur && (cur.ids || []).includes(s.tid)) return true;
          const p = Object.fromEntries(Object.entries(rate(cur, s)).sort((x, y) => y[1][2] - x[1][2]).slice(0, 200));
          const n = { v: Date.now() + i, p, ids: [s.tid].concat((cur && cur.ids) || []).slice(0, 30) }, r = await doc.save(key, n, cur ? cur.v : undefined);
          if (r === 'ok') { cur = n; return true; }
          if (r !== 'stale') return false;
        }
        return false;
      }
    };
  }
  /* the other functions of the database (sign-up, votes); null = no answer */
  let cl = null;
  async function rpc(name, args) {
    if (local) return null;
    try { cl = cl || window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'tdm-g' } }); const { data, error } = await cl.rpc(name, args); return error ? null : data; } catch (e) { return null; }
  }
  /* votes are kept by the side a player had when the duel began */
  const side0 = (s, x) => s.flip ? (x === 'a' ? 'b' : 'a') : x;
  const voteOpen = s => !!s.vote && !s.res.length && !(s.sa + s.sb >= 10);
  const canvasQR = (text, px) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), c = document.createElement('canvas'), k = Math.max(1, Math.floor(px / (n + 4))); c.width = c.height = (n + 4) * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 2) * k, (y + 2) * k, k, k); return c; };
  /* the sign-up link is short on the site (vercel.json), so it can be read from the screen */
  const link = (page, room) => page === 'join' && !local && location.hostname.endsWith('.vercel.app') ? `${location.origin}/j/${room}` : new URL(`${page}.html?r=${room}`, location.href).href;
  return { koView, koName, koRound, koNext, coming, cups, cupKeep, cupDrop, cupNew, peek, sponsors, wait, about, clockAt, local, leaders, archive, ratings, rating, rpc, side0, voteOpen, canvasQR, link, duel, row, breakLeft, FLAGS, fresh, left, mmss, syncClock, run, best, wins, matchWinner, mapNo, finished, places, fewest, won, played, summary, ACT, ids, open };
})();
