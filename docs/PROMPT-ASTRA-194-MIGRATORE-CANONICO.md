# LETTERA D'INCARICO 194 — IL MIGRATORE CANONICO, tranche 0 e 1 (esecutore: ChatGPT Astra)

> Scritta dal cervello di cantiere il 5/9/2026 su `origin/main` a `a86506fe`.
> È la priorità che sblocca tre voci ferme (128, 129, 293) e nessuno ci sta
> lavorando: nessun ramo, nessuna lettera nel giro 166-193. Il numero 194 è il
> primo libero dopo quel giro; se un'altra sessione l'ha già usato, cambia il
> numero, non la lettera.
>
> Non è un esercizio. È il pezzo più delicato dell'infrastruttura di Immaginia:
> tre cose diverse creano lo schema del database di produzione, nessuna sa
> delle altre, e la produzione si sincronizza solo quando qualcuno apre la
> console Admin. Il tuo lavoro è **misurare esattamente** questa situazione
> (tranche 0) e costruire il migratore che la rende governabile (tranche 1),
> **senza toccare mai il database di produzione**.

## 0. Le regole (nessuna eccezione)

1. **Ricevuta = commit spinto e leggibile.** Ogni commit dice: cosa hai
   misurato, cosa hai cambiato, le prove con i numeri veri, i cancelli girati,
   e ciò che NON hai fatto (arresti dichiarati). Una consegna senza commit non
   esiste.
2. **Mai su `main`.** Un ramo nuovo da `origin/main`:
   `astra/194-migratore-t0` per la tranche 0, `astra/194-migratore-t1` per la
   tranche 1 (nato sopra il primo). Spingi i rami; la fusione la fa ZCode.
3. **Non tocchi**: `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`,
   `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`,
   **`package.json`**. Se ti serve uno script npm nuovo, scrivi la riga esatta
   nella ricevuta: la incolla ZCode alla fusione.
4. **Zero contatti col database di produzione.** Nessuna chiamata a Neon,
   nessun `DATABASE_URL` vero, mai `drizzle-kit push`. Le prove girano su un
   banco in-process (PGlite, sezione 3). Se il banco non parte, **l'arresto si
   dichiara** con la misura e il perché — non si inventa un database.
5. **I tetti non si alzano** (`scripts/check-quality-budgets.mjs`). Se una
   prova o un modulo pesa, si estrae, non si alza il numero.
6. **Niente «costruisci X» senza tre misure sui file**: il nome del file che
   parla, due sinonimi cercati con `git grep`, la rotta o lo script che lo
   chiama. I numeri di questa lettera sono misurati il 5/9: **rimisurali** e
   scrivi i tuoi accanto ai miei. Dove non tornano, vince la tua misura, e lo
   dici.
7. **L'arresto giusto è una consegna.** Se una premessa qui sotto è falsa,
   fermati, scrivi cosa hai misurato e cosa manca, spingi. Vale più di un
   lavoro forzato.

## 1. Cosa esiste oggi (misurato il 5/9 su `a86506fe`)

Tre creatori dello schema, che non si conoscono:

| creatore | dove | misura | chi lo lancia |
|---|---|---|---|
| **A · drizzle** | `src/db/schema.ts` (1.230 righe, **55** `pgTable`), `drizzle/0000…0006*.sql` (7 migrazioni) + `drizzle/meta/_journal.json`, `drizzle.config.ts` (legge `DATABASE_URL` da `.env.local`) | è il **canonico dichiarato** dal 4/9 (decisione ZCode: ogni colonna nuova passa da drizzle) | `npm run db:migrate` = `npx drizzle-kit migrate`; `npm run db:generate` |
| **B · admin-migrations** | `src/lib/server/admin-migrations.ts` — **2.768 righe**, `MIGRATED_TABLES` con ~57 voci (tabelle intere come `feedback`, `bacheche`, e colonne singole come `user.createdAt`, `project.stage`), **82** `CREATE TABLE`, **50** `ALTER TABLE`, **46** `ADD COLUMN` | **congelato** dal 4/9: si legge, non si scrive | `runAdminMigrations()` chiamata dall'apertura della console Admin (`src/app/api/[[...route]]/admin.ts`: trova tu la riga), da `scripts/nasci-db.mjs:104`, da `scripts/prova-concorrenza.ts` |
| **C · ensure\*** | `src/db/ensure-product-tables.ts`: **9** funzioni `ensure…Tables` (`Support`, `ShortLink`, `Collaboration`, `SocialSafety`, `Contatti`, `Mcp`, `Oauth`, `ProductAnalytics`, `Feed`) con `CREATE TABLE IF NOT EXISTS` e una bandiera in memoria per processo (`supportReady`, `supportPending`…) | DDL pigro: parte alla prima richiesta di una rotta, in ogni istanza serverless | le rotte che le importano (`git grep ensure` in `src/app/api`) e `scripts/nasci-db.mjs:110-118` |
| altri DDL | `src/lib/rate-limit-store-pg.ts`, `src/lib/server/admin-feedback.ts` | i soli altri due file di `src/` con `CREATE|ALTER TABLE` | misura tu |

