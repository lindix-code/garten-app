// Fotos mit den Fingern bedienen: Ausschnitt im Quadrat wählen, zum Ansehen heranzoomen, Reihenfolge tauschen.
// Lage eines Fotos: { x, y, z }. x und y in Prozent wie bei object-position, z ist die Vergrößerung.

const grenze = (wert, von, bis) => Math.min(bis, Math.max(von, wert));
const abstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mitte = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export const MITTIG = { x: 50, y: 50, z: 1 };
export const istMittig = (l) => !l || (l.x === 50 && l.y === 50 && l.z === 1);
// Derselbe Punkt für Ausrichtung und Vergrößerung: So bleibt das Quadrat immer ganz gefüllt
export const lageStil = (l) => (istMittig(l) ? '' : `object-position:${l.x}% ${l.y}%;transform-origin:${l.x}% ${l.y}%;transform:scale(${l.z})`);

// Neue Lage, wenn das Foto um dx und dy Pixel gezogen wird. breite/hoehe: Maße des Fotos, seite: Kante des Quadrats
export function verschoben(l, dx, dy, breite, hoehe, seite) {
  const f = (seite / Math.min(breite, hoehe)) * l.z;
  const achse = (alt, d, laenge) => { const rand = laenge * f - seite; return rand > 1 ? grenze(alt - (d / rand) * 100, 0, 100) : alt; };
  return { x: achse(l.x, dx, breite), y: achse(l.y, dy, hoehe), z: l.z };
}

// Ausschnitt wählen: ein Finger schiebt, zwei Finger vergrößern. melden(lage) nach jeder Änderung
export function ausschnittWaehlen(buehne, bild, start, melden) {
  let lage = { ...start };
  const finger = new Map();
  const zeigen = () => { bild.style.cssText = lageStil(lage); melden(lage); };
  const zoomen = (z) => { lage = { ...lage, z: Math.round(grenze(z, 1, 4) * 100) / 100 }; zeigen(); };
  buehne.addEventListener('pointerdown', (e) => { buehne.setPointerCapture(e.pointerId); finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  buehne.addEventListener('pointermove', (e) => {
    if (!finger.has(e.pointerId) || !bild.naturalWidth) return;
    const vorher = [...finger.values()];
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const jetzt = [...finger.values()];
    const [a, b] = jetzt.length > 1 ? [mitte(vorher[0], vorher[1]), mitte(jetzt[0], jetzt[1])] : [vorher[0], jetzt[0]];
    if (jetzt.length > 1) lage.z = grenze(lage.z * (abstand(jetzt[0], jetzt[1]) / Math.max(1, abstand(vorher[0], vorher[1]))), 1, 4);
    lage = verschoben(lage, b.x - a.x, b.y - a.y, bild.naturalWidth, bild.naturalHeight, buehne.clientWidth);
    zeigen();
  });
  const los = (e) => finger.delete(e.pointerId);
  buehne.addEventListener('pointerup', los);
  buehne.addEventListener('pointercancel', los);
  return { zoomen };
}

// Zwei Finger vergrößern nur das Foto, nie die ganze Seite. Im Tagebuch springt es beim Loslassen zurück, im Betrachter bleibt es groß.
export function fotoZoom() {
  let z = null;
  const punkte = (e) => [...e.touches].map((t) => ({ x: t.clientX, y: t.clientY }));
  const setzen = () => {
    const { el, rahmen } = z;
    z.x = grenze(z.x, rahmen.width * (1 - z.s), 0);
    z.y = grenze(z.y, rahmen.height * (1 - z.s), 0);
    el.style.transformOrigin = '0 0';
    el.style.transition = 'none';
    el.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
    if (z.bleibt) el.dataset.zoom = JSON.stringify({ s: z.s, x: z.x, y: z.y });
  };
  const beginnen = (e, el, bleibt) => {
    const alt = JSON.parse(el.dataset.zoom || '{"s":1,"x":0,"y":0}');
    const r = el.getBoundingClientRect();
    z = { el, bleibt, ...alt, start: punkte(e), s0: alt.s, x0: alt.x, y0: alt.y, rahmen: { left: r.left - alt.x, top: r.top - alt.y, width: r.width / alt.s, height: r.height / alt.s } };
  };
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });   // Safari zoomt sonst trotz touch-action
  document.addEventListener('touchstart', (e) => {
    const gross = e.target.closest?.('.foto-viewer .gross');
    const el = gross || e.target.closest?.('.galerie .bild');
    if (!el || e.touches.length > 2) return;
    if (e.touches.length === 2 || (gross && JSON.parse(gross.dataset.zoom || '{"s":1}').s > 1)) beginnen(e, el, !!gross);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || z) { if (e.cancelable) e.preventDefault(); }
    if (!z || e.touches.length !== z.start.length) return;
    const p = punkte(e);
    const [m0, m] = p.length === 2 ? [mitte(...z.start), mitte(...p)] : [z.start[0], p[0]];
    z.s = p.length === 2 ? grenze(z.s0 * (abstand(...p) / Math.max(1, abstand(...z.start))), 1, 5) : z.s0;
    // der Punkt zwischen den Fingern bleibt unter den Fingern
    z.x = m.x - z.rahmen.left - ((m0.x - z.rahmen.left - z.x0) / z.s0) * z.s;
    z.y = m.y - z.rahmen.top - ((m0.y - z.rahmen.top - z.y0) / z.s0) * z.s;
    setzen();
  }, { passive: false });
  const ende = (e) => {
    if (!z) return;
    const { el, bleibt } = z;
    z = null;
    if (!bleibt) { el.style.transition = 'transform .2s ease'; el.style.transform = ''; } else if (e.touches.length === 1) beginnen(e, el, true);
  };
  document.addEventListener('touchend', ende, { passive: true });
  document.addEventListener('touchcancel', ende, { passive: true });
}

// Am Griff gezogenes Foto in einem Raster einsortieren. fertig(von, nach)
export function rasterZiehen(e, griff, element, fertig) {
  e.preventDefault();
  const alle = [...element.parentElement.querySelectorAll(':scope > .ein-foto')];
  const von = alle.indexOf(element);
  const felder = alle.map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const start = { x: e.clientX, y: e.clientY };
  let nach = von;
  griff.setPointerCapture(e.pointerId);
  element.classList.add('zieht');
  const bewegen = (ev) => {
    const d = { x: ev.clientX - start.x, y: ev.clientY - start.y };
    element.style.transform = `translate(${d.x}px, ${d.y}px) scale(1.05)`;
    const ort = { x: felder[von].x + d.x, y: felder[von].y + d.y };
    nach = felder.reduce((best, f, i) => (abstand(f, ort) < abstand(felder[best], ort) ? i : best), von);
    alle.forEach((el, i) => {
      if (i === von) return;
      const ziel = i > von && i <= nach ? i - 1 : i < von && i >= nach ? i + 1 : i;
      el.style.transform = ziel === i ? '' : `translate(${felder[ziel].x - felder[i].x}px, ${felder[ziel].y - felder[i].y}px)`;
    });
  };
  const schluss = (ev) => {
    griff.removeEventListener('pointermove', bewegen);
    griff.removeEventListener('pointerup', schluss);
    griff.removeEventListener('pointercancel', schluss);
    fertig(von, ev.type === 'pointerup' ? nach : von);
  };
  griff.addEventListener('pointermove', bewegen);
  griff.addEventListener('pointerup', schluss);
  griff.addEventListener('pointercancel', schluss);
}
