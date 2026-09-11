# LETTERA D'INCARICO 238 — voce 310: la sottolineatura fantasma su «Casa» e il pannello che dice «Pippo» (bug di Marco; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il correttore della barra flottante sottolinea le parole sconosciute carattere
  per carattere e, chiudendosi, «ripristina» una fotografia degli stili scattata DOPO il segno:
  la riga resta. Il tasto Sottolineato legge e scrive solo la proprietà dell'oggetto: dice OFF
  su un testo che è ancora sottolineato. Il pannello elenca le parole calcolate all'apertura:
  cambi «Pippo» in «Casa», lui dice ancora «Pippo».
- **Cosa si fa**: fotografia PRIMA del segno; il pannello riascolta il testo che cambia; il tasto
  OFF toglie anche le sottolineature per carattere.
- **Chi**: Gemello 1, ramo `claude/238-casa-sottolineatura-etichetta`, 1-2 commit.
- **Fatto quando**: `e2e/smoke-sottolineatura-fantasma-310.mjs` è rossa su main e verde sul ramo.
- **Non si tocca**: ROADMAP, registri, `package.json`, il motore ortografico e i dizionari.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Marco l'ha
> segnalata il 7/9 con un URL; il Cervello 1 l'ha vista dal vivo lo stesso giorno; è entrata
> nei registri solo l'11/9 (`ca250d5fb`, ROADMAP:1166). Bug: passa davanti alle costruzioni.
> La CODA 344-371 (`7c6b394c6`, docs/CODA-344-371.md:13) riserva il numero 344 a questa voce:
> il numero lo decide GLM cervello, il lavoro è questo. Ricevuta = commit spinto. Mai su main.
> Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since="2026-09-09" --format="%h %s" | grep 310`: solo registri
  (`f1d2d23d7`, `ca250d5fb`). In `docs/` nessuna PROMPT/LETTERA sulla 310 (ls-tree: 0 file).
- Su origin esiste `claude/310-photobook`: numero vecchio, altro lavoro (dal clone non si legge,
  `refs/remotes/origin` ha solo main). Non ci si fonda niente. Ricontrolla con
  `ls-remote --heads origin | grep -E "310|casa|sottolin"`.
- Se trovi un commit che tocca `floating-toolbar.tsx:194-256` o `use-editor.ts:1425-1447`
  dopo `7c6b394c6`: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il segno del correttore è per carattere | `src/features/editor/components/floating-toolbar.tsx:208-210` | `obj.setSelectionStyles({ underline: true }, token.inizio, token.fine)` per ogni parola sconosciuta |
| la fotografia degli stili si scatta DOPO il segno | `floating-toolbar.tsx:212` | `stiliPrimaRef.current = JSON.stringify(obj.styles)` sta sotto il ciclo; `ripristinaStili` (179-192) e la chiusura del pannello (240-241, commento «gli stili originali tornano sul testo») rimettono gli stili GIÀ segnati |
| la sostituzione porta il segno sul testo nuovo | `floating-toolbar.tsx:248-252` | rimette la fotografia (segnata), poi `set("text", …)`: Fabric tiene `styles` per indice di carattere |
| il tasto Sottolineato scrive solo la proprietà | `src/features/editor/hooks/use-editor.ts:1430` | `object.set({ underline: value })`; Fabric 5.3 (`getValueOfPropertyAt`) dà precedenza allo stile del carattere: il testo resta sottolineato |
| e la legge soltanto | `use-editor.ts:1444` | `selectedObject.get("underline") \|\| false` → il tasto mostra OFF |
| il pannello elenca le parole calcolate all'apertura | `floating-toolbar.tsx:222-243, 888-900` | `analizza()` corre all'apertura (233), alla sostituzione (255) e all'aggiunta (261); `text:changed` non è ascoltato da nessuno (grep: 0 in `floating-toolbar.tsx`, `editor.tsx`, `use-editor.ts`, `use-canvas-events.ts`) |
| Livelli non c'entra | `layers-sidebar.tsx:45-51` | `labelFor` legge `o.text` vivo: lì «Casa» si vede subito |
| l'URL di Marco | ROADMAP:1166, DOVE-SIAMO:1352 | non misurato: i registri non lo riportano |

Percorso che riproduce i due difetti insieme: testo «Pippo» (sconosciuto) → apri il correttore
→ «Pippo» sottolineato → cambi il testo in «Casa» → i caratteri 0-3 restano sottolineati col
tasto OFF, il pannello dice ancora «Pippo». Se dal vivo su `/demo` non si riproduce così:
fermati e scrivi cosa hai misurato.

## 2. La cura (minima, tre file)
1. `floating-toolbar.tsx`, `analizza` (194-219): la fotografia si scatta PRIMA del segno e una
   sola volta — `if (stiliPrimaRef.current === null) stiliPrimaRef.current = JSON.stringify(obj.styles ?? {})`
   sopra il ciclo 208-210; la riga 212 sparisce. Il ripristino 200-202 resta. `sostituisciParola`
   (245-256) resta com'è: rimette la fotografia — ora pulita — e la riscatta dopo il testo nuovo.
2. Stesso file, effetto 221-243: mentre `openPopover === "spell"`, `canvas.on("text:changed", …)`
   → `ripristinaStili()`, poi `analizza()`; `canvas.off` nel cleanup. Così il pannello e il
   segno seguono il testo. Nessun debounce: `paroleSconosciute` è sincrona su un dizionario in
   memoria.
3. `src/features/editor/utils/testo-stili.ts` (nuovo, puro): `stiliSenza(styles, "underline")`
   → la stessa mappa `{riga: {carattere: {…}}}` senza quella proprietà, il resto intatto.
   `use-editor.ts:1425-1434`: prima di `object.set({ underline: value })`,
   `object.styles = stiliSenza(object.styles, "underline"); object.dirty = true`. OFF è OFF
   anche sui progetti già salvati con i segni dentro; ON resta sull'oggetto intero.
4. Due `data-testid` per la prova: `ft-spell` sul pulsante di `togglePopover("spell")`
   (`floating-toolbar.tsx:737`) e `toolbar-underline` sul bottone di `toolbar.tsx:398`.

Fuori territorio: il correttore del menu contestuale (`ctx-spell-fix`), i dizionari e
`paroleSconosciute`, il pannello Livelli, chiavi i18n (zero).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/testo-stili-310.test.ts`: `stiliSenza({0:{0:{underline:true,fill:"#f00"}}}, "underline")`
   → `{0:{0:{fill:"#f00"}}}`; mappa vuota → mappa vuota; una riga senza la proprietà non
   cambia. **Controllo positivo**: se la cancellazione nel sorgente viene tolta, la prima
   asserzione arrossisce.
