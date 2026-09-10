# LETTERA D'INCARICO 226 — voce 122, tranche 1: la Community a due account veri, rotte e sessioni vere, su PGlite (esecutore: Gemello 2)

## IN BREVE (per Marco)
- **Problema**: la voce 122 dice che resta «l'E2E con database e due account reali per ownership,
  conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin». La MISURA-172 (5/9) l'ha
  fermato: «vuole un ramo Neon». Falso oggi: dal 26/8 la casa ha un Postgres vero (PGlite) dietro
  il protocollo Neon, e la prova 289 lo usa già con le migrazioni Admin. Neon non serve.
- **Cosa si fa**: UNA prova, `tests/community-due-account-226.test.ts`: app Hono vera, due
  cookie firmati come li firma il prodotto, database PGlite migrato dal bootstrap. L'autore
  pubblica, il visitatore vede, preferisce, copia; ownership e 409 misurati sulle rotte vere.
- **Chi**: Gemello 2, ramo `gemello2/226-community-due-account`, 1-2 commit.
- **Fatto quando**: la prova è verde dentro `npm run test:unit`, con controllo positivo, sotto
  20 s; della voce 122 resta solo «il confronto raster permanente nel gate».
- **Non si tocca**: `package.json`, registri, `e2e/test-community-125.mjs`,
  `e2e/test-planner-community-db.ts`, `e2e/suite-groups.mjs`. Zero servizi a pagamento.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Nasce dalla
> riga 122 (Marco, 12/8) e dalla MISURA-172 (`docs/MISURA-172-community-autenticata.md`, 5/9),
> che ha contato sei livelli di prova esistenti e un buco solo. Questa lettera chiude quel buco
> senza infrastruttura nuova. Ricevuta = commit spinto. Mai su main. Registri e `package.json`
> non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Leggi `docs/MISURA-172-community-autenticata.md` per intero (101 righe): §1.5 e §1.6 sono i
  due pezzi che questa prova salda; §3 è il buco.
- Rami su origin che toccano la zona: `claude/172-community-misura` e
  `claude/122-cinque-fusioni-ripulite` esistono ma sono a **0 commit** davanti a `origin/main`
  (misurato con `git log origin/main..<ramo>`: vuoto). Nessun lavoro in attesa.
- Ricontrolla: `ls-remote --heads origin | grep -E "122|172|226|community"` e
  `ls-tree --name-only origin/main tests | grep -i "due-account"`. Se qualcuno l'ha già scritta,
  fermati e scrivilo.
- Ramo `gemello2/194-migratore-t2` (non fuso): rende `runAdminMigrations` «governato» quando nel
  DB esistono i marker di adozione. Su un PGlite vuoto non esistono: oggi il bootstrap gira.
  Se al tuo Passo 0 la T2 è fusa e il bootstrap rifiuta, vedi §2.6.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la voce | `ROADMAP.md:1096` | «Restano il confronto raster permanente nel gate e soprattutto l'E2E con database e due account reali per ownership, conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin» |
| browser autenticato | `e2e/test-community-125.mjs:461-472, 606-609` | cookie firmato con `encode` + `AUTH_SECRET`, ma `/api/auth/session`, `/api/users/me`, `/api/planner-styles/**` sono FINTE |
| database vero | `e2e/test-planner-community-db.ts:1-70` | Postgres podman (`pg125`) ma parla al GATEWAY: niente rotte, niente sessioni; e `package.json:29` non lo mette in `check` |
| rotte con sessione | `tests/planner-community-125.test.ts:61-75, 924-935` | Hono vera + `initAuthConfig({secret, providers:[], session:{strategy:"jwt"}})` + `cookieDiSessione(userId)` — su banco finto |
| il banco che manca alla 172 | `scripts/db-locale-finto.mjs:1-42, 125` | PGlite dietro l'endpoint HTTP di Neon, `--porta=N`, applica `drizzle/*.sql` all'avvio, stampa «database finto pronto» |
| il gancio | `src/db/drizzle.ts` (blocco «IL BANCO DI PROVA LOCALE») | `if (process.env.DB_LOCALE_FINTO) neonConfig.fetchEndpoint = …` — letto al caricamento del modulo |
| l'idioma | `tests/premi-corsa-289.mock-test.ts:101-105` | `DATABASE_URL` finta + `DB_LOCALE_FINTO` PRIMA dell'import dinamico, poi `runAdminMigrations()` |
| «dopo le migrazioni Admin» | `src/lib/server/admin-migrations.ts` | 4 × `CREATE TABLE IF NOT EXISTS "planner_style…"`: le tabelle della Community nascono dal bootstrap |
| le rotte | `src/app/api/[[...route]]/planner-styles.ts:288, 314, 399, 411, 518, 207, 665` | GET/POST `/`, GET/PATCH `/:id` (409 `revision-conflict` a 426/452/512, `published-style` a 510), POST `/:id/publish`, POST `/gallery/:publicationId/copy`, `.route("/gallery", createPlannerCommunityApp())` |
| la community | `src/app/api/[[...route]]/planner-community.ts:69-139` | GET `/`, GET `/:publicationId`, POST/DELETE `/:publicationId/favorite`, POST `/:publicationId/report`; le rotte di moderazione stanno oltre la riga 139 (non lette: misurale) |
| dove gira | `scripts/prove-unita.mjs:69-70` | raccoglie ogni `tests/*.test.ts`: la prova entra in `test:unit` senza `package.json` |
| le suite | `e2e/suite-groups.mjs:60` | `test:e2e:community` in un gruppo solo; `tests/planner-community-ui-125.test.ts:979` lo pretende: non toccare |

