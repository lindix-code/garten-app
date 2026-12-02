import {
  MONATE, MON_KURZ, TAETIGKEITEN, REIHENFOLGE,
  slotLabel, fensterLabel, todaySlot, isActive, slotsUntilStart, slotsUntilEnd,
  overlapsMonth, windowYear, taskKey, balken, indexById, buildTasks,
  bluetenZeilen, bluetenLuecken, naechsteSaat, parseSlot,
} from './logic.js';

const APP_VERSION = '0.1.0';
const KEY = 'garten-app-v1';
const STATUS = { im_beutel: 'Im Beutel', vorgezogen: 'Vorgezogen', ausgepflanzt: 'Ausgepflanzt' };

let store;                       // { daten, erledigt }
let tab = sessionStorage.getItem('tab') || 'jetzt';
let kalModus = 'aufgaben';       // 'aufgaben' | 'bluehen'
const jetzt = new Date();
let kalMonat = jetzt.getMonth();
let kalJahr = jetzt.getFullYear();

const $view = document.getElementById('view');
const $titel = document.getElementById('titel');
const $untertitel = document.getElementById('untertitel');
const $sheet = document.getElementById('sheet');

// ---------- Daten ----------

async function laden() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { store = JSON.parse(raw); return; }
  } catch (e) { /* kaputte Daten: neu laden */ }
  const res = await fetch('data/startdaten.json');
  store = { daten: await res.json(), erledigt: {} };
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

function ersteSaatgutFenster(art) {
  return art.zeitfenster.filter((w) => w.art === 'pflicht' && ['vorbereiten', 'vorkeimen', 'vorziehen', 'aussaeen', 'stecken', 'pikieren', 'auspflanzen'].includes(w.taetigkeit));
}

// ---------- Aufgaben-Karten ----------

function aufgabeKarte(t, jahr, modus) {
  const key = taskKey(t, jahr);
  const fertig = !!store.erledigt[key];
  const info = tl(t.taetigkeit);
  let wann;
  if (modus === 'bald') wann = `ab ${slotLabel(parseSlot(t.von))}`;
  else if (modus === 'monat') wann = fensterLabel(t);
  else wann = `bis ${slotLabel(parseSlot(t.bis))}`;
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

function liste(items) { return items.length ? `<ul class="liste">${items.join('')}</ul>` : ''; }

// ---------- Ansicht: Jetzt ----------

function viewJetzt() {
  const heute = new Date();
  const slot = todaySlot(heute);
  const alle = buildTasks(store.daten).map((t) => ({ ...t, jahr: windowYear(t, heute) }));
  const fertig = (t) => !!store.erledigt[taskKey(t, t.jahr)];

  const aktiv = alle.filter((t) => t.art === 'pflicht' && isActive(t, slot));
  const offen = aktiv.filter((t) => !fertig(t)).sort((a, b) => slotsUntilEnd(a, slot) - slotsUntilEnd(b, slot));
  const erledigt = aktiv.filter(fertig);
  const bald = alle
    .filter((t) => t.art === 'pflicht' && !isActive(t, slot) && slotsUntilStart(t, slot) <= 4)
    .sort((a, b) => slotsUntilStart(a, slot) - slotsUntilStart(b, slot));
  const pflege = alle.filter((t) => t.art === 'pflege' && isActive(t, slot) && !fertig(t));

  let html = '';
  html += `<section><h2>Jetzt dran</h2>`;
  html += offen.length
    ? liste(offen.map((t) => aufgabeKarte(t, t.jahr, 'jetzt')))
    : `<p class="leer">Im Moment ist nichts Dringendes offen.</p>`;
  html += `</section>`;

  if (bald.length) {
    html += `<section><h2>Beginnt bald</h2>${liste(bald.map((t) => aufgabeKarte(t, t.jahr, 'bald')))}</section>`;
  }
  if (pflege.length) {
    html += `<section><h2>Optional <span class="klein">Pflege, kein Muss</span></h2>${liste(pflege.map((t) => aufgabeKarte(t, t.jahr, 'jetzt')))}</section>`;
  }
  if (erledigt.length) {
    html += `<details class="erledigt-box"><summary>Erledigt (${erledigt.length})</summary>${liste(erledigt.map((t) => aufgabeKarte(t, t.jahr, 'jetzt')))}</details>`;
  }
  return html;
}

// ---------- Ansicht: Kalender ----------

function viewKalender() {
  const modi = `<div class="segment" role="tablist">
    <button data-action="modus" data-modus="aufgaben" aria-pressed="${kalModus === 'aufgaben'}">Aufgaben</button>
    <button data-action="modus" data-modus="bluehen" aria-pressed="${kalModus === 'bluehen'}">Blühen</button>
  </div>`;
  return modi + (kalModus === 'aufgaben' ? kalenderAufgaben() : kalenderBluehen());
}

function kalenderAufgaben() {
  const stichtag = new Date(kalJahr, kalMonat, 15);
  const tasks = buildTasks(store.daten).filter((t) => overlapsMonth(t, kalMonat));
  const nav = `<div class="monatsnav">
    <button data-action="monat" data-schritt="-1" aria-label="Vorheriger Monat">‹</button>
    <h2>${MONATE[kalMonat]} ${kalJahr}</h2>
    <button data-action="monat" data-schritt="1" aria-label="Nächster Monat">›</button>
  </div>`;
  if (!tasks.length) return nav + '<p class="leer">In diesem Monat steht nichts an.</p>';

  let html = nav;
  const gruppen = {};
  for (const t of tasks) {
    const g = t.art === 'pflege' ? 'pflege' : t.taetigkeit;
    (gruppen[g] ||= []).push(t);
  }
  for (const g of REIHENFOLGE) {
    const items = gruppen[g];
    if (!items) continue;
    const info = tl(g);
    const titel = g === 'pflege' ? `${info.icon} Optional: Pflege` : `${info.icon} ${info.label}`;
    html += `<section><h3>${titel}</h3>${liste(items.map((t) => aufgabeKarte(t, windowYear(t, stichtag), 'monat')))}</section>`;
  }
  return html;
}

function kalenderBluehen() {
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

  return `<h2>Wann blüht was</h2>${lueckenHtml}<div class="bluete-tafel">${kopf}${zeilenHtml}</div>`;
}

// ---------- Ansicht: Garten ----------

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
  return `<details class="karte">
    <summary><span class="karten-titel">${esc(art.name)}</span><span class="meta">${esc([gp.notiz, gp.anzahl > 1 ? `${gp.anzahl}×` : ''].filter(Boolean).join(' · '))}</span></summary>
    <div class="karten-inhalt">
      ${bereich ? `<p class="meta">Bereich: ${esc(bereich)}</p>` : ''}
      ${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Noch keine Zeitfenster eingetragen.</p>'}
      ${art.geprueft === false ? '<p class="meta">Richtwert, noch nicht mit der Packung abgeglichen.</p>' : ''}
    </div>
  </details>`;
}

