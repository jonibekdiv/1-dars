/* E2E for the streamer pult. Run: (cd pubg-overlay && python3 -m http.server 8123 &) ; node tests/pult.e2e.js
   Uses local mode (config.js is replaced with an empty config), so no Supabase is touched. */
const assert = require('node:assert/strict');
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
