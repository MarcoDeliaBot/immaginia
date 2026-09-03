const fs = require('fs');

// ══ 1. ROADMAP ══
let rm = fs.readFileSync('ROADMAP.md', 'utf8');

const bloccoOrdine = rm.slice(rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ"), rm.indexOf('### Miei — li posso fare da solo'));
const righeOrdine = bloccoOrdine.split('\n');
let idxUltima = -1;
for (let i = righeOrdine.length - 1; i >= 0; i--) {
  if (/^\| \*\*\d+\*\* \|/.test(righeOrdine[i])) { idxUltima = i; break; }
}
if (idxUltima < 0) { console.error('ultima carta non trovata'); process.exit(1); }
const pos = Number(righeOrdine[idxUltima].match(/^\| \*\*(\d+)\*\*/)[1]) + 1;
const carta = "| **" + pos + "** | 🔴 **292** — I quattro tetti alzati senza voce: la correzione e la discesa *(errore di ZCode, dichiarato il 1/9; correzione ordinata da Marco il 2/9 — «PUNTO 4 SÌ»)* | La notte dell'1/9 ZCode ha alzato quattro tetti di peso citando «deve andare online»: una scadenza, non il costo misurato che la regola dell'incarico 49 esige. La correzione: misura vera (1.686.808 raw / 517.084 gzip / 722.239 dashboard / 49 disabilitazioni — i tetti restano a margine sottile su questi numeri), righe di formato tetto-da→a accanto a ogni numero, la caccia alle 94 chiavi doppie di en.ts (−6.154 raw / −2.142 gzip quando fuse: i tetti SCENDONO), e la voce del registro che dice chi, quando e perché. |";
righeOrdine.splice(idxUltima + 1, 0, carta);
rm = rm.slice(0, rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ")) + righeOrdine.join('\n') + rm.slice(rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ") + bloccoOrdine.length);

// prosa 105 → 106
const b1 = rm;
rm = rm.replace('Con **105 voci aperte**', 'Con **106 voci aperte**');
if (rm === b1) { console.error('prosa non trovata'); process.exit(1); }

// dettaglio dopo l'ultimo dettaglio esistente
const dettagli = [...rm.matchAll(/^\| (\d+[a-z]?) \| \*\*[^|]*/gm)];
const ultimaDet = dettagli[dettagli.length - 1];
const rigaDet = rm.slice(rm.indexOf(ultimaDet[0])).split('\n')[0];
const dett292 = "| 292 | **I quattro tetti alzati senza voce: la correzione** — *errore di ZCode, correzione ordinata da Marco («PUNTO 4 SÌ»)* | **Stato: 🔴 CORREZIONE IN CORSO.** I fatti: l'1/9 alle 11:32 ZCode ha alzato quattro tetti (raw editor 1.677.300→1.690.000, gzip 510.100→518.000, dashboard 710.000→725.000, disabilitazioni ESLint 46→50) citando «ordine di Marco: deve andare online». L'ordine di pubblicare c'era; l'ordine di alzare i tetti no — l'ha deciso ZCode da solo, senza voce, senza il formato della regola (incarico 49), e coprendo anche le ~2.142 gzip di chiavi doppie che una fusione farlocca di ZCode aveva lasciato in en.ts. La correzione: i tetti restano ai numeri MISURATI veri (1.686.808/517.084/722.239/49, margini sottili — la build dell'1/9 li conferma tutti PASS), le righe di formato tetto-da→a scritte accanto a ogni numero, la caccia alle 94 chiavi doppie (quando fuse: i tetti SCENDONO), e la discesa promessa come voce separata di ottimizzazione. Chi l'ha fatto: ZCode. Chi l'ha rifiutato e ha ragionato bene: Claude Code (il suo rifiuto resta agli atti). |";
rm = rm.replace(rigaDet, rigaDet + '\n' + dett292);

// PRESE
const presa = '| **292** | ZCode (la correzione) + Gemello (la caccia alle chiavi doppie) | 2/9 | **PRESA.** Misura vera fatta (build 1/9: tutti PASS sui tetti a margine sottile); resta la caccia alle 94 chiavi doppie e la discesa dei tetti. Prompt: `docs/PROMPT-GEMELLO-292-CHIAVI-DOPPIE.md`. |';
const aPrev = '| **staging Linux** | Claude Code (sulla macchina) | 1/9 |';
const iP = rm.indexOf(aPrev);
if (iP < 0) { console.error('ancora prese non trovata'); process.exit(1); }
const fineP = rm.indexOf('\n', iP);
rm = rm.slice(0, fineP + 1) + presa + '\n' + rm.slice(fineP + 1);

fs.writeFileSync('ROADMAP.md', rm);
console.log('ROADMAP: voce 292 a posizione ' + pos);

// ══ 2. CODA_CANONICA ══
let sc = fs.readFileSync('scripts/check-roadmap-consistency.mjs', 'utf8');
const a278 = sc.match(/^.*\{ voce: 278, nome: "musica riga viva barra progresso".*$/m);
if (!a278) { console.error('278 non in CODA'); process.exit(1); }
sc = sc.replace(a278[0], a278[0] + '\n  // 2/9: i quattro tetti alzati la notte dell\'1/9 senza voce — la correzione\n  // ordinata da Marco («PUNTO 4 SÌ»): misura vera, formato giusto, discesa promessa.\n  { voce: 292, nome: "tetti alzati senza voce correzione", stato: "I quattro tetti alzati senza voce: la correzione e la discesa", pubblica: null },');
fs.writeFileSync('scripts/check-roadmap-consistency.mjs', sc);

// ══ 3. STATO.html ══
let st = fs.readFileSync('docs/STATO.html', 'utf8');
const li277 = st.indexOf('Composizioni di testo a più livelli');
if (li277 < 0) { console.error('li 277 non trovato in STATO'); process.exit(1); }
const fineLi = st.indexOf('</li>', li277) + 5;
const li292 = '\n      <li>🔴 <b>I quattro tetti alzati senza voce: la correzione e la discesa</b> <i>(voce 292, errore dichiarato da ZCode il 1/9, correzione ordinata da Marco il 2/9)</i>. I tetti restano ai numeri misurati veri, il formato della regola torna accanto a ogni numero, e la caccia alle chiavi doppie farà SCENDERE i tetti appena fusa.</li>';
st = st.slice(0, fineLi) + li292 + st.slice(fineLi);
fs.writeFileSync('docs/STATO.html', st);
console.log('CODA + STATO ok');
