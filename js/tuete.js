// Liest aus dem Text eines Samentütchens die Angaben für den Saatbeutel heraus. Reine Textarbeit, ohne Browser.

const MONAT_MUSTER = 'jan(?:uar|\\b)|jän(?:ner|\\b)|feb(?:ruar|er|\\b)|m[äa&]?rz\\b|m[äa&]r[z2]?\\b|apr(?:il|\\b)|ma[il1]\\b|jun[il1]?\\b|jul[il1]?\\b|aug(?:ust|\\b)|sep(?:tember|t|\\b)|o[kc]t(?:ober|\\b)|nov(?:ember|\\b)|de[zc](?:ember|\\b)';
const TEIL_MUSTER = 'anfang|mitte|ende';
const MONATE_KURZ = ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
const ROEMISCH = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
const BIS = '(?:\\s*(?:bis(?:\\s+zum)?|[-–—/])\\s*(?:ca\\.?\\s*)?)';

// Häufige Pflanzen auf Samentütchen: Name (kleingeschrieben) und Typ für neue Arten
const NAMEN = {
  Gemüse: 'Tomate Cocktailtomate Gurke Salatgurke Einlegegurke Paprika Chili Aubergine Zucchini Kürbis Melone Möhre Karotte Radieschen Rettich Kopfsalat Pflücksalat Eisbergsalat Feldsalat Rucola Spinat Mangold Kohlrabi Brokkoli Blumenkohl Grünkohl Rosenkohl Weißkohl Rotkohl Wirsing Lauch Porree Zwiebel Knoblauch Schnittlauch Buschbohne Stangenbohne Feuerbohne Bohne Zuckererbse Zuckerschote Erbse Mais Zuckermais Sellerie Fenchel Pastinake Endivie Chicorée Radicchio Asiasalat Kartoffel',
  Kraut: 'Petersilie Basilikum Dill Koriander Thymian Oregano Majoran Rosmarin Salbei Kresse Kerbel Bohnenkraut Zitronenmelisse Minze Liebstöckel Kamille Borretsch Estragon',
  Blume: 'Sonnenblume Ringelblume Kapuzinerkresse Tagetes Studentenblume Kornblume Mohn Klatschmohn Lavendel Wicke Duftwicke Zinnie Kosmee Schmuckkörbchen Akelei Stockrose Löwenmäulchen Vergissmeinnicht Fingerhut Lupine Rittersporn Malve Aster Strohblume Jungfer Bartnelke Sonnenhut Blumenmischung Wildblumenmischung Wildblumen Bienenweide',
};
const ARTEN = Object.entries(NAMEN).flatMap(([typ, namen]) => namen.split(' ').map((name) => ({ name, typ })));

const klein = (s) => s.toLowerCase();

// Typ aus dem Namen ableiten: „Kirsch-Tomate“ und „Cocktailtomaten“ sind Gemüse. Unbekanntes ergibt ''.
export function typVon(name) {
  const worte = klein(name).split(/[^\p{L}]+/u).filter(Boolean);
  const treffer = ARTEN.filter((a) => worte.some((w) => [w, w.replace(/(?:en|n|e|s)$/, '')].some((x) => x === klein(a.name) || x === klein(a.name).replace(/e$/, '') || (a.name.length >= 4 && x.endsWith(klein(a.name))))));
  return treffer.sort((a, b) => b.name.length - a.name.length)[0]?.typ || '';
}
const sauber = (s) => s.replace(/\s+/g, ' ').replace(/^[\s:,.;\-–|*•]+|[\s:,;\-–|*•]+$/g, '').trim();

function monatNr(wort) {
  const w = klein(wort).replace(/[&]/g, 'ä');
  if (/^m[äa]?r/.test(w)) return 2;
  if (/^jän/.test(w)) return 0;
  const start = w.slice(0, 3).replace('oct', 'okt').replace('dec', 'dez').replace(/^ma[l1]$/, 'mai');
  return MONATE_KURZ.indexOf(start);
}
const slot = (monat, teil) => `${String(monat + 1).padStart(2, '0')}-${teil}`;
const MONATE_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
// „03-M“ wird „Mitte März“. Der Teil, der sich von selbst versteht (sonst), bleibt weg.
export const slotText = (s, sonst) => `${s[3] === sonst ? '' : { A: 'Anfang ', M: 'Mitte ', E: 'Ende ' }[s[3]]}${MONATE_LANG[Number(s.slice(0, 2)) - 1]}`;
const teilVon = (wort, sonst) => ({ anfang: 'A', mitte: 'M', ende: 'E' }[klein(wort || '')] || sonst);
const tagTeil = (tag) => (tag <= 10 ? 'A' : tag <= 20 ? 'M' : 'E');

