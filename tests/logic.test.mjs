import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseSlot, slotLabel, fensterLabel, todaySlot, isActive, slotsUntilStart,
  overlapsMonth, windowYear, buildTasks, bluetenZeilen, bluetenLuecken, naechsteSaat, indexById,
  KATEGORIEN, kategorieFuer, verschiebe, monatsraster, datumKey, begruessung,
} from '../js/logic.js';

const daten = JSON.parse(readFileSync(new URL('../data/startdaten.json', import.meta.url), 'utf8'));

test('Slots und Beschriftung', () => {
  assert.equal(parseSlot('01-A'), 0);
  assert.equal(parseSlot('03-M'), 7);
  assert.equal(parseSlot('12-E'), 35);
  assert.equal(slotLabel(7), 'Mitte Mär');
  assert.equal(slotLabel(-2), 'Mitte Dez');
  assert.equal(fensterLabel({ von: '05-M', bis: '07-A' }), 'Mitte Mai bis Anfang Jul');
});

test('Heutiger Slot', () => {
  assert.equal(todaySlot(new Date(2026, 11, 2)), 33);   // 2. Dezember = Anfang Dez
  assert.equal(todaySlot(new Date(2027, 4, 15)), 13);   // 15. Mai = Mitte Mai
  assert.equal(todaySlot(new Date(2027, 0, 31)), 2);    // 31. Januar = Ende Jan
});

test('Fenster über den Jahreswechsel', () => {
  const w = { von: '11-A', bis: '02-E' };
  assert.ok(isActive(w, parseSlot('12-M')));
  assert.ok(isActive(w, parseSlot('01-A')));
  assert.ok(isActive(w, parseSlot('02-E')));
  assert.ok(!isActive(w, parseSlot('03-A')));
  assert.ok(!isActive(w, parseSlot('10-E')));
  assert.equal(windowYear(w, new Date(2027, 0, 15)), 2026);
  assert.equal(windowYear(w, new Date(2026, 11, 15)), 2026);
});

test('Monatsüberschneidung', () => {
  const w = { von: '04-M', bis: '05-A' };
  assert.ok(overlapsMonth(w, 3));
  assert.ok(overlapsMonth(w, 4));
  assert.ok(!overlapsMonth(w, 5));
});

test('Startdaten sind konsistent', () => {
  const arten = indexById(daten.pflanzenarten);
  const bereiche = indexById(daten.bereiche);
  for (const k of ['gartenpflanzen', 'saatgut', 'wunschzettel']) {
    for (const x of daten[k]) assert.ok(arten[x.art], `${k}: unbekannte Art ${x.art}`);
  }
  for (const gp of daten.gartenpflanzen) if (gp.bereich) assert.ok(bereiche[gp.bereich], `unbekannter Bereich ${gp.bereich}`);
  for (const a of daten.pflanzenarten) {
    for (const w of a.zeitfenster) {
      assert.match(w.von, /^(0[1-9]|1[0-2])-[AME]$/, `${a.id} von`);
      assert.match(w.bis, /^(0[1-9]|1[0-2])-[AME]$/, `${a.id} bis`);
    }
  }
});

test('Aufgaben im Dezember 2026: nur Winterschutz offen, Januar-Schnitt kommt bald', () => {
  const slot = todaySlot(new Date(2026, 11, 2));
  const tasks = buildTasks(daten);
  const aktivPflicht = tasks.filter((t) => t.art === 'pflicht' && isActive(t, slot));
  assert.deepEqual(aktivPflicht.map((t) => `${t.name}:${t.taetigkeit}`), ['Pfingstrose:winterschutz']);
  const bald = tasks.filter((t) => t.art === 'pflicht' && !isActive(t, slot) && slotsUntilStart(t, slot) <= 4).map((t) => t.name);
  assert.ok(bald.includes('Apfelbaum') && bald.includes('Holunder'));
  const pflege = tasks.filter((t) => t.art === 'pflege' && isActive(t, slot)).map((t) => t.name);
  assert.deepEqual(pflege, ['Vögel füttern']);
});

test('Saatgut erzeugt nur Aussaat-Aufgaben, keine Ernte', () => {
  const tasks = buildTasks(daten).filter((t) => t.quelle === 'saatgut');
  assert.ok(tasks.length > 0);
  assert.ok(tasks.every((t) => t.taetigkeit !== 'ernten' && t.taetigkeit !== 'bluete'));
});

test('Blüten: Lücken im Winter, Mai ist belegt', () => {
  const zeilen = bluetenZeilen(daten);
  const luecken = bluetenLuecken(zeilen);
  assert.ok(luecken.includes(11) && luecken.includes(0) && luecken.includes(10));
  assert.ok(!luecken.includes(4));
});

