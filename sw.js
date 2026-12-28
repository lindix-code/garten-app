// Offline-Modus: App-Dateien werden beim ersten Besuch gespeichert.
// Bei jeder Änderung an der App die Versionsnummer erhöhen.
const CACHE = 'garten-app-0.19.4';
// Texterkennung für den Tütchen-Scan: wird erst beim ersten Scan geladen und bleibt über App-Versionen hinweg liegen.
// Nur bei einer neuen Fassung in vendor/tesseract/ den Namen ändern.
const SCAN_CACHE = 'garten-scan-1';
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
  'js/scan.js',
  'js/tuete.js',
  'js/bilder.js',
  'js/symbole.js',
  'js/jahreszeiten.js',
  'js/wetter.js',
  'js/diagramm.js',
  'js/nachtraege.js',
  'data/startdaten.json',
  'manifest.webmanifest',
  'icons/keimling2-192.png',
  'icons/keimling2-512.png',
  'icons/keimling2-180.png',
  'bilder/apfel.jpg',
  'bilder/apfel.svg',
  'bilder/baldrian2.jpg',
  'bilder/baldrian2-gross.jpg',
  'bilder/erdbeere.jpg',
  'bilder/erdbeere.svg',
  'bilder/fettehenne2.jpg',
  'bilder/fettehenne2-gross.jpg',
  'bilder/flieder2.jpg',
  'bilder/flieder2-gross.jpg',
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
  'bilder/krokus2.jpg',
  'bilder/krokus2-gross.jpg',
  'bilder/narzisse2.jpg',
  'bilder/narzisse2-gross.jpg',
  'bilder/pfingstrose.jpg',
  'bilder/pfingstrose.svg',
  'bilder/primel.jpg',
  'bilder/primel.svg',
  'bilder/riesenmohn.jpg',
  'bilder/riesenmohn.svg',
  'bilder/ringelblume.jpg',
  'bilder/ringelblume.svg',
  'bilder/rose2.jpg',
  'bilder/rose2-gross.jpg',
  'bilder/schicht1.svg',
  'bilder/schicht2.svg',
  'bilder/schicht3.svg',
  'bilder/schicht4.svg',
  'bilder/schluesselblume2.jpg',
  'bilder/schluesselblume2-gross.jpg',
  'bilder/schwertlilie2.jpg',
  'bilder/schwertlilie2-gross.jpg',
  'bilder/sonnenhut.jpg',
  'bilder/sonnenhut.svg',
  'bilder/tulpe2.jpg',
  'bilder/tulpe2-gross.jpg',
  'bilder/walnuss.jpg',
  'bilder/walnuss.svg',
  'bilder/zierkirsche2.jpg',
  'bilder/zierkirsche2-gross.jpg',
  'bilder/zwiebel2.jpg',
  'bilder/zwiebel2-gross.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((u) => new Request(u, { cache: 'reload' }))))
    // Bis 0.13 kannte die App den Hinweis „Neue Version“ noch nicht und lud sich selbst neu
    .then(() => caches.keys())
    .then((namen) => (namen.some((n) => /^garten-app-0\.(\d|1[0-3])\./.test(n)) ? self.skipWaiting() : undefined)));
});

// Sonst wartet die neue Version, bis in der App „App neu laden“ getippt wird
self.addEventListener('message', (event) => { if (event.data === 'uebernehmen') self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE && n !== SCAN_CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Zuerst aus dem Speicher. Neue Dateien kommen nur mit einer neuen Version (CACHE), damit nie alte und neue gemischt laufen.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.url.includes('/vendor/tesseract/')) {
    event.respondWith(caches.open(SCAN_CACHE).then(async (cache) => {
      const gespeichert = await cache.match(req.url);
      if (gespeichert) return gespeichert;
      const res = await fetch(req.url);
      if (res.ok) await cache.put(req.url, res.clone());
      return res;
    }));
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const gespeichert = await cache.match(req, { ignoreSearch: true });
      if (gespeichert) return gespeichert;
      try { return await fetch(req); } catch (e) { return req.mode === 'navigate' ? cache.match('index.html') : Response.error(); }
    }),
  );
});
