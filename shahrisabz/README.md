# Shahrisabz Taxi

Qor yog'ayotgan Shahrisabzda taksi haydash haqidagi 3D brauzer o'yini. `index.html` ni oching, hech narsa o'rnatish kerak emas.

## O'yin
- **Buyurtmalar:** Start, Comfort, Biznes va VIP. Yo'lovchi kutadi, mashinaga chiqadi, yo'lda gaplashadi, manzilda tushadi. Baho va choychaqa haydashingizga bog'liq.
- **Mashhur mehmonlar:** 7 ta o'ylab topilgan qahramon (kino yulduzlari, strimer, blogerlar, sportchi). Ularni tashish yoki ko'chada selfi olish mumkin.
- **Mashinalar:** 17 xil. Avtosalonda taksi uchun 12 tasini sotib olsa bo'ladi.
- **Qoidalar:** svetofor, tezlik kameralari (60 km/soat), YPX bayonnomasi, 12 ball tizimi.
- **Joylar:** Oqsaroy, Amir Temur haykali, Ko'k Gumbaz, Dorus-Saodat, Chorsu, jome masjidi, bozor, bog'. Binolar taxminiy modellar, xarita soddalashtirilgan.

## Boshqaruv
WASD: yurish va haydash, sichqoncha: qarash, F: mashina, E: amal yoki buyurtmani qabul qilish, N: rad etish, C: salon kamerasi, Shift: yugurish, Probel: sakrash va qo'l tormozi, H: signal, R: radio, M: xarita, P: pauza. Telefonda ekrandagi tugmalar chiqadi.

## Fayllar
- `js/util.js`, `js/materials.js`: geometriya, teksturalar, materiallar
- `js/gfx.js`: chiroqlar nuri, qor, ho'l yo'l aksi, kino effektlari
- `js/cars.js`: mashinalar (`CARS` ga yangi model qo'shiladi)
- `js/people.js`: odamlar va harakatlar
- `js/world.js`: shahar, osmon, kun va tun
- `js/game.js`: fizika, trafik, taksi (`FARE`, `VIP`), vazifalar (`MISSIONS`), do'konlar (`POI`)
- `assets/`: tayyor tekstura va odam ma'lumotlari

Litsenziyalar: `LICENSES.md`.
