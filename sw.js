/*
 * Offline support: keeps a copy of the app on the phone so it opens even with no internet.
 * The version comes from the registration URL (sw.js?v=N in index.html). Raising ?v= there
 * installs a fresh copy and removes the old one.
 */
const VERSION = new URL(self.location).searchParams.get('v') || '0';
const CACHE = 'sarthi-' + VERSION;
const FILES = ['css/style.css', 'js/config.js', 'js/i18n.js', 'js/api.js', 'js/ai.js', 'js/analytics.js', 'js/export.js', 'js/app.js'];
const HOME = new URL('./', self.location).href; // the page itself, saved as "/" (some hosts redirect /index.html to /)
const SHELL = [HOME, 'manifest.json', 'icons/icon-192.png', 'icons/icon.svg', ...FILES.map(f => f + '?v=' + VERSION)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('sarthi-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // never cache data sent to a server
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return; // e.g. Google Apps Script calls go straight to the network
  if (url.pathname.includes('/docs/')) return; // the tutorial PDF opens straight from the network, never as the app

  // Pages: try the network first (to get updates), fall back to the saved copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cached = await caches.match(HOME);
      const net = fetch(req).then(res => {
        if (res.ok && !res.redirected && new URL(req.url).pathname === new URL(HOME).pathname) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(HOME, copy)); }
        return res;
      });
      if (!cached) return net;
      // weak signal: don't make staff wait – after 3 s show the saved copy
      return Promise.race([net.catch(() => cached), new Promise(r => setTimeout(() => r(cached), 3000))]);
    })());
    return;
  }
  // Files and fonts: use the saved copy at once, refresh it in the background.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
