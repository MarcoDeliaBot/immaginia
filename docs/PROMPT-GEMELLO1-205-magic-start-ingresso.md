# LETTERA D'INCARICO 205 — Magic Start: l'ingresso nell'editor (voce 148, tranche 2; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: Magic Start esiste solo come modulo puro (`magic-start.ts`, 7 prove verdi dal 17/8):
  dal prompt a una proposta a livelli. Nessuna riga dell'editor lo chiama: chi apre un foglio
  bianco non lo trova.
- **Cosa si fa**: una voce «Magic Start» nel menu Magia AI: scrivi una frase, premi, il foglio si
  riempie di livelli veri (titolo, sottotitolo, corpo, forme), modificabili. Tutto in locale,
  zero chiamate al server. Provato in browser.
- **Chi**: Gemello 1, ramo `claude/205-magic-start-ingresso`, 2 commit.
- **Fatto quando**: la smoke scrive «invito compleanno» e conta ≥ 3 textbox veri sul canvas.
- **Non si tocca**: `magic-start.ts` e le sue 7 prove, Magic Design, i motori a pagamento.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. ROADMAP.md:1108:
> «prima tranche consegnata il 17/8 (`400ba46b`) … restano l'ingresso nell'editor, le scelte
> grafiche e la prova in browser». Confine di Marco: «ogni proposta deve nascere modificabile e
> piacevole»; criteri: «dal prompt alla tela in un passo; livelli veri; accessibile da tastiera,
> telefono e 36 lingue». Questa lettera = l'ingresso + la prova in browser. Le scelte grafiche
> sono la tranche 3. Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Su origin esiste `claude/303-magic-start` a `53fb78aa`: **è un antenato di main** (`merge-base
  --is-ancestor` esce 0; `git log origin/main..53fb78aa` è vuoto; `diff --stat` vuoto). Un nome
  senza lavoro. Non lo usi e non lo tocchi: ne decide il cervello. Ricontrolla che sia ancora vuoto.
- `git grep -n "magic-start\|Magic Start" origin/main -- src` deve dare solo
  `src/app/(marketing)/roadmap/contenuti.ts` (36 righe di copy): se compare in `src/features`,
  qualcuno ha fatto l'ingresso — arresto con la misura.
- Nessuna LETTERA/PROMPT 148 o 205 in `docs/`. `tests/versioni-rotte-148.test.ts` è un'altra
  «148» (le rotte delle versioni): omonimia, non sovrapposizione.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Il modulo puro | `src/features/editor/utils/magic-start.ts:1-8` | «Questo modulo è PURO … Il rendering lo fa l'editor con i suoi Fabric veri» |