test('Wunschzettel: nächste Aussaat', () => {
  const arten = indexById(daten.pflanzenarten);
  const slot = todaySlot(new Date(2026, 11, 2));
  assert.equal(naechsteSaat(arten.cocktailtomate, slot).taetigkeit, 'vorziehen');
  assert.equal(naechsteSaat(arten.knoblauch, slot).von, '02-A');
});

test('Monatsraster beginnt am Montag', () => {
  assert.deepEqual(monatsraster(2026, 11), { offset: 1, tage: 31 });  // 1. Dezember 2026 ist ein Dienstag
  assert.deepEqual(monatsraster(2027, 1), { offset: 0, tage: 28 });   // 1. Februar 2027 ist ein Montag
  assert.equal(datumKey(new Date(2026, 11, 2)), '2026-12-02');
});

test('Begrüßung nach Tageszeit und Name', () => {
  assert.equal(begruessung(new Date(2026, 11, 2, 9, 0)), 'Guten Morgen');
  assert.equal(begruessung(new Date(2026, 11, 2, 13, 0), '  Anna '), 'Guten Tag, Anna');
  assert.equal(begruessung(new Date(2026, 11, 2, 19, 0)), 'Guten Abend');
  assert.equal(begruessung(new Date(2026, 11, 2, 2, 0)), 'Hallo');
});

test('Kategorien in den Startdaten', () => {
  const arten = indexById(daten.pflanzenarten);
  const ids = new Set(KATEGORIEN.map((k) => k.id));
  for (const gp of daten.gartenpflanzen) {
    assert.ok(ids.has(gp.kategorie), `${gp.id}: Kategorie ${gp.kategorie}`);
    assert.equal(gp.kategorie, kategorieFuer(arten[gp.art]), gp.id);
  }
  assert.equal(kategorieFuer(arten.apfel), 'baeume');
  assert.equal(kategorieFuer(arten.erdbeere), 'nutzpflanzen');
  assert.equal(kategorieFuer(arten.rose), 'pflanzen');
});

test('Verschieben innerhalb einer Kategorie', () => {
  const liste = [
    { id: 'a', kategorie: 'pflanzen' }, { id: 'b', kategorie: 'baeume' },
    { id: 'c', kategorie: 'pflanzen' }, { id: 'd', kategorie: 'pflanzen' },
  ];
  const neu = verschiebe(liste, 'pflanzen', 'd', 0);
  assert.deepEqual(neu.filter((g) => g.kategorie === 'pflanzen').map((g) => g.id), ['d', 'a', 'c']);
  assert.deepEqual(neu.filter((g) => g.kategorie === 'baeume').map((g) => g.id), ['b']);
  assert.equal(neu.length, 4);
  assert.deepEqual(verschiebe(liste, 'pflanzen', 'zzz', 0), liste);
});

test('slug, eindeutigeId und SLOTS', async () => {
  const L = await import('../js/logic.js');
  assert.equal(L.slug('Grüner Spargel'), 'gruener-spargel');
  assert.equal(L.eindeutigeId('rose', [{ id: 'rose' }]), 'rose-2');
  assert.equal(L.SLOTS.length, 36);
  assert.equal(L.parseSlot(L.SLOTS[7].wert), 7);
});

test('eigene Pflicht-Aufgabe erscheint in buildTasks', async () => {
  const L = await import('../js/logic.js');
  const daten = { pflanzenarten: [], gartenpflanzen: [], saatgut: [], pflege: [{ id: 'pf-1', name: 'Kompost', art: 'pflicht', taetigkeit: 'sonstiges', fenster: [{ von: '04-A', bis: '04-E' }] }] };
  const t = L.buildTasks(daten).find((x) => x.name === 'Kompost');
  assert.equal(t.art, 'pflicht');
  assert.equal(t.taetigkeit, 'sonstiges');
});

test('kategorieFuer: Typ Baum', async () => {
  const L = await import('../js/logic.js');
  assert.equal(L.kategorieFuer({ id: 'x', typ: 'Baum' }), 'baeume');
});

test('jahreszeit nach Monat', async () => {
  const L = await import('../js/logic.js');
  assert.equal(L.jahreszeit(new Date(2026, 2, 1)), 'fruehling');
  assert.equal(L.jahreszeit(new Date(2026, 7, 31)), 'sommer');
  assert.equal(L.jahreszeit(new Date(2026, 10, 30)), 'herbst');
  assert.equal(L.jahreszeit(new Date(2026, 11, 2)), 'winter');
  assert.equal(L.jahreszeit(new Date(2027, 1, 28)), 'winter');
});

