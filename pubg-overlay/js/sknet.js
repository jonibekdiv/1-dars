/* Private channel between a streamer's control page and the streamer's OBS overlay.
   No account and no database: a random secret in the link names the channel (Supabase Realtime "broadcast"),
   so only people holding the link can talk on it. Without Supabase settings the same thing works between
   tabs of one browser (BroadcastChannel), which is enough to try it out. */
const SkNet = (() => {
  const C = window.OVERLAY_CONFIG || {};
  const useSb = !!(C.supabaseUrl && C.supabaseKey && window.supabase);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const EVENTS = ['kill', 'profile', 'hello'];

  /* a fresh secret: 24 random characters */
  function newToken() {
    const a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a, v => (v % 36).toString(36)).join('') + Math.random().toString(36).slice(2, 10);
  }
  const cleanToken = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
  const validToken = t => cleanToken(t).length >= 16;

  /* h: { msg(event, payload), presence({ctl, overlay}), open() }  ->  { send(event, payload), mode } */
  function join(token, kind, h) {
    const id = uid(), name = 'sk-' + cleanToken(token);
    h = h || {};
    const count = list => { const n = { ctl: 0, overlay: 0 }; list.forEach(k => { n[k === 'overlay' ? 'overlay' : 'ctl']++; }); return n; };
    if (useSb) {
      const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const ch = sb.channel(name, { config: { broadcast: { self: false }, presence: { key: id } } });
      let ready = false; const queue = [];
      EVENTS.forEach(ev => ch.on('broadcast', { event: ev }, m => h.msg && h.msg(ev, m.payload)));
      ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); h.presence && h.presence(count(Object.keys(st).map(k => ((st[k] || [])[0] || {}).kind))); });
      const post = m => Promise.resolve(ch.send(m)).catch(() => {});
      ch.subscribe(s => {
        if (s === 'SUBSCRIBED') { ready = true; ch.track({ kind }).catch(() => {}); queue.splice(0).forEach(post); h.open && h.open(); }
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { ready = false; h.closed && h.closed(); }
      });
      setInterval(() => { if (ready) ch.track({ kind }).catch(() => {}); }, 60000);                 // keeps the "connected" mark fresh
      return { mode: 'supabase', send: (event, payload) => { const m = { type: 'broadcast', event, payload }; if (ready) post(m); else queue.push(m); } };
    }
    // no internet settings: other tabs of this browser
    const bc = new BroadcastChannel(name), seen = {};
    bc.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'm' && h.msg) h.msg(m.event, m.payload);
      else if (m.t === 'p') seen[m.id] = { kind: m.kind, at: Date.now() };
      else if (m.t === 'bye') delete seen[m.id];
    };
    const tick = () => {
      bc.postMessage({ t: 'p', id, kind });
      const now = Date.now(); Object.keys(seen).forEach(k => { if (now - seen[k].at > 6000) delete seen[k]; });
      h.presence && h.presence(count([kind].concat(Object.keys(seen).map(k => seen[k].kind))));
    };
    tick(); setInterval(tick, 2000); addEventListener('pagehide', () => bc.postMessage({ t: 'bye', id }));
    setTimeout(() => h.open && h.open(), 0);
    return { mode: 'local', send: (event, payload) => bc.postMessage({ t: 'm', event, payload }) };
  }
  return { join, newToken, cleanToken, validToken, mode: useSb ? 'supabase' : 'local' };
})();
