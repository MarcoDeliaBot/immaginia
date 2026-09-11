# LETTERA D'INCARICO 268 — il registro delle generazioni porta le OPZIONI scelte (voce 117, tranche «opzioni»; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 331 ha aperto il registro `generazione_ai`, ma la riga non porta nessuna
  opzione scelta dall'utente (stile, rapporto, misure) — e la generazione principale
  (`/generate-image`) non ci scrive affatto. La console non filtra e non esporta.
- **Cosa si fa**: colonna `opzioni` (JSON versionato), `generate-image` entra nel registro con
  le sue opzioni, le 4 rotte già collegate passano le loro; console con filtri e CSV.
- **Chi**: Gemello 2, ramo `gemello2/268-registro-generazioni-opzioni`, 3 commit.
- **Fatto quando**: una generazione dalla pagina `/genera-immagini` lascia una riga con
  `opzioni.ratio` e `opzioni.stile`; la console filtra per operazione/esito/stile; il CSV scende.
- **Non si tocca**: la retention (è la 363 della CODA, decisione di Marco); `admin-migrations.ts`
  (congelato dall'8/9); `ROADMAP.md`, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Nasce dalla
> riga 117 (Marco 12/8: «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»)
> e dal residuo della LETTERA 331 (fusa il 10/9: tabella + console). Lettere vicine: 343
> (segno «migliore» su `immagine_generata`, migrazione 0013, stessa console) e 363 della CODA
> (retention). Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since="2026-09-11" --grep="343"` e `git grep -n miglioreIl origin/main
  -- src/app/admin/generazioni`: se la 343 è fusa, parti dal suo stato della console (stesso
  `page.tsx`/`vista.tsx`) e prendi il numero di migrazione DOPO il suo.
- `git grep -n -E "opzioni" origin/main -- src/lib/server/registro-generazioni.ts`: se dà
  righe, qualcuno è passato prima: fermati e scrivilo.
- Ramo `claude/331-registro-generazioni` (sha `86bf8b298`): 3 commit non in main per sha
  (60de2b338 = la 331 stessa, fusa con altro sha; a2845f55a = `tests/vettoriale-335.test.ts`,
  **non in main**; 86bf8b298 = la 338, in main: 10 chiavi `video.voce.*` in `it.ts`). Non lo
  usi come base: parti da `origin/main`.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| La tabella | `drizzle/0007_registro_generazioni.sql:8-17`, `admin-migrations.ts:2781-2798` (v69) | 8 colonne: id, createdAt, userId, operazione, modello, esito, costoStimatoEuro, dettaglio. **Nessuna** colonna per opzioni, prompt, stile, rapporto, lingua |
| Non è in drizzle | `src/db/schema.ts` | `git grep generazione_ai -- src/db/schema.ts` = 0 righe: la tabella non è dichiarata |
| Il writer | `src/lib/server/registro-generazioni.ts:20-31` | `RigaGenerazione` = userId, operazione, modello, esito, costoStimatoEuro?, dettaglio? (≤500). INSERT-only (33-52), non lancia mai |
| Chi scrive | `livelli.ts:191,203,219`, `outpaint.ts:179,196`, `ricostruisci.ts:170,187`, `segmenta.ts:159,186` | 9 chiamate in 4 rotte |
| Chi NON scrive | `ai.ts` (`/generate-image` 421, `/avvia` 607, `/ritira` 707), `ingrandisci.ts`, `vettoriale.ts`, `voce.ts`, `genera-da-schizzo.ts` | 0 chiamate: la generazione principale non è nel registro |
| Le opzioni oggi | `ai.ts:426-430` e `612-614` | il corpo accetta solo `prompt` (2-2000) e `ratio` (stringa ≤40) |
| Lo stile muore nel client | `src/app/(marketing)/genera-immagini/genera-client.tsx:551` | `body: {prompt: buildImagePrompt(prompt, style), ratio}`: lo stile è cotto nel prompt, il server non lo vede |
| Il catalogo | `src/lib/image-prompt.ts:19,29,43,51,63` | `IMAGE_RATIOS`, `isImageRatio`, `ratioSize`, `IMAGE_STYLES`, `isImageStyle` |
| Opzioni delle altre rotte | `outpaint.ts:31-32`, `livelli.ts:50`, `ricostruisci.ts:37`, `segmenta.ts:27` | `direzione`+`pixel`; `prompt?` (≤600); `mask`; nessuna |
| Il punto di successo | `ai.ts:239-256` | `dipendenzeConsegna(c)` con `conta: () => segnaOperazione(c, "generate-image")` |
| Il cancello che conta | `scripts/check-roadmap-consistency.mjs:3429-3435` | pretende quel letterale UNA volta e `await segnaOperazione(c, ` ≥ 2: non riscriverli |
| La console | `src/app/admin/generazioni/page.tsx:69-79`, `vista.tsx:124-165` | SELECT senza filtri, `LIMIT 100` (`generazioni-limiti.ts:3`), 7 colonne, nessuna pagina, nessun export |
| CSV in casa | `src/app/api/[[...route]]/short-links.ts:69` | l'unico `text/csv; charset=utf-8` del server: è l'idioma |
| Numero migrazione | `docs/CODA-344-371.md:5-7`, `docs/LETTERA-343-*.md:21-24` | 0012 alla T3, 0013 alla 343: la tua è la **prima libera al ribase** (oggi 0014) |
| Conteggio congelato | `tests/migra-db-194.test.ts:111` | `assert.equal(r.pending.length, 12)`: si aggiorna e si dichiara |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la colonna.** `drizzle/00NN_generazione_opzioni.sql`:
   `ALTER TABLE IF EXISTS "generazione_ai" ADD COLUMN IF NOT EXISTS "opzioni" jsonb NOT NULL
   DEFAULT '{}'::jsonb` + voce in `drizzle/meta/_journal.json` + `meta/00NN_snapshot.json`
   (copia del precedente, id nuovi). Dichiara `generazioneAi` in `src/db/schema.ts` con le 9
   colonne (specchio del DDL di 0007: la tabella oggi non c'è). `migra-db-194.test.ts:111` sale
   di uno (o due se la 0013 è entrata) e lo dichiari. In `registro-generazioni.ts`:
   `opzioni?: Record<string, unknown>` in `RigaGenerazione`; l'INSERT scrive
   `${JSON.stringify({ v: 1, ...riga.opzioni })}::jsonb`. Secondo parametro iniettabile
   `dip = { execute: (q) => db.execute(q) }` (idioma `quota-persona.ts:118`), così la prova gira
   su PGlite. Il writer resta INSERT-only e senza `throw` (prove 331:75-82 restano verdi).
2. **Commit 2 — le opzioni per rotta.** In `ai.ts` il corpo di `/generate-image` (426-430) e
   `/avvia` (612-614) accetta `stile: z.string().max(40).refine(isImageStyle).optional()`
   (D1: uno stile ignoto è 400, non silenzio). `genera-client.tsx:551` manda anche `stile: style`
   (il prompt resta cotto: nessun cambio di ricetta). Misura come `/avvia` serializza `lavoro` e
   come `/ritira` lo rilegge (607-760): se ratio/stile non viaggiano nel biglietto, ci entrano.
   Registra al punto di successo e di errore di `/generate-image` e `/ritira` con
   `opzioni: { ratio, stile, larghezza: size.width, altezza: size.height, prompt: prompt.slice(0, 2000) }`
   e `modello` = il fornitore che `generaEConsegna` riporta nell'esito (mai una stringa fissa).
   Le 9 chiamate esistenti passano le loro: outpaint `{direzione, pixel}`, livelli `{prompt?}`,
   ricostruisci `{conMaschera: true}`, segmenta `{}`. I letterali contati dal cancello
   (`ai.ts:255` e i due `await segnaOperazione(c, `) non cambiano di un carattere.
3. **Commit 3 — filtri e CSV.** In `registro-generazioni.ts` un lettore
   `leggiRegistroGenerazioni({ operazione?, esito?, chi?, stile?, da?, a?, pagina })` (solo
   SELECT, `LIMIT RIGHE_MASSIME OFFSET`, stile via `"opzioni"->>'stile'`). `page.tsx` legge i
   `searchParams` (Next 15: sono una Promise) e li passa al lettore; sopra la tabella un form GET
   senza JavaScript con i sei campi e la paginazione `?pagina=`. Rotta nuova
   `src/app/api/[[...route]]/admin-generazioni.ts` con fabbrica a dipendenze iniettate (idioma
   `admin-quota-persona.ts:178`), `GET /csv` dietro `allowAdminRead`, stessi filtri, intestazioni
   `text/csv; charset=utf-8` + `Content-Disposition: attachment`, virgolette raddoppiate; ogni
   export scrive `logActivity(adminId, "generazioni-export", undefined, JSON dei filtri)`
   (`src/lib/activity.ts:13`: riga 117 vuole «chi, quando e perché»). Montata in `route.ts`
   accanto alla 159: `.route("/admin/generazioni", adminGenerazioni)`.

Fuori territorio: retention (363, decide Marco); `ingrandisci`, `vettoriale`, `voce`,
`genera-da-schizzo` nel registro (tranche dopo, una riga l'una quando la forma esiste); lo
`stile` mandato dalla barra dell'editor (`use-generate-image.ts:229`, Gemello 1, una riga);
etichette tradotte di stile/rapporto (la riga porta gli ID; l'etichetta la dà `IMAGE_STYLES`
alla lettura); sfocatura delle anteprime e poteri di moderazione della riga 117.

## 3. Le prove (prima rosse, poi verdi)
1. **PGlite** `tests/registro-generazioni-268.test.ts` (idioma `moderazione-propostoda-219.test.ts:4,18`):
   applica 0007 e la tua migrazione; il writer con `dip` finto inserisce una riga con
   `opzioni: {ratio: "16:9", stile: "acquerello"}`; rilettura `"opzioni"->>'stile'` =
   `acquerello` e `"opzioni"->>'v'` = `1`. **Controllo positivo**: senza la tua migrazione
   l'INSERT con `"opzioni"` fallisce e la prova arrossisce.
2. **Il lettore**: 20 righe finte (3 operazioni × 2 esiti, 2 stili): filtro `operazione=outpaint`
   dà il conto giusto, `stile=acquerello` idem, `pagina=2` con `RIGHE_MASSIME` finto = 8 dà le 4
   restanti. Controllo positivo: togli il WHERE dello stile → rosso.
3. **La rotta CSV**: `app.request("/csv?esito=errore")` con `allow` finto: 200, `text/csv`, prima
   riga d'intestazione, N righe, virgolette nel `dettaglio` raddoppiate; senza ruolo → 401; la
   dipendenza `logActivity` finta è stata chiamata una volta. Controllo positivo: togli la chiamata
   a `logActivity` → rosso.
4. **Strutturale**: `ai.ts` contiene `registraGenerazione` (oggi 0) e ancora UNA volta il
   letterale di `check-roadmap-consistency.mjs:3429`; `genera-client.tsx` manda `stile`. La prova
   di rendering della 331 (`registro-generazioni-331.test.ts:48`) estesa: il form dei filtri e la
   colonna «opzioni» compaiono nella pagina.
5. **Non regressione**: `registro-generazioni-331.test.ts` 4/4, `migra-db-194.test.ts` col conto
   nuovo, `node scripts/check-roadmap-consistency.mjs` verde (legge `ai.ts:3429-3435`).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
node scripts/check-roadmap-consistency.mjs
```
Nessuna chiave i18n (la console Admin è in italiano fisso, come `vista.tsx:126-146`).
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit con: il numero di migrazione preso al ribase e il conto di `migra-db-194` nuovo; le
righe cambiate per file; l'esito delle prove col numero e i tre controlli positivi; l'uscita dei
cancelli; un CSV d'esempio di 3 righe incollato nel messaggio. Se scopri che `/ritira` non può
sapere le opzioni senza toccare la firma del biglietto oltre un campo, fermati e scrivilo.
Condizioni di arresto: `opzioni` già in `generazione_ai`; una PR aperta della 343 che riscrive
`page.tsx` (allora aspetti la fusione e ribasi); il cancello 3429 che diventa rosso.

## Nota del cervello di cantiere sul numero della migrazione (12/9)

Il numero `00NN` scritto in questa lettera è un **segnaposto**. La regola è una sola: la
migrazione prende il **primo numero libero al ribase**, subito prima del push. Oggi la 0012 è
riservata alla T3a (lettera 257): se la 257 non è ancora fusa, salta la 0012. Se un'altra lettera
ha preso il tuo numero nel frattempo, rinumera file, journal e snapshot e scrivilo in ricevuta.
GLM cervello le fonde una alla volta e dichiara i conti del migratore a ogni fusione.
