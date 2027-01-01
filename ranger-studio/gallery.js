/* Overlay pages: what each screen looks like and how it works, with a full-screen viewer. */
const GALLERY = {
  klassik: {
    dir: 'k', title: 'Klassik turnir overlayi',
    lead: 'Jamoaviy o\'yinlar uchun: 20 dan ortiq jamoa, jonli reyting va to\'liq ekran sahnalar.',
    how: [['Jamoalarni kiriting', 'Nomi, bayrog\'i va o\'yinchilari bir marta yoziladi.'], ['OBS\'ga havola qo\'ying', 'Bitta "Browser" manbasi, 1920×1080, shaffof fon.'], ['Pultdan boshqaring', 'Kill va ekranlarni bosasiz, reyting va ochkolar o\'zi hisoblanadi.']],
    plus: ['Jamoa yopilishi, First Blood va Rampage bannerlari o\'zi chiqadi', 'Kill qo\'lda bosiladi; kompyuterda ekrandan o\'qish yordamchisi ham bor (sinov bosqichida)', 'Strimer uchun telefonda alohida pult', 'Tomoshabinlar g\'olibga ovoz beradi', 'Sardorlar uchun alohida sahifa', 'Natija rasmini yuklab olib, kanalga tashlash mumkin', 'Homiylar bannerlari va bir nechta dizayn mavzusi'],
    shots: [
      ['live', 'Jonli reyting', 'O\'yin ustida: tirik o\'yinchilar, kill va voqea bannerlari.'],
      ['results', 'Match natijasi', 'Har match oxirida jamoalar jadvali va g\'olib jamoa.'],
      ['rank', 'Umumiy reyting', 'Barcha matchlar ochkosi bitta jadvalda.'],
      ['champion', 'Chempion', 'Match g\'olibi uchun bayramona ekran.'],
      ['mvp', 'Match MVP', 'Eng yaxshi o\'yinchining kill, damage va yashash vaqti.'],
      ['fraggers', 'Top fraggers', 'Eng ko\'p kill qilgan 5 o\'yinchi.'],
      ['team', 'Jamoa statistikasi', 'Bitta jamoaning to\'rt o\'yinchisi yonma-yon.'],
      ['h2h', 'A vs B', 'Ikki jamoani raqamlarda taqqoslash.'],
      ['stats', 'Jonli statistika', 'Hozir tugasa reyting qanday bo\'lishini ko\'rsatadi.'],
      ['drop', 'Tushish joylari', 'Xaritada qaysi jamoa qayerga tushishi.'],
      ['maps', 'Xaritalar tartibi', 'Qaysi matchda qaysi xarita o\'ynalishi.'],
      ['roster', 'Jamoalar tarkibi', 'O\'yindan oldin jamoalarni tanishtirish.'],
      ['split', 'Ikki o\'yinchi', 'Ikki o\'yinchi ekranini yonma-yon ko\'rsatish.'],
      ['prize', 'Sovrin jamg\'armasi', 'O\'rinlar bo\'yicha mukofotlar.'],
      ['soon', 'Tez orada boshlanadi', 'Sanoq taymeri bilan kutish ekrani.'],
      ['finale', 'Turnir yakuni', 'Birinchi uch o\'rin va turnir MVPsi.']
    ]
  },
  tdm: {
    dir: 't', title: 'TDM Duel overlayi',
    lead: '1v1 bellashuv uchun: jonli hisob, navbat, setka va g\'olib ekrani.',
    how: [['Turnir oching', 'Nomi, karta vaqti va sovrinni kiriting. O\'yinchilarni o\'zingiz yozing yoki QR orqali o\'zlari yozilsin.'], ['OBS\'ga havola qo\'ying', 'Bitta "Browser" manbasi, qo\'shimcha dastur kerak emas.'], ['Telefondan boshqaring', 'Kill, taymer va ekranlar bitta pultda.']],
    plus: ['Kompyuterda kill chatdan avtomatik hisoblash (sinov bosqichida)', '10 daqiqalik karta taymeri va kill seriyasi bannerlari', 'Navbat yoki setka (olimpiya) tizimi', 'Lobby ID va parolini o\'yinchilarga yuborish', 'Umumiy va haftalik reyting', 'Telegram va Instagram uchun natija rasmi', 'Pultni telefonga ilova qilib o\'rnatish', '4 xil dizayn: ko\'k-qizil, qora-oltin, qonli qizil, qorli'],
    shots: [
      ['game', 'Jang ekrani', 'Hisob, taymer, navbat, sovrin va kill bannerlari.'],
      ['vs', 'VS', 'Duel boshlanishidan oldin ikki raqib.'],
      ['map', 'Karta natijasi', 'Har kartadan keyin hisob va eng yaxshi seriya.'],
      ['win', 'G\'olib', 'Duel g\'olibi va kartalar bo\'yicha hisob.'],
      ['br', 'Setka', 'Chorak final, yarim final va final bitta ekranda.'],
      ['join', 'Turnirga yozilish', 'Tomoshabin QR kodni skanerlab yoziladi.'],
      ['rank', 'Umumiy reyting', 'Barcha turnirlardagi g\'alabalar.'],
      ['week', 'Hafta eng yaxshilari', 'Shu haftadagi eng kuchli o\'yinchilar.'],
      ['final', 'Yakuniy o\'rinlar', 'Chempion va mukofotlar.'],
      ['prize', 'Sovrin jamg\'armasi', '1, 2 va 3-o\'rin mukofotlari.'],
      ['break', 'Tanaffus', 'Sanoq va keyingi o\'yinchi nomi.'],
      ['spons', 'Homiylar', 'Homiylar animatsiya bilan chiqadi.']
    ]
  }
};

