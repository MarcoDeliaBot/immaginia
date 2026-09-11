# LETTERA D'INCARICO 239 — voce 311: il francobollo dentellato si deforma se lo allunghi (bug di Marco; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il francobollo di Elementi (`seal`, il sigillo a 20 denti) è un poligono; il
  ridimensionamento di Fabric è una scala: allungato a 300×100 i denti orizzontali sono tre
  volte più larghi di quelli verticali. Nessuno lo ricompone a fine gesto.
- **Cosa si fa**: i denti si ridisegnano a fine gesto con misura vincolata al lato corto
  (profondità e passo dei denti seguono `min(w,h)`), come già fanno angoli e cornici.
- **Chi**: Gemello 1, ramo `claude/239-francobollo-resize`, 1-2 commit.
- **Fatto quando**: a 300×100 la profondità dei denti sul lato lungo è uguale a quella sul lato
  corto (±2 px), misurata sui pixel; screenshot prima/dopo.
- **Non si tocca**: ROADMAP, registri, `package.json`, le altre forme del catalogo.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Giudizio di
> Marco del 2/9 («Due disegni bocciati dal vivo: il francobollo di Elementi»,
> docs/strategia/CANTIERE-FORNITO-DA-MARCO.txt:265); voce numerata solo l'11/9 (`ca250d5fb`,
> ROADMAP:1167: «proporzionalità vincolata al lato corto»). La CODA 344-371 riserva il 345 a
> questa voce (docs/CODA-344-371.md:14): il numero lo decide GLM cervello. Ricevuta = commit
> spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since="2026-09-09" | grep -E "311|francobollo|seal"`: solo registri.
  In `docs/` nessuna PROMPT/LETTERA sulla 311. `claude/311-template-studio` su origin è un
  numero vecchio di altro lavoro: non ci si fonda niente.
- Ricontrolla `ls-remote --heads origin | grep -E "311|francobollo|seal"`.
- Identificazione: «francobollo dentellato» = `seal` per le sue keywords (sigillo, timbro,
  bollo, stamp, zigzag). Se dal vivo Marco intendeva `badge-scallop` (shapes.ts:665, smerlato,
  path) fermati e scrivilo: la cura cambia generatore, non disegno.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il francobollo | `src/features/editor/utils/shapes.ts:623-631` | `id: "seal"`, categoria «cornici», `points: starPts(20, 196, 0.84)` → 40 vertici su un box 400×400; denti profondi 196·0,16 = 31,4 unità |
| il generatore | `shapes.ts:41-55` | `starPts(n, rOut, innerRatio)`: raggi alternati su un CERCHIO — non sa che cosa sia un box non quadrato |
| nasce poligono, senza marchio | `src/features/editor/utils/editor-shape-factories.ts:304-322` | `addCatalogShape`: `new fabric.Polygon(def.points…)` (316); sull'oggetto non resta l'id del catalogo |
| il ridimensionamento è una scala e nessuno la ricompone | `src/features/editor/hooks/use-canvas-events.ts:94-123` | a `object:modified` si curano cornici (`bakeFrameResize`, 95), foto (`assorbiFotoNellaCella`, 101) e angoli dei `rect` (`compensaAngoli`, 110-121); un `polygon` esce con `scaleX ≠ scaleY` |
| il precedente della casa | `utils/angoli-scaling.ts:1-20`; `utils/editor-frames.ts:177-253` | la geometria si riscrive a fine gesto, la scala torna 1, il centro resta (`getCenterPoint` prima, `setPositionByOrigin` dopo, 231-232) |
| chiavi del progetto | `src/features/editor/serialization-keys.ts:11-150` (`JSON_KEYS`) | un marchio nuovo va dichiarato lì o non sopravvive al salvataggio |
| prove esistenti | `e2e/test-shapes.mjs:28-46`; `tests/forme-catalogo.test.ts:63` | `seal` è fra le 18 forme provate (entra, è `polygon`, prende il colore); sul resize nessuna prova |
| cifre attese su main | calcolo dai punti | a 300×100 (scale 0,75 × 0,25) il dente misura 23,5 px in orizzontale e 7,9 px in verticale: rapporto 3 |

## 2. La cura (proporzionalità vincolata al lato corto)
1. `src/features/editor/utils/francobollo-dentato.ts` (nuovo, puro, zero import da Fabric):
   `dentiFrancobollo(w, h): [number, number][]`. Contorno = ellisse a = w/2, b = h/2 campionata a
   PASSO D'ARCO uniforme; ogni dente = punta sull'ellisse + valle spostata verso il centro lungo
   la normale di `profondita = 0,16 · min(w,h)/2`; numero denti = `round(perimetro / passo)` con
   `passo = (2π·196/20) · min(w,h)/400` (quello di oggi, riscalato al lato corto). Vincolo:
   `dentiFrancobollo(400, 400)` riproduce `starPts(20, 196, 0.84)` entro 1 unità — il francobollo
   di oggi non cambia faccia.
2. `shapes.ts:628`: `points: dentiFrancobollo(400, 400)` — una sorgente sola.
3. `editor-shape-factories.ts:304-322`: `addCatalogShape` marca l'oggetto con `catalogId: def.id`;
   `serialization-keys.ts`: `"catalogId"` in `JSON_KEYS`. Le prove che congelano le chiavi
   (grep `JSON_KEYS` in `tests/`: confronto-prima-dopo, corpo-scelto-nella-forma, inline-assets…)
   si aggiornano e si dichiarano nella ricevuta, una per una.
4. `src/features/editor/utils/editor-francobollo.ts` (nuovo, colla Fabric, ~25 righe):
   `ricomponiFrancobollo(canvas, target): boolean` — se `target.type === "polygon"`,
   `target.catalogId === "seal"` e la scala non è 1: `w' = width·scaleX`, `h' = height·scaleY`,
   `points = dentiFrancobollo(w', h')`, `_setPositionDimensions({})` (privato di Fabric 5, stesso
   patto di `_setPath` in editor-frames.ts:120-135), scala 1, centro rimesso, `setCoords`,
   `dirty`. Agganciata in `use-canvas-events.ts:94-123` subito dopo `assorbiFotoNellaCella`, con
   lo stesso `if (…) return` e il `save()` dentro. Durante il gesto i denti si stirano e al
   rilascio tornano giusti: è l'idioma della casa (angoli 31/8). D1: il ricalcolo vivo su
   `object:scaling` non si fa in questa lettera — da confermare da ZCode.

Fuori territorio: `badge-scallop`, `cornice-scallop`, `separatore-zigzag`, le cornici
porta-foto, i bordi (`strokeWidth` è 0 sulle forme del catalogo: `strokeUniform` non c'entra).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/francobollo-dentato-311.test.ts` (idioma `tests/forme-catalogo.test.ts`):
   (a) 400×400 → 40 punti, ogni punto a ≤ 1 unità da `starPts(20,196,0.84)`; (b) 300×100 → tutte
   le profondità dei denti uguali ±1 %, passo d'arco uniforme ±3 %, riquadro dei punti dentro
   [0,300]×[0,100] ±1; (c) 100×300 simmetrico a (b); niente NaN. **Controllo positivo**: con la
   profondità calcolata su `max(w,h)` la (b) arrossisce.
