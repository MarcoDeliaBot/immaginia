# MISURA 410 — DAL CONTARE I PEZZI AL CONTARE IL DENARO
*Tranche 0 (lettera 410, 16/9). Zero codice. Ramo `gemello2/410-misura-crediti`, main `2deb813c`.*

---

## ⚠️ ARRESTO PARZIALE — LETTERE PRIMA DI TUTTO

La lettera dice: *«se `usate` è usato anche per qualcosa che **non** è la quota
AI, fermati e dillo»*. **Trovato**: `src/app/api/[[...route]]/musica.ts:86` usa
un campo `usate` per la **quota delle canzoni** (`error: "quota-canzoni"`,
limiti `canzoniMese` in `listino.ts:111-118` — 0 ovunque oggi). Stesso **nome**,
sottosistema **diverso**: le canzoni non toccano `consumo_ai` (che registra solo
`OperazioneAi`, `quota.ts:32-52`), hanno tabelle e regole loro.

**Il piano dei crediti AI sopravvive** (la migrazione tocca solo il sottosistema
AI), ma la collisione di nomi impone una regola: la cura dei crediti non deve
nemmeno sfiorare il percorso canzoni (`musica.ts`, `motore.ts`,
`conferma-ordine.ts`). Se per te la collisione è bloccante, il piano si rivede —
la misura sotto resta valida comunque.

---

## 1. LA CATENA COMPLETA — dal gesto al numero che decide

Gesto: l'utente chiama una rotta AI (es. `POST /api/ai`, «generate-image»).

1. **`ai.ts:277`** (e 379, 592, 867, 904, 934, 963 — **sette** chiamate, non
   quattro come nella lettera: main è cresciuto) —
   `tettoGlobaleRaggiunto(utenteId)` → `lib/server/tetto-ai.ts:138`.
2. **`tetto-ai.ts:92`** `statoTetto(userId)` → legge piano e consumo in
   parallelo (`:19`): `tettoDi(piano, userId)` **e** `usateDi(userId)`
   (`tetto-ai.ts:45`, default = `consumoDelMese`).
3. **`tettoDi`** → `quota-persona.ts:116` `tettoAiDi(userId, piano)` — base
   `aiMese` del piano + override Admin (voce 161/269).
4. **`usateDi`** → `consumo-ai.ts:38` `consumoDelMese(userId)` →
   **`SELECT COALESCE(SUM("n"),0)`** da `consumo_ai` dove `mese` = mese UTC
   (`consumo-ai.ts:44-45`). **Somma dei pezzi, il tipo non pesa.**
5. **`features/ai/tetto.ts:93`** `decidiTetto(usate, tetto)` →
   `usate >= tetto ? "gratuito" : "premium"` — il confronto da cambiare.
6. Poi, **prima** della chiamata al modello: `bloccoQuota(c, operazione)`
   (`lib/server/blocco-quota.ts`, delegata da `quotaEsaurita` in
   `ai.ts:103`) → `statoQuota` (`quota.ts:87`) e `statoQuotaGiorno` → il 429
   con `usate/quota/sbloccaAlle`. Le nove rotte fal montano `bloccoQuota`
   (`outpaint.ts`, `segmenta.ts`, `ingrandisci.ts`, `livelli.ts`,
   `ricostruisci.ts`, `vettoriale.ts`, `voce.ts`, `genera-da-schizzo.ts`,
   `canvas-ai.ts`).
7. Operazione riuscita → **`segnaConsumo(userId, operazione)`**
   (`consumo-ai.ts:63`): due upsert `n = n + 1` — `consumo_ai` (mese) e
   `consumo_ai_giorno` (giorno, voce 162).
8. UI: `/api/quota-ai` → `statoQuota` → la card dell'account
   (`quota-ai-card.tsx:43`).

**In variante**: `eseguiConTetto` (`tetto-ai.ts:45`) incapsula 4-7 per chi usa
il motore a due motori (premium → ripiego gratuito).

