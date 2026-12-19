/* Unit tests for js/pult-core.js. Run: cd pubg-overlay && node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const vm = require('node:vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js/common.js'), 'utf8') + '\n;globalThis.U = U;', { filename: 'common.js' });
const PultCore = require('../js/pult-core.js');

const teams = n => Array.from({ length: n }, (_, i) => ({ id: 't' + i, tag: 'T' + i, name: 'Team ' + i, players: [{ id: 'p' + i, name: 'Player ' + i }] }));
const mkCfg = (o = {}) => U.normConfig(Object.assign({ stage: 'GRAND FINALS', teams: teams(3) }, o));
const mkLive = (show = {}, tm = {}) => U.normLive({ show, teams: tm });
const J = x => JSON.stringify(x);

test('BUTTONS: ids in the order the spec fixes', () => {
  assert.deepEqual(PultCore.BUTTONS.map(b => b.id), ['soon', 'stats', 'overall', 'champion', 'results', 'top', 'map', 'highlights', 'break']);
  assert.equal(PultCore.HOLD_MS, 400);
});

test('showPatch soon: starting-soon info card without a countdown', () => {
  const cfg = mkCfg(), p = PultCore.showPatch('soon', cfg, mkLive());
  assert.equal(p.scene, 'info');
  assert.equal(p.info.kind, 'soon');
  assert.equal(p.info.h1, 'STARTING SOON');
  assert.equal(p.info.h2, cfg.stage);
  assert.equal(p.info.cd, null);
});

test('showPatch break: be-right-back info card', () => {
  const p = PultCore.showPatch('break', mkCfg(), mkLive());
  assert.equal(p.info.kind, 'break');
  assert.equal(p.info.h1, 'BE RIGHT BACK');
});

test('showPatch champion: null without a 1st-place team, the winner when there is one', () => {
  const cfg = mkCfg();
  assert.equal(PultCore.showPatch('champion', cfg, mkLive()), null);
  const p = PultCore.showPatch('champion', cfg, mkLive({}, { t1: { place: 1 } }));
  assert.equal(p.scene, 'champion');
  assert.equal(p.sceneTeam, 't1');
});

test('showPatch: paged scenes start on page 0, the others only name the scene', () => {
  const cfg = mkCfg(), l = mkLive();
  for (const id of ['overall', 'results', 'highlights']) { const p = PultCore.showPatch(id, cfg, l); assert.equal(p.scene, id); assert.equal(p.page, 0); }
  assert.equal(PultCore.showPatch('top', cfg, l).scene, 'mvp');
  assert.equal(PultCore.showPatch('stats', cfg, l).scene, 'stats');
  assert.equal(PultCore.showPatch('map', cfg, l).scene, 'map');
});

test('apply toggles: first press shows the scene, second press closes it', () => {
  const cfg = mkCfg(), l0 = mkLive();
  const l1 = PultCore.apply('stats', cfg, l0);
  assert.equal(l1.show.scene, 'stats');
  assert.equal(PultCore.isOn('stats', cfg, l1), true);
  assert.equal(PultCore.isOn('overall', cfg, l1), false);
  const l2 = PultCore.apply('stats', cfg, l1);
  assert.equal(l2.show.scene, null);
  assert.equal(PultCore.isOn('stats', cfg, l2), false);
});

test('isOn tells the info scenes apart by kind', () => {
  const cfg = mkCfg(), l = PultCore.apply('soon', cfg, mkLive());
  assert.equal(PultCore.isOn('soon', cfg, l), true);
  assert.equal(PultCore.isOn('break', cfg, l), false);
});

test('apply returns null when the scene is unavailable (champion without a winner)', () => {
  assert.equal(PultCore.apply('champion', mkCfg(), mkLive()), null);
});

test('apply starts the scene music like the admin panel does', () => {
  const cfg = mkCfg(), l = PultCore.apply('soon', cfg, mkLive());
  assert.equal(l.show.music.id, 'b-lobby');
  assert.equal(l.show.music.playing, true);
  assert.equal(l.show.music.auto, 'loop');
  const c = PultCore.apply('champion', cfg, mkLive({}, { t0: { place: 1 } }));
  assert.equal(c.show.music.id, 'b-champion');
  assert.equal(c.show.music.auto, 'once');
});

test('apply leaves the music alone when auto-music is off', () => {
  const l0 = mkLive({ autoMusic: false }), l = PultCore.apply('soon', mkCfg(), l0);
  assert.equal(J(l.show.music), J(l0.show.music));
});

test('close() ends the scene music and restores what played before', () => {
  const cfg = mkCfg(), on = PultCore.apply('soon', cfg, mkLive({ music: { id: 'b-countdown', playing: true, vol: 70, loop: false, mode: 'list', cmd: null } }));
  assert.equal(on.show.music.id, 'b-lobby');
  const off = PultCore.close(cfg, on);
  assert.equal(off.show.scene, null);
  assert.equal(off.show.music.id, 'b-countdown');
  assert.equal(off.show.music.playing, true);
  assert.equal(off.show.music.auto, undefined);
});

test('apply keeps every other show field and does not mutate its input', () => {
  const l0 = mkLive({ ranking: false, lower: false, stinger: false });
  const before = J(l0), l = PultCore.apply('map', mkCfg(), l0);
  assert.equal(J(l0), before);
  assert.equal(l.show.ranking, false);
  assert.equal(l.show.lower, false);
  assert.equal(l.show.stinger, false);
  assert.equal(l.show.scene, 'map');
});

test('pageInfo and setPage: 20 teams give 2 pages of results', () => {
  const cfg = mkCfg({ teams: teams(20) });
  assert.deepEqual({ ...PultCore.pageInfo(cfg, { scene: 'results', page: 0 }) }, { page: 0, pages: 2 });
  assert.equal(PultCore.pageInfo(cfg, { scene: 'overall', page: 1 }).pages, 2);
  assert.equal(PultCore.pageInfo(cfg, { scene: 'stats' }).pages, 1);
  assert.equal(PultCore.pageInfo(cfg, { scene: null }).pages, 1);
  const l0 = mkLive({ scene: 'results', page: 0 }), before = J(l0), l1 = PultCore.setPage(l0, 1);
  assert.equal(l1.show.page, 1);
  assert.equal(J(l0), before);
});

test('nowLabel: game when nothing is shown, a short Uzbek name otherwise', () => {
  assert.equal(PultCore.nowLabel({ scene: null }), "O'YIN");
  assert.equal(PultCore.nowLabel({ scene: 'info', info: { kind: 'soon' } }), 'Kutish');
  assert.equal(PultCore.nowLabel({ scene: 'info', info: { kind: 'break' } }), 'Tanaffus');
  assert.equal(PultCore.nowLabel({ scene: 'stats' }), 'Statistika');
  assert.equal(PultCore.nowLabel({ scene: 'overall' }), 'Reyting');
  assert.equal(PultCore.nowLabel({ scene: 'champion' }), 'Chempion');
  assert.equal(PultCore.nowLabel({ scene: 'roster' }), 'ROSTER');
});
