# LETTERA D'INCARICO 228 — voce 10, tranche 2: gli ultimi due freni sincroni e il pannello che dice la verità (esecutore: Gemello 2)

## IN BREVE (per Marco)
- **Problema**: la premessa di questa lettera («resta la prova a due processi e la tabella») è
  FALSA sui file: la prova c'è (incarico 160, su PGlite), la tabella la crea la 201 T3 famiglia
  3, l'accensione è una tua scelta (riga 960). Il residuo vero è piccolo: due freni ancora in
  memoria (`social-integrity.ts:42`, `social-write-guard.ts:22`) che con lo store acceso
  resterebbero per istanza, e il pannello Admin che direbbe comunque «per istanza».
- **Cosa si fa**: i due freni passano al freno condiviso (comportamento identico con
  `RATE_LIMIT_STORE` assente, come la 152); il cricchetto della 152 li copre; la descrizione
  per l'Admin riporta la modalità.
- **Chi**: Gemello 2, ramo `gemello2/228-rate-limit-tranche-2`, 1 commit.
- **Fatto quando**: `git grep "consumeRateLimit("` sotto `src/` fuori da `src/lib/rate-limit*.ts`
  dà 0; il cricchetto conta 21 file; prove verdi.
- **Non si tocca**: `rate-limit-store-pg.ts` (la 201 T3 f3 toglie il CREATE a runtime), la
  variabile su Vercel (Marco), `package.json`, registri.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Catena della
> voce 10: 127 (store PG, tranche 0) → 152 (13 rotte) → 157/166 (video-trascrivi, ai.ts) → 160
> (controprove su PGlite). Decisione di Marco (riga 960): «accenderlo vuol dire scegliere dove
> tenere il conteggio → lì serve Marco»; indice `:766`: «urgente solo con più istanze, che
> oggi non ci sono». Questa lettera NON accende niente. Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami `claude/127-rate-limit-pg` e `claude/152-rate-limit-t1` esistono su origin ma sono
  fusi (0 commit davanti a main). Ricontrolla `ls-remote --heads origin | grep -i rate`.
