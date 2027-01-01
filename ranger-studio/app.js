/* Design prototype: day / night and the two pages. No data and no login yet. */
const root = document.documentElement;
const buttons = document.querySelectorAll('[data-theme-btn]');
function theme(t) {
  root.dataset.theme = t;
  try { localStorage.setItem('rs:theme', t); } catch (e) { /* private mode */ }
  buttons.forEach(b => { b.textContent = t === 'dark' ? '☀' : '☾'; });
}
buttons.forEach(b => b.addEventListener('click', () => theme(root.dataset.theme === 'dark' ? 'light' : 'dark')));
theme(root.dataset.theme);
function page() {
  const cab = location.hash === '#cabinet';
  document.getElementById('cabinet').hidden = !cab;
  document.getElementById('home').hidden = cab;
  if (cab) scrollTo(0, 0);
}
addEventListener('hashchange', page);
page();
