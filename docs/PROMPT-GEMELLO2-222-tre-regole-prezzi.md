# LETTERA D'INCARICO 222 — le tre regole dei prezzi entrano nel codice (voci 100-101-102, tranche 1; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: delle tre regole dettate l'8/8 una sola è nel codice e provata (il rincaro dal
  13° giro). «Il primo prezzo vale una volta sola» NON esiste: chi disdice e riattiva riparte
  da 7,90 (o da 5,90 se restano posti). Il posto fra i 500 è scritto ma ha ZERO prove, e il suo
  contatore ha due difetti misurabili. Il preavviso è calcolato ma nessuna rotta lo restituisce.
- **Cosa si fa**: la fase dovuta come funzione pura con memoria della prima attivazione; prove
  PGlite sul posto atomico e cura del contatore; il preavviso dentro `GET /subscriptions/current`.
- **Chi**: Gemello 2, ramo `gemello2/222-tre-regole-prezzi`, 3 commit.
- **Fatto quando**: le prove nuove sono verdi con controllo positivo e nessuna prova parla con Stripe.
- **Non si tocca**: Stripe vivo, Price ID, cruscotto, prezzi in pagina (voce X03 ⛔ BLOCCATA).

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Le tre regole
> sono di Marco, dettate l'8/8 (ROADMAP righe 1073-1075). Il blocco 4 dell'8/8 ha costruito il
> listino, il programma del rincaro e il posto atomico; la voce 102 ha avuto `preavviso.ts` il 17/8.
> X03 (ROADMAP:1177) è BLOCCATA da Marco: qui si codifica e si prova, non si vende. Ricevuta =
> commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin`: nessun ramo `*prezz*`, `*price*`, `*222*` (misurato il 10/9).
- `docs/`: nessuna LETTERA/PROMPT sulle voci 100-102 (57 file, zero in tema). Se ne trovi uno,
  o un ramo che tocca `src/features/prezzi/` o `posti-promo.ts`: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Regola 100 | ROADMAP:1073 | «12 cicli a 7,90 €, dal tredicesimo 8,90 €… il prezzo iniziale si applica una volta sola per persona — cancellazione, riattivazione, cambio email o cambio di periodicità non lo fanno ripartire» |
| Regola 101 | ROADMAP:1074 | «5,90 €/mese oppure 59 €/anno. Il posto si assegna alla prima attivazione pagata e in modo atomico… il contatore non scende… un posto solo anche cambiando piano… la decide il server» |
| Regola 102 | ROADMAP:1075 | «Almeno 30 giorni prima del primo aumento e prima di ogni rinnovo annuale… mostrato tre volte: al checkout, dentro /account, e nelle email» |
| Otto Price ID | ROADMAP:697 (L4 ✅), :15134 | «presenti: 8, attese: 8» verificato in produzione il 10/8 |
| Listino | `src/features/prezzi/listino.ts:54,61` | `FasePro = primi500 \| primoAnno \| rinnovo`; 590/790/890 e 5900/7900/8900 (`preavviso.ts:32-33`) |
| Rincaro puro | `passaggio-fascia.ts:72-95` | `programmaDopoIlPrimoAnno`: 12 giri mensile, 1 annuale; `null` per primi500/Ultra/rinnovo. 8 prove in `tests/passaggio-fascia.test.ts` |
| Rincaro su Stripe | `src/lib/server/programma-prezzo.ts:49-95` | Subscription Schedule con `end_behavior: "release"`; righe 12-16: «NON È STATA PROVATA CONTRO STRIPE VERO» |
| Fase al checkout | `src/app/api/[[...route]]/subscriptions.ts:398-399` | `const fase = promo?.attiva ? "primi500" : "primoAnno"` — decide SOLO sui posti rimasti. Nessuna memoria di un primo anno già usato: la seconda metà della regola 100 non esiste |
| Storia pagante | `schema.ts:151-166`, `subscriptions.ts:741-760, 1243-1245` | riga `subscription` inserita a `checkout.session.completed`, alla disdetta `status:"canceled"` (non cancellata); `createdAt` = prima attivazione pagata. `userId` NON unico |
| Posto atomico | `src/lib/server/posti-promo.ts:60-86, 106-110` | `INSERT … ON CONFLICT ("userId") DO NOTHING RETURNING`; `postiOccupati` = `MAX("numero")`. Tabella da v42 `admin-migrations.ts:1552-1560` (`serial PRIMARY KEY`, `userId UNIQUE`) |
| Prove del posto | `tests/` | **zero**: `grep assegnaPosto\|postiOccupati -- tests` = 0 righe |
| Difetto A del contatore | `posti-promo.ts:60-70` | in Postgres `ON CONFLICT DO NOTHING` consuma comunque il `nextval`: una riconsegna del webhook per lo stesso utente lascia un buco, e `MAX` conta il buco come posto preso |
| Difetto B del contatore | `posti-promo.ts:101-104` | il commento dice «il massimo di una sequenza non torna indietro»: falso, `MAX("numero")` è sulle RIGHE e scende se si cancella l'ultima |
| Preavviso puro | `src/features/prezzi/preavviso.ts:40-56` | `aumentoInArrivo`, `preavvisoAumento` (17/8), 6 prove. **Zero chiamanti in `src`** |
| Dove aggancia | `subscriptions.ts:88-136` | `GET /current` restituisce `...subscription` + `permessiAbbonamento(stato)`: il posto naturale del preavviso |
| Email d'ordine | `subscriptions.ts:939, 998` | `prezzoDopoUnAnno` già nella conferma d'ordine: «al checkout» c'è; «/account» e «30 giorni prima» no (cron: solo `cestino` e `storage`, `vercel.json:3-12`) |
| Idioma PGlite | `tests/migra-db-194.test.ts:8,30` | `import { PGlite } from '@electric-sql/pglite'`, `new PGlite()`, `db.query(sql, params)` |
| Idioma `exec` iniettabile | `src/lib/server/abbonamento.ts:103-105` | `exec: (q: SQL) => Promise<unknown> = (q) => db.execute(q)` |

## 2. La cura (in ordine, con i nomi dei file)
1. **Regola 100 — `src/features/prezzi/fase-dovuta.ts` (puro, nuovo).**
   `faseDovuta({ postiRimasti, periodicita, primaAttivazione: Date | null, adesso }) →
   { fase: FasePro; giriRimasti?: number }`. Senza storia: `postiRimasti > 0 ? primi500 : primoAnno`
   (com'è oggi). Con storia: l'orologio dei 12 mesi parte dalla prima attivazione e NON riparte —
   mensile entro i 12 mesi → `primoAnno` con `giriRimasti = 12 − mesi trascorsi` (minimo 1);
   annuale con storia → `rinnovo` (un giro annuale al prezzo iniziale sfonderebbe i 12 mesi);
   oltre i 12 mesi → `rinnovo`. **D1 (da confermare da ZCode)**: un ex-primi500 che torna paga il
   prezzo del momento, non 5,90: la 101 dice «bloccato finché l'abbonamento non si interrompe».
2. **La memoria — `src/lib/server/prima-attivazione.ts` (nuovo).**
   `primaAttivazionePagata(userId, customerId | null, exec = db.execute)` →
   `SELECT MIN("createdAt") FROM "subscription" WHERE "userId" = $1 OR "customerId" = $2` → `Date | null`.
   Su errore RILANCIA: il checkout risponde 503 come già fa per il consenso (`subscriptions.ts:402`,
   «SI RIFIUTA, NON SI RIPIEGA»). Un account nuovo è una persona nuova per il codice: l'impronta
   della carta è materia di Stripe e di X03, non di questa lettera. **D2**.
3. **Aggancio al checkout** — `subscriptions.ts:398-399`: la fase esce da `faseDovuta`; `giriRimasti`
   entra in `nostriDati` come stringa (`:462-470`, i metadata sono stringhe). Nel webhook (`:820-831`)
   `programmaIlRincaro(subscription.id, fasciaComprata, giriRimasti)` → `passaggio-fascia.ts`
   accetta un terzo parametro opzionale `giri` (default `giriPerUnAnno`). `programma-prezzo.ts`
   non cambia: legge già `programma.fasi[0].giri`.
4. **Regola 101 — `posti-promo.ts`**: `exec` iniettabile su `assegnaPosto` e `postiOccupati`, come
   `segnaBetaStorica`. Poi la prova PGlite (§3.2) decide la cura del contatore: lettura del posto
   PRIMA dell'insert (il conflitto resta la serratura per la corsa vera) e conteggio `COUNT(*)`
   con divieto di `DELETE` reso prova statica (`grep 'DELETE FROM "posto_promo"' -- src` = 0).
   Riscrivi il commento 101-104: deve dire il meccanismo vero. **D3 (da confermare)**.
5. **Regola 102 — `preavviso.ts`**: `preavvisoDellaRiga(env, riga, adesso)` (puro) che da
   `fasciaDaPriceIdIn(env, riga.priceId)` (`listino-prezzi.ts:131`) e `riga.currentPeriodEnd`
   restituisce `PreavvisoAumento | null`. `GET /current` (`subscriptions.ts:130-135`) aggiunge
   `preavviso` a `data`. Il testo in Account e l'email dei 30 giorni sono la tranche 2.

Fuori territorio: Stripe vivo, Price ID, cruscotto, `_landing.html` («4,90 a vita», voce 76),
il testo di `/account` (Gemello 1), il cron dell'email (decisione di Marco sul testo), gli sconti
premio (`:329`). Nessuna chiave i18n. Nessuna migrazione: la memoria legge una tabella che esiste.

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/fase-dovuta-222.test.ts`** (pura, ≥ 7 casi): senza storia con/senza posti; mensile a
   3 mesi → `primoAnno`, `giriRimasti: 9`; mensile a 11 mesi e 20 giorni → `giriRimasti: 1`;
   annuale con storia → `rinnovo`; mensile a 13 mesi → `rinnovo`; cambio email = stesso `userId`
   → stessa risposta. **Controllo positivo**: passando `primaAttivazione: null` con storia vera la
   prova arrossisce. In `passaggio-fascia.test.ts` +2 casi: `giri = 9` → prima fase da 9; default 12/1.
