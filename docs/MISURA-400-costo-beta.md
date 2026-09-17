# MISURA 400 — Quanto ci costa davvero la beta

**Tranche 0 · solo misura · nessun codice.** Questo documento contiene le query
SQL esatte per leggere il costo AI del prodotto dalla tabella `consumo_ai`, dove
lanciarle, il conto a mano del piano gratis, e l'elenco onesto di ciò che questi
dati **non** possono dire.

*Scritto il 17/9/2026 su `origin/main` @ `2bc24567`. Nessuna query è stata
eseguita contro il database di produzione (divieto della lettera): le uscite
reali arrivano quando Marco lancia le query.*

---

## 0. Premessa misurata (Passo 0)

La premessa della lettera regge, riga per riga:

- `src/lib/server/consumo-ai.ts` è 161 righe; `consumoDelMese` sta alla riga 38.
- La tabella nasce da `admin-migrations.ts` (v45, riga 1657): colonne
  `"userId" text`, `"mese" text`, `"operazione" text`, `"n" integer`,
  `"aggiornatoIl" timestamp`, chiave primaria `("userId","mese","operazione")`,
  indice su `"mese"`. **Il campo `operazione` c'è**, com'è descritto.
- `"mese"` è una stringa `AAAA-MM` in **UTC** (`meseDi` in
  `src/features/ai/quota.ts:151`): le query sotto confrontano stringhe, che si
  ordinano giuste perché lo zero davanti c'è.
- Il listino vive in `src/features/ai/tetto.ts:38` — `COSTI_STIMATI_EURO`,
  13 operazioni. Le quote vivono in `src/features/prezzi/listino.ts:110`
  (`aiMese`: gratis **40**, pro **400**, ultra **1.200**) e il tetto
  giornaliero gratis è **5/giorno** (`quota.ts:161`).

Il listino, copiato da `COSTI_STIMATI_EURO` (se il file cambia, **cambia anche
il blocco `VALUES` delle query**: è una lista dei prezzi scritta due volte per
necessità — il documento lo dichiara, il gate non lo copre):

| operazione | €/operazione |
|---|---|
| generate-image | 0,015 |
| remove-bg | 0,02 |
| magic-eraser | 0,015 |
| trascrivi-audio | 0 |
| traduzione-immagine | 0 |
| outpaint | 0,05 |
| segmenta | 0,0008 |
| ingrandisci | 0,01 |
| voce | 0,04 |
| **vettoriale** | **0,08 — la più cara** |
| schizzo | 0,03 |
| livelli | 0,06 |
| canvas-ai | 0 |

---

## 1. Le query

Tutte ragionano in UTC, come scrive il contatore. La finestra «mese corrente e
tre precedenti» è calcolata al volo (`now() AT TIME ZONE 'utc'`): la query non
invecchia. Chi vuole i mesi scritti a mano sostituisca la riga del `WHERE` con
`"mese" IN ('2026-09','2026-08','2026-07','2026-06')` (mesi di oggi).

### 1a. Quanti utenti distinti hanno fatto almeno un'operazione AI

```sql
SELECT COUNT(DISTINCT "userId") AS "utenti_con_almeno_una_operazione"
FROM "consumo_ai"
WHERE "mese" >= to_char(date_trunc('month', now() AT TIME ZONE 'utc') - interval '3 months', 'YYYY-MM');
```

### 1b. Il totale delle operazioni per tipo (mese corrente, e l'andamento su quattro mesi)

```sql
SELECT "operazione", SUM("n")::int AS "operazioni"
FROM "consumo_ai"
WHERE "mese" = to_char(now() AT TIME ZONE 'utc', 'YYYY-MM')
GROUP BY "operazione"
ORDER BY "operazioni" DESC;
```

Variante a tendina (una riga per mese per tipo, quattro mesi):

```sql
SELECT "mese", "operazione", SUM("n")::int AS "operazioni"
FROM "consumo_ai"
WHERE "mese" >= to_char(date_trunc('month', now() AT TIME ZONE 'utc') - interval '3 months', 'YYYY-MM')
GROUP BY "mese", "operazione"
ORDER BY "mese" DESC, "operazioni" DESC;
```

### 1c. Il costo in euro

Il `LEFT JOIN` con `COALESCE(..., 0)` è voluto: un'operazione che il listino non
conosce **non inventa costi** — è la stessa regola di `costoStimatoEuro`
(`tetto.ts:100`). Costo per mese, finestra di quattro:

