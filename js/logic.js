// Reine Logik ohne Oberfläche: Zeitfenster, Aufgaben, Blütezeiten.
// Zeitangaben haben das Format "MM-X": Monat plus A (Anfang, Tag 1-10),
// M (Mitte, 11-20) oder E (Ende, ab 21). Daraus wird ein "Slot" von 0 bis 35.

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const MON_KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const TEIL = ['Anfang', 'Mitte', 'Ende'];

export const TAETIGKEITEN = {
  vorbereiten: { label: 'Vorbereiten', icon: '🔨' },
  vorkeimen: { label: 'Vorkeimen', icon: '🥔' },
  vorziehen: { label: 'Vorziehen', icon: '🌱' },
  aussaeen: { label: 'Aussäen', icon: '🌾' },
  stecken: { label: 'Stecken', icon: '🧅' },
  pikieren: { label: 'Pikieren', icon: '🪴' },
  auspflanzen: { label: 'Auspflanzen', icon: '🌿' },
  anhaeufeln: { label: 'Anhäufeln', icon: '⛰️' },
  ausgeizen: { label: 'Ausgeizen', icon: '🍅' },
  duengen: { label: 'Düngen', icon: '🧪' },
  teilen: { label: 'Teilen', icon: '🪴' },
  schneiden: { label: 'Schneiden', icon: '✂️' },
  winterschutz: { label: 'Winterschutz', icon: '🧣' },
  ernten: { label: 'Ernten', icon: '🧺' },
  bluete: { label: 'Blüte', icon: '🌸' },
  sonstiges: { label: 'Sonstiges', icon: '📝' },
  pflege: { label: 'Pflege', icon: '🍃' },
};

// Selbst ergänzte Arten stehen als „eigen:Name“ direkt an der Aufgabe. Wird eine nirgends mehr benutzt, verschwindet sie aus der Auswahl.
export const EIGEN = 'eigen:';
export const eigeneArt = (name) => EIGEN + name.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim();
export const eigeneArten = (daten) => [...new Set([...daten.pflege.map((p) => p.taetigkeit), ...daten.pflanzenarten.flatMap((a) => a.zeitfenster.map((w) => w.taetigkeit))])]
  .filter((t) => t && t.startsWith(EIGEN)).sort((a, b) => a.localeCompare(b, 'de'));
export const reihenfolge = (daten) => [...Object.keys(TAETIGKEITEN), ...eigeneArten(daten)];

// Tätigkeiten, die für Saatgut im Beutel relevant sind (nicht Ernte, Schnitt usw.)
export const SAAT_TAETIGKEITEN = new Set(['vorbereiten', 'vorkeimen', 'vorziehen', 'aussaeen', 'stecken', 'pikieren', 'auspflanzen']);

export function parseSlot(s) {
  const [m, t] = s.split('-');
  return (parseInt(m, 10) - 1) * 3 + 'AME'.indexOf(t);
}

export function slotLabel(slot) {
  const s = ((slot % 36) + 36) % 36;
  return `${TEIL[s % 3]} ${MON_KURZ[Math.floor(s / 3)]}`;
}

export function fensterLabel(w) {
  return `${slotLabel(parseSlot(w.von))} bis ${slotLabel(parseSlot(w.bis))}`;
}

export function todaySlot(date) {
  const d = date.getDate();
  return date.getMonth() * 3 + (d <= 10 ? 0 : d <= 20 ? 1 : 2);
}

export function isActive(w, slot) {
  const v = parseSlot(w.von);
  const b = parseSlot(w.bis);
  return v <= b ? slot >= v && slot <= b : slot >= v || slot <= b;
}

// Wie viele Slots (je rund 10 Tage) bis das Fenster beginnt; 0 = beginnt jetzt
export function slotsUntilStart(w, slot) {
  return (parseSlot(w.von) - slot + 36) % 36;
}

// Wie viele Slots das Fenster noch läuft (nur für aktive Fenster sinnvoll)
export function slotsUntilEnd(w, slot) {
  return (parseSlot(w.bis) - slot + 36) % 36;
}

export function overlapsMonth(w, monthIdx) {
  for (let t = 0; t < 3; t++) if (isActive(w, monthIdx * 3 + t)) return true;
  return false;
}

// Jahr, in dem das aktuelle Auftreten des Fensters begann (wichtig bei Fenstern über den Jahreswechsel)
export function windowYear(w, date) {
  const wrap = parseSlot(w.von) > parseSlot(w.bis);
  return wrap && todaySlot(date) <= parseSlot(w.bis) ? date.getFullYear() - 1 : date.getFullYear();
}

export function taskKey(t, jahr) {
  return [t.quelleId, t.taetigkeit, t.von, jahr].join('|');
}

// Balken für die Blütenansicht: Liste von [startSlot, endSlot], bei Jahreswechsel zwei Teile
export function balken(w) {
  const v = parseSlot(w.von);
  const b = parseSlot(w.bis);
  return v <= b ? [[v, b]] : [[v, 35], [0, b]];
}

