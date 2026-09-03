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
const carta = "| **" + pos + "** | 🔴 **293** — La corona Pro sugli oggetti: bandierina Pro per contenuto e migrazione dei dati esistenti *(staccata dalla 248 su misura di Claude Code e ZCode)* | La regola di Marco «gli elementi Pro restano Pro, un free non li modifica» richiede una bandierina Pro PER OGGETTO (alla applicazione del template) e la migrazione dei progetti esistenti. È macchinario che tocca l'editor di tutti i clienti paganti e brucia l'assicurazione «nessuna migrazione» della 248: quindi voce sua, ramo suo (claude/248-pro-flag), DOPO le tranche 0-2 fuse. La finestra nel frattempo la decide Marco: ospiti modificano tutto con versioni automatiche a rete, o i progetti con contenuti Pro si condividono in sola vista. |";
righeOrdine.splice(idxUltima + 1, 0, carta);
rm = rm.slice(0, rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ")) + righeOrdine.join('\n') + rm.slice(rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ") + bloccoOrdine.length);

// prosa 106 → 107
const b1 = rm;
rm = rm.replace('Con **106 voci aperte**', 'Con **107 voci aperte**');
if (rm === b1) { console.error('prosa non trovata'); process.exit(1); }

// dettaglio dopo l'ultimo dettaglio (la 292)
const dettagli = [...rm.matchAll(/^\| (\d+[a-z]?) \| \*\*[^|]*/gm)];
const ultimaDet = dettagli[dettagli.length - 1];
const rigaDet = rm.slice(rm.indexOf(ultimaDet[0])).split('\n')[0];
const dett293 = "| 293 | **La corona Pro sugli oggetti: bandierina Pro per contenuto e migrazione dei dati esistenti** — *staccata dalla 248 su misura di Claude Code e ZCode* | **Stato: 🔴 NON INIZIATA — parte DOPO le tranche 0-2 della 248.** Una bandierina Pro per oggetto (scritta alla applicazione del template, letta dall'editor per chiudere il free) + la migrazione idempotente dei progetti esistenti. Fuori dal ramo della 248 perché: tocca l'editor di tutti i clienti paganti (un difetto lì rompe l'editor, non la condivisione) e la sua migrazione brucerebbe l'assicurazione «nessuna migrazione → torni indietro senza cicatrici» del resto della voce. La finestra provvisoria (ospiti modificano tutto, versione automatica a rete) è quella descritta nella 248. Prove: unitarie sulla bandierina e sulla migrazione idempotente, e2e con un free davanti a un oggetto Pro (lo vede, non lo muove, l'export rispetta la scelta di Marco su acquerello/esclusione). |";
rm = rm.replace(rigaDet, rigaDet + '\n' + dett293);

// PRESE: aggiorno la 248 con la nota della tranche staccata
const vecchia248 = rm.match(/\| \*\*248\*\* \| Claude Code \| 2\/9 \| \*\*PRESA\.\*\*[^|]*\|/);
if (!vecchia248) { console.error('presa 248 non trovata'); process.exit(1); }
const nuova248 = '| **248** | Claude Code | 2/9 | **PRESA.** Condivisione editabile in quattro tranches (transazione permessi con l\'idioma scriviSottoIlTetto, link senza scadenza con lista proprietario + colonna lastUsedAt, sicurezza visibile con versioni automatiche e upload ospite in lista bianca immagini, regola contenuti Pro STACCATA nella voce 293). Prompt: `docs/PROMPT-CLAUDE-CODE-248-IMPLEMENTAZIONE.md` v2. |';
rm = rm.replace(vecchia248[0], nuova248);

fs.writeFileSync('ROADMAP.md', rm);
console.log('ROADMAP: voce 293 a posizione ' + pos + ', PRESE aggiornate');

// ══ 2. CODA_CANONICA ══
let sc = fs.readFileSync('scripts/check-roadmap-consistency.mjs', 'utf8');
const a292 = sc.match(/^.*\{ voce: 292, nome: "tetti alzati senza voce correzione".*$/m);
if (!a292) { console.error('292 non in CODA'); process.exit(1); }
sc = sc.replace(a292[0], a292[0] + '\n  // 2/9: la corona Pro sugli oggetti — la tranche 3 della 248 staccata in voce\n  // propria: macchinario che tocca l\'editor di tutti, merita la sua corsa.\n  { voce: 293, nome: "corona pro sugli oggetti", stato: "La corona Pro sugli oggetti: bandierina Pro per contenuto e migrazione dei dati esistenti", pubblica: null },');
fs.writeFileSync('scripts/check-roadmap-consistency.mjs', sc);

// ══ 3. STATO.html ══
let st = fs.readFileSync('docs/STATO.html', 'utf8');
const li292 = st.indexOf('I quattro tetti alzati senza voce');
if (li292 < 0) { console.error('li 292 non trovato in STATO'); process.exit(1); }
const fineLi = st.indexOf('</li>', li292) + 5;
const li293 = '\n      <li>🔴 <b>La corona Pro sugli oggetti: bandierina Pro per contenuto e migrazione dei dati esistenti</b> <i>(voce 293, staccata dalla 248 il 2/9)</i>. Gli oggetti nati da template Pro portano la corona: chi è free li vede ma non li modifica né li esporta — la migrazione dei progetti esistenti è idempotente e provata.</li>';
st = st.slice(0, fineLi) + li293 + st.slice(fineLi);
fs.writeFileSync('docs/STATO.html', st);
console.log('CODA + STATO ok');
