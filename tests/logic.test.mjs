import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseSlot, slotLabel, fensterLabel, todaySlot, isActive, slotsUntilStart,
  overlapsMonth, windowYear, buildTasks, bluetenZeilen, bluetenLuecken, naechsteSaat, indexById,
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
