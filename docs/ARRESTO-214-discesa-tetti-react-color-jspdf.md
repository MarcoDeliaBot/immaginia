# LETTERA 214 — ARRESTO: la premessa è falsa. `react-color` e `jspdf` sono GIÀ pigri; la discesa della voce 292 non passa di lì (esecutore previsto: Gemello 1)

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La coda del
> cervello (scheda 5f245efe5 del 7/9 e 215d1546b di oggi) dice «react-color e jspdf ancora
> statici». Misurato sui file: è vero solo dentro due foglie che il resto del grafo raggiunge
> con `import()`. Nessun ramo `claude/214-*` e nessuna lettera in `docs/` copre la voce 292;
> il file `docs/PROMPT-GEMELLO-292-CHIAVI-DOPPIE.md` citato da ROADMAP (riga 39) NON è su
> `origin/main` (elenco `docs/`: zero riscontri).

## La misura che ferma la lettera

| cosa | dove | misura |
|---|---|---|
| `react-color` statico | `src/features/editor/components/color-picker-controls.tsx:3` | vero, ma è una **foglia** |
| chi carica la foglia | `color-picker.tsx:16-20` | `lazy(() => import("…/color-picker-controls"))`, unico importatore in `src` |
| dal quando | commit `b3dd5de8c` (16/8) «restore quality budgets via lazy boundaries» | guardia: `tests/color-picker-differito.test.ts` |
| `jspdf` statico | `editor-pdf-export.ts:3`, `planner-pdf.ts:1` | i due moduli si raggiungono con `import()`: `editor-exporters.ts:350`, `planner-client.ts:136/154/168`, `planner-commerce-package.ts:163` |
| altri usi di `jspdf` | `generazione-serie-dialog.tsx:167`, `serie-export.ts:126`, `serie-pannello.tsx:190` | tutti `await import("jspdf")` |
| unici statici veri | `planner.worker.ts:3` (worker), `src/lib/server/planner-export.ts:12` (server) | fuori dal pacchetto dell'editor; `planner-font-loader.ts:1` è `import type` |
| cosa somma il tetto | `scripts/check-quality-budgets.mjs:1469-1472`, `:1515-1527` | chunk iniziali della rotta + i chunk `next/dynamic` dell'Editor |
| la regola del raw | `:1594-1596` | «`rawTot` somma tutti i chunk, compresi quelli differiti: il pigro non toglie un byte» |
| tetti di oggi | `:1704` raw 1_720_000 · `:1737` gzip 527_500 | alzati il 7/9 da `b3931f5ef` CON la riga `tetto:` (1.690.000→1.720.000, 520.000→527.500) |
| la nota del 5/9 (voce 115) | `:1731-1735` | «dynamic NON scende: il primo carico paga funzioni vere» |
| chiavi doppie in `en.ts` | `src/lib/i18n/en.ts` su origin/main: 27.503 B, 532 chiavi piatte, **0 doppie** | il dizionario è spezzato in 39 file `en-*.ts`; 35 doppie tolte il 4/9 (`afa793120`). Le «94» della voce 292 non le ho rimisurate sui 39 file |

Quindi: estrarre pigro `react-color` e `jspdf` è lavoro già fatto (16/8). Il peso che gli
resta nel tetto — se c'è — non lo si legge da git: serve una build e l'elenco dei file
sommati (`file` a `:1515`). **Non misurato**: se i due chunk `lazy` compaiono in quell'elenco.
La lettera come scritta avrebbe prodotto un commit senza guadagno e senza riga `tetto:`.

## Cosa resterebbe, se il cervello vuole la discesa

1. **Una misura, non una lettera**: dopo `npm run build`, stampare l'elenco dei file sommati
   dal blocco `:1515-1527` e pesare a parte i chunk di `color-picker-controls` e
   `editor-pdf-export`. Se ci sono dentro, la lettera 214 rinasce su quel numero.
2. La leva che il cancello stesso indica (`:1275-1282`, `:1298-1306`): il chunk del dizionario
   inglese, **98.501 B** all'apertura dell'editor, «il guadagno vero, vale dieci volte questo
   scatto»; tocca `TranslationKey = keyof typeof en` (`src/lib/i18n/index.ts`). È una lettera
   per Gemello 1 con contratto di tipo esplicito, 2-3 commit, e la riga `tetto:` in discesa.
3. Le «94 chiavi doppie»: rimisurarle sui 39 `en-*.ts` (una riga di `sort | uniq -d`
   per file) prima di promettere che «quando fuse, i tetti scendono».
4. Registro (cervello, non esecutore): ROADMAP riga 39 cita un prompt che non esiste.
