# LETTERA D'INCARICO 227 — voce 135, tranche 1 (server): «Rimuovi dalla mia raccolta» senza cancellare, con ripristino breve (esecutore: Gemello 2)

## IN BREVE (per Marco)
- **Problema**: oggi `DELETE /api/ai/immagini/:chiave` DISTRUGGE: oggetto nel bucket, riga,
  conteggio (`immagini-generate.ts:83-109`). Tu hai deciso il 13/8: il cliente toglie l'immagine
  dalla sua raccolta, Immaginia la conserva in un archivio separato.
- **Cosa si fa**: due colonne additive (`rimossaIl`, `pesoByte`) con una migrazione drizzle
  `0008` alla maniera della `0007`; la rotta DELETE diventa una rimozione (la riga resta,
  l'oggetto resta); nasce `POST …/ripristina` valido 7 giorni; elenco, potatura e
  `/api/files/` non vedono più le rimosse; la quota del cliente scende.
- **Chi**: Gemello 2, ramo `gemello2/227-rimuovi-dalla-raccolta-server`, 2-3 commit.
- **Fatto quando**: prove PGlite verdi (rimuovi, ripristina, scaduto, non tua, idempotenza,
  potatura), migratore verde con i numeri nuovi dichiarati, zero `DELETE`/`storage.delete`
  nel percorso del cliente.
- **Non si tocca**: `admin-migrations.ts` (congelato), `schema.ts`, `package.json`, registri,
  l'interfaccia (Gemello 1), l'archivio cifrato/hash/log e la Privacy (tranche 2), produzione.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce chiesta da
> Marco il 13/8 (`ROADMAP.md:1087`, indice `:596` 🟠). La convenzione delle migrazioni è quella
> della ricevuta canonica del 10/9 (`docs/migratore-194/RICEVUTA-CANONICA-10-SETTEMBRE.md`):
> DDL verbatim, idempotenti, snapshot copia, applica solo ZCode. Ricevuta = commit spinto.
> Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami su origin: nessuno tocca la zona (`claude/135-aria-label` è un'altra 135: 0 commit
  davanti a main). Lettere in `docs/`: nessuna con «135», «raccolta», «ritir». Ricontrolla:
  `ls-remote --heads origin | grep -E "135|227|raccolta"`, `ls-tree origin/main drizzle`.
- Se esiste già una `drizzle/0008_*.sql` (la 201 T3 la può creare), il tuo numero è il
  successivo e il `prevId` è l'id dell'ultimo snapshot: leggi `drizzle/meta/_journal.json`.
- `docs/PROMPT-ASTRA-201-MIGRATORE-T2-T3.md:255-258`: `immagine_generata` è nella famiglia 4
  della T3b (entrerà in `schema.ts` copiando la fotografia). Coordinamento in §5.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la voce | `ROADMAP.md:1087` | «Rimuovi dalla mia raccolta con conferma e ripristino breve. Per il cliente spariscono anteprima, cronologia, ricerca, collegamenti e quota; il contenuto non viene più usato…»; «non si progetta una cancellazione apparente o segreta» |
| la distruzione | `src/lib/server/immagini-generate.ts:83-109` | `distruggi`: `storage.delete` → `DELETE FROM "immagine_generata"` → `dimenticaFile` |
| l'elenco | `:261-286` | `SELECT … WHERE "userId" … ORDER BY "createdAt" DESC LIMIT 100`: nessun filtro |
| la potatura | `:240-258` | conta TUTTE le righe della persona e distrugge le più vecchie oltre `TETTO_IMMAGINI_PRO` |
| la cancellazione | `:301-317` | `cancellaImmagineGenerata` → `"fatto" \| "non-e-tua" \| "spazio-non-ha-cancellato"` |
| le rotte | `src/app/api/[[...route]]/ai.ts:793-815` | `GET /immagini`, `DELETE /immagini/:chiave{.+}` → 200/404/503 |
| la tabella | `src/lib/server/admin-migrations.ts:1340-1356` (v39) | 6 colonne: `chiave` PK, `userId`, `prompt`, `width`, `height`, `createdAt`; indice `("userId","createdAt" DESC)` |
| in `schema.ts` | `src/db/schema.ts` | `immagine_generata`: 0 occorrenze (non dichiarata) |
| la convenzione | `drizzle/0007_registro_generazioni.sql`, `meta/0007_snapshot.json` (id `1e0e99c0-…`, prevId `94dcf579-…` = id 0006), `meta/_journal.json` idx 7 | custom: DDL verbatim dal bootstrap, `IF NOT EXISTS`/`IF EXISTS`, snapshot = copia con id nuovo |
| i numeri del migratore | `tests/migra-db-194.test.ts:107-123` | «otto pendenti», `instructions === 81`, `columns.length === 243` sul banco vuoto |
| la quota | `src/lib/server/spazio.ts:79-98, 113-119` | `registraFile(userId, chiave, peso)` scrive `user_file(chiave,userId,peso)`; `dimenticaFile(chiave)` → `dimenticaConTetto` toglie riga e byte |
| il collegamento | `src/app/api/files/[...chiave]/route.ts:44-105` | serve qualunque chiave; 404 solo se l'oggetto manca; non legge `immagine_generata`; `runtime = "nodejs"` |
| il prefisso | `src/features/storage/prenotazione-logica.ts:389-390` | `generate/<userId>/<id>.<ext>` |
| gli orfani | `src/lib/server/storage-riconciliazione.ts:346` | legge tutte le chiavi di `immagine_generata`: una riga rimossa tiene l'oggetto fuori dagli orfani |
| il client | `genera-client.tsx:374` | chiama solo `GET /api/ai/immagini`: nessun DELETE nel client oggi |
| la prova che pinza | `tests/storage-tre-difetti.test.ts:364-395` | pretende `cancellaImmagineGenerata(String(userId)` in `ai.ts`, un 404 e un 503 |

## 2. La cura (in ordine, con i nomi dei file)
1. **`drizzle/0008_rimozione_raccolta.sql`** (custom, intestazione come la 0007), quattro
   istruzioni separate da `--> statement-breakpoint`: (a) `CREATE TABLE IF NOT EXISTS
   "immagine_generata" (…)` verbatim v39; (b) `CREATE INDEX IF NOT EXISTS
   "immagine_generata_user_idx" …` verbatim; (c) `ALTER TABLE IF EXISTS "immagine_generata" ADD
   COLUMN IF NOT EXISTS "rimossaIl" timestamp`; (d) `… ADD COLUMN IF NOT EXISTS "pesoByte" integer`.
   Perché il CREATE: sul banco vuoto (PGlite, `db-locale-finto`) le drizzle girano PRIMA del
   bootstrap; un `ALTER IF EXISTS` da solo sarebbe un no-op e la colonna non nascerebbe mai in
   prova. In produzione (a) e (b) sono no-op. `meta/0008_snapshot.json` = copia della 0007 con
   `id` nuovo e `prevId` = `1e0e99c0-0846-4a98-a14e-4251477282ed`; journal a 9 voci, tag
   `0008_rimozione_raccolta`. Nessun DROP. `admin-migrations.ts` non si tocca.
2. **`src/lib/immagini-tenute.ts`** (puro): `GIORNI_RIPRISTINO = 7` (D1) e
   `ripristinabile(rimossaIl: Date, adesso: Date): boolean`.
3. **`immagini-generate.ts`**:
   - `elencaImmaginiGenerate`: `AND "rimossaIl" IS NULL`;
   - `potaImmagini`: `AND "rimossaIl" IS NULL` — le rimosse non contano nel tetto e NON si
     distruggono qui (sono l'archivio; D2);
   - `rimuoviDallaRaccolta(esegui, userId, chiave)` → `"fatto" | "non-e-tua"`: legge `peso` da
     `user_file`, `UPDATE … SET "rimossaIl"=now(), "pesoByte"=peso WHERE "chiave" AND "userId"
     AND "rimossaIl" IS NULL`, poi `dimenticaFile(chiave)` (Marco 13/8: la quota sparisce).
     Già rimossa → `"fatto"`, nessuna seconda scrittura di quota. Nessun `storage.delete`;
   - `ripristinaNellaRaccolta(esegui, userId, chiave)` → `"fatto" | "non-e-tua" | "scaduto"`:
     `UPDATE … SET "rimossaIl"=NULL WHERE … AND "rimossaIl" > now() - interval '7 days'
     RETURNING "pesoByte"`, poi `registraFile(userId, chiave, pesoByte ?? 0)`; senza il tetto
     (`scriviConTetto`): l'immagine era sua ieri (D3);
   - le due funzioni prendono la porta `esegui` (idioma `EseguiSql`,
     `src/lib/rate-limit-store-pg.ts:44-47`) e un wrapper di produzione su `db.execute`;
   - `cancellaImmagineGenerata` e `distruggi` restano (li userà lo spurgo dell'archivio).
4. **`ai.ts`**: `DELETE /immagini/:chiave{.+}` chiama `rimuoviDallaRaccolta` → 200 `{ok:true}` /
   404 `{ok:false, error:"non-trovata"}`. Nuova `POST /immagini/:chiave{.+}/ripristina`,
   `verifyAuth()` → 200 / 404 / 410 `{error:"scaduto", giorni:7}`. Prova con una chiave con barre.
5. **`files/[...chiave]/route.ts`**: solo se `chiave.startsWith("generate/")`, una lettura
   `SELECT "rimossaIl" FROM "immagine_generata" WHERE "chiave"=…`; se non nullo → 404
   `{error:"non-trovato"}`, lo stesso corpo dell'oggetto assente (il collegamento sparisce, non
   confessa; D4). Tabella o colonna assente → si passa come oggi. Le altre chiavi non pagano.
6. **`tests/storage-tre-difetti.test.ts:364-395`**: la parte sulla ROTTA va riscritta con la
   verità nuova (DELETE → `rimuoviDallaRaccolta`, 404 sì, niente `distruggi` nel percorso del
   cliente); la parte sul modulo (`SpazioNonHaCancellato`, tre esiti) resta com'è.

Fuori territorio: pulsante/conferma/toast (Gemello 1); archivio separato con cifratura, hash,
stato `ritirata_cliente`, accesso nominativo e log immutabile; Privacy e informativa; spurgo
alla scadenza e legal hold; `admin/generazioni` (lato legale); `schema.ts` (famiglia 4 della
201); l'applicazione in produzione (ZCode, `scripts/migra-db.mjs --applica`).

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/rimuovi-raccolta-227.test.ts`** su PGlite in processo (idioma
   `tests/rate-limit-pg-160.test.ts:1-12`: `PGlite` + `PgDialect`): schema = le istruzioni di
   `drizzle/0008_*.sql` spezzate su `--> statement-breakpoint` + la DDL di `user_file` copiata
   dal bootstrap. Casi: rimuovi → elenco vuoto, riga presente con `rimossaIl`, `user_file`
   senza la riga; ripristina → torna, `user_file` con il peso di prima; `rimossaIl` a 8 giorni
   (UPDATE a mano) → `scaduto`; chiave di un altro → `non-e-tua`; rimuovi due volte → `fatto`
   e una sola scrittura di quota; potatura con 100 vive + 5 rimosse → 0 potate.
   **Controllo positivo**: senza `IS NULL` nell'elenco la prima prova arrossisce.
2. **Migratore**: `tests/migra-db-194.test.ts:107-123` con i numeri nuovi. Previsione mia da
   verificare: pendenti 9, istruzioni 85 (81+4), colonne 251 (243+8, perché il CREATE crea la
   tabella sul banco vuoto). Scrivi i MISURATI e il perché di ogni scarto; parità
   statico/eseguito come nella ricevuta canonica. Mai `--applica --produzione`, mai `drizzle-kit push`.
3. **Strutturale**: la rotta DELETE di `ai.ts` non nomina `cancellaImmagineGenerata` né
   `distruggi`; `files/route.ts` legge `rimossaIl` solo sotto `generate/`.
4. Non regressione: `tests/immagini-tenute.test.ts`, `tests/tenuta-immagini.test.ts`,
   `e2e/test-genera-immagini.mjs` (mocka `/api/ai/immagini`: non deve cambiare).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit per la migrazione (file, snapshot, journal, numeri del migratore), uno per modulo e
rotte con le prove, uno per `files/route.ts`. In ricevuta: hash sha256 del file 0008 (come la
canonica), gli esiti con i numeri, i controlli positivi rossi, i cancelli con l'uscita, e la
nota per la 201 T3 famiglia 4: «`immagine_generata` ha due colonne in più della fotografia
dell'8/9: la famiglia 4 le copia da produzione dopo che ZCode applica la 0008». Condizioni di
arresto: `user_file` senza `peso`; il migratore rifiuta lo snapshot copiato; `files/route.ts`
non può importare `db`. L'arresto con la misura è una consegna.
