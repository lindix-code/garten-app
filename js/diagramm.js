// Liest das Monatsdiagramm vieler Samentütchen: zwölf Monate als Kopfzeile, darunter farbige Balken.
// Welche Farbe wofür steht, sagt die Legende (Farbkästchen vor dem Wort) oder die Beschriftung am Zeilenanfang.
// Reine Rechenarbeit auf Bildpunkten, ohne Browser. Wird nichts sicher erkannt, kommt eine leere Liste zurück.

import { taetigkeitAus, slotText } from './tuete.js';

const mittel = (zahlen) => [...zahlen].sort((a, b) => a - b)[Math.floor(zahlen.length / 2)];
const fern = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const punkt = (bild, x, y) => { const i = (y * bild.width + x) * 4; return [bild.data[i], bild.data[i + 1], bild.data[i + 2]]; };
const median = (farben) => [0, 1, 2].map((k) => mittel(farben.map((f) => f[k])));
const helligkeit = (f) => 0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2];

// Zusammenhängende Flächen einer Maske als Rechtecke
function flaechen(maske, breite, hoehe) {
  const liste = [];
  const stapel = [];
  for (let start = 0; start < maske.length; start++) {
    if (!maske[start]) continue;
    const f = { x0: breite, x1: 0, y0: hoehe, y1: 0, n: 0 };
    maske[start] = 0; stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop(); const x = i % breite; const y = (i - x) / breite;
      f.n++; f.x0 = Math.min(f.x0, x); f.x1 = Math.max(f.x1, x + 1); f.y0 = Math.min(f.y0, y); f.y1 = Math.max(f.y1, y + 1);
      for (const [j, ja] of [[i - 1, x > 0], [i + 1, x < breite - 1], [i - breite, y > 0], [i + breite, y < hoehe - 1]]) if (ja && maske[j]) { maske[j] = 0; stapel.push(j); }
    }
    liste.push(f);
  }
  return liste;
}

// Beschriftungen wie „Freilandaussaat“ samt der Farbe des Kästchens davor
function beschriftungen(bild, zeilen) {
  return zeilen.flatMap((z) => {
    const start = (z.worte || []).findIndex((w) => /\p{L}{4}/u.test(w.text));
    if (start < 0 || z.worte.length - start > 5) return [];
    const worte = z.worte.slice(start);
    const text = worte.map((w) => w.text).join(' ');
    const tat = taetigkeitAus(text);
    if (!tat || /\d/.test(text)) return [];
    const h = z.hoehe;
    const l = { tat, h, x0: worte[0].bbox.x0, x1: z.x1, y0: worte[0].bbox.y0, y1: worte[0].bbox.y1 };
    const farben = [];
    for (let y = Math.max(0, Math.round(l.y0)); y < Math.min(bild.height, l.y1); y++) {
      for (let x = Math.max(0, Math.round(l.x0 - 2.2 * h)); x < l.x0 - 0.12 * h; x++) farben.push({ x, y, f: punkt(bild, x, y) });
    }
    if (farben.length < 20) return [l];
    const papier = median(farben.map((p) => p.f).sort((a, b) => helligkeit(b) - helligkeit(a)).slice(0, Math.ceil(farben.length / 5)));
    const kasten = farben.filter((p) => fern(p.f, papier) > 65);
    if (kasten.length > farben.length * 0.12) {
      const farbe = median(kasten.map((p) => p.f));
      // ein Kästchen ist einfarbig, ein Buchstabe oder Bildrand nicht
      const bunt = Math.max(...farbe) - Math.min(...farbe) > 28 || Math.max(...farbe) < 70;
      const [bx, by] = ['x', 'y'].map((k) => kasten.map((p) => p[k])).map((v) => Math.max(...v) - Math.min(...v) + 1);
      if (bunt && kasten.length > bx * by * 0.5 && kasten.filter((p) => fern(p.f, farbe) < 50).length > kasten.length * 0.6) Object.assign(l, { farbe, papier, kx: mittel(kasten.map((p) => p.x)), ky: mittel(kasten.map((p) => p.y)) });
    }
    return [l];
  });
}

