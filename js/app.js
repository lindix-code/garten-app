import {
  MONATE, MON_KURZ, TAETIGKEITEN, SLOTS, REIHENFOLGE,
  slotLabel, fensterLabel, todaySlot, isActive,
  overlapsMonth, windowYear, taskKey, balken, indexById, buildTasks, parseSlot,
  bluetenZeilen, bluetenLuecken, naechsteSaat,
  vorkommen, wichtigKey, KATEGORIEN, kategorieFuer, verschiebe, monatsraster, datumKey, begruessung, slug, eindeutigeId, jahreszeit,
} from './logic.js';
import { fotoSpeichern, fotoLesen, fotoLoeschen, alleFotoIds, verkleinern, alsDataUrl, ausDataUrl } from './fotos.js';
import { deko, themeFarbe } from './deko.js';
import { esc, feldHtml, lesen, sichtbarkeit, oeffnen, schliessen } from './formular.js';

const APP_VERSION = '0.12.0';
const KEY = 'garten-app-v1';
const STATUS = { im_beutel: 'Im Beutel', vorgezogen: 'Vorgezogen', ausgepflanzt: 'Ausgepflanzt' };
const TABS = ['kalender', 'aufgaben', 'bluehen', 'garten', 'saatbeutel', 'profil'];
const SAAT = ['vorbereiten', 'vorkeimen', 'vorziehen', 'aussaeen', 'stecken', 'pikieren', 'auspflanzen'];
const TYPEN = ['Zwiebelblume', 'Staude', 'Blume', 'Strauch', 'Baum', 'Obstbaum', 'Obst', 'Gemüse', 'Kraut', 'Sonstiges'].map((t) => ({ wert: t, label: t }));

let store;                       // { daten, erledigt, profil, tagebuch }
let tab = sessionStorage.getItem('tab');
if (!TABS.includes(tab)) tab = 'kalender';
const start0 = new Date();
let kalMonat = start0.getMonth();
let kalJahr = start0.getFullYear();
let kalTag = new Date(start0.getFullYear(), start0.getMonth(), start0.getDate(), 12);
const offeneMonate = new Set([start0.getMonth()]);   // aufgeklappte Monate im Reiter Aufgaben
const entwurf = { id: null, titel: '', text: '', fotos: [] };   // neuer Eintrag, bleibt beim Schließen erhalten
let eintragForm = null;          // offener Bogen: entwurf oder Kopie eines vorhandenen Eintrags
const FEED_SCHRITT = 10;
let feedMax = FEED_SCHRITT;      // so viele Tagebucheinträge werden angezeigt
let aufMonat = 0;                // 0 = aktueller Monat, 1 = nächster …
let erledigteZeigen = false;
let optionalOffen = false;
let viewer = null;               // { liste: [{id, datum, titel}], i }
let aktivesForm = null;
let artEditId = null;
const viewUrls = [];
const sheetUrls = [];

const $view = document.getElementById('view');
const $titel = document.getElementById('titel');
const $untertitel = document.getElementById('untertitel');
const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');

// ---------- Daten ----------

function migrieren() {
  store.erledigt ||= {};
  store.profil ||= { name: '' };
  store.tagebuch ||= [];
  store.wichtig ||= {};
  store.uebersprungen ||= {};
  const d = store.daten;
  d.wunschzettel ||= [];
  d.projekte ||= [];
  d.pflege ||= [];
  d.saatgut ||= [];
  const arten = indexById(d.pflanzenarten);
  for (const gp of d.gartenpflanzen) {
    if (!gp.kategorie && arten[gp.art]) gp.kategorie = kategorieFuer(arten[gp.art]);
  }
}

async function laden() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { store = JSON.parse(raw); migrieren(); speichern(); return; }
  } catch (e) { /* kaputte Daten: neu laden */ }
  const res = await fetch('data/startdaten.json');
  store = { daten: await res.json(), erledigt: {}, profil: { name: '' }, tagebuch: [] };
  migrieren();
  speichern();
}

function speichern() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { alert('Speichern hat nicht geklappt. Ist der Speicher des Geräts voll?'); }
}

// ---------- Helfer ----------

const zufall = () => Math.random().toString(36).slice(2, 8);
function tl(taetigkeit) { return TAETIGKEITEN[taetigkeit] || { label: taetigkeit, icon: '🌱' }; }
const artVon = (id) => store.daten.pflanzenarten.find((a) => a.id === id);
function liste(items) { return items.length ? `<ul class="liste">${items.join('')}</ul>` : ''; }
const optionen = (paare) => paare.map(([wert, label]) => ({ wert, label }));
const bereichOptionen = () => [{ wert: '', label: 'Kein Bereich' }, ...store.daten.bereiche.map((b) => ({ wert: b.id, label: b.name }))];
const kategorieOptionen = (mitAuto) => [...(mitAuto ? [{ wert: '', label: 'Automatisch' }] : []), ...KATEGORIEN.map((k) => ({ wert: k.id, label: k.titel }))];
const zahlOderNull = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };

// ---------- Fotos anzeigen ----------

async function fotosLaden(root, urls) {
  for (const img of root.querySelectorAll('img[data-foto]:not([src])')) {
    try {
      const blob = await fotoLesen(img.dataset.foto);
      if (!blob) { (img.closest('.fotoblock') || img).remove(); continue; }
      const url = URL.createObjectURL(blob);
      urls.push(url);
      img.src = url;
    } catch (e) { /* Foto nicht lesbar */ }
  }
}

async function fotosHinzufuegen(dateien) {
  const form = eintragForm;
  if (!form) return;
  for (const datei of dateien) {
    try {
      const blob = await verkleinern(datei);
      const id = `f-${Date.now().toString(36)}${zufall()}`;
      await fotoSpeichern(id, blob);
      form.fotos.push(id);
    } catch (e) {
      alert('Ein Foto konnte nicht verarbeitet werden.');
    }
  }
  if (eintragForm === form) zeigeEintragForm();
}

async function verwaisteFotosLoeschen() {
  try {
    const benutzt = new Set(store.tagebuch.flatMap((e) => e.fotos || []));
    for (const id of await alleFotoIds()) if (!benutzt.has(id)) await fotoLoeschen(id);
  } catch (e) { /* ohne Fotospeicher weitermachen */ }
}

// ---------- Ansicht: Gartentagebuch (Startseite) ----------

const STIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

function galerie(ids) {
  if (!ids || !ids.length) return '';
  const mehrere = ids.length > 1;
  return `<div class="tb-fotos"><div class="galerie${mehrere ? ' mehrere' : ''}">${ids.map((id) => `<img data-foto="${esc(id)}" data-action="foto-gross" data-id="${esc(id)}" alt="Foto">`).join('')}</div>${mehrere ? `<span class="zaehler">1 von ${ids.length}</span>` : ''}</div>`;
}

function langesDatum(key) {
  const d = new Date(`${key}T12:00:00`);
  const jahr = d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {};
  return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', ...jahr });
}

function eintragKarte(e) {
  const erstellt = new Date(e.erstellt);
  const zeit = datumKey(erstellt) === e.datum
    ? `${erstellt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`
    : 'nachgetragen';
  if (e.auto) {
    return `<li class="tb-auto"><span class="haken-klein"></span><div class="eintrag-text">${esc(e.text)}<span class="meta">${esc(langesDatum(e.datum))}</span></div>
      <button class="stift" data-action="eintrag-loeschen" data-id="${esc(e.id)}" aria-label="Eintrag löschen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></li>`;
  }
  return `<li class="tb-eintrag">${galerie(e.fotos)}
    <div class="tb-text"><div class="tb-kopf"><p class="meta">${esc(langesDatum(e.datum))} · ${zeit}</p>
      <button class="stift" data-action="eintrag-edit" data-id="${esc(e.id)}" aria-label="Eintrag bearbeiten">${STIFT}</button></div>
      ${e.titel ? `<h3 class="eintrag-titel">${esc(e.titel)}</h3>` : ''}${e.text ? `<div class="eintrag-text">${esc(e.text)}</div>` : ''}</div></li>`;
}

