# Shahrisabz: ochiq shahar

Brauzerda ishlaydigan 3D ochiq shahar o'yini. `index.html` ni oching, boshqa hech narsa o'rnatish kerak emas.

## Mashhur joylar
Oqsaroy, Amir Temur haykali, Ko'k Gumbaz, Gumbazi Sayidon, Dorus-Saodat (Jahongir maqbarasi), Chorsu, Ko'ba karvonsaroyi, Markaziy jome masjidi, dehqon bozori, choyxona, charxpalakli bog'.
Binolar taxminiy modellar, shahar xaritasi o'yin uchun soddalashtirilgan.

## Boshqaruv
WASD — yurish/haydash, sichqoncha — qarash, F — mashina, E — amal, Shift — yugurish, Probel — sakrash/qo'l tormozi, H — signal, R — radio, M — xarita, P — pauza. Telefonda ekrandagi tugmalar chiqadi.

## Fayllar
- `js/util.js` — geometriya va teksturalar
- `js/world.js` — shahar, yodgorliklar, osmon, kun va tun
- `js/actors.js` — mashinalar va odamlar
- `js/audio.js` — ovozlar
- `js/game.js` — fizika, trafik, vazifalar (`MISSIONS`), do'konlar (`POI`), interfeys
- `lib/three.min.js` — three.js r160 (MIT)

Yangi bino: `world.js` da funksiya yozing, `addPlace(...)` bilan xaritaga qo'shing va `buildWorld()` da chaqiring.
