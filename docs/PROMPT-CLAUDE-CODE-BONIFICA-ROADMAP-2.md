# INCARICO v2 — BONIFICA RESIDUA ROADMAP (Claude Code, 30/8, ordine di Marco)

> ⚠️ **Questo incarico SOPRASTITUISCE `docs/PROMPT-CLAUDE-CODE-PULIZIA-ROADMAP.md`**
> (il «prompt di ieri»). Gran parte di quello che chiedeva è GIÀ FATTO e fuso in
> `main` da ZCode col commit `bdaf1433`: righe doppie 263/267/271/273/264
> tolte, voce 274 chiusa, voce 275 registrata, ordine consecutivo 1..113,
> conteggio in prosa corretto (113 voci aperte), CODA_CANONICA allineata,
> DOVE-SIAMO e STATO rigenerati. Il gate oggi vale **1008/1008**.
> Il vecchio ramo `claude/pulizia-roadmap-31-8` su origin è SUPERATO: non
> ripartirne da lì.

## PREREQUISITO (il blocco dell'ultima volta)

Prima di toccare qualsiasi cosa verifica di essere DENTRO:
```bash
claude auth status        # se scaduto: claude auth / claude setup-token
```
L'ultima volta l'agente si è fermato qui. Se non riesci ad autenticarti,
fermati e segnalalo: è l'unico motivo legittimo per non consegnare.

## REGOLE (invariate e non negoziabili)

- Ramo nuovo da `origin/main` fresco: `claude/bonifica-roadmap-2`.
- Commit **MarcoDeliaBot**, push del ramo a OGNI passo completo (Regola 23:
  la ricevuta è il commit pushato e ispezionabile).
- **MAI fondere su main, mai pushare su main.** La fusione è di ZCode.
- Il cancello `node scripts/check-roadmap-consistency.mjs` è l'UNICO giudice:
  ogni passo è valido solo se resta **1008/1008** (o di più se aggiungi
  controlli — mai di meno).
- Dopo OGNI modifica a `ROADMAP.md`: `npm run lista` (rigenera DOVE-SIAMO e
  le cifre di STATO.html). Dopo ogni modifica a `lavori-testi.json`:
  `npm run lavori:pubblici`.
- **PROTOCOLLO ANTI-BLOCCO**: se un passo tiene il gate rosso per più di
  15 minuti, ferma quel passo, `git checkout --` sulle righe in causa (o
  `git revert` del commit), annota «PROPOSTO MA NON ESEGUITO: …» nel rapporto
  finale e passa al passo dopo. Meglio una bonifica parziale verde che una
  completa rossa. Non lasciare MAI il ramo rosso quando smetti di lavorare.

## PASSI — in ordine, un commit ciascuno

### PASSO 1 — Fotografia
```bash
git fetch origin && git switch -c claude/bonifica-roadmap-2 origin/main
node scripts/check-roadmap-consistency.mjs 2>&1 | tee bonifica-0-prima.txt
```
Conferma 1008/1008. Se NON è verde su `origin/main` FERMATI e segnala (non
partire da una base rossa).

### PASSO 2 — Lo snapshot storico duplicato (il grosso del residuo)
`ROADMAP.md` contiene DUE coppie di intestazioni «### Miei — li posso fare da
solo» + «### Non miei». La PRIMA (verso riga 896) è quella viva: la legge il
cancello (`scripts/check-roadmap-consistency.mjs` usa il primo `indexOf`).
La SECONDA (verso riga 15186–15386) è uno **snapshot di inizio agosto**:
numeri vecchi (4, 6, 9, 10, 11…), compiti X01–X12, paragrafi marcati
«superato — leggerlo come storia».
1. Verifica col gate: greppa lo script per gli ancoraggi che legge — conferma
   che NESSUNO punta alla seconda coppia.
2. Sposta lo snapshot in un file nuovo `docs/ARCHIVIO-CODA-INIZIO-AGOSTO.md`,
   byte per byte, con in testa la riga:
   `> ARCHIVIO — fotografia della coda ai primi di agosto, NON aggiornata. La coda viva è in ROADMAP.md.`
   Al suo posto in ROADMAP lascia UNA riga di richiamo col link al file.
3. `npm run lista` + gate. Se il gate legge qualcosa che non sapevi, il passo
   si ferma e si ripropone (protocollo anti-blocco).

### PASSO 3 — La tavola PRESE mostra solo le prese VIVE
La tavola «PRESE — chi sta lavorando a cosa ADESSO» ha in cima righe del 26/8
marcate `LIBERATA · FUSA` / `LIBERATA · CHIUSA`: sono storia, non prese.
1. Lascia in cima SOLO le prese vive (ZCode 146/247/249/254, Gemella in
   collaudo, Gemello 1 sulla 276, Gemello 2 sulla 275, ecc. — giudica dal
   testo: «PRESA» = vive; «LIBERATA», «CHIUSA», «FUSA» = storia).
2. Sotto la tavola aggiungi una seconda tavola «— Prese chiuse (storia) —»
   e spostaci quelle righe, byte per byte, ordine di data invertito (più
   recenti in alto). NIENTE cancellazioni: la storia resta nel file.
3. `npm run lista` + gate.

### PASSO 4 — Spazzata di stato: il segno giusto su ogni voce viva
Per OGNI voce in CODA_CANONICA (le 113 aperte), controlla che il segno nella
carta dell'ordine e nella riga di dettaglio racconti la verità del testo:
- 🔴 NON INIZIATA → nessun lavoro consegnato nel testo della voce;
- 🟡 PARZIALE/IN LAVORAZIONE → il testo nomina cosa è consegnato e cosa manca;
- chi ha ricevuto ma non è online (es. la nota 264 «in attesa di fusione»)
  resta 🟡 con la nota com'è — NON marcare mai online una voce che non è su
  `origin/main`.
Correggi SOLO i segni contraddetti dal testo (es. 🔴 con consegna descritta →
🟡 con una riga di motivazione). Un commit per gruppo di correzioni omogenee.
⚠️ NON toccare voci chiuse (✅ barrate): sono ricevute, si tocca solo se il
loro testo dichiara un falso verificabile (hash inesistente: controlla con
`git cat-file -t <hash>` PRIMA di scrivere «falso»).

### PASSO 5 — Inventario di ciò che NON hai toccato (solo proposta)
Chiuda il file con un rapporto `docs/RICEVUTA-BONIFICA-ROADMAP-2.md`:
- ciò che hai spostato (passi 2–4) con hash dei commit;
- le sezioni che il gate NON legge e che vorresti archiviare (diario
  «## ✅ … AGOSTO», vecchie tavole di rilascio), con stimato rischio basso/
  medio/alto per ciascuna — **solo elenco, nessuna mossa**: quelle decisioni
  sono di ZCode col benestare di Marco;
- i «PROPOSTO MA NON ESEGUITO» del protocollo anti-blocco;
- l'esito finale del gate (numero esatto).

## CANCELLI FINALI (tutti verdi prima del rapporto)
```
npm run lista
npm run test:roadmap-consistency   # ≥ 1008/1008
npm run typecheck && npm run lint  # intatti: qui si tocca solo documentazione
```
Poi push del ramo e di MARCO il rapporto: hash dei commit + esito gate verbatim.
