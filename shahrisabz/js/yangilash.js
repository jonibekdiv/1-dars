/* Saytga yangi versiya qo'yilsa ochiq qolgan sahifa (telefon ekranidagi ilova ham) o'zi yangilanadi.
   Versiya index.html dagi <meta name="versiya"> da turadi, uni asbob/versiya.py yozadi. */
const VERSIYA = document.querySelector('meta[name="versiya"]')?.content || '';
let yangiV = '', yangiOx = Date.now(), yangiBand = false;
function yangiOt() { /* o'yin o'rtasida emas: faqat bosh ekran yoki pauzada */
  if (!yangiV || state === 'play' || document.hidden) return;
  try { if (sessionStorage.getItem('sh-versiya') === yangiV) return; sessionStorage.setItem('sh-versiya', yangiV); } catch { return; } /* bir versiya uchun bir marta */
  if (zOld !== 'title') save(); location.reload();
}
async function yangiTekshir() {
  if (!VERSIYA || location.protocol === 'file:' || yangiBand) return; yangiBand = true; yangiOx = Date.now();
  try { const r = await fetch(location.pathname, { cache: 'no-store' }); const m = r.ok && /<meta name="versiya" content="([\w-]+)"/.exec(await r.text()); if (m) yangiV = m[1] !== VERSIYA ? m[1] : ''; } catch { }
  yangiBand = false; yangiOt();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) yangiTekshir(); });
addEventListener('pageshow', e => { if (e.persisted) yangiTekshir(); });
setInterval(() => { if (document.hidden) return; if (yangiV) yangiOt(); else if (Date.now() - yangiOx > 6e5) yangiTekshir(); }, 15000);
