// Einträge, die einmalig in die gespeicherten Daten der App übernommen werden (siehe migrieren in app.js).
// Jeder Nachtrag hat eine feste id und wird nur einmal eingespielt. Gelöschte Einträge kommen deshalb nicht zurück.

export const NACHTRAEGE = [
  {
    id: 'tuetchen-2026-12-28',
    arten: [
      {
        id: 'riesenmohn', name: 'Türkischer Riesenmohn', typ: 'Staude', geprueft: true,
        zeitfenster: [
          { taetigkeit: 'vorziehen', von: '04-A', bis: '06-E', art: 'pflicht', hinweis: 'in Schalen, Samen nur dünn mit Erde bedecken, Sämlinge einzeln in Töpfe pikieren' },
          { taetigkeit: 'auspflanzen', von: '08-E', bis: '09-E', art: 'pflicht', hinweis: 'ab dem Spätsommer' },
          { taetigkeit: 'bluete', von: '05-A', bis: '07-E', art: 'info' },
        ],
      },
      {
        id: 'roter-sonnenhut', name: 'Roter Sonnenhut', typ: 'Staude', geprueft: true,
        zeitfenster: [
          { taetigkeit: 'vorziehen', von: '03-A', bis: '04-E', art: 'pflicht', hinweis: 'frühe Aussaaten blühen schon im ersten Jahr' },
          { taetigkeit: 'aussaeen', von: '04-A', bis: '06-E', art: 'pflicht', hinweis: 'direkt ins Beet, statt vorzuziehen' },
          { taetigkeit: 'auspflanzen', von: '05-M', bis: '05-E', art: 'pflicht', hinweis: 'ab Mitte Mai, wenn es frostfrei ist' },
          { taetigkeit: 'bluete', von: '07-A', bis: '09-E', art: 'info', hinweis: 'ab dem zweiten Jahr' },
        ],
      },
    ],
    saatgut: [
      {
        id: 'sg-riesenmohn', art: 'riesenmohn', sorte: 'Olympiafeuer', menge: 'ca. 50 Pflanzen', haltbar_bis: '01/2028', status: 'im_beutel',
        standort: 'sonnig', abstand: '40 × 50 cm', tiefe: '0–0,5 cm, Lichtkeimer', keimdauer: '14–21 Tage bei 18–22 °C', hoehe: '80–100 cm',
        hinweis: 'Mehrjährig, feuerrote Blüten für Beet und Vase. Zieht sich nach der Blüte ganz ein und treibt im Herbst wieder aus. Nicht zum Verzehr geeignet.',
      },
      {
        id: 'sg-sonnenhut', art: 'roter-sonnenhut', sorte: 'Clio', menge: 'ca. 25 Pflanzen', haltbar_bis: '01/2028', status: 'im_beutel',
        standort: 'sonnig, nährstoffreicher, nicht zu feuchter Boden', abstand: 'Reihen 50 cm, Pflanzen 40 cm', tiefe: '0,5–1 cm', keimdauer: '10–20 Tage bei 15–20 °C', hoehe: 'ca. 100 cm',
        hinweis: 'Mehrjährig und trockenheitsverträglich. Lange haltbare Blüten, gut für die Vase, für Bienen, Hummeln und Schmetterlinge.',
      },
    ],
  },
];

// Spielt alle noch fehlenden Nachträge in den Speicherstand ein
export function nachtragen(store) {
  store.nachtraege ||= [];
  const d = store.daten;
  for (const n of NACHTRAEGE) {
    if (store.nachtraege.includes(n.id)) continue;
    const ids = {};
    for (const art of n.arten) {
      const vorhanden = d.pflanzenarten.find((a) => a.id === art.id || a.name.toLowerCase() === art.name.toLowerCase());
      if (vorhanden) {
        ids[art.id] = vorhanden.id;
        if (!vorhanden.zeitfenster.length) vorhanden.zeitfenster = structuredClone(art.zeitfenster);
      } else {
        ids[art.id] = art.id;
        d.pflanzenarten.push(structuredClone(art));
      }
    }
    const neu = n.saatgut.filter((s) => !d.saatgut.some((x) => x.id === s.id)).map((s) => ({ ...s, art: ids[s.art] }));
    d.saatgut.unshift(...neu);
    store.nachtraege.push(n.id);
  }
}
