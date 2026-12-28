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
  const bilder = [bildName('gibt-es-nicht'), ...Object.values(PFLANZEN).map((w) => w.bild), ...ANLEITUNGEN.map((a) => a.bild)].flatMap((b) => [`${b}.jpg`, b.endsWith('2') ? `${b}-gross.jpg` : `${b}.svg`]);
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
  assert.equal(store.daten.saatgut.length, vorher + 3);
  for (const s of store.daten.saatgut) assert.ok(store.daten.pflanzenarten.some((a) => a.id === s.art));
  store.daten.saatgut = store.daten.saatgut.filter((s) => s.id !== 'sg-riesenmohn');
  nachtragen(store);
  assert.equal(store.daten.saatgut.length, vorher + 2);
  assert.equal(store.nachtraege.length, NACHTRAEGE.length);
});

test('Samentütchen: verschiedene Schreibweisen', async () => {
  const { liesTuete } = await import('../js/tuete.js');
  const zeiten = (t) => Object.fromEntries(Object.entries(liesTuete(t).zeiten).map(([k, v]) => [k, `${v.von} ${v.bis}`]));
  const beides = { vorziehen: '03-A 04-E', aussaeen: '05-A 06-E' };
  assert.deepEqual(zeiten('Innenaussaat: März-April\nFreilandaussaat: Mai-Juni'), beides);
  assert.deepEqual(zeiten('Aussaat Haus März-April\nAussaat Freiland Mai-Juni'), beides);
  assert.deepEqual(zeiten('Aussaat innen: III-IV\nAussaat außen: V-VI'), beides);
  assert.deepEqual(zeiten('Vorkultur 3-4\nAussaat 5-6'), beides);
  const haltbar = { 'Keimfähig bis Ende 2027': '2027', 'MHD 12/27': '12/2027', 'Mind. haltbar bis: 31.12.2027': '12/2027', 'Verwendbar bis\n06/2028': '06/2028', 'Haltbar bis Ende: Dez 27': '12/2027', 'Abgefüllt Saison 2024/2025, haltbar bis Jan.2028': '01/2028', 'lange haltbare Blüten, Höhe 100 cm': '' };
  for (const [text, soll] of Object.entries(haltbar)) assert.equal(liesTuete(text).haltbar, soll, text);
  assert.equal(liesTuete('Sonne bis Halbschatten').standort, 'sonnig bis halbschattig');
  assert.equal(liesTuete('Volle Sonne').standort, 'sonnig');
});

test('Nachtrag ergänzt einen selbst gescannten Eintrag', async () => {
  const { nachtragen } = await import('../js/nachtraege.js');
  const store = { daten: structuredClone(daten) };
  store.daten.pflanzenarten.push({ id: 'ringelblume', name: 'Ringelblume', typ: 'Blume', geprueft: false, zeitfenster: [] });
  store.daten.saatgut.push({ id: 'sg-x', art: 'ringelblume', sorte: 'Pink Surprise', menge: null, haltbar_bis: null, abstand: '30 × 1 cm', tiefe: '2 cm', fotos: ['f1'], status: 'im_beutel' });
  nachtragen(store);
  const treffer = store.daten.saatgut.filter((s) => s.art === 'ringelblume');
  assert.equal(treffer.length, 1);
  assert.deepEqual([treffer[0].id, treffer[0].haltbar_bis, treffer[0].abstand, treffer[0].tiefe, treffer[0].fotos.length], ['sg-x', '12/2029', 'Reihen 30 cm, Pflanzen 23 cm', '2 cm', 1]);
  assert.equal(store.daten.pflanzenarten.find((a) => a.id === 'ringelblume').zeitfenster.length, 4);
});

test('Samentütchen: Aussaathinweise, Abstände und zwei Zeiträume', async () => {
  const { liesTuete } = await import('../js/tuete.js');
  const r = liesTuete('RINGELBLUME PINK SURPRISE\n\nInnenaussaat: März bis April, August bis September\nFreilandaussaat: April bis Mai\nBlüte: Mai bis September\n\nHaltbar bis 12/2029\nInhalt: ca. 100 Korn\n\nAUSSAATHINWEISE: Ins Freiland im Frühjahr aussäen. In Reihen im Abstand von 30cm,\n1cm tief in Aussaaterde säen. Die Keimlinge bis auf einen Abstand von 23cm\nausdünnen. Die Pflanzen lieben sonnige oder habschattige Standorte.\nAuf unserer Internetseite: www.beispiel.com\nerhalten Sie Rezepte.');
  assert.deepEqual(r.zeiten, { vorziehen: { von: '03-A', bis: '04-E', zweite: { von: '08-A', bis: '09-E' } }, aussaeen: { von: '04-A', bis: '05-E' }, bluete: { von: '05-A', bis: '09-E' } });
  assert.deepEqual([r.abstand, r.tiefe, r.menge, r.haltbar, r.standort], ['Reihen 30 cm, Pflanzen 23 cm', '1 cm', 'ca. 100 Korn', '12/2029', 'sonnig bis halbschattig']);
  assert.ok(r.hinweis.startsWith('Ins Freiland') && r.hinweis.endsWith('Standorte.'));
});

