# LETTERA D'INCARICO 213 — gli `as any` dell'editor scendono a ≤ 110, e il tetto con loro (voce 42, tranche 3; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: 136 `as any` in `src` (133 righe); il tetto in `check-quality-budgets.mjs` è
  fermo a 238 dal 26/7: non protegge più niente.
- **Cosa si fa**: si tolgono ≥ 26 cast nei sei file più carichi dell'editor con i tipi veri
  (quelli già dichiarati in `fabric-proprieta.d.ts`, le firme che esistono), e il tetto scende
  a 110 nello STESSO commit con la riga `tetto:`.
- **Chi**: Gemello 1, ramo `claude/213-as-any-tre`, 1-2 commit.
- **Fatto quando**: `npm run test:budgets` stampa `PASS · asserzioni TypeScript \`as any\`:
  ≤110 / 110`, e un cast aggiunto a mano lo fa arrossire.
- **Non si tocca**: i tre file della 143 (restano a 1), `@ts-ignore` (tetto 0), `package.json`.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce 42
> (ROADMAP.md:997): «`as any` misurati in calo: da ~260 a 123 … È igiene, non funzione … ogni
> `as any` è un punto dove il tipo non protegge, e si scopre in produzione». Tranche 1 = ramo
> `claude/84-as-any`; tranche 2 = lettera 143 (`claude/143-as-any-due`, fusa 988ce457 il 5/9:
> «16 dei 17 escono; resta il cast del no-op centerV, dichiarato»). Ricevuta = commit spinto.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote`: `claude/84-as-any` (e2780fae) e `claude/143-as-any-due` (3a73a63f): entrambe
  fuse, coprono `grid-guides.ts`, `editor-object-helpers.ts`, `editor-context-menu.tsx`.
  Nessun ramo tocca i sei file di questa lettera. Ricontrolla con `git grep -c "as any"`.
- Rimisura: `git grep -o "as any" origin/main -- src | wc -l` deve dare 136; se è diverso,
  qualcuno ha lavorato: leggi `git log -3 -- src/features/editor` e adegua i numeri.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| il metro | `scripts/check-quality-budgets.mjs:40-43, 499` | `count(/\bas any\b/g)` su TUTTI gli `src/**/*.ts(x)` concatenati: conta le OCCORRENZE, commenti compresi; tetto 238 |
| oggi | `origin/main` 05fcc4ce3 | 136 occorrenze (`git grep -o`), 133 righe (`grep -c`), 123 con lo spazio davanti (il metro della riga 42) |
| la regola dei tetti | budgets.mjs:460-490; `tests/tetti-regola.test.ts:156` | «SCENDE DA SOLO … nella STESSA consegna»; la prova esige nel messaggio una riga che COMINCIA con `tetto:` e porta `→` |
| il cricchetto della 143 | `tests/as-any-143.test.ts:29-49` | tre file a 0 + 1 cast dichiarato («BUG VISTO TYPIZLANDO»); idioma da copiare |
| i tipi già dichiarati | `src/types/fabric-proprieta.d.ts` | su `fabric.Object`: `isWatermark`, `watermarkMode`, `showInExport`, `label`, `objectId`, `altText`, `text`, `src`, `isGuide`, `_element`, `_originalElement`, … |
| `shape-sidebar.tsx` (10) | :669-674 ×5, :725, :1001, :1137, :1287, :1327 | `icon: IoTriangle as any` perché la mappa :664 è `icon: IconType` (react-icons) e `Pentagon/Hexagon` sono lucide; `addStyledLine(id as any)` con firma `(styleId: string)` (types.ts:726) e `id: string` → cast inutile |
| `ai-sidebar.tsx` (6) | :272, :292, :319, :384, :486, :864 | `as any[]` sui testi; `fire("object:modified", {} as any)`; `(res as any)?.data` con `res` già `InferResponseType` (use-magic-design.ts:6,10); `t((…) as any)` |
| `properties-panel.tsx` (5) | :127, :260, :299, :341, :394 | `getActiveObject() as any` ×4 per leggere `type`, `text`, `_element`, `_originalElement` — tutti dichiarati |
| `page-strip.tsx` (4) | :133, :135, :142, :143 | `(canvas as any).on("pages:changed")` con `@types/fabric` 5.3.0; `(ws as any)?.width` con `ws` già `fabric.Object \| undefined` (:141) |
| `pptx-export.ts` (4) | :95, :108-110 | `object as any` per `isWatermark/watermarkMode/showInExport`; `(o as any).name` — tutti dichiarati o nativi |
| `text-effects.ts` (4) | :60 vero; :464-465, :755 COMMENTI | i tre commenti contano nel metro: si lasciano, non si «curano» |

Sei file, 29 occorrenze vere: 136 − 29 = 107 ≤ 110. Riserva se qualcosa resiste: `watermark.ts`
:49/:213 (`isWatermark` dichiarato), `object-id.ts` :18/:35 (`objectId`), `table-render.ts`
:147-149 (`label`, `altText`; `tabella` da dichiarare), `styles-sidebar.tsx` :96/:110,
`layers-sidebar.tsx` :357-360 (`fill as fabric.Gradient`), `frames.ts` :104/:107 (`frameName`).

## 2. La cura (tipi veri, niente `unknown` a caso, niente soppressioni)

1. `shape-sidebar.tsx`: la mappa :664 diventa `icon: ComponentType<{ className?: string }>`
   (react-icons e lucide lo soddisfano entrambi): cadono i 5 cast :669-674 e i 4 `const I =
   B.icon as any`; `addStyledLine(id)` senza cast. 10/10.
2. `ai-sidebar.tsx`: `.filter((o): o is fabric.Textbox => …)` al posto di `(o: any)` + `as any[]`;
   `fireCanvasEvent(editor.canvas, "object:modified")` (editor-object-helpers.ts:197) al posto
   di `fire(…, {} as any)`; `res` è già tipizzato: `"data" in res ? res.data : null` (:319,
   :384, :486); `t(("dash.preset." + p.k) as TranslationKey)` (idioma timeline.tsx:485). 6/6.
3. `properties-panel.tsx`: `getActiveObject()` senza cast (`fabric.Object | null | undefined`
   porta già `type`, `text?`, `_element`, `_originalElement`); :127 `selected as fabric.Path`. 5/5.
4. `page-strip.tsx`: `canvas.on("pages:changed", bump)` — se `@types/fabric` non accetta il
   nome, un helper `onCanvasEvent` accanto a `fireCanvasEvent` (:197), tipizzato una volta;
   `ws?.width || 900`, `ws?.height || 1200`. 4/4.
5. `pptx-export.ts`: `object.isWatermark`, `.watermarkMode`, `.showInExport`, `o.name`. 4/4.
6. `check-quality-budgets.mjs:499`: `238` → `110`, col commento che nomina questa lettera e
   il numero misurato; nel messaggio di commit la riga (regola di casa, §4.1 del passaggio di
   consegne: i tetti si muovono solo con la riga `tetto:`):
   `tetto: asserzioni TypeScript \`as any\` 238 → 110 — tranche 3 della voce 42, 29 cast tolti con tipi veri (voce 42)`
   Il cambio del tetto e le cure stanno nello STESSO commit.
