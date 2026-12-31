/* Installed app: always the newest files from the site; the saved copies are used only without internet.
   Other servers (the database, fonts) are not touched. */
const BOX = 'tdm-app-1';
const SHELL = ['./', 'css/panel.css', 'config.js', 'vendor/supabase.min.js', 'js/core.js', 'js/killfeed.js', 'js/sound.js', 'js/poster.js', 'js/panel.js', 'js/install.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BOX).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== BOX).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;                                     // without ?…: one copy per file
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !r.redirected) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then(c => c.put(key, copy))); }
    return r;
  }, () => caches.match(key).then(r => r || Response.error())));
});
