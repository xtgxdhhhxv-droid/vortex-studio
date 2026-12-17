const CACHE = 'vortex-studio-shell-v3-0';
const SHELL = [
  './studio/', './studio/index.html', './studio/studio.css', './studio/app.js',
  './studio/auth.js', './studio/manifest.webmanifest', './studio/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('vortex-studio-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Always prefer the deployed version of Studio pages and scripts. This prevents
  // an older cached UI from reappearing after OAuth redirects or a new deployment.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && (url.pathname.startsWith('/studio/') || url.pathname.startsWith('/dist-core/'))) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
