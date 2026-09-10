# LETTERA D'INCARICO 231 — i testi di un PSD importato tornano testo (voce 29b, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la tua verifica del 2/8 era «i testi restano testo». In **uscita** è vero dal 4/9
  (incarico 95, fuso). In **entrata** no: `psd-import.ts` non legge mai `layer.text` (zero
  occorrenze) e la prova e2e certifica il difetto: «un livello di TESTO Photoshop arriva come
  immagine». Il menu lo confessa: «Le scritte sono immagini, non testo» (`it.ts:197`).
- **Cosa si fa**: il livello di testo del PSD diventa un `Textbox` modificabile (testo, font,
  corpo, colore), con prova unitaria di andata-e-ritorno e la e2e rovesciata da difetto a cura.
- **Chi**: Gemello 1, ramo `claude/231-psd-testi-import`, 2 commit.
- **Fatto quando**: `test-psd-import.mjs` trova 1 textbox con «Saldi di primavera» e la frase del
  menu dice il vero in 36 lingue.
- **Non si tocca**: il DXF (zero righe di codice, aspetta la tua decisione: SCHEDA:255), l'export.

> Scritta dalla squadra di riserva del cervello di cantiere il 10/9/2026 su `origin/main` a
> `05fcc4ce3`. ROADMAP riga 966 (voce 29, «verifica chiesta da Marco il 2/8»): «⚠️ Le scritte
> diventano immagini: `psd-import.ts` non legge mai il testo del livello e non crea nessun
> Textbox». Riga 762: la 29b è «il lavoro vero della voce 29, adesso che la frase è stata
> corretta». DOVE-SIAMO:477 la dice 🟡 PARZIALE. Ricevuta = commit spinto. Mai su main.
> Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami su origin che toccano la zona, tutti **già in main** (`merge-base --is-ancestor`):
  `claude/95-psd-testi` (9351482f5, fuso il 4/9 in dfb484bfe), `claude/108-psd-ombra-bordo`
  (0854c9924, fuso il 4/9 in 52869a74e), `gemello/276-psd-pro` (56c3dd97b, fuso).
  Nessuno tocca l'**import**: il 95 è la misura dell'export, il 108 gli effetti, il 276 la corona.
- Lettere in `docs/`: `PROMPT-GEMELLO-276-PSD-PRO.md` (corona), `PROMPT-GEMELLO-1-RIPARTENZA.md:77-82`
  («l'export PSD è consegnato e provato; il DXF non esiste: prima ricognizione, poi proposta a
  ZCode PRIMA di implementare»). Nessuna copre l'import dei testi.
- Se `git grep -n "layer.text" origin/main -- src/features/editor/utils/psd-import.ts` dà una
  riga, o se esiste `tests/psd-import*.test.ts`: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| l'import legge solo pixel | `src/features/editor/utils/psd-import.ts` (290 righe) | `readPsd(buffer, { useImageData: true })` r. 253-255; ogni livello → `canvas` da `imageData` r. 267-268; `PsdLayerForCanvas` r. 33-41 non ha campi di testo; grep `text\|textbox\|font` = **0** |
