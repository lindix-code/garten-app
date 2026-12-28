// Texterkennung für Samentütchen. Läuft vollständig auf dem Gerät: Es wird kein Foto verschickt.
// Die Erkennung (Tesseract, rund 5 MB) wird erst beim ersten Scan geladen und danach offline behalten (siehe sw.js).

import { ordneZeilen } from './tuete.js';

const ORT = new URL('../vendor/tesseract/', import.meta.url).href;

// Kann das Gerät die schnellere Fassung ausführen (iPhone ab iOS 16.4)?
const schnell = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

// Foto für die Erkennung vorbereiten: passende Größe, Graustufen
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
    const daten = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = daten.data;
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    ctx.putImageData(daten, 0, 0);
    return canvas;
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
        text, sicher, hoehe: mitte(t.map((w) => w.bbox.y1 - w.bbox.y0)),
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
    const seiten = [];
    for (const [i, blob] of blobs.entries()) {
      melden((i + 0.15) / blobs.length);
      const canvas = await vorbereiten(blob);
      let zeilen = await fotoLesen(worker, canvas);
      // Kaum Text gefunden: Foto gerade rücken (schräge Schrift) oder aufrichten (quer fotografiert)
      if (menge(zeilen) < 60) {
        melden((i + 0.6) / blobs.length);
        const proben = [];
        for (const grad of [8, -8, 90, -90]) {
          const andere = gedreht(canvas, grad);
          proben.push({ andere, treffer: menge(await lesen(worker, andere, VERSTREUT)) });
          if (proben[proben.length - 1].treffer > 150) break;
        }
        const beste = proben.sort((a, b) => b.treffer - a.treffer)[0];
        if (beste.treffer > menge(zeilen) * 1.3) zeilen = await fotoLesen(worker, beste.andere);
      }
      seiten.push(zeilen);
      melden((i + 1) / blobs.length);
    }
    return ordneZeilen(seiten);
  } finally {
    await worker.terminate();
  }
}
