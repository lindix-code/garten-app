// Die zehn Jahreszeiten der Natur. Sie richten sich nach Blüte, Reife und Laubfall, nicht nach dem Kalender.
// Beginn und Dauer sind Durchschnittswerte für Mitteleuropa. Texte sind eigene Zusammenfassungen.
//
// Neue Infos ergänzen: bei der Jahreszeit `text`, `aufgaben` und `teile` eintragen, so wie beim Vorfrühling.
//   aufgaben: [{ name, taetigkeit, hinweis }]   teile: [[Überschrift, [[Thema, Text], …]], …]

export const JAHRESZEITEN = [
  {
    id: 'vorfruehling', name: 'Vorfrühling', beginn: '02-16', gruppe: 'fruehling',
    zeichen: ['Schneeglöckchen', 'Winterlinge', 'Krokusse', 'Leberblümchen', 'Haselnuss', 'Weidenkätzchen'],
    text: 'Die Tage werden länger, die Nächte bleiben kalt. Haselnuss und Sal-Weide öffnen ihre Kätzchen, und die Weide ist jetzt eine der ersten Futterquellen für Hummeln und Bienen. Für dich beginnt die Zeit, das Hochbeet und die Aussaat vorzubereiten.',
    aufgaben: [
      { name: 'Hochbeet aufräumen', taetigkeit: 'vorbereiten', hinweis: 'Folie oder Vlies abnehmen, Erntereste und Gründüngung entfernen' },
      { name: 'Hochbeet auffüllen', taetigkeit: 'vorbereiten', hinweis: 'Abgesackte Füllung mit torffreier Hochbeeterde ergänzen' },
      { name: 'Werkzeug pflegen', taetigkeit: 'sonstiges', hinweis: 'Scheren und Messer reinigen und schärfen, Scheren ölen' },
      { name: 'Töpfe und Schalen reinigen', taetigkeit: 'sonstiges', hinweis: 'Mit heißem Wasser und Seife waschen, auf Risse prüfen, frische Anzuchterde besorgen' },
      { name: 'Saatgut prüfen', taetigkeit: 'sonstiges', hinweis: 'Haltbarkeit im Beutel ansehen und Fehlendes nachkaufen' },
      { name: 'Gemüse auf der Fensterbank vorziehen', taetigkeit: 'vorziehen', hinweis: 'Pflücksalat, Kohlrabi, Porree und Erbsen gleich, Tomaten, Paprika und Zucchini erst ab der Mitte des Vorfrühlings' },
    ],
    teile: [
      ['Hochbeet vorbereiten', [
        ['Gründüngung', 'Abgestorbene Pflanzen flach in die oberste Schicht einarbeiten. Ist das Material zu grob, abschneiden und kompostieren.'],
        ['Alte Anzuchterde', 'Reste vom Vorjahr kommen ins Hochbeet oder auf den Kompost. Für neue Keimlinge taugen sie nicht mehr: Sie sind zu dicht, und freigesetzter Dünger kann den Wurzeln schaden.'],
      ]],
      ['So lange keimt Saatgut', [
        ['Etwa 6 Jahre', 'Kohl, Rettich, Rüben, Rucola, Asia-Salate, Mangold, Rote Bete, Tomaten'],
        ['Etwa 5 Jahre', 'Paprika und Chili'],
        ['Etwa 4 Jahre', 'die meisten Salate und Spinat'],
        ['2 bis 3 Jahre', 'Möhren, Zwiebeln, Porree und fast alle Kräuter'],
        ['Jedes Jahr neu kaufen', 'Pastinaken und Schnittlauch'],
        ['Gut zu wissen', 'Die Werte gelten, wenn die Samen kühl und trocken liegen.'],
      ]],
      ['Salate und Blattgemüse', [
        ['Ins Beet säen', 'Mit Frühbeet-Aufsatz oder Folientunnel gehen schon Kresse, Winterportulak, Barbarakraut, Spinat, Petersilie, Kerbel und Liebstöckel. Sie keimen ab 3 bis 5 °C. Reihenabstand 10 bis 15 cm.'],
        ['Kresse vorquellen', 'Über Nacht in Wasser legen und die schleimige Masse in die Saatrille gießen. So wächst sie schneller an.'],
        ['Pflücksalat vorziehen', 'In flachen Schalen oder kleinen Töpfen, am besten bei 15 bis 18 °C und viel Licht.'],
        ['Pflege', 'Aussaaten feucht, aber nicht nass halten. Den Frühbeet-Aufsatz an sonnigen Tagen lüften. Offene Beete mit Vlies abdecken, das schützt vor Kälte und Vögeln.'],
        ['Ernte', 'Feldsalat vom letzten Herbst kannst du jetzt noch ernten.'],
      ]],
      ['Wurzel- und Kohlgemüse', [
        ['Ins Beet säen', 'Radieschen, Rübchen, Möhren, Petersilie und Dill.'],
        ['Möhren markieren', 'Ein paar Radieschensamen unter die Möhren mischen. Die Radieschen keimen nach wenigen Tagen und zeigen dir, wo die Reihe ist.'],
        ['Vorziehen', 'Kohlrabi und Porree in Schalen auf der Fensterbank. Sie kommen vom späten Erstfrühling bis zum frühen Vollfrühling ins Beet.'],
        ['Pastinaken', 'Sie brauchen neun bis elf Monate und stehen besser im normalen Beet. Petersilienwurzeln sind schon nach fünf bis sieben Monaten so weit.'],
      ]],
      ['Tomaten und Co.', [
        ['Noch etwas warten', 'Tomaten, Paprika und Zucchini erst ab der Mitte des Vorfrühlings vorziehen, Auberginen und Kürbis noch etwas später. Sonst sind die Pflanzen groß, bevor sie nach draußen dürfen.'],
        ['Erbsen vorziehen', 'Jetzt in kleine Töpfe säen. Im Erstfrühling kommen sie direkt ins Hochbeet.'],
        ['Wärme und Licht', 'Hell und bei mindestens 18 °C aufstellen. Tomaten, Paprika und Auberginen keimen bei 22 bis 28 °C noch besser. Bei zu wenig Licht werden die Triebe lang und kippen um.'],
      ]],
      ['Vorsicht, Nachtfrost', [
        ['Nicht zu früh nach draußen', 'Auch nach Tagen mit fast 20 °C kann es nachts noch frieren.'],
      ]],
    ],
    quelle: 'Dein Hochbeet-Buch, Seiten 76 bis 79, eigene Zusammenfassung',
  },
  { id: 'erstfruehling', name: 'Erstfrühling', beginn: '03-26', gruppe: 'fruehling', zeichen: ['Forsythie', 'Schlüsselblume', 'Buschwindröschen', 'erste Kirschblüten', 'Johannisbeeren treiben aus'],
    text: 'Es wird spürbar wärmer, Bäume und Sträucher treiben aus, und an milden Tagen fliegen die ersten Schmetterlinge. Jetzt kommen die ersten Jungpflanzen ins Hochbeet, etwas früher als in ein normales Beet.',
    aufgaben: [
      { name: 'Rosen schneiden', taetigkeit: 'schneiden', hinweis: 'Der richtige Moment ist da, wenn die Forsythien blühen' },
      { name: 'Meisenkasten aufhängen', taetigkeit: 'sonstiges', hinweis: 'In die Nähe des Gemüses, Meisen fressen Blattläuse und Raupen' },
      { name: 'Kartoffeln vortreiben', taetigkeit: 'vorkeimen', hinweis: 'In Eierkartons bei 10 bis 15 °C, ab Anfang April ins Hochbeet' },
      { name: 'Salat und Erbsen ins Hochbeet pflanzen', taetigkeit: 'auspflanzen', hinweis: 'Salat mit 20 cm Abstand und nicht zu tief, Erbsen mit Reisig als Rankhilfe' },
      { name: 'Zwiebeln und Knoblauch stecken', taetigkeit: 'stecken', hinweis: 'So tief, dass die Spitzen ganz mit Erde bedeckt sind' },
      { name: 'Radieschen, Möhren und Kräuter säen', taetigkeit: 'aussaeen', hinweis: 'Dazu passen Rote Bete, Petersilie, Dill, Spinat und Salat' },
      { name: 'Auberginen, Buschbohnen und Kürbis vorziehen', taetigkeit: 'vorziehen', hinweis: 'Auf der Fensterbank, nach draußen erst zu Beginn des Frühsommers' },
      { name: 'Tomaten, Paprika und Zucchini abhärten', taetigkeit: 'sonstiges', hinweis: 'Tagsüber nach draußen, erst nur einige Stunden und im Halbschatten, nachts wieder ins Haus' },
    ],
    teile: [
      ['Salate und Blattgemüse', [
        ['Ins Beet säen', 'Kresse, Barbarakraut, Winterportulak und Asia-Salate vier bis sechs Wochen nach der ersten Aussaat noch einmal säen. Mit kleinen Mengen in Abständen erntest du laufend und nicht alles auf einmal. Auch Feldsalat und Spinat keimen jetzt gut, weil sie es kühl mögen.'],
        ['Saatbänder', 'Für Schnittsalat, Asia-Salat und Radieschen gibt es Bänder, auf denen die Samen schon im richtigen Abstand liegen.'],
        ['Vorziehen', 'Pflücksalat, Mangold, Pak Choi, Spinat und Dill in kleinen Töpfen. Nicht zu warm stellen, sonst werden die Pflanzen weich und anfällig für Pilze.'],
        ['Salat pflanzen', 'Den Ballen nur leicht in die Erde drücken. Das Herz muss über der Erde bleiben, sonst blüht der Salat, statt einen Kopf zu bilden. Pflücksalat lässt sich länger ernten als Kopfsalat.'],
        ['Schnittlauch', 'Pflanzen aus dem Topf wachsen jetzt und im Vollfrühling gut an. Später blühen sie bald und bilden kaum noch Blätter. Die Blüten sind essbar, ihre Stiele sind zu hart.'],
        ['Ernte', 'Feldsalat vom Vorjahr, Kresse und die ersten Blätter Schnittsalat.'],
      ]],
      ['Kartoffeln im Hochbeet', [
        ['Vortreiben', 'Nach wenigen Tagen im Eierkarton zeigen sich oben kleine Triebe. So wachsen die Kartoffeln schneller an.'],
        ['Pflanzen', 'Das Hochbeet nur so weit füllen, dass etwa 30 cm bis zum Rand frei bleiben. Die Knollen 5 bis 10 cm tief setzen.'],
        ['Anhäufeln', 'Schon nach einigen Tagen Erde an die Pflanzen geben und das wiederholen, bis das Beet normal gefüllt ist. An den langen Trieben bilden sich viele neue Knollen.'],
      ]],
      ['Wurzel- und Kohlgemüse', [
        ['Ins Beet säen', 'Radieschen, Rübchen, Rote Bete, Möhren und Petersilienwurzeln, ruhig etwas dichter als auf der Packung. Dazu Petersilie, Estragon, Dill und nach Geschmack Kerbel und Majoran.'],
        ['Vorziehen', 'Sprossenbrokkoli, ein bis zwei Pflanzen reichen für ein bis zwei Personen. Dazu ein zweiter Satz Kohlrabi, der im Vollfrühling nach draußen kommt. Hell und nicht zu warm stellen.'],
        ['Porree pflanzen', 'Sobald die Pflanzen etwa 10 cm hoch sind, 10 cm tief setzen. Das Loch geht am besten mit einem Pikierstab.'],
        ['Zwiebeln und Knoblauch', 'Schauen die hellen Spitzen heraus, ziehen Krähen sie gern wieder aus dem Beet.'],
        ['Ernte', 'Gegen Ende des Erstfrühlings die ersten Radieschen. Die zarten Blätter schmecken in Salat, Suppe und Wok.'],
      ]],
      ['Tomaten und Co.', [
        ['Freie Fläche nutzen', 'Für Tomaten ist es draußen noch zu kalt. Auf dem freien Platz kannst du Oregano, Thymian und Erbsen säen.'],
        ['Erbsen säen', 'Die Samen über Nacht in Wasser legen, dann keimen sie schneller. Das hilft auch bei Bohnen. Immer drei bis fünf Erbsen zusammen in die Erde geben.'],
        ['Rankhilfe', 'Reisigzweige zwischen die Erbsen stecken. Anders als Netze aus Kunststoff oder Draht können sie danach mit auf den Kompost.'],
        ['Abhärten', 'So gewöhnen sich die Pflanzen an Wind, Sonne und kühlere Luft. Anfangs mit Vlies vor direkter Sonne schützen und jeden Tag etwas länger draußen lassen.'],
        ['Düngen', 'Jungpflanzen in Töpfen vertragen jetzt etwas schwach dosierten Flüssigdünger.'],
      ]],
      ['Vorsicht, Nachtfrost', [
        ['Vlies bereithalten', 'Auch nach Tagen mit über 20 °C kann es nachts frieren, vor allem bei klarem Himmel. Jungpflanzen und Aussaaten dann abdecken.'],
      ]],
    ],
    quelle: 'Dein Hochbeet-Buch, Seiten 80 bis 83, eigene Zusammenfassung',
  },
  { id: 'vollfruehling', name: 'Vollfrühling', beginn: '04-30', gruppe: 'fruehling', zeichen: ['Flieder', 'Apfelblüte', 'Stiel-Eichen treiben aus'] },
  { id: 'fruehsommer', name: 'Frühsommer', beginn: '05-30', gruppe: 'sommer', zeichen: ['Holunderblüte', 'Weißdorn', 'Türkischer Mohn', 'erste Rosen'] },
  { id: 'hochsommer', name: 'Hochsommer', beginn: '06-22', gruppe: 'sommer', zeichen: ['Sommer-Linden blühen', 'Johannisbeeren reifen'] },
  { id: 'spaetsommer', name: 'Spätsommer', beginn: '08-06', gruppe: 'sommer', zeichen: ['frühe Äpfel reifen', 'erste Zwetschgen reifen', 'Vogelbeeren werden orange'] },
  { id: 'fruehherbst', name: 'Frühherbst', beginn: '08-29', gruppe: 'herbst', zeichen: ['Holunderbeeren', 'Haselnüsse', 'Birnen', 'Zwetschgen', 'Herbstzeitlose blüht'] },
  { id: 'vollherbst', name: 'Vollherbst', beginn: '09-23', gruppe: 'herbst', zeichen: ['Quitten', 'Walnüsse', 'Rüben', 'späte Äpfel'] },
  { id: 'spaetherbst', name: 'Spätherbst', beginn: '11-02', gruppe: 'herbst', zeichen: ['Laubbäume werfen ihre Blätter ab'] },
  { id: 'winterruhe', name: 'Winterliche Ruhezeit', beginn: '11-23', gruppe: 'winter', zeichen: ['Schnee und Raureif', 'Winter-Jasmin blüht', 'Duft-Schneeball blüht'] },
];