- Leggi l'intestazione di `src/lib/server/social-integrity.ts:1-36` e `git log origin/main
  --grep=272 -i -- src/lib/server/social-integrity.ts`: se qualcuno ha DICHIARATO il freno
  sincrono come eccezione voluta, fermati su quel file e scrivilo.
- Conta i chiamanti prima di toccare: `git grep -n "consumaLimite\|checkSocialRateLimit"`
  (il nome vero della funzione a `social-api-helpers.ts:44`). Sopra 10 file, la tranche si
  spezza: scrivi il conteggio e fermati.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la voce | `ROADMAP.md:960` | «La giuntura `setRateLimitStore` è pronta dal 24/7 … L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco» |
| il selettore | `src/lib/rate-limit-condiviso.ts:31-58` | `RATE_LIMIT_STORE` letto a ogni chiamata; `postgres` → store PG; se il DB non risponde, memoria + una riga di log |
| la tabella | `src/lib/rate-limit-store-pg.ts:56` | `CREATE TABLE IF NOT EXISTS "rate_limit_bucket"` a runtime; `docs/PROMPT-ASTRA-201-MIGRATORE-T2-T3.md:73, 152-154, 255`: «non esiste in produzione», la T3 famiglia 3 «lo crea per davvero» |
| la prova a due store | `tests/rate-limit-pg-160.test.ts:76-150` | su PGlite: 20 consumi con tetto 5 → 5; finestra; pulizia; `RATE_LIMIT_STORE=postgres` con PGlite dietro `getDb` |
| le rotte convertite | `tests/rate-limit-t1-152.test.ts:31-46, 77` | 13 rotte + `ai.ts` (166) + `video-trascrivi.ts:79` (157); 19 file importano `consumeRateLimitCondiviso` |
| il residuo | `git grep "consumeRateLimit("` su `src/app/api`, `src/lib/server` | **2**: `social-integrity.ts:42` (`consumeSocialMutation`, sincrona; chiamata da `contatti-store.ts:484` e `social-api-helpers.ts:46`); `social-write-guard.ts:22` (`guardiaScritturaSocial`, middleware già `async`, montata in `social.ts` ×2) |
| il pannello | `src/lib/rate-limit-store.ts:94-100`, `admin.ts:901` | `describeRateLimitStore()` legge solo lo store sincrono: con `postgres` acceso direbbe ancora «Conteggio per istanza» |
| il cancello | `scripts/check-resilience.mjs:203-206` | pretende i testi `distributed: false` e `describeRateLimitStore` in `rate-limit-store.ts`: non toglierli |
| la variabile | `src/lib/ambiente.ts:518-529` | `RATE_LIMIT_STORE` dichiarata, area `rate-limit`, con la frase «tranche 1 dopo le fusioni» |

## 2. La cura (in ordine, con i nomi dei file)
1. **`src/lib/server/social-write-guard.ts:22`**: `const rate = await consumeRateLimitCondiviso(
   \`social-write:${ip}\`, 120, 15 * 60_000, getDbTx)`, stessa chiave, stesso `getDbTx` che
   importano le 13 rotte (`tests/rate-limit-t1-152.test.ts:88-105` dice quale import). Header
   `X-RateLimit-Remaining` e `Retry-After` invariati.
2. **`src/lib/server/social-integrity.ts:37-47`**: `consumeSocialMutation` diventa
   `async` → `Promise<RateLimitDecision>`, stesse chiavi `social:<azione>:user:<id>`, stessi
   limiti. I due chiamanti mettono `await`: `contatti-store.ts:483-486` (`consumaLimite` diventa
   asincrona: verifica il tipo della porta che la riceve) e `social-api-helpers.ts:44-49`
   (la funzione diventa `async`, e i SUOI chiamanti `await`: conteggio dal Passo 0).
3. **`src/lib/rate-limit-store.ts:94-100`**: `describeRateLimitStore` aggiunge `modalita`
   (`process.env.RATE_LIMIT_STORE?.trim().toLowerCase() || "memoria"`) e `condiviso`
   (`modalita === "postgres"`), con una `note` vera per i due casi. `store`, `distributed` e il
   testo `distributed: false` restano (cancello di resilienza). Il pannello che legge
   `rateLimit` in `src/app/admin` mostra la modalità: una riga, in italiano, senza chiavi i18n.
4. **`tests/rate-limit-t1-152.test.ts`**: un secondo elenco `CONVERTITE_LIB` con i due file di
   `src/lib/server`, stesse tre asserzioni (zero sincroni, `getDbTx`, import ripulito); il
   totale atteso sale di 2.

Fuori territorio: accendere lo store (variabile su Vercel: Marco); togliere il `CREATE` a
runtime da `rate-limit-store-pg.ts` (201 T3 famiglia 3); `ensure-product-tables`; i limiti
numerici delle policy (voce 36, 272); `check-resilience.mjs`.

## 3. Le prove (prima rosse, poi verdi)
1. Il cricchetto esteso (§2.4): rosso su main (i due file hanno il freno sincrono), verde dopo.
   **Controllo positivo**: rimetti `consumeRateLimit(` in uno dei due → rosso.
2. `tests/rate-limit-describe-228.test.ts`: con la variabile assente `modalita === "memoria"`
   e `condiviso === false`; con `postgres` → `condiviso === true`; `store` e `distributed`
   invariati. Controllo positivo: la variabile con spazi e maiuscole (`" Postgres "`) → `postgres`.
3. Comportamento: con `RATE_LIMIT_STORE` assente, `consumeSocialMutation("contatto", u)` sei
   volte → la sesta `allowed: false` e `getDb` MAI chiamato (spia, idioma
   `tests/rate-limit-t1-152.test.ts:107-135`); con `postgres` e PGlite dietro `getDb` (idioma
   160, prova 4) → stessa decisione dalle righe.
4. Non regressione: `tests/abuse-and-rate-limit.test.ts`, `tests/rate-limit-*.test.ts`,
   `tests/contatti-quota.mock-test.ts` (`npm run test:contatti-quota`), `npm run test:resilience`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:resilience
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: i file toccati e il conteggio dei chiamanti, le prove col numero e i controlli
positivi rossi, i cancelli con l'uscita, e la frase per Marco: «con `RATE_LIMIT_STORE` assente
non cambia niente; per accendere il conteggio condiviso serve la tabella (201 T3 f3) e la
variabile su Vercel». Condizioni di arresto: eccezione dichiarata nel file; più di 10 chiamanti
da convertire; il cancello di resilienza rosso per la descrizione. L'arresto con la misura è
una consegna.
