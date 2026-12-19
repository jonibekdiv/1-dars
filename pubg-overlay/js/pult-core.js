/* Streamer pult: pure logic, no DOM (so it is unit-tested in Node).
   Which scene buttons exist, what each one writes into live.show, and how the scene music follows —
   the same rules as the admin panel's scene buttons (js/admin.js: sceneKey / A.scene / sceneMusic). */
const PultCore = (() => {
  const HOLD_MS = 400;                       // a button fires after being held this long (no accidental taps on air)
  const BUTTONS = [
    { id: 'soon', label: 'Kutish' }, { id: 'stats', label: 'Statistika' },
    { id: 'overall', label: 'Reyting' }, { id: 'champion', label: '🏆 Chempion' },
    { id: 'results', label: 'Match natijasi' }, { id: 'top', label: 'Top fraggers' },
    { id: 'map', label: 'Xarita' }, { id: 'highlights', label: 'Highlights' },
    { id: 'break', label: 'Tanaffus' }
  ];
  const INFO_H1 = { soon: 'STARTING SOON', break: 'BE RIGHT BACK' };
  const NAMES = { stats: 'Statistika', overall: 'Reyting', champion: 'Chempion', results: 'Match natijasi', mvp: 'Top fraggers', map: 'Xarita', highlights: 'Highlights' };
  const INFO_NAMES = { soon: 'Kutish', break: 'Tanaffus', next: 'Keyingi match' };

  /* identifies "which scene is on": the scene plus its variant (info kind, MVP scope, card) */
  const sceneKey = sh => !sh.scene ? '' : sh.scene + (sh.scene === 'mvp1' ? ':' + ((sh.mvp || {}).scope || '') : sh.scene === 'info' ? ':' + ((sh.info || {}).kind || '') : sh.scene === 'card' ? ':' + (sh.card || '') : '');
  const winner = (cfg, live) => cfg.teams.find(t => (live.teams[t.id] || {}).place === 1) || null;

  /* the fields a button writes into live.show; null = this button cannot be used right now */
  function showPatch(id, cfg, live) {
    switch (id) {
      case 'soon': case 'break': return { scene: 'info', info: { kind: id, h1: INFO_H1[id], h2: cfg.stage, layout: 'full', cd: null } };
      case 'stats': return { scene: 'stats' };
      case 'map': return { scene: 'map' };
      case 'top': return { scene: 'mvp' };
      case 'overall': case 'results': case 'highlights': return { scene: id, page: 0 };
      case 'champion': { const w = winner(cfg, live); return w ? { scene: 'champion', sceneTeam: w.id } : null; }
      default: return null;
    }
  }
  function isOn(id, cfg, live) {
    const p = showPatch(id, cfg, live);
    return !!p && sceneKey(live.show) === sceneKey(Object.assign({}, live.show, p));
  }

  /* ---------- scene music (same rules as the admin panel) ---------- */
  const MU = show => Object.assign({ id: null, playing: false, vol: 70, loop: false, mode: 'list', cmd: null }, show.music);
  function musicBack(m) {                    // back to what played before the scene music started
    const p = m.prev || {}, r = Object.assign({}, m, { id: p.playing ? p.id : null, playing: !!p.playing, cmd: U.uid() });
    delete r.auto; delete r.prev; return r;
  }
  /* the music the screen should have once `next` is shown (null = leave it alone) */
  function sceneMusic(cfg, cur, next) {
    if (cur.autoMusic === false) return null;
    const m = MU(cur), k = U.musicKey(next), t = k && U.track(cfg, cfg.musicMap[k]);
    if (t) {
      if (m.auto && m.id === t.id && m.playing) return null;               // already playing it
      const prev = m.auto ? m.prev : { id: m.id, playing: !!m.playing };
      return Object.assign(m, { id: t.id, playing: true, cmd: U.uid(), auto: k === 'champion' ? 'once' : 'loop', prev });
    }
    return m.auto ? musicBack(m) : null;
  }
  function withShow(cfg, live, patch) {      // a new live with `patch` applied to its show (and the music following)
    const out = U.clone(live), next = Object.assign({}, out.show, patch), mus = sceneMusic(cfg, live.show, next);
    out.show = next;
    if (mus) out.show.music = U.clone(mus);
    return out;
  }
  const close = (cfg, live) => withShow(cfg, live, { scene: null });
  /* turning a scene OFF: only when that scene (by sceneKey at press time) is still on air; null otherwise,
     so a change another admin made meanwhile is never closed by mistake */
  const closeIf = (key, cfg, live) => sceneKey(live.show) === key ? close(cfg, live) : null;
  /* shows the scene (it stays on when it already is: safe to repeat); null when the button is unavailable */
  function show(id, cfg, live) {
    const patch = showPatch(id, cfg, live);
    return patch ? withShow(cfg, live, patch) : null;
  }
  /* like show(), but null when the scene is already on: a retry after a conflict must not reset what another admin set
     (countdown, custom title, page) */
  const showOnce = (id, cfg, live) => isOn(id, cfg, live) ? null : show(id, cfg, live);
  /* close whatever is on air; null (nothing to write) when nothing is */
  const closeAny = (cfg, live) => live.show.scene ? close(cfg, live) : null;
  /* a toggling press: shows the scene, or closes it when it is already on */
  function apply(id, cfg, live) {
    return isOn(id, cfg, live) ? close(cfg, live) : show(id, cfg, live);
  }

  function nowLabel(show) {
    if (!show.scene) return "O'YIN";
    if (show.scene === 'info') return INFO_NAMES[(show.info || {}).kind] || 'INFO';
    return NAMES[show.scene] || String(show.scene).toUpperCase();
  }
  function pageInfo(cfg, show) {
    const paged = show.scene === 'results' || show.scene === 'overall';
    return { page: +show.page || 0, pages: paged ? U.pages(U.teams(cfg).length) : 1 };
  }
  /* one page forward (d = 1) or back (d = -1) inside the given (newest) state; null at the edge */
  function turnPage(cfg, live, d) {
    const pi = pageInfo(cfg, live.show), to = pi.page + d;
    return to < 0 || to >= pi.pages ? null : setPage(live, to);
  }
  function setPage(live, page) { const out = U.clone(live); out.show.page = page; return out; }

  /* ---------- writing live state safely (the same versioned save the admin panel uses) ---------- */
  const TRIES = 5, RETRY_MS = 1500;
  /* update(fn): fn gets a copy of the newest known live state and returns the new one (or null = nothing to write).
     A conflict (another admin saved first) re-runs fn on top of their state; a network error is retried after a pause.
     Updates run one after the other. */
  function createWriter({ store, server, me, wait }) {
    const sleep = wait || (ms => new Promise(r => setTimeout(r, ms)));
    let srv = U.normLive(U.clone(server)), count = 0, chain = Promise.resolve();
    async function run(fn) {
      let error = 'error';
      for (let i = 0; i < TRIES; i++) {
        const next = fn(U.normLive(U.clone(srv)));
        if (!next) return { ok: true, noop: true };
        const cand = U.clone(next); cand._s = (srv._s || 0) + 1; cand._w = me;
        const r = await store.cas('live', srv._s || 0, cand);
        if (r.ok) { srv = U.normLive(cand); return { ok: true }; }
        if (r.current) { srv = U.normLive(U.clone(r.current)); continue; }
        error = r.error || error;
        if (r.code === '42501') return { ok: false, error, code: r.code };      // not allowed: retrying can never help
        if (i < TRIES - 1) await sleep(RETRY_MS);
      }
      return { ok: false, error };
    }
    return {
      server: () => srv,
      adopt(live) { if ((live._s || 0) > (srv._s || 0)) srv = U.normLive(U.clone(live)); },
      pending: () => count,
      update(fn) {
        count++;
        const p = chain.then(() => run(fn)).finally(() => { count--; });
        chain = p.catch(() => {});
        return p;
      }
    };
  }

  return { HOLD_MS, BUTTONS, createWriter, sceneKey, showPatch, isOn, show, showOnce, apply, close, closeIf, closeAny, nowLabel, pageInfo, setPage, turnPage };
})();
if (typeof module !== 'undefined') module.exports = PultCore;