const TAG = 86400000;
const tagNr = (md) => { const [m, t] = md.split('-').map(Number); return Math.round((Date.UTC(2027, m - 1, t) - Date.UTC(2027, 0, 1)) / TAG); };   // 0 bis 364
const nachTag = (nr) => new Date(Date.UTC(2027, 0, 1) + (((nr % 365) + 365) % 365) * TAG).toISOString().slice(5, 10);
const danach = (z) => JAHRESZEITEN[(JAHRESZEITEN.indexOf(z) + 1) % JAHRESZEITEN.length];

export const dauer = (z) => (tagNr(danach(z).beginn) - tagNr(z.beginn) + 365) % 365;
export const letzterTag = (z) => nachTag(tagNr(danach(z).beginn) - 1);

export function jahreszeitAm(datum) {
  const md = `${String(datum.getMonth() + 1).padStart(2, '0')}-${String(datum.getDate()).padStart(2, '0')}`;
  return JAHRESZEITEN.filter((z) => z.beginn <= md).sort((a, b) => b.beginn.localeCompare(a.beginn))[0] || JAHRESZEITEN[JAHRESZEITEN.length - 1];
}

// Was kommt als Nächstes und in wie vielen Tagen
export function naechsteJahreszeit(datum) {
  const zeit = danach(jahreszeitAm(datum));
  const [m, t] = zeit.beginn.split('-').map(Number);
  const heute = Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate());
  const beginn = [0, 1].map((j) => Date.UTC(datum.getFullYear() + j, m - 1, t)).find((d) => d > heute);
  return { zeit, tage: Math.round((beginn - heute) / TAG) };
}

