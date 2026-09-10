# LETTERA D'INCARICO 203 — la barra di zoom stile Canva al posto di + e − (richiesta P12 del 9/9, senza numero in ROADMAP; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: in fondo all'editor lo zoom si fa con due pulsanti + e − a passi del 5 %, senza
  vedere la percentuale. Tu il 9/9 hai chiesto «una barra tipo Canva» con maniglia e percentuale.
- **Cosa si fa**: una barra orizzontale con maniglia trascinabile e la percentuale accanto, dentro
  il footer unificato il 9/9 (voce 305); clic sulla percentuale = 100 %. I pulsanti + e − escono.
- **Chi**: Gemello 1, ramo `claude/203-barra-zoom-canva`, 2 commit.
- **Fatto quando**: la smoke trascina la maniglia e legge lo zoom vero del canvas; il footer resta
  alto 48/52 px senza sovrapposizioni a 1440/1280/1024/390 px, nei due temi.
- **Non si tocca**: il pizzico su telefono (esiste), `page-strip.tsx`, il dock Note/Cronologia.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Richiesta di Marco
> P12 (9/9, `docs/RICHIESTE-DI-MARCO.md:105`): «barra di zoom con maniglia trascinabile e
> percentuale accanto; rotella, pizzico e doppio clic = 100 % restano». ⚠️ La riga dice che è «la
> voce 298 della scheda del Cantiere / LETTERA-298»: misurato, **non esiste** — `ROADMAP.md:1158` — e il 10/9 la barra ha preso il suo numero: **voce 309**
> `| 298 |` è la moderazione, `docs/` non ha alcuna LETTERA-298, e la scheda (Segnale 27-28,
> `docs/SCHEDA-CANTIERE.md:34-35`) lo dichiara. **D0: il numero di voce lo assegna ZCode.**
> Il fondo è stato unificato il 9/9 (voce 305, `5e3efec83`, solo `footer.tsx`, +32/−30).
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin` al 10/9: nessun ramo con «zoom» o «298»; nessuna lettera in `docs/`.
- Rileggi `footer.tsx` intero (183 righe): se trovi già una barra o una percentuale, arresto.
- Due delle tre cose che Marco dice «restano» **non esistono oggi** (vedi §1): non le costruisci e
  non le prometti. Le scrivi nella ricevuta.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| I comandi zoom | `src/features/editor/components/footer.tsx:107-138` | Adatta (`bottone-zoom-fit`, `editor.autoZoom()`), + (`ZoomIn`, `editor.zoomIn()`, 119-128), − (`ZoomOut`, 129-138); nessun testid su + e −; nessuna percentuale in tutto il file |
| Il footer | `footer.tsx:73` | `h-12` (48 px) e `lg:h-[52px]`; `overflow-hidden`; la vasca dei comandi 103: `flex-row-reverse overflow-x-auto` (ultimo nel DOM = primo a sinistra) |
| Il dock | `footer.tsx:74-102` | Note/Cronologia + interruttore pagine: nel flusso dal 9/9 (commento 76-79) |
| zoomIn / zoomOut | `src/features/editor/hooks/use-editor.ts:535-552` | passi di 0,05; + si ferma a **1,0**, − a **0,2**; `zoomToPoint` sul centro |
| Il pizzico | `src/features/editor/components/editor.tsx:1682-1724` | due dita → `zoomToPoint` sul punto medio, limiti **0,2–5** |
| La rotella | `git grep mouse:wheel\|onWheel -- src/features/editor` | solo dentro l'immagine di una forma (`editor-shape-image.ts:327-362`) e nell'anteprima grande: **la rotella sul canvas non esiste** |
| Doppio clic | `src/features/editor/hooks/use-canvas-events.ts:59-81` | serve alle TABELLE (separa le celle): **nessun «doppio clic = 100 %»** oggi |
| Il tipo Editor | `src/features/editor/types.ts:450-452` | `autoZoom`, `zoomIn`, `zoomOut`; niente `getZoom`/`setZoom` |
| Evento di zoom | `git grep immaginia:zoom\|zoom:changed -- src` | zero: nessuno avvisa quando lo zoom cambia |
| Il footer ascolta già | `footer.tsx:51-59` | `canvas.on("gridguides:changed")` + `setTick`: l'idioma per rileggere lo stato |
| Chiavi i18n | `src/lib/i18n/it.ts:488-490` | `footer.zoomIn/zoomOut/zoomFit` |
| Tetto | `scripts/check-quality-budgets.mjs:591` | `use-editor.ts` ha un tetto di righe: **non si alza** |
| Prove sul footer | `e2e/test-dock.mjs:35,40-41` | conta `bottone-zoom-fit` === 1 e misura dock/footer sulla stessa riga; `e2e/test-note-notifiche-170.mjs` |
| Sonde della 305 | `git show --stat 5e3efec83` | un solo file: le misure a quattro larghezze **non sono committate** |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **La matematica è pura**: nuovo `src/features/editor/utils/zoom-barra.ts`: `ZOOM_MIN = 0.2`,
   `ZOOM_MAX = 5` (i limiti del pizzico); `posizioneDaZoom(z)` e `zoomDaPosizione(t)` con
   `z = 0.2 · 25^t`, t ∈ [0, 1] — **D1**: scala logaritmica, la maniglia a metà è esattamente 100 %
   (0,2·5 = 1); `percentuale(z)` → «100%»; `zoomAlCentro(canvas, z)` (clamp + `zoomToPoint` sul
   centro, l'idioma di `use-editor.ts:538-542`).
2. In `types.ts` accanto a 450-452: `getZoom: () => number; setZoom: (z: number) => void;`.
   In `use-editor.ts` accanto a 535: due righe che delegano a `zoom-barra.ts`. Se il tetto della
   riga 591 si muove, estrai `zoomIn`/`zoomOut` nello stesso file puro: il tetto non si alza.
3. In `footer.tsx`, al posto dei blocchi 119-138: `<input type="range" min=0 max=1000>`
   (`data-testid="barra-zoom"`, `aria-label={t("footer.zoomLevel")}`) che a ogni `input` chiama
   `editor.setZoom(zoomDaPosizione(v/1000))`; accanto la percentuale in un `<button>`
   (`data-testid="zoom-percentuale"`, `aria-label={t("footer.zoom100")}`) che porta a 100 %
   (**D2**: il «100 %» sta sul clic della percentuale, non sul doppio clic del canvas, che è delle
   tabelle). La barra rilegge lo zoom su `after:render` del canvas, aggiornando lo stato solo se
   la percentuale arrotondata cambia (idioma 51-59); così pizzico e Adatta la muovono.
   `bottone-zoom-fit` resta dov'è. Import `ZoomIn`/`ZoomOut` via dalla riga 3.
4. **D3 (responsive)**: la barra è larga 96 px da `md` in su e **nascosta sotto 768 px**; la
   percentuale resta sempre (a 390 il pizzico c'è già). Altezza del footer invariata: la barra e il
   bottone vivono dentro `h-full`, come gli altri comandi.
5. Chiavi nuove `footer.zoomLevel` («Livello di zoom») e `footer.zoom100` («Zoom al 100%») in
   **36** dizionari con `scripts/i18n-add.mjs` (`en.ts` è in CRLF; l'editor inglese è `en-editor.ts`).

Fuori territorio: la rotella sul canvas e il doppio clic = 100 % (non esistono: ZCode decide se
aprire una tranche 2); il pizzico (`editor.tsx:1686` e seguenti) non si tocca; `page-strip.tsx` (la sua
`ZoomIn` alla riga 405 è la misura delle miniature, non lo zoom); i preset di Canva (25/50/…).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/zoom-barra-203.test.ts`: `zoomDaPosizione(0)=0.2`, `(0.5)=1`, `(1)=5`;
   andata e ritorno su 20 valori entro 1e-9; clamp fuori scala; `percentuale(0.2)="20%"`,
   `(1)="100%"`, `(5)="500%"`. **Controllo positivo**: cambia la base 25 → «metà = 100 %» arrossisce.
