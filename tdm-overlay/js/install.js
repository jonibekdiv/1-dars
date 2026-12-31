/* "Install the app": the browser's own window where it has one (Android, computer), the steps to do by hand elsewhere.
   Also opens a control-panel link inside the installed app, which has no address bar. */
(() => {
  const $ = id => document.getElementById(id), ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  const inApp = /Telegram|Instagram|FBAN|FBAV|; wv\)/.test(ua) || !!window.TelegramWebview || !!window.TelegramWebviewProxy;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  let ask = null, hidden = false;
  try { hidden = !!localStorage.getItem('tdm:noinstall'); } catch (e) { /* private mode */ }
  const how = () => inApp ? 'Telegram yoki Instagram ichidan o\'rnatib bo\'lmaydi. Shu sahifani Safari yoki Chrome\'da oching.'
    : ios ? 'Pastdagi (yoki tepadagi) "Ulashish" ⬆️ tugmasini bosing, keyin "Bosh ekranga qo\'shish" (Add to Home Screen).'
    : /Android/.test(ua) ? 'Brauzer menyusini (⋮) oching va "Ilovani o\'rnatish" yoki "Bosh ekranga qo\'shish"ni bosing.'
    : /Macintosh/.test(ua) && !/Chrome|Edg/.test(ua) ? 'Safari menyusida: File → Add to Dock.'
    : 'Chrome yoki Edge\'da manzil qatorining o\'ngidagi o\'rnatish belgisini (yoki menyu → "Ilovani o\'rnatish") bosing.';
  function show() {
    $('inbar').hidden = installed || hidden;
    $('inbtn').hidden = installed || !ask;
    $('inhow').textContent = installed ? '✓ Ilova o\'rnatilgan, shu yerdan foydalanyapsiz.' : ask ? 'Telefon yoki kompyuterda alohida ilova bo\'lib ochiladi.' : how();
    $('inopen').hidden = !installed;
  }
  async function install() {
    if (!ask) { document.querySelector('#tabs [data-tab="setup"]').click(); $('incard').scrollIntoView({ behavior: 'smooth' }); return; }
    const p = ask; ask = null; p.prompt(); await p.userChoice.catch(() => {}); show();
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; show(); });
  addEventListener('appinstalled', () => { ask = null; $('inbar').hidden = true; $('inbtn').hidden = true; $('inhow').textContent = '✓ Ilova o\'rnatildi. Uni bosh ekrandan yoki dasturlar ro\'yxatidan oching.'; });
  $('inbar-go').addEventListener('click', install);
  $('inbtn').addEventListener('click', install);
  $('inbar-no').addEventListener('click', () => { hidden = true; try { localStorage.setItem('tdm:noinstall', '1'); } catch (e) { /* private mode */ } show(); });
  $('inlink-go').addEventListener('click', () => {
    let h = '';
    try { h = new URL($('inlink').value.trim()).hash; } catch (e) { /* not a link */ }
    const p = new URLSearchParams(h.slice(1));
    if (!(p.get('r') && p.get('k')) && !p.get('all')) return alert('Bu boshqaruv havolasi emas. "Boshqaruv havolasini nusxalash" bilan olingan havolani qo\'ying.');
    history.replaceState(null, '', location.pathname + location.search + h); location.reload();
  });
  show();
})();
