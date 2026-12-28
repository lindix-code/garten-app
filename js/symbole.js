// Symbole für den Steckbrief, wie auf Samentütchen: Standort, Gießen, Pflanztiefe und so weiter.
const svg = (pfade) => `<svg viewBox="0 0 24 24" aria-hidden="true">${pfade}</svg>`;
const ERDE = '<path d="M3 13h18"/>';
const TOPF = '<path d="M6 11h12l-1.5 9h-9z"/>';

const SYMBOLE = {
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
  halb: '<path d="M8.5 8.2a3.6 3.6 0 0 1 6.2-2M10 2.5v1.2M4.8 5l.9.9M3 10.2h1.2"/><path d="M9 19h8a3.2 3.2 0 0 0 .4-6.4A4.7 4.7 0 0 0 8.5 13.2 2.9 2.9 0 0 0 9 19z"/>',
  wolke: '<path d="M7 18h10a3.8 3.8 0 0 0 .5-7.6A5.6 5.6 0 0 0 6.7 11a3.5 3.5 0 0 0 .3 7z"/>',
  giessen: '<path d="M7 10h9v9.5H7z"/><path d="M16 13l5-5.5M19.3 6.2l2.7 2.6"/><path d="M7 12H5.5a2.5 2.5 0 0 0 0 5H7"/><path d="M8.5 10c0-4 6-4 6 0"/>',
  tiefe: `${ERDE}<path d="M12 3v14.5M8.8 14.8L12 18l3.2-3.2"/><path d="M8 21h8"/>`,
  frost: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  boden: '<path d="M12 3v9M9 3h6"/><path d="M8 12h8v3.5c0 2.5-2 4.5-4 5.5-2-1-4-3-4-5.5z"/>',
  hoehe: '<path d="M5 4v16M2.8 6.2L5 4l2.2 2.2M2.8 17.8L5 20l2.2-2.2"/><path d="M15 20v-9"/><path d="M15 12c0-4-2-6-5-6 0 4 2 6 5 6zM15 14.5c0-3 2-5 5-5 0 3-2 5-5 5z"/>',
  abstand: '<path d="M5 14v-3.5M5 11c0-2.5-1-3.5-2.5-4C2.5 9.5 3.5 11 5 11zM5 11c0-2.5 1-3.5 2.5-4C7.5 9.5 6.5 11 5 11zM19 14v-3.5M19 11c0-2.5-1-3.5-2.5-4 0 2.5 1 4 2.5 4zM19 11c0-2.5 1-3.5 2.5-4 0 2.5-1 4-2.5 4z"/><path d="M4 18.5h16M6 16.5l-2 2 2 2M18 16.5l2 2-2 2"/>',
  giftig: '<path d="M12 4l9 15.5H3z"/><path d="M12 10v4.5M12 17h.01"/>',
  kuebel: `${TOPF}<path d="M12 11V7"/><path d="M12 8c0-3-2-4.5-4.5-4.5C7.5 6.5 9.5 8 12 8zM12 8c0-2.5 1.7-4 4-4 0 2.5-1.5 4-4 4z"/>`,
  duengen: '<path d="M7.5 7h9L19 20H5z"/><path d="M7.5 7L6.5 3.5h11L16.5 7"/><path d="M12 17v-3M12 15c0-2.2-1.5-3.5-3.5-3.5 0 2.2 1.5 3.5 3.5 3.5zM12 14.5c0-2 1.3-3 3-3 0 2-1.2 3-3 3z"/>',
  dauer: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3.5v4h-4"/><path d="M12 8v4.3l2.8 1.7"/>',
  ernte: '<path d="M3.5 11h17L18.5 20h-13z"/><path d="M7 11c0-8 10-8 10 0M9.5 14v3M14.5 14v3M12 14v3"/>',
  zeit: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  platz: '<path d="M12 21c-4-4.5-6.5-7.7-6.5-11a6.5 6.5 0 0 1 13 0c0 3.3-2.5 6.5-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
};
const NACH_NAME = {
  Gießen: 'giessen', Pflanztiefe: 'tiefe', Winterhart: 'frost', Boden: 'boden', Höhe: 'hoehe', Abstand: 'abstand', Giftig: 'giftig', Kübel: 'kuebel',
  Düngen: 'duengen', Lebensdauer: 'dauer', Ernte: 'ernte', Pflanzzeit: 'zeit', 'Am selben Platz': 'platz',
};

// Beim Standort zeigen die Symbole, was die Pflanze mag: Sonne, Halbschatten oder beides
export function symboleFuer(name, wert) {
  if (name !== 'Standort') return NACH_NAME[name] ? [NACH_NAME[name]] : [];
  const w = wert.toLowerCase();
  const licht = [/sonnig|sonne/.test(w) && 'sonne', /halbschatt/.test(w) && 'halb', /(?<!halb)schatt/.test(w) && 'wolke'].filter(Boolean);
  return licht.length ? licht : ['platz'];
}
export const symbolHtml = (name, wert) => symboleFuer(name, wert).map((s) => svg(SYMBOLE[s])).join('');
