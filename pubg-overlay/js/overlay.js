/* OBS browser source: renders everything from the shared state */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  let cfg = U.defConfig(), live = U.defLive(1), hist = U.normHist(), maps = U.normMaps(), ix = U.index(cfg);
  const H = () => U.stageHist(cfg, hist);          // finished matches of the current stage
  let lastLive = '', lastHist = '', seen = null, booted = false;
  const popQ = [], elimQ = [];
  let popBusy = false, elimBusy = false, zoneId = null, zoneEnd = 0, zoneLen = 0, sceneKey = '', infoId = null, infoEnd = 0;
  const rows = {}; let prevElims = {};

  if (q.has('preview')) document.body.classList.add('preview');
  const MUTE = q.has('mute');                                     // the preview inside the remote: no sound at all
  const SKEY = (q.get('s') || '').toLowerCase().replace(/[^a-z0-9._-]/g, '');   // this streamer's own logo + name (brand:<login>)
  /* the 1920x1080 picture is scaled to fit the browser source and centred, so a source of another
     shape (1920x1200, 1280x1024 …) still shows everything instead of sticking to the top-left corner */
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $('stage').style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  /* Only touch the DOM when the markup really changed: no image flicker, animations keep running */
  function setHtml(el, html) {
    if (el.__h === html) return false;
    el.__h = html; el.innerHTML = html;
    return true;
  }
  const img = (src, cls) => src ? `<img class="${cls || ''}" src="${esc(src)}" alt="">` : '';
  const flag = (t, cls) => { const u = U.flagUrl(t.flag); return u ? `<img class="${cls || 'fl'}" src="${u}" alt="" onerror="this.style.visibility='hidden'">` : ''; };
  const logo = (t, cls) => t.logo ? img(t.logo, cls || 'lg') : `<div class="nolg ${cls || ''}">${esc((U.tag(t) || '?').slice(0, 4))}</div>`;
  /* Liquid band behind a bar: glossy body + drips that stretch and let a drop fall now and then.
     Positions come from the key, so the same bar always drips in the same places (no flicker on re-render). */
  function drips(key, n) {
    if (winter()) { let h = 7; for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) % 997; return `<span class="ice" style="--o:${h % 160}px"></span>`; }
    let h = 2166136261;
    for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => (h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296;
    let s = '';
    for (let k = 0; k < n; k++) {
      const x = 7 + (86 / n) * (k + .15 + rnd() * .7);
      s += `<i style="left:${x.toFixed(1)}%;--w:${(13 + rnd() * 10).toFixed(0)}px;--h:${(18 + rnd() * 26).toFixed(0)}px;--d:${(2.4 + rnd() * 2.6).toFixed(1)}s;--o:${(-rnd() * 4).toFixed(1)}s"></i>`;
    }
    return `<span class="lb">${s}</span>`;
  }
  const pips = pl => `<div class="pips">${pl.map(p => `<i class="${p.st === 'd' ? '' : p.st === 'k' ? 'k' : 'a'}"></i>`).join('')}</div>`;

  /* Accent colour and the shades derived from it (computed here so old OBS browsers need no modern CSS) */
  const theme = () => U.theme(q.get('theme') || cfg.theme), winter = () => theme() === 'winter';
  const ACC = { red: 'd0142c', winter: '2a78c8', gold: 'b98014', neon: 'b81fb0' };
  function applyTheme() {
    U.setTheme(theme());
    const hex = ACC[theme()] || ACC.red;                      // every theme has its own colour, so nothing foreign gets into it
    const n = parseInt(hex, 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const mix = k => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
    const lite = k => `rgb(${Math.round(r + (255 - r) * k)},${Math.round(g + (255 - g) * k)},${Math.round(b + (255 - b) * k)})`;
    const st = document.documentElement.style;
    st.setProperty('--acc', mix(1)); st.setProperty('--acc-l', lite(.28));
    st.setProperty('--acc-d', mix(.62)); st.setProperty('--acc-dd', mix(.3)); st.setProperty('--acc-k', mix(.16));
    st.setProperty('--acc-a', `rgba(${r},${g},${b},.3)`); st.setProperty('--acc-a2', `rgba(${r},${g},${b},.14)`);
    st.setProperty('--l1', lite(.28)); st.setProperty('--l2', mix(1)); st.setProperty('--l3', mix(.5));
    st.setProperty('--rank-top', (cfg.layout ? cfg.layout.rankTop : 270) + 'px');
  }

  /* ---------- sound effects (only when the admin switched them on) ---------- */
  let ac = null;
  window.__sfx = [];
  function sfx(kind) {
    if (MUTE) return;
    if (kind.startsWith('sk') ? live.show.skSound === false : !live.show.sound) return;     // streamer kill sounds have their own switch
    window.__sfx.push(kind);
    if (kind.startsWith('sk')) { SkFx.sound(kind); return; }                  // streamer kill sounds live in skfx.js
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + .02, out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
      const tone = (f0, f1, at, dur, type, vol) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
        g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + .02); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
        o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + dur + .05);
      };
      const noise = (at, dur, f0, f1, vol) => {
        const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
        g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
        src.connect(f); f.connect(g); g.connect(out); src.start(t + at);
      };
      if (kind === 'pop') { noise(0, .35, 400, 4000, .25); tone(523, 523, .12, .18, 'triangle', .3); tone(784, 784, .26, .32, 'triangle', .3); }
      else if (kind === 'elim') { tone(160, 45, 0, .6, 'sine', .7); noise(0, .25, 2000, 200, .3); tone(300, 150, .05, .35, 'sawtooth', .1); }
      else if (kind === 'champ') { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .14, .5, 'triangle', .3)); tone(1047, 1047, .56, 1.1, 'triangle', .32); noise(0, .7, 500, 6000, .14); }
      else if (kind === 'scene') noise(0, .5, 300, 3000, .2);
      else if (kind === 'tick') tone(880, 880, 0, .09, 'square', .1);
    } catch (e) { /* no audio available */ }
  }

  /* ---------- ranking ---------- */
  function renderRank() {
    const el = $('rank');
    const list = U.liveRanking(cfg, live);
    el.classList.toggle('hide', !live.show.ranking || !list.length || !!live.show.scene);
    if (!list.length) return;
    if (!el.firstChild) el.innerHTML = '<div class="rk-lead lqb"></div><div class="rk-head"><span>#</span><span>TEAM</span><span>ALIVE</span><span>ELIMS</span><span>PTS</span></div><div class="rk-rows"></div><div class="rk-foot"><span><i class="a"></i>ALIVE</span><span><i class="k"></i>KNOCKED</span><span><i></i>ELIMINATED</span></div>';
    const lead = list[0], rest = list.slice(1), MP = U.matchPoint(cfg, H());
    const base = {}; U.overall(cfg, H()).forEach(r => { base[r.t.id] = r.total; });          // points of finished matches
    const pts = r => (base[r.t.id] || 0) + U.placePts(cfg, r.place) + r.elims * (cfg.points.kill || 0);
    setHtml(el.querySelector('.rk-lead'),
      drips('lead' + lead.t.id, 4) + `<div class="bdg">#1${MP.mp[lead.t.id] ? ' · MP' : ''}</div>${logo(lead.t)}<div class="inf"><div class="tg">${flag(lead.t)}<span>${esc(U.tag(lead.t))}</span></div>${pips(lead.pl)}</div><div class="el"><b>${lead.elims}</b><small>ELIMS</small></div>`);
    // row height: as tall as fits between the chosen top and the bottom edge (the leader card, header and legend take ~175px)
    let top = cfg.layout ? cfg.layout.rankTop : 270;
    const cam = live.show.cam;                                      // a camera frame in the top-right corner pushes the ranking below it
    if (cam && cam.on && cam.pos === 'tr') top = Math.max(top, (CAM[cam.size] || CAM.m)[1] + 110);
    document.documentElement.style.setProperty('--rank-top', top + 'px');
    const rh = Math.max(16, Math.min(34, Math.floor((1050 - top - 175) / Math.max(1, rest.length))));
    el.style.setProperty('--rh', rh + 'px'); el.classList.toggle('many', rest.length > 18);
    const box = el.querySelector('.rk-rows');
    box.style.height = rest.length * rh + 'px';
    const keep = {};
    rest.forEach((r, i) => {
      let d = rows[r.t.id];
      if (!d) { d = rows[r.t.id] = document.createElement('div'); d.className = 'rk-row'; box.appendChild(d); }
      keep[r.t.id] = 1;
      d.style.top = i * rh + 'px';
      d.classList.toggle('out', r.out);
      d.classList.toggle('odd', i % 2 === 1);
      setHtml(d, `<span class="n">${i + 2}</span>${flag(r.t) || '<span></span>'}${r.t.logo ? img(r.t.logo, 'lg') : '<span></span>'}<span class="tg">${esc(U.tag(r.t))}${MP.mp[r.t.id] ? '<i class="mpt">MP</i>' : ''}</span>${pips(r.pl)}<span class="el">${r.elims}</span><span class="pt">${pts(r)}</span>`);
      if (prevElims[r.t.id] !== undefined && r.elims > prevElims[r.t.id]) { d.classList.remove('flash'); void d.offsetWidth; d.classList.add('flash'); }
    });
    Object.keys(rows).forEach(id => { if (!keep[id]) { rows[id].remove(); delete rows[id]; } });
    prevElims = {}; list.forEach(r => { prevElims[r.t.id] = r.elims; });
  }

  /* ---------- final teams ---------- */
  function renderWwcd() {
    const el = $('wwcd');
    const alive = U.liveRanking(cfg, live).filter(r => !r.out);
    const w = r => r.pl.reduce((s, p) => s + (p.st === 'a' ? 1 : p.st === 'k' ? .4 : 0), 0);
    const sum = alive.reduce((s, r) => s + w(r), 0) || 1;
    const list = alive.slice().sort((a, b) => w(b) - w(a) || b.elims - a.elims).slice(0, 5);
    el.classList.toggle('hide', !live.show.wwcd || !list.length || !!live.show.scene);
    setHtml(el, list.map(r => {
      const pc = w(r) / sum * 100;
      return `<div class="wc"><div class="top">${logo(r.t)}<div class="mid"><b>${esc(U.tag(r.t))}</b>${pips(r.pl)}</div>${flag(r.t)}</div><div class="bot"><i class="fill" style="width:${pc.toFixed(1)}%"></i><span>WWCD</span><b>${pc.toFixed(1)}%</b></div></div>`;
    }).join(''));
    // a camera in a top corner: the row stands beside it and gets smaller, instead of the camera lying on top of it
    const c = live.show.cam || {}, side = c.on ? { tl: 'left', tr: 'right' }[c.pos] : '', cw = side ? (CAM[c.size] || CAM.m)[0] + 100 : 0;
    el.style.left = el.style.right = el.style.zoom = '';
    if (side) { const n = list.length, box = el.firstElementChild, k = Math.min(1, (1920 - cw - 30) / (n * (box ? box.offsetWidth : 284) + (n - 1) * 34)); el.style.zoom = k.toFixed(3); el.style[side] = cw / k + 'px'; }
  }

  /* ---------- lower third ---------- */
  let spIdx = 0;
  function renderBase() {
    $('lower').classList.toggle('hide', !live.show.lower || !!live.show.scene);
    const sub = [cfg.stage, 'MATCH ' + live.matchNo, live.map].filter(Boolean).join(' · ');
    const changed = setHtml($('base'), `<div class="lg lqb">${drips('base', 3)}${cfg.logo ? img(cfg.logo) : ''}</div><div class="l"><b>${esc(cfg.title)}</b><span>${esc(sub)}</span></div>` +
      (cfg.sponsors.length ? `<div class="sp">${cfg.sponsors.map(s => `<img src="${esc(s)}">`).join('')}</div>` : ''));
    $('base').classList.toggle('nologo', !cfg.logo);
    if (changed) showSponsor();
  }
  function showSponsor() {
    const n = cfg.sponsors.length;
    document.querySelectorAll('#base .sp img').forEach((im, i) => im.classList.toggle('on', n > 0 && i === spIdx % n));
  }
  setInterval(() => { if (cfg.sponsors.length > 1) { spIdx++; showSponsor(); } }, 8000);
  /* roster: with more teams than fit on one page the overlay itself flips to the next 4 teams every 10 s */
  let rTick = 0, rKey = '', rSec = 0;
  setInterval(() => {
    const k = live.show.scene + ':' + (live.show.page || 0);
    if (k !== rKey) { rKey = k; rTick = 0; rSec = 0; return; }
    if (live.show.scene !== 'roster' || U.teams(cfg).length <= U.ROSTER_PER || ++rSec < 10) return;
    rSec = 0; rTick++; renderScene();
  }, 1000);

  function bannerHtml(b) {
    const pe = b.pid && ix.p[b.pid], t = pe ? pe.t : ix.t[b.tid];
    if (!t) return '';
    const name = pe ? pe.p.name : (t.name || U.tag(t));
    const ph = pe && U.photo(t, pe.p), pic = pe ? img(ph.src, 'photo' + (ph.def ? ' def' : '')) : logo(t, 'big');
    const L = {
      airdrop: ['AIRDROP', '<em>LOOTED</em>'],
      sharp: [`${esc(b.v)} <small>MTR</small>`, '<em>SHARPSHOOTER</em>', 1],
      damage: [`<em>${esc(b.v)}</em>`, 'DAMAGE'],
      rampage: ['RAMPAGE', `ELIMS <em>${esc(b.v)}</em>`],
      domination: ['DOMINATION', `ELIMS <em>${esc(b.v)}</em>`],
      stealer: ['ELIM', '<em>STEALER</em>'],
      firstblood: ['FIRST', '<em>BLOOD</em>'],
      record: ['TURNIR REKORDI', `<em>${esc(b.v)} KILL</em>`, 1],
      trecord: ['JAMOA REKORDI', `<em>${esc(b.v)} KILL</em>`, 1],
      streak: ['KETMA-KET', `<em>${esc(b.v)}-G'ALABA</em>`, 1],
      custom: [esc(b.l1), `<em>${esc(b.l2)}</em>`, Math.max((b.l1 || '').length, (b.l2 || '').length) > 9]
    }[b.type];
    if (!L) return '';
    return `<div class="bn"><div class="card"><div class="pic">${pic}</div><div class="tx ${L[2] ? 's' : ''}"><b>${L[0]}</b><b>${L[1]}</b></div></div>` +
      `<div class="nm lqb">${drips('nm' + name, 5)}${pe && t.logo ? img(t.logo, 'tl') : ''}<span class="tt">${esc(pe ? U.tag(t) : '')}</span><span class="nn">${esc(name)}</span>${flag(t)}</div></div>`;
  }
  function nextPop() {
    if (popBusy || !popQ.length) return;
    const b = popQ.shift();
    const html = Date.now() - b._in > 9000 ? '' : bannerHtml(b);   // too late to be relevant: skip
    if (!html) return nextPop();
    popBusy = true;
    const pop = $('pop');
    pop.innerHTML = html; pop.classList.add('on'); sfx('pop');
    if (winter()) { const sh = $('shatterfx'); sh.classList.remove('go'); void sh.offsetWidth; sh.classList.add('go'); }
    setTimeout(() => { pop.classList.remove('on'); setTimeout(() => { popBusy = false; nextPop(); }, 650); }, popQ.length ? 4200 : 6000);
  }
  function nextElim() {
    if (elimBusy || !elimQ.length) return;
    const b = elimQ.shift(), v = ix.t[b.tid], a = ix.t[b.by];
    if (!v || Date.now() - b._in > 9000) return nextElim();
    elimBusy = true;
    const el = $('telim');
    el.innerHTML = `<div class="te ${a ? '' : 'solo'}">${a ? `<div class="sd">${logo(a)}<span>${esc(U.tag(a))}</span></div>` : ''}<div class="mid lqb">${drips('te' + v.id, 5)}<b>ELIMINATED</b><span>${a ? '<i></i><i></i><i></i><i></i>' : (b.place ? 'FINISHED #' + esc(b.place) : '')}</span></div><div class="sd v">${logo(v)}<span>${esc(U.tag(v))}</span></div></div>`;
    el.classList.remove('hide'); sfx('elim');
    setTimeout(() => { el.classList.add('hide'); setTimeout(() => { elimBusy = false; nextElim(); }, 600); }, elimQ.length ? 3200 : 5000);
  }
  /* ---------- streamer kills: logos + count + sound (skfx.js) ---------- */
  function showSk(b) {
    const s = (cfg.streamers || []).find(x => x.id === b.sid);
    if (!s || live.show.scene) return;
    SkFx.show($('sk'), s, b, kind => sfx(kind));
  }
  /* ---------- MVP card: comes by itself when a match is saved ---------- */
  let mvpT = 0;
  function showMvpCard(b) {
    const e = ix.p[b.pid]; if (!e || live.show.scene) return;
    const el = $('mvpc'), ph = U.photo(e.t, e.p);
    el.innerHTML = `<div class="ph">${img(ph.src, ph.def ? 'def' : '')}</div><div class="in"><small>MATCH ${esc(b.no)} ▪ MVP</small><b>${esc(e.p.name)}</b>` +
      `<span>${e.t.logo ? img(e.t.logo) : ''}${esc(e.t.name || U.tag(e.t))}</span><div class="st"><u><b>${+b.k || 0}</b>ELIMS</u><u><b>${Math.round(+b.dmg || 0)}</b>DAMAGE</u><u><b>${+b.kn || 0}</b>KNOCKS</u></div></div>`;
    el.classList.remove('hide'); sfx('pop');
    clearTimeout(mvpT); mvpT = setTimeout(() => el.classList.add('hide'), 12000);
  }
  /* ---------- viewer poll: who wins? ---------- */
  let votes = {}, votesFor = '', votesBusy = false;
  function renderPoll() {
    const el = $('poll'), p = live.show.poll;
    if (!p || !p.show || live.show.scene) { el.classList.add('hide'); return; }
    if (votesFor !== p.id) { votesFor = p.id; votes = {}; readVotes(); }
    const total = Object.values(votes).reduce((a, b) => a + b, 0);
    // a small window with the top three; the whole list only while the admin / streamer has it switched on
    const all = !!p.all, list = U.teams(cfg).filter(t => all || votes[t.id]).sort((a, b) => (votes[b.id] || 0) - (votes[a.id] || 0)).slice(0, all ? 40 : 3);
    const row = (t, i) => { const pc = total ? Math.round(100 * (votes[t.id] || 0) / total) : 0;
      return `<div class="pr"><i style="width:${pc}%"></i><em>${i + 1}</em>${t.logo ? img(t.logo) : ''}<b>${esc(t.name || U.tag(t))}</b><span>${pc}%</span></div>`; };
    el.classList.toggle('all', all);
    setHtml(el, `<h3>KIM YUTADI?</h3>` + (list.length ? `<div class="pl" style="--r:${Math.ceil(list.length / 2)}">${list.map(row).join('')}</div>` : '<p>Hali ovoz yo\'q</p>') +
      `<small>${total} ta ovoz${p.open ? ' ▪ ovoz berish ochiq' : ' ▪ yopildi'}</small>`);
    el.classList.remove('hide');
  }
  async function readVotes() {
    const p = live.show.poll; if (!p || !p.show || votesBusy) return;
    votesBusy = true;
    const v = await Store.votes(p.id);
    votesBusy = false;
    if (v && votesFor === p.id) { votes = v; renderPoll(); }
  }
  setInterval(readVotes, 5000);
  function takeBanners() {
    const first = seen === null;
    if (first) seen = {};
    const fresh = live.banners.filter(b => !seen[b.id]);
    fresh.forEach(b => { seen[b.id] = 1; });
    // Old banners are never replayed: not after a (re)load, and not when a whole backlog
    // arrives at once after a lost connection. Nothing pops over a fullscreen scene either.
    const rare = [];                                                  // records and winning streaks are shown before the ordinary banners
    if (!first && fresh.length <= 5 && !live.show.scene) {
      fresh.forEach(b => { if (b.type === 'strimer') showSk(b); else if (b.type === 'mvpcard') showMvpCard(b); else if (/^(t?record|streak)$/.test(b.type)) rare.push(Object.assign({ _in: Date.now() + 6000 }, b)); else (b.type === 'teamelim' ? elimQ : popQ).push(Object.assign({ _in: Date.now() }, b)); });
    }
    // never fall far behind the game: keep only the newest few
    if (popQ.length > 3) popQ.splice(0, popQ.length - 3);
    popQ.unshift(...rare);
    if (elimQ.length > 3) elimQ.splice(0, elimQ.length - 3);
    if (live.show.scene) { popQ.length = 0; elimQ.length = 0; $('telim').classList.add('hide'); $('pop').classList.remove('on'); $('sk').classList.add('hide'); $('mvpc').classList.add('hide'); }
    nextPop(); nextElim();
  }

  /* ---------- zone ---------- */
  function takeZone() {
    const z = live.zone;
    if (!z) { zoneId = null; zoneEnd = 0; return; }
    if (z.id === zoneId) return;
    zoneId = z.id; zoneLen = z.sec;
    // A zone that arrives while we are running starts a local countdown, so a clock difference
    // between the admin PC and the OBS PC does not matter. Only after a reload do we trust timestamps.
    zoneEnd = booted ? Date.now() + z.sec * 1000 : z.at + z.sec * 1000;
  }
  /* Zone gauge: liquid inside the circle drains as the time runs out (built once, then only updated) */
  let lastTick = -1;
  const WAVE = 'M0 6 Q11.25 0 22.5 6 T45 6 T67.5 6 T90 6 T112.5 6 T135 6 T157.5 6 T180 6 V120 H0 Z';
  setInterval(() => {
    const el = $('zone'), left = Math.ceil((zoneEnd - Date.now()) / 1000);
    const showAt = Math.min(cfg.zoneShowAt || 10, zoneLen || 10);
    const on = zoneEnd && left > 0 && left <= showAt && !live.show.scene;
    el.classList.toggle('hide', !on);
    if (!on) { lastTick = -1; return; }
    if (!el.__built) {
      el.__built = true;
      el.innerHTML = `<div class="t"><span>CIRCLE</span><span>CLOSING IN</span></div><div class="c"><svg viewBox="0 0 90 90">
        <defs><clipPath id="zclip"><circle cx="45" cy="45" r="35"/></clipPath>
          <linearGradient id="zliq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc-l)"/><stop offset=".5" style="stop-color:var(--acc)"/><stop offset="1" style="stop-color:var(--acc-dd)"/></linearGradient></defs>
        <circle cx="45" cy="45" r="40" class="ring"/>
        <g clip-path="url(#zclip)"><rect width="90" height="90" class="glass"/>
          <g class="lvl"><path class="w2" d="${WAVE}"/><path class="w1" d="${WAVE}"/></g></g>
        <ellipse cx="36" cy="24" rx="18" ry="8" class="shine"/></svg><b></b></div>`;
    }
    if (left !== lastTick) {
      lastTick = left; if (left <= 3) sfx('tick');
      el.querySelector('.lvl').style.transform = `translateY(${(8 + 74 * (1 - left / showAt)).toFixed(1)}px)`;
      const b = el.querySelector('.c b'); b.textContent = left; b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
      el.classList.toggle('low', left <= 3);
    }
  }, 200);

  /* ---------- fullscreen scenes ---------- */
  /* Backdrop: the artwork plate. "rank" has the table panel painted in, "clean" is only the liquid frame.
     With an own background picture the panels are drawn in CSS instead (positions cannot be known). */
  let forceClean = false;
  const plate = () => !cfg.bg && !forceClean && !winter();
  function backdrop(kind) {
    const w = winter(), file = w ? (kind === 'wait' ? 'img/winter/bg-wait.webp' : 'img/winter/bg-blur2.webp') : U.artFile(theme(), 'bg-' + (kind === 'wait' ? 'clean' : kind));
    return `<div class="bg${w && kind !== 'wait' ? ' wblur' : ''}" style="background-image:url('${cfg.bg && !w ? esc(cfg.bg) : file}')"></div>`;
  }
  /* Tournament logo + name: position, size and name visibility are chosen in the admin settings */
  function brandHtml(where) {
    const B = cfg.brand, name = B.name && cfg.title;
    if (B.pos === 'none' || (!cfg.logo && !name)) return '';
    if ((where === 'bottom') !== (B.pos === 'bottom')) return '';
    return `<div class="brand b-${esc(B.pos)} s-${esc(B.size)} ${cfg.logo ? '' : 'noimg'}">${cfg.logo ? img(cfg.logo) : ''}${name ? `<span>${esc(cfg.title)}</span>` : ''}</div>`;
  }
  /* winter default: the samurai penguin is built from 5 layers (body, 2 arms, 2 feet) that swing while it walks */
  const samurai = cls => `<div class="mascot sam ${cls}">${['barm', 'bfoot', 'torso', 'ffoot', 'farm'].map(k => `<img class="sp ${k}" src="img/winter/sam-${k==='torso'?'body':k}.webp" alt="">`).join('')}</div>`;
  const mascot = () => cfg.mascot ? `<img class="mascot" src="${esc(cfg.mascot)}" alt="">` : winter() ? samurai('') + samurai('m2') : '';
  /* sponsors as a running line, right to left: two equal halves, moved by one half, so it never jumps.
     The copies (.dup) are hidden where the logos stand still in a column */
  function ticker() {
    const S = cfg.sponsors, n = S.length; if (!n) return '';
    const half = n * Math.ceil(14 / n);
    return `<div class="mq"><div class="tk" style="animation-duration:${half * 3}s">${Array.from({ length: half * 2 }, (_, i) => img(S[i % n], i < n ? '' : 'dup')).join('')}</div></div>`;
  }
  /* a map card without an uploaded picture: a compass instead of an empty black box */
  const noMap = '<svg class="nomap" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="17" opacity=".45"/><path d="M32 3v9M32 52v9M3 32h9M52 32h9"/><path d="M41 23l-5.500 12.500L23 41l5.500-12.500z" fill="currentColor"/></svg>';
  /* gold confetti of the champion scene (moved by CSS only) */
  const conf = () => `<div class="conf">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${(i * 1.31 % 7).toFixed(2)}s;animation-duration:${(5 + i % 5 * .8).toFixed(1)}s;--dx:${(i % 7 - 3) * 40}px"></i>`).join('')}</div>`;
  /* a long subtitle stays on one line: tighter letters first, then a smaller font */
  const subFit = (t, size, room) => t.length * size * .74 <= room ? '' : ` style="white-space:nowrap;letter-spacing:.14em;font-size:${Math.min(size, Math.floor(room / (t.length * .57)))}px"`;
  function frame(h1, h2, body, cls, kind) {
    const corner = cfg.brand.pos === 'tr' || cfg.brand.pos === 'tl';
    const fit = plate() && corner ? 800 : 1240;                // a title next to a corner logo must stay clear of it
    const spons = /\bspn\b/.test(cls || '') ? '' : ticker(), bb = brandHtml('bottom');
    return `<div class="sc ${plate() ? 'art' : ''} ${plate() && kind === 'rank' ? 'plate' : ''} bp-${esc(cfg.brand.pos)} ${cls || ''}">${backdrop(kind || 'clean')}${brandHtml('top')}` +
      `<div class="hd"><h1 style="font-size:${Math.min(plate() ? 74 : 82, Math.floor(fit / (Math.max(1, String(h1).length) * .8)))}px">${esc(h1)}</h1><h2${subFit(String(h2 || ''), plate() && kind === 'rank' ? 33 : 36, plate() ? 840 : 1240)}>${esc(h2)}</h2></div><div class="body">${body}</div>` +
      (spons || bb ? `<div class="spons">${bb}${spons}</div>` : '') + (kind === 'rank' || forceClean || /\bch\b/.test(cls || '') ? '' : mascot()) + '</div>';
  }
  /* Left side: the leading team (player photos, or the logo when there are none) */
  function hero(t, label, extra) {
    const ph = t.players.map(p => U.photo(t, p));
    const mid = Math.floor((ph.length - 1) / 2);
    return `<div class="hero"><div class="ppl">${ph.length ? ph.map((p, i) => `<img class="${p.def ? 'def' : ''}" src="${esc(p.src)}" style="z-index:${10 - Math.abs(i - mid)};height:${100 - Math.abs(i - mid) * 9}%">`).join('') : logo(t)}</div>` +
      `${plate() ? `<img class="rib" src="${U.artFile(theme(), 'ribbon')}" alt="">` : ''}<div class="hb lq"><b>${esc(label)}</b>${flag(t)}<span>${esc(t.name || U.tag(t))}</span></div>${extra || ''}</div>`;
  }
  function table(list, cols, moves, mp, off) {
    off = off || 0;
    const n = list.length, two = !plate() && n > 10, per = two ? Math.ceil(n / 2) : n;
    const extra = mp && mp.on ? 2 : 1;
    const th = plate() ? Math.max(18, Math.min(62, Math.floor(574 / (n + extra)))) : Math.max(30, Math.min(62, Math.floor(560 / (per + extra))));
    const note = mp && mp.on ? `<div class="tr note"><span>MATCH POINT TARGET ${esc(mp.target)}</span></div>` : '';
    const mark = r => !mp ? '' : mp.champ === r.t.id ? 'champ' : mp.mp[r.t.id] ? 'mp' : '';
    const mv = r => !moves ? '' : moves[r.t.id] > 0 ? '<i class="up"></i>' : moves[r.t.id] < 0 ? '<i class="dn"></i>' : '<i class="eq"></i>';
    const hd = `<div class="tr h"><span></span><span>RANK</span><span></span><span></span><span class="nm">TEAMS</span>${cols.map(c => `<span>${c[0]}</span>`).join('')}</div>`;
    const row = (r, i) => `<div class="tr ${i === 0 && !off ? 'top1 lqb' : ''} ${mark(r)}" style="animation-delay:${i * 35}ms">${i === 0 && !off ? drips('row' + r.t.id, 6) : ''}<span class="mv">${mv(r)}</span><span class="rk">#${i + 1 + off}</span>${flag(r.t) || '<span></span>'}${r.t.logo ? img(r.t.logo, 'lg') : '<span></span>'}<span class="nm" title="${esc(U.tag(r.t))}">${esc(r.t.name || U.tag(r.t))}</span>${cols.map(c => `<span class="${c[2] || ''}">${c[1](r)}</span>`).join('')}</div>`;
    const colHtml = part => `<div>${hd}${note}${part.map(x => row(x.r, x.i)).join('')}</div>`;
    const items = list.map((r, i) => ({ r, i }));
    return `<div class="tb lq ${two ? 'two' : ''}" style="--th:${th}px">${colHtml(items.slice(0, per))}${two ? colHtml(items.slice(per)) : ''}</div>`;
  }
  /* More than 16 teams: the admin switches pages (16 per page); the hero shows the best team of the page */
  function ranking(h1, h2, list, cols, moves, mp, names) {
    if (!list.length) return frame(h1, h2, '');
    const pages = U.pages(list.length), pg = Math.min(pages - 1, Math.max(0, +live.show.page || 0)), off = pg * U.PER_PAGE;
    const part = list.slice(off, off + U.PER_PAGE);
    const h2p = pages > 1 ? h2 + ' ▪ ' + (pg + 1) + '/' + pages : h2;
    if (cfg.layout.twoCol && part.length > 8) {                        // two columns, no hero (like the official broadcast)
      forceClean = true;
      try { return frame(h1, h2p, table(part, cols, moves, pg ? null : mp, off), 'wide', 'clean'); } finally { forceClean = false; }
    }
    const top = names && !pg ? `<div class="t1n">${part[0].t.players.slice(0, 4).map(p => `<span>${esc(p.name)}</span>`).join('')}</div>` : '';
    return frame(h1, h2p, hero(part[0].t, '#' + (off + 1), top) + table(part, cols, moves, pg ? null : mp, off), !plate() && part.length > 10 ? 'wide' : '', 'rank');
  }
  function playerCard(pid, i, withTeam) {
    const e = ix.p[pid]; if (!e) return '';
    const tot = U.playerTotals(cfg, H(), live)[pid] || { k: 0, kn: 0, dmg: 0, surv: 0, n: 0 };
    return `<div class="pc lq" style="animation-delay:${i * 90}ms"><div class="ph">${(ph => img(ph.src, ph.def ? 'def' : ''))(U.photo(e.t, e.p))}${withTeam ? `<div class="rkn">#${i + 1}</div>` : ''}</div><div class="nm lqb">${drips('pc' + pid, 4)}${esc(e.p.name)}</div>` +
      (withTeam ? `<div class="tm">${e.t.logo ? img(e.t.logo) : ''}<span>${esc(e.t.name || U.tag(e.t))}</span></div>` : '') +
      `<dl><div>ELIMS<dd>${tot.k}</dd></div><div>DAMAGE<dd>${Math.round(tot.dmg)}</dd></div><div>KNOCKS<dd>${tot.kn}</dd></div><div>AVG. SURV.<dd>${tot.n ? U.mmss(tot.surv / tot.n) : '--:--'}</dd></div></dl></div>`;
  }
  function sceneHtml() {
    const s = live.show.scene, t = ix.t[live.show.sceneTeam];
    const wwcd = r => r.wwcd ? '<i class="ck"></i>' : '0';
    const sub = a => a.filter(Boolean).join(' ▪ ');
    if (s === 'results') {
      const hm = H().matches;
      const used = Object.keys(live.players).length || !hm.length ? live : hm[hm.length - 1];
      const no = used === live ? live.matchNo : used.no, map = used === live ? live.map : used.map;
      return ranking('MATCH RESULTS', sub([cfg.stage, 'MATCH ' + no, map]), U.matchRows(cfg, used), [['WWCD', wwcd], ['PLACE PTS.', r => r.pp], ['ELIMS.', r => r.elims], ['TOTAL PTS.', r => r.total, 'tot']], null, null, true);
    }
    if (s === 'overall') {
      const sh = H(), now = U.overall(cfg, sh), moves = {};
      if (sh.matches.length > 1) {
        const before = U.overall(cfg, { matches: sh.matches.slice(0, -1) });
        now.forEach((r, i) => { moves[r.t.id] = before.findIndex(x => x.t.id === r.t.id) - i; });
      }
      return ranking('OVERALL RANKING', sub([cfg.stage, 'POST MATCH ' + sh.matches.length]), now, [['WWCD', r => r.wwcd], ['PLACE PTS.', r => r.pp], ['ELIMS.', r => r.elims], ['TOTAL PTS.', r => r.total, 'tot']], moves, U.matchPoint(cfg, sh));
    }
    if (s === 'team' && t) {
      return frame(t.name || U.tag(t), 'TEAM PERFORMANCE', `<div class="cards"><div class="side">${logo(t)}${flag(t)}</div>${t.players.map((p, i) => playerCard(p.id, i)).join('')}</div>`);
    }
    if (s === 'mvp') {
      const tot = U.playerTotals(cfg, H(), live);
      const top = Object.keys(tot).filter(id => ix.p[id]).sort((a, b) => (tot[b].k - tot[a].k) || (tot[b].dmg - tot[a].dmg) || (tot[b].kn - tot[a].kn)).slice(0, 5);
      return frame('TOP FRAGGERS', cfg.stage, `<div class="cards">${top.map((id, i) => playerCard(id, i, true)).join('')}</div>`);
    }
    if (s === 'stats') {
      const tot = U.playerTotals(cfg, { matches: [] }, live), ids = Object.keys(tot).filter(id => ix.p[id]);
      const best = key => ids.slice().sort((a, b) => (tot[b][key] - tot[a][key]))[0];
      const bk = best('k'), bn = best('kn'), bd = best('dmg');
      const rk = U.liveRanking(cfg, live), alive = rk.reduce((n, r) => n + r.alive, 0), teamsLeft = rk.filter(r => !r.out).length, kills = ids.reduce((n, id) => n + tot[id].k, 0);
      const who = (id, v, unit) => id && v > 0 ? `<b>${esc(ix.p[id].p.name)}</b><em>${esc(U.tag(ix.p[id].t))} · ${v}${unit}</em>` : '<b>—</b>';
      const tile = (h, body) => `<div class="stt lq"><small>${h}</small>${body}</div>`;
      const base = {}; U.overall(cfg, H()).forEach(r => { base[r.t.id] = r.total; });
      const proj = U.matchRows(cfg, live).map(r => ({ t: r.t, v: (base[r.t.id] || 0) + r.total })).sort((a, b) => b.v - a.v).slice(0, 8);
      return frame('LIVE STATS', sub([cfg.stage, 'MATCH ' + live.matchNo, live.map]),
        `<div class="stats"><div class="stg">${tile('TOP FRAGGER', who(bk, bk ? tot[bk].k : 0, ' kills'))}${tile('MOST KNOCKS', who(bn, bn ? tot[bn].kn : 0, ' knocks'))}${tile('MOST DAMAGE', who(bd, bd ? Math.round(tot[bd].dmg) : 0, ' dmg'))}${tile('ALIVE', `<b>${alive}</b><em>${teamsLeft} teams · ${kills} kills</em>`)}</div>
        <div class="stp lq"><h3>IF IT ENDED NOW</h3>${proj.map((r, i) => `<div class="tr"><i>${i + 1}</i>${r.t.logo ? logo(r.t) : ''}<b>${esc(U.tag(r.t) || r.t.name)}</b><span>${r.v}</span></div>`).join('')}</div></div>`);
    }
    if (s === 'champion' && t) {
      return frame('CHAMPION OF THE MATCH', sub([cfg.stage, 'MATCH ' + live.matchNo, live.map]), `<div class="rays"></div>${conf()}${winter() ? '<img class="pwave jump l" src="img/winter/penguin-samurai-cheer.webp" alt=""><img class="pwave jump r" src="img/winter/penguin-samurai-cheer.webp" alt="">' : ''}<div class="champ"><div class="bd">${logo(t)}</div><div class="hb lq"><b>WWCD</b>${flag(t)}<span>${esc(t.name || U.tag(t))}</span></div></div>`, 'ch');
    }
    if (s === 'finale') {
      const F = U.finale(cfg, H()), name = t => esc(t.name || U.tag(t));
      if (!F.top.length) return frame('GRAND FINALE', cfg.stage, '');
      const step = i => { const r = F.top[i]; return r ? `<div class="fp p${i + 1}"><div class="bd">${logo(r.t)}</div><div class="fs lq"><i>${i + 1}</i><b>${name(r.t)}</b><em>${r.total} PTS</em>${r.wwcd ? `<small>${r.wwcd} × WWCD</small>` : ''}${r.prize ? `<u>${esc(r.prize)}</u>` : ''}</div></div>` : ''; };
      const e = F.mvp && ix.p[F.mvp.pid], ph = e && U.photo(e.t, e.p);
      const mvp = e ? `<div class="fmv lq"><small>TOURNAMENT MVP</small><div class="ph">${img(ph.src, ph.def ? 'def' : '')}</div><b>${esc(e.p.name)}</b><span>${e.t.logo ? img(e.t.logo) : ''}${name(e.t)}</span><div class="st"><u><b>${F.mvp.k}</b>ELIMS</u><u><b>${Math.round(F.mvp.dmg)}</b>DAMAGE</u></div>${F.mvpPrize ? `<em>${esc(F.mvpPrize)}</em>` : ''}</div>` : '';
      return frame('GRAND FINALE', sub([cfg.stage, F.matches + ' MATCH', F.pool && 'PRIZE ' + F.pool]), `<div class="rays"></div>${conf()}<div class="fin ${mvp ? '' : 'solo'}"><div class="fpod">${step(1)}${step(0)}${step(2)}</div>${mvp}</div>`, 'ch');
    }
    if (s === 'info' && live.show.info) {
      const inf = live.show.info, W = winter();
      /* winter: countdown gets a label, the logo sits in an ice medallion, and a shimmering loading bar runs underneath */
      const mid = inf.cd ? `<div class="cd lq">${W ? `<span class="cdl">${inf.kind === 'break' ? 'BACK IN' : 'STARTS IN'}</span>` : ''}<b id="cd">--:--</b></div>`
        : (cfg.logo ? (W ? `<div class="medal">${img(cfg.logo, 'biglogo')}</div>` : img(cfg.logo, 'biglogo')) : '');
      const tail = `<div class="ttl">${esc(cfg.title)}</div>` + (W ? '<div class="wbar"><i></i></div>' : '');
      if (inf.layout === 'side') return winFrame('sd', WIN.side, `<div class="sdc"><div class="hd2"><h1>${esc(inf.h1)}</h1><h2>${esc(inf.h2)}</h2></div>${mid}${tail}</div>`, '', 'wait');
      const gm = U.nextGames(cfg).slice(0, 4), now = Date.now();
      const plan = gm.length ? `<div class="sch lq"><h3>O'YINLAR JADVALI</h3>${gm.map((g, i) => `<div class="${g.at <= now ? 'now' : ''}" style="animation-delay:${.25 + i * .12}s"><b>${U.hm(g.at)}</b><span>${esc(g.name || g.map || 'MATCH')}<em>${esc([U.day(g.at, now), g.name ? g.map : ''].filter(Boolean).join(' · '))}</em></span></div>`).join('')}</div>` : '';
      return frame(inf.h1, inf.h2, `${plan}${W ? '<img class="pwave" src="img/winter/penguin-samurai-salute.webp" alt="">' : ''}<div class="info">${mid}${tail}</div>`, W ? 'wt' : '', W ? 'wait' : undefined);
    }
    if (s === 'map') {
      const want = String(live.map || '').toUpperCase();
      const m = maps.list.find(x => x.name === want && x.img) || maps.list.find(x => x.img);
      if (!m) return frame('DROP LOCATIONS', sub([cfg.stage, 'MATCH ' + live.matchNo, live.map]), `<div class="mrot"><div class="mrc lq now"><div class="mn">${esc(want || 'TBA')}</div><div class="mi">${noMap}</div><div class="mm">MATCH ${live.matchNo}</div></div></div>`);
      const ts = U.teams(cfg).filter(t => m.drops[t.id]);
      return frame('DROP LOCATIONS', sub([cfg.stage, 'MATCH ' + live.matchNo, m.name]), `<div class="mapsc"><div class="mbox lq"><div class="mimg"><img src="${esc(m.img)}">` +
        ts.map((t, i) => `<div class="pin" style="left:${m.drops[t.id][0] * 100}%;top:${m.drops[t.id][1] * 100}%;animation-delay:${i * 60}ms">${logo(t)}<span>${esc(U.tag(t))}</span></div>`).join('') +
        `</div></div><div class="mleg lq">${ts.map(t => `<div>${logo(t)}<span>${esc(U.tag(t))}</span></div>`).join('')}</div></div>`);
    }
    if (s === 'vs') {
      const a = t, b = ix.t[live.show.sceneTeam2];
      if (!a || !b) return '';
      const ov = U.overall(cfg, H()), ra = ov.find(r => r.t.id === a.id), rb = ov.find(r => r.t.id === b.id);
      if (!ra || !rb) return '';
      const la = U.teamLive(cfg, live, a).elims, lb = U.teamLive(cfg, live, b).elims;
      const avg = r => r.n ? (r.places / r.n).toFixed(1) : '–';
      const st = [['OVERALL RANK', ov.indexOf(ra) + 1, ov.indexOf(rb) + 1, -1, '#'], ['TOTAL PTS.', ra.total, rb.total, 1], ['ELIMS.', ra.elims, rb.elims, 1], ['PLACE PTS.', ra.pp, rb.pp, 1], ['WWCD', ra.wwcd, rb.wwcd, 1], ['AVG. PLACE', avg(ra), avg(rb), -1]];
      if (la || lb) st.push(['THIS MATCH ELIMS', la, lb, 1]);
      const side = x => `<div class="vt">${logo(x)}<b>${esc(x.name || U.tag(x))}</b>${flag(x)}</div>`;
      const better = (x, y, dir) => isNaN(+x) || isNaN(+y) || +x === +y ? '' : ((+x - +y) * dir > 0 ? 'win' : '');
      return frame('HEAD TO HEAD', sub([cfg.stage, 'POST MATCH ' + H().matches.length]), `<div class="vs">${side(a)}<div class="vm lq">${st.map(r => `<div class="vr"><b class="${better(r[1], r[2], r[3])}">${r[4] || ''}${r[1]}</b><span>${r[0]}</span><b class="${better(r[2], r[1], r[3])}">${r[4] || ''}${r[2]}</b></div>`).join('')}</div>${side(b)}</div>`);
    }
    if (s === 'mvp1' && live.show.mvp) {
      const sc = live.show.mvp.scope, hm = H().matches;
      const matchStats = Object.keys(live.players).length || !hm.length ? live.players : hm[hm.length - 1].players;
      const all = U.playerTotals(cfg, H(), live);
      const stats = sc === 'match' ? matchStats : all;
      const pid = sc === 'pick' ? live.show.mvp.pid : U.bestPlayer(stats, ix);
      const e = pid && ix.p[pid]; if (!e) return frame(sc === 'match' ? 'MATCH MVP' : 'TOURNAMENT MVP', cfg.stage, '');
      const v = stats[pid] || { k: 0, kn: 0, dmg: 0 };
      const tile = (n, l) => `<div class="lq"><b>${n}</b><span>${l}</span></div>`;
      const teamK = e.t.players.reduce((n, p) => n + ((stats[p.id] || {}).k || 0), 0), share = teamK ? Math.round(100 * (v.k || 0) / teamK) : 0;
      const sv = sc === 'match' ? (v.surv != null ? v.surv : v.st === 'd' ? v.dt : live.startedAt ? (Date.now() - live.startedAt) / 1000 : null) : (v.n ? v.surv / v.n : null);
      return frame(sc === 'match' ? 'MATCH MVP' : sc === 'all' ? 'TOURNAMENT MVP' : 'PLAYER SPOTLIGHT', sub([cfg.stage, sc === 'match' ? 'MATCH ' + (matchStats === live.players ? live.matchNo : hm[hm.length - 1].no) : '']),
        `<div class="mv1"><div class="ph lq">${(ph => img(ph.src, ph.def ? 'def' : ''))(U.photo(e.t, e.p))}</div><div class="inf"><div class="nm">${esc(e.p.name)}</div><div class="tm">${e.t.logo ? img(e.t.logo) : ''}<span>${esc(e.t.name || U.tag(e.t))}</span>${flag(e.t)}</div>` +
        `<div class="sts five">${tile(v.k || 0, 'ELIMS')}${tile(Math.round(+v.dmg || 0), 'DAMAGE')}${tile(v.kn || 0, 'KNOCKS')}${tile(share + '%', 'TEAM SHARE')}${sv != null ? tile(U.mmss(sv), sc === 'match' ? 'SURVIVAL' : 'AVG. SURV.') : ''}</div></div></div>`);
    }

    /* ----- scenes with transparent windows (game / webcams in OBS show through) ----- */
    if (s === 'highlights') {
      if (winter()) return winFrame('hl', WIN.hl, `<div class="clive rpl" style="left:${WIN.hl[0][0] + 30}px;top:${WIN.hl[0][1] + 28}px"><i></i>REPLAY</div>` +
        `<div class="plq lq hlw"><b>HIGHLIGHTS</b><span>${esc(sub([cfg.stage, 'MATCH ' + live.matchNo, live.map]))}</span></div>`);
      return winFrame('hl', WIN.hl, `<div class="plq lq"><b>HIGHLIGHTS</b></div>`);
    }
    if (s === 'casters') {
      const c = cfg.casters;
      const W = winter(), mic = '<i class="mic"><svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg></i>';
      return winFrame('cas', WIN.cas, c.map((x, i) => (W ? `<div class="clive" style="left:${WIN.cas[i][0] + 26}px;top:${WIN.cas[i][1] + 24}px"><i></i>LIVE</div>` : '') +
        `<div class="cnm lq" style="left:${WIN.cas[i][0] + 90}px;width:${WIN.cas[i][2] - 180}px">${W ? mic : ''}<b>${esc(x.name || ('COMMENTATOR ' + (i + 1)))}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</div>`).join(''),
        `<div class="hd"><h1 style="font-size:58px">COMMENTATORS</h1><h2>${esc(cfg.title)}</h2></div>`);
    }
    if (s === 'split' && live.show.split) {
      const sp = live.show.split;
      if (winter()) {
        const sideW = (pid, i) => { const e = ix.p[pid], st = e && live.players[pid] || {};
          return `<div class="cnm lq sp spw" style="left:${WIN.sp[i][0] + 60}px;width:${WIN.sp[i][2] - 120}px"><i class="mic">${e && e.t.logo ? img(e.t.logo) : `<em>${esc(e ? U.tag(e.t) : '?')}</em>`}</i>` +
            `<div class="nm"><b>${esc(e ? e.p.name : '—')}</b><span>${esc(e ? (e.t.name || U.tag(e.t)) : '')}</span></div>${e ? `<div class="pst"><u><b>${+st.k || 0}</b>KILLS</u><u><b>${Math.round(+st.dmg || 0)}</b>DMG</u></div>` : ''}</div>`; };
        return winFrame('sp', WIN.sp, sideW(sp.a, 0) + sideW(sp.b, 1) + '<div class="spvs">VS</div>', `<div class="hd"><h1 style="font-size:58px">SPLIT VIEW</h1><h2>${sub([cfg.stage, 'MATCH ' + live.matchNo])}</h2></div>`);
      }
      const side = (pid, i) => { const e = ix.p[pid]; return `<div class="cnm lq sp" style="left:${WIN.sp[i][0] + 40}px;width:${WIN.sp[i][2] - 80}px">${e && e.t.logo ? img(e.t.logo) : ''}<b>${esc(e ? e.p.name : '—')}</b>${e ? `<span>${esc(U.tag(e.t))}</span>` : ''}</div>`; };
      return winFrame('sp', WIN.sp, side(sp.a, 0) + side(sp.b, 1), `<div class="hd"><h1 style="font-size:58px">SPLIT VIEW</h1><h2>${sub([cfg.stage, 'MATCH ' + live.matchNo])}</h2></div>`);
    }
    /* map of match n: the admin's rotation list; if it is empty, the current match uses the live map and
       the others cycle through the uploaded maps in order (so every card gets its own picture) */
    const rotName = n => {
      const rot = String(cfg.rot || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
      if (rot[n - 1]) return rot[n - 1];
      if (n === live.matchNo && live.map) return String(live.map).trim().toUpperCase();
      const ml = maps.list.filter(x => x.img);
      return ml.length && !rot.length ? String(ml[(n - 1) % ml.length].name || '').trim().toUpperCase() : '';
    };
    const mapOf = name => maps.list.find(x => String(x.name || '').trim().toUpperCase() === name && x.img);
    if (s === 'flight') {
      /* waiting screen = map-rotation cards: the match being started (raised) + the next ones; no drop route (unknown beforehand) */
      const cards = [];
      for (let n = live.matchNo; n < live.matchNo + 5; n++) {
        const name = rotName(n);
        if (!name && n > live.matchNo) break;
        const mp = mapOf(name);
        cards.push(`<div class="mrc lq ${n === live.matchNo ? 'now' : ''}" style="animation-delay:${cards.length * 80}ms"><div class="mn">${esc(name || 'TBA')}</div><div class="mi" ${mp ? `style="background-image:url('${esc(mp.img)}')"` : ''}>${mp ? '' : noMap}</div><div class="mm">${n === live.matchNo ? 'HOZIR · ' : ''}MATCH ${n}</div></div>`);
      }
      return frame('MAP ROTATION', sub([cfg.stage, 'MATCH ' + live.matchNo]), `<div class="mrot">${cards.join('')}</div>`, 'flt');
    }
    if (s === 'maprot') {
      const hm = H().matches;
      const no0 = Math.max(1, live.matchNo - 1), cards = [];
      for (let n = no0; n < no0 + 5; n++) {
        const done = hm.find(m => m.no === n), name = done && done.map ? String(done.map).toUpperCase() : rotName(n);
        const mp = mapOf(name);
        const win = done && U.matchRows(cfg, done).find(r => r.place === 1), wp = win && win.t.players[0];
        cards.push(`<div class="mrc lq ${done ? 'done' : ''} ${n === live.matchNo ? 'now' : ''}" style="animation-delay:${cards.length * 80}ms"><div class="mn">${esc(String(name || 'TBA').toUpperCase())}</div><div class="mi" ${mp ? `style="background-image:url('${esc(mp.img)}')"` : ''}>${mp || win ? '' : noMap}</div>` +
          (win ? `<div class="mw">${wp ? img(U.photo(win.t, wp).src, 'wph') : logo(win.t)}<b>${esc(win.t.name || U.tag(win.t))}</b><span>WINNER</span></div>` : '') + `<div class="mm">MATCH ${n}</div></div>`);
      }
      return frame('MAP ROTATION', sub([cfg.stage, 'MATCH ' + no0 + '–' + (no0 + 4)]), `<div class="mrot">${cards.join('')}</div>`);
    }
    if (s === 'roster') {
      const ts = U.teams(cfg), per = U.ROSTER_PER, pages = Math.max(1, Math.ceil(ts.length / per)), pg = (Math.min(pages - 1, Math.max(0, +live.show.page || 0)) + rTick) % pages;
      const part = ts.slice(pg * per, (pg + 1) * per);
      return frame('TEAM ROSTER', sub([cfg.stage, pages > 1 ? (pg + 1) + '/' + pages : '']),
        `<div class="rost">${part.map((t, i) => `<div class="rst lq" style="animation-delay:${i * 90}ms"><div class="rh">${logo(t)}<div><b>${esc(t.name || U.tag(t))}</b>${flag(t)}</div></div>${t.players.slice(0, 5).map(p => `<div class="rp"><i></i>${esc(p.name)}</div>`).join('')}</div>`).join('')}</div>` +
        (pages > 1 ? `<div class="dots">${Array.from({ length: pages }, (_, i) => `<i class="${i === pg ? 'on' : ''}"></i>`).join('')}</div>` : ''));
    }
    if (s === 'sponsors') {
      const n = cfg.sponsors.length, per = n <= 3 ? n || 1 : n === 4 ? 2 : n <= 6 ? 3 : 4;
      return frame('OUR PARTNERS', cfg.stage, n ? `<div class="partners" style="--per:${per}">${cfg.sponsors.slice(0, 12).map((x, i) => `<div class="lq" style="animation-delay:${i * 90}ms">${img(x)}</div>`).join('')}</div>` : '', 'spn');
    }
    if (s === 'card' && live.show.card) {
      const c = cfg.cards.find(x => x.id === live.show.card);
      if (!c) return '';
      const rows = String(c.rows || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const k = x.indexOf('|'); return k < 0 ? [x, ''] : [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
      return frame(c.h1 || 'INFO', c.h2 || cfg.stage, `<div class="crd">${c.big ? `<div class="cbig lq"><b>${esc(c.big)}</b></div>` : ''}${rows.length ? `<div class="crw lq">${rows.map((r, i) => `<div style="animation-delay:${i * 70}ms"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>` : ''}</div>`);
    }
    return '';
  }
  /* Scenes with "windows": the artwork is drawn around holes, the game / cameras of OBS show through them */
  const WIN = { hl: [[300, 110, 1440, 810]], cas: [[110, 215, 830, 467], [980, 215, 830, 467]], fl: [[60, 300, 700, 394]], sp: [[50, 250, 900, 506], [970, 250, 900, 506]], side: [[900, 250, 940, 529]] };
  const COVER = { red: ['#2a060d', '#14040a', '#0a0205'], gold: ['#3a2606', '#171006', '#0b0703'], neon: ['#0b2350', '#150a38', '#2c0838'] };
  function winFrame(cls, holes, inner, head) {
    const d = 'M0 0H1920V1080H0Z' + holes.map(h => `M${h[0]} ${h[1]}h${h[2]}v${h[3]}h${-h[2]}Z`).join('');
    const spons = ticker(), bb = brandHtml('bottom');
    return `<div class="sc win ${cls}" data-holes="${holes.join('|')}"><svg class="cov" viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1">${(COVER[theme()] || COVER.red).map((x, i) => `<stop offset="${[0, .55, 1][i]}" stop-color="${x}"/>`).join('')}</linearGradient></defs><path fill="url(#wg)" fill-rule="evenodd" d="${d}"/></svg>` +
      holes.map(h => `<div class="hf" style="left:${h[0]}px;top:${h[1]}px;width:${h[2]}px;height:${h[3]}px"></div>`).join('') + brandHtml('top') + (head || '') + inner +
      (spons || bb ? `<div class="spons">${bb}${spons}</div>` : '') + (cls === 'hl' ? '' : mascot()) + '</div>';
  }
  /* Countdown of the break scenes: started locally when it arrives (clock differences don't matter) */
  function takeInfo() {
    const cd = live.show.scene === 'info' && live.show.info && live.show.info.cd;
    if (!cd) { infoId = null; infoEnd = 0; return; }
    if (cd.id === infoId) return;
    infoId = cd.id; infoEnd = booted ? Date.now() + cd.sec * 1000 : cd.at + cd.sec * 1000;
  }
  setInterval(() => {
    const el = $('cd'); if (!el || !infoEnd) return;
    const left = (infoEnd - Date.now()) / 1000, done = left <= 0, box = el.parentNode;
    const t = done ? "BIROZDAN SO'NG" : U.hms(left);
    if (el.textContent !== t) el.textContent = t;
    if (box && box.classList.contains('done') !== done) box.classList.toggle('done', done);
  }, 250);
  /* A scene change is covered by a liquid wipe (stinger): the new scene appears while the screen is covered */
  let pendKey = null;
  function renderScene() {
    const s = live.show.scene;
    const key = !s ? '' : [s, live.show.sceneTeam, live.show.sceneTeam2, (live.show.mvp || {}).scope, (live.show.info || {}).kind, (live.show.info || {}).layout, live.show.card, (live.show.split || {}).a, (live.show.split || {}).b, live.show.page || 0].join('|');
    if (booted && live.show.stinger !== false && sceneKey.split('|')[0] !== (s || '')) {
      if (pendKey === key) return;
      pendKey = key;
      const st = $('stinger'); st.classList.remove('go'); void st.offsetWidth; st.classList.add('go');
      if (winter()) { const dr = $('dragonfx'); dr.classList.remove('go'); void dr.offsetWidth; dr.classList.add('go'); }
      setTimeout(() => { pendKey = null; drawScene(); }, 360);
      return;
    }
    drawScene();
  }
  /* small moving lights over the fullscreen scenes: snow (winter), rising gold dust, neon sparks. A light canvas, stopped when not needed */
  let snowRun = false;
  const DUST = { gold: ['#ffe9a8', '#ffc94a', '#fff6d8'], neon: ['#3fe8ff', '#ff5ed8', '#a78bff'] };
  function snowOn(on) {
    const c = $('snowfx'); c.style.display = on ? 'block' : 'none';
    if (!on || snowRun) return;
    snowRun = true;
    const x = c.getContext('2d'), F = Array.from({ length: 110 }, () => ({ x: Math.random() * 1920, y: Math.random() * 1080, r: 1 + Math.random() * 3, s: .5 + Math.random() * 1.4, w: Math.random() * 6 }));
    let last = 0;
    (function loop(t) {
      if (c.style.display === 'none') { snowRun = false; return; }
      requestAnimationFrame(loop);
      if (t - last < 33) return; last = t;
      x.clearRect(0, 0, 1920, 1080); x.fillStyle = 'rgba(255,255,255,.85)';
      const D = DUST[theme()];
      if (D) {
        F.forEach((f, i) => { if (i > 70) return; f.y -= f.s * .7; f.x += Math.sin(t / 1400 + f.w) * .5; if (f.y < -10) { f.y = 1090; f.x = Math.random() * 1920; }
          x.globalAlpha = .25 + .65 * Math.abs(Math.sin(t / 700 + f.w * 3)); x.fillStyle = D[i % 3];
          if (D === DUST.neon) x.fillRect(f.x, f.y, 2.5, 6 + f.r * 5); else { x.beginPath(); x.arc(f.x, f.y, f.r * .9, 0, 7); x.fill(); } });
        x.globalAlpha = 1; return;
      }
      F.forEach(f => { f.y += f.s; f.x += Math.sin(t / 1000 + f.w) * .6; if (f.y > 1090) { f.y = -10; f.x = Math.random() * 1920; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill(); });
    })(0);
  }
  function drawScene() {
    const el = $('scene'), s = live.show.scene;
    if (!s) { sceneKey = ''; el.classList.remove('on'); return; }
    let html = sceneHtml();
    if (html && winter()) html = html.replace(/<div class="sc[ "][^>]*>/, m => m + '<i class="drh"><i></i><s></s><s></s><s></s><s></s><s></s><s></s><s></s><s></s></i>');
    const key = [s, live.show.sceneTeam, live.show.sceneTeam2, (live.show.mvp || {}).scope, (live.show.info || {}).kind, (live.show.info || {}).layout, live.show.card, (live.show.split || {}).a, (live.show.split || {}).b, live.show.page || 0].join('|');
    const same = sceneKey === key;                              // same scene, only numbers changed
    sceneKey = key;
    if (!same && html && booted) sfx(s === 'champion' || s === 'finale' ? 'champ' : 'scene');
    const redrawn = setHtml(el, html);
    if (redrawn && same) el.querySelectorAll('.tr,.pc,.champ *,.pin,.hb').forEach(n => { n.style.animation = 'none'; });
    el.classList.toggle('on', !!html);
    el.querySelectorAll('.tk').forEach(t => { if (!t.style.animationDelay) t.style.animationDelay = -(Date.now() / 1000 % parseFloat(t.style.animationDuration)) + 's'; });   // goes on from the same place when the scene is redrawn
    fitNames(el);
    snowOn(theme() !== 'red' && !!html && (winter() || !el.querySelector('.sc.win')));   // no dust over the game / cameras
    if (redrawn && html && winter()) placeSpons(el);          // also after a redraw of the same scene: new elements have lost their place
    if (!same) settle();
  }
  /* team names in the tables: a long name gets a smaller font (down to 55%) before it is cut with "…" */
  const refit = () => { const el = $('scene'); if (el) { el.querySelectorAll('.tb,.hero .hb span,.cas > .cnm b,.cnm.sp:not(.spw) b').forEach(n => { n.__fit = null; }); fitNames(el); } };
  if (document.fonts) { document.fonts.addEventListener('loadingdone', refit); if (document.fonts.ready) document.fonts.ready.then(refit); }
  function fitNames(el) {
    // commentator names: a long one gets a smaller font instead of running over its frame
    el.querySelectorAll('.cas > .cnm b').forEach(n => {
      if (n.__fit === n.textContent) return; n.__fit = n.textContent; n.style.fontSize = '';
      const p = n.parentNode, c = getComputedStyle(p), room = p.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - (winter() ? 44 : 60), base = parseFloat(getComputedStyle(n).fontSize);
      if (n.scrollWidth > room) n.style.fontSize = Math.max(18, base * room / n.scrollWidth).toFixed(1) + 'px';
    });
    // split-screen names: the logo and the tag next to the nick keep their place
    el.querySelectorAll('.cnm.sp:not(.spw) b').forEach(n => {
      if (n.__fit === n.textContent) return; n.__fit = n.textContent; n.style.fontSize = '';
      const p = n.parentNode, side = [...p.children].filter(x => x !== n).reduce((w, x) => w + (x.offsetWidth || 62) + 16, 0), room = p.clientWidth - side - 60, base = parseFloat(getComputedStyle(n).fontSize);
      if (n.scrollWidth > room) n.style.fontSize = Math.max(18, base * room / n.scrollWidth).toFixed(1) + 'px';
    });
    // the leading team's name on its plate: a smaller font instead of "UZ X GAM…"
    el.querySelectorAll('.hero .hb span').forEach(n => {
      if (n.__fit === n.textContent) return; n.__fit = n.textContent; n.style.fontSize = '';
      const base = parseFloat(getComputedStyle(n).fontSize);
      for (let k = 1; k >= .45 && n.scrollWidth > n.clientWidth; k -= .04) n.style.fontSize = (base * k).toFixed(1) + 'px';
    });
    el.querySelectorAll('.tb').forEach(tb => {
      const ns = [...tb.querySelectorAll('.tr:not(.h) .nm')], sig = ns.map(n => n.textContent).join('|');
      if (tb.__fit === sig) return; tb.__fit = sig;
      ns.forEach(n => { n.style.fontSize = ''; n.classList.remove('l2'); });
      if (!ns.length) return;
      const base = parseFloat(getComputedStyle(ns[0]).fontSize), fits = n => n.scrollWidth <= n.clientWidth + 1;
      // one size for every name of the table (so the column looks even), never below 80%
      let k = 1;
      for (const n of ns) { while (k > .8 && !fits(n)) { k = Math.max(.8, k - .03); n.style.fontSize = (base * k).toFixed(1) + 'px'; } }
      ns.forEach(n => { n.style.fontSize = (base * k).toFixed(1) + 'px'; n.style.textOverflow = fits(n) ? 'clip' : ''; });   // a fitting name never gets "…" for a rounding pixel
      // names still too long at that size: two lines (or smaller) for those only
      ns.filter(n => !fits(n)).forEach(n => {
        const row = n.parentNode.clientHeight || 60;
        if (/\s/.test(n.textContent.trim())) {
          n.classList.add('l2');
          for (let q = k * .9; q >= .42; q -= .04) { n.style.fontSize = (base * q).toFixed(1) + 'px'; if (fits(n) && n.scrollHeight <= row - 4) return; }
        } else for (let q = k - .04; q >= .5; q -= .04) { n.style.fontSize = (base * q).toFixed(1) + 'px'; if (fits(n)) return; }
      });
    });
  }
  /* winter: the sponsors run along the bottom (under the table, when the leading team's plate is in the corner);
     when something is in the way they stand in a column on the right or left edge, slim next to a wide scene */
  function placeSpons(el) {
    const sp = el.querySelector('.sc > .spons'); if (!sp || el.querySelector('.sc.win')) return;
    const n = sp.querySelectorAll('.tk img:not(.dup)').length || 1;
    sp.style.setProperty('--lh', Math.min(96, Math.floor((560 - 44) / n) - 16) + 'px');
    const solid = [...el.querySelectorAll('.sc > .body *, .sc > .hd > *, .sc > .brand')].filter(x => !x.children.length || x.matches('.lq, img, .hero, .tb')).map(x => {
      if (x.children.length || !x.firstChild || x.matches('.lq')) return x.getBoundingClientRect();
      const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect();          // the words, not their full-width line
    });
    const free = () => { const r = sp.getBoundingClientRect(); return !solid.some(q => q.width > 0 && q.left < r.right + 8 && q.right > r.left - 8 && q.top < r.bottom + 8 && q.bottom > r.top - 8); };
    const all = ['p-bt', 'p-bt p-br', 'p-rv', 'p-lv', 'p-rv p-slim', 'p-lv p-slim', 'p-bt p-br'];
    for (const p of all) {
      sp.classList.remove('p-rv', 'p-lv', 'p-slim', 'p-bt', 'p-br'); sp.classList.add(...p.split(' '));
      if (free()) break;
    }
    sp.parentNode.classList.toggle('lift', sp.classList.contains('p-bt'));   // the penguins walk behind the line, not through it
  }

  /* commentator camera: a liquid frame with an empty middle — the camera source sits under the overlay in OBS */
  const CAM = { s: [384, 216], m: [480, 270], l: [576, 324] };
  function renderCam() {
    const el = $('cam'), c = live.show.cam || {}, sz = CAM[c.size] || CAM.m, st = $('stage');
    st.className = st.className.replace(/\bcam-\w+/g, '').trim();
    if (c.on) st.classList.add('cam-' + (c.pos || 'bl'));
    st.style.setProperty('--camw', sz[0] + 'px'); st.style.setProperty('--camh', sz[1] + 'px');
    el.className = 'w ' + (c.pos || 'bl') + (c.on ? '' : ' hide');
    const tag = c.name || c.sub ? `<div class="ctag lqb">${drips('cam' + c.name, 4)}<b>${esc(c.name || '')}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ''}</div>` : '';
    setHtml(el, `<div class="cf"><i class="rec"></i></div>${tag}`);
  }

  /* ---------- nothing on top of anything ----------
     The streamer's badge and the poll look for free space by themselves: the wanted corner first, then the
     nearest free spot; when the space there is narrow the badge gets smaller. All numbers are stage pixels. */
  const PAD = 14, shown = el => { const c = getComputedStyle(el); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .05; };
  function boxOf(n, pad) {
    const S = $('stage').getBoundingClientRect(), k = S.width / 1920 || 1, r = n.getBoundingClientRect();
    return { l: (r.left - S.left) / k - pad, t: (r.top - S.top) / k - pad, r: (r.right - S.left) / k + pad, b: (r.bottom - S.top) / k + pad };
  }
  /* what is really drawn in a fullscreen scene: words, pictures, and boxes with a background or a frame */
  function sceneBoxes() {
    const out = [], sc = $('scene').querySelector('.sc'); if (!sc) return out;
    const add = (n, pad) => { const q = boxOf(n, pad); if (q.r - q.l > 2 * pad + 2 && q.b - q.t > 2 * pad + 2 && !(q.r - q.l > 1500 && q.b - q.t > 850)) out.push(q); };
    (sc.dataset.holes || '').split('|').filter(Boolean).forEach(h => { const [x, y, w, t] = h.split(',').map(Number); out.push({ l: x - 58, t: y - 58, r: x + w + 58, b: y + t + 58 }); });   // camera / game windows with their frames
    sc.querySelectorAll(sc.dataset.holes ? ':scope > :not(.cov):not(.mascot), :scope > :not(.cov) *' : '.brand, .hd *, .body *, .spons, .drh, .tn').forEach(n => {
      if (n.closest('.tk, .rays, .conf') || n.closest('.drh') && !n.matches('.drh')) return;
      if (n.matches('img, video, canvas, .brand, .spons, .drh')) return add(n, PAD);
      const c = getComputedStyle(n);
      if (c.webkitBackgroundClip !== 'text' && c.backgroundImage !== 'none' || !/, 0\)$|transparent/.test(c.backgroundColor) || c.borderImageSource !== 'none' || parseFloat(c.borderTopWidth) > 0 || getComputedStyle(n, '::before').borderImageSource !== 'none') {
        add(n, PAD);
        if (winter() && n.matches('.tb, .hero, .lq') && out.length) { const q = boxOf(n, PAD); out.push(Object.assign(q, { b: q.b + 44 })); }       // icicles hang below the frames
      }
      if ([...n.childNodes].some(t => t.nodeType === 3 && t.data.trim())) { const g = document.createRange(); g.selectNodeContents(n); add(g, PAD); }
    });
    if (sc.querySelector(':scope > .mascot')) out.push({ l: 0, t: 730, r: 1920, b: 1010 });        // the penguins' path
    return out;
  }
  /* the widgets over the game; `keep` also holds the places of those that pop up for a few seconds */
  function gameBoxes(skip, keep) {
    const out = [];
    ['rank', 'cam', 'sk', 'zone', 'telim', 'mvpc', 'poll', 'base'].forEach(id => { const n = $(id); if (id !== skip && n && shown(n) && shown(n.closest('.w'))) out.push(boxOf(n, id === 'cam' ? 46 : id === 'rank' && winter() ? 34 : id === 'zone' || id === 'poll' ? 26 : PAD)); });
    if (shown($('wwcd'))) [...$('wwcd').children].forEach(n => out.push(boxOf(n, PAD)));
    out.push({ l: 0, t: 800, r: 650, b: 1080 });                                                       // player banners above the bottom bar
    if (keep) out.push({ l: 610, t: 170, r: 1310, b: 420 }, winter() ? { l: 0, t: 225, r: 560, b: 380 } : { l: 380, t: 60, r: 960, b: 200 }, { l: 20, t: 570, r: 720, b: 940 });
    return out;
  }
  const clash = (x, y, w, h, bx) => bx.some(q => x < q.r && x + w > q.l && y < q.b && y + h > q.t);
  /* the free spot nearest to (px, py): along the screen edges of the boxes in the way, so it always sits flush with something */
  function nearest(px, py, w, h, bx, only) {
    const X = [px], Y = [py], M = 24; let best = null;
    bx.forEach(q => { X.push(q.l - w, q.r); Y.push(q.t - h, q.b); });
    for (const x of X) { if (x < M || x + w > 1920 - M) continue;
      for (const y of Y) { if (y < M || y + h > 1080 - M) continue;
        if (only && !only(x, y)) continue;
        const d = Math.hypot(x - px, y - py); if ((!best || d < best.d) && !clash(x, y, w, h, bx)) best = { x, y, d }; } }
    return best;
  }
  let sbrand = null, sbWant = '', settling = 0;
  function renderSBrand() {
    const el = $('sbrand'), b = sbrand || {};
    if (!SKEY || b.on === false || (!b.logo && !b.name)) { el.className = 'w hide'; setHtml(el, ''); return; }
    const z = /^(s|m|l)$/.test(b.size) ? b.size : 'm', moved = sbWant !== (b.pos || 'tl') + z;
    sbWant = (b.pos || 'tl') + z;
    el.classList.remove('hide', 'sz-s', 'sz-m', 'sz-l'); el.classList.add('sz-' + z);
    if (setHtml(el, `${b.logo ? img(b.logo) : ''}${b.name ? `<span>${esc(b.name)}</span>` : ''}`)) el.querySelectorAll('img').forEach(i => { i.onload = () => placeBadge(true); });
    placeBadge(moved);
  }
  let sbAt = null;
  function placeBadge(fresh) {
    const el = $('sbrand'); if (!SKEY || el.classList.contains('hide') || Date.now() < settling) return;
    const bx = (live.show.scene ? sceneBoxes().concat(shown($('cam')) ? [boxOf($('cam'), 46)] : []) : gameBoxes('', true)).concat(qrKey && shown($('qr')) ? [boxOf($('qr'), PAD)] : []);
    if (!el.offsetWidth) return;
    if (!fresh && sbAt && sbAt.w === el.offsetWidth && !clash(sbAt.x, sbAt.y, sbAt.w * sbAt.k, el.offsetHeight * sbAt.k, bx)) { el.style.opacity = ''; return; }        // still free: it does not jump around
    let pick = null;
    for (const only of [false, true]) {                             // no room for the name: the logo alone
      if (only && !el.querySelector('img')) break;
      el.classList.toggle('lo', only);
      const w0 = el.offsetWidth, h0 = el.offsetHeight;
      for (const k of [1, .85, .7, .55]) {
        const w = w0 * k, h = h0 * k, p = sbWant.slice(0, 2), n = nearest(p[1] === 'r' ? 1890 - w : 30, p[0] === 'b' ? 1050 - h : 30, w, h, bx);
        if (n && (!pick || n.d < pick.d - 260)) pick = { x: n.x, y: n.y, d: n.d, k, w: w0 };
        if (pick && pick.d < 320) break;
      }
      if (pick) break;
    }
    sbAt = pick;
    el.style.opacity = pick ? '' : 0;                               // really no room (a full screen): hidden rather than on top of something
    if (pick) { el.style.left = pick.x + 'px'; el.style.top = pick.y + 'px'; el.style.transform = `scale(${pick.k})`; }
  }
  /* a new scene: the badge waits until everything has slid into its place */
  function settle() {
    if (qrKey) { qrWait = Date.now() + 1100; $('qr').style.opacity = 0; setTimeout(placeQr, 1110); }
    if (!SKEY) return;
    settling = Date.now() + 1100; $('sbrand').style.opacity = 0;
    setTimeout(() => placeBadge(true), 1150);
  }
  /* ---------- QR code: the viewers' page (guesses / table); finds free space like the badge ---------- */
  const QR = { vote: ["G'OLIBNI TOPING", 'vote.html'], table: ['JONLI JADVAL', 'table.html'] };
  let qrKey = '', qrAt = null;
  function qrSvg(url) {
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
  }
  function renderQr() {
    const el = $('qr'), k = QR[live.show.qr] ? live.show.qr : '';
    if (k !== qrKey) {
      qrKey = k; qrAt = null;
      if (k) el.innerHTML = `<b>${QR[k][0]}</b><div>${qrSvg(location.href.replace(/overlay\.html.*$/, '') + QR[k][1] + '?room=' + encodeURIComponent(Store.room))}</div><small>Telefon kamerasini tuting</small>`;
    }
    el.classList.toggle('hide', !k);
    if (k) placeQr();
  }
  function placeQr() {
    const el = $('qr'); if (!qrKey || !el.offsetWidth || Date.now() < qrWait) return;
    const sc = !!live.show.scene, bx = sc ? sceneBoxes().concat(shown($('cam')) ? [boxOf($('cam'), 46)] : []) : gameBoxes('qr', true), w = el.offsetWidth, h = el.offsetHeight;
    if (qrAt && qrAt.sc === sc && !clash(qrAt.x, qrAt.y, w * qrAt.k, h * qrAt.k, bx)) { el.style.opacity = ''; return; }
    qrAt = null;
    if (sc) for (const [ax, ay] of [[1, 1], [0, 0]]) for (const k of [1, .92, .85, .78]) {      // a quiet corner first: bottom right, then top left
      const x = ax ? 1890 - w * k : 40, y = ay ? 1040 - h * k : 30;
      if (!qrAt && !clash(x, y, w * k, h * k, bx)) qrAt = { x, y, d: 0, k, sc };
    }
    const rl = !sc && shown($('rank')) ? boxOf($('rank'), 0).l : 1900;
    if (!qrAt) for (const k of [1, .85, .7]) {                                   // smaller than that a phone cannot read it from the screen
      const n = nearest(sc ? 1890 - w * k : 40, sc ? 1040 - h * k : 430, w * k, h * k, bx, sc ? null : x => x <= 80 || x + w * k > rl - 50);   // never over the middle of the game
      if (n && (!qrAt || n.d < qrAt.d - 300)) qrAt = { x: n.x, y: n.y, d: n.d, k, sc };
    }
    el.style.opacity = qrAt ? '' : 0;
    if (qrAt) { el.style.left = qrAt.x + 'px'; el.style.top = qrAt.y + 'px'; el.style.transform = `scale(${qrAt.k})`; }
  }
  let qrWait = 0;
  function placePoll() {
    const el = $('poll'); if (el.classList.contains('hide')) return;
    // always in the left column (never over the middle of the game): a long list gets smaller until it fits there
    const bx = gameBoxes('poll'), w = el.offsetWidth, h = el.offsetHeight + (winter() ? 30 : 0);
    let at = null;
    for (let k = 1; k >= .42 && !at; k -= .06) {
      for (let y = 170; y + h * k <= 1010 && !at; y += 10) if (!clash(40, y, w * k, h * k, bx)) at = { x: 40, y, k };
      if (!at && 70 + h * k < 170 && !clash(40, 70, w * k, h * k, bx)) at = { x: 40, y: 70, k };
    }
    el.style.visibility = at ? '' : 'hidden';                       // e.g. a big camera there: hidden until there is room again
    if (at) { el.style.left = at.x + 'px'; el.style.top = at.y + 'px'; el.style.transform = at.k < 1 ? `scale(${at.k.toFixed(2)})` : ''; }
  }
  setInterval(() => { if (!booted) return; if (!live.show.scene) placePoll(); placeQr(); placeBadge(); }, 700);
  async function readBrand() { const d = await Store.brand(SKEY); if (d !== undefined) { sbrand = d; renderSBrand(); } }
  if (SKEY) Store.on('brand:' + SKEY, readBrand);

  function renderAll() { renderRank(); renderWwcd(); renderBase(); renderScene(); renderCam(); renderPoll(); renderQr(); }

  /* ---------- music (one <audio>; the admin's state decides track, pause, volume, mode) ---------- */
  const au = new Audio(); au.preload = 'auto';
  let muId = null, muCmd = null, muSrc = null, fadeT = null, muLocal = null;   // muLocal: track the overlay moved on to by itself
  function fadeTo(v, ms, done) {
    clearInterval(fadeT); const from = au.volume, t0 = Date.now();
    fadeT = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms); au.volume = Math.max(0, Math.min(1, from + (v - from) * k)); if (k >= 1) { clearInterval(fadeT); done && done(); } }, 40);
  }
  /* browsers (not OBS) refuse to start sound before the page is tapped: show a button and retry on the first tap */
  let auWant = false;
  function auPlay(then) {
    auWant = true;
    return au.play().then(() => { lockBtn(false); then && then(); }).catch(e => { if (e && e.name === 'NotAllowedError') lockBtn(true); });
  }
  function lockBtn(on) {
    let b = document.getElementById('auLock');
    if (!on) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button'); b.id = 'auLock'; b.type = 'button';
    b.textContent = '🔇 Musiqa bloklangan — ovozni yoqish uchun bosing';
    b.style.cssText = 'position:fixed;left:50%;top:24px;transform:translateX(-50%);z-index:99999;padding:18px 30px;font:700 26px/1.2 system-ui,sans-serif;color:#fff;background:#d0142c;border:0;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.5);cursor:pointer';
    document.body.appendChild(b);
  }
  const unlock = () => {
    try { if (ac && ac.state === 'suspended') ac.resume(); } catch (e) { /* ignore */ }
    const m = live.show.music || {};
    if (auWant && m.playing && au.src && au.paused) auPlay(() => fadeTo(Math.max(0, Math.min(1, (+m.vol || 0) / 100)), 500));
    else lockBtn(false);
  };
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  async function loadTrack(t) {
    const src = await Store.mediaUrl(t.url); if (!src) return false;
    if (muSrc && muSrc.startsWith('blob:')) URL.revokeObjectURL(muSrc);
    muSrc = src; au.src = src; return true;
  }
  async function takeMusic() {
    if (MUTE) return;
    const m = Object.assign({ id: null, playing: false, vol: 70, mode: 'list', cmd: null }, live.show.music);
    const vol = Math.max(0, Math.min(1, (+m.vol || 0) / 100));
    au.loop = m.auto ? m.auto === 'loop' : m.mode === 'one';      // scene music: loops, the champion fanfare plays once
    const t = U.track(cfg, m.id === muId && muLocal ? muLocal : m.id);
    if (!m.id || !t) { auWant = false; lockBtn(false); if (!au.paused) fadeTo(0, 600, () => au.pause()); muId = m.id; muLocal = null; return; }
    if (m.id !== muId || m.cmd !== muCmd) {                       // another track, or "play from the start"
      muId = m.id; muCmd = m.cmd; muLocal = null;
      const nt = U.track(cfg, m.id);
      if (!(await loadTrack(nt))) return;
      au.volume = 0;
    }
    if (m.playing) auPlay(() => fadeTo(vol, 700));
    else { auWant = false; lockBtn(false); if (!au.paused) fadeTo(0, 500, () => au.pause()); else au.volume = vol; }
    if (m.playing && !au.paused) fadeTo(vol, 300);
  }
  au.addEventListener('ended', async () => {                       // playlist mode: go on with the next track
    const m = live.show.music || {}; if (!m.playing || m.auto || m.mode === 'one') return;
    const all = U.tracks(cfg), curId = muLocal || m.id, i = all.findIndex(x => x.id === curId), nt = all[(i + 1) % all.length];
    muLocal = nt.id; if (await loadTrack(nt)) auPlay();
  });
  window.__music = () => ({ locked: !!document.getElementById('auLock'), src: au.src, paused: au.paused, volume: +au.volume.toFixed(2), loop: au.loop, time: +au.currentTime.toFixed(1) });

  Store.on('config', d => { cfg = U.normConfig(d); ix = U.index(cfg); applyTheme(); renderAll(); takeMusic(); });
  Store.on('history', d => { const s = JSON.stringify(d); if (s === lastHist) return; lastHist = s; hist = U.normHist(d); renderAll(); });
  Store.on('maps', d => { maps = U.normMaps(d); renderScene(); });
  Store.on('live', d => {
    const s = JSON.stringify(d);
    if (s === lastLive) return;
    if ((d._s || 0) < (live._s || 0)) return;                   // an older version arriving late
    lastLive = s; live = U.normLive(d);
    takeBanners(); takeZone(); takeInfo(); renderAll(); takeMusic();
  });

  (async () => {
    applyTheme();
    await Store.init();
    const [c, l, h, m] = await Promise.all([Store.load('config'), Store.load('live'), Store.load('history'), Store.load('maps')]);
    maps = U.normMaps(m);
    cfg = U.normConfig(c); ix = U.index(cfg); hist = U.normHist(h); lastHist = JSON.stringify(h);
    live = U.normLive(l); lastLive = JSON.stringify(l);
    applyTheme(); takeBanners(); takeZone(); takeInfo(); renderAll(); takeMusic();
    if (SKEY) { readBrand(); setInterval(readBrand, 15000); }
    booted = true;
    Store.poll(7000);
    if (!q.has('preview')) Store.presence(U.uid() + (SKEY ? '@' + SKEY : ''), 'overlay');   // the admin's preview tab is not OBS                          // lets the admin panel show "OBS connected"
  })();
})();
