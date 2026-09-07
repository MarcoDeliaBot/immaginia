# MISURA 174 — Planner account e Community dopo la migrazione (voce 119)

**Misurata**: 5/9/2026, base `origin/main`@`a86506fe`, esecutore Gemello 2 (glm 5.3).

**Verdetto in una riga**: la suite esistente copre già gran parte della voce —
il buco preciso che restava era «leggere un progetto Planner salvato PRIMA
della migrazione attraverso `parsePlannerDocument`»: colmato con
`tests/planner-migrazione-174.test.ts` (3 prove, verdi, zero file di
produzione toccati).

## Cosa la suite esistente già copre (misurato su a86506fe)

| file | cosa copre |
| --- | --- |
| `tests/planner-style-account-community.test.ts` | La fixture `tests/fixtures/planner-legacy-v0.json` sul lato STILI (3 test: la migrazione pre-family senza customStyle inventati, il golden strutturale di palette e geometria, i 91/456 contratti da pagina) + il contratto Account/Community (6 test: tema account privato di default, publish con snapshot versionato, unpublish che non cancella il privato, copia dalla Community con ID nuovo e senza legami live, snapshot immutabile, ownership/IDOR e revisioni stantie). |
| `e2e/test-planner-community-db.ts` (420 righe) | Il banco Postgres VERO (driver di produzione, schema copiato dalle migrazioni — NON lo store Neon): segnalazioni atomiche e riparabili, idempotenza del secondo tentativo, moderazione con registro, ritiri che non avanzano la revisione due volte, ripristini, ricerca per @handle/accenti/jolly — piegati davvero in SQL. |
| `tests/planner-document.test.ts` | La migrazione del DOCUMENTO: «migra lo spec storico senza cambiare 91 e 456 pagine» (riga 143), rifiuto di versioni future, preparazione server canonica e hash stabile, archivio locale con revisione ottimistica, recovery. |
| `tests/planner-theme-transfer.test.ts` | La migrazione della libreria temi v1 → v2 (dichiarata, non silenziosa). |

## Il buco preciso (misurato, poi colmato)

**Nessuna prova passava la fixture `planner-legacy-v0.json` dentro
`parsePlannerDocument`** — cioè nessuno leggeva «un progetto Planner salvato
PRIMA della migrazione» col documento legacy VERO:

- la fixture è usata da UN solo test (`planner-style-account-community.test.ts`)
  e solo sul lato STILI (`legacyStructure` → `PlannerResolvedStyle`);
- il test della migrazione documento (`planner-document.test.ts:143`) usa un
  SUO spec costruito al volo (`compactSpec()`), non la fixture.

La forma misurata della fixture: `schema: "immaginia.planner-spec.fixture"`,
`schemaVersion: 0`, dentro `spec` (PlannerSpec storico: title, profile,
startMonth, includeDays: false, includeWeeks: true, notesPages: 12) e
`expectedPages: { compact: 91, daily: 456 }` — gli STESSI numeri del test
della migrazione documento. La connessione fixture ↔ migrazione documento è
reale: il buco era che nessuno attraversava `parsePlannerDocument` con quel
documento.

## La prova che colma il buco

`tests/planner-migrazione-174.test.ts` (3 prove, verdi):
1. la spec storica della fixture dentro `parsePlannerDocument` → `ok: true` +
   `migrated: true` (la migrazione si DICHIARA) + 91 pagine compat;
2. la stessa spec con `includeDays: true` → 456 pagine giornaliere;
3. la fixture INTERA (col suo schema-marcatore) viene RIFIUTATA — il varco non
   scambia un marcatore di banco per un documento Planner.

## Cosa NON copre (dichiarato, non curato qui)

- La contesa fra connessioni sul banco Postgres: resta all'e2e (voce 125).
- I render del pannello lato browser: fuori da una prova node.
- `eseguiConTetto` resta senza chiamanti (misurato): non è parte della voce
  119.