7. Cricchetto `tests/as-any-213.test.ts` (idioma 143): i cinque file curati a **0** `as any`
   (text-effects.ts fuori: resta :60 + 3 commenti, dichiarati nel test come «non toccati»).

Regole: `unknown` solo se seguito da un restringimento (`in`, `typeof`, guardia); zero
`@ts-ignore` (tetto 0, budgets.mjs:500), zero `eslint-disable` nuovi; se un cast copre un BUG
(un campo che non esiste davvero), non lo si nasconde con un tipo: lo si dichiara sul posto come
il centerV della 143 e si conta nella ricevuta. Se una proprietà manca in `fabric-proprieta.d.ts`
(es. `tabella`, `frameName`) la si dichiara LÌ, una volta, non con un cast locale.

Fuori territorio: i file fuori `src/features/editor`, `use-editor.ts`, i tre file della 143,
qualunque cambio di comportamento. Solo tipi.

## 3. Le prove (prima rosse, poi verdi)

1. **Il metro**: `npm run test:budgets` → `PASS · asserzioni TypeScript \`as any\`: 107 / 110`
   (o il numero vero misurato). **Controllo positivo**: aggiungi un `as any` in un file
   qualunque e rilancia: con tetto 110 e conteggio 111 deve stampare `FAIL`; togli il cast,
   non committarlo, riporta le due uscite.
2. **Cricchetto** `tests/as-any-213.test.ts`: 0 nei cinque file; controllo positivo: un cast
   in `pptx-export.ts` lo fa arrossire.
3. **La regola dei tetti**: `tests/tetti-regola.test.ts` verde SOLO col messaggio giusto: prova
   il commit senza la riga `tetto:` (rosso atteso), poi con la riga (verde). Riporta entrambi.
4. **Non regressione**: `tests/as-any-143.test.ts` ancora a 1; `npm run typecheck` 0;
   `e2e/smoke-export.mjs` (pptx e watermark passano da lì) verde.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (cure + tetto + cricchetto insieme; un secondo solo se la riserva serve) con: la
tabella file → cast tolti → tipo usato, il conteggio prima/dopo col metro del budget (non con
`grep -c`), le due uscite del controllo positivo, le due uscite della regola dei tetti, i
cancelli. Condizioni di arresto: se `@types/fabric` 5.3.0 non tipizza un accesso senza cast e
non c'è una dichiarazione onesta in `fabric-proprieta.d.ts`, dichiara il cast come la 143 e
conta con la riserva; se il conteggio del budget non torna a ≤ 110, NON alzare il tetto: scrivi
il numero raggiunto, metti il tetto a quel numero, e di' cosa resta.
