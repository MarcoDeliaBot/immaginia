# PROGETTO VOCE 283 — il registro diventa una cartella (tappa 1: la specifica e il disegno)

> Consegna della **tappa 1** dichiarata ai sensi della condizione di arresto 4
> dell'incarico 43: il lavoro intero non sta in un ramo solo in modo
> governabile. Questa tappa contiene **la specifica vera** (le forme che il
> giudice pretende, estratte dal codice) e **il disegno** della cartella.
> La tappa 2 (gli script di spezza/ricompone con la prova byte-per-byte,
> l'adattamento del giudice e lo spegnimento del vecchio formato) viene dopo,
> su questo stesso disegno.
>
> Base di misura: `main = 55f61b10`. Giudice: `scripts/check-roadmap-consistency.mjs`
> (6.945 righe, 1.006 controlli). ROADMAP.md oggi: **15.529 righe, 1.376.420 byte**.

---

## 1 · LA SPECIFICA VERA — le forme che il giudice pretende da ROADMAP.md

Estratte dal codice (non da come il file "sembra"). **Questa è la specifica che
la cartella deve rispettare**, perché il registro è il giudice, non documentazione.

### 1.1 Le letture dirette del giudice (17 documenti di registro/doc)

`ROADMAP.md`, `CONTINUA.md`, `docs/STATO.html`, `docs/immaginia-roadmap.html`,
`docs/progressi.html`, `docs/AUDIT-ROADMAP-2026-07-24.md`,
`docs/ANALISI-CONCORRENZA-2026-07.md`, `docs/COME-AGGIUNGERE-ELEMENTI.md`,
`docs/COSE-DI-MARCO.md`, `docs/MCP.md`, `docs/MIGRAZIONE-PASSO-PASSO.md`,
`docs/RAPPORTO-LEGALE-GENERAZIONI-AI.md`, `docs/CONDIVIDERE-CON-CHATGPT.md`,
`CLAUDE.md`, `src/lib/changelog.ts`, `src/app/(marketing)/roadmap/page.tsx`,
`src/app/(marketing)/roadmap/contenuti.ts` — più `e2e/test-roadmap.mjs`,
`e2e/suite-groups.mjs`, il workflow CI e ~60 file di codice ed e2e citati dai
controlli incrociati («la voce N è coperta dalla prova X»).

### 1.2 Il peso: quanto il giudice dipende da ROADMAP.md

- `roadmap` compare **248 volte** nel giudice;
- **128 `roadmap.includes("frase")`**: frasi che DEVONO esserci (obblighi di
  contenuto, non di forma) — nessuno dei due versi può perdersi nella split;
- **9 `roadmap.match`**: le forme strutturali elencate sotto.

### 1.3 Le forme strutturali (le 9 `match` + le 16 `matchAll` del file)

| # | forma | regex (dal codice) | cosa lega |
|---|---|---|---|
| 1 | versione canonica in cima | `/roadmap \`([^\`]+)\`/` | la versione esiste ed è la stessa in tutti i documenti |
| 2 | **una sola** riga `> Aggiornata:` | `/^> Aggiornata:/gm` contate | ce n'è esattamente una (il difetto delle due righe, 3/8) |
| 3 | data dell'aggiornamento | `/^> Aggiornata: \*\*([^*]+)\*\*/` | coincide con `UPDATED_AT` della pagina pubblica e con STATO |
| 4 | intestazione di release | `/## (?:✅\|🔑) RELEASE 2026\.\d\d\.\d\d-\d+ — (.+)/` | il diario delle release |
| 5 | **TAVOLA dell'ordine, riga aperta** | `/^\| \*\*(\d+)\*\* \|([^|]*)\|/gm` | 147 righe oggi, dalla riga 12 alla 10.962 |
| 6 | **riga in variante piana** | `/^\| (\d+) \| \*\*/gm` | seconda forma di riga-tabella |
| 7 | **riga di voce chiusa** | `/^\|[^|]*\|\s*(?:~~)?\**(\d+[a-z]?)\**\s*—/gm` | le voci barrate `~~~~` del dettaglio |
| 8 | **sezioni datate di dettaglio** | `/^## (?:✅\|🔴\|🟡\|🔶) (\d+ (?:AGOSTO\|LUGLIO\|SETTEMBRE)[^\n]*)\n([\s\S]{0,200})/gm` | le sezioni `## ✅ 1 SETTEMBRE, sera — …` |
| 9 | sezioni «blocco» datate | `/^## (\d{1,2} [a-zà-ù]+ \d{4})[^(\n]*\(([a-zà-ù]+) blocco/gm` | i blocchi del lancio |
| 10 | **CODA_CANONICA** (nel giudice, riga 4537) | elenco `{ voce, stato, pubblica }` | vincolo BIDIREZIONALE: ogni voce della coda deve stare nella TAVOLA di ROADMAP.md e ogni riga della TAVOLA deve stare nella coda — «una riga aggiunta e dimenticata è ROSSA, e una rimasta dopo essere sparita pure» |

### 1.4 Le forme che passano dai derivati

- `npm run lista` = `genera-lista.mjs` (scrive `PERCORSO_LISTA`,
  `src/lib/lavori-pubblici.generato.ts`) + `numeri-stato.mjs` (riscrive le
  cifre derivate di `docs/STATO.html`). Il giudice li **rigenera in memoria e
  confronta col disco**: se la cartella cambia ciò che loro leggono, cambia
  ciò che il pubblico vede.
- `genera-lavori-pubblici.mjs` → `lavori-testi.json` → i testi pubblici della
  roadmap (`src/app/(marketing)/roadmap/*`), in 15+15 lingue verificate.

### 1.5 Le conseguenze per la cartella (i vincoli duri della specifica)

1. **Il testo è il contratto.** 128 frasi obbligatorie e 248 riferimenti
   significano che qualsiasi trasformazione deve preservare *il testo e il suo
   ordine di concatenazione*, non «il senso».
2. **La TAVOLA dell'ordine è l'unica cosa che deve restare in un posto solo**
   (l'incarico lo dice e la specifica lo conferma: CODA_CANONICA la lega
   bidirezionalmente, riga per riga, col numero della voce).
3. **Le sezioni datate hanno intestazioni che sono dati** (stato ✅🔴🟡🔶, numero
   voce, mese in maiuscole): un file per voce deve conservare
   quest'intestazione nella sua prima riga, o il controllo #8 perde le sue
   ancore.
4. **Le varianti di riga (5/6/7) sono tre formati viventi** — aperta, piana,
   chiusa barrata — la cartella li conserva tali e quali dentro i file voce.
5. **I derivati leggono tramite lo stesso schioffo del giudice**: ogni nuova
   lettura passa da un UNICO adattatore (v. disegno), così il formato futuro si
   evolve in un posto solo.

---

## 2 · IL DISEGNO — come è fatta la cartella

```
ROADMAP/
  00-CODA.md            ← L'UNICO POSTO DELLA CODA ORDINATA
  INDICE.md             ← generato: file ↔ numero voce, sha per file
  voci/
    001-rullino-foto.md
    002-….md            ← una voce un file: titolo, stato, dettaglio,
    …                      cronologia della voce, note di revisione
    283-cartella.md
  diario/
    2026-07-24-release-73.md
    …                    ← una release un file, intitolata com'è oggi
```

### 2.1 I file

| file | contenuto | chi lo scrive |
|---|---|---|
| `ROADMAP/00-CODA.md` | testata (`roadmap \`vNNN\``, UNA riga `> Aggiornata: **…**`) + TAVOLA PRESE + TAVOLA dell'ordine, ESATTAMENTE come oggi ma in un file che vive solo qui | il Cervello, a ogni release |
| `ROADMAP/voci/NNN-slug.md` | prima riga = l'intestazione di dettaglio datata odierna (`## ✅ N MESE …`), poi il corpo del dettaglio della voce; per le voci non ancora datate, la riga della TAVOLA resta l'ancora e il file nasce dal dettaglio esistente | l'esecutore della voce, alla chiusura |
| `ROADMAP/diario/YYYY-MM-DD-release-NNN.md` | una sezione `## ✅|🔑 RELEASE … — …` per file, corpo identico | il Cervello |
| `ROADMAP/INDICE.md` | generato: numero voce → file, sha256 del file, stato | generato dallo stesso adattatore (`npm run lista` lo rigenera) |

### 2.2 L'adattatore — l'unico lettore, e il punto del disegno

Nuovo modulo `scripts/registro-leggi.mjs` (importato dal giudice, da
`genera-lista.mjs`, da `numeri-stato.mjs`). Espone:

- `testo()` — **la stringa virtuale unica**: `00-CODA.md` + voci in ordine
  numerico + diario in ordine cronologico, concatenati con le stesse
  andature a capo. **I 248 riferimenti del giudice non cambiano una virgola**:
  oggi leggono `read("ROADMAP.md")`, domani leggono `registroLeggi.testo()` —
  e vedono lo stesso testo, nello stesso ordine, perché l'ordine di
  concatenazione è FISSATO e versionato in questo modulo.
- `voce(n)` — il testo di UNA voce col suo file: per i controlli nuovi
  per-voce e per l'INDICE.
- `codiceVoceValidi()` — l'elenco dei numeri: serve al controllo del conto
  (113 aperte) e a CODA_CANONICA.

Perché un adattatore e non lettura diretta dei file: perché i controlli che
oggi scandiscono il testo intero (le frasi attraversano i confini di sezione —
c'è un controllo che vieta di cercare attraverso un a capo, e i confini delle
sezioni oggi sono arbitrari) **continuano a vedere lo stesso testo** se la
concatenazione canonica preserva l'ordine attuale del file. L'ordine dei file
nella concatenazione = l'ordine delle sezioni in ROADMAP.md oggi.

### 2.3 Il conto delle voci: 113 prima, 113 dopo

Il conto non nasce da un numero scritto: nasce dalle righe della TAVOLA (forme
5/6/7). La cartella conserva le righe nella `00-CODA.md` identiche; i file voce
non aggiungono righe alla TAVOLA. Il giudice verifica prima/dopo con lo stesso
matchAll.

---

## 3 · LA MIGRAZIONE (tappa 2) — il piano, non ancora eseguito

1. `scripts/registro-spezza.mjs` — legge `ROADMAP.md`, taglia per i marcatori
   della specifica (§1.3), scrive la cartella. **Idempotente.**
2. `scripts/registro-ricompone.mjs` — legge la cartella, riscrive ROADMAP.md.
   **Prova di prontezza**: `ricompone(spezza(ROADMAP.md)) === ROADMAP.md`
   byte per byte, su main, prima di qualunque altra cosa.
3. Solo allora il giudice passa all'adattatore (§2.2): i controlli restano
   tutti, il conteggio N/N deve essere ≥ di oggi, e ogni controllo
   sostituito viene dichiarato.
4. `npm run lista` + testi pubblici: verifica di coerenza come oggi.
5. Per ultimo: ROADMAP.md monolitico cessa di esistere e il registro diventa
   ufficialmente la cartella.

---

## 4 · COSA QUESTA TAPPA NON HA FATTO (dichiarazione del taglio)

- Nessuno script di spezza/ricompone scritto (tappa 2).
- Il giudice non è stato adattato: oggi legge ancora il file singolo.
- Nessun file di registro esistente è stato toccato: questo documento è l'unico
  file nuovo del ramo, e `git status` lo mostra come unico ajoute.