// Alle Zeitangaben im Text: „März bis Mai“, „ab Mitte Mai“, „III-V“, „15.5. bis 30.6.“, „3 - 5“ (nur nach Doppelpunkt)
function zeitangaben(text) {
  const funde = [];
  const merke = (m, von, bis, spanne = false) => {
    const ende = m.index + m[0].length;
    if (!funde.some((f) => m.index < f.ende && ende > f.index)) funde.push({ index: m.index, ende, von, bis, spanne });
  };
  const M = `(?:(${TEIL_MUSTER})\\s+)?(${MONAT_MUSTER})\\.?`;
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])${M}${BIS}${M}`, 'giu'))) {
    merke(m, slot(monatNr(m[2]), teilVon(m[1], 'A')), slot(monatNr(m[4]), teilVon(m[3], 'E')), true);
  }
  // „Anfang bis Mitte Mai“
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(${TEIL_MUSTER})${BIS}(${TEIL_MUSTER})\\s+(${MONAT_MUSTER})`, 'giu'))) {
    merke(m, slot(monatNr(m[3]), teilVon(m[1])), slot(monatNr(m[3]), teilVon(m[2])));
  }
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.?\s*(?:bis|[-–—])\s*(\d{1,2})\.\s?(\d{1,2})\.(?!\d)/gi)) {
    const [t1, m1, t2, m2] = m.slice(1).map(Number);
    if (t1 >= 1 && t1 <= 31 && t2 >= 1 && t2 <= 31 && m1 >= 1 && m1 <= 12 && m2 >= 1 && m2 <= 12) merke(m, slot(m1 - 1, tagTeil(t1)), slot(m2 - 1, tagTeil(t2)));
  }
  for (const m of text.matchAll(/(?<![\p{L}\d])([IVX]{1,4})\s*(?:bis|[-–—])\s*([IVX]{1,4})(?![\p{L}\d])/gu)) {
    const a = ROEMISCH.indexOf(klein(m[1])); const b = ROEMISCH.indexOf(klein(m[2]));
    if (a >= 0 && b >= 0) merke(m, slot(a, 'A'), slot(b, 'E'));
  }
  for (const m of text.matchAll(/(?<=(?:aussaat|ernte|blüte|blütezeit|pflanzung|vorkultur|voranzucht)(?:[^\n\d.]{0,24}:)?\s*)(\d{1,2})\s*[-–—]\s*(\d{1,2})(?!\s*(?:cm|mm|m\b|tage|wochen|[°.,x×\d]))/giu)) {
    const a = Number(m[1]); const b = Number(m[2]);
    if (a >= 1 && a <= 12 && b >= 1 && b <= 12) merke(m, slot(a - 1, 'A'), slot(b - 1, 'E'));
  }
  // einzelner Monat zuletzt: „ab Mai“, „Mitte Mai“, „im März“
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(ab\\s+)?${M}(?!\\s*\\d{2,4})`, 'giu'))) {
    const nr = monatNr(m[3]);
    const teil = teilVon(m[2], '');
    merke(m, slot(nr, teil || 'A'), slot(nr, m[1] ? 'E' : teil || 'E'));
  }
  return funde.sort((a, b) => a.index - b.index);
}

const DRINNEN = /innenaussaat|aussaat[\s:,(]+(?:im\s+)?(?:haus|innen|drinnen)(?!\p{L})|(?<!\p{L})(?:drinnen|innen|indoor)(?!\p{L})|vorkultur|voranzucht|vorzieh|vorgezogen|anzucht|unter\s+glas|im\s+haus|warmhaus|gewächshaus|frühbeet|fensterbank|in\s+töpfe|zimmer/iu;
const AUSPFLANZEN = /auspflanz|ausgepflanzt|pflanzzeit|pflanzung|verpflanz|umpflanz|pflanzen\s+ins\s+freie|ins\s+freie\s+pflanzen|setzen/i;
const AUSSAAT = /freilandaussaat|aussaat(?!tiefe|abstand|menge|erde)|direktsaat|saatzeit|aussäen|säen|freiland|(?:ins|im)\s+freien?|(?<!\p{L})(?:draußen|außen|outdoor)(?!\p{L})/iu;
const ERNTE = /ernte/i;
const BLUETE = /blüte(?!n?mischung)|blütezeit|blüht/i;
const STICHWORT = new RegExp([DRINNEN, AUSPFLANZEN, AUSSAAT, ERNTE, BLUETE].map((r) => r.source).join('|'), 'giu');

export function taetigkeitAus(stueck) {
  const worte = [...stueck.matchAll(STICHWORT)];
  if (!worte.length) return null;
  const letztes = worte[worte.length - 1][0];
  if (ERNTE.test(letztes)) return 'ernten';
  if (BLUETE.test(letztes)) return 'bluete';
  // „Pflanzung ins Freie ab Mai“: der Ort steht hinter der Tätigkeit
  const vorletztes = worte.length > 1 ? worte[worte.length - 2][0] : '';
  if (AUSPFLANZEN.test(letztes) || (/freiland|ins\s+freie/i.test(letztes) && AUSPFLANZEN.test(vorletztes))) return 'auspflanzen';
  if (DRINNEN.test(letztes)) return 'vorziehen';
  // „Aussaat im Haus“ gegen „Aussaat ins Freiland“
  return DRINNEN.test(stueck.slice(worte.length > 1 ? worte[worte.length - 2].index : 0)) && !/freiland|ins\s+freie|direktsaat|draußen|außen|outdoor/i.test(letztes) ? 'vorziehen' : 'aussaeen';
}

// Satz, in dem die Zeitangabe steht: ein längerer Satz davor zählt nicht mehr
const satzdavor = (s) => {
  const ende = [...s.matchAll(/(?<!\b(?:ca|etwa|z|b|evtl|ggf))[.!?]\s+(?=\p{Lu})/giu)].pop();
  return ende && ende.index > 25 ? s.slice(ende.index + 1) : s;
};

// Ein zweiter Zeitraum derselben Tätigkeit („März bis April und August bis September“) steht in ergebnis[tat].zweite.
// Zeiten eines Absatzes. typ hilft bei Tabellen, in denen Blüte oder Ernte nur als Symbol steht.
function zeiten(text, ergebnis = {}, typ = '') {
  const funde = zeitangaben(text);
  let zuletzt = null;
  let verbraucht = 0;   // Ortsangabe, die schon zur vorigen Zeit gehört
  funde.forEach((f, i) => {
    const start = Math.max(i ? funde[i - 1].ende : 0, verbraucht);
    const davor = satzdavor(text.slice(Math.max(start, f.index - 90), f.index));
    const danach = text.slice(f.ende, Math.min(i + 1 < funde.length ? funde[i + 1].index : text.length, f.ende + 45)).split(/[.;\n]/)[0];
    let tat = taetigkeitAus(davor);
    if (i && f.spanne && ergebnis[zuletzt] && !ergebnis[zuletzt].zweite && f.von > ergebnis[zuletzt].bis && /^\s*(?:,|und|sowie|oder|\+)\s*(?:von\s+)?$/i.test(text.slice(funde[i - 1].ende, f.index))) {
      ergebnis[zuletzt].zweite = { von: f.von, bis: f.bis };
      return;
    }
    // Ortsangabe hinter der Zeit: „Aussaat März bis April im Haus“, „ab Mai ins Freiland“
    if (tat === 'aussaeen' || !tat) {
      const drinnen = danach.match(/^[\s,(]*(?:[\p{L}]+\s+){0,2}?(?:unter\s+glas|im\s+haus|im\s+gewächshaus|frühbeet|auf\s+der\s+fensterbank|in\s+töpfe|vorziehen|vorkultur)/iu);
      if (drinnen) { tat = 'vorziehen'; verbraucht = f.ende + drinnen[0].length; }
      else if (/(?:aus|ver|um)pflanz|ins\s+(?:freie|freiland|beet)\s+pflanzen/i.test(danach)) tat = 'auspflanzen';
      else if (!tat && /^[\s,(]*(?:direkt\s+)?(?:ins\s+frei|im\s+freiland|direktsaat|aussäen)/i.test(danach)) tat = zuletzt === 'vorziehen' || zuletzt === 'aussaeen' ? 'aussaeen' : null;
      else if (!tat && /^[\s,]*(?:ernte|geerntet)/i.test(danach)) tat = 'ernten';
    }
    if (!tat && zuletzt && f.spanne && typ && !/[.!?]\s/.test(davor)) tat = /Gemüse|Kraut|Obst/.test(typ) ? 'ernten' : 'bluete';
    if (tat && !ergebnis[tat]) ergebnis[tat] = { von: f.von, bis: f.bis };
    zuletzt = tat || zuletzt;
  });
  return ergebnis;
}

// Tippabstand zweier Wörter (Levenshtein), um Lesefehler wie „Kurbis“ oder „Tornate“ zu verzeihen
function abstandWort(a, b) {
  let zeile = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const neu = [i];
    for (let j = 1; j <= b.length; j++) neu[j] = Math.min(zeile[j] + 1, neu[j - 1] + 1, zeile[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    zeile = neu;
  }
  return zeile[b.length];
}

// Sucht die Pflanze: zuerst die eigenen Arten, dann die Liste oben. Je größer und weiter oben der Name steht, desto besser.
function findeArt(text, eigene) {
  const zeilen = text.split('\n');
  const kandidaten = [
    ...eigene.flatMap((a) => a.name.replace(/\([^)]*\)/g, '').split('/').map((n) => ({ name: n.trim(), id: a.id, typ: a.typ }))),
    ...ARTEN,
  ].filter((k) => k.name.length >= 3);
  let bester = null;
  zeilen.forEach((zeile, nr) => {
    for (const treffer of zeile.matchAll(/[\p{L}-]{3,}/gu)) {
      const wort = klein(treffer[0]);
      for (const k of kandidaten) {
        const ziel = klein(k.name.split(' ')[0]);
        const stamm = wort.replace(/(?<=.{4})(?:en|n|e|s|er)$/, '');
        let punkte = 0;
        if (wort === ziel) punkte = 100;
        else if (stamm === ziel || stamm === ziel.replace(/e$/, '')) punkte = 92;
        else if (wort.length >= 5 && ziel.length >= 5 && abstandWort(wort, ziel) <= (ziel.length > 7 ? 2 : 1)) punkte = 80;
        else if (ziel.length >= 4 && wort.length >= ziel.length + 3 && wort.endsWith(ziel)) punkte = 70;   // „Hokkaidokürbis“
        else if (ziel.length >= 6 && wort.startsWith(ziel)) punkte = 45;   // „Tomatensamen“
        if (!punkte) continue;
        punkte += ziel.length + (k.id ? 12 : 0) - Math.min(nr, 25) * 1.5;
        // im Fließtext („gute Nachbarn: Zwiebeln, Salat“) zählt ein Name viel weniger als in der Überschrift
        if (zeile.trim().split(/\s+/).length > 5) punkte -= 25;
        if (/nachbar|neben|mischkultur|verträgt/i.test(zeile)) punkte -= 60;
        if (!bester || punkte > bester.punkte) bester = { punkte, ...k, zeile: nr, wort: treffer[0], pos: treffer.index };
      }
    }
  });
  if (!bester || bester.punkte <= 30) {
    const geraten = namenRaten(zeilen);
    // Steht als Überschrift nur die Sorte da („Olympiafeuer“), ist der Name im Fließtext besser
    const nurSorte = geraten && new RegExp(`[‘’'‚„“”"»«]${geraten.name}[‘’'“”"«»]`, 'u').test(text);
    if (!(bester && bester.punkte > 0 && nurSorte)) return geraten;
  }
  if (bester.id) return bester;
  // „Roter Sonnenhut“, „Türkischer Riesenmohn“: Beiwort und ganzes Wort gehören zum Namen
  const davor = zeilen[bester.zeile].slice(0, bester.pos).trim().match(/^(?!(?:Diese|Jede|Eine|Unsere)[rs]?$)(\p{Lu}\p{Ll}+(?:er|es|e))$/u);
  const wort = klein(bester.wort);
  const ganz = wort !== klein(bester.name) && wort.endsWith(klein(bester.name)) ? bester.wort : bester.name;
  if (davor) return { ...bester, name: `${davor[1]} ${ganz}`, wort: `${davor[1]} ${bester.wort}`, pos: zeilen[bester.zeile].indexOf(davor[1]) };
  return { ...bester, name: ganz };
}