test('vorkommen: frühester Monat, danach aktueller Monat', async () => {
  const L = await import('../js/logic.js');
  const apfel = { von: '01-A', bis: '02-E' };
  // Dezember: erscheint im Januar (idx 1), nicht früher
  assert.deepEqual(L.vorkommen(apfel, new Date(2026, 11, 9)).map((v) => v.idx), [1]);
  // Januar: im aktuellen Monat
  assert.deepEqual(L.vorkommen(apfel, new Date(2027, 0, 15)).map((v) => v.idx), [0]);
  // Februar, nicht erledigt: rutscht in den Februar (aktueller Monat), nächstes Jahr im Januar 2028
  assert.deepEqual(L.vorkommen(apfel, new Date(2027, 1, 3)).map((v) => v.idx), [0, 11]);
  // März: nur noch das nächste Jahr (Januar 2028)
  assert.deepEqual(L.vorkommen(apfel, new Date(2027, 2, 3)).map((v) => v.idx), [10]);
  // Fenster über den Jahreswechsel, im Dezember aktiv
  const wrap = { von: '11-A', bis: '02-E' };
  const v = L.vorkommen(wrap, new Date(2026, 11, 9));
  assert.deepEqual(v.map((x) => [x.idx, x.jahr]), [[0, 2026], [11, 2027]]);
});

test('Wiki: Bilder, Anleitungen und Offline-Liste sind vollständig', async () => {
  const { PFLANZEN, ANLEITUNGEN, bildName } = await import('../js/wiki.js');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const arten = new Set(daten.pflanzenarten.map((a) => a.id));
  const { NACHTRAEGE } = await import('../js/nachtraege.js');
  for (const n of NACHTRAEGE) for (const a of n.arten) arten.add(a.id);
  for (const id of Object.keys(PFLANZEN)) assert.ok(arten.has(id), id);
  for (const gp of daten.gartenpflanzen) assert.ok(PFLANZEN[gp.art], gp.art);
  for (const w of Object.values(PFLANZEN)) if (w.anleitung) assert.ok(ANLEITUNGEN.some((a) => a.id === w.anleitung), w.anleitung);
  const bilder = [bildName('gibt-es-nicht'), ...Object.values(PFLANZEN).map((w) => w.bild), ...ANLEITUNGEN.map((a) => a.bild)].flatMap((b) => [`${b}.jpg`, `${b}.svg`]);
  for (const b of [...bilder, ...ANLEITUNGEN[0].schichten.map((s) => `${s[0]}.svg`)]) assert.ok(sw.includes(`'bilder/${b}'`), b);
  for (const [, datei] of sw.matchAll(/^ {2}'([^']+)',$/gm)) if (datei !== './') readFileSync(new URL(`../${datei}`, import.meta.url));
});

test('Samentütchen: Angaben aus dem Text lesen', async () => {
  const { liesTuete } = await import('../js/tuete.js');
  const arten = daten.pflanzenarten;
  const k = liesTuete('Bio Samen\nKürbis\nUchiki Kuri\nAussaat im Haus: Mitte April bis Anfang Mai. Auspflanzen ab Mitte Mai ins Freiland. Pflanzabstand: 100 x 100 cm. Saattiefe: 2-3 cm.\nKeimdauer: 8 - 14 Tage. Ernte: September bis Oktober.\nInhalt reicht für ca. 8 Pflanzen.\nHaltbar bis: 12/2028', arten);
  assert.deepEqual(k, {
    art: { id: 'kuerbis', name: 'Kürbis', typ: 'Gemüse' }, sorte: 'Uchiki Kuri', menge: 'ca. 8 Pflanzen', haltbar: '12/2028', abstand: '100 × 100 cm', tiefe: '2–3 cm', keimdauer: '8–14 Tage', standort: '', hoehe: '', hinweis: '',
    zeiten: { vorziehen: { von: '04-M', bis: '05-A' }, auspflanzen: { von: '05-M', bis: '05-E' }, ernten: { von: '09-A', bis: '10-E' } },
  });
  const r = liesTuete("Radieschen 'Cherry Belle'\nAussaat: März bis September direkt ins Freiland, 1 cm tief\nReihenabstand 15 cm, in der Reihe 5 cm\nErnte: IV-X\nGute Nachbarn: Bohnen, Salat\nMindestens keimfähig bis: 01.2029", arten);
  assert.equal(r.art.name, 'Radieschen');
  assert.equal(r.sorte, 'Cherry Belle');
  assert.equal(r.abstand, 'Reihen 15 cm, Pflanzen 5 cm');
  assert.equal(r.haltbar, '01/2029');
  assert.deepEqual(r.zeiten, { aussaeen: { von: '03-A', bis: '09-E' }, ernten: { von: '04-A', bis: '10-E' } });
  const b = liesTuete('Kapuzinerkresse\nAussaat März bis April im Haus, ab Mai ins Freie. Blüte Juli bis Oktober. Inhalt: 3 g', arten);
  assert.deepEqual(Object.keys(b.zeiten), ['vorziehen', 'aussaeen', 'bluete']);
  const t = liesTuete('Tomate Moneymaker\nVorkultur ab Februar bis Anfang April unter Glas. Pflanzung ins Freie nach den Eisheiligen ab Mitte Mai. Ernte Juli - Oktober', arten);
  assert.deepEqual(t.zeiten.auspflanzen, { von: '05-M', bis: '05-E' });
  assert.equal(liesTuete('', arten).art, null);
  assert.deepEqual(liesTuete('x 12 kjh', arten).zeiten, {});
});

