/* ============================================================
   MY LIFE OS — service worker
   Keeps a cached copy so the app opens offline, and lets the
   page offer "new version available" without losing data
   (data lives in localStorage, which this never touches).
   Bump VERSION on every release.
   ============================================================ */
const VERSION = 'los-v2.5.2';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './logic.js',
  './app.js',
  './views-a.js',
  './views-b.js',
  './views-c.js',
  './views-d.js',
  './views-e.js',
  './manifest.json',
  './brand-mark.png',
  './brand-logo.png',
  './brand-mono.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './naskh-arabic.woff2',
  './naskh-latin.woff2',
  './newsreader-latin.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      // one missing file must not throw away the whole offline copy
      Promise.all(CORE.map((url) => cache.add(url).catch(() => {})))
    ).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // pages: network first (so a new release shows up), cache as fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // assets: serve from cache, refresh in the background
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

/* ---- task reminders: focus the app when a notification is tapped ---- */
self.addEventListener('notificationclick', (event) => {
  const taskId = (event.notification.data && event.notification.data.taskId) || '';
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.postMessage({ type: 'OPEN_TASK', taskId });
          return c.focus();
        }
      }
      return self.clients.openWindow('./#/dashboard');
    })
  );
});