// Alle Jahreszeiten, die in einen Monat (0 bis 11) fallen, in ihrer Reihenfolge
export function jahreszeitenIm(monat) {
  const liste = [];
  for (let t = 1; t <= new Date(2027, monat + 1, 0).getDate(); t += 1) {
    const z = jahreszeitAm(new Date(2027, monat, t));
    if (!liste.includes(z)) liste.push(z);
  }
  return liste;
}

// Zeitangabe wie in den Aufgaben: Anfang, Mitte oder Ende eines Monats
const slot = (md) => { const [m, t] = md.split('-'); return `${m}-${Number(t) <= 10 ? 'A' : Number(t) <= 20 ? 'M' : 'E'}`; };
export const zeitraum = (z) => ({ von: slot(z.beginn), bis: slot(letzterTag(z)) });

const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const rund = (x) => Math.round(x * 10) / 10;
const punkt = (grad, r) => { const w = ((grad - 90) * Math.PI) / 180; return [rund(200 + r * Math.cos(w)), rund(200 + r * Math.sin(w))]; };
function ring(a, b, innen, aussen) {
  const gross = b - a > 180 ? 1 : 0;
  return `M${punkt(a, aussen)}A${aussen} ${aussen} 0 ${gross} 1 ${punkt(b, aussen)}L${punkt(b, innen)}A${innen} ${innen} 0 ${gross} 0 ${punkt(a, innen)}Z`;
}

