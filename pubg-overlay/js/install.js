/* "Install app" button: shown only when the browser says the site can be installed (Chrome, Edge) */
(() => {
  let ev = null;
  const btn = document.createElement('button');
  btn.textContent = '⬇ Ilovani o\'rnatish';
  btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;display:none;padding:12px 18px;border:1px solid #9fdcff;border-radius:10px;background:#0b1a2e;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)';
  const hide = () => { btn.style.display = 'none'; ev = null; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; document.body.appendChild(btn); btn.style.display = 'block'; });
  addEventListener('appinstalled', hide);
  btn.onclick = () => { if (ev) { ev.prompt(); hide(); } };
})();
