import {
  MONATE, MON_KURZ, TAETIGKEITEN, haltbarText, haltbarOk, SLOTS, reihenfolge, EIGEN, eigeneArt, eigeneArten,
  slotLabel, fensterLabel, todaySlot, isActive,
  overlapsMonth, windowYear, taskKey, balken, indexById, buildTasks, parseSlot,
  bluetenZeilen, bluetenLuecken, naechsteSaat,
  vorkommen, wichtigKey, KATEGORIEN, kategorieFuer, verschiebe, monatsraster, datumKey, begruessung, slug, eindeutigeId, jahreszeit,
} from './logic.js';
import { fotoSpeichern, fotoLesen, fotoLoeschen, alleFotoIds, verkleinern, alsDataUrl, ausDataUrl } from './fotos.js';
import { deko, themeFarbe } from './deko.js';
import { PFLANZEN, ANLEITUNGEN, bildName } from './wiki.js';
import { nachtragen } from './nachtraege.js';
import { typVon, liesTuete } from './tuete.js';
import { ortUrl, wetterUrl, orteLesen, wetterLesen, kommendes, tagName, frostnaechte, frostText, frostTipps, wetterWort, wetterBild, grad, runden } from './wetter.js';
import { MITTIG, istMittig, lageStil, ausschnittWaehlen, fotoZoom, rasterZiehen } from './bilder.js';
import { JAHRESZEITEN, dauer, letzterTag, jahreszeitAm, naechsteJahreszeit, jahreszeitenIm, zeitraum, radHtml } from './jahreszeiten.js';
import { symbolHtml } from './symbole.js';
import { esc, feldHtml, lesen, sichtbarkeit, oeffnen, schliessen } from './formular.js';

const APP_VERSION = '0.19.1';
const KEY = 'garten-app-v1';
const STATUS = { im_beutel: 'Im Beutel', vorgezogen: 'Vorgezogen', ausgepflanzt: 'Ausgepflanzt' };
const TABS = ['kalender', 'aufgaben', 'anleitungen', 'garten', 'saatbeutel', 'profil'];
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
const entwurf = { id: null, titel: '', text: '', fotos: [], lage: {} };   // neuer Eintrag, bleibt beim Schließen erhalten
let eintragForm = null;          // offener Bogen: entwurf oder Kopie eines vorhandenen Eintrags
let aufMonat = 0;                // 0 = aktueller Monat, 1 = nächster …
let erledigteZeigen = false;
let jzWahl = null;               // im Rad gewählte Jahreszeit, sonst die aktuelle
const wiki = { seite: 'pflanzen', filter: '', suche: '', pflanze: null, anleitung: null, sortieren: false, alleNotizen: false, scroll: 0 };   // Zustand von „Mein Garten“
let scan = null;                 // laufender Tütchen-Scan: { fotos, text, sgId, schritt }
let saatOffen = null;            // Samen, dessen Pop-up offen ist
let saatFilter = '';             // '' = alle, 'blumen' oder 'nutzpflanzen'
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
  nachtragen(store);
  for (const s of d.saatgut) s.haltbar_bis = haltbarText(s.haltbar_bis);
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
function tl(taetigkeit) { return TAETIGKEITEN[taetigkeit] || { label: taetigkeit.replace(EIGEN, ''), icon: '' }; }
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

const benutzteFotos = () => new Set([...store.tagebuch, ...store.daten.saatgut].flatMap((e) => e.fotos || []));

async function verwaisteFotosLoeschen() {
  try {
    const benutzt = benutzteFotos();
    for (const id of await alleFotoIds()) if (!benutzt.has(id)) await fotoLoeschen(id);
  } catch (e) { /* ohne Fotospeicher weitermachen */ }
}

// ---------- Ansicht: Gartentagebuch (Startseite) ----------

const STIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const KAMERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

