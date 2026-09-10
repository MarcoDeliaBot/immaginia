# LETTERA 216 — ARRESTO: la rotta dell'outpainting (voce 254) esiste, è fusa dal 3/9 e si chiama `/api/outpaint`; il contratto dettato alla 207 è sbagliato (esecutore previsto: Gemello 2)

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. ROADMAP riga
> 1135 (voce 254) dice «🔴 NON INIZIATA — SBLOCCATA» e registra le decisioni di Marco del 30/8:
> FLUX.1 Fill [dev] via API Replicate, 0,04 $/immagine, «pesi non commerciali: SOLO API»;
> «quota = quella del generatore immagini (gratis ridotta, Pro/Ultra ampia)». Il registro
> è fermo al 30/8: il codice no.

## La misura che ferma la lettera

| cosa | dove | misura |
|---|---|---|
| la rotta | `src/app/api/[[...route]]/outpaint.ts` (208 righe), montata in `route.ts:80,181` | nata `c4748b274` (3/9, ramo `chatgpt/fal-ai-250-254`, fuso `a5f226d04`); quota `3833834cc` (4/9, inc. 119); tetto globale `6c0e55e2a` (4/9, inc. 120); registro `80a64d1f9` (9/9, lettera 331) |
| il modello | `src/lib/server/fal-client.ts:3` `FAL_OUTPAINT_MODEL = "fal-ai/flux-pro/v1/fill"` | **fal, non Replicate**; prezzo `src/features/ai/tetto.ts:43` 0,05 $ |
| la scelta fal | `88ce2fc2f` (3/9): «Marco ha il conto fal con crediti (2,76)»; `05fcc4ce3` (oggi): FAL_KEY su Vercel dalle 18 | la decisione del 30/8 (Replicate) è superata nei fatti, non nel registro |
| la quota | `src/features/ai/quota.ts:47` (`OPERAZIONI_CARE`) | conta come le altre care |
| il gate Pro | `outpaint.ts:135-137` | **403 `premium-required`** per chi non è Pro: il Free NON la usa — contro «gratis ridotta» del 30/8 |
| il corpo | `outpaint.ts:126-131`, `src/lib/server/outpaint-image.ts:5` | `{ image, direzione: "sinistra"\|"destra"\|"alto"\|"basso", pixel }`; lato massimo 4096 (`:16`) |
| le risposte | `outpaint.ts:131,134,137,147,150-157,186-190,202` | 400 `richiesta-outpaint-non-valida` · 401 · **403** `premium-required` · 429 `outpaint-rate-limit` (5/min utente+IP) o `quota-ai` · 200 `{url,width,height}` · 502 `outpaint-failed` |
| le prove | `tests/outpaint-route.test.ts` (8 prove, fal finto, zero rete), `tests/outpaint-image.test.ts` | l'idioma della 147 è nato qui |
| l'interfaccia | `src/features/editor/components/ai-sidebar.tsx:398-441` (`runExpand` → `POST /api/outpaint`), `:782` (modo `expand`) | esiste e chiama la rotta |
| difetti visti | `ai-sidebar.tsx:810` «Espansione: N px», `:829` «Espandi immagine» | **testo italiano fisso** in JSX (regola delle 36 lingue) |
| e2e | `git grep -l outpaint origin/main -- e2e` | **0 file**: manca «e2e su immagine vera, dimensioni misurate» (criterio della voce) |

Una lettera «costruisci `POST /api/espandi` con 402 e direzione `su|giu|tutte`» avrebbe fatto
una seconda rotta accanto alla prima, con un contratto diverso da quello che la UI già usa.

## Cosa resterebbe, e a chi

1. **Lettera 207 (Gemello 1)**, già scritta in questa cartella, ha misurato lo stesso (sue
   righe 17-18 e 34) e lavora su `/api/outpaint` con 403 e quattro direzioni: è coerente. Il
   contratto sbagliato (`/api/espandi`, 402, «su/giu/tutte») stava solo nell'incarico di
   questa 216: non va in nessuna lettera.
2. **Marco / ZCode** (D1): confermare fal `flux-pro/v1/fill` a 0,05 $ al posto di Replicate a
   0,04 $, e decidere se il Free entra con la quota dei 40 (30/8) o resta 403 (codice).
   Se entra: una lettera corta per Gemello 2 — `outpaint.ts:135-137` da gate a quota,
   `tests/outpaint-route.test.ts:95` rovesciata, ZERO chiamate a fal per il Free a quota 0.
3. **Gemello 1**: i testi fissi (`:810`, `:829` e gli altri che la 207 conta: 8) → chiavi
   `ai.expand.*` in 36 lingue. È il punto 1 della cura della 207: non si duplica.
4. **e2e** (chi ha il browser): immagine vera, dimensioni misurate prima/dopo, FAL_KEY solo
   in ambiente e mai in un file; senza chiave la prova si dichiara «saltata», non verde.
5. Registro (cervello): riga 1135 → stato reale, modello, prezzo, gate.
