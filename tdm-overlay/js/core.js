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
    mins: 10, clock: { at: null, left: 600000 }, target: 40, maps: MAPS, sa: 0, sb: 0, seq: '', res: [], done: null, streak: { x: null, n: 0 }, scene: 'game', log: [], back: null });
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

  const finished = s => !!matchWinner(s) && !s.queue.length;
  /* places when the tournament is over: champion, the last loser, then the earlier ones */
  const places = s => { const w = matchWinner(s) || 'a'; return [s[w], s[w === 'a' ? 'b' : 'a']].concat(s.out.slice().reverse()); };

  /* seq = who made each kill of this map, in order ("aab…"): streaks come from it */
  const run = s => { const m = /(a+|b+)$/.exec(s.seq); return m ? m[0].length : 0; };
  const best = (s, x) => Math.max(0, ...(s.seq.match(new RegExp(x + '+', 'g')) || []).map(r => r.length));

  /* duels won so far; the duel on screen counts as soon as it is decided */
  const won = (s, p) => (p.w || 0) + (matchWinner(s) && s[matchWinner(s)] === p ? 1 : 0);
  const played = s => s.out.length > 0 || s.res.length > 0;
  /* what is kept of a tournament when the next one starts */
  const summary = s => ({ at: Date.now(), title: s.title, over: finished(s), list: (matchWinner(s) ? places(s) : [s.a, s.b].concat(s.out.slice().reverse())).map(p => [p.name, won(s, p)]) });

  /* rules: every change goes through these, on a copy of the state */
  const remember = (s, side) => { s.log = s.log.concat([Object.assign({ side, sa: s.sa, sb: s.sb, res: s.res.slice(), done: s.done, scene: s.scene, maps: s.maps }, side ? {} : { clock: s.clock, seq: s.seq })]).slice(-40); };
  const endMap = (s, r) => { s.clock = { at: null, left: left(s) }; s.done = r; s.res = s.res.concat(r); if (matchWinner(s)) s.scene = 'win'; };
  const reset = s => { s.sa = s.sb = 0; s.seq = ''; s.res = []; s.done = null; s.log = []; s.maps = MAPS; s.clock = full(s); };
  const keep = s => { s.back = JSON.parse(JSON.stringify({ a: s.a, b: s.b, queue: s.queue, out: s.out, sa: s.sa, sb: s.sb, seq: s.seq, res: s.res, done: s.done, clock: s.clock, streak: s.streak, log: s.log, scene: s.scene, maps: s.maps })); };
  const empty = p => /^PLAYER [12]$/.test(p.name) && !p.w;               // nobody was entered here yet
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
      if (p) { s.log = s.log.slice(0, -1); s.sa = p.sa; s.sb = p.sb; s.res = p.res; s.done = p.done; s.scene = p.scene; s.maps = p.maps || s.maps; if (p.side) s.seq = s.seq.slice(0, -1); else { s.clock = p.clock; s.seq = p.seq; } return; }
      if (!s.back) return false;                                        // right after "next opponent": bring the old duel back
      Object.assign(s, s.back); s.back = null;
    },
    nextFoe(s, stay) {                                                   // stay: the loser goes to the end of the queue instead of out
      const w = matchWinner(s); if (!w || !(s.queue.length || stay)) return false;
      const l = w === 'a' ? 'b' : 'a';
      keep(s);
      s.streak = { x: w, n: s.streak.x === w ? s.streak.n + 1 : 1 };
      s[w] = Object.assign({}, s[w], { w: (s[w].w || 0) + 1 });
      if (stay) s.queue = s.queue.concat(s[l]); else s.out = s.out.concat(s[l]);
      s[l] = s.queue[0]; s.queue = s.queue.slice(1);
      reset(s); s.scene = 'vs';
    },
    /* the players change sides; kills, maps, wins and the history go with them */
    swap(s) {
      const o = { a: 'b', b: 'a' }, f = x => o[x] || x, turn = t => t.replace(/[ab]/g, f);
      const both = e => { [e.sa, e.sb] = [e.sb, e.sa]; e.res = e.res.map(f); e.done = f(e.done); if (e.side) e.side = f(e.side); if (e.seq) e.seq = turn(e.seq); return e; };
      both(s); [s.a, s.b] = [s.b, s.a]; s.streak = { x: f(s.streak.x), n: s.streak.n };
      s.log = s.log.map(e => both(Object.assign({}, e))); s.flip = !s.flip;
    },
    /* one more map for this duel (a decided one goes on), or one less */
    moreMap(s) { if (s.maps >= 15) return false; remember(s, null); s.maps = Math.max(s.maps, s.res.length) + 1; if (s.scene === 'win') s.scene = 'game'; },
    lessMap(s) { if (s.maps <= fewest(s)) return false; remember(s, null); s.maps--; if (matchWinner(s)) s.scene = 'win'; },
    /* put somebody from the queue on side x; whoever stood there takes the place in the queue. After a decided
       duel this is "next opponent" with the chosen one, so the win is counted */
    pick(s, x, i) {
      const p = s.queue[i], w = matchWinner(s); if (!p || w === x) return false;
      if (w) { s.queue = [p].concat(s.queue.filter((y, j) => j !== +i)); return ACT.nextFoe(s); }
      keep(s);
      s.queue = empty(s[x]) ? s.queue.filter((y, j) => j !== +i) : s.queue.map((y, j) => j === +i ? s[x] : y);
      s[x] = p; if (s.streak.x === x) s.streak = { x: null, n: 0 };
      reset(s); if (s.scene !== 'vs') s.scene = 'game';
    },
    /* "name" or "name, kz" per line, in the order they play */
    start(s, text) {
      const list = String(text).split('\n').map(parse).filter(p => p.name).slice(0, 64);
      if (list.length < 2) return false;
      s.a = list[0]; s.b = list[1]; s.queue = list.slice(2); s.out = []; s.streak = { x: null, n: 0 }; s.back = null; reset(s); s.scene = 'vs';
    },
    add(s, line) { const p = parse(line); if (!p.name || s.queue.length + s.out.length > 61) return false; s.queue = s.queue.concat(p); s.back = null; },
    again(s, i) { if (i === 'now') return ACT.nextFoe(s, true); const p = s.out[i]; if (!p) return false; s.out = s.out.filter((x, j) => j !== +i); s.queue = s.queue.concat(p); s.back = null; },
    drop(s, i) { if (!s.queue[i]) return false; s.queue = s.queue.filter((x, j) => j !== +i); s.back = null; },
    scene(s, v) { s.scene = v; },
    set(s, path, v) { const [x, y] = path.split('.'); if (y) s[x][y] = v; else s[x] = v; if (x === 'mins' && s.clock.at === null && !s.done) s.clock = full(s); }
  };

  /* room + key: from the link, else the ones this browser used before, else new ones */
  const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  function ids() {
    let room = hash.get('r') || q.get('r') || '', key = hash.get('k') || '';
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('tdm:me') || '{}'); } catch (e) { /* private mode */ }
    if (!room) { room = saved.room || rnd(8); key = saved.key || rnd(24); }
    if (!key && saved.room === room) key = saved.key;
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
  return { local, archive, FLAGS, fresh, left, mmss, syncClock, run, best, wins, matchWinner, mapNo, finished, places, fewest, won, played, summary, ACT, ids, open };
})();
