/* E2E for the streamer pult. Run: (cd pubg-overlay && python3 -m http.server 8123 &) ; node tests/pult.e2e.js
   Uses local mode (config.js is replaced with an empty config), so no Supabase is touched. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:8123/';
const ROOM = 't1';
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

async function newPage(browser, seed = {}, opts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, hasTouch: false }, opts));
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OVERLAY_CONFIG={room:'${ROOM}'}` }));
  await page.addInitScript(([room, s]) => {
    if (sessionStorage.getItem('seeded')) return;           // seed once per tab, not on every reload
    sessionStorage.setItem('seeded', '1');
    for (const k of Object.keys(s)) localStorage.setItem(`pgo:${room}:${k}`, JSON.stringify(s[k]));
  }, [ROOM, seed]);
  page.on('pageerror', e => { console.log('     [pageerror] ' + e.message); process.exitCode = 1; });
  return page;
}
const liveOf = page => page.evaluate(room => JSON.parse(localStorage.getItem(`pgo:${room}:live`) || 'null'), ROOM);

/* ---------- Task 1: overlay mute ---------- */
test('overlay mute', async browser => {
  for (const [qs, want] of [['&preview&mute', true], ['&preview', false]]) {
    const page = await newPage(browser);
    await page.goto(`${BASE}overlay.html?room=${ROOM}${qs}`);
    await page.waitForFunction(() => window.__music);
    assert.equal(await page.evaluate(() => window.__music().muted), want, qs);
    await page.context().close();
  }
});

/* ---------- Task 4: the pult page ---------- */
const TEAMS = n => Array.from({ length: n }, (_, i) => ({ id: 't' + i, tag: 'T' + i, name: 'Team ' + i, players: [{ id: 'p' + i, name: 'P' + i }] }));
const seed = (n = 3, places = {}, show = {}) => ({ config: { teams: TEAMS(n) }, live: { teams: places, show } });
const pultUrl = (room = ROOM) => `${BASE}pult.html${room ? '?room=' + room : ''}`;
const ready = page => page.waitForFunction(() => window.__pult && window.__pult.ready);
const IDS = ['soon', 'stats', 'overall', 'champion', 'results', 'top', 'map', 'highlights', 'break'];

test('pult: nine buttons in the fixed order, preview iframe, EFIRDA label', async browser => {
  const page = await newPage(browser, seed(3, { t1: { place: 1 } }));
  await page.addInitScript(() => {                          // no enabled button may exist before the state is loaded
    window.__bad = 0;
    new MutationObserver(() => { if (!(window.__pult && window.__pult.ready)) window.__bad += document.querySelectorAll('#grid button[data-id]:not([disabled])').length; })
      .observe(document, { subtree: true, childList: true, attributes: true });
  });
  await page.goto(pultUrl()); await ready(page);
  assert.deepEqual(await page.$$eval('#grid button[data-id]', b => b.map(x => x.dataset.id)), IDS);
  assert.deepEqual((await page.$$eval('#grid button[data-id]', b => b.map(x => x.textContent.trim()))).slice(0, 2), ['Kutish', 'Statistika']);
  assert.equal(await page.$$eval('#grid button[data-id]:disabled', b => b.length), 0);
  assert.match(await page.textContent('#now'), /EFIRDA: O'YIN/);
  assert.match(await page.getAttribute('#preview iframe', 'src'), /overlay\.html\?room=t1&preview&mute$/);
  assert.equal(await page.evaluate(() => window.__bad), 0);
  await page.context().close();
});

test('pult: no ?room in the address gives a clear message and no buttons', async browser => {
  const page = await newPage(browser, seed());
  await page.goto(pultUrl('')); await page.waitForSelector('#msg:not(:empty)');
  assert.match(await page.textContent('#msg'), /\?room/);
  assert.equal(await page.$$eval('#grid button[data-id]:not([disabled])', b => b.length), 0);
  assert.equal(await page.evaluate(() => !!(window.__pult && window.__pult.ready)), false);
  await page.context().close();
});

test('pult: Chempion is disabled, with the reason, until a team is 1st', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  assert.equal(await page.isDisabled('button[data-id=champion]'), true);
  assert.match(await page.getAttribute('button[data-id=champion]', 'title'), /1-o'rin/);
  assert.equal(await page.isDisabled('button[data-id=soon]'), false);
  await page.context().close();
});

test('pult: page switcher shows only for multi-page scenes', async browser => {
  let page = await newPage(browser, seed(20, {}, { scene: 'results', page: 0 }));
  await page.goto(pultUrl()); await ready(page);
  assert.equal(await page.isVisible('#pager'), true);
  assert.equal((await page.textContent('#pg-label')).trim(), '1 / 2');
  await page.context().close();
  page = await newPage(browser, seed(20, {}, { scene: 'stats' }));
  await page.goto(pultUrl()); await ready(page);
  assert.equal(await page.isHidden('#pager'), true);
  assert.match(await page.textContent('#now'), /Statistika/);
  await page.context().close();
});

/* ---------- Task 5: hold to switch, close, pages ---------- */
const hold = async (page, sel, ms) => {
  const b = await page.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up();
};
const showOf = async page => ((await liveOf(page)) || { show: {} }).show || {};
const waitScene = (page, sc) => page.waitForFunction(([room, want]) => { const l = JSON.parse(localStorage.getItem(`pgo:${room}:live`) || 'null'); return !!l && !!l.show && l.show.scene === want; }, [ROOM, sc]);
const waitPage = (page, n) => page.waitForFunction(([room, want]) => { const l = JSON.parse(localStorage.getItem(`pgo:${room}:live`) || 'null'); return !!l && !!l.show && l.show.page === want; }, [ROOM, n]);

test('pult: a short tap does nothing, holding switches the scene on and the hold on again closes it', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await hold(page, 'button[data-id=soon]', 150); await page.waitForTimeout(700);
  assert.equal((await showOf(page)).scene || null, null);
  await hold(page, 'button[data-id=soon]', 650); await waitScene(page, 'info');
  assert.equal((await showOf(page)).info.kind, 'soon');
  await page.waitForSelector('button[data-id=soon].on');
  assert.match(await page.textContent('#now'), /Kutish/);
  await hold(page, 'button[data-id=soon]', 650); await waitScene(page, null);
  await page.waitForSelector('button[data-id=soon]:not(.on)');
  await page.context().close();
});