```sql
WITH listino("operazione", "euro") AS (VALUES
  ('generate-image',      0.015),
  ('remove-bg',           0.02),
  ('magic-eraser',        0.015),
  ('trascrivi-audio',     0),
  ('traduzione-immagine', 0),
  ('outpaint',            0.05),
  ('segmenta',            0.0008),
  ('ingrandisci',         0.01),
  ('voce',                0.04),
  ('vettoriale',          0.08),
  ('schizzo',             0.03),
  ('livelli',             0.06),
  ('canvas-ai',           0)
)
SELECT c."mese",
       SUM(c."n")::int                                            AS "operazioni",
       SUM(c."n" * COALESCE(l."euro", 0))::numeric(12,4)          AS "euro_stimati"
FROM "consumo_ai" c
LEFT JOIN listino l ON l."operazione" = c."operazione"
WHERE c."mese" >= to_char(date_trunc('month', now() AT TIME ZONE 'utc') - interval '3 months', 'YYYY-MM')
GROUP BY c."mese"
ORDER BY c."mese" DESC;
```

La stessa spesa **per tipo**, mese corrente («da dove viene la spesa»):

```sql
WITH listino("operazione", "euro") AS (VALUES
  ('generate-image',      0.015),
  ('remove-bg',           0.02),
  ('magic-eraser',        0.015),
  ('trascrivi-audio',     0),
  ('traduzione-immagine', 0),
  ('outpaint',            0.05),
  ('segmenta',            0.0008),
  ('ingrandisci',         0.01),
  ('voce',                0.04),
  ('vettoriale',          0.08),
  ('schizzo',             0.03),
  ('livelli',             0.06),
  ('canvas-ai',           0)
)
SELECT c."operazione",
       SUM(c."n")::int                                   AS "operazioni",
       SUM(c."n" * COALESCE(l."euro", 0))::numeric(12,4) AS "euro_stimati"
FROM "consumo_ai" c
LEFT JOIN listino l ON l."operazione" = c."operazione"
WHERE c."mese" = to_char(now() AT TIME ZONE 'utc', 'YYYY-MM')
GROUP BY c."operazione"
ORDER BY "euro_stimati" DESC;
```

### 1d. La stessa cosa divisa per piano

Il piano effettivo si risolve come fa `risolviPiano`
(`src/features/subscriptions/piani.ts:126`): un'assegnazione a mano non scaduta
vince su tutto; altrimenti vince il più generoso fra Stripe, la promessa beta
storica (`"user"."betaStorico"`) e gratis.

```sql
WITH listino("operazione", "euro") AS (VALUES
  ('generate-image',      0.015),
  ('remove-bg',           0.02),
  ('magic-eraser',        0.015),
  ('trascrivi-audio',     0),
  ('traduzione-immagine', 0),
  ('outpaint',            0.05),
  ('segmenta',            0.0008),
  ('ingrandisci',         0.01),
  ('voce',                0.04),
  ('vettoriale',          0.08),
  ('schizzo',             0.03),
  ('livelli',             0.06),
  ('canvas-ai',           0)
),
asi AS (
  SELECT DISTINCT ON (p."userId") p."userId", p."piano"
  FROM "piano_assegnato" p
  WHERE p."scadeIl" IS NULL OR p."scadeIl" > now()
  ORDER BY p."userId", p."createdAt" DESC
),
stripe AS (
  SELECT s."userId", MIN(s."priceId") AS "priceId"
  FROM "subscription" s
  WHERE s."status" = 'active' AND s."currentPeriodEnd" > now()
  GROUP BY s."userId"
),
piano AS (
  SELECT u."id" AS "userId",
         COALESCE(
           asi."piano",
           CASE WHEN st."priceId" IS NOT NULL THEN 'stripe:' || st."priceId" END,
           CASE WHEN u."betaStorico" THEN 'pro' END,
           'gratis'
         ) AS "piano"
  FROM "user" u
  LEFT JOIN asi    ON asi."userId"    = u."id"
  LEFT JOIN stripe ON stripe."userId" = u."id"
)
SELECT pn."piano",
       COUNT(DISTINCT c."userId")                        AS "utenti",
       SUM(c."n")::int                                   AS "operazioni",
       SUM(c."n" * COALESCE(l."euro", 0))::numeric(12,4) AS "euro_stimati"
FROM "consumo_ai" c
JOIN piano pn ON pn."userId" = c."userId"
LEFT JOIN listino l ON l."operazione" = c."operazione"
WHERE c."mese" = to_char(now() AT TIME ZONE 'utc', 'YYYY-MM')
GROUP BY pn."piano"
ORDER BY "euro_stimati" DESC;
```

⚠️ Le due semplificazioni dichiarate (misurate nel codice, non inventate):
- **`priceId` non si chiude su pro/ultra in SQL**: la mappatura vive nelle
  variabili d'ambiente (`STRIPE_PRICE_PRO_*` / `STRIPE_PRICE_ULTRA_*`,
  `listino.ts:139-153`), non nel database. Per collassarla, sostituire
  `'stripe:' || st."priceId"` con un `CASE` che elenchi i propri due Price ID.
