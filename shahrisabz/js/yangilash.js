/* Saytga yangi versiya qo'yilsa ochiq qolgan sahifa (telefon ekranidagi ilova ham) o'zi yangilanadi.
   Versiya index.html dagi <meta name="versiya"> da turadi, uni asbob/versiya.py yozadi. */
const VERSIYA = document.querySelector('meta[name="versiya"]')?.content || '';
let yangiV = '', yangiOx = Date.now(), yangiBand = false;
/* eski sahifa videoxotirani bo'shatib keyin yangilanadi: aks holda telefonda ikki o'yin xotirasi ustma-ust tushib, sahifa yiqiladi */
function yangiOch() { if (state !== 'title' && !(state === 'soz' && zOld === 'title')) save(); yangiBand = true; yangiYop = true; try { renderer.dispose(); renderer.forceContextLoss(); } catch { } setTimeout(() => location.reload(), 350); }
let yangiYop = false;
function yangiOt() { /* o'yin boshlanmagan bo'lsa o'zi yangilanadi, boshlangan bo'lsa pauza oynasida tugma chiqadi */
  const b = $('bYangi'); if (b) b.hidden = !yangiV; if (!yangiV || state !== 'title' || document.hidden || $('load') || yangiYop) return;
  try { if (sessionStorage.getItem('sh-versiya') === yangiV) return; sessionStorage.setItem('sh-versiya', yangiV); } catch { return; } /* bir versiya uchun bir marta */
  yangiOch();
}
async function yangiTekshir() {
  if (!VERSIYA || location.protocol === 'file:' || yangiBand) return; yangiBand = true; yangiOx = Date.now();
  try { const r = await fetch(location.pathname, { cache: 'no-store' }); const m = r.ok && /<meta name="versiya" content="([\w-]+)"/.exec(await r.text()); if (m) yangiV = m[1] !== VERSIYA ? m[1] : ''; } catch { }
  yangiBand = false; yangiOt();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) yangiTekshir(); });
addEventListener('pageshow', e => { if (e.persisted) yangiTekshir(); });
setInterval(() => { if (document.hidden) return; if (yangiV) yangiOt(); else if (Date.now() - yangiOx > 6e5) yangiTekshir(); }, 15000);
$('bYangi').onclick = yangiOch;