function galerie(ids, lage = {}) {
  if (!ids || !ids.length) return '';
  const mehrere = ids.length > 1;
  return `<div class="tb-fotos"><div class="galerie${mehrere ? ' mehrere' : ''}">${ids.map((id) => `<span class="bild"><img data-foto="${esc(id)}" data-action="foto-gross" data-id="${esc(id)}" alt="Foto" style="${lageStil(lage[id])}"></span>`).join('')}</div>${mehrere ? `<span class="zaehler">1 von ${ids.length}</span>` : ''}</div>`;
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
  return `<li class="tb-eintrag">${galerie(e.fotos, e.lage)}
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

  // Tagebuch: nur der gewählte Tag, neueste Einträge zuerst
  const vomTag = store.tagebuch.filter((e) => e.datum === gewaehltKey).sort((a, b) => b.erstellt.localeCompare(a.erstellt));
  const tagText = `${kalTag.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}${vomTag.length ? '' : ': noch kein Eintrag'}`;
  const letzter = vomTag.length ? null : naechsterEintragsTag(-1);

  return `${wetterZeile()}<div class="kalender">
      <div class="kal-kopf"><h2>${MONATE[kalMonat]} ${kalJahr}</h2>
        <button data-action="monat" data-schritt="-1" aria-label="Vorheriger Monat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button>
        <button data-action="monat" data-schritt="1" aria-label="Nächster Monat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>
      <div class="wochentage">${wochentage}</div>
      <div class="tage">${zellen}</div>
    </div>
    <section class="tagebuch">
      <div class="tb-leiste"><div><h2>Tagebuch</h2><p class="meta">${tagText}</p></div>
        <button class="knopf salbei" data-action="eintrag-neu">${PLUS}Eintrag</button></div>
      <ul class="tb-liste">${vomTag.map(eintragKarte).join('')}</ul>
      ${letzter ? `<button class="textknopf tb-letzter" data-action="tag" data-datum="${letzter}">Vorheriger Eintrag: ${esc(langesDatum(letzter))}</button>` : ''}
    </section>`;
}

// ---------- Wetter ----------

const WETTER_KEY = 'garten-wetter';   // getrennt von den Gartendaten, gehört nicht in die Sicherung
const WETTER_PAUSE = 45 * 60000;
let wetter = null;
let wetterLaeuft = false;
let orte = [];                        // Treffer der Ortssuche
try { wetter = JSON.parse(localStorage.getItem(WETTER_KEY)); } catch (e) { /* wird neu geholt */ }

const holen = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error(`Wetterdienst: ${res.status}`);
  return res.json();
};

async function wetterHolen() {
  const { ort } = store.profil;
  if (!ort || wetterLaeuft || (wetter && Date.now() - wetter.geholt < WETTER_PAUSE)) return;
  wetterLaeuft = true;
  try {
    const neu = wetterLesen(await holen(wetterUrl(ort)));
    if (store.profil.ort !== ort) return;   // inzwischen anderen Ort gewählt
    wetter = neu;
    try { localStorage.setItem(WETTER_KEY, JSON.stringify(wetter)); } catch (e) { /* dann ohne Zwischenspeicher */ }
  } catch (e) { /* offline: der letzte Stand bleibt stehen */ } finally { wetterLaeuft = false; }
  const zeile = document.getElementById('wetter');
  if (zeile) zeile.outerHTML = wetterZeile();
  if (document.getElementById('wetter-bogen')) zeigeWetter();
  if (store.profil.ort !== ort) wetterHolen();
}

const regenText = (t) => (t.chance >= 20 ? `Regen ${t.chance} %` : 'trocken');
const PFEIL = '<svg class="wetter-pfeil" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';

// Schmale Zeile über dem Kalender
function wetterZeile() {
  if (!store.profil.ort) return `<button id="wetter" class="wetter" data-action="wetter-ort">${wetterBild(2)}<span class="wetter-text"><b>Wetter einrichten</b><small>Ort wählen, dann siehst du Vorhersage und Frostwarnung</small></span>${PFEIL}</button>`;
  const w = wetter && kommendes(wetter);
  if (!w || !w.tage.length) return `<button id="wetter" class="wetter" data-action="wetter">${wetterBild(3)}<span class="wetter-text"><b>Wetter</b><small>${navigator.onLine ? 'wird geladen' : 'Gerade keine Verbindung'}</small></span>${PFEIL}</button>`;
  const heute = w.tage[0];
  const frost = frostnaechte(wetter).find((n) => n.abstand <= 2);
  return `<button id="wetter" class="wetter" data-action="wetter">${wetterBild(w.aktuell.code, w.aktuell.tag)}<b class="wetter-jetzt">${grad(w.aktuell.temp)}</b>
    <span class="wetter-text"><b>${esc(wetterWort(w.aktuell.code))}</b><small>${grad(heute.min)} bis ${grad(heute.max)} · ${regenText(heute)}</small></span>${PFEIL}
    ${frost ? `<span class="wetter-frost">${wetterBild('frost')}${esc(frostText(frost))}</span>` : ''}</button>`;
}

const wetterKopf = (titel, unter) => `<div class="ein-kopf"><div><h2>${titel}</h2>${unter ? `<p class="meta">${unter}</p>` : ''}</div><button class="rund" data-action="schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;

function zeigeWetter() {
  aktivesForm = null;
  const w = wetter && kommendes(wetter);
  const { ort } = store.profil;
  const fuss = `<div class="bogen-knoepfe"><button class="knopf leise" data-action="wetter-ort">Ort ändern</button></div>
    <p class="wiki-quelle">Wetterdaten: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a> (CC BY 4.0)</p>`;
  if (!w || !w.tage.length) {
    oeffnen(`<div id="wetter-bogen">${wetterKopf('Wetter', esc(ort.name))}<p class="leer">${wetterLaeuft ? 'Das Wetter wird geladen.' : 'Das Wetter konnte nicht geladen werden. Sobald du Internet hast, versucht es die App wieder.'}</p>${fuss}</div>`);
    return;
  }
  const stand = new Date(wetter.geholt);
  const standText = `${datumKey(stand) === datumKey(new Date()) ? '' : `${stand.toLocaleDateString('de-DE', { weekday: 'short' })} `}${stand.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
  const naechte = frostnaechte(wetter);
  const kaelteste = Math.min(...naechte.map((n) => n.min));
  const tipps = naechte.length ? frostTipps(store.daten, kaelteste, new Date()) : [];
  const [tief, hoch] = [Math.min(...w.tage.map((t) => t.min)), Math.max(...w.tage.map((t) => t.max))];
  const spanne = Math.max(1, hoch - tief);
  oeffnen(`<div id="wetter-bogen">${wetterKopf('Wetter', `${esc(ort.name)} · Stand ${standText}`)}
    <div class="wetter-gross">${wetterBild(w.aktuell.code, w.aktuell.tag)}<b>${grad(w.aktuell.temp)}</b><span>${esc(wetterWort(w.aktuell.code))}<small>${grad(w.tage[0].min)} bis ${grad(w.tage[0].max)}</small></span></div>
    ${naechte.length ? `<section class="frost-karte"><h3>${wetterBild('frost')}Frostwarnung</h3>
      <ul>${naechte.map((n) => `<li><span>${esc(n.wann.replace(/^in der /, '').replace(/^h/, 'H'))}<small>${{ streng: 'Strenger Frost', frost: 'Frost', boden: 'Bodenfrost möglich' }[n.stufe]}</small></span><b>${grad(n.min)}</b></li>`).join('')}</ul>
      ${tipps.map((t) => `<p><b>${esc(t.titel)}</b>${esc(t.text)}</p>`).join('')}</section>` : '<p class="hinweis-box">Kein Frost in den nächsten Nächten.</p>'}
    <h3 class="wetter-titel">Nächste Stunden</h3>
    <div class="wetter-stunden">${w.stunden.slice(0, 24).map((s, i) => `<div><small>${i ? `${Number(s.zeit.slice(11))} Uhr` : 'Jetzt'}</small>${i ? wetterBild(s.code, s.tag) : wetterBild(w.aktuell.code, w.aktuell.tag)}<b>${grad(i ? s.temp : w.aktuell.temp)}</b><small>${s.chance >= 20 ? `${s.chance} %` : ''}</small></div>`).join('')}</div>
    <h3 class="wetter-titel">Nächste Tage</h3>
    <ul class="wetter-tage">${w.tage.map((t) => `<li><span class="wt-name">${tagName(t.datum, w.nun)}<small>${t.regen >= 0.1 ? `${t.regen.toLocaleString('de-DE', { maximumFractionDigits: t.regen < 10 ? 1 : 0 })} mm` : 'trocken'}</small></span>
      <span class="wt-bild" role="img" aria-label="${esc(wetterWort(t.code))}">${wetterBild(t.code)}</span><span${t.min <= 0 ? ' class="kalt"' : ''}>${grad(t.min)}</span>
      <span class="wt-spur"><i style="left:${((t.min - tief) / spanne) * 100}%;right:${((hoch - t.max) / spanne) * 100}%"></i></span><b>${grad(t.max)}</b></li>`).join('')}</ul>
    ${fuss}</div>`);
}

function zeigeOrtForm(meldung = '', suche = '') {
  aktivesForm = { onSave: (w) => { ortSuchen(w.ort.trim()); return 'offen'; } };
  oeffnen(`${wetterKopf('Ort für das Wetter', store.profil.ort ? `Bisher: ${esc(store.profil.ort.name)}` : '')}
    <form id="bogen" novalidate><label class="fl"><span>Stadtteil oder Ort</span><input type="text" name="ort" value="${esc(suche)}" maxlength="60" autocomplete="off" enterkeyhint="search"></label>
      <p class="fehler"${meldung ? '' : ' hidden'}>${esc(meldung)}</p>
      <div class="bogen-knoepfe"><button class="knopf salbei" type="submit">Suchen</button>
        <button class="knopf leise" type="button" data-action="wetter-hier">Meinen Standort verwenden</button></div></form>
    ${orte.length ? `<ul class="ort-liste">${orte.map((o, i) => `<li><button data-action="wetter-ort-nehmen" data-i="${i}"><b>${esc(o.name)}</b><small>${esc(o.zusatz)}</small></button></li>`).join('')}</ul>` : ''}
    <p class="meta">An den Wetterdienst Open-Meteo gehen nur dein Suchwort und die ungefähre Lage des Ortes. Dein Name und deine Gartendaten bleiben auf dem Gerät.</p>`);
}

async function ortSuchen(name) {
  if (name.length < 2) { zeigeOrtForm('Bitte einen Ort eingeben.', name); return; }
  const knopf = $sheet.querySelector('[type=submit]');
  knopf.disabled = true; knopf.textContent = 'Sucht';
  let meldung = '';
  try {
    orte = orteLesen(await holen(ortUrl(name)));
    if (!orte.length) meldung = /\d/.test(name) ? 'Die Suche kennt nicht jede Postleitzahl. Bitte gib den Namen vom Stadtteil oder Ort ein.' : 'Dazu wurde nichts gefunden. Versuch es mit dem Namen der Stadt.';
  } catch (e) { orte = []; meldung = 'Die Suche hat nicht geklappt. Bist du mit dem Internet verbunden?'; }
  if (knopf.isConnected) zeigeOrtForm(meldung, name);   // sonst wurde der Bogen inzwischen geschlossen
}

function ortSetzen(ort) {
  store.profil.ort = ort;
  orte = [];
  wetter = null;
  localStorage.removeItem(WETTER_KEY);
  speichern();
  schliesseSheet();
  render();
  wetterHolen();
}

function ortVomGeraet() {
  const knopf = $sheet.querySelector('[data-action="wetter-hier"]');
  const fehler = () => { if (knopf.isConnected) zeigeOrtForm('Dein Standort ist gerade nicht verfügbar. Such den Ort bitte über den Namen.'); };
  if (!navigator.geolocation) { fehler(); return; }
  knopf.disabled = true; knopf.textContent = 'Standort wird ermittelt';
  navigator.geolocation.getCurrentPosition(({ coords }) => { if (knopf.isConnected) ortSetzen({ name: 'Mein Standort', lat: runden(coords.latitude), lon: runden(coords.longitude) }); }, fehler, { timeout: 15000, maximumAge: 600000 });
}

// ---------- Bogen: Tagebucheintrag anlegen oder bearbeiten ----------

function zeigeEintragForm() {
  const f = eintragForm;
  const datum = f.id ? f.datum : datumKey(kalTag);
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  aktivesForm = null;
  oeffnen(`<div class="ein-kopf"><div><h2>${f.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2><p class="meta">${esc(langesDatum(datum))}${!f.id && f.pflanze && artVon(f.pflanze) ? ` · ${esc(artVon(f.pflanze).name)}` : ''}</p></div>
      <button class="rund" data-action="schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="ein-fotos">${f.fotos.map((id) => `<div class="ein-foto" data-id="${esc(id)}"><button class="bild" data-action="foto-lage" data-id="${esc(id)}" aria-label="Foto zurechtschieben"><img data-foto="${esc(id)}" alt="Foto" style="${lageStil(f.lage[id])}"></button><button class="foto-weg" data-action="foto-weg" data-id="${esc(id)}" aria-label="Foto entfernen">×</button>${f.fotos.length > 1 ? GRIFF.replace('Verschieben', 'Tauschen') : ''}</div>`).join('')}
      <label class="foto-knopf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Foto<input type="file" accept="image/*" multiple data-feld="ein-fotos"></label></div>
    ${f.fotos.length ? `<p class="meta foto-hilfe">Foto antippen, um es zurechtzuschieben.${f.fotos.length > 1 ? ' Am Griff ziehen, um die Reihenfolge zu tauschen.' : ''}</p>` : ''}
    <input class="feld" data-feld="ein-titel" value="${esc(f.titel)}" placeholder="Überschrift" aria-label="Überschrift" maxlength="80">
    <textarea class="feld" data-feld="ein-text" rows="4" maxlength="2000" placeholder="Was ist im Garten passiert?" aria-label="Text">${esc(f.text)}</textarea>
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="eintrag-speichern">Eintrag speichern</button>
      ${f.id ? `<button class="knopf warn" data-action="eintrag-loeschen" data-id="${esc(f.id)}">Eintrag löschen</button>` : ''}</div>`);
  fotosLaden($sheet, sheetUrls);
}

// Ausschnitt eines Fotos für das Quadrat im Tagebuch wählen
function zeigeAusschnitt(id) {
  const f = eintragForm;
  if (!f) return;
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const lage = f.lage[id] || MITTIG;
  oeffnen(`<div class="ein-kopf"><div><h2>Foto zurechtschieben</h2><p class="meta">Mit einem Finger schieben, mit zwei Fingern vergrößern.</p></div></div>
    <div class="ausschnitt"><img data-foto="${esc(id)}" alt="Foto" draggable="false" style="${lageStil(lage)}"></div>
    <label class="ausschnitt-zoom"><span>Vergrößern</span><input type="range" min="1" max="4" step="0.02" value="${lage.z}"></label>
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="foto-lage-fertig">Fertig</button></div>`);
  fotosLaden($sheet, sheetUrls);
  const regler = $sheet.querySelector('.ausschnitt-zoom input');
  const buehne = $sheet.querySelector('.ausschnitt');
  const { zoomen } = ausschnittWaehlen(buehne, buehne.firstElementChild, lage, (l) => {
    f.lage[id] = { x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10, z: Math.round(l.z * 100) / 100 };
    regler.value = l.z;
  });
  regler.addEventListener('input', () => zoomen(Number(regler.value)));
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
    <div class="mitte"><b>${esc(t.name)}${t.quelle === 'saatgut' ? ' <span class="chip">Saatbeutel</span>' : ''}</b>${t.hinweis ? `<span class="zl-hinweis">${esc(t.hinweis)}</span>` : ''}<small>${esc(fensterLabel(t))}${t.art === 'pflicht' ? '<span class="kritisch">Zeitkritisch</span>' : ''}${uebersprungen ? ' · übersprungen' : ''}</small></div>
    <button class="stift stern" data-action="wichtig" data-wk="${esc(wichtigKey(t))}" aria-pressed="${wichtig}" aria-label="${wichtig ? 'Nicht mehr hervorheben' : 'Als wichtig hervorheben'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg></button>
    ${bearbeitbar ? `<button class="stift" data-action="aufg-edit" data-quelle="${t.quelle}" data-id="${esc(t.quelleId)}" data-art="${esc(t.artId || '')}" data-i="${t.fensterIndex}" data-key="${esc(key)}" aria-label="Bearbeiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>` : ''}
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
    const offen = imMonat.filter((x) => !store.erledigt[taskKey(x.t, x.jahr)] && !store.uebersprungen[taskKey(x.t, x.jahr)]).length;
    return { m, jahr, imMonat, offen };
  };

  const chips = Array.from({ length: 12 }, (_, k) => {
    const { m, jahr } = monatInfo(k);
    return `<button data-action="aufg-monat" data-k="${k}" aria-pressed="${k === aufMonat}">${MON_KURZ[m]}${jahr !== jahr0 ? ` ${String(jahr).slice(2)}` : ''}</button>`;
  }).join('');

  const { m, jahr, imMonat, offen } = monatInfo(aufMonat);
  const beginntHier = (t) => (Math.floor(parseSlot(t.von) / 3) === m ? 1 : 0);
  const sortieren = (a, b) => ((b.t.art === 'pflicht') - (a.t.art === 'pflicht')) || (beginntHier(b.t) - beginntHier(a.t)) || (parseSlot(a.t.von) - parseSlot(b.t.von)) || a.t.name.localeCompare(b.t.name, 'de');
  const erledigt = (x) => !!(store.erledigt[taskKey(x.t, x.jahr)] || store.uebersprungen[taskKey(x.t, x.jahr)]);
  const sichtbar = (x) => erledigteZeigen || !erledigt(x);
  const aufgaben = [...imMonat].sort(sortieren);
  const nFertig = imMonat.filter(erledigt).length;

  const wichtigX = (x) => !!store.wichtig[wichtigKey(x.t)];
  const gruppen = (items) => {
    const wichtige = items.filter((x) => wichtigX(x) && sichtbar(x));
    const kopf = wichtige.length ? `<div class="gruppe wichtig-gruppe"><h3>Wichtig</h3>${wichtige.map((x) => aufgabeZeile(x.t, x.jahr)).join('')}</div>` : '';
    return kopf + reihenfolge(store.daten).map((tat) => {
      const zs = items.filter((x) => x.t.taetigkeit === tat && sichtbar(x) && !wichtigX(x));
      if (!zs.length) return '';
      return `<div class="gruppe"><h3>${esc(tl(tat).label)}</h3>${zs.map((x) => aufgabeZeile(x.t, x.jahr)).join('')}</div>`;
    }).join('');
  };

  let html = `<div class="aufg-fix"><div class="monatschips" id="monatschips">${chips}</div>
    <div class="aufg-kopf"><h2>${MONATE[m]}${jahr !== jahr0 ? ' ' + jahr : ''}</h2><span>${offen ? `${offen} offen` : 'nichts offen'}</span></div>
    <div class="aufg-jz">${jahreszeitenIm(m).map((z) => `<button data-action="jz-auf" data-id="${z.id}">${esc(z.name)}</button>`).join('')}</div></div>`;
  html += gruppen(aufgaben) || `<div class="leer-karte"><b>${aufgaben.length ? 'Alles erledigt' : 'Nichts zu tun'}</b>${aufgaben.length ? 'In diesem Monat ist nichts mehr offen.' : 'In diesem Monat steht keine Aufgabe an.'}</div>`;
  if (nFertig) html += `<div class="aufg-fuss"><span>${nFertig} erledigt</span><button data-action="erledigt-zeigen">${erledigteZeigen ? 'Ausblenden' : 'Anzeigen'}</button></div>`;
  html += '<button class="knopf klein neu-aufgabe" data-action="pf-neu">+ Eigene Aufgabe</button>';
  return html;
}

// ---------- Ansicht: Blühkalender ----------

function viewBluehen() {
  const heute = new Date();
  const suche = wiki.suche.trim().toLowerCase();
  const zeilen = bluetenZeilen(store.daten).filter((z) => `${z.name} ${z.notiz}`.toLowerCase().includes(suche));
  if (!zeilen.length) return `<p class="wiki-leer">${suche ? 'Keine Pflanze gefunden.' : 'Hier ist noch nichts eingetragen.'}</p>`;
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

const ZURUECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>';
const FILTER = [['', 'Alle'], ['pflanzen', 'Blumen & Stauden'], ['baeume', 'Bäume'], ['nutzpflanzen', 'Nutzpflanzen']];
const TEIL = { A: 'Anfang', M: 'Mitte', E: 'Ende' };
const slotLang = (s) => { const [m, t] = s.split('-'); return `${TEIL[t]} ${MONATE[parseInt(m, 10) - 1]}`; };
const kurzName = (art) => art.name.replace(/\s*\([^)]*\)/g, '').trim() || art.name;   // ohne Zusatz in Klammern
const pflanzeOffen = () => store.daten.gartenpflanzen.find((g) => g.id === wiki.pflanze && artVon(g.art));

// Kurzer Text unter der Kachel: Erntebeginn oder Blütezeit in Monaten
// Offene Aufgaben der Gartenpflanzen: laufende zuerst, danach die der nächsten zwei Monate
function gartenAufgaben(gpId = null) {
  const heute = new Date();
  const slot = todaySlot(heute);
  const laeuft = [];
  const bald = [];
  for (const t of buildTasks(store.daten)) {
    if (t.quelle !== 'garten' || (gpId && t.quelleId !== gpId)) continue;
    const aktiv = isActive(t, slot);
    const beginn = parseSlot(t.von);
    const warten = aktiv ? 0 : (beginn - slot + 36) % 36;
    if (warten > 6) continue;
    const jahr = aktiv ? windowYear(t, heute) : heute.getFullYear() + (beginn < slot ? 1 : 0);
    const key = taskKey(t, jahr);
    if (store.erledigt[key] || store.uebersprungen[key]) continue;
    (aktiv ? laeuft : bald).push({ t, key, aktiv, warten });
  }
  return [...laeuft, ...bald.sort((a, b) => a.warten - b.warten)];
}

function kacheln() {
  const suche = wiki.suche.trim().toLowerCase();
  const treffer = store.daten.gartenpflanzen
    .map((gp) => ({ gp, art: artVon(gp.art) }))
    .filter(({ gp, art }) => art && (!wiki.filter || gp.kategorie === wiki.filter))
    .filter(({ gp, art }) => `${art.name} ${gp.notiz || ''}`.toLowerCase().includes(suche));
  if (!treffer.length) return `<p class="wiki-leer">${suche ? 'Keine Pflanze gefunden.' : 'Hier ist noch nichts eingetragen.'}</p>`;
  return `<div class="kacheln">${treffer.map(({ gp, art }) => `<button class="kachel" data-action="wiki-pflanze" data-id="${esc(gp.id)}">
    <img src="bilder/${bildName(art.id)}.jpg" alt=""><b>${esc(kurzName(art))}</b></button>`).join('')}</div>`;
}

function wikiPflanzen() {
  const anzahl = (k) => store.daten.gartenpflanzen.filter((g) => !k || g.kategorie === k).length;
  return `<div class="wiki-lauf filter">${FILTER.map(([k, t]) => `<button data-action="wiki-filter" data-k="${k}" aria-pressed="${wiki.filter === k}">${esc(t)} (${anzahl(k)})</button>`).join('')}</div>
    <div id="wiki-gitter">${kacheln()}</div>
    <button class="knopf leise wiki-breit" data-action="wiki-sortieren">Reihenfolge ändern</button>`;
}

function wikiSortieren() {
  return `<div class="wiki-sort"><p class="wiki-text">Am Griff ziehen, um die Reihenfolge zu ändern.</p><button class="knopf salbei klein" data-action="wiki-sortieren">Fertig</button></div>
    ${KATEGORIEN.map((k, i) => `<section class="wiki-teil"><h2>${esc(FILTER[i + 1][1])}</h2><div class="sortierliste" data-kategorie="${k.id}">${store.daten.gartenpflanzen.filter((g) => g.kategorie === k.id && artVon(g.art))
    .map((g) => `<div class="karte sort-zeile" data-id="${esc(g.id)}">${GRIFF}<img src="bilder/${bildName(g.art)}.jpg" alt=""><b>${esc(kurzName(artVon(g.art)))}</b></div>`).join('')}</div></section>`).join('')}`;
}

function wikiAnleitungen() {
  const [erste, ...rest] = ANLEITUNGEN;
  const heute = new Date();
  const naechste = naechsteJahreszeit(heute);
  return `<div class="anl-liste">
    <button class="anl-klein jz-karte" data-action="jz-auf">${radHtml(heute, null, false)}<span><small>Jahreszeiten im Garten</small><b>${esc(jahreszeitAm(heute).name)}</b><em>${esc(naechste.zeit.name)} in etwa ${naechste.tage} ${naechste.tage === 1 ? 'Tag' : 'Tagen'}</em></span></button>
    <button class="anl-gross" data-action="wiki-anleitung" data-id="${erste.id}"><img src="bilder/${erste.bild}.svg" alt=""><span><b>${esc(erste.titel)}</b><em>${esc(erste.kurz)}</em></span></button>
    ${rest.map((a) => `<button class="anl-klein" data-action="wiki-anleitung" data-id="${a.id}"><img src="bilder/${a.bild}.jpg" alt=""><span><b>${esc(a.titel)}</b><em>${esc(a.kurz)}</em></span></button>`).join('')}</div>`;
}

// Lindas eigene Bilder (Probe) sind Fotodateien, die gezeichneten liegen daneben als SVG. Zurück zur Zeichnung: in js/wiki.js die 2 am Namen entfernen.
const EIGENE_BILDER = new Set(['flieder2', 'zierkirsche2', 'narzisse2']);
const held = (bild) => `<div class="held"><img src="bilder/${EIGENE_BILDER.has(bild) ? `${bild}-gross.jpg` : `${bild}.svg`}" alt=""><button class="rund" data-action="wiki-zurueck" aria-label="Zurück">${ZURUECK}</button></div>`;
const wissenHtml = (paare) => paare.map(([titel, text]) => `<div class="wiki-absatz"><h3>${esc(titel)}</h3><p>${esc(text)}</p></div>`).join('');
const quelleHtml = (q) => (q ? `<p class="wiki-quelle">${q.includes(',') ? 'Quellen' : 'Quelle'}: ${esc(q)}</p>` : '');

const JAHR_FARBE = { vorziehen: 'khaki', aussaeen: 'schiefer', auspflanzen: 'blau', duengen: 'khaki', bluete: 'lachs', ernten: 'salbei', schneiden: 'blau', winterschutz: 'mauve', stecken: 'sand', teilen: 'sand' };

// Balken je Tätigkeit über die zwölf Monate
function jahrBalken(zeitfenster, wort = (tat) => tl(tat).label) {
  const jeTat = new Map();
  for (const w of [...zeitfenster].sort((a, b) => parseSlot(a.von) - parseSlot(b.von))) {
    jeTat.set(w.taetigkeit, [...(jeTat.get(w.taetigkeit) || []), w]);
  }
  const marker = ((todaySlot(new Date()) + 0.5) / 36) * 100;
  const zeilen = [...jeTat].map(([tat, fenster]) => `<div class="jahr-zeile"><span>${esc(wort(tat))}</span>
    <span class="spur" role="img" aria-label="${esc(fenster.map((w) => `${slotLang(w.von)} bis ${slotLang(w.bis)}`).join(', '))}"><span class="heute" style="left:${marker}%"></span>${fenster.flatMap(balken)
    .map(([v, b]) => `<span class="balken" style="left:${(v / 36) * 100}%;width:${((b - v + 1) / 36) * 100}%;background:var(--${JAHR_FARBE[tat] || 'schiefer'})"></span>`).join('')}</span></div>`).join('');
  return `<div class="jahr-kopf"><span></span>${MON_KURZ.map((m) => `<span>${m.charAt(0)}</span>`).join('')}</div>${zeilen}`;
}

function pflegejahr(art) {
  if (!art.zeitfenster.length) return '<p class="wiki-text">Noch keine Zeiten eingetragen.</p>';
  const hinweise = art.zeitfenster.filter((w) => w.hinweis);
  return `${jahrBalken(art.zeitfenster)}
    ${hinweise.length ? `<ul class="jahr-hinweise">${hinweise.map((w) => `<li><b>${esc(tl(w.taetigkeit).label)}:</b> ${esc(w.hinweis)}</li>`).join('')}</ul>` : ''}`;
}

// Tagebucheinträge zu einer Pflanze: von ihrer Seite aus angelegt oder mit ihrem Namen im Text
function notizenZu(art) {
  // „Narzisse / Osterglocke“ zählt als zwei Namen, „Apfelbaum“ findet auch „Apfel“
  const namen = kurzName(art).split('/').map((n) => n.trim().replace(/(?<=\p{L}{4})baum$/u, '')).filter(Boolean)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const muster = new RegExp(`(^|[^\\p{L}])(${namen.join('|')})`, 'iu');
  return store.tagebuch.filter((e) => e.pflanze === art.id || muster.test(`${e.titel || ''} ${e.text || ''}`))
    .sort((a, b) => b.datum.localeCompare(a.datum) || b.erstellt.localeCompare(a.erstellt));
}

function notizKarte(e) {
  const innen = `<span class="notiz-text"><small>${esc(langesDatum(e.datum))}</small>${e.titel ? `<b>${esc(e.titel)}</b>` : ''}${e.text ? `<span>${esc(e.text)}</span>` : ''}</span>${e.fotos && e.fotos.length ? `<img data-foto="${esc(e.fotos[0])}" alt="Foto" style="${e.lage?.[e.fotos[0]] ? `object-position:${e.lage[e.fotos[0]].x}% ${e.lage[e.fotos[0]].y}%` : ''}">` : ''}`;
  return e.auto ? `<div class="notiz">${innen}</div>` : `<button class="notiz" data-action="eintrag-edit" data-id="${esc(e.id)}">${innen}</button>`;
}

function wikiPflanzenseite(gp) {
  const art = artVon(gp.art);
  const w = PFLANZEN[art.id];
  const ort = gp.bereich === 'kuebel' ? 'im Kübel' : gp.bereich === 'hochbeete' ? 'im Hochbeet' : ['blumenbeete', 'gemuesebeet'].includes(gp.bereich) ? 'im Beet' : '';
  const unter = [w && w.latein, art.typ !== 'Sonstiges' && art.typ, gp.notiz || ort].filter(Boolean).join(' · ');
  const aufgaben = gartenAufgaben(gp.id).filter((x) => x.aktiv).map(({ t, key }) => `<div class="jetzt-zeile">
    <button class="haken" data-action="toggle" data-key="${esc(key)}" data-name="${esc(t.name)}" data-tat="${esc(tl(t.taetigkeit).label)}" aria-pressed="false" aria-label="Als erledigt markieren"></button>
    <div><b>Jetzt: ${esc(tl(t.taetigkeit).label)}</b><span>bis ${slotLang(t.bis)}</span></div></div>`).join('');
  const notizen = notizenZu(art);
  const anleitung = w && ANLEITUNGEN.find((a) => a.id === w.anleitung);
  return `${held(bildName(art.id))}<article class="wiki-seite">
    <div class="wiki-titel"><h1>${esc(kurzName(art))}</h1>${unter ? `<p>${esc(unter)}</p>` : ''}</div>
    ${aufgaben}
    ${w ? `<section><h2>Steckbrief</h2><dl class="steckbrief">${w.steckbrief.map(([k, v]) => `<div><dt><span class="symbole">${symbolHtml(k, v)}</span>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : ''}
    <section><h2>Pflegejahr</h2>${pflegejahr(art)}</section>
    ${w ? `<section><h2>Gut zu wissen</h2>${wissenHtml(w.wissen)}</section>` : ''}
    ${anleitung ? `<button class="anl-klein" data-action="wiki-anleitung" data-id="${anleitung.id}"><img src="bilder/${anleitung.bild}.jpg" alt=""><span><small>Anleitung</small><b>${esc(anleitung.titel)}</b></span></button>` : ''}
    <section><div class="notiz-kopf"><h2>Aus meinem Tagebuch</h2><button class="rund salbei" data-action="wiki-notiz" data-art="${esc(art.id)}" aria-label="Eintrag hinzufügen">${PLUS}</button></div>
      ${notizen.slice(0, wiki.alleNotizen ? undefined : 3).map(notizKarte).join('') || '<p class="wiki-text">Noch kein Eintrag zu dieser Pflanze.</p>'}
      ${notizen.length > 3 && !wiki.alleNotizen ? `<button class="knopf leise wiki-breit" data-action="wiki-notizen">Alle ${notizen.length} anzeigen</button>` : ''}</section>
    <div class="knoepfe"><button class="knopf leise" data-action="gp-edit" data-id="${esc(gp.id)}">Pflanze bearbeiten</button>
      <button class="knopf leise" data-action="art-edit" data-art="${esc(art.id)}">Zeiten im Pflegejahr ändern</button></div>
    ${w ? quelleHtml(w.quelle) : ''}</article>`;
}

// Seite mit dem Rad der zehn Jahreszeiten. Unter dem Rad steht die gewählte, am Anfang die aktuelle.
const tagText = (md) => { const [m, t] = md.split('-').map(Number); return `${t}. ${MONATE[m - 1]}`; };

function wikiJahreszeiten() {
  const heute = new Date();
  const jetzt = jahreszeitAm(heute);
  const z = JAHRESZEITEN.find((x) => x.id === jzWahl) || jetzt;
  const { von, bis } = zeitraum(z);
  const pillen = (l) => `<div class="pillen">${l.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`;
  const slots = (parseSlot(bis) - parseSlot(von) + 36) % 36;
  const blueht = bluetenZeilen(store.daten).filter((p) => p.fenster.some((w) => Array.from({ length: slots + 1 }, (_, i) => (parseSlot(von) + i) % 36).some((s) => isActive(w, s)))).map((p) => kurzName(p));
  const aufgabe = (a, i) => (store.daten.pflege.some((p) => p.name === a.name)
    ? `<li><span><b>${esc(a.name)}</b><small>Steht in deinen Aufgaben</small></span></li>`
    : `<li><span><b>${esc(a.name)}</b><small>${esc(a.hinweis)}</small></span><button class="rund" data-action="jz-aufgabe" data-id="${z.id}" data-i="${i}" aria-label="${esc(a.name)} als Aufgabe eintragen">${PLUS}</button></li>`);
  return `<div class="jz-kopf"><button class="rund" data-action="wiki-zurueck" aria-label="Zurück">${ZURUECK}</button><h1>Jahreszeiten im Garten</h1></div>
    ${radHtml(heute, z.id)}
    <article class="wiki-seite jz-seite">
      <div class="wiki-titel"><h1>${esc(z.name)}</h1><p>${z === jetzt ? 'Jetzt, etwa ' : 'Etwa '}${tagText(z.beginn)} bis ${tagText(letzterTag(z))}, rund ${dauer(z)} Tage</p></div>
      ${z.text ? `<p class="jz-text">${esc(z.text)}</p>` : ''}
      <section><h2>Daran erkennst du sie</h2>${pillen(z.zeichen)}<p class="wiki-text">Je nach Wetter beginnt sie früher oder später. Es zählt, was du draußen siehst.</p></section>
      ${blueht.length ? `<section><h2>Das blüht bei dir</h2>${pillen(blueht)}</section>` : ''}
      ${z.aufgaben ? `<section><h2>Das steht an</h2><ul class="jz-aufgaben">${z.aufgaben.map(aufgabe).join('')}</ul></section>` : ''}
      ${(z.teile || []).map(([titel, paare]) => `<section><h2>${esc(titel)}</h2>${wissenHtml(paare)}</section>`).join('')}
      ${quelleHtml(z.quelle).replace('Quellen:', 'Quelle:')}
    </article>`;
}

function wikiAnleitung(a) {
  const pillen = (l) => `<div class="pillen">${l.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`;
  const vorhanden = a.aufgabe && store.daten.pflege.some((p) => p.name === a.aufgabe.name);
  return `${held(a.bild)}<article class="wiki-seite">
    <div class="wiki-titel"><h1>${esc(a.titel)}</h1><p>${esc(a.wann)}</p></div>
    ${a.schichten ? `<section><h2>Die Schichten</h2><div class="schichten">${a.schichten.map(([bild, dicke, titel, text]) => `<div><img src="bilder/${bild}.svg" alt=""><span><small>${esc(dicke)}</small><b>${esc(titel)}</b><em>${esc(text)}</em></span></div>`).join('')}<p>${esc(a.unten)}</p></div><p class="wiki-text">${esc(a.schichtText)}</p></section>
      <section><h2>Das bleibt draußen</h2>${pillen(a.draussen)}<p class="wiki-text">${esc(a.draussenText)}</p></section>
      <section><h2>Was wann wächst</h2>${a.wachsen.map(([t, l]) => `<div class="wiki-absatz"><h3>${esc(t)}</h3>${pillen(l)}</div>`).join('')}</section>` : ''}
    ${a.schritte ? `<section><h2>So geht es</h2><ol class="schritte">${a.schritte.map(([t, x]) => `<li><div><h3>${esc(t)}</h3><p>${esc(x)}</p></div></li>`).join('')}</ol></section>` : ''}
    <section><h2>Gut zu wissen</h2>${wissenHtml(a.wissen)}</section>
    ${a.aufgabe ? (vorhanden ? '<p class="wiki-text">Steht schon in deinen Aufgaben.</p>' : `<div class="knoepfe"><button class="knopf salbei" data-action="wiki-aufgabe" data-id="${a.id}">Als Aufgabe eintragen</button></div>`) : ''}
    ${quelleHtml(a.quelle)}</article>`;
}

function viewGarten() {
  const anleitung = ANLEITUNGEN.find((a) => a.id === wiki.anleitung);
  if (anleitung) return wikiAnleitung(anleitung);
  const gp = pflanzeOffen();
  if (gp) return wikiPflanzenseite(gp);
  const seite = (id, text) => `<button data-action="wiki-seite" data-k="${id}" aria-pressed="${wiki.seite === id}">${text}</button>`;
  if (wiki.sortieren) return wikiSortieren();
  return `<input class="feld wiki-suche" type="search" data-feld="wiki-suche" value="${esc(wiki.suche)}" placeholder="Pflanze suchen" aria-label="Pflanze suchen" autocomplete="off">
    <div class="wiki-segment">${seite('pflanzen', 'Pflanzen')}${seite('bluehen', 'Blühkalender')}</div>${wiki.seite === 'pflanzen' ? wikiPflanzen() : `<div id="wiki-gitter">${viewBluehen()}</div>`}`;
}

function viewAnleitungen() {
  if (wiki.anleitung === 'jahreszeiten') return wikiJahreszeiten();
  const anleitung = ANLEITUNGEN.find((a) => a.id === wiki.anleitung);
  return anleitung ? wikiAnleitung(anleitung) : wikiAnleitungen();
}

// Seite öffnen und beim Zurückgehen wieder an derselben Stelle der Übersicht landen
function wikiOeffnen(ziel) {
  if (!wiki.pflanze && !wiki.anleitung) wiki.scroll = window.scrollY;
  Object.assign(wiki, { alleNotizen: false }, ziel);
  render();
  window.scrollTo(0, 0);
}

function wikiZurueck() {
  if (wiki.anleitung) wiki.anleitung = null; else wiki.pflanze = null;
  render();
  window.scrollTo(0, wiki.pflanze ? 0 : wiki.scroll);
}

// ---------- Ansicht: Saatbeutel ----------

const saatGruppe = (art) => (kategorieFuer(art) === 'nutzpflanzen' || art.typ === 'Kraut' ? 'nutzpflanzen' : 'blumen');
const saatFenster = (art) => art.zeitfenster.filter((w) => w.art !== 'info' && SAAT.includes(w.taetigkeit));

function viewSaatbeutel() {
  const slot = todaySlot(new Date());
  const alle = store.daten.saatgut.map((sg) => ({ sg, art: artVon(sg.art) })).filter((x) => x.art);
  const knopf = (k, text) => `<button data-action="saat-filter" data-k="${k}" aria-pressed="${saatFilter === k}">${text} (${alle.filter((x) => !k || saatGruppe(x.art) === k).length})</button>`;
  const zeilen = alle.filter((x) => !saatFilter || saatGruppe(x.art) === saatFilter).map(({ sg, art }) => {
    const aktiv = saatFenster(art).find((w) => isActive(w, slot));
    return `<button class="saat-zeile" data-action="saat-auf" data-id="${esc(sg.id)}"><img src="bilder/${bildName(art.id)}.jpg" alt="">
      <span><b>${esc(art.name)}</b>${sg.sorte ? `<em>${esc(sg.sorte)}</em>` : ''}<small>${sg.haltbar_bis ? `Haltbar bis ${esc(sg.haltbar_bis)}` : 'Haltbarkeit nicht eingetragen'}</small>
      ${aktiv || sg.status !== 'im_beutel' ? `<span class="saat-chips">${aktiv ? `<span class="chip gruen">${esc(saatWort(aktiv.taetigkeit))}: jetzt</span>` : ''}${sg.status !== 'im_beutel' ? `<span class="chip">${esc(STATUS[sg.status] || sg.status)}</span>` : ''}</span>` : ''}</span></button>`;
  }).join('');
  return `<div class="saat-knoepfe"><button class="knopf salbei" data-action="scan-neu">${KAMERA}Tütchen scannen</button><button class="knopf leise" data-action="sg-neu">Von Hand</button></div>
    <div class="wiki-lauf filter saat-filter">${knopf('', 'Alle')}${knopf('blumen', 'Blumen')}${knopf('nutzpflanzen', 'Nutzpflanzen')}</div>
    ${zeilen ? `<div class="saat-liste">${zeilen}</div>` : `<p class="leer">${alle.length ? 'In dieser Gruppe ist noch kein Saatgut.' : 'Noch kein Saatgut eingetragen.'}</p>`}`;
}

// Alle Angaben zu einem Samen als Pop-up. Die Fotos der Packung bleiben gespeichert, sind aber erst auf Wunsch zu sehen.
function zeigeSamen(id, mitFotos = false) {
  const sg = store.daten.saatgut.find((x) => x.id === id);
  const art = sg && artVon(sg.art);
  if (!art) { schliesseSheet(); return; }
  saatOffen = id;
  aktivesForm = null;
  artEditId = null;
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const fenster = saatFenster(art);
  const zeiten = art.zeitfenster.filter((w) => fenster.includes(w) || ['bluete', 'ernten'].includes(w.taetigkeit)).sort((a, b) => parseSlot(a.von) - parseSlot(b.von));
  const zeilen = zeiten.map((w) => `<li><strong>${esc(saatWort(w.taetigkeit))}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`).join('');
  const angaben = [['Stand', STATUS[sg.status] || sg.status], ['Menge', sg.menge], ['Haltbar bis', sg.haltbar_bis || 'nicht eingetragen'], ['Standort', sg.standort], ['Abstand', sg.abstand], ['Saattiefe', sg.tiefe], ['Keimdauer', sg.keimdauer], ['Höhe', sg.hoehe]].filter(([, wert]) => wert);
  const fotos = sg.fotos || [];
  oeffnen(`<div class="form-kopf saat-kopf"><img src="bilder/${bildName(art.id)}.jpg" alt=""><div><h2>${esc(art.name)}</h2>${sg.sorte ? `<p class="meta">${esc(sg.sorte)}</p>` : ''}</div>
      <button class="rund" data-action="sg-edit" data-id="${esc(sg.id)}" aria-label="Bearbeiten">${STIFT}</button>
      <button class="rund" data-action="schliessen" aria-label="Schließen">${KREUZ}</button></div>
    <dl class="saat-angaben">${angaben.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${zeilen ? `<div class="saat-jahr">${jahrBalken(zeiten, saatWort)}</div><ul class="fenster">${zeilen}</ul>` : '<p class="leer">Noch keine Zeiten eingetragen.</p>'}
    ${sg.hinweis ? `<h3 class="saat-titel">Aussaathinweise</h3><p class="saat-hinweis">${esc(sg.hinweis)}</p>` : ''}
    ${art.geprueft === false ? '<p class="meta">Richtwert, noch nicht mit der Packung abgeglichen.</p>' : ''}
    ${fotos.length ? `<button class="textknopf saat-fotoknopf" data-action="saat-fotos" aria-expanded="${mitFotos}">${KAMERA}Fotos der Packung (${fotos.length})</button>
    <div class="saat-packung"${mitFotos ? '' : ' hidden'}><div class="saat-fotos">${fotos.map((f) => `<img data-foto="${esc(f)}" data-action="foto-gross" data-id="${esc(f)}" alt="Foto der Packung">`).join('')}</div>
      <button class="textknopf" data-action="scan-neu" data-id="${esc(sg.id)}">Neu scannen</button></div>`
    : `<div class="bogen-knoepfe"><button class="knopf salbei saat-scan" data-action="scan-neu" data-id="${esc(sg.id)}">${KAMERA}Tütchen scannen</button></div>`}`);
  fotosLaden($sheet, sheetUrls);
}

// Nach dem Speichern wieder das Pop-up des Samens zeigen
function zurueckZumSamen(id) {
  speichern();
  render();
  zeigeSamen(id);
  return 'offen';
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
    <section><h2>Ort für das Wetter</h2>
      <div class="ort-zeile"><span>${store.profil.ort ? esc(store.profil.ort.name) : 'Noch kein Ort gewählt'}</span><button class="knopf leise" data-action="wetter-ort">${store.profil.ort ? 'Ändern' : 'Wählen'}</button></div>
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

const TITEL = { aufgaben: 'Aufgaben', anleitungen: 'Anleitungen', garten: 'Mein Garten', saatbeutel: 'Saatbeutel', profil: 'Profil' };

function render() {
  const heute = new Date();
  $titel.textContent = tab === 'kalender' ? begruessung(heute, store.profil.name) : TITEL[tab];
  $untertitel.textContent = tab === 'garten' && wiki.seite === 'bluehen' ? 'Was blüht wann im Garten' : heute.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const wikiSeite = (tab === 'garten' || tab === 'anleitungen') && !!(wiki.anleitung === 'jahreszeiten' || ANLEITUNGEN.some((a) => a.id === wiki.anleitung) || pflanzeOffen());
  const imBluehen = wiki.seite === 'bluehen';
  const $plus = document.getElementById('kopf-plus');
  $plus.hidden = tab !== 'garten' || wiki.sortieren;
  $plus.dataset.action = imBluehen ? 'bluete-neu' : 'gp-neu';
  $plus.setAttribute('aria-label', imBluehen ? 'Pflanze zum Blühkalender hinzufügen' : 'Pflanze hinzufügen');
  const $jz = document.getElementById('kopf-jz');
  $jz.hidden = tab !== 'kalender';
  $jz.textContent = jahreszeitAm(heute).name;
  document.body.classList.toggle('wiki-offen', wikiSeite);
  const ansicht = { kalender: viewKalender, aufgaben: viewAufgaben, anleitungen: viewAnleitungen, garten: viewGarten, saatbeutel: viewSaatbeutel, profil: viewProfil }[tab];
  viewUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  $view.innerHTML = ansicht();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  document.getElementById('profil-knopf').setAttribute('aria-current', tab === 'profil' ? 'page' : 'false');
  fotosLaden($view, viewUrls);
  jahreszeitAnwenden(heute);
}

// Die Monatsleiste der Aufgaben sitzt genau unter dem Kopf. Dessen Höhe ändert sich mit Schriftgröße und Drehen des Geräts.
const $kopf = document.querySelector('header');
const kopfMessen = () => { const h = $kopf.getBoundingClientRect().height; if (h) document.documentElement.style.setProperty('--kopf-h', `${h}px`); };
new ResizeObserver(kopfMessen).observe($kopf, { box: 'border-box' });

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
  kopfMessen();
}

function schliesseSheet() {
  viewer = null;
  if (scan) { scanFotosLoeschen(scan); scan = null; }
  eintragVerwerfen();
  schliessen();
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  aktivesForm = null;
  artEditId = null;
  saatOffen = null;
  sicherung = null;
}

// ---------- Eingabemasken ----------

const KREUZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const DISKETTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4M7.5 20v-6.5h9V20"/></svg>';
// Kopf eines Formulars: bleibt beim Scrollen stehen, damit Speichern und Schließen immer erreichbar sind
const formKopf = (titel, zu = 'schliessen') => `<div class="form-kopf"><h2>${esc(titel)}</h2>
    <button class="rund salbei" type="submit" form="bogen" aria-label="Speichern">${DISKETTE}</button>
    <button class="rund" type="button" data-action="${zu}" aria-label="Schließen">${KREUZ}</button></div>`;

function zeigeForm({ titel, felder, speichern: knopf = 'Speichern', loeschen = null, abbrechen = 'schliessen', extra = null, onSave }) {
  aktivesForm = { extra: extra && extra.aktion, onSave, onDelete: loeschen && loeschen.aktion, bestaetigung: (loeschen && loeschen.bestaetigung) || 'Wirklich entfernen?' };
  oeffnen(`${formKopf(titel, abbrechen)}
    <form id="bogen" novalidate>
      ${felder.map(feldHtml).join('')}
      <p class="fehler" hidden></p>
      <div class="bogen-knoepfe">
        <button class="knopf" type="submit">${esc(knopf)}</button>
        ${extra ? `<button class="knopf leise" type="button" data-action="form-extra">${esc(extra.text)}</button>` : ''}
        ${loeschen ? `<button class="knopf warn" type="button" data-action="form-loeschen">${esc(loeschen.text)}</button>` : ''}
      </div>
    </form>`);
}

// Eine Pflanze wird nur über ihren Namen gewählt. Gibt es sie schon, gehören ihre Zeiten dazu, sonst wird sie neu angelegt.
const nameFeld = (wert = '') => ({ name: 'artName', label: 'Name der Pflanze', typ: 'text', wert, platzhalter: 'z. B. Tomate' });
const gruppeFeld = (wert = '') => ({ name: 'gruppe', label: 'Gruppe', typ: 'knoepfe', wert, optionen: [{ wert: 'blumen', label: 'Blumen' }, { wert: 'nutzpflanzen', label: 'Nutzpflanzen' }] });

function artNachName(name) {
  const formen = (n) => [n, n.replace(/\([^)]*\)/g, ''), ...n.replace(/\([^)]*\)/g, '').split('/')].map((x) => x.toLowerCase().trim());
  const gesucht = name.toLowerCase().trim();
  return store.daten.pflanzenarten.find((a) => a.name.toLowerCase() === gesucht) || store.daten.pflanzenarten.find((a) => formen(a.name).includes(gesucht));
}

function artAufloesen(werte) {
  const name = (werte.artName || '').trim();
  if (!name) return { fehler: 'Bitte den Namen der Pflanze eintragen.' };
  let art = artNachName(name);
  if (!art) {
    art = { id: eindeutigeId(slug(name), store.daten.pflanzenarten), name, typ: typVon(name) || 'Sonstiges', geprueft: false, zeitfenster: [] };
    store.daten.pflanzenarten.push(art);
  }
  gruppeSetzen(art, werte.gruppe);
  return { artId: art.id };
}

function gruppeSetzen(art, gruppe) {
  if (gruppe && gruppe !== saatGruppe(art)) art.typ = gruppe === 'nutzpflanzen' ? 'Gemüse' : 'Blume';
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

const HALTBAR_FEHLER = { fehler: 'Bitte die Haltbarkeit als Monat und Jahr eintragen, zum Beispiel 12/2029.' };
const SAAT_ANGABEN = [
  { name: 'standort', label: 'Standort', platzhalter: 'z. B. sonnig' },
  { name: 'abstand', label: 'Pflanzabstand', platzhalter: 'z. B. 30 × 40 cm' },
  { name: 'tiefe', label: 'Saattiefe', platzhalter: 'z. B. 2 cm' },
  { name: 'keimdauer', label: 'Keimdauer', platzhalter: 'z. B. 8–14 Tage' },
  { name: 'hoehe', label: 'Höhe', platzhalter: 'z. B. 80 cm' },
  { name: 'hinweis', label: 'Aussaathinweise', typ: 'textarea', max: 1500 },
];
const saatAngaben = (w) => Object.fromEntries(SAAT_ANGABEN.map((a) => [a.name, w[a.name].trim() || null]));

// ---------- Samentütchen scannen: Fotos, Texterkennung, Kontrolle ----------

const SCAN_SEITEN = ['Vorderseite', 'Rückseite'];
// Im Saatbeutel so benannt wie auf den Tütchen
const saatWort = (tat) => ({ vorziehen: 'Innenaussaat', aussaeen: 'Freilandaussaat' }[tat] || tl(tat).label);
const SCAN_ZEITEN = ['vorziehen', 'aussaeen', 'auspflanzen', 'bluete', 'ernten'];
const scanKopf = (titel) => `<div class="ein-kopf"><h2>${titel}</h2><button class="rund" data-action="schliessen" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;

function zeigeScanFotos(meldung = '') {
  scan.schritt = 'fotos';
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  aktivesForm = null;
  const seite = (i) => {
    const datei = scan.dateien[i];
    let bild = KAMERA;
    if (datei) { const url = URL.createObjectURL(datei); sheetUrls.push(url); bild = `<img src="${url}" alt="">`; }
    return `<label class="foto-knopf scan-seite">${bild}<span>${SCAN_SEITEN[i]}</span><input type="file" accept="image/*" data-feld="scan-foto" data-i="${i}" aria-label="${SCAN_SEITEN[i]} fotografieren"></label>`;
  };
  oeffnen(`${scanKopf('Tütchen scannen')}
    <div class="scan-seiten">${seite(0)}${seite(1)}</div>
    ${meldung ? `<p class="fehler">${esc(meldung)}</p>` : ''}
    <p class="meta">Die Angaben stehen meist auf der Rückseite. Am besten gerade von oben und bei gutem Licht fotografieren.</p>
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="scan-lesen"${scan.dateien.some(Boolean) ? '' : ' disabled'}>Angaben auslesen</button></div>
    <p class="meta">Die Fotos bleiben auf deinem Gerät. Nur beim ersten Mal lädt die App die Texterkennung, etwa 5 MB.</p>`);
}

async function scanLesen() {
  const lauf = scan;
  const dateien = lauf.dateien.filter(Boolean);
  if (!dateien.length || lauf.schritt === 'lesen') return;
  lauf.schritt = 'lesen';
  oeffnen(`${scanKopf('Text wird gelesen')}<div class="scan-balken" role="progressbar" aria-label="Fortschritt"><span></span></div><p class="meta">Das kann eine halbe Minute dauern, beim ersten Mal etwas länger.</p>`);
  try {
    const { textErkennen } = await import('./scan.js');
    const text = await textErkennen(dateien, (anteil) => {
      const b = scan === lauf && $sheet.querySelector('.scan-balken span');
      if (b) b.style.width = `${Math.round(anteil * 100)}%`;
    });
    if (scan !== lauf) return;   // inzwischen geschlossen
    await scanFotosAblegen(lauf, dateien);
    if (scan !== lauf) { scanFotosLoeschen(lauf); return; }
    lauf.text = text;
    zeigeScanPruefen(liesTuete(text, store.daten.pflanzenarten));
  } catch (e) {
    if (scan === lauf) zeigeScanFotos(navigator.onLine ? 'Das Auslesen hat nicht geklappt. Bitte versuch es noch einmal.' : 'Für den ersten Scan braucht die App Internet.');
  }
}

async function scanFotosAblegen(lauf, dateien) {
  scanFotosLoeschen(lauf);
  for (const datei of dateien) {
    try {
      const id = `f-${Date.now().toString(36)}${zufall()}`;
      await fotoSpeichern(id, await verkleinern(datei));
      lauf.fotos.push(id);
    } catch (e) { /* ohne dieses Foto weitermachen */ }
  }
}

