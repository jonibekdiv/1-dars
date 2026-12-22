/* Viewers vote for the team they expect to win; the overlay shows the percentages */
(() => {
  const { esc } = U;
  const $ = id => document.getElementById(id);
  let cfg = null, poll = null, votes = {}, msg = '', busy = false, last = '';
  const dev = (() => {
    try { let d = localStorage.getItem('pgo:device'); if (!d) { d = U.uid() + U.uid() + U.uid(); localStorage.setItem('pgo:device', d); } return d; }
    catch (e) { return U.uid() + U.uid() + U.uid(); }
  })();
  const mine = () => { try { return localStorage.getItem('pgo:vote:' + poll.id) || ''; } catch (e) { return ''; } };

  function render() {
    if (!cfg) return;
    document.documentElement.classList.toggle('winter', cfg.theme === 'winter');
    let html;
    if (!poll) html = '<p class="hint">Hozircha so\'rov yo\'q. Birozdan so\'ng qayta kiring.</p>';
    else {
      const total = Object.values(votes).reduce((a, b) => a + b, 0), my = mine(), show = my || !poll.open;
      html = `<h2>${poll.open ? 'Kim yutadi?' : 'Ovoz berish yopildi'} · ${total} ta ovoz</h2>` + (msg ? `<p class="hint">${esc(msg)}</p>` : '') +
        '<div class="vl">' + U.teams(cfg).map(t => {
          const pc = total ? Math.round(100 * (votes[t.id] || 0) / total) : 0;
          return `<button data-t="${esc(t.id)}" class="${my === t.id ? 'on' : ''}" ${show || busy ? 'disabled' : ''}>${show ? `<i style="width:${pc}%"></i>` : ''}${t.logo ? `<img src="${esc(t.logo)}" alt="">` : ''}<b>${esc(t.name || t.tag)}</b>${show ? `<span>${pc}%</span>` : ''}</button>`;
        }).join('') + '</div>';
    }
    if (html !== last) { last = html; $('main').innerHTML = html; }
    $('brand').innerHTML = `${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.title)}</b><span>${esc(cfg.stage)}</span></div>`;
  }
  async function refresh() {
    const [l, p] = await Promise.all([Store.load('live'), Store.load('pub')]);
    if (p) cfg = U.normConfig(p);
    if (l) { const np = (l.show || {}).poll || null; if ((np || {}).id !== (poll || {}).id) { votes = {}; msg = ''; } poll = np; }
    if (poll) { const v = await Store.votes(poll.id); if (v) votes = v; }
    render();
  }
  $('main').addEventListener('click', async e => {
    const b = e.target.closest('button[data-t]'); if (!b || busy || !poll) return;
    busy = true; render();
    const err = await Store.vote(poll.id, dev, b.dataset.t);
    busy = false;
    msg = err || 'Ovozingiz qabul qilindi!';
    if (!err) { try { localStorage.setItem('pgo:vote:' + poll.id, b.dataset.t); } catch (x) { /* private mode */ } }
    await refresh();
  });
  (async () => {
    await Store.init();
    await refresh();
    if (!cfg) $('main').innerHTML = '<p class="hint">Turnir topilmadi.</p>';
    setInterval(refresh, 6000);
  })();
})();
