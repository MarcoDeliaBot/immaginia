# LETTERA D'INCARICO 241 — voce 302, tranche 2: la foto trascinata sulla forma ci entra (esecutore: Gemello 1; DOPO la 240)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: oggi una foto trascinata sopra una forma cade ACCANTO, sul foglio: il rilascio
  arriva, ma chi lo smista conosce solo le cornici e i gruppi di cornici.
- **Cosa si fa**: se la foto viene lasciata sopra una forma chiusa, la forma diventa cornice
  (con la 240) e la foto ci entra subito: un gesto, un passo di Annulla. La forma si accende
  mentre ci passi sopra, come le celle. Il doppio clic per riposizionare c'è già.
- **Chi**: Gemello 1, ramo `claude/241-foto-sulla-cornice`, 1-2 commit. **Dipende dalla 240**:
  parte dopo la sua fusione, o sul suo ramo e si ribasa alla fusione.
- **Fatto quando**: la smoke con rilascio simulato mette la foto DENTRO la nuvola, e un rilascio
  sul vuoto mette ancora l'immagine sul foglio.
- **Non si tocca**: ROADMAP, registri, `package.json`; nessuna pipeline nuova; nessuna chiave.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 302
> (ROADMAP:1160), pezzo (2): «il trascino della foto sulla forma è il clip immediato» (P10 di
> Marco, 8/9). La 240 costruisce la promozione; questa la aggancia al gesto. Marco 9/9: Casa A
> per Collage/Cornici (LETTERA-296) — non c'entra col rilascio. Ricevuta = commit spinto. Mai
> su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- La 240 è fusa? `git log origin/main --grep="240" --since="2026-09-12"`. Se no: ramo da
  `claude/240-forma-in-cornice`, e lo dichiari nella ricevuta.
- `editor.tsx:1830-1865` ed `editor-drop.ts` non toccati da altri dopo `7c6b394c6` (`git log -3 --`).
- Ricontrolla `ls-remote --heads origin | grep -E "302|drop|trascin"`.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il rilascio arriva e viene smistato | `src/features/editor/components/editor.tsx:1830-1865` | `onDragOver` accetta i tipi immagine (`trascinaUnImmagine`) e accende la cella sotto (`setCellaTrascinata(cellaSotto(…))`, 1836, voce 224); `onDrop` legge la sorgente e chiama `depositaTrascinata` (1855) |
| tre destinazioni, la forma non c'è | `src/features/editor/utils/editor-drop.ts:174-215` | `cellaSotto` (119-125) vuole `isPictureFrame`; `gruppoCorniciSotto` (136-147) vuole cornici nel gruppo; altrimenti `addImage` sul foglio (213). Una foto lasciata su una nuvola cade accanto |
| il bersaglio si trova PRIMA di ogni attesa | `editor-drop.ts:168-172, 180-184` | dopo un `await` l'evento è morto: `dataTransfer` svuotato, coordinate perse. La forma si cerca alla riga 183, non dopo |
| la foto del pannello Media viaggia come indirizzo | `components/image-sidebar.tsx:548-551` | `setData("text/uri-list", image.urls.regular)`; `urlTrascinato` (70-87) la legge |
| la seconda via: foto già sul foglio | `utils/editor-frames.ts:280-336` (`assorbiFotoNellaCella`) | solo celle VUOTE con `isPictureFrame`; le tre decisioni scritte a 267-278 |
| il doppio clic riposiziona | `editor-frames.ts:357-448` (`attachFramePan`) | su ogni `isPictureFrame` con foto (`mouse:dblclick`, 440): dopo la promozione vale anche per la forma, gratis |
| la luce sulla cella | `components/cella-accesa.tsx:33-70`; `editor.tsx:1230, 1908` | `CellaAccesa` riceve `cella: fabric.Object`: qualunque oggetto, non solo una cornice |
| il rilascio simulato in prova | `e2e/smoke-gruppo-cornici-169.mjs:131-136` | `new DataTransfer()` + `DragEvent("drop", { clientX, clientY, dataTransfer })` sul genitore della tela; `e2e/test-collage-drop.mjs:15-29` preferisce il mouse vero e registra `dragstart/drop` come controllo positivo |
| unitarie del smistamento | `tests/editor-drop.test.ts` | `trascinaUnImmagine`, `urlTrascinato`, `sorgenteTrascinata` con un `DataTransfer` finto (`trasferimento`) |
| esito del deposito | `editor-drop.ts:150-156` | `dove: "cella" \| "gruppo" \| "foglio"` |