test('Monatsdiagramm: Balken nach Legende', async () => {
  const { leseDiagramm, diagrammText } = await import('../js/diagramm.js');
  const [width, height] = [800, 260];
  const data = new Uint8ClampedArray(width * height * 4).fill(245);
  const kasten = (x0, y0, x1, y1, f) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set(f, (y * width + x) * 4); };
  // Kopfzeile: zwölf Zeichen, M breiter als J
  [8, 10, 18, 14, 18, 8, 8, 14, 11, 15, 14, 13].forEach((b, i) => kasten(Math.round(80 + 55 * i - b / 2), 30, Math.round(80 + 55 * i + b / 2), 50, [40, 40, 40]));
  const spalte = (m) => Math.round(52.5 + 55 * m);
  kasten(spalte(2), 70, spalte(4), 88, [150, 170, 30]); kasten(spalte(7), 70, spalte(9), 88, [150, 170, 30]); kasten(spalte(4), 95, spalte(9), 113, [230, 120, 20]);
  kasten(60, 150, 78, 168, [150, 170, 30]); kasten(400, 150, 418, 168, [230, 120, 20]);
  const zeile = (text, x0) => ({ text, hoehe: 18, x0, x1: x0 + 150, y0: 150, y1: 168, worte: [{ text, bbox: { x0, x1: x0 + 150, y0: 150, y1: 168 } }] });
  const liste = leseDiagramm({ data, width, height }, [zeile('Innenaussaat', 84), zeile('Blüte', 424)]);
  assert.equal(diagrammText(liste), 'Innenaussaat: März bis April, August bis September\nBlüte: Mai bis September');
  assert.deepEqual(leseDiagramm({ data: new Uint8ClampedArray(width * height * 4).fill(200), width, height }, [zeile('Blüte', 424)]), []);
});

test('Wetter: Frostnächte und Hinweise', async () => {
  const w = await import('../js/wetter.js');
  const zeiten = Array.from({ length: 7 * 24 }, (_, i) => new Date(Date.UTC(2027, 3, 20, i)).toISOString().slice(0, 16));
  const temp = zeiten.map((z) => (z.startsWith('2027-04-21T05') ? -2.4 : z.startsWith('2027-04-23T04') ? 2.6 : z.startsWith('2027-04-24T14') ? -9 : 8));
  const tage = [...new Set(zeiten.map((z) => z.slice(0, 10)))];
  const json = {
    utc_offset_seconds: 7200, current: { temperature_2m: 9.6, weather_code: 61, is_day: 1 },
    hourly: { time: zeiten, temperature_2m: temp, precipitation_probability: temp.map(() => 10), weather_code: temp.map(() => 3), is_day: temp.map(() => 1) },
    daily: { time: tage, weather_code: tage.map(() => 3), temperature_2m_max: tage.map(() => 12), temperature_2m_min: tage.map(() => -2), precipitation_sum: tage.map(() => 0), precipitation_probability_max: tage.map(() => 10) },
  };
  const jetzt = Date.UTC(2027, 3, 20, 12);   // 14 Uhr am Ort
  const wetter = w.wetterLesen(json, jetzt);
  assert.equal(w.kommendes(wetter, jetzt).nun, '2027-04-20T14');
  assert.deepEqual(w.frostnaechte(wetter, jetzt).map(w.frostText), ['Frost heute Nacht, bis −2°', 'Bodenfrost möglich in der Nacht auf Freitag, bis 3°']);
  // eine Stunde nach Mitternacht heißt dieselbe Nacht „heute früh“, danach ist sie vorbei
  assert.equal(w.frostnaechte(wetter, jetzt + 11 * 3600000)[0].wann, 'heute früh');
  assert.equal(w.frostnaechte(wetter, jetzt + 24 * 3600000)[0].stufe, 'boden');
  assert.equal(w.kommendes(wetter, jetzt + 24 * 3600000).tage.length, 6);
  assert.deepEqual(w.frostTipps(daten, -2.4, new Date(2027, 3, 25)).map((t) => t.titel), ['Blüten in Gefahr']);
  assert.match(w.frostTipps(daten, -6, new Date(2027, 0, 5))[0].text, /Rose, Pfingstrose/);
  assert.ok(w.frostTipps(daten, 2, new Date(2027, 4, 15)).some((t) => /Kürbis/.test(t.text)));
  assert.equal(w.grad(-0.3), '0°');
  assert.throws(() => w.wetterLesen({ error: true }));
  assert.ok(!w.wetterUrl({ lat: 50.123456, lon: 8.7 }).includes('123456'));
});

