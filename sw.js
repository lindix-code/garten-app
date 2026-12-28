// Offline-Modus: App-Dateien werden beim ersten Besuch gespeichert.
// Bei jeder Änderung an der App die Versionsnummer erhöhen.
const CACHE = 'garten-app-0.13.0';
const DATEIEN = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/logic.js',
  'js/fotos.js',
  'js/deko.js',
  'js/formular.js',
  'js/wiki.js',
  'data/startdaten.json',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'bilder/apfel.jpg',
  'bilder/apfel.svg',
  'bilder/baldrian.jpg',
  'bilder/baldrian.svg',
  'bilder/erdbeere.jpg',
  'bilder/erdbeere.svg',
  'bilder/fettehenne.jpg',
  'bilder/fettehenne.svg',
  'bilder/flieder.jpg',
  'bilder/flieder.svg',
  'bilder/gruen.jpg',
  'bilder/gruen.svg',
  'bilder/hibiskus.jpg',
  'bilder/hibiskus.svg',
  'bilder/himbeere.jpg',
  'bilder/himbeere.svg',
  'bilder/hochbeet.jpg',
  'bilder/hochbeet.svg',
  'bilder/holunder.jpg',
  'bilder/holunder.svg',
  'bilder/krokus.jpg',
  'bilder/krokus.svg',
  'bilder/narzisse.jpg',
  'bilder/narzisse.svg',
  'bilder/pfingstrose.jpg',
  'bilder/pfingstrose.svg',
  'bilder/primel.jpg',
  'bilder/primel.svg',
  'bilder/rose.jpg',
  'bilder/rose.svg',
  'bilder/schicht1.svg',
  'bilder/schicht2.svg',
  'bilder/schicht3.svg',
  'bilder/schicht4.svg',
  'bilder/schluesselblume.jpg',
  'bilder/schluesselblume.svg',
  'bilder/schwertlilie.jpg',
  'bilder/schwertlilie.svg',
  'bilder/tulpe.jpg',
  'bilder/tulpe.svg',
  'bilder/walnuss.jpg',
  'bilder/walnuss.svg',
  'bilder/zierkirsche.jpg',
  'bilder/zierkirsche.svg',
  'bilder/zwiebel.jpg',
  'bilder/zwiebel.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Zuerst aus dem Speicher, im Hintergrund aktualisieren.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const gespeichert = await cache.match(req, { ignoreSearch: true });
      const netz = fetch(req.url, { cache: 'no-cache' }).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      return gespeichert || (await netz) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
    }),
  );
});