function viewGarten() {
  const arten = indexById(store.daten.pflanzenarten);
  const gps = store.daten.gartenpflanzen;
  let html = '';
  for (const b of store.daten.bereiche) {
    const items = gps.filter((gp) => gp.bereich === b.id);
    if (!items.length) continue;
    html += `<section><h2>${esc(b.name)}</h2>${items.map((gp) => pflanzeKarte(gp, arten)).join('')}</section>`;
  }
  const ohne = gps.filter((gp) => !gp.bereich || !store.daten.bereiche.some((b) => b.id === gp.bereich));
  if (ohne.length) html += `<section><h2>Ohne Bereich</h2>${ohne.map((gp) => pflanzeKarte(gp, arten)).join('')}</section>`;

  if (store.daten.projekte?.length) {
    html += `<section><h2>Projekte</h2>${store.daten.projekte.map((p) => {
      const ziel = p.ziel ? new Date(p.ziel + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'noch kein Zieldatum';
      const schritte = (p.schritte || []).map((s) => `<li>${esc(s)}</li>`).join('');
      return `<details class="karte"><summary><span class="karten-titel">${esc(p.name)}</span><span class="meta">Ziel: ${esc(ziel)}</span></summary>
        <div class="karten-inhalt">${p.notiz ? `<p>${esc(p.notiz)}</p>` : ''}${schritte ? `<ul class="fenster">${schritte}</ul>` : '<p class="leer">Noch keine Teilschritte.</p>'}</div></details>`;
    }).join('')}</section>`;
  }
  return html;
}

// ---------- Ansicht: Saatbeutel ----------

