const fs = require('fs');
let rm = fs.readFileSync('ROADMAP.md', 'utf8');
const chiuse = {
  '37': "| ✅ | ~~**37** — font gratuiti in crescita~~ | **CONSEGNATA da Gemello 1 in tre tranches, fusa da ZCode il 1/9** (`089040bd`→`d01de07c`): /font pubblica con attribuzioni OFL, @font-face a richiesta con selettore virtualizzato (i 231 @import statici fuori), catalogo 155→312 famiglie curate per categorie con font del mondo; riparato un difetto pre-esistente del generatore subset. e2e dell'autore verdi sul suo banco; su macchina ZCode richiedono i banchi locali dell'autore — collaudo produzione assegnato. |",
  '261': "| ✅ | ~~**261** — Il catalogo template si espande: categorie di mercato, generato a griglia~~ | **CONSEGNATA da Gemello 2, fusa da ZCode il 1/9** (`4990ba59`→`a6725698`): generatore puro a griglia (categoria × layout × coppia × palette × slot foto), semina idempotente con categorie, miniature vere, e2e; lo stesso ramo ha RIPARATO i tre test rossi di da-riparare (difetti veri: data-URL vietata da Chromium, arnese apriEditorReale, flusso font-upload). e2e dell'autore verdi sul suo banco (server dev + DB finto 4499/4511) — su macchina ZCode richiede quel banco: collaudo produzione assegnato. |",
};
for (const [voce, riga] of Object.entries(chiuse)) {
  const re = new RegExp('^\\| \\*\\*\\d+\\*\\* \\| (?:🔴|🟡|⛔|🔶)? ?\\*\\*' + voce + '\\*\\* — .+$', 'm');
  if (!rm.match(re)) { console.error('carta ' + voce + ' non trovata'); process.exit(1); }
  rm = rm.replace(re, riga);
}
// dettagli fuori
for (const n of ['37', '261']) {
  const re = new RegExp('^\\| ' + n + ' \\| \\*\\*.*$\\n?', 'm');
  if (!re.test(rm)) { console.error('dettaglio ' + n + ' non trovato'); process.exit(1); }
  rm = rm.replace(re, '');
}
// prosa 107 → 105
const b = rm;
rm = rm.replace('Con **107 voci aperte**', 'Con **105 voci aperte**');
if (rm === b) { console.error('prosa non trovata'); process.exit(1); }
// rinumerazione
const inizio = rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ");
const fine = rm.indexOf('### Miei — li posso fare da solo', inizio);
let c = 0;
const blocco = rm.slice(inizio, fine).replace(/^\| \*\*(\d+)\*\* \|/gm, () => { c += 1; return '| **' + c + '** |'; });
rm = rm.slice(0, inizio) + blocco + rm.slice(fine);

// PRESE
const aggiorna = [
  ['| **37** | Gemello 1 (finita la 276) | 30/8 |', '| **37** | Gemello 1 | 30/8 | **LIBERATA · CHIUSA.** Consegnata in tre tranches e fusa il 1/9, verificata da ZCode (`d01de07c`). |'],
  ['| **261** | Gemello 2 (finito il debito) | 30/8 |', '| **261** | Gemello 2 | 30/8 | **LIBERATA · CHIUSA.** Consegnata e fusa il 1/9 (`a6725698`), con in più i tre test rossi di da-riparare riparati. |'],
];
for (const [vecchia, nuova] of aggiorna) {
  if (!rm.includes(vecchia)) { console.error('presa non trovata: ' + vecchia.slice(0, 40)); process.exit(1); }
  rm = rm.replace(vecchia, nuova);
}
fs.writeFileSync('ROADMAP.md', rm);
console.log('ROADMAP: 37 e 261 chiuse, ' + c + ' posizioni, PRESE aggiornate');

// CODA_CANONICA
let sc = fs.readFileSync('scripts/check-roadmap-consistency.mjs', 'utf8');
for (const n of ['37', '261']) {
  const re = new RegExp('^.*\\{ voce: ' + n + ',.*$\\n?', 'm');
  if (!re.test(sc)) { console.error('voce ' + n + ' non in CODA'); process.exit(1); }
  sc = sc.replace(re, '');
}
fs.writeFileSync('scripts/check-roadmap-consistency.mjs', sc);

// STATO: lis fuori
let st = fs.readFileSync('docs/STATO.html', 'utf8');
for (const s of ['font gratuiti in crescita', 'Il catalogo template si espande']) {
  const i = st.indexOf(s);
  if (i < 0) continue;
  const a = st.lastIndexOf('<li>', i);
  const t2 = st.indexOf('</li>', i) + 5;
  st = st.slice(0, a) + st.slice(t2).replace(/^\n/, '');
}
fs.writeFileSync('docs/STATO.html', st);

// lavori-testi: consegnate + eventuali citazioni in prossimi/inCorso
const p = 'src/app/(marketing)/roadmap/lavori-testi.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
j.prossimi = j.prossimi.filter(e => !e.voci.some(v => ['37', '261'].includes(v)));
j.inCorso = j.inCorso.filter(e => !e.voci.some(v => ['37', '261'].includes(v)));
j.consegnate['37'] = {
  en: 'The font catalog grows to 312 curated families in categories (sans, serif, display, handwriting, mono, occasions and world fonts), loads on demand so the editor stays fast, and a public page lists every license.',
  it: 'Il catalogo font cresce a 312 famiglie curate per categorie (sans, serif, display, scrittura a mano, mono, ricorrenze e font del mondo), si carica a richiesta così l\u2019editor resta veloce, e una pagina pubblica elenca tutte le licenze.'
};
j.consegnate['261'] = {
  en: 'The template catalog expands to market categories — restaurants, gyms, real estate and more — generated on a curated grid with real previews.',
  it: 'Il catalogo template si espande a categorie di mercato — ristorazione, palestra, immobiliare e altre — generato su una griglia curata con anteprime vere.'
};
fs.writeFileSync(p, JSON.stringify(j, null, 1) + '\n');
console.log('lavori-testi: 2 consegnate + pulizie');
