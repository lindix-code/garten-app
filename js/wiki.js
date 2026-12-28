// Wissen für „Mein Garten“: Texte und Bilder je Pflanzenart sowie die Anleitungen.
// Liegt im Code und nicht in den gespeicherten Daten, damit Texte mit jeder Version aktualisiert werden können.

// Reihenfolge der Steckbrief-Angaben: Beschriftung und Wert
export const PFLANZEN = {
  tulpe: {
    bild: 'tulpe2', latein: 'Tulipa',
    steckbrief: [['Standort', 'Sonnig, lockerer Boden'], ['Gießen', 'Bei Trockenheit in der Blüte'], ['Pflanztiefe', '10 bis 15 cm'], ['Giftig', 'Ja, alle Teile']],
    wissen: [
      ['Nach der Blüte', 'Die verblühten Köpfe abschneiden, das Laub aber stehen lassen, bis es vergilbt ist. So sammelt die Zwiebel Kraft für das nächste Jahr.'],
      ['Düngen', 'Sobald sich die ersten Blattspitzen zeigen, etwas organischen Dünger geben. Nach der Blüte aufhören.'],
      ['Wühlmäuse', 'Sie fressen die Zwiebeln gern. Ein Pflanzkorb aus Draht schützt.'],
    ],
    quelle: 'Utopia, Gartenjournal, toom',
  },
  narzisse: {
    bild: 'narzisse2', latein: 'Narcissus',
    steckbrief: [['Standort', 'Sonnig, nicht zu nass'], ['Gießen', 'Gleichmäßig feucht, keine Staunässe'], ['Pflanztiefe', '10 bis 15 cm'], ['Giftig', 'Ja, alle Teile']],
    wissen: [
      ['Nach der Blüte', 'Verblühtes entfernen und das Laub stehen lassen, bis es ganz vergilbt ist.'],
      ['Wenn sie kaum noch blüht', 'Nach dem Vergilben ausgraben, die Tochterzwiebeln abtrennen und an einem neuen Platz setzen.'],
      ['Beim Schneiden', 'Danach gründlich die Hände waschen. Wühlmäuse meiden die Zwiebeln.'],
    ],
    quelle: 'Utopia, Gartenjournal',
  },
  krokus: {
    bild: 'krokus2', latein: 'Crocus',
    steckbrief: [['Standort', 'Sonnig bis halbschattig'], ['Gießen', 'Im Sommer eher trocken'], ['Pflanztiefe', '6 bis 10 cm'], ['Winterhart', 'Bis etwa −20 °C']],
    wissen: [
      ['Für Bienen', 'Krokusse gehören zu den ersten Pollenquellen für Bienen und Hummeln.'],
      ['Nach der Blüte', 'Das Laub ganz abwelken lassen. Wachsen sie im Rasen, dort erst danach mähen.'],
      ['Düngen', 'Im zeitigen Frühjahr etwas organischen Flüssigdünger geben.'],
    ],
    quelle: 'Gartenjournal',
  },
  'zwiebelblume-unbekannt': {
    bild: 'zwiebel2', latein: '',
    steckbrief: [['Pflanztiefe', 'Zwei- bis dreimal so tief, wie die Zwiebel hoch ist'], ['Gießen', 'Nach dem Setzen einmal kräftig']],
    wissen: [
      ['Name herausfinden', 'Mach im Frühjahr ein Foto, wenn sie blüht. Dann lässt sich die Pflanze bestimmen und hier umbenennen.'],
      ['Nach der Blüte', 'Das Laub erst entfernen, wenn es ganz vergilbt ist.'],
    ],
    quelle: 'toom',
  },
  schluesselblume: {
    bild: 'schluesselblume2', latein: 'Primula veris',
    steckbrief: [['Standort', 'Sonnig bis halbschattig'], ['Gießen', 'Frisch bis feucht halten'], ['Boden', 'Durchlässig, kalkhaltig'], ['Winterhart', 'Bis etwa −28 °C']],
    wissen: [
      ['Vermehren', 'Sie sät sich selbst aus. Große Bestände lassen sich nach der Blüte teilen.'],
      ['Für Bienen', 'Hummeln und Wildbienen besuchen die Blüten gern.'],
      ['In der Natur', 'Wilde Schlüsselblumen sind besonders geschützt und dürfen nicht gepflückt werden.'],
    ],
    quelle: 'NaturaDB',
  },
  primel: {
    bild: 'primel', latein: 'Primula vulgaris',
    steckbrief: [['Standort', 'Am liebsten Halbschatten'], ['Gießen', 'Feucht halten'], ['Boden', 'Nährstoffreich, kalkarm'], ['Winterhart', 'Bis etwa −28 °C']],
    wissen: [
      ['Länger blühen', 'Verblühtes und welke Blätter regelmäßig entfernen.'],
      ['Teilen', 'Alle drei bis fünf Jahre nach der Blüte oder im Herbst teilen, dann blühen Primeln kräftig weiter.'],
    ],
    quelle: 'NaturaDB, Gartenjournal', anleitung: 'stauden-teilen',
  },
  schwertlilie: {
    bild: 'schwertlilie2', latein: 'Iris',
    steckbrief: [['Standort', 'Volle Sonne, mindestens 6 Stunden'], ['Gießen', 'Nur im ersten Jahr regelmäßig'], ['Boden', 'Warm, trocken, durchlässig'], ['Abstand', 'Etwa 40 cm']],
    wissen: [
      ['Flach pflanzen', 'Das Rhizom liegt fast an der Oberfläche und wird nur leicht mit Erde bedeckt.'],
      ['Teilen', 'Alle drei bis fünf Jahre im Spätsommer teilen, besonders wenn die Blüte nachlässt.'],
      ['Düngen', 'Im Frühjahr etwas Kompost geben.'],
    ],
    quelle: 'Gartenjournal', anleitung: 'stauden-teilen',
  },
  rose: {
    bild: 'rose2', latein: 'Rosa',
    steckbrief: [['Standort', 'Sonnig und geschützt'], ['Gießen', 'Mäßig feucht, kalkarmes Wasser'], ['Kübel', 'Mindestens 50 cm hoch'], ['Winterhart', 'Im Kübel nur mit Schutz']],
    wissen: [
      ['Winterschutz', 'Den Kübel mit Jute umhüllen, auf Holz oder Styropor stellen und an einen geschützten Platz rücken.'],
      ['Mehr Blüten', 'Verblühtes regelmäßig abschneiden.'],
      ['Düngen im Kübel', 'Von April bis Ende Juli alle zwei Wochen Flüssigdünger geben, danach nicht mehr.'],
      ['Pflanztiefe', 'Die Veredlungsstelle sitzt etwa 5 cm unter der Erde.'],
    ],
    quelle: 't-online',
  },
  gartenhibiskus: {
    bild: 'hibiskus', latein: 'Hibiscus syriacus',
    steckbrief: [['Standort', 'Sonnig, warm, windgeschützt'], ['Gießen', 'Im Sommer regelmäßig, keine Staunässe'], ['Höhe', '2 bis 3 m'], ['Winterhart', 'Ja, junge Pflanzen schützen']],
    wissen: [
      ['Später Austrieb', 'Er treibt oft erst im Mai aus. Also nicht zu früh aufgeben.'],
      ['Schneiden', 'Im Frühjahr alte und abgestorbene Triebe entfernen und die übrigen Zweige einkürzen.'],
      ['Trockenheit', 'Fehlt im Sommer Wasser, wirft er seine Blüten ab.'],
      ['Junge Pflanzen im Winter', 'Den Wurzelbereich dick mit Laub, Reisig oder Tannenzweigen abdecken.'],
    ],
    quelle: 'Utopia, NaturaDB',
  },
  'fette-henne': {
    bild: 'fettehenne2', latein: 'Sedum',
    steckbrief: [['Standort', 'Warm und sonnig'], ['Gießen', 'Nur bei großer Trockenheit'], ['Boden', 'Durchlässig, sandig'], ['Winterhart', 'Bis etwa −23 °C']],
    wissen: [
      ['Im Winter stehen lassen', 'Die Stängel bleiben bis zum zeitigen Frühjahr stehen und werden dann bodennah abgeschnitten.'],
      ['Wenn sie auseinanderfällt', 'Meist hat sie zu viel Dünger bekommen oder wurde lange nicht geschnitten.'],
      ['Teilen', 'Geht im Frühjahr oder im Herbst.'],
    ],
    quelle: 'Gartenjournal',
  },
  baldrian: {
    bild: 'baldrian2', latein: 'Valeriana officinalis',
    steckbrief: [['Standort', 'Halbschattig'], ['Gießen', 'Frisch bis feucht halten'], ['Höhe', '70 bis 150 cm'], ['Winterhart', 'Bis etwa −23 °C']],
    wissen: [
      ['Katzen', 'Der Geruch der Wurzel zieht Katzen stark an.'],
      ['Aussaat verhindern', 'Verblühtes abschneiden, sonst sät er sich im ganzen Beet aus.'],
      ['Für Insekten', 'Die rosa-weißen Blüten sind bei Insekten beliebt.'],
    ],
    quelle: 'NaturaDB',
  },
  pfingstrose: {
    bild: 'pfingstrose', latein: 'Paeonia',
    steckbrief: [['Standort', 'Sonnig bis halbschattig, windgeschützt'], ['Gießen', 'Leicht feucht, keine Staunässe'], ['Kübel', 'Mindestens 10 Liter'], ['Winterhart', 'Bis etwa −15 °C']],
    wissen: [
      ['Winterschutz', 'Den Kübel an eine geschützte Hauswand stellen und mit Laub oder Reisig einpacken.'],
      ['Pflanztiefe', 'Die Knospen am Wurzelstock sollen nur etwa 3 cm unter der Erde sitzen, sonst blüht sie wenig.'],
      ['Düngen', 'Zweimal im Jahr reicht: im Frühjahr und nach der Blüte.'],
      ['Umpflanzen', 'Möglichst vermeiden. Sie steht am liebsten viele Jahre am selben Platz.'],
    ],
    quelle: 'Gartenjournal, Utopia',
  },
  riesenmohn: {
    bild: 'riesenmohn', latein: 'Papaver orientale',
    steckbrief: [['Standort', 'Sonnig'], ['Abstand', '40 × 50 cm'], ['Höhe', '80 bis 100 cm'], ['Lebensdauer', 'Mehrjährig']],
    wissen: [
      ['Nach der Blüte', 'Er zieht sich ganz in den Boden zurück und treibt im Herbst wieder aus. Die Stelle im Beet am besten markieren.'],
      ['Für die Vase', 'Schneiden, sobald die Knospen erste Farbe zeigen, und die Stielenden kurz mit einem Feuerzeug anbrennen.'],
      ['Nicht essen', 'Der Verzehr kann der Gesundheit schaden.'],
    ],
    quelle: 'Kiepenkerl, Samentütchen',
  },
  'roter-sonnenhut': {
    bild: 'sonnenhut', latein: 'Echinacea purpurea',
    steckbrief: [['Standort', 'Sonnig'], ['Boden', 'Nährstoffreich, nicht zu feucht'], ['Höhe', 'Etwa 100 cm'], ['Lebensdauer', 'Mehrjährig']],
    wissen: [
      ['Für Insekten', 'Die Blüten locken Bienen, Hummeln und Schmetterlinge an.'],
      ['Blüte', 'Er blüht meist ab dem zweiten Jahr, frühe Aussaaten schon im ersten.'],
      ['Trockenheit', 'Verträgt er gut. Die Blüten halten lange, auch in der Vase.'],
    ],
    quelle: 'Sperli, Samentütchen',
  },
  ringelblume: {
    bild: 'ringelblume', latein: 'Calendula officinalis',
    steckbrief: [['Standort', 'Volle Sonne, auch Halbschatten'], ['Boden', 'Auch trocken und nährstoffarm'], ['Höhe', '45 bis 60 cm'], ['Lebensdauer', 'Einjährig']],
    wissen: [
      ['Blütenfarbe', '„Pink Surprise“ blüht in zartem Orange mit einem Hauch von Rosa.'],
      ['Essbare Blüten', 'Die Blüten passen zum Beispiel in den Salat.'],
      ['Verwendung', 'Sie eignet sich fürs Beet, für Töpfe und zum Schnitt.'],
      ['Samen aufbewahren', 'Kühl, frostfrei, ohne Sonne und in einem luftdichten Behälter.'],
    ],
    quelle: 'Thompson & Morgan, Samentütchen',
  },
  zierkirsche: {
    bild: 'zierkirsche2', latein: 'Prunus',
    steckbrief: [['Standort', 'Sonnig'], ['Gießen', 'Bei Trockenheit, keine Staunässe'], ['Boden', 'Tiefgründig, humos, durchlässig'], ['Düngen', 'Einmal im Frühjahr']],
    wissen: [
      ['Schneiden', 'So wenig wie möglich. Nur kranke oder störende Äste entfernen, nach der Blüte oder im Sommer.'],
      ['Welke Triebspitzen', 'Das kann die Spitzendürre sein, eine Pilzkrankheit. Befallene Triebe bis ins gesunde Holz zurückschneiden und Falllaub entfernen.'],
    ],
    quelle: 'Gartenjournal',
  },
  flieder: {
    bild: 'flieder2', latein: 'Syringa vulgaris',
    steckbrief: [['Standort', 'Sonnig bis halbschattig'], ['Gießen', 'In den ersten Jahren regelmäßig'], ['Boden', 'Nährstoffreich, gern kalkhaltig'], ['Winterhart', 'Ja']],
    wissen: [
      ['Schneiden', 'Verblühte Rispen direkt nach der Blüte entfernen. Die Knospen für das nächste Jahr bilden sich schon im Jahr davor, deshalb nicht stark zurückschneiden.'],
      ['Düngen', 'Im Frühjahr und noch einmal im Frühsommer etwas Kompost oder organischen Dünger geben.'],
      ['Ausläufer', 'Lassen sich im Frühjahr oder Herbst abtrennen und neu einpflanzen.'],
    ],
    quelle: 'Gartenjournal',
  },
  erdbeere: {
    bild: 'erdbeere', latein: 'Fragaria',
    steckbrief: [['Pflanzzeit', 'Ende Juli bis August'], ['Gießen', 'Vor allem zur Blüte und zum Fruchtansatz'], ['Abstand', '25 bis 30 cm'], ['Am selben Platz', 'Etwa zwei Jahre']],
    wissen: [
      ['Gießen', 'An die Erde gießen, nicht über die Blätter.'],
      ['Stroh', 'Ab der Blüte unterlegen. Die Früchte bleiben sauber und schimmeln seltener.'],
      ['Nach der Ernte', 'Das alte Laub abschneiden, das Herz in der Mitte aber stehen lassen, und düngen.'],
      ['Neuer Platz', 'Nach etwa zwei Jahren umziehen. Auf dasselbe Beet erst nach vier bis fünf Jahren wieder Erdbeeren setzen.'],
      ['Gute Nachbarn', 'Knoblauch und Lauch.'],
    ],
    quelle: 'Bayerische Gartenakademie, Gartenjournal', anleitung: 'hochbeet',
  },
  'himbeere-sommer': {
    bild: 'himbeere', latein: 'Rubus idaeus',
    steckbrief: [['Standort', 'Sonnig'], ['Gießen', 'Keine Staunässe'], ['Höhe', 'Bis über 2 m'], ['Düngen', 'Im Frühjahr']],
    wissen: [
      ['Schneiden', 'Sommerhimbeeren tragen an den Ruten vom Vorjahr. Nach der Ernte die abgetragenen Ruten abschneiden und die jungen grünen stehen lassen.'],
      ['Stütze', 'Pfähle mit gespannten Drähten geben den Ruten Halt.'],
      ['Ausläufer', 'Himbeeren breiten sich gern aus. Eine Wurzelsperre hält sie im Beet.'],
    ],
    quelle: 'Utopia', anleitung: 'himbeeren',
  },
  apfel: {
    bild: 'apfel', latein: 'Malus domestica',
    steckbrief: [['Standort', 'Warm, sonnig, windgeschützt'], ['Gießen', 'Junge Bäume regelmäßig'], ['Düngen', 'Im Frühjahr Kompost oder Hornspäne'], ['Ernte', 'Je nach Sorte bis Oktober']],
    wissen: [
      ['Schneiden', 'Der Winterschnitt lichtet die Krone, damit Sonne und Luft hineinkommen.'],
      ['Baumscheibe', 'Den Boden rund um den Stamm mulchen.'],
      ['Eingetrocknete Früchte', 'Schwarze, vertrocknete Äpfel im Herbst vom Baum entfernen.'],
      ['Häufige Krankheiten', 'Schorf, Mehltau und die Pilzkrankheit Monilia.'],
    ],
    quelle: 'Gartenjournal, toom', anleitung: 'apfelbaum',
  },
  holunder: {
    bild: 'holunder', latein: 'Sambucus nigra',
    steckbrief: [['Standort', 'Sonnig bis halbschattig'], ['Gießen', 'Nur bei langer Trockenheit'], ['Boden', 'Humos, kalkhaltig'], ['Düngen', 'Meist nicht nötig']],
    wissen: [
      ['Nicht roh essen', 'Rohe Beeren sind leicht giftig. Immer erhitzen und grüne Beeren aussortieren.'],
      ['Ernten', 'Reife Dolden im August und September im Ganzen abschneiden.'],
      ['Schneiden', 'Abgetragene Triebe entfernen und zehn bis zwölf kräftige Ruten stehen lassen.'],
    ],
    quelle: 'Utopia',
  },
  walnuss: {
    bild: 'walnuss', latein: 'Juglans regia',
    steckbrief: [['Standort', 'Warm, sonnig, windgeschützt'], ['Gießen', 'Ältere Bäume nur bei großer Trockenheit'], ['Boden', 'Tiefgründig, lehmig, kalkhaltig'], ['Düngen', 'Im Frühjahr Kompost']],
    wissen: [
      ['Ernten', 'Reife Nüsse fallen von selbst. Die grüne Hülle mit Handschuhen entfernen, sie färbt stark.'],
      ['Trocknen', 'Drei bis sechs Wochen einlagig ausbreiten, danach kühl lagern.'],
      ['Unter dem Baum', 'Das Laub hemmt andere Pflanzen. Storchschnabel kommt damit zurecht. Ins Hochbeet gehört es nicht.'],
      ['Schneiden', 'Nicht nötig. Wenn doch, dann zwischen Mitte Juli und Mitte September.'],
    ],
    quelle: 'Gartenjournal',
  },
};