2. **In browser** `e2e/smoke-barra-zoom-203.mjs` su `/demo` (attendi `window.__ed && window.__fabric`
   come `smoke-barra-ai-due-fasi.mjs:84`): `barra-zoom` ce n'è 1; `zoom-percentuale` legge
   `Math.round(__ed.canvas.getZoom()*100)+"%"` dopo l'Adatta; porta la barra a 500 (metà) via
   `fill`+`dispatchEvent(input)` → `getZoom()` = 1 ± 0,01; a 1000 → 5; clic sulla percentuale da
   250 → torna 1 e il testo «100%»; `bottone-zoom-fit` ancora 1; + e − spariti. **Controllo
   positivo**: la sonda dei + e − (icone `lucide-zoom-in`/`lucide-zoom-out` nel `footer`: verifica
   la classe nel DOM di main prima di fidarti) trova 2 su main e 0 sul ramo.
   **Quattro larghezze × due temi** (1440, 1280, 1024, 390; chiaro e scuro): altezza del `footer`
   = 48 px sotto 1024 e 52 da 1024 in su; nessuna intersezione fra i rettangoli dei figli visibili
   della barra (le sonde che la 305 non ha committato: ora esistono); a 390 `barra-zoom` non è
   visibile e `zoom-percentuale` sì.
3. **Non regressione**: `e2e/test-dock.mjs` e `e2e/test-note-notifiche-170.mjs` verdi con gli
   stessi numeri di prima.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove
npm run test:budgets     # use-editor.ts: scrivi righe prima/dopo
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (matematica + tipo; footer + smoke) con: le righe cambiate, l'esito delle prove col
numero e i due controlli positivi, i cancelli con l'uscita, otto schermate del footer
(4 larghezze × 2 temi) e la frase esplicita «rotella sul canvas e doppio clic 100 % non esistono su
main a 05fcc4ce3 e non li ho costruiti». Condizioni di arresto: se la barra non entra in 48 px
senza far crescere il footer o senza sovrapporsi al dock a 1024 px, fermati con le misure e gli
screenshot: l'arresto con la misura è una consegna.
