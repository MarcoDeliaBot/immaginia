# LETTERA D'INCARICO 240 — voce 302, tranche 1: una forma chiusa diventa cornice porta-foto (esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: hai chiesto le cornici di Canva (8/9): una forma qualsiasi, anche un SVG tuo,
  che si riempie con la foto. Oggi «Riempi con immagine» mette la foto in ogni forma, ma la
  forma NON diventa cornice: allungandola la foto si tira, non taglia; non riceve la foto
  trascinata; non ha il segnaposto. Le vere cornici sono solo le 44 del catalogo.
- **Cosa si fa**: «Trasforma in cornice» nel menu del tasto destro: la forma (catalogo o SVG)
  diventa una cornice porta-foto a tutti gli effetti, con tutto quello che le cornici sanno già.
- **Chi**: Gemello 1, ramo `claude/240-forma-in-cornice`, 2 commit.
- **Fatto quando**: la smoke in browser promuove una nuvola e un sigillo, li riempie dal
  pannello Media e li allunga senza che la foto si stiri.
- **Non si tocca**: ROADMAP, registri, `package.json`, il catalogo cornici, le due corsie
  Cornici/Collage (Casa A è la LETTERA-296), il trascina (tranche 2, LETTERA 241).

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Richiesta P10
> di Marco dell'8/9 sera (`ea77e549d`; docs/RICHIESTE-DI-MARCO.md:101-103, oggi P12): «prendono
> immagini e le trasformano in cornici». Voce 302 (ROADMAP:1160): due pezzi, nell'ordine; qui
> SOLO il (1). Decisione di Marco del 9/9 (`a73febab0`, RICHIESTE:82): **Casa A**, Collage e
> Cornici sono due schermate separate — è lavoro della LETTERA-296, non di questa. ROADMAP:1160
> assegna la LETTERA-302 a Gemello 2 «dopo la 301»: il codice sta tutto in `src/features/editor`,
> quindi Gemello 1 (D0: da confermare da ZCode). Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since="2026-09-08" | grep -E "302|cornic"`: solo registri e la 202
  (colonna Elementi). In `docs/` nessuna PROMPT/LETTERA 302 né 296 (ls-tree: 0 file).
- Su origin: `claude/302-pennello-intenti` (numero vecchio, altro lavoro), `claude/111-cornici-ripulite`,
  `claude/195-anteprime-cornici` (fusa: `docs/PROMPT-GEMELLO-195-ANTEPRIME-CORNICI.md`),
  `gemello2/327-freeframe`. Dal clone non si leggono: `ls-remote` e, se uno tocca
  `editor-frames.ts` o `editor-context-menu.tsx` dopo `7c6b394c6`, fermati.
- Il «Passo 1 obbligatorio» di ROADMAP:1160 è fatto qui sotto (riga «è generico»).

## 1. Il fatto, misurato sui file — tre meccanismi, uno solo è una cornice
| cosa | dove | misura |
|---|---|---|
| A: maschera sull'immagine (#61) | `src/features/editor/utils/frames.ts` | `applyFrame(img, name)`: `clipPath` fra 7 forme fisse (`FRAMES`); l'immagine è l'elemento |
| B: cornice porta-foto (#76) | `utils/editor-frames.ts:1-25, 60-61`; `serialization-keys.ts:84-97` | l'elemento è la cornice: `isFrame`, `frameId`, `frameImageSrc`, `framePlacement`, `frameImageSize` (già in `JSON_KEYS`) |
| B **è generico** (risposta al Passo 1) | `editor-frames.ts:76-99` (`paint`) | Pattern «cover» su `width/height` di QUALUNQUE oggetto con `fill`; il catalogo (`frame-shapes.ts`: 8 base + 36 lettere/cifre = 44) nasce `fabric.Path` in `editor-shape-factories.ts:584-612` con `isFrame: true` (606) e il segnaposto (608) |
| B: la foto entra per cinque vie, tutte su `isPictureFrame` | `image-sidebar.tsx:306-312`; `frame-sidebar.tsx:213`; `editor-drop.ts:119-125, 180`; `editor-frames.ts:280-336`; `:588-600` | clic su una foto con cornice attiva; file; rilascio HTML5; foto già sul foglio; gruppo |
| B: il resize TAGLIA | `editor-frames.ts:177-253` (`bakeFrameResize`) | per tipo: `path` (scala nei comandi, 193-210), `ellipse` (211-215), `circle` (216-225), altrimenti `width/height` (226-228). Un `polygon` cade nell'«altrimenti», e `fabric.Polygon` disegna `points`: la stessa trappola misurata sui tracciati il 20/8 (196-205) |
| B: doppio clic e segnaposto già ci sono | `editor-frames.ts:357-448`; `utils/frame-placeholder.ts:55` | `attachFramePan` su `mouse:dblclick` (440); `haSegnaposto`, `mettiSegnapostoFoto`; testi `frame.dropTitle/dropSub/dropClick` (it.ts:1674-1676) |
| C: «Riempi con immagine» su QUALSIASI forma | `utils/editor-shape-image.ts:117-201`; `editor-context-menu.tsx:148-153, 434-446` (`ctx-fill-image`, `!targetIsImage`) | Pattern cover su ogni oggetto non-immagine, gruppi compresi (142-178); pan/zoom (209-370), togli (398-420). NON marca `isFrame`, NON salva `framePlacement`, nessun bake: ridimensionando, la foto si TIRA (il punto 4 di `editor-frames.ts:13-20`); non è bersaglio di rilascio; niente segnaposto. 26/7 (`0129953aa`), tre sorgenti dal 23/8 (`01540ea77`) |
| l'SVG dell'utente | `utils/editor-vettoriale.ts:34-36`; `editor-layer-importers.ts:32`; `use-vectorizza.ts:95-97` | `loadSVGFromString` → `groupSVGElements`: un elemento → l'elemento (`path`); più elementi → `group` |
| le forme del catalogo | `editor-shape-factories.ts:304-322` | `polygon` (points) o `path`, senza marchio |

Manca UNA cosa: la promozione di una forma a cornice B. Tutto il resto (riempimento, taglio,
doppio clic, rilascio) lo eredita gratis.

## 2. La cura (in ordine)
1. **Commit 1** — `src/features/editor/utils/forma-in-cornice.ts` (nuovo, puro):
   `tracciatoDaPunti(points, sx, sy)` → stringa `M … L … Z` scalata; `eChiusa(comandi)` → ogni
   sottotracciato finisce con `z`/`Z`; `promuovibile(tipo)` → `polygon|path|rect|ellipse|circle`.
2. `editor-frames.ts`, dentro `createFrameTools` (456): `trasformaInCornice(target?, { salva = true })`:
   rifiuta `image`, testi, `name === "clip"`, bloccati, e chi è già `isPictureFrame`; un
   `polygon` diventa `fabric.Path` da `tracciatoDaPunti` (stesso indice, centro, angolo,
   opacità, bordo); poi `Object.assign(obj, { isFrame: true, frameId: "forma-" + (catalogId ?? type),
   framePlacement: { ...DEFAULT_PLACEMENT }, name: "picture-frame" })`; se il `fill` è già un
   Pattern (meccanismo C) → `frameImageSrc = pattern.source.src` e `repaint` (101-118): la foto
   di C diventa una foto di B; altrimenti `mettiSegnapostoFoto` coi tre testi `frame.*`; infine
   `bakeFrameResize(canvas, obj)` (177) incorpora la scala; `setActiveObject`, `save()` se
   richiesto; torna l'oggetto o `null`. Esporta `incorporaScalaNelTracciato` (141-163) se serve.
   `types.ts`, accanto a 769-787: `trasformaInCornice: (target?: fabric.Object, opzioni?: { salva?: boolean }) => fabric.Object | null;`
3. `editor-context-menu.tsx`: riga `ctx-make-frame` («Trasforma in cornice») sopra `ctx-fill-image`
   (434), stessa condizione più `promuovibile(type)` e non già cornice; su rifiuto
   `toast.error(t("ctx.makeFrame.failed"))`. Chiavi `ctx.makeFrame` e `ctx.makeFrame.failed`
   («Questa forma non è chiusa») nei 36 dizionari con `scripts/i18n-add.mjs` e traduzione vera
   (`en.ts` è in CRLF: controlla la saldatura). Italiano informale.
4. **Commit 2** — l'SVG a più tracciati: `unisciTracciati(figli)` in `forma-in-cornice.ts`, puro
   sui comandi già letti: ogni figlio `path` trasformato con la sua matrice relativa al gruppo
   (`fabric.util.transformPath`, idioma di editor-frames.ts:132-134) e concatenato in un solo
   `fabric.Path` (`fillRule: "nonzero"`); figli che non sono `path` → rifiuto con il toast.
   Import pigro dal `trasformaInCornice` (idioma `import("…")` di editor-frames.ts:594-596): il
   tetto JS dell'editor era 405.670/436.000 B nella ricevuta della 204. Se il commit 2 non ci
   sta in un commit: consegna il commit 1 e scrivi che cosa resta.

Fuori territorio: il pezzo (2) — la foto trascinata sulla forma (LETTERA 241); le due schermate
Cornici/Collage (LETTERA-296: `shape-sidebar.tsx:1018-1019, 1286, 1388-1389` mandano ancora
entrambe a `frames` con `__corniciVista`); il meccanismo C resta com'è; il pannello Proprietà.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/forma-in-cornice-302.test.ts` (idioma `tests/frame-fit.test.ts`, puro):
   `tracciatoDaPunti` sui 40 punti del `seal` × (0,75; 0,25) → 40 coppie scalate, chiuso con Z;
   `eChiusa("M0 0L1 0L1 1Z")` vero, `("M0 0L1 1")` falso; `unisciTracciati` su due tracciati con
   matrici diverse → un tracciato con due sottotracciati traslati. **Controllo positivo**: senza
   la moltiplicazione per la scala la prima asserzione arrossisce.
