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
  {
    id: 'tuetchen-ringelblume-2026-12-28',
    arten: [
      {
        id: 'ringelblume', name: 'Ringelblume', typ: 'Blume', geprueft: true,
        zeitfenster: [
          { taetigkeit: 'vorziehen', von: '03-A', bis: '04-E', art: 'pflicht', hinweis: 'unter Glas' },
          { taetigkeit: 'vorziehen', von: '08-A', bis: '09-E', art: 'pflicht', hinweis: 'zum Überwintern, für Blüten im Topf im Winter und frühen Frühjahr' },
          { taetigkeit: 'aussaeen', von: '04-A', bis: '05-E', art: 'pflicht', hinweis: 'direkt an den Blütenstandort' },
          { taetigkeit: 'bluete', von: '05-A', bis: '09-E', art: 'info' },
        ],
      },
    ],
    saatgut: [
      {
        id: 'sg-ringelblume', art: 'ringelblume', sorte: 'Pink Surprise', menge: 'ca. 100 Korn', haltbar_bis: '12/2029', status: 'im_beutel',
        ersetzt: { abstand: '30 × 1 cm' },   // so las Version 0.14.0 dieses Tütchen
        standort: 'volle Sonne, auch Halbschatten', abstand: 'Reihen 30 cm, Pflanzen 23 cm', tiefe: '1 cm', keimdauer: '5–10 Tage bei 18–23 °C', hoehe: '45–60 cm',
        hinweis: 'Im Frühjahr ins Freiland an den Blütenstandort säen, zum Überwintern im Spätsommer oder Anfang Herbst. In Reihen mit 30 cm Abstand 1 cm tief in fein geharkte Aussaaterde säen und die Keimlinge auf 23 cm ausdünnen. Die Pflanzen gedeihen auch auf sehr trockenen, nährstoffarmen Böden. Sollen sie als Topfpflanzen im Winter oder zu Beginn des Frühjahrs blühen, im Spätsommer oder zum Herbstanfang in einem kühlen Gewächshaus oder Wintergarten aussäen.',
      },
    ],
  },
];

const gleicheSorte = (a, b) => {
  const [x, y] = [a, b].map((s) => (s || '').toLowerCase().trim());
  return !x || x.startsWith(y) || y.startsWith(x);
};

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
        const bekannt = new Set(vorhanden.zeitfenster.map((w) => w.taetigkeit));
        vorhanden.zeitfenster.push(...structuredClone(art.zeitfenster.filter((w) => !bekannt.has(w.taetigkeit))));
      } else {
        ids[art.id] = art.id;
        d.pflanzenarten.push(structuredClone(art));
      }
    }
    for (const { ersetzt = {}, ...s } of n.saatgut) {
      if (d.saatgut.some((x) => x.id === s.id)) continue;
      // Schon selbst gescannt: denselben Eintrag ergänzen statt ihn doppelt anzulegen
      const selbst = d.saatgut.find((x) => x.art === ids[s.art] && gleicheSorte(x.sorte, s.sorte));
      if (selbst) {
        for (const [k, wert] of Object.entries(s)) if (!selbst[k] || selbst[k] === ersetzt[k]) selbst[k] = wert;
      } else d.saatgut.unshift({ ...s, art: ids[s.art] });
    }
    store.nachtraege.push(n.id);
  }
}
