// Fotos liegen in IndexedDB (der Speicher für Dateien im Browser), nicht in den Tagebuchtexten.
const DB = 'garten-app-fotos';
const STORE = 'fotos';

function oeffneDb() {
  return new Promise((ok, fehler) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fehler(r.error);
  });
}

async function tx(modus, fn) {
  const db = await oeffneDb();
  return new Promise((ok, fehler) => {
    const t = db.transaction(STORE, modus);
    const anfrage = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); ok(anfrage ? anfrage.result : undefined); };
    t.onerror = () => { db.close(); fehler(t.error); };
    t.onabort = () => { db.close(); fehler(t.error); };
  });
}

export const fotoSpeichern = (id, blob) => tx('readwrite', (s) => s.put({ id, blob }));
export const fotoLoeschen = (id) => tx('readwrite', (s) => s.delete(id));
export const alleFotoIds = () => tx('readonly', (s) => s.getAllKeys());
export async function fotoLesen(id) {
  const r = await tx('readonly', (s) => s.get(id));
  return r ? r.blob : null;
}

// Verkleinert ein Foto auf höchstens 1280 Pixel Kantenlänge (JPEG), damit der Speicher nicht vollläuft
export async function verkleinern(datei, max = 1280, qualitaet = 0.8) {
  const url = URL.createObjectURL(datei);
  try {
    const bild = new Image();
    await new Promise((ok, fehler) => { bild.onload = ok; bild.onerror = fehler; bild.src = url; });
    const faktor = Math.min(1, max / Math.max(bild.naturalWidth, bild.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bild.naturalWidth * faktor));
    canvas.height = Math.max(1, Math.round(bild.naturalHeight * faktor));
    canvas.getContext('2d').drawImage(bild, 0, 0, canvas.width, canvas.height);
    return await new Promise((ok, fehler) => canvas.toBlob((b) => (b ? ok(b) : fehler(new Error('Foto nicht lesbar'))), 'image/jpeg', qualitaet));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function alsDataUrl(blob) {
  return new Promise((ok, fehler) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => fehler(r.error);
    r.readAsDataURL(blob);
  });
}

export async function ausDataUrl(dataUrl) {
  return (await fetch(dataUrl)).blob();
}
