# LETTERA D'INCARICO 204 — «Livelli magici» tra le funzioni AI: il nome giusto e la smoke che manca (voce 306, resto della 340; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 340 è fusa oggi (PR #49) e la voce c'è nel menu AI con la corona Pro — ma si
  chiama **«Testo in livelli»** in tutte le 36 lingue, non «Livelli magici». Il pannello che apre
  si chiama «Livelli Magici». Tu cerchi un nome e ne trovi un altro. E la smoke promessa non c'è.
- **Cosa si fa**: la voce del menu prende il nome e la descrizione del pannello (zero dizionari
  toccati), il segno Pro diventa quello di casa, e nasce la smoke: la voce c'è, apre il pannello,
  il free vede la serratura senza una chiamata al server.
- **Chi**: Gemello 1, ramo `claude/204-livelli-magici-tra-le-ai`, 1 commit.
- **Fatto quando**: la smoke legge lo stesso testo sulla voce e sul titolo del pannello.
- **Non si tocca**: `/api/livelli`, `magic-layers-sidebar.tsx` (la serratura), i 36 dizionari.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Marco il 10/9 (P16,
> `docs/RICHIESTE-DI-MARCO.md:113`): «Tra le funzioni AI dovrebbe esserci Livelli magici».
> La LETTERA-340 (cervello 1, `docs/LETTERA-340-livelli-magici-pro.md`) ha consegnato l'ingresso
> serrato e i livelli Pro: fusa in `b0df82eb3` (ramo `claude/340-livelli-magici-pro` a `911dde1a0`).
> **Non è un arresto**: la 340 copre l'ingresso, non il nome; e ROADMAP.md:1163 chiede «smoke
> dedicata», che nel merge non c'è. Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git merge-base --is-ancestor 911dde1a0 origin/main` deve uscire 0 (la 340 è dentro).
- `git grep -n "ai-entra-livelli" origin/main -- e2e tests` deve dare zero: se una smoke è nata
  dopo il 10/9, arresto con la misura.
- Rileggi `ai-sidebar.tsx:637-644`: se `title` è già `t("magicLayers.title")`, arresto.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Voce 306 | `ROADMAP.md:1163` | «il nome non la fa cercare» è una delle tre ipotesi del passo 0; «Prove: la voce appare tra le funzioni AI, apre il pannello suo, smoke dedicata» |
| Il merge della 340 | `git show --stat b0df82eb3` | 45 file: `livelli.ts` +232, `ai-sidebar.tsx` 25, `magic-layers-sidebar.tsx` 71, 36 dizionari +3 (`magicLayers.locked.*`), `tests/livelli-rotta-340.test.ts` +226; **nessun file in `e2e/`** |
| La voce nel menu | `src/features/editor/components/ai-sidebar.tsx:637-644` | `Action` con `title={t("ai.magicLayers")}`, `subtitle={t("ai.magicLayers.subtitle")}`, `corona={!livelliPro}`, `testid="ai-entra-livelli"`, `onClick → onChangeActiveTool("magic-layers")` |
| Cosa ha cambiato la 340 | `git diff b0df82eb3^ b0df82eb3 -- ai-sidebar.tsx` | l'`onClick` (prima: due toast, nessun tool), `corona`, `testid`. **Il `title` non è stato toccato** |
| Il nome | `src/lib/i18n/it.ts:672` | `ai.magicLayers` = «Testo in livelli»; `en-editor.ts:468` «Text into layers»; `de.ts:653` «Text in Ebenen»; `fr.ts:650` «Texte en calques» — 36/36 dicono «testo in livelli» |
| Il nome del pannello | `it.ts:1113` | `magicLayers.title` = «Livelli Magici»; `en-editor.ts:584` «Magic Layers» — 36/36 |
| La descrizione | `it.ts:673` vs `it.ts:1114` | voce: «Trasforma le scritte di un'immagine in testo modificabile» (la metà OCR); pannello `magicLayers.desc`: «Scomponi un'immagine piatta in livelli modificabili» |
| Il segno Pro sulla voce | `ai-sidebar.tsx:104-107` | uno `<span>` con «★ Pro» giallo. Il pannello usa `SegnoPro` (`magic-layers-sidebar.tsx:479,488`); la 340 chiedeva «grafica coerente con la corona PSD» (LETTERA-340:25) |
| La serratura | `magic-layers-sidebar.tsx:474-494` | `magic-layers-locked`, `magic-layers-upgrade`; Pro senza immagine: `magic-layers-select` (495-502); Pro con immagine: `magic-layers-run` (524-537) |
| Il piano | `ai-sidebar.tsx:127-128` | `livelliPro = quotaAi.data?.piano === "pro" \|\| "ultra"` da `useQuotaAi` (`src/app/(dashboard)/account/use-quota-ai.ts`) |
| Chiavi orfane tollerate | `git diff b0df82eb3^ b0df82eb3` | il toast con `ai.magicLayers.go` è stato tolto e la chiave è rimasta: il cancello i18n è passato a 0 difetti (messaggio del merge) |
| L'idioma della smoke | `e2e/smoke-barra-ai-due-fasi.mjs:71-92` | `/demo?strumento=ai`, attesa di `window.__ed && window.__fabric`, clic per testid («mai per parola tradotta», 87-88), rotte registrate PRIMA di aprire la pagina |
| Smoke esistenti | `git grep ai-entra-livelli\|magic-layers-locked -- e2e tests` | **zero** |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **D1 — il nome è quello del pannello, senza toccare i dizionari**: in `ai-sidebar.tsx:639-640`
   `title={t("magicLayers.title")}` e `subtitle={t("magicLayers.desc")}`. Le chiavi
   `ai.magicLayers` e `ai.magicLayers.subtitle` restano nei 36 file (orfane come `.go`: il
   cancello le tollera, misurato sul merge). `ai.magicLayers.pick` è ancora usata (664, 677): resta.
   Il commento sulla riga dice perché: «Marco 10/9: la voce si chiama come il pannello che apre».
