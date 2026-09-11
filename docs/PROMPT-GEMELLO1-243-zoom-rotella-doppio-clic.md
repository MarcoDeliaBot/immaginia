# LETTERA D'INCARICO 243 — Ctrl+rotella sul canvas e doppio clic = 100 % (voce 309, tranche 2; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la barra di zoom (203, fusa l'11/9) c'è; tu il 9/9 avevi detto «rotella, pizzico
  e doppio clic = 100 % restano», ma rotella sul canvas e doppio clic = 100 % **non sono mai
  esistiti**: la 203 lo ha misurato e dichiarato, non li ha costruiti.
- **Cosa si fa**: Ctrl/Cmd+rotella zooma attorno al puntatore (come Canva e come il pizzico);
  doppio clic sul foglio vuoto riporta al 100 % attorno al punto cliccato. Il pizzico non si tocca.
- **Chi**: Gemello 1, ramo `claude/243-zoom-rotella-doppio-clic`, 2 commit.
- **Fatto quando**: l'e2e con `page.mouse.wheel` legge lo zoom vero ×1,1 per tacca col punto
  sotto il puntatore fermo, senza Ctrl niente, doppio clic sul foglio → «100%», nei due temi.
- **Non si tocca**: `zoomIn/zoomOut`, il pizzico (`editor.tsx:1686-1739`), il footer, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 309
> (`ROADMAP.md:1165`, P12 del 9/9). La LETTERA-203 (`docs/PROMPT-GEMELLO1-203-barra-zoom-canva.md`)
> è fusa in `61a3af314` (11/9) e la ricevuta dice: «Dichiarato: rotella e doppio clic = 100% non
> costruiti (tranche 2), i preset Canva nemmeno». Questa è la tranche 2. Ricevuta = commit
> spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads`: `claude/203-barra-zoom-canva` (fuso); `claude/309-collaborazione-simultanea`
  è un'ALTRA 309 (numerazione vecchia), non c'entra. Nessun ramo 243, nessuna lettera in `docs/`.
- `git grep -n -E "mouse:wheel|onWheel|addEventListener\(.wheel" origin/main -- src/features/editor`:
  se trovi un ascoltatore sul canvas o sul contenitore dell'editor, fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la matematica | `src/features/editor/utils/zoom-barra.ts` (50 righe) | `ZOOM_MIN 0.2`/`ZOOM_MAX 5` `:16-17`; `zoomAlCentro(canvas, z)` `:39-50`: clamp + `zoomToPoint` sul **centro** |
| il footer segue | `footer.tsx:62-76` | rilegge `getZoom()` su `after:render`: qualunque zoom fatto altrove aggiorna la percentuale; clic su `zoom-percentuale` = `setZoom(1)` `:154-159` |
| `getZoom/setZoom` | `use-editor.ts:556-559` | delegano a `zoomAlCentro` |
| il pizzico | `editor.tsx:1682-1739` | `el = containerRef.current` `:1687`; listener DOM `touchstart/touchmove` `{ passive: false }` `:1729-1730`; clamp `:1715`; `zoomToPoint` sul punto medio in coordinate del contenitore `:1716-1719` |
| il contenitore | `editor.tsx:1821` | `touch-none overflow-hidden overscroll-contain` |
| la rotella oggi | `git grep mouse:wheel\|onWheel` | SOLO `editor-shape-image.ts:327-333` (`mouse:wheel` di fabric mentre si sposta la foto dentro una forma: `preventDefault`+`stopPropagation` `:330-331`, fattore 1,08 `:332`, flag `__patShift` `:341,353,368`) e `anteprima-grande.tsx:320` (il visore). **Sul canvas la rotella non fa nulla** |
| il doppio clic oggi | quattro ascoltatori | `use-canvas-events.ts:59-61` (tabelle: `if (!target \|\| … name !== "table") return`), `connector-links.ts:339-343`, `editor-frames.ts:384-386` (`if (!target …) return`), `shape-text-runtime.ts:244-247`: **tutti pretendono un bersaglio**; nessuno fa 100 % |
| il foglio | `pages.ts:242-245` | `name: "clip"`, `selectable: false`, `hasControls: false`, **non** `evented: false`: un doppio clic sul foglio ha `target = clip` |
| scorciatoie | `use-hotkeys.ts` | «zoom»: 0 righe — nessuna scorciatoia da tastiera per lo zoom |
| idiomi e2e | `smoke-barra-zoom-203.mjs:47-51, 113-115` | `/demo`, `window.__ed && window.__fabric`, temi via `classList.toggle("dark")`; `smoke-zoom-immagini.mjs:317-318` `mouse.move` + `mouse.wheel(0,-240)`; `smoke-text-selection.mjs:126` `mouse.dblclick` |
| prova unitaria | `tests/zoom-barra-203.test.ts` | 5 casi sulla scala; nessuno sulla rotella |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la matematica resta pura.** In `zoom-barra.ts`: `PASSO_ROTELLA = 1.1` e
   `zoomDopoRotella(z, deltaY) = clamp(z · 1.1^(−deltaY/100))` — **D1**: una tacca di mouse
   (deltaY 100) = ×1,1 come Canva; il trackpad manda delta piccoli con `ctrlKey` e viene liscio.
   `zoomAlPunto(canvas, punto, z)` (clamp + `zoomToPoint(punto, z)`, restituisce il valore);
   `zoomAlCentro` diventa `zoomAlPunto(canvas, centro, z)`: una riga, zero cambi di comportamento.
2. **Commit 2 — i due gesti, accanto al pizzico.** In `editor.tsx`, dentro l'effetto `:1686-1739`
   (stesso `el`, stesso `canvas`, stessa pulizia):
   - `el.addEventListener("wheel", onWheel, { passive: false })`. `onWheel`: se
     `!(e.ctrlKey || e.metaKey)` → `return` (**D2**: la rotella nuda resta com'è oggi, cioè
     niente; il pan a rotella è fuori); se `(canvas as any).__patShift` → `return` (la foto nella
     forma possiede la rotella; il suo `stopPropagation` `:331` non fa nemmeno arrivare l'evento a
     `el`: la guardia è la cintura); `e.preventDefault()` (altrimenti Ctrl+rotella ingrandisce la
     PAGINA); punto = `clientX/Y − rect` come `:1716-1718`; `zoomAlPunto(canvas, punto,
     zoomDopoRotella(canvas.getZoom(), e.deltaY))`; `canvas.requestRenderAll()` → il footer si
     aggiorna da solo (`after:render`). Niente stato React, niente metodo nuovo su `Editor`.
   - `canvas.on("mouse:dblclick", onDoppio)`: se `target && target.name !== "clip"` → `return`
     (gli altri quattro ascoltatori tengono i loro bersagli); altrimenti
     `zoomAlPunto(canvas, canvas.getPointer(e.e) in coordinate schermo, 1)`. **D3**: il 100 % sta
     sul doppio clic del FOGLIO VUOTO (o fuori dal foglio), non sulla percentuale: il clic singolo
     sulla percentuale fa già 100 % (`footer.tsx:156`) e un doppio lì sarebbe due clic uguali.
     `canvas.off` nella pulizia dell'effetto.

Fuori territorio: il pan con la rotella nuda o Shift+rotella, i preset (25/50/100/200), le
scorciatoie Ctrl+0/Ctrl+±, il pizzico, `zoomIn/zoomOut` (`use-editor.ts:536-553`), il footer.
Nessuna chiave i18n (nessun testo nuovo).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/zoom-rotella-243.test.ts`: `zoomDopoRotella(1, −100) = 1.1`,
   `(1, 100) = 1/1.1`, `(1, −50) = √1.1` entro 1e-9, `(4.9, −500)` = 5 e `(0.21, 500)` = 0.2
   (clamp); `zoomAlPunto` con un canvas finto registra il punto ricevuto e il valore clampato;
   `zoomAlCentro` chiama ancora `getCenter`. **Controllo positivo**: `PASSO_ROTELLA` 1,1 → 1,2
   e la prima prova arrossisce; ripristina.