test('Eigene Arten, Zeitfenster einzeln und Fotolage', async () => {
  const { eigeneArt, eigeneArten, reihenfolge } = await import('../js/logic.js');
  const b = await import('../js/bilder.js');
  const d = structuredClone(daten);
  assert.equal(eigeneArt('  Mul|chen '), 'eigen:Mul chen');
  assert.deepEqual(eigeneArten(d), []);
  d.pflege.push({ id: 'x', name: 'x', art: 'pflege', taetigkeit: 'eigen:Mulchen', fenster: [{ von: '03-A', bis: '03-E' }] });
  assert.equal(reihenfolge(d).at(-1), 'eigen:Mulchen');
  const rasen = buildTasks(d, new Date(2027, 0, 5)).filter((t) => t.quelleId === 'rasen-duengen');
  assert.deepEqual([...new Set(rasen.map((t) => t.fensterIndex))].sort(), [0, 1]);
  // Querformat im Quadrat: seitlich verschiebbar, in der Höhe ohne Spielraum, nie über den Rand
  assert.deepEqual(b.verschoben(b.MITTIG, -50, 30, 800, 400, 200), { x: 75, y: 50, z: 1 });
  assert.equal(b.verschoben(b.MITTIG, -900, 0, 800, 400, 200).x, 100);
});

test('Haltbarkeit einheitlich als Monat und Jahr', async () => {
  const { haltbarText, haltbarOk } = await import('../js/logic.js');
  const faelle = { '2028': '12/2028', '12/29': '12/2029', '1/2028': '01/2028', '31.12.2027': '12/2027', 'Dez. 2029': '12/2029', 'Ende 2027': '12/2027', 'März 2030': '03/2030', 'bis 06.2028': '06/2028', '2029-05': '05/2029', '01/2028': '01/2028' };
  for (const [ein, aus] of Object.entries(faelle)) assert.equal(haltbarText(ein), aus, ein);
  assert.equal(haltbarText('  '), null);
  assert.equal(haltbarText(null), null);
  assert.equal(haltbarText('unklar'), 'unklar');
  assert.ok(haltbarOk(null) && haltbarOk('12/2029') && !haltbarOk('unklar') && !haltbarOk('13/2029'));
});

test('Typ aus dem Namen, Stempel ohne Beschriftung', async () => {
  const { typVon, liesTuete } = await import('../js/tuete.js');
  assert.deepEqual(['Kirsch-Tomate', 'Cocktailtomaten', 'Roter Sonnenhut', 'Basilikum', 'Unbekannt'].map(typVon), ['Gemüse', 'Gemüse', 'Blume', 'Kraut', '']);
  const jahr = new Date().getFullYear() + 3;
  const r = liesTuete(`Kirsch-Tomate\nCrokini, F1\n\nInhalt reicht für:\nca. S Pflanzen\n\nabgefüllt: Wirtschaftsjahr 2024/2025\nJan ${jahr} P1H\nhaltbar bis:`);
  assert.deepEqual([r.haltbar, r.menge, r.sorte], [`01/${jahr}`, 'ca. 5 Pflanzen', 'Crokini']);
  assert.equal(liesTuete('Dill\nabgefüllt: Jan 2024').haltbar, '');
  // Beschriftung „Ernte“ nicht lesbar: „Aussaattiefe“ davor macht daraus keine Aussaat
  const z = liesTuete('Kirsch-Tomate\n\nVorkultur\nFebruar bis\nApril\nAussaattiefe\n0,5-1 cm\nStandorte\nsonnig\n7-14 Tage\nJuli bis\nOktober').zeiten;
  assert.deepEqual(z, { vorziehen: { von: '02-A', bis: '04-E' }, ernten: { von: '07-A', bis: '10-E' } });
});

test('Zehn Jahreszeiten im Garten', async () => {
  const j = await import('../js/jahreszeiten.js');
  const { TAETIGKEITEN } = await import('../js/logic.js');
  const tage = Object.fromEntries(j.JAHRESZEITEN.map((z) => [z.id, j.dauer(z)]));
  assert.deepEqual(Object.values(tage), [38, 35, 30, 23, 45, 23, 25, 40, 21, 85]);
  assert.equal(Object.values(tage).reduce((a, b) => a + b), 365);
  const am = (m, t) => j.jahreszeitAm(new Date(2028, m - 1, t)).id;
  assert.deepEqual([am(1, 1), am(2, 15), am(2, 16), am(2, 29), am(3, 25), am(3, 26), am(12, 31)], ['winterruhe', 'winterruhe', 'vorfruehling', 'vorfruehling', 'vorfruehling', 'erstfruehling', 'winterruhe']);
  assert.deepEqual([j.naechsteJahreszeit(new Date(2026, 11, 28)).tage, j.naechsteJahreszeit(new Date(2027, 1, 15)).tage], [50, 1]);
  assert.deepEqual(j.zeitraum(j.JAHRESZEITEN[0]), { von: '02-M', bis: '03-E' });
  assert.deepEqual(j.jahreszeitenIm(1).map((z) => z.name), ['Winterliche Ruhezeit', 'Vorfrühling']);
  for (const z of j.JAHRESZEITEN) for (const a of z.aufgaben || []) assert.ok(a.name && a.hinweis && TAETIGKEITEN[a.taetigkeit], a.name);
});
