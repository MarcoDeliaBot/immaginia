# Voce 119 — Collaudo di Planner e Community dopo la migrazione (15/9)

Incarico 13. Il collaudo gira sul banco migrato (PGlite, migrazioni drizzle
0001 → 0020 applicate all'avvio, più le colonne runtime di `user` del migratore
d'admin) con il server di produzione (`next start`, build di produzione) e il
browser vero. Due metà, divise per ciò che il banco può servire davvero:

- **parte viva** — `e2e/test-collaudo-planner-community-119.mjs`: server vero +
  browser vero; **26/26 verdi**;
- **parte scritta** — `tests/collaudo-scritture-119.mock-test.ts` (idioma 262):
  le stesse rotte montate come in produzione, transazioni vere su PGlite;
  **12/12 verdi**.

## Difetti in cima (tutti d'ambiente, nessuno di prodotto)

1. **[ambiente] Le scritture del Planner e della Community non passano dal
   banco finto.** Tutte (crea, aggiorna, pubblica, copia, preferiti,
   segnalazioni, moderazione, cancella) prendono `getDbTx`
   (`src/db/drizzle-tx.ts`): un Pool neon-serverless su WEBSOCKET. Il banco
   (`scripts/db-locale-finto.mjs`) serve il protocollo HTTP di Neon, non il
   wire protocol: quelle rotte sul banco vivo rispondono **503** (misurato:
   `POST /api/planner-styles` → 503). La UI fa esattamente ciò che promette:
   ricade in locale con il messaggio «Salvato solo su questo dispositivo: il
   cloud non è raggiungibile.» (misurato in CASO 1). In produzione (Neon) il
   WebSocket è reale. Le scritture sono quindi collaudate nella parte scritta,
   dove `getDbTx` cade su PGlite con transazioni vere.
2. **[ambiente, già noto alla casa] Il banco salta le colonne runtime di
   `user`.** Le migrazioni drizzle non portano `handle`, `role`, `bio`, …
   (arrivano in produzione da `admin-migrations`). Senza di esse, **la galleria
   risponde 503 a ogni utente con sessione**: `column u.handle does not exist`
   (misurato; la SQL usa `u."handle"` per autore e ricerca). Cura: aggiungerle
   a mano sul banco (idioma di `e2e/prova-258-semina.mjs`). In produzione non
   tocca: Neon ha le colonne.
3. **[ambiente] `next start` esige `AUTH_TRUST_HOST=true`.** Senza, auth-js
   rifiuta l'host (`UntrustedHost`) e ogni rotta che legge la sessione cade.
   `NEXTAUTH_TRUST_HOST` (il nome v4) non basta. Con `next dev` non si vede.
4. **[metodo] Non accendere `next dev` nella stessa cartella di un server di
   produzione acceso**: lo sviluppo ha ricoperto `.next`, i chunk statici
   rispondevano 400 e le pagine arrivavano senza JavaScript (misurato).
   Ricostruito e riavviato.

## I cinque casi del giro

### CASO 1 — account nuovo, Planner end-to-end (parte viva)

- alice apre il Planner Studio dal dashboard (`data-auth="1"`: la sessione è
  dichiarata alla pagina) ✅
- «Duplica» sul tema Studio crea la bozza e apre l'editor ✅
- con il banco che non fa transazioni, il salvataggio ricade in locale **e lo
  dice** («Salvato solo su questo dispositivo…») ✅
- la bozza locale è uno stile completo (palette, revisione, id) ✅
- seminata nel banco la riga identica alla bozza (la scrittura vera è nella
  parte scritta, passo a), il reload riapre lo stile dal cloud: la scheda c'è ✅

### CASO 2 — la galleria community apre (la correzione 404 della lettera 289, dal vivo)

- `GET /api/planner-styles/gallery` senza sessione → **200** (era 404) ✅
- con sessione → 200: la join dei preferiti (`u.` + tabella preferiti) non
  cade ✅
- la pubblicazione di alice è in lista; bob la vede nel Planner Studio con
  autrice («di Alice 119») e licenza esposta ✅

### CASO 3 — due account veri (parte scritta, passi d–g; parte viva: rollback)

- preferito: 200, contatore 1, riga nella tabella; il doppio tentativo non
  raddoppia (idempotente) ✅
- copia: 201, la copia appartiene a bob e porta
  `sourcePublicationId → P(alice)` (le colonne della 0019); `copyCount` 1 ✅
- bob pubblica la copia: la SUA pubblicazione eredita la provenienza
  (P2 → P1 scritta nel database) ✅
- segnalazione: 200, riga in `social_report`; la ripetuta è dichiarata
  `duplicate:true` ✅
- parte viva: col cloud assente il preferito ottimistico **torna indietro**
  (aria-pressed a false) e il contatore resta 0: niente mezzo preferito ✅

### CASO 4 — PRIVACY (priorità del giro)

Letture (parte viva, server vero):

- bob legge lo stile privato di alice → **404** (il database tace, non un 403
  che confermerebbe l'esistenza) ✅
- anonimo: lettura privata → **401**, elenco → **401**; il dettaglio di una
  pubblicazione resta pubblico → 200 ✅
- la lista di bob non contiente nulla di alice ✅
- lo stile privato resta intatto (revisione invariata) ✅

Scritture (parte scritta, passo i):

- bob RISCRIVE lo stile privato di alice (anche con la revisione giusta) →
  **404**; CANCELLA (anche con la revisione giusta) → **404**; PUBBLICA →
  **404**; la riga resta intatta ✅
- bob non modera → **401** ✅
- copiare una pubblicazione RITIRATA → **404** (la fonte chiusa non dà copie) ✅
- il freno delle segnalazioni è CONDIVISO: dopo il budget (~20/giorno,
  spendendo anche le segnalazioni del passo g) arriva il **429** ✅

### CASO 5 — dati pre-migrazione (righe senza le colonne della 0019)

- il vecchio account ritrova il suo stile: lista 200, provenienza `null`, il
  codice nuovo non cade ✅
- la galleria mostra la pubblicazione vecchia senza 500; il dettaglio 200 con
  provenienza `null` esposta come assenza, non come errore ✅
- nel browser, il vecchio account vede la sua scheda nel Planner Studio ✅

## Cancelli

- `tsc --noEmit` → 0 errori; `eslint` sui due file nuovi → 0.
- coerenza roadmap → **1047/1047**.
- gate orfani → verdi, con registrazione: la card «Prove non dimenticate» di
  `docs/STATO.html` aggiornata **333 → 334** (il gate chiede esplicitamente di
  aggiornare la card) e la prova citata in `package.json`
  (`test:collaudo-planner-community-119`), come per le 333 precedenti.
- migrazioni: **nessun file toccato** (regola 6: nulla da rinumerare).
- la suite unitaria senza flag non raccoglie il `.mock-test.ts` (regola 5).

## Non fatto (dichiarato)

- Le scritture NON sono rilanciate contro il server vivo: sul banco rispondono
  503 prima dei diritti (limite 1 in cima). In produzione il percorso è lo
  stesso codice provato nella parte scritta.
- La moderazione via pannello admin non è collaudata qui: la rotta sì (passo j,
  superuser con cookie di sessione; negativo con bob).
- La parte «tempi su progetto grande» non è di questa voce (voce 120).
