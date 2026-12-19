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
  await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OVERLAY_CONFIG={room:'${ROOM}'}` }));
  await page.addInitScript(([room, s]) => {
    if (sessionStorage.getItem('seeded')) return;           // seed once per tab, not on every reload
    sessionStorage.setItem('seeded', '1');
    for (const k of Object.keys(s)) localStorage.setItem(`pgo:${room}:${k}`, JSON.stringify(s[k]));
  }, [ROOM, seed]);
  page.on('pageerror', e => { throw e; });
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