2. **In browser** `e2e/smoke-sottolineatura-fantasma-310.mjs` (Playwright, idioma
   `e2e/test-shapes.mjs:24-46`: `/demo`, `window.__ed`, `check()`), a 1440 e 390, nei due temi:
   `ed.addText("Pippo")`, seleziona, clic `ft-spell`, aspetta `ft-spell-word-pippo`; cambia il
   testo con l'editing di Fabric (`enterEditing`, `selectAll`, `insertChars("Casa")`,
   `exitEditing`: così `text:changed` è vero — scegli una parola che il dizionario conosce,
   verificala con `paroleSconosciute`); poi: (a) `ft-spell-word-pippo` sparisce e compare
   `ft-spell-empty`; (b) Escape → `JSON.stringify(obj.styles)` non contiene `"underline":true`;
   (c) clic `toolbar-underline` due volte (ON, OFF) → idem; (d) **pixel**: nel rettangolo del
   testo sulla tela, la fascia bassa (ultimo 15 % dell'altezza) ha < 2 % di pixel d'inchiostro
   con OFF e > 30 % con ON — il caso ON è il controllo positivo della sonda. Su main (a), (b) e
   (d) sono rossi; sul ramo tutto verde. Schermate del pannello prima/dopo.
3. **Non regressione**: `e2e/test-spell.mjs`, `tests/correttore-ortografico.test.ts`,
   `npm run test:unit`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # JS editor: 405.670/436.000 B nella ricevuta della 204 — dichiara il numero
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (o due) con: le righe cambiate (tre file + testid), l'esito della smoke col numero
dei check rossi su main e verdi sul ramo, i pixel misurati in (d), le schermate, i cancelli
con l'uscita, e ciò che non hai fatto. Condizioni di arresto: il percorso non riproduce il
fantasma su `/demo`; il «pannello» di Marco è un altro (scrivi quale, con file:riga);
`text:changed` non arriva sulla tela nella versione di Fabric in casa (5.3.0-browser).
