# LETTERA D'INCARICO 271 — la coda di moderazione senza email, ordinata per età, col tempo promesso (voce 163, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: le segnalazioni finiscono in ticket e commenti segnalati che solo admin e
  superuser vedono, con l'email dell'autore accanto; nessuno sa da quante ore aspettano, e il
  tempo di risposta deciso il 17/8 («rispondiamo la mattina») non è scritto da nessuna parte.
- **Cosa si fa**: un lettore della coda senza email, dal più vecchio, con «in attesa da N ore»
  e l'avviso quando supera il tempo promesso; una rotta per moderatore/revisore; la sezione
  nella console Admin. Niente email, niente trigger, niente cron: si calcola alla lettura.
- **Chi**: Gemello 2, ramo `gemello2/271-coda-moderazione`, 3 commit.
- **Fatto quando**: `GET /api/moderazione-coda` da revisore dà le righe in ordine di età senza
  nessuna chiave `email`; in `/admin` una riga di 26 ore porta l'avviso, una di 2 ore no.
- **Non si tocca**: `moderation_action` (append-only), `ruoloApreIlPannello`, i registri,
  `package.json`, i 36 dizionari (il testo del tempo è di Gemello 1).

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La 219 (fusa
> l'11/9, changelog `ed842de99`) ha lasciato fuori, parole sue (`docs/PROMPT-GEMELLO2-219:69-72`):
> «la coda per moderatore/revisore senza email né fatturazione (tranche 2: serve un disegno
> della vista); il tempo di reazione notturno in `social.safety.reportDesc` (36 lingue →
> Gemello 1); un trigger DB». Marco 17/8: «Al momento rispondiamo la mattina», e il tempo «è
> scritto dove l'utente lo legge PRIMA di segnalare»; il revisore «non vede l'email né i dati
> di fatturazione dell'autore». Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git grep -n -E "moderazione-coda|codaModerazione|TEMPO_PROMESSO" origin/main -- src`: oggi
  0 righe. Se ne trovi, qualcuno è passato prima: fermati e scrivilo.
- La 360 della CODA (Gemello 2, voce 298: «le segnalazioni visibili in console Admin») tocca la
  stessa console: `git log origin/main --grep="360"`; se è fusa, la tua sezione la ingloba
  (una lista sola, la tua, con l'età), non ne aggiungi una seconda.
- Rami su origin: `gemello2/219-*`, `gemello2/220-*`, `gemello2/319-*`: 0 commit non fusi.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| I ruoli | `src/lib/server/admin-auth.ts:221,233-234,237-238` | `RUOLI_MODERAZIONE`, `ruoloModeraContenuti` (moderatore, revisore), `ruoloDecideIRicorsi` (revisore) |
| Chi apre il pannello | `admin-auth.ts:65-66` | solo admin e superuser: moderatore/revisore **non entrano** in `/admin` né nelle rotte dietro `allow(c)` |
| L'unica rotta dei moderatori | `src/app/api/[[...route]]/moderazione-ricorso.ts:61-69,195` | fabbrica `creaRottaModerazioneRicorso(dip)` con `chiSono` iniettato; montata in `route.ts:158` |
| La coda delle segnalazioni | `src/lib/server/social-segnalazioni.ts:51-76` | `registraSegnalazione` apre un `ticket` con `category 'segnalazione'`, `status 'aperto'`, `priority 'alta'` |
| Il ticket | `src/db/schema.ts:184-211` | `email` (189), `createdAt`/`updatedAt` (207-208), indice `ticket_queue_idx (status, priority, updatedAt)` (211) |
| Come la legge l'admin | `src/lib/server/admin-ticket-letture.ts:52-56`, `admin.ts:544-548` | `SELECT t.*, u."name", u."email" AS "userEmail"`: **l'email viaggia**; dietro `allow(c)` |
| I commenti segnalati | `src/lib/server/admin-segnalazioni.ts:22-39`, `admin.ts:509` | `ORDER BY "reportCount" DESC, "lastReportAt" DESC`: per peso, **non per età**; dietro `allow(c)` |
| La coda antifrode | `src/lib/server/abuse-queue.ts:67-70,162` | `u."email"` nella SELECT e nell'uscita |
| La console | `src/app/admin/page.tsx:626-629` | sotto `mostra("moderazione")`: `AdminProposte` e `AdminAbuseConsole` (364 righe; `entry.name ?? entry.email` a 255) |
| Il tempo promesso | `src/lib/i18n/it.ts:1225`, `src/features/social/report-dialog.tsx:91` | «La segnalazione è privata e verrà esaminata dal team di Immaginia.»: **nessun tempo**; nessuna costante nel codice |
| Il registro | `src/lib/server/moderazione.ts:125-133,190-191`; `tests/moderazione-ruoli-319.test.ts:154-158` | append-only provato sul sorgente; resta così |
| Gli idiomi delle prove | `tests/moderazione-ruoli-319.test.ts:59`, `tests/moderazione-propostoda-219.test.ts:4,18`, `e2e/test-abuse-console.mjs:82-87,135-139` | `chiSono` finto sulla fabbrica; PGlite col DDL; `page.route` + entrata in `/admin` con la chiave |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la regola pura.** `src/features/moderazione/tempo-promesso.ts` (niente import
   dal server): `TEMPO_PROMESSO_ORE = 24` (D1: «rispondiamo la mattina» = entro 24 ore; da
   confermare da ZCode/Marco), `attesaDi(createdAt, adesso) → { ore, inRitardo }` (in ritardo
   da `>= TEMPO_PROMESSO_ORE`), `ordinaPerEta(righe)` (dal più vecchio). Gemello 1 leggerà la
   stessa costante per il testo in 36 lingue: qui non si tocca nessun dizionario.
2. **Commit 2 — il lettore e la rotta.** `src/lib/server/coda-moderazione.ts`:
   `codaModerazione(dip = { query })` legge i `ticket` con `category = 'segnalazione' AND
   status = 'aperto'` e i `comment_report` raggruppati per commento (`admin-segnalazioni.ts:26-37`
   come modello), e torna righe `{ id, tipo: "segnalazione" | "commento", oggetto, motivo,
   createdAt, attesaOre, inRitardo }` — **mai** `email`, mai `userId` dell'autore né di chi ha
   segnalato (riga 163: l'utente non sa chi lo ha segnalato; il revisore non vede l'email).
   Solo SELECT. `src/app/api/[[...route]]/moderazione-coda.ts`: fabbrica
   `creaRottaModerazioneCoda({ chiSono, coda })` (specchio di `moderazione-ricorso.ts:61-69`),
   `GET /` → 401 senza sessione, 403 se `!ruoloModeraContenuti(ruolo) && !ruoloApreIlPannello(ruolo)`,
   200 con `{ ok, tempoPromessoOre, inRitardo: n, righe }`, `Cache-Control: no-store`.
   Montata in `route.ts` dopo la 158: `.route("/moderazione-coda", moderazioneCoda)`.
3. **Commit 3 — la sezione in console.** `src/app/admin/admin-coda-moderazione.tsx` (client,
   ≤120 righe), montata in `page.tsx:626` **sopra** `AdminProposte` sotto `mostra("moderazione")`
   (il commento 622-625: «una cosa in attesa sta sopra»). Legge `/api/moderazione-coda` con la
   sessione; titolo «Coda di moderazione — N in attesa, M oltre le 24 ore»; righe dal più
   vecchio con «in attesa da N ore»; le righe in ritardo portano `role="alert"` e la classe
   di avviso già in uso nella console (`tono="attesa"`, `admin-abuse-console.tsx:186`). Testi in
   italiano fisso come le altre sezioni Admin: nessuna chiave i18n.

Fuori territorio: il testo del tempo promesso in `reportDesc` e nel modulo (36 lingue: Gemello
1, stessa voce, legge `TEMPO_PROMESSO_ORE`); email, notifiche, cron; il trigger che rifiuta
UPDATE/DELETE nel database (tranche 3, migrazione); una pagina `/moderazione` per chi non apre
il pannello (D2: tranche 3 — oggi il moderatore ha la rotta, non una vista); le azioni sui
commenti per i moderatori (`/admin/reports` resta dell'admin).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/coda-moderazione-271.test.ts`: `attesaDi` a 23 h non è in ritardo, a 24 h
   e a 26 h sì; `ordinaPerEta` mette 30 h prima di 26 h prima di 2 h. **Controllo positivo**:
   inverti l'ordine → rosso.
2. **PGlite** (idioma 219:4,18): `ticket` e `comment_report` minimi; 3 ticket aperti a −30 h,
   −26 h, −2 h, uno `chiuso` a −40 h, 1 commento con 2 segnalazioni a −25 h: il lettore torna 4
   righe, ordine 30/26/25/2, `inRitardo` = 3, il chiuso assente; `JSON.stringify(righe)` non
   contiene la stringa `email`. Controllo positivo: aggiungi `u."email"` alla SELECT → rosso.
3. **La rotta** (idioma 319:59): `chiSono` finto — `user` → 403; `moderatore`, `revisore`,
   `admin`, `superuser` → 200 con `tempoPromessoOre: 24`; nessuna sessione → 401.
   Controllo positivo: togli il ramo 403 → rosso.
4. **Strutturale**: `coda-moderazione.ts` non contiene `"email"`, `UPDATE`, `DELETE`, `INSERT`;
   `page.tsx` monta `AdminCodaModerazione` dentro `mostra("moderazione")` prima di `AdminProposte`.
5. **In browser** `e2e/smoke-coda-moderazione-271.mjs` (idioma `e2e/test-abuse-console.mjs`:
   entrata con la chiave 135-139, `page.route` finge `/api/moderazione-coda` con 3 righe di
   cui 2 in ritardo): l'avviso è visibile su 2 righe, l'ordine è quello del finto; 1440 e 390 px,
   nei due temi, schermate allegate. Controllo positivo: finto con 0 in ritardo → nessun
   `role="alert"`, e la prova che lo pretende arrossisce.
6. **Non regressione**: `moderazione-ruoli-319.test.ts`, `moderazione-ruoli-219.test.ts`,
   `moderazione-propostoda-219.test.ts`, `social-messages-segnala-220.test.ts`,
   `e2e/test-abuse-console.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
node e2e/smoke-coda-moderazione-271.mjs
```
Nessuna chiave i18n. Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit con: le righe cambiate per file; l'esito delle prove col numero e i quattro
controlli positivi; le quattro schermate; l'uscita dei cancelli; la risposta JSON vera della
rotta (3 righe) incollata, per far vedere che `email` non c'è. Se scopri che la sessione non
arriva alla rotta dal pannello (la console usa la chiave `x-admin-key`, non il cookie), fermati
e scrivilo con la misura: l'arresto con la misura è una consegna. Condizioni di arresto: una
coda per moderatori già in main; la 360 fusa con una lista che porta l'email (allora si cura
lì, non si duplica); `TEMPO_PROMESSO_ORE` deciso diversamente da Marco.
