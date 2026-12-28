# garten-app

Meine Garten-App: Was ist wann zu tun, was blüht wann, was liegt im Saatbeutel.

Eine installierbare Web-App (PWA) ohne Build-Schritt: reines HTML, CSS und JavaScript.

## Aufbau

- `index.html`: Seite mit fünf Reitern (Gartentagebuch, Aufgaben, Blühkalender, Garten, Saatbeutel) und Profil
- `js/logic.js`: Zeitfenster, Aufgaben, Blütezeiten (ohne Oberfläche, getestet)
- `js/app.js`: Ansichten und Speichern auf dem Gerät
- `data/startdaten.json`: Startbestand (Pflanzenarten mit Zeitfenstern, Garten, Saatbeutel, Wunschzettel)
- `sw.js` und `manifest.webmanifest`: Offline-Modus und Installation auf dem Home-Bildschirm

## Plan

Als Nächstes:

1. Bearbeiten: Pflanzen, Saatgut, Wunschzettel, Zeitfenster und eigene Aufgaben hinzufügen, ändern und entfernen; Sicherung wieder einspielen
2. Erinnerungen am Beginn eines Zeitfensters und eine Woche später

Später:

- **Gartentagebuch, Ausbau:** Einträge von Hand gibt es schon. Noch offen: automatische Einträge (beim Abhaken einer Aufgabe) und Fotos.

## Zeitangaben

Format `MM-X`: Monat plus `A` (Anfang, Tag 1 bis 10), `M` (Mitte, 11 bis 20) oder `E` (Ende). Ein Fenster, dessen Start nach dem Ende liegt, geht über den Jahreswechsel.

## Tests

```
node --test tests/logic.test.mjs
```

## Installieren (iPhone)

Seite in Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm".

## Version 0.4.0
- Aufgaben: aktueller Monat steht oben, der nächste folgt dahinter (rollierend).
- Bearbeiten: Pflanzen, Saatgut, Wunschzettel, eigene Aufgaben und Zeitfenster pro Pflanzenart.
- Tagebuch: automatische Einträge beim Abhaken, Fotos pro Eintrag.
- Sicherung inkl. Fotos exportieren und einspielen (Profil).

## Version 0.5.0
- Jahreszeiten-Farben (Frühling hellgrün, Sommer kräftiges Grün, Herbst, Winter) nach Datum, nur im hellen Modus.
- Startseite mit Dekoration: Blüten und Blätter liegen still, Schneeflocken fallen.

## Version 0.7.0
- Tagebuch: Überschrift pro Eintrag, erstes Foto groß im Format 1:1, weitere Fotos als Vorschau, automatische Einträge schmal.
- Kalender: Wochen-/Monatsansicht, grüner Punkt für Tage mit Foto.

## Version 0.8.0
- Aufgaben: Monatsleiste (aktueller Monat zuerst), Wischen zwischen Monaten, nach Tätigkeit gruppiert, erledigte ausgeblendet, Pflichtaufgaben bearbeitbar.

## Version 0.9.0
- Aufgaben erscheinen im frühestmöglichen Monat ihres Zeitfensters und rutschen weiter, solange sie offen sind.
- Wichtige Aufgaben per Stern hervorheben (Gruppe „Wichtig“ oben), Aufgaben im Bearbeiten-Fenster löschen.

## Version 0.10.0
- Aufgaben: „Dieses Jahr überspringen“, Kopfzeile und Monatsleiste bleiben beim Scrollen stehen.
- Tagebuch: Tage per Wischen wechseln, Foto-Betrachter wischt durch alle Fotos aller Tage.

## Version 0.11.0
- Neues Design im Stil der Reado-App: warm-neutrale Farben, große Rundungen ohne Rahmen, Serifenschrift für Überschriften, Pillen-Buttons, schwebende Navigation. Jahreszeiten-Farben ruhen, die Hintergrund-Deko bleibt.

## Version 0.11.1
- Kalender zeigt immer den vollen Monat, der Wochen-Umschalter ist entfernt.

## Version 0.11.2
- Akzentfarben der Palette "Salbei" ergänzt (Salbei, Schiefer, Lachs, Khaki, Blaugrau, Mauve, Sand).

## Version 0.12.0
- Kalender: kleine Pfeile neben dem Monatsnamen, Monat per Wischen wechseln, Tage mit Eintrag als salbeigrüne Kachel statt Punkt und Kreis.
- Tagebuch: Einträge laufen ab dem gewählten Tag rückwärts, Fotos über die ganze Breite, mehrere Fotos zum Durchwischen. Anlegen und Bearbeiten in einem eigenen Bogen.
- Blühkalender: Plus zum Eintragen einer Pflanze mit Blütezeit. Neues Säckchen-Icon für den Saatbeutel.

## Version 0.13.0
- Mein Garten als Wiki: Übersicht mit gezeichneten Kacheln, Suche und Filter, darüber die nächsten Aufgaben. Jede Pflanze hat eine eigene Seite mit Steckbrief, Pflegejahr, Tipps und passenden Tagebucheinträgen.
- Neuer Bereich „Anleitungen“: Hochbeet befüllen, Apfelbaum schneiden, Zwiebelblumen stecken, Himbeeren schneiden, Stauden teilen.
- Texte stehen in `js/wiki.js`, die Zeichnungen in `bilder/`. Pflanzen ohne eigene Zeichnung zeigen `gruen`.

