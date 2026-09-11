# LETTERA D'INCARICO 262 — la Community a due account gira senza rete: PGlite in-process al posto del banco finto (voce 122, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 226 si è fermata alla misura: ogni SCRITTURA della Community passa da `getDbTx()`
  (Postgres «wire» via WebSocket) e il banco finto parla solo Neon-HTTP. La prova a due account è
  scritta (321 righe) ma non gira: al passo a la rotta risponde 503.
- **Cosa si fa**: la prova entra in `tests/` e sostituisce il banco finto con un PGlite dentro il
  processo, iniettato in `drizzle.ts` E `drizzle-tx.ts` con l'idioma già verde in `test:unit`
  (`tests/trial-project-recovery.test.ts`). Zero codice di produzione, zero dipendenze, zero rete.
- **Chi**: Gemello 2, ramo `gemello2/262-community-due-account`, 1-2 commit.
- **Fatto quando**: i sette passi a-g sono verdi dentro `npm run test:unit`, sotto 20 s, con i tre
  controlli positivi; della voce 122 resta solo «il confronto raster permanente nel gate».
- **Non si tocca**: `package.json`, `src/db/*`, `scripts/db-locale-finto.mjs`, gli e2e esistenti.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Nasce dall'arresto
> 226 (commit `8fa5aae3e`, fuso in `c39a9d0fe` l'11/9): `docs/MISURA-226-community-due-account.md`
> e la bozza `e2e/test-community-due-account-226.ts`. Delle tre strade della MISURA-226 §3 questa
> lettera ne prende una quarta, misurata qui sotto (D1). Ricevuta = commit spinto. Mai su main.
> Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since=2026-09-11 --grep=122`: solo `c39a9d0fe` (arresto 226). Rami su
  origin: `gemello2/226-community-due-account` (fuso), `claude/172-community-misura` (0 commit
  davanti). Nessun file `tests/*due-account*`. Ricontrolla con `ls-remote --heads origin | grep -E
  "262|226|community"` e `ls-tree --name-only origin/main tests | grep -i due-account`.
- Se trovi `getDbTx` già intercettato da una prova della Community: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la voce | `ROADMAP.md:1099` | «Restano il confronto raster permanente nel gate e soprattutto l'E2E con database e due account reali per ownership, conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin» |
| l'arresto | `docs/MISURA-226-community-due-account.md:23-43` | 4 × `getDbTx()` in `planner-styles.ts` + `write: getDbTx` nel gateway; «TRANSAZIONE THROW [object ErrorEvent]»; neon-http «No transactions support» |
| le tre strade | MISURA-226 `:72-83` | (1) finto v2 wire su WebSocket; (2) ramo Neon di collaudo; (3) planner-styles senza transazioni (rifiutata dall'esecutore stesso) |
| perché (2) no | regola di casa | «Zero servizi a pagamento nelle prove: mai `DATABASE_URL` vero» |
| perché (1) non ora | `src/db/drizzle-tx.ts:34-48`, `package.json` | serve un costruttore WebSocket: su Node 22+ è il nativo, altrimenti `ws` importato a runtime (:44-47); `"ws"` in `package.json`: **0 righe**; Node non ha un SERVER WebSocket incorporato → cornici a mano + protocollo wire di Postgres sopra PGlite. Lavoro vero, non questa tranche |
| la strada D1 | `tests/trial-project-recovery.test.ts:7-8, 11-19, 26-27, 35, 50` | `new PGlite()` + `drizzle` da `drizzle-orm/pglite`; **`require.cache`** iniettato per `src/db/drizzle.ts` (`{db}`) e `src/db/drizzle-tx.ts` (`{getDbTx: async () => db}`); poi `await import(pathToFileURL(...).href)` della rotta; ripristino in `finally`. È un `.test.ts`: gira in `test:unit` senza flag |
| lo stesso idioma | `tests/review-receipts.test.ts:4-5, 26-27` | PGlite + `drizzle-orm/pglite` passati a `creaApp({db, getDbTx})` |
| l'idioma costoso | `tests/premi-lucchetto.mock-test.ts:22-25, 33-36`; `contatti-politica.mock-test.ts:4-12` | `mock.module` ESM vuole `--experimental-test-module-mocks` e uno script npm suo: ripiego, non prima scelta |
| chi raccoglie | `scripts/prove-unita.mjs:66-73` | ogni `tests/*.test.ts`, concorrenza 4: la prova entra in `test:unit` senza `package.json` |
| il driver di produzione | `src/db/drizzle.ts:78-79`; `drizzle-tx.ts:24-25, 51-56, 59-64` | `DB_LOCALE_FINTO` dirotta solo neon-http; `getDbTx` apre un `Pool` neon-serverless; `chiudiDbTx` esiste e va finto anche lui |
| le scritture | `planner-styles.ts:9, 147, 219, 472, 528`; `planner-community-db.ts:28, 161-166` | `createPlannerCommunityDbGateway(porte = {read: db, write: getDbTx, ensure})`; `createPlannerCommunityApp` (`planner-community.ts:64`) prende il gateway |
| le rotte | `planner-community.ts:69, 102, 116, 127, 139, 170` | GET `/`, GET `/:pid`, POST/DELETE `/:pid/favorite`, POST `/:pid/report`, POST moderazione (:170) |
| forma dei risultati | `planner-styles.ts`, `planner-community-db.ts`, `admin-migrations.ts` | `rowCount|affectedRows|rows.length`: **0 occorrenze** nei tre file: la forma di `db.execute` di pglite (`affectedRows`) non morde lì. Altrove non misurato: `git grep rowCount -- src/lib/server` prima di cominciare |
| la bozza | `e2e/test-community-due-account-226.ts` | `cookieDiSessione` :47-56, `accendiBanco` :73-98 (va via), `chiama` :118-133, `contaNelBanco` :136-139, env :147-148, import dinamici :150-168, passi a :183, b :197, c :212, d :224, e :249, f :275, g :294 |

D1 (da confermare da ZCode): PGlite in-process con `drizzle-orm/pglite` iniettato via `require.cache`
in ENTRAMBI i moduli del db — lo stesso database vede letture e scritture, `db.transaction` e
`pg_advisory_xact_lock` girano davvero (MISURA-226 §1.3 li ha provati su PGlite). Costa un file.
La strada (1) resta l'investimento giusto per TUTTE le prove che scrivono: lettera a sé, dopo.

## 2. La cura (un file, con i nomi)
1. `git mv e2e/test-community-due-account-226.ts tests/community-due-account-262.test.ts` (la bozza
   è di Gemello 2: la storia resta). Riscrivi l'intestazione :13-33: non «NON GIRA», ma il meccanismo.
2. Il `before` (al posto di `accendiBanco` e di `DATABASE_URL`/`DB_LOCALE_FINTO`): `const pg = new
   PGlite(); const db = drizzle(pg);` poi il `moduleMock` copiato da `trial-project-recovery.test.ts:12-19`
   per `src/db/drizzle.ts` → `{ db, risolviConnessione: () => "finto" }` e `src/db/drizzle-tx.ts` →
   `{ getDbTx: async () => db, chiudiDbTx: async () => {} }`. **Prima** di ogni `await import`.
   `ADMIN_SETUP_KEY` e `AUTH_SECRET` restano finti come in :147-148.
3. Poi, come nella bozza: `runAdminMigrations()` (le quattro tabelle planner nascono dal bootstrap:
   MISURA-226 §1.1), `dbExec = (q) => db.execute(q)`, semina di `autore-226`/`visitatore-226`,
   app Hono con `initAuthConfig` e `plannerStyles` importati dinamicamente.
4. I sette passi a-g **identici** alla bozza (HTTP + SELECT diretta per ciascuno). Cambi solo ciò
   che la forma di pglite impone, e lo scrivi in ricevuta riga per riga.
5. `after`: ripristino di `require.cache` come in `trial-project-recovery.test.ts:50`, `await pg.close()`.
6. Se `require.cache` non intercetta un modulo (il segno: il passo a risponde 503, non 201):
   NON passare a `mock.module`; stampa quale modulo è arrivato al db vero e fermati con la misura.

Fuori territorio: `scripts/db-locale-finto.mjs` (il finto v2 è un'altra lettera), `src/db/*`,
`e2e/test-community-125.mjs`, `e2e/test-planner-community-db.ts`, `e2e/suite-groups.mjs`, il
raster permanente nel gate (l'altra metà della voce 122). Nessuna chiave i18n. Nessun SQL nuovo.

## 3. Le prove (prima rosse, poi verdi)
1. **Controllo positivo dell'iniezione** (nuovo, prima di a): dopo il mock, `(await import(pathTo
   FileURL(f("src/db/drizzle-tx.ts")).href)).getDbTx()` deve restituire **lo stesso oggetto** `db`.
   Senza questo assert un 503 al passo a sarebbe indistinguibile da un banco vero irraggiungibile.
2. I due controlli della 226: (i) senza cookie, favorite e copy → 401 e il banco fermo; (ii)
   `revision` falsa → 409 `revision-conflict`. Mostrali rossi una volta (togli l'`await` del lock o
   il confronto della revisione in una copia locale, mai in commit).
3. Durata misurata e scritta. Tetto **20 s** (avvio PGlite compreso). Sopra: il file torna in
   `e2e/test-community-due-account-262.ts` e in ricevuta proponi la riga npm (tu non la scrivi).
4. Non regressione: `npm run test:unit` intero (`trial-project-recovery` e `review-receipts` restano
   verdi: usano lo stesso idioma); `tests/planner-community-125.test.ts` verde.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (due se separi lo spostamento dalla riscrittura) con: il file, i sette passi con codice
HTTP e conteggio SQL, la durata, i tre controlli positivi mostrati rossi, i cancelli con l'uscita,
e le righe cambiate rispetto alla bozza 226 (una per una). Condizioni di arresto, con la misura e
spingi: `require.cache` non intercetta (§2.6); `runAdminMigrations` non crea le tabelle planner su
pglite; `pg_advisory_xact_lock` o `transaction` falliscono sul driver pglite; durata > 20 s anche
con la sola semina. L'arresto con la misura è una consegna.
