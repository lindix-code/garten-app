# garten-app

Meine Garten-App: Was ist wann zu tun, was blüht wann, was liegt im Saatbeutel.

Eine installierbare Web-App (PWA) ohne Build-Schritt: reines HTML, CSS und JavaScript.

## Aufbau

- `index.html`: Seite mit vier Tabs (Jetzt, Kalender, Garten, Saatbeutel)
- `js/logic.js`: Zeitfenster, Aufgaben, Blütezeiten (ohne Oberfläche, getestet)
- `js/app.js`: Ansichten und Speichern auf dem Gerät
- `data/startdaten.json`: Startbestand (Pflanzenarten mit Zeitfenstern, Garten, Saatbeutel, Wunschzettel)
- `sw.js` und `manifest.webmanifest`: Offline-Modus und Installation auf dem Home-Bildschirm

## Zeitangaben

Format `MM-X`: Monat plus `A` (Anfang, Tag 1 bis 10), `M` (Mitte, 11 bis 20) oder `E` (Ende). Ein Fenster, dessen Start nach dem Ende liegt, geht über den Jahreswechsel.

## Tests

```
node --test tests/logic.test.mjs
```

## Installieren (iPhone)

Seite in Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm".