## 2. La cura (in ordine)
1. `editor-drop.ts`: `formaSotto(canvas, evento)`: `findTarget`; torna l'oggetto se
   `promuovibile(type)` (dalla 240: `polygon|path|rect|ellipse|circle`), non `isPictureFrame`,
   non `image`/testo, non bloccato, `name !== "clip"`; altrimenti `null`.
2. `depositaTrascinata` (174-215): ordine cella → gruppo → **forma** → foglio, tutti trovati
   PRIMA di leggere la sorgente (183); `EsitoDeposito.dove` prende `"forma"`. Con l'URL pronto:
   `const cornice = editor.trasformaInCornice(forma, { salva: false })`; se `null` → foglio
   come oggi; altrimenti `entrata = await editor.fillFrameWithImage(url, cornice)`. Un solo
   `save()`, quello del riempimento: un gesto = un passo di Annulla (D1). Se la foto non si
   carica, la forma resta cornice col segnaposto e il toast di `editor.tsx:1858-1862` lo dice
   (D2: accettato, come per le celle).
3. `editor.tsx:1836`: `setCellaTrascinata(cellaSotto(…) ?? formaSotto(…))`: la forma si accende
   nel sorvolo con la stessa luce delle celle (voce 224). Niente altro nel componente.
4. `types.ts`: nulla di nuovo se la 240 ha messo `trasformaInCornice` sull'interfaccia.

Fuori territorio: la foto già sul foglio mossa sopra una forma semplice (`assorbiFotoNellaCella`
resta sulle cornici: una foto che passa su un decoro non deve sparirci dentro — D3); il clic su
una foto del pannello con una forma semplice selezionata resta «sul foglio»
(`image-sidebar.tsx:306-312`, D4: per quello c'è «Riempi con immagine»); il meccanismo C;
pipeline, rotte, chiavi i18n: zero.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/editor-drop-forma-241.test.ts` (idioma `tests/editor-drop.test.ts`):
   editor finto con `canvas.findTarget` che torna (i) un `polygon` finto, (ii) una cornice
   finta, (iii) un `textbox`; `trasformaInCornice` e `fillFrameWithImage` sono spie che scrivono
   in un registro d'ordine. Attese: (i) `dove === "forma"`, ordine
   `["trova", "leggi", "promuovi", "riempi"]`, un solo salvataggio; (ii) `"cella"` senza
   promozione; (iii) `"foglio"`. **Controllo positivo**: spostando la ricerca della forma dopo
   l'`await` della lettura, l'asserzione sull'ordine arrossisce.
2. **In browser** `e2e/smoke-foto-sulla-forma-241.mjs` (idioma 169 per il rilascio, test-shapes
   per l'editor), a 1440 e 390, nei due temi, senza rete: la foto è un `data:` PNG costruito in
   pagina (`canvas.toDataURL` di un quadrato di colore noto). `ed.addCatalogShape("cloud")`;
   punto a schermo del centro (`getCenterPoint` × zoom + `getBoundingClientRect` della tela);
   `DragEvent("dragover")` poi `("drop")` con `text/uri-list` = la data URL, `bubbles: true`
   sulla tela superiore (l'ascoltatore è sul contenitore `editor-canvas-area`, editor.tsx:1820).
   Attese: (a) la nuvola ha `isFrame === true`, `frameImageSrc === url`, `type === "path"`;
   (b) il conteggio degli oggetti non cresce (nessuna `image` sul foglio); (c) **pixel**: cinque
   punti dentro la nuvola hanno il colore della foto, due fuori no; (d) durante il `dragover`
   `cella-accesa` è visibile; (e) controlli positivi: rilascio sul vuoto → +1 `image` e nessuna
   cornice; rilascio su un `textbox` → foglio. Su main (a) e (b) sono rossi (la foto va sul
   foglio). Schermate della forma accesa e riempita.
3. **Non regressione**: `e2e/test-collage-drop.mjs`, `e2e/smoke-gruppo-cornici-169.mjs`,
   `tests/editor-drop.test.ts`, `tests/frame-fit.test.ts`, la smoke della 240.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # editor-drop cresce di ~30 righe: dichiara il numero
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (o due) con: le righe cambiate (due file + prove), l'esito delle prove col numero e i
controlli positivi, i pixel di (c), le schermate, i cancelli con l'uscita, e il ramo di base
(main o 240). Condizioni di arresto: la 240 non è né fusa né spinta; `trasformaInCornice` non
accetta `{ salva: false }` (allora due passi di Annulla: scrivilo e fermati); il `DragEvent`
simulato non raggiunge `onDrop` (allora mouse vero come test-collage-drop, e lo dichiari).