export function indexById(liste) {
  return Object.fromEntries(liste.map((x) => [x.id, x]));
}

// Erzeugt alle Aufgaben aus Gartenpflanzen, Saatgut und Pflege
export function buildTasks(daten) {
  const arten = indexById(daten.pflanzenarten);
  const tasks = [];
  for (const gp of daten.gartenpflanzen) {
    const art = arten[gp.art];
    if (!art) continue;
    for (const [i, w] of art.zeitfenster.entries()) {
      if (w.art === 'info') continue;
      tasks.push({ fensterIndex: i, quelle: 'garten', quelleId: gp.id, artId: art.id, name: art.name, taetigkeit: w.taetigkeit, art: w.art, von: w.von, bis: w.bis, hinweis: w.hinweis || '', bereich: gp.bereich });
    }
  }
  for (const sg of daten.saatgut) {
    const art = arten[sg.art];
    if (!art) continue;
    for (const [i, w] of art.zeitfenster.entries()) {
      if (w.art === 'info' || !SAAT_TAETIGKEITEN.has(w.taetigkeit)) continue;
      tasks.push({ fensterIndex: i, quelle: 'saatgut', quelleId: sg.id, artId: art.id, name: art.name, taetigkeit: w.taetigkeit, art: w.art, von: w.von, bis: w.bis, hinweis: w.hinweis || '', bereich: null });
    }
  }
  // Pflege und eigene Aufgaben (Pflicht oder optional, frei benennbar)
  for (const p of daten.pflege) {
    for (const [i, f] of p.fenster.entries()) {
      tasks.push({ fensterIndex: i, quelle: 'pflege', quelleId: p.id, artId: null, name: p.name, taetigkeit: p.taetigkeit || 'pflege', art: p.art || 'pflege', von: f.von, bis: f.bis, hinweis: p.hinweis || '', bereich: p.bereich || null });
    }
  }
  return tasks;
}

// Blütezeiten je Gartenpflanze
export function bluetenZeilen(daten) {
  const arten = indexById(daten.pflanzenarten);
  const zeilen = [];
  for (const gp of daten.gartenpflanzen) {
    const art = arten[gp.art];
    if (!art) continue;
    const fenster = art.zeitfenster.filter((w) => w.taetigkeit === 'bluete');
    if (fenster.length) zeilen.push({ id: gp.id, name: art.name, notiz: gp.notiz || '', fenster });
  }
  // nach Blühbeginn im Jahr sortieren (früheste Blüte zuerst)
  const beginn = (z) => Math.min(...z.fenster.map((w) => parseSlot(w.von)));
  return zeilen.sort((a, b) => beginn(a) - beginn(b) || a.name.localeCompare(b.name, 'de'));
}

// Monate (0-11), in denen keine Pflanze blüht
export function bluetenLuecken(zeilen) {
  const luecken = [];
  for (let m = 0; m < 12; m++) {
    const blueht = zeilen.some((z) => z.fenster.some((w) => overlapsMonth(w, m)));
    if (!blueht) luecken.push(m);
  }
  return luecken;
}

// Frühester Saatbeginn einer Art ab dem aktuellen Slot (für den Wunschzettel)
export function naechsteSaat(art, slot) {
  const kandidaten = art.zeitfenster.filter((w) => w.art !== 'info' && SAAT_TAETIGKEITEN.has(w.taetigkeit));
  if (!kandidaten.length) return null;
  kandidaten.sort((a, b) => slotsUntilStart(a, slot) - slotsUntilStart(b, slot));
  return kandidaten[0];
}

// ---------- Garten-Kategorien (von oben nach unten angezeigt) ----------

export const KATEGORIEN = [
  { id: 'pflanzen', titel: 'Pflanzen' },
  { id: 'baeume', titel: 'Bäume' },
  { id: 'nutzpflanzen', titel: 'Nutzpflanzen' },
];

const BAUM_ARTEN = new Set(['zierkirsche', 'flieder', 'apfel', 'holunder', 'walnuss']);
const NUTZ_TYPEN = new Set(['Obst', 'Gemüse']);

export function kategorieFuer(art) {
  if (BAUM_ARTEN.has(art.id) || art.typ === 'Baum' || art.typ === 'Obstbaum') return 'baeume';
  if (NUTZ_TYPEN.has(art.typ)) return 'nutzpflanzen';
  return 'pflanzen';
}

// Verschiebt eine Gartenpflanze innerhalb ihrer Kategorie auf eine neue Position
export function verschiebe(gartenpflanzen, kategorie, id, nachIndex) {
  const inKat = gartenpflanzen.filter((g) => g.kategorie === kategorie);
  const i = inKat.findIndex((g) => g.id === id);
  if (i < 0) return gartenpflanzen;
  const [x] = inKat.splice(i, 1);
  inKat.splice(nachIndex, 0, x);
  const bekannt = new Set(KATEGORIEN.map((k) => k.id));
  return [
    ...KATEGORIEN.flatMap((k) => (k.id === kategorie ? inKat : gartenpflanzen.filter((g) => g.kategorie === k.id))),
    ...gartenpflanzen.filter((g) => !bekannt.has(g.kategorie)),
  ];
}