Fatti che contano:

- Il driver è **`@neondatabase/serverless` in modalità HTTP**
  (`src/db/drizzle.ts:1-2`, `drizzle-orm/neon-http`): niente transazioni
  interattive, una richiesta HTTP per istruzione. Il migratore deve ragionare
  con questo, non con `pg`.
- **Il rito di pubblicazione non migra**: `scripts/local-linux/immaginia-publish`
  (341 righe) fa semaforo → `npm run check` (riga 248) → `git push origin
  <commit>:main` (riga 313) → `verifica-deploy` (riga 338). La parola «migrat»
  non compare. Vercel costruisce e mette online al push: il codice nuovo può
  arrivare **prima** delle colonne che si aspetta.
- La produzione oggi si allinea **solo quando qualcuno apre l'Admin** (B), o
  quando una rotta tocca per la prima volta una famiglia (C).
- La ricevuta dell'incarico 100 (citata nella lettera di ZCode a Gemello 2,
  `docs/PROMPT-GEMELLO-2-RIPARTENZA.md`) dice: **222 colonne con più di un
  padre, 84 % del DDL fuori da drizzle**. Sono numeri da **verificare**, non da
  copiare.
- Esiste già un banco che ha fatto la stessa cosa in piccolo: l'incarico 160
  (`tests/*pglite*`, fuso il 5/9) fa girare SQL vero su **PGlite in-process**.
  E `scripts/nasci-db.mjs` (incarico 125) è il precedente per il rifiuto della
  produzione: `confermaOk` rifiuta ogni host che contiene `prod` e chiede il
  **nome del database** come conferma. Riusa quella forma, non inventarne una.

## 2. Tranche 0 — LA MAPPA (solo documento + due strumenti di misura, zero codice di prodotto)

**Consegna**: `docs/MIGRATORE-CANONICO-MAPPA.md` più `scripts/schema-mappa.mjs`
e `scripts/schema-fotografia.mjs`. Nessun file di `src/` cambia.

1. **`scripts/schema-mappa.mjs`** — legge i tre creatori **dal sorgente** e
   produce la mappa: per ogni tabella e ogni colonna, chi la crea (A, B, C,
   altro), in quale file e riga, con quale tipo e vincolo. Due strade, e le
   fai **entrambe**, perché si controllano a vicenda:
   - (a) **statica**: estrai il DDL dai tre creatori (i `.sql` di drizzle; le
     stringhe dentro `db.execute(sql\`…\`)` di B e C) e analizzalo;
   - (b) **eseguita**: rigioca lo stesso DDL, nello stesso ordine in cui la
     produzione lo incontra (drizzle → admin → ensure), su **PGlite**, poi
     leggi `information_schema.columns`. Per far girare B e C fuori dal
     server devi intercettare `@/db/drizzle`: sotto `tsx`, `mock.module`
     funziona **solo col percorso assoluto** del modulo, non con l'alias.
   Dove (a) e (b) divergono, hai trovato un difetto della mappa o del DDL:
   scrivilo, è la parte preziosa.
2. **Le colonne con più padri**: l'elenco esatto (tabella.colonna → padri, con
   tipo dichiarato da ciascuno). Conta e confronta col 222. Segna quelle in
   cui i padri **non concordano** (tipo, default, `NOT NULL`, nome fra
   virgolette diverso): sono le bombe.
3. **Il DDL fuori da drizzle**: la percentuale (per istruzione e per colonna),
   contro l'84 %.
4. **L'ordine**: quali istruzioni di B e C **presuppongono** qualcosa che
   solo A crea, e viceversa. Un grafo, anche in testo. Se esiste un ordine in
   cui il rigioco fallisce, dimostralo sul banco.
5. **La deriva che drizzle non vede**: le colonne che solo B o C creano non
   stanno negli snapshot `drizzle/meta/*.json`. Quindi un `drizzle-kit
   generate` futuro proverebbe a **ricrearle o a cancellarle**. Elenca cosa
   succederebbe, colonna per colonna, senza lanciarlo contro niente di vero.
6. **`scripts/schema-fotografia.mjs`** — di **sola lettura**: dato un
   `DATABASE_URL`, legge `information_schema` (tabelle, colonne, tipi,
   default, vincoli, indici) e scrive un JSON ordinato. Lo lancerà Marco
   contro la produzione; **tu non lo lanci contro nulla** che non sia PGlite.
   Poi: `node scripts/schema-mappa.mjs --confronta fotografia.json` stampa
   la differenza fra la mappa dal codice e lo schema vero — è la prova che
   la mappa serve a qualcosa.
7. **Proposta per le tranche 2 e 3** (in fondo al documento, non nel codice):
   in che ordine riassorbire le famiglie di B e C sotto drizzle, quale per
   prima e perché, cosa rischia ognuna. ZCode decide; tu proponi con i numeri.