2. **In browser** `e2e/smoke-francobollo-resize-311.mjs` (idioma `e2e/test-shapes.mjs`): `/demo`,
   `ed.addCatalogShape("seal")`, `set({scaleX: 0.75, scaleY: 0.25})`, `setCoords`,
   `canvas.fire("object:modified", { target })`; poi (a) `scaleX === scaleY === 1`, larghezza
   ≈ 300 e altezza ≈ 100; (b) **pixel** sulla tela inferiore: profondità del dente sul bordo alto
   (colonna per una punta e colonna per una valle: differenza delle prime righe d'inchiostro)
   contro la profondità sul bordo sinistro (stesso conto per righe): uguali ±2 px — su main
   escono 23 contro 8; (c) un secondo francobollo lasciato quadrato non si muove di un pixel;
   (d) screenshot 300×100 prima (main) e dopo (ramo), a 1440 e 390. Rossa su main, verde sul ramo.
3. **Non regressione**: `e2e/test-shapes.mjs` (il `seal` entra ed è `polygon`),
   `tests/forme-catalogo.test.ts`, `npm run test:unit`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # due file nuovi nel pacchetto editor: dichiara il numero
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (o due) con: le righe cambiate, le cifre della prova 1 e i pixel della prova 2 (main
e ramo), le due schermate, le prove sulle chiavi aggiornate, i cancelli con l'uscita, ciò che
non hai fatto. Condizioni di arresto: il francobollo di Marco non è `seal`; `_setPositionDimensions`
non esiste nel Fabric in casa (allora si ricostruisce il `fabric.Polygon` e si sostituisce
allo stesso indice: scrivilo).
