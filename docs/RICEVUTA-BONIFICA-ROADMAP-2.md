# Ricevuta — bonifica residua ROADMAP, v2 (31 agosto 2026)

> Incarico: `docs/PROMPT-CLAUDE-CODE-BONIFICA-ROADMAP-2.md`.
> Ramo: **`claude/bonifica-roadmap-2`**, nato da `origin/main` (`5e977494`).
> Nessuna fusione, nessun push su `main`: la fusione è di ZCode.

## Esito del cancello

```
✓ roadmap consistency: 1008/1008
```

Misurato dopo ogni passo, e l'ultima volta sul ramo consegnato. `npm run lista`
verde a ogni giro; `npm run typecheck` verde. Su `npm run lint` c'è una nota
onesta più sotto: **verde, ma non al primo colpo**.

## Che cosa ho spostato

| Passo | Commit | Che cosa |
|---|---|---|
| 2 | `caad4c68` | Lo snapshot duplicato della coda esce da ROADMAP.md e va in `docs/ARCHIVIO-CODA-26-AGOSTO.md` |
| 3 | `bc5efb3c` | La tavola PRESE torna a rispondere alla sua domanda: 14 prese vive in cima, 73 ricevute sotto un marker di storia |
| 4 | `b631f9d6` | Sei 🔴 che il loro stesso testo smentiva diventano 🟡, con la ragione accanto |

Tutti e tre esistono nel repository e sono su `origin`
(`git cat-file -t` → `commit`; `git ls-remote origin claude/bonifica-roadmap-2`
→ `b631f9d641fd61a9217fade71e786b1b99e73873`). È la Regola 23: la ricevuta cita
hash veri e ispezionabili.

### Passo 2 — lo snapshot duplicato

273 righe (righe 15180–15452), spostate **byte per byte** e rilette
dall'archivio con un confronto di identità prima di riscrivere il file.
ROADMAP.md: 2.301.169 → 2.102.008 byte.

Prima di toccare ho verificato gli ancoraggi, non dopo: il cancello
(`check-roadmap-consistency.mjs:4924`) e `genera-lista.mjs:337-339` usano
`indexOf`, cioè la **prima** coppia di intestazioni; `lavori-pubblici-lib.mjs`
legge l'uscita di `costruisciLista`, non il file. La controprova è che dopo il
taglio `npm run lista` ha riscritto **zero** cifre derivate.

⚠️ **La data dell'incarico era sbagliata, e la correzione è misurata.**
L'incarico chiamava quel blocco «snapshot di inizio agosto» e chiedeva il file
`docs/ARCHIVIO-CODA-INIZIO-AGOSTO.md`. Non è di inizio agosto: la fotografia
porta **98 voci e si ferma alla 238**, mentre la coda viva ne ha **113 e arriva
alla 276**; nel diario stava fra la voce del **27 agosto** e quella del
**26 agosto**. Il file si chiama quindi **`docs/ARCHIVIO-CODA-26-AGOSTO.md`**, e
la sua intestazione dice come la data è stata ricavata. Un archivio con la data
sbagliata nel nome è esattamente il falso che i cancelli di questo repo cercano.
Se il nome deve essere l'altro, è un `git mv`: dirlo e lo faccio.

Altri due dettagli dell'incarico non reggono alla misura, e li segnalo perché
chi legge non li dia per buoni: i compiti **X01–X12 stanno in entrambe** le
tabelle «Non miei» (nella viva sono alle righe 1123–1129), e la stringa
«**superato — leggerlo come storia**» **non compare da nessuna parte** nel file.
Il fatto sostanziale — c'era un doppione morto da archiviare — era giusto.

### Passo 3 — la tavola PRESE

La tavola si chiama «chi sta lavorando a cosa **ADESSO**» e portava 87 righe, di
cui 73 erano ricevute vecchie fino al 16/8. In cima restano le **14 prese vive**
(249, 247, 244, 146, 254 di ZCode · 250 della Gemella · 275 del Gemello 2 · 276
del Gemello 1 · 248, la riga che dichiara di NON essere presa · 191+192+228 e
integrazione 25/8 di Claude Fable · la convenzione degli spazi · rec131 e «tre
piccoli» di Claude Code Cowork). Le altre scendono sotto
**«— Prese chiuse (storia) —»**, in ordine di data invertito.

Niente cancellazioni: lo script confronta il multi-insieme delle righe prima e
dopo, e si ferma se una riga si perde, si duplica o compare dal nulla.

⚠️ **Il criterio dell'incarico non bastava, e me l'ha detto il risultato.**
«PRESA» = viva, «LIBERATA/CHIUSA/FUSA» = storia, applicato alla lettera lasciava
in cima **25** righe e sbagliava due volte:

1. due righe del 17/8 dicono «**LIBERATE** da ZCode» — femminile plurale — e il
   criterio non le vedeva. Me ne sono accorto **guardando il file dopo aver
   applicato il passo**, e l'ho annullato con `git checkout --` prima di
   committare;