## 2. I PUNTI ESATTI DA CAMBIARE (usate = chiamate → usate = crediti)

| # | File:riga | Cosa c'è ora | Cosa ci sarebbe |
|---|---|---|---|
| 1 | `features/ai/tetto.ts:93` | `decidiTetto(usate, tetto)` confronta **chiamate** | stessa forma, confronta **crediti consumati** col tetto in crediti |
| 2 | `features/ai/tetto.ts:101-113` | `costoStimatoEuro(uso)`: Σ costo_euro × n (4 decimali) | `creditiDi(uso)`: Σ **crediti(op) × n** — tabella pesi derivata da `COSTI_STIMATI_EURO` (§ tavola al fondo) |
| 3 | `lib/server/consumo-ai.ts:38-47` | `SELECT SUM("n")` — totale piatto | `SELECT SUM(n × peso(op))` — CASE con i pesi, o join alla tavola pesi; **la riga di consumo non cambia** |
| 4 | `lib/server/consumo-ai.ts:63-88` | upsert `n+1` per (user, mese, operazione) | **nessun cambio** — il peso si applica in lettura (v. §4) |
| 5 | `features/ai/quota.ts:87+` | `statoQuota` restituisce `usate/restanti` come chiamate | riceve crediti; `restanti = tettoCrediti − crediti` |
| 6 | `features/prezzi/listino.ts:111-118` | `aiMese: 40 / 400 / 1200` (chiamate) | stessi campi con **significato crediti** — i NUMERI li decidi tu (non proposti qui); il naming (`aiMese` → `aiCreditiMese`?) tocca l'Admin `limiti-piani` |
| 7 | `lib/server/tetto-ai.ts:45` | `usateDi = consumoDelMese` | `usateDi = consumoCreditiMese` (il nome del campo è interno) |
| 8 | rotte: 7× `ai.ts` + 9× `bloccoQuota` | payload 429 con `usate` | **nessun cambio di firma**: cambia il valore che arriva |
| 9 | `quota-ai-card.tsx:43` | «ne hai usate N di X» | «hai usato N crediti di X» (v. §5) |

Il giorno (`consumo_ai_giorno`, `quota.ts` `statoQuotaGiorno`) segue il mese:
stesso peso, finestra diversa.

## 3. COSA SI ROMPE — i test che contano chiamate

**21 file di prova contengono `usate`** (`grep -rl "usate" tests/`). I
confronti diretti con il conteggio di chiamate:

- `tests/tetto-ai.test.ts` — il banco `deps(tetto, usate)` (:68) e gli esiti
  100/100 → gratuito;
- `tests/tetto-collegato-120.test.ts` — `usate: 100, tetto: 100` → gratuito,
  `usate: 101` → idem (:35-38);
- `tests/blocco-quota-259.test.ts` — le letture 5/5, 40/40, 999/999 per le nove
  rotte (il muro unico);
- `tests/quota-ai.test.ts` — lo stato e la barra;
- `tests/limiti-piani-269.test.ts:52` — `effettivi.ultra.aiMese === 1200`;
- `tests/limiti-piani.test.ts:23-35` — la validazione Admin di `aiMese`;
- `tests/capacita.test.ts:77-80` — `BACINO_AI_GRATUITO + QUOTE.*.aiMese`;
- `tests/rate-limit-tetto-166.test.ts`, `tests/admin-consumi-155.test.ts`,
  `tests/admin-quota-persona-218.test.ts` — tetti, consumi, override;
- le rotte con consumi finti: `outpaint-route.test.ts`,
  `outpaint-replicate-401.test.ts`, `segmenta-route.test.ts`,
  `ingrandisci-route-147.test.ts`, `livelli-rotta-340.test.ts`,
  `voce-rotta-149.test.ts`, `vettoriale-rotta-150.test.ts`,
  `vettoriale-335.test.ts`, `canvas-ai-rotta-387.test.ts`,
  `traduzione-freno-286.mock-test.ts` — il finto `letturaQuota`/`usateDi`
  restituisce numeri che con i crediti restano validi come forma ma vanno
  riletti (un «100» sarà 100 crediti, non 100 chiamate).