**Prove della tranche 0** (`node --test`, senza rete): la mappa statica e
quella eseguita concordano su PGlite; il conteggio dei padri è quello scritto
nel documento (la prova lo rilegge dal JSON, non lo copia); **controllo
positivo**: aggiungi in una fixture un `ADD COLUMN` doppio e la prova lo vede.

## 3. Tranche 1 — `db:migra` NEL RITO (uno script, il suo banco, la patch per il rito)

**Consegna**: `scripts/migra-db.mjs`, `tests/migra-db-194.test.ts`, e in
`docs/MIGRATORE-CANONICO-MAPPA.md` la sezione «Come entra nel rito» con la
patch **proposta** (non applicata) a `scripts/local-linux/immaginia-publish`.

Lo script, in ordine:

1. **Prova a secco per difetto** (`--secco` è il comportamento senza
   opzioni): legge `drizzle/meta/_journal.json`, interroga la tabella delle
   migrazioni di drizzle (scopri tu come si chiama e dove drizzle-kit la
   tiene), e stampa: migrazioni **pendenti** (nome, hash, istruzioni), cosa
   farebbero B e C se lanciate (usando la mappa della tranche 0), e la
   **deriva**: colonne presenti nel database e sconosciute alla mappa, o
   attese dalla mappa e assenti. Uscita 0 se non c'è niente da fare, 3 se
   ci sono pendenti, 4 se c'è deriva. I numeri di uscita si documentano.
2. **Applicazione** solo con `--applica` **e** la conferma col nome del
   database (la forma di `confermaOk` in `scripts/nasci-db.mjs`): un host
   che contiene `prod` si rifiuta **sempre** senza `--produzione` esplicito
   più il nome; senza conferma esce 2 e non tocca niente.
3. **Idempotenza**: lanciato due volte, la seconda è una no-op misurata (zero
   istruzioni). È una prova, non una promessa.
4. **Rifiuto quando qualcosa non torna**: deriva rilevata → non applica,
   esce 4, stampa la differenza. Un `ALTER` che fallirebbe (colonna già
   presente con tipo diverso) → si ferma prima, sul banco.
5. **Registro**: ogni corsa scrive una riga JSON (istante, commit, modo,
   pendenti, esito) in una cartella dichiarata, mai su stdout soltanto.
6. **Il posto nel rito**: fra `npm run check` (riga 248) e il `git push`
   (riga 313) — prima il database, poi il codice che lo presuppone — con la
   prova a secco che ferma il rito se esce 4, e l'applicazione che chiede la
   conferma a chi pubblica. Scrivi la patch come diff nel documento. **Non
   modificare il rito**: il file in `scripts/local-linux/` e la sua copia
   installata sono di chi pubblica.
7. **Riga npm proposta** nella ricevuta: `"db:migra": "node scripts/migra-db.mjs"`.
   Non toccare `package.json`.

**Prove della tranche 1** (PGlite, `node --test`, zero rete):
banco vuoto → la prova a secco elenca 7 pendenti ed esce 3 · dopo
`--applica` con conferma → 0 pendenti, seconda corsa no-op (0 istruzioni) ·
host con `prod` senza `--produzione` → esce 2 senza toccare · colonna
aggiunta a mano fuori mappa → esce 4 e la nomina · **controllo positivo**:
indebolisci il rilevatore di deriva in una copia e la prova diventa rossa.

## 4. Cancelli prima di dichiarare una consegna

```
npm run typecheck        # 0 errori
npm run lint             # eslint --max-warnings=0
npm run test:unit        # nessun «not ok» (oggi 5.610 prove, 0 rosse)
npm run test:budgets     # i tetti non si alzano
node --test tests/migra-db-194.test.ts
```

Dettagli d'ambiente che costano tempo se non li sai: `src/lib/i18n/en.ts` è
l'unico dizionario in CRLF; su Windows `core.autocrlf=true` può sporcare i
confronti sul sorgente (normalizza in lettura nella prova, non nel file);
`next build` non serve a questo incarico e sulla macchina di casa muore di
heap senza `npm run build:tetto` — non lanciarlo.

## 5. Fuori territorio

Non tocchi le rotte, lo schema drizzle, `admin-migrations.ts`,
`ensure-product-tables.ts`, il rito, `package.json`, i registri. Non aggiungi
chiavi i18n (niente interfaccia in questo incarico). Non lanci nulla contro un
database che non sia PGlite. Le tranche 2 (congelamento di B) e 3
(riassorbimento) **non si iniziano**: si propongono nel documento.

## 6. La ricevuta

Per ogni tranche un commit spinto sul suo ramo, con: i numeri della mappa
(tabelle, colonne, padri multipli, % fuori drizzle) **tuoi accanto ai miei**;
dove la mappa statica e quella eseguita divergevano e perché; l'esito di ogni
prova con il numero; i cancelli con l'uscita; la riga npm proposta; e la lista
onesta di ciò che non hai fatto. Poi la scrivi al cervello di cantiere: ramo,
sha, file toccati.