2. undici righe del 18-19/8 non dicono nessuna delle due parole: dicono
   «INTEGRATA nel main», «A+B+D consegnati», «CURATO», «TRANCHE 1», «PRIMA
   MISURA». Sarebbero rimaste in cima come se qualcuno ci stesse lavorando.

Il segnale vero non è il lessico ma la colonna **Agente**: tutte e undici hanno
`—`, cioè nessuno le tiene. Una tavola che risponde «chi lavora a cosa adesso»
con una riga senza agente sta rispondendo «nessuno»: è storia. L'unica eccezione
è la riga che dichiara di non essere presa (248), che è informazione viva sulla
coda. Il criterio porta quattro controlli positivi nello script.

Trovate anche **nove righe che tabella non erano**: le *decisioni di Marco del
17/8 pomeriggio*, otto punti, incastrate fra due righe di storia dove nessuno le
avrebbe cercate. Sono rimesse subito sotto le prese vive, verbatim, con una riga
che dice dove stavano. Tolte anche tre righe vuote che spezzavano la tabella in
quattro tronconi: in markdown ogni troncone ripartiva senza intestazione.

### Passo 4 — la spazzata dei segni

Sei segni contraddetti dal loro stesso testo, ora 🟡 con la ragione accanto:
**120** («il prodotto è implementato nel codice»), **121** («core
implementato»), **122** («ripetibili adesso»), **128** («già funzionanti nel
codice»), **141** («base reale»), **255** (la riga di dettaglio dichiarava già
«Stato: 🟡 PARZIALE» mentre la carta era rimasta 🔴).

⚠️ **Quattro di queste sei non cambiano nessun numero, ed è la cosa più utile
che ho trovato.** In `docs/DOVE-SIAMO.md` le voci 120, 121, 122 e 128 erano
**già** «🟡 PARZIALE»: per loro `genera-lista.mjs` prendeva lo stato da un'altra
fonte, e la carta dell'ordine diceva 🔴 da sola. Il file contraddiceva la lista
generata da lui stesso, e chi legge la carta — che è l'indice, la prima cosa che
si guarda per decidere cosa fare — vedeva «non iniziata» su lavoro consegnato.
Le uniche due che muovono i conteggi sono la 141 e la 255: **non iniziate
32 → 30, parziali 75 → 77**.

⚠️ **Tre candidate scartate dopo averle lette.** Il filtro automatico aveva
pescato anche **161**, **164** e **188**: sono 🔴 **giusti**. La 161 e la 164
descrivono decisioni prese, non codice consegnato; la 188 misura un catalogo che
esisteva già prima della voce, ed è ferma su una licenza (LidoJS senza LICENSE,
regola 7 di CLAUDE.md). Un filtro non basta a cambiare un segno: le nove
candidate le ho lette una per una, e tre non passavano.

Nessuna voce chiusa toccata. Nessun ✅ aggiunto: non si marca online ciò che non
è su `origin/main`.

---

## Ciò che NON ho toccato — solo elenco, nessuna mossa

> ⚠️ **Come ho stimato il rischio, e dove la stima è debole.** Ho cercato il
> titolo di ogni sezione, letterale, dentro `scripts/`, `e2e/` e `tests/`. È un
> metodo con un limite dichiarato: un cancello può leggere una sezione **per
> forma** invece che per titolo — `check-roadmap-consistency.mjs:5262` prende le
> voci di diario con `^## (✅|🔴|🟡|🔶) (\d+ (AGOSTO|LUGLIO|SETTEMBRE)…)`, cioè
> senza nominarne nessuna. Quindi «nessuno la nomina» **non è** «nessuno la
> legge». Le decisioni qui sotto sono di ZCode col benestare di Marco.

### 1. Metà del file è duplicata — **rischio MEDIO, valore ALTO**

È il residuo più grosso che ho trovato, molto più grande dello snapshot del
passo 2, e non era nell'incarico.

- **10.692 righe non vuote** hanno una gemella **esatta** 13.983 righe più sotto;
- **182 intestazioni `##` su 184** compaiono più di una volta;
- la regione **1528–15188** ha una copia in **15511–29171** (il file ha 29.172
  righe): «Il percorso in 5 fasi», «Audit storico pre-release 24/7», «Cruscotto
  stato», «Test obbligatori», «Fatto (in produzione)», e una dozzina di release
  di luglio, compaiono **due volte ciascuna**.

**Perché non l'ho toccato, e perché non basta tagliare.** La corsa contigua
identica più lunga è di sole **103 righe**: le due copie sono uguali a pezzi ma
sono **derivate**, cioè in una delle due qualcuno ha aggiornato date e stati e
nell'altra no. Togliere la seconda copia in blocco butterebbe via anche le
righe in cui le due differiscono, e quelle differenze sono l'unica traccia di
quale delle due sia la versione buona. È un lavoro da fare con un confronto riga
per riga e una decisione su chi vince — non un taglio. Vale però più di tutto il
resto: ~1 MB su 2,14 MB, cioè metà del costo di lettura del file per chiunque,
persone e agenti.