// Bild einer Pflanzenart; Arten ohne eigene Zeichnung bekommen den grünen Zweig
export const bildName = (artId) => PFLANZEN[artId]?.bild || 'gruen';

export const ANLEITUNGEN = [
  {
    id: 'hochbeet', titel: 'Hochbeet befüllen', bild: 'hochbeet',
    kurz: 'Vier Schichten, was hineindarf und was im ersten Jahr wächst',
    wann: 'Am besten im Herbst oder Frühjahr, wenn Laub und Schnittgut anfallen',
    schichten: [
      ['schicht1', 'etwa 30 cm', 'Pflanzschicht', 'Hochbeeterde oder reifer Kompost'],
      ['schicht2', 'etwa 20 cm', 'Kompost', 'Eigener Kompost, auch halb verrottet'],
      ['schicht3', '10 bis 15 cm', 'Feines Material', 'Laub, dünne Zweige, etwas Rasenschnitt'],
      ['schicht4', 'etwa 20 cm', 'Grobes Material', 'Äste und Strauchschnitt'],
    ],
    unten: 'Ganz unten: Wühlmausgitter',
    schichtText: 'Jede Schicht wässern und festtreten. Nach oben wird das Material immer feiner.',
    draussen: ['Walnusslaub', 'Rosenzweige', 'Efeu', 'Thuja', 'Nadelholz'],
    draussenText: 'Das Laub von deinem Walnussbaum also nicht ins Hochbeet geben.',
    wachsen: [
      ['In den ersten zwei Jahren, wenn viele Nährstoffe da sind', ['Tomaten', 'Zucchini', 'Kürbis', 'Kartoffeln', 'Gurken']],
      ['Danach', ['Salat', 'Möhren', 'Erdbeeren', 'Kräuter']],
    ],
    wissen: [['Jedes Jahr', 'Die Füllung sackt pro Jahr um etwa 10 bis 20 cm ab. Im Frühjahr mit Kompost und Erde auffüllen. Nach fünf bis sieben Jahren das Beet ganz neu befüllen.']],
    aufgabe: { name: 'Hochbeet befüllen', taetigkeit: 'vorbereiten', von: '03-A', bis: '04-E', hinweis: 'Schichten: siehe Anleitung in Mein Garten' },
    quelle: 'Obi, Utopia, top agrar, Stiftung Warentest',
  },
  {
    id: 'apfelbaum', titel: 'Apfelbaum schneiden', bild: 'apfel',
    kurz: 'Winterschnitt im Januar und Februar',
    wann: 'Im Spätwinter an einem trockenen Tag, nicht kälter als −5 °C',
    schritte: [
      ['Werkzeug schärfen', 'Eine saubere, scharfe Gartenschere und für Äste über 4 cm eine Säge.'],
      ['Krankes zuerst', 'Tote, kranke und beschädigte Zweige entfernen.'],
      ['Wassertriebe', 'Alle Triebe, die senkrecht nach oben schießen, wegschneiden.'],
      ['Krone auslichten', 'Zweige entfernen, die nach innen wachsen, sich kreuzen oder zu dicht stehen.'],
      ['Richtig ansetzen', 'Am Astring schneiden, der kleinen Wulst am Ansatz des Astes. So bleibt die Wunde klein.'],
    ],
    wissen: [['Alt oder jung', 'Junge Bäume vertragen einen kräftigeren Schnitt, alte Bäume lieber schonend schneiden.'], ['Wunden', 'Wundschutzmittel ist nicht nötig. Der Baum verschließt glatte Schnitte selbst.']],
    quelle: 'toom',
  },
  {
    id: 'zwiebeln', titel: 'Zwiebelblumen stecken', bild: 'tulpe2',
    kurz: 'Tulpen, Narzissen und Krokusse im Herbst',
    wann: 'September bis November, Tulpen eher ab Oktober',
    schritte: [
      ['Platz wählen', 'Sonnig und durchlässig. In nassem Boden faulen die Zwiebeln.'],
      ['Loch graben', 'Zwei- bis dreimal so tief, wie die Zwiebel hoch ist. Tulpen und Narzissen 10 bis 15 cm, Krokusse 5 bis 8 cm.'],
      ['Zwiebel setzen', 'Mit der Spitze nach oben. Tulpen etwa 10 cm auseinander, Krokusse etwa 5 cm.'],
      ['Angießen', 'Mit Erde bedecken und einmal kräftig gießen. Danach reicht meist der Regen.'],
    ],
    wissen: [['Wühlmäuse', 'Tulpen am besten in einen Pflanzkorb aus Draht setzen.'], ['Nach der Blüte', 'Das Laub erst entfernen, wenn es ganz vergilbt ist.']],
    quelle: 'toom',
  },
  {
    id: 'himbeeren', titel: 'Himbeeren schneiden', bild: 'himbeere',
    kurz: 'Sommersorten direkt nach der Ernte',
    wann: 'Direkt nach der Ernte, etwa im Juli oder August',
    schritte: [
      ['Alte Ruten erkennen', 'Die abgetragenen Ruten sind bräunlich und verholzt, die jungen glatt und grün.'],
      ['Alte Ruten abschneiden', 'Knapp über dem Boden, mit einer sauberen, scharfen Schere.'],
      ['Junge Ruten auswählen', 'Die kräftigsten stehen lassen, etwa acht bis zehn pro Meter. Schwache und zu enge Triebe entfernen.'],
      ['Anbinden', 'Die jungen Ruten locker an den Drähten befestigen. Sie tragen im nächsten Sommer.'],
    ],
    wissen: [['Nur für Sommersorten', 'Diese Anleitung passt zu deiner Sommersorte. Herbsthimbeeren werden anders geschnitten.'], ['Schnittgut', 'Gesunde Ruten zerkleinert auf den Kompost geben.']],
    quelle: 'Utopia',
  },
  {
    id: 'stauden-teilen', titel: 'Stauden teilen', bild: 'schwertlilie2',
    kurz: 'Schwertlilien und Primeln verjüngen',
    wann: 'Alle drei bis fünf Jahre. Primeln nach der Blüte, Schwertlilien im Spätsommer',
    schritte: [
      ['Ausgraben', 'Mit der Grabegabel etwas Abstand halten und die Pflanze vorsichtig anheben. Erde abschütteln.'],
      ['Einkürzen', 'Bei Schwertlilien die Blätter um die Hälfte kürzen, bei Primeln auf etwa 5 cm.'],
      ['Teilen', 'Mit einem scharfen, sauberen Messer trennen. Jedes Stück braucht gesunde Wurzeln und Blätter.'],
      ['Einpflanzen', 'Primeln mit mindestens 20 cm Abstand setzen. Schwertlilien mit 40 cm Abstand und so flach, dass das Rhizom fast an der Oberfläche liegt.'],
      ['Angießen', 'Leicht andrücken und gründlich gießen.'],
    ],
    wissen: [['Alte Teile', 'Trockene und verfärbte Stücke vom Rhizom der Schwertlilie wegwerfen.']],
    quelle: 'Gartenjournal',
  },
];
