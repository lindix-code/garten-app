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
  pflege: { label: 'Pflege', icon: '🍃' },
};
export const REIHENFOLGE = Object.keys(TAETIGKEITEN);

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
    for (const w of art.zeitfenster) {
      if (w.art === 'info') continue;
      tasks.push({ quelle: 'garten', quelleId: gp.id, artId: art.id, name: art.name, taetigkeit: w.taetigkeit, art: w.art, von: w.von, bis: w.bis, hinweis: w.hinweis || '', bereich: gp.bereich });
    }
  }
  for (const sg of daten.saatgut) {
    const art = arten[sg.art];
    if (!art) continue;
    for (const w of art.zeitfenster) {
      if (w.art !== 'pflicht' || !SAAT_TAETIGKEITEN.has(w.taetigkeit)) continue;
      tasks.push({ quelle: 'saatgut', quelleId: sg.id, artId: art.id, name: art.name, taetigkeit: w.taetigkeit, art: 'pflicht', von: w.von, bis: w.bis, hinweis: w.hinweis || '', bereich: null });
    }
  }
  for (const p of daten.pflege) {
    for (const f of p.fenster) {
      tasks.push({ quelle: 'pflege', quelleId: p.id, artId: null, name: p.name, taetigkeit: 'pflege', art: 'pflege', von: f.von, bis: f.bis, hinweis: '', bereich: p.bereich });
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
  return zeilen;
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
  const kandidaten = art.zeitfenster.filter((w) => w.art === 'pflicht' && SAAT_TAETIGKEITEN.has(w.taetigkeit));
  if (!kandidaten.length) return null;
  kandidaten.sort((a, b) => slotsUntilStart(a, slot) - slotsUntilStart(b, slot));
  return kandidaten[0];
}