## Version 0.14.0
- Saatbeutel: Samentütchen per Foto scannen. Vorder- und Rückseite fotografieren, die App liest Pflanze, Sorte, Menge, Haltbarkeit, Abstand, Saattiefe, Keimdauer und Zeiten und zeigt sie zur Kontrolle.
- Die Texterkennung (Tesseract.js 7, Apache-2.0, in `vendor/tesseract/`) läuft auf dem Gerät, es wird kein Foto verschickt. Auswertung des Textes: `js/tuete.js`.
- Saatgut mit Standort, Höhe und Hinweisen vom Tütchen. Türkischer Riesenmohn und Roter Sonnenhut werden einmalig aus `js/nachtraege.js` übernommen.
- Neue Versionen melden sich mit „Neue Version, Update verfügbar“ und dem Knopf „App neu laden“. Dafür muss bei jeder Änderung `CACHE` in `sw.js` erhöht werden, sonst kommen neue Dateien nicht an.

## Version 0.15.0
- Der Tütchen-Scan liest das Monatsdiagramm (`js/diagramm.js`): Legende mit Farbkästchen oder Beschriftung am Zeilenanfang, auch mit zwei Zeiträumen je Tätigkeit.
- Aussaathinweise werden als ganzer Absatz übernommen. Aus Punkten gedruckte Angaben (Haltbarkeit, Inhalt) werden in einem eigenen Durchgang gelesen.
- Mehr Schreibweisen für Haltbarkeit, Standort, Innen- und Freilandaussaat. Der Saatbeutel nennt sie auch so und zeigt die Zeiten als Diagramm.
- Ringelblume „Pink Surprise“ wird einmalig aus `js/nachtraege.js` übernommen.

## Version 0.16.0 und 0.16.1
- Wetter: Zeile über dem Kalender, Bogen mit Stunden, sieben Tagen und Frostwarnung samt Hinweisen für die eigenen Pflanzen. Auswertung in `js/wetter.js`.
- Daten von Open-Meteo.com (CC BY 4.0, ohne Schlüssel, nur für nicht kommerzielle Nutzung). Verschickt werden nur Suchwort und gerundete Koordinaten. Der Ort liegt auf dem Gerät und steht nicht im Code.

## Version 0.17.0
- Aufgaben eintragen: Kästchen „Zeitkritisch“ (Standard: aus), Art als Knöpfe mit eigenen Ergänzungen (`eigen:Name`), Vorgabe ist der gewählte Monat, ein Zeitraum je Formular. Aufgaben mit zwei Zeiträumen bleiben erhalten, bearbeitet wird der angetippte.
- Tagebuch: nur Einträge des gewählten Tages. Fotos lassen sich im Quadrat zurechtschieben (`lage` am Eintrag), umsortieren und mit zwei Fingern vergrößern, ohne dass die Seite mitzoomt (`js/bilder.js`).
- Mein Garten: Blühkalender als zweiter Bereich, Anleitungen als eigener Reiter, Symbole im Steckbrief (`js/symbole.js`).

## Version 0.18.0
- Aufgaben: eine Liste je Monat ohne Trennung nach Zeitdruck, Zeitkritisches ist unter dem Zeitraum vermerkt. Arten kompakt und alphabetisch, Hervorhebung in Salbei. Formulare haben oben Speichern und Schließen.
- Mein Garten: Suche über dem Umschalter (gilt auch im Blühkalender), Leiste mit anstehenden Pflanzen entfernt.
- Saatbeutel: Liste mit Filter Blumen und Nutzpflanzen, Angaben als Pop-up, Packungsfotos ausgeblendet. Haltbarkeit immer als MM/JJJJ (`haltbarText`), vorhandene Einträge werden umgeschrieben.

## Version 0.18.1
- Saatbeutel: Stift neben dem X, Zeiten direkt im Formular des Samens, „Neu scannen“ bei den Packungsfotos.
- Aufgaben: Kopf und Monatsleiste stehen beim Scrollen fest.

## Version 0.18.2
- Saatbeutel und Wunschzettel: Namensfeld statt Auswahlliste „Pflanzenart“. Gleiche Namen gehören zur selben Pflanze, der Typ ergibt sich aus dem Namen (`typVon`), die Gruppe steht als zwei Knöpfe da.
- Scan: Haltbarkeit und Menge auch auf schief fotografierten Kiepenkerl-Tütchen.

## Version 0.18.3
- Neues App-Icon (Keimling, `icons/keimling-*`). Schon installierte Apps auf dem iPhone übernehmen es erst nach erneutem Hinzufügen zum Home-Bildschirm.
- Sicherung zeigt vor dem Speichern und nach dem Einspielen, was enthalten ist.

## Version 0.18.4
- App-Icon: Pflanze kleiner und mittig (`icons/keimling2-*`).

`installieren.html` ist die Seite zum Hinzufügen auf dem Home-Bildschirm. Sie wird nie zwischengespeichert. Bei einem neuen Icon hier und in `installieren.webmanifest` den Dateinamen mit ändern.

## Version 0.19.0
- Jahreszeiten im Garten: Rad mit den zehn phänologischen Jahreszeiten (`js/jahreszeiten.js`), eigene Seite unter Anleitungen, Name im Tagebuch-Kopf und je Monat in den Aufgaben. Ausführliche Infos bisher zu Vorfrühling und Erstfrühling, weitere lassen sich in derselben Form ergänzen.

## Version 0.19.1
- Probe: eigene Bilder für Flieder, Zierkirsche und Narzisse (`bilder/*2.jpg`, groß als `*2-gross.jpg`). Die Zeichnungen liegen weiter in `bilder/`. Zurück: in `js/wiki.js` die 2 am Bildnamen entfernen und die Dateien in `sw.js` wieder eintragen.

## Version 0.19.2
- Eigene Bilder auch für Rose, Schwertlilie, Fette Henne und Schlüsselblume.

## Version 0.19.3
- Eigene Bilder auch für Krokus, Tulpe und Zwiebelblume (Zierlauch).

## Version 0.19.4
- Eigenes Bild auch für Baldrian.
