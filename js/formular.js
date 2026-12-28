// Eingabemasken als Bogen von unten.
const $sheet = document.getElementById('sheet');

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Feld: { name, label, typ: 'text' | 'zahl' | 'textarea' | 'select' | 'checkbox', wert, optionen, platzhalter, nur: { feld, wert } }
export function feldHtml(f) {
  const nur = f.nur ? ` data-nur-feld="${esc(f.nur.feld)}" data-nur-wert="${esc(f.nur.wert)}"` : '';
  let eingabe;
  if (f.typ === 'select') {
    eingabe = `<select name="${esc(f.name)}">${f.optionen.map((o) => `<option value="${esc(o.wert)}"${String(o.wert) === String(f.wert ?? '') ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  } else if (f.typ === 'textarea') {
    eingabe = `<textarea name="${esc(f.name)}" rows="3" maxlength="${f.max || 500}" placeholder="${esc(f.platzhalter || '')}">${esc(f.wert)}</textarea>`;
  } else if (f.typ === 'checkbox') {
    eingabe = `<input type="checkbox" name="${esc(f.name)}"${f.wert ? ' checked' : ''}>`;
  } else {
    eingabe = `<input type="${f.typ === 'zahl' ? 'number' : 'text'}"${f.typ === 'zahl' ? ' inputmode="numeric" min="0"' : ''} name="${esc(f.name)}" value="${esc(f.wert)}" placeholder="${esc(f.platzhalter || '')}" maxlength="80" autocomplete="off">`;
  }
  return `<label class="fl${f.typ === 'checkbox' ? ' fl-check' : ''}"${nur}><span>${esc(f.label)}</span>${eingabe}</label>`;
}

export function lesen(form) {
  const werte = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    werte[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  return werte;
}

export function sichtbarkeit() {
  $sheet.querySelectorAll('[data-nur-feld]').forEach((l) => {
    const quelle = $sheet.querySelector(`[name="${l.dataset.nurFeld}"]`);
    l.hidden = !(quelle && quelle.value === l.dataset.nurWert);
  });
}

export function oeffnen(html) {
  $sheet.innerHTML = `<div class="sheet-inhalt" role="dialog" aria-modal="true">${html}</div>`;
  $sheet.hidden = false;
  sichtbarkeit();
}

export function schliessen() {
  $sheet.hidden = true;
  $sheet.innerHTML = '';
}