test('pult: the close button holds to end any scene', async browser => {
  const page = await newPage(browser, seed(3, {}, { scene: 'stats' }));
  await page.goto(pultUrl()); await ready(page);
  await hold(page, '#close', 650); await waitScene(page, null);
  assert.match(await page.textContent('#now'), /EFIRDA: O'YIN/);
  await page.context().close();
});

test('pult: scrolling (pointercancel) or leaving the button cancels the hold; the long-press menu is blocked', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  const b = await page.locator('button[data-id=soon]').boundingBox();
  await page.mouse.move(b.x + 10, b.y + 10); await page.mouse.down();
  await page.waitForTimeout(100);
  await page.dispatchEvent('button[data-id=soon]', 'pointercancel');
  await page.waitForTimeout(600); await page.mouse.up(); await page.waitForTimeout(300);
  assert.equal((await showOf(page)).scene || null, null);
  await page.mouse.move(b.x + 10, b.y + 10); await page.mouse.down();
  await page.waitForTimeout(100); await page.mouse.move(b.x + 10, b.y - 60);        // finger slides off the button
  await page.waitForTimeout(600); await page.mouse.up(); await page.waitForTimeout(300);
  assert.equal((await showOf(page)).scene || null, null);
  assert.equal(await page.$eval('button[data-id=soon]', el => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; }), true);
  await page.context().close();
});

test('pult: Chempion shows the 1st-place team', async browser => {
  const page = await newPage(browser, seed(3, { t1: { place: 1 } }));
  await page.goto(pultUrl()); await ready(page);
  await hold(page, 'button[data-id=champion]', 650); await waitScene(page, 'champion');
  assert.equal((await showOf(page)).sceneTeam, 't1');
  await page.context().close();
});

test('pult: page buttons turn the pages of a multi-page scene', async browser => {
  const page = await newPage(browser, seed(20, {}, { scene: 'results', page: 0 }));
  await page.goto(pultUrl()); await ready(page);
  await page.click('#pg-next'); await waitPage(page, 1);
  assert.equal((await page.textContent('#pg-label')).trim(), '2 / 2');
  assert.equal(await page.isDisabled('#pg-next'), true);
  await page.click('#pg-prev'); await waitPage(page, 0);
  assert.equal((await page.textContent('#pg-label')).trim(), '1 / 2');
  await page.context().close();
});

