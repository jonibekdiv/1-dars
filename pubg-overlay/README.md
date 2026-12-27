# PUBG Mobile strim overlay

OBS Studio uchun real vaqtda ishlaydigan turnir bannerlari va qo'lda boshqariladigan admin panel.

- `admin.html` — admin panel (kompyuter yoki telefondan)
- `overlay.html` — OBS ga "Browser" manbasi sifatida ulanadigan shaffof sahifa (1920×1080)

## Nimalar bor

| Ekranda | Qanday chiqadi |
|---|---|
| O'ng tomonda jonli reyting (tirik / nok / o'lgan, kill soni) | Doim, avtomatik yangilanadi |
| `ELIMINATED` — jamoa yopildi (kim yopgani bilan) | Avtomatik |
| `FIRST BLOOD`, `ELIM STEALER`, `RAMPAGE`, `DOMINATION` | Avtomatik (sozlamada o'chirish mumkin) |
| `AIRDROP LOOTED`, `SHARPSHOOTER`, `DAMAGE`, o'z matningiz | Tugma bilan |
| `CIRCLE CLOSING IN` sanoq | Soniyani kiritib "Boshlash" |
| Final jamoalar va WWCD foizi | Tugma bilan |
| Chempion, match natijasi, umumiy reyting, top fraggers, jamoa statistikasi | To'liq ekran sahnalar |

## Admin qanday ishlaydi

1. **Jamoalar** bo'limida jamoa va o'yinchilarni kiriting (ro'yxatdan tez kiritish ham bor).
2. **Jonli** bo'limida:
   - Kill: o'ldirgan o'yinchi **ismini** bosing → qurbonning **☠** tugmasini bosing.
   - Nok: o'ldirgan o'yinchi ismini bosing → qurbonning **N** tugmasini bosing.
   - Zonadan o'lim: hech kim tanlanmagan holda (Esc) **☠** ni bosing.
   - Jamoaning oxirgi o'yinchisi yiqilsa, nokdagilar ham o'ladi va jamoa o'rni o'zi belgilanadi.
   - Xato bo'lsa — **Bekor qilish** (Ctrl+Z). Faqat o'zingizning oxirgi harakatingiz bekor bo'ladi.
3. Match tugagach **Matchni yakunlash** — natija saqlanadi, ochkolar hisoblanadi, yangi match ochiladi.
4. **Natijalar** bo'limida o'rinlarni tuzatish, damage kiritish, PNG va CSV yuklab olish mumkin.

### Klaviatura

Har bir jamoa kartasida raqam bor (01, 02…), o'yinchilarda ham (1–4).
**2 raqam jamoa + 1 raqam o'yinchi**, keyin: **A** — hujumchi, **K** — kill, **N** — nok.
Misol: `011 A 032 K` — 1-jamoaning 1-o'yinchisi 3-jamoaning 2-o'yinchisini o'ldirdi.
`Backspace` — raqamni tozalash, `Esc` — bekor qilish, `Ctrl+Z` — orqaga.

### Bir nechta turnir va adminlar

- **Asosiy admin (egasi)** — birinchi ro'yxatdan o'tgan hisob. Kirgandan keyin **Turnirlar** sahifasi ochiladi:
  yangi turnir ochish, nomini o'zgartirish, o'chirish va har bir turnirga admin emailini qo'shish/olib tashlash.
- **Turnir admini** — egasi qo'shgan email bilan admin sahifasida **Ro'yxatdan o'tish** ni bosadi (tasdiqlash xati kerak emas).
  U faqat o'ziga biriktirilgan turnir(lar)ni ko'radi va boshqaradi. Bir turnirda bir nechta admin bir vaqtda ishlay oladi.
- Har bir turnirning jamoalari, natijalari, xaritalari alohida. OBS havolasi: `overlay.html?room=TURNIR_KODI`,
  jadval: `table.html?room=TURNIR_KODI` — Turnirlar sahifasidagi tugmalar bilan nusxalanadi.
- Eski havola (`overlay.html`, room'siz) birinchi turnirni ("main") ko'rsatishda davom etadi.

### Sahnalar (hammasi faqat admin bosganda chiqadi, o'sha tugma qayta bosilsa yopiladi)

| Tugma | Nima ko'rsatadi |
|---|---|
| Match natijasi, Umumiy reyting | Jadval, yetakchi jamoa, o'rin o'zgarishi ▲▼, match point |
| Top fraggers, Statistika, Chempion | O'yinchi kartalari, g'olib |
| Xarita (drop) | **Xarita** bo'limida belgilangan tushish joylari |
| A vs B | Ikki jamoani yonma-yon taqqoslash |
| Match MVP, Turnir MVP, tanlangan o'yinchi | Bitta o'yinchi katta rasmi va statistikasi |
| Tez orada, Keyingi match, Tanaffus | Sanoq taymeri (daqiqa) bilan tanaffus ekrani |
| 🔊 Ovoz | Banner va sahnalarda qisqa ovoz effekti (OBS'da "Control audio via OBS" ni belgilang) |

### 🧭 Yangi turnir ochish (qadam-baqadam)
Turnirlar sahifasida **+ Yangi turnir ochish** (faqat asosiy admin). 6 qadam: Turnir → Jamoalar → Kartalar → Ball va mukofot → Strimer → Tekshirish. Faqat nomi shart, qolganini keyin ham to'ldirsa bo'ladi. Oxirgi tugma bosilmaguncha bazaga hech narsa yozilmaydi; yarim qolgan ish shu brauzerda saqlanadi (parollarsiz).
- **Bitta fayl bilan:** JSON, Excel (.xlsx), CSV, TXT yoki hammasi ichida bo'lgan ZIP. Namunani 2-qadamdagi **⬇ Namuna JSON** beradi. JSON'da `tournament`, `maps`, `points`, `casters`, `teams` bo'lishi mumkin, faqat `teams` bo'lsa ham o'qiladi.
- **Logolar:** rasm nomi jamoa nomi yoki tegi (`alpha.png`), yoki tartib raqami (`1.png`) bilan bir xil. O'yinchi rasmi nik bilan, karta rasmi karta nomi bilan (`erangel.jpg`).
- **Matn:** har qatorda `TEG, Nomi, uz, Nik1, Nik2, Nik3, Nik4` yoki jamoa nomi, ostida niklar, orasida bo'sh qator.
- **Kartalar** tartibi Map Rotation'ga, jadvalga va keyingi matchning xaritasiga o'zi o'tadi.
- Ochilgan turnirda ham shu fayllarni **Jamoalar → 📁 Fayldan kiritish** bilan yuklash mumkin: bor jamoa yangilanadi, yangisi qo'shiladi.

### 🔑 Room ID va parol, jamoa statistikasi
**Jamoalar → 🔑 Room ID va parol**: har bir match uchun ID va parol yozib **Saqlash** bosiladi. Sardorlar ularni o'z maxfiy havolasida ko'radi (tomoshabinlarga ko'rinmaydi, 12 soatdan keyin o'chadi). O'sha sahifada jamoaning umumiy o'rni, hozirgi match holati, har bir matchdagi o'rni/killi/bali va o'yinchilar killari jadvali chiqadi.
Bazaga bir marta `sql/codes.sql` ni ishga tushirish kerak (`sql/extras.sql` dan keyin).

### 🎬 Efir ketma-ketligi (admin faqat "Davom etish" bosadi)
Jonli bo'limning tepasida katta **▶ DAVOM ETISH** tugmasi (yoki **Space**) bor. U sahnalarni **Efir** bo'limida belgilangan tartibda almashtiradi:
Uchish yo'li → O'yin → Match chempioni → Highlights → *Matchni yakunlash (natija saqlanadi, yangi match ochiladi)* → Match MVP → Match reytingi → Umumiy reyting → Map Rotation → Ikki sharhlovchi → (keyingi match: boshiga qaytadi).
- Ko'p sahifali sahnalarda (Team Roster, reytinglar) tugma avval sahifalarni varaqlaydi, keyin keyingi sahnaga o'tadi. **◀ Orqaga** oldingisiga qaytaradi.
- Chempion jamoa avtomatik (1-o'rin), Map Rotation'da o'tgan match g'olibi avtomatik chiqadi.
- **⏱ Avto** yoqilsa chempion / MVP / reytinglar / rotation o'zi almashadi (admin sahifasi ochiq turishi kerak).
- **✨ O'tish** — sahnalar orasidagi suyuq o'tish animatsiyasi.
- Yangi sahnalar: Uchish yo'li (xaritada samolyot chizig'i — **Xarita** bo'limida ✈ tugmasi bilan 2 marta bosib belgilanadi), Highlights, Ikki sharhlovchi, Split-screen, Team Roster, Map Rotation, Info kartalar (Prize Pool, Challenge Rewards va h.k.), yon panelli sanoq. Oynali sahnalarda o'yin/kamera OBS'da overlay **ostida** turadi, oyna koordinatalari Efir bo'limida yozilgan.
- Jonli reytingda endi **PTS** (jami ochko) ustuni ham bor.
- Efir bo'limida: **mascot** (shaffof PNG, sahnalarda yurib o'tadi), reytinglarni **2 ustunda** ko'rsatish; Match reytingida #1 jamoa o'yinchi ismlari; MVP kartasida damage / jamoa ulushi / yashash vaqti.

### 🤖 Avto-kill (ekrandan o'qish)
Jonli bo'limning o'ng tomonida. O'yinga tegmaydi: faqat ekrandagi kill yozuvlarini o'qiydi (OCR).
1. **🖥 Ekranni ulash** — observer o'yini oynasini yoki OBS proyektorini tanlang (Chrome/Edge, kompyuterda). iPhone/Safari ekran ulashni qo'llamaydi: telefon ekrani avval kompyuterga olib o'tiladi (AirPlay dasturi, Mac'da kabel + QuickTime/OBS yoki Lightning–HDMI + capture card).
2. **▭ Joyni belgilash** — kill yozuvlari chiqadigan joyni sichqoncha bilan belgilang (bir marta, eslab qolinadi).
3. Rejim: **✋ Tasdiqlab** — har bir yozuv taklif bo'lib chiqadi, ✔ bilan tasdiqlaysiz; **⚡ To'liq avto** — o'zi yozadi.
- Nok yoki kill o'yin qoidasidan aniqlanadi: sherigi tik turgan bo'lsa — nok; nokdagi yoki oxirgi tik turgan — kill.
- **Qanday o'qiladi:** belgilangan joy qatorlarga bo'linadi, harflar atrofdagi fondan (bulut, yorqin osmon, plastinka) ajratiladi va **har bir qator alohida** (bir nechta o'quvchi bilan parallel) o'qiladi. Yozuv bir necha kadrda bir xil o'qilgandagina (juftlik 2, zona qatori 3 kadr) qabul qilinadi.
- **Faqat ishonchli narsa avtomatik yoziladi.** Ism noaniq o'qilsa, ikki o'yinchi o'xshash bo'lsa (Cobra7 / Cobra1) yoki "hujumchi" allaqachon o'lgan bo'lsa, yozuv **tasdiqlash ro'yxatiga** tushadi (to'liq avto rejimda ham), o'xshash o'yinchilar uchun ikkala variant bir bosishda tanlanadi.
- **Sifat ko'rsatkichi** (🟢/🟡/🔴) va maslahat (tasvir mayda bo'lsa, ekranni kattaroq ulang) panelda chiqadi. Qator balandligi kamida ~14 px bo'lsin.
- Ro'yxatda yo'q o'yinchilarning (almashtirish, boshqa lobbi) yozuvlari boshqa o'yinchiga yozilmaydi.
- Ismlar jamoalar ro'yxatidagi o'yinchilarga solishtiriladi (o'xshash harflar: $→S, 6→G, 7→T, kirillcha harflar hisobga olinadi). O'yinchi ismlarini o'yindagi nik bilan bir xil yozing.
- **Kill o'g'irlash:** nok qilgan va tugatgan o'yinchi boshqa bo'lsa, nok birinchisida qoladi, kill tugatganga yoziladi ("elim stealer" banneri chiqadi).
- **Zona:** qurbon ismi yolg'iz turgan qator = zona. Qurbon tik turgan bo'lsa zona nok qiladi (hech kimga yozilmaydi); nokdagini zona tugatsa, kill uni nok qilgan o'yinchiga yoziladi. Zona nok qilib, o'yinchi tugatsa — kill o'sha o'yinchiga.
- **Jamoa yopilishi:** 4 o'yinchi ham o'lsa jamoa yopiladi va banner "oxirgi o'q otgan jamoa yopdi" deydi. Oxirgi o'yinchi sherigi hammasi nokda bo'lsa, nok bo'lmay darhol o'ladi. Unga hamma nokdagi sheriklari birga o'ladi, ularning killi ularni nok qilganlarga yoziladi. Faqat zona yopgan bo'lsa, jamoa nomi yozilmaydi.
- Qurol, mashina, granata, olov (molotov), pichoq: farqi yo'q, faqat ikkita ism kerak.
- Qator toza bo'lmasa (ism yoniga o'qilgan boshqa so'z chiqib qolsa) zona yozuvi avtomatik yozilmaydi, "Zona / ?" deb tasdiqlash ro'yxatiga tushadi.
- O'yinchi ismi kamida 3 belgi bo'lsin (1–2 belgi belgi/qurol shovqinidan farqlanmaydi); qisqa nik bo'lsa jamoa tegini qo'shib yozing.
- Xato bo'lsa "Oxirgi harakatlar"dan bosib tuzating.

### 🧠 AI yordami (Claude ko'rib kill-feedni o'qiydi)
Avto-kill panelida **🧠 AI yordami** tugmasi. Yoqilsa, mahalliy o'quvchi ishonchsiz o'qigan YANGI qatorlargina serverdagi `api/read-feed.js` funksiyasiga ketadi (avval tez model, ikkilansa kuchliroq model). Javob o'yinchi ismlari ro'yxati bilan solishtiriladi, knock yoki kill esa o'sha o'yin qoidasi bilan aniqlanadi.
Sozlash (bir marta): Anthropic'dan API kalit oling → Vercel loyihasi → Settings → Environment Variables → `ANTHROPIC_API_KEY` (kalitni chatga yozmang) → qayta deploy. Ixtiyoriy: `AI_MODEL`, `AI_MODEL_STRONG`, `AI_DAILY_CAP` (kuniga qator limiti, standart 3000). Faqat kirgan admin ishlata oladi; internet (Supabase) rejimi kerak.

Panelda **bugungi AI xarajati** (dollarda, taxminiy, shu qurilmada hisoblanadi) ko'rinadi.

### ▶ Demo match (mijozga ko'rsatish)
`demo.html` havolasini ochsangiz, 22 ta soxta jamoa bilan match o'zi o'ynaydi: killar tez yoziladi, barcha ekranlar navbat bilan ochiladi (tugma bilan ham ochsa bo'ladi), bannerlar jonli efirdagidek ishlaydi. Login kerak emas, hammasi faqat shu brauzerda qoladi va haqiqiy turnirlarga tegmaydi.

### Kill / nok tez kiritish
- **📌 Hujumchi qoladi**: hujumchi kill'dan keyin ham tanlangan turadi, ketma-ket killarni bosaverasiz (Esc — tozalash). O'chirilsa, har kill'dan keyin o'zi tozalanadi. Har bir admin uchun alohida eslab qolinadi.
- **Oxirgi hujumchilar**: qidirish satri ostida oxirgi 5 ta hujumchi turadi, bir bosishda tanlanadi.
- **☠ Hammasi** (jamoa sarlavhasida): zona yoki chiqib ketish — butun jamoa bir bosishda yopiladi, kill hech kimga yozilmaydi (nokdagilar nok qilganga). Ctrl+Z bilan qaytariladi.
- **Oxirgi harakatlar**ni bosib tuzatish: kim o'ldirgani/nok qilganini almashtirish yoki yozuvni o'chirish (o'yinchi tiriladi, kill olib tashlanadi).
- **⤴ Turg'izish**: nokdagi o'yinchining tugmasi ⤴ ga aylanadi, bosilsa tirik bo'ladi va jurnalga yoziladi.
- O'lgan o'yinchining ☠ ini qayta bosish — xatoni tuzatish: o'yinchi tiriladi va kill hujumchidan olib tashlanadi.
- **📱 Telefon rejimi**: `admin.html?m=1` (Sozlamalarda havola bor) — faqat kill/nok uchun katta tugmalar. Oddiy havola avvalgidek to'liq panelni ochadi.

### Musiqa
- "Jonli" sahifasidagi 🎵 bo'limi: o'z qo'shiqlaringizni yuklang yoki 5 ta tayyor (o'zimiz yozgan, mualliflik muammosi yo'q) musiqadan foydalaning: jang boshlanishi, lobbi/tanaffus, keyingi match sanog'i, chempion fanfarasi, strim intro.
- **Sahna musiqasi**: sahna ochilganda unga bog'langan musiqa o'zi boshlanadi (Chempion → fanfara, Tez orada / Tanaffus → lobbi, Keyingi match → sanoq), sahna yopilganda to'xtaydi yoki oldin chalinayotgan qo'shiq davom etadi. "⚙ Sozlash" — qaysi sahnaga qaysi musiqa. "🎬 Sahna musiqasi" tugmasi bilan butunlay o'chirib qo'yiladi.

### OBS ulanganini bilish
Yuqori panelda **🟢 OBS ulangan** / **🔴 OBS ulanmagan** — overlay sahifasi (OBS'da yoki brauzerda) hozir ochiqmi yo'qmi.

### Sharhlovchi kamerasi
"🎥 Sharhlovchi kamerasi" bo'limi: tugma bosilganda suyuq ramka (ism va pastki yozuv bilan) chiqadi, qayta bosilsa yashirinadi. Burchak va o'lcham tanlanadi. Ramka o'rtasi shaffof: OBS'da kamerangizni overlay manbasining **ostiga**, admin panel ko'rsatgan joyga (X, Y, kenglik×balandlik) qo'ying. Ramka chap pastda bo'lsa, pastki bannerlar avtomatik tepaga suriladi.

### 16 tadan ko'p jamoa

Match natijasi va umumiy reyting sahnalari 16 tadan varaqlarga bo'linadi. Jonli bo'limda **"1-varoq / 2-varoq"** tugmalari chiqadi —
admin qaysi varoq ekranda turishini tanlaydi (sahna ochilganda doim 1-varoqdan boshlanadi). PNG eksport har bir varoq uchun alohida rasm beradi.

### Sozlamalar

- **Bosqichlar** — kun / guruh / final: har birining o'z matchlari, o'z jadvali va o'z jamoalari bor.
- **Match point** — belgilangan ochkoga yetgan jamoa keyingi WWCD bilan chempion bo'ladi.
- **Zaxira nusxa** — hamma narsani bitta faylga yuklab olish va qayta tiklash.
- **Tomoshabinlar uchun jonli jadval** — `table.html` havolasi, telefonda ochiladi.

### Yangi imkoniyatlar

Hammasi adminning **✨ Yangi** bo'limida (telefonda "✨ Yangi" tugmasi). Xarita, Efir va Strimer bo'limlari **Yana ▾** ichida.

- **MVP kartasi:** match yakunlanganda eng yaxshi o'yinchi 12 soniya efirda chiqadi (Sozlamalarda o'chiriladi).
- **Homiylar sahnasi:** "🤝 Homiylar" tugmasi barcha logolarni ekranga chiqaradi.
- **Story rasm:** natija rasmlarida "1080×1920" tanlansa, Instagram/Telegram story uchun vertikal rasm yaratiladi (pultda "📱 Story").
- **Jamoa va o'yinchi sahifalari:** `table.html` da jamoa yoki o'yinchi nomi bosiladi; grafik va ulashish tugmasi bor.
- **Tomoshabinlar ovozi:** adminda "Yangi so'rov" ochiladi, tomoshabinlar `vote.html?room=kod` sahifasida ovoz beradi, foizlar efirda chiqadi. Baza: `sql/votes.sql`. Bir qurilmadan bitta ovoz, lekin brauzerni almashtirib qayta ovoz berish mumkin, shuning uchun natijani mukofot uchun ishlatmang.
- **Arxiv:** Sozlamalarda "arxivda ko'rinsin" yoqilgan turnirlar `archive.html` sahifasida chempion va rekordlar bilan chiqadi.

## Internet orqali ishlatish

Tizim Supabase loyihasiga ulangan (`config.js`) va Vercel'da joylashgan:

- Admin: https://pubg-overlay.vercel.app/admin.html
- Overlay: https://pubg-overlay.vercel.app/overlay.html
- Tomoshabinlar uchun jadval: https://pubg-overlay.vercel.app/table.html

Admin sahifasida **birinchi ro'yxatdan o'tgan hisob** admin bo'ladi. Keyingi hisoblar yoza olmaydi;
yana admin qo'shish uchun Supabase SQL Editor'da:
`insert into public.overlay_admins (email) values ('yangi@email.com');`

Boshqa Supabase loyihasiga ko'chirish uchun `supabase.sql` ni ishga tushirib, `config.js` dagi manzil va kalitni almashtiring.

### 🎮 Strimer bo'limi
Strimer o'ynayotganda uning kill'lari uchun ovoz va logolari bilan banner chiqadi.
1. **Strimer** bo'limida strimer qo'shing: nom va 1–2 ta logo. Bir nechta bo'lsa, ekran ulangan strimerni "faol" qiling.
2. **🖥 Strimer ekranini ulash** — strimerning o'yin ekrani (yoki uning strimi ochilgan oyna) tanlanadi. **▭ Hisoblagich joyi** — ekranda strimerning **kill soni** yozilgan kichik joyni (faqat raqam) belgilang. Bir marta, eslab qolinadi.
3. Raqam oshganda overlay'da **ovoz** chiqadi va ekran markazi-pastda logolar + "×N" + sarlavha chiqadi: KILL, DOUBLE, TRIPLE, QUADRA, RAMPAGE. **Combo oynasi** (standart 10 soniya) ichidagi killlar birga sanaladi.
4. **Belgilar** (bir bosishda, combo davomida ham bo'ladi): 💣 Granata, 🔥 Olov, 🔪 Pichoq, 🚗 Mashina, 🎯 Snayper va **⚡ Clutch**. Banner "CLUTCH · TRIPLE KILL · GRENADE" deb chiqadi. Granata belgisida portlash ovozi ham chaladi. Belgilar combo tugagach o'zi o'chadi.
5. Qo'lda ham bo'ladi: **+1 kill**, **−1**, **▶ Sinov** (hisobga olinmaydi), **↺ Combo**. Jonli bo'limning o'ng panelida ham shu tugmalar bor.
6. **🔊 Kill ovozi** alohida yoqiladi/o'chiriladi (umumiy "Ovoz" tugmasiga bog'liq emas).
- Hisoblagich o'qilishi uchun raqam aniq ko'rinishi kerak. Noto'g'ri o'qilgan raqam soxta kill yaratmasligi uchun hisob faqat oshganda sanaladi, 0 dan boshqa raqamga tushish e'tiborga olinmaydi (yangi match 0 ga qaytganda boshlanadi). Hisob adashsa **↻** tugmasi hozirgi raqamdan qayta boshlaydi.

### 🎮 Mustaqil strimer paneli (turnirsiz)
Turnirga aloqasi yo'q strimer o'z kompyuteri yoki telefonidan, hisobsiz ishlata oladi: `…/strimer.html`
1. **Profil:** nom, 1–2 logo, rang.
2. **OBS'ga ulash:** sahifadagi havolani OBS'da **Sources → Browser** (1920×1080, "Control audio via OBS") qilib qo'shing. Yuqorida **🟢 OBS ulangan** chiqadi.
3. **Kill:** kompyuterda **Strimer ekranini ulash** + kill soni joyini belgilash (avtomatik), yoki **+1 kill** tugmasi (qo'lda). Belgilar: granata, olov, pichoq, mashina, snayper, clutch. Overlay'da logolar + "×N" + sarlavha chiqadi, ovoz chaladi.
4. **Telefon:** "Boshqa qurilmadan boshqarish" havolasini telefonda oching: telefon pult bo'ladi (kill va belgi tugmalari). Telefon brauzerlari ekran ulashni qo'llamaydi, shuning uchun avtomatik o'qish faqat kompyuterda.
- Havolaning ichidagi uzun kalit strimerning shaxsiy yopiq kanalini bildiradi (hisob yoki baza kerak emas, Supabase Realtime "broadcast"). Kalitni boshqalarga bermang; "Yangi havola" eskisini bekor qiladi.
- Turnir adminida "Strimer" bo'limidan ham shu sahifa havolasini strimerlarga yuborish mumkin.

### Reyting joylashuvi va o'lcham
- Reyting endi yuqoridan 270 px dan boshlanadi (o'yinning minixaritasi ostida). **Sozlamalar → OBS ga ulash → Reyting joylashuvi** slayderi bilan 100–520 px oralig'ida o'zgartiriladi. Jamoa ko'p bo'lsa qatorlar o'zi ixchamlashadi, o'ng tepada kamera ramkasi bo'lsa reyting undan pastga tushadi.
- Overlay manbasi 16:9 bo'lmasa (masalan 1920×1200), rasm kichrayib, markazga joylashadi, kesilmaydi. OBS'da manba Width 1920, Height 1080 bo'lsin; sahna (canvas) ham 1920×1080 bo'lsin.

## OBS ga ulash

Sources → **+** → **Browser** → URL: `https://pubg-overlay.vercel.app/overlay.html`, Width `1920`, Height `1080`.
Bir nechta turnir uchun URL ga `?room=nomi` qo'shing (admin va overlay da bir xil bo'lsin).