- **La beta aperta non è nel database**: con `BETA_OPEN_ACCESS` diversa da
  `"false"` (`src/lib/server/abbonamento.ts:82`) il prodotto dà a tutti la quota
  ultra, e la riga «gratis» di questa query sta effettivamente spendendo come
  ultra. Vedi il §3: è il numero che conta davvero oggi.
- Semplificazione secondaria: lo stato «in-ritardo» (pagamento fallito entro la
  finestra di grazia, `lib.ts:66`) e i `canceled` col periodo pagato in corso
  qui vengono trattati come non attivi — per una misura del costo AI è
  sufficiente, e è scritto.

### 1e. I dieci utenti che costano di più

```sql
WITH listino("operazione", "euro") AS (VALUES
  ('generate-image',      0.015),
  ('remove-bg',           0.02),
  ('magic-eraser',        0.015),
  ('trascrivi-audio',     0),
  ('traduzione-immagine', 0),
  ('outpaint',            0.05),
  ('segmenta',            0.0008),
  ('ingrandisci',         0.01),
  ('voce',                0.04),
  ('vettoriale',          0.08),
  ('schizzo',             0.03),
  ('livelli',             0.06),
  ('canvas-ai',           0)
),
spesa AS (
  SELECT c."userId",
         SUM(c."n")::int                                   AS "operazioni",
         SUM(c."n" * COALESCE(l."euro", 0))::numeric(12,4) AS "euro_stimati"
  FROM "consumo_ai" c
  LEFT JOIN listino l ON l."operazione" = c."operazione"
  WHERE c."mese" = to_char(now() AT TIME ZONE 'utc', 'YYYY-MM')
  GROUP BY c."userId"
)
SELECT s."userId", u."email", u."handle", s."operazioni", s."euro_stimati"
FROM spesa s
LEFT JOIN "user" u ON u."id" = s."userId"
ORDER BY s."euro_stimati" DESC
LIMIT 10;
```

(`"handle"` è una colonna nata a runtime in produzione; su un banco che non l'ha
ancora, togliere la colonna dalla SELECT.)

---

## 2. Dove si lanciano

**Non esiste nel progetto una console SQL pronta**, e la lettera lo chiede di
dire. Esistono tre posti collegati al database, qui misurati:

1. **`scripts/db-escape-test.mjs`** — lo script che apre una connessione VERA al
   database: legge `DATABASE_URL` dall'ambiente o da `.env.local` (riga 51; per
   averlo: `npx vercel env pull .env.local`, suggerito dallo script stesso alla
   riga 54) e apre `new pg.Client(...)` alle righe 92-93 con la libreria `pg`,
   già tra le dipendenze. **È il posto più piccolo che serve qui**: copiare le
   query nella sua `client.query(...)` in una copia usa-e-getta del file, oppure
   (zero file) un comando inline con lo stesso schema:

   ```bash
   npx vercel env pull .env.local   # una volta; poi CANCELLARE .env.local
   node --input-type=module -e "
   import { readFileSync } from 'node:fs';
   import pg from 'pg';
   const url = process.env.DATABASE_URL || readFileSync('.env.local','utf8')
     .match(/^\s*DATABASE_URL\s*=\s*(.*)$/m)?.[1].trim().replace(/^\"|\"$/g,'');
   const c = new pg.Client({ connectionString: url });
   await c.connect();
   console.log((await c.query(\`-- ⬅ incollare qui una query del §1\`)).rows);
   await c.end();
   "
   ```

   (Il divieto della lettera vale per QUESTA consegna: le query non sono state
   eseguite. Il comando sopra è per chi le lancerà.)
2. **`GET /api/admin/consumi`** (`src/app/api/[[...route]]/admin-consumi.ts`,
   rotta alla riga 36) — già risponde in produzione a un admin con una parte
   dei numeri: totale del mese, per operazione e i 10 utenti che consumano di
   più (`consumo-ai.ts:107-133`). **Non** risponde: euro, piano, utenti
   distinti, finestre a quattro mesi. Utile per il primo sguardo, non per questa
   misura.
3. **La console SQL di Neon** (fuori dal progetto): le stesse query incollate
   lì sono equivalenti al punto 1.

---

## 3. Il conto a mano: il piano gratis

I numeri che servono, tutti da codice: quota gratis **40 operazioni/mese**
(`listino.ts:111`), tetto giornaliero gratis **5/giorno** (`quota.ts:161` —
40 si raggiungono in 8 giorni, quindi il tetto mensile è quello che conta),
operazione più cara **vettoriale = 0,08 €** (`tetto.ts:52`),
`generate-image = 0,015 €`.

