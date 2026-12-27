/* Admin panel: every action updates the shared state, the overlay follows in real time.
   Several admins can work at once: each action is re-applied on top of the newest state
   if somebody else was faster, so nobody overwrites anybody. */
(() => {
  const { esc } = U;
  const $ = s => document.querySelector(s);
  const me = U.uid();
  let cfg = U.defConfig(), hist = U.normHist(), maps = U.normMaps(), ix = U.index(cfg);
  let live = U.defLive(1);          // what this admin sees (includes own not-yet-saved actions)
  let server = U.defLive(1);        // last state known to be saved
  let tab = 'live', sel = null, cur = null, kb = '', filter = '', undo = [], lastKillTeam = null, quiet = false;
  const queue = []; let pumping = false, pumpDone = Promise.resolve();
  /* phone mode (admin.html?m=1): only kills / knocks with big buttons — the normal panel is unchanged */
  const QS = new URLSearchParams(location.search), MOB = QS.get('m') === '1', OP = QS.get('op') === '1';
  if (MOB) document.body.classList.add('mob');
  /* phone remote (admin.html?p=1): scenes, banners, music, camera with big buttons — for the streamer / director */
  const PULT = QS.get('p') === '1';
  if (PULT) document.body.classList.add('pult');
  const pref = (k, d) => { try { const v = localStorage.getItem('pgo:pref:' + k); return v === null ? d : v === '1'; } catch (e) { return d; } };
  let keepAtk = pref('keepAtk', true);             // the attacker stays selected after a kill (for multi-kills)
  const ui = { ilay: 'full', flowAdd: '', logEd: '', zone: 30, dist: 300, dmg: 500, c1: '', c2: '', team: '', team2: '', imin: 5, ih1: '', mapId: '', mapTeam: '', newAdmin: '', admins: null, newRoom: '', add: {} };
  let ME = null, ROOMS = [], started = false, ROLE = 'admin';   // ROLE in the open tournament: owner | admin | streamer     // nothing is drawn or saved before a tournament is opened

  /* ---------- persistence ---------- */
  let pubT = 0;
  const saveCfg = () => {
    cfg = U.normConfig(cfg); cfg._w = me; ix = U.index(cfg); Store.set('config', cfg);
    clearTimeout(pubT); pubT = setTimeout(() => Store.set('pub', U.publicConfig(cfg)), 1500);   // slim copy for the public page
  };
  /* Results are changed with a function that runs on the NEWEST saved copy and is saved only if nobody
     changed them in between (like the live match) — a second tab or phone can never wipe finished matches. */
  let histQ = Promise.resolve();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function histAct(fn) {
    fn(hist); render();                                          // on screen at once
    histQ = histQ.then(async () => {
      for (;;) {
        const r0 = await Store.loadStrict('history');
        if (!r0.ok) { await wait(1500); continue; }              // could not read: never write a guess
        const base = U.normHist(U.clone(r0.data) || {}), s = base._s || 0;
        fn(base); base._s = s + 1; base._w = me;
        const r = await Store.cas('history', s, base);
        if (r.ok) { hist = base; render(); return; }
        if (!r.current) await wait(1500);                        // network / permission: try again
      }
    });
    return histQ;
  }
  const toTrash = (h, list) => { h.trash = list.map(m => Object.assign({}, m, { deletedAt: Date.now() })).concat(h.trash).slice(0, 40); };
  const saveMaps = () => { maps._w = me; Store.set('maps', maps); };
  const SH = () => U.stageHist(cfg, hist);

  const P = pid => live.players[pid] || (live.players[pid] = { k: 0, kn: 0, dmg: 0, st: 'a' });
  const teamOf = pid => ix.p[pid] && ix.p[pid].t;
  const elapsed = () => live.startedAt ? Math.round((Date.now() - live.startedAt) / 1000) : 0;
  const gridTeams = () => cfg.teams.filter(t => U.inStage(cfg, t));

  /* ---------- actions on the live match ---------- */
  function run(fn) { lastKillTeam = null; quiet = !!fn.quiet; fn(); settle(); quiet = false; }
  function diff(b, a) {            // what an action changed, so that exactly this can be undone later
    const p = { players: {}, teams: {}, top: {}, ban: [], log: [] };
    const J = JSON.stringify;
    new Set(Object.keys(b.players).concat(Object.keys(a.players))).forEach(id => { if (J(b.players[id]) !== J(a.players[id])) p.players[id] = b.players[id] || null; });
    new Set(Object.keys(b.teams).concat(Object.keys(a.teams))).forEach(id => { if (J(b.teams[id]) !== J(a.teams[id])) p.teams[id] = b.teams[id] || null; });
    ['startedAt', 'zone', 'matchNo', 'map', 'show', 'sk'].forEach(k => { if (J(b[k]) !== J(a[k])) p.top[k] = b[k] === undefined ? null : b[k]; });
    const had = new Set(b.banners.map(x => x.id)); p.ban = a.banners.filter(x => !had.has(x.id)).map(x => x.id);
    const hadL = new Set(b.log.map(J)); p.log = a.log.map(J).filter(x => !hadL.has(x));
    return p;
  }
  function act(fn, noUndo) {
    const before = U.clone(live);
    run(fn);
    if (!noUndo) { undo.push(diff(before, live)); if (undo.length > 80) undo.shift(); }
    queue.push(fn); pump(); render();
  }
  function pump() {
    if (pumping) return;
    pumping = true;
    pumpDone = (async () => {
      while (queue.length) {
        const fn = queue[0], keep = live;
        live = U.normLive(U.clone(server)); run(fn);           // apply the action on the newest saved state
        const cand = live; live = keep;
        cand._s = (server._s || 0) + 1; cand._w = me;
        const r = await Store.cas('live', server._s || 0, cand);
        if (r.ok) { server = cand; queue.shift(); }
        else if (r.current) server = U.normLive(r.current);     // another admin was faster: retry on top of their change
        else await new Promise(res => setTimeout(res, 1500));   // network / permission problem: keep trying
      }
      live = U.normLive(U.clone(server)); pumping = false; render();
    })();
  }
  function log(e) {
    if (quiet) return;
    live.log.push(Object.assign({ id: U.uid(), t: elapsed() }, e));
    if (live.log.length > 14) live.log.splice(0, live.log.length - 14);
  }
  function banner(b) {
    if (quiet) return;
    live.banners.push(Object.assign({ id: U.uid(), ts: Date.now() }, b));
    if (live.banners.length > 12) live.banners.splice(0, live.banners.length - 12);
  }
  function undoLast() {
    const p = undo.pop(); if (!p) return;
    const fn = () => {
      Object.keys(p.players).forEach(id => { if (p.players[id]) live.players[id] = U.clone(p.players[id]); else delete live.players[id]; });
      Object.keys(p.teams).forEach(id => { if (p.teams[id]) live.teams[id] = U.clone(p.teams[id]); else delete live.teams[id]; });
      Object.keys(p.top).forEach(k => { live[k] = U.clone(p.top[k]); });
      live.banners = live.banners.filter(x => !p.ban.includes(x.id));
      live.log = live.log.filter(x => !p.log.includes(JSON.stringify(x)));
    };
    fn.quiet = true;
    act(fn, true);
  }

  /* Team placements follow automatically from player statuses */
  function settle() {
    const teams = U.teams(cfg);
    const all = teams.map(t => ({ t, tl: U.teamLive(cfg, live, t), rec: live.teams[t.id] || (live.teams[t.id] = {}) }));
    // a team that is alive again (correction) loses its automatic placement
    all.forEach(x => { if (x.rec.place && !x.rec.m && !x.tl.out && x.rec.place !== 1) delete x.rec.place; });
    all.filter(x => x.tl.out && !x.rec.place).forEach(x => {
      x.rec.place = all.filter(y => !y.rec.place).length;
      log({ k: 'out', tid: x.t.id, place: x.rec.place });
      if (cfg.auto.teamElim) banner({ type: 'teamelim', tid: x.t.id, by: lastKillTeam && lastKillTeam !== x.t.id ? lastKillTeam : null, place: x.rec.place });
    });
    // automatic winner: the single team left standing
    all.forEach(x => { if (x.rec.place === 1 && !x.rec.m && (x.tl.out || all.some(y => y !== x && !y.rec.place))) delete x.rec.place; });
    const left = all.filter(x => !x.rec.place);
    if (left.length === 1 && teams.length > 1 && !left[0].tl.out && !all.some(x => x.rec.place === 1)) {
      left[0].rec.place = 1;
      const n = cfg.auto.records ? U.streak(SH(), left[0].t.id) + 1 : 0;
      if (n > 1) banner({ type: 'streak', tid: left[0].t.id, v: n });
    }
  }

  /* ---------- kill / knock logic ---------- */
  function die(pid, credit, cascade) {
    const v = P(pid), knocker = v.by;
    v.st = 'd'; v.dt = elapsed(); delete v.by;
    log({ k: 'kill', a: credit && ix.p[credit] ? credit : null, v: pid });
    if (!credit || !ix.p[credit]) return;
    const A = P(credit), at = teamOf(credit);
    A.k++; if (!cascade) lastKillTeam = at.id;                      // a team is closed by whoever fired the LAST shot, not by an older knock
    const totalKills = Object.values(live.players).reduce((s, p) => s + (p.k || 0), 0);
    const teamKills = at.players.reduce((s, p) => s + (P(p.id).k || 0), 0);
    if (cfg.auto.firstBlood && totalKills === 1) banner({ type: 'firstblood', pid: credit });
    if (cfg.auto.stealer && knocker && teamOf(knocker) && teamOf(knocker).id !== at.id) banner({ type: 'stealer', pid: credit });
    if (cfg.auto.records) {                                         // the best result of the earlier matches is beaten right now
      const R = U.records(hist), others = Object.keys(live.players).some(id => id !== credit && (live.players[id].k || 0) > R.player);
      if (R.n && R.player >= 3 && A.k === R.player + 1 && !others) banner({ type: 'record', pid: credit, v: A.k });
      if (R.n && R.team >= 5 && teamKills === R.team + 1 && !cfg.teams.some(t => t.id !== at.id && t.players.reduce((s, p) => s + ((live.players[p.id] || {}).k || 0), 0) > R.team)) banner({ type: 'trecord', tid: at.id, v: teamKills });
    }
    if (+cfg.auto.rampage && A.k === +cfg.auto.rampage) banner({ type: 'rampage', pid: credit, v: A.k });
    if (+cfg.auto.domination && teamKills === +cfg.auto.domination) banner({ type: 'domination', tid: at.id, v: teamKills });
  }
  /* PUBG rule: when nobody on a team is standing, knocked players die at once (kill goes to who knocked them) */
  function wipeCheck(t) {
    if (t.players.some(p => P(p.id).st === 'a')) return;
    t.players.forEach(p => { const s = P(p.id); if (s.st === 'k') die(p.id, s.by, true); });
  }
  const attackerFor = (atk, vt) => (atk && teamOf(atk) && teamOf(atk).id !== vt.id) ? atk : null;
  function knock(pid) {
    const atk = sel; if (!ix.p[pid]) return;
    act(() => {
      const v = P(pid), vt = teamOf(pid);
      if (!live.startedAt) live.startedAt = Date.now();
      if (v.st === 'd') { doRespawn(pid); return; }   // respawn map (Rondo): back in, the kill stays
      if (v.st === 'k') { v.st = 'a'; delete v.by; log({ k: 'rev', v: pid }); return; }     // revived by a teammate
      v.st = 'k';
      const a = attackerFor(atk, vt);
      if (a) { v.by = a; P(a).kn++; } else delete v.by;
      log({ k: 'knock', a, v: pid });
      lastKillTeam = a ? teamOf(a).id : null;
      wipeCheck(vt);
    });
    dropAtk(atk);
  }
  /* Respawn maps (Rondo …): a dead player comes back, the kill he gave away stays with the killer */
  function respawn(pid) {
    if (!ix.p[pid]) return;
    act(() => doRespawn(pid));
  }
  function doRespawn(pid) { const v = P(pid); if (v.st !== 'd') return; v.st = 'a'; delete v.dt; delete v.by; log({ k: 'resp', v: pid }); }
  function kill(pid) {
    const atk = sel; if (!ix.p[pid]) return;
    act(() => {
      const v = P(pid), vt = teamOf(pid);
      if (!live.startedAt) live.startedAt = Date.now();
      if (v.st === 'd') { unkill(pid); return; }                  // a mistake: the kill is taken back
      die(pid, attackerFor(atk, vt) || v.by);
      wipeCheck(vt);
    });
    dropAtk(atk);
  }
  /* An event read from the screen: attacker -> victim, or a victim alone (zone, fall, …: a = null).
     Knock or kill follows from the game rules, not from the icon:
       - victim already knocked  -> killed; the kill goes to who finished him, and when nobody did
         (the zone finished him / he bled out) to who knocked him
       - victim standing, a teammate still up -> knocked (by the attacker, or by the zone: nobody)
       - victim standing and alone (last one) -> killed outright
     Weapon, vehicle, grenade, fire, knife: all the same, only the names matter. */
  /* Respawn maps (Rondo …): on by the map name, or switched by hand in "Match" */
  const respOn = () => live.resp !== undefined ? !!live.resp : /RONDO/i.test(live.map || '');
  /* a dead player seen again in the kill feed on a respawn map is back in the game — but not the same feed line read twice */
  const back = pid => respOn() && P(pid).st === 'd' && elapsed() - (P(pid).dt || 0) >= 8;
  function autoKind(a, v) {
    if (!ix.p[v]) return null;
    if (a && (!ix.p[a] || teamOf(a).id === teamOf(v).id)) return null;
    const vt = teamOf(v), st = id => back(id) ? 'a' : P(id).st, vs = st(v); if (vs === 'd') return null;
    return vs === 'k' || !vt.players.some(p => p.id !== v && st(p.id) === 'a') ? 'kill' : 'knock';
  }
  function autoEvent(a, v) {
    const kind = autoKind(a, v); if (!kind) return null;
    const vt = teamOf(v);
    act(() => {
      if (a && back(a)) doRespawn(a);
      if (back(v)) doRespawn(v);
      const x = P(v); if (!live.startedAt) live.startedAt = Date.now();
      if (x.st === 'd') return;
      if (x.st === 'k' || kind === 'kill') {
        const credit = a || x.by || null;
        die(v, credit);                                              // sets "closed by" to the credited team
        if (!credit) lastKillTeam = null;
      } else {
        x.st = 'k'; if (a) { x.by = a; P(a).kn++; } else delete x.by;
        log({ k: 'knock', a: a || null, v });
        lastKillTeam = a ? teamOf(a).id : null;
      }
      wipeCheck(vt);
    });
    return kind;
  }
  window.AdminAPI = {
    roster: () => gridTeams().flatMap(t => t.players.map(p => ({ pid: p.id, tid: t.id, tag: t.tag, name: p.name, nick: p.nick || '', st: (live.players[p.id] || {}).st || 'a' }))),
    label: pid => ix.p[pid] ? U.tag(ix.p[pid].t) + ' · ' + ix.p[pid].p.name : '?',
    kind: autoKind, event: autoEvent, render: () => render(), room: () => Store.room,
    alive: pid => (live.players[pid] || {}).st !== 'd' || back(pid),
    streamer: () => cfg.streamers.find(s => s.id === cfg.streamerId) || null,
    skSound: () => live.show.skSound !== false,
    skToggleSound: () => { const on = !(live.show.skSound !== false); act(() => { live.show.skSound = on; }); },
    /* k kills by streamer sid (k = 0: only the label of the running combo changed); n / w / c are worked out by the caller (act may run twice) */
    skEvent: (sid, k, n, w, c, test) => act(() => {
      if (k > 0) { const s = live.sk[sid] || (live.sk[sid] = { k: 0 }); s.k += k; }
      banner({ type: 'strimer', sid, k, n, w: w || '', c: !!c, test: !!test });
    }),
    skFix: (sid, d) => act(() => { const s = live.sk[sid] || (live.sk[sid] = { k: 0 }); s.k = Math.max(0, s.k + d); })
  };
  /* back to alive: the killer loses that kill and the log line goes (used by ☠ on a dead player and by the log editor) */
  function unkill(pid, entryId) {
    const v = P(pid);
    const e = entryId ? live.log.find(x => x.id === entryId) : live.log.slice().reverse().find(x => x.k === 'kill' && x.v === pid);
    if (e && e.a && live.players[e.a]) P(e.a).k = Math.max(0, (P(e.a).k || 0) - 1);
    if (e) live.log = live.log.filter(x => x !== e);
    v.st = 'a'; delete v.dt; delete v.by;
  }
  function dropAtk(atk) { if (atk && !keepAtk && sel === atk) { sel = null; render(); } }
  /* the whole team out at once (zone, left the game): no kill credit, knocked players count for who knocked them */
  function wipe(tid) {
    const t = ix.t[tid]; if (!t) return;
    act(() => {
      if (!live.startedAt) live.startedAt = Date.now();
      t.players.forEach(p => { if (P(p.id).st === 'a') die(p.id, null); });
      wipeCheck(t);
    });
  }
  /* log editor: another attacker (or the zone) for a kill / knock, or delete the line */
  function logFix(id, na) {
    act(() => {
      const e = live.log.find(x => x.id === id); if (!e || (e.k !== 'kill' && e.k !== 'knock') || e.a === na) return;
      const f = e.k === 'kill' ? 'k' : 'kn', v = P(e.v);
      if (e.a && live.players[e.a]) P(e.a)[f] = Math.max(0, (P(e.a)[f] || 0) - 1);
      if (na) P(na)[f] = (P(na)[f] || 0) + 1;
      if (e.k === 'knock' && v.st === 'k') { if (na) v.by = na; else delete v.by; }
      e.a = na;
    });
  }
  function logDel(id) {
    act(() => {
      const e = live.log.find(x => x.id === id); if (!e) return;
      if (e.k === 'kill') { if (P(e.v).st === 'd') unkill(e.v, id); else { if (e.a && live.players[e.a]) P(e.a).k = Math.max(0, (P(e.a).k || 0) - 1); live.log = live.log.filter(x => x !== e); } return; }
      if (e.k === 'knock') {
        if (e.a && live.players[e.a]) P(e.a).kn = Math.max(0, (P(e.a).kn || 0) - 1);
        const v = P(e.v); if (v.st === 'k') { v.st = 'a'; delete v.by; }
      }
      if (e.k === 'rev') { const v = P(e.v); if (v.st === 'a') v.st = 'k'; }
      if (e.k === 'resp') { const v = P(e.v); if (v.st === 'a') { v.st = 'd'; v.dt = elapsed(); } }
      live.log = live.log.filter(x => x !== e);
    });
  }

  /* ---------- images ---------- */
  function readImage(file, max, q) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(im.src);
        res(c.toDataURL('image/webp', q || .82));
      };
      im.onerror = () => res('');
      im.src = URL.createObjectURL(file);
    });
  }
  const up = (src, act, id, label) => `<span class="up" title="${label || 'Rasm yuklash'}">${src ? `<img src="${esc(src)}">` : '+'}<input type="file" accept="image/*" data-c="${act}" data-id="${id || ''}"></span>`;

  /* ---------- LIVE tab ---------- */
  function gridHtml() {
    const f = filter.trim().toLowerCase();
    return gridTeams().map((t, n) => {
      const tl = U.teamLive(cfg, live, t);
      const hit = !f || (U.tag(t) + ' ' + t.name + ' ' + t.players.map(p => p.name).join(' ')).toLowerCase().includes(f);
      return `<div class="tc ${tl.out ? 'out' : ''} ${hit ? '' : 'dim'}"><div class="hd"><i class="no">${String(n + 1).padStart(2, '0')}</i>${t.logo ? `<img src="${esc(t.logo)}">` : ''}<span class="tn">${esc(t.name || U.tag(t))}</span>` +
        (tl.place ? `<span class="pl ${tl.place === 1 ? 'w' : ''}">#${tl.place}</span>` : '') + `<span class="el">${tl.elims}</span>${tl.out ? '' : `<button class="wipe" data-a="wipe" data-id="${t.id}" title="Butun jamoa yopildi (zona / chiqib ketdi)">☠ Hammasi</button>`}</div>` +
        tl.pl.map((p, i) => `<div class="pr ${p.st} ${cur === p.id ? 'cur' : ''}"><button class="nm ${sel === p.id ? 'sel' : ''}" data-a="sel" data-id="${p.id}"><i>${i + 1}</i>${esc(p.name)}</button>` +
          `<button class="mini" data-a="km" data-id="${p.id}">−</button><span class="k">${p.k || 0}</span><button class="mini" data-a="kp" data-id="${p.id}">+</button>` +
          `<button class="bk ${p.st === 'k' ? 'on' : ''}" data-a="knock" data-id="${p.id}" title="${p.st === 'k' ? 'Turg\'izildi (revive)' : p.st === 'd' ? 'Qayta tirildi (Rondo) — kill o\'ldirganda qoladi' : 'Nok'}">${p.st === 'k' ? '⤴' : p.st === 'd' ? '↺' : 'N'}</button><button class="bd ${p.st === 'd' ? 'on' : ''}" data-a="kill" data-id="${p.id}" title="${p.st === 'd' ? 'Xato bosilgan — kill bekor qilinadi' : 'O\'ldi'}">☠</button></div>`).join('') + '</div>';
    }).join('') || '<div class="box">Jamoalar yo\'q. "Jamoalar" bo\'limida qo\'shing.</div>';
  }
  function atkHtml() {
    const se = sel && ix.p[sel], ce = cur && ix.p[cur];
    const kbd = kb || ce ? `<span class="kbd">${ce ? `⌨ <b>${esc(U.tag(ce.t))} · ${esc(ce.p.name)}</b> <u>A</u> <u>K</u> <u>N</u>` : `⌨ <b>${esc(kb)}</b>…`}</span>` : '';
    return (se ? `<span class="hint">HUJUMCHI</span><b>${esc(U.tag(se.t))} · ${esc(se.p.name)}</b><button data-a="unsel">✕ Esc</button>`
      : '<span class="hint"><b>1.</b> Kim otdi — ismini bosing. <b>2.</b> Kim o\'ldi — <b>☠</b> (yiqilgan bo\'lsa <b>N</b>). Zonada o\'lsa, birdan <b>☠</b>.</span>') + kbd;
  }
  /* the last attackers, one tap to pick again */
  function recHtml() {
    const seen = [], L = live.log.slice().reverse();
    for (const e of L) { if (e.a && ix.p[e.a] && !seen.includes(e.a) && P(e.a).st !== 'd') seen.push(e.a); if (seen.length >= 5) break; }
    return `<span class="hint">${seen.length ? 'Oxirgi:' : 'Oxirgi hujumchilar shu yerda chiqadi'}</span>` +
      seen.map(id => `<button class="chip ${sel === id ? 'on' : ''}" data-a="sel" data-id="${id}">${esc(U.tag(ix.p[id].t))} · ${esc(ix.p[id].p.name)} <b>${P(id).k || 0}</b></button>`).join('') +
      `<button class="keep ${keepAtk ? 'on' : ''}" data-a="keepAtk" title="Yoqilgan: hujumchi kill'dan keyin ham tanlangan qoladi (ketma-ket killar uchun). O'chiq: har kill'dan keyin o'zi tozalanadi.">📌 ${keepAtk ? 'Hujumchi qoladi' : 'Hujumchi tozalanadi'}</button>`;
  }
  function logHtml() {
    const nm = pid => ix.p[pid] ? `${esc(U.tag(ix.p[pid].t))} ${esc(ix.p[pid].p.name)}` : '?';
    const L = live.log.slice().reverse();
    if (!L.length) return '<p class="hint">Hali harakat yo\'q.</p>';
    const line = e => e.k === 'out' ? `<b>${esc(U.tag((ix.t[e.tid] || {})) || '?')}</b> yopildi · #${e.place}`
      : e.k === 'rev' ? `<b>⤴</b> ${nm(e.v)} turg'izildi`
      : e.k === 'resp' ? `<b>↺</b> ${nm(e.v)} qayta tirildi`
      : e.k === 'knock' ? `${e.a ? nm(e.a) : 'Zona'} <b>N</b> ${nm(e.v)}` : `${e.a ? nm(e.a) : 'Zona'} <b>☠</b> ${nm(e.v)}`;
    return L.map(e => {
      const can = e.id && e.k !== 'out', open = can && ui.logEd === e.id;
      const vt = ix.p[e.v] && ix.p[e.v].t;
      const opts = open && e.k !== 'rev' && e.k !== 'resp' ? `<option value="">Zona / hech kim</option>` + gridTeams().filter(t => !vt || t.id !== vt.id).map(t => `<optgroup label="${esc(U.tag(t))}">${t.players.map(p => `<option value="${p.id}" ${e.a === p.id ? 'selected' : ''}>${esc(U.tag(t))} · ${esc(p.name)}</option>`).join('')}</optgroup>`).join('') : '';
      return `<div class="lg ${e.k} ${can ? 'ed' : ''} ${open ? 'open' : ''}" ${can ? `data-a="logEd" data-id="${e.id}"` : ''}><i>${U.mmss(e.t)}</i>${line(e)}${can ? '<s>✎</s>' : ''}</div>` +
        (open ? `<div class="lged">${e.k !== 'rev' && e.k !== 'resp' ? `<label>Kim ${e.k === 'kill' ? 'o\'ldirdi' : 'nok qildi'}?<select data-le="${e.id}">${opts}</select></label>` : ''}<div class="row"><button class="dng" data-a="logDel" data-id="${e.id}">🗑 O'chirish${e.k === 'kill' ? ' (o\'yinchi tiriladi)' : e.k === 'knock' ? ' (nok bekor)' : ''}</button><button data-a="logEd" data-id="">Yopish</button></div></div>` : '');
    }).join('');
  }
  const sceneKey = sh => !sh.scene ? '' : sh.scene + (sh.scene === 'mvp1' ? ':' + ((sh.mvp || {}).scope || '') : sh.scene === 'info' ? ':' + ((sh.info || {}).kind || '') : sh.scene === 'card' ? ':' + (sh.card || '') : '');
  /* ---------- music ---------- */
  const MU = () => Object.assign({ id: null, playing: false, vol: 70, loop: false, mode: 'list', cmd: null }, live.show.music);
  const MM = [['champion', '🏆 Chempion'], ['finale', '🏁 Turnir yakuni'], ['soon', 'Tez orada'], ['break', 'Tanaffus'], ['next', 'Keyingi match'], ['results', 'Match natijasi'], ['overall', 'Umumiy reyting'], ['mvp', 'MVP / Top fraggers'], ['team', 'Jamoa statistikasi'], ['vs', 'A vs B'], ['map', 'Xarita (drop)'], ['flight', 'Uchish yo\'li'], ['highlights', 'Highlights'], ['maprot', 'Map Rotation'], ['roster', 'Team Roster'], ['casters', 'Sharhlovchilar'], ['split', 'Split-screen'], ['card', 'Info kartalar']];
  function musicHtml() {
    const m = MU(), cur = U.track(cfg, m.id), auto = live.show.autoMusic !== false;
    return `<div class="box music"><h3>🎵 Musiqa (OBS'da chalinadi)</h3>
      <div class="now ${m.playing ? 'on' : ''}"><span class="eq"><i></i><i></i><i></i></span><b>${cur ? esc(cur.name) : 'Hech narsa tanlanmagan'}</b><small>${cur ? (m.playing ? 'chalinmoqda' : 'pauza') : ''}</small></div>
      <div class="g3" style="margin:8px 0"><button data-a="muPrev">⏮</button><button class="${m.playing ? '' : 'pri'}" data-a="muToggle">${m.playing ? '⏸ Pauza' : '▶ Chalish'}</button><button data-a="muNext">⏭</button></div>
      <div class="row"><span>🔈</span><input type="range" min="0" max="100" step="5" data-mu="vol" value="${m.vol}" style="flex:1"><b style="width:38px;text-align:right">${m.vol}%</b></div>
      <div class="row"><button class="${m.mode === 'one' ? 'on' : ''}" data-a="muMode" data-v="one">🔂 Bitta qo'shiq</button><button class="${m.mode === 'list' ? 'on' : ''}" data-a="muMode" data-v="list">🔁 Ro'yxat bo'yicha</button><button data-a="muStop" ${m.id ? '' : 'disabled'}>⏹ To'xtatish</button></div>
      <div class="tracks">${U.tracks(cfg).map((t, i) => `<div class="trk ${t.id === m.id ? 'cur' : ''} ${t.builtin ? 'bi' : ''}"><button class="pl" data-a="muPlay" data-id="${t.id}">${t.id === m.id && m.playing ? '⏸' : '▶'}</button><span>${i + 1}. ${esc(t.name)}</span>${t.builtin ? '' : `<button class="dng" data-a="muDel" data-id="${t.id}" title="O'chirish">✕</button>`}</div>`).join('')}</div>
      <div class="row automu"><button class="${auto ? 'on' : ''}" data-a="autoMu" style="flex:1">${auto ? '🎬 Sahna musiqasi: YOQILGAN' : '🎬 Sahna musiqasi: O\'CHIQ'}</button><button data-a="mmOpen">${ui.mmOpen ? '▲' : '⚙ Sozlash'}</button></div>
      ${m.auto ? `<p class="hint" style="margin:4px 0 0">▶ Hozir sahna musiqasi chalinyapti — sahna yopilsa ${m.prev && m.prev.playing ? 'oldingi qo\'shiq davom etadi' : 'to\'xtaydi'}.</p>` : ''}
      ${ui.mmOpen ? `<div class="mmap">${MM.map(([k, l]) => `<label>${l}<select data-mm="${k}"><option value="">— musiqasiz —</option>${U.tracks(cfg).map(t => `<option value="${t.id}" ${cfg.musicMap[k] === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`).join('')}
        <p class="hint">Sahna ochilganda shu musiqa o'zi boshlanadi, sahna yopilganda to'xtaydi (oldin chalinayotgan qo'shiq bo'lsa — u davom etadi). Chempion fanfarasi bir marta chalinadi, qolganlari aylanadi.</p></div>` : ''}
      <label class="filebtn" style="margin-top:8px">${ui.uploading ? '⏳ Yuklanmoqda…' : '⬆ Musiqa yuklash (MP3, M4A, WAV, OGG · 30 MB gacha)'}<input type="file" accept="audio/*" multiple data-c="music" ${ui.uploading ? 'disabled' : ''}></label>
      <p class="hint">OBS'da overlay manbasi sozlamasida <b>"Control audio via OBS"</b> ni belgilang — ovoz OBS mikserida chiqadi.</p></div>`;
  }
  /* ---------- commentator camera frame ---------- */
  const CAMSZ = { s: [384, 216], m: [480, 270], l: [576, 324] };
  function camBox(c) {
    const [w, h] = CAMSZ[c.size] || CAMSZ.m;
    return { w, h, x: c.pos === 'tr' || c.pos === 'br' ? 1920 - 40 - w : 40, y: c.pos === 'bl' || c.pos === 'br' ? 1080 - 60 - h : 40 };
  }
  function camHtml() {
    const c = live.show.cam, b = camBox(c);
    const opt = (k, v, l) => `<button class="${c[k] === v ? 'on' : ''}" data-a="cam" data-k="${k}" data-v="${v}">${l}</button>`;
    return `<div class="box cam"><h3>🎥 Sharhlovchi kamerasi</h3>
      <button class="${c.on ? 'on' : 'pri'}" data-a="cam" data-k="on" data-v="${c.on ? '' : '1'}" style="width:100%;margin-bottom:8px">${c.on ? '👁 Ekranda — yashirish' : '🎥 Kamera ramkasini chiqarish'}</button>
      <div class="g4">${opt('pos', 'tl', '↖ Chap tepa')}${opt('pos', 'tr', '↗ O\'ng tepa')}${opt('pos', 'bl', '↙ Chap past')}${opt('pos', 'br', '↘ O\'ng past')}</div>
      <div class="g3" style="margin:6px 0">${opt('size', 's', 'Kichik')}${opt('size', 'm', 'O\'rta')}${opt('size', 'l', 'Katta')}</div>
      <div class="row"><input data-cam="name" placeholder="Ism (masalan ASADBEK)" value="${esc(c.name)}"><input data-cam="sub" placeholder="Pastki yozuv (SHARHLOVCHI)" value="${esc(c.sub)}"></div>
      <p class="hint">OBS'da kamerangizni overlay <b>ostiga</b> qo'ying: <b>X ${b.x}, Y ${b.y}, ${b.w}×${b.h}</b> (1920×1080 sahnada). Ramka o'rtasi shaffof — yuz ko'rinadi.</p></div>`;
  }
  function sideHtml() {
    const se = sel && ix.p[sel], sh = live.show, now = sceneKey(sh);
    const tg = (k, l) => `<button class="${sh[k] ? 'on' : ''}" data-a="show" data-v="${k}">${l}</button>`;
    const sc = (k, l, extra, key) => `<button class="${now === (key || k) ? 'on' : ''}" data-a="scene" data-v="${k}" ${extra || ''}>${l}</button>`;
    const dis = se ? '' : 'disabled';
    const winner = cfg.teams.find(t => (live.teams[t.id] || {}).place === 1);
    const tid = ui.team || (winner && winner.id) || (se && se.t.id) || '';
    const opts = v => gridTeams().map(t => `<option value="${t.id}" ${t.id === v ? 'selected' : ''}>${esc(U.tag(t))} — ${esc(t.name)}</option>`).join('');
    return `${flowHtml()}<div class="box"><h3>Ekranda ko'rsatish</h3><div class="g2">${tg('ranking', 'Reyting')}${tg('lower', 'Pastki banner')}${tg('wwcd', 'Final jamoalar')}${tg('sound', sh.sound ? '🔊 Ovoz yoqilgan' : '🔇 Ovoz o\'chiq')}${sh.poll ? `<button class="${sh.poll.show ? 'on' : ''}" data-a="pollShow">🗳 Ovoz oynasi</button><button class="${sh.poll.show && sh.poll.all ? 'on' : ''}" data-a="pollAll">📋 Ovoz: hamma jamoa</button>` : ''}</div><p class="hint" style="margin:6px 0 0">Tugmalar: <b>R</b> reyting · <b>B</b> banner · <b>W</b> final · <b>Space</b> davom</p></div>${typeof AutoKill !== 'undefined' && !MOB ? AutoKill.html() : ''}
    ${musicHtml()}
    ${camHtml()}
    ${typeof Streamer !== 'undefined' && !MOB ? Streamer.mini() : ''}
    <div class="box"><h3>Zona</h3><div class="row"><input type="number" data-u="zone" value="${ui.zone}" style="max-width:80px"><span>sek</span><button class="pri" data-a="zone">Boshlash</button><button data-a="zoneOff">To'xtatish</button></div>
      <p class="hint">Oxirgi ${cfg.zoneShowAt} soniyada "CIRCLE CLOSING IN" chiqadi.</p></div>
    <div class="box"><h3>O'yinchi bannerlari ${se ? '' : '(avval o\'yinchini tanlang)'}</h3>
      <div class="g2" style="margin-bottom:6px"><button ${dis} data-a="bn" data-v="airdrop">Airdrop looted</button><button ${dis} data-a="bn" data-v="stealer">Elim stealer</button>
      <button ${dis} data-a="bn" data-v="rampage">Rampage</button><button ${dis} data-a="bn" data-v="domination">Domination (jamoa)</button></div>
      <div class="inl"><input type="number" data-u="dist" value="${ui.dist}"><button ${dis} data-a="bn" data-v="sharp">Sharpshooter (metr)</button></div>
      <div class="inl"><input type="number" data-u="dmg" value="${ui.dmg}"><button ${dis} data-a="bn" data-v="damage">Damage</button></div>
      <div class="row"><input data-u="c1" placeholder="1-qator" value="${esc(ui.c1)}"><input data-u="c2" placeholder="2-qator" value="${esc(ui.c2)}"></div>
      <button ${dis} data-a="bn" data-v="custom" style="width:100%">O'z matnim</button></div>
    <div class="box"><h3>To'liq ekran sahnalar</h3>
      <div class="g2" style="margin-bottom:8px">${sc('results', 'Match natijasi')}${sc('overall', 'Umumiy reyting')}${sc('mvp', 'Top fraggers')}${sc('map', 'Xarita (drop)')}${sc('stats', '📈 Statistika')}
        ${sc('mvp1', 'Match MVP', 'data-s="match"', 'mvp1:match')}${sc('mvp1', 'Turnir MVP', 'data-s="all"', 'mvp1:all')}
        ${sc('highlights', 'Highlights')}${sc('flight', 'Uchish yo\'li')}${sc('maprot', 'Map Rotation')}${sc('roster', 'Team Roster')}${sc('casters', 'Sharhlovchilar')}${sc('sponsors', 'Homiylar')}${sc('split', 'Split-screen')}
        ${cfg.cards.map(c => sc('card', esc(c.h1 || 'Karta'), `data-id="${c.id}"`, 'card:' + c.id)).join('')}</div>
      ${U.pages(U.teams(cfg).length) > 1 ? `<div class="row pages"><span class="hint" style="margin:0">Jadval varog'i:</span>${Array.from({ length: U.pages(U.teams(cfg).length) }, (_, i) => `<button class="${(+sh.page || 0) === i ? 'on' : ''}" data-a="page" data-v="${i}">${i + 1}-varoq <small>(#${i * U.PER_PAGE + 1}–${Math.min(U.teams(cfg).length, (i + 1) * U.PER_PAGE)})</small></button>`).join('')}</div>` : ''}
      <button ${dis} data-a="scene" data-v="mvp1" data-s="pick" class="${now === 'mvp1:pick' ? 'on' : ''}" style="width:100%;margin-bottom:8px">MVP: tanlangan o'yinchi</button>
      <div class="row"><select data-u="team" style="flex:1"><option value="">Jamoa A…</option>${opts(tid)}</select><select data-u="team2" style="flex:1"><option value="">Jamoa B…</option>${opts(ui.team2)}</select></div>
      <div class="g3" style="margin-bottom:8px">${sc('team', 'Statistika')}${sc('champion', '🏆 Chempion')}${sc('vs', 'A vs B')}</div>
      <h3>Tanaffus sahnalari</h3>
      <div class="row"><input type="number" data-u="imin" value="${ui.imin}" style="max-width:70px" min="0"><span>daqiqa sanoq</span><input data-u="ih1" placeholder="O'z sarlavham (ixtiyoriy)" value="${esc(ui.ih1)}"><select data-u="ilay"><option value="full" ${ui.ilay !== 'side' ? 'selected' : ''}>To'liq ekran</option><option value="side" ${ui.ilay === 'side' ? 'selected' : ''}>Yon panel + video oyna</option></select></div>
      <div class="g3" style="margin-bottom:8px">${sc('info', 'Tez orada', 'data-k="soon"', 'info:soon')}${sc('info', 'Keyingi match', 'data-k="next"', 'info:next')}${sc('info', 'Tanaffus', 'data-k="break"', 'info:break')}</div>
      <button data-a="scene" data-v="" class="${sh.scene ? 'pri' : ''}" style="width:100%">✕ Sahnani yopish</button></div>
    <div class="box"><h3>Oxirgi harakatlar</h3><div class="log">${logHtml()}</div></div>
    <div class="box"><h3>Match</h3>
      <div class="row"><label>№<input type="number" data-l="matchNo" value="${live.matchNo}" style="width:60px"></label><label style="flex:1">Xarita<input data-l="map" value="${esc(live.map)}" list="maplist"><datalist id="maplist">${maps.list.map(m => `<option value="${esc(m.name)}">`).join('')}</datalist></label></div>
      <button data-a="respTog" class="${respOn() ? 'on' : ''}" style="width:100%;margin-bottom:8px" title="Yoqilgan: o'lgan o'yinchi ↺ bilan yoki kill-feedda yana ko'rinsa o'zi qayta tiriladi, kill o'ldirganda qoladi. RONDO xaritasida o'zi yoqiladi.">↺ Qayta tirilish (Rondo): <b>${respOn() ? 'yoqilgan' : 'o\'chiq'}</b></button>
      <div class="g2"><button data-a="timer" class="${live.startedAt ? '' : 'pri'}">${live.startedAt ? 'Taymerni qayta boshlash' : '▶ Match boshlandi'}</button><button data-a="finish" class="pri">✔ Matchni yakunlash</button></div>
      <p class="hint">Bosqich: <b>${esc(cfg.stage)}</b>. Yakunlashda natija saqlanadi va yangi match ochiladi.</p></div>
    <details class="box"><summary>⌨ Klaviatura tugmalari</summary><p class="hint"><b>2 raqam</b> — jamoa (kartadagi son), <b>1 raqam</b> — o'yinchi. Masalan <b>032</b> = 3-jamoa 2-o'yinchi.<br>
      <b>A</b> yoki <b>Enter</b> — hujumchi qilib tanlash · <b>K</b> — kill · <b>N</b> — nok · <b>Backspace</b> — raqamni tozalash · <b>Esc</b> — hujumchini bekor qilish · <b>Ctrl+Z</b> — bekor qilish.<br>
      Misol: <b>011 A 032 K</b> — 1-jamoa 1-o'yinchi 3-jamoa 2-o'yinchini o'ldirdi.</p></details>`;
  }

  /* ---------- TEAMS tab ---------- */
  function teamsHtml() {
    return `${ROLE === 'streamer' ? '' : codesHtml() + formsHtml()}<div class="box"><div class="row"><button class="pri" data-a="addTeam">+ Jamoa qo'shish</button><label class="filebtn">📁 Fayldan kiritish<input type="file" multiple data-c="tfiles" accept=".json,.xlsx,.csv,.tsv,.txt,.zip,image/*"></label><button data-a="demo">Namuna (16 jamoa)</button><span class="hint">Jami: ${cfg.teams.length} jamoa. Fayl: JSON, Excel, CSV yoki ZIP. Logolarni ham birga tanlang: rasm nomi jamoa nomi yoki tegi bilan bir xil bo'lsin.</span></div>
      <details><summary>Ro'yxatdan tez kiritish</summary><p class="hint">Har qatorga: TEG, Jamoa nomi, davlat kodi (uz, tr, id…), o'yinchi1, o'yinchi2, o'yinchi3, o'yinchi4. Bir xil TEG qayta kiritilsa — jamoa yangilanadi (ikki marta qo'shilmaydi). # bilan boshlangan qatorlar o'tkazib yuboriladi. Esport Arena botidagi ro'yxatni shu yerga to'g'ridan-to'g'ri qo'ying.</p>
      <textarea id="bulk" placeholder="NOT, Old Not, uz, MOLODOY, RAMZES, RUZEN, MUZAFCIK"></textarea><button data-a="bulk">Qo'shish</button></details>
      <div class="row" style="margin-top:8px"><button class="pri" data-a="clipTeams">📋 Nusxalangan ro'yxatni kiritish</button><span class="hint">Matn ko'rinishidagi ro'yxatni nusxalab, shu tugma bilan kiriting. Bot bergan JSON fayl uchun: 📁 Fayldan kiritish.</span></div></div>
    <div class="te">${cfg.teams.map(t => `<div class="box"><div class="th">${up(t.logo, 'tlogo', t.id, 'Logo')}
      <input data-t="tag" data-id="${t.id}" value="${esc(U.noTag(t) ? '' : t.tag)}" placeholder="${esc(U.tag(t))}" title="Qisqa nom (teg)" maxlength="6"><input data-t="name" data-id="${t.id}" value="${esc(t.name)}" placeholder="Jamoa nomi">
      <input data-t="flag" data-id="${t.id}" value="${esc(t.flag || '')}" placeholder="uz" maxlength="2" title="Davlat kodi"><button class="dng" data-a="delTeam" data-id="${t.id}">✕</button></div>
      ${t.players.map(p => `<div class="pe">${up(p.photo, 'pphoto', p.id, 'Foto')}<input data-p="name" data-id="${p.id}" value="${esc(p.name)}" placeholder="O'yinchi niki"><button class="dng" data-a="delPl" data-id="${p.id}">✕</button></div>`).join('')}
      <button data-a="addPl" data-id="${t.id}">+ O'yinchi</button></div>`).join('')}</div>`;
  }

  /* ---------- MAP tab ---------- */
  const curMap = () => maps.list.find(m => m.id === ui.mapId) || maps.list.find(m => m.name === live.map) || maps.list[0];
  function mapHtml() {
    const m = curMap();
    const teams = gridTeams().filter(t => t.players.length);
    return `<div class="box"><div class="row">${maps.list.map(x => `<button class="${m && x.id === m.id ? 'on' : ''}" data-a="mapPick" data-id="${x.id}">${esc(x.name)}</button>`).join('')}<button class="pri" data-a="mapAdd">+ Xarita</button></div>
      <div class="row"><button class="${ui.routeMode ? 'on' : ''}" data-a="routeSet">${ui.routeMode === 1 ? '✈ Boshlanish nuqtasini bosing…' : ui.routeMode === 2 ? '✈ Tugash nuqtasini bosing…' : '✈ Samolyot yo\'lini belgilash'}</button>${curMap() && curMap().route ? '<button class="dng" data-a="routeDel">Yo\'lni o\'chirish</button>' : ''}</div><p class="hint">Xarita rasmini yuklang, keyin jamoani tanlab xaritada tushish joyini bosing. Belgini bosish — olib tashlaydi. "Xarita (drop)" sahnasi joriy match xaritasini ko'rsatadi (hozir: <b>${esc(live.map)}</b>).</p></div>` +
      (m ? `<div class="mapw"><div class="box"><div class="row"><label style="flex:1">Nomi (match xaritasi nomi bilan bir xil bo'lsin)<input data-m="name" value="${esc(m.name)}"></label><span style="width:60px">${up('', 'mapimg', m.id, 'Xarita rasmi')}</span><button class="dng" data-a="mapDel">O'chirish</button></div>
        <div class="mapbox ${ui.routeMode ? 'rt' : ''}" id="mapbox">${m.img ? `<img src="${esc(m.img)}" draggable="false">` : '<div class="hint" style="padding:60px 20px;text-align:center">Xarita rasmi yuklanmagan (kvadrat rasm tavsiya etiladi)</div>'}
          ${m.route ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"><line x1="${m.route[0][0] * 100}" y1="${m.route[0][1] * 100}" x2="${m.route[1][0] * 100}" y2="${m.route[1][1] * 100}" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/><circle cx="${m.route[0][0] * 100}" cy="${m.route[0][1] * 100}" r="1.6" fill="#fff"/></svg>` : ''}
          ${teams.filter(t => m.drops[t.id]).map(t => `<button class="pin" data-a="mapUnpin" data-id="${t.id}" style="left:${m.drops[t.id][0] * 100}%;top:${m.drops[t.id][1] * 100}%">${t.logo ? `<img src="${esc(t.logo)}">` : ''}<span>${esc(U.tag(t))}</span></button>`).join('')}</div></div>
        <div class="box"><h3>Jamoalar (${teams.filter(t => m.drops[t.id]).length}/${teams.length} joylashtirilgan)</h3><div class="chips">${teams.map(t => `<button class="${ui.mapTeam === t.id ? 'on' : ''} ${m.drops[t.id] ? 'done' : ''}" data-a="mapArm" data-id="${t.id}">${esc(U.tag(t))}${m.drops[t.id] ? ' ✓' : ''}</button>`).join('')}</div></div></div>` : '');
  }

  /* ---------- RESULTS tab ---------- */
  function tbl(rows, live_) {
    const base = {}; if (live_) U.overall(cfg, SH()).forEach(r => { base[r.t.id] = r.total; });   // overall points before this match
    return `<div class="tw"><table><tr><th>#</th><th class="l">Jamoa</th><th>O'rin</th><th>Ochko</th><th>Kill</th><th>Jami</th>${live_ ? '<th>Umumiy PTS</th>' : ''}</tr>${rows.map((r, i) =>
      `<tr><td>${i + 1}</td><td class="l">${esc(r.t.name || U.tag(r.t))}</td><td>${live_ ? `<input type="number" min="1" data-place="${r.t.id}" value="${r.place || ''}">` : (r.place || '-')}</td><td>${r.pp}</td><td>${r.elims}</td><td><b>${r.total}</b></td>${live_ ? `<td><b>${(base[r.t.id] || 0) + r.total}</b></td>` : ''}</tr>`).join('')}</table></div>`;
  }
  function resultsHtml() {
    const sh = SH(), tot = U.playerTotals(cfg, sh, null), ov = U.overall(cfg, sh), mp = U.matchPoint(cfg, sh);
    const players = Object.keys(ix.p).filter(id => U.inStage(cfg, ix.p[id].t)).map(id => ({ id, e: ix.p[id], s: tot[id] || { k: 0, kn: 0, dmg: 0, surv: 0, n: 0 } })).sort((a, b) => b.s.k - a.s.k || b.s.dmg - a.s.dmg);
    const mark = r => mp.champ === r.t.id ? ' 🏆' : mp.mp[r.t.id] ? ' <span class="mp">MP</span>' : '';
    return `<div class="cols"><div class="box"><h3>Joriy match №${live.matchNo} (o'rinni qo'lda tuzatish mumkin)</h3>${tbl(U.matchRows(cfg, live), true)}</div>
      <div class="box"><h3>Joriy match — o'yinchi damage (ixtiyoriy)</h3><div class="tw"><table><tr><th class="l">O'yinchi</th><th>Kill</th><th>Nok</th><th>Damage</th></tr>
      ${U.teams(cfg).map(t => t.players.map(p => { const s = U.P(live, p.id); return `<tr><td class="l">${esc(U.tag(t))} · ${esc(p.name)}</td><td>${s.k || 0}</td><td>${s.kn || 0}</td><td><input type="number" data-dmg="${p.id}" value="${s.dmg || ''}"></td></tr>`; }).join('')).join('')}</table></div></div></div>
    <div class="cols"><div class="box"><h3>Umumiy reyting — ${esc(cfg.stage)} (${sh.matches.length} match)</h3>
      ${mp.on ? `<p class="hint">Match point: <b>${mp.target}</b> ochko. ${mp.champ ? `🏆 Chempion: <b>${esc((ix.t[mp.champ] || {}).name || '')}</b>` : `Match point'dagi jamoalar: <b>${Object.keys(mp.mp).map(id => esc(U.tag((ix.t[id] || {})))).join(', ') || 'hali yo\'q'}</b>`}</p>` : ''}
      <div class="tw"><table><tr><th>#</th><th class="l">Jamoa</th><th>WWCD</th><th>Ochko</th><th>Kill</th><th>Jami</th></tr>${ov.map((r, i) => `<tr><td>${i + 1}</td><td class="l">${esc(r.t.name || U.tag(r.t))}${mark(r)}</td><td>${r.wwcd}</td><td>${r.pp}</td><td>${r.elims}</td><td><b>${r.total}</b></td></tr>`).join('')}</table></div>
      <div class="row" style="margin-top:10px"><select data-u="pngFmt" title="PNG o'lchami">${Object.entries(PNG_FMT).map(([k, v]) => `<option value="${k}" ${(ui.pngFmt || '') === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><button data-a="csvTeams">CSV: jamoalar</button><button data-a="csvPlayers">CSV: o'yinchilar</button></div>
      <h3 style="margin-top:14px">🖼 Natija rasmlari (PNG)</h3>${pngBtns()}</div>
      <div class="box"><h3>O'yinchilar (yakunlangan matchlar)</h3><div class="tw"><table><tr><th>#</th><th class="l">O'yinchi</th><th>Kill</th><th>Nok</th><th>Damage</th><th>O'rt. yashash</th></tr>
      ${players.slice(0, 30).map((x, i) => `<tr><td>${i + 1}</td><td class="l">${esc(U.tag(x.e.t))} · ${esc(x.e.p.name)}</td><td>${x.s.k}</td><td>${x.s.kn}</td><td>${Math.round(x.s.dmg)}</td><td>${x.s.n ? U.mmss(x.s.surv / x.s.n) : '-'}</td></tr>`).join('')}</table></div></div></div>
    <div class="box"><h3>Yakunlangan matchlar — ${esc(cfg.stage)}</h3>${hist.matches.map(m => (m.sid || 'main') !== cfg.stageId ? '' : `<details class="fm"><summary>Match ${m.no} — ${esc(m.map || '')} <small>· ${m.at ? new Date(m.at).toLocaleTimeString().slice(0, 5) : ''}</small></summary>${tbl(U.matchRows(cfg, m))}<div class="row" style="justify-content:flex-end;margin-top:6px"><button class="dng" data-a="delMatch" data-id="${esc(U.mid(m))}">🗑 Match ${m.no} natijasini o'chirish</button></div></details>`).join('') || '<p class="hint">Hali yo\'q.</p>'}</div>
    ${hist.trash.length ? `<div class="box"><h3>O'chirilgan natijalar <small>(qaytarish mumkin)</small></h3>${hist.trash.map(m => `<div class="row"><span style="flex:1">Match ${m.no} — ${esc(m.map || '')} <small class="hint">· ${esc((cfg.stages.find(x => x.id === (m.sid || 'main')) || {}).name || '?')} · o'chirildi ${m.deletedAt ? new Date(m.deletedAt).toLocaleString().slice(0, 17) : ''}</small></span><button data-a="undelMatch" data-id="${esc(U.mid(m))}">↩ Qaytarish</button></div>`).join('')}</div>` : ''}`;
  }

  /* ---------- STREAMER tab ---------- */
  function strimerHtml() {
    const list = cfg.streamers.map(s => `<div class="skc ${s.id === cfg.streamerId ? 'cur' : ''}">
        <div class="row"><span style="width:64px">${up(s.logo, 'slogo', s.id, 'Asosiy logo')}</span><span style="width:64px">${up(s.logo2, 'slogo2', s.id, 'Ikkinchi logo (ixtiyoriy)')}</span>
          <input data-sk="name" data-id="${s.id}" value="${esc(s.name)}" placeholder="Strimer nomi" style="flex:1"><button class="dng" data-a="skDel" data-id="${s.id}" title="O'chirish">✕</button></div>
        <div class="row">${s.id === cfg.streamerId ? '<b class="hint" style="margin:0;color:var(--ok)">✔ Hozir shu strimer ulangan</b>' : `<button data-a="skUse" data-id="${s.id}">Shuni faol qilish</button>`}</div></div>`).join('');
    return `<div class="cols"><div class="box"><h3>Strimerlar</h3>
        <p class="hint">Har bir strimerga nom va logo (1–2 ta) qo'ying. Kill qilganda overlay'da shu logolar bilan banner chiqadi. Ekran ulanganda faqat <b>faol</b> strimer hisoblanadi.</p>
        ${list || '<p class="hint">Hali strimer yo\'q.</p>'}
        <button class="pri" data-a="skAdd">+ Strimer qo'shish</button>
        <h3 style="margin-top:14px">Mustaqil strimer paneli</h3>
        <p class="hint">Turnirga aloqasi yo'q strimerlar uchun alohida sahifa: o'z kompyuteri yoki telefonidan, hisobsiz, o'z OBS'iga overlay chiqaradi.</p>
        <div class="row"><input readonly onclick="this.select()" style="flex:1" value="${esc(location.href.replace(/admin\.html.*$/, '') + 'strimer.html')}"><button data-a="copy" data-v="${esc(location.href.replace(/admin\.html.*$/, '') + 'strimer.html')}">📋</button></div></div>
      <div>${typeof Streamer !== 'undefined' ? Streamer.html() + Streamer.mini() : ''}</div></div>`;
  }

  /* ---------- SETTINGS tab ---------- */

  /* ---------- EFIR tab: order of the broadcast, commentators, split-screen, rotation, info cards ---------- */
  const OBS_WIN = [['Highlights', 'x 300, y 110, 1440×810'], ['Sharhlovchi 1', 'x 110, y 215, 830×467'], ['Sharhlovchi 2', 'x 980, y 215, 830×467'], ['Uchish yo\'li (samolyot ko\'rinishi)', 'x 60, y 300, 700×394'], ['Split chap', 'x 50, y 250, 900×506'], ['Split o\'ng', 'x 970, y 250, 900×506'], ['Sanoq + video (yon panel)', 'x 900, y 250, 940×529']];
  function efirHtml() {
    const st = cfg.flow, used = new Set(st);
    const all = Object.keys(U.FLOW_LABELS).concat(cfg.cards.map(c => 'card:' + c.id));
    const free = all.filter(id => !used.has(id) || id === 'finish' && false);
    const players = gridTeams().map(t => `<optgroup label="${esc(U.tag(t))}">${t.players.map(p => `<option value="${p.id}">${esc(U.tag(t))} · ${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
    const sp = (k) => `<select data-sp="${k}"><option value="">— tanlang —</option>${players.replace(new RegExp(`value="${(cfg.sp || {})[k] || '^$'}"`), m => m + ' selected')}</select>`;
    return `<div class="cols"><div class="box"><h3>🎬 Efir tartibi</h3>
      <p class="hint">Jonli bo'limdagi <b>▶ DAVOM ETISH</b> (yoki Space) shu tartibda sahnalarni almashtiradi. Ro'yxat tugagach boshiga qaytadi — keyingi match.</p>
      <div class="fsteps edit">${st.map((id, i) => `<div><span>${i + 1}. ${esc(id === 'finish' ? U.FLOW_LABELS.finish : (U.flowLabel(cfg, id) || id + ' (karta o\'chirilgan)'))}</span><button data-a="flowMove" data-i="${i}" data-v="-1" ${i ? '' : 'disabled'}>↑</button><button data-a="flowMove" data-i="${i}" data-v="1" ${i < st.length - 1 ? '' : 'disabled'}>↓</button><button class="dng" data-a="flowDel" data-i="${i}">✕</button></div>`).join('')}</div>
      <div class="row"><select data-u="flowAdd" style="flex:1"><option value="">+ Sahna qo'shish…</option>${free.map(id => `<option value="${esc(id)}" ${ui.flowAdd === id ? 'selected' : ''}>${esc(U.flowLabel(cfg, id) || id)}</option>`).join('')}</select><button class="pri" data-a="flowAdd">Qo'shish</button><button data-a="flowReset">Standartga</button></div>
      <p class="hint">Standart: Uchish yo'li → O'yin → Chempion → Highlights → Matchni yakunlash → MVP → Match reytingi → Umumiy reyting → Map Rotation → Sharhlovchilar. "Avto" yoqilsa chempion, MVP, reytinglar va rotation o'zi sahifa almashtiradi (admin sahifasi ochiq turishi kerak).</p></div>
      <div class="box"><h3>🎙 Sharhlovchilar</h3>
        ${cfg.casters.map((c, i) => `<div class="row"><input data-cs="${i}:name" placeholder="${i + 1}-sharhlovchi ismi" value="${esc(c.name)}"><input data-cs="${i}:sub" placeholder="Pastki yozuv" value="${esc(c.sub)}"></div>`).join('')}
        <h3 style="margin-top:12px">↔ Split-screen (ikki o'yinchi)</h3>
        <div class="row">${sp('a')}${sp('b')}</div>
        <h3 style="margin-top:12px">🗺 Map Rotation</h3>
        <label>Keyingi matchlar xaritasi (vergul bilan, 1-matchdan boshlab)<input data-g="rot" placeholder="ERANGEL, ERANGEL, MIRAMAR, ERANGEL" value="${esc(cfg.rot || '')}"></label>
        <p class="hint">Yozilmagan matchlar joriy xarita bilan ko'rinadi. Xarita rasmlari <b>Xarita</b> bo'limida.</p>
        <h3 style="margin-top:12px">🐧 Mascot (stiker)</h3>
        <div class="row"><span style="width:84px">${up(cfg.mascot, 'mascot', '', 'Mascot rasmi (shaffof PNG)')}</span>${cfg.mascot ? '<button class="dng" data-a="delMascot">O\'chirish</button>' : ''}<span class="hint" style="margin:0;flex:1">Shaffof PNG yuklang: sahnalar ochilganda ekran pastidan yurib o'tadi (reyting sahnalarida chiqmaydi).</span></div>
        <div class="row" style="margin-top:8px"><label><span><input type="checkbox" data-g="twoCol" ${cfg.layout.twoCol ? 'checked' : ''}> Match va umumiy reyting 2 ustunda (rasmiy efir kabi, 8 tadan)</span></label></div>
        <h3 style="margin-top:12px">OBS'da oynalar joyi (1920×1080)</h3>
        <p class="hint">Highlights / kameralar / o'yin OBS'da overlay <b>ostiga</b> shu o'lchamda qo'yiladi — ramka o'rtasi shaffof:</p>
        <div class="obswin">${OBS_WIN.map(w => `<div><b>${w[0]}</b><span>${w[1]}</span></div>`).join('')}</div></div></div>
      
      <div class="box"><h3>🧾 Info kartalar (Prize Pool, Challenge Rewards…)</h3>
        <p class="hint">Har bir qatorni <b>Nomi | Qiymati</b> ko'rinishida yozing. Kartalar efir tartibiga qo'shiladi.</p>
        ${cfg.cards.map(c => `<div class="crdedit"><div class="row"><input data-cd="${c.id}:h1" placeholder="Sarlavha (PRIZE POOL)" value="${esc(c.h1)}"><input data-cd="${c.id}:h2" placeholder="Kichik sarlavha" value="${esc(c.h2)}"><input data-cd="${c.id}:big" placeholder="Katta son (4000$)" value="${esc(c.big)}" style="max-width:150px"><button class="dng" data-a="cardDel" data-id="${c.id}">🗑</button></div>
          <textarea rows="5" data-cd="${c.id}:rows" placeholder="1-o'rin | 1600$&#10;2-o'rin | 1000$">${esc(c.rows)}</textarea></div>`).join('')}
        <div class="row"><button class="pri" data-a="cardAdd" data-k="prize">+ Prize Pool namunasi</button><button data-a="cardAdd" data-k="rewards">+ Challenge Rewards namunasi</button><button data-a="cardAdd" data-k="blank">+ Bo'sh karta</button></div></div>`;
  }

  function settingsHtml() {
    const base = location.href.replace(/admin\.html.*$/, ''), rq = Store.room !== 'main' ? '?room=' + encodeURIComponent(Store.room) : '';
    const url = `${base}overlay.html${rq}`, pub = `${base}table.html${rq}`;
    return `${themeHtml()}<div class="cols"><div class="box"><h3>Brend</h3>
      <div class="row"><span style="width:64px">${up(cfg.logo, 'logo', '', 'Turnir logosi')}</span><div style="flex:1"><label>Turnir nomi<input data-g="title" value="${esc(cfg.title)}"></label></div></div>
      <div class="row">
        <label>O'z fon rasmingiz (ixtiyoriy, 1920×1080)<span class="row" style="margin:0"><span style="width:96px">${up(cfg.bg, 'bg', '', 'Fon rasmi')}</span>${cfg.bg ? '<button class="dng" data-a="delBg">O\'chirish</button>' : ''}</span></label></div>
      <h3 style="margin-top:12px">Logo va nom sahnalarda</h3>
      <div class="row"><label style="flex:1">Joylashuvi<select data-g="bpos">${[['tr', 'O\'ng yuqori burchak'], ['tl', 'Chap yuqori burchak'], ['top', 'Tepada markazda (sarlavha ustida)'], ['bottom', 'Pastda, homiylar qatorida'], ['none', 'Ko\'rsatilmasin']].map(o => `<option value="${o[0]}" ${cfg.brand.pos === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
        <label>O'lchami<select data-g="bsize">${[['s', 'Kichik'], ['m', 'O\'rta'], ['l', 'Katta']].map(o => `<option value="${o[0]}" ${cfg.brand.size === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label></div>
      <div class="row"><label><span><input type="checkbox" data-g="bname" ${cfg.brand.name ? 'checked' : ''}> Logo yonida turnir nomini ham yozish</span></label></div>
      <h3 style="margin-top:12px">Standart personajlar</h3>
      <p class="hint">Rasmi yuklanmagan o'yinchilar o'rnida chiqadi: jamoadagi 1-o'yinchiga 1-personaj, 2-o'yinchiga 2-personaj va h.k. Foni shaffof PNG yuklang (beldan yuqori, tik kadr).</p>
      <div class="chars">${U.DEF_CHARS.map((d, i) => `<div class="chr"><span class="up" title="${i + 1}-personajni almashtirish"><img src="${esc(cfg.chars[i] || d)}"><input type="file" accept="image/*" data-c="char" data-id="${i}"></span><b>${i + 1}</b>${cfg.chars[i] ? `<button class="dng" data-a="charReset" data-id="${i}" title="Asl personajga qaytarish">↺</button>` : ''}</div>`).join('')}</div>
      <h3 style="margin-top:12px">MVP kartasi va arxiv</h3>
      <div class="row"><label><span><input type="checkbox" data-g="mvpCard" ${cfg.auto.mvpCard ? 'checked' : ''}> Match saqlanganda MVP kartasi efirda o'zi chiqsin (12 soniya)</span></label></div>
      <div class="row"><label><span><input type="checkbox" data-g="archive" ${cfg.archive ? 'checked' : ''}> Bu turnir ochiq arxivda ko'rinsin</span></label></div>
      <p class="hint"><a href="archive.html" target="_blank">📚 Turnirlar arxivi</a></p>
      <h3 style="margin-top:12px">Homiylar</h3>
      <div class="spn">${cfg.sponsors.map((s, i) => `<span class="up"><img src="${esc(s)}"><button class="dng" data-a="delSp" data-id="${i}" style="position:absolute;right:2px;top:2px;padding:0 6px">✕</button></span>`).join('')}${up('', 'sponsor', '', 'Homiy logosi')}</div></div>
    <div class="box"><h3>Bosqichlar (kun / guruh / final)</h3><p class="hint">Har bir bosqichning o'z matchlari va o'z jadvali bor. Joriy bosqich ekranda ko'rsatiladi.</p>
      ${cfg.stages.map(s => `<div class="stg ${s.id === cfg.stageId ? 'cur' : ''}"><div class="row"><input data-sn="${s.id}" value="${esc(s.name)}"><button class="${s.id === cfg.stageId ? 'on' : ''}" data-a="stageUse" data-id="${s.id}">${s.id === cfg.stageId ? '● Joriy' : 'Tanlash'}</button>${cfg.stages.length > 1 ? `<button class="dng" data-a="stageDel" data-id="${s.id}">✕</button>` : ''}</div>
        <details><summary>Jamoalar: ${s.teams ? s.teams.filter(id => ix.t[id]).length + ' ta tanlangan' : 'hammasi'} · ${hist.matches.filter(m => (m.sid || 'main') === s.id).length} match</summary>
        <div class="chips">${cfg.teams.map(t => `<label class="ck"><input type="checkbox" data-st="${t.id}" data-id="${s.id}" ${!s.teams || s.teams.includes(t.id) ? 'checked' : ''}> ${esc(t.name || U.tag(t))}</label>`).join('')}</div>
        <button data-a="stageAll" data-id="${s.id}">Hammasini belgilash</button></details></div>`).join('')}
      <button class="pri" data-a="stageAdd">+ Bosqich qo'shish</button></div></div>
    <div class="cols"><div class="box"><h3>Ochkolar</h3><label>O'rin ochkolari (1-o'rindan boshlab, vergul bilan)<input data-g="place" value="${cfg.points.place.join(', ')}"></label>
      <label style="margin-top:6px">Har bir kill uchun<input type="number" data-g="kill" value="${cfg.points.kill}"></label>
      <h3 style="margin-top:12px">Match point qoidasi</h3>
      <div class="row"><label><span><input type="checkbox" data-g="mpOn" ${cfg.matchPoint.on ? 'checked' : ''}> Yoqish</span></label><label>Kerakli ochko<input type="number" data-g="mpTarget" value="${cfg.matchPoint.target}" style="width:90px"></label></div>
      <p class="hint">Yoqilsa: shu ochkoga yetgan jamoa "match point"da bo'ladi va keyingi WWCD'ni olsa — chempion. Jadvalda belgilanadi.</p></div>
    <div class="box"><h3>Avtomatik bannerlar</h3>
      <div class="row"><label><span><input type="checkbox" data-g="teamElim" ${cfg.auto.teamElim ? 'checked' : ''}> Jamoa yopilganda "ELIMINATED"</span></label></div>
      <div class="row"><label><span><input type="checkbox" data-g="stealer" ${cfg.auto.stealer ? 'checked' : ''}> Boshqa jamoa nokini o'ldirsa "ELIM STEALER"</span></label></div>
      <div class="row"><label><span><input type="checkbox" data-g="firstBlood" ${cfg.auto.firstBlood ? 'checked' : ''}> Birinchi kill "FIRST BLOOD"</span></label></div>
      <div class="row"><label>Rampage (o'yinchi killi, 0 = o'chiq)<input type="number" data-g="rampage" value="${cfg.auto.rampage}"></label><label>Domination (jamoa killi)<input type="number" data-g="domination" value="${cfg.auto.domination}"></label><label>Zona banneri (sek)<input type="number" data-g="zoneShowAt" value="${cfg.zoneShowAt}"></label></div></div></div>
    <div class="cols"><div class="box"><h3>OBS ga ulash</h3><p>OBS → Sources → <b>Browser</b> → URL: <code>${esc(url)}</code> · Width <b>1920</b>, Height <b>1080</b>.</p>
      <p class="hint">OBS sahnasi (Settings → Video → Base Canvas) ham <b>1920×1080</b> bo'lsin. Boshqa o'lcham bo'lsa, overlay manbasini sichqonchada o'ng tugma → <b>Transform → Fit to screen</b> qiling. Manba 16:9 bo'lmasa, overlay markazga moslashadi.</p>
      <h3 style="margin-top:12px">Reyting joylashuvi</h3>
      <div class="row"><span>Yuqoridan</span><input type="range" min="100" max="520" step="10" data-g="rankTop" value="${cfg.layout.rankTop}" style="flex:1"><b class="rkv" style="width:56px;text-align:right">${cfg.layout.rankTop} px</b></div>
      <p class="hint">O'yinning o'z minixaritasi ostiga tushishi uchun kattaroq qiling (standart 270). Ko'p jamoa bo'lsa, qatorlar o'zi ixchamlashadi.</p>
      <div class="row"><button data-a="copy" data-v="${esc(url)}">URL nusxalash</button><a href="${esc(url)}${rq ? '&' : '?'}preview" target="_blank"><button>Ko'rib chiqish (fon bilan)</button></a></div>
      <p class="hint">Ovoz effektlari uchun OBS'da manba sozlamasida <b>"Control audio via OBS"</b> ni belgilang. Rejim: <b>${Store.mode === 'supabase' ? 'Internet (Supabase)' : 'Lokal — faqat shu brauzerda'}</b> · Xona: <b>${esc(Store.room)}</b></p></div>
    <div class="box"><h3>Tomoshabinlar uchun jonli jadval</h3><p>Havola: <code>${esc(pub)}</code></p>
      <div class="row"><button data-a="copy" data-v="${esc(pub)}">Havolani nusxalash</button><a href="${esc(pub)}" target="_blank"><button>Ochish</button></a></div>
      <p class="hint">Telefonda ochiladi: umumiy reyting, jonli match va natijalar. Har 10 soniyada o'zi yangilanadi.</p></div></div>
    <div class="cols"><div class="box"><h3>📱 Telefon / planshetdan kill kiritish</h3><p>Havola: <code>${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'm=1')}</code></p>
      <div class="row"><button data-a="copy" data-v="${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'm=1')}">Havolani nusxalash</button></div>
      <h3 style="margin-top:12px">🎮 Telefon pulti (sahna, banner, musiqa)</h3><p>Havola: <code>${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'p=1')}</code></p>
      <div class="row"><button class="pri" data-a="copy" data-v="${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'p=1')}">Havolani nusxalash</button></div>
      <p class="hint">Telefonda oching (admin hisobi bilan kiriladi). Sahnalar, bannerlar, musiqa va kamerani katta tugmalar bilan boshqaradi.</p>
      <h3 style="margin-top:12px">🎛 Operator havolasi (yordamchi admin)</h3><p>Havola: <code>${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'op=1')}</code></p>
      <div class="row"><button data-a="copy" data-v="${esc(base + 'admin.html?' + (rq ? rq.slice(1) + '&' : '') + 'op=1')}">Havolani nusxalash</button></div>
      <p class="hint">Faqat "Jonli" va "Efir" bo'limlari ochiladi — jamoalar, sozlamalar va natijalarga tegib bo'lmaydi. Bu qulaylik uchun (xavfsizlik emas): yordamchi baribir admin hisobi bilan kirishi kerak.</p>
      <p class="hint">Faqat kill / nok / turg'izish uchun katta tugmali sahifa. Ikkinchi admin telefondan shu havola bilan kirib kill yozadi, siz kompyuterda banner va sahnalarni boshqarasiz. Oddiy havola avvalgidek to'liq panelni ochadi.</p></div></div>
    <div class="cols">${Store.mode === 'supabase' ? `<div class="box"><h3>Turnir jamoasi (admin va strimerlar)</h3><p class="hint"><b>Admin</b> — butun panelni boshqaradi. <b>Strimer</b> — turnirni sharhlab, YouTube / Twitch / TikTok'da strim qiladi. Kirganda OBS havolasi va pult (sahnalar, bannerlar, musiqa) ochiladi — pultni siz bilan birga boshqaradi. Killlarni admin yozadi. Login va parol bering — u shu bilan admin sahifasidan kiradi.${ME && ME.owner ? '' : ' Adminni faqat turnir egasi qo\'shadi, strimerni siz ham qo\'sha olasiz.'}</p>
      ${ui.admins === null ? '<p class="hint">Yuklanmoqda…</p>' : membersHtml(Store.room, ui.admins)}</div>` : ''}
    <div class="box"><h3>Zaxira nusxa</h3>${cloudHtml()}
      <h3 style="margin-top:12px">Fayl</h3><p class="hint">Barcha jamoalar, rasmlar, xaritalar va natijalar bitta faylda. Turnirdan oldin va keyin saqlab qo'ying.</p>
      <div class="row"><button class="pri" data-a="backup">⬇ Zaxira faylini yuklab olish</button><label class="filebtn">⬆ Fayldan tiklash<input type="file" accept=".json,application/json" data-c="restore"></label></div>
      <h3 style="margin-top:12px">Avto-zaxira (har daqiqada, oxirgi 10 ta)</h3>
      ${snapList().length ? snapList().map((x, i) => `<div class="row"><span style="flex:1">${new Date(x.at).toLocaleTimeString()} · ${x.n} match · match №${(x.live && x.live.matchNo) || '?'}</span><button data-a="snapRestore" data-i="${i}">↩ Tiklash</button></div>`).join('') : '<p class="hint">Hali nusxa yo\'q — birinchi o\'zgarishdan keyin paydo bo\'ladi.</p>'}
      <p class="hint">Brauzer yopilsa yoki internet uzilsa, shu yerdan oxirgi holatga qaytasiz. Faqat shu kompyuterda saqlanadi.</p>
      <h3 style="margin-top:12px">Xavfli zona</h3><div class="row"><button class="dng" data-a="resetMatch">Joriy matchni tozalash</button><button class="dng" data-a="resetHist">Shu bosqich natijalarini o'chirish</button>${Store.mode === 'supabase' ? '<button data-a="logout">Chiqish</button>' : ''}</div></div></div>`;
  }

  /* collapsible boxes: click a heading to fold it; the choice is remembered per browser */
  const FOLD_DEF = /kamera|strimer|obs ga|tomoshabin|telefon|avtomatik|standart personaj|homiylar/i;
  let foldSt = {}; try { foldSt = JSON.parse(localStorage.getItem('pgo:pref:fold') || '{}'); } catch (e) { /* private mode */ }
  function foldApply(root) {
    if (!root) return;
    root.querySelectorAll('.box').forEach(b => {
      const h = b.querySelector(':scope > h3'); if (!h || b.classList.contains('flow')) return;
      const k = h.textContent.trim().toLowerCase().slice(0, 40);
      b.classList.add('fold'); b.classList.toggle('shut', k in foldSt ? !!foldSt[k] : FOLD_DEF.test(k));
    });
  }
  document.addEventListener('click', e => {
    const h = e.target.closest && e.target.closest('.box.fold > h3'); if (!h || e.target.closest('button,input,select,a,label')) return;
    const b = h.parentElement, k = h.textContent.trim().toLowerCase().slice(0, 40);
    b.classList.toggle('shut'); foldSt[k] = b.classList.contains('shut');
    try { localStorage.setItem('pgo:pref:fold', JSON.stringify(foldSt)); } catch (e2) { /* private mode */ }
  });
  let sideT = 0;
  function renderSide() {
    const a = document.activeElement;
    if (a && a.closest && a.closest('#side') && /INPUT|SELECT/.test(a.tagName)) return;   // don't wipe a field being typed in
    const open = $('#side details') && $('#side details').open;
    $('#side').innerHTML = sideHtml(); if (open) $('#side details').open = true; foldApply($('#side'));
  }
  let ready = false;                                 // nothing is drawn before the tournament's data has really been read
  /* ---------- viewer poll ---------- */
  const voteUrl = () => location.href.replace(/admin\.html.*$/, '') + 'vote.html?room=' + encodeURIComponent(Store.room);
  function pollHtml() {
    const p = live.show.poll;
    return `<div class="box poll"><h3>🗳 Tomoshabinlar ovozi ${p ? (p.open ? '<small>ochiq</small>' : '<small>yopildi</small>') : ''}</h3>
      <div class="g2"><button class="pri" data-a="pollNew">${p ? 'Yangi so\'rov' : 'Boshlash'}</button><button data-a="pollOpen" ${p ? '' : 'disabled'}>${p && !p.open ? 'Qayta ochish' : 'Ovozni yopish'}</button>
      <button class="${p && p.show ? 'on' : ''}" data-a="pollShow" ${p ? '' : 'disabled'}>${p && p.show ? 'Efirda: YOQIQ' : 'Efirda ko\'rsatish'}</button><button class="${p && p.show && p.all ? 'on' : ''}" data-a="pollAll" ${p ? '' : 'disabled'}>${p && p.show && p.all ? 'Hamma jamoa: YOQIQ' : 'Hamma jamoa'}</button><button data-a="pollLink">🔗 Havolani nusxalash</button></div></div>`;
  }
  /* everything that was added lately, in one place (the "Yangi" tab and the same button on the phone) */
  /* ---------- "ready to go live?": everything worth checking before a stream, with the place to fix it ---------- */
  const badName = p => { const n = String(p.name || '').trim(); return !n || /^(t\d+_)?p(layer)?[ _]?\d*$/i.test(n); };
  function readyList() {
    const ts = U.teams(cfg), n = ts.length, noLogo = ts.filter(t => !t.logo).length, pl = ts.flatMap(t => t.players), nn = pl.filter(badName).length, noName = ts.filter(t => !String(t.name || '').trim()).length;
    const run = live.startedAt ? Math.floor((Date.now() - live.startedAt) / 6e4) : 0, map = String(live.map || '').toUpperCase(), next = U.nextGames(cfg)[0];
    const on = (ui.obs || {}).overlay || 0;
    // [state: ok | bad | opt, text, tab to open, button]
    return [
      [on ? 'ok' : 'bad', on ? 'OBS ulangan' : 'OBS ulanmagan. OBS\'da overlay havolasini oching'],
      [cfg.logo && cfg.title && cfg.title !== 'MY TOURNAMENT' ? 'ok' : 'bad', cfg.logo ? cfg.title === 'MY TOURNAMENT' || !cfg.title ? 'Turnir nomi yozilmagan' : 'Turnir nomi va logosi bor' : 'Turnir logosi yuklanmagan', 'settings'],
      [n >= 2 && !noName ? 'ok' : 'bad', n < 2 ? 'Jamoalar kiritilmagan' : noName ? noName + ' ta jamoaning nomi yo\'q' : n + ' ta jamoa kiritilgan', 'teams'],
      [nn ? 'bad' : 'ok', nn ? `${nn} ta o'yinchining haqiqiy ismi yozilmagan (P1, Player 2…)` : 'Hamma o\'yinchining ismi bor', 'teams'],
      [run > 60 ? 'bad' : 'ok', run > 60 ? `Match ${live.matchNo} ${run} daqiqadan beri ochiq. Tugagan bo'lsa, yakunlang` : live.startedAt ? `Match ${live.matchNo} ketyapti` : `Match ${live.matchNo} boshlashga tayyor`, 'live'],
      [noLogo ? 'opt' : 'ok', noLogo ? `${noLogo} ta jamoaning logosi yo'q (o'rniga qisqa nomi chiqadi)` : 'Hamma jamoaning logosi bor', 'teams'],
      [maps.list.some(m => m.name === map && m.img) ? 'ok' : 'opt', maps.list.some(m => m.name === map && m.img) ? map + ' xaritasining rasmi bor' : map + ' xaritasining rasmi yuklanmagan', 'map'],
      [cfg.sponsors.length ? 'ok' : 'opt', cfg.sponsors.length ? cfg.sponsors.length + ' ta homiy logosi bor' : 'Homiy logosi yo\'q', 'settings'],
      [next ? 'ok' : 'opt', next ? `Keyingi o'yin: ${U.day(next.at)} ${U.hm(next.at)}` : 'O\'yinlar jadvali kiritilmagan', 'new']
    ];
  }
  function readyHtml() {
    const L = readyList(), bad = L.filter(x => x[0] === 'bad').length, ok = L.filter(x => x[0] === 'ok').length, I = { ok: '✅', bad: '❌', opt: '➖' };
    const row = x => `<li class="${x[0]}"><i>${I[x[0]]}</i><span>${esc(x[1])}</span>${x[0] !== 'ok' && x[2] && x[2] !== tab && !PULT ? `<button data-a="tab" data-v="${x[2]}">Ochish</button>` : ''}</li>`;
    return `<div class="box rdy ${bad ? '' : 'all'}"><h3>🚦 Efirga tayyormi? <small>${ok}/${L.length}</small></h3><div class="rbar"><i style="width:${Math.round(ok / L.length * 100)}%"></i></div>
      <p class="hint">${bad ? `<b>${bad} ta narsani</b> to'g'rilash kerak. ➖ belgisi: shart emas, lekin bo'lsa yaxshi.` : '<b>Hammasi tayyor, efirni boshlasangiz bo\'ladi!</b>'}</p>
      <ul>${L.filter(x => x[0] === 'bad').concat(L.filter(x => x[0] === 'opt'), L.filter(x => x[0] === 'ok')).map(row).join('')}</ul></div>`;
  }
  /* ---------- planned games: shown on the public page and in the "Tez orada" / "Tanaffus" scenes ---------- */
  const dtVal = at => { const d = new Date(at); return new Date(at - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
  function schedHtml() {
    const now = Date.now();
    return `<div class="box sched"><h3>🗓 O'yinlar jadvali</h3><p class="hint">Jadval sahifasida hamda "Tez orada" va "Tanaffus" sahnalarida chiqadi.</p>
      <datalist id="mapnames">${['ERANGEL', 'MIRAMAR', 'SANHOK', 'VIKENDI', 'LIVIK', 'RONDO', 'NUSA', 'KARAKIN'].map(m => `<option value="${m}">`).join('')}</datalist>
      ${cfg.sched.map(g => `<div class="sg ${g.at < now - 40 * 6e4 ? 'old' : ''}"><input type="datetime-local" data-sd="at" data-id="${g.id}" value="${dtVal(g.at)}"><button class="dng" data-a="sdDel" data-id="${g.id}" title="O'chirish">✕</button>
        <input data-sd="name" data-id="${g.id}" value="${esc(g.name)}" placeholder="Nomi: Match 1" maxlength="40"><input data-sd="map" data-id="${g.id}" value="${esc(g.map)}" list="mapnames" placeholder="Xarita" maxlength="20"></div>`).join('')}
      <button class="pri" data-a="sdAdd">+ O'yin qo'shish</button></div>`;
  }
  function newHtml() {
    const rq = location.search ? '?room=' + encodeURIComponent(Store.room) : '', on = live.show.scene === 'sponsors';
    const box = (title, text, body) => `<div class="box"><h3>${title}</h3><p class="hint">${text}</p>${body}</div>`;
    const check = (g, v, label) => `<div class="row"><label><span><input type="checkbox" data-g="${g}" ${v ? 'checked' : ''}> ${label}</span></label></div>`;
    const link = (href, label) => `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
    const has = SH().matches.length;
    return `<div class="news">
      ${readyHtml()}
      ${pilotHtml()}
      ${predHtml()}
      ${themeHtml()}
      ${box('🏁 Turnir yakuni', has ? 'TOP-3 jamoa, turnir MVP va sovrinlar bitta sahnada. Sovrinlar Prize Pool kartasidan olinadi.' : 'Birinchi match yakunlangandan keyin chiqadi.', `<button class="${live.show.scene === 'finale' ? 'on' : 'pri'}" data-a="scene" data-v="${live.show.scene === 'finale' ? '' : 'finale'}" ${has ? '' : 'disabled'}>${live.show.scene === 'finale' ? 'Ekrandan yopish' : 'Efirga chiqarish'}</button>`)}
      ${schedHtml()}
      ${pollHtml()}
      ${box('📱 Story rasmi', has ? 'Instagram va Telegram story uchun vertikal rasm.' : 'Birinchi match yakunlangandan keyin chiqadi.', `<div class="g2"><button class="pri" data-a="story" data-v="overall" ${has ? '' : 'disabled'}>🏆 Umumiy reyting</button><button class="pri" data-a="story" data-v="frag" ${has ? '' : 'disabled'}>🎯 Top fraggers</button></div>`)}
      ${box('🤝 Homiylar ekrani', cfg.sponsors.length ? 'Barcha homiy logolarini efirga chiqaradi.' : "Avval Sozlamalar bo'limida homiy logosini yuklang.", `<button class="${on ? 'on' : 'pri'}" data-a="scene" data-v="${on ? '' : 'sponsors'}" ${cfg.sponsors.length || on ? '' : 'disabled'}>${on ? 'Ekrandan yopish' : "Efirga chiqarish"}</button>`)}
      ${box('⭐ MVP kartasi', 'Match yakunlanganda eng yaxshi o\'yinchi efirga chiqadi.', check('mvpCard', cfg.auto.mvpCard, "O'zi chiqsin"))}
      ${box('🥇 Rekord bannerlari', '"Turnir rekordi: 12 kill" va "Ketma-ket 2-g\'alaba" o\'zi chiqadi.', check('records', cfg.auto.records, "O'zi chiqsin"))}
      ${box('👥 Jamoa va o\'yinchi sahifalari', 'Jadvalda jamoa yoki o\'yinchi nomini bosing.', link('table.html' + rq, 'Jadvalni ochish'))}
      ${box('🗂 Turnirlar arxivi', 'Chempionlar va rekordlar sahifasi.', check('archive', cfg.archive, "Bu turnir arxivda ko'rinsin") + link('archive.html' + rq, 'Arxivni ochish'))}
    </div>`;
  }
  function render() {
    if (!ready) return;
    if (PULT) { $('#main').innerHTML = pultHtml(); syncPrev(); return; }
    document.querySelectorAll('#tabs button').forEach(b => {
      b.classList.toggle('on', b.dataset.v === tab);
      if (OP) b.hidden = !/^(live|efir)$/.test(b.dataset.v);
      else if (b.classList.contains('x')) b.hidden = !(ui.more || b.dataset.v === tab);
    });
    if ($('#more')) $('#more').textContent = ui.more ? 'Yana ▴' : 'Yana ▾';
    if (OP && !/^(live|efir)$/.test(tab)) tab = 'live';
    $('#undo').disabled = !undo.length;
    const m = $('#main');
    if (tab === 'live') {
      if (!$('#grid')) m.innerHTML = MOB
        ? `<div class="live"><div><div id="bar"><div id="atk"></div><div id="rec"></div><input id="filter" placeholder="Qidirish: jamoa yoki o'yinchi…" value="${esc(filter)}"></div><div id="grid"></div><div class="box"><h3>Oxirgi harakatlar <small>(bosib tuzating)</small></h3><div class="log" id="mlog"></div></div><p class="hint" style="text-align:center"><a href="${esc(location.pathname + '?' + (() => { const q = new URLSearchParams(location.search); q.set('m', '0'); return q; })())}">💻 To'liq panelni ochish</a></p></div></div>`
        : `<div class="live"><div><div id="bar"><div id="atk"></div><input id="filter" placeholder="Qidirish: jamoa yoki o'yinchi…" value="${esc(filter)}"></div><div id="rec"></div><div id="grid"></div></div><aside id="side"></aside></div>`;
      $('#grid').innerHTML = gridHtml();
      $('#atk').innerHTML = atkHtml(); $('#atk').classList.toggle('has', !!(sel && ix.p[sel]));
      $('#rec').innerHTML = recHtml();
      if (MOB) { const a = document.activeElement; if (!(a && a.closest && a.closest('#mlog'))) $('#mlog').innerHTML = logHtml(); return; }
      // focus is "nowhere" while it moves from one field to another (the old one's change event): wait until it has landed
      const a = document.activeElement;
      if (!a || a === document.body) { clearTimeout(sideT); sideT = setTimeout(() => tab === 'live' && $('#side') && renderSide(), 0); }
      else renderSide();
    } else {
      const y = scrollY, a = document.activeElement;
      if (a && /INPUT|TEXTAREA/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'file' && m.contains(a)) return;   // don't wipe a field being typed in
      const opened = [...m.querySelectorAll('details')].map(d => d.open);
      m.innerHTML = tab === 'new' ? newHtml() : tab === 'teams' ? teamsHtml() : tab === 'map' ? mapHtml() : tab === 'strimer' ? strimerHtml() : tab === 'efir' ? efirHtml() : tab === 'results' ? resultsHtml() : settingsHtml();
      m.querySelectorAll('details').forEach((d, i) => { if (opened[i]) d.open = true; });
      if (tab === 'settings') foldApply(m);
      scrollTo(0, y);
    }
  }

  /* ---------- match end, exports, backup ---------- */
  async function finish(how) {
    if (!U.liveRanking(cfg, live).length) return false;
    if (how !== 'pilot' && !confirm(`Match ${live.matchNo} yakunlansinmi? Natija saqlanadi va yangi match ochiladi.`)) return false;
    await pumpDone;                                              // everything typed so far is saved first
    const fresh = await Store.loadStrict('live');               // another admin may have finished / changed it meanwhile
    if (fresh.ok && fresh.data && (fresh.data._s || 0) > (server._s || 0) && !pumping) { server = U.normLive(fresh.data); live = U.normLive(U.clone(server)); render(); }
    const rows = U.liveRanking(cfg, live), dur = elapsed(), timed = !!live.startedAt;
    // teams still without a placement get the best free places, by players alive then elims
    const used = new Set(rows.map(r => r.place).filter(Boolean));
    let next = 1;
    rows.filter(r => !r.place).sort((a, b) => b.alive - a.alive || b.elims - a.elims).forEach(r => {
      while (used.has(next)) next++;
      r.place = next; used.add(next);
    });
    const rec = { id: U.uid(), no: live.matchNo, map: live.map, sid: cfg.stageId, at: Date.now(), teams: {}, players: {} };
    rows.forEach(r => {
      rec.teams[r.t.id] = { place: r.place, elims: r.elims };
      r.pl.forEach(p => { rec.players[p.id] = { k: p.k || 0, kn: p.kn || 0, dmg: +p.dmg || 0, surv: !timed ? null : p.st === 'd' ? (p.dt || 0) : dur }; });
    });
    histAct(h => { if (!h.matches.some(m => m.id === rec.id)) h.matches.push(U.clone(rec)); });
    const no = rec.no + 1;
    undo = []; sel = null; cur = null; kb = '';
    const mus = live.show.scene === 'champion' ? sceneMusic(null) : null;     // the fanfare ends with the champion scene
    act(() => {
      const n = U.defLive(no);
      n.map = String(cfg.rot || '').split(',')[no - 1]?.trim().toUpperCase() || live.map;                    // the planned map of the next match
      if (live.resp !== undefined && n.map === live.map) n.resp = live.resp; n.show = Object.assign({}, live.show, { scene: live.show.scene === 'champion' ? null : live.show.scene, wwcd: false });
      if (mus) n.show.music = U.clone(mus);
      const top = cfg.auto.mvpCard && U.bestPlayer(rec.players, ix), s = top && rec.players[top];
      if (s && (s.k || s.dmg)) n.banners = [{ id: 'mvp-' + rec.id, type: 'mvpcard', pid: top, no: rec.no, k: s.k, dmg: s.dmg, kn: s.kn }];
      live = n;
    }, true);
    if (how !== 'flow' && how !== 'pilot') { tab = 'results'; $('#main').innerHTML = ''; }
    render();
    return true;
  }
  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function csv(name, rows) {
    download(name, new Blob(['﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
  }
  /* A team list as text or JSON (see Setup.parse). The same team again is updated, not added twice. */
  function importTeams(txt, ask) {
    const r = Setup.parse(txt);
    if (!r.teams.length) { alert(r.error || 'Ro\'yxat topilmadi. Har qatorda: TEG, Jamoa nomi, uz, Nik1, Nik2, Nik3, Nik4'); return false; }
    return importList(r.teams, ask);
  }
  function importList(list, ask, note) {
    const has = t => cfg.teams.some(x => Setup.same(x, t)), nNew = list.filter(t => !has(t)).length;
    if (ask && !confirm(`${list.length} ta jamoa topildi (yangi: ${nNew}, yangilanadi: ${list.length - nNew}).\nXona: ${Store.room}\n\n` +
      list.slice(0, 20).map(t => `${t.tag ? t.tag + ' — ' : ''}${t.name} (${t.players.length})`).join('\n') + (list.length > 20 ? '\n…' : '') + '\n\nKiritilsinmi?')) return false;
    list.forEach(t => { if (!t.players.length && !has(t)) t.players = [1, 2, 3, 4].map(n => ({ name: 'Player ' + n, photo: '' })); });
    const m = Setup.merge(cfg.teams, list);
    saveCfg(); tab = 'teams'; render();
    setTimeout(() => alert(`✔ Qo'shildi: ${m.add} ta jamoa, yangilandi: ${m.upd} ta.${note ? '\n' + note : ''}`), 50);
    return true;
  }
  /* files on the "Jamoalar" tab: a list (JSON, Excel, CSV, ZIP) and / or logos named after the teams */
  async function importFiles(files) {
    const o = await Setup.read(files), img = (b, px) => readImage(b, px, px > 1000 ? .86 : .82), er = o.errors, mi = {};
    let left = o.imgs;
    if (o.teams.length) { const to = { teams: o.teams, info: {}, maps: maps.list.map(m => m.name) }; left = await Setup.attach(to, left, img, er); Object.assign(mi, to.mapImgs); }
    const n0 = left.length, to = { teams: cfg.teams.map(t => { t._ok = 1; return t; }), info: {}, maps: maps.list.map(m => m.name) };
    if (!o.teams.length) left = await Setup.attach(to, left, img, er);
    cfg.teams.forEach(t => delete t._ok); Object.assign(mi, to.mapImgs || {});
    Object.keys(mi).forEach(k => { const m = maps.list.find(x => x.name === k); if (m) m.img = mi[k]; else maps.list.push({ id: U.uid(), name: k, img: mi[k], drops: {} }); });
    if (Object.keys(mi).length) saveMaps();
    const note = (left.length ? 'Egasi topilmagan rasmlar: ' + left.slice(0, 8).map(f => f.name.split('/').pop()).join(', ') + '\n' : '') + er.slice(0, 5).join('\n');
    if (o.teams.length) return importList(o.teams, true, note);
    saveCfg(); render(); alert((n0 > left.length ? `✔ ${n0 - left.length} ta rasm joylandi.\n` : '') + (note || (n0 ? '' : 'Faylda jamoalar ro\'yxati topilmadi.')));
  }
  /* admin.html#import=… from the bot: "z" + base64url(deflate-raw(text)) or "t" + base64url(text) */
  async function hashImport() {
    const m = location.hash.match(/^#import=([zt])([A-Za-z0-9_-]+)/); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const bin = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const txt = m[1] === 'z' ? await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(bin);
      importTeams(txt, true);
    } catch (e) { alert('Havoladagi ro\'yxat o\'qilmadi: ' + e.message); }
  }
  function newTeam(tag, name, flag, players) {
    return { id: U.uid(), tag: tag || 'TAG', name: name || '', flag: flag || '', logo: '', players: (players || ['Player 1', 'Player 2', 'Player 3', 'Player 4']).map(n => ({ id: U.uid(), name: n, photo: '' })) };
  }

  /* social formats: the 1920x1080 picture is placed on a canvas of the chosen size (blurred copy behind it) */
  const PNG_FMT = { '': ['1920×1080 (OBS / YouTube)', 1920, 1080], ig: ['1080×1350 (Instagram portret)', 1080, 1350], sq: ['1080×1080 (kvadrat)', 1080, 1080], tg: ['1280×720 (Telegram)', 1280, 720], st: ['1080×1920 (Stories / Reels)', 1080, 1920] };
  async function fitBlob(blob, fmt) {
    const f = PNG_FMT[fmt]; if (!blob || !f || (f[1] === 1920 && f[2] === 1080)) return blob;
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
    const cv = document.createElement('canvas'); cv.width = f[1]; cv.height = f[2]; const c = cv.getContext('2d');
    const cover = Math.max(f[1] / img.width, f[2] / img.height);
    c.filter = 'blur(28px) brightness(.55)'; c.drawImage(img, (f[1] - img.width * cover) / 2, (f[2] - img.height * cover) / 2, img.width * cover, img.height * cover); c.filter = 'none';
    const k = Math.min(f[1] / img.width, f[2] / img.height), w = img.width * k, h = img.height * k;
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.drawImage(img, (f[1] - w) / 2, (f[2] - h) / 2, w, h); URL.revokeObjectURL(img.src);
    return new Promise(r => cv.toBlob(r, 'image/png'));
  }
  /* result pictures: overall, any finished match (per map), top fraggers (whole stage or one match) */
  async function png(kind, mid) {
    const sh = SH();
    if (!sh.matches.length) return alert('Hali yakunlangan match yo\'q');
    if (mid && !sh.matches.some(m => U.mid(m) === mid)) return alert('Match topilmadi');
    const fmt = ui.pngFmt || '', pics = Exporter.pictures(U, cfg, sh, kind, mid);
    if (!pics.length) return alert(kind === 'frag' ? 'O\'yinchi statistikasi yo\'q' : 'Bu bosqichda komanda yo\'q');
    for (let i = 0; i < pics.length; i++) {
      const blob = await (fmt === 'st' ? Exporter.story(pics[i].opts) : Exporter.ranking(pics[i].opts));   // stories get their own vertical layout
      if (!blob) return alert('Rasm yaratilmadi');
      download(pics[i].name + (fmt ? '-' + fmt : '') + '.png', fmt === 'st' ? blob : await fitBlob(blob, fmt));
      if (i < pics.length - 1) await new Promise(r => setTimeout(r, 400));   // browsers drop downloads fired at the same instant
    }
  }
  /* buttons for every picture: overall, top fraggers, and each finished match of the stage (one per map) */
  function pngBtns() {
    const ms = SH().matches;
    if (!ms.length) return '<p class="hint">Rasmlar birinchi match yakunlangandan keyin chiqadi.</p>';
    return `<div class="pngb"><button class="pri" data-a="pngOverall">🏆 Overall</button><button class="pri" data-a="pngFrag">🎯 Top Fraggers</button></div>
      <div class="pngb"><button class="${ui.pngFmt === 'st' ? 'on' : ''}" data-a="pngSt" style="grid-column:1/-1">📱 Story (1080×1920): ${ui.pngFmt === 'st' ? 'YONIQ' : "o'chiq"}</button></div>
      <div class="pngm">${ms.map(m => `<div><b>Match ${m.no}</b><span>${esc(m.map || '—')}</span><button data-a="pngMatch" data-id="${esc(U.mid(m))}">🖼 Natija</button><button data-a="pngFrag" data-id="${esc(U.mid(m))}">🎯 Fraggers</button></div>`).join('')}</div>`;
  }

  /* a manual choice ends the scene music */
  function setMusic(next) { const v = U.clone(next); delete v.auto; delete v.prev; act(() => { live.show.music = U.clone(v); }); }
  /* scene music: what the music should become when the screen shows `show` (null = leave it alone) */
  function sceneMusic(show, force) {
    if (!force && live.show.autoMusic === false) return null;
    const m = MU(), k = U.musicKey(show), t = k && U.track(cfg, cfg.musicMap[k]);
    if (t) {
      if (m.auto && m.id === t.id && m.playing) return null;            // already playing it
      const prev = m.auto ? m.prev : { id: m.id, playing: !!m.playing };
      return Object.assign(m, { id: t.id, playing: true, cmd: U.uid(), auto: k === 'champion' || k === 'finale' ? 'once' : 'loop', prev });
    }
    return m.auto ? musicBack(m) : null;
  }
  /* back to what was playing before the scene music started */
  function musicBack(m) {
    const p = m.prev || {}, r = Object.assign({}, m, { id: p.playing ? p.id : null, playing: !!p.playing, cmd: U.uid() });
    delete r.auto; delete r.prev; return r;
  }
  function muStep(dir) {
    const all = U.tracks(cfg);
    const m = MU(), i = all.findIndex(t => t.id === m.id), n = all.length;
    const id = all[((i < 0 ? (dir > 0 ? -1 : 0) : i) + dir + n) % n].id;
    setMusic(Object.assign(m, { id, playing: true, cmd: U.uid() }));
  }
  async function uploadMusic(files) {
    ui.uploading = true; render();
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name)) { alert(f.name + ': bu audio fayl emas'); continue; }
      if (f.size > 30 * 1024 * 1024) { alert(f.name + ': fayl juda katta (30 MB gacha)'); continue; }
      const r = await Store.uploadMedia(f);
      if (r.error) { alert(f.name + ': ' + r.error); continue; }
      cfg.music.push({ id: U.uid(), name: f.name.replace(/\.[^.]+$/, ''), url: r.url }); saveCfg();
    }
    ui.uploading = false; render();
  }


  /* ---------- broadcast flow: the admin only presses "continue" ---------- */

  /* "only one team left" -> one tap to the champion scene */
  function winBanner(cur) {
    if (cur === 'champion') return '';
    const rk = U.liveRanking(cfg, live), left = rk.filter(x => !x.out), fi = flowSteps().indexOf('champion');
    const played = Object.values(live.players).some(p => p.st === 'd' || p.k > 0);
    if (!played || rk.length < 2 || left.length !== 1 || fi < 0) return '';
    return `<button class="pri fwin" data-a="flowGo" data-i="${fi}" style="width:100%;margin-bottom:8px">🏆 Faqat ${esc(U.tag(left[0].t))} qoldi — Chempion sahnasi</button>`;
  }
  /* self-test: walks through every scene of the flow, 3 s each, then puts the screen back */
  let testT = 0;
  function selfTest() {
    if (ui.testing) { ui.testing = false; clearTimeout(testT); return testEnd(); }
    if (!confirm('Barcha sahnalar ketma-ket 3 soniyadan ko\'rsatiladi. Efir ketayotgan bo\'lsa tomoshabinlar ham ko\'radi. Boshlansinmi?')) return;
    const ids = flowSteps().filter(id => id !== 'finish' && id !== 'game' && flowPatch(id));
    if (!ids.length) return alert('Sahna yo\'q');
    ui.testing = true; ui.testPrev = U.clone(live.show); let k = 0;
    const step = () => {
      if (!ui.testing) return;
      if (k >= ids.length) { ui.testing = false; return testEnd(); }
      const o = flowPatch(ids[k++]); if (o) act(() => { Object.assign(live.show, o); live.show.page = 0; }, true);
      render(); testT = setTimeout(step, 3000);
    };
    step();
  }
  function testEnd() {
    const pv = ui.testPrev; if (pv) act(() => { for (const k of ['scene', 'sceneTeam', 'sceneTeam2', 'info', 'card', 'mvp', 'split', 'page']) live.show[k] = pv[k] === undefined ? null : pv[k]; }, true);
    render();
  }

  const flowSteps = () => cfg.flow.filter(id => id === 'finish' || U.flowLabel(cfg, id));
  const AUTO_SEC = { champion: 12, mvp: 10, results: 14, overall: 14, maprot: 12, roster: 10, top: 10, map: 10 };   // seconds per page when "avto" is on
  function flowPatch(id) {
    const info = k => { const p = INFO[k](), min = infoMin(k); return { scene: 'info', info: { kind: k, h1: p.h1, h2: p.h2, layout: ui.ilay === 'side' ? 'side' : 'full', cd: min > 0 ? { id: U.uid(), sec: Math.round(min * 60), at: Date.now() } : null } }; };
    switch (id) {
      case 'game': return { scene: null };
      case 'champion': {
        const w = cfg.teams.find(t => (live.teams[t.id] || {}).place === 1), lead = U.liveRanking(cfg, live)[0];
        const tid = (w && w.id) || (lead && lead.t.id);
        return tid ? { scene: 'champion', sceneTeam: tid } : null;
      }
      case 'sponsors': case 'highlights': case 'casters': case 'flight': case 'maprot': case 'map': case 'roster': case 'results': case 'overall': return { scene: id, page: 0 };
      case 'top': return { scene: 'mvp' };
      case 'finale': return SH().matches.length ? { scene: 'finale' } : null;
      case 'stats': return { scene: 'stats' };
      case 'mvp': return { scene: 'mvp1', mvp: { scope: 'match', pid: null } };
      case 'split': return cfg.sp && cfg.sp.a && cfg.sp.b && ix.p[cfg.sp.a] && ix.p[cfg.sp.b] ? { scene: 'split', split: { a: cfg.sp.a, b: cfg.sp.b } } : null;
      case 'soon': case 'next': case 'break': return info(id);
      default: { const m = /^card:(.+)$/.exec(id); return m && cfg.cards.some(c => c.id === m[1]) ? { scene: 'card', card: m[1] } : null; }
    }
  }
  function flowApply(i, o) {
    const mus = sceneMusic(Object.assign({}, live.show, o)), at = Date.now();      // computed once: act() may run twice
    act(() => { Object.assign(live.show, o); live.show.sceneEnd = null; live.show.flowI = i; live.show.flowAt = at; live.show.flowW = me; if (mus) live.show.music = U.clone(mus); }, true);
  }
  let flowBusy = false;
  async function flowNext() {
    if (flowBusy) return; flowBusy = true;
    try {
      const st = flowSteps(); if (!st.length) return;
      let i = Math.min(live.show.flowI, st.length - 1);
      const cur = i >= 0 ? st[i] : null;
      if (cur) {                                                  // pages of the same step first (roster, results, overall)
        const pages = U.flowPages(cfg, cur), pg = +live.show.page || 0;
        if (pg < pages - 1) { const at = Date.now(); act(() => { live.show.page = pg + 1; live.show.flowAt = at; live.show.flowW = me; }, true); return; }
      }
      for (let n = 0; n < st.length; n++) {
        i = (i + 1) % st.length;
        if (st[i] === 'finish') {
          const played = Object.values(live.players).some(p => p.st === 'd' || p.k > 0 || p.kn > 0);
          if (!played) continue;                                  // nothing was played in this match: never save an empty one
          if (!(await finish('flow'))) return;                    // not confirmed: stay where we are
          await histQ; const at = Date.now(); act(() => { live.show.flowI = i; live.show.flowAt = at; live.show.flowW = me; }, true); continue;
        }
        const o = flowPatch(st[i]);
        if (o) { flowApply(i, o); return; }                       // steps that cannot be shown right now (no winner, no pair) are skipped
      }
    } finally { flowBusy = false; render(); }
  }
  function flowBack() {
    const st = flowSteps(); if (!st.length) return;
    const cur = live.show.flowI;
    if (cur >= 0 && (+live.show.page || 0) > 0) { act(() => { live.show.page = Math.max(0, (+live.show.page || 0) - 1); }, true); return; }
    let i = cur;
    for (let n = 0; n < st.length; n++) {
      i = (i - 1 + st.length) % st.length;
      if (st[i] === 'finish') continue;
      const o = flowPatch(st[i]);
      if (o) { flowApply(i, o); return; }
    }
  }
  /* "avto": the admin who pressed last moves the screen on by itself after the time of the step */
  setInterval(() => {
    if (!ready || !cfg.autoFlow || pilotOn() || flowBusy || live.show.flowW !== me || !live.show.flowAt) return;
    const st = flowSteps(), id = st[live.show.flowI], sec = AUTO_SEC[id];
    if (!id || !sec || Date.now() - live.show.flowAt < sec * 1000) return;
    flowNext();
  }, 1000);
  /* ---------- autopilot: when one team is left, everything until the break runs by itself ----------
     champion -> save the match -> MVP -> match results -> overall -> break with the countdown. The browser that switched it
     on does the work (its panel must stay open); another scene opened by hand stops the run for this match. */
  const DEV = (() => { try { let d = localStorage.getItem('pgo:device'); if (!d) { d = U.uid() + U.uid() + U.uid(); localStorage.setItem('pgo:device', d); } return d; } catch (e) { return me; } })();
  let pilotTab = !navigator.locks, pilotBusy = false;               // two panels open in one browser: only one of them works
  if (navigator.locks) navigator.locks.request('pgo-pilot-' + Store.room, () => new Promise(() => { pilotTab = true; }));
  const pilotOn = () => !!live.show.pilot;
  const PILOT = ['champion', 'save', 'mvp', 'results', 'overall', 'break'];
  const pilotLbl = { wait: "G'olib aniqlandi, chempion sahnasi chiqyapti", champion: 'Chempion efirda', save: 'Natija saqlanyapti', mvp: 'MVP efirda', results: 'Match natijasi efirda', overall: 'Umumiy reyting efirda', break: "Tanaffus. Yangi match boshlansa, o'zi yopiladi" };
  const pilotSet = o => act(() => { if (live.show.pilot) Object.assign(live.show.pilot, o); }, true);
  function pilotShow(id) {
    const o = flowPatch(id); if (!o) return false;
    const g = id === 'break' && U.nextGames(cfg).find(x => x.at > Date.now() && x.at < Date.now() + 108e5);
    if (g) o.info.cd = { id: U.uid(), sec: Math.round((g.at - Date.now()) / 1000), at: Date.now() };      // the break lasts until the next planned game
    flowApply(Math.max(-1, flowSteps().indexOf(id)), o);
    pilotSet({ step: id, at: Date.now(), key: sceneKey(live.show) });
    return true;
  }
  async function pilotTick() {
    const p = live.show.pilot;
    if (!ready || !p || p.dev !== DEV || !pilotTab || pilotBusy || pumping || queue.length) return;
    pilotBusy = true;
    try {
      const gone = Date.now() - (p.at || 0);
      if (!p.step) {
        const rk = U.liveRanking(cfg, live), won = rk.filter(x => !x.out).length === 1 && rk.length > 1 && cfg.teams.some(t => (live.teams[t.id] || {}).place === 1);
        if (won && p.skip !== live.matchNo) pilotSet({ step: 'wait', at: Date.now() });
        return;
      }
      if (p.step === 'wait') {
        const rk = U.liveRanking(cfg, live);
        if (rk.filter(x => !x.out).length !== 1) return pilotSet({ step: null });      // the last kill was taken back
        if (gone > 9000) pilotShow('champion');
        return;
      }
      if (p.step === 'break') {
        if (sceneKey(live.show) !== p.key) return pilotSet({ step: null });
        if (live.startedAt) { const mus = sceneMusic(null); act(() => { live.show.scene = null; live.show.sceneEnd = null; if (mus) live.show.music = U.clone(mus); live.show.pilot.step = null; }, true); }
        return;
      }
      if (p.step !== 'save' && sceneKey(live.show) !== p.key) return pilotSet({ step: null, skip: live.matchNo });   // the admin took over
      if (p.step !== 'save' && gone < (AUTO_SEC[p.step] || 12) * 1000) return;
      if (p.step === 'results' || p.step === 'overall') {
        const pg = +live.show.page || 0;
        if (pg < U.flowPages(cfg, p.step) - 1) { const at = Date.now(); act(() => { live.show.page = pg + 1; live.show.pilot.at = at; }, true); return; }
      }
      if (p.step === 'champion') {
        pilotSet({ step: 'save', at: Date.now(), key: '' });
        await pumpDone;
        if (!(await finish('pilot'))) return pilotSet({ step: null });
        await histQ;
        pilotShow('mvp');
        return;
      }
      if (p.step === 'save') { if (gone > 20000) pilotSet({ step: null }); return; }    // the page was closed while saving: the admin looks after it
      const i = PILOT.indexOf(p.step);
      pilotShow(PILOT[i + 1]);
    } finally { pilotBusy = false; }
  }
  setInterval(pilotTick, 1000);
  function pilotHtml() {
    const p = live.show.pilot, mine = p && p.dev === DEV;
    return `<div class="box pilot ${p ? 'on' : ''}"><h3>✈ Efir avtopiloti</h3><p class="hint">Oxirgi jamoa qolganda o'zi ketma-ket chiqaradi: <b>chempion → natijani saqlash → MVP → match natijasi → umumiy reyting → tanaffus</b>.</p>
      <button class="${p ? 'on' : 'pri'}" data-a="pilot">${p ? '● Avtopilot YONIQ (o\'chirish)' : '✈ Avtopilotni yoqish'}</button>
      ${p ? `<p class="hint" style="margin-top:8px">${mine ? (p.step ? '▶ ' + pilotLbl[p.step] + '.' : "Kutyapti: match tugashi bilan ishga tushadi. Shu sahifa ochiq tursin.") : "Boshqa telefon yoki kompyuterda yoqilgan, o'sha yerda panel ochiq turishi kerak."}</p>${mine ? '' : '<button data-a="pilotHere">Shu qurilmaga o\'tkazish</button>'}` : ''}</div>`;
  }
  /* ---------- the four looks: one tap ---------- */
  const themeHtml = () => `<div class="box"><h3>🎨 Overlay mavzusi</h3><div class="thm">${Object.entries(U.THEMES).map(o => `<button class="${cfg.theme === o[0] ? 'on' : ''}" data-a="theme" data-v="${o[0]}"><img src="img/th/${o[0]}.webp" alt=""><span>${cfg.theme === o[0] ? '✔ ' : ''}${o[1].replace(/ \(.*/, '')}</span></button>`).join('')}</div></div>`;
  /* ---------- viewers: guesses and the QR code ---------- */
  function predHtml() {
    const q = live.show.qr, b = ui.pred;
    return `<div class="box"><h3>🔮 Bashorat o'yini va QR kod</h3><p class="hint">Tomoshabin har match oldidan g'olibni topadi: 1-o'rin 10 ochko, 2–3-o'rin 3 ochko. Match boshlanishi bilan o'zi yopiladi.</p>
      <div class="row"><label><span><input type="checkbox" data-g="predict" ${cfg.predict ? 'checked' : ''}> Bashorat yoqilgan</span></label></div>
      <div class="g2"><button class="${q === 'vote' ? 'on' : ''}" data-a="qr" data-v="vote">${q === 'vote' ? 'QR efirda: bashorat' : 'QR: bashorat sahifasi'}</button><button class="${q === 'table' ? 'on' : ''}" data-a="qr" data-v="table">${q === 'table' ? 'QR efirda: jadval' : 'QR: jonli jadval'}</button>
      <button data-a="pollLink">🔗 Bashorat havolasi</button><button data-a="predTop">🏅 Yetakchilar</button></div>
      ${b ? (b.top.length ? `<ol class="ptop">${b.top.slice(0, 10).map(x => `<li><b>${esc(x.nick)}</b><span>${x.pts} ochko · ${x.hits} ta to'g'ri</span></li>`).join('')}</ol>` : '<p class="hint" style="margin-top:8px">Hali ochko olgan tomoshabin yo\'q.</p>') + (b.match ? `<p class="hint">Hozirgi matchga ${b.count} ta bashorat.</p>` : '') : ''}</div>`;
  }
  /* ---------- captains fill in their team by a link; nothing changes before the admin confirms ---------- */
  const formUrl = k => location.href.replace(/admin\.html.*$/, '') + 'team.html?room=' + encodeURIComponent(Store.room) + '&k=' + encodeURIComponent(k);
  const formMsg = f => { const t = ix.t[f.team]; return `${t ? t.name || U.tag(t) : 'Jamoa'} sardoriga: shu havolada jamoa nomi, logosi va o'yinchilar nikini kiriting. Room ID, parol va jamoangiz statistikasi ham shu yerda chiqadi.\n${formUrl(f.k)}`; };
  /* ---------- room ID and password of each match: only the captains see them, on their own page ---------- */
  async function loadCodes() {
    if (ROLE === 'streamer' || MOB || OP) return;
    const c = await Store.codes(); if (!c) { if (!ui.codes) { ui.codesErr = true; if (tab === 'teams') render(); } return; }
    ui.codesErr = false; const was = JSON.stringify(ui.codes || null); ui.codes = {};
    c.forEach(x => { ui.codes[x.no] = x; });
    if (was !== JSON.stringify(ui.codes) && tab === 'teams') render();
  }
  const codeMsg = (n, x, map) => `🎮 ${cfg.title}: ${n}-match${map ? ' (' + map + ')' : ''}\nRoom ID: ${x.id}\nParol: ${x.pw}`;
  function codesHtml() {
    if (ui.codesErr) return '<div class="box"><h3>🔑 Room ID va parol</h3><p class="hint">Bu bo\'lim hali bazaga ulanmagan yoki internet yo\'q. sql/codes.sql ishga tushirilganini tekshiring.</p></div>';
    const rot = String(cfg.rot || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean), C = ui.codes || {};
    const count = Math.min(30, Math.max(rot.length || cfg.sched.length || 4, live.matchNo, ...Object.keys(C).map(Number)));
    return `<div class="box codes"><h3>🔑 Room ID va parol</h3><p class="hint">Saqlagan zahotingiz sardorlar o'z havolasida ko'radi. Tomoshabinlarga ko'rinmaydi. 12 soatdan keyin o'zi o'chadi.</p>
      ${Array.from({ length: count }, (_, i) => i + 1).map(n => { const s = C[n], map = rot[n - 1] || (n === live.matchNo ? live.map : ''), v = k => ui['r' + k + n] !== undefined ? ui['r' + k + n] : s ? s[k === 'id' ? 'id' : 'pw'] : '';
        return `<div class="crow ${n === live.matchNo ? 'now' : ''}"><b>${n}-match<small>${esc(map)}${s ? ' · ✅ yuborilgan' : ''}</small></b><input data-u="rid${n}" value="${esc(v('id'))}" placeholder="Room ID" inputmode="numeric" autocomplete="off" aria-label="${n}-match Room ID"><input data-u="rpw${n}" value="${esc(v('pw'))}" placeholder="Parol" autocomplete="off" aria-label="${n}-match parol"><button class="pri" data-a="codeSave" data-v="${n}">Saqlash</button>${s ? `<button data-a="copy" data-v="${esc(codeMsg(n, s, map))}">📋</button>` : '<span></span>'}</div>`; }).join('')}
      <p class="hint">Bo'sh qoldirib «Saqlash» bosilsa, o'sha match paroli o'chadi.</p></div>`;
  }
  let formsBusy = false;
  async function loadForms(make) {
    if (formsBusy || ROLE === 'streamer' || MOB || OP) return;
    formsBusy = true;
    const f = await Store.forms(make ? cfg.teams.map(t => t.id) : []); formsBusy = false;
    if (!f) { if (make) alert("Havolalar olinmadi. Internetni tekshirib, qayta urinib ko'ring."); return; }
    const was = JSON.stringify(ui.forms || null); ui.forms = f.filter(x => ix.t[x.team]);
    const n = ui.forms.filter(x => x.status === 'sent').length, b = document.querySelector('#tabs [data-v="teams"]');
    if (b) b.innerHTML = 'Jamoalar' + (n ? ` <i class="cnt">${n}</i>` : '');
    if (was !== JSON.stringify(ui.forms)) render();
  }
  setInterval(() => { if (ready && !document.hidden) { loadForms(); if (tab === 'teams') loadCodes(); } }, 25000);
  function formsHtml() {
    const F = ui.forms || [], sent = F.filter(f => f.status === 'sent' && f.data), S = { open: ['—', "to'ldirmagan"], sent: ['🟡', 'yubordi'], ok: ['✅', 'tasdiqlangan'], no: ['↩', 'rad etilgan'] };
    const card = f => { const t = ix.t[f.team], d = f.data; return `<div class="fcard"><div class="row">${d.logo ? `<img src="${esc(d.logo)}" alt="">` : '<i>logo yo\'q</i>'}<div><b>${esc(d.name)}</b><small>${esc([d.tag, d.flag].filter(Boolean).join(' · '))}</small><small>Hozir: ${esc(t.name || U.tag(t))}</small></div></div>
      <p>${d.players.map((p, i) => `${i + 1}. ${esc(p)}`).join(' &nbsp; ')}</p><div class="g2"><button class="pri" data-a="formOk" data-id="${esc(f.team)}">✔ Tasdiqlash</button><button data-a="formNo" data-id="${esc(f.team)}">✕ Rad etish</button></div></div>`; };
    return `<div class="box forms"><h3>🔗 Sardorlar uchun havola ${sent.length ? `<small>${sent.length} ta tekshirish kerak</small>` : ''}</h3>
      <p class="hint">Sardor jamoa nomi, logosi va o'yinchilar nikini telefonidan o'zi kiritadi. Siz tasdiqlaguningizcha hech narsa o'zgarmaydi. Har jamoaning havolasi alohida, faqat o'sha sardorga yuboring.</p>
      ${sent.map(card).join('')}
      ${cfg.teams.length ? `<button class="${F.length ? '' : 'pri'}" data-a="formMake">${F.length ? 'Ro\'yxatni yangilash' : 'Havolalarni yaratish'}</button>` : '<p class="hint">Avval jamoalarni qo\'shing.</p>'}
      ${F.length ? `<details ${ui.formOpen ? 'open' : ''}><summary data-a="formOpen">Jamoalar havolasi (${F.length})</summary><div class="flist">${F.slice().sort((a, b) => cfg.teams.indexOf(ix.t[a.team]) - cfg.teams.indexOf(ix.t[b.team])).map(f => `<div><span>${S[f.status][0]} ${esc(ix.t[f.team].name || U.tag(ix.t[f.team]))}<small>${S[f.status][1]}</small></span><button data-a="copy" data-v="${esc(formMsg(f))}">📋 Nusxa</button></div>`).join('')}</div></details>` : ''}</div>`;
  }
  /* a player keeps his results: the same name first, then the same place in the list; removed ones with results stay */
  function applyForm(f) {
    const t = ix.t[f.team], d = f.data, old = t.players.slice(), played = new Set(hist.matches.flatMap(m => Object.keys(m.players || {})).concat(Object.keys(live.players)));
    const eq = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase(), take = i => old.splice(i, 1)[0];
    const got = d.players.map(n => { const i = old.findIndex(p => eq(p.name, n)); return i < 0 ? null : take(i); });
    t.players = d.players.map((n, i) => { const p = got[i] || (old.length ? take(0) : { id: U.uid(), photo: '' }); p.name = n; return p; }).concat(old.filter(p => played.has(p.id)));
    t.name = d.name; if (d.tag) t.tag = d.tag.toUpperCase().slice(0, 6); if (d.flag) t.flag = d.flag; if (d.logo) t.logo = d.logo;
    saveCfg(); render();
  }
  /* ---------- daily backups in the cloud ---------- */
  async function loadBackups() { const b = await Store.backups(); ui.backups = b || []; ui.bkErr = !b; if (tab === 'settings') render(); }
  function cloudHtml() {
    if (Store.mode !== 'supabase') return '';
    const L = ui.backups;
    return `<h3>☁ Bulutdagi nusxalar (har kecha soat 03:00 da o'zi olinadi)</h3>
      ${!L ? '<p class="hint">Yuklanmoqda…</p>' : ui.bkErr ? '<p class="hint">Ro\'yxat olinmadi.</p>' : L.length ? L.map(b => `<div class="row"><span style="flex:1">${U.day(+new Date(b.at))} ${U.hm(+new Date(b.at))} · ${b.teams} jamoa · ${b.matches} match${b.kind === 'manual' ? ' · qo\'lda' : ''}</span><button data-a="bkRestore" data-id="${b.id}" data-v="${U.day(+new Date(b.at))} ${U.hm(+new Date(b.at))}">↩ Tiklash</button></div>`).join('') : '<p class="hint">Hali nusxa yo\'q.</p>'}
      <div class="row"><button class="pri" data-a="bkNow">Hozir nusxa olish</button></div><p class="hint">Tiklashdan oldin hozirgi holat ham nusxaga olinadi, shuning uchun ortga qaytish mumkin.</p>`;
  }
  /* ---------- phone remote ---------- */
  const pu = { key: null, since: 0, bn: {} };          // when the scene on air started (seen from here), banners shown from here
  const minLbl = sec => sec >= 3600 ? Math.floor(sec / 3600) + ' soat' + (sec % 3600 ? ' ' + Math.round(sec % 3600 / 60) + ' min' : '') : +(sec / 60).toFixed(2) + ' min';
  const mmss = sec => sec >= 3600 ? U.hms(sec) : sec >= 60 ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : sec + 's';
  /* the OBS address of this tournament, on top of the streamer's remote */
  /* this user's own badge on the overlay (overlay.html?s=<login>): tied to the login, the same in every tournament */
  const brandKey = email => U.loginName(email).toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const myKey = () => ME ? brandKey(ME.email) : '';
  /* the OBS address of one streamer: with it the overlay shows that streamer's own logo and name */
  const streamerUrl = (room, email) => location.href.replace(/admin\.html.*$/, '') + 'overlay.html?room=' + encodeURIComponent(room) + '&s=' + encodeURIComponent(brandKey(email));
  let myBrand = null;
  async function loadMyBrand() {
    if (!myKey()) return;
    const b = await Store.brand(myKey());
    if (b === undefined) { if (!myBrand) setTimeout(loadMyBrand, 4000); return; }      // could not be read: never show (and then save) an empty badge over a real one
    myBrand = b || { name: '', logo: '', pos: 'tl', size: 'm', on: true }; render();
  }
  const saveMyBrand = () => { if (myKey() && myBrand) Store.setBrand(myKey(), Object.assign({}, myBrand)).then(e => { if (e) alert('Brend saqlanmadi: ' + e); }); };
  const ovUrl = (extra) => location.href.replace(/admin\.html.*$/, '') + 'overlay.html?room=' + encodeURIComponent(Store.room) + (ROLE === 'streamer' && myKey() ? '&s=' + encodeURIComponent(myKey()) : '') + (extra || '');
  function pBrandHtml() {
    if (ROLE !== 'streamer' || !myBrand) return '';
    const b = myBrand, o = (v, l, cur) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${l}</option>`;
    return `<h4>🎨 Mening brendim <em>faqat sizning OBS'ingizda</em></h4>
      <div class="pbrand"><div class="row"><span class="pblg">${up(b.logo, 'mybrand', '', 'Logo yuklash')}</span><input data-mb="name" placeholder="Kanal / strimer nomi" maxlength="40" value="${esc(b.name || '')}"></div>
      <div class="row"><select data-mb="pos">${o('tl', '↖ Chap tepa', b.pos)}${o('tr', '↗ O\'ng tepa', b.pos)}${o('bl', '↙ Chap past', b.pos)}${o('br', '↘ O\'ng past', b.pos)}</select>
        <select data-mb="size">${o('s', 'Kichik', b.size)}${o('m', 'O\'rta', b.size || 'm')}${o('l', 'Katta', b.size)}</select></div>
      <div class="row"><label class="chk"><input type="checkbox" data-mb="on" ${b.on !== false ? 'checked' : ''}> Ekranda ko'rsatish</label>${b.logo ? '<button class="dng" data-a="mbDelLogo">Logoni o\'chirish</button>' : ''}</div>
      <small>Bir marta kiriting: logo va nom hamma turniringizda, faqat sizning overlay'ingizda chiqadi.</small></div>`;
  }
  /* live preview of the overlay inside the remote: kept outside #main so re-rendering does not reload it */
  let prevOn = (() => { try { return localStorage.getItem('pgo:pprev') === '1'; } catch (e) { return false; } })();
  function syncPrev() {
    let box = document.getElementById('pprev');
    if (!PULT || !prevOn || !ready) { if (box) box.remove(); return; }
    const src = ovUrl('&preview=1&mute=1');
    if (box && box.dataset.src === src) return;
    if (!box) { box = document.createElement('div'); box.id = 'pprev'; $('#main').parentNode.insertBefore(box, $('#main')); }
    box.dataset.src = src;
    box.innerHTML = `<div class="pv"><iframe src="${esc(src)}" title="Overlay" loading="eager"></iframe></div><button data-a="pPrev" title="Yopish">✕ Ko'rinishni yopish</button>`;
  }
  /* a new streamer's three steps; the last one ticks itself when this streamer's own overlay is open */
  function pObsHtml() {
    const u = ovUrl(), o = ui.obs || {}, ok = !!o.mine, copied = ui.obsCopied || ok;
    if (ok && !ui.pGd) return `<button class="prdy yes" data-a="pGd">✅ Sizning OBS'ingiz ulangan <u>havola ▾</u></button>`;
    const step = (n, done, t, body) => `<li class="${done ? 'done' : ''}"><i>${done ? '✓' : n}</i><div><b>${t}</b>${body}</div></li>`;
    return `<div class="pobs"><b class="gt">📺 OBS'ga ulash: 3 qadam</b><ol class="gd">
      ${step(1, copied, 'Havolangizni nusxalang', `<div class="row"><input readonly onclick="this.select()" value="${esc(u)}"><button class="pri" data-a="obsCopy" data-v="${esc(u)}">📋 Nusxa</button></div>`)}
      ${step(2, ok, "OBS'ga qo'ying", `<small>Sources → <b>+</b> → <b>Browser</b> → OK. <b>URL</b> qatoriga havolani qo'ying. Width <b>1920</b>, Height <b>1080</b> → OK. Bu manba o'yin ekranidan yuqorida tursin.</small>`)}
      ${step(3, ok, ok ? "Ulandi, hammasi tayyor!" : 'Tekshirish', ok ? '' : `<small class="wt">${o.overlay ? 'OBS ochiq, lekin bu sizning havolangiz emas. 1-qadamdagi havolani qo\'ying.' : "Kutilyapti… Havolani qo'yishingiz bilan bu yerda ✓ chiqadi."}</small>`)}
      </ol><small>Killlarni admin yozadi. Sahna va bannerlarni siz ham, admin ham boshqaradi, ikkalangizda bir xil ko'rinadi.</small>${ok ? '<button data-a="pGd">Yopish ▴</button>' : ''}</div>`;
  }
  function pultHtml() {
    const sh = live.show, now = sceneKey(sh), st = flowSteps(), fi = Math.min(sh.flowI, st.length - 1);
    if (now !== pu.key) { pu.key = now; pu.since = Date.now(); }
    const nxtK = st[(fi + 1) % st.length], nxt = nxtK ? (nxtK === 'finish' ? U.FLOW_LABELS.finish : U.flowLabel(cfg, nxtK)) : '—';
    const label = now ? (sh.scene === 'info' ? ((sh.info || {}).h1 || 'Info') : sh.scene === 'card' ? ((cfg.cards.find(c => c.id === sh.card) || {}).h1 || 'Karta') : (PT.find(x => (x[3] || x[0]) === now) || [0, 0, now])[2]) : "O'yin (sahna yo'q)";
    // the scene on air: counts down when it closes by itself (its own time, or "avto"), otherwise shows how long it has been on screen
    const icd = sh.scene === 'info' && sh.info && sh.info.cd, iEnd = icd ? icd.at + icd.sec * 1000 : 0;   // break countdown: shown, never closes
    const auto = sh.sceneEnd || iEnd || (cfg.autoFlow && sh.flowAt && st[fi] && AUTO_SEC[st[fi]] && sh.scene === st[fi] ? sh.flowAt + AUTO_SEC[st[fi]] * 1000 : 0);
    const timer = auto ? `<b class="ptm" data-end="${auto}"></b>` : `<b class="ptm el" data-since="${pu.since}"></b>`;
    const ed = !!ui.pEdit;
    const tile = ([k, ic, l, key, ex]) => { const kk = key || k, on = now === kk, sec = +cfg.sceneSec[kk] || 0;
      if (ed) return `<button class="pt ed" data-a="pSec" data-k="${esc(kk)}" data-l="${l}"><i>${ic}</i><span>${l}</span><b class="psec">${sec ? minLbl(sec) : '∞'}</b></button>`;
      return `<button class="pt ${on ? 'on' : ''}" data-a="scene" data-v="${on ? '' : k}" ${ex || ''}><i>${ic}</i><span>${l}</span>${on ? timer : sec ? `<b class="psec">${minLbl(sec)}</b>` : ''}</button>`; };
    const tg = (k, ic, l) => `<button class="pt sw ${sh[k] ? 'on' : ''}" data-a="show" data-v="${k}"><i>${ic}</i><span>${l}<u>${sh[k] ? 'YONIQ' : "O'CHIQ"}</u></span></button>`;
    const m = MU(), tr = U.track(cfg, m.id), se = sel && ix.p[sel], t = Date.now();
    const players = gridTeams().map(tm => `<optgroup label="${esc(U.tag(tm))}">${tm.players.map(p => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(U.tag(tm))} · ${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
    const bn = (v, ic, l) => { const end = pu.bn[v] > t ? pu.bn[v] : 0;
      return `<button class="pt ${end ? 'on' : ''}" ${se ? '' : 'disabled'} data-a="bn" data-v="${v}"><i>${ic}</i><span>${l}</span>${end ? `<b class="ptm" data-end="${end}"></b>` : ''}</button>`; };
    const z = live.zone, zEnd = z ? z.at + z.sec * 1000 : 0, zOn = zEnd > t, obs = $('#obs');
    return `<div class="pbar ${now ? 'live' : ''}"><div><small>${obs && !obs.hidden ? esc(obs.textContent) : 'EKRANDA'}</small><b>${esc(label)}</b></div>${now ? timer.replace('class="ptm', 'class="ptm big') + '<button class="px" data-a="scene" data-v="">✕</button>' : ''}</div>
      <div class="pu">
      ${ROLE === 'streamer' ? pObsHtml() : ''}
      ${ROLE === 'streamer' ? '' : (L => { const b = L.filter(x => x[0] === 'bad').length; return `<button class="prdy ${b ? 'no' : 'yes'}" data-a="pRdy">🚦 ${b ? `Efirga tayyormi? ${b} ta kamchilik` : 'Efirga tayyor'} ${ui.pRdy ? '▴' : '▾'}</button>${ui.pRdy ? readyHtml() : ''}`; })(readyList())}
      <button class="pgo" data-a="flowNext">▶ DAVOM ETISH<small>keyingi: ${esc(nxt || '—')}</small></button>
      <div class="pg2"><button class="${prevOn ? 'on' : ''}" data-a="pPrev">👁 ${prevOn ? 'Ko\'rinishni yopish' : 'Jonli ko\'rinish'}</button><button data-a="pngOpen">🖼 Natija rasmlari</button></div>
      ${ui.pPng ? `<div class="ppng">${pngBtns()}</div>` : ''}
      ${ROLE === 'streamer' ? `<h4>QR kod</h4><div class="pg2">${[['vote', cfg.predict || live.show.poll ? '🔮 Bashorat QR' : ''], ['table', '📊 Jadval QR']].filter(x => x[1]).map(x => `<button class="${live.show.qr === x[0] ? 'on' : ''}" data-a="qr" data-v="${x[0]}">${x[1]}${live.show.qr === x[0] ? ' ✔' : ''}</button>`).join('')}</div>` : ''}
      ${ROLE === 'streamer' ? '' : `<button class="pnew ${ui.pNew ? 'on' : ''}" data-a="pNew">✨ Avtopilot, QR, mavzu, story ${ui.pNew ? '▴' : '▾'}</button>${ui.pNew ? newHtml() : ''}`}
      <div class="pg2"><button data-a="flowBack">◀ Orqaga</button><button class="${ed ? 'on' : ''}" data-a="pEdit">${ed ? '✔ Tayyor' : '⏱ Vaqtlarni sozlash'}</button></div>
      ${ed ? '<p class="pnote">Sahnani bosing va necha minut turishini yozing. Bir marta yoziladi — eslab qolinadi. ∞ — o\'zingiz yopasiz.</p>' : ''}
      <h4>Sahnalar <em>${ed ? 'vaqtni o\'zgartirish' : 'qayta bossangiz yopiladi'}</em></h4>
      <div class="pgrid">${PT.filter(x => ui.pAll || ed || PMAIN.includes(x[3] || x[0]) || now === (x[3] || x[0])).map(tile).join('')}${cfg.cards.filter(x => ui.pAll || ed || now === 'card:' + x.id).map(x => tile(['card', '🧾', esc(x.h1 || 'Karta'), 'card:' + x.id, `data-id="${x.id}"`])).join('')}</div>
      <button class="pmore" data-a="pAll">${ui.pAll ? 'Kamroq ko\'rsatish ▴' : 'Barcha sahna va tugmalar ▾'}</button>
      <h4>O'yin ustida</h4>
      <div class="pgrid">${tg('ranking', '📊', 'Reyting')}${tg('lower', '▭', 'Pastki banner')}${tg('wwcd', '🏁', 'Final jamoalar')}${tg('sound', '🔊', 'Ovoz')}</div>
      ${sh.poll ? `<h4>Tomoshabinlar ovozi</h4><div class="pgrid"><button class="pt sw ${sh.poll.show ? 'on' : ''}" data-a="pollShow"><i>🗳</i><span>Ovoz oynasi<u>${sh.poll.show ? 'YONIQ' : "O'CHIQ"}</u></span></button><button class="pt sw ${sh.poll.show && sh.poll.all ? 'on' : ''}" data-a="pollAll"><i>📋</i><span>Hamma jamoa<u>${sh.poll.show && sh.poll.all ? 'YONIQ' : 'TOP 3'}</u></span></button></div>` : ''}
      ${ui.pAll ? `      <h4>Bannerlar <em>6 soniya chiqadi</em></h4>
      <select class="psel" data-psel="1"><option value="">— o'yinchini tanlang —</option>${players}</select>
      <div class="pgrid">${bn('airdrop', '🪂', 'Airdrop')}${bn('stealer', '🥷', 'Elim stealer')}${bn('rampage', '🔥', 'Rampage')}${bn('domination', '👑', 'Domination')}</div>
      <h4>Zona va musiqa</h4>
      <div class="pgrid"><button class="pt ${zOn ? 'on' : ''}" data-a="${zOn ? 'zoneOff' : 'zone'}"><i>⭕</i><span>${zOn ? 'Zonani to\'xtatish' : 'Zona ' + esc(String(ui.zone)) + ' s'}</span>${zOn ? `<b class="ptm" data-end="${zEnd}"></b>` : ''}</button>
        <button class="pt ${m.playing ? 'on' : ''}" data-a="muToggle"><i>${m.playing ? '⏸' : '🎵'}</i><span>${tr ? esc(tr.name) : 'Musiqa'}</span></button></div>` : ''}
      ${pBrandHtml()}
      ${ROLE === 'streamer' ? '<div class="pg2" style="margin-top:18px;grid-template-columns:1fr"><button data-a="logout">Chiqish</button></div>' : `<p class="hint" style="text-align:center;margin-top:18px"><a href="${esc(location.pathname + '?' + (() => { const q = new URLSearchParams(location.search); q.delete('p'); return q; })())}">💻 To'liq panel</a></p>`}</div>`;
  }
  /* a timed scene closes by itself (whichever admin page is open sees the time first; closing twice does nothing) */
  let endDone = 0;
  setInterval(() => {
    const e = ready && live.show.scene && live.show.sceneEnd;
    if (!e || e === endDone || Date.now() < e) return;
    endDone = e; A.scene({});
  }, 500);
  /* live seconds on the pressed buttons; a finished banner / zone goes back to normal */
  setInterval(() => {
    if (!PULT || !ready) return;
    const t = Date.now(); let stale = false;
    document.querySelectorAll('#main .ptm').forEach(el => {
      if (el.dataset.end) { const left = Math.ceil((+el.dataset.end - t) / 1000); if (left <= 0) stale = true; el.textContent = mmss(Math.max(0, left)); }
      else el.textContent = mmss(Math.floor((t - +el.dataset.since) / 1000));
    });
    const a = document.activeElement;
    if (stale && !(a && a.tagName === 'SELECT')) render();
  }, 500);
  const PMAIN = ['info:soon', 'info:break', 'results', 'overall', 'mvp', 'champion', 'finale'];
  /* key, icon, label, active key, extra attributes */
  const PT = [['info', '⏳', 'Tez orada', 'info:soon', 'data-k="soon"'], ['info', '☕', 'Tanaffus', 'info:break', 'data-k="break"'], ['info', '⏭', 'Keyingi match', 'info:next', 'data-k="next"'],
    ['flight', '✈', "Uchish yo'li"], ['map', '📍', 'Xarita (drop)'], ['results', '📋', 'Match natijasi'], ['overall', '🏆', 'Umumiy reyting'],
    ['mvp', '🎯', 'Top fraggers'], ['mvp1', '⭐', 'Match MVP', 'mvp1:match', 'data-s="match"'], ['champion', '🥇', 'Chempion'], ['finale', '🏁', 'Turnir yakuni'], ['highlights', '🎞', 'Highlights'],
    ['maprot', '🗺', 'Map Rotation'], ['roster', '👥', 'Roster'], ['casters', '🎙', 'Sharhlovchilar'], ['split', '↔', 'Split-screen'], ['sponsors', '🤝', 'Homiylar']];
  function flowHtml() {
    const st = flowSteps(), i = Math.min(live.show.flowI, st.length - 1), cur = i >= 0 ? st[i] : null;
    const pages = cur ? U.flowPages(cfg, cur) : 1, pg = +live.show.page || 0;
    const nxt = pages > 1 && pg < pages - 1 ? `${U.flowLabel(cfg, cur)} — ${pg + 2}/${pages}-sahifa` : (() => { const k = st[(i + 1) % st.length]; return k ? (U.flowLabel(cfg, k) || '💾 Matchni yakunlash') : '—'; })();
    const lab = id => id === 'finish' ? U.FLOW_LABELS.finish : U.flowLabel(cfg, id);
    return `<div class="box flow"><h3>🎬 Efir ketma-ketligi</h3>${winBanner(cur)}
      <div class="fnow"><small>HOZIR</small><b>${cur ? esc(lab(cur)) + (pages > 1 ? ` <i>${pg + 1}/${pages}</i>` : '') : 'Boshlanmagan'}</b></div>
      <button class="pri fgo" data-a="flowNext">▶ DAVOM ETISH<small>keyingi: ${esc(nxt)}</small></button>
      <div class="g3" style="margin-top:6px"><button data-a="flowBack">◀ Orqaga</button><button class="${cfg.autoFlow ? 'on' : ''}" data-a="flowAuto" title="Sahifalar o'zi almashadi">${cfg.autoFlow ? '⏱ Avto: YOQIQ' : '⏱ Avto: o\'chiq'}</button><button class="${live.show.stinger !== false ? 'on' : ''}" data-a="stinger" title="Sahnalar orasida suyuq o'tish">${live.show.stinger !== false ? '✨ O\'tish: ha' : '✨ O\'tish: yo\'q'}</button></div>
      <div class="fsteps">${st.map((id, k) => `<button class="${k === i ? 'cur' : ''}" data-a="flowGo" data-i="${k}">${k + 1}. ${esc(lab(id))}</button>`).join('')}</div>
      <p class="hint">Bo'shliq (Space) tugmasi ham "davom etish". Sozlash: <b>Efir</b> bo'limi.</p>
      <button data-a="selfTest" class="${ui.testing ? 'on' : ''}" title="Barcha sahnalarni 3 soniyadan ko'rsatib chiqadi">${ui.testing ? '⏹ Sinovni to\'xtatish' : '🧪 Sinov: hamma sahnalar'}</button></div>`;
  }

  /* break countdown: the time saved for that scene (pult "Vaqtlarni sozlash"), else the minutes typed on the panel */
  const infoMin = k => { const s = +cfg.sceneSec['info:' + k] || 0; return s ? s / 60 : +ui.imin || 0; };
  const INFO = {
    soon: () => ({ h1: 'STARTING SOON', h2: cfg.stage }),
    next: () => ({ h1: 'NEXT MATCH', h2: 'MATCH ' + live.matchNo + ' ▪ ' + live.map }),
    break: () => ({ h1: 'BE RIGHT BACK', h2: cfg.stage })
  };

  const A = {
    pollNew() { if (live.show.poll && !confirm('Yangi so\'rov boshlansinmi? Eski ovozlar ko\'rinmay qoladi.')) return; const id = U.uid() + U.uid(); act(() => { live.show.poll = { id, open: true, show: true }; }); },
    pollOpen() { const p = live.show.poll; if (!p) return; const open = !p.open; act(() => { if (live.show.poll) live.show.poll = Object.assign({}, live.show.poll, { open }); }); },
    pollShow() { const p = live.show.poll; if (!p) return; const show = !p.show; act(() => { if (live.show.poll) live.show.poll = Object.assign({}, live.show.poll, { show }); }); },
    pollAll() { const p = live.show.poll; if (!p) return; const all = !(p.all && p.show); act(() => { if (live.show.poll) live.show.poll = Object.assign({}, live.show.poll, all ? { all, show: true } : { all }); }); },
    pollLink() { const u = voteUrl(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => alert('Nusxalandi:\n' + u), () => prompt('Ovoz berish havolasi:', u)); },
    pngSt() { ui.pngFmt = ui.pngFmt === 'st' ? '' : 'st'; render(); },
    more() { ui.more = !ui.more; render(); },
    pNew() { ui.pNew = !ui.pNew; render(); },
    pAll() { ui.pAll = !ui.pAll; render(); },
    pRdy() { ui.pRdy = !ui.pRdy; render(); },
    obsCopy(d) { ui.obsCopied = true; A.copy(d); render(); },
    pGd() { ui.pGd = !ui.pGd; render(); },
    /* the next game: 40 minutes after the last one, or tomorrow at 20:00 */
    sdAdd() {
      const l = cfg.sched[cfg.sched.length - 1], d = new Date(); d.setDate(d.getDate() + 1); d.setHours(20, 0, 0, 0);
      const no = l && /^(.*?)(\d+)$/.exec(l.name);
      cfg.sched.push({ id: U.uid(), at: l && l.at > Date.now() ? l.at + 40 * 6e4 : d.getTime(), name: no ? no[1] + (+no[2] + 1) : 'Match ' + (cfg.sched.length + 1), map: '' });
      saveCfg(); render();
    },
    sdDel(d) { cfg.sched = cfg.sched.filter(g => g.id !== d.id); saveCfg(); render(); },
    story(d) { const was = ui.pngFmt; ui.pngFmt = 'st'; png(d.v).finally(() => { ui.pngFmt = was; }); },
    tab(d) { tab = d.v; const mn = $('#main'); mn.innerHTML = ''; mn.classList.remove('tin'); void mn.offsetWidth; mn.classList.add('tin'); if (tab === 'settings') loadBackups(); if (tab === 'teams') { loadForms(); loadCodes(); } if (tab === 'settings' && Store.mode === 'supabase') Store.roomAdmins(Store.room).then(a => { ui.admins = a; if (tab === 'settings') render(); }); render(); },
    undo: undoLast,
    sel(d) { sel = sel === d.id ? null : d.id; render(); },
    unsel() { sel = null; render(); },
    kp(d) { const id = d.id; act(() => { P(id).k++; }); },
    km(d) { const id = d.id; act(() => { const p = P(id); p.k = Math.max(0, (p.k || 0) - 1); }); },
    knock(d) { knock(d.id); },
    kill(d) { kill(d.id); },
    wipe(d) { const t = ix.t[d.id]; if (t && confirm(`${U.tag(t)} jamoasi to'liq yopilsinmi? (zona yoki o'yindan chiqib ketdi — kill hech kimga yozilmaydi)`)) wipe(d.id); },
    skAdd() { const s = { id: U.uid(), name: '', nicks: '', logo: '', logo2: '' }; cfg.streamers.push(s); if (!cfg.streamerId) cfg.streamerId = s.id; saveCfg(); render(); },
    skDel(d) { const s = cfg.streamers.find(x => x.id === d.id); if (!s || !confirm(`"${s.name || 'Strimer'}" o'chirilsinmi?`)) return; cfg.streamers = cfg.streamers.filter(x => x !== s); if (cfg.streamerId === s.id) cfg.streamerId = (cfg.streamers[0] || {}).id || null; saveCfg(); render(); },
    skUse(d) { cfg.streamerId = d.id; saveCfg(); render(); },
    keepAtk() { keepAtk = !keepAtk; try { localStorage.setItem('pgo:pref:keepAtk', keepAtk ? '1' : '0'); } catch (e) { /* private mode */ } render(); },
    logEd(d) { ui.logEd = ui.logEd === d.id ? '' : d.id; render(); },
    logDel(d) { const id = d.id; ui.logEd = ''; logDel(id); },
    show(d) { const k = d.v; act(() => { live.show[k] = !live.show[k]; }); },
    scene(d) {
      const v = d.v || null, o = { scene: v };
      const winner = cfg.teams.find(t => (live.teams[t.id] || {}).place === 1);
      const tid = ui.team || (winner && winner.id) || (sel && teamOf(sel) && teamOf(sel).id) || null;
      if (v === 'team' || v === 'champion') { if (!tid) return alert('Avval jamoani tanlang'); o.sceneTeam = tid; }
      if (v === 'vs') { if (!ui.team || !ui.team2 || ui.team === ui.team2) return alert('Ikki xil jamoani tanlang (A va B)'); o.sceneTeam = ui.team; o.sceneTeam2 = ui.team2; }
      if (v === 'mvp1') { if (d.s === 'pick' && !(sel && ix.p[sel])) return; o.mvp = { scope: d.s, pid: d.s === 'pick' ? sel : null }; }
      if (v === 'info') {
        const p = INFO[d.k](), min = infoMin(d.k);
        o.info = { kind: d.k, h1: ui.ih1.trim() || p.h1, h2: p.h2, layout: ui.ilay === 'side' ? 'side' : 'full', cd: min > 0 ? { id: U.uid(), sec: Math.round(min * 60), at: Date.now() } : null };
      }
      if (v === 'card') o.card = d.id;
      if (v === 'split') { if (!(cfg.sp && cfg.sp.a && cfg.sp.b)) return alert('Efir bo\'limida split-screen uchun ikkita o\'yinchini tanlang'); o.split = { a: cfg.sp.a, b: cfg.sp.b }; }
      if (v === 'results' || v === 'overall' || v === 'roster') o.page = 0;
      const key = sceneKey(Object.assign({}, live.show, o));
      const closing = !v || sceneKey(live.show) === key;
      const mus = sceneMusic(closing ? null : Object.assign({}, live.show, o));    // computed once: act() may run twice
      const sec = closing || v === 'info' ? 0 : +cfg.sceneSec[key] || 0, end = sec ? Date.now() + sec * 1000 : null;   // a timed scene closes by itself; break scenes only count down and stay at 00:00
      act(() => { if (closing) live.show.scene = null; else Object.assign(live.show, o); live.show.sceneEnd = end; if (mus) live.show.music = U.clone(mus); });
    },
    pEdit() { ui.pEdit = !ui.pEdit; render(); },
    pPrev() { prevOn = !prevOn; try { localStorage.setItem('pgo:pprev', prevOn ? '1' : '0'); } catch (e) { /* ignore */ } render(); },
    pngOpen() { ui.pPng = !ui.pPng; render(); },
    mbDelLogo() { if (myBrand) { myBrand.logo = ''; saveMyBrand(); render(); } },
    pSec(d) {
      const k = d.k, cur = +cfg.sceneSec[k] || 0;
      const v = prompt(`"${d.l}" ekranda necha MINUT tursin?\nMasalan: 1, 5, 0.5 (yarim minut), 90 (1,5 soat).\n0 yoki bo'sh — o'zim yopaman.`, cur ? String(+(cur / 60).toFixed(2)) : '');
      if (v === null) return;
      const n = Math.max(0, Math.min(86400, Math.round((+v.replace(',', '.') || 0) * 60)));   // kept in seconds
      if (n) cfg.sceneSec[k] = n; else delete cfg.sceneSec[k];
      saveCfg(); render();
    },
    flowNext, flowBack,
    delMascot() { cfg.mascot = ''; saveCfg(); render(); },
    flowMove(d) { const i = +d.i, j = i + +d.v; if (j < 0 || j >= cfg.flow.length) return; const f = cfg.flow.slice(); [f[i], f[j]] = [f[j], f[i]]; cfg.flow = f; saveCfg(); render(); },
    flowDel(d) { cfg.flow = cfg.flow.filter((x, i) => i !== +d.i); if (!cfg.flow.length) cfg.flow = U.FLOW_DEF.slice(); saveCfg(); render(); },
    flowAdd() { if (!ui.flowAdd) return; cfg.flow = cfg.flow.concat(ui.flowAdd); ui.flowAdd = ''; saveCfg(); render(); },
    flowReset() { if (!confirm('Efir tartibi standartga qaytarilsinmi?')) return; cfg.flow = U.FLOW_DEF.slice(); saveCfg(); render(); },
    cardAdd(d) {
      const T = {
        prize: { h1: 'PRIZE POOL', h2: cfg.stage, big: '4000$', rows: '1-o\'rin | 1600$\n2-o\'rin | 1000$\n3-o\'rin | 650$\n4-o\'rin | 450$\n5-o\'rin | 300$' },
        rewards: { h1: 'CHALLENGE REWARDS', h2: cfg.stage, big: '', rows: 'First Airdrop | 15$\nKill Frenzy (30+ kill) | 60$\nBoss Elimination | 35$\nJami | 110$' },
        blank: { h1: 'INFO', h2: cfg.stage, big: '', rows: '' }
      };
      const c = Object.assign({ id: U.uid() }, T[d.k] || T.blank); cfg.cards.push(c); cfg.flow = cfg.flow.concat('card:' + c.id); saveCfg(); render();
    },
    cardDel(d) { if (!confirm('Karta o\'chirilsinmi?')) return; cfg.cards = cfg.cards.filter(c => c.id !== d.id); cfg.flow = cfg.flow.filter(x => x !== 'card:' + d.id); saveCfg(); render(); },

    pilot() { const on = !live.show.pilot, p = { dev: DEV, step: null, at: Date.now(), skip: null }; act(() => { live.show.pilot = on ? U.clone(p) : null; }); },
    pilotHere() { pilotSet({ dev: DEV }); },
    theme(d) { if (cfg.theme === U.theme(d.v)) return; cfg.theme = U.theme(d.v); saveCfg(); render(); },
    qr(d) { const v = live.show.qr === d.v ? null : d.v; act(() => { live.show.qr = v; }); },
    async predTop() { const b = await Store.predictBoard(DEV); if (!b) return alert('Yuklanmadi, qayta urinib ko\'ring'); ui.pred = b; render(); },
    async codeSave(d) {
      const n = +d.v, s = (ui.codes || {})[n] || {}, rid = String(ui['rid' + n] !== undefined ? ui['rid' + n] : s.id || '').trim(), pass = String(ui['rpw' + n] !== undefined ? ui['rpw' + n] : s.pw || '').trim();
      const e = await Store.codeSet(n, rid, pass); if (e) return alert(e);
      delete ui['rid' + n]; delete ui['rpw' + n]; await loadCodes(); render();
    },
    formMake() { ui.formOpen = true; loadForms(true); },
    formOpen() { ui.formOpen = !ui.formOpen; render(); },
    async formOk(d) {
      const f = (ui.forms || []).find(x => x.team === d.id && x.data); if (!f || !ix.t[f.team]) return;
      const e = await Store.formMark(f.team, 'ok', f.at); if (e) { alert(e); return loadForms(); }
      applyForm(f); loadForms();
    },
    async formNo(d) { const f = (ui.forms || []).find(x => x.team === d.id && x.data); if (!f || !confirm('Rad etilsinmi? Sardor havolada qayta to\'ldira oladi.')) return; const e = await Store.formMark(f.team, 'no', f.at); if (e) alert(e); loadForms(); },
    async bkNow() { await pumpDone; const e = await Store.backupNow(); if (e) return alert(e); loadBackups(); },
    async bkRestore(d) {
      if (!confirm(`${d.v} dagi nusxa tiklansinmi? Hozirgi jamoalar, natijalar va match shu nusxa bilan almashadi.`)) return;
      const b = await Store.backupGet(d.id); if (!b || !b.config) return alert('Nusxa o\'qilmadi, hech narsa o\'zgarmadi');
      await pumpDone; const e = await Store.backupNow(); if (e) return alert('Hozirgi holatni saqlab bo\'lmadi, tiklash bekor qilindi: ' + e);
      applyBackup(b); alert('Tiklandi'); setTimeout(loadBackups, 1500);
    },
    flowAuto() { cfg.autoFlow = !cfg.autoFlow; saveCfg(); render(); },
    stinger() { act(() => { live.show.stinger = live.show.stinger === false; }); },
    selfTest() { selfTest(); },
    flowGo(d) {
      const st = flowSteps(), i = +d.i, id = st[i]; if (!id) return;
      if (id === 'finish') return finish('flow');
      const o = flowPatch(id); if (!o) return alert('Bu sahnani hozir ko\'rsatib bo\'lmaydi (ma\'lumot yetarli emas)');
      flowApply(i, o);
    },
    zone() { const sec = Math.max(1, +ui.zone || 30); act(() => { live.zone = { id: U.uid(), sec, at: Date.now() }; }); },
    page(d) { const p = +d.v; act(() => { live.show.page = p; }); },
    /* the new state is computed once here: act() may apply the change twice (screen + save) */
    muToggle() { const m = MU(), id = m.id || (U.tracks(cfg)[0] || {}).id; if (!id) return; setMusic(Object.assign(m, { id, playing: !m.playing, cmd: m.id ? m.cmd : U.uid() })); },
    muPlay(d) { const m = MU(); setMusic(m.id === d.id ? Object.assign(m, { playing: !m.playing }) : Object.assign(m, { id: d.id, playing: true, cmd: U.uid() })); },
    muStop() { setMusic(Object.assign(MU(), { playing: false, id: null, cmd: U.uid() })); },
    muNext() { muStep(1); }, muPrev() { muStep(-1); },
    muMode(d) { setMusic(Object.assign(MU(), { mode: d.v })); },
    autoMu() {
      const on = live.show.autoMusic === false, m = MU();
      const mus = on ? sceneMusic(live.show, true) : (m.auto ? musicBack(m) : null);
      act(() => { live.show.autoMusic = on; if (mus) live.show.music = U.clone(mus); });
    },
    mmOpen() { ui.mmOpen = !ui.mmOpen; render(); },
    cam(d) { const k = d.k, v = k === 'on' ? !!d.v : d.v; act(() => { live.show.cam = Object.assign({}, live.show.cam, { [k]: v }); }); },
    async muDel(d) {
      const t = cfg.music.find(x => x.id === d.id); if (!t || !confirm(`"${t.name}" o'chirilsinmi?`)) return;
      if (MU().id === t.id) A.muStop();
      Object.keys(cfg.musicMap).forEach(k => { if (cfg.musicMap[k] === t.id) cfg.musicMap[k] = ''; });
      cfg.music = cfg.music.filter(x => x !== t); saveCfg(); render(); Store.deleteMedia(t.url);
    },
    zoneOff() { act(() => { live.zone = null; }); },
    bn(d) {
      if (!sel || !ix.p[sel]) return;
      if (PULT) pu.bn[d.v] = Date.now() + 6000;
      const t = teamOf(sel), k = P(sel).k || 0;
      const b = { type: d.v, pid: sel };
      if (d.v === 'sharp') b.v = ui.dist;
      if (d.v === 'damage') b.v = ui.dmg;
      if (d.v === 'rampage') b.v = k;
      if (d.v === 'domination') { delete b.pid; b.tid = t.id; b.v = U.teamLive(cfg, live, t).elims; }
      if (d.v === 'custom') { if (!ui.c1 && !ui.c2) return; b.l1 = ui.c1; b.l2 = ui.c2; }
      act(() => banner(b));
    },
    respTog() { const on = !respOn(); act(() => { live.resp = on; }); },
    timer() { if (live.startedAt && !confirm('Taymer qayta boshlansinmi?')) return; act(() => { live.startedAt = Date.now(); }); },
    finish,
    addTeam() { cfg.teams.push(newTeam('', '', '', null)); saveCfg(); render(); },
    delTeam(d) { if (!confirm('Jamoa o\'chirilsinmi?')) return; cfg.teams = cfg.teams.filter(t => t.id !== d.id); saveCfg(); render(); },
    addPl(d) { ix.t[d.id].players.push({ id: U.uid(), name: 'Player', photo: '' }); saveCfg(); render(); },
    delPl(d) { const t = teamOf(d.id); t.players = t.players.filter(p => p.id !== d.id); saveCfg(); render(); },
    demo() {
      if (cfg.teams.length && !confirm('Mavjud jamoalar ustiga 16 ta namuna jamoa qo\'shilsinmi?')) return;
      const codes = ['uz', 'tr', 'id', 'br', 'us', 'mn', 'np', 'th', 'kz', 'sa', 'iq', 'my', 'pk', 'kr', 'jp', 'de'];
      for (let i = 1; i <= 16; i++) cfg.teams.push(newTeam('T' + String(i).padStart(2, '0'), 'Team ' + i, codes[i - 1], [1, 2, 3, 4].map(n => `T${i}_Player${n}`)));
      saveCfg(); render();
    },
    bulk() { if (importTeams($('#bulk').value, false)) $('#bulk').value = ''; },
    async clipTeams() {
      let txt = '';
      try { txt = await navigator.clipboard.readText(); } catch (e) { txt = prompt('Ro\'yxatni shu yerga qo\'ying (Ctrl+V):') || ''; }
      importTeams(txt, true);
    },
    charReset(d) { cfg.chars[+d.id] = ''; saveCfg(); render(); },
    delBg() { cfg.bg = ''; saveCfg(); render(); },
    delSp(d) { cfg.sponsors.splice(+d.id, 1); saveCfg(); render(); },
    delMatch(d) {
      const m = hist.matches.find(x => U.mid(x) === d.id); if (!m) return;
      if (!confirm(`Match ${m.no} NATIJASI butunlay o'chirilsinmi?\nU umumiy reytingdan ham chiqib ketadi. ("O'chirilgan natijalar" dan qaytarish mumkin)`)) return;
      const id = d.id; histAct(h => { const i = h.matches.findIndex(x => U.mid(x) === id); if (i >= 0) toTrash(h, h.matches.splice(i, 1)); });
    },
    undelMatch(d) {
      const id = d.id; histAct(h => {
        const i = h.trash.findIndex(x => U.mid(x) === id); if (i < 0) return;
        const m = h.trash.splice(i, 1)[0]; delete m.deletedAt;
        if (!h.matches.some(x => U.mid(x) === id)) { h.matches.push(m); h.matches.sort((a, b) => (a.at || 0) - (b.at || 0)); }
      });
    },
    resetMatch() { if (!confirm('Joriy match tozalansinmi?')) return; act(() => { const n = U.defLive(live.matchNo); n.map = live.map; n.show = live.show; live = n; }); },
    resetHist() {
      if (!confirm(`"${cfg.stage}" bosqichining BARCHA yakunlangan matchlari o'chirilsinmi?`)) return;
      const sid = cfg.stageId; histAct(h => { toTrash(h, h.matches.filter(m => (m.sid || 'main') === sid)); h.matches = h.matches.filter(m => (m.sid || 'main') !== sid); }); act(() => { live.matchNo = 1; });
    },
    /* stages */
    stageAdd() { const name = prompt('Bosqich nomi (masalan: DAY 2, GROUP B, SEMI FINALS)'); if (!name) return; cfg.stages.push({ id: U.uid(), name: name.toUpperCase(), teams: null }); saveCfg(); render(); },
    stageUse(d) {
      if (d.id === cfg.stageId) return;
      if (Object.keys(live.players).length && !confirm('Joriy matchda ma\'lumot bor. Bosqich almashtirilsinmi? (match yangi bosqichga o\'tadi)')) return;
      cfg.stageId = d.id; saveCfg();
      const no = SH().matches.length + 1; act(() => { live.matchNo = no; }, true);
    },
    stageDel(d) {
      const n = hist.matches.filter(m => (m.sid || 'main') === d.id).length;
      if (!confirm(`Bosqich${n ? ' va uning ' + n + ' ta match natijasi' : ''} o'chirilsinmi?`)) return;
      cfg.stages = cfg.stages.filter(s => s.id !== d.id);
      if (n) { const sid = d.id; histAct(h => { toTrash(h, h.matches.filter(m => (m.sid || 'main') === sid)); h.matches = h.matches.filter(m => (m.sid || 'main') !== sid); }); }
      saveCfg(); render();
    },
    stageAll(d) { cfg.stages.find(s => s.id === d.id).teams = null; saveCfg(); render(); },
    /* maps */
    mapAdd() { const name = prompt('Xarita nomi (masalan: ERANGEL)', live.map); if (!name) return; const m = { id: U.uid(), name: name.toUpperCase(), img: '', drops: {} }; maps.list.push(m); ui.mapId = m.id; saveMaps(); render(); },
    mapPick(d) { ui.mapId = d.id; ui.mapTeam = ''; render(); },
    mapDel() { const m = curMap(); if (!m || !confirm('Xarita o\'chirilsinmi?')) return; maps.list = maps.list.filter(x => x !== m); ui.mapId = ''; saveMaps(); render(); },
    mapArm(d) { ui.mapTeam = ui.mapTeam === d.id ? '' : d.id; render(); },
    routeSet() { ui.routeMode = ui.routeMode ? 0 : 1; ui.mapTeam = ''; render(); },
    routeDel() { const m = curMap(); if (m) { m.route = null; saveMaps(); render(); } },
    mapUnpin(d) { if (ui.routeMode) return; const m = curMap(); delete m.drops[d.id]; saveMaps(); render(); },
    /* admins, backup */
    async addAdmin() { const e = ui.newAdmin.trim(); if (!e) return; const err = await Store.addRoomAdmin(Store.room, e); if (err) return alert(err); ui.newAdmin = ''; ui.admins = await Store.roomAdmins(Store.room); render(); },
    async delAdmin(d) { if (!confirm(d.v + ' bu turnir adminlaridan olib tashlansinmi?')) return; const err = await Store.delRoomAdmin(Store.room, d.v); if (err) return alert(err); ui.admins = await Store.roomAdmins(Store.room); render(); },
    snapRestore(d) { snapRestore(+d.i); },
    async backup() { await pumpDone; download(`overlay-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({ v: 1, room: Store.room, config: cfg, live, history: hist, maps })], { type: 'application/json' })); },
    copy(d) {
      const old = () => { const t = document.createElement('textarea'); t.value = d.v; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* the text can still be selected by hand */ } t.remove(); };
      if (navigator.clipboard) navigator.clipboard.writeText(d.v).catch(old); else old();
    },
    async logout() { await Store.signOut(); location.reload(); },
    pngOverall() { png('overall'); },
    pngMatch(d) { png('match', d.id); },
    pngFrag(d) { png('frag', d.id); },
    csvTeams() { csv('standings.csv', [['Rank', 'Tag', 'Team', 'WWCD', 'Place pts', 'Elims', 'Total']].concat(U.overall(cfg, SH()).map((r, i) => [i + 1, U.tag(r.t), r.t.name, r.wwcd, r.pp, r.elims, r.total]))); },
    csvPlayers() {
      const tot = U.playerTotals(cfg, SH(), null);
      csv('players.csv', [['Team', 'Player', 'Elims', 'Knocks', 'Damage', 'Matches', 'Avg survival']].concat(Object.keys(ix.p).map(id => { const s = tot[id] || { k: 0, kn: 0, dmg: 0, surv: 0, n: 0 }; return [U.tag(ix.p[id].t), ix.p[id].p.name, s.k, s.kn, Math.round(s.dmg), s.n, s.n ? U.mmss(s.surv / s.n) : '']; })));
    }
  };

  async function restore(file) {
    let d; try { d = JSON.parse(await file.text()); } catch (e) { return alert('Fayl o\'qilmadi'); }
    if (!d || !d.config || !d.history) return alert('Bu zaxira fayli emas');
    if (!confirm('Hozirgi BARCHA ma\'lumotlar shu fayldagi bilan almashtiriladi. Davom etilsinmi?')) return;
    applyBackup(d); alert('Tiklandi');
  }
  function applyBackup(d) {
    cfg = U.normConfig(d.config); maps = U.normMaps(d.maps);
    const bm = U.normHist(U.clone(d.history)).matches;
    saveCfg(); saveMaps(); histAct(h => { toTrash(h, h.matches); h.matches = U.clone(bm); });
    const L = U.normLive(d.live); undo = [];
    L.show.pilot = null;
    act(() => { live = U.clone(L); }, true);
  }

  /* ---------- automatic local snapshots (last 10 of the match state + results), restorable from Settings ---------- */
  const SNAP_KEY = () => `pgo:${Store.room}:snaps`;
  const snapList = () => { try { return JSON.parse(localStorage.getItem(SNAP_KEY()) || '[]'); } catch (e) { return []; } };
  let snapLast = '';
  function snapTake(force) {
    if (!ready) return;
    const body = JSON.stringify({ live, matches: hist.matches });
    if (body === snapLast && !force) return;
    snapLast = body;
    const L = snapList(); L.unshift({ at: Date.now(), live: U.clone(live), matches: U.clone(hist.matches), n: hist.matches.length });
    while (L.length > 10) L.pop();
    try { localStorage.setItem(SNAP_KEY(), JSON.stringify(L)); } catch (e) { L.length = Math.min(L.length, 3); try { localStorage.setItem(SNAP_KEY(), JSON.stringify(L)); } catch (e2) { /* storage full */ } }
  }
  setInterval(() => snapTake(false), 60000);
  window.addEventListener('beforeunload', () => snapTake(false));
  function snapRestore(i) {
    const x = snapList()[i]; if (!x) return;
    if (!confirm(new Date(x.at).toLocaleTimeString() + ' dagi holatga qaytarilsinmi? (hozirgi match va natijalar almashadi)')) return;
    snapTake(true);                                   // keep the state we are leaving, too
    const bm = U.normHist({ matches: U.clone(x.matches) }).matches;
    histAct(h => { toTrash(h, h.matches); h.matches = U.clone(bm); });
    undo = []; act(() => { live = U.clone(U.normLive(x.live)); }, true);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (el && A[el.dataset.a]) { if (el.closest('summary')) e.preventDefault(); A[el.dataset.a](el.dataset); return; }
    const box = e.target.closest('#mapbox');
    if (box && ui.routeMode && curMap() && curMap().img) {            // flight path: two clicks
      const r = box.getBoundingClientRect(), m = curMap(), pt = [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)];
      if (ui.routeMode === 1) { m.route = [pt, pt]; ui.routeMode = 2; } else { m.route = [m.route[0], pt]; ui.routeMode = 0; saveMaps(); }
      render(); return;
    }
    if (box && ui.mapTeam && curMap() && curMap().img) {            // place the armed team on the map
      const r = box.getBoundingClientRect(), m = curMap();
      m.drops[ui.mapTeam] = [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)];
      const rest = gridTeams().filter(t => t.players.length && !m.drops[t.id]);
      ui.mapTeam = rest.length ? rest[0].id : '';
      saveMaps(); render();
    }
  });
  document.addEventListener('input', e => {
    const el = e.target, d = el.dataset;
    if (el.id === 'filter') { filter = el.value; $('#grid').innerHTML = gridHtml(); }
    else if (d.u) ui[d.u] = el.value;
    else if (d.mu === 'vol') { const b = el.parentNode.querySelector('b'); if (b) b.textContent = el.value + '%'; }
    else if (d.g === 'rankTop') { const b = el.parentNode.querySelector('.rkv'); if (b) b.textContent = el.value + ' px'; }
    else if (d.cam) { clearTimeout(camT); const k = d.cam, v = el.value; camT = setTimeout(() => saveCam(k, v), 450); }   // saved while typing: leaving the field then changes nothing
  });
  let camT = 0;
  function saveCam(k, raw) {
    clearTimeout(camT);
    const v = raw.toUpperCase().slice(0, 40); if ((live.show.cam || {})[k] === v) return;
    act(() => { live.show.cam = Object.assign({}, live.show.cam, { [k]: v }); });
  }
  document.addEventListener('change', async e => {
    const el = e.target, d = el.dataset;
    if (d.psel) { sel = el.value || null; render(); return; }
    if (d.c === 'music') { const fs = [...el.files]; el.value = ''; if (fs.length) uploadMusic(fs); return; }
    if (d.c === 'tfiles') { const fs = [...el.files]; el.value = ''; if (fs.length) importFiles(fs); return; }
    if (d.c === 'restore') { if (el.files[0]) restore(el.files[0]); el.value = ''; return; }
    if (d.sd) {
      const g = cfg.sched.find(x => x.id === d.id); if (!g) return;
      if (d.sd === 'at') { const t = new Date(el.value).getTime(); if (!t) return render(); g.at = t; } else g[d.sd] = el.value.trim();
      saveCfg(); if (d.sd === 'at') { el.blur(); render(); } return;
    }
    if (d.mb && myBrand) { myBrand[d.mb] = d.mb === 'on' ? el.checked : d.mb === 'name' ? el.value.slice(0, 40) : el.value; saveMyBrand(); render(); return; }
    if (d.c === 'mybrand') { const f = el.files[0]; if (!f || !myBrand) return; const src = await readImage(f, 360, .86); if (!src) return alert('Rasm o\'qilmadi'); myBrand.logo = src; saveMyBrand(); render(); return; }
    if (d.c) { // image uploads
      const f = el.files[0]; if (!f) return;
      const src = await readImage(f, d.c === 'char' ? 760 : d.c === 'bg' ? 1920 : d.c === 'mapimg' ? 1100 : d.c === 'mascot' ? 500 : d.c === 'sponsor' || d.c === 'slogo' || d.c === 'slogo2' ? 360 : d.c === 'pphoto' ? 400 : 200, d.c === 'mapimg' || d.c === 'bg' ? .86 : .82);
      if (!src) return alert('Rasm o\'qilmadi');
      if (d.c === 'mapimg') { maps.list.find(m => m.id === d.id).img = src; saveMaps(); render(); return; }
      if (d.c === 'tlogo') ix.t[d.id].logo = src;
      else if (d.c === 'pphoto') ix.p[d.id].p.photo = src;
      else if (d.c === 'logo') cfg.logo = src;
      else if (d.c === 'sponsor') cfg.sponsors.push(src);
      else if (d.c === 'bg') cfg.bg = src;
      else if (d.c === 'mascot') cfg.mascot = src;
      else if (d.c === 'slogo' || d.c === 'slogo2') { const s = cfg.streamers.find(x => x.id === d.id); if (s) s[d.c === 'slogo' ? 'logo' : 'logo2'] = src; }
      else if (d.c === 'char') { while (cfg.chars.length < 4) cfg.chars.push(''); cfg.chars[+d.id] = src; }
      saveCfg(); render();
    } else if (d.t) { ix.t[d.id][d.t] = d.t === 'name' ? el.value : d.t === 'tag' ? el.value.toUpperCase() : el.value.toLowerCase(); saveCfg(); }
    else if (d.p) { ix.p[d.id].p.name = el.value; saveCfg(); }
    else if (d.m) { curMap()[d.m] = el.value.toUpperCase(); saveMaps(); }
    else if (d.sn) { cfg.stages.find(s => s.id === d.sn).name = el.value.toUpperCase(); saveCfg(); }
    else if (d.st) {
      const s = cfg.stages.find(x => x.id === d.id);
      if (!s.teams) s.teams = cfg.teams.map(t => t.id);
      s.teams = s.teams.filter(id => id !== d.st); if (el.checked) s.teams.push(d.st);
      saveCfg();
    }
    else if (d.l) { const k = d.l, v = k === 'matchNo' ? Math.max(1, +el.value || 1) : el.value.toUpperCase(); act(() => { live[k] = v; }); }
    else if (d.place) { const id = d.place, v = +el.value; act(() => { const r = live.teams[id] || (live.teams[id] = {}); if (v > 0) { r.place = v; r.m = 1; } else { delete r.place; delete r.m; } }); }
    else if (d.mu === 'vol') { const v = +el.value; act(() => { live.show.music = Object.assign({}, live.show.music, { vol: v }); }); }
    else if (d.cam) saveCam(d.cam, el.value);
    else if (d.le) { const id = d.le, na = el.value || null; ui.logEd = ''; el.blur(); logFix(id, na); }
    else if (d.sk) { const s = cfg.streamers.find(x => x.id === d.id); if (s) { s[d.sk] = el.value; saveCfg(); } }
    else if (d.mm) { cfg.musicMap[d.mm] = el.value; saveCfg(); render(); }
    else if (d.cs) { const [i, k] = d.cs.split(':'); cfg.casters[+i][k] = el.value.toUpperCase().slice(0, 40); saveCfg(); }
    else if (d.sp) { cfg.sp = Object.assign({ a: '', b: '' }, cfg.sp, { [d.sp]: el.value }); saveCfg(); }
    else if (d.cd) { const [id, k] = d.cd.split(':'), c = cfg.cards.find(x => x.id === id); if (c) { c[k] = k === 'rows' ? el.value : el.value.slice(0, 120); saveCfg(); } }
    else if (d.dmg) { const id = d.dmg, v = +el.value || 0; act(() => { P(id).dmg = v; }); }
    else if (d.g) {
      const k = d.g;
      if (k === 'place') cfg.points.place = el.value.split(',').map(s => +s.trim() || 0);
      else if (k === 'kill') cfg.points.kill = +el.value || 0;
      else if (k === 'mpOn') cfg.matchPoint.on = el.checked;
      else if (k === 'mvpCard') cfg.auto.mvpCard = el.checked;
      else if (k === 'records') cfg.auto.records = el.checked;
      else if (k === 'predict') cfg.predict = el.checked;
      else if (k === 'archive') cfg.archive = el.checked;
      else if (k === 'theme') cfg.theme = U.theme(el.value);
      else if (k === 'bpos') cfg.brand.pos = el.value;
      else if (k === 'bsize') cfg.brand.size = el.value;
      else if (k === 'bname') cfg.brand.name = el.checked;
      else if (k === 'twoCol') cfg.layout.twoCol = el.checked;
      else if (k === 'rankTop') cfg.layout.rankTop = Math.max(100, Math.min(520, +el.value || 270));
      else if (k === 'mpTarget') cfg.matchPoint.target = Math.max(1, +el.value || 1);
      else if (k === 'teamElim' || k === 'stealer' || k === 'firstBlood') cfg.auto[k] = el.checked;
      else if (k === 'rampage' || k === 'domination') cfg.auto[k] = +el.value || 0;
      else if (k === 'zoneShowAt') cfg.zoneShowAt = Math.max(1, +el.value || 10);
      else cfg[k] = k === 'accent' ? el.value : el.value.toUpperCase();
      saveCfg();
    }
  });

  /* Keyboard: two digits = team, one digit = player, then A / K / N (works on any keyboard layout) */
  function pickByNumber() {
    const t = gridTeams()[+kb.slice(0, 2) - 1], p = t && t.players[+kb[2] - 1];
    cur = p ? p.id : null; kb = '';
  }
  document.addEventListener('keydown', e => {
    if (!started) return;                                          // the tournaments page has no match to control
    const a = document.activeElement, typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName);
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !typing) { e.preventDefault(); undoLast(); return; }
    if (e.key === 'Escape') { if (typing) a.blur(); sel = null; cur = null; kb = ''; render(); return; }
    if (typing || tab !== 'live' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && !e.repeat && !MOB) { e.preventDefault(); flowNext(); return; }
    if (!cur && !kb) { const hk = { KeyR: 'ranking', KeyB: 'lower', KeyW: 'wwcd' }[e.code]; if (hk) { e.preventDefault(); A.show({ v: hk }); return; } }
    const dg = /^(Digit|Numpad)(\d)$/.exec(e.code);
    if (dg) { kb += dg[2]; cur = null; if (kb.length === 3) pickByNumber(); e.preventDefault(); render(); return; }
    if (e.code === 'Backspace') { kb = ''; cur = null; e.preventDefault(); render(); return; }
    if (!cur) return;
    const c = cur;
    if (e.code === 'KeyA' || e.code === 'Enter' || e.code === 'NumpadEnter') { sel = c; cur = null; e.preventDefault(); render(); }
    else if (e.code === 'KeyK') { cur = null; e.preventDefault(); kill(c); }
    else if (e.code === 'KeyN') { cur = null; e.preventDefault(); knock(c); }
  });
  setInterval(() => {
    const r = U.liveRanking(cfg, live);
    const pl = r.reduce((n, x) => n + x.alive, 0), tm = r.filter(x => !x.out).length;
    const dead = Object.values(live.players).filter(p => p.st === 'd').length + live.log.filter(e => e.k === 'resp').length, sk = Object.values(live.players).reduce((n, p) => n + (p.k || 0), 0), w = $('#warn');
    if (w) { w.hidden = sk <= dead; w.textContent = `⚠ Kill (${sk}) o'limdan (${dead}) ko'p — qayta sanang`; }
    $('#clock').innerHTML = `<small>Tirik</small> ${pl} <small>Jamoa</small> ${tm} <small>Vaqt</small> ${U.mmss(elapsed())}`;
  }, 500);

  /* ---------- boot ---------- */
  Store.onStatus((s, msg) => {
    const el = $('#status');
    el.className = 'st ' + s;
    el.textContent = s === 'ok' ? '● Ulangan' : s === 'local' ? '● Lokal rejim' : '● ' + (msg || 'Xato');
  });
  window.addEventListener('offline', () => { const el = $('#status'); el.className = 'st error'; el.textContent = '● Internet yo\'q — o\'zgarishlar saqlanib turadi'; });
  window.addEventListener('online', () => { const el = $('#status'); el.className = 'st ok'; el.textContent = '● Qayta ulandi — yuborilyapti'; });
  /* the attacker bar sticks right under the header, whatever its height is on this screen */
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--hh', $('header').offsetHeight + 'px')).observe($('header'));
  Store.on('config', d => { if (started && d._w !== me) { cfg = U.normConfig(d); ix = U.index(cfg); render(); } });
  Store.on('history', d => { if (started && d._w !== me && (d._s || 0) >= (hist._s || 0)) { hist = U.normHist(d); render(); } });
  Store.on('maps', d => { if (started && d._w !== me) { maps = U.normMaps(d); render(); } });
  Store.on('live', d => {
    if (!started) return;
    if ((d._s || 0) <= (server._s || 0)) return;                 // our own write coming back, or something older
    server = U.normLive(d);
    if (!pumping && !queue.length) { live = U.normLive(U.clone(server)); render(); }
  });

  async function start() {
    started = true;
    // every document must really be read: an empty screen after a network error would later be saved over real data
    let rs;
    for (let i = 0; ; i++) {
      rs = await Promise.all(['config', 'live', 'history', 'maps'].map(k => Store.loadStrict(k)));
      if (rs.every(r => r.ok)) break;
      $('#main').innerHTML = `<div class="box"><h3>Ma'lumotlar yuklanmadi</h3><p class="hint">Internet aloqasini tekshiring — qayta urinilmoqda (${i + 1})…</p></div>`;
      await wait(2500);
    }
    const [c, l, h, m] = rs.map(r => r.data);
    cfg = U.normConfig(c); ix = U.index(cfg); hist = U.normHist(h); maps = U.normMaps(m);
    server = U.normLive(l); live = U.normLive(U.clone(server));
    ready = true; $('#main').innerHTML = '';
    if (!cfg.teams.length) tab = 'teams';
    else Store.set('pub', U.publicConfig(cfg));               // keep the public standings page in sync
    Store.presence(me, 'admin', n => {
      const was = ui.obs, mine = (n.by || {})[myKey()] || 0;
      ui.obs = { overlay: n.overlay, mine };
      if (!was || !was.overlay !== !n.overlay || !was.mine !== !mine) { const a = document.activeElement; if (!(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) && (PULT || tab === 'new')) setTimeout(render); }
      const w = $('#who'); w.hidden = n.admin < 2; w.textContent = '👥 ' + n.admin + ' admin';
      const o = $('#obs'); o.hidden = false; o.className = 'st ' + (n.overlay ? 'ok' : 'err');
      o.textContent = n.overlay ? '🟢 OBS ulangan' + (n.overlay > 1 ? ' ×' + n.overlay : '') : '🔴 OBS ulanmagan';
      o.title = n.overlay ? `Overlay hozir ${n.overlay} joyda ochiq (OBS yoki brauzer)` : 'OBS\'dagi overlay sahifasi ochiq emas yoki internetdan uzilgan';
    });
    render();
    hashImport(); loadForms();
  }
  /* ---------- tournaments page (owner: all tournaments + their admins; admin: own tournaments) ---------- */
  const base = location.href.replace(/admin\.html.*$/, '');
  const RL = { admin: '🛠 Admin', streamer: '🎮 Strimer' };
  /* who is in a tournament; the owner adds admins and streamers, a tournament admin adds / removes streamers */
  function membersHtml(r, list) {
    const owner = !!(ME && ME.owner), adm = owner || (list || []).some(m => m.email === (ME && ME.email) && m.role === 'admin');
    const rows = (list || []).map(m => { const may = owner || (adm && m.role === 'streamer');
      return `<div class="mrow"><div class="mwho"><b>${esc(U.loginName(m.email))}</b><span class="rtag ${m.role}">${RL[m.role] || esc(m.role)}</span></div><div class="row">${m.role === 'streamer' ? `<button data-a="copy" data-v="${esc(streamerUrl(r, m.email))}" title="Shu strimerning OBS havolasi (o'z logosi bilan)">📺 OBS</button>` : ''}${may ? `<button data-a="roomPw" data-r="${esc(r)}" data-v="${esc(m.email)}" title="Yangi parol berish">🔑 Parol</button><button class="dng" data-a="roomDelAdmin" data-r="${esc(r)}" data-v="${esc(m.email)}" title="Turnirdan chiqarish">✕</button>` : ''}</div></div>`; }).join('') || '<p class="hint">Hali hech kim qo\'shilmagan — faqat siz boshqarasiz.</p>';
    return rows + (adm ? `<div class="madd"><input type="text" autocapitalize="none" spellcheck="false" data-ra="${esc(r)}" placeholder="Login, masalan: jonibek.benayev" value="${esc(ui.add[r] || '')}" autocomplete="off"><input type="text" data-rp="${esc(r)}" placeholder="Parol (kamida 6 belgi)" value="${esc((ui.pw || {})[r] || '')}" autocomplete="off">
      <div class="row">${owner ? `<button data-a="roomAddAdmin" data-r="${esc(r)}" data-role="admin">+ Admin</button>` : ''}<button class="pri" data-a="roomAddAdmin" data-r="${esc(r)}" data-role="streamer">+ Strimer</button></div></div>
      <p class="hint">Har bir foydalanuvchiga o'z paroli. Login va parolni unga o'zingiz yuborasiz — u shu bilan admin sahifasidan kiradi.</p>` : '');
  }
  async function picker(msg) {
    document.body.classList.add('picking');
    $('#status').className = 'st ok'; $('#status').textContent = '● Ulangan';
    let list = [];
    try { list = ROOMS = await Store.rooms(); } catch (e) { msg = 'Turnirlar yuklanmadi: ' + e.message; }
    const members = await Promise.all(list.map(r => Store.roomAdmins(r.room)));
    const roleOf = i => ME.owner ? 'owner' : ((members[i] || []).find(m => m.email === ME.email) || {}).role || 'admin';
    $('#main').innerHTML = `<div class="pick"><div class="phd"><h2>Turnirlar</h2><span class="hint">${esc(U.loginName(ME.email))} · ${ME.owner ? '<b>asosiy admin</b>' : list.length && list.every((r, i) => roleOf(i) === 'streamer') ? 'strimer' : 'turnir admini'}</span><button data-a="logout">Chiqish</button></div>
      ${msg ? `<div class="box warn">${esc(msg)}</div>` : ''}
      ${ME.owner ? `<div class="box wnew"><div><b>Yangi turnir</b><span>Nomi, jamoalar, kartalar, mukofot va strimer: hammasi birma-bir so'raladi. Tayyor faylingiz bo'lsa, bir marta yuklaysiz.</span></div><button class="pri" data-a="roomSetup">+ Yangi turnir ochish</button>
        <details><summary>Tez ochish (faqat nom yoki nusxa)</summary><div class="row"><input data-u="newRoom" placeholder="Turnir nomi, masalan: ASADBEK SCRIMS" value="${esc(ui.newRoom)}"><button class="pri" data-a="roomNew">+ Ochish</button></div>
        ${list.length ? `<label>Avvalgi turnirdan nusxa olish<select data-u="copyRoom"><option value="">Yo'q, bo'sh turnir</option>${list.slice().reverse().map(r => `<option value="${esc(r.room)}" ${ui.copyRoom === r.room ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label><p class="hint">Nusxada jamoalar, o'yinchilar, logolar, homiylar, xaritalar va sozlamalar o'tadi. Natijalar, o'yin sanalari va strimerlar o'tmaydi.</p>` : ''}
        <p class="hint">Har bir turnirning jamoalari, natijalari, OBS havolasi va jadval sahifasi alohida — boshqa turnirlar bilan aralashmaydi.</p></details></div>` : ''}
      ${!list.length ? `<div class="box"><p>${ME.owner ? 'Hali turnir yo\'q. Yuqoridagi tugma bilan yangisini oching.' : 'Sizga hali turnir biriktirilmagan. Asosiy admin sizning loginingizni (<b>' + esc(U.loginName(ME.email)) + '</b>) turnirga qo\'shishi kerak, keyin sahifani yangilang.'}</p></div>` : ''}
      <div class="rooms">${list.map((r, i) => { const role = roleOf(i), obsUrl = role === 'streamer' ? streamerUrl(r.room, ME.email) : base + 'overlay.html?room=' + encodeURIComponent(r.room), href = 'admin.html?room=' + encodeURIComponent(r.room);
        if (role === 'streamer') return `<div class="box room"><div class="rhd"><b>${esc(r.name)}</b><span class="rtag streamer">🎮 Strimer</span></div>
          <div class="row"><a class="btn pri" href="${href}&p=1" style="flex:1;text-align:center">🎮 Pultni ochish →</a></div>
          <h3>📺 OBS havolasi</h3><div class="row"><input readonly onclick="this.select()" style="flex:1" value="${esc(obsUrl)}"><button data-a="copy" data-v="${esc(obsUrl)}">📋</button></div>
          <p class="hint">OBS → Sources → + → <b>Browser</b>. URL ga shu havolani qo'ying, o'lchami <b>1920 × 1080</b>.</p></div>`;
        return `<div class="box room"><div class="rhd"><b>${esc(r.name)}</b><code>${esc(r.room)}</code></div>
        <div class="row rgo"><a class="btn pri" href="${href}${QS.has('m') ? '&m=' + encodeURIComponent(QS.get('m')) : ''}">Boshqarish →</a>
          <a class="btn" href="${href}&p=1">🎮 Pult</a>
          <button data-a="copy" data-v="${esc(obsUrl)}">OBS havolasi</button>
          <button data-a="copy" data-v="${esc(base + 'table.html?room=' + encodeURIComponent(r.room))}">Jadval havolasi</button></div>
        <h3>Jamoa (admin va strimerlar)</h3>${membersHtml(r.room, members[i])}
        ${ME.owner ? `<div class="row"><button data-a="roomRename" data-r="${esc(r.room)}" data-v="${esc(r.name)}">Nomini o'zgartirish</button><button class="dng" data-a="roomDel" data-r="${esc(r.room)}" data-v="${esc(r.name)}">Turnirni o'chirish</button></div>` : ''}</div>`; }).join('')}</div></div>`;
  }
  /* a new tournament that starts with the teams and the look of an earlier one; results, dates and uploaded music stay behind */
  function copyOf(c, name) {
    c = U.normConfig(U.clone(c));
    const own = new Set(c.music.map(m => m.id));                     // uploaded tracks are files of the old tournament
    Object.assign(c, { title: name.trim().toUpperCase(), stages: [{ id: 'main', name: 'GRAND FINALS', teams: null }], stageId: 'main', stage: 'GRAND FINALS', sched: [], archive: false, music: [] });
    Object.keys(c.musicMap).forEach(k => { if (own.has(c.musicMap[k])) c.musicMap[k] = U.DEF_MUSIC_MAP[k] || ''; });
    return c;
  }
  async function copyRoom(from, to, name) {
    const [c, m] = await Promise.all([Store.roomDoc(from, 'config'), Store.roomDoc(from, 'maps')]);
    if (!c) return 'Tanlangan turnir bo\'sh ekan, nusxa olinmadi. Yangi turnir bo\'sh ochildi.';
    const n = copyOf(c, name);
    await Store.setRoomDoc(to, 'config', n);
    if (m) await Store.setRoomDoc(to, 'maps', m);
    await Store.setRoomDoc(to, 'pub', U.publicConfig(n));
    return `Turnir ochildi: ${n.teams.length} ta jamoa va sozlamalar ko'chirildi.`;
  }
  AdminAPI.copyOf = copyOf;
  Object.assign(A, {
    roomSetup() { Setup.open($('#main'), { rooms: ROOMS || [], base, image: readImage, copyOf, streamerUrl, download, close: () => picker() }); },
    async roomNew() { const n = ui.newRoom.trim(); if (!n) return; const r = await Store.createRoom(n); if (r.error) return alert(r.error);
      const from = ui.copyRoom; ui.newRoom = ''; ui.copyRoom = '';
      let msg = '';
      if (from) try { msg = await copyRoom(from, r.room, n); } catch (e) { msg = 'Turnir ochildi, lekin nusxa olinmadi: ' + (e.message || e); }
      picker(msg);
    },
    async roomRename(d) { const n = prompt('Yangi nom', d.v); if (!n) return; const err = await Store.renameRoom(d.r, n); if (err) return alert(err); picker(); },
    async roomDel(d) {
      if (prompt(`"${d.v}" turniri va uning BARCHA ma'lumotlari (jamoalar, natijalar, xaritalar) o'chiriladi.\nTasdiqlash uchun turnir nomini yozing:`) !== d.v) return;
      const err = await Store.deleteRoom(d.r); if (err) return alert(err); picker();
    },
    async roomAddAdmin(d) {
      ui.pw = ui.pw || {};
      const e = (ui.add[d.r] || '').trim(), pw = (ui.pw[d.r] || '').trim();
      if (!e) return alert('Avval loginni yozing'); if (pw.length < 6) return alert('Parol kamida 6 belgi bo\'lsin');
      const err = await Store.addRoomAdmin(d.r, e, d.role, pw); if (err) return alert(err);
      ui.add[d.r] = ''; ui.pw[d.r] = '';
      const link = location.href.replace(/admin\.html.*$/, '') + 'admin.html';
      const msg = `Kirish: ${link}\nLogin: ${U.loginName(U.loginEmail(e))}\nParol: ${pw}${d.role === 'streamer' ? `\nOBS havolasi: ${streamerUrl(d.r, U.loginEmail(e))}` : ''}`;
      try { await navigator.clipboard.writeText(msg); } catch (x) { /* not allowed: shown below */ }
      alert(`${d.role === 'streamer' ? 'Strimer' : 'Admin'} qo'shildi. Unga yuboring (nusxalandi):\n\n${msg}`);
      membersChanged();
    },
    async roomPw(d) {
      const pw = prompt(`${U.loginName(d.v)} uchun yangi parol (kamida 6 belgi):`, ''); if (pw === null) return;
      if (pw.trim().length < 6) return alert('Parol kamida 6 belgi bo\'lsin');
      const err = await Store.setMemberPassword(d.r, d.v, pw.trim()); if (err) return alert(err);
      alert(`Parol o'zgardi.\nLogin: ${U.loginName(d.v)}\nParol: ${pw.trim()}`);
    },
    async roomDelAdmin(d) { if (!confirm(U.loginName(d.v) + ' bu turnirdan olib tashlansinmi?')) return; const err = await Store.delRoomAdmin(d.r, d.v); if (err) return alert(err); membersChanged(); }
  });
  document.addEventListener('input', e => { if (e.target.dataset.ra) ui.add[e.target.dataset.ra] = e.target.value; if (e.target.dataset.rp) (ui.pw = ui.pw || {})[e.target.dataset.rp] = e.target.value; });
  async function membersChanged() { if (started) { ui.admins = await Store.roomAdmins(Store.room); render(); } else picker(); }

  /* demo.html drives its hidden panel through this: screens and "finish match" (only with ?demo=1, never on a real tournament) */
  if (QS.get('demo') === '1') window.DemoAPI = {
    scene(d, t1, t2) { ui.team = t1 || ''; ui.team2 = t2 || ''; A.scene(d); },
    finish() {                                       // made-up damage, so the result screens do not show 0
      act(() => { for (const id in ix.p) { const p = P(id); p.dmg = (p.k || 0) * 105 + (p.kn || 0) * 45 + 40; } });
      return finish('pilot');
    }
  };

  /* after signing in: pick a tournament, or open the one in the address */
  async function enter() {
    ME = await Store.me();
    if (!ME) return location.reload();
    if (Store.mode !== 'supabase') return start();
    let list = [];
    try { list = ROOMS = await Store.rooms(); } catch (e) { return picker('Turnirlar yuklanmadi: ' + e.message); }
    if (!Store.roomParam) return picker();
    const r = list.find(x => x.room === Store.roomParam);
    if (!r) return picker('Bu turnirga ruxsatingiz yo\'q yoki u o\'chirilgan: ' + Store.roomParam);
    ROLE = ME.owner ? 'owner' : ((await Store.roomAdmins(r.room)).find(m => m.email === ME.email) || {}).role || 'admin';
    if (ROLE === 'streamer') {
      if (!PULT) return location.replace('admin.html?room=' + encodeURIComponent(r.room) + '&p=1');   // a streamer only gets the remote
      document.body.classList.add('strm');
    }
    if (ROLE === 'streamer') loadMyBrand();
    $('#roomsBtn').hidden = false; $('#roomName').textContent = r.name; document.title = r.name + ' — Admin';
    await Store.init();
    start();
  }
  (async () => {
    if (Store.mode === 'supabase') Store.connect(); else await Store.init();   // realtime only after access to the tournament is confirmed
    if (!(await Store.user())) {
      $('#login').hidden = false;
      $('#loginForm').addEventListener('submit', async e => {
        e.preventDefault();
        const f = e.target, err = await Store.signIn(f.email.value, f.password.value);
        if (err) { $('#loginErr').textContent = /invalid login/i.test(err) ? 'Login yoki parol noto\'g\'ri. Login va parolni turnir admini beradi.' : err; return; }
        $('#login').hidden = true; enter();
      });
    } else enter();
  })();
})();