function viewKalender() {
  const heuteKey = datumKey(new Date());
  const gewaehltKey = datumKey(kalTag);
  const mitEintrag = new Set(store.tagebuch.map((e) => e.datum));
  const wochentage = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<span>${w}</span>`).join('');
  const { offset, tage } = monatsraster(kalJahr, kalMonat);
  let zellen = '<span class="leerzelle"></span>'.repeat(offset);
  for (let tag = 1; tag <= tage; tag++) {
    const d = new Date(kalJahr, kalMonat, tag, 12);
    const key = datumKey(d);
    const voll = mitEintrag.has(key);
    const klassen = ['tag', voll && 'voll', key === heuteKey && 'heute', key === gewaehltKey && 'gewaehlt'].filter(Boolean).join(' ');
    zellen += `<button class="${klassen}" data-action="tag" data-datum="${key}" aria-pressed="${key === gewaehltKey}" aria-label="${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}${voll ? ', mit Eintrag' : ''}"><span>${tag}</span></button>`;
  }

  // Tagebuch ab dem gewählten Tag rückwärts, neueste Einträge zuerst
  const bisher = store.tagebuch.filter((e) => e.datum <= gewaehltKey)
    .sort((a, b) => b.datum.localeCompare(a.datum) || b.erstellt.localeCompare(a.erstellt));
  const leer = mitEintrag.has(gewaehltKey) ? '' : `<p class="meta">${kalTag.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}: noch kein Eintrag</p>`;

  return `<div class="kalender">
      <div class="kal-kopf"><h2>${MONATE[kalMonat]} ${kalJahr}</h2>
        <button data-action="monat" data-schritt="-1" aria-label="Vorheriger Monat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button>
        <button data-action="monat" data-schritt="1" aria-label="Nächster Monat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>
      <div class="wochentage">${wochentage}</div>
      <div class="tage">${zellen}</div>
    </div>
    <section class="tagebuch">
      <div class="tb-leiste"><div><h2>Tagebuch</h2>${leer}</div>
        <button class="knopf salbei" data-action="eintrag-neu">${PLUS}Eintrag</button></div>
      <ul class="tb-liste">${bisher.slice(0, feedMax).map(eintragKarte).join('')}</ul>
      ${bisher.length > feedMax ? '<button class="knopf leise tb-mehr" data-action="feed-mehr">Ältere Einträge anzeigen</button>' : ''}
    </section>`;
}

// ---------- Bogen: Tagebucheintrag anlegen oder bearbeiten ----------

function zeigeEintragForm() {
  const f = eintragForm;
  const datum = f.id ? f.datum : datumKey(kalTag);
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  aktivesForm = null;
  oeffnen(`<div class="ein-kopf"><div><h2>${f.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2><p class="meta">${esc(langesDatum(datum))}</p></div>
      <button class="rund" data-action="schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="ein-fotos">${f.fotos.map((id) => `<div class="ein-foto"><img data-foto="${esc(id)}" alt="Foto"><button class="foto-weg" data-action="foto-weg" data-id="${esc(id)}" aria-label="Foto entfernen">×</button></div>`).join('')}
      <label class="foto-knopf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Foto<input type="file" accept="image/*" multiple data-feld="ein-fotos"></label></div>
    <input class="feld" data-feld="ein-titel" value="${esc(f.titel)}" placeholder="Überschrift" aria-label="Überschrift" maxlength="80">
    <textarea class="feld" data-feld="ein-text" rows="4" maxlength="2000" placeholder="Was ist im Garten passiert?" aria-label="Text">${esc(f.text)}</textarea>
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="eintrag-speichern">Eintrag speichern</button>
      ${f.id ? `<button class="knopf warn" data-action="eintrag-loeschen" data-id="${esc(f.id)}">Eintrag löschen</button>` : ''}</div>`);
  fotosLaden($sheet, sheetUrls);
}

// Neu angehängte Fotos eines abgebrochenen Bearbeitens wieder löschen
function eintragVerwerfen() {
  const f = eintragForm;
  eintragForm = null;
  if (!f || !f.id) return;
  const alt = new Set(store.tagebuch.find((x) => x.id === f.id)?.fotos || []);
  for (const id of f.fotos) if (!alt.has(id)) fotoLoeschen(id).catch(() => { /* wird beim nächsten Start aufgeräumt */ });
}

// ---------- Ansicht: Aufgaben (Monatsleiste, nach Tätigkeit gruppiert) ----------

