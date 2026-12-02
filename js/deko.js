// Dekoration im Hintergrund der Startseite: Blüten (Frühling, Sommer) und Blätter (Herbst) liegen still, Schneeflocken im Winter fallen.
const FARBEN = {
  fruehling: { art: 'zart', farben: ['#EBC4D3', '#FFFFFF', '#E4D9F3', '#F3E2B0'], theme: '#E6F5DC' },
  sommer: { art: 'blume', farben: ['#E8362F', '#FF8A1F', '#FFFFFF', '#FF5FA2'], theme: '#86BE78' },
  herbst: { art: 'blatt', farben: ['#C0532A', '#E0902F', '#A8431F', '#D9B13B'], theme: '#F6E3C8' },
  winter: { art: 'flocke', farben: ['#FFFFFF', '#DCEBFA', '#FFFFFF', '#9FC3E6'], theme: '#E3EDF7' },
};

function form(art, c, s) {
  const kopf = `<svg width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"`;
  if (art === 'flocke') return `${kopf} stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M10 1v18M2 5.5l16 9M2 14.5l16-9"/></svg>`;
  if (art === 'blatt') return `${kopf}><path d="M10 1C16 5 17 12 10 19C3 12 4 5 10 1Z" fill="${c}"/><path d="M10 6v12" stroke="#00000033" stroke-width="1"/></svg>`;
  if (art === 'zart') {
    let o = '';
    for (let a = 0; a < 5; a++) o += `<ellipse cx="10" cy="5" rx="1.9" ry="4.2" transform="rotate(${a * 72} 10 10)"/>`;
    return `${kopf}><g fill="${c}" fill-opacity=".9" stroke="#00000022" stroke-width=".5">${o}</g><circle cx="10" cy="10" r="1.4" fill="#C9A24A"/></svg>`;
  }
  return `${kopf}><g fill="${c}"><circle cx="10" cy="4.5" r="3.6"/><circle cx="15.5" cy="10" r="3.6"/><circle cx="10" cy="15.5" r="3.6"/><circle cx="4.5" cy="10" r="3.6"/></g><circle cx="10" cy="10" r="2.6" fill="#F2A81D"/></svg>`;
}

export function deko(saison) {
  const { art, farben } = FARBEN[saison];
  let html = '';
  for (let j = 0; j < 40; j++) {
    const c = farben[j % 4];
    const groesse = (art === 'zart' ? 20 : 24) + ((j * 7) % (art === 'zart' ? 14 : 20));
    const links = (j * 37) % 94;
    const stil = art === 'flocke'
      ? `left:${links}%;animation-duration:${8 + ((j * 3) % 8)}s;animation-delay:${-((j * 5) % 14)}s`
      : `left:${links}%;top:${2 + ((j * 29) % 94)}%;transform:rotate(${(j * 47) % 360}deg)`;
    html += form(art, c, groesse).replace('<svg', `<svg style="${stil}"`);
  }
  return html;
}

export const themeFarbe = (saison) => FARBEN[saison].theme;