2. **In browser** `e2e/smoke-zoom-rotella-243.mjs` su `/demo` (idioma 203 `:47-51`), 1440×900:
   dopo l'Adatta leggi `z0 = __ed.canvas.getZoom()` e il punto-tela sotto il centro del
   contenitore (`fabric.util.transformPoint(p, fabric.util.invertTransform(canvas.viewportTransform))`);
   `keyboard.down("Control")`, `mouse.move(cx, cy)`, `mouse.wheel(0, −100)`, `keyboard.up` →
   `getZoom() = z0·1.1 ± 0.01`, lo stesso punto-tela sotto il puntatore entro 1 px, e
   `zoom-percentuale` mostra il numero nuovo; **senza Control** `mouse.wheel(0, −100)` →
   `getZoom()` invariato (è il controllo positivo della guardia: togli la guardia e arrossisce);
   40 tacche con Control → si ferma a 5,00; 40 in giù → 0,20. Doppio clic sul foglio in un punto
   senza oggetti (angolo alto-sinistro del `getWorkspace()` +10 px, verifica con
   `canvas.findTarget` che il bersaglio sia il clip o nulla) → `getZoom() = 1` e «100%»; doppio
   clic su un testo → lo zoom NON cambia e il testo entra in modifica (`isEditing`) come oggi.
   Se `e.ctrlKey` non arriva dal `mouse.wheel` di Playwright: misuralo con una sonda nel
   listener, poi manda un `WheelEvent({ ctrlKey: true, deltaY: −100 })` da `page.evaluate` e
   dichiaralo. **Due temi** (`classList.toggle("dark")`, idioma 203 `:113-115`) a 1440 e 390:
   a 390 il doppio clic sul foglio = 100 %; schermate 4.
3. **Non regressione**: `e2e/smoke-barra-zoom-203.mjs` 36/36, `tests/zoom-barra-203.test.ts`
   5/0, `e2e/smoke-zoom-immagini.mjs` (la rotella del visore `:318` resta sua),
   `e2e/test-diagram.mjs` (doppio clic dei connettori), `e2e/smoke-text-selection.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # editor.tsx cresce di ~30 righe: se un tetto si muove, riga e perché
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (matematica + prova; gesti + smoke) con: le righe cambiate, l'esito col numero e i
due controlli positivi, i cancelli con l'uscita, le quattro schermate, e la misura di
`e.ctrlKey` sotto Playwright. Condizioni di arresto: se l'evento `wheel` non arriva a `el`
perché fabric lo ferma sull'upper-canvas anche fuori dalla modalità foto, o se il doppio clic
sul foglio è già usato da un ascoltatore che non ho misurato: fermati con file:riga.
L'arresto con la misura è una consegna.
