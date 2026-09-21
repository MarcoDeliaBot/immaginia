# MISURA 441 — I TRE RAMI DEL LIMITATORE: LA MAPPA (E COSA È GIÀ ACCESO)
*Tranche 0 (lettera 441, 21/9). Zero codice, zero merge. Ramo `gemello2/441-rate-limit-misura`, main `09b20a3e`.*

---

## ESITO IN UNA RIGA

**Il limitatore distribuito è GIÀ costruito, migrato e cablato su main: store
Postgres (`rate-limit-store-pg.ts`), wrapper condiviso usato da 19 rotte,
tabella `rate_limit_bucket` migrata (`drizzle/0013_rate_limit_bucket.sql`).
Quello che manca è UNA variabile d'ambiente: `RATE_LIMIT_STORE=postgres` in
produzione. I tre rami sono tutti superati — non va fuso nessuno.** Il
criterio è rosso per un motivo NUOVO e diverso: chiede un adapter
**redis/upstash**, che è una dipendenza nuova — decisione di Marco.

---

## 1. I TRE RAMI — fetch, log, stat, contenuto

**`claude/127-rate-limit-pg`** — `git log --oneline main..origin/…` → **0
commits avanti**; `diff --stat main...origin/…` → **vuoto**. È **GIÀ FUSO**:
la sua tranche 0 (l'astrazione `RateLimitStore` con `distributed` a
`rate-limit-store.ts:24`, lo store Postgres asincrono
`rate-limit-store-pg.ts`, il wrapper `rate-limit-condiviso.ts`, la variabile
`RATE_LIMIT_STORE` con area propria in `ambiente.ts:529`) è tutta in main, e
**19 file in `src/app`** chiamano già `consumeRateLimitCondiviso`. Il suo
commit `617786ce` dichiarava due ARRESTI (controprove su PostgreSQL vero non
eseguite per banco assente): quelle prove oggi esistono fuse altrove
(`rate-limit-store-governato` su PGlite, due store alternati → 5 ammesse in
20 — la misura del difetto per istanza è stata fatta).

**`gemello2/258-rate-limit-store-pg`** — `git log --oneline main..origin/…` →
**119 commits avanti**; `diff --stat main...origin/…` → **324 file, 46.753
inserzioni**. La sua tranche 3 (migrazione `0012_rate_limit_bucket` → sul main
rinominata **`0013`**, `schema-governato.ts`, DDL governato con opzione
`governato` in `rate-limit-store-pg.ts:49-50`, prove su PGlite) **È IN MAIN**,
reimplementata via il giro delle fusioni del 18/9 («14 rami vivi entrati in
main»): la migrazione `0013` sul main dice testualmente «dal migratore, non da
un CREATE a runtime» — è la firma della 258. Ma il ramo porta con sé **119
commits di storia divergente** (il giro 238-271, la Lettera 272, ritiri dalla
coda…): fonderlo oggi trascinerebbe tutto quello.

**`gemello2/228-rate-limit-tranche-2`** — `git log --oneline main..origin/…` →
**1 commit avanti** (`da74b317`); `diff --stat main...origin/…` → **18 file,
212 inserzioni**. Tranche 2: gli ultimi due freni sincroni
(`social-write-guard.ts`, `social-integrity.ts`) passano a
`consumeRateLimitCondiviso` con `getDbTx`; il pannello abuse-console mostra la
modalità. ⚠️ **I due file che modifica NON esistono su main** (mai esistiti
nella storia di main: `git log --all -- file` vuoto) — il ramo è nato da una
linea divergente. Il merge-tree segna **0 conflitti testuali**, ma porterebbe
in main due file nuovi il cui modulo-graph su main non è verificabile senza
fare il merge vero — vietato da questa lettera.

## 2. QUALE È IL PIÙ COMPLETO, QUALE È SUPERATO, SE SI CONTRADDICONO

- **Il più completo era la 258** (tranche 3: migrazione + DDL governato +
  prove su PGlite + alternanza due store) — **ma il suo contenuto è già in
  main, reimplementato e rinumerato** (0012→0013): il ramo è superato dalla
  via fusa.
- **La 228 è ortogonale** (freni social): il suo lavoro è stato assorbito da
  main in altra forma (19 chiamanti di `consumeRateLimitCondiviso`), resta
  avanti di 1 commit che tocca file assenti dal main.
- **La 127 è il fondamento fuso** (tranche 0): niente da reintegrare.
- **Non si contraddicono fra loro**: si completano in sequenza
  (0 → 2 → 3), e main le ha assorbite tutte e tre per vie diverse.

## 3. SI APPLICANO PULITI SU `09b20a3e`?

- **127**: niente da applicare (0 commits avanti).
- **258**: `git merge-tree main origin/gemello2/258…` → **0 conflitti
  testuali**, MA porta 324 file e 119 commits di storia divergente: pulito
  sul piano testuale, **impresentabile sul piano del contenuto**.
- **228**: `git merge-tree` → **0 conflitti testuali**; però introduce i due
  file (`social-write-guard.ts`, `social-integrity.ts`) che su main non
  esistono: senza il merge vero non si sa se compilano.

## 4. LO SCHEMA — la tabella c'è GIÀ

`rate_limit_bucket` esiste due volte in main: **migrazione**
`drizzle/0013_rate_limit_bucket.sql` (chiave text PRIMARY KEY, conteggio int,
finestra_inizio timestamptz — nata dal migratore, non da CREATE a runtime) e
**schema** `src/db/schema.ts:1434` (`rateLimitBucket`). La lettera chiedeva di
cercare in `admin-migrations.ts` e nelle migrazioni drizzle: fatto — **la
migrazione non è un arresto: è già fusa**.

## 5. RACCOMANDAZIONE IN UNA RIGA

**Non fondere nessuno dei tre rami** (127 già fuso; 258 e 228 superati dalla
via fusa, da archiviare dopo verifica di Marco) — **il limitatore distribuito
si accende in produzione con `RATE_LIMIT_STORE=postgres`**: store, wrapper,
19 rotte e migrazione sono già in main; il rosso residuo del criterio chiede
un adapter **redis/upstash** che è una dipendenza nuova, e quella è una
decisione di Marco.

---

*Tranche 0 — zero righe di prodotto toccate, nessun merge. Il ramo porta solo
questo documento.*
