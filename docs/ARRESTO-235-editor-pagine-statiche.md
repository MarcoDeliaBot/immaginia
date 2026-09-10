# LETTERA 235 — ARRESTO: la voce 90 è già coperta da `534dfbcec` (14/8) + `tests/pagine-collegate.test.ts` / la premessa è falsa

> Squadra di riserva del cervello di cantiere, 10/9/2026, misurato su `origin/main` a `05fcc4ce`.
> ROADMAP riga 1077 (voce 90) dice ancora: «Consegnata come ✅ Fatto, ma per un terzo …
> `EDITABLE_PAGES = { home, modelli, gallery }` … una sola chiamata, `localized-landing.tsx:133`».
> Il codice dice un'altra cosa da 27 giorni. Nessun `## ✅` nel changelog (173 righe `## ✅`,
> zero con «voce 90»), `git log --grep "voce 90"` vuoto: il lavoro è in main senza registri.

## La misura che lo dimostra
| cosa | dove | misura |
|---|---|---|
| l'elenco | `src/lib/page-content.ts:52-67` | **11 slug**: home, modelli, prezzi, collage, diagrammi, immaginia-vs-canva, sottotitoli, rimuovi-sfondo, prova, beta, changelog; `gallery` tolta di proposito (:46-50: client-side, testi da i18n) |
| i lettori | `src/lib/server/contenuto-pagina.ts:32-35` | importata da 7 `page.tsx` (beta, changelog, immaginia-vs-canva, modelli, prezzi, prova, rimuovi-sfondo) e da `tool-landing.tsx:3` (collage, diagrammi, sottotitoli con `pagina=`); home via `getPublishedPageContent("home")` in `localized-landing.tsx:134` |
| la prova | `tests/pagine-collegate.test.ts` | mappa `CONSUMER` :295-306 (11 slug → file → forma), verifica **AST** col compilatore; «gli slug sono esattamente gli undici» (:274); «nessun consumer legge il contenuto di un'altra pagina» (:399); rendering vero con `react-dom/server` |
| il commit | `534dfbcec` 14/8 «feat: collega davvero le pagine dichiarate modificabili» | corpo: «undici slug, undici lettori»; fuori perimetro dichiarato: lingua del contenuto, bozze, anteprima, ripristino, tema globale, home (voce 44) |
| la rotta | `src/app/api/[[...route]]/admin-pagine.ts` | `.get("/pages/:page")` :125, `.post(` :176, `logActivity("page_content_publish")` :208; usa `EDITABLE_PAGES` :56,147-149 |
| la tabella | `git grep page_content origin/main -- src/db` → 0 | non dichiarata in `schema.ts`; creata da `src/lib/server/admin-migrations.ts:594-604` (congelato dall'8/9); `drizzle/` arriva a `0007_registro_generazioni`, nessuna migrazione la porta |
| le prove del server | `tests/page-content.test.ts`; `scripts/prova-44-lock-pagine.ts` | la seconda vuole un PostgreSQL vero via `DATABASE_URL` (:37,66-70), non PGlite |

La premessa «funziona solo per la home» è falsa oggi: 11 pagine si modificano, si pubblicano e
si leggono, con la prova che lo dimostra e un controllo positivo (slug scambiato → rosso).

## Cosa resterebbe, se il cervello vuole aprire una voce nuova
1. **Registri** (cervello, non esecutore): la riga 1077 va riscritta e la voce chiusa nel changelog.
2. **Residuo misurato, piccolo**: due pagine-strumento stanno in `TOOL_PAGES` (`tool-landing.tsx`)
   ma non in `EDITABLE_PAGES`: `genera-immagini` (90 righe, `lang="it"`, layout proprio, `auth`)
   e `converti-video-audio` (74 righe, layout proprio); `integrazioni`/`integrations` (145) idem.
   `video` (3662 righe, client, `useI18n`) e `gallery` (417, idem) sono escluse dalla regola di
   :46-50; `font` (132, nessun segnale) da classificare. Una micro-tranche «forma diretta» per 3
   pagine, con la mappa `CONSUMER` estesa: solo se Marco la chiede.
3. **`page_content` in `schema.ts`**: non serve all'editor (SQL grezzo in `page-content-core.ts:186-313`,
   iniettabile: è così che la prova AST lo esercita). Se si decide di dichiararla:
   `drizzle/0008_page_content.sql` idempotente (`CREATE TABLE IF NOT EXISTS`, stessa DDL di
   `admin-migrations.ts:594-604`) + journal + snapshot copia → **201 T3 (famiglia 3)**, mai negli
   `ensure*` né in `admin-migrations.ts`.
4. **La lingua del contenuto** (un solo testo per pagina, dichiarato fuori perimetro il 14/8) è il
   residuo vero, ed è materia della lettera 234 (tranche 2 della voce 183), non della 90.

Nessun file da scrivere per l'esecutore. Il cervello decide se sostituire la voce.
