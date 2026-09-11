# LETTERA D'INCARICO 245 — «Rimuovi dalla mia raccolta» nel generatore, con ripristino (voce 135, tranche 1 interfaccia; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il server della 135 c'è (227, fusa l'11/9): DELETE morbido, ripristino entro
  7 giorni, elenco che filtra. Ma la pagina `/genera-immagini` chiama solo il GET: nessun
  pulsante, nessuna conferma, nessun «Annulla». Tu il 13/8: «ogni immagine deve avere Rimuovi
  dalla mia raccolta con conferma e ripristino breve».
- **Cosa si fa**: un pulsante su ogni immagine conservata, la conferma, l'immagine sparisce,
  un toast con «Annulla» che chiama il ripristino e la rimette dov'era.
- **Chi**: Gemello 1, ramo `claude/245-rimuovi-dalla-raccolta-client`, 2 commit.
- **Fatto quando**: e2e con rotte finte: rimuovi → 1 immagine su 2, DELETE con la chiave
  intatta; Annulla → POST ripristina e di nuovo 2 nello stesso ordine; 404 e 410 gestiti.
- **Non si tocca**: le rotte (Gemello 2), la Privacy, l'archivio legale, `package.json`, i registri.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 135
> (`ROADMAP.md:1088`, chiesta da Marco il 13/8). Server: LETTERA 227
> (`docs/PROMPT-GEMELLO2-227-rimuovi-dalla-raccolta-server.md`), fusa in `edfd7f0b0` (11/9) sui
> commit `ea518d160`+`6e9f2f4dd`+`bf8de93f2`; il suo «Fuori territorio» dice: «pulsante/conferma/
> toast (Gemello 1)». Questa lettera è quello. Ricevuta = commit spinto. Mai su main.
> Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads`: `gemello2/227-rimuovi-dalla-raccolta-server` (fuso); `claude/135-aria-label`
  è un'ALTRA 135 (la 227 lo ha misurato: 0 commit davanti a main); `voce-245-stili` è un ramo
  sugli stili che porta il numero 245 per caso: non c'entra. Nessuna lettera 245 in `docs/`.
- `git grep -n "immagini/.*ripristina\|method: \"DELETE\"" origin/main -- "src/app/(marketing)"`:
  deve dare 0. Se il pulsante esiste già, fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il contratto | `src/app/api/[[...route]]/ai.ts:818-823` | `GET /immagini` → `{ immagini: Tenuta[] }` |
| rimuovi | `ai.ts:824-849` | `DELETE /immagini/:chiave{.+}` → 200 `{ok:true}` · 404 `{ok:false, error:"non-trovata"}` · 401; la chiave **contiene barre** (`generate/<userId>/<id>.png`) e `{.+}` le prende tutte |
| ripristina | `ai.ts:850-868` | `POST /immagini/:chiave{.+}/ripristina` → 200 `{ok:true}` · 404 · 410 `{error:"scaduto", giorni:7}` |
| la finestra | `src/lib/rimozione-raccolta.ts:17` | `GIORNI_RIPRISTINO = 7` (puro, importabile dal client) |
| il client | `src/app/(marketing)/genera-immagini/genera-client.tsx` (1.177 righe) | `Tenuta` `:121-128` {chiave, url, prompt, width, height, createdAt}; stato `tenute` `:282`; `fetch("/api/ai/immagini")` `:374-377` (unica chiamata); `fetch(` in tutto il file: 6, **nessun DELETE** |
| dove sta ogni immagine | `genera-client.tsx:1075-1134` | sezione `genera-tenute` (solo se `tenute.length > 0`), `<ul>` `:1088`, `<li key={img.chiave}>` `:1089-1131` con `Ingrandibile` (`genera-tenuta-ingrandisci` `:1096`) + `ThumbImg` + `<p>` col prompt: **nessun pulsante** |
| le immagini di sessione | `:278, 944-1010` | `images` (appena generate, `genera-result-item`): cosa DIVERSA dalle conservate; dopo `conserva` l'elenco si rilegge `:631` |
| la lingua della pagina | `page.tsx:51`, `dev/genera-preview/page.tsx:35` | `lang="it"`; `useI18n`/`t("`: **0 occorrenze** nella cartella; i testi sono letterali («Scarica» `:993`, «Le tue immagini» `:1078`) |
| toast | `layout.tsx:166` `<Toaster />`; `genera-client.tsx`: `toast` 0 occorrenze | idioma con azione: `planner-calendar-sources-panel.tsx:192-193` `toast.info(msg, { action: { label, onClick } })` |
| conferma | `window.confirm` in 15 file (dashboard/admin) | `src/hooks/use-confirm.tsx` usa `useI18n` (editor) |
| l'e2e di casa | `e2e/test-genera-immagini.mjs:597-640` | pagina `tenute`, `route("**/api/ai/immagini")` con `elenco` di 2 (chiavi `generate/u1/2-b.png`, `generate/u1/1-a.png`), `/dev/genera-preview` (entrato fisso, `genera-preview/page.tsx:39`), conta `[data-testid="genera-tenute"] li` |
| prove server | `tests/rimuovi-raccolta-227.test.ts` | 9/9 su PGlite: il client non ha prove |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la logica pura.** `src/lib/raccolta-elenco.ts`: `senzaChiave(tenute, chiave)`,
   `reinserisci(tenute, voce, indice)` (torna al posto di prima, in coda se l'indice è oltre),
   `esitoRimozione(status) → "fatto" | "non-trovata" | "errore"` (200/404/altro),
   `esitoRipristino(status) → "fatto" | "non-trovata" | "scaduto" | "errore"` (200/404/410/altro),
   `indirizzoImmagine(chiave)` = `/api/ai/immagini/${chiave}` con le barre **intatte** (**D1**:
   `encodeURIComponent` le farebbe `%2F` e il `{.+}` di `ai.ts:824` è scritto per le barre;
   solo i caratteri fuori dall'ASCII sicuro si codificano, segmento per segmento).
2. **Commit 2 — l'interfaccia.** In `genera-client.tsx`, dentro il `<li>` `:1089-1131`, sotto il
   prompt: `<button data-testid="genera-tenuta-rimuovi" aria-label="Rimuovi dalla mia raccolta">`
   (icona `Trash2` di lucide, già importato il pacchetto `:30`). Al clic: `window.confirm(
   "Togliere questa immagine dalla tua raccolta? Potrai annullare per qualche secondo.")`
   (**D2**: l'idioma dei 15 file; `useConfirm` porta `useI18n` in una pagina che non lo ha) →
   `fetch(indirizzoImmagine(chiave), { method: "DELETE" })` → `esitoRimozione`:
   `fatto` → `setTenute(senzaChiave(…))` e `toast("Immagine tolta dalla raccolta", { action:
   { label: "Annulla", onClick: ripristina }, duration: 10_000 })` (**D3**: 10 s di «Annulla»
   nel toast; il server tiene 7 giorni, ma un elenco «Rimosse di recente» è tranche 2);
   `non-trovata` → `toast.error("Questa immagine non è più nella tua raccolta")` e rilettura
   del GET; `errore` → `toast.error("Non sono riuscito a toglierla: riprova")`, elenco intatto.
   `ripristina`: `fetch(indirizzoImmagine(chiave) + "/ripristina", { method: "POST" })` →
   `fatto` → `setTenute(reinserisci(…, voce, indiceDiPrima))` + `toast("Immagine ripristinata")`;
   `scaduto` → `toast.error(\`Il tempo per ripristinare è finito: erano ${giorni} giorni\`)`;
   `non-trovata`/`errore` → `toast.error` e niente reinserimento. Durante la chiamata il
   pulsante è `disabled` (niente doppio DELETE). **D4 (testi)**: in italiano letterale come tutto
   il file (`useI18n` 0 occorrenze, `lang="it"` in `page.tsx:51`): **nessuna chiave i18n**, a
   differenza dell'ordine ricevuto («×36») — una pagina dichiarata italiana con tre frasi
   tradotte sarebbe un'incoerenza, non una traduzione. Da confermare da ZCode.

Fuori territorio: le immagini di sessione (`images` `:278`) e lo storico delle ricette
(`genera-storico` `:1023`: sono prompt, non immagini); l'elenco delle rimosse con ripristino a
7 giorni (tranche 2); la Privacy e l'informativa breve davanti a Genera; l'archivio legale;
le rotte (`ai.ts` è di Gemello 2).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/raccolta-client-245.test.ts`: `senzaChiave` toglie una sola voce e tiene
   l'ordine; `reinserisci` al posto di prima e in coda oltre la fine; `esitoRimozione(200/404/500)`;
   `esitoRipristino(410) = "scaduto"`; `indirizzoImmagine("generate/u1/2-b.png")` =
   `/api/ai/immagini/generate/u1/2-b.png` (nessun `%2F`). **Controllo positivo**: codifica tutta
   la chiave → la prova dell'indirizzo arrossisce.
2. **In browser** `e2e/test-rimuovi-raccolta-245.mjs` da `test-genera-immagini.mjs:597-640`
   (stesso `elenco` di 2, `/dev/genera-preview`): rotte finte `DELETE **/api/ai/immagini/**` →
   200 (conta le chiamate e salva `request().url()`), `POST **/ripristina` → 200;
   `page.once("dialog", d => d.accept())`; clic su `genera-tenuta-rimuovi` della prima → 1 `li`,
   1 DELETE, l'URL contiene `generate/u1/2-b.png` in chiaro; il toast (`[data-sonner-toast]`)
   ha un bottone «Annulla»; clic → 1 POST `…/2-b.png/ripristina` e 2 `li` **nello stesso ordine
   di prima** (leggi i `title` dei `<p>`); dialog rifiutato → 0 DELETE e 2 `li`; DELETE → 404 → 2
   `li` e toast d'errore; ripristina → 410 `{giorni:7}` → 1 `li` e il toast dice «7 giorni».
   Schermate 1440 e 390 (la pagina è a fondo scuro fisso per scelta, `genera-preview/page.tsx:3-5`:
   un tema solo, dichiaralo). **Controllo positivo**: su main il pulsante non esiste e la prima
   sonda conta 0: scrivi il numero.
3. **Non regressione**: `e2e/test-genera-immagini.mjs` (blocco `tenute`: 2 `li`, testi, rapporti),
   `tests/immagini-tenute.test.ts`, `tests/rimuovi-raccolta-227.test.ts` 9/9.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # /genera-immagini ha un pacchetto iniziale sorvegliato (:49): scrivi il numero
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (logica pura + prova; interfaccia + e2e) con: le righe cambiate, l'esito col numero
e i controlli positivi, i cancelli con l'uscita, le due schermate, la frase esplicita su D4
(«testi italiani letterali, nessuna chiave: la pagina è `lang="it"` e non ha `useI18n`»),
D1-D4 da confermare da ZCode. Condizioni di arresto: se Hono ricodifica la chiave e il DELETE
risponde 404 con la chiave in chiaro (misuralo con `curl` sul server locale), o se `sonner` non
rende l'azione nel toast della pagina marketing: fermati con la misura. L'arresto è una consegna.
