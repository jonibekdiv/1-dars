/* Sync layer.
   - Supabase mode (config.js filled in): works over the internet, realtime.
   - Local mode (config.js empty): same browser only, for trying things out. */
const Store = (() => {
  const C = window.OVERLAY_CONFIG || {};
  const q = new URLSearchParams(location.search);
  const demo = q.get('demo') === '1';      // demo.html: a made-up match that lives only in this browser and never reaches the server
  const roomParam = demo ? '' : (q.get('room') || '').toLowerCase();
  // a team list opened from the bot (admin.html#import=…) carries no ?room: it goes to the room this browser used last
  const lastRoom = (() => { try { if (roomParam) localStorage.setItem('pgo:lastRoom', roomParam); return localStorage.getItem('pgo:lastRoom') || ''; } catch (e) { return ''; } })();
  const room = demo ? 'demo' : roomParam || (/^#import=/.test(location.hash) && lastRoom) || C.room || 'main';
  const useSb = !demo && !!(C.supabaseUrl && C.supabaseKey && window.supabase);
  const realtime = !window.OVERLAY_NO_REALTIME;      // the public page only polls, to keep realtime slots free
  const TABLE = 'overlay_state', KEYS = ['config', 'live', 'history', 'maps'];
  const listeners = {}, pending = {}, busy = {};
  const brandAt = {}; let brandNext = null, brandBusy = false;
  let sb = null, bc = null, ch = null, statusCb = () => {};

  const emit = (key, data) => (listeners[key] || []).forEach(f => f(data));
  const lsKey = key => `pgo:${room}:${key}`;
  const setStatus = (s, msg) => statusCb(s, msg);
  const errText = e => e.code === '42501' ? 'Bu hisob admin emas — yozish taqiqlangan' : 'Saqlanmadi: ' + e.message;
  const lsGet = key => { try { return JSON.parse(localStorage.getItem(lsKey(key))); } catch (e) { return null; } };
  function lsSet(key, data) {
    try { localStorage.setItem(lsKey(key), JSON.stringify(data)); }
    catch (e) { setStatus('error', 'Brauzer xotirasi to\'ldi (rasmlar juda katta)'); return false; }
    if (bc) bc.postMessage({ key, data });
    return true;
  }

  /* Like load(), but tells "no such row yet" ({ok:true, data:null}) apart from "could not read" ({ok:false}):
     an empty answer after a network error must never be written back over real data */
  async function loadStrict(key) {
    if (!useSb) return { ok: true, data: lsGet(key) };
    try {
      const { data, error } = await sb.from(TABLE).select('data').eq('room', room).eq('key', key).maybeSingle();
      if (error) { setStatus('error', error.message); return { ok: false }; }
      return { ok: true, data: data ? data.data : null };
    } catch (e) { setStatus('error', 'Aloqa yo\'q'); return { ok: false }; }
  }
  async function load(key) {
    if (!useSb) return lsGet(key);
    const { data, error } = await sb.from(TABLE).select('data').eq('room', room).eq('key', key).maybeSingle();
    if (error) { setStatus('error', error.message); return null; }
    return data ? data.data : null;
  }

  async function flush(key) {
    if (busy[key]) return;
    busy[key] = true;
    while (pending[key] !== undefined) {
      const data = pending[key]; delete pending[key];
      const { error } = await sb.from(TABLE).upsert({ room, key, data, updated_at: new Date().toISOString() });
      if (error) { setStatus('error', errText(error)); if (pending[key] === undefined) pending[key] = data; await new Promise(r => setTimeout(r, 2000)); }
      else setStatus('ok');
    }
    busy[key] = false;
  }
  /* Plain write: last writer wins (settings, history) */
  function set(key, data) {
    if (!useSb) { lsSet(key, data); return; }
    pending[key] = data; flush(key);
  }

  /* Safe write for the live match: succeeds only if nobody changed it since version `expect`.
     Returns {ok:true}, or {ok:false, current} when another admin was faster, or {ok:false, error}. */
  /* Local mode: localStorage is not atomic between browser tabs, so the version check runs inside
     an IndexedDB read-write transaction (those are serialised across tabs); localStorage is the mirror. */
  let idb = null;
  const idbOpen = () => idb || (idb = new Promise((res, rej) => {
    const r = indexedDB.open('pgo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  async function localCas(key, expect, data) {
    let db; try { db = await idbOpen(); } catch (e) { db = null; }
    if (!db) {                                                  // no IndexedDB: best effort
      const cur = lsGet(key);
      if (cur && (cur._s || 0) !== (expect || 0)) return { ok: false, current: cur };
      return lsSet(key, data) ? { ok: true } : { ok: false, error: 'storage' };
    }
    return new Promise(res => {
      const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), k = room + ':' + key;
      let out = { ok: false, error: 'idb' };
      const g = st.get(k);
      g.onsuccess = () => {
        let cur = g.result;
        if (cur === undefined) cur = lsGet(key);                // first write in this browser
        if (cur && (cur._s || 0) !== (expect || 0)) { out = { ok: false, current: cur }; return; }
        st.put(data, k); out = { ok: true };
      };
      tx.oncomplete = () => { if (out.ok && !lsSet(key, data)) out = { ok: false, error: 'storage' }; res(out); };
      tx.onerror = tx.onabort = () => res({ ok: false, error: 'idb' });
    });
  }
  function cas(key, expect, data) {
    if (!useSb) return localCas(key, expect, data);
    return (async () => {
      const upd = await sb.from(TABLE).update({ data, updated_at: new Date().toISOString() })
        .eq('room', room).eq('key', key).eq('data->>_s', String(expect || 0)).select('key');
      if (upd.error) { setStatus('error', errText(upd.error)); return { ok: false, error: upd.error.message }; }
      if (upd.data && upd.data.length) { setStatus('ok'); return { ok: true }; }
      const cur = await load(key);
      if (cur && cur._s !== undefined && (cur._s || 0) !== (expect || 0)) return { ok: false, current: cur };
      // no row yet (first write ever) or a legacy row without a version: write it outright
      const ins = await sb.from(TABLE).upsert({ room, key, data, updated_at: new Date().toISOString() });
      if (ins.error) { setStatus('error', errText(ins.error)); return { ok: false, error: ins.error.message }; }
      setStatus('ok'); return { ok: true };
    })();
  }

  /* Supabase client without the realtime subscription (enough for signing in and the tournament list) */
  function connect() { if (useSb && !sb) sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey); }
  let inited = false;
  async function init() {
    if (inited) return;
    inited = true;
    if (!useSb) {
      if (window.BroadcastChannel) {
        bc = new BroadcastChannel('pgo:' + room);
        bc.onmessage = e => emit(e.data.key, e.data.data);
      }
      window.addEventListener('storage', e => {
        if (e.key && e.key.startsWith(`pgo:${room}:`) && e.newValue) {
          try { emit(e.key.split(':')[2], JSON.parse(e.newValue)); } catch (err) { /* ignore */ }
        }
      });
      setStatus('local');
      return;
    }
    connect();
    if (!realtime) { setStatus('ok'); return; }
    ch = sb.channel('room-' + room)
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLE, filter: `room=eq.${room}` }, p => {
        const r = p.new;
        if (!r || !r.key) return;
        // "live" is small and arrives in the payload; big docs (logos, photos) are re-fetched
        if (r.key === 'live' && r.data) emit('live', r.data);
        else if (listeners[r.key]) load(r.key).then(d => d && emit(r.key, d));
      })
      .subscribe(st => {
        if (st === 'SUBSCRIBED') { setStatus('ok'); Object.keys(listeners).forEach(k => load(k).then(d => d && emit(k, d))); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') setStatus('error', 'Aloqa uzildi, qayta ulanmoqda…');
      });
  }

  return {
    room, roomParam, mode: useSb ? 'supabase' : 'local', connect, init, load, loadStrict, set, cas,
    on(key, f) { (listeners[key] = listeners[key] || []).push(f); },
    onStatus(f) { statusCb = f; },
    /* Re-read state periodically (safety net for the overlay, the only channel for the public page) */
    poll(ms, keys) { if (useSb) setInterval(() => (keys || ['live', 'history']).forEach(k => load(k).then(d => d && emit(k, d))), ms); },
    /* Who has this tournament open right now: cb({admin, overlay}) — admin panels and OBS overlays */
    presence(id, kind, cb) {
      cb = cb || (() => {});
      const count = list => { const n = { admin: 0, overlay: 0, by: {} }; list.forEach(x => { const o = x.kind === 'overlay', who = o && /@(.+)$/.exec(x.id || ''); n[o ? 'overlay' : 'admin']++; if (who) n.by[who[1]] = (n.by[who[1]] || 0) + 1; }); return n; };   // by: overlays of each streamer (id "…@login")
      if (useSb) {
        if (!ch) return;
        ch.on('presence', { event: 'sync' }, () => {
          const st = ch.presenceState();
          cb(count(Object.keys(st).map(k => (st[k] || [])[0] || {})));
        });
        const go = () => ch.track({ id, kind }).catch(() => {});
        go(); setTimeout(go, 3000); setTimeout(go, 10000); setInterval(go, 60000);   // also after a reconnect
        return;
      }
      if (!window.BroadcastChannel) return;                 // local mode: other tabs of this browser
      const pc = new BroadcastChannel('pgo-pr:' + room), seen = {};
      pc.onmessage = e => { const m = e.data || {}; if (m.bye) delete seen[m.id]; else seen[m.id] = { kind: m.kind, t: Date.now() }; };
      const tick = () => {
        pc.postMessage({ id, kind });
        const now = Date.now(); Object.keys(seen).forEach(k => { if (now - seen[k].t > 6000) delete seen[k]; });
        cb(count([{ id, kind }].concat(Object.keys(seen).map(k => ({ id: k, kind: seen[k].kind })))));
      };
      tick(); setInterval(tick, 2000);
      window.addEventListener('pagehide', () => pc.postMessage({ id, bye: true }));
    },
    /* viewer voting: one vote per device in one poll; the server checks that the poll is open (sql/votes.sql) */
    /* ---------- captain's form, prediction game, backups in the cloud (closed tables, reached through functions) ---------- */
    async rpc(fn, args) {
      connect();
      try { const { data, error } = await sb.rpc(fn, args); return error ? { error: error.message } : { data }; } catch (e) { return { error: 'Aloqa yo\'q' }; }
    },
    /* room ID and password of the matches: null = could not be read */
    async codes() {
      if (useSb) { const r = await this.rpc('overlay_codes', { r: room }); return r.data || null; }
      const c = lsGet('codes') || {}; return Object.keys(c).map(n => Object.assign({ no: +n }, c[n])).filter(x => x.at > Date.now() - 432e5);
    },
    async codeSet(n, rid, pass) {
      if (useSb) { const r = await this.rpc('overlay_code_set', { r: room, n, rid, pass }); return r.error ? 'Saqlanmadi: ' + r.error : r.data || null; }
      const c = lsGet('codes') || {}; if (rid || pass) c[n] = { id: rid, pw: pass, at: Date.now() }; else delete c[n]; lsSet('codes', c); return null;
    },
    async codesGet(k) {
      if (useSb) { const r = await this.rpc('overlay_codes_get', { k }); return r.data || null; }
      return (lsGet('forms') || {})[k] ? this.codes() : [];
    },
    /* links of the captains and what they have sent: [{team, k, status, at, data}] or null */
    async forms(teams) {
      if (useSb) { const r = await this.rpc('overlay_forms', { r: room, teams: teams || [] }); return r.data || null; }
      const f = lsGet('forms') || {}; (teams || []).forEach(t => { if (!Object.values(f).some(x => x.team === t)) f['k' + U.uid() + U.uid()] = { team: t, status: 'open', at: '' }; }); lsSet('forms', f);
      return Object.keys(f).map(k => Object.assign({ k }, f[k], { data: f[k].status === 'sent' ? f[k].data : null }));
    },
    async formGet(k) {
      if (useSb) { const r = await this.rpc('overlay_form_get', { k }); return r.error ? undefined : r.data; }
      const f = (lsGet('forms') || {})[k]; return f ? { room, team: f.team, status: f.status, data: f.data } : null;
    },
    async formSend(k, d) {
      if (useSb) { const r = await this.rpc('overlay_form_send', { k, d }); return r.error ? 'Yuborilmadi. Internetni tekshirib, qayta urinib ko\'ring' : r.data || null; }
      const f = lsGet('forms') || {}; if (!f[k]) return 'Havola eskirgan'; Object.assign(f[k], { status: 'sent', at: String(Date.now()), data: d }); lsSet('forms', f); return null;
    },
    async formMark(t, s, ver) {
      if (useSb) { const r = await this.rpc('overlay_form_mark', { r: room, t, s, ver }); return r.error || r.data || null; }
      const f = lsGet('forms') || {}, x = Object.values(f).find(y => y.team === t); if (!x || x.at !== ver) return 'Sardor yangi ma\'lumot yubordi, qayta ko\'ring'; x.status = s; lsSet('forms', f); return null;
    },
    async predict(device, nick, team) {
      if (useSb) { const r = await this.rpc('overlay_predict', { r: room, d: device, n: nick, t: team }); return r.error ? 'Bashorat yuborilmadi, qayta urinib ko\'ring' : r.data || null; }
      const m = (await this.predictBoard(device)).match; if (!m) return 'Bu match uchun bashorat yopildi';
      const v = lsGet('pred') || {}; (v[m] = v[m] || {})[device] = { nick, team }; lsSet('pred', v); return null;
    },
    /* {match (open for guesses, or null), count, mine, me: {pos, pts, hits, n}, top: [...]}; undefined: could not be read */
    async predictBoard(device) {
      if (useSb) { const r = await this.rpc('overlay_predict_board', { r: room, d: device }); return r.error ? undefined : r.data; }
      const v = lsGet('pred') || {}, l = lsGet('live') || {}, h = (lsGet('history') || {}).matches || [], c = U.normConfig(lsGet('config')), key = m => (m.sid || 'main') + ':' + m.no, cur = c.stageId + ':' + l.matchNo;
      const match = c.predict && !l.startedAt && !Object.values(l.players || {}).some(p => p.st === 'd' || p.k) && !h.some(m => key(m) === cur) ? cur : null, sc = {};
      h.forEach(m => Object.entries(v[key(m)] || {}).forEach(([d, x]) => { const p = (m.teams[x.team] || {}).place, s = sc[d] = sc[d] || { pts: 0, hits: 0, n: 0 }; s.nick = x.nick; s.n++; if (p === 1) { s.hits++; s.pts += 10; } else if (p === 2 || p === 3) s.pts += 3; }));
      const top = Object.keys(sc).map(d => Object.assign({ me: d === device }, sc[d])).sort((a, b) => b.pts - a.pts || b.hits - a.hits || a.n - b.n); top.forEach((x, i) => { x.pos = i + 1; });
      return { match, count: Object.keys(v[match] || {}).length, mine: ((v[match] || {})[device] || {}).team || null, me: top.find(x => x.me) || null, top: top.filter(x => x.pts) };
    },
    async backups() { if (!useSb) return []; const r = await this.rpc('overlay_backups_list', { r: room }); return r.data || null; },
    async backupNow() { if (!useSb) return null; const r = await this.rpc('overlay_backup_now', { r: room }); return r.error || r.data || null; },
    async backupGet(i) { const r = await this.rpc('overlay_backup_get', { r: room, i: +i }); return r.data || null; },
    async vote(poll, device, team) {
      if (!useSb) { const v = lsGet('votes:' + poll) || {}; if (v[device]) return 'Siz allaqachon ovoz bergansiz'; v[device] = team; lsSet('votes:' + poll, v); return null; }
      connect();
      const { data, error } = await sb.rpc('overlay_vote', { r: room, p: poll, d: device, t: team });
      return error ? 'Ovoz yuborilmadi, qayta urinib ko\'ring' : data || null;
    },
    /* {teamId: votes}, or null when it could not be read */
    async votes(poll) {
      const out = {};
      if (!useSb) { Object.values(lsGet('votes:' + poll) || {}).forEach(t => { out[t] = (out[t] || 0) + 1; }); return out; }
      connect();
      const { data, error } = await sb.rpc('overlay_poll_results', { r: room, p: poll });
      if (error) return null;
      (data || []).forEach(x => { out[x.team] = +x.votes; });
      return out;
    },
    /* a streamer's own badge, tied to the login: the same in every tournament (sql/brands.sql).
       brand(): the badge, null = none yet, undefined = nothing new since the last call (or no connection) */
    async brand(login) {
      if (!useSb) { try { return JSON.parse(localStorage.getItem('pgo:brands:' + login)) || this.roomBrand(login); } catch (e) { return null; } }
      connect();
      const { data, error } = await sb.rpc('overlay_brand', { l: login, since: brandAt[login] || null });
      if (error) return undefined;
      if (!data) return this.roomBrand(login);
      if (!data.data) return undefined;
      brandAt[login] = data.at; return data.data;
    },
    /* entered before badges were tied to the login */
    async roomBrand(login) { return load('brand:' + login); },
    /* saves the signed-in user's badge; the copy in the tournament makes open overlays re-read it at once
       (and overlays opened in OBS before this version still read that copy) */
    async setBrand(login, data) {
      brandNext = data; if (brandBusy) return null;
      brandBusy = true; let err = null, last = data;
      while (brandNext) {
        const d = last = brandNext; brandNext = null;
        if (!useSb) localStorage.setItem('pgo:brands:' + login, JSON.stringify(d));
        else { const r = await sb.rpc('overlay_brand_set', { d }); err = r.error ? r.error.message : r.data || null; }
      }
      brandBusy = false;
      if (!err) set('brand:' + login, last);
      return err;
    },
    async user() { if (!useSb) return { email: 'local' }; const { data } = await sb.auth.getSession(); return data.session ? data.session.user : null; },
    async token() { if (!useSb) return ''; const { data } = await sb.auth.getSession(); return data.session ? data.session.access_token : ''; },
    async signIn(email, password) { const { error } = await sb.auth.signInWithPassword({ email: U.loginEmail(email), password }); return error ? error.message : null; },
    async signOut() { if (useSb) await sb.auth.signOut(); },
    /* ---------- tournaments and their admins ---------- */
    /* {email, owner}: the owner manages every tournament and its admins */
    async me() {
      if (!useSb) return { email: 'local', owner: true };
      const u = await this.user(); if (!u) return null;
      const { data } = await sb.from('overlay_owners').select('email').eq('email', u.email.toLowerCase()).maybeSingle();
      return { email: u.email.toLowerCase(), owner: !!data };
    },
    /* tournaments this account may run (all of them for the owner) */
    async rooms() {
      if (!useSb) return [{ room, name: room.toUpperCase() }];
      const { data, error } = await sb.from('overlay_rooms').select('room,name,created_at').order('created_at');
      if (error) throw error;
      return data || [];
    },
    async createRoom(name) {
      const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'turnir';
      const id = base + '-' + Math.random().toString(36).slice(2, 6);
      const { error } = await sb.from('overlay_rooms').insert({ room: id, name: name.trim().toUpperCase() });
      return error ? { error: error.message } : { room: id };
    },
    /* a document of another tournament (used when a new one starts as a copy) */
    async roomDoc(r, key) { const { data, error } = await sb.from(TABLE).select('data').eq('room', r).eq('key', key).maybeSingle(); if (error) throw error; return data ? data.data : null; },
    async setRoomDoc(r, key, data) { const { error } = await sb.from(TABLE).upsert({ room: r, key, data, updated_at: new Date().toISOString() }); if (error) throw error; },
    async renameRoom(r, name) { const { error } = await sb.from('overlay_rooms').update({ name: name.trim().toUpperCase() }).eq('room', r); return error ? error.message : null; },
    /* deletes the tournament with all its data (teams, results, maps) */
    /* ---------- music files ---------- */
    /* Supabase: public file storage (folder = tournament). Local mode: IndexedDB of this browser. */
    async uploadMedia(file) {
      if (!useSb) {
        const id = 'idb:' + Math.random().toString(36).slice(2, 10), db = await idbOpen();
        await new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(file, 'media:' + id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
        return { url: id };
      }
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-60);
      const path = `${room}/${Date.now().toString(36)}-${safe}`;
      const { error } = await sb.storage.from('overlay-media').upload(path, file, { contentType: file.type || 'audio/mpeg', upsert: false });
      if (error) return { error: /maximum allowed size|too large/i.test(error.message) ? 'Fayl juda katta (30 MB gacha)' : /mime|type/i.test(error.message) ? 'Bu audio formati qabul qilinmaydi (MP3, M4A, WAV, OGG)' : error.message };
      return { url: sb.storage.from('overlay-media').getPublicUrl(path).data.publicUrl };
    },
    async deleteMedia(url) {
      if (!url) return;
      if (url.startsWith('idb:')) { try { const db = await idbOpen(); db.transaction('kv', 'readwrite').objectStore('kv').delete('media:' + url); } catch (e) { /* ignore */ } return; }
      const m = /\/overlay-media\/(.+)$/.exec(url); if (m && sb) await sb.storage.from('overlay-media').remove([decodeURIComponent(m[1])]);
    },
    /* playable address of an uploaded track */
    async mediaUrl(url) {
      if (!url || !url.startsWith('idb:')) return url;
      try {
        const db = await idbOpen();
        const blob = await new Promise(res => { const g = db.transaction('kv').objectStore('kv').get('media:' + url); g.onsuccess = () => res(g.result); g.onerror = () => res(null); });
        return blob ? URL.createObjectURL(blob) : null;
      } catch (e) { return null; }
    },
    async deleteRoom(r) {
      try { const { data } = await sb.storage.from('overlay-media').list(r, { limit: 1000 }); if (data && data.length) await sb.storage.from('overlay-media').remove(data.map(f => r + '/' + f.name)); } catch (e) { /* files are best effort */ }
      const a = await sb.from('overlay_state').delete().eq('room', r); if (a.error) return a.error.message;
      const b = await sb.from('overlay_rooms').delete().eq('room', r); return b.error ? b.error.message : null;
    },
    /* members of a tournament: [{email, role: 'admin' | 'streamer'}] */
    async roomAdmins(r) {
      if (!useSb) return [];
      const { data } = await sb.from('overlay_room_admins').select('email,role').eq('room', r).order('added_at');
      return (data || []).map(x => ({ email: x.email, role: x.role || 'admin' }));
    },
    /* the account is made right away with the password the admin gives (nobody signs up by themselves) */
    async addRoomAdmin(r, email, role, password) {
      const { data, error } = await sb.rpc('overlay_member_add', { r, em: email, pw: password || '', rl: role === 'streamer' ? 'streamer' : 'admin' });
      return error ? error.message : data || null;
    },
    async setMemberPassword(r, email, password) {
      const { data, error } = await sb.rpc('overlay_member_password', { r, em: email, pw: password || '' });
      return error ? error.message : data || null;
    },
    async delRoomAdmin(r, email) { const { error } = await sb.from('overlay_room_admins').delete().eq('room', r).eq('email', email); return error ? error.message : null; }
  };
})();
