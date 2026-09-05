# LETTERA D'INCARICO 195 — le anteprime delle cornici a lettera sono quasi invisibili (Gemello 1, bug)

> Scritta dal cervello di cantiere il 5/9/2026 su `origin/main` a `1f3daf37`,
> da una segnalazione di Marco con schermata: nel pannello Cornici le forme
> base (cerchio, stella, cuore…) hanno un tratteggio nitido e il pittogramma
> «foto» intero; le **lettere** sotto sono quasi bianche — un filo tratteggiato
> sotto il pixel, il pittogramma ridotto a un frammento, la I e la L schegge.
> Sulla tela la stessa cornice è perfetta: **il difetto è solo nell'anteprima.**
> È un bug: per la regola di Marco («prima i bug») passa davanti al tuo lotto 2.
> Ramo nuovo da `origin/main`: `claude/195-anteprime-cornici`. Ricevuta = commit
> spinto (regola 23). Mai su main. Registri e `package.json` non si toccano.

## 1. Il fatto, misurato sui file (rimisura e scrivi i tuoi numeri accanto)

I file che parlano: `src/features/editor/components/segnaposto-svg.tsx`
(l'anteprima SVG), `src/features/editor/components/frame-sidebar.tsx` (le
griglie e il riferimento), `src/features/editor/data/frame-letters.json` (le
36 sagome generate), `src/features/editor/utils/frame-shapes.ts` (le 8 base),
`src/features/editor/utils/frame-placeholder.ts` (il segnaposto **sulla
tela**: non si tocca).

| | forme base | lettere |
|---|---|---|
| sagoma | 400 × 400 (`frame-shapes.ts:67-74`) | A 337,6 × 280 · I **94,4** · J 218,8 · L 220,8 · W **474,4** (`frame-letters.json`) |
| riquadro dell'anteprima | `w + 12` = 412 | dal 24/8 tutte nel riquadro della più larga: `RIFERIMENTO_LETTERE` = W = 474,4 → `viewBox` largo 486 (`frame-sidebar.tsx:43-48`, `segnaposto-svg.tsx:38,62`) |
| colonne | 3 (`frame-sidebar.tsx:494`), cella ≈ 175 px | 4 (`:514`, cifre `:539`), cella ≈ 125 px |
| scala riquadro → schermo | ≈ 0,39 | ≈ 0,22 |
| spessore del tratteggio | `max(1.2, lato/45)` con `lato = min(w,h)·0,42` (`:43`, `:149`): 168/45 = 3,7 unità → **≈ 1,5 px** | A: lato 117,6 → 2,6 unità → **≈ 0,6 px** · I: lato 39,6 → 1,2 unità → **≈ 0,27 px** |
| colore del tratto | `SEGNAPOSTO_BORDO` `#8CB8F5` su velo `#F3F9FF`: contrasto ≈ 1,9 | idem |

Tre cause che si sommano: lo spessore **segue il glifo** (`lato`), il glifo è
rimpicciolito dal riferimento della W, e la quarta colonna rimpicciolisce
tutto un'altra volta. Un tratto da 0,3-0,6 px color celeste chiaro non esiste
sullo schermo. Il pittogramma è ritagliato dalla sagoma (`clipPath`, `:66`
e seguenti): su una lettera fatta di aste sottili ne resta un frammento.

**Il difetto in più, che nessuno ha segnalato:** il velo di fondo è un
`<rect>` sul **rettangolo** della sagoma, non sulla sagoma (`segnaposto-svg.tsx:76-83`),
e applica l'offset di centratura **due volte**: `x={(larghezza - w)/2}` e
`transform={translate((larghezza - w)/2 0)}`. Per la A il velo scivola a
destra di 68 unità, per la I di 190 — quasi fuori riquadro. Le forme base non
lo mostrano perché per loro `larghezza === w` e l'offset è zero. Misuralo tu:
rendi la I e guarda dove cade il rettangolo.

## 2. La cura (solo nell'anteprima; la tela non cambia di un pixel)

1. **Tratto in pixel di schermo, non in unità del glifo.** Sul `<path>` del
   contorno (`:143-152`) usa `vectorEffect="non-scaling-stroke"` e uno
   spessore fisso ≥ 1,5 (con il `strokeDasharray` in pixel, non più «7 6» in
   unità: scegli valori che restino leggibili anche sulla I). Stessa cosa per
   i tratti del pittogramma se dopo la misura escono sotto 1 px.