function viewSaatbeutel() {
  const heute = new Date();
  const slot = todaySlot(heute);
  const arten = indexById(store.daten.pflanzenarten);
  let html = '<section><h2>Im Saatbeutel</h2>';
  if (!store.daten.saatgut.length) html += '<p class="leer">Noch kein Saatgut eingetragen.</p>';
  for (const sg of store.daten.saatgut) {
    const art = arten[sg.art];
    if (!art) continue;
    const fenster = ersteSaatgutFenster(art);
    const aktiv = fenster.find((w) => isActive(w, slot));
    const zeilen = fenster.map((w) => `<li>${tl(w.taetigkeit).icon} <strong>${esc(tl(w.taetigkeit).label)}</strong> · ${esc(fensterLabel(w))}${w.hinweis ? `<span class="hinweis">${esc(w.hinweis)}</span>` : ''}</li>`).join('');
    html += `<details class="karte">
      <summary><span class="karten-titel">${esc(art.name)}${sg.sorte ? ' · ' + esc(sg.sorte) : ''}</span>
      <span class="meta"><span class="chip">${esc(STATUS[sg.status] || sg.status)}</span>${aktiv ? ` <span class="chip gruen">${esc(tl(aktiv.taetigkeit).label)}: jetzt</span>` : ''}</span></summary>
      <div class="karten-inhalt">${zeilen ? `<ul class="fenster">${zeilen}</ul>` : '<p class="leer">Keine Aussaat-Zeitfenster.</p>'}</div>
    </details>`;
  }
  html += '</section>';

  const wuensche = store.daten.wunschzettel || [];
  if (wuensche.length) {
    const jahre = [...new Set(wuensche.map((w) => w.jahr))].sort();
    for (const jahr of jahre) {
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
  }
  return html;
}

// ---------- Rahmen ----------

const TITEL = { jetzt: 'Jetzt', kalender: 'Kalender', garten: 'Mein Garten', saatbeutel: 'Saatbeutel' };

function render() {
  const heute = new Date();
  $titel.textContent = TITEL[tab];
  $untertitel.textContent = heute.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const ansicht = { jetzt: viewJetzt, kalender: viewKalender, garten: viewGarten, saatbeutel: viewSaatbeutel }[tab];
  $view.innerHTML = ansicht();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
}

function sheetOeffnen() {
  $sheet.hidden = false;
  $sheet.innerHTML = `<div class="sheet-inhalt" role="dialog" aria-label="Einstellungen">
    <h2>Einstellungen</h2>
    <p class="meta">Deine Daten liegen nur auf diesem Gerät. Mach ab und zu eine Sicherung.</p>
    <button class="knopf" data-action="export">Sicherung herunterladen</button>
    <button class="knopf warn" data-action="reset">Auf Startdaten zurücksetzen</button>
    <button class="knopf leise" data-action="schliessen">Schließen</button>
    <p class="meta">Version ${APP_VERSION}</p>
  </div>`;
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
  if (!confirm('Alle Änderungen gehen verloren und die Startdaten werden neu geladen. Fortfahren?')) return;
  localStorage.removeItem(KEY);
  await laden();
  $sheet.hidden = true;
  render();
}

document.getElementById('app').addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action], [data-tab]');
  if (!el) return;
  if (el.dataset.tab) { tab = el.dataset.tab; sessionStorage.setItem('tab', tab); render(); window.scrollTo(0, 0); return; }
  switch (el.dataset.action) {
    case 'toggle': {
      const k = el.dataset.key;
      if (store.erledigt[k]) delete store.erledigt[k]; else store.erledigt[k] = true;
      speichern(); render(); break;
    }
    case 'modus': kalModus = el.dataset.modus; render(); break;
    case 'monat': {
      kalMonat += Number(el.dataset.schritt);
      if (kalMonat < 0) { kalMonat = 11; kalJahr--; }
      if (kalMonat > 11) { kalMonat = 0; kalJahr++; }
      render(); break;
    }
    case 'einstellungen': sheetOeffnen(); break;
    case 'schliessen': $sheet.hidden = true; break;
    case 'export': exportieren(); break;
    case 'reset': await zuruecksetzen(); break;
  }
});

$sheet.addEventListener('click', async (e) => {
  if (e.target === $sheet) { $sheet.hidden = true; return; }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'schliessen') $sheet.hidden = true;
  if (el.dataset.action === 'export') exportieren();
  if (el.dataset.action === 'reset') await zuruecksetzen();
});

async function start() {
  try {
    await laden();
    render();
  } catch (err) {
    $view.innerHTML = '<p class="leer">Die Daten konnten nicht geladen werden. Bitte die App neu öffnen.</p>';
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Modus weiterlaufen */ });
  }
}

start();