const MARKEN = /kiepenkerl|sperli|dehner|nebelung|bingenheimer|chrestensen|quedlinburger|austrosaat|reinsaat|dreschflegel|culinaris|gärtnern|gartenland|saatgut|samen|www|gmbh|thompson|morgan|garantiert|zufriedenheit|\bbio\b|inhalt|aussaat/i;

// Unbekannte Pflanze: die Überschrift (erste Zeile) als Vorschlag nehmen
function namenRaten(zeilen) {
  const wort = sauber(zeilen[0] || '');
  if (!/^\p{Lu}[\p{L}-]{3,}(?: [\p{L}-]+){0,2}$/u.test(wort) || MARKEN.test(wort)) return null;
  return { name: wort, typ: 'Sonstiges', id: null, zeile: 0, wort, pos: zeilen[0].indexOf(wort) };
}

function findeSorte(text, art) {
  const benannt = text.match(/\bsorte\s*[:=]\s*([^\n,.;]{2,40})/i);
  if (benannt) return sauber(benannt[1]);
  const ohneTechnik = text.split('\n').filter((z) => !/www|http|gmbh|@/i.test(z)).join('\n');
  const zitat = ohneTechnik.match(/[‘’'‚„“”"»«]([\p{Lu}][\p{L}\d .-]{1,30}?)[‘’'“”"«»]/u);
  if (zitat) return sauber(zitat[1]);
  if (!art) return '';
  const zeilen = text.split('\n');
  const zeile = zeilen[art.zeile];
  const rest = sauber((zeile.slice(0, art.pos) + ' ' + zeile.slice(art.pos + art.wort.length)).replace(/[^\p{L}\d .-]/gu, ' '));
  const passt = (s) => !MARKEN.test(s) && /^\p{Lu}[\p{L}\d .-]{2,30}$/u.test(s) && s.split(' ').length <= 3 && !/samen|saatgut|aussaat|inhalt|bio\b|sorte|ernte|gemüse|kräuter|blumen/i.test(s);
  if (passt(rest)) return rest;
  const absatz = zeilen.slice(art.zeile + 1);
  for (const z of absatz.slice(0, Math.max(1, absatz.indexOf('')))) {
    const n = sauber(z.replace(/[, ]+F\s?[1Il]\s*$/, '').replace(/^\p{Lu}{3,}\s*[^\p{L}\s]*\s*s\s+/u, ''));   // „SPERLI's Clio“
    if (passt(n) && !/^\p{Lu}\p{Ll}+ \p{Ll}+$/u.test(n) && !MARKEN.test(n)) return n;   // kein lateinischer Name
  }
  return '';
}

function erster(text, muster) {
  for (const m of muster) {
    const t = text.match(m);
    if (t) return sauber(t[1].replace(/\s*[-–—]\s*(?=\d)/g, '–').replace(/(\d)\s*[x×*]\s*(?=\d)/gi, '$1 × ').replace(/(\d)(?=(?:cm|mm|m|g)$)/, '$1 '));
  }
  return '';
}

function findeStandort(text) {
  const t = klein(text);
  const orte = [[/(?<!\p{L})(?:voll)?sonnig|(?:volle|pralle|viel)\s+sonne|(?<!\p{L})sonne\s*(?:bis|[-–/])|standorte?\s*:?\s*sonne/u, 'sonnig'], [/hal?bschatt/, 'halbschattig'], [/(?<![\p{L}])schattig|(?<!halb)schatten(?!\p{L})/u, 'schattig']].filter(([m]) => m.test(t)).map(([, o]) => o);
  return orte.join(' bis ');
}

// „Aussaathinweise: …“ oder „Tipp: …“ bis zum Ende des letzten ganzen Satzes im Absatz. Adresse und Werbung danach gehören nicht dazu.
const TIPP = /(?:^|\n)[^\p{L}\n]{0,3}(?:aussaat[- ]?(?:hinweise?|anleitung|tipps?)|anbau[- ]?(?:hinweise?|anleitung|tipps?)|kultur(?:hinweise?|anleitung)|pflege(?:hinweise?|anleitung|tipps?)|gärtnertipp|tipps?|hinweise?|anleitung)\s*:\s*([\s\S]{15,1500}?)(?=\n\s*\n|$)/giu;
const KEIN_TIPP = /internet|www|https?:|\btel\b|telefon|gmbh|garantiert|keimgeschützt|eg[- ]norm|@/i;

function findeTipp(text) {
  const saetze = (roh) => {
    const satz = [];
    for (const s of roh.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=\p{Lu})/u)) {
      if (KEIN_TIPP.test(s)) break;
      satz.push(s);
    }
    if (satz.length > 1 && !/[.!?]$/.test(satz[satz.length - 1].trim())) satz.pop();
    return satz.join(' ').slice(0, 900).trim();
  };
  // Auf überlappenden Fotos steht derselbe Absatz zweimal: der vollständigere zählt
  return [...text.matchAll(TIPP)].map((m) => saetze(m[1])).sort((a, b) => b.length - a.length)[0] || '';
}