## 2. La cura (una prova, con i nomi dei file)
1. **`tests/community-due-account-226.test.ts`**, `before`: trova una porta libera (apri un server
   su `0`, leggi la porta, chiudi); `spawn("node", ["scripts/db-locale-finto.mjs", "--porta=N"])`
   e aspetta la riga «database finto pronto» sullo stdout (idioma `e2e/test-ritiro-anteprime.mjs:60-110`);
   `after`: uccidi SOLO quel PID (mai per pattern: macchina condivisa). Poi
   `process.env.DATABASE_URL = "postgresql://finto:finto@127.0.0.1:5432/finto"`,
   `process.env.DB_LOCALE_FINTO = "http://127.0.0.1:N/sql"`, `AUTH_SECRET` finto — TUTTI prima
   del primo `await import(...)` di qualunque modulo che tocchi `@/db/drizzle`.
2. `const migr = await import("../src/lib/server/admin-migrations"); await migr.runAdminMigrations();`
   poi `plannerStylesApp` con import dinamico e l'app come `tests/planner-community-125.test.ts:924-935`
   (`initAuthConfig` con lo stesso `SEGRETO` dei cookie). Semina due righe in `"user"` (idioma
   `seminaAutore`, `e2e/test-planner-community-db.ts:44-49`): `autore-226`, `visitatore-226`.
3. Due cookie con `cookieDiSessione(userId)` copiata da `tests/planner-community-125.test.ts:66-75`.
   Ogni richiesta: `app.request(percorso, { method, headers: { host: "localhost", cookie, "content-type": "application/json" }, body })`.
4. Il percorso, in quest'ordine, ogni passo con la risposta HTTP **e** una `SELECT` diretta sul
   banco (la riga che l'utente vede, non solo il JSON):
   a. autore `POST /planner-styles` → stile con `id` e `revision`;
   b. **ownership**: visitatore `GET /planner-styles/:id` e `PATCH` → il codice che la rotta dà
      a chi non è il proprietario (404 o 403: scrivi quello misurato), e la riga non cambia;
   c. **conflitto**: autore `PATCH /:id` con `revision` vecchia → 409 `revision-conflict`;
   d. **pubblicazione**: autore `POST /:id/publish` → `publicationId`; visitatore `GET /planner-styles/gallery`
      → la scheda c'è con titolo e autore;
   e. **preferito**: visitatore `POST /gallery/:pid/favorite` → 200; la gallery dice preferito=vero
      per lui e falso per l'autore; senza cookie → 401 e `favoriteCount` fermo;
   f. **copia**: visitatore `POST /gallery/:pid/copy` → 200; il suo `GET /planner-styles` ha la copia,
      quello dell'autore no; `copyCount` = 1 in `planner_style_publication`;
   g. **ritiro**: la rotta di moderazione oltre `planner-community.ts:139`, con l'attore che
      richiede (admin: idioma `hasAdminSetupKey`, `tests/planner-community-125.test.ts:773-920`);
      dopo: la gallery non mostra la scheda, la copia del visitatore resta.
   Se l'autore non ha una rotta di ritiro propria, provi solo quella admin e lo scrivi.
5. Niente `page.route`, niente mock di `/api/*`, niente Playwright: le finte del browser stanno
   già in `e2e/test-community-125.mjs`, questa prova esiste per non averle.
6. Se `runAdminMigrations` non crea le quattro tabelle planner (T2 fusa e bootstrap governato),
   usa `preparaSchema` di `e2e/banco-community-125.ts:122` adattata a `db.execute`, e scrivilo.

Fuori territorio: il browser (già coperto), il raster permanente nel gate (l'altra metà della
voce 122), il ramo Neon (non serve più), `scripts/banco-community-125.sh`, `suite-groups.mjs`.

## 3. Le prove (prima rosse, poi verdi)
1. La prova stessa: rossa prima di esistere. **Controlli positivi**: (i) senza cookie, favorite e
   copy → 401 e il banco non cambia; (ii) `revision` falsa → 409: se un giorno la rotta smettesse
   di confrontare la revisione, il passo c diventa rosso.
2. Durata misurata e scritta in ricevuta. Tetto **20 s** su questa macchina: sopra, il file va in
   `e2e/test-community-due-account-226.ts` e in ricevuta proponi la riga
   `"test:community-due-account": "tsx --test e2e/test-community-due-account-226.ts"` (tu non la scrivi).
3. Non regressione: `npm run test:unit` intero (il file gira nel processo suo, `node --test`);
   `tests/planner-community-ui-125.test.ts` resta verde (non tocchi i gruppi).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: il file nuovo, i sette passi con codice HTTP e conteggio SQL per ciascuno, la
durata, i due controlli positivi (mostrati rossi), i cancelli con l'uscita. Condizioni di
arresto (con la misura, e spingi): il figlio `db-locale-finto` non parte; il bootstrap non crea
le tabelle planner e `preparaSchema` non basta; non esiste una rotta di ritiro; la durata
supera 20 s anche con la sola semina. L'arresto con la misura è una consegna.
