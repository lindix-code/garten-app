// Texterkennung für Samentütchen. Läuft vollständig auf dem Gerät: Es wird kein Foto verschickt.
// Die Erkennung (Tesseract, rund 5 MB) wird erst beim ersten Scan geladen und danach offline behalten (siehe sw.js).

import { ordneZeilen, findeHaltbar } from './tuete.js';
import { leseDiagramm, diagrammText } from './diagramm.js';

const ORT = new URL('../vendor/tesseract/', import.meta.url).href;

// Kann das Gerät die schnellere Fassung ausführen (iPhone ab iOS 16.4)?
const schnell = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

// Foto für die Erkennung vorbereiten: passende Größe, in Graustufen für den Text und in Farbe für das Monatsdiagramm
function kopie(quelle, breite = quelle.width) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(breite);
  canvas.height = Math.round((quelle.height * breite) / quelle.width);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(quelle, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function vorbereiten(blob, max = 2000) {
  const url = URL.createObjectURL(blob);
  try {
    const bild = new Image();
    await new Promise((ok, fehler) => { bild.onload = ok; bild.onerror = fehler; bild.src = url; });
    const faktor = Math.min(2, max / Math.max(bild.naturalWidth, bild.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bild.naturalWidth * faktor);
    canvas.height = Math.round(bild.naturalHeight * faktor);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bild, 0, 0, canvas.width, canvas.height);
    const farbe = kopie(canvas);
    const daten = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = daten.data;
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    ctx.putImageData(daten, 0, 0);
    return { grau: canvas, farbe };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Helle Schrift auf dunklem Grund wird nur im Negativ gelesen
function negativ(quelle) {
  const canvas = document.createElement('canvas');
  canvas.width = quelle.width; canvas.height = quelle.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(quelle, 0, 0);
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

// Tütchen, die quer oder schief im Bild liegen
function gedreht(quelle, grad) {
  const bogen = (grad * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(bogen)), Math.abs(Math.sin(bogen))];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(quelle.width * c + quelle.height * s);
  canvas.height = Math.round(quelle.width * s + quelle.height * c);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(bogen);
  ctx.drawImage(quelle, -quelle.width / 2, -quelle.height / 2);
  return canvas;
}

const buchstaben = (t) => (t.match(/[\p{L}\d]/gu) || []).length;
const menge = (zeilen) => zeilen.reduce((n, z) => n + (z.sicher >= 75 ? buchstaben(z.text) : 0), 0);
const mitte = (zahlen) => [...zahlen].sort((a, b) => a - b)[Math.floor(zahlen.length / 2)];

// Zwei Lesarten: verstreute Einzelzeilen (Symbolspalten, Überschriften) und zusammenhängender Text
const VERSTREUT = { tessedit_pageseg_mode: '11', thresholding_method: '0' };
const ABSAETZE = { tessedit_pageseg_mode: '3', thresholding_method: '2' };

async function lesen(worker, canvas, art) {
  await worker.setParameters(art);
  const { data } = await worker.recognize(canvas, {}, { blocks: true });
  const zeilen = [];
  for (const zeile of (data.blocks || []).flatMap((b) => b.paragraphs).flatMap((a) => a.lines)) {
    // Zeile an großen Lücken trennen, sonst laufen zwei Spalten ineinander
    const worte = zeile.words.filter((w) => w.text.trim());
    if (!worte.length) continue;
    const hoehe = mitte(worte.map((w) => w.bbox.y1 - w.bbox.y0));
    const teile = [[worte[0]]];
    for (const w of worte.slice(1)) {
      const letztes = teile[teile.length - 1];
      if (w.bbox.x0 - letztes[letztes.length - 1].bbox.x1 > hoehe * 1.5) teile.push([w]); else letztes.push(w);
    }
    for (const t of teile) {
      const text = t.map((w) => w.text).join(' ').trim();
      const sicher = t.reduce((n, w) => n + w.confidence * w.text.length, 0) / t.reduce((n, w) => n + w.text.length, 0);
      if (sicher < 55 || buchstaben(text) < Math.max(3, text.length * 0.55)) continue;   // Bildrauschen
      zeilen.push({
        text, sicher, worte: t.map((w) => ({ text: w.text, bbox: w.bbox })), hoehe: mitte(t.map((w) => w.bbox.y1 - w.bbox.y0)),
        x0: Math.min(...t.map((w) => w.bbox.x0)), x1: Math.max(...t.map((w) => w.bbox.x1)),
        y0: Math.min(...t.map((w) => w.bbox.y0)), y1: Math.max(...t.map((w) => w.bbox.y1)),
      });
    }
  }
  return zeilen;
}

// Mehrere Lesungen desselben Fotos zusammenführen: an jeder Stelle bleibt die sicherste, längste Zeile
function zusammenfuehren(lesungen) {
  const flaeche = (z) => (z.x1 - z.x0) * (z.y1 - z.y0);
  const behalten = [];
  const wert = (z) => (z.sicher - 40) * Math.sqrt(buchstaben(z.text));
  for (const z of lesungen.flat().sort((a, b) => wert(b) - wert(a))) {
    const verdeckt = behalten.some((b) => {
      const w = Math.min(b.x1, z.x1) - Math.max(b.x0, z.x0);
      const h = Math.min(b.y1, z.y1) - Math.max(b.y0, z.y0);
      return w > 0 && h > 0 && w * h > Math.min(flaeche(z), flaeche(b)) * 0.35;
    });
    if (!verdeckt) behalten.push(z);
  }
  return behalten;
}

async function fotoLesen(worker, canvas) {
  const lesungen = [await lesen(worker, canvas, VERSTREUT), await lesen(worker, canvas, ABSAETZE)];
  if (menge(zusammenfuehren(lesungen)) < 150) lesungen.push(await lesen(worker, negativ(canvas), ABSAETZE));
  return zusammenfuehren(lesungen);
}

// Haltbarkeit und Inhalt sind oft aus einzelnen Punkten gedruckt. Dunkle Stellen wachsen lassen, bis die Punkte Linien bilden.
function punkteVerbinden(quelle, radius) {
  const { width: W, height: H } = quelle;
  const ctx = quelle.getContext('2d');
  const bild = ctx.getImageData(0, 0, W, H);
  const grau = new Uint8Array(W * H);
  for (let i = 0; i < grau.length; i++) grau[i] = bild.data[i * 4];
  const kreis = [];
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= radius * radius + 0.3) kreis.push([x, y]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m = 255;
    for (const [dx, dy] of kreis) {
      const [px, py] = [x + dx, y + dy];
      if (px >= 0 && py >= 0 && px < W && py < H && grau[py * W + px] < m) m = grau[py * W + px];
    }
    const i = (y * W + x) * 4;
    bild.data[i] = bild.data[i + 1] = bild.data[i + 2] = m;
  }
  ctx.putImageData(bild, 0, 0);
  return quelle;
}

const haeufigste = (liste) => liste.map((w) => [w, liste.filter((v) => v === w).length]).sort((a, b) => b[1] - a[1])[0];
const STEMPEL = /haltb|ltbar|tbar|[il1]n?[hm]\p{L}lt/iu;
const STEMPEL_DATUM = /(?<!\p{L})(?:jan|feb|m[äa]r|apr|ma[il]|jun|jul|aug|sep|okt|nov|de[zc])\p{L}*[. ]{0,3}20[2-4]\d/iu;   // auch ohne lesbare Beschriftung

async function gepunktetLesen(worker, canvas) {
  await worker.setParameters({ tessedit_pageseg_mode: '6', thresholding_method: '0' });
  let zeilen = [];
  for (const [anteil, radius] of [[0.65, 2.5], [0.7, 3.5], [1, 3]]) {
    const { data } = await worker.recognize(punkteVerbinden(kopie(canvas, canvas.width * anteil), radius), {}, { blocks: true });
    zeilen = (data.blocks || []).flatMap((b) => b.paragraphs).flatMap((a) => a.lines).filter((z) => (STEMPEL.test(z.text) && /\d/.test(z.text)) || STEMPEL_DATUM.test(z.text))
      .map((z) => ({ x0: Math.min(...z.words.filter((w) => STEMPEL.test(w.text)).map((w) => w.bbox.x0), STEMPEL.test(z.text) ? z.bbox.x1 : z.bbox.x0) / anteil, y0: z.bbox.y0 / anteil, y1: z.bbox.y1 / anteil }));
    if (zeilen.length) break;
  }
  if (!zeilen.length) return [];
  // Nur diesen Streifen mehrmals in verschiedenen Größen lesen und die häufigste Lesart nehmen, denn 7 und 9 sehen sich ähnlich
  const h = Math.max(...zeilen.map((z) => z.y1 - z.y0));
  const x0 = Math.max(0, Math.min(...zeilen.map((z) => z.x0)) - h);
  const y0 = Math.max(0, Math.min(...zeilen.map((z) => z.y0)) - h * 1.4);
  const y1 = Math.min(canvas.height, Math.max(...zeilen.map((z) => z.y1)) + h * 1.4);
  const daten = []; const mengen = [];
  for (const [anteil, radius] of [[0.5, 2], [0.5, 3], [0.5, 3.5], [0.6, 3], [0.6, 3.5], [0.65, 2.5], [0.65, 3], [0.65, 3.5], [0.7, 3.5]]) {
    const streifen = document.createElement('canvas');
    streifen.width = Math.round((canvas.width - x0) * anteil); streifen.height = Math.round((y1 - y0) * anteil);
    const ctx = streifen.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, x0, y0, canvas.width - x0, y1 - y0, 0, 0, streifen.width, streifen.height);
    const { data } = await worker.recognize(punkteVerbinden(streifen, radius));
    for (const zeile of data.text.split('\n')) {
      const text = zeile.replace(/[^\p{L}\d./]+/gu, ' ');
      const datum = text.match(/(?:\p{L}{3,9}|\d{1,2})[ ./]{1,3}20[2-4]\d/gu);
      const wert = datum && findeHaltbar(`haltbar bis ${datum[datum.length - 1]}`);
      if (wert && wert.includes('/')) daten.push(wert);
      const inhalt = text.match(/[hm]\p{L}lt[ .]+(?:c\p{L}[ .]+)?(\d+) ?(kor|samen|pfl)/iu);
      if (inhalt) mengen.push(`Inhalt: ca. ${inhalt[1]} ${{ k: 'Korn', s: 'Samen', p: 'Pflanzen' }[inhalt[2][0].toLowerCase()]}`);
    }
  }
  const [datum, inhalt] = [haeufigste(daten), haeufigste(mengen)];
  return [datum && datum[1] > 1 && `Haltbar bis ${datum[0]}`, inhalt && inhalt[1] > 1 && inhalt[0]].filter(Boolean);
}

// Liest den Text aller Fotos. melden(anteil) bekommt den Fortschritt von 0 bis 1.
export async function textErkennen(blobs, melden = () => {}) {
  const { default: Tesseract } = await import('../vendor/tesseract/tesseract.esm.min.js');
  const worker = await Tesseract.createWorker('deu', 1, {
    workerPath: `${ORT}worker.min.js`,
    corePath: `${ORT}tesseract-core${schnell() ? '-simd' : ''}-lstm.wasm.js`,
    langPath: ORT.replace(/\/$/, ''),
    workerBlobURL: false,
    cacheMethod: 'none',
  });
  try {
    await worker.setParameters({ user_defined_dpi: '300' });
    const seiten = []; const zeiten = []; const graue = [];
    for (const [i, blob] of blobs.entries()) {
      melden((i + 0.15) / blobs.length);
      let { grau: canvas, farbe } = await vorbereiten(blob);
      let zeilen = await fotoLesen(worker, canvas);
      // Kaum Text gefunden: Foto gerade rücken (schräge Schrift) oder aufrichten (quer fotografiert)
      if (menge(zeilen) < 60) {
        melden((i + 0.6) / blobs.length);
        const proben = [];
        for (const grad of [8, -8, 90, -90]) {
          const andere = gedreht(canvas, grad);
          proben.push({ andere, grad, treffer: menge(await lesen(worker, andere, VERSTREUT)) });
          if (proben[proben.length - 1].treffer > 150) break;
        }
        const beste = proben.sort((a, b) => b.treffer - a.treffer)[0];
        if (beste.treffer > menge(zeilen) * 1.3) {
          canvas = beste.andere; farbe = gedreht(farbe, beste.grad);
          zeilen = await fotoLesen(worker, canvas);
        }
      }
      const diagramm = leseDiagramm(farbe.getContext('2d').getImageData(0, 0, farbe.width, farbe.height), zeilen);
      if (diagramm.length && !zeiten.length) zeiten.push(diagrammText(diagramm));
      graue.push(canvas);
      seiten.push(zeilen);
      melden((i + 0.95) / blobs.length);
    }
    const absaetze = ordneZeilen(seiten).split('\n\n');
    const zusatz = [...zeiten];
    if (!findeHaltbar(absaetze.join('\n\n'))) {
      const stempel = [];
      for (const canvas of graue.reverse()) if (!stempel.length) stempel.push(...await gepunktetLesen(worker, canvas));
      if (stempel.length) zusatz.push(stempel.join('\n'));
    }
    // gleich hinter die Überschrift, denn die genauere Angabe zählt vor dem Fließtext
    absaetze.splice(1, 0, ...zusatz);
    return absaetze.join('\n\n');
  } finally {
    await worker.terminate();
  }
}
