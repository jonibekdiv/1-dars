Esport Arena botiga (repo: jonibekdiv/turnirbot, `main` tarmog'i, commit 24c0694) yangi funksiya qo'shildi. Uni to'liq tekshir: hamma rollar uchun ko'rinyaptimi va to'g'ri ishlayaptimi. Xato yoki kamchilik topsang, tuzat. Oxirida menga o'zbekcha qisqa hisobot ber.

## Nima qo'shildi
Host panelda turnir ichida **"📺 Stream saytiga ro'yxat"** tugmasi paydo bo'ldi. U ro'yxatdan o'tgan komandalarni stream saytimizga (https://pubg-overlay-frontenchilar.vercel.app, admin → Jamoalar) tez kiritish uchun ro'yxat qilib beradi:
- Har qatorda bitta komanda: `TEG, Jamoa nomi, uz, Nik1, Nik2, Nik3, Nik4`. Kapitan birinchi turadi, o'yindagi niklar olinadi, ko'pi bilan 4 ta.
- Birinchi qator izoh: `# <turnir nomi> — N ta komanda`. Niki umuman yo'q komanda `# ⚠ ...` izoh qatori bo'lib chiqadi.
- **🌐 Saytga kiritish** tugmasi: havola `admin.html#import=z<base64url(deflate-raw(matn))>`. Sayt uni ochib "kiritilsinmi?" deb so'raydi.
- **🔄 Yangilash** va **⬅️ Turnirga qaytish** tugmalari.
- Matn 3300 belgidan uzun bo'lsa, `.txt` fayl bo'lib yuboriladi.

O'zgargan fayllar:
- `src/services/overlayExportService.js` (yangi)
- `src/handlers/hostHandler.js`:
  - `host:open` klaviaturasiga tugma qo'shildi;
  - yangi `bot.action(/^host:ovl:(.+)$/)` qo'shildi.
- `src/locales/uz.json`, `ru.json` va `en.json` ga yangi kalitlar qo'shildi: `host_overlay`, `host_overlay_open`, `host_overlay_refresh`, `host_overlay_empty`, `host_overlay_help`.
- `test/overlayExport.test.js`. Ishga tushirish: `node --test test/overlayExport.test.js`.
- Ixtiyoriy: `.env` dagi `OVERLAY_SITE_URL` (default: yuqoridagi sayt).

## Tekshirish ro'yxati
1. **Ishga tushishi**: `npm start` xatosiz ishga tushadimi? Testlar o'tadimi?
2. **Ko'rinishi**: Tugma qaysi joylarda chiqadi va qaysilarida chiqmasligi kerak:
   - HOST, ADMIN va SUPER_ADMIN uchun host panelda chiqadimi?
   - Tashkilotchi (organizer) o'z turnirini boshqaradigan menyuda ham bu tugma kerak. Agar u yerda yo'q bo'lsa, o'sha menyuga ham qo'sh (o'sha ruxsat tekshiruvi bilan).
   - Etapli turnir (`hasStages`) menyusida tugma bormi?
   - Oddiy o'yinchiga ko'rinmasligi va ishlamasligi kerak (callback'ni qo'lda yuborsa ham "Ruxsat yo'q" chiqishi kerak).
   - Boshqa host'ning turnirida oddiy host uchun "Ruxsat yo'q" chiqishi kerak.
3. **Tillar**: uz, ru va en tillarida tugma va matnlar to'g'ri chiqadimi? Kalit nomi xom ko'rinishda (masalan `host_overlay`) chiqib qolmayaptimi?
4. **Ma'lumot to'g'riligi**:
   - Komandalar `registeredTeams` tartibida chiqyaptimi?
   - Niklar profildagi o'yin niki (`nickname`) bo'lyaptimi, Telegram ismi emasmi? Profil niki boshqa joyda (masalan `entryService.withProfile`) saqlansa, o'shani ham hisobga ol.
   - Kapitan birinchimi? Teglar noyobmi?
   - Etapli turnirda komandalar qayerda saqlanadi? Agar `registeredTeams` bo'sh qolib, komandalar boshqa joyda bo'lsa, ularni ham ol. Iloji bo'lsa, etap yoki guruh tanlash tugmalarini qo'sh.
   - Solo va duo turnirlarda nima chiqyapti? Mantiqli bo'lmasa, ularda tugmani yashir.
5. **Chekka holatlar**:
   - komanda yo'q;
   - niksiz a'zolar;
   - vergul, `#`, kirill, emoji va xitoycha belgili nom yoki nik;
   - 8 a'zoli komanda;
   - o'chirilgan komanda yoki foydalanuvchi;
   - 18+ komanda (fayl rejimi va havola uzunligi; havola 2000 belgidan oshsa, tugma chiqmasligi kerak).
6. **Telegram cheklovlari**:
   - HTML parse xatosi bo'lmasin (hammasi `escapeHtml` dan o'tsin).
   - `<pre>` blok bir bosishda nusxalanadimi?
   - URL tugmasi Telegram'da ochiladimi?
   - Tugmani ketma-ket tez bossa, bot yiqilmaydimi?
7. **Havola**:
   - Hosil bo'lgan havolani dekod qilib (`zlib.inflateRawSync`), matn aynan bir xil chiqishini tekshir.
   - Havolani brauzerda och: sayt "N ta jamoa topildi … kiritilsinmi?" deb so'rashi kerak. Saytga test ma'lumot kiritma, "Bekor qilish" ni bos.
8. **Boshqa funksiyalar buzilmaganmi**: host panelning qolgan tugmalari (natijalar, Room ID, xabar) avvalgidek ishlayaptimi?

## Qoidalar
- Topilgan xatolarni kichik, aniq o'zgarishlar bilan tuzat. Mavjud uslub va servislarni ishlat.
- Saytning bazasiga (Supabase) yozma. Kalit yoki parol so'rama.
- Haqiqiy foydalanuvchilarga xabar yuborma. Sinovni o'zingning akkaunting yoki test turnir bilan qil.
- Har bir tuzatishga test qo'sh (iloji bo'lsa).

## Hisobot formati
- ✅ Ishlayotganlar (qisqa ro'yxat)
- 🔧 Tuzatilganlar: nima edi → nima qildim (fayl:qator)
- ⚠️ Tuzatilmaganlar yoki menga savollar
- Botni yangilash uchun nima qilish kerak (`git pull`, qayta ishga tushirish, `.env`)
