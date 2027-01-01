# Shahrisabz Taxi: ishlar daftari

Oxirgi yangilanish: 2026-12-30 (19-bo'lim).

- O'yinni ochish: shu papkadagi `index.html`.
- Ochiq sayt (hamma uchun): https://shahrisabz-taxi.vercel.app (Vercel, loyiha `shahrisabz-taxi`, `claude/project-thread-ognwnu` tarmog'idan qo'lda joylanadi)
- Sinov sahifasi (faqat egasiga): https://claude.ai/artifact/C5t7XHoi5iScATy1SU1HJy
- Asl kod: `jonibekdiv/1-dars`, `claude/project-thread-e2aypc` branchi (undan oldingisi `claude/project-thread-ognwnu`), `shahrisabz/` papkasi (`main` da yo'q).
- Oldingi ish suhbati: "Instagram reel" (nomi boshqacha, lekin ichida taksi o'yini).

## Talablar
- Javoblar o'zbekcha. Asosiysi realizm: quticha yoki Minecraft ko'rinishi bo'lmasin.
- three.js PBR materiallar, yumaloq shakllar, yumshoq soyalar, tuman, zarrachalar, silliq kamera.
- Hamma o'ynay olsin: kompyuter va telefon.
- 1 000 000 so'm bilan, Maqom Plaza oldidan boshlansin, oldida eng qimmat mashinalar tursin.
- Jarimalar O'zbekistondagi haqiqiy miqdorlarda, mashinada antiradar, dumaloq xarita.
- Shahar foydalanuvchi xaritasidagi qizil chiziq ichini to'liq qamrasin, joylar haqiqiy xaritaga mos bo'lsin.
- Mashhur odamlar o'ylab topilgan qahramonlar bo'lib qoladi, mashina logotiplari ishlatilmaydi.

## Qilingan ishlar
1. Birinchi versiya: 3D shahar, yodgorliklar, trafik, vazifalar.
2. Qishki shahar, realistik odamlar, 17 xil mashina, taksi buyurtmalari.
3. v3: OpenStreetMap ko'chalari, Maqom Plaza, avtobuslar, antiradar, 2026-yil jarimalari, tungi Oqsaroy.
4. Navro'z bog'i, Ipak yo'li va Fusunkor chorrahasi ustidagi bayroq halqasi, orqasidagi bino, yumaloq burchakli uylar.

5. 2026-yil dekabridagi xarita bo'yicha binolar: 1349 tadan 1277 tasi o'yinda, muassasalar nomi o'z binosida, 3 ta aloqa minorasi, sport maydonchalari. Shahar ichida aynan 2026-yilda ochilgan bino haqida aniq manba topilmagan.
6. Poyga vazifasi tuzatildi: start va birinchi nuqta to'g'ri yo'lakka ko'chdi (marshrut 8,2 km o'rniga 6,8 km), poyga vaqtida trafik siyraklashadi, vaqt 660 soniya. Avtomatik haydashda 3 tadan 3 tasi 489-597 soniyada yutildi (tuzatishdan oldin hech biri yutmagan).
7. Navro'z bog'i ko'li videodagidek qurildi: 4 ta katta attraksion, karusel va suv velosipediga minish mumkin (`js/kol.js`). Hammasi avtomatik sinovda minib, tushib tekshirildi.
8. Shahardagi haqiqiy joylar qo'shildi (`js/zoo.js`, `js/shahar.js`):
   - Hayvonot bog'i: 12 tur hayvon, 56 metrlik ajdar haykali, muzey, kafe, chipta va hayvonlarni boqish.
   - Masjidlar: Sirojiddinxon, To'raboy Oxun, Xo'jaxuroson, Tezguzar. "Jome masjidi" deb yozilgan bino xaritadagi haqiqiy nomi bilan Qunduzak masjidi bo'ldi. Hamma minoralar qayta ishlandi.
   - Muzeylar: Chubin madrasasidagi Tarix va moddiy madaniyat muzeyi (hovlisiga kiriladi), "Maqom" musiqa muzeyi, Muzaffarovlar kulolchilik galereyasi, Jabborovlar qo'rg'oni.
   - Zapravkalar: hammasi Google Maps nuqtasida. Do'konlar: Korzinka va Mediapark.
9. Telefon uchun moslandi: yotiq va tik ekran, barmoq uchun kattaroq tugmalar, to'liq ekran, kerakli tugma sariq bo'lib yonadi, yengilroq mashina modellari va soyalar, kamroq xotira. Emulyatorda sinaldi, haqiqiy telefonda hali sinalmagan.

10. Shahar va mashina realroq qilindi:
   - Odamlar yo'lakda yuradi, yo'lni faqat svetoforli o'tish joyida kesib o'tadi (o'lchovda boshlanish joyida 38% yo'lda edi, endi 0%).
   - Oqsaroy ro'parasidagi Amir Temur haykali baland granit poydevorda, charxpalak olib tashlandi, o'rnida favvorali bog'.
   - Mashinaga o'tirish: eshik oshiq-moshiqda ochiladi, haydovchi egilib kiradi, kuzov prujinada cho'kadi (`js/eshik.js`). F ikkinchi marta bosilsa, tez o'tiradi.
   - Kunduz va tun yorug'roq, kun uzunroq. Chorsu, Koba madrasasi, Dorus-Saodat qayta qurildi. Amir Temur dahmasi, Oq Saroy, Chambil va Tumor mehmonxonalari, Kesh Palace o'z joyida.
   - Taxminiy: binolar surat va xaritaga qarab qo'lda qurilgan, o'lcham va bezak aniq nusxa emas.
11. Yangi boshqaruv va sozlamalar (`js/boshqaruv.js`): yozuvsiz pedallar va belgilar, pastda spidometr, uzatma va aylanish chizig'i, ABS, TSC, SH, mashina holati va ta'mir (X), yo'lga qaytish (B), sozlamalar (O).
   - Rul turi: strelka, aylanma rul, joystik, qiyshaytirish; kompyuterda klaviatura yoki sichqoncha.
   - Grafika, yorug'lik, tiniqlik, masofa, qor, soya, ovozlar, kamera, kun vaqti, tugma o'lchami va tomoni sozlanadi va saqlanadi.
   - Qiyshaytirish haqiqiy telefonda hali sinalmagan (emulyatorda sezgich yo'q).
12. Sayt ochilishi va o'yin tezligi tuzatildi: grafika darajasi videokartaga qarab o'zi tanlanadi, sahnani qurish va shaderlar bo'lib-bo'lib yuklanadi (foiz ko'rinadi), uchburchaklar va rasmlar xotirasi taxminan ikki barobar kamaydi. Foydalanuvchi noutbukida (Intel UHD) tayyor bo'lish 77 soniyadan 17-28 soniyaga tushdi, tezlik taxminan 30 kadr. Haqiqiy telefonda hali sinalmagan.
13. Amir Temur haykali foydalanuvchi yuborgan rasmga qarab qayta qurildi: bronza gavda, ochiq yoqali kiyim, kamar, rido, tishli toj, soqol; "AMIR TEMUR" yozuvli to'q qizil granit poydevor, qiyalab ko'tarilgan yo'nilmagan tosh, 12 pog'onali keng zinapoya. O'lchamlar rasmdagi nisbatdan taxmin qilingan, yuz esa umumiy odam modeli asosida. Shakl manbasi `asbob/haykal.py` (numpy, scipy, scikit-image, fast-simplification kerak), natijasi `assets/haykal.js`.
14. Mashinalar va realizm (internetdagi haqiqiy suratlarga qarab):
    - Cobalt, Gentra, Nexia, Matiz, Damas, Spark qaytadan chizildi, Onix qo'shildi (`js/cars.js`, `ART` jadvali). Zavod belgilari ataylab qo'yilmagan.
    - Zarar (`js/zarar.js`): urilgan joy eziladi, tirnaladi, chiroq sinadi, oyna yoriladi, radiatordan bug' chiqadi. Ta'mir (X) hammasini tiklaydi.
    - Drift: qo'l tormozi bilan boshlanadi, gaz ushlab turadi, teskari rul to'g'rilaydi. Shina izlari qoladi.
    - Soya chegarasi masofaga qarab yumshaydi; ko'l, hovuz, daryo va favvora suvi to'lqinli; qor shamol bilan uchadi.
15. Ko'chalar, tiniqlik va tezlik (2026-12-29):
    - Asosiy ko'chalar sun'iy yo'ldosh rasmiga qarab qayta qurildi: har tomonga 3 qator, o'rtada ajratgich, yumaloq burchaklar, sariq-oq piyodalar o'tish joyi, yo'nalish chiziqlari, g'ishtli yo'lak, ko'cha nomi va belgilar. Mahalla ko'chalarida uzluksiz devor va darvozalar. Devor ranglari, aniq chiziq joylari va ajratgich uzunligi taxminiy.
    - Xiralik sababi: noutbukda o'lcham 0,24 megapikselgacha tushib, qaytib ko'tarilmas edi. Endi pastki chegara 0,5, boshlang'ichi 0,9, ustiga silliqlash va tiniqlashtirish; tezlikda ham rasm o'rtasi tiniq.
    - Tezlik: kamera orqasidagi mashina va odamlar hisoblanmaydi, shakllar ochilishda va keyin oz-ozdan yuklanadi (`shaklYukla`, `js/util.js`). Noutbukda (Intel UHD) o'lchov: kadr 64 dan taxminan 37-45 ms ga, protsessor qismi 17 dan 7,6 ms ga tushdi. Ochilish taxminan 10 soniya uzaydi. Haqiqiy telefonda sinalmagan.

## Qolgan ishlar
- [ ] Haqiqiy telefonda sinash (faqat telefon o'lchamidagi ekranda sinalgan).
- [ ] 2026-yilda qurilgan binolar: egasi nomi, mo'ljali va rasmini yuborsa, o'xshatib quriladi.
- [ ] Sahifani hammaga ochish: egasi sahifadagi **Share** tugmasi orqali qiladi.

## Aniqlashtirish kerak
- Navro'z bog'ida attraksionlarning ko'l atrofidagi aniq o'rni (ko'l o'rni haqiqiy, attraksionlarniki taxminiy).
- Halqa va binodagi haqiqiy yozuvlar (hozir "SHAHRISABZ" va "ALOQA MARKAZI", taxminiy).
- Google Maps'da avtovokzal, avtobus bekatlari va taksi turargohi haqida ma'lumot yo'q: o'yindagi bekatlar joyi haqiqiy emas. Google'da yo'q joy "haqiqiy" deb yozilmaydi.
- Hayvonot bog'ining o'rni va tarkibi haqiqiy, ichki joylashuvi taxminiy. Ajdarning rangi va shakli ham taxminiy, o'lchami haqiqiy.
- O'yindagi narxlar taxminiy; kameralar va avtobus raqamlari o'ylab topilgan.

## Texnik eslatmalar
- Yig'ish (build) yo'q: oddiy skriptlar, umumiy global nomlar. `js/*.js` to'g'ridan-to'g'ri tahrirlanadi.
- Koordinata (metr): `x=(lon-66.829)*86440`, `z=(39.0606-lat)*111000`. Chegara: x -2140..2640, z -2340..3490.
- Saqlash kaliti `shahrisabz-3`. OpenStreetMap mualliflari ko'rsatilishi shart (ODbL).

## 16. Sud, yengil "yuqori" grafika, aniqroq mashina va uylar (2026-12-29)
- Militsiya ushlasa: haydovchi tushadi, qo'l ko'taradi, kishan taqiladi, YPX mashinasida sudga olib boriladi. Sud zalida ish o'qiladi, ikki tanlov bor (iqror: jarima yarmi; himoya: oqlanish yoki to'liq jarima), hukm chiqadi, mashina sud oldida qaytariladi. "O'tkazib yuborish" tugmasi bor. Kod: `js/sud.js`.
- Sud binosining joyi xaritadagi "Sud" belgisidan olingan. Binoning ko'rinishi va zal taxminiy, rasm topilmadi.
- "Yuqori" sifat kuchsiz videokartada (`ENGIL`, js/util.js) o'zi yengillashadi: aks har 4-kadrda, soya har 2-kadrda, MSAA o'rniga FXAA, ko'rish 470 m, o'lcham 0.92 MP dan boshlanadi.
- Mashinalar: chizilgan choklar chuqur, eshik qirrasi, qanot labi, bo'yoq aksi, to'q oyna.
- Mahalla: g'isht va suvoq devorlar, 8 xil temir darvoza (`TEX.dar`), sariq gaz quvuri; ko'p qavatli uylarda yopilgan balkon, konditsioner, zinapoya oynasi. Bular umumiy uslub, har bir uyning aniq nusxasi emas.
- Ochilish tezligi: ilgari "97%" da butun shahar (17 ming shakl) birdaniga videokartaga yuklanardi va 20-30 soniya qotardi. Endi faqat atrofdagi hududlar yuklanadi, qolgani yurganda oz-ozdan. Rang dasturlari shahar qurilishidan oldin yig'ila boshlaydi.

## 17. Telefon, asfalt, ho'l yo'l, quyosh botishi va salon (2026-12-29)
- Telefon: ochilishdagi xotira cho'qqisi 2,3 GB dan 1,0-1,2 GB ga tushdi (typed `Batch`/`Tez`, `yuz()` faqat ko'rinadigan tomonlar, rasmlar navbat bilan va yarim o'lchamda). Oldingi ochilish yarmida uzilgan bo'lsa `TEJAM` holati (js/util.js). Haqiqiy telefonda sinalmagan.
- Asfalt: `CRK` (js/gfx.js) Voronoi yoriqlari, yamoqlar, choklar, normal; `winter()` ichida rang rampasi, namlik, roughness 0.05 dan 0.93 gacha. To'liq ko'zgu aks faqat "yuqori"da, boshqa sifatlarda osmon va chiroq aksi.
- HDRI fayl yo'q: osmon shaderda chiziladi (`skyU.bot` shafaq), undan `env()` yorug'lik va aks oladi. O'yin 17:15 da boshlanadi, 17:00-19:00 sekin o'tadi. Sozlama: Kun vaqti, "Quyosh botishi".
- `nurlar`: fara va ko'cha chiroqlari konusi (bitta InstancedMesh). Derazalar: `winter()` 'win' bo'limida tasodif.
- `post`: AgX (o'rtachadan yuqori kontrast), sovuq soya, iliq yorug'lik, vinyetka, harakat xiraligi (zatvor 0.5; chuqurlik bo'yicha faqat "yuqori"da).
- AO: ekran bo'yicha faqat "yuqori"da, qolganlarida bordyur, devor tagi va mashina osti shaderda qoraytiriladi.
- Salon: js/salon.js, faqat ichki ko'rinishda (C tugmasi) chiziladi, strelkalar va rul harakatlanadi. Zavod belgisi yo'q.

## 18. Google joylari, ob-havo, yangi harakat va taksi xizmati (2026-12-29)
Egasining talabi: "taxminiy qilma, joylashuv va rasmlarni Google'dan ol". Yangi joy faqat Google Maps nuqtasi bilan qo'shiladi.
- Joylar (`js/joylar.js`): 90 ta nuqta Google Maps'dan (dorixona, maktab, bank, klinika, bozor, mehmonxona, avtoyuvish, ustaxona va boshqalar). Qo'yilganlari nuqtadan 45 m ichida, Registon o'quv markazi 50 m, Zargarlik mahallasi 65 m. Sig'magani: 16-maktab. Kia va Haval salonlari xaritaning shimoliy chegarasidan tashqarida.
- Rasmlar: Oqsaroy, Dorut Tilovat, Dorus Saodat Google rasmlariga qarab modellandi. Rasmlarning o'zi mualliflik huquqi sabab o'yinga qo'yilmagan. Qolgan binolarning ko'rinishi umumiy uslubda.
- Ob-havo (`js/havo.js`): qor, ochiq, bulutli, yomg'ir, tuman; o'zi almashadi yoki sozlamadan tanlanadi. Fasl: qish yoki yoz. Oyna tozalagich va tomchilar salonda.
- Harakat (`js/transport.js`): yuk mashinasi, mototsikl, burilish chiroqlari (Z chap, V o'ng, rulga qarab o'zi ham yonadi), navigatorda keyingi burilish va ko'cha nomi.
- Fizika: og'irlik, tezlanish va tormoz har mashinada boshqa, ho'l yo'lda tormoz yo'li uzunroq. Nexia 0-60 km/soat 4,5 s, 60 dan to'xtash 10,4 m (yomg'irda 14,3 m).
- Xizmat (`js/xizmat.js`): moy, shina va tormoz eskiradi, mashina kirlanadi; ustaxonada almashtirish, bo'yash, disk, dvigatel va tormoz sozlash; avtoyuvish; kunlik 3 topshiriq (J); yo'lovchi kayfiyati keskin haydash va kir mashinadan tushadi.
- Sinov: dasturiy brauzerda "past" (844x390), "o'rta" va "yuqori" sifatda xatosiz. Vaqtli vazifalar yo'li hisoblandi: non 88 s (chegara 180), tort 164 s (480), poyga 307 s (660), tirbandliksiz. Haqiqiy telefonda sinalmagan.

## 19. Tayyor GLB mashina modellari (2026-12-30)
- `js/model.js`: `MODEL` jadvaliga yozilgan turga GLB yuklanadi (qo'llanma README'da). Birinchi olti model:
  - Maqom Plaza oldida: `konsept` 16 mln, `phantom` (Rolls-Royce Phantom) 30 mln, `maybach` (Mercedes-Maybach S) 18 mln, `bentley` (Bentley EXP 10) 20 mln.
  - Avtosalon oldida: `ghost` (Rolls-Royce Ghost) 25 mln, `cls` (Mercedes CLS) 9 mln.
  - Bentley kontsept mashina: og'irligi, tezligi va tezlanishi taxminiy.
- Kodda chizilgan mashina zaxira, uzoq ko'rinish va salon uchun qoladi. G'ildiraklar nomi bo'yicha topiladi va uchburchaklari to'rt burchakka bo'linadi.
- Sinov (dasturiy brauzer, "o'rta"): ikkita ochiq namuna model, 404, buzuq fayl va Draco fayl. Sinov modellari o'yinga qo'shilmagan. Haqiqiy noutbukda tezligi o'lchanmagan.
- `asbob/model-yengil.mjs`: og'ir modelni yengillashtiradi (konsept 213 000 dan 67 000 uchburchakka, 11,8 MB dan 1,8 MB ga tushdi). Kerak: gltf-transform, meshoptimizer, sharp.
- `asbob/model-tayyor.mjs` + `asbob/soz.mjs`: qimmat mashinalarni tayyorlagan asbob (300 000 - 2 400 000 uchburchakdan 47 000 - 91 000 ga; belgilarni oladi, g'ildirakni ajratadi, ko'rinmas joyni o'chiradi).
- BMW M8, Porsche 911 GT3 va Bugatti Chiron modellari topildi, lekin boshqa o'yindan ko'chirilganga o'xshagani uchun qo'yilmadi.
- GitHub'dagi bepul oddiy mashinalar o'yindagidan soddaroq chiqdi, qo'yilmadi. Cobalt, Gentra, Spark, Damas va Jiguli Sketchfab'da CC BY bilan bor, yuklab olish uchun egasining Sketchfab hisobi kerak.

## 20. 50 ta qimmat mashina va chiroyli raqamlar (2026-12-30)
- Yana 44 ta model (`js/lyuks.js`, narxi 5,2 - 48 mln), jami 50 ta GLB. Hammasi avtosalonda sotiladi. Yangi 44 tasi avtosalon hovlisida turadi (telefonda 11 tasi). Hovliga tushgan tasodifiy uylar olib tashlandi.
- Og'irligi, quvvati va narxi o'yin uchun taxminiy.
- `modelTick` (`js/model.js`): model mashinaga yaqinlashganda, bittadan yuklanadi. Uzoqda qolgani xotiradan o'chiriladi (chegara 18 ta, telefonda 4 ta). Telefonda ham eng yaqin 2 mashina GLB bo'ladi.
- Ko'chada `xc60`, `eclass`, `bmw7` yuradi.
- Raqamlar: `70 A 777 AA` ko'rinishida, bo'rtma harf, bayroq va UZ bilan; 777, 007, 070, 700, 111 kabi. Hamma mashina, yuk mashinasi va mototsiklda. O'yinchiniki doim `70 A 777 AA`.
- Sinov (dasturiy brauzer): 50 modelning hammasi ochildi, old va orqa raqami ko'rildi; Veyron haydab ko'rildi, g'ildiragi aylandi. Haqiqiy telefon va noutbukda tezligi o'lchanmagan.
- `asbob/model-umumiy.mjs` + `asbob/ruyxat.mjs`: 44 modelni tayyorlagan asbob va sozlamalari.

## 21. Bugungi Shahrisabz xaritasi, telefon va kirish parvozi (2026-12-30)
- Google Maps bilan solishtirildi (184 joy). `asbob/kocha.py`: `assets/map.js` ga yetishmagan 662 ko'cha bo'lagi (80,7 km) va 52 bino qo'shildi (manba OpenStreetMap, ODbL). Hammasi 2622 ko'cha bo'lagi, 1401 bino.
- `js/joylar.js`: yangi 4 to'yxona, 14 restoran, 30 kafe, 9 supermarket, 38 do'kon. Joylar Google'dagi nuqtasidan 45 m dan uzoq emas; Registon 50 m, Zargarlik MFY 65 m; 16-maktabni qo'yib bo'lmadi.
- Manzilsiz joyga Google shahar markazini beradi (39.0538, 66.8201): bu koordinata ISHLATILMAYDI. Shu sabab poliklinika va "Kuzmunchoq" nuqtasi olinmadi.
- Oisha Ona jome masjidi (`oishaOna()`, `js/shahar.js`): o'rni, o'lchami, tomi, gumbazi va minorasi sun'iy yo'ldosh ko'rinishidan. Old tomonining surati Google'da yo'q, eshik va bezagi umumiy uslubda. Xo'jamurod Baxshi masjidining aniq nuqtasi topilmadi.
- `js/xarita.js`: o'yin ichidagi xarita: surish, ikki barmoq, qidiruv, turlar, ro'yxat, yo'l chizish.
- Kirish: 6 soniyalik parvoz (`kirish()`, `js/game.js`), ekranga bosilsa qisqaradi; tizimda harakat kamaytirilgan bo'lsa chiqmaydi.
- Telefon: past tiniqlikdan boshlaydi va tez bo'lsa o'zi oshiradi; soya dasturlari yuklash paytida yig'iladi; HUD va kichik xarita har 3-kadrda; buyurtma oynasi va tezlik paneli ixcham.
- Sinov (dasturiy brauzer, telefon taqlidi 844x390 va 390x844, "o'rta", "yuqori"): xatosiz; barmoq bilan surish, kattalashtirish, qidiruv, yo'l chizish ishladi. Eski versiyaga nisbatan yuklangandan keyingi xotira 343 dan 306 MB ga, uchburchak 364 dan 335 mingga tushdi. Haydash paytida hali 2 ta kichik shader yig'iladi (oldin 4). Haqiqiy telefonda sinalmagan.

## 22. Assi restorani (2026-12-30)
- `assi()` (`js/shahar.js`): Ipak yo'li ko'chasi, Sirojiddinxon masjidi ro'parasi. Google Maps'da shahar markazidagi bu binoning nuqtasi yo'q; o'rni Yandex xaritasidan (39.066702, 66.834880), u yerdagi sun'iy yo'ldosh suratida bino qurilishi ko'rinadi. Google qidiruvidagi restoran suratlaridan: to'lqinsimon oq peshtoq, zarhal panjarali ravoq, qora lavhalar, yashil ravoqlar, sim minora, palmalar, bayram archasi. Ichi, orqa tomoni va aniq o'lchamlari noma'lum, yozuv shrifti o'xshatilgan.
- Eshigi oldida ovqatlanish mumkin (narxlar o'yin uchun). Xarita va buyurtmalarga qo'shildi.
- Shu joyda turgan umumiy "BANK" binosi olib tashlandi.
- Sinov: "past" (telefon taqlidi), "o'rta", "yuqori": xatosiz.

## 23. Kamroq trafik, texnikum, Hamkorbank va Bunker (2026-12-30)

- Yo'ldagi oddiy mashinalar 38 tadan 16 taga, avtobuslar 6 tadan 3 taga, piyodalar 58 tadan 26 taga kamaydi (telefonda: 22 dan 10, 2 dan 1, 20 dan 10). Qimmat mashinalar soni o'zgarmadi: yo'lda 8 ta, joyida turganlari ham o'sha.
- `js/binolar.js`: turizm va madaniy meros texnikumi (Yandex 39.054571, 66.848315), Hamkorbank (Google 39.05432, 66.849403), Bunker tuning markazi (Yandex 39.057768, 66.852709). Devor konturi va burchagi OSM binosidan, ko'rinishi Google'dagi suratlarga qarab.
- Google texnikumga faqat shahar markazi nuqtasini beradi, shuning uchun o'rni Yandex va xaritadagi bino bo'yicha.
- Bunker oldida ustaxona xizmati ishlaydi, qo'shimcha: keramika va polirovka. Google Maps'dagi alohida "Avto Bunker" ustaxonasi ham o'z nuqtasida (39.0561222, 66.8413618), uning tashqi surati yo'q, binosi umumiy ko'rinishda.
- Bunker binosidagi qo'shni do'konlarning yozuvlari umumiy (suratda o'qilmaydi).

## 24. Emotsiyalar va gaplashadigan odamlar (2026-12-30)
- `js/emotsiya.js`: 8 ta emotsiya (G yoki telefondagi kulgich tugmasi, 1-8): salom, qo'l silkish, mashinaga suyanish, kapotga o'tirish, qo'l qovushtirish, raqs, qarsak, selfi. Piyodalar yaqinlashganda salomlashadi, E bilan suhbatlashadi, emotsiyaga javob beradi.
- Ovoz: brauzerda o'zbekcha ovoz bo'lsa shu, bo'lmasa sun'iy tovush. Yozib olingan haqiqiy ovoz yo'q.

## 25. Hokimlik, Osh markazi, bolalar shifoxonasi, Bunker (2026-12-30)
- `js/markaz.js`: uchala bino suratlarga qarab chizildi, o'rni Yandex sun'iy yo'ldosh ko'rinishi bilan solishtirildi. Yandex Osh markazini yopilgan deb belgilagan. Orqa tomonlari va ichi noma'lum.
- Bunker old tomoni suratlarga qarab qaytadan chizildi (`js/binolar.js`).

## 26. Egasining M5 F90 Competition mashinasi (2026-12-30)
- `js/ega.js`: xrom kuzov, karbon tom, ostona va spoyler. Faqat shaxsiy havola bilan kirgan odamda ochiladi. Onlaynda imzo ochiq kalit bilan tekshiriladi, soxtasi Nexia bo'lib ko'rinadi. Shaxsiy havola repoda SAQLANMAYDI.

## 27. Onlayn o'yin (2026-12-30)
- `js/onlayn.js`: Supabase Realtime (`shahrisabz-taxi` loyihasi, jadval yo'q) ro'yxat, suhbat va tanishtirish uchun; yaqin 8 o'yinchi bilan harakat va ovoz to'g'ridan-to'g'ri WebRTC orqali. U ulanmasa harakat server orqali siyrakroq keladi, ovoz bo'lmaydi (TURN server yo'q).
- Tugmalar: Y o'yinchilar, U yoki Enter suhbat, L mikrofon. Ovoz 35 m atrofida eshitiladi. Har bir o'yinchini o'chirib qo'yish mumkin.
- Trafik, yo'lovchilar, vaqt va ob-havo har kimda alohida.
- Bepul tarif chegarasi: 200 ulanish, sekundiga 100 xabar. Bir xonada 40 kishi, undan keyin keyingi xona.
- Sinov: ikkita brauzer oynasi bir-birini ko'rdi, chat, mikrofon va chiqish ishladi (server taqlidi bilan); haqiqiy serverga alohida ulanib ro'yxat va xabar tekshirildi. Haqiqiy ikki qurilma orasida hali sinalmagan.

## 28. M5 raqami, yangi qahramon, suyanish va oltita drift mashinasi (2026-12-30)

- Egasining M5 raqami: 70 | 000 JAS (`EGAR`, js/ega.js).
- Qahramon: to'q kurtka, xaki kargo shim, marjon, uzunroq qora soch, yangi yuz. Rasm `asbob/kiyim.py` bilan `assets/qahramon.js` ga yoziladi, soch va shakl js/people.js da (`...Q` nomli odam). Yuz o'ylab topilgan: suratdagi aktyor yuzi ko'chirilmagan.
- Suyanish (`suyan`, js/emotsiya.js): old qanotga yarim o'tirish, oyoqlar chalishgan, qo'llar cho'ntakda, ikki tomonda ham ishlaydi.
- Drift mashinalari (`DRIFT`, js/lyuks.js): evo8, rx7fd, z33q, z33t, s15, rx8. Avval `asbob/model-umumiy.mjs` (sozlamasi ruyxat.mjs), keyin `asbob/drift.mjs` (dizayn: drift-dizayn.mjs) bo'yoqni bitta rasmga tikadi, qanot, lab, ostona, support va arkalarni qo'shadi. Telefonda rasm kichraytiriladi (js/model.js).
- Evo 8 ning erkin litsenziyali 3D modeli topilmadi: asos Evo 5. RX-7 ham maxsus keng kuzov emas, oddiy FD kengaytirilgan. Homiy va zavod belgilari qo'yilmagan, yozuvlar o'yinniki.
- Avtosalonda alohida qatorda turadi, narxi 7 000 000 dan 9 400 000 gacha.

## 29. Telefonda eski versiya qolib ketishi (2026-12-30)

- Sabab: `assets/` va `lib/` brauzer xotirasida 1 kundan 8 kungacha saqlanardi, ochiq qolgan sahifa esa o'zi yangilanmasdi.
- `asbob/versiya.py` har bir faylga mazmunidan `?v=` yozadi. **Har bir joylashdan oldin ishga tushiriladi** (aks holda telefon yangi versiyani sezmaydi).
- `js/yangilash.js`: sahifaga qaytilganda va har 10 daqiqada versiyani tekshiradi, o'yin o'rtasida emas, bosh ekran yoki pauzada saqlab qayta yuklaydi.

## 30. Telefon: qayta-qayta yopilish, ixcham interfeys, xiralik (2026-12-30)
- iPhone Safari sahifani xotira uchun yopib, qayta ochayotgan edi. Shahar endi bo'lib-bo'lib quriladi (`yengilla()`, js/world.js): yuklanishdagi eng yuqori xotira taxminan 751 MB dan 451 MB ga tushdi (emulyatsiyada o'lchangan, haqiqiy iPhone'da emas).
- Yopilib qolish hisobi (js/util.js, `XTR`): o'yin yopilib qolgan bo'lsa keyingi ochilishda yengilroq rejim, 24 soat saqlanadi.
- js/yangilash.js: yangi versiya chiqsa o'yin o'rtasida o'zi yangilanmaydi. Bosh sahifada o'zi yangilanadi, o'yinda esa pauza oynasida "Yangi versiyani ochish" tugmasi chiqadi.
- Buyurtma oynasi telefonda o'ng tomonda, 206 piksel kenglikda; xarita, tugmalar, tezlik paneli ixchamlashdi (style.css oxiri).
- Tezlikda xiralashish olib tashlandi, eng past tasvir aniqligi ko'tarildi.

## 31. Avtosalon, bepul sinov, Maqom Plaza, telefonda bo'sh ekran (2026-12-30)
- js/dokon.js: rasmli kartalar (Hammasi, Comfort, Biznes, Drift, Meniki), "Sinab ko'rish" 3 daqiqa bepul (alohida mashina, garaj va pul o'zgarmaydi), "Sotib olish" ikki bosishda. Avtosalon belgisidan, salondagi mashina yonidan yoki pauzadan ochiladi. Hozircha hamma mashina sinovi bepul, keyin pulli qilinadi.
- Rasmlar: rasm/avto/*.webp, asbob/studiya.js o'yindagi modellarning o'zidan chizadi.
- Maqom Plaza oldida RX-7 va Silvia (hammaga ochiq). Egasining M5 i boshqa mashina tanlangan bo'lsa ham shu yerda turadi. Shaxsiy havola ochiq sahifada ham ishlaydi, "Meniki" bo'limiga ham qo'ysa bo'ladi.
- Telefon HUD (style.css oxiri, faqat body.tch): burilish, manzil va kamera bitta ingichka qatorda, tezlik pastda bitta qator, ortiqcha yozuvlar yashirin. Xaritani bossa katta xarita, topshiriqlar pauzada. Tekshirish o'lchami: 693x270 (iPhone Safari, yotiq).
- Telefonda bir vaqtda 3 tagacha batafsil mashina modeli (yiqilishdan keyin kamroq); yuklab-o'chirish aylanib qolmaydi.

## 32. Yangi yil: salyut, archa, Qor bobo (2026-12-31)
- `js/salyut.js`: salyut Toshkent vaqti bilan 00:00 dan 01:00 gacha (2026-12-31T19:00Z dan 20:00Z gacha). Vaqt saytning `Date` sarlavhasidan olinadi, telefon soati noto'g'ri bo'lsa ham adashmaydi. Oxirgi 10 soniya sanaladi, osmonda "2027" yoziladi. Shu soatda o'yin soati haqiqiy vaqtni ko'rsatadi, 01:00 dan keyin odatdagidek yuradi.
- Oldindan ko'rish: manzil oxiriga `#salyut` qo'yib o'yin boshlansa, 20 soniyadan keyin yarim tun bo'ladi (faqat o'sha ochgan odamda).
- `js/bayram.js`: Maqom Plaza oldida 12,5 metrlik archa, devor va tomdagi chiroqlar, Qor bobo, Qor qiz, chana va bug'ular, davra raqsi, qorbobo haykali, qorbo'ron. 2027-yil 14-yanvar oxirigacha turadi, keyin o'zi yo'qoladi.
- She'r: Qor bobo yonida E ("She'r aytish"). Sovg'alar: 500 000 so'm; to'la bak va servis; 1 000 000 so'm; keyin har gal konfet va 20 000 so'm. Hisob `S.sov` da saqlanadi.
- Videoga olish uchun: `window.KINO_MS` vaqtni qadamma-qadam yurgizadi.

## 33. Konsert va tezlashtirish (2026-12-31)

Foydalanuvchi rasmida ko'rsatgan maydon (Maqom Plaza oldi, janubga qaragan tomon):
- js/konsert.js: sahna markazi (511, -271.5), yuzi shimolga; ekranda 00:00 gacha sanoq; qo'shiqchi, ikki raqqosa, doirachi, klavishchi (telefonda klavishchi yo'q); tomoshabinlar ikki holatga qotirilgan, harakatini videokarta hisoblaydi.
- Qor bobo (498.9, -284.2), Qor qiz (497.5, -285), chana (500.4, -280.6), bug'ular undan g'arbda. Archa joyida (498, -312.5), atrofidagi odamlar ham tomoshabinlar bilan bir xil usulda.
- Sekinlik (foydalanuvchi noutbuki, Intel UHD, 'yuqori' sifat): kadrning yarmi soya va mashina-odam hisobi, salyut deyarli bepul. Odamlar va mashinalar ko'rinishi endi kadrda bir marta hisoblanadi, 15 kadrdan past bo'lsa sifat bittada pasayadi.
- Yarim tun sanog'i va she'r paytida buyurtma kartasi chiqmaydi.
- Sun'iy g'o'ng'illagan ovoz olib tashlandi.
- js/ovoz.js: 36 ta gap haqiqiy o'zbekcha ovozda (ElevenLabs eleven_v4: Abdulloh erkaklar, Dilzoda ayollar va Qor qiz, Pahlavon Qor bobo, Guli qo'shiqchi). asbob/ovoz.py manba yozuvni bo'laklarga kesadi va olomon shovqinini yig'adi. Ro'yxatda yo'q gap ovozsiz, faqat pufakda. Yangi gap qo'shish: yozuv, asbob/ovoz.py dagi vaqtlar, js/ovoz.js dagi matn aynan bir xil bo'lsin.

## 34. Onlayn mikrofon va yashirin hisoblagich (2026-12-31)

Foydalanuvchi: "gapirsa odamlarga eshitilmayapti".
- js/onovoz.js: o'yinchilar ovozi WebAudio orqali chalinadi. Oldin <audio> edi, iPhone uni bosishsiz ochmaydi. Eshitilish 38 m dan butun ulanish masofasigacha (1000 m) uzaydi: 18 m gacha to'liq, 120 m dan keyin 40 foiz.
- Mobil tarmoq to'g'ridan-to'g'ri ulanishga yo'l qo'ymasa (TURN server yo'q), 320 m gacha ovoz Supabase orqali ketadi: 12 kHz ADPCM, faqat gapirilganda sekundiga 5 xabar, har so'zlovchining o'z kanali. Bepul tarif sekundiga 100 xabar, shuning uchun bir vaqtda ko'p odam gapirsa uzilishi mumkin.
- Sinov: /tmp/onv.js kabi ikki brauzer va soxta server. Haqiqiy iPhone'da sinalmagan.
- Hisoblagich: Vercel Web Analytics. "/" = sayt ochildi, "/oyin" = o'yin boshlandi. Manzildagi hech narsa yuborilmaydi (shaxsiy M5 havolasi uchun). O'yinda ko'rinmaydi, son faqat Vercel'da.

## 35. Politsiya va kechki koʻrinish (2026-12-31)

Foydalanuvchi bergan reel faqat namuna boʻldi: model, belgi va rasm undan olinmagan.

- `js/politsiya.js`: YPX mashinasi (koʻk chiziq, POLITSIYA 102, katakcha, panjara, tomdagi chiroq), havorang koʻylakli xodimlar, 5 yulduzgacha quvish, 3 yulduzdan vertolyot (projektor), 4 yulduzdan yoʻl toʻsigʻi va tikan (32 soniya tezlik yarmi), ratsiya yozuvi, sirena. Maqom Plaza yonida doimiy post.
- Qutulish: politsiya koʻzidan yoʻqolib turish; vertolyot tepada boʻlsa bino yonida yashirinish kerak. Yulduzlar kulrang boʻlib miltillaydi.
- Politsiya soni: telefonda 4, noutbukda 5, kuchli kompyuterda 6. Hammasi yuklanishda tayyorlanadi, oʻyin paytida shader yigʻilmaydi.
- Oʻyin 18:18 da, shom paytida boshlanadi, shom sekinroq oʻtadi. Osmon, bulut, fonar va derazalar qayta sozlandi. "Shom" sozlamasi 18:12–19:24.
- Eshik ochilganda mashina yonidagi boʻyoq eshik bilan birga ochiladi (`liveGeo`).
- Sinov: kompyuter va iPhone oʻlchamida quvish, toʻsiq, vertolyot, hibs, sud: xato 0. Xotira choʻqqisi 482 MB (avval 462). Haqiqiy iPhone'da sinalmagan.

## 36. Haqiqiy politsiya ovozlari va noutbuk tezligi (2026-12-31)

- `assets/ovoz/p-uzun, p-tez, p-vert` (ElevenLabs sound effects v3 yozuvlari) va `p-oq, p-rats` (yig'ilgan); hammasini `asbob/sirena.py` kesadi. Eng yaqin ikki ekipajning o'z sirenasi: uzoqda cho'zib, 38 m dan yaqinda tez-tez. Masofa, tomon va Dopler hisoblanadi, mashina ichida ovoz bo'g'iqroq.
- Noutbuk (Intel UHD, 'yuqori' sifat, 'Tiniqlik: yuqori' qo'lda tanlangan): 8-18 kadr/s o'lchandi. Qo'lda tanlangan tiniqlikda o'zi yengillashish umuman ishlamas edi, endi 22 kadrdan past bo'lsa ishlaydi. Showroom yonida kadriga 1 million uchburchak bor edi: 20 m dan narida yengil mashina, konsert olomoni va archa sharlari yengilroq.
- Tunda osmon aksi har yarim soatda qayta yig'ilib kadrni ~150 ms to'xtatardi, endi yig'ilmaydi.

## 37. Shaharni haqiqiy xaritaga moslash (2026-12-31)

- `asbob/yer.py` -> `assets/yer.js`: Sentinel-2 (2026-08-31) dan 10 m li yer turi va tom rangi, Meta/WRI balandlik xaritasidan 56 050 daraxt, 394 dala, 14 ombor (sanoat hududi, Google'da ko'z bilan tekshirilgan), OSM dan 9 km temir yo'l.
- `js/yer.js`: uylar faqat sun'iy yo'ldoshda qurilish bor joyga qo'yiladi, mahalla ichi to'ldiriladi (`ichUylar`), dala, temir yo'l, omborlar chiziladi. Asosiy ko'chadagi tasodifiy 5-9 qavatli uylar olib tashlandi.
- Katta xarita va minixarita: dala, yashil hudud, har bir uy va temir yo'l.
- Aniq emas: OSM da konturi yo'q uylarning shakli va fasadi ochiq ma'lumotda yo'q, ular umumiy ko'rinishda.
- Sinov: kompyuter va telefon o'lchamida haydash va quvish, xato 0. Telefon emulyatsiyasida JS xotirasi 435 -> 491 MB. Haqiqiy iPhone'da sinalmagan.

## 38. Shahar mashinalari haqiqiy modellarda (2026-12-31)

- Talab: ko'chadagi mashinalar avtosalondagidek haqiqiy bo'lsin. Nexia, Cobalt, Gentra, Tracker, Onix, Malibu, Matiz, Damas, Jiguli, Tesla Model 3, G-class uchun yangi GLB (`SHAHAR`, `js/model.js`); M5, S-klass va Porsche 911 avtosalondagi fayllardan foydalanadi.
- Taksi katagi va YPX chizig'i GLB eshigining egriligiga o'zi yopishadi (`yonBezak`). YPX = Cobalt.
- Spark, BYD Song, Huracan, Land Cruiser: bepul va tijoratga ruxsatli yaxshi model topilmadi. Ko'chadan olindi (o'rniga Onix, Tracker, Aventador, Range Rover Sport), do'konda chizilgan holda qoldi. Avtobus, yuk mashinasi va motosikl ham chizilgan.
- Chizilgan mashina yaqindan 51 ming uchburchak, tayyor model 12-55 ming. Shuning uchun bir vaqtda ko'proq tayyor model chiqadi: telefon 5, 'orta' 12, 'yuqori' 16 ta.
- Quvur: `asbob/model-aylantir.mjs` (maxsus formatlar) -> `asbob/model-umumiy.mjs` (yangi: `normal`, `engash`, `kes`, `qopqoq`, `tekis`) -> `modellar/`.
- Sinov: har bir mashina oldi va orqasi, haydash, quvish, telefon o'lchami (JS xotirasi 493 MB), xato 0. Haqiqiy telefon va noutbukda tezlik o'lchanmagan.

## 39. 61-bozor, Makro va Kamolon (2027-01-01)

- Talab: "61 bozorni qosh makroni qosh kamolon dokonlarni qosh". Hammasi `js/savdo.js` da.
- 61-bozor: Google nuqtasi 39.0424231, 66.821237 va Ipak yo'ligacha bo'lgan dehqon bozori; zal va do'kon qatorlari OSM konturlari bo'yicha. Tomlar ostiga qor tushmaydi (`tomOsti`, `js/gfx.js`).
- Makro: Yandex 39.043432, 66.824715, OSM konturi; Yandex "Endi ishlamaydi" deydi, foydalanuvchi so'rovi bilan qo'shildi. Kamolon: Chilonzor 1 (39.042953, 66.824061) va Ipak yo'li, Namozgoh (39.066266, 66.8348568). Kamolonda kiyim rangi almashadi (`S.kiy`).
- Aniq emas: bozor darvozasi, 61-bozor supermarketining fasadi va ikkinchi Kamolonning old tomoni (surati topilmadi). Kitobdagi Kamolon va shimoldagi Makro o'yin xaritasidan tashqarida.
- Sinov: kompyuter va telefon o'lchamida suratlar, haydash, quvish, xato 0; telefon emulyatsiyasida JS xotirasi 491 MB. Haqiqiy iPhone'da sinalmagan.

## 40. Qotish va xira tasvir (2027-01-01)

- Shikoyat: 3D mashinalardan keyin o'yin qotadi va xiralashadi. Noutbukda (Intel UHD, batareyada) o'lchandi: Maqom Plaza oldida 10 kadr/s, tasvir 1.46 dan 0.77 gacha pasaygan. Xiralik effekt emas, `moslash()` sekin kadr uchun tiniqlikni tushirgani edi.
- `uzoqKes` (js/game.js): bog' attraksionlari, haykal va boshqa hududga bo'linmagan narsalar tuman ortida ham chizilardi (100 mingdan ortiq uchburchak). Endi chizilmaydi.
- `turMat` (js/util.js): bitta material oddiy va nusxali shaklda aralash ishlatilgani uchun three.js kadriga 120 marta dastur qidirardi. Nusxali shakllar material "soyasi"ni oladi.
- Model yuklash 5-6 barobar yengil (`qolip`, `gildiraklar`), yuklanishlar orasida tanaffus bor; ko'chadagi GLB kuchsiz videokartada 28 m gacha.
- `moslash`: eng sekin 20% kadr hisobga olinmaydi, birinchi 5 soniya o'lchanmaydi, avval aks va AO o'chadi, tiniqlik PRM dan pastga tushmaydi. Telefon 50 kadrdan tez bo'lsa tiniqroq chizadi.
- Old oyna shaklini o'lchash (`oynaYasa`) faqat oyna atrofidagi uchburchaklarda.
- Topilgan yengil holat 6 soat eslab qolinadi (`mosSaqla`, `mosOl`).

## 41. Megaloka, IT markaz, Chinor tagi (2027-01-01)

- Talab: o'yinchilar so'ragan uchta joy, "idealni darajada". Foydalanuvchi uchta surat yubordi. Hammasi `js/mahalliy.js` da.
- Megaloka: bu nom xaritalarda yo'q; foydalanuvchi suratidagi bino Mega Star, Ipak yo'li ko'chasi 362 (Yandex 39.067876, 66.834469), OSM konturi. O'yinda "Megaloka (Mega Star)".
- IT markaz: Google 39.0594452, 66.8360919. Kesh Young Centre oynali binosi (chegarasi sun'iy yo'ldosh suratidan) va Uztelecom binosi (OSM konturi). Oldingi taxminiy "Aloqa markazi" olib tashlandi. IT testi: 5 savol, to'g'ri javobga 20 000 so'm.
- Chorrahadagi ekran: Ipak yo'li va Fusunkor burchagi, bayroq halqasi yonida (Yandex panoramasi va foydalanuvchi surati). Ekrandagi yozuv o'zimizniki.
- Chinor tagi: Yandex 39.055139, 66.821048, panorama 2019-yilgi: chinor, Diyor kafe, qabriston darvozasi, sharqiy tomondagi ikki bino. Taksi bekati Google 39.0563768, 66.821213; soyabon va lavha shakli o'zimizniki (surati yo'q).
- Sinov: kompyuter va telefon o'lchami, haydash, quvish, xato 0; telefon emulyatsiyasida JS xotirasi 491 MB. Haqiqiy iPhone'da sinalmagan.

## 42. Tun ko'rinishi, haqiqiy tezliklar va drift (2027-01-01)

**Grafika** (foydalanuvchi yuborgan reel faqat namuna, undan hech narsa ko'chirilmagan): o'yin 21:30 da boshlanadi, osmon qorong'i, hamma ko'cha chirog'i yerni yoritadi, ho'l asfaltda nur aks etadi.
- `js/gfx.js` `nurXarita`: chiroqlar nuri bitta rasmga (kompyuter 512, telefon 256) yig'iladi, kamera 40 m siljiganda yangilanadi. Sirt uni bir marta o'qiydi, shuning uchun chiroqlar soni kadrga ta'sir qilmaydi. Har pikselda hisoblanadigan chiroqlar soni kamaydi (`NS`: telefon 1, o'rta va yengil 2, kuchli 4).
- `PAL` tungi qatorlari to'q, tunda soat sekinroq yuradi (o'yin soati 170 s).

**Tezliklar** `js/tezlik.js` `HAQ`: eng katta tezlik, 0-100, yuritma, og'irlik taqsimoti. Dvigatel kuchi shu ikki raqamdan hisoblanadi, sinovda hammasi jadvalga mos chiqdi. Do'konda 0-100 ko'rinadi.
- Saytdan tekshirilgani: Cobalt, Gentra, Nexia 2, Matiz, Damas, Jiguli (2106), Spark (1.2), BYD Song, Evo VIII, Silvia S15 (faqat tezligi), Malibu (1.5T, avtojurnal o'lchovi, 130 mil/soat taxminiy), Tracker (0-100).
- Katalogdagi raqam xotiradan yozilgan, saytdan qayta tekshirilmagan: qolgan chet el mashinalari.
- Rasmiy raqami topilmagan, taxminiy: Onix, Tracker eng katta tezligi, Jesko eng katta tezligi, Bentley va boshqa kontseptlar.

**Fizika** `haydash()`: ikki o'qli model, shina ushlashi og'irlik va sirpanish burchagiga bog'liq. Qo'l tormozi orqa o'qni qulflaydi, orqa yoki to'liq yuritmali kuchli mashina gaz bilan 20-38 gradus driftni ushlab turadi, old yuritmali o'zi to'g'rilanadi. Mototsikl, avtobus, yuk mashinasi va politsiya eski `drive()` da.
- Kuchsiz qurilmada tunda oy soyasi chizilmaydi (har uchinchi kadr 200 ta ortiqcha chizish edi, kadrlar notekis chiqardi), rasm filtri 8 dan 4 ga tushdi.

## 43. Boshlang'ich taksi Cobalt, mashina bo'yog'i va chiroqlari (2027-01-01)

- Talab: "nega bu mashinani chiroyli ideal qilmagansan" (oq Nexia chiroq ostida oqarib ketgan), keyin "shuni cobaltga almashtir hammaga faqat menikini emas".
- `BT()` (`js/ega.js`): hamma o'yinchining boshlang'ich taksisi Cobalt, egasida (shaxsiy kalit bor) Nexia va M5 qoladi. Eski saqlangan o'yindagi Nexia ham Cobaltga almashadi (`egaMashina`).
- `MASHINA` belgisi (`js/gfx.js`): mashina materialida ko'cha chirog'i nuri yo'nalishli va kuchsizroq, lakda osmon, ufq, chiroqlar va yorug' yo'l aksi. Diqqat: three.js `clone()` `defines` va `onBeforeCompile` ni ko'chirmaydi, nusxaga qayta yozish kerak.
- `chiroqAjrat` (`js/model.js`): shahar modellarining fara va orqa chiroqlari alohida shakl; kechasi yonadi, tormozda yorishadi. Yog'du o'sha joydan chiqadi.
- Qor va oq sirtlar chiroq ostida kamroq yorishadi. Avtosalondagi 10 ta rasm haqiqiy modeldan qayta olindi.
- Sinov: 'yuqori', 'orta' va telefon o'lchami, xato 0, telefon xotirasi 435 MB. Haqiqiy qurilmada tezlik qayta o'lchanmagan.
