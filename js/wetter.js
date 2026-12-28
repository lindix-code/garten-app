// Wetter vom freien Dienst Open-Meteo (ohne Anmeldung). Verschickt werden nur die gerundeten Koordinaten des gewählten Ortes.
// Hier steht alles, was ohne Browser auskommt: Adressen, Auswertung der Antwort, Frostnächte und Hinweise für die Pflanzen.

import { isActive, todaySlot, indexById } from './logic.js';

const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const STUNDE = 3600000;

export const grad = (t) => `${Math.round(t) === 0 ? 0 : String(Math.round(t)).replace('-', '−')}°`;
export const runden = (zahl) => Math.round(zahl * 100) / 100;   // rund ein Kilometer genau, mehr braucht die Vorhersage nicht

export const ortUrl = (name) => `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, count: '8', language: 'de', countryCode: 'DE' })}`;
export const wetterUrl = (ort) => `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: runden(ort.lat), longitude: runden(ort.lon), timezone: 'auto', forecast_days: '7',
  current: 'temperature_2m,weather_code,is_day',
  hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
  daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
})}`;

// Treffer der Ortssuche: { name, zusatz, lat, lon }
export const orteLesen = (json) => (json.results || []).map((r) => ({
  name: r.name, lat: runden(r.latitude), lon: runden(r.longitude),
  zusatz: [...new Set([r.admin4 || r.admin3, r.admin1])].filter((x) => x && x !== r.name).join(', '),
}));

// Antwort des Wetterdienstes in das, was die App anzeigt und offline behält
export function wetterLesen(json, jetzt = Date.now()) {
  const { daily: d, hourly: s, current: c } = json;
  if (!d || !s || !c || !d.time.length || !Number.isFinite(c.temperature_2m)) throw new Error('Unerwartete Antwort');
  return {
    geholt: jetzt,
    versatz: json.utc_offset_seconds || 0,
    aktuell: { temp: c.temperature_2m, code: c.weather_code, tag: c.is_day !== 0 },
    tage: d.time.map((datum, i) => ({ datum, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], regen: d.precipitation_sum[i] || 0, chance: d.precipitation_probability_max[i] }))
      .filter((t) => Number.isFinite(t.max) && Number.isFinite(t.min)),
    stunden: s.time.map((zeit, i) => ({ zeit: zeit.slice(0, 13), temp: s.temperature_2m[i], code: s.weather_code[i], tag: s.is_day[i] !== 0, chance: s.precipitation_probability[i] })).filter((x) => Number.isFinite(x.temp)),
  };
}

// Uhrzeit am Ort des Gartens, zum Beispiel „2026-12-28T14“
const ortszeit = (w, jetzt) => new Date(jetzt + w.versatz * 1000).toISOString().slice(0, 13);
const tagPlus = (datum, n) => new Date(Date.parse(`${datum}T12:00:00Z`) + n * 24 * STUNDE).toISOString().slice(0, 10);

// Nur was noch kommt. Aus einem alten Stand (offline) fallen vergangene Tage und Stunden heraus.
export function kommendes(w, jetzt = Date.now()) {
  const nun = ortszeit(w, jetzt);
  const tage = w.tage.filter((t) => t.datum >= nun.slice(0, 10));
  const stunden = w.stunden.filter((s) => s.zeit >= nun);
  const frisch = jetzt - w.geholt < 2 * STUNDE;
  return { nun, tage, stunden, aktuell: frisch || !stunden.length ? w.aktuell : stunden[0] };
}

export const tagName = (datum, nun) => (datum === nun.slice(0, 10) ? 'Heute' : datum === tagPlus(nun.slice(0, 10), 1) ? 'Morgen' : TAGE[new Date(`${datum}T12:00:00Z`).getUTCDay()]);

export const FROST = { boden: 3, frost: 0, streng: -5 };
const frostStufe = (min) => (min <= FROST.streng ? 'streng' : min <= FROST.frost ? 'frost' : min <= FROST.boden ? 'boden' : null);

// Kälteste Stunde jeder Nacht (18 bis 9 Uhr), für die mindestens Bodenfrost droht
export function frostnaechte(w, jetzt = Date.now()) {
  const { nun, stunden } = kommendes(w, jetzt);
  const heute = nun.slice(0, 10);
  const liste = [];
  for (let i = -1; i < 7; i++) {
    const [abend, morgen] = [tagPlus(heute, i), tagPlus(heute, i + 1)];
    const nacht = stunden.filter((s) => s.zeit >= `${abend}T18` && s.zeit <= `${morgen}T09`);
    // die letzte Nacht der Vorhersage bricht um Mitternacht ab und wäre zu mild geschätzt
    if (!nacht.length || nacht[nacht.length - 1].zeit < `${morgen}T06`) continue;
    const min = Math.min(...nacht.map((s) => s.temp));
    const stufe = frostStufe(Math.round(min));   // passend zur gerundeten Anzeige
    if (stufe) liste.push({ morgen, min, stufe, abstand: i, wann: i === -1 ? 'heute früh' : i === 0 ? 'heute Nacht' : `in der Nacht auf ${TAGE[new Date(`${morgen}T12:00:00Z`).getUTCDay()]}` });
  }
  return liste;
}

export const frostText = (n) => `${{ streng: 'Strenger Frost', frost: 'Frost', boden: 'Bodenfrost möglich' }[n.stufe]} ${n.wann}, bis ${grad(n.min)}`;

const aufzaehlen = (namen) => [...new Set(namen)].join(', ');
const ohneZusatz = (name) => name.replace(/\s*\([^)]*\)/g, '').trim() || name;