function findeKeimdauer(text) {
  const zahl = '\\d+(?:\\s*[-–—]\\s*\\d+)?';
  const m = text.match(new RegExp(`keim(?:dauer|zeit|ung|en|t)?(?!\\p{L})[^\\d]{0,30}(${zahl})\\s*(tage|wochen)n?`, 'iu')) || text.match(/(\d+\s*[-–]\s*\d+)\s*(Tage)/);
  if (!m) return '';
  const grad = text.slice(m.index + m[0].length).match(new RegExp(`^\\s*(?:bei\\s*)?(?:ca\\.?\\s*)?(${zahl})\\s*°`, 'i'));
  const huebsch = (s) => s.replace(/\s*[-–—]\s*/g, '–');
  return `${huebsch(m[1])} ${/w/i.test(m[2][0]) ? 'Wochen' : 'Tage'}${grad ? ` bei ${huebsch(grad[1])} °C` : ''}`;
}

// Liegt das Tütchen schief, landet „haltbar bis:“ in einer anderen Zeile als der Stempel „Jan 2029“.
// Ein einzelner Monat mit Jahr, der noch in der Zukunft liegt, ist dann die Haltbarkeit und nicht das Abfülldatum.
function stempelDatum(text) {
  const heute = new Date();
  const jetzt = heute.getFullYear() * 12 + heute.getMonth();
  return [...text.matchAll(new RegExp(`(?<!\\p{L})(${MONAT_MUSTER})\\.?\\s*(20\\d\\d)(?!\\d)`, 'giu'))]
    .map((m) => ({ monat: monatNr(m[1]), jahr: Number(m[2]) }))
    .filter((d) => d.jahr * 12 + d.monat > jetzt && d.jahr < heute.getFullYear() + 12)
    .sort((a, b) => b.jahr * 12 + b.monat - a.jahr * 12 - a.monat)
    .map((d) => `${String(d.monat + 1).padStart(2, '0')}/${d.jahr}`)[0] || '';
}

