# Strimer pulti (pult.html) — dizayn

## Maqsad va sabab
Strimer telefondan, kompyuterga yaqinlashmasdan efirdagi sahnalarni almashtira olsin: tepada hozir efirda nima borligi (preview), pastda katta sahna tugmalari. Tugma OBS dagi `overlay.html` ga sahnani o'tkazadi.

## Maqsadlar / maqsad emas
- Maqsad: telefonga mos yangi sahifa `pubg-overlay/pult.html?room=…`; preview; katta sahna tugmalari; hozirgi sahna ajralib turadi; sahnani yopish; ko'p sahifali sahnalarda ◀ ▶.
- Maqsad emas: admin panelni o'zgartirish, kill/nok kiritish, tanlov talab qiladigan sahnalar (A vs B, tanlangan MVP, Split-screen), bazaga yangi funksiya qo'shish.
- Anti-maqsad: tasodifiy tegishdan efirda noto'g'ri sahna chiqishi.

## Cheklovlar
- `overlay_state` ga yozish faqat turnir admini (`can_edit_room`) uchun ruxsat etilgan, shuning uchun pult Supabase orqali email/parol bilan kirishni talab qiladi (strimer turnir admini sifatida qo'shilgan bo'ladi). Sozlamalar va bazada o'zgarish yo'q.
- Yozish `Store.cas('live', …)` orqali (admin bilan bir xil versiyalash), konflikt bo'lsa qayta o'qib yana urinadi.
- Preview — `overlay.html?preview` iframe (faqat overlay qatlami, o'yin tasviri yo'q).
- Mavjud uslub: vanilla JS, `css/admin.css` ranglari/shriftlari, qishki mavzu bilan mos.

## Yondashuvlar
1. **Yangi mustaqil sahifa, admin.js dan faqat kerakli mantiqni qayta yozish** (tanlandi): kichik, tez yuklanadi, admin panelga tegmaydi. Kamchilik: sahna "patch" mantiqi (`flowPatch`/`scene` ) qisman takrorlanadi.
2. Admin panelning `MOB` rejimini kengaytirish: kod takrorlanmaydi, lekin 1300 qatorlik admin.js telefon pultiga og'ir va xavfli.
3. Parolsiz token-havola (SkNet kabi): qulay, lekin bazada yangi himoyalangan funksiya kerak — hozircha kerak emas.

## Dizayn
- Tepada: 16:9 preview (iframe, `scale`), ustida "EFIRDA: <sahna nomi>" va OBS holati (Store.presence).
- Pastda 2 ustunli katta tugmalar: Kutish (info:soon), Statistika (stats), Reyting (overall), Chempion (champion, 1-o'rin jamoasi avtomatik), Match natijasi (results), Top fraggers (mvp), Xarita (map), Highlights, Tanaffus (info:break). Eng pastda katta "✕ O'yinga qaytish". Hozirgi sahna tugmasi yonib turadi; ko'p sahifali sahnada ◀ ▶.
- Tugma ~0.4 s bosib turilganda ishlaydi (to'lib boruvchi indikator); doimiy qiymat, oddiy bosishga osongina o'zgartiriladi. Ishlaganda `navigator.vibrate`.
- Sahna yozuvi admin bilan bir xil: `live.show.scene` + kerakli maydonlar, sahnalar orasidagi musiqa (`sceneMusic`) ham admin bilan bir xil bo'lishi kerak.
- Kirish: Supabase login formasi; `?room=` bo'lmasa — xato xabari.

## Quruvchiga qoldirilgan
Tugmalar ro'yxatining aniq tartibi, ranglar, sahifa tugmalari joylashuvi, musiqa mantiqini admin.js dan qanday olish.