| i livelli diventano `fabric.Image`, sempre | `src/features/editor/utils/editor-layer-importers.ts:112-160` | r. 128: `new fabric.Image(layer.canvas, …)` per ogni livello; nessun ramo Textbox |
| la e2e CERTIFICA il difetto | `e2e/test-psd-import.mjs:32-46, 210-220` | fixture con `text: { text: "Saldi di primavera" }` + `imageData`; `check(testuali.length === 0, "…arriva come immagine, non come testo")` |
| la e2e dice già cosa fare il giorno della cura | `e2e/test-psd-import.mjs:205-209` | «il giorno in cui questa riga diventasse rossa … va riscritta `navbar.openPsd.desc` in tutti i file» |
| la frase del menu | `src/lib/i18n/it.ts:197` | «Ogni livello diventa un oggetto separato. Le scritte sono immagini, non testo.» |
| l'export scrive testo vero (95) | `src/features/editor/utils/psd-export.ts:177-182` | `text`, `style.font.name`, `style.fontSize`, `style.fillColor` — i campi che l'import deve rileggere |
| la prova del 95 è andata-e-ritorno con ag-psd | `tests/psd-testi-95.test.ts:33-55` | `costruisciPsd → writePsd → readPsd`, `assert.ok(l.text)` su 3 livelli |
| DXF/DWG | `src`, `tests`, `e2e`, `package.json` | **0 righe** (grep -i `dxf\|dwg` trova solo docs); SCHEDA:255 «DXF (29) … aspettano una decisione di Marco» |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. `psd-import.ts`: funzione **pura** esportata `testoDelLivello(layer: Layer): TestoPsd | null`
   con `TestoPsd = { contenuto: string; font: string; dimensione: number; colore?: string }`.
   Legge `layer.text?.text` (vuoto o solo spazi → `null`: resta raster), `style.font.name`
   (default `"Inter"`, come `testoDi` in `psd-export.ts:310`), `style.fontSize` (default 48),
   `style.fillColor` (ag-psd la rende `{ r, g, b }`: converti in `#rrggbb`; se manca, nessun
   colore → quello dell'editor). Il nome del font viaggia com'è (`psd-export.ts:18-21`).
   `PsdLayerForCanvas` guadagna `testo?: TestoPsd`; il `canvas` resta per il ripiego.
2. `editor-layer-importers.ts:128`: se `layer.testo`, `new fabric.Textbox(testo.contenuto, {
   left, top, originX/Y, width: layer.canvas.width * scale, fontFamily, fontSize: dimensione *
   scale, fill, opacity, visible })` al posto di `fabric.Image`; `label` uguale. Il resto
   (ordine, selezione, `save()`, `logClientActivity`) non cambia.
3. `navbar.openPsd.desc` in tutti i 36 dizionari: «Ogni livello diventa un oggetto separato.
   Le scritte tornano testo modificabile.» (tu informale, traduzione vera in ogni lingua).
4. `e2e/test-psd-import.mjs:195-220`: il blocco di commento racconta la cura, non il difetto;
   `check(testuali.length === 1 && testi[0] === "Saldi di primavera", "il livello di TESTO
   Photoshop arriva come testo modificabile")`. Gli indici 0-2 delle altre verifiche non si
   muovono (il testo è in cima per questo: r. 33-36).

Fuori territorio: **il DXF**. Non c'è una riga da provare e non c'è una libreria in
`package.json`: una «prova DXF» oggi proverebbe il nulla. ROADMAP 966 chiede un **import** DXF via
SVG con parser MIT; la ripartenza (77-82) impone ricognizione licenze + proposta a ZCode prima del
codice; la scheda lo tiene fermo su decisione di Marco. Se ZCode vuole la ricognizione, è una
lettera a sé (tranche 2), zero codice. Fuori anche: maschere, effetti in entrata, smart object
(scartati di proposito, riga 966), l'export (95/108/276 chiusi), stili di paragrafo e `styleRuns`
(un testo con più stili entra come un solo Textbox col primo stile: dichiaralo nella ricevuta).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/psd-import-testi-231.test.ts` (idioma `psd-testi-95.test.ts`): i tre
   testi di `costruisciPsd` (titolo Anton 72, paragrafo Inter 24 a tre righe, con effetto) →
   `writePsd` → `readPsd` → `testoDelLivello` restituisce contenuto, font e corpo identici; un
   livello con solo `imageData` → `null`; un livello con `text: { text: "  " }` → `null`.
   **Controllo positivo**: fai restituire `null` sempre → tre `assert` rossi.
2. **In browser**: `node e2e/test-psd-import.mjs` — la riga rovesciata è verde, le altre
   restano verdi (nascosto, opacità 0.4, `multiply`, posizioni, nomi Photoshop). Poi nel foglio:
   doppio clic sul Textbox e battitura → il testo cambia (una `check` su `o.text` dopo
   `page.keyboard.type`). Schermata a 1440 e 390, tema chiaro e scuro.
   **Controllo positivo**: su `origin/main` puro la nuova `check` è rossa (la e2e di oggi lo
   documenta alla r. 217).
3. **Non regressione**: `tests/psd-testi-95.test.ts`, `tests/psd-effetti-108.test.ts`,
   `tests/psd-export.test.ts`, `e2e/smoke-psd-export.mjs`, `e2e/test-psd-pro-276.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # una chiave riscritta × 36
npm run test:budgets     # psd-import.ts è pigro (import() r. 113): il tetto non deve muoversi
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (1-2 + prova unitaria; 3-4) con: le righe cambiate, l'esito delle prove col numero e
il controllo positivo, i cancelli con l'uscita, le 4 schermate, e la dichiarazione esplicita
«DXF non toccato: aspetta Marco». Condizioni di arresto: se `readPsd` con `useImageData` non
consegna `layer.text` (misuralo sul fixture della e2e prima di scrivere il ramo Textbox); se il
colore arriva in uno spazio diverso da RGB; se la larghezza del Textbox dal `canvas` taglia le
righe — fermati e scrivilo: l'arresto con la misura è una consegna.