// Das Rad: Januar beginnt oben, außen die Jahreszeiten, innen die Monate, der Zeiger steht auf heute
export function radHtml(datum, gewaehlt = null, bedienbar = true) {
  const grad = (md) => (tagNr(md) / 365) * 360;
  const felder = JAHRESZEITEN.map((z, i) => ({ z, i })).sort((a, b) => (a.z.id === gewaehlt) - (b.z.id === gewaehlt)).map(({ z, i }) => {   // gewähltes Feld zuletzt, damit sein Rand ganz zu sehen ist
    const a = grad(z.beginn);
    const b = a + (dauer(z) / 365) * 360;
    const mitte = (a + b) / 2;
    const [x, y] = punkt(mitte, 152);
    // Schrift läuft von innen nach außen und steht links gespiegelt, damit nichts auf dem Kopf steht
    const dreh = mitte % 360;
    const winkel = z.id === 'winterruhe' ? 0 : dreh < 180 ? dreh - 90 : dreh + 90;
    const zeilen = z.name.split(' ');
    const text = zeilen.map((w, n) => `<tspan x="${x}" dy="${n ? 15 : zeilen.length > 1 ? -3 : 4.5}">${w}</tspan>`).join('');
    const knopf = bedienbar ? ` data-action="jz-wahl" data-id="${z.id}" role="button" tabindex="0" aria-label="${z.name}" aria-pressed="${z.id === gewaehlt}"` : '';
    return `<g class="jz ${z.gruppe} n${i % 3}${z.id === gewaehlt ? ' an' : ''}"${knopf}><path d="${ring(a, b, 108, 196)}"/><text x="${x}" y="${y}" transform="rotate(${rund(winkel)} ${x} ${y})">${text}</text></g>`;
  }).join('');
  const monate = MONATE.map((m, i) => {
    const [x, y] = punkt(i * 30 + 15, 87);
    return `<path class="monat-feld" d="${ring(i * 30, (i + 1) * 30, 68, 105)}"/><text class="monat-name" x="${x}" y="${y + 4}">${m}</text>`;
  }).join('');
  const heute = ((Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate()) - Date.UTC(datum.getFullYear(), 0, 1)) / TAG / 365.25) * 360;
  const [hx, hy] = punkt(heute, 60);
  const [sx, sy] = punkt(heute, 106);
  return `<svg class="jz-rad" viewBox="0 0 400 400" ${bedienbar ? 'role="group" aria-label="Rad der zehn Jahreszeiten im Garten"' : 'aria-hidden="true"'}>${felder}${monate}
    <path class="jz-zeiger" d="M${hx} ${hy}L${sx} ${sy}"/><circle class="jz-punkt" cx="${hx}" cy="${hy}" r="5"/>
    <g class="jz-keim"><path d="M200 226v-30"/><path d="M200 204c0-14-10-22-26-22 0 14 10 22 26 22zM200 198c0-16 10-26 28-26 0 16-10 26-28 26z"/><path d="M178 230c8-7 36-7 44 0"/></g></svg>`;
}