(() => {
  const page = document.getElementById('ov');
  const view = document.getElementById('view');
  const img = view.querySelector('img');
  let cur = null, at = 0;

  window.showOverlay = key => {
    const g = GALLERY[key];
    if (!g) return false;
    if (cur !== g) {
      cur = g;
      page.querySelector('h1').textContent = g.title;
      page.querySelector('.lead').textContent = g.lead;
      page.querySelector('.steps').innerHTML = g.how.map(([t, d], i) => `<li class="card"><b>${i + 1}</b><h3>${t}</h3><p>${d}</p></li>`).join('');
      page.querySelector('.plus').innerHTML = g.plus.map(t => `<li>${t}</li>`).join('');
      page.querySelector('.grid').innerHTML = g.shots.map(([f, t, d], i) => `<button class="card shot" data-i="${i}"><img src="img/${g.dir}/${f}.webp" alt="${t}" loading="lazy" width="1280" height="720"><span><b>${t}</b>${d}</span></button>`).join('');
      page.querySelectorAll('.other a').forEach(a => { a.classList.toggle('red', a.hash === '#' + key); });
    }
    return true;
  };

  function show(i) {
    at = (i + cur.shots.length) % cur.shots.length;
    const [f, t, d] = cur.shots[at];
    img.src = `img/${cur.dir}/${f}.webp`;
    img.alt = t;
    view.querySelector('b').textContent = t;
    view.querySelector('p').textContent = d;
    view.querySelector('small').textContent = `${at + 1} / ${cur.shots.length}`;
  }
  page.querySelector('.grid').addEventListener('click', e => {
    const b = e.target.closest('.shot');
    if (!b) return;
    show(+b.dataset.i);
    view.showModal();
  });
  view.querySelector('.prev').addEventListener('click', () => show(at - 1));
  view.querySelector('.next').addEventListener('click', () => show(at + 1));
  view.querySelector('.close').addEventListener('click', () => view.close());
  view.addEventListener('click', e => { if (e.target === view) view.close(); });
  view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let x0 = null;
  view.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  view.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0;
    if (x0 !== null && Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  addEventListener('hashchange', () => { if (view.open) view.close(); });
})();
