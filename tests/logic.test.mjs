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
  for (const id of Object.keys(PFLANZEN)) assert.ok(arten.has(id), id);
  for (const gp of daten.gartenpflanzen) assert.ok(PFLANZEN[gp.art], gp.art);
  for (const w of Object.values(PFLANZEN)) if (w.anleitung) assert.ok(ANLEITUNGEN.some((a) => a.id === w.anleitung), w.anleitung);
  const bilder = [bildName('gibt-es-nicht'), ...Object.values(PFLANZEN).map((w) => w.bild), ...ANLEITUNGEN.map((a) => a.bild)].flatMap((b) => [`${b}.jpg`, `${b}.svg`]);
  for (const b of [...bilder, ...ANLEITUNGEN[0].schichten.map((s) => `${s[0]}.svg`)]) assert.ok(sw.includes(`'bilder/${b}'`), b);
  for (const [, datei] of sw.matchAll(/^ {2}'([^']+)',$/gm)) if (datei !== './') readFileSync(new URL(`../${datei}`, import.meta.url));
});