2. **In browser** `e2e/smoke-forma-in-cornice-302.mjs` (idioma `e2e/test-shapes.mjs` +
   `e2e/smoke-gruppo-cornici-169.mjs`, rotte immagini mockate come `e2e/test-collage-drop.mjs`),
   a 1440 e 390, nei due temi: `ed.addCatalogShape("cloud")` (path) e `("seal")` (polygon);
   tasto destro sulla nuvola → `ctx-make-frame` presente → clic → `isFrame === true`, fill a
   Pattern (segnaposto), `frameImageSrc` assente; clic su un `image-item` del pannello Media →
   `frameImageSrc` valorizzato; `set({scaleX: 0.75, scaleY: 0.25})` + `object:modified` →
   `scaleX === scaleY === 1` e `fill.patternTransform[0] === [3]` (la foto NON è stirata: è il
   difetto di C, misurabile); il sigillo promosso è `type === "path"` e passa gli stessi
   controlli; su un `textbox` la riga `ctx-make-frame` non c'è; un SVG a un tracciato caricato
   con `fabric.loadSVGFromString` in pagina si promuove come la nuvola. Su main la smoke è
   rossa al primo passo (la riga non esiste). Schermate della riga del menu e della cornice.
3. **Non regressione**: `tests/frame-fit.test.ts`, `tests/editor-drop.test.ts`,
   `e2e/smoke-gruppo-cornici-169.mjs`, `e2e/test-collage-drop.mjs`, `e2e/smoke-riempi-sorgenti.mjs`
   (C intatto), `e2e/test-shapes.mjs`, `npm run test:i18n` a 0 difetti.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove
npm run test:budgets     # dichiara il numero del JS editor
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit con: le righe cambiate, la risposta al Passo 1 ripetuta con le tue misure, l'esito
delle prove col numero e i controlli positivi, le schermate, i cancelli con l'uscita, ciò che
resta (l'SVG a più tracciati se non è entrato). Condizioni di arresto: `bakeFrameResize` non
regge un oggetto promosso (scrivi tipo e misure); il pattern di C non espone `source.src`;
una lettera 296 o 302 compare in `docs/` o su origin prima del tuo primo commit.