test('pult: other show settings survive a scene change', async browser => {
  const page = await newPage(browser, seed(3, {}, { ranking: false, lower: false }));
  await page.goto(pultUrl()); await ready(page);
  await hold(page, 'button[data-id=map]', 650); await waitScene(page, 'map');
  const sh = await showOf(page);
  assert.equal(sh.ranking, false); assert.equal(sh.lower, false);
  await page.context().close();
});

test('pult: a save that lost the race to another admin is redone on top of their change', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await page.evaluate(room => {                              // another admin saves first: version 5, stinger off
    const l = JSON.parse(localStorage.getItem(`pgo:${room}:live`) || '{}');
    l._s = 5; l.show = Object.assign({}, l.show, { stinger: false });
    localStorage.setItem(`pgo:${room}:live`, JSON.stringify(l));
  }, ROOM);
  await hold(page, 'button[data-id=soon]', 650); await waitScene(page, 'info');
  const l = await liveOf(page);
  assert.equal(l._s, 6); assert.equal(l.show.stinger, false);
  await page.context().close();
});

/* ---------- Task 6: the link and the docs ---------- */
test('pult link is offered on the tournaments page and documented', async () => {
  const admin = fs.readFileSync(path.join(__dirname, '../js/admin.js'), 'utf8');
  assert.match(admin, /data-a="copy" data-v="\$\{esc\(base \+ 'pult\.html\?room=' \+ encodeURIComponent\(r\.room\)\)\}">Pult havolasi</);
  const readme = fs.readFileSync(path.join(__dirname, '../README.md'), 'utf8');
  assert.match(readme, /pult\.html\?room=/);
  assert.match(readme, /Strimer pulti/);
});

/* ---------- final-review fixes ---------- */
test('pult: a permission error is shown once, clearly, with a sign-out button (no useless retries)', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await page.evaluate(() => { window.__casCalls = 0; Store.cas = async () => { window.__casCalls++; return { ok: false, error: 'new row violates row-level security policy', code: '42501' }; }; });
  await hold(page, 'button[data-id=soon]', 650);
  await page.waitForFunction(() => /ruxsat/i.test(document.querySelector('#msg').textContent));
  assert.equal(await page.isVisible('#signout'), true);
  assert.doesNotMatch(await page.textContent('#msg'), /qayta bosing/);
  assert.equal(await page.evaluate(() => window.__casCalls), 1);
  await page.context().close();
});

test('pult: turning a scene off never closes a different scene another admin put on air meanwhile', async browser => {
  const page = await newPage(browser, seed(3, {}, { scene: 'stats' }));
  await page.goto(pultUrl()); await ready(page);
  await page.evaluate(room => {                              // another admin saved first: Reyting on air, version 5
    const l = JSON.parse(localStorage.getItem(`pgo:${room}:live`) || '{}');
    l._s = 5; l.show = Object.assign({}, l.show, { scene: 'overall', page: 0 });
    localStorage.setItem(`pgo:${room}:live`, JSON.stringify(l));
  }, ROOM);
  await hold(page, 'button[data-id=stats]', 650);            // the streamer still sees Statistika lit and turns it off
  await page.waitForTimeout(1200);
  const l = await liveOf(page);
  assert.equal(l.show.scene, 'overall'); assert.equal(l._s, 5);
  await page.context().close();
});

test('pult: two quick taps on next turn two pages', async browser => {
  const page = await newPage(browser, seed(40, {}, { scene: 'results', page: 0 }));      // 40 teams = 3 pages
  await page.goto(pultUrl()); await ready(page);
  await page.evaluate(() => { const b = document.querySelector('#pg-next'); b.click(); b.click(); });
  await waitPage(page, 2);
  assert.equal((await showOf(page)).page, 2);
  await page.context().close();
});

/* ---------- polish round ---------- */
const otherAdmin = (page, patch) => page.evaluate(([room, patch]) => {      // another admin saved first (a newer version)
  const l = JSON.parse(localStorage.getItem(`pgo:${room}:live`) || '{}');
  l._s = (l._s || 0) + 5; l.show = Object.assign({}, l.show, patch.show || {}); if (patch.teams) l.teams = patch.teams;
  localStorage.setItem(`pgo:${room}:live`, JSON.stringify(l));
}, [ROOM, patch]);

test('pult: "O\'yinga qaytish" with nothing on air writes nothing', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await hold(page, '#close', 650); await page.waitForTimeout(800);
  assert.equal((await liveOf(page))._s || 0, 0);
  await page.context().close();
});

