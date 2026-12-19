# Strimer pulti (pult.html) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Telefonga mos `pult.html` sahifasi: tepada efir preview, pastda katta sahna tugmalari; tugma (bosib turilganda) sahnani OBS ga o'tkazadi.

**Architecture:** Sof mantiq (`js/pult-core.js`: tugmalar, sahna "patch"i, musiqa, yozuvchi/CAS) DOM'siz va Node'da test qilinadi. UI (`pult.html`, `css/pult.css`, `js/pult.js`) mavjud `Store` (Supabase yoki lokal rejim) va `overlay.html?preview` iframe'dan foydalanadi. Admin panel va baza o'zgarmaydi; faqat `overlay.js` ga preview uchun `mute` parametri qo'shiladi.

**Tech Stack:** Vanilla JS (build yo'q), mavjud `Store`/`U` (`js/store.js`, `js/common.js`), Node 22 `node --test`, Playwright (`require('playwright')`, lokal rejimda).

**Spec:** `docs/superpowers/specs/2026-12-19-pult-dashboard-design.md`

## Global Constraints

- Sahifa: `pubg-overlay/pult.html?room=…`; `?room` yo'q bo'lsa — xato xabari, hech narsa yozilmaydi.
- Admin panel (`admin.html`, `js/admin.js`) va `supabase.sql` o'zgarmaydi.
- Yozish faqat `Store.cas('live', …)` orqali, versiya `_s+1`, muallif `_w`; yangi o'qilgan holat ustiga qo'llanadi (admin `pump()` kabi).
- Tugmalar (shu tartibda, 2 ustun): Kutish (`soon`), Statistika (`stats`), Reyting (`overall`), 🏆 Chempion (`champion`), Match natijasi (`results`), Top fraggers (`top`), Xarita (`map`), Highlights (`highlights`), Tanaffus (`break`); eng pastda katta "✕ O'yinga qaytish".
- Tugma ~0.4 s bosib turilganda ishlaydi (`PultCore.HOLD_MS = 400`), to'lib boruvchi indikator, ishlaganda `navigator.vibrate`.
- Preview: 16:9 `overlay.html?room=…&preview&mute` iframe; ustida "EFIRDA: …" va OBS holati (`Store.presence` → 🟢/🔴).
- Tanlov talab qiladigan sahnalar (A vs B, tanlangan MVP, Split-screen) pultda yo'q.
- Matnlar o'zbekcha; uslub `css/admin.css` o'zgaruvchilari (`--bg`, `--p2`, `--acc` …) bilan.

## Review Focus

- Kirmagan yoki admin bo'lmagan hisob (`42501`) — aniq xabar; holat o'qilmaguncha tugmalar o'chiq (o'qilmagan holat ustiga yozilmasin).
- Ikki admin bir vaqtda yozsa (CAS konflikti) — pult o'zgarishni yangi holat ustiga qayta qo'llaydi, boshqa maydonlarni buzmaydi.
- Skroll yoki uzoq bosish menyusi tugmani tasodifan ishga tushirmasin (`pointercancel`, `contextmenu`).
- Aloqa uzilsa — "saqlanmoqda / aloqa yo'q" ko'rinadi, tugma muvaffaqiyat ko'rsatmaydi; telefon uyqudan qaytsa holat qayta o'qiladi.
- Chempion jamoa (1-o'rin) yo'q bo'lsa tugma o'chiq va sababi ko'rinadi; preview telefonda ovoz chiqarmaydi.

## File Structure

- Create `pubg-overlay/js/pult-core.js` — sof mantiq + `createWriter`.
- Create `pubg-overlay/pult.html`, `pubg-overlay/css/pult.css`, `pubg-overlay/js/pult.js` — UI.
- Create `pubg-overlay/tests/pult-core.test.js` (Node), `pubg-overlay/tests/pult.e2e.js` (Playwright).
- Modify `pubg-overlay/js/overlay.js` (mute), `pubg-overlay/js/admin.js` (Turnirlar sahifasiga "Pult havolasi" tugmasi), `pubg-overlay/README.md`.

---

### Task 1: Overlay preview uchun `mute`

**Files:**
- Modify: `pubg-overlay/js/overlay.js`
- Test: `pubg-overlay/tests/pult.e2e.js` (yangi, faqat shu test bilan boshlanadi)

**Interfaces:**
- Produces: `overlay.html?…&mute` — hech qanday ovoz chiqmaydi (`au.muted = true`, `sfx()` va `SkFx.sound` chaqiruvlari o'tkazib yuboriladi). `window.__music()` natijasiga `muted: boolean` qo'shiladi.

- [ ] **Step 1: e2e skeleton + failing test.** `tests/pult.e2e.js`: `BASE` (default `http://localhost:8123/`), Playwright chromium, har sahifada `page.route('**/config.js', r => r.fulfill({contentType:'text/javascript', body:"window.OVERLAY_CONFIG={room:'t1'}"}))` (lokal rejim). Test `overlay mute`: `overlay.html?room=t1&preview&mute` ochiladi, `await page.waitForFunction(() => window.__music)`; `assert.equal((await page.evaluate(() => window.__music().muted)), true)`. Parametrsiz ochilganda `false`. Fayl oxirida har bir test nomi `console.log('ok …')` chiqaradi, xato bo'lsa `process.exit(1)`.
- [ ] **Step 2: Serverni ishga tushiring va test yiqilishini ko'ring.** `cd pubg-overlay && python3 -m http.server 8123 >/dev/null 2>&1 &` (shu serverni oxirida to'xtating), `node tests/pult.e2e.js` → FAIL (`muted` undefined).
- [ ] **Step 3: `overlay.js` da `const MUTE = q.has('mute')`;** `au.muted = MUTE`; `sfx(kind)` boshida `if (MUTE) return`; kill popup ovozi (`SkFx.sound` uzatilgan joy) `MUTE` da `null` uzatadi; `__music` ga `muted: au.muted`.
- [ ] **Step 4: Test o'tishini tekshiring:** `node tests/pult.e2e.js` → `ok overlay mute`.
- [ ] **Step 5: Commit** `git add pubg-overlay/js/overlay.js pubg-overlay/tests/pult.e2e.js && git commit -m "Overlay: preview uchun mute parametri"`.

---

### Task 2: `pult-core.js` — tugmalar, sahna patch'i, musiqa

**Files:**
- Create: `pubg-overlay/js/pult-core.js`
- Test: `pubg-overlay/tests/pult-core.test.js`

**Interfaces:**
- Consumes: global `U` (`U.clone`, `U.normLive`, `U.defConfig`, `U.normConfig`, `U.musicKey`, `U.track`, `U.pages`, `U.teams`, `U.PER_PAGE`).
- Produces (`const PultCore`, Node'da `module.exports`):
  - `HOLD_MS: 400`
  - `BUTTONS: {id, label}[]` — Global Constraints dagi tartibda.
  - `sceneKey(show): string` — admin `sceneKey` bilan bir xil (`scene` + `mvp1/info/card` qo'shimchasi).
  - `showPatch(id, cfg, live): object|null` — `Object.assign(live.show, …)` uchun maydonlar; `champion` da 1-o'rin jamoasi yo'q bo'lsa `null`. Xaritalash: `soon`/`break` → `{scene:'info', info:{kind, h1:'STARTING SOON'|'BE RIGHT BACK', h2:cfg.stage, layout:'full', cd:null}}`; `stats` → `{scene:'stats'}`; `overall`/`results`/`highlights` → `{scene:id, page:0}`; `top` → `{scene:'mvp'}`; `map` → `{scene:'map'}`; `champion` → `{scene:'champion', sceneTeam:winnerId}`.
  - `isOn(id, cfg, live): boolean` — hozirgi `show` shu tugma sahnasi bilan bir xil.
  - `apply(id, cfg, live): object|null` — `live` ning yangi nusxasi: tugma yoqilgan bo'lsa sahna yopiladi (`scene:null`), aks holda patch qo'llanadi; ikkala holatda `sceneMusic` natijasi `show.music` ga yoziladi (admin `A.scene` bilan bir xil mantiq). `showPatch` `null` bo'lsa `null`.
  - `close(cfg, live): object` — sahnani yopadi (musiqa qoidasi bilan).
  - `nowLabel(show): string` — `"O'YIN"` yoki sahna nomi (`FLOW_LABELS` emas, qisqa: `Kutish`, `Statistika`, …; noma'lum sahna uchun `show.scene` katta harfda).
  - `pageInfo(cfg, show): {page, pages}` — `results`/`overall` uchun `U.pages(U.teams(cfg).length)`, `highlights` va boshqalar uchun `pages:1`.
  - `setPage(live, page): object` — yangi `live`, `show.page` o'zgargan.

- [ ] **Step 1: Failing testlar** (`node:test`, `U` ni `vm` orqali `common.js` dan yuklab `globalThis.U` ga qo'ying, so'ng `require('../js/pult-core.js')`):
  - `showPatch('soon')` → `scene==='info'`, `info.kind==='soon'`, `info.h1==='STARTING SOON'`, `info.h2===cfg.stage`.
  - `showPatch('champion')` jamoasiz `null`; 1-o'rindagi `a` jamoa bilan `{scene:'champion', sceneTeam:'a'}`.
  - `apply('stats')` → `show.scene==='stats'`; ketma-ket ikkinchi `apply('stats')` (natija ustiga) → `show.scene===null` va `isOn('stats')` false/true mos ravishda.
  - `apply('soon')` `cfg.musicMap.soon='b-lobby'` bilan `show.music.id==='b-lobby'`, `playing===true`, `auto==='loop'`; `autoMusic:false` da `show.music` o'zgarmaydi; `apply('champion')` da `auto==='once'`.
  - `apply` boshqa `live.show` maydonlarini (`ranking`, `lower`, `stinger`) o'zgartirmaydi va kirish obyektini mutatsiya qilmaydi.
  - `close()` dan keyin musiqa sahna musiqasi bo'lgan bo'lsa oldingi holatga qaytadi (`prev` dan).
  - `pageInfo` 20 jamoada `results` uchun `pages===2`; `setPage(live,1).show.page===1`.
  - `BUTTONS.map(b => b.id)` Global Constraints tartibiga teng.
- [ ] **Step 2: Run:** `cd pubg-overlay && node --test tests/pult-core.test.js` → FAIL (modul yo'q).
- [ ] **Step 3: Implement** `js/pult-core.js` yuqoridagi imzolar bilan. `sceneKey`, `sceneMusic`, `musicBack` mantig'i `js/admin.js` dagi `sceneKey` (≈327-qator), `MU`/`sceneMusic`/`musicBack` (≈329, 704-720-qatorlar) dan ko'chiriladi, lekin `live`/`cfg` ni argument sifatida oladi (closure'ga tayanmaydi). Oxirida `if (typeof module !== 'undefined') module.exports = PultCore;`.
- [ ] **Step 4: Run** → barcha testlar PASS.
- [ ] **Step 5: Commit** `git add pubg-overlay/js/pult-core.js pubg-overlay/tests/pult-core.test.js && git commit -m "Pult: sahna mantiqi (pult-core)"`.

---

### Task 3: `createWriter` — CAS yozuvchi (konfliktga chidamli)

**Files:**
- Modify: `pubg-overlay/js/pult-core.js`
- Test: `pubg-overlay/tests/pult-core.test.js`

**Interfaces:**
- Consumes: `store.cas(key, expectS, data) → Promise<{ok}|{ok:false,current}|{ok:false,error}>` (`Store.cas` shartnomasi).
- Produces: `PultCore.createWriter({store, server, me, wait?}) → {server(): live, adopt(live): void, update(fn: (live)=>live|null): Promise<{ok:true}|{ok:false,error}>, pending(): number}`.
  `update`: `server` ning yangi nusxasiga `fn` qo'llaydi (`null` qaytsa — hech narsa yozilmaydi, `{ok:true}`), `_s = server._s+1`, `_w = me` qo'yib `store.cas('live', server._s||0, cand)`. `ok` → `server=cand`. `current` bor → `server=U.normLive(current)` va `fn` ni shu ustiga qayta qo'llaydi. `error` → `wait(1500)` dan keyin shu holat bilan qayta (cheksiz emas: 5 urinishdan so'ng `{ok:false,error}` qaytaradi). Chaqiruvlar ketma-ket (navbat bilan) bajariladi. `wait` standart `ms => new Promise(r => setTimeout(r, ms))`, testda tezlashtiriladi.

- [ ] **Step 1: Failing testlar** (soxta `store`):
  - Oddiy: `update(l => PultCore.apply('stats', cfg, l))` → `store.cas` bir marta chaqiriladi, `expect===0`, saqlangan `_s===1`, `_w==='me'`, `server().show.scene==='stats'`.
  - Konflikt: birinchi `cas` `{ok:false, current:{…show:{scene:'map', ranking:false}, _s:5}}` qaytaradi → ikkinchi `cas` `expect===5`, saqlangan `show.ranking===false` (boshqa admin o'zgarishi saqlangan) va `show.scene==='stats'`.
  - Xato: `cas` ketma-ket `{ok:false,error:'x'}` → 5 urinishdan so'ng `{ok:false,error:'x'}`; `wait` soxta, chaqiruvlar soni 5.
  - Ikki parallel `update` ketma-ket bajariladi (ikkinchisi birinchisining `_s` ini ko'radi, `expect` 0 va 1).
  - `fn` `null` qaytarsa `cas` chaqirilmaydi.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `createWriter` (admin `pump()` mantig'iga mos; `U.normLive(U.clone(...))` ishlating).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Pult: CAS yozuvchi"` (fayllarni yo'l bilan qo'shing).

---

### Task 4: Pult sahifasi — kirish, holat, preview, tugmalar (ko'rinish)

**Files:**
- Create: `pubg-overlay/pult.html`, `pubg-overlay/css/pult.css`, `pubg-overlay/js/pult.js`
- Test: `pubg-overlay/tests/pult.e2e.js`

**Interfaces:**
- Consumes: `Store` (`init`, `connect`, `user`, `me`, `signIn`, `loadStrict`, `on`, `presence`, `cas`, `room`, `roomParam`, `mode`), `PultCore`, `U`.
- Produces: DOM kontrakti (e2e shunga tayanadi): `#preview iframe`, `#now` ("EFIRDA: …" matni), `#obs` (🟢/🔴), `#msg` (xabar/xato), `#grid button[data-id]` (har tugma), `#close` ("✕ O'yinga qaytish"), `#pager` (◀ `#pg-prev`, ▶ `#pg-next`, `#pg-label`), `#login` (admin.html dagi forma bilan bir xil maydonlar). `window.__pult = {ready:boolean, live:()=>object}` (test uchun).

- [ ] **Step 1: Failing e2e testlar** (lokal rejim, `?room=t1`; `page.addInitScript` bilan `localStorage['pgo:t1:config']` ga `{teams:[{id:'a',tag:'AAA',name:'Alpha',players:[]}]}` va `['pgo:t1:live']` ga `{teams:{a:{place:1}},show:{}}` yozing):
  - `pult.html?room=t1` → `#grid button[data-id]` soni 9, tartib Global Constraints bo'yicha, matnlar o'zbekcha etiketlar; `#now` "EFIRDA: O'YIN" ni o'z ichiga oladi; `iframe` `src` `overlay.html?room=t1&preview&mute` bilan tugaydi.
  - `?room` yo'q → `#msg` "?room" ni eslatadi, `#grid` bo'sh.
  - Holat yuklanmaguncha (`__pult.ready===false`) barcha tugmalar `disabled`; yuklangach `champion` dan tashqari (jamoa bor) hammasi yoqilgan; jamoasiz seed bilan `champion` `disabled` va `title`/izohda "1-o'rin" so'zi.
  - Ko'p sahifali holat: 20 jamoa seed + `show.scene='results'` → `#pager` ko'rinadi, `#pg-label==='1 / 2'`; sahna `stats` bo'lsa `#pager` yashirin.
- [ ] **Step 2: Run** `node tests/pult.e2e.js` → yangi testlar FAIL.
- [ ] **Step 3: Implement** `pult.html` (viewport meta, `css/admin.css` + `css/pult.css`, skriptlar: supabase, config, common, store, pult-core, pult), `css/pult.css` (mobil-birinchi: preview `aspect-ratio:16/9` yuqorida yopishqoq, grid 2 ustun, tugma min balandligi ≥ 72px, katta shrift, faol tugma `--acc` fonda, `-webkit-touch-callout:none; user-select:none; touch-action:manipulation`), `js/pult.js`: boshlanish tartibi admin.js bilan bir xil (Supabase rejimda `Store.connect()` → `Store.user()` yo'q bo'lsa `#login` → `Store.signIn`; keyin `Store.init()`, `Store.loadStrict('config'|'live')` hammasi `ok` bo'lguncha qayta urinadi; `Store.on('live'|'config')` dan keyin qayta chizish; `Store.presence(U.uid(),'admin', n => …)` bilan `#obs`). Ruxsat xatosi (`42501`) `#msg` da ko'rsatiladi.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Pult: sahifa, preview va tugmalar"`.

---

### Task 5: Bosib turib sahna almashtirish, yopish, sahifalash

**Files:**
- Modify: `pubg-overlay/js/pult.js`, `pubg-overlay/css/pult.css`
- Test: `pubg-overlay/tests/pult.e2e.js`

**Interfaces:**
- Consumes: `PultCore.apply/close/setPage/isOn/HOLD_MS`, `createWriter` (Task 3).
- Produces: `data-id` tugmalar `pointerdown` da `HOLD_MS` taymeri; `pointerup`/`pointerleave`/`pointercancel`/`contextmenu` taymerni bekor qiladi; tugagach `writer.update(l => PultCore.apply(id, cfg, l))`; yozuv ketayotganda tugma `.busy`, xatoda `#msg` da xabar.

- [ ] **Step 1: Failing e2e testlar** (har biri `pgo:t1:live` ni `localStorage` dan o'qib tekshiradi):
  - `soon` ni 150 ms bosib qo'yib yuborish → `live.show.scene` o'zgarmaydi; 600 ms bosib turish → `live.show.scene==='info'`, `info.kind==='soon'`; `#now` "Kutish" va tugma `.on`.
  - Faol tugmani yana bosib turish → `scene===null`; `#close` bosib turilsa ham sahna yopiladi.
  - Bosib turib `pointercancel` yuborish (`dispatchEvent`) → sahna o'zgarmaydi.
  - `contextmenu` hodisasi `defaultPrevented===true`.
  - `champion` (1-o'rin `a`) → `scene==='champion'`, `sceneTeam==='a'`.
  - ▶ bosilganda (20 jamoa, `results`) `show.page===1`, `#pg-label==='2 / 2'`; ◀ qaytaradi.
  - Boshqa maydonlar saqlanadi: oldindan `show.ranking=false` bo'lsa sahna almashgach ham `false`.
  - Ikkinchi sahifa (`page.evaluate` bilan `localStorage` dagi `_s` ni oshirib boshqa "admin" yozuvini taqlid qilish) — pult keyingi bosishda eski `_s` bilan yozmaydi (`_s` o'sadi, boshqa admin qo'shgan `show.stinger=false` saqlanadi).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** yuqoridagi interfeys: indikator CSS `--hold` o'zgaruvchisi/animatsiya (`HOLD_MS` ga teng davomiylik), `navigator.vibrate && navigator.vibrate(30)` ishlaganda, `visibilitychange` (ko'rinadigan bo'lganda) `Store.loadStrict('live')` bilan `writer.adopt` va qayta chizish, `writer.pending()>0` yoki aloqa xatosida `#msg`: "Saqlanmoqda…" / xato matni (muvaffaqiyat ko'rsatilmaydi).
- [ ] **Step 4: Run** → barcha e2e va `node --test tests/pult-core.test.js` PASS.
- [ ] **Step 5: Commit** `git commit -m "Pult: bosib turib sahna almashtirish"`.

---

### Task 6: Havola, hujjat va yakuniy tekshiruv

**Files:**
- Modify: `pubg-overlay/js/admin.js` (Turnirlar sahifasi, `picker()` dagi `OBS havolasi` tugmalari qatoriga "Pult havolasi": `data-a="copy" data-v="${base}pult.html?room=…"`), `pubg-overlay/README.md` (qisqa "📱 Strimer pulti" bo'limi: kirish, tugmalar, bosib turish, `?room`, strimer turnir admini sifatida qo'shilishi kerakligi).
- Test: `pubg-overlay/tests/pult.e2e.js`

- [ ] **Step 1: Failing test:** lokal rejimda `admin.html?room=t1` da Turnirlar sahifasi chiqmaydi (lokal rejimda `picker` yo'q) — shuning uchun test: `admin.js` manbasida `pult.html?room=` satri borligini `fs.readFileSync` bilan tekshiring (oddiy manba tekshiruvi), va `README.md` "pult.html" ni eslatadi.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** yuqoridagi ikki o'zgarish.
- [ ] **Step 4: To'liq tekshiruv:** `node --test tests/pult-core.test.js && node tests/pult.e2e.js` PASS; telefon o'lchamida (`viewport 390×844`) Playwright skrinshoti oling (`deviceScaleFactor: 2`), preview + tugmalar sig'ishini ko'zdan kechiring; `python3 -m http.server` jarayonini (o'zingiz ishga tushirgan) to'xtating.
- [ ] **Step 5: Commit** va `git push -u origin claude/beautiful-mendel-qt81x0`.
