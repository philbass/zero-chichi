// Zéro Chichi hors ligne : tout est enregistré à l'installation, puis le réseau sert les mises à jour.
// v12 : l'appli ne reste plus bloquée au démarrage quand le réseau est lent ou instable.
// - Fichiers de /assets/ (noms uniques à chaque version) : servis directement depuis le cache.
// - Le reste : réseau d'abord, mais si le réseau ne répond pas en quelques secondes,
//   la copie enregistrée est servie tout de suite (et le réseau met le cache à jour en arrière-plan).
const CACHE = 'zero-chichi-v14';
const DELAI_RESEAU = 3000; // ms

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try {
      const list = await (await fetch('precache.json', { cache: 'no-store' })).json();
      await c.addAll(['./', ...list]);
    } catch { await c.add('./').catch(() => {}); }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const enCache = req => caches.match(req, { ignoreSearch: true, ignoreVary: true })
  .then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined));

const reseau = req => fetch(req).then(res => {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/\.mp4$/.test(url.pathname)) return; // vidéo : lecture par morceaux, laissée au navigateur

  // Fichiers versionnés (JS, CSS) : le cache suffit, ils ne changent jamais sous le même nom.
  if (/\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || reseau(req)));
    return;
  }

  // Le reste : réseau d'abord, avec un délai maximum avant de servir la copie enregistrée.
  e.respondWith(new Promise(resolve => {
    let fini = false;
    const servirCache = () => enCache(req).then(r => {
      if (!fini && r) { fini = true; resolve(r); }
      return r;
    });
    const minuteur = setTimeout(servirCache, DELAI_RESEAU);
    reseau(req)
      .then(res => { clearTimeout(minuteur); if (!fini) { fini = true; resolve(res); } })
      .catch(() => {
        clearTimeout(minuteur);
        servirCache().then(r => { if (!fini) { fini = true; resolve(r || Response.error()); } });
      });
  }));
});