// Zwölf gleichmäßig verteilte Zeichen in einer Reihe: J F M A M J J A S O N D
function monatsraster(bild, h, oben, unten) {
  const [W, H] = [bild.width, unten - oben];
  const grau = new Float32Array(W * H);
  for (let i = 0, j = oben * W * 4; i < grau.length; i++, j += 4) grau[i] = 0.3 * bild.data[j] + 0.59 * bild.data[j + 1] + 0.11 * bild.data[j + 2];
  const summe = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0, s = 0; x < W; x++) { s += grau[y * W + x]; summe[(y + 1) * (W + 1) + x + 1] = summe[y * (W + 1) + x + 1] + s; }
  const r = Math.round(h * 0.9);
  const raster = [];
  for (const hell of [false, true]) {
    const maske = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [xa, xb, ya, yb] = [Math.max(0, x - r), Math.min(W, x + r + 1), Math.max(0, y - r), Math.min(H, y + r + 1)];
      const m = (summe[yb * (W + 1) + xb] - summe[ya * (W + 1) + xb] - summe[yb * (W + 1) + xa] + summe[ya * (W + 1) + xa]) / ((xb - xa) * (yb - ya));
      const g = grau[y * W + x];
      maske[y * W + x] = hell ? g > m + 22 : g < m - 22;
    }
    const zeichen = flaechen(maske, W, H).filter((f) => { const [b, t] = [f.x1 - f.x0, f.y1 - f.y0]; return t > h * 0.35 && t < h * 1.7 && b > t * 0.22 && b < t * 2; })
      .map((f) => ({ ...f, y0: f.y0 + oben, y1: f.y1 + oben })).sort((a, b) => a.x0 - b.x0);
    // Buchstaben mit kleinem Abstand gehören zu einem Wort („Jan“)
    const worte = [];
    for (const z of zeichen) {
      const l = [...worte].reverse().find((w) => z.x0 - w.x1 < (w.y1 - w.y0) * 0.35 && z.x0 > w.x0 && Math.abs(w.y1 - z.y1) < h * 0.3);
      if (l) { l.x1 = Math.max(l.x1, z.x1); l.y0 = Math.min(l.y0, z.y0); l.y1 = Math.max(l.y1, z.y1); } else worte.push({ ...z });
    }
    for (const w of worte) { w.x = (w.x0 + w.x1) / 2; w.y = (w.y0 + w.y1) / 2; w.b = w.x1 - w.x0; w.t = w.y1 - w.y0; }
    const passt = (a, b) => Math.abs(a.y - b.y) < Math.max(4, a.t * 0.45) && b.t > a.t * 0.65 && b.t < a.t * 1.5;
    for (const a of worte) for (const b of worte) {
      const d = b.x - a.x;
      if (d < a.t * 1.1 || d * 9 > W || !passt(a, b)) continue;
      const reihe = [a, b]; let schritt = d;
      while (reihe.length < 12) {
        const l = reihe[reihe.length - 1];
        const n = worte.filter((w) => Math.abs(w.x - l.x - schritt) < schritt * 0.22 && passt(l, w)).sort((p, q) => Math.abs(p.x - l.x - schritt) - Math.abs(q.x - l.x - schritt))[0];
        if (!n) break;
        schritt = (schritt + n.x - l.x) / 2; reihe.push(n);
      }
      if (reihe.length < 12) continue;
      const weite = (reihe[11].x - reihe[0].x) / 11;
      // Einzelbuchstaben: M ist breiter als J. Sonst sind es andere Zeichen oder die Reihe ist verschoben.
      if (mittel(reihe.map((w) => w.b)) < h * 1.3 && !(Math.min(reihe[2].b, reihe[4].b) > Math.max(reihe[0].b, reihe[5].b, reihe[6].b))) continue;
      const fehler = reihe.reduce((s, w, i) => s + Math.abs(w.x - reihe[0].x - i * weite), 0) / 12 / weite;
      if (fehler < 0.3) raster.push({ reihe, weite, fehler });
    }
  }
  return raster.sort((a, b) => a.fehler - b.fehler);
}