export function findeHaltbar(text) {
  const label = '(?:haltbar(?!e)|keimfähig|verwend(?:bar|en)|verbrauchen|mhd)[^\\d\\n]{0,40}?';
  const wort = text.match(new RegExp(`${label}(?<!\\p{L})(${MONAT_MUSTER})\\.?\\s*['’]?(20\\d\\d|\\d\\d)(?!\\d)`, 'iu'));
  if (wort) return `${String(monatNr(wort[1]) + 1).padStart(2, '0')}/${wort[2].slice(-4).padStart(4, '20')}`;
  const muster = /(?:haltbar(?!e)|keimfähig|verwend(?:bar|en)|verbrauchen|mhd|aussaat\s+bis|aussäen\s+bis|mindestens|verfall|exp\b|best\s+before|sow\s+by)[^\d\n]{0,40}\n?[^\d\n]{0,15}(?:(?:\d{1,2}\.)?(0?[1-9]|1[0-2])\s*[./ -]\s*)?(20\d\d|\d\d)(?!\d)/iu;
  const m = text.match(muster);
  if (!m || (m[2].length === 2 && !m[1])) return stempelDatum(text);
  const jahr = m[2].length === 2 ? `20${m[2]}` : m[2];
  return m[1] ? `${m[1].padStart(2, '0')}/${jahr}` : jahr;
}

