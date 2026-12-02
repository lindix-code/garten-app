import {
  MONATE, MON_KURZ, TAETIGKEITEN,
  slotLabel, fensterLabel, todaySlot, isActive, slotsUntilStart, slotsUntilEnd,
  overlapsMonth, windowYear, taskKey, balken, indexById, buildTasks, parseSlot,
  bluetenZeilen, bluetenLuecken, naechsteSaat,
  KATEGORIEN, kategorieFuer, verschiebe, monatsraster, datumKey, begruessung,
} from './logic.js';

const APP_VERSION = '0.3.0';
const KEY = 'garten-app-v1';
const STATUS = { im_beutel: 'Im Beutel', vorgezogen: 'Vorgezogen', ausgepflanzt: 'Ausgepflanzt' };
const TABS = ['kalender', 'aufgaben', 'bluehen', 'garten', 'saatbeutel', 'profil'];
const SAAT = ['vorbereiten', 'vorkeimen', 'vorziehen', 'aussaeen', 'stecken', 'pikieren', 'auspflanzen'];

let store;                       // { daten, erledigt, profil }
let tab = sessionStorage.getItem('tab');
if (!TABS.includes(tab)) tab = 'kalender';
const start0 = new Date();
let kalMonat = start0.getMonth();
let kalJahr = start0.getFullYear();
let kalTag = new Date(start0.getFullYear(), start0.getMonth(), start0.getDate(), 12);
const offeneMonate = new Set([start0.getMonth()]);   // aufgeklappte Monate im Reiter Aufgaben
let editId = null;                                    // Tagebucheintrag, der gerade bearbeitet wird
let entwurf = '';                                     // noch nicht gespeicherter neuer Eintrag
let zumMonatScrollen = false;

const $view = document.getElementById('view');
const $titel = document.getElementById('titel');
const $untertitel = document.getElementById('untertitel');

// ---------- Daten ----------

function migrieren() {
  store.erledigt ||= {};
  store.profil ||= { name: '' };
  store.tagebuch ||= [];
  const d = store.daten;
  d.wunschzettel ||= [];
  d.projekte ||= [];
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
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* Speicher voll oder gesperrt */ }
}

// ---------- Helfer ----------

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function tl(taetigkeit) { return TAETIGKEITEN[taetigkeit] || { label: taetigkeit, icon: '🌱' }; }
function bereichName(id) {
  const b = store.daten.bereiche.find((x) => x.id === id);
  return b ? b.name : '';
}
function liste(items) { return items.length ? `<ul class="liste">${items.join('')}</ul>` : ''; }

// ---------- Aufgaben-Karten ----------

function aufgabeKarte(t, jahr, modus) {
  const key = taskKey(t, jahr);
  const fertig = !!store.erledigt[key];
  const info = tl(t.taetigkeit);
  const wann = modus === 'monat' ? fensterLabel(t) : modus === 'bald' ? `ab ${slotLabel(parseSlot(t.von))}` : `bis ${slotLabel(parseSlot(t.bis))}`;
  const quelle = t.quelle === 'saatgut' ? '<span class="chip">Saatbeutel</span>' : '';
  return `<li class="aufgabe${fertig ? ' erledigt' : ''}${t.art === 'pflege' ? ' optional' : ''}">
    <button class="haken" data-action="toggle" data-key="${esc(key)}" aria-pressed="${fertig}" aria-label="${fertig ? 'Als offen markieren' : 'Als erledigt markieren'}"></button>
    <div class="text">
      <strong>${esc(t.name)} ${quelle}</strong>
      <span class="meta">${info.icon} ${esc(info.label)} · ${esc(wann)}</span>
      ${t.hinweis ? `<span class="hinweis">${esc(t.hinweis)}</span>` : ''}
    </div>
  </li>`;
}

// ---------- Ansicht: Gartentagebuch (Startseite) ----------

