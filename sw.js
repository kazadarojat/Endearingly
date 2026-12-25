// Service worker opsional untuk memasang Ringly sebagai aplikasi.
// Hanya menyimpan aset ikon/manifes lokal; /api/, /stat, kenangan, data lokal,
// dan semua permintaan lintas asal tidak pernah disentuh atau disimpan.
const CACHE = 'ringly-aset-v1';
const ASET = ['/manifest.webmanifest', '/ikon/ringly-192.png', '/ikon/ringly-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASET)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/stat' ||
      url.pathname.startsWith('/kenangan/') || url.pathname.startsWith('/avatar/') ||
      url.pathname.startsWith('/live2d/') || url.pathname.startsWith('/vrm/') ||
      url.pathname.startsWith('/nyata/') || url.pathname.startsWith('/supertonic/') ||
      url.pathname.startsWith('/stt/')) return;
  if (!ASET.includes(url.pathname)) return;
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (res && res.ok) {
        const salinan = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, salinan)).catch(() => {});
      }
      return res;
    }))
  );
});
