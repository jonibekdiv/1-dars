Vazifa: Esport Arena botiga (repo: jonibekdiv/turnirbot, Node.js + Telegraf) turnirga ro'yxatdan o'tgan komandalarni bizning stream saytimizdagi (pubg-overlay-frontenchilar.vercel.app, admin → "Jamoalar" → "Ro'yxatdan tez kiritish") jonli jadvalga tez kiritish uchun EKSPORT funksiyasini qo'sh.

## Nima qilish kerak
1. Turnir host'i / admini uchun yangi tugma va buyruq qo'sh:
   - Turnir boshqaruv menyusida tugma: "📺 Overlay uchun ro'yxat"
   - Buyruq: `/overlay <turnirId>`
   - Faqat shu turnirning host'i, organizatori yoki admini ishlata olsin (mavjud `roleGuard` / `ownershipGuard` middleware'laridan foydalan). Boshqalar uchun "Ruxsat yo'q" deb javob bersin.
2. Bot turnirning `registeredTeams` ro'yxatini ro'yxatdan o'tgan tartibda (slot tartibida) oladi.
   - Etapli turnir bo'lsa (`hasStages`), avval etap/guruhni tanlash tugmalarini chiqarsin va faqat o'sha etapdagi komandalarni bersin (`stageEntryService` dan foydalan).
3. Har bir komanda uchun bitta qator yozsin, aynan shu formatda:

```
TEG, Jamoa nomi, uz, Nik1, Nik2, Nik3, Nik4
```

## Format qoidalari (sayt shu formatni o'qiydi, buzilmasin)
- Maydonlar orasida vergul va bitta bo'sh joy bo'ladi. Har qatorda bitta komanda.
- Maydonlar ichida vergul, yangi qator yoki "#" belgisi bo'lmasin. Ularni bo'sh joyga almashtir, ortiqcha bo'sh joylarni olib tashla.
- **TEG**:
  - Komandaning `tag` maydoni, KATTA harflarda, 2–6 belgi.
  - `tag` bo'sh bo'lsa, nomdan yasa: so'zlarning bosh harflari yoki nomning birinchi 4 harfi.
  - Bitta turnir ichida teglar takrorlanmasin. Takrorlansa, oxiriga 2, 3 … qo'sh (masalan AKG, AKG2).
  - Teg muhim: sayt bir xil tegli komandani qayta kiritilganda YANGILAYDI, ikki marta qo'shmaydi.
- **Jamoa nomi**: komandaning `name` maydoni, o'zgartirmasdan.
- **Davlat kodi**: 2 harfli kod. Hozircha hammasi uchun `uz`. Agar komanda yoki o'yinchida davlat ma'lumoti bo'lsa, o'shani ishlat (kichik harf: uz, ru, kz, tj, kg, tr …).
- **Niklar**:
  - Har bir a'zoning O'YINDAGI niki (`user.nickname`), Telegram ismi EMAS.
  - Kapitan (`captainId`) birinchi turadi, keyin qolgan a'zolar.
  - Turnirga aniq tarkib (asosiy 4 o'yinchi) tanlangan bo'lsa, faqat o'shalarni ber. Bo'lmasa, a'zolarning birinchi 4 tasini ber.
  - Niki yo'q a'zoni tashlab ket. Lekin hisobot oxirida "⚠ Niki yo'q: <komanda> — N kishi" deb ogohlantir.
  - Hech bo'lmaganda 1 ta nik bo'lishi shart. Umuman niki yo'q komandani `#` bilan boshlanadigan izoh qatori qilib yoz (sayt `#` qatorlarni o'tkazib yuboradi): `# ⚠ <Jamoa nomi> — niklar yo'q`.
- Birinchi qatorga izoh qo'y: `# <TURNIR NOMI> — <sana> — <N> ta komanda`.

## Natijani yuborish
- Matnni `<pre>` (HTML parse_mode) ichida yubor, shunda Telegram'da bir bosishda nusxa olinadi. Barcha nik va nomlarni `escapeHtml` qil.
- Matn 3500 belgidan uzun bo'lsa, `.txt` hujjat (`overlay-<turnirId>.txt`, UTF-8) qilib yubor.
- Ostiga qisqa ko'rsatma yoz: "Saytda: Admin → Jamoalar → Ro'yxatdan tez kiritish → shu matnni qo'ying → Qo'shish. Qayta qo'ysangiz jamoalar yangilanadi."
- Ostiga "🔄 Yangilash" tugmasini qo'y: kech ro'yxatdan o'tganlar bilan ro'yxatni qayta yasaydi.

## Misol (natija shunday ko'rinsin)
```
# ESPORT ARENA CUP — 21.12.26 — 3 ta komanda
AKG, Akula Gaming, uz, AKG丨Ali, AKG丨Vali, AKG丨Gani, AKG丨Sami
NOT, Old Not, uz, MOLODOY, RAMZES, RUZEN, MUZAFCIK
TSH, Toshkent Sharks, uz, Shark1, Shark2, Shark3
```

## Cheklovlar
- Bizning saytning ma'lumotlar bazasiga (Supabase) to'g'ridan-to'g'ri yozma. Kalit yoki parol so'rama, kodga ham qo'shma. Faqat matn eksport.
- Mavjud funksiyalarni buzma. Kodni yangi `src/services/overlayExportService.js` va kichik handler qo'shimchasi qilib yoz. Lokalizatsiya matnlarini `src/locales/uz.json`, `ru.json` va `en.json` ga qo'sh.
- Ma'lumot `jsonStore` / `pgStore` orqali qanday saqlansa, o'shandan o'qi (mavjud `teamService`, `userService`, `tournamentService` funksiyalarini qayta ishlat).
- Qatorlarni yasaydigan sof funksiyaga test yoz:
  - vergulli nom
  - teg yo'q
  - takroriy teg
  - niki yo'q a'zo
  - 8 a'zoli komanda
  - kirill va emoji niklar
- Ishni tugatgach, qaysi fayllar o'zgarganini va botda qanday ishlatishni o'zbekcha qisqa yozib ber.
