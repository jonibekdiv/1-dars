/* Public archive: only tournaments whose admin switched "Ochiq arxivda ko'rinsin" on */
(() => {
  const { esc } = U;
  const C = window.OVERLAY_CONFIG || {};
  const main = document.getElementById('main');

  async function read() {
    if (!(C.supabaseUrl && C.supabaseKey && window.supabase)) {          // local mode: this browser's tournament
      const room = new URLSearchParams(location.search).get('room') || C.room || 'main';
      const get = k => { try { return JSON.parse(localStorage.getItem(`pgo:${room}:${k}`)); } catch (e) { return null; } };
      const p = get('pub'); return p && p.archive ? [{ room, pub: p, history: get('history') }] : [];
    }
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
    const a = await sb.from('overlay_state').select('room,data,updated_at').eq('key', 'pub').eq('data->>archive', 'true').order('updated_at', { ascending: false }).limit(60);
    if (a.error) throw a.error;
    if (!a.data.length) return [];
    const b = await sb.from('overlay_state').select('room,data').eq('key', 'history').in('room', a.data.map(x => x.room));
    if (b.error) throw b.error;
    const h = {}; b.data.forEach(x => { h[x.room] = x.data; });
    return a.data.map(x => ({ room: x.room, pub: x.data, history: h[x.room] }));
  }
  function show(list) {
    document.documentElement.classList.toggle('winter', !!list[0] && (list[0].pub || {}).theme === 'winter');   // look of the latest tournament
    const best = {}, rec = (k, v, who, where) => { if (v > 0 && (!best[k] || v > best[k].v)) best[k] = { v, who, where }; };
    const cards = list.map(x => {
      const cfg = U.normConfig(x.pub), hist = U.normHist(x.history), ix = U.index(cfg);
      if (!hist.matches.length) return '';
      // the champion is decided in the latest stage that has matches
      const sid = hist.matches[hist.matches.length - 1].sid || 'main';
      cfg.stageId = cfg.stages.some(s => s.id === sid) ? sid : cfg.stageId;
      const sh = U.stageHist(cfg, hist), top = U.overall(cfg, sh).slice(0, 3), mp = U.matchPoint(cfg, sh);
      if (mp.champ) { const i = top.findIndex(r => r.t.id === mp.champ), c = U.overall(cfg, sh).find(r => r.t.id === mp.champ); if (i >= 0) top.splice(i, 1); top.unshift(c); top.length = Math.min(3, top.length); }
      hist.matches.forEach(m => {
        const where = `${cfg.title} · match ${m.no}`;
        Object.keys(m.players || {}).forEach(id => { const e = ix.p[id]; if (!e) return; rec('pk', m.players[id].k || 0, `${e.p.name} (${U.tag(e.t)})`, where); rec('pd', Math.round(+m.players[id].dmg || 0), `${e.p.name} (${U.tag(e.t)})`, where); });
        Object.keys(m.teams || {}).forEach(id => { const t = ix.t[id]; if (!t) return; const r = m.teams[id]; rec('tk', r.elims || 0, t.name || U.tag(t), where); rec('tp', U.placePts(cfg, r.place) + (r.elims || 0) * (cfg.points.kill || 0), t.name || U.tag(t), where); });
      });
      const link = 'table.html?room=' + encodeURIComponent(x.room);
      return `<div class="ar"><h2><a href="${link}">${esc(cfg.title)} ›</a></h2><p class="hint">${esc(U.stage(cfg).name)} · ${hist.matches.length} match</p>
        <table><tr><th>#</th><th class="l">Jamoa</th><th>Kill</th><th>Jami</th></tr>${top.map((r, i) => `<tr class="${i ? '' : 'top'}"><td class="n">${i ? i + 1 : '🏆'}</td><td class="l"><a class="pl" href="${link}#team=${encodeURIComponent(r.t.id)}">${esc(r.t.name || U.tag(r.t))}</a></td><td>${r.elims}</td><td class="t">${r.total}</td></tr>`).join('')}</table></div>`;
    }).join('');
    const R = [['pk', 'Bir matchda eng ko\'p kill'], ['pd', 'Eng katta damage'], ['tk', 'Jamoa kill rekordi'], ['tp', 'Eng ko\'p ochko (bir match)']];
    main.innerHTML = cards ? `<h2>Rekordlar</h2><div class="tiles">${R.filter(r => best[r[0]]).map(r => `<div><b>${best[r[0]].v}</b>${r[1]}<br><strong>${esc(best[r[0]].who)}</strong><br><small>${esc(best[r[0]].where)}</small></div>`).join('')}</div>${cards}` : '<p class="hint">Arxivda hali turnir yo\'q. Turnir admini uni Sozlamalar bo\'limida qo\'shadi.</p>';
  }
  read().then(show).catch(() => { main.innerHTML = '<p class="hint">Arxiv yuklanmadi. Sahifani yangilang.</p>'; });
})();
