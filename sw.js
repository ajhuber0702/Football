/* Gridiron Franchise service worker: works offline, always tries for the newest game first. */
const CACHE = 'gridiron-c5bef8174d';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png?v=23d92142', '/icons/icon-512.png?v=5f1f27c4', '/icons/apple-touch-icon.png?v=16a840de', '/icons/favicon-32.png?v=d102dfe8', '/brand/mark.webp'].concat('IVF PCT MRS NRF CHL SLC BPG GCB RWR SHL HPK ASM TML CPP DMK EFP SBG MBB PRM TRS GHW BRI SVS KPM OHP RMO CVV WWC PCS LCL SMH IRR'.split(' ').map(a => '/logos/' + a + '.webp?v=1a878eaa'));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // The game page: network first (3 s), fall back to the cached copy when offline
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3000))]);
        if (res && res.ok) cache.put('/index.html', res.clone());
        return res;
      } catch (err) {
        return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }
  // Icons, launch screens, manifest: cache first
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
