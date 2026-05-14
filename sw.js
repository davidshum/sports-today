// ─── Sports Today — Service Worker ───────────────────────────────────────────
const CACHE = 'sports-today-v1';
const APP_SHELL = ['/'];

// Install: cache app shell immediately
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate: delete old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch strategy:
//   ESPN API   → network-first  (fresh data, fall back to cached)
//   Everything → cache-first    (fast loads, fall back to network)
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  if (url.hostname.includes('espn.com')) {
    // Network-first for live scores
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  } else {
    // Cache-first for app shell & assets
    e.respondWith(
      caches.match(e.request).then(cached =>
        cached || fetch(e.request).then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return res;
        })
      )
    );
  }
});