### 2. Il diario `## ✅ … AGOSTO` — **rischio ALTO**

292 sezioni di diario per **21.587 righe**, i due terzi del file. **Il cancello
le legge** (riga 5262, per forma). Archiviarle è possibile ma va fatto
**insieme** al controllo che le legge, nello stesso commit, o il gate cade.

### 3. Le vecchie tavole di rilascio `## ✅ RELEASE 2026.07.…` — **rischio ALTO**

Lette da `check-roadmap-consistency.mjs` **e** da `check-e2e-orphans.mjs` («ogni
release ha il suo controllo, 62 distinte»). Non si spostano da sole.

### 4. Sezioni storiche che nessuno script nomina — **rischio BASSO**

Candidate vere all'archiviazione, in ordine di peso (righe **per copia**, e sono
tutte duplicate — vedi il punto 1):

| Righe | Sezione | La nomina uno script? |
|---:|---|---|
| 689 | `IL PERCORSO IN 5 FASI (da ANALISI-CANVA-2026)` | no |
| 354 | `📐 AUDIT STORICO PRE-RELEASE 24/7 — conservato per tracciabilità` | no |
| 204 | `📊 CRUSCOTTO STATO (24/7)` | solo `e2e/test-contrasto-interno.mjs`, e per un'altra cosa: da verificare prima di muoverla |
| 188 | `Test obbligatori` | no |
| 162 | `✅ FATTO (in produzione) — sintesi` | no |
| 189 | `🆕 DALL'ANALISI DELLA CONCORRENZA` | **sì**, il cancello: rischio ALTO, non basso |

### 5. Due prese vive che probabilmente non lo sono più — **rischio BASSO**

`rec131` e «tre piccoli», entrambe di *Claude Code (Cowork)* e prese il **24/8**:
sette giorni fa. Per il testo sono vive e le ho lasciate in cima. Se quegli
agenti non esistono più, vanno liberate — ma liberare la presa di un altro non è
una mia decisione.

### 6. Un difetto di struttura, pre-esistente — **rischio BASSO**

ROADMAP.md ha **4 `<details>` aperti e 2 `</details>` chiusi**. Due blocchi
restano aperti fino alla fine del file: su GitHub tutto ciò che li segue finisce
dentro una piega. Non l'ho toccato perché non era nell'incarico e perché non so
quale dei quattro sia quello sbagliato.

---

## Proposto ma non eseguito

- **La deduplicazione di metà file** (punto 1). Non è il protocollo anti-blocco:
  non ho provato e fallito, ho misurato e mi sono fermato. Serve una decisione su
  quale copia vince dove le due differiscono.
- **L'archiviazione del diario e delle release** (punti 2 e 3): si può fare, ma
  nello stesso commit del controllo che le legge. Decisione di ZCode.
- **La liberazione di `rec131` e «tre piccoli»** (punto 5).
- **Il `<details>` sbilanciato** (punto 6).
- **Il rinomina dell'archivio** in `ARCHIVIO-CODA-INIZIO-AGOSTO.md`, se Marco
  preferisce il nome dell'incarico alla data misurata.

Nessun passo è stato interrotto dal protocollo anti-blocco: nessuno ha tenuto il
cancello rosso, e il ramo non è mai stato lasciato rosso.

## Una nota onesta sul `lint`

`npm run lint` è uscito **139** (segmentation fault) **tre volte** nel mio
worktree. Non è il codice, e non è la bonifica — qui si toccano solo documenti,
che ESLint non legge. È la stessa famiglia del crollo del 26/8 registrato in
`CLAUDE.md`. Misurato invece che dedotto, con due controlli:

- **controllo positivo**: lo stesso comando sul clone canonico intatto
  (`workspace/immaginia`, su `main`) → **uscita 0**;
- lo stesso comando nel mio worktree con `NODE_OPTIONS=--max-old-space-size=8192`
  → **uscita 0**, con 11,7 GB di memoria disponibile a fine corsa.

Quindi: heap di V8 esaurito, non un rosso. Un `139` **non è** un verde: è un
esito da rifare dichiarando come. L'ho rifatto, e questo è il come.

## Note di metodo

- ROADMAP.md non è mai stato letto per intero: `sed -n`, `grep -c`,
  `grep -n | head` e script che leggono il file e stampano solo l'esito, come
  prescrive `CLAUDE.md`. La riga più lunga del file vale da sola ~7.000 token.
- Ogni passo è uno script con gli assert dentro: confini verificati prima del
  taglio, identità del testo spostato verificata dopo, e almeno un controllo
  positivo per ogni criterio (il passo 3 ne ha quattro, il passo 4 pretende che
  la voce 164 resti 🔴).
- Un solo passo è stato applicato e poi annullato con `git checkout --` prima di
  essere committato: il passo 3, per il criterio sbagliato. Non è stato spinto.