test('pult: a press that turned into "nothing to do" tells the streamer', async browser => {
  const page = await newPage(browser, seed(3, { t1: { place: 1 } }));
  await page.goto(pultUrl()); await ready(page);
  await otherAdmin(page, { teams: {} });                      // the 1st place was cleared meanwhile
  await hold(page, 'button[data-id=champion]', 650);
  await page.waitForFunction(() => /o'zgarmadi/.test(document.querySelector('#msg').textContent));
  assert.equal((await showOf(page)).scene || null, null);
  await page.context().close();
});

test('pult: showing a scene another admin already put on air leaves their settings alone', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await otherAdmin(page, { show: { scene: 'info', info: { kind: 'soon', h1: 'MY TITLE', h2: 'X', layout: 'full', cd: { id: 'c', sec: 300, at: 1 } } } });
  await hold(page, 'button[data-id=soon]', 650); await page.waitForTimeout(900);
  const l = await liveOf(page);
  assert.equal(l.show.info.h1, 'MY TITLE'); assert.equal(l.show.info.cd.sec, 300); assert.equal(l._s, 5);
  await page.context().close();
});

test('pult: the press does what the streamer saw when the finger went down, even if the screen changed during the hold', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  const other = await page.context().newPage(); await other.goto(`${BASE}css/pult.css`);
  const b = await page.locator('button[data-id=stats]').boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down();              // Statistika is off: the streamer wants it ON
  await page.waitForTimeout(100);
  await other.evaluate(room => localStorage.setItem(`pgo:${room}:live`, JSON.stringify({ _s: 1, teams: {}, show: { scene: 'stats' } })), ROOM);
  await page.waitForSelector('button[data-id=stats].on');                          // the screen now shows it as on
  await page.waitForTimeout(450); await page.mouse.up(); await page.waitForTimeout(900);
  assert.equal((await showOf(page)).scene, 'stats');                               // it must NOT have been switched off
  await page.context().close();
});

test('pult: moving the finger while holding cancels the press', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  const b = await page.locator('button[data-id=soon]').boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down();
  await page.waitForTimeout(100); await page.mouse.move(b.x + 60, b.y + 30, { steps: 4 });   // stays inside the button but travels
  await page.waitForTimeout(600); await page.mouse.up(); await page.waitForTimeout(300);
  assert.equal((await showOf(page)).scene || null, null);
  await page.context().close();
});

test('pult: keyboard users hold Enter or Space like a finger', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await page.focus('button[data-id=soon]');
  await page.keyboard.down('Enter'); await page.waitForTimeout(100); await page.keyboard.up('Enter'); await page.waitForTimeout(600);
  assert.equal((await showOf(page)).scene || null, null);
  await page.keyboard.down(' '); await page.waitForTimeout(650); await page.keyboard.up(' ');
  await waitScene(page, 'info');
  await page.context().close();
});

test('pult: a connection "ok" does not wipe a save error before it was read', async browser => {
  const page = await newPage(browser, seed(3));
  await page.goto(pultUrl()); await ready(page);
  await page.evaluate(() => { __pult.msg('Saqlanmadi: x — qayta bosing', true, 'save'); __pult.status('ok'); });
  assert.match(await page.textContent('#msg'), /Saqlanmadi/);
  await page.evaluate(() => { __pult.msg('Aloqa uzildi', true, 'status'); __pult.status('ok'); });
  assert.equal((await page.textContent('#msg')).trim(), '');
  await page.context().close();
});

test('pult: waking the phone also re-reads the settings (page count)', async browser => {
  const page = await newPage(browser, { config: { teams: TEAMS(3) }, live: { teams: {}, show: { scene: 'results', page: 0 } } });
  await page.goto(pultUrl()); await ready(page);
  assert.equal(await page.isHidden('#pager'), true);
  await page.evaluate(room => localStorage.setItem(`pgo:${room}:config`, JSON.stringify({ teams: Array.from({ length: 20 }, (_, i) => ({ id: 't' + i, tag: 'T' + i, name: 'N' + i, players: [{ id: 'p' + i, name: 'P' }] })) })), ROOM);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForSelector('#pager:not([hidden])');
  assert.equal((await page.textContent('#pg-label')).trim(), '1 / 2');
  await page.context().close();
});

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  const only = process.argv[2];
  for (const [name, fn] of tests) {
    if (only && !name.includes(only)) continue;
    try { await fn(browser); console.log('ok   ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').join('\n     ')); }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