function eintragKarte(e) {
  if (e.id === editId) {
    return `<li class="eintrag"><textarea class="feld" data-feld="edit" rows="4" maxlength="2000">${esc(e.text)}</textarea>
      <div class="eintrag-fuss"><button class="textknopf" data-action="eintrag-speichern" data-id="${esc(e.id)}">Speichern</button>
      <button class="textknopf leise" data-action="eintrag-abbrechen">Abbrechen</button></div></li>`;
  }
  const am = datumKey(new Date(e.erstellt));
  const zeit = am === e.datum
    ? new Date(e.erstellt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr'
    : 'nachgetragen';
  return `<li class="eintrag"><div class="eintrag-text">${esc(e.text)}</div>
    <div class="eintrag-fuss"><span class="meta">${zeit}</span>
      <button class="textknopf" data-action="eintrag-edit" data-id="${esc(e.id)}">Bearbeiten</button>
      <button class="textknopf warn" data-action="eintrag-loeschen" data-id="${esc(e.id)}">Löschen</button></div></li>`;
}

function viewKalender() {
  const heuteKey = datumKey(new Date());
  const gewaehltKey = datumKey(kalTag);
  const { offset, tage } = monatsraster(kalJahr, kalMonat);
  const mitEintrag = new Set(store.tagebuch.map((e) => e.datum));
  const wochentage = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<span>${w}</span>`).join('');

  let zellen = '<span class="leerzelle"></span>'.repeat(offset);
  for (let tag = 1; tag <= tage; tag++) {
    const d = new Date(kalJahr, kalMonat, tag, 12);
    const key = datumKey(d);
    zellen += `<button class="tag${key === heuteKey ? ' heute' : ''}${key === gewaehltKey ? ' gewaehlt' : ''}" data-action="tag" data-datum="${key}" aria-label="${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}">${tag}${mitEintrag.has(key) ? '<i class="punkt"></i>' : ''}</button>`;
  }

  const eintraege = store.tagebuch.filter((e) => e.datum === gewaehltKey).sort((a, b) => a.erstellt.localeCompare(b.erstellt));
  const tagTitel = kalTag.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

  return `<div class="monatsnav">
      <button data-action="monat" data-schritt="-1" aria-label="Vorheriger Monat">‹</button>
      <h2>${MONATE[kalMonat]} ${kalJahr}</h2>
      <button data-action="monat" data-schritt="1" aria-label="Nächster Monat">›</button>
    </div>
    <div class="raster">
      <div class="wochentage">${wochentage}</div>
      <div class="tage">${zellen}</div>
    </div>
    <p class="legende"><i class="punkt"></i> Tag mit Eintrag</p>
    <section class="tagesblatt"><h2>${esc(tagTitel)}</h2>
      ${eintraege.length ? `<ul class="liste">${eintraege.map(eintragKarte).join('')}</ul>` : '<p class="leer">Noch kein Eintrag für diesen Tag.</p>'}
      <div class="neu">
        <textarea class="feld" data-feld="entwurf" rows="3" maxlength="2000" placeholder="Was war im Garten los? Notiz, Beobachtung, Idee …">${esc(entwurf)}</textarea>
        <button class="knopf" data-action="eintrag-neu">Eintrag speichern</button>
      </div>
    </section>`;
}

// ---------- Ansicht: Aufgaben (nach Monaten) ----------

function viewAufgaben() {
  const jahr = new Date().getFullYear();
  const jetztMonat = new Date().getMonth();
  const alle = buildTasks(store.daten);
  let html = '';
  for (let m = 0; m < 12; m++) {
    const stichtag = new Date(jahr, m, 15);
    const imMonat = alle.filter((t) => overlapsMonth(t, m));
    const beginntHier = (t) => Math.floor(parseSlot(t.von) / 3) === m;
    const sortieren = (a, b) => (beginntHier(b) - beginntHier(a)) || (parseSlot(a.von) - parseSlot(b.von));
    const pflicht = imMonat.filter((t) => t.art === 'pflicht').sort(sortieren);
    const pflege = imMonat.filter((t) => t.art === 'pflege').sort(sortieren);
    const offen = pflicht.filter((t) => !store.erledigt[taskKey(t, windowYear(t, stichtag))]).length;
    const karten = (items) => liste(items.map((t) => aufgabeKarte(t, windowYear(t, stichtag), 'monat')));

    let meta = pflicht.length ? `${pflicht.length} ${pflicht.length === 1 ? 'Aufgabe' : 'Aufgaben'}${offen < pflicht.length ? `, ${offen} offen` : ''}` : 'keine Aufgaben';
    if (pflege.length) meta += ` · ${pflege.length} optional`;
    let inhalt = pflicht.length ? karten(pflicht) : '<p class="leer">In diesem Monat ist nichts Wichtiges zu tun.</p>';
    if (pflege.length) inhalt += `<h3 class="abstand">Optional</h3>${karten(pflege)}`;

    html += `<details class="karte monat" id="monat-${m}" data-monat="${m}"${offeneMonate.has(m) ? ' open' : ''}>
      <summary><span class="st"><span class="karten-titel">${MONATE[m]}${m === jetztMonat ? ' <span class="chip gruen">jetzt</span>' : ''}</span><span class="meta">${esc(meta)}</span></span></summary>
      <div class="monat-inhalt">${inhalt}</div></details>`;
  }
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

  const luecken = bluetenLuecken(zeilen);
  const lueckenHtml = luecken.length
    ? `<p class="hinweis-box">Keine Blüte im Garten: ${luecken.map((m) => MON_KURZ[m]).join(', ')}.</p>`
    : '<p class="hinweis-box">In jedem Monat blüht etwas.</p>';
  return `<p class="meta">Wann blüht was, und wie lange</p>${lueckenHtml}<div class="bluete-tafel">${kopf}${zeilenHtml}</div>`;
}

// ---------- Ansicht: Garten ----------

const GRIFF = '<span class="griff" aria-label="Zum Verschieben ziehen" role="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span>';

function pflanzeKarte(gp, arten) {
  const art = arten[gp.art];
  if (!art) return '';
  const bereich = gp.bereich ? bereichName(gp.bereich) : '';
  const zeilen = [...art.zeitfenster]
    .sort((a, b) => parseSlot(a.von) - parseSlot(b.von))
    .map((w) => {
      const info = tl(w.taetigkeit);
      return `<li>${info.icon} <strong>${esc(info.label)}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`;
    }).join('');
  const zusatz = [gp.notiz, gp.anzahl > 1 ? `${gp.anzahl}×` : ''].filter(Boolean).join(' · ');
  return `<details class="karte" data-id="${esc(gp.id)}">
    <summary>${GRIFF}<span class="st"><span class="karten-titel">${esc(art.name)}</span>${zusatz ? `<span class="meta">${esc(zusatz)}</span>` : ''}</span></summary>
    <div class="karten-inhalt">
      ${bereich ? `<p class="meta">Bereich: ${esc(bereich)}</p>` : ''}
      ${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Noch keine Zeitfenster eingetragen.</p>'}
      ${art.geprueft === false ? '<p class="meta">Richtwert, noch nicht mit der Packung abgeglichen.</p>' : ''}
    </div>
  </details>`;
}

function viewGarten() {
  const arten = indexById(store.daten.pflanzenarten);
  let html = '';
  for (const k of KATEGORIEN) {
    const items = store.daten.gartenpflanzen.filter((gp) => gp.kategorie === k.id);
    html += `<section><h2>${esc(k.titel)} <span class="klein">${items.length}</span></h2>
      <div class="sortierliste" data-kategorie="${k.id}">${items.map((gp) => pflanzeKarte(gp, arten)).join('') || '<p class="leer">Noch nichts eingetragen.</p>'}</div></section>`;
  }
  return html;
}

// ---------- Ansicht: Saatbeutel ----------

function viewSaatbeutel() {
  const slot = todaySlot(new Date());
  const arten = indexById(store.daten.pflanzenarten);
  let html = '<section>';
  if (!store.daten.saatgut.length) html += '<p class="leer">Noch kein Saatgut eingetragen.</p>';
  for (const sg of store.daten.saatgut) {
    const art = arten[sg.art];
    if (!art) continue;
    const fenster = art.zeitfenster.filter((w) => w.art === 'pflicht' && SAAT.includes(w.taetigkeit));
    const aktiv = fenster.find((w) => isActive(w, slot));
    const zeilen = fenster.map((w) => `<li>${tl(w.taetigkeit).icon} <strong>${esc(tl(w.taetigkeit).label)}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`).join('');
    html += `<details class="karte">
      <summary><span class="st"><span class="karten-titel">${esc(art.name)}${sg.sorte ? ' · ' + esc(sg.sorte) : ''}</span>
      <span class="meta"><span class="chip">${esc(STATUS[sg.status] || sg.status)}</span>${aktiv ? ` <span class="chip gruen">${esc(tl(aktiv.taetigkeit).label)}: jetzt</span>` : ''}</span></span></summary>
      <div class="karten-inhalt">${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Keine Aussaat-Zeitfenster.</p>'}</div>
    </details>`;
  }
  return html + '</section>';
}

// ---------- Ansicht: Profil ----------

function wunschzettelHtml() {
  const slot = todaySlot(new Date());
  const arten = indexById(store.daten.pflanzenarten);
  const wuensche = store.daten.wunschzettel;
  if (!wuensche.length) return '<section><h2>Wunschzettel</h2><p class="leer">Noch keine Wünsche.</p></section>';
  let html = '';
  for (const jahr of [...new Set(wuensche.map((w) => w.jahr))].sort()) {
    html += `<section><h2>Wunschzettel ${jahr}</h2><ul class="liste">`;
    for (const w of wuensche.filter((x) => x.jahr === jahr)) {
      const art = arten[w.art];
      if (!art) continue;
      const saat = naechsteSaat(art, slot);
      const besorgen = saat ? `Besorgen bis ${slotLabel(parseSlot(saat.von) - 2)} (${tl(saat.taetigkeit).label} ab ${slotLabel(parseSlot(saat.von))})` : '';
      html += `<li class="aufgabe"><div class="text"><strong>${esc(art.name)}</strong>${besorgen ? `<span class="meta">${esc(besorgen)}</span>` : ''}${w.notiz ? `<span class="hinweis">${esc(w.notiz)}</span>` : ''}</div></li>`;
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
      <p class="meta">Deine Daten liegen nur auf diesem Gerät. Mach ab und zu eine Sicherung.</p>
      <div class="knoepfe">
        <button class="knopf" data-action="export">Sicherung herunterladen</button>
        <button class="knopf warn" data-action="reset">Auf Startdaten zurücksetzen</button>
      </div>
      <p class="meta">Version ${APP_VERSION}</p>
    </section>`;
}

// ---------- Rahmen ----------

const TITEL = { aufgaben: 'Aufgaben', bluehen: 'Blühkalender', garten: 'Mein Garten', saatbeutel: 'Saatbeutel', profil: 'Profil' };

function render() {
  const heute = new Date();
  $titel.textContent = tab === 'kalender' ? begruessung(heute, store.profil.name) : TITEL[tab];
  $untertitel.textContent = heute.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const ansicht = { kalender: viewKalender, aufgaben: viewAufgaben, bluehen: viewBluehen, garten: viewGarten, saatbeutel: viewSaatbeutel, profil: viewProfil }[tab];
  $view.innerHTML = ansicht();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  document.getElementById('profil-knopf').setAttribute('aria-current', tab === 'profil' ? 'page' : 'false');
  if (zumMonatScrollen && tab === 'aufgaben') {
    zumMonatScrollen = false;
    document.getElementById(`monat-${new Date().getMonth()}`)?.scrollIntoView({ block: 'start' });
  }
}

function exportieren() {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `garten-app-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function zuruecksetzen() {
  if (!confirm('Pflanzen, Saatgut und Zeitfenster gehen auf die Startdaten zurück. Tagebuch, Häkchen und dein Name bleiben erhalten. Fortfahren?')) return;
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

const $app = document.getElementById('app');
$app.addEventListener('pointerdown', ziehenStart);

$app.addEventListener('click', async (e) => {
  if (e.target.closest('.griff')) { e.preventDefault(); return; }   // Griff soll die Karte nicht auf- oder zuklappen
  const el = e.target.closest('[data-action], [data-tab]');
  if (!el) return;
  if (el.dataset.tab) { tab = el.dataset.tab; sessionStorage.setItem('tab', tab); zumMonatScrollen = tab === 'aufgaben'; window.scrollTo(0, 0); render(); return; }
  switch (el.dataset.action) {
    case 'toggle': {
      const k = el.dataset.key;
      if (store.erledigt[k]) delete store.erledigt[k]; else store.erledigt[k] = true;
      speichern(); render(); break;
    }
    case 'tag': kalTag = new Date(`${el.dataset.datum}T12:00:00`); render(); break;
    case 'monat': {
      kalMonat += Number(el.dataset.schritt);
      if (kalMonat < 0) { kalMonat = 11; kalJahr--; }
      if (kalMonat > 11) { kalMonat = 0; kalJahr++; }
      render(); break;
    }
    case 'eintrag-neu': {
      const feld = document.querySelector('[data-feld="entwurf"]');
      const text = (feld ? feld.value : entwurf).trim();
      if (!text) { feld?.focus(); break; }
      store.tagebuch.push({ id: `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, datum: datumKey(kalTag), text, erstellt: new Date().toISOString() });
      entwurf = '';
      speichern(); render(); break;
    }
    case 'eintrag-edit': editId = el.dataset.id; render(); break;
    case 'eintrag-abbrechen': editId = null; render(); break;
    case 'eintrag-speichern': {
      const feld = document.querySelector('[data-feld="edit"]');
      const text = feld ? feld.value.trim() : '';
      const eintrag = store.tagebuch.find((x) => x.id === el.dataset.id);
      if (!text) { feld?.focus(); break; }
      if (eintrag) eintrag.text = text;
      editId = null;
      speichern(); render(); break;
    }
    case 'eintrag-loeschen':
      if (confirm('Diesen Eintrag löschen?')) {
        store.tagebuch = store.tagebuch.filter((x) => x.id !== el.dataset.id);
        speichern(); render();
      }
      break;
    case 'export': exportieren(); break;
    case 'reset': await zuruecksetzen(); break;
  }
});

$app.addEventListener('input', (e) => {
  if (e.target.matches('[data-feld="entwurf"]')) entwurf = e.target.value;
});

// Aufgeklappte Monate merken, damit sie nach dem Abhaken offen bleiben
$app.addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.classList || !d.classList.contains('monat')) return;
  const m = Number(d.dataset.monat);
  if (d.open) offeneMonate.add(m); else offeneMonate.delete(m);
}, true);

$app.addEventListener('change', (e) => {
  if (e.target.matches('[data-feld="name"]')) {
    store.profil.name = e.target.value.trim();
    speichern();
    $titel.textContent = tab === 'kalender' ? begruessung(new Date(), store.profil.name) : TITEL[tab];
  }
});

async function start() {
  try {
    await laden();
    render();
  } catch (err) {
    $view.innerHTML = '<p class="leer">Die Daten konnten nicht geladen werden. Bitte die App neu öffnen.</p>';
  }
  if ('serviceWorker' in navigator) {
    const hatteController = !!navigator.serviceWorker.controller;
    // Neue Version übernommen: einmal neu laden, damit sie sofort sichtbar ist
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatteController) location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Modus weiterlaufen */ });
  }
}

start();