// Was der kälteste Wert für die eigenen Pflanzen heißt. min: tiefste Temperatur der kommenden Nächte
export function frostTipps(daten, min, datum) {
  const arten = indexById(daten.pflanzenarten);
  const slot = todaySlot(datum);
  const garten = daten.gartenpflanzen.map((g) => ({ g, art: arten[g.art] })).filter((x) => x.art);
  const aktiv = (art, tat) => art.zeitfenster.filter((w) => tat.includes(w.taetigkeit) && isActive(w, slot));
  const tipps = [];
  if (min <= FROST.streng) {
    const kuebel = new Set(daten.bereiche.filter((b) => b.typ === 'kuebel').map((b) => b.id));
    const namen = garten.filter((x) => kuebel.has(x.g.bereich)).map((x) => ohneZusatz(x.art.name));
    if (namen.length) tipps.push({ titel: 'Kübel schützen', text: `${aufzaehlen(namen)}: Topf einpacken und an die Hauswand rücken.` });
  }
  if (min <= FROST.frost) {
    const namen = garten.filter((x) => /Obst/.test(x.art.typ) && aktiv(x.art, ['bluete']).length).map((x) => ohneZusatz(x.art.name));
    if (namen.length) tipps.push({ titel: 'Blüten in Gefahr', text: `${aufzaehlen(namen)}: Kleine Pflanzen über Nacht mit Vlies abdecken.` });
  }
  const beutel = daten.saatgut.map((s) => ({ s, art: arten[s.art] })).filter((x) => x.art);
  const jung = beutel.filter((x) => x.s.status === 'ausgepflanzt' && x.art.typ === 'Gemüse').map((x) => ohneZusatz(x.art.name));
  if (jung.length) tipps.push({ titel: 'Junge Pflanzen abdecken', text: `${aufzaehlen(jung)}: Über Nacht Vlies oder einen Eimer darüberstellen.` });
  const warten = beutel.filter((x) => x.s.status !== 'ausgepflanzt' && aktiv(x.art, ['auspflanzen', 'aussaeen']).some((w) => /frost|eisheilig/i.test(w.hinweis || ''))).map((x) => ohneZusatz(x.art.name));
  if (warten.length) tipps.push({ titel: 'Noch nicht nach draußen', text: `${aufzaehlen(warten)}: Mit dem Säen und Auspflanzen warten, bis es nachts wärmer bleibt.` });
  return tipps;
}

// WMO-Wettercodes: Wort und Symbol
const ARTEN = [
  [[0], 'Klar', 'klar'], [[1], 'Überwiegend klar', 'klar'], [[2], 'Teils bewölkt', 'teils'], [[3], 'Bedeckt', 'wolke'], [[45, 48], 'Nebel', 'nebel'],
  [[51, 53, 55], 'Nieselregen', 'regen'], [[56, 57, 66, 67], 'Gefrierender Regen', 'regen'], [[61, 63], 'Regen', 'regen'], [[65], 'Starker Regen', 'regen'],
  [[71, 73, 75, 77], 'Schnee', 'schnee'], [[80, 81], 'Regenschauer', 'regen'], [[82], 'Starke Schauer', 'regen'], [[85, 86], 'Schneeschauer', 'schnee'], [[95, 96, 97, 99], 'Gewitter', 'gewitter'],
];
const artVon = (code) => ARTEN.find(([codes]) => codes.includes(code)) || [[], 'Bewölkt', 'wolke'];
export const wetterWort = (code) => artVon(code)[1];

const WOLKE = '<path d="M7 17.5h10a3.8 3.8 0 0 0 .5-7.6A5.6 5.6 0 0 0 6.7 10.600a3.5 3.5 0 0 0 .3 6.900z"/>';
const WOLKE_OBEN = '<path d="M7 14.500h10a3.6 3.6 0 0 0 .5-7.200A5.5 5.5 0 0 0 6.8 8a3.3 3.3 0 0 0 .2 6.500z"/>';
const BILDER = {
  klar: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.400M5.6 18.400L7 17M17 7l1.4-1.4"/>',
  mond: '<path d="M19 14.500A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.500z"/>',
  teils: '<path d="M8.5 8.200a3.6 3.6 0 0 1 6.2-2M10 2.500v1.200M4.8 5l.9.9M3 10.200h1.2"/><path d="M9 19h8a3.2 3.2 0 0 0 .4-6.400A4.7 4.7 0 0 0 8.5 13.2 2.9 2.9 0 0 0 9 19z"/>',
  wolke: WOLKE,
  nebel: '<path d="M5 8h14M3.5 12h17M5 16h14"/>',
  regen: `${WOLKE_OBEN}<path d="M8.5 17.500l-1 3M12.5 17.500l-1 3M16.5 17.500l-1 3"/>`,
  schnee: `${WOLKE_OBEN}<path d="M8 18.500h.01M12 18.500h.01M16 18.500h.01M10 21h.01M14 21h.01"/>`,
  gewitter: `${WOLKE_OBEN}<path d="M12.5 13l-2.5 4h3.500L11.5 21"/>`,
  frost: '<path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.500L12 7l2.5-2.500M9.5 19.500L12 17l2.5 2.5"/>',
};
export const wetterBild = (code, tag = true) => { const b = code === 'frost' ? 'frost' : artVon(code)[2]; return `<svg class="wetter-bild" viewBox="0 0 24 24" aria-hidden="true">${BILDER[b === 'klar' && !tag ? 'mond' : b]}</svg>`; };