2. **Il velo dentro la sagoma.** Il `<rect>` del fondo va dentro un gruppo
   ritagliato dalla stessa `clipPath` del pittogramma, o sostituito da un
   `<path d={path}>` riempito col gradiente: la lettera deve leggersi come
   forma piena, come si legge sulla tela. **Un solo offset**: o `x`, o
   `transform`, non entrambi.
3. **Il riferimento senza l'anomalia della W.** La W è 474 quando la mediana
   è ~280: scalare tutte su di lei le dimezza. Riferimento = la seconda più
   larga (o il 90° percentile delle larghezze), e la W si adatta col
   `preserveAspectRatio` che c'è già. Il bug del 24/8 («la W non è
   coerente») **non deve tornare**: nella prova, la W non deve apparire più
   grande delle altre — deve apparire *uguale*, non le altre più piccole.
4. **Il contrasto.** Se dopo 1-3 il tratto resta sotto 3 : 1 sul velo,
   `SEGNAPOSTO_INCHIOSTRO` (`#7DA8EE`) o `SEGNAPOSTO_TESTO_MUTO` (`#667399`)
   per il **solo** contorno dell'anteprima — è una costante esistente, non un
   colore nuovo. Nessuna costante della tela cambia.
5. **Le cifre** passano dallo stesso codice (`:539`, `RIFERIMENTO_CIFRE`):
   la cura le copre, la prova le misura.

Fuori territorio: `frame-placeholder.ts`, `frames.ts`, `editor-frames.ts`,
il canvas, le colonne del pannello (se pensi che le lettere debbano stare su
3 colonne, lo proponi in ricevuta con la schermata: la decisione è di Marco),
le chiavi i18n (nessun testo nuovo), i registri, `package.json`.

## 3. Le prove (prima rosse, poi verdi; controllo positivo obbligatorio)

1. **Unitaria sull'SVG** (`tests/segnaposto-svg-195.test.ts`): rendi
   `SegnapostoSvg` in stringa per la A, la I, la W e il cerchio (idioma di
   render già in casa: guarda `tests/editor-libreria-creativa.test.ts` e come
   la 181 ha reso `vista.tsx`) e pretendi: contorno con
   `vector-effect="non-scaling-stroke"` e spessore ≥ 1,5; **un solo** offset
   sul velo (il rettangolo o path del fondo cade dentro il riquadro della
   sagoma, per la I compresa); velo ritagliato dalla sagoma. **Controllo
   positivo**: rimetti il doppio offset in una copia e la prova diventa rossa
   sulla I.
2. **In browser, con i pixel** — la regola di casa: il colore si legge nei
   pixel, non nei nomi. Estendi `e2e/smoke-cataloghi-pixel.ts` (apre già il
   pannello Cornici: 5 riferimenti) o scrivi `e2e/smoke-cornici-lettere-195.ts`
   sullo stesso stampo: alla larghezza reale del pannello, per A, I, W e 8:
   il tratteggio ha spessore **≥ 1,5 px** misurato sullo screenshot, il
   contrasto tratto/velo è **≥ 3**, e la W non è più larga della A di più del
   rapporto vero delle sagome ridotto alla cella. Nei **due temi**. Le
   schermate prima/dopo vanno in ricevuta.
3. **Non regressione**: le due prove che già toccano il pannello
   (`tests/editor-libreria-creativa.test.ts`,
   `tests/elaborazione-eager-differita.test.ts`) e le e2e delle cornici
   (`e2e/test-cornici-74.mjs`, `e2e/smoke-gruppo-cornici-169.mjs`) restano
   verdi: la tela non cambia, e la prova della 74 lo dimostra.

## 4. Cancelli prima di dichiarare la consegna

```
npm run typecheck        # 0
npm run lint             # 0 (eslint --max-warnings=0)
npm run test:unit        # nessun «not ok»
npm run test:budgets     # tetti fermi: è SVG, non byte; se un numero si muove, lo dichiari
node e2e/run.mjs <la tua prova pixel>
```

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …` —
anche per creare il worktree e per il push: come `marco` i worktree non sono
scrivibili, e il clone Windows non è la strada.

## 5. La ricevuta

Un commit sul ramo con: i tuoi numeri accanto ai miei (spessori in px prima e
dopo, per A, I, W, 8), le schermate prima/dopo nei due temi, l'esito delle tre
prove col numero, i cancelli con l'uscita, e ciò che non hai fatto. Se una
premessa qui sopra è falsa, fermati e scrivilo: l'arresto con la misura è una
consegna.