function aufgabeZeile(t, jahr) {
  const key = taskKey(t, jahr);
  const uebersprungen = !!store.uebersprungen[key];
  const fertig = !!store.erledigt[key] || uebersprungen;
  const info = tl(t.taetigkeit);
  const bearbeitbar = t.quelle === 'pflege' || t.quelle === 'garten' || t.quelle === 'saatgut';
  const wichtig = !!store.wichtig[wichtigKey(t)];
  return `<div class="zeile${fertig ? ' fertig' : ''}${wichtig ? ' wichtig' : ''}">
    <button class="haken" data-action="toggle" data-key="${esc(key)}" data-name="${esc(t.name)}" data-tat="${esc(info.label)}" aria-pressed="${fertig}" aria-label="${fertig ? 'Als offen markieren' : 'Als erledigt markieren'}"></button>
    <div class="mitte"><b>${esc(t.name)}${t.quelle === 'saatgut' ? ' <span class="chip">Saatbeutel</span>' : ''}</b>${t.hinweis ? `<span class="zl-hinweis">${esc(t.hinweis)}</span>` : ''}<small>${esc(fensterLabel(t))}${uebersprungen ? ' · übersprungen' : ''}</small></div>
    <button class="stift stern" data-action="wichtig" data-wk="${esc(wichtigKey(t))}" aria-pressed="${wichtig}" aria-label="${wichtig ? 'Nicht mehr hervorheben' : 'Als wichtig hervorheben'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg></button>
    ${bearbeitbar ? `<button class="stift" data-action="aufg-edit" data-quelle="${t.quelle}" data-id="${esc(t.quelleId)}" data-art="${esc(t.artId || '')}" data-i="${t.fensterIndex ?? ''}" data-key="${esc(key)}" aria-label="Bearbeiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>` : ''}
  </div>`;
}

function viewAufgaben() {
  const jetzt = new Date();
  const m0 = jetzt.getMonth();
  const jahr0 = jetzt.getFullYear();
  const alle = buildTasks(store.daten);
  const alleVorkommen = alle.flatMap((t) => vorkommen(t, jetzt).map((v) => ({ t, jahr: v.jahr, idx: v.idx })));
  const monatInfo = (k) => {
    const m = (m0 + k) % 12;
    const jahr = jahr0 + (m0 + k >= 12 ? 1 : 0);
    const imMonat = alleVorkommen.filter((v) => v.idx === k).map((v) => ({ t: v.t, jahr: v.jahr }));
    const offen = imMonat.filter((x) => x.t.art === 'pflicht' && !store.erledigt[taskKey(x.t, x.jahr)] && !store.uebersprungen[taskKey(x.t, x.jahr)]).length;
    return { m, jahr, imMonat, offen };
  };

  const chips = Array.from({ length: 12 }, (_, k) => {
    const { m, jahr } = monatInfo(k);
    return `<button data-action="aufg-monat" data-k="${k}" aria-pressed="${k === aufMonat}">${MON_KURZ[m]}${jahr !== jahr0 ? ` ${String(jahr).slice(2)}` : ''}</button>`;
  }).join('');

  const { m, jahr, imMonat, offen } = monatInfo(aufMonat);
  const beginntHier = (t) => (Math.floor(parseSlot(t.von) / 3) === m ? 1 : 0);
  const sortieren = (a, b) => (beginntHier(b.t) - beginntHier(a.t)) || (parseSlot(a.t.von) - parseSlot(b.t.von)) || a.t.name.localeCompare(b.t.name, 'de');
  const erledigt = (x) => !!(store.erledigt[taskKey(x.t, x.jahr)] || store.uebersprungen[taskKey(x.t, x.jahr)]);
  const sichtbar = (x) => erledigteZeigen || !erledigt(x);
  const pflicht = imMonat.filter((x) => x.t.art === 'pflicht').sort(sortieren);
  const pflege = imMonat.filter((x) => x.t.art === 'pflege').sort(sortieren);
  const nFertig = imMonat.filter(erledigt).length;

  const wichtigX = (x) => !!store.wichtig[wichtigKey(x.t)];
  const gruppen = (items) => {
    const wichtige = items.filter((x) => wichtigX(x) && sichtbar(x));
    const kopf = wichtige.length ? `<div class="gruppe wichtig-gruppe"><h3>Wichtig</h3>${wichtige.map((x) => aufgabeZeile(x.t, x.jahr)).join('')}</div>` : '';
    return kopf + REIHENFOLGE.map((tat) => {
      const zs = items.filter((x) => x.t.taetigkeit === tat && sichtbar(x) && !wichtigX(x));
      if (!zs.length) return '';
      return `<div class="gruppe"><h3>${esc(tl(tat).label)}</h3>${zs.map((x) => aufgabeZeile(x.t, x.jahr)).join('')}</div>`;
    }).join('');
  };

  let html = `<div class="aufg-fix"><div class="monatschips" id="monatschips">${chips}</div>
    <div class="aufg-kopf"><h2>${MONATE[m]}${jahr !== jahr0 ? ' ' + jahr : ''}</h2><span>${offen ? `${offen} offen` : 'nichts offen'}</span></div></div>`;
  const pflichtHtml = gruppen(pflicht);
  html += pflichtHtml || `<div class="leer-karte"><b>${pflicht.length ? 'Alles erledigt' : 'Nichts Wichtiges zu tun'}</b>${pflicht.length ? 'In diesem Monat ist nichts mehr offen.' : 'In diesem Monat steht keine Pflichtaufgabe an.'}</div>`;
  if (nFertig) html += `<div class="aufg-fuss"><span>${nFertig} erledigt</span><button data-action="erledigt-zeigen">${erledigteZeigen ? 'Ausblenden' : 'Anzeigen'}</button></div>`;
  const pflegeSichtbar = pflege.filter(sichtbar);
  if (pflegeSichtbar.length) {
    html += `<div class="opt${optionalOffen ? ' offen' : ''}"><button data-action="opt-toggle">Optional <span>${pflegeSichtbar.length} ${optionalOffen ? '▴' : '▾'}</span></button>
      <div class="inh">${pflegeSichtbar.map((x) => aufgabeZeile(x.t, x.jahr)).join('')}</div></div>`;
  }
  html += '<button class="knopf klein neu-aufgabe" data-action="pf-neu">+ Eigene Aufgabe</button>';
  return html;
}

// ---------- Ansicht: Blühkalender ----------

function viewBluehen() {
  const heute = new Date();
  const zeilen = bluetenZeilen(store.daten);
  const heuteSlot = todaySlot(heute);
  const marker = ((heuteSlot + 0.5) / 36) * 100;
  const kopf = `<div class="monatskopf">${MON_KURZ.map((m) => `<span>${m.charAt(0)}</span>`).join('')}</div>`;

  const zeilenHtml = zeilen.map((z, i) => {
    const baelke = z.fenster.flatMap((w) => balken(w).map(([v, b]) => {
      const links = (v / 36) * 100;
      const breite = ((b - v + 1) / 36) * 100;
      return `<span class="balken c${i % 6}" style="left:${links}%;width:${breite}%"></span>`;
    })).join('');
    const label = z.fenster.map(fensterLabel).join(', ');
    const blueht = z.fenster.some((w) => isActive(w, heuteSlot));
    return `<div class="bluete-zeile">
      <div class="bluete-name"><strong>${esc(z.name)}</strong>${blueht ? ' <span class="chip gruen">blüht jetzt</span>' : ''}<span class="meta">${esc(label)}</span></div>
      <div class="spur"><span class="heute" style="left:${marker}%"></span>${baelke}</div>
    </div>`;
  }).join('');

  return `<div class="bluete-tafel">${kopf}${zeilenHtml}</div>`;
}

// ---------- Ansicht: Garten ----------

const GRIFF = '<span class="griff" aria-label="Zum Verschieben ziehen" role="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span>';

function fensterListe(art) {
  return [...art.zeitfenster]
    .sort((a, b) => parseSlot(a.von) - parseSlot(b.von))
    .map((w) => {
      const info = tl(w.taetigkeit);
      return `<li><strong>${esc(info.label)}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`;
    }).join('');
}

function pflanzeKarte(gp) {
  const art = artVon(gp.art);
  if (!art) return '';
  const bereich = gp.bereich ? (store.daten.bereiche.find((b) => b.id === gp.bereich)?.name || '') : '';
  const zeilen = fensterListe(art);
  const zusatz = [gp.notiz, gp.anzahl > 1 ? `${gp.anzahl}×` : ''].filter(Boolean).join(' · ');
  return `<details class="karte" data-id="${esc(gp.id)}">
    <summary>${GRIFF}<span class="st"><span class="karten-titel">${esc(art.name)}</span>${zusatz ? `<span class="meta">${esc(zusatz)}</span>` : ''}</span></summary>
    <div class="karten-inhalt">
      ${bereich ? `<p class="meta">Bereich: ${esc(bereich)}</p>` : ''}
      ${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Noch keine Zeitfenster eingetragen.</p>'}
      ${art.geprueft === false ? '<p class="meta">Richtwert, noch nicht mit der Packung abgeglichen.</p>' : ''}
      <div class="aktionen">
        <button class="textknopf" data-action="gp-edit" data-id="${esc(gp.id)}">Bearbeiten</button>
        <button class="textknopf" data-action="art-edit" data-art="${esc(art.id)}">Zeitfenster</button>
      </div>
    </div>
  </details>`;
}

function viewGarten() {
  let html = '<button class="knopf klein oben" data-action="gp-neu">+ Pflanze hinzufügen</button>';
  for (const k of KATEGORIEN) {
    const items = store.daten.gartenpflanzen.filter((gp) => gp.kategorie === k.id);
    html += `<section><h2>${esc(k.titel)} <span class="klein">${items.length}</span></h2>
      <div class="sortierliste" data-kategorie="${k.id}">${items.map(pflanzeKarte).join('') || '<p class="leer">Noch nichts eingetragen.</p>'}</div></section>`;
  }
  return html;
}

// ---------- Ansicht: Saatbeutel ----------

function viewSaatbeutel() {
  const slot = todaySlot(new Date());
  let html = '<button class="knopf klein oben" data-action="sg-neu">+ Saatgut hinzufügen</button><section>';
  if (!store.daten.saatgut.length) html += '<p class="leer">Noch kein Saatgut eingetragen.</p>';
  for (const sg of store.daten.saatgut) {
    const art = artVon(sg.art);
    if (!art) continue;
    const fenster = art.zeitfenster.filter((w) => w.art === 'pflicht' && SAAT.includes(w.taetigkeit));
    const aktiv = fenster.find((w) => isActive(w, slot));
    const zeilen = [...fenster].sort((a, b) => parseSlot(a.von) - parseSlot(b.von))
      .map((w) => `<li><strong>${esc(tl(w.taetigkeit).label)}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`).join('');
    const angaben = [sg.menge ? `Menge: ${sg.menge}` : '', sg.haltbar_bis ? `Haltbar bis: ${sg.haltbar_bis}` : ''].filter(Boolean).join(' · ');
    html += `<details class="karte">
      <summary><span class="st"><span class="karten-titel">${esc(art.name)}${sg.sorte ? ' · ' + esc(sg.sorte) : ''}</span>
      <span class="meta"><span class="chip">${esc(STATUS[sg.status] || sg.status)}</span>${aktiv ? ` <span class="chip gruen">${esc(tl(aktiv.taetigkeit).label)}: jetzt</span>` : ''}</span></span></summary>
      <div class="karten-inhalt">
        ${angaben ? `<p class="meta">${esc(angaben)}</p>` : ''}
        ${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Keine Aussaat-Zeitfenster.</p>'}
        ${art.geprueft === false ? '<p class="meta">Richtwert, noch nicht mit der Packung abgeglichen.</p>' : ''}
        <div class="aktionen">
          <button class="textknopf" data-action="sg-edit" data-id="${esc(sg.id)}">Bearbeiten</button>
          <button class="textknopf" data-action="art-edit" data-art="${esc(art.id)}">Zeitfenster</button>
        </div>
      </div>
    </details>`;
  }
  return html + '</section>';
}

// ---------- Ansicht: Profil ----------

function wunschzettelHtml() {
  const slot = todaySlot(new Date());
  const wuensche = store.daten.wunschzettel;
  let html = '<button class="knopf klein oben" data-action="w-neu">+ Wunsch hinzufügen</button>';
  if (!wuensche.length) return html + '<section><h2>Wunschzettel</h2><p class="leer">Noch keine Wünsche.</p></section>';
  for (const jahr of [...new Set(wuensche.map((w) => w.jahr))].sort()) {
    html += `<section><h2>Wunschzettel ${esc(jahr)}</h2><ul class="liste">`;
    for (const w of wuensche.filter((x) => x.jahr === jahr)) {
      const art = artVon(w.art);
      if (!art) continue;
      const saat = naechsteSaat(art, slot);
      const besorgen = saat ? `Besorgen bis ${slotLabel(parseSlot(saat.von) - 2)} (${tl(saat.taetigkeit).label} ab ${slotLabel(parseSlot(saat.von))})` : '';
      html += `<li class="eintrag"><div class="txt"><div class="text"><strong>${esc(art.name)}</strong>${besorgen ? `<span class="meta">${esc(besorgen)}</span>` : ''}${w.notiz ? `<span class="hinweis">${esc(w.notiz)}</span>` : ''}</div>
        <div class="eintrag-fuss"><button class="textknopf" data-action="w-gekauft" data-id="${esc(w.id)}">Gekauft</button>
          <button class="textknopf" data-action="w-edit" data-id="${esc(w.id)}">Bearbeiten</button></div></div></li>`;
    }
    html += '</ul></section>';
  }
  return html;
}

function projekteHtml() {
  if (!store.daten.projekte.length) return '';
  return `<section><h2>Projekte</h2>${store.daten.projekte.map((p) => {
    const ziel = p.ziel ? new Date(p.ziel + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'noch kein Zieldatum';
    const schritte = (p.schritte || []).map((s) => `<li>${esc(s)}</li>`).join('');
    return `<details class="karte"><summary><span class="st"><span class="karten-titel">${esc(p.name)}</span><span class="meta">Ziel: ${esc(ziel)}</span></span></summary>
      <div class="karten-inhalt">${p.notiz ? `<p>${esc(p.notiz)}</p>` : ''}${schritte ? `<ul class="fenster">${schritte}</ul>` : '<p class="leer">Noch keine Teilschritte.</p>'}</div></details>`;
  }).join('')}</section>`;
}

function viewProfil() {
  return `<section><h2>Dein Name</h2>
      <input class="feld" data-feld="name" value="${esc(store.profil.name)}" placeholder="Wie soll die App dich begrüßen?" autocomplete="given-name" maxlength="40">
    </section>
    ${wunschzettelHtml()}
    ${projekteHtml()}
    <section><h2>Sicherung</h2>
      <p class="meta">Deine Daten liegen nur auf diesem Gerät. Mach ab und zu eine Sicherung, sie enthält auch die Fotos.</p>
      <div class="knoepfe">
        <button class="knopf" data-action="export">Sicherung speichern</button>
        <button class="knopf leise" data-action="import-waehlen">Sicherung einspielen</button>
        <input type="file" accept="application/json,.json" hidden data-feld="import-datei">
        <button class="knopf warn" data-action="reset">Pflanzen und Zeitfenster zurücksetzen</button>
      </div>
      <p class="meta">Version ${APP_VERSION}</p>
    </section>`;
}

// ---------- Rahmen ----------

const TITEL = { aufgaben: 'Aufgaben', bluehen: 'Blühkalender', garten: 'Mein Garten', saatbeutel: 'Saatbeutel', profil: 'Profil' };

function render() {
  const heute = new Date();
  $titel.textContent = tab === 'kalender' ? begruessung(heute, store.profil.name) : TITEL[tab];
  $untertitel.textContent = tab === 'bluehen' ? 'Was blüht wann im Garten' : heute.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('kopf-plus').hidden = tab !== 'bluehen';
  const ansicht = { kalender: viewKalender, aufgaben: viewAufgaben, bluehen: viewBluehen, garten: viewGarten, saatbeutel: viewSaatbeutel, profil: viewProfil }[tab];
  viewUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  $view.innerHTML = ansicht();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  document.getElementById('profil-knopf').setAttribute('aria-current', tab === 'profil' ? 'page' : 'false');
  fotosLaden($view, viewUrls);
  jahreszeitAnwenden(heute);
}

let letzteSaison = '';
function jahreszeitAnwenden(heute) {
  const saison = jahreszeit(heute);
  const $deko = document.getElementById('deko');
  if (saison !== letzteSaison) {
    letzteSaison = saison;
    document.documentElement.dataset.saison = saison;
    $deko.innerHTML = deko(saison);
    const dunkel = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dunkel ? '#1b1a19' : '#f4f1ee');
  }
  document.body.classList.toggle('mit-deko', tab === 'kalender');
  document.body.classList.toggle('fix-kopf', tab === 'aufgaben');
  document.documentElement.style.setProperty('--kopf-h', `${document.querySelector('header').offsetHeight}px`);
}

function schliesseSheet() {
  viewer = null;
  eintragVerwerfen();
  schliessen();
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  aktivesForm = null;
  artEditId = null;
}

// ---------- Eingabemasken ----------

function zeigeForm({ titel, felder, speichern: knopf = 'Speichern', loeschen = null, abbrechen = 'schliessen', extra = null, onSave }) {
  aktivesForm = { extra: extra && extra.aktion, onSave, onDelete: loeschen && loeschen.aktion, bestaetigung: (loeschen && loeschen.bestaetigung) || 'Wirklich entfernen?' };
  oeffnen(`<h2>${esc(titel)}</h2>
    <form id="bogen" novalidate>
      ${felder.map(feldHtml).join('')}
      <p class="fehler" hidden></p>
      <div class="bogen-knoepfe">
        <button class="knopf" type="submit">${esc(knopf)}</button>
        ${extra ? `<button class="knopf leise" type="button" data-action="form-extra">${esc(extra.text)}</button>` : ''}
        ${loeschen ? `<button class="knopf warn" type="button" data-action="form-loeschen">${esc(loeschen.text)}</button>` : ''}
        <button class="knopf leise" type="button" data-action="${abbrechen}">Abbrechen</button>
      </div>
    </form>`);
}

function artFelder(wert) {
  const arten = [...store.daten.pflanzenarten].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((a) => ({ wert: a.id, label: a.name }));
  const neu = { feld: 'art', wert: '__neu' };
  return [
    { name: 'art', label: 'Pflanzenart', typ: 'select', wert: wert || (arten[0] && arten[0].wert), optionen: [...arten, { wert: '__neu', label: 'Neue Pflanzenart …' }] },
    { name: 'neuName', label: 'Name der neuen Pflanzenart', typ: 'text', wert: '', nur: neu },
    { name: 'neuTyp', label: 'Typ', typ: 'select', wert: 'Sonstiges', optionen: TYPEN, nur: neu },
  ];
}

function artAufloesen(werte) {
  if (werte.art !== '__neu') return { artId: werte.art, neu: false };
  const name = (werte.neuName || '').trim();
  if (!name) return { fehler: 'Bitte einen Namen für die neue Pflanzenart eintragen.' };
  const id = eindeutigeId(slug(name), store.daten.pflanzenarten);
  store.daten.pflanzenarten.push({ id, name, typ: werte.neuTyp, geprueft: false, zeitfenster: [] });
  return { artId: id, neu: true };
}

function zeigeGartenpflanzeForm(id) {
  const gp = id ? store.daten.gartenpflanzen.find((g) => g.id === id) : null;
  const art = gp && artVon(gp.art);
  zeigeForm({
    titel: gp ? `${art ? art.name : 'Pflanze'} bearbeiten` : 'Pflanze hinzufügen',
    felder: [
      { name: 'artName', label: gp ? 'Name der Pflanze (gilt für diese Pflanzenart überall)' : 'Pflanzenart', typ: 'text', wert: art ? art.name : '', platzhalter: 'z. B. Lavendel' },
      { name: 'kategorie', label: 'Gruppe im Garten', typ: 'select', wert: gp ? gp.kategorie : '', optionen: kategorieOptionen(!gp) },
      { name: 'notiz', label: 'Notiz (z. B. Farbe, Standort)', typ: 'text', wert: gp ? gp.notiz || '' : '' },
    ],
    loeschen: gp ? { text: 'Aus dem Garten entfernen', aktion: () => { store.daten.gartenpflanzen = store.daten.gartenpflanzen.filter((g) => g.id !== id); } } : null,
    onSave: (w) => {
      const name = w.artName.trim();
      if (!name) return { fehler: 'Bitte eine Pflanzenart eintragen.' };
      if (gp) {
        if (art) art.name = name;
        Object.assign(gp, { kategorie: w.kategorie || gp.kategorie, notiz: w.notiz.trim() });
        return null;
      }
      let vorhanden = store.daten.pflanzenarten.find((a) => a.name.toLowerCase() === name.toLowerCase());
      let neu = false;
      if (!vorhanden) {
        const typ = w.kategorie === 'baeume' ? 'Baum' : w.kategorie === 'nutzpflanzen' ? 'Gemüse' : 'Sonstiges';
        vorhanden = { id: eindeutigeId(slug(name), store.daten.pflanzenarten), name, typ, geprueft: false, zeitfenster: [] };
        store.daten.pflanzenarten.push(vorhanden);
        neu = true;
      }
      store.daten.gartenpflanzen.push({ id: `gp-${zufall()}`, art: vorhanden.id, kategorie: w.kategorie || kategorieFuer(vorhanden), bereich: null, anzahl: null, notiz: w.notiz.trim() });
      if (neu) { speichern(); render(); zeigeArtEditor(vorhanden.id); return 'offen'; }
      return null;
    },
  });
}

// Plus im Blühkalender: Pflanze mit Blütezeit in einem Schritt eintragen
function zeigeBlueteForm() {
  zeigeForm({
    titel: 'Blühende Pflanze hinzufügen',
    felder: [
      { name: 'artName', label: 'Pflanzenart', typ: 'text', wert: '', platzhalter: 'z. B. Lavendel' },
      { name: 'von', label: 'Blüht von', typ: 'select', wert: '06-A', optionen: SLOTS },
      { name: 'bis', label: 'bis', typ: 'select', wert: '08-E', optionen: SLOTS },
      { name: 'kategorie', label: 'Gruppe im Garten', typ: 'select', wert: '', optionen: kategorieOptionen(true) },
      { name: 'notiz', label: 'Notiz (z. B. Farbe, Standort)', typ: 'text', wert: '' },
    ],
    onSave: (w) => {
      const name = w.artName.trim();
      if (!name) return { fehler: 'Bitte eine Pflanzenart eintragen.' };
      let art = store.daten.pflanzenarten.find((a) => a.name.toLowerCase() === name.toLowerCase());
      const imGarten = art && store.daten.gartenpflanzen.some((g) => g.art === art.id);
      if (imGarten && art.zeitfenster.some((z) => z.taetigkeit === 'bluete')) {
        return { fehler: `${art.name} steht schon im Blühkalender. Die Blütezeit änderst du unter „Mein Garten“ bei „Zeitfenster“.` };
      }
      if (!art) {
        const typ = w.kategorie === 'baeume' ? 'Baum' : w.kategorie === 'nutzpflanzen' ? 'Gemüse' : 'Blume';
        art = { id: eindeutigeId(slug(name), store.daten.pflanzenarten), name, typ, geprueft: false, zeitfenster: [] };
        store.daten.pflanzenarten.push(art);
      }
      art.zeitfenster = [...art.zeitfenster.filter((z) => z.taetigkeit !== 'bluete'), { taetigkeit: 'bluete', von: w.von, bis: w.bis, art: 'info' }];
      if (!imGarten) store.daten.gartenpflanzen.push({ id: `gp-${zufall()}`, art: art.id, kategorie: w.kategorie || kategorieFuer(art), bereich: null, anzahl: null, notiz: w.notiz.trim() });
      return null;
    },
  });
}

function zeigeSaatgutForm(id) {
  const sg = id ? store.daten.saatgut.find((s) => s.id === id) : null;
  const art = sg && artVon(sg.art);
  zeigeForm({
    titel: sg ? `${art ? art.name : 'Saatgut'} bearbeiten` : 'Saatgut hinzufügen',
    felder: [
      ...(sg ? [{ name: 'artName', label: 'Name der Pflanze (gilt für diese Pflanzenart überall)', typ: 'text', wert: art ? art.name : '' }] : artFelder()),
      { name: 'sorte', label: 'Sorte', typ: 'text', wert: sg ? sg.sorte || '' : '' },
      { name: 'menge', label: 'Menge (z. B. 1 Tüte, ca. 30 Samen)', typ: 'text', wert: sg ? sg.menge || '' : '' },
      { name: 'haltbar', label: 'Haltbar bis (z. B. 2028)', typ: 'text', wert: sg ? sg.haltbar_bis || '' : '' },
      { name: 'status', label: 'Stand', typ: 'select', wert: sg ? sg.status : 'im_beutel', optionen: optionen(Object.entries(STATUS)) },
    ],
    loeschen: sg ? { text: 'Aus dem Saatbeutel entfernen', aktion: () => { store.daten.saatgut = store.daten.saatgut.filter((s) => s.id !== id); } } : null,
    onSave: (w) => {
      const felder = { sorte: w.sorte.trim() || null, menge: w.menge.trim() || null, haltbar_bis: w.haltbar.trim() || null, status: w.status };
      if (sg) { if (art && w.artName.trim()) art.name = w.artName.trim(); Object.assign(sg, felder); return null; }
      const r = artAufloesen(w);
      if (r.fehler) return r;
      store.daten.saatgut.push({ id: `sg-${zufall()}`, art: r.artId, ...felder });
      if (r.neu) { speichern(); render(); zeigeArtEditor(r.artId); return 'offen'; }
      return null;
    },
  });
}

function zeigeWunschForm(id) {
  const w0 = id ? store.daten.wunschzettel.find((w) => w.id === id) : null;
  const art = w0 && artVon(w0.art);
  const jetzt = new Date();
  zeigeForm({
    titel: w0 ? `${art ? art.name : 'Wunsch'} bearbeiten` : 'Wunsch hinzufügen',
    felder: [
      ...(w0 ? [] : artFelder()),
      { name: 'jahr', label: 'Für das Jahr', typ: 'zahl', wert: w0 ? w0.jahr : jetzt.getFullYear() + (jetzt.getMonth() >= 8 ? 1 : 0) },
      { name: 'notiz', label: 'Notiz', typ: 'text', wert: w0 ? w0.notiz || '' : '' },
    ],
    loeschen: w0 ? { text: 'Vom Wunschzettel streichen', aktion: () => { store.daten.wunschzettel = store.daten.wunschzettel.filter((w) => w.id !== id); } } : null,
    onSave: (w) => {
      const jahr = zahlOderNull(w.jahr) || jetzt.getFullYear();
      if (w0) { Object.assign(w0, { jahr, notiz: w.notiz.trim() || undefined }); return null; }
      const r = artAufloesen(w);
      if (r.fehler) return r;
      store.daten.wunschzettel.push({ id: `w-${zufall()}`, art: r.artId, jahr, status: 'wunsch', ...(w.notiz.trim() ? { notiz: w.notiz.trim() } : {}) });
      if (r.neu) { speichern(); render(); zeigeArtEditor(r.artId); return 'offen'; }
      return null;
    },
  });
}

function zeigePflegeForm(id, aufgabenKey = '') {
  const p = id ? store.daten.pflege.find((x) => x.id === id) : null;
  const f1 = p && p.fenster && p.fenster[0];
  const f2 = p && p.fenster && p.fenster[1];
  const slotOpt = (leer) => [...(leer ? [{ wert: '', label: '–' }] : []), ...SLOTS];
  zeigeForm({
    titel: p ? `${p.name} bearbeiten` : 'Eigene Aufgabe',
    felder: [
      { name: 'name', label: 'Was ist zu tun?', typ: 'text', wert: p ? p.name : '', platzhalter: 'z. B. Kompost umsetzen' },
      { name: 'art', label: 'Pflicht oder optional', typ: 'select', wert: p ? p.art || 'pflege' : 'pflicht', optionen: [{ wert: 'pflicht', label: 'Pflicht (zeitkritisch)' }, { wert: 'pflege', label: 'Optional (kein Muss)' }] },
      { name: 'taetigkeit', label: 'Art der Tätigkeit', typ: 'select', wert: p ? p.taetigkeit || 'pflege' : 'sonstiges', optionen: Object.entries(TAETIGKEITEN).filter(([k]) => k !== 'bluete').map(([k, v]) => ({ wert: k, label: v.label })) },
      { name: 'von1', label: 'Zeitfenster von', typ: 'select', wert: f1 ? f1.von : '04-A', optionen: slotOpt(false) },
      { name: 'bis1', label: 'bis', typ: 'select', wert: f1 ? f1.bis : '04-E', optionen: slotOpt(false) },
      { name: 'von2', label: 'Zweites Zeitfenster von (optional)', typ: 'select', wert: f2 ? f2.von : '', optionen: slotOpt(true) },
      { name: 'bis2', label: 'bis', typ: 'select', wert: f2 ? f2.bis : '', optionen: slotOpt(true) },
      { name: 'hinweis', label: 'Hinweis', typ: 'text', wert: p ? p.hinweis || '' : '' },
      { name: 'wichtig', label: 'Als wichtig hervorheben', typ: 'checkbox', wert: !!(p && p.fenster.some((f) => store.wichtig[[p.id, p.taetigkeit || 'pflege', f.von].join('|')])) },
    ],
    extra: p && aufgabenKey ? { text: 'Dieses Jahr überspringen', aktion: () => { store.uebersprungen[aufgabenKey] = true; } } : null,
    loeschen: p ? { text: 'Aufgabe löschen', bestaetigung: 'Diese Aufgabe löschen?', aktion: () => { store.daten.pflege = store.daten.pflege.filter((x) => x.id !== id); } } : null,
    onSave: (w) => {
      const name = w.name.trim();
      if (!name) return { fehler: 'Bitte sag, was zu tun ist.' };
      const fenster = [{ von: w.von1, bis: w.bis1 }];
      if (w.von2 && w.bis2) fenster.push({ von: w.von2, bis: w.bis2 });
      const felder = { name, art: w.art, taetigkeit: w.taetigkeit, fenster, hinweis: w.hinweis.trim() || undefined };
      let ziel = p;
      if (p) {
        for (const f of p.fenster) delete store.wichtig[[p.id, p.taetigkeit || 'pflege', f.von].join('|')];
        Object.assign(p, felder);
      } else {
        ziel = { id: `pf-${zufall()}`, bereich: null, ...felder };
        store.daten.pflege.push(ziel);
      }
      if (w.wichtig) for (const f of ziel.fenster) store.wichtig[[ziel.id, ziel.taetigkeit, f.von].join('|')] = true;
      return null;
    },
  });
}

// ---------- Zeitfenster-Editor für eine Pflanzenart ----------

const ART_NAMEN = { pflicht: 'Pflicht', pflege: 'Optional', info: 'Anzeige' };

function zeigeArtEditor(artId) {
  const art = artVon(artId);
  if (!art) return;
  artEditId = artId;
  aktivesForm = null;
  const zeilen = art.zeitfenster.map((w, i) => ({ w, i })).sort((a, b) => parseSlot(a.w.von) - parseSlot(b.w.von))
    .map(({ w, i }) => `<li class="fensterzeile"><div class="text"><strong>${esc(tl(w.taetigkeit).label)} <span class="chip">${ART_NAMEN[w.art] || w.art}</span></strong>
      <span class="meta">${esc(fensterLabel(w))}</span>${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</div>
      <div class="aktionen"><button class="textknopf" data-action="art-fenster-edit" data-i="${i}">Bearbeiten</button>
      <button class="textknopf warn" data-action="art-fenster-loeschen" data-i="${i}">Löschen</button></div></li>`).join('');
  oeffnen(`<h2>${esc(art.name)}</h2>
    <p class="meta">Diese Zeitfenster gelten für alle Pflanzen und Samen dieser Art. Hier kannst du sie mit der Packung abgleichen.</p>
    <form id="bogen-art" novalidate>
      ${feldHtml({ name: 'name', label: 'Name', typ: 'text', wert: art.name })}
      ${feldHtml({ name: 'typ', label: 'Typ', typ: 'select', wert: art.typ, optionen: TYPEN })}
      ${feldHtml({ name: 'geprueft', label: 'Mit der Packung abgeglichen', typ: 'checkbox', wert: art.geprueft !== false })}
    </form>
    ${zeilen ? `<ul class="fensterliste">${zeilen}</ul>` : '<p class="leer">Noch keine Zeitfenster.</p>'}
    <div class="bogen-knoepfe">
      <button class="knopf" data-action="art-fenster-neu">+ Zeitfenster hinzufügen</button>
      <button class="knopf leise" data-action="art-fertig">Fertig</button>
    </div>`);
}

function artKopfSpeichern() {
  const form = $sheet.querySelector('#bogen-art');
  const art = artVon(artEditId);
  if (!form || !art) return;
  const w = lesen(form);
  if (w.name.trim()) art.name = w.name.trim();
  art.typ = w.typ;
  art.geprueft = !!w.geprueft;
  speichern();
}

function zeigeFensterForm(artId, index, direkt = false, quelleId = '', aufgabenKey = '') {
  const art = artVon(artId);
  const w0 = index === null ? null : art.zeitfenster[index];
  const nurArten = Object.entries(TAETIGKEITEN).filter(([k]) => k !== 'pflege').map(([k, v]) => ({ wert: k, label: v.label }));
  zeigeForm({
    titel: w0 ? `${art.name}: Zeitfenster bearbeiten` : 'Zeitfenster hinzufügen',
    abbrechen: direkt ? 'schliessen' : 'art-zurueck',
    felder: [
      { name: 'taetigkeit', label: 'Tätigkeit', typ: 'select', wert: w0 ? w0.taetigkeit : 'aussaeen', optionen: nurArten },
      { name: 'art', label: 'Pflicht oder optional', typ: 'select', wert: w0 && w0.art !== 'info' ? w0.art : 'pflicht', optionen: [{ wert: 'pflicht', label: 'Pflicht (zeitkritisch)' }, { wert: 'pflege', label: 'Optional (kein Muss)' }] },
      { name: 'von', label: 'von', typ: 'select', wert: w0 ? w0.von : '03-A', optionen: SLOTS },
      { name: 'bis', label: 'bis', typ: 'select', wert: w0 ? w0.bis : '03-E', optionen: SLOTS },
      { name: 'hinweis', label: 'Hinweis', typ: 'text', wert: w0 ? w0.hinweis || '' : '' },
      ...(direkt && quelleId ? [{ name: 'wichtig', label: 'Als wichtig hervorheben', typ: 'checkbox', wert: !!(w0 && store.wichtig[[quelleId, w0.taetigkeit, w0.von].join('|')]) }] : []),
    ],
    extra: direkt && aufgabenKey ? { text: 'Dieses Jahr überspringen', aktion: () => { store.uebersprungen[aufgabenKey] = true; } } : null,
    loeschen: direkt && w0 ? { text: 'Aufgabe löschen', bestaetigung: `Diese Aufgabe löschen? Das Zeitfenster wird bei der Pflanzenart „${art.name}“ entfernt und gilt dann auch im Garten und im Saatbeutel nicht mehr.`, aktion: () => { art.zeitfenster.splice(index, 1); } } : null,
    onSave: (w) => {
      const fenster = { taetigkeit: w.taetigkeit, von: w.von, bis: w.bis, art: w.taetigkeit === 'bluete' ? 'info' : w.art };
      if (w.hinweis.trim()) fenster.hinweis = w.hinweis.trim();
      if (direkt && quelleId) {
        if (w0) delete store.wichtig[[quelleId, w0.taetigkeit, w0.von].join('|')];
        if (w.wichtig) store.wichtig[[quelleId, fenster.taetigkeit, fenster.von].join('|')] = true;
      }
      if (w0) art.zeitfenster[index] = fenster; else art.zeitfenster.push(fenster);
      speichern();
      if (direkt) return null;
      zeigeArtEditor(artId);
      return 'offen';
    },
  });
}

// ---------- Foto-Betrachter: durch alle Fotos aller Tage wischen ----------

function zeigeFotoViewer(id) {
  const liste = [...store.tagebuch].sort((x, y) => x.datum.localeCompare(y.datum) || x.erstellt.localeCompare(y.erstellt))
    .flatMap((e) => (e.fotos || []).map((fid) => ({ id: fid, datum: e.datum, titel: e.titel || '' })));
  const i = liste.findIndex((f) => f.id === id);
  if (i < 0) return;
  viewer = { liste, i, start: i };
  fotoAnzeigen();
}

function fotoAnzeigen() {
  const f = viewer.liste[viewer.i];
  const n = viewer.liste.length;
  const datum = new Date(`${f.datum}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  oeffnen(`<div class="foto-viewer">
      <img class="gross" data-foto="${esc(f.id)}" alt="Foto">
      <div class="foto-info"><strong>${esc(datum)}</strong>${f.titel ? `<span>${esc(f.titel)}</span>` : ''}<span class="meta">${viewer.i + 1} von ${n}</span></div>
      <div class="foto-nav">
        <button class="knopf leise" data-action="foto-weiter" data-schritt="-1" aria-label="Vorheriges Foto"${viewer.i === 0 ? ' disabled' : ''}>‹</button>
        <button class="knopf leise" data-action="foto-zu">Schließen</button>
        <button class="knopf leise" data-action="foto-weiter" data-schritt="1" aria-label="Nächstes Foto"${viewer.i === n - 1 ? ' disabled' : ''}>›</button>
      </div></div>`);
  fotosLaden($sheet, sheetUrls);
}

function fotoWechseln(schritt) {
  if (!viewer) return;
  const neu = viewer.i + schritt;
  if (neu < 0 || neu >= viewer.liste.length) return;
  viewer.i = neu;
  fotoAnzeigen();
}

function fotoViewerSchliessen() {
  if (viewer) {
    const f = viewer.liste[viewer.i];
    if (f && viewer.i !== viewer.start && f.datum !== datumKey(kalTag)) {
      feedMax = FEED_SCHRITT;
      kalTag = new Date(`${f.datum}T12:00:00`);
      kalMonat = kalTag.getMonth(); kalJahr = kalTag.getFullYear();
    }
  }
  viewer = null;
  schliesseSheet();
  render();
}

// ---------- Sicherung ----------

async function exportieren() {
  const fotos = {};
  for (const id of new Set(store.tagebuch.flatMap((e) => e.fotos || []))) {
    try { const b = await fotoLesen(id); if (b) fotos[id] = await alsDataUrl(b); } catch (e) { /* Foto überspringen */ }
  }
  const inhalt = JSON.stringify({ format: 'garten-app-sicherung', version: 2, erstellt: new Date().toISOString(), store, fotos });
  const name = `garten-app-sicherung-${datumKey(new Date())}.json`;
  const datei = new File([inhalt], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], title: 'Garten-App Sicherung' }); return; }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importieren(datei) {
  let inhalt;
  try { inhalt = JSON.parse(await datei.text()); } catch (e) { alert('Diese Datei ist keine gültige Sicherung.'); return; }
  const neu = inhalt && inhalt.store ? inhalt.store : inhalt;
  if (!neu || !neu.daten || !Array.isArray(neu.daten.pflanzenarten) || !Array.isArray(neu.daten.gartenpflanzen)) { alert('Diese Datei ist keine Sicherung der Garten-App.'); return; }
  if (!confirm('Alle aktuellen Daten werden durch die Sicherung ersetzt. Fortfahren?')) return;
  store = neu;
  migrieren();
  for (const [id, url] of Object.entries((inhalt && inhalt.fotos) || {})) {
    try { await fotoSpeichern(id, await ausDataUrl(url)); } catch (e) { /* Foto überspringen */ }
  }
  speichern();
  await verwaisteFotosLoeschen();
  render();
}

async function zuruecksetzen() {
  if (!confirm('Pflanzen, Saatgut, Zeitfenster und Aufgaben gehen auf die Startdaten zurück. Tagebuch, Häkchen und dein Name bleiben erhalten. Fortfahren?')) return;
  const res = await fetch('data/startdaten.json');
  store.daten = await res.json();
  migrieren();
  speichern();
  render();
}

// ---------- Verschieben per Ziehen (Touch und Maus) ----------

function ziehenStart(e) {
  const griff = e.target.closest('.griff');
  if (!griff || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  const item = griff.closest('.karte');
  const listeEl = item.parentElement;
  const items = [...listeEl.querySelectorAll(':scope > .karte')];
  const von = items.indexOf(item);
  const rects = items.map((el) => el.getBoundingClientRect());
  const startY = e.clientY;
  const platz = rects[von].height + 8;
  let nach = von;
  griff.setPointerCapture(e.pointerId);
  item.classList.add('zieht');
  listeEl.classList.add('sortiert');

  const bewegen = (ev) => {
    const dy = ev.clientY - startY;
    item.style.transform = `translateY(${dy}px)`;
    const mitte = rects[von].top + rects[von].height / 2 + dy;
    nach = von;
    items.forEach((_, i) => {
      if (i === von) return;
      const m = rects[i].top + rects[i].height / 2;
      if (i > von && mitte > m) nach = Math.max(nach, i);
      if (i < von && mitte < m) nach = Math.min(nach, i);
    });
    items.forEach((el, i) => {
      if (i === von) return;
      let s = 0;
      if (von < nach && i > von && i <= nach) s = -platz;
      if (von > nach && i < von && i >= nach) s = platz;
      el.style.transform = s ? `translateY(${s}px)` : '';
    });
  };
  const aufraeumen = () => {
    griff.removeEventListener('pointermove', bewegen);
    griff.removeEventListener('pointerup', ende);
    griff.removeEventListener('pointercancel', abbruch);
  };
  const ende = () => {
    aufraeumen();
    if (nach !== von) {
      store.daten.gartenpflanzen = verschiebe(store.daten.gartenpflanzen, listeEl.dataset.kategorie, item.dataset.id, nach);
      speichern();
    }
    render();
  };
  const abbruch = () => { aufraeumen(); render(); };
  griff.addEventListener('pointermove', bewegen);
  griff.addEventListener('pointerup', ende);
  griff.addEventListener('pointercancel', abbruch);
}

// ---------- Ereignisse ----------

$app.addEventListener('pointerdown', ziehenStart);

function monatsleisteZeigen() {
  const el = document.querySelector('#monatschips [aria-pressed="true"]');
  if (el && el.scrollIntoView) el.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// Wischen nach links/rechts: Monat (Aufgaben), Tag (Tagebuch) oder Foto (Betrachter)
let wischStart = null;
function monatWechseln(schritt) {
  const d = new Date(kalJahr, kalMonat + schritt, 1, 12);
  kalMonat = d.getMonth(); kalJahr = d.getFullYear();
  render();
}
function tagWaehlen(key) {
  kalTag = new Date(`${key}T12:00:00`);
  kalMonat = kalTag.getMonth(); kalJahr = kalTag.getFullYear();
  feedMax = FEED_SCHRITT;
  render();
}
// Nächster Tag mit Eintrag in Wischrichtung; nach dem letzten Eintrag kommt heute
function naechsterEintragsTag(r) {
  const aktuell = datumKey(kalTag);
  const tage = [...new Set(store.tagebuch.map((e) => e.datum))].sort();
  if (r < 0) return tage.filter((t) => t < aktuell).pop() || null;
  const heute = datumKey(new Date());
  return tage.find((t) => t > aktuell) || (aktuell < heute ? heute : null);
}
function wischBeginn(e, erlaubt) {
  wischStart = null;
  if (e.touches.length !== 1 || !erlaubt) return;
  wischStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}
function wischRichtung(e) {
  if (!wischStart) return 0;
  const t = e.changedTouches[0];
  const dx = t.clientX - wischStart.x;
  const dy = t.clientY - wischStart.y;
  wischStart = null;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}
$app.addEventListener('touchstart', (e) => {
  const ok = (tab === 'aufgaben' && !e.target.closest('#monatschips'))
    || (tab === 'kalender' && !e.target.closest('.galerie.mehrere'));
  wischBeginn(e, ok);
  if (wischStart) wischStart.kalender = !!e.target.closest('.kalender');
}, { passive: true });
$app.addEventListener('touchend', (e) => {
  const imKalender = !!(wischStart && wischStart.kalender);
  const r = wischRichtung(e);
  if (!r) return;
  if (tab === 'aufgaben') {
    const neu = Math.max(0, Math.min(11, aufMonat + r));
    if (neu === aufMonat) return;
    aufMonat = neu; erledigteZeigen = false;
    render(); monatsleisteZeigen();
  } else if (tab === 'kalender') {
    if (imKalender) { monatWechseln(r); return; }
    const ziel = naechsterEintragsTag(r);
    if (ziel) tagWaehlen(ziel);
  }
}, { passive: true });
$sheet.addEventListener('touchstart', (e) => wischBeginn(e, !!viewer), { passive: true });
$sheet.addEventListener('touchend', (e) => {
  const r = wischRichtung(e);
  if (r && viewer) fotoWechseln(r);
}, { passive: true });

async function aktion(el) {
  const d = el.dataset;
  switch (d.action) {
    case 'toggle': {
      const k = d.key;
      if (store.uebersprungen[k]) {
        delete store.uebersprungen[k];
      } else if (store.erledigt[k]) {
        delete store.erledigt[k];
        store.tagebuch = store.tagebuch.filter((e) => e.aufgabe !== k);
      } else {
        store.erledigt[k] = true;
        store.tagebuch.push({ id: `t-${Date.now().toString(36)}${zufall()}`, datum: datumKey(new Date()), text: `Erledigt: ${d.name} · ${d.tat}`, erstellt: new Date().toISOString(), auto: true, aufgabe: k });
      }
      speichern(); render(); break;
    }
    case 'tag': tagWaehlen(d.datum); break;
    case 'feed-mehr': feedMax += FEED_SCHRITT; render(); break;
    case 'aufg-monat': aufMonat = Number(d.k); erledigteZeigen = false; render(); monatsleisteZeigen(); break;
    case 'erledigt-zeigen': erledigteZeigen = !erledigteZeigen; render(); break;
    case 'wichtig':
      if (store.wichtig[d.wk]) delete store.wichtig[d.wk]; else store.wichtig[d.wk] = true;
      speichern(); render(); break;
    case 'opt-toggle': optionalOffen = !optionalOffen; render(); break;
    case 'aufg-edit':
      if (d.quelle === 'pflege') zeigePflegeForm(d.id, d.key);
      else zeigeFensterForm(d.art, Number(d.i), true, d.id, d.key);
      break;
    case 'monat': monatWechseln(Number(d.schritt)); break;
    case 'eintrag-neu': eintragForm = entwurf; zeigeEintragForm(); break;
    case 'eintrag-edit': {
      const e = store.tagebuch.find((x) => x.id === d.id);
      if (!e) break;
      eintragForm = { id: e.id, datum: e.datum, titel: e.titel || '', text: e.text || '', fotos: [...(e.fotos || [])] };
      zeigeEintragForm(); break;
    }
    case 'eintrag-speichern': {
      const f = eintragForm;
      if (!f) break;
      const titel = f.titel.trim();
      const text = f.text.trim();
      if (!text && !titel && !f.fotos.length) { $sheet.querySelector('[data-feld="ein-titel"]')?.focus(); break; }
      if (f.id) {
        const e = store.tagebuch.find((x) => x.id === f.id);
        if (!e) break;
        for (const id of e.fotos || []) if (!f.fotos.includes(id)) await fotoLoeschen(id);
        e.text = text;
        if (titel) e.titel = titel; else delete e.titel;
        if (f.fotos.length) e.fotos = [...f.fotos]; else delete e.fotos;
      } else {
        store.tagebuch.push({ id: `t-${Date.now().toString(36)}${zufall()}`, datum: datumKey(kalTag), ...(titel ? { titel } : {}), text, erstellt: new Date().toISOString(), ...(f.fotos.length ? { fotos: [...f.fotos] } : {}) });
        Object.assign(entwurf, { titel: '', text: '', fotos: [] });
      }
      eintragForm = null;
      speichern(); schliesseSheet(); render(); break;
    }
    case 'eintrag-loeschen':
      if (confirm('Diesen Eintrag löschen?')) {
        const e = store.tagebuch.find((x) => x.id === d.id);
        for (const id of (e && e.fotos) || []) await fotoLoeschen(id);
        if (eintragForm) schliesseSheet();
        store.tagebuch = store.tagebuch.filter((x) => x.id !== d.id);
        speichern(); render();
      }
      break;
    case 'foto-weg': {
      const f = eintragForm;
      if (!f) break;
      f.fotos = f.fotos.filter((id) => id !== d.id);
      const gespeichert = f.id && (store.tagebuch.find((x) => x.id === f.id)?.fotos || []).includes(d.id);
      if (!gespeichert) await fotoLoeschen(d.id);   // gespeicherte Fotos erst beim Speichern löschen
      zeigeEintragForm(); break;
    }
    case 'foto-gross': zeigeFotoViewer(d.id); break;
    case 'foto-weiter': fotoWechseln(Number(d.schritt)); break;
    case 'foto-zu': fotoViewerSchliessen(); break;
    case 'bluete-neu': zeigeBlueteForm(); break;
    case 'gp-neu': zeigeGartenpflanzeForm(null); break;
    case 'gp-edit': zeigeGartenpflanzeForm(d.id); break;
    case 'sg-neu': zeigeSaatgutForm(null); break;
    case 'sg-edit': zeigeSaatgutForm(d.id); break;
    case 'w-neu': zeigeWunschForm(null); break;
    case 'w-edit': zeigeWunschForm(d.id); break;
    case 'pf-neu': zeigePflegeForm(null); break;
    case 'pf-edit': zeigePflegeForm(d.id); break;
    case 'w-gekauft': {
      const w = store.daten.wunschzettel.find((x) => x.id === d.id);
      if (!w) break;
      store.daten.saatgut.push({ id: `sg-${zufall()}`, art: w.art, sorte: null, menge: null, haltbar_bis: null, status: 'im_beutel' });
      store.daten.wunschzettel = store.daten.wunschzettel.filter((x) => x.id !== d.id);
      speichern(); render(); break;
    }
    case 'form-loeschen':
      if (aktivesForm && aktivesForm.onDelete && confirm(aktivesForm.bestaetigung)) {
        aktivesForm.onDelete();
        speichern(); schliesseSheet(); render();
      }
      break;
    case 'form-extra':
      if (aktivesForm && aktivesForm.extra) { aktivesForm.extra(); speichern(); schliesseSheet(); render(); }
      break;
    case 'schliessen': schliesseSheet(); break;
    case 'art-edit': zeigeArtEditor(d.art); break;
    case 'art-zurueck': zeigeArtEditor(artEditId); break;
    case 'art-fenster-neu': artKopfSpeichern(); zeigeFensterForm(artEditId, null); break;
    case 'art-fenster-edit': artKopfSpeichern(); zeigeFensterForm(artEditId, Number(d.i)); break;
    case 'art-fenster-loeschen':
      if (confirm('Dieses Zeitfenster löschen?')) {
        artKopfSpeichern();
        artVon(artEditId).zeitfenster.splice(Number(d.i), 1);
        speichern(); zeigeArtEditor(artEditId);
      }
      break;
    case 'art-fertig': artKopfSpeichern(); schliesseSheet(); render(); break;
    case 'export': await exportieren(); break;
    case 'import-waehlen': document.querySelector('[data-feld="import-datei"]')?.click(); break;
    case 'reset': await zuruecksetzen(); break;
  }
}

async function onClick(e) {
  if (e.target.closest('.griff')) { e.preventDefault(); return; }
  if (e.target === $sheet) { schliesseSheet(); return; }
  if (e.target.closest('.foto-knopf')) return;
  const el = e.target.closest('[data-action], [data-tab]');
  if (!el) return;
  if (el.dataset.tab) { tab = el.dataset.tab; sessionStorage.setItem('tab', tab); window.scrollTo(0, 0); render(); return; }
  await aktion(el);
}
$app.addEventListener('click', onClick);
$sheet.addEventListener('click', onClick);

$sheet.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!aktivesForm) return;
  const ergebnis = aktivesForm.onSave(lesen(e.target));
  if (ergebnis === 'offen') return;
  if (ergebnis && ergebnis.fehler) {
    const f = $sheet.querySelector('.fehler');
    if (f) { f.textContent = ergebnis.fehler; f.hidden = false; }
    return;
  }
  speichern();
  schliesseSheet();
  render();
});

$sheet.addEventListener('change', sichtbarkeit);

$sheet.addEventListener('input', (e) => {
  if (!eintragForm) return;
  if (e.target.dataset.feld === 'ein-titel') eintragForm.titel = e.target.value;
  else if (e.target.dataset.feld === 'ein-text') eintragForm.text = e.target.value;
});
$sheet.addEventListener('change', async (e) => {
  if (!e.target.matches('[data-feld="ein-fotos"]')) return;
  const dateien = [...e.target.files];
  e.target.value = '';
  await fotosHinzufuegen(dateien);
});

// Zähler „1 von 3“ beim Blättern in der Galerie
$view.addEventListener('scroll', (e) => {
  const g = e.target;
  if (!g.classList || !g.classList.contains('mehrere')) return;
  const n = g.children.length;
  g.parentElement.querySelector('.zaehler').textContent = `${Math.min(n, Math.round(g.scrollLeft / g.clientWidth) + 1)} von ${n}`;
}, true);

$app.addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.classList || !d.classList.contains('monat')) return;
  const m = Number(d.dataset.monat);
  if (d.open) offeneMonate.add(m); else offeneMonate.delete(m);
}, true);

$app.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.matches('[data-feld="name"]')) {
    store.profil.name = t.value.trim();
    speichern();
    $titel.textContent = tab === 'kalender' ? begruessung(new Date(), store.profil.name) : TITEL[tab];
  } else if (t.matches('[data-feld="import-datei"]')) {
    const datei = t.files[0];
    t.value = '';
    if (datei) await importieren(datei);
  }
});

async function start() {
  try {
    await laden();
    render();
    verwaisteFotosLoeschen();
  } catch (err) {
    $view.innerHTML = '<p class="leer">Die Daten konnten nicht geladen werden. Bitte die App neu öffnen.</p>';
  }
  if ('serviceWorker' in navigator) {
    const hatteController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatteController) location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Modus weiterlaufen */ });
  }
}

start();
