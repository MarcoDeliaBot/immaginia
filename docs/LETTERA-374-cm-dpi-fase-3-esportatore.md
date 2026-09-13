# LETTERA 374 — cm/DPI Fase 3: l'esportatore alla qualità del documento (voce 288/184)

**A:** l'esecutore in sessione fresca · **Da:** ZCode, 13/9 · **Base:** origin/main
fresca (deve contenere la 372 fusa: `project.unitaMisura`/`project.dpi` in
schema.ts e `misura-fisica.ts`; se mancano: ARRESTO).

## Il perché (misurato)

Dalla 372 il documento sa di essere per lo schermo o per la carta — ma
**l'esportatore no**: il PDF (`buildEditorPagesPdf` in
`src/features/editor/utils/editor-pdf-export.ts`) rasterizza alla densità del
`multiplier` (×1/×2/×3 del pannello), ignora il DPI del documento, e il
pannello Scarica non dice la misura fisica. Risultato: un foglio «A4 · 21 ×
29,7 cm · 300 DPI» esportato in PDF non esce con la qualità di stampa
promessa. Questa lettera chiude il cerchio della decisione «come Canva» di
Marco: misura vera sempre, qualità di stampa automatica, DPI mai chiesto.

## La cura

1. **Il PDF esce alla qualità del documento**: `buildEditorPagesPdf` riceve il
   `dpi` del progetto (dagli argomenti, dal chiamante che lo legge) e il
   raster della tela viene fatto a `dpi/96` per lato invece che al
   `multiplier` — un A4 a 300 DPI esce **2480 × 3508 px dentro un PDF di
   210 × 297 mm**. Il `comprimi` (JPEG 0,85 della 275) si applica a questa
   resa. Per i documenti schermo (dpi 96) il comportamento è identico a oggi.
2. **Il pannello Scarica dice la misura fisica**: per i documenti con
   `unitaMisura ≠ "px"` la riga del PDF stampa e l'etichetta del formato
   mostrano la misura fisica (da `misura-fisica.ts`, già su main); il
   moltiplicatore ×1/×2/×3 resta e torna ad essere SOLO qualità
   dell'immagine. Per i documenti px le etichette px restano.
3. **Il PNG segue il documento**: l'export PNG di un foglio di stampa a
   «×1» esce alla densità del documento (2480×3508 per l'A4) — il
   moltiplicatore ×2/×3 scala sopra. Nessun cambio per i fogli px.
4. Le chiavi i18n nuove (etichette fisiche) × 36, con traduzioni vere
   (il gate prende i ripieghi inglesi: le lingue con la parola uguale si
   iscrivono in `i18n-identita-legittime.json`).

## Passo 0 (obbligatorio)

1. Verifica su main: 372 fusa (colonne in schema.ts, `misura-fisica.ts`
   presente), la 275 fusa (il pannello Scarica V2 con comprimi/separati —
   questa lettera si scrive DOPO di lei proprio per questo).
2. Misura il percorso raster di `buildEditorPagesPdf`: dove nasce il
   `multiplier`, come viene dimensionato `addImage`, come jsPDF dichiara il
   formato pagina. Annota le righe.
3. Nessun ramo 374 esistente su origin; coerenza 1036+ verde.

## Prove (uscite reali)

- Unitarie: la densità di stampa — A4 300 DPI → raster 2480×3508; A4 a 96 →
  794×1123; il `comprimi` JPEG 0,85 si applica alla resa nuova; i documenti px
  non cambiano (controllo di non-regressione).
- PDF vero: il PDF generato per un A4 di stampa ha la pagina 210×297 mm e
  l'immagine incorporata ≥ 2480 px di lato (misurato aprendo il file).
- e2e: la 106 aggiornata se serve (dichiarato) e la 297 verde 12/12; la
  non-regressione del pannello (gemme free) resta.
- Cancelli: typecheck 0, lint 0, i18n 0 difetti, suite 0 rosse, coerenza
  intatta, budgets coi FAIL noti (il peso editor se sale: misurato e
  dichiarato).

## Condizioni di arresto

- jsPDF non regge la resa a 300 DPI sui formati grandi senza esplodere di
  memoria (misura e riporta i numeri: si decide se limitare ai PDF vettoriali
  o spezzare).
- Il `dpi` del progetto non arriva al chiamante dell'export (la lettura del
  progetto nell'editor): misura e consegna il piano, non inventare il percorso.
- La coerenza non è verde al tuo Passo 0.

## Fuori territorio

Il pannello Ridimensiona (Fase 2), `unita-misura.ts`, i preset del «Nuovo»
(372), le firme del registro, `package.json` (jszip già c'è dalla 275),
PSD/PPTX.

## Nota

Questa è l'ultima lettera del cm/DPI: fusa questa, la promessa «stampa come
Canva» è completa — misura vera, qualità automatica, zero DPI mostrati a chi
non li cerca.