Stima onesta: **~21 file toccati**, di cui una decina con asserzioni numeriche
da rileggere una a una. Non è un incendio: la forma delle prove (banco con
`usateDi`/`letturaQuota` finti) regge — cambia il significato dei numeri.

## 4. SERVE UNA MIGRAZIONE? **No.** Dimostrazione

`consumo_ai` tiene già **(userId, mese, operazione, n)** — il tipo
dell'operazione c'è, il conto per tipo c'è. I crediti sono una **funzione pura
delle righe esistenti**: `crediti(op) = ceil(COSTI_STIMATI_EURO[op] / 0,015)`,
e `tetto.ts:97-99` dichiara già esattamente questo principio (*«il contatore
tiene le operazioni per tipo: il costo è una derivazione — nessuna migrazione,
nessun numero scritto due volte»*). `costoStimatoEuro` (:101) è la prova che la
derivazione funziona.

**Un avviso onesto**: i pesi derivati dal listino **vivo** ricalcolano
retroattivamente il mese corrente se una stima cambia (il prezzo fal lo fa —
già successo alla 119). Se vuoi pesi congelati per il mese in corso, serve una
tavola pesi versionata — una costante pura, **non** una migrazione database.

## 5. COSA VIDE L'UTENTE — le scritte da cambiare

- **Chiavi i18n** (×36 dizionari ciascuna = **180 stringhe**):
  - `ai.muro.mese` — «Hai finito la quota AI del mese: **{usate} di {quota}**…»
    (`it.ts:3275`);
  - `ai.muro.giorno` — «Per oggi hai usato le **{quota} operazioni AI**…»
    (`it.ts:3276`);
  - `ai.expand.quotaEsaurita` — «…{usate} di {quota}» (`it.ts:582`);
  - `ai.expand.restanti` — «Puoi ancora espandere **{n} immagini**…»
    (`it.ts:581`);
  - `video.voce.quota` — «Hai finito la quota AI del mese» (`it.ts:3258`).
- **Fuori i18n (scoperta)**: `quota-ai-card.tsx:43-65` ha il testo
  **hard-coded in italiano** — «Questo mese ne hai usate **N** di **X**»,
  «Le operazioni di questo mese sono finite…». Conta come **2-3 scritte** da
  cambiare (e sarebbe il caso di portarle a i18n mentre si toccano).

## 6. IL CONTO — 1 credito = 0,015 €, arrotondando **per eccesso**

| Operazione | Costo stimato € (`tetto.ts`) | Crediti (ceil) |
|---|---|---|
| `vettoriale` | 0,08 | **6** |
| `outpaint` | 0,05 | **4** |
| `livelli` | 0,06 | **4** |
| `voce` | 0,04 | **3** |
| `schizzo` | 0,03 | **2** |
| `remove-bg` | 0,02 | **2** |
| `generate-image` | 0,015 | **1** |
| `magic-eraser` | 0,015 | **1** |
| `ingrandisci` | 0,01 | **1** |
| `segmenta` | 0,0008 | **1** ⚠️ |
| `trascrivi-audio` | 0 | **0** |
| `traduzione-immagine` | 0 | **0** |
| `canvas-ai` | 0 | **0** |

Due note che spettano a te, non proposte qui:
- `segmenta` costa 0,0008 € ma col ceil paga 1 credito (0,015 €): una
  sovrastima di ~19×. Il «per eccesso» sulla chiamata più economica è quello
  che distorce di più.
- Le tre operazioni a costo zero Consumano **0 crediti**: illimitate? O minimo
  1? La tavola lo mostra; la scelta è della quota, quindi tua.

*(Contesto dai numeri veri di produzione, commit `2deb813c`: 2 utenti,
0,26 € a settembre, 0,71 € ad agosto — la tavola sopra, sui dati di oggi, muove
pochi crediti.)*

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
