/* Overlay pages: what each screen looks like and how it works, with a full-screen viewer. */
const GALLERY = {
  klassik: {
    dir: 'k', title: 'Klassik turnir overlayi',
    looks: [['red', 'Suyuq qizil'], ['winter', 'Qish'], ['gold', 'Oltin final'], ['neon', 'Neon shahar']],
    lead: 'Jamoaviy o\'yinlar uchun: 20 dan ortiq jamoa, jonli reyting va to\'liq ekran sahnalar.',
    how: [['Jamoalarni kiriting', 'Nomi, bayrog\'i va o\'yinchilari bir marta yoziladi.'], ['OBS\'ga havola qo\'ying', 'Bitta "Browser" manbasi, 1920×1080, shaffof fon.'], ['Pultdan boshqaring', 'Kill va ekranlarni bosasiz, reyting va ochkolar o\'zi hisoblanadi.']],
    plus: ['Jamoa yopilishi, First Blood va Rampage bannerlari o\'zi chiqadi', 'Kill qo\'lda bosiladi; kompyuterda ekrandan o\'qish yordamchisi ham bor (sinov bosqichida)', 'Strimer uchun telefonda alohida pult', 'Tomoshabinlar g\'olibga ovoz beradi', 'Sardorlar uchun alohida sahifa', 'Natija rasmini yuklab olib, kanalga tashlash mumkin', 'Homiylar bannerlari', 'Hamma ekran 4 xil dizaynda: suyuq qizil, qish, oltin final, neon shahar'],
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
    plus: ['Kompyuterda kill chatdan avtomatik hisoblash (sinov bosqichida)', '10 daqiqalik karta taymeri va kill seriyasi bannerlari', 'Navbat yoki setka (olimpiya) tizimi', 'Lobby ID va parolini o\'yinchilarga yuborish', 'Umumiy va haftalik reyting', 'Telegram va Instagram uchun natija rasmi', 'Pultni telefonga ilova qilib o\'rnatish', 'Turnir setkasi 4 xil dizaynda: ko\'k-qizil, qora-oltin, qonli qizil, qorli'],
    shots: [
      ['game', 'Jang ekrani', 'Hisob, taymer, navbat, sovrin va kill bannerlari.'],
      ['vs', 'VS', 'Duel boshlanishidan oldin ikki raqib.'],
      ['map', 'Karta natijasi', 'Har kartadan keyin hisob va eng yaxshi seriya.'],
      ['win', 'G\'olib', 'Duel g\'olibi va kartalar bo\'yicha hisob.'],
      ['br', 'Setka', 'Chorak final, yarim final va final bitta ekranda.', [['duel', 'Ko\'k-qizil'], ['gold', 'Qora-oltin'], ['blood', 'Qonli qizil'], ['snow', 'Qorli']]],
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
  const grid = page.querySelector('.grid');
  const view = document.getElementById('view');
  const img = view.querySelector('img');
  const chips = view.querySelector('.looks');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null, at = 0, look = 0;

  /* a screen's designs: its own list, otherwise the ones of the whole overlay */
  const looks = s => s[3] || cur.looks || [];
  const src = (s, i, small) => `img/${cur.dir}/${small ? 's/' : ''}${s[0]}${looks(s).length ? '-' + looks(s)[i][0] : ''}.webp`;

  function card(s, i) {
    const [, t, d] = s, all = looks(s);
    const slides = (all.length ? all : [null]).map((l, k) =>
      `<button class="slide" data-k="${k}" aria-label="${t}${l ? ', ' + l[1] : ''}: kattalashtirish"><img src="${src(s, k, true)}" alt="${t}${l ? ' — ' + l[1] : ''}" loading="lazy" width="640" height="360"></button>`).join('');
    const extra = all.length ? `<em class="tag">${all[0][1]}</em><div class="dots">${all.map((l, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>` : '';
    return `<article class="card shot" data-i="${i}"><div class="media"><div class="car">${slides}</div>${extra}</div><span><b>${t}</b>${d}</span></article>`;
  }

  window.showOverlay = key => {
    const g = GALLERY[key];
    if (!g) return false;
    if (cur !== g) {
      cur = g;
      page.querySelector('h1').textContent = g.title;
      page.querySelector('.lead').textContent = g.lead;
      page.querySelector('.steps').innerHTML = g.how.map(([t, d], i) => `<li class="card"><b>${i + 1}</b><h3>${t}</h3><p>${d}</p></li>`).join('');
      page.querySelector('.plus').innerHTML = g.plus.map(t => `<li>${t}</li>`).join('');
      grid.innerHTML = g.shots.map(card).join('');
      grid.querySelectorAll('.shot').forEach(watch);
      page.querySelectorAll('.other a').forEach(a => { a.classList.toggle('red', a.hash === '#' + key); });
    }
    return true;
  };

  /* the carousel of one card: dots and name follow the slide in view */
  const slideOf = car => Math.round(car.scrollLeft / (car.clientWidth || 1));
  const seen = new IntersectionObserver(list => list.forEach(e => { e.target.dataset.seen = e.isIntersecting ? '1' : ''; }), { threshold: 0.6 });
  function watch(el) {
    const car = el.querySelector('.car'), all = looks(cur.shots[+el.dataset.i]);
    if (all.length < 2) return;
    seen.observe(el);
    const hold = () => { el.dataset.hold = Date.now() + 6000; };
    car.addEventListener('touchstart', hold, { passive: true });
    car.addEventListener('pointerdown', hold);
    car.addEventListener('scroll', () => {
      const k = slideOf(car);
      el.querySelector('.tag').textContent = all[k][1];
      el.querySelectorAll('.dots i').forEach((x, n) => x.classList.toggle('on', n === k));
    }, { passive: true });
  }
  if (!still) setInterval(() => {
    if (document.hidden || page.hidden || view.open) return;
    grid.querySelectorAll('.shot[data-seen="1"]').forEach(el => {
      if (+el.dataset.hold > Date.now() || el.matches(':hover')) return;
      const car = el.querySelector('.car');
      car.scrollTo({ left: ((slideOf(car) + 1) % car.children.length) * car.clientWidth, behavior: 'smooth' });
    });
  }, 2800);

  /* full-screen viewer */
  function show(i, k) {
    at = (i + cur.shots.length) % cur.shots.length;
    const s = cur.shots[at], [, t, d] = s, all = looks(s);
    look = all.length ? (k ?? look) % all.length : 0;
    img.src = src(s, look);
    img.alt = t;
    view.querySelector('b').textContent = t;
    view.querySelector('p').textContent = d;
    view.querySelector('small').textContent = `${at + 1} / ${cur.shots.length}`;
    chips.innerHTML = all.map((l, n) => `<button data-k="${n}" aria-pressed="${n === look}">${l[1]}</button>`).join('');
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('.slide');
    if (!b) return;
    show(+b.closest('.shot').dataset.i, +b.dataset.k);
    view.showModal();
  });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(at, +b.dataset.k); });
  view.querySelector('.prev').addEventListener('click', () => show(at - 1));
  view.querySelector('.next').addEventListener('click', () => show(at + 1));
  view.querySelector('.close').addEventListener('click', () => view.close());
  view.addEventListener('click', e => { if (e.target === view) view.close(); });
  view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let x0 = null;
  img.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0;
    if (x0 !== null && Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  addEventListener('hashchange', () => { if (view.open) view.close(); });
})();