2. **D2 — il segno Pro di casa**: in `Action` (104-107) al posto dello `<span>` «★ Pro» si monta
   `<SegnoPro taglia="s" />` (stesso import di `magic-layers-sidebar.tsx`). Se `SegnoPro` non sta
   in 20 px senza spostare il titolo: fermati con lo screenshot, non inventare stili (LETTERA-340:48).
3. **La smoke** `e2e/smoke-livelli-tra-le-ai-204.mjs`, due pagine, rotte registrate prima:
   - **free** (la rotta di `useQuotaAi` risponde `piano: "free"`; contatore su `**/api/livelli**`):
     `ai-entra-livelli` visibile; il suo testo **contiene il testo del titolo del pannello**
     (`ToolSidebarHeader` di `magic-layers-sidebar.tsx:467-470`) letto con `textContent` dopo il
     clic — lo stesso `t("magicLayers.title")` da entrambe le parti, in qualunque lingua parta la
     demo; il clic mostra `magic-layers-locked`; il contatore di `/api/livelli` è **0**.
   - **pro** (`piano: "pro"`): il clic mostra `magic-layers-select`, `magic-layers-locked` = 0.
   Zero chiavi i18n nuove, zero rotte nuove.

Fuori territorio: la scomposizione vera (FAL_KEY, prova con l'account Pro: la fa ZCode), la rotta
`/api/livelli`, il taglio oggetto free, l'ordine delle voci nel menu AI.

## 3. Le prove (prima rosse, poi verdi)
1. **La smoke è rossa su main**: su `05fcc4ce3` il testo della voce («Text into layers» in demo)
   non contiene il titolo del pannello («Magic Layers») → rossa; sul ramo verde.
   **Controllo positivo della serratura**: con la rotta a `pro` la sonda «`magic-layers-locked`
   visibile» deve arrossire; con `free` deve essere verde. Scrivi entrambi gli esiti.
   **Controllo positivo del contatore**: prima del gesto la pagina ha già fatto ≥ 1 richiesta a
   `/api/**` (contala): un contatore che vede 0 dappertutto è rotto, non una buona notizia.
2. **Non regressione**: `e2e/smoke-barra-ai-due-fasi.mjs`, `e2e/test-prompt-italiano.mjs`,
   `e2e/test-magic-layers.mjs` (toolbar → pannello, 125-136) verdi con gli stessi numeri;
   `tests/livelli-rotta-340.test.ts` intatto.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # nessuna chiave nuova: deve restare a 0 difetti
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: le righe cambiate (due file + la smoke), l'esito della smoke in free e in pro col
numero e i controlli positivi, i cancelli con l'uscita, due schermate del menu AI (chiaro/scuro) con
la voce e il segno Pro, e ciò che non hai fatto. Condizioni di arresto: se `useQuotaAi` in demo non
passa dalla rotta che credi (leggi `use-quota-ai.ts` prima), o se il titolo non entra in una riga a
360 px, fermati e scrivi la misura: l'arresto con la misura è una consegna.
