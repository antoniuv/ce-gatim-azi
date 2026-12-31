// Keeps the last version of the app and its offers on the phone, for shops with no signal.
const CACHE = 'gatim-1';
const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet';
const FILES = ['./', 'style.css', 'app.js', 'engine.js', 'scenes.js', 'i18n.js', 'manifest.webmanifest', 'icon-192.png', 'api/data.json', 'api/stores.json', LEAFLET + '.js', LEAFLET + '.css'];
const FIXED = ['https://unpkg.com', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com']; // versioned, never change

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gatim-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));

self.addEventListener('fetch', e => {
  const { origin } = new URL(e.request.url), own = origin === location.origin;
  if (e.request.method !== 'GET' || !(own || FIXED.includes(origin))) return; // map tiles and routes go straight to the network
  const fresh = async () => {
    const r = await fetch(e.request);
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  };
  const kept = () => caches.match(e.request, { ignoreVary: true });
  // The update button asks with no-store: it must fail without signal, not pass old offers off as new.
  e.respondWith(own ? fresh().catch(async () => e.request.cache !== 'no-store' && await kept() || Response.error()) : kept().then(r => r || fresh()));
});
