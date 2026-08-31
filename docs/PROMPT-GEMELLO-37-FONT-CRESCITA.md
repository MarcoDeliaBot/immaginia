# PROMPT — VOCE 37: Font gratuiti in crescita (Gemello 1, finita la 276)

> Voce aperta dal 4/8, misurata il 6/8 dal confronto con Kittl. Nel registro
> c'è GIÀ l'analisi dei numeri: Kittl ha 200-350 famiglie (non «migliaia»), noi
> 155; il tetto raggiungibile è **2.096 famiglie = l'intero catalogo @fontsource
> che già usiamo** — zero euro di licenze. Questo lavoro cresce il catalogo in
> modo che il peso dell'editor NON cresca con esso. Ramo nuovo da `origin/main`:
> `gemello/37-font-crescita`. Commit pushati a ogni tranche (Regola 23).
> MAI fondere su main: la fusione la fa ZCode.

## Le tre tranches, IN QUESTO ORDINE (ognuna consegnata e provata da sola)

### TRANCHE 0 — la mezza giornata di conformità (prima di tutto)
⚠️ Non conformità già misurata nel registro: la licenza OFL pretende che
copyright e testo di licenza accompagnino la distribuzione, e **non esiste una
pagina di attribuzioni dei font**.
1. Genera la pagina pubblica `/font` (elenco completo delle famiglie del
   catalogo, con licenza e copyright letti DAI PACCHETTI `@fontsource` in
   `node_modules` — ogni pacchetto porta `LICENSE` e metadati; niente elenchi
   scritti a mano che marciscono).
2. Dal pannello font dell'editor, un link discreto «Licenze dei font» porta
   lì. i18n della sola etichetta ×37.
3. Prova: la pagina elenca TUTTE le famiglie del catalogo (controllo col
   conteggio della funzione pura del catalogo) e per ognuna porta licenza non
   vuota. Gate: `test:i18n`, `typecheck`, `lint`.

### TRANCHE 1 — l'infrastruttura che toglie il freno del peso
Il dato misurato: `src/app/fonts-design.css` ha 231 `@import` statici
(389 KB grezzi / 16 KB gzip) che partono all'apertura dell'editor. Con 2.096
famiglie sarebbero ~450 KB gzip che bloccano il primo disegno — **questa
tranche rende impossibile quello scenario**:
1. I `@font-face` non sono più statici: **iniezione a richiesta** — il catalogo
   (`src/features/editor/catalogs/fonts.ts`, oggi 155 famiglie) resta un dato
   leggero di metadati (nome, categoria, il pacchetto @fontsource); il CSS
   vero del font parte SOLO quando il font viene usato (anteprima, selezione,
   testo già in tela che lo cita).
2. L'elenco font nel selettore diventa **virtualizzato** (render solo delle
   righe visibili) con **anteprime scritte col font corrente** che seguono la
   stessa iniezione a richiesta.
3. ⚠️ I TETTI sono legge: `npm run test:budgets` deve restare verde e il peso
   all'apertura dell'editor NON DEVE salire (se algo, FERMATI e segnala: il
   tetto lo muove solo Marco/ZCode). Misura prima e dopo e riporta i numeri.
4. Prove: e2e che apre il selettore con 2.000+ metadati finti (il DOM non
   esplode: conta le righe renderizzate), che seleziona un font e vede il
   `@font-face` comparire SOLO allora, e un testo già salvato col font X che
   riapre senza scaricare TUTTI i font.

### TRANCHE 2 — la prima ondata curata (+150-200 famiglie)
La curatela è la voce dominante (registro: «2.000 font non curati sono peggio
di 155 curati»), quindi:
1. Estendi il catalogo con le famiglie @fontsource scelte per COPERTURA di
   mercato (inserimento rapido: display, serif editoriali, geometrici,
   monospace per codice, font per ricorrenze/feste, cornici culturali:
   arabo, devanagari, cirillico, greco, CJK dove il peso lo permette).
2. Ogni famiglia entra con: categoria del selettore, eventuali pesi limitati
   (400/700 bastano per molte), nome cercabile anche senza accenti.
3. Il selettore resta ORIENTABILE: con 300+ voci la ricerca e le categorie
   devono reggere (prova: trovare «Lora» scrivendo «lora», filtrare per
   categoria conta il numero giusto).
4. Non superare le ~350 famiglie in questa tranche: la crescita oltre è una
   decisione di Marco, la misurerai nel rapporto (peso metadati per famiglia).

## Cosa NON toccare
- I «Miei font» caricati dall'utente (voce 138/140, `upload-font-panel.tsx`,
  `/api/fonts-upload`, localStorage): la loro strada è separata e funziona.
- `ROADMAP.md`, STATO, DOVE-SIAMO, lo script di coerenza: la voce è
  registrata; la ricevuta la scrive ZCode alla fusione.
- Gli 8 test unitari rossi pre-esistenti (debito noto, è di un altro incarico).

## Cancelli finali (tutti verdi, numeri nel messaggio di commit)
```
npm run typecheck && npm run lint
npm run test:i18n
npm run test:budgets          # i numeri apertura editor PRIMA/DOPO nel commit
npm run test:unit             # nessun rosso nuovo
node e2e/run.mjs <le tue prove nuove>
```
Ricevuta a Marco: hash dei commit pushati (una tranche = un commit), i numeri
dei gate verbatim, e quante famiglie ha il catalogo alla fine.
