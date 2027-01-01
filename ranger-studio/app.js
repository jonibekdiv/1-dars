/* Design prototype: day / night, the pages and the menus. No data and no login yet. */
const root = document.documentElement;
const buttons = document.querySelectorAll('[data-theme-btn]');
function theme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem('rs:theme', t); } catch (e) { /* private mode */ }
}
buttons.forEach(b => b.addEventListener('click', () => theme(root.dataset.theme === 'dark' ? 'light' : 'dark')));
theme(root.dataset.theme);
function page() {
  const key = location.hash.slice(1);
  const cab = key === 'cabinet';
  const over = showOverlay(key);
  document.getElementById('cabinet').hidden = !cab;
  document.getElementById('ov').hidden = !over;
  document.getElementById('home').hidden = cab || over;
  if (cab || over) scrollTo({ top: 0, behavior: 'instant' });
  /* coming back from another page, the browser looked for the anchor while home was still hidden */
  else if (key) document.getElementById(key)?.scrollIntoView({ behavior: 'instant' });
}
addEventListener('hashchange', page);
page();

/* phone tab bar follows the section in view */
const tabs = [...document.querySelectorAll('.tabs a')];
function mark() {
  let on = 0;
  tabs.forEach((t, i) => { const s = i && document.querySelector(t.hash); if (s && s.getBoundingClientRect().top < innerHeight * 0.5) on = i; });
  tabs.forEach((t, i) => t.classList.toggle('on', i === on));
}
addEventListener('scroll', mark, { passive: true });
tabs[0].addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

/* parts that are not built yet say so instead of doing nothing */
const toast = document.getElementById('toast');
let timer;
function soon() {
  toast.textContent = 'Bu qism hali tayyorlanmoqda';
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.hidden = true; }, 2200);
}
const side = [...document.querySelectorAll('.side a:not([href])')];
side.forEach(a => {
  a.tabIndex = 0;
  a.setAttribute('role', 'button');
  a.addEventListener('keydown', e => { if (e.key === 'Enter') a.click(); });
  a.addEventListener('click', () => {
    const name = a.textContent.trim();
    if (name !== 'Bosh' && name !== 'Turnirlar') return soon();
    side.forEach(x => x.classList.toggle('on', x === a));
    if (name === 'Bosh') scrollTo({ top: 0, behavior: 'smooth' });
    else document.getElementById('myt').scrollIntoView({ behavior: 'smooth' });
  });
});
document.querySelectorAll('#home .ev .btn, #cabinet button:not([data-theme-btn])').forEach(b => b.addEventListener('click', soon));