| Cosa esporta | `magic-start.ts:10-45, 66, 81, 98` | `ScopoProposta`, `ScelteMagicStart {prompt, formato{larghezza,altezza}, brandKit?}`, `OggettoProposto {tipo titolo/sottotitolo/corpo/forma/immagine, x, y, larghezza, altezza, coloreTesto?, coloreSfondo?, dimensioneFont?, allineamento?, indicazione}`, `PropostaMagicStart {scopo, oggetti, sfondo, suggerimento}`, `riconosciScopo`, `estraiTitolo`, `componiProposta` |
| Le coordinate | `magic-start.ts:116-127` | relative al foglio (`x: larghezza*0.1`): vanno traslate su `left/top` del workspace |
| Le prove | `tests/magic-start.test.ts:12-60` | 7 `test(...)`: scopo, titolo, livelli veri, Brand Kit, formati piccoli, banda promo, suggerimento |
| Chi lo usa | `git grep magic-start -- src` | **solo** `src/app/(marketing)/roadmap/contenuti.ts` (copy in 36 lingue): zero ingressi nell'editor |
| Il foglio bianco nasce | `src/app/(dashboard)/cockpit/create-card.tsx:188-204`, `cockpit-header.tsx:132` | `cockpit-path-blank` → `createDesign(t("dash.untitled"), 1080, 1080, "blank")`; `it.ts:54,607` «Nuovo progetto · Un foglio bianco in un progetto nuovo» |
| Lo strumento all'avvio | `src/app/editor/[projectId]/page.tsx:41-42`, `editor.tsx:219,1298` | `?strumento=` apre un pannello all'avvio, in demo e nel progetto vero |
| Il menu Magia AI | `src/features/editor/components/ai-sidebar.tsx:77` | `type Mode = "menu" \| "genera" \| "scrivi" \| "magic" \| …` (9 modi); le `Action` del menu 606-693; «Magic Design (beta)» ha il titolo **scritto fisso** (608), non una chiave |
| Il gemello a pagamento | `ai-sidebar.tsx:305-323` | Magic Design: `useMagicDesign` chiama il server, `applyMagic` → `buildMagicDesign(editor, spec)`, poi `onChangeActiveTool("select")` |
| Come si disegna una proposta | `src/features/editor/utils/magic-design.ts:75-191` | `ws = editor.getWorkspace()` → L/T/W/H; `editor.changeBackground(p.bg)`; `fabric.Textbox`/`Rect`/`Circle` in `objs`; `canvas.add` (188), `setActiveObject(headline)`, `requestRenderAll` |
| Il salvataggio | `src/features/editor/hooks/use-canvas-events.ts:83-86` | `object:added` → `save()`: chi fa `canvas.add` è già salvato |
| Il Brand Kit nell'editor | `ai-sidebar.tsx:48` | `useBrandKit` già importato qui |
| Fabric in Node | `tests/composizioni-277-foglio.test.ts:24-88` | JSDOM acceso PRIMA di fabric, stub di `getContext` (50), `new fabric.Canvas(null, …)` (87-88) |
| La smoke della barra AI | `e2e/smoke-barra-ai-due-fasi.mjs:71-92` | `/demo?strumento=ai`, attesa `window.__ed && window.__fabric`, clic per testid, rotte registrate prima |
| Tetti | `scripts/check-quality-budgets.mjs:1782` | JS iniziale editor raw ≤ 436 000 B; `ai-sidebar.tsx` (1135 righe) non ha tetto di righe |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **Il disegnatore** `src/features/editor/utils/magic-start-render.ts` (nuovo, ~80 righe):
   `disegnaProposta(editor, proposta)` sull'idioma di `buildMagicDesign` (75-191): legge il
   workspace, `changeBackground(proposta.sfondo)`, poi per ogni `OggettoProposto`:
   titolo/sottotitolo/corpo → `fabric.Textbox(testo, { left: L+x, top: T+y, width, fontSize,
   fill: coloreTesto, textAlign })` (sinistra/centro/destra → left/center/right);
   forma → `fabric.Rect` con `fill: coloreSfondo`; immagine → **D1**: un `fabric.Rect` segnaposto
   con bordo tratteggiato e `fill: coloreSfondo` — nessun motore d'immagini in questa tranche,
   zero costi. Ogni oggetto porta `name: "magic-start:<tipo>"` (la prova e il pannello Livelli lo
   leggono). `canvas.add` per ciascuno, `setActiveObject` sul titolo, `requestRenderAll`.
   Le `indicazione` non si mostrano (italiano fisso nel modulo puro: mostrarle in 36 lingue è
   tranche 3).
2. **L'ingresso** in `ai-sidebar.tsx`: `Mode` += `"magicstart"`; nel menu, subito dopo «Magic
   Design (beta)» (606-611), una `Action` con titolo fisso «Magic Start» (**D2**: nome di prodotto,
   come il fratello alla riga 608 — così il cancello i18n non lo scambia per inglese di ripiego),
   `subtitle={t("ai.magicStart.subtitle")}`, `testid="ai-entra-magic-start"`, `onClick →
   setMode("magicstart")`. La vista: indietro al menu (idioma 697-700), una `Textarea`
   (`data-testid="magic-start-prompt"`, `placeholder={t("ai.magicStart.placeholder")}`,
   testo ≥ 16 px a 390), un bottone `magic-start-vai` disabilitato a prompt vuoto. Al clic:
   `ws = editor.getWorkspace()`; `componiProposta({ prompt, formato: { larghezza: ws.width,
   altezza: ws.height }, brandKit })` — `brandKit` mappato da `useBrandKit` se ha primario/
   secondario/testo, altrimenti `undefined` (scrivi nella ricevuta la forma che hai trovato) —
   `disegnaProposta`, `toast.success(proposta.suggerimento)`, `onChangeActiveTool("select")`.
   **Nessun `fetch`, nessuna mutation** in questo modo: si conta nella smoke.
   Invio da tastiera: `Ctrl/Cmd+Invio` nella textarea = clic sul bottone (tastiera nei criteri).