// „Abstand ↔ 40 cm ↕ 50 cm“: die Pfeile liest die Texterkennung als irgendein Zeichen
function paar(text) {
  const m = text.match(/(?<!\p{L})abstand[^\d]{0,8}(\d{1,3})\s*cm[^\d\p{L},.;]{1,5}(\d{1,3})\s*cm(?!\s*tief)/iu);
  return m ? `${m[1]} × ${m[2]} cm` : '';
}

export function liesTuete(rohtext, eigeneArten = []) {
  const text = String(rohtext || '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ')
    .replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2');   // getrennte Wörter am Zeilenende verbinden
  const fliess = text.replace(/\n/g, ' ');
  const art = findeArt(text, eigeneArten);
  const zahl = '\\d+(?:[,.]\\d+)?(?:\\s*[-–—]\\s*\\d+(?:[,.]\\d+)?)?';
  const re = (s) => new RegExp(s, 'iu');
  const reihe = erster(fliess, [re(`(?<!der\\s)reihen?(?:abstand)?[^\\d]{0,20}(${zahl}\\s*cm)`), re(`(${zahl}\\s*cm)\\s*reihenabstand`)]);
  const inReihe = erster(fliess, [re(`(?:in\\s+der\\s+reihe|pflanz(?:en)?abstand)[^\\d]{0,20}(${zahl}\\s*cm)`), re(`(?<!\\p{L})pflanzen?[\\s:]{1,3}(${zahl}\\s*cm)`), re(`(?:auf|von)\\s+(${zahl}\\s*cm)\\s+(?:ausdünnen|vereinzeln|verziehen)`), re(`(?:ausdünnen|vereinzeln|verziehen)\\s+(?:auf|bis)[^\\d.]{0,25}(${zahl}\\s*cm)`)]);
  const abstand = erster(fliess, [re(`abstand[^\\d]{0,25}(\\d+(?:\\s*[-–]\\s*\\d+)?\\s*(?:cm)?\\s*[x×*]\\s*\\d+(?:\\s*[-–]\\s*\\d+)?\\s*cm)`)])
    || paar(fliess)
    || (reihe && inReihe && reihe !== inReihe ? `Reihen ${reihe}, Pflanzen ${inReihe}` : '')
    || inReihe || (reihe ? `Reihen ${reihe}` : '')
    || erster(fliess, [re(`abstand[^\\d]{0,25}(${zahl}\\s*cm)`), /(\d{2,3}\s*[x×]\s*\d{1,3}\s*cm)/i]);
  return {
    art: art ? { id: art.id || null, name: art.name, typ: art.typ } : null,
    sorte: findeSorte(text, art),
    // „5“ sieht für die Texterkennung manchmal wie „S“ aus
    menge: erster(fliess.replace(/(für[\s:]+(?:ca\.?\s*)?)S(?=\s*pflanzen)/iu, (m, davor) => `${davor}5`), [
      re(`(?:reicht|ausreichend|genug)\\s+für[\\s:]+((?:ca\\.?\\s*|etwa\\s*)?${zahl}\\s*(?:pflanzen|m²|m2|qm|lfd\\.?\\s*m|laufende\\s+meter|meter))`),
      re(`((?:ca\\.?\\s*|etwa\\s*)?${zahl}\\s*(?:samen|korn|körner|pflanzen))(?![\\p{L}])`),
      re(`inhalt[^\\d]{0,15}(${zahl}\\s*g)(?![\\p{L}])`)]),
    haltbar: findeHaltbar(text),
    abstand,
    tiefe: erster(fliess, [
      re(`(?:licht|dunkel)keimer[^\\d\\p{L}]{0,6}(${zahl}\\s*(?:cm|mm))`),
      re(`(?:saat|aussaat|ablage)?tiefe[^\\d]{0,20}(${zahl}\\s*(?:cm|mm))`),
      re(`(${zahl}\\s*(?:cm|mm))\\s+tief`),
      /(lichtkeimer)/i]),
    keimdauer: findeKeimdauer(fliess),
    standort: findeStandort(fliess),
    hoehe: erster(fliess.replace(/\bB[O0](?=\s*[-–])/g, '80'), [re(`höhe[^\\d]{0,12}(${zahl}\\s*(?:cm|m)(?![\\p{L}²]))`)]),
    hinweis: findeTipp(text),
    zeiten: text.split(/\n\s*\n/).reduce((e, absatz) => zeiten(absatz.replace(/\n/g, ' '), e, art ? art.typ : ''), {}),
  };
}