**Caso peggiore: tutta la quota sull'operazione più cara** (40 × 0,08 = **3,20 €/utente/mese**):

| utenti gratis | conto | euro/mese |
|---|---|---|
| 100 | 100 × 3,20 | **320 €** |
| 1.000 | 1.000 × 3,20 | **3.200 €** |
| 10.000 | 10.000 × 3,20 | **32.000 €** |

**Caso di solo `generate-image`** (40 × 0,015 = **0,60 €/utente/mese**):

| utenti gratis | conto | euro/mese |
|---|---|---|
| 100 | 100 × 0,60 | **60 €** |
| 1.000 | 1.000 × 0,60 | **600 €** |
| 10.000 | 10.000 × 0,60 | **6.000 €** |

⚠️ **Il numero che conta davvero oggi è un terzo**: con `BETA_OPEN_ACCESS` non
`"false"` (il comportamento predefinito, `abbonamento.ts:82`) **nessuno è
gratis** — tutti hanno la quota ultra di **1.200/mese** (`listino.ts:118`). Il
peggiore della beta: 1.200 × 0,08 = **96 €/utente/mese**; solo
`generate-image`: 1.200 × 0,015 = **18 €/utente/mese**. A 1.000 utenti beta che
usassero tutto il tetto sulla voce più cara: **96.000 €/mese**. Sono casi
peggiori per costruzione (nessuno usa solo `vettoriale` per 1.200 volte), ma la
distanza fra 0,60 € e 96 € è la distanza fra «a occhio» e «a numero» — ed è la
ragione di questa lettera.

Due avvertenze scritte nel codice, che spostano questi conti:
- La quota effettiva può essere **riscritta dal pannello** (`limiti-piani`,
  voce 133/161 — `quotaOverride` in `quota.ts:120`): il contare qui usa il
  listino, non l'override che sta in produzione.
- I prezzi sono **stime dichiarate tali** (`tetto.ts:29`): il conto approssima
  la fattura del fornitore, non la riproduce (vedi §4).

---

## 4. Cosa NON si può sapere da questi dati

1. **I costi che non passano da `consumo_ai`.** Il testo AI (tradurre,
   scrivere, diagrammi) è escluso dal conteggio **di proposito**
   (`quota.ts:33-36`): costa una frazione e non genera righe. Le catene
   `traduzione-immagine` (286) e `canvas-ai` (387) contano quante ne costano
   zero sul listino, ma girano su modelli `:free` di OpenRouter: **se la catena
   gratuita cadesse su un modello a pagamento, la spesa non apparirebbe in
   nessuna query qui sopra**.
2. **Le chiamate fallite che il fornitore ha comunque fatturato.**
   `segnaConsumo` si chiama solo **dopo** il successo (`consumo-ai.ts:53-56`,
   scritto esplicitamente): un errore a metà generazione che il fornitore
   conta lo stesso è invisibile, e i riprovati automatici pure.
3. **La fattura vera.** Il listino è una stima per chiamata tipica (dichiarata
   in `tetto.ts:29`): la fattura reale è per token, per megapixel, per credito
   fal — due chiamate dello stesso tipo possono costare diverso, e `n` le conta
   uguali.
4. **I costi non attribuibili a una persona.** La GPU self-hosted dei
   sottotitoli (`trascrivi-audio` = 0 € sul listino per decisione chiusa, ma la
   macchina la paga qualcuno), l'hosting Vercel, lo storage e **il traffico in
   uscita di Neon** — il problema dei 5 GB documentato in
   `scripts/db-egress-audit.mjs:1-10` — non passano da questa tabella.
5. **Il piano effettivo completo.** La beta aperta e l'allowlist del
   proprietario vivono in variabili d'ambiente, non nel database (§1d): la
   query divide per piano quello che il database sa, non quello che il prodotto
   applica.
6. **La quota reale in forza per utente.** Gli override del pannello
   (`limiti-piani`) stanno in `app_setting`: il dato conta le operazioni fatte,
   non il tetto che l'utente aveva.
7. **Chi è arrivato quando.** `consumo_ai` non ha date oltre il mese: chi ha
   speso in giugno e sparito in luglio e chi consuma da sei mesi pesano uguale
   in una finestra a quattro. La traiettoria individuale non si ricostruisce.

---

*Misura scritta, non eseguita. Il prossimo passo naturale (tranche 1, a Marco)
è decidere se queste query diventano la risposta di `/api/admin/consumi` o una
riga periodica: oggi l'unico numero che manca è quello che nessuno ha ancora
letto.*