// Zeilen, wie sie die Texterkennung aus Fotos zweier echter Tütchen liefert (gekürzt)
const z = (text, x0, y0, x1, y1, hoehe = y1 - y0) => ({ text, x0, y0, x1, y1, hoehe });

test('Samentütchen: Symbolspalte neben Fließtext', async () => {
  const { liesTuete, ordneZeilen } = await import('../js/tuete.js');
  const sonnenhut = liesTuete(ordneZeilen([[
    z('Echinacea purpurea', 590, 269, 916, 309, 32), z('Roter Sonnenhut', 405, 326, 1102, 400, 68), z("SPERLI's Clio", 646, 423, 863, 455, 30),
    z('Aussaaten blühen bereits im ersten Jahr. Roter Sonnenhut liebt einen nährstoffreichen, nicht zu feuch-', 153, 600, 1335, 630, 26),
    z('ten Boden in sonniger Lage. Ab Mitte Mai (frostfrei) ins Freiland verpflanzen.', 153, 637, 1050, 667, 26),
    z('Inhalt: ca. 25 Pflanzen', 173, 700, 471, 726), z('Vorkultur', 263, 749, 389, 776), z('MRZ-APR', 264, 789, 385, 813), z('talajt igenyel. Május közepétöl', 520, 814, 1013, 845),
    z('Direktsaat', 264, 854, 404, 881), z('APR-JUN', 262, 894, 378, 925), z('10-20 Tage', 262, 962, 411, 992), z('15-20 °C', 261, 999, 373, 1024),
    z('Saattiefe', 260, 1064, 385, 1092), z('0,5-1 cm', 260, 1106, 376, 1135), z('Reihe 50 cm', 261, 1171, 433, 1199), z('Pflanze 40 cm', 260, 1210, 459, 1238),
    z('JUL-SEP', 257, 1281, 358, 1313), z('ab 2. Jahr', 260, 1317, 392, 1352),
    z('Haltbar bis:', 146, 1818, 301, 1847), z('Jan.2028', 490, 1806, 627, 1846), z('Abgefüllt WJ:', 145, 1879, 332, 1913), z('2024/2025', 489, 1868, 644, 1907),
  ]]), daten.pflanzenarten);
  assert.deepEqual(sonnenhut, {
    art: { id: null, name: 'Roter Sonnenhut', typ: 'Blume' }, sorte: 'Clio', menge: 'ca. 25 Pflanzen', haltbar: '01/2028', abstand: 'Reihen 50 cm, Pflanzen 40 cm', tiefe: '0,5–1 cm',
    keimdauer: '10–20 Tage bei 15–20 °C', standort: 'sonnig', hoehe: '', hinweis: '',
    zeiten: { auspflanzen: { von: '05-M', bis: '05-E' }, vorziehen: { von: '03-A', bis: '04-E' }, aussaeen: { von: '04-A', bis: '06-E' }, bluete: { von: '07-A', bis: '09-E' } },
  });
});

test('Nachträge werden genau einmal übernommen', async () => {
  const { nachtragen, NACHTRAEGE } = await import('../js/nachtraege.js');
  const store = { daten: structuredClone(daten) };
  const vorher = store.daten.saatgut.length;
  nachtragen(store);
  assert.equal(store.daten.saatgut.length, vorher + 2);
  for (const s of store.daten.saatgut) assert.ok(store.daten.pflanzenarten.some((a) => a.id === s.art));
  store.daten.saatgut = store.daten.saatgut.filter((s) => s.id !== 'sg-riesenmohn');
  nachtragen(store);
  assert.equal(store.daten.saatgut.length, vorher + 1);
  assert.equal(store.nachtraege.length, NACHTRAEGE.length);
});
