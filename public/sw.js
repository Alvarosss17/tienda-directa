const CACHE_NAME = 'tienda3d-v1';
const STATIC_ASSETS = [
  '/',
  '/catalogo',
  '/carrito',
  '/checkout',
  '/404',
  '/favicon.svg',
  '/og-image.svg',
  '/cart.js',
  '/images/placeholders/miniature.svg',
  '/images/placeholders/jewelry.svg',
  '/images/placeholders/printer-part.svg',
  '/images/placeholders/organizer.svg',
  '/images/placeholders/dice.svg',
  '/images/placeholders/washer-part.svg',
  '/images/placeholders/bust.svg',
  '/images/placeholders/hook.svg',
  '/images/placeholders/prototype.svg',
  '/images/placeholders/generic.svg',
  '/images/hero-scene.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match('/');
        }
      });
    })
  );
});