// ---------- Zeilen eines Fotos in Lesereihenfolge bringen ----------

const breite = (z) => z.x1 - z.x0;
const gemeinsam = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));

// Tütchen sind in Spalten gesetzt: links Symbole mit Zeiten, rechts Fließtext. Zusammen gehört, was untereinander steht.
// seiten: je Foto eine Liste { text, x0, y0, x1, y1, hoehe }. Ergebnis: Überschrift zuerst, dann Absatz für Absatz.
export function ordneZeilen(seiten) {
  let titel = null;
  const absaetze = [];
  for (const seite of seiten) {
    const zeilen = seite.map((z) => ({ ...z })).sort((a, b) => a.y0 - b.y0);
    // „haltbar bis:   Jan.2028“: Wert rechts daneben an die Beschriftung hängen
    for (const z of zeilen) {
      if (z.weg || !/:$|haltbar(?!e)|abgefüllt/i.test(z.text) || /\d/.test(z.text)) continue;
      const wert = zeilen.filter((w) => w !== z && !w.weg && w.x0 >= z.x1 - 5 && Math.abs((w.y0 + w.y1) - (z.y0 + z.y1)) / 2 < z.hoehe * 0.9 && /\d/.test(w.text)).sort((a, b) => a.x0 - b.x0)[0];
      if (wert) { z.text += ` ${wert.text}`; wert.weg = true; }
    }
    const gueltig = zeilen.filter((z) => !z.weg);
    const gross = gueltig.filter((z) => /\p{L}{4}/u.test(z.text) && !/:$/.test(z.text) && (z.text.match(/\p{L}/gu) || []).length > z.text.length * 0.6 && !MARKEN.test(z.text)).sort((a, b) => b.hoehe - a.hoehe)[0];
    if (gross) {
      const nah = (z) => gemeinsam(z, gross) > 0 && !/[,.:]$/.test(z.text) && z.text.split(' ').length <= 4;
      const unter = gueltig.find((z) => z.y0 >= gross.y1 - gross.hoehe * 0.4 && z !== gross);
      const ueber = [...gueltig].reverse().find((z) => z.y1 <= gross.y0 + gross.hoehe * 0.4 && z !== gross);
      const kopf = { hoehe: gross.hoehe, zeilen: [gross, ...[unter, ueber].filter((z) => z && nah(z))].map((z) => z.text) };
      if (!titel) titel = kopf;
      else if (kopf.hoehe > titel.hoehe) { absaetze.push(titel.zeilen); titel = kopf; } else absaetze.push(kopf.zeilen);
    }
    const spalten = [];
    for (const z of gueltig) {
      const bewertet = spalten.map((s) => {
        const l = s[s.length - 1];
        const g = gemeinsam(l, z);
        const folgt = z.y0 - l.y1 < l.hoehe && Math.abs(z.x0 - l.x0) < l.hoehe && z.y0 > l.y0 + l.hoehe * 0.5;   // kurze letzte Zeile eines Absatzes
        return { s, wert: folgt ? 1 : g / (breite(l) + breite(z) - g) };
      }).sort((a, b) => b.wert - a.wert)[0];
      if (bewertet && bewertet.wert >= 0.3) bewertet.s.push(z); else spalten.push([z]);
    }
    absaetze.push(...spalten.map((s) => s.map((z) => z.text)));
  }
  return [...(titel ? [titel.zeilen] : []), ...absaetze].map((a) => a.join('\n')).join('\n\n');
}