3. Chiavi nuove `ai.magicStart.subtitle` («Dal foglio bianco a una prima proposta a livelli») e
   `ai.magicStart.placeholder` («Es. invito compleanno bambina 5 anni») in **36** dizionari con
   `scripts/i18n-add.mjs` (`en.ts` è in CRLF; l'inglese dell'editor sta in `en-editor.ts`).

Fuori territorio: le scelte grafiche (stili, font, immagini vere dai motori con i tetti: tranche 3);
un ingresso nel cockpit accanto a `cockpit-path-blank` (tranche 3, condivide la #138); il copy di
`contenuti.ts`; `magic-start.ts` e le sue 7 prove non cambiano di una riga.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/magic-start-render-205.test.ts` con l'idioma JSDOM+fabric della 277: un
   editor finto `{ canvas, getWorkspace: () => rettangolo 100/50 di 1080×1080, changeBackground }`;
   `disegnaProposta(editor, componiProposta({ prompt: "invito compleanno bambina 5 anni",
   formato: {1080, 1080} }))`: `canvas.getObjects().length === proposta.oggetti.length`; il titolo
   è una `textbox` con `text === estraiTitolo(prompt)` e `left === 100 + 108`; `changeBackground`
   chiamato con `proposta.sfondo`; `canvas.toJSON()` → `loadFromJSON` su una seconda tela → stesso
   conteggio e stessi `name` (riapribile, criterio della voce). **Controllo positivo**: togli la
   traslazione `+ L` → l'asserzione su `left` arrossisce.
2. **In browser** `e2e/smoke-magic-start-205.mjs`: `/demo?strumento=ai`; contatore di richieste a
   `**/api/**` registrato prima della pagina; clic `ai-entra-magic-start`; scrivi il prompt in
   `magic-start-prompt`; `Ctrl+Invio`; poi `__ed.canvas.getObjects()` cresce di ≥ 3, i nuovi
   hanno `type === "textbox"` o `"rect"` e `name` che inizia con `magic-start:`; il pannello AI
   si chiude; **le richiesteAPI durante il gesto sono 0** (controllo positivo del contatore: prima
   del gesto la pagina ne ha fatte ≥ 1, scrivi quante). A **1440 e 390 px, nei due temi**: la vista
   è leggibile, la textarea ha `font-size ≥ 16px` a 390 (si misura con `getComputedStyle`).
3. **Non regressione**: `tests/magic-start.test.ts` 7/7; `e2e/smoke-barra-ai-due-fasi.mjs` ed
   `e2e/test-prompt-italiano.mjs` verdi con gli stessi numeri (entrano per testid, non per ordine).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove
npm run test:budgets     # JS iniziale editor raw: scrivi il numero prima/dopo
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (disegnatore + prova; ingresso + smoke + chiavi) con: le righe cambiate, l'esito delle
prove col numero e i controlli positivi, i cancelli con l'uscita, quattro schermate (1440/390 ×
chiaro/scuro) del foglio dopo «invito compleanno bambina 5 anni», la forma del Brand Kit trovata,
e ciò che non hai fatto. Condizioni di arresto: se `getWorkspace()` in demo è `undefined` all'avvio
(la proposta non ha un formato), o se il JS iniziale dell'editor supera il tetto, fermati e scrivi
la misura: l'arresto con la misura è una consegna.