// Ausgleichskurve durch die zwölf Mitten: auch schräg fotografierte Tütchen haben dann gerade Spalten
function kurve(reihe) {
  const n = 12; const t = [...Array(n)].map((_, i) => i - 5.5);
  const [s2, s4] = [t.reduce((s, v) => s + v ** 2, 0), t.reduce((s, v) => s + v ** 4, 0)];
  const [x0, x1, x2] = [0, 1, 2].map((k) => reihe.reduce((s, w, i) => s + w.x * t[i] ** k, 0));
  const c = (n * x2 - s2 * x0) / (n * s4 - s2 ** 2); const a = (x0 - c * s2) / n; const b = x1 / s2;
  const neigung = reihe.reduce((s, w, i) => s + w.y * t[i], 0) / s2 / b;
  const kopfY = reihe.reduce((s, w) => s + w.y, 0) / n;
  return {
    unterKopf: (x, y) => y - kopfY - neigung * (x - a),
    // Stelle im Jahr: 0 ist der Anfang vom Januar, 12 das Ende vom Dezember
    monat(x, y) {
      const px = x + neigung * this.unterKopf(x, y);
      let v = (px - a) / b;
      for (let i = 0; i < 4; i++) v = (px - a - c * v * v) / b;
      return v + 6;
    },
  };
}

const slot = (n) => { const s = Math.max(0, Math.min(35, n)); return `${String(Math.floor(s / 3) + 1).padStart(2, '0')}-${'AME'[s % 3]}`; };
const zeitraum = (p, q) => {
  const von = Math.round(p * 3 - 0.1); const bis = Math.max(von, Math.round(q * 3 + 0.1) - 1);
  return { von: slot(von), bis: slot(bis) };
};

// Balken in der Farbe des Kästchens
function balkenNachFarbe(bild, l, alle, k, h, weite, oben, unten) {
  const [B, H] = [Math.floor(bild.width / 2), Math.floor((unten - oben) / 2)];
  const maske = new Uint8Array(B * H);
  const andere = [...alle.filter((a) => a !== l && a.farbe && a.tat !== l.tat).map((a) => a.farbe), l.papier];
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    const f = [0, 0, 0];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) punkt(bild, x * 2 + dx, oben + y * 2 + dy).forEach((v, i) => { f[i] += v / 4; });
    const d = fern(f, l.farbe);
    maske[y * B + x] = d < 70 && andere.every((a) => fern(f, a) > d);
  }
  const stuecke = flaechen(maske, B, H).map((f) => ({ x0: f.x0 * 2, x1: f.x1 * 2, y0: oben + f.y0 * 2, y1: oben + f.y1 * 2, n: f.n * 4 }))
    .filter((f) => f.y1 - f.y0 > h * 0.3 && k.unterKopf(f.x0, f.y0) > 0
      && !alle.some((a) => a.farbe && a.kx >= f.x0 - 2 && a.kx <= f.x1 + 2 && a.ky >= f.y0 - 2 && a.ky <= f.y1 + 2))
    .sort((a, b) => a.x0 - b.x0);
  // Gitterlinien können einen Balken zerteilen
  const ganze = [];
  for (const s of stuecke) {
    const v = ganze.find((g) => s.x0 - g.x1 < weite * 0.12 && Math.min(g.y1, s.y1) - Math.max(g.y0, s.y0) > (s.y1 - s.y0) * 0.5);
    if (v) { v.x1 = Math.max(v.x1, s.x1); v.y1 = Math.max(v.y1, s.y1); v.n += s.n; } else ganze.push({ ...s });
  }
  // Buchstaben in einer ähnlichen Farbe füllen ihre Fläche nicht aus
  return ganze.filter((g) => g.n > (g.x1 - g.x0) * (g.y1 - g.y0) * 0.55);
}