function scanFotosLoeschen(lauf) {
  for (const id of lauf.fotos.splice(0)) fotoLoeschen(id).catch(() => { /* wird beim nächsten Start aufgeräumt */ });
}

// Eine Zeile mit Anfang und Ende, beide dürfen leer sein. Die Felder heißen von… und bis…
function zeitZeile(name, feld, zeit) {
  const wahl = (ende) => `<select name="${ende}${esc(feld)}" aria-label="${esc(name)} ${ende}">${[{ wert: '', label: '–' }, ...SLOTS].map((o) => `<option value="${o.wert}"${o.wert === (zeit ? zeit[ende] : '') ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  return `<div><span>${esc(name)}</span>${wahl('von')}<em>bis</em>${wahl('bis')}</div>`;
}

function zeigeScanPruefen(a) {
  scan.schritt = 'pruefen';
  const ziel = store.daten.saatgut.find((x) => x.id === scan.sgId);
  const zielArt = ziel && artVon(ziel.art);
  const bekannt = zielArt || (a.art && a.art.id && artVon(a.art.id));
  const neueGruppe = a.art && a.art.typ !== 'Sonstiges' ? saatGruppe(a.art) : '';
  const felder = [nameFeld(bekannt ? bekannt.name : a.art ? a.art.name : ''), gruppeFeld(bekannt ? saatGruppe(bekannt) : neueGruppe)];
  const alt = ziel || {};
  const gelesen = [a.sorte, a.menge, a.haltbar, a.abstand, a.tiefe, a.keimdauer, a.standort, a.hoehe, a.art].filter(Boolean).length + Object.keys(a.zeiten).length;
  // Manche Tütchen nennen zwei Zeiträume, zum Beispiel Aussaat im Frühjahr und im Spätsommer
  const scanZeilen = SCAN_ZEITEN.flatMap((tat) => [[tat, '', a.zeiten[tat]], ...(a.zeiten[tat] && a.zeiten[tat].zweite ? [[tat, '2', a.zeiten[tat].zweite]] : [])]);
  const zeileName = (tat, nr) => `${saatWort(tat)}${nr ? ', zweiter Zeitraum' : ''}`;
  aktivesForm = { onSave: scanSpeichern };
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  oeffnen(`${formKopf('Angaben prüfen')}
    <div class="saat-fotos">${scan.fotos.map((f) => `<img data-foto="${esc(f)}" alt="Foto vom Tütchen">`).join('')}</div>
    <p class="hinweis-box">${gelesen > 2 ? `${gelesen} Angaben gelesen. Bitte kurz mit dem Tütchen vergleichen.` : 'Hier war wenig zu lesen. Ergänze die Angaben von Hand oder versuch es mit einem schärferen Foto.'}</p>
    <form id="bogen" novalidate>
      ${felder.map(feldHtml).join('')}
      ${[{ name: 'sorte', label: 'Sorte', wert: a.sorte || alt.sorte }, { name: 'menge', label: 'Menge', wert: a.menge || alt.menge }, { name: 'haltbar', label: 'Haltbar bis', platzhalter: 'z. B. 12/2029', wert: haltbarText(a.haltbar) || alt.haltbar_bis },
    ...SAAT_ANGABEN.map((f) => ({ ...f, wert: a[f.name] || alt[f.name] }))].map((f) => feldHtml({ typ: 'text', ...f })).join('')}
      <h3 class="scan-titel">Zeiten vom Tütchen</h3>
      <p class="meta">Ausgefüllte Zeiten gelten für alle Samen dieser Pflanze und erscheinen in deinen Aufgaben. Leere Zeilen ändern nichts.</p>
      <div class="scan-zeiten">${scanZeilen.map(([tat, nr, zeit]) => zeitZeile(zeileName(tat, nr), `${nr}_${tat}`, zeit)).join('')}</div>
      <p class="fehler" hidden></p>
      <div class="bogen-knoepfe"><button class="knopf salbei" type="submit">${ziel ? 'Angaben übernehmen' : 'In den Saatbeutel'}</button>
        <button class="knopf leise" type="button" data-action="scan-fotos">Neue Fotos machen</button></div>
    </form>
    <details class="scan-text"><summary>Gelesener Text</summary><textarea class="feld" data-feld="scan-text" rows="8" aria-label="Gelesener Text">${esc(scan.text)}</textarea>
      <button class="knopf leise" data-action="scan-nochmal">Mit geändertem Text neu ausfüllen</button></details>`);
  fotosLaden($sheet, sheetUrls);
}

function scanSpeichern(w) {
  if (!haltbarOk(haltbarText(w.haltbar))) return HALTBAR_FEHLER;
  const zeiten = [];
  for (const tat of SCAN_ZEITEN) {
    const fenster = [];
    for (const nr of ['', '2']) {
      const von = w[`von${nr}_${tat}`]; const bis = w[`bis${nr}_${tat}`];
      if (!von !== !bis) return { fehler: `Bitte bei „${saatWort(tat)}“ Anfang und Ende auswählen.` };
      if (von) fenster.push({ von, bis });
    }
    if (fenster.length) zeiten.push({ tat, fenster });
  }
  const r = artAufloesen(w);
  if (r.fehler) return r;
  const art = artVon(r.artId);
  for (const { tat, fenster } of zeiten) {
    // vorhandene Zeitfenster behalten ihre Hinweise, überzählige fallen weg
    const alte = art.zeitfenster.filter((f) => f.taetigkeit === tat);
    fenster.forEach((f, i) => {
      if (alte[i]) Object.assign(alte[i], f); else art.zeitfenster.push({ taetigkeit: tat, ...f, art: tat === 'bluete' ? 'info' : 'pflicht' });
    });
    art.zeitfenster = art.zeitfenster.filter((f) => !alte.slice(fenster.length).includes(f));
  }
  if (zeiten.length) art.geprueft = true;

  const angaben = { art: art.id, sorte: w.sorte.trim() || null, menge: w.menge.trim() || null, haltbar_bis: haltbarText(w.haltbar), ...saatAngaben(w), fotos: [...scan.fotos] };
  let ziel = store.daten.saatgut.find((x) => x.id === scan.sgId);
  if (!ziel) {
    const gleich = store.daten.saatgut.find((x) => x.art === art.id && (!x.sorte || !angaben.sorte || x.sorte.toLowerCase() === angaben.sorte.toLowerCase()));
    if (gleich && confirm(`${art.name} steht schon im Saatbeutel. „OK“ ergänzt diesen Eintrag, „Abbrechen“ legt einen zweiten an.`)) {
      ziel = gleich;
      for (const [k, v] of Object.entries(angaben)) if (!v || !v.length) angaben[k] = gleich[k];   // Nichtgelesenes bleibt stehen
    }
  }
  if (ziel) {
    for (const id of ziel.fotos || []) fotoLoeschen(id).catch(() => { /* wird beim nächsten Start aufgeräumt */ });
    Object.assign(ziel, angaben);
  } else {
    ziel = { id: `sg-${zufall()}`, status: 'im_beutel', ...angaben };
    store.daten.saatgut.unshift(ziel);
  }
  scan = null;   // Fotos gehören jetzt zum Eintrag
  return zurueckZumSamen(ziel.id);
}

// Zeiten einer Pflanzenart für das Bearbeiten im Saatbeutel: vorhandene Zeitfenster und leere Zeilen für die üblichen Angaben
function saatZeilen(art) {
  return Object.keys(TAETIGKEITEN).filter((tat) => SAAT.includes(tat) || SCAN_ZEITEN.includes(tat)).flatMap((tat) => {
    const da = art.zeitfenster.filter((f) => f.taetigkeit === tat).sort((a, b) => parseSlot(a.von) - parseSlot(b.von));
    return da.length || !SCAN_ZEITEN.includes(tat) ? da.map((fenster, i) => ({ tat, fenster, feld: `${i || ''}_${tat}`, name: `${saatWort(tat)}${i ? `, ${i + 1}. Zeitraum` : ''}` })) : [{ tat, fenster: null, feld: `_${tat}`, name: saatWort(tat) }];
  });
}

function halbeZeit(zeilen, w) {
  const halb = zeilen.find((z) => !w[`von${z.feld}`] !== !w[`bis${z.feld}`]);
  return halb ? { fehler: `Bitte bei „${halb.name}“ Anfang und Ende auswählen.` } : null;
}

function saatZeitenSpeichern(art, zeilen, w) {
  const halb = halbeZeit(zeilen, w);
  if (halb) return halb;
  for (const { tat, fenster, feld } of zeilen) {
    const von = w[`von${feld}`];
    const bis = w[`bis${feld}`];
    if ((fenster?.von || '') === von && (fenster?.bis || '') === bis) continue;
    art.geprueft = true;
    if (!fenster) { art.zeitfenster.push({ taetigkeit: tat, von, bis, art: tat === 'bluete' ? 'info' : 'pflege' }); continue; }
    // Hervorhebungen hängen am Beginn und ziehen mit um
    for (const { id } of [...store.daten.saatgut, ...store.daten.gartenpflanzen].filter((x) => x.art === art.id)) {
      const alt = [id, tat, fenster.von].join('|');
      if (store.wichtig[alt] && von !== fenster.von) { delete store.wichtig[alt]; if (von) store.wichtig[[id, tat, von].join('|')] = true; }
    }
    if (von) Object.assign(fenster, { von, bis }); else art.zeitfenster.splice(art.zeitfenster.indexOf(fenster), 1);
  }
  return null;
}

function zeigeSaatgutForm(id) {
  const sg = id ? store.daten.saatgut.find((s) => s.id === id) : null;
  const art = sg && artVon(sg.art);
  const zeilen = saatZeilen(art || { zeitfenster: [] });
  zeigeForm({
    titel: sg ? `${art ? art.name : 'Saatgut'} bearbeiten` : 'Saatgut hinzufügen',
    abbrechen: sg ? 'saat-zurueck' : 'schliessen',
    felder: [
      ...(sg ? [{ name: 'artName', label: 'Name der Pflanze (gilt für diese Pflanzenart überall)', typ: 'text', wert: art ? art.name : '' }] : [nameFeld()]),
      gruppeFeld(art ? saatGruppe(art) : ''),
      { name: 'sorte', label: 'Sorte', typ: 'text', wert: sg ? sg.sorte || '' : '' },
      { name: 'menge', label: 'Menge (z. B. 1 Tüte, ca. 30 Samen)', typ: 'text', wert: sg ? sg.menge || '' : '' },
      { name: 'haltbar', label: 'Haltbar bis', typ: 'text', platzhalter: 'z. B. 12/2029', wert: sg ? sg.haltbar_bis || '' : '' },
      ...SAAT_ANGABEN.map((a) => ({ typ: 'text', ...a, wert: (sg && sg[a.name]) || '' })),
      { name: 'status', label: 'Stand', typ: 'select', wert: sg ? sg.status : 'im_beutel', optionen: optionen(Object.entries(STATUS)) },
      { typ: 'html', html: `<h3 class="scan-titel">Zeiten</h3><p class="meta">Sie gelten für alle Samen und Gartenpflanzen mit diesem Namen. Leere Zeilen bleiben weg.</p>
        <div class="scan-zeiten">${zeilen.map((z) => zeitZeile(z.name, z.feld, z.fenster)).join('')}</div>` },
      ...(art && art.geprueft === false ? [{ name: 'geprueft', label: 'Mit der Packung abgeglichen', typ: 'checkbox', wert: false }] : []),
    ],
    loeschen: sg ? { text: 'Aus dem Saatbeutel entfernen', aktion: () => { store.daten.saatgut = store.daten.saatgut.filter((s) => s.id !== id); } } : null,
    onSave: (w) => {
      if (!haltbarOk(haltbarText(w.haltbar))) return HALTBAR_FEHLER;
      const felder = { sorte: w.sorte.trim() || null, menge: w.menge.trim() || null, haltbar_bis: haltbarText(w.haltbar), ...saatAngaben(w), status: w.status };
      if (sg) {
        const fehler = art && saatZeitenSpeichern(art, zeilen, w);
        if (fehler) return fehler;
        if (art && w.artName.trim()) art.name = w.artName.trim();
        if (w.geprueft) art.geprueft = true;
        if (art) gruppeSetzen(art, w.gruppe);
        Object.assign(sg, felder);
        return zurueckZumSamen(sg.id);
      }
      const halb = halbeZeit(zeilen, w);
      if (halb) return halb;
      const r = artAufloesen(w);
      if (r.fehler) return r;
      // Gibt es die Pflanze schon, ändern nur ausgefüllte Zeilen etwas an ihren Zeiten
      const ziel = artVon(r.artId);
      saatZeitenSpeichern(ziel, saatZeilen(ziel).filter((z) => w[`von${z.feld}`]), w);
      const neu = { id: `sg-${zufall()}`, art: r.artId, ...felder };
      store.daten.saatgut.unshift(neu);
      return zurueckZumSamen(neu.id);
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
      ...(w0 ? [] : [nameFeld()]),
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
      return null;
    },
  });
}

// Monat als Vorgabe: der in den Aufgaben gewählte, sonst der laufende
const vorgabeMonat = () => String(((new Date().getMonth() + (tab === 'aufgaben' ? aufMonat : 0)) % 12) + 1).padStart(2, '0');

// Alphabetisch, „Sonstiges“ am Ende
const artVergleich = (a, b) => ((a.wert === 'sonstiges') - (b.wert === 'sonstiges')) || a.label.localeCompare(b.label, 'de');

function artFeld(wert, ohne) {
  const ids = [...Object.keys(TAETIGKEITEN).filter((k) => k !== ohne || k === wert), ...new Set([...eigeneArten(store.daten), ...(wert.startsWith(EIGEN) ? [wert] : [])])];
  const knoepfe = ids.map((k) => ({ wert: k, label: tl(k).label })).sort(artVergleich);
  return { name: 'taetigkeit', label: 'Art der Aufgabe', typ: 'knoepfe', wert, optionen: knoepfe, neu: 'Neue Art, z. B. Mulchen' };
}
const kritischFeld = (wert) => ({ name: 'kritisch', label: 'Zeitkritisch', hilfe: 'muss in diesem Zeitraum erledigt werden', typ: 'checkbox', wert });
const zeitFelder = (von, bis) => [
  { name: 'von', label: 'Von', typ: 'select', wert: von, optionen: SLOTS },
  { name: 'bis', label: 'Bis', typ: 'select', wert: bis, optionen: SLOTS },
];

// Eigene Art ergänzen und gleich auswählen. Gibt es den Namen schon, wird der vorhandene Knopf gewählt.
function wahlErgaenzen(feld) {
  const eingabe = feld.querySelector('[data-feld="wahl-neu"]');
  const wert = eigeneArt(eingabe.value);
  const name = wert.slice(EIGEN.length);
  if (!name) { eingabe.focus(); return; }
  const plus = feld.querySelector('.wahl-plus');
  let knopf = [...feld.querySelectorAll('[data-action="wahl"]')].find((b) => b.textContent.toLowerCase() === name.toLowerCase());
  if (!knopf) {
    knopf = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
    Object.assign(knopf.dataset, { action: 'wahl', wert });
    const dahinter = [...feld.querySelectorAll('[data-action="wahl"]')].find((b) => artVergleich({ wert, label: name }, { wert: b.dataset.wert, label: b.textContent }) < 0);
    (dahinter || plus).before(knopf);
  }
  eingabe.value = '';
  feld.querySelector('.wahl-neu').hidden = true;
  plus.setAttribute('aria-expanded', false);
  knopf.click();
}

// index: welches Zeitfenster gemeint ist, denn eine Aufgabe kann zweimal im Jahr anstehen (Rasen düngen im Frühjahr und Herbst)
function zeigePflegeForm(id, aufgabenKey = '', vorlage = null, index = 0) {
  const p = id ? store.daten.pflege.find((x) => x.id === id) : null;
  const f = p && p.fenster[index];
  const monat = vorgabeMonat();
  const wk = (tat, von) => [p.id, tat, von].join('|');
  zeigeForm({
    titel: p ? `${p.name} bearbeiten` : 'Eigene Aufgabe',
    felder: [
      { name: 'name', label: 'Was ist zu tun?', typ: 'text', wert: p ? p.name : vorlage?.name || '', platzhalter: 'z. B. Kompost umsetzen' },
      artFeld(p ? p.taetigkeit || 'pflege' : vorlage?.taetigkeit || 'sonstiges', 'bluete'),
      kritischFeld(!!p && p.art === 'pflicht'),
      ...zeitFelder(f ? f.von : vorlage?.von || `${monat}-A`, f ? f.bis : vorlage?.bis || `${monat}-E`),
      { name: 'hinweis', label: 'Hinweis', typ: 'text', wert: p ? p.hinweis || '' : vorlage?.hinweis || '' },
      { name: 'wichtig', label: 'Als wichtig hervorheben', typ: 'checkbox', wert: !!(f && store.wichtig[wk(p.taetigkeit || 'pflege', f.von)]) },
    ],
    extra: p && aufgabenKey ? { text: 'Dieses Jahr überspringen', aktion: () => { store.uebersprungen[aufgabenKey] = true; } } : null,
    loeschen: p ? { text: 'Aufgabe löschen', bestaetigung: p.fenster.length > 1 ? `Diese Aufgabe steht ${p.fenster.length}-mal im Jahr an. Nur den Zeitraum ${fensterLabel(f)} löschen?` : 'Diese Aufgabe löschen?', aktion: () => {
      p.fenster.splice(index, 1);
      if (!p.fenster.length) store.daten.pflege = store.daten.pflege.filter((x) => x.id !== id);
    } } : null,
    onSave: (w) => {
      const name = w.name.trim();
      if (!name) return { fehler: 'Bitte sag, was zu tun ist.' };
      const felder = { name, art: w.kritisch ? 'pflicht' : 'pflege', taetigkeit: w.taetigkeit, hinweis: w.hinweis.trim() || undefined };
      const neu = { von: w.von, bis: w.bis };
      if (p) {
        // Hervorhebungen hängen an Art und Beginn und ziehen mit um
        const wichtige = p.fenster.map((x) => { const k = wk(p.taetigkeit || 'pflege', x.von); const war = !!store.wichtig[k]; delete store.wichtig[k]; return war; });
        wichtige[index] = w.wichtig;
        p.fenster[index] = neu;
        Object.assign(p, felder);
        p.fenster.forEach((x, i) => { if (wichtige[i]) store.wichtig[wk(p.taetigkeit, x.von)] = true; });
      } else {
        const ziel = { id: `pf-${zufall()}`, bereich: null, ...felder, fenster: [neu] };
        store.daten.pflege.push(ziel);
        if (w.wichtig) store.wichtig[[ziel.id, ziel.taetigkeit, neu.von].join('|')] = true;
      }
      return null;
    },
  });
}

// ---------- Zeitfenster-Editor für eine Pflanzenart ----------

const ART_NAMEN = { pflicht: 'Zeitkritisch', info: 'Anzeige' };

function zeigeArtEditor(artId) {
  const art = artVon(artId);
  if (!art) return;
  artEditId = artId;
  aktivesForm = null;
  const zeilen = art.zeitfenster.map((w, i) => ({ w, i })).sort((a, b) => parseSlot(a.w.von) - parseSlot(b.w.von))
    .map(({ w, i }) => `<li class="fensterzeile"><div class="text"><strong>${esc(tl(w.taetigkeit).label)}${ART_NAMEN[w.art] ? ` <span class="chip">${ART_NAMEN[w.art]}</span>` : ''}</strong>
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
  const monat = vorgabeMonat();
  zeigeForm({
    titel: w0 ? `${art.name}: Zeitfenster bearbeiten` : 'Zeitfenster hinzufügen',
    abbrechen: direkt ? 'schliessen' : 'art-zurueck',
    felder: [
      artFeld(w0 ? w0.taetigkeit : 'aussaeen', 'pflege'),
      kritischFeld(!!w0 && w0.art === 'pflicht'),
      ...zeitFelder(w0 ? w0.von : `${monat}-A`, w0 ? w0.bis : `${monat}-E`),
      { name: 'hinweis', label: 'Hinweis', typ: 'text', wert: w0 ? w0.hinweis || '' : '' },
      ...(direkt && quelleId ? [{ name: 'wichtig', label: 'Als wichtig hervorheben', typ: 'checkbox', wert: !!(w0 && store.wichtig[[quelleId, w0.taetigkeit, w0.von].join('|')]) }] : []),
    ],
    extra: direkt && aufgabenKey ? { text: 'Dieses Jahr überspringen', aktion: () => { store.uebersprungen[aufgabenKey] = true; } } : null,
    loeschen: direkt && w0 ? { text: 'Aufgabe löschen', bestaetigung: `Diese Aufgabe löschen? Das Zeitfenster wird bei der Pflanzenart „${art.name}“ entfernt und gilt dann auch im Garten und im Saatbeutel nicht mehr.`, aktion: () => { art.zeitfenster.splice(index, 1); } } : null,
    onSave: (w) => {
      const fenster = { taetigkeit: w.taetigkeit, von: w.von, bis: w.bis, art: w.taetigkeit === 'bluete' ? 'info' : w.kritisch ? 'pflicht' : 'pflege' };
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
  let liste = [...store.tagebuch].sort((x, y) => x.datum.localeCompare(y.datum) || x.erstellt.localeCompare(y.erstellt))
    .flatMap((e) => (e.fotos || []).map((fid) => ({ id: fid, datum: e.datum, titel: e.titel || '' })));
  let i = liste.findIndex((f) => f.id === id);
  if (i < 0) {   // Foto eines Samentütchens
    const sg = store.daten.saatgut.find((x) => (x.fotos || []).includes(id));
    if (!sg) return;
    liste = sg.fotos.map((fid) => ({ id: fid, titel: sg.sorte || '', kopf: artVon(sg.art)?.name || 'Samentütchen' }));
    i = sg.fotos.indexOf(id);
  }
  viewer = { liste, i, start: i };
  fotoAnzeigen();
}

function fotoAnzeigen() {
  const f = viewer.liste[viewer.i];
  const n = viewer.liste.length;
  const datum = f.kopf || new Date(`${f.datum}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  sheetUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  oeffnen(`<div class="foto-viewer">
      <div class="foto-buehne"><img class="gross" data-foto="${esc(f.id)}" alt="Foto"></div>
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
    if (f && f.datum && viewer.i !== viewer.start && f.datum !== datumKey(kalTag)) {
      kalTag = new Date(`${f.datum}T12:00:00`);
      kalMonat = kalTag.getMonth(); kalJahr = kalTag.getFullYear();
    }
  }
  viewer = null;
  if (saatOffen) { zeigeSamen(saatOffen, true); return; }
  schliesseSheet();
  render();
}

// ---------- Sicherung ----------

const anzahlText = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const inhaltHtml = (daten, fotos) => `<ul class="sicherung-liste">${[
  anzahlText(daten.tagebuch.length, 'Tagebucheintrag', 'Tagebucheinträge'),
  anzahlText(daten.daten.gartenpflanzen.length, 'Pflanze im Garten', 'Pflanzen im Garten'),
  anzahlText(daten.daten.saatgut.length, 'Tütchen im Beutel', 'Tütchen im Beutel'),
  fotos].map((z) => `<li>${z}</li>`).join('')}</ul>`;

let sicherung = null;   // fertige Datei, wartet auf das Tippen auf „In Dateien sichern“

// Erst vorbereiten, dann mit einem eigenen Tippen teilen: Das iPhone öffnet das Teilen-Menü nur direkt nach einem Tippen.
async function exportieren() {
  sicherung = null;
  aktivesForm = null;
  oeffnen(`${scanKopf('Sicherung')}<p class="meta">Die Sicherung wird vorbereitet.</p>`);
  const bogen = $sheet.firstElementChild;
  const fotos = {};
  const ids = [...benutzteFotos()];
  for (const id of ids) {
    try { const b = await fotoLesen(id); if (b) fotos[id] = await alsDataUrl(b); } catch (e) { /* fehlt dann in der Zählung */ }
  }
  if ($sheet.firstElementChild !== bogen) return;   // inzwischen geschlossen
  const n = Object.keys(fotos).length;
  const inhalt = JSON.stringify({ format: 'garten-app-sicherung', version: 2, erstellt: new Date().toISOString(), store, fotos });
  sicherung = new File([inhalt], `garten-app-sicherung-${datumKey(new Date())}.json`, { type: 'application/json' });
  oeffnen(`${scanKopf('Sicherung ist bereit')}
    ${inhaltHtml(store, n === ids.length ? anzahlText(n, 'Foto', 'Fotos') : `${n} von ${ids.length} Fotos, die übrigen waren nicht lesbar`)}
    <p class="meta">Tippe auf den Knopf und wähle dann „In Dateien sichern“.</p>
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="export-teilen">Sicherung speichern</button></div>`);
}

async function sicherungTeilen() {
  const datei = sicherung;
  if (!datei) return;
  try {
    if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei] }); return; }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei);
  a.download = datei.name;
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
  const fotos = Object.entries((inhalt && inhalt.fotos) || {});
  let n = 0;
  for (const [id, url] of fotos) {
    try { await fotoSpeichern(id, await ausDataUrl(url)); n += 1; } catch (e) { /* fehlt dann in der Zählung */ }
  }
  speichern();
  await verwaisteFotosLoeschen();
  render();
  aktivesForm = null;
  oeffnen(`${scanKopf('Sicherung ist eingespielt')}
    ${inhaltHtml(store, n === fotos.length ? anzahlText(n, 'Foto', 'Fotos') : `${n} von ${fotos.length} Fotos. Bitte die Sicherung aufheben und noch einmal einspielen.`)}
    <div class="bogen-knoepfe"><button class="knopf salbei" data-action="schliessen">Fertig</button></div>`);
}

async function zuruecksetzen() {
  if (!confirm('Pflanzen, Saatgut, Zeitfenster und Aufgaben gehen auf die Startdaten zurück. Tagebuch, Häkchen und dein Name bleiben erhalten. Fortfahren?')) return;
  const res = await fetch('data/startdaten.json');
  store.daten = await res.json();
  store.nachtraege = [];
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
$sheet.addEventListener('pointerdown', (e) => {
  const griff = e.target.closest('.ein-foto .griff');
  const f = eintragForm;
  if (!griff || !f || (e.pointerType === 'mouse' && e.button !== 0)) return;
  rasterZiehen(e, griff, griff.closest('.ein-foto'), (von, nach) => {
    f.fotos.splice(nach, 0, ...f.fotos.splice(von, 1));
    if (eintragForm === f) zeigeEintragForm();
  });
});
fotoZoom();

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
$sheet.addEventListener('touchstart', (e) => wischBeginn(e, !!viewer && !(JSON.parse($sheet.querySelector('.gross')?.dataset.zoom || '{"s":1}').s > 1)), { passive: true });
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
    case 'wetter': zeigeWetter(); wetterHolen(); break;
    case 'wetter-ort': orte = []; zeigeOrtForm(); break;
    case 'wetter-hier': ortVomGeraet(); break;
    case 'wetter-ort-nehmen': { const { name, lat, lon } = orte[Number(d.i)]; ortSetzen({ name, lat, lon }); break; }
    case 'tag': tagWaehlen(d.datum); break;
    case 'aufg-monat': aufMonat = Number(d.k); erledigteZeigen = false; render(); monatsleisteZeigen(); break;
    case 'erledigt-zeigen': erledigteZeigen = !erledigteZeigen; render(); break;
    case 'wichtig':
      if (store.wichtig[d.wk]) delete store.wichtig[d.wk]; else store.wichtig[d.wk] = true;
      speichern(); render(); break;
    case 'aufg-edit':
      if (d.quelle === 'pflege') zeigePflegeForm(d.id, d.key, null, Number(d.i));
      else zeigeFensterForm(d.art, Number(d.i), true, d.id, d.key);
      break;
    case 'monat': monatWechseln(Number(d.schritt)); break;
    case 'eintrag-neu': entwurf.pflanze = null; eintragForm = entwurf; zeigeEintragForm(); break;
    case 'wiki-seite': wiki.seite = d.k; wiki.sortieren = false; render(); break;
    case 'wiki-filter': wiki.filter = d.k; wikiFilterAnwenden(); break;
    case 'wiki-sortieren': wiki.sortieren = !wiki.sortieren; render(); window.scrollTo(0, 0); break;
    case 'wiki-pflanze': wikiOeffnen({ pflanze: d.id }); break;
    case 'wiki-anleitung': wikiOeffnen({ anleitung: d.id }); break;
    case 'wiki-zurueck': wikiZurueck(); break;
    case 'jz-auf':
      jzWahl = d.id || null;
      if (tab !== 'anleitungen') { tab = 'anleitungen'; sessionStorage.setItem('tab', tab); wiki.pflanze = null; wiki.scroll = 0; }
      wiki.anleitung = 'jahreszeiten'; render(); window.scrollTo(0, 0); break;
    case 'jz-wahl': jzWahl = d.id; render(); break;
    case 'jz-aufgabe': {
      const z = JAHRESZEITEN.find((x) => x.id === d.id);
      zeigePflegeForm(null, '', { ...z.aufgaben[Number(d.i)], ...zeitraum(z) }); break;
    }
    case 'wiki-notizen': wiki.alleNotizen = true; render(); break;
    case 'wiki-notiz': {
      const heute = new Date();
      kalTag = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate(), 12);
      kalMonat = kalTag.getMonth(); kalJahr = kalTag.getFullYear();
      entwurf.pflanze = d.art;
      eintragForm = entwurf; zeigeEintragForm(); break;
    }
    case 'wiki-aufgabe': zeigePflegeForm(null, '', ANLEITUNGEN.find((a) => a.id === d.id).aufgabe); break;
    case 'eintrag-edit': {
      const e = store.tagebuch.find((x) => x.id === d.id);
      if (!e) break;
      eintragForm = { id: e.id, datum: e.datum, titel: e.titel || '', text: e.text || '', fotos: [...(e.fotos || [])], lage: { ...e.lage } };
      zeigeEintragForm(); break;
    }
    case 'eintrag-speichern': {
      const f = eintragForm;
      if (!f) break;
      const titel = f.titel.trim();
      const text = f.text.trim();
      const lage = Object.fromEntries(Object.entries(f.lage).filter(([id, l]) => f.fotos.includes(id) && !istMittig(l)));
      if (!text && !titel && !f.fotos.length) { $sheet.querySelector('[data-feld="ein-titel"]')?.focus(); break; }
      if (f.id) {
        const e = store.tagebuch.find((x) => x.id === f.id);
        if (!e) break;
        for (const id of e.fotos || []) if (!f.fotos.includes(id)) await fotoLoeschen(id);
        e.text = text;
        if (titel) e.titel = titel; else delete e.titel;
        if (f.fotos.length) e.fotos = [...f.fotos]; else delete e.fotos;
        if (Object.keys(lage).length) e.lage = lage; else delete e.lage;
      } else {
        store.tagebuch.push({ id: `t-${Date.now().toString(36)}${zufall()}`, datum: datumKey(kalTag), ...(titel ? { titel } : {}), ...(f.pflanze ? { pflanze: f.pflanze } : {}), text, erstellt: new Date().toISOString(), ...(f.fotos.length ? { fotos: [...f.fotos] } : {}), ...(Object.keys(lage).length ? { lage } : {}) });
        Object.assign(entwurf, { titel: '', text: '', fotos: [], lage: {}, pflanze: null });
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
    case 'foto-lage': zeigeAusschnitt(d.id); break;
    case 'foto-lage-fertig': zeigeEintragForm(); break;
    case 'foto-gross': zeigeFotoViewer(d.id); break;
    case 'foto-weiter': fotoWechseln(Number(d.schritt)); break;
    case 'foto-zu': fotoViewerSchliessen(); break;
    case 'bluete-neu': zeigeBlueteForm(); break;
    case 'gp-neu': zeigeGartenpflanzeForm(null); break;
    case 'gp-edit': zeigeGartenpflanzeForm(d.id); break;
    case 'scan-neu': scan = { schritt: 'fotos', dateien: [null, null], fotos: [], text: '', sgId: d.id || null }; zeigeScanFotos(); break;
    case 'scan-fotos': zeigeScanFotos(); break;
    case 'scan-lesen': await scanLesen(); break;
    case 'scan-nochmal':
      scan.text = $sheet.querySelector('[data-feld="scan-text"]').value;
      zeigeScanPruefen(liesTuete(scan.text, store.daten.pflanzenarten)); $sheet.firstElementChild.scrollTop = 0; break;
    case 'sg-neu': zeigeSaatgutForm(null); break;
    case 'sg-edit': zeigeSaatgutForm(d.id); break;
    case 'w-neu': zeigeWunschForm(null); break;
    case 'w-edit': zeigeWunschForm(d.id); break;
    case 'pf-neu': zeigePflegeForm(null); break;
    case 'w-gekauft': {
      const w = store.daten.wunschzettel.find((x) => x.id === d.id);
      if (!w) break;
      store.daten.saatgut.push({ id: `sg-${zufall()}`, art: w.art, sorte: null, menge: null, haltbar_bis: null, status: 'im_beutel' });
      store.daten.wunschzettel = store.daten.wunschzettel.filter((x) => x.id !== d.id);
      speichern(); render(); break;
    }
    case 'wahl': {
      const feld = el.closest('.wahl');
      feld.querySelector('input[type="hidden"]').value = d.wert;
      feld.querySelectorAll('[data-action="wahl"]').forEach((b) => b.setAttribute('aria-pressed', b === el)); break;
    }
    case 'wahl-plus': {
      const neu = el.closest('.wahl').querySelector('.wahl-neu');
      neu.hidden = !neu.hidden; el.setAttribute('aria-expanded', !neu.hidden);
      if (!neu.hidden) neu.querySelector('input').focus(); break;
    }
    case 'wahl-neu': wahlErgaenzen(el.closest('.wahl')); break;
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
    case 'art-fertig':
      artKopfSpeichern(); schliesseSheet(); render(); break;
    case 'saat-zurueck': zeigeSamen(saatOffen); break;
    case 'saat-auf': zeigeSamen(d.id); break;
    case 'saat-filter': saatFilter = d.k; render(); break;
    case 'saat-fotos': {
      const fotos = $sheet.querySelector('.saat-packung');
      fotos.hidden = !fotos.hidden; el.setAttribute('aria-expanded', !fotos.hidden); break;
    }
    case 'export': await exportieren(); break;
    case 'export-teilen': await sicherungTeilen(); break;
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
  if (el.dataset.tab) { tab = el.dataset.tab; saatOffen = null; Object.assign(wiki, { pflanze: null, anleitung: null, sortieren: false }); sessionStorage.setItem('tab', tab); window.scrollTo(0, 0); render(); return; }
  await aktion(el);
}
$app.addEventListener('click', onClick);
// Die Felder im Rad sind keine echten Knöpfe, deshalb hier die Tastatur
$app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.jz')) { e.preventDefault(); onClick(e); } });
$sheet.addEventListener('click', onClick);

$sheet.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!aktivesForm) return;
  const ergebnis = aktivesForm.onSave(lesen(e.target));
  if (ergebnis === 'offen') return;
  if (ergebnis && ergebnis.fehler) {
    const f = $sheet.querySelector('.fehler');
    if (f) { f.textContent = ergebnis.fehler; f.hidden = false; f.scrollIntoView({ block: 'center' }); }
    return;
  }
  speichern();
  schliesseSheet();
  render();
});

$sheet.addEventListener('change', sichtbarkeit);
// Beginnt die Aufgabe später, wandert das Ende mit
$sheet.addEventListener('change', (e) => {
  const bis = e.target.name === 'von' && e.target.form?.elements.bis;
  if (bis && e.target.dataset.vorher !== e.target.value) {
    if (parseSlot(bis.value) < parseSlot(e.target.value) || bis.value.slice(0, 2) === e.target.dataset.vorher.slice(0, 2)) bis.value = `${e.target.value.slice(0, 2)}-E`;
    e.target.dataset.vorher = e.target.value;
  }
});
$sheet.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.feld === 'wahl-neu') { e.preventDefault(); wahlErgaenzen(e.target.closest('.wahl')); }
});

$sheet.addEventListener('input', (e) => {
  if (!eintragForm) return;
  if (e.target.dataset.feld === 'ein-titel') eintragForm.titel = e.target.value;
  else if (e.target.dataset.feld === 'ein-text') eintragForm.text = e.target.value;
});
$sheet.addEventListener('change', async (e) => {
  if (e.target.matches('[data-feld="scan-foto"]') && scan && e.target.files[0]) {
    scan.dateien[Number(e.target.dataset.i)] = e.target.files[0];
    zeigeScanFotos();
    return;
  }
  if (!e.target.matches('[data-feld="ein-fotos"]')) return;
  const dateien = [...e.target.files];
  e.target.value = '';
  await fotosHinzufuegen(dateien);
});

// Suche und Filter tauschen nur die Kacheln aus, damit Tastatur und Leisten stehen bleiben
function wikiFilterAnwenden() {
  document.querySelectorAll('[data-action="wiki-filter"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === wiki.filter));
  document.getElementById('wiki-gitter').innerHTML = wiki.seite === 'bluehen' ? viewBluehen() : kacheln();
}
$view.addEventListener('input', (e) => {
  if (e.target.dataset.feld !== 'wiki-suche') return;
  wiki.suche = e.target.value;
  wikiFilterAnwenden();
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
    wetterHolen();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wetterHolen(); });
    window.addEventListener('online', wetterHolen);
  } catch (err) {
    $view.innerHTML = '<p class="leer">Die Daten konnten nicht geladen werden. Bitte die App neu öffnen.</p>';
  }
  if ('serviceWorker' in navigator) updatesBeobachten();
}

// ---------- Neue Version: Hinweis mit Knopf statt Neuladen mitten in der Arbeit ----------

let wartendeVersion = null;

function updateZeigen(worker) {
  wartendeVersion = worker;
  document.getElementById('update').hidden = false;
}

async function updatesBeobachten() {
  let hatteController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hatteController) location.reload();
    hatteController = true;
  });
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    if (reg.waiting && navigator.serviceWorker.controller) updateZeigen(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const neu = reg.installing;
      neu?.addEventListener('statechange', () => { if (neu.state === 'installed' && navigator.serviceWorker.controller) updateZeigen(neu); });
    });
    // Auf dem iPhone bleibt die App oft tagelang offen: beim Zurückkehren nachsehen
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { /* offline */ }); });
  } catch (e) { /* ohne Offline-Modus weiterlaufen */ }
}

document.getElementById('update').addEventListener('click', (e) => {
  const knopf = e.target.closest('button');
  if (!knopf) return;
  if (knopf.dataset.update === 'spaeter') { document.getElementById('update').hidden = true; return; }
  knopf.disabled = true;
  knopf.textContent = 'Lädt neu';
  wartendeVersion?.postMessage('uebernehmen');
  setTimeout(() => location.reload(), 4000);   // falls die Übernahme hängen bleibt
});

start();
