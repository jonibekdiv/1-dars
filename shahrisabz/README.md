# Shahrisabz Taxi

Qor yog'ayotgan Shahrisabzda taksi haydash haqidagi 3D brauzer o'yini. `index.html` ni oching, hech narsa o'rnatish kerak emas.

## O'yin
- **Buyurtmalar:** Start, Comfort, Biznes va VIP. Yo'lovchi kutadi, mashinaga chiqadi, yo'lda gaplashadi, manzilda tushadi. Baho va choychaqa haydashingizga bog'liq.
- **Mashhur mehmonlar:** 7 ta o'ylab topilgan qahramon (kino yulduzlari, strimer, blogerlar, sportchi). Ularni tashish yoki ko'chada selfi olish mumkin.
- **Mashinalar:** 17 xil. Avtosalonda taksi uchun 12 tasini sotib olsa bo'ladi.
- **Boshlanish:** Maqom Plaza mehmonxonasi oldidan, 1 000 000 so'm bilan. Hovlida eng qimmat mashinalar turadi, ularga o'tirish mumkin.
- **Shahar:** Shahrisabzning haqiqiy ko'chalari, daryolari, bog'lari va binolari o'rni OpenStreetMap bo'yicha (taxminan 4,8 × 5,6 km). Yodgorliklar qo'lda modellangan, xaritada yo'q uylar umumiy namunalar bilan to'ldirilgan.
- **Navro'z bog'i:** gulli ravoqlar xiyoboni, favvora, sumalak qozoni, lolalar, karusel, yozgi sahna, hovuz. Bog' ichidagi narsalar taxminiy.
- **Navro'z bog'i ko'li:** ko'l konturi xaritadagi haqiqiy ko'lniki. Uchuvchi kema, Amerika tepaligi, mayatnik, tushish minorasi, karusel va suv velosipediga minsa bo'ladi (E, C: ichkaridan ko'rish). Ko'rinishi bog' videosiga qarab qilingan, aniq o'rni va o'lchami taxminiy.
- **Bayroq halqasi:** Ipak yo'li va Fusunkor chorrahasi ustida, yonida ko'k peshtoqli bino.
- **Xarita ma'lumoti:** 2026-yil dekabr holatidagi OpenStreetMap. 1349 binodan 1277 tasi o'z o'rnida, ko'chaga tegib qolganlari bir oz surilgan yoki kichraytirilgan. Maktab, kollej, bank va restoranlar belgisi haqiqiy binosiga qo'yilgan, tashqi ko'rinishi va qavatlar soni taxminiy.
- **Google Maps joylari:** joylarning nomi va o'rni Google Maps'dan (`js/joylar.js`), o'yin ichida qidiruvli xarita bor (`js/xarita.js`).
- **Ko'chalar:** `asbob/kocha.py` yetishmagan ko'cha va binolarni `assets/map.js` ga qo'shadi (OpenStreetMap, ODbL).
- **Ob-havo va fasl:** qor, yomg'ir, tuman, ochiq, bulutli; qish yoki yoz (Sozlamalar, O'yin).
- **Taksi xizmati:** ustaxona, bo'yash, avtoyuvish, eskirish, kunlik topshiriqlar (J), navigatorda ko'cha nomi.
- **Avtobuslar:** 6 ta (telefonda 2 ta), bekatlarda to'xtaydi. Marshrut raqamlari o'ylab topilgan.
- **Jarimalar:** O'zbekistonda 2026-yil 1-sentyabrdan amal qilgan miqdorlar (BHM 440 000 so'm), 50% chegirma bilan ushlanadi, 12 balldan oshsa guvohnoma olinadi.
  - tezlik: 20 km/soatgacha 440 000, 40 gacha 2 200 000, 60 gacha 3 960 000, undan ortiq 6 600 000
  - qizil chiroq yoki YPX talabini bajarmaslik 1 320 000, qarama-qarshi bo'lak 4 400 000, hodisa joyidan ketish 6 600 000
  - manbalar: [gazeta.uz](https://www.gazeta.uz/oz/2026/09/04/jarimalar/), [kun.uz](https://kun.uz/news/2026/09/07/jarima-ballari-qanday-qoidabuzarliklar-uchun-hisoblanadi-va-qachon-haydovchilik-huquqidan-mahrum-qilinish-mumkin)
- **Antiradar:** kameradan 380 m oldin ogohlantiradi. Kameralar joylashuvi o'yin uchun tanlangan, haqiqiy emas.
- **Grafika:** bosh sahifadagi tugma bilan «past» yoki «yuqori».

## Boshqaruv
WASD: yurish va haydash, sichqoncha: qarash, F: mashina, E: amal yoki buyurtmani qabul qilish, N: rad etish, C: salon kamerasi, Shift: yugurish, Probel: sakrash va qo'l tormozi, H: signal, R: radio, T: antiradar, M: xarita, P: pauza. Telefonda ekrandagi tugmalar chiqadi.

## Tayyor 3D mashina modelini qo'yish
1. `.glb` faylni `modellar/` papkasiga soling, masalan `modellar/cobalt.glb`.
2. `js/model.js` boshidagi `MODEL` ga qator qo'shing: `cobalt: { fayl: 'modellar/cobalt.glb' },`
3. O'yinni `index.html` ni ikki marta bosib ochsangiz, `modellar/qosh.html` da shu faylni tanlang va chiqqan `cobalt.glb.js` ni ham `modellar/` ga qo'ying. Saytda bu qadam kerak emas.

O'lcham, yo'nalish va yo'lga tegish o'zi to'g'rilanadi. Model teskari tursa, `bur: 180` qo'shing. Fayl ochilmasa, kodda chizilgan mashina qoladi, sababi brauzer konsolida (F12) yoziladi.
- G'ildirak aylanishi uchun uning nomida `wheel`, `tire`, `rim` yoki `gildirak` bo'lsin (Blender'da tekshiriladi).
- Model yengil bo'lsin: 60 000 uchburchak va 40 ta shakldan kam, rasmlari 1024 px gacha. Draco bilan siqilgan fayl ochilmaydi.
- Faqat yaqindagi mashinaning modeli yuklanadi. Bir vaqtda ko'rinadigani: "yuqori" 10, "o'rta" 6, telefonda 2 ta (`js/model.js`, `MSON`). Qolganlari chizilgan holda turadi.
- Raqam joyi: `raqam: [old y, z, qiyalik, orqa y, z, qiyalik]` (metr).
- GLB mashinada eshik ochilishi, pachoq, qor va kir ko'rinmaydi. Uzoqdan va salon ichidan kodda chizilgan mashina ko'rinadi.
- Modelni litsenziyasi ruxsat bergan joydan oling va `LICENSES.md` ga yozing.

## Fayllar
- `js/model.js`, `lib/GLTFLoader.js`, `modellar/`: tayyor GLB mashina modellari
- `js/util.js`, `js/materials.js`: geometriya, teksturalar, materiallar
- `js/gfx.js`: chiroqlar nuri, qor, ho'l yo'l aksi, kino effektlari
- `js/cars.js`: mashinalar (`CARS` ga yangi model qo'shiladi)
- `js/joylar.js`, `js/havo.js`, `js/transport.js`, `js/xizmat.js`: Google joylari, ob-havo, yuk mashinasi/mototsikl/navigator, ustaxona va topshiriqlar
- `js/people.js`: odamlar va harakatlar
- `assets/map.js`: OpenStreetMap ma'lumotidan tayyorlangan xarita
- `js/roads.js`: ko'chalar tarmog'i, marshrut, svetofor va kameralar
- `js/yer.js`, `assets/yer.js`: yer turi, dala, daraxt, temir yo'l, ombor va mahalla ichidagi uylar (`asbob/yer.py` yig'adi)
- `js/navroz.js`: Navro'z bog'i, bayroq halqasi, aloqa binosi
- `js/kol.js`: ko'l, attraksionlar va qayiqlar
- `js/zoo.js`: hayvonot bog'i, hayvonlar va ajdar haykali
- `js/binolar.js`: turizm texnikumi, Hamkorbank va Bunker tuning markazi
- `js/markaz.js`: hokimlik, Osh markazi, bolalar shifoxonasi
- `js/savdo.js`: 61-bozor, Makro, ikkita Kamolon kiyim do'koni
- `js/mahalliy.js`: Megaloka (Mega Star), IT markaz, chorrahadagi ekran, Chinor tagi
- `js/emotsiya.js`: emotsiyalar va piyodalar bilan suhbat
- `js/ega.js`: egasining shaxsiy M5 F90 mashinasi
- `asbob/drift.mjs`, `asbob/drift-dizayn.mjs`: oltita drift mashinasining bo'yog'i va qanotlarini modelga tikadi; `asbob/kiyim.py`: qahramon kiyimi va yuzi (`assets/qahramon.js`)
- `asbob/versiya.py`: saytga joylashdan oldin ishga tushiriladi, fayllarga versiya yozadi; `js/yangilash.js`: ochiq sahifani yangi versiyaga o'tkazadi
- `js/onlayn.js`: onlayn o'yin, suhbat, ovoz (Supabase Realtime + WebRTC)
- `js/shahar.js`: masjidlar, minoralar, muzey, yoqilg'i shoxobchalari va do'konlar
- `js/world.js`: shahar, osmon, kun va tun
- `js/game.js`: fizika, trafik, taksi (`FARE`, `VIP`), vazifalar (`MISSIONS`), do'konlar (`POI`)
- `assets/`: tayyor tekstura va odam ma'lumotlari

Litsenziyalar: `LICENSES.md`.