// ---------- Kalender und Begrüßung ----------

// Monatsraster mit Wochenbeginn Montag: Anzahl leerer Felder vorn und Tage im Monat
export function monatsraster(jahr, monat) {
  return { offset: (new Date(jahr, monat, 1).getDay() + 6) % 7, tage: new Date(jahr, monat + 1, 0).getDate() };
}

export function datumKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function begruessung(date, name = '') {
  const h = date.getHours();
  const gruss = h < 5 ? 'Hallo' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Hallo';
  const n = String(name || '').trim();
  return n ? `${gruss}, ${n}` : gruss;
}

// ---------- Auswahllisten und Kennungen für die Eingabemasken ----------

export const SLOTS = Array.from({ length: 36 }, (_, i) => ({
  wert: `${String(Math.floor(i / 3) + 1).padStart(2, '0')}-${'AME'[i % 3]}`,
  label: slotLabel(i),
}));

export function slug(text) {
  return String(text).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'neu';
}

export function eindeutigeId(basis, liste) {
  const belegt = new Set(liste.map((x) => x.id));
  if (!belegt.has(basis)) return basis;
  let n = 2;
  while (belegt.has(`${basis}-${n}`)) n++;
  return `${basis}-${n}`;
}

// Jahreszeit nach Kalendermonat: Mär–Mai Frühling, Jun–Aug Sommer, Sep–Nov Herbst, sonst Winter
export function jahreszeit(date) {
  const m = date.getMonth();
  if (m >= 2 && m <= 4) return 'fruehling';
  if (m >= 5 && m <= 7) return 'sommer';
  if (m >= 8 && m <= 10) return 'herbst';
  return 'winter';
}

// Wann erscheint eine Aufgabe in der Monatsliste? Immer im frühestmöglichen Monat des Fensters;
// ist dieser vorbei und die Aufgabe noch im Fenster, rutscht sie in den aktuellen Monat.
// Ergebnis: Liste von { idx: Monate ab heute (0 = aktueller Monat), jahr: Startjahr des Fensters }
export function vorkommen(t, heute, horizont = 12) {
  const jetzt = heute.getFullYear() * 12 + heute.getMonth();
  const mv = Math.floor(parseSlot(t.von) / 3);
  const mb = Math.floor(parseSlot(t.bis) / 3);
  const wrap = parseSlot(t.von) > parseSlot(t.bis);
  const out = [];
  for (let y = heute.getFullYear() - 1; y <= heute.getFullYear() + 1; y++) {
    const start = y * 12 + mv;
    const ende = (wrap ? y + 1 : y) * 12 + mb;
    if (ende < jetzt) continue;
    const idx = Math.max(start, jetzt) - jetzt;
    if (idx < horizont) out.push({ idx, jahr: y });
  }
  return out;
}

// Schlüssel für „wichtig“ (gilt für die Aufgabe, nicht für ein einzelnes Jahr)
export function wichtigKey(t) {
  return [t.quelleId, t.taetigkeit, t.von].join('|');
}

// Haltbarkeit immer als MM/JJJJ. Steht auf der Packung nur ein Jahr, gilt sie bis Dezember. Unlesbares bleibt stehen.
const MONATSNAMEN = ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
export function haltbarText(wert) {
  const t = String(wert ?? '').trim().replace(/^(?:mindestens\s+)?(?:haltbar\s+)?bis\s+/i, '');
  const fertig = (monat, jahr) => `${String(monat).padStart(2, '0')}/${jahr.length === 2 ? `20${jahr}` : jahr}`;
  let m = t.match(/^(?:ende\s+)?(20\d\d)$/i);
  if (m) return fertig(12, m[1]);
  m = t.match(/^(?:\d{1,2}\.\s*)?(0?[1-9]|1[0-2])\s*[./ -]\s*(20\d\d|\d\d)$/);
  if (m) return fertig(Number(m[1]), m[2]);
  m = t.match(/^(20\d\d)-(0[1-9]|1[0-2])(?:-\d\d)?$/);
  if (m) return fertig(m[2], m[1]);
  m = t.match(/^(?:\d{1,2}\.\s*|ende\s+|mitte\s+|anfang\s+)?(\p{L}{3,})\.?\s*(20\d\d|\d\d)$/iu);
  const nr = m ? MONATSNAMEN.indexOf(m[1].toLowerCase().slice(0, 3).replace('mae', 'mär')) : -1;
  return nr >= 0 ? fertig(nr + 1, m[2]) : t || null;
}
export const haltbarOk = (wert) => !wert || /^(0[1-9]|1[0-2])\/20\d\d$/.test(wert);
