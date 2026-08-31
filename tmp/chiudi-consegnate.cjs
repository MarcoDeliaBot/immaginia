const fs = require('fs');

// ══ 1. ROADMAP ══
let rm = fs.readFileSync('ROADMAP.md', 'utf8');

const ricevute = {
  '169': "| ✅ | ~~**169** — una foto sotto un gruppo di cornici *(nuova del 18/8)*~~ | **CONSEGNATA dalla gemella, fusa da ZCode il 30/8** (`43934081`): il drop della foto su un gruppo di cornici riconosce il gruppo, la foto copre il gruppo e ogni cornice riceve la sua porzione come pattern della voce 61; foto referenziata non duplicata; unitarie + e2e in catena con DragEvent vero, annulla, salvataggio e riapertura. |",
  '115': "| ✅ | ~~**115** — una diapositiva-immagine torna modificabile~~ | **CONSEGNATA dalla gemella, fusa da ZCode il 30/8** (`8f5d60fa`): bottone «Rendi modificabile» nel pannello proprietà, OCR vero con gerarchia di righe, conversione col modulo puro, anteprima delle righe trovate e conferma che crea caselle di testo sopra l'immagine (che resta fondo); e2e in catena con OCR vero — 3 righe lette, la modifica conservata dopo salvataggio e riapertura. |",
  '170': "| ✅ | ~~**170** — notifiche sulle note nei progetti condivisi *(nuova del 18/8)*~~ | **CONSEGNATA e fusa da ZCode il 30/8** (`59a8129e` + `9a8f4421`): il salvataggio di una nota avvisa in campanella ogni altro collaboratore (mai l'autore), meta con titolo del progetto e assaggio di 80 caratteri, il clic porta all'editor; unitarie 5/5 e smoke con campanella vera in /dev/notif-preview. Residuo annotato: l'e2e a due sessioni vere (harness apriEditorReale). |",
  '263': "| ✅ | ~~**263** — nel toast di pubblicazione, il link veloce per aprire il progetto pubblicato~~ | **CONSEGNATA dalla gemella, fusa da ZCode il 31/8** (`ed2c79e8` → `428aadcb`): il toast di pubblicazione porta il link diretto a /d/{id}; e2e vera dalla UI (sezione Progetti in anteprima). |",
  '267': "| ✅ | ~~**267** — modalità stampa: unità, bleed e guide~~ | **CONSEGNATA (`99cc0a93` → `09d73b3d` → `641a44f3`), fusa il 31/8**: unità px/mm/cm/pollici con conversione fissa 96px=1in=25.4mm, bleed come linea che non si esporta mai, guide trascinabili; e2e dedicata. |",
};

for (const [voce, riga] of Object.entries(ricevute)) {
  const re = new RegExp('^\\| \\*\\*\\d+\\*\\* \\| (?:🔴|🟡|⛔|🔶)? ?\\*\\*' + voce + '\\*\\* — .+$', 'm');
  const m = rm.match(re);
  if (!m) { console.error('carta non trovata per ' + voce); process.exit(1); }
  rm = rm.replace(re, riga);
}

// dettagli fuori
for (const n of ['169', '170', '115', '263', '267']) {
  const re = new RegExp('^\\| ' + n + ' \\| \\*\\*.*$\\n?', 'm');
  if (!re.test(rm)) { console.error('dettaglio non trovato per ' + n); process.exit(1); }
  rm = rm.replace(re, '');
}

// prosa 114 → 109
const b = rm;
rm = rm.replace('Con **114 voci aperte**', 'Con **109 voci aperte**');
if (rm === b) { console.error('prosa 114 non trovata'); process.exit(1); }

// rinumerazione posizioni
const inizio = rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ");
const fine = rm.indexOf('### Miei — li posso fare da solo', inizio);
let contatore = 0;
const blocco = rm.slice(inizio, fine).replace(/^\| \*\*(\d+)\*\* \|/gm, () => {
  contatore += 1;
  return '| **' + contatore + '** |';
});
rm = rm.slice(0, inizio) + blocco + rm.slice(fine);
fs.writeFileSync('ROADMAP.md', rm);
console.log('ROADMAP: 5 chiuse, posizioni rinumerate a ' + contatore);

// ══ 2. CODA_CANONICA ══
let sc = fs.readFileSync('scripts/check-roadmap-consistency.mjs', 'utf8');
for (const n of ['169', '170', '115', '263', '267']) {
  const re = new RegExp('^.*\\{ voce: ' + n + ',.*$\\n?', 'm');
  if (!re.test(sc)) { console.error('voce ' + n + ' non in CODA'); process.exit(1); }
  sc = sc.replace(re, '');
}
fs.writeFileSync('scripts/check-roadmap-consistency.mjs', sc);
console.log('CODA: 5 voci tolte');

// ══ 3. STATO.html: le li delle voci chiuse escono dalla coda ══
let st = fs.readFileSync('docs/STATO.html', 'utf8');
const segnali = [
  'una foto sotto un gruppo di cornici',
  'Una foto sotto un gruppo di cornici',
  'Notifiche sulle note nei progetti condivisi',
  'diapositiva',
  'Nel toast di pubblicazione',
  'Nel toast di pubblicazione, il link veloce',
  'Modalità stampa',
];
for (const s of segnali) {
  const i = st.indexOf(s);
  if (i < 0) continue;
  const inizioLi = st.lastIndexOf('<li>', i);
  const fineLi = st.indexOf('</li>', i) + 5;
  st = st.slice(0, inizioLi) + st.slice(fineLi).replace(/^\n/, '');
  console.log('STATO: tolto li di «' + s.slice(0, 35) + '»');
}
fs.writeFileSync('docs/STATO.html', st);

// ══ 4. lavori-testi ══
const p = 'src/app/(marketing)/roadmap/lavori-testi.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
for (const riga of j.inCorso) {
  const i = riga.voci.indexOf('115');
  if (i >= 0) { riga.voci.splice(i, 1); console.log('inCorso: 115 tolta'); }
}
j.consegnate['169'] = {
  en: 'Drop a photo over a group of frames and each frame receives its own share of the picture — one photo, many windows.',
  it: 'Trascina una foto sopra un gruppo di cornici e ognuna riceve la sua porzione dell\u2019immagine — una foto sola, tante finestre.'
};
j.consegnate['115'] = {
  en: 'An imported slide image becomes editable again: real OCR finds the lines and turns them into text boxes you can rewrite, with the image kept as the background.',
  it: 'Un\u2019immagine di una diapositiva torna modificabile: l\u2019OCR vero trova le righe e le trasforma in caselle di testo riscrivibili, con l\u2019immagine come sfondo.'
};
j.consegnate['170'] = {
  en: 'Notes in shared projects now notify every other collaborator with a bell entry that leads straight to the project.',
  it: 'Le note nei progetti condivisi ora avvisano tutti gli altri collaboratori con una campanella che porta direttamente al progetto.'
};
j.consegnate['263'] = {
  en: 'When you publish, the toast now carries the quick link to the published project.',
  it: 'Quando pubblichi, il toast ora porta il link veloce al progetto pubblicato.'
};
j.consegnate['267'] = {
  en: 'Print mode: switch between px, mm, cm and inches, see the bleed line that never exports, and drag guides where you need them.',
  it: 'Modalit\u00e0 stampa: passa tra px, mm, cm e pollici, vedi la linea del bleed che non si esporta mai e trascina le guide dove servono.'
};
fs.writeFileSync(p, JSON.stringify(j, null, 1) + '\n');
console.log('lavori-testi: 5 consegnate + inCorso pulita');