2. **`tests/posti-promo-222.test.ts`** (PGlite): DDL di v42 copiata letterale + asserzione che
   `admin-migrations.ts` contiene ancora `serial PRIMARY KEY` e `"userId" text NOT NULL UNIQUE`.
   Casi: A e B → 1 e 2; A ripetuto → stesso numero, `nuovo:false`; A, A(riconsegna), B →
   `postiOccupati() === 2` (oggi 3: **è il rosso che guida la cura**); due insert dello stesso
   utente in `Promise.all` → un solo numero; A disdice (nessuna riga tocca `posto_promo`) → resta 2.
   **Controllo positivo**: rimettendo `MAX("numero")` il caso della riconsegna arrossisce.
3. **`tests/preavviso-current-222.test.ts`** (pura): riga `primoAnno` mensile a 20 giorni dalla
   fine → `dovuto: true`, prezzo 890; `primi500` → `null`; `rinnovo` → `null`; `priceId` di tipo
   `prod_` (righe vecchie, `subscriptions.ts:749-754`) → `null` senza lanciare. Più una prova
   strutturale: il sorgente di `/current` contiene `preavvisoDellaRiga` (idioma della 181).
4. Non regressione: `passaggio-fascia` 8/8, `preavviso` 6/6, `listino-prezzi` 12/12,
   `stripe-idempotenza` 7/7, `prezzi-verita` 7/7 restano verdi.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Nessuna chiave i18n → `test:i18n` non serve. Nessuna e2e toccata. Mai `DATABASE_URL` vero, mai
chiavi Stripe, mai `drizzle-kit push`. Sul box git si lancia come utente immaginia —
`sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit (100 → 101 → 102) con: le righe cambiate per file, l'esito delle prove col numero e il
controllo positivo di ciascuna, il numero che `postiOccupati` dava PRIMA della cura nel caso della
riconsegna, i cancelli con l'uscita, e ciò che non hai fatto. Condizioni di arresto: se la riga
`subscription` viene cancellata da qualche parte (`grep delete(subscriptions)` ≠ 0) la memoria non
regge, fermati e scrivilo; se `ON CONFLICT` in PGlite NON consuma il `nextval`, dichiaralo con la
prova e lascia `MAX`: l'arresto con la misura è una consegna.