// Balken in der Zeile einer Beschriftung, die links neben dem Raster steht
function balkenNachZeile(bild, l, k, h, weite) {
  const mitte = (l.y0 + l.y1) / 2;
  const hell = []; const spalten = [];
  for (let x = Math.ceil(l.x1); x < bild.width; x++) {
    // der Zeile auch bei leichter Schräglage folgen
    const y = mitte + (k.unterKopf(l.x1, mitte) - k.unterKopf(x, mitte));
    const p = k.monat(x, y);
    if (p < -0.2) continue;
    if (p > 12.2) break;
    const farben = [];
    for (let yy = Math.round(y - h * 0.2); yy <= y + h * 0.2; yy++) if (yy >= 0 && yy < bild.height) farben.push(punkt(bild, x, yy));
    if (!farben.length) continue;
    spalten.push({ x, y, farben }); hell.push(...farben);
  }
  if (!hell.length) return [];
  const papier = median(hell.sort((a, b) => helligkeit(b) - helligkeit(a)).slice(0, Math.ceil(hell.length / 8)));
  const ganze = [];
  for (const s of spalten) {
    if (s.farben.filter((f) => fern(f, papier) > 70).length < s.farben.length * 0.8) continue;
    const v = ganze[ganze.length - 1];
    if (v && s.x - v.x1 < Math.max(3, weite * 0.08)) v.x1 = s.x + 1; else ganze.push({ x0: s.x, x1: s.x + 1, y0: s.y, y1: s.y });
  }
  return ganze;
}

// bild: { data, width, height } in Farbe. zeilen: gelesene Zeilen mit { text, hoehe, x0…y1, worte }.
export function leseDiagramm(bild, zeilen) {
  const labels = beschriftungen(bild, zeilen);
  if (!labels.length) return [];
  const h = mittel(labels.map((l) => l.h));
  const oben = Math.max(0, Math.round(Math.min(...labels.map((l) => l.y0)) - h * 22));
  const unten = Math.min(bild.height, Math.round(Math.max(...labels.map((l) => l.y1)) + h * 22));
  let bestes = [];
  for (const { reihe, weite } of monatsraster(bild, h, oben, unten).slice(0, 4)) {
    const k = kurve(reihe);
    const funde = {};
    for (const l of labels) {
      const imRaster = (stuecke) => stuecke.map((s) => { const y = (s.y0 + s.y1) / 2; return { p: k.monat(s.x0, y), q: k.monat(s.x1, y), tief: k.unterKopf(s.x0, y) }; })
        .filter((s) => s.q - s.p > 0.28 && s.p > -0.3 && s.q < 12.3 && s.tief < h * 14).sort((a, b) => a.p - b.p);
      let stuecke = l.farbe ? imRaster(balkenNachFarbe(bild, l, labels, k, h, weite, oben, unten)) : [];
      const mitte = (l.y0 + l.y1) / 2;
      if (!stuecke.length && k.unterKopf(l.x1, mitte) > h * 0.5 && k.monat(l.x1, mitte) < 0.3) stuecke = imRaster(balkenNachZeile(bild, l, k, h, weite));
      // mehr als drei Zeiträume sind keine Balken, sondern ein Muster oder Foto
      if (stuecke.length && stuecke.length <= 3 && !funde[l.tat]) funde[l.tat] = stuecke.map((s) => zeitraum(s.p, s.q));
    }
    const liste = Object.entries(funde).map(([tat, fenster]) => ({ tat, fenster }));
    if (liste.length > bestes.length) bestes = liste;
  }
  return bestes;
}

const WORT = { vorziehen: 'Innenaussaat', aussaeen: 'Freilandaussaat', auspflanzen: 'Pflanzung', bluete: 'Blüte', ernten: 'Ernte' };

// Als lesbare Zeilen, damit das Diagramm wie jeder andere Text geprüft und geändert werden kann
export const diagrammText = (liste) => liste.map(({ tat, fenster }) => `${WORT[tat]}: ${fenster.map((f) => `${slotText(f.von, 'A')} bis ${slotText(f.bis, 'E')}`).join(', ')}`).join('\n');
