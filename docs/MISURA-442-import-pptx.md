# MISURA 442 — L'IMPORT PPTX DEL RAMO 314: GIÀ FUSO, GIÀ VIVO, GIÀ PROVATO
*Tranche 0 (lettera 442, 21/9). Zero codice, zero merge. Ramo `gemello2/442-import-pptx-misura`, main `09b20a3e`.*

---

## ESITO IN UNA RIGA

**Il ramo `gemello2/314-importer-pptx` è GIÀ FUSO in main: 0 commits avanti
(testa `8c58aaad`, «314 — voce 115: l'editor IMPORTA anche i .pptx»).**
L'import è vivo su main (`pptx-import.ts`, 486 righe, montato dal menu File
«Apri PowerPoint»), il criterio voce-115 su `09b20a3e` è **VERDE** («export
(editor-exporters.ts) e import PPTX (src/features/editor/utils/pptx-import.ts)
entrambi presenti») — il rosso citato dalla lettera misurava un main più
vecchio del giro delle fusioni del 18/9.

---

## 1. FETCH, LOG, DIFF — e cosa importa davvero

`git fetch origin +refs/heads/gemello2/314-importer-pptx:…` → ok, ramo a
`8c58aaad`. `git rev-list --count main..origin/gemello2/314-importer-pptx` →
**0**: il ramo è un antenato di main, non c'è nulla da fondere.

**Cosa importa davvero** (da `pptx-import.ts`, 486 righe):
- **Testo**: posizione, corpo pt→px, grassetto/corsivo/sottolineato, colore,
  font, allineamento;
- **Forme**: rect / roundRect / ellipse con riempimento pieno;
- **Immagini raster** con scala dalle dimensioni naturali lette dall'header
  (PNG/JPEG/GIF/WebP);
- **Gruppi, tabelle, grafici e geometrie libere: SCARTATI E CONTATI** con
  avviso onesto («N elementi non supportati, ignorati»).

Ingresso reale: «Apri PowerPoint» nel menu File (`navbar.tsx`, testid
`navbar-import-pptx`) — ogni slide diventa una pagina NUOVA in coda, mai una
sostituzione.

## 2. SI APPLICA PULITO SU `09b20a3e`?

**Non serve applicare nulla**: il ramo è interamente contenuto in main
(0 commits avanti). Il suo contenuto è vivo e verificabile:
`pptx-import.ts` + il collaudo del pannello.

## 3. LA LIBRERIA, LA LICENZA, I BYTE

- **Lettura**: **JSZip** (`pptx-import.ts:139`, `import()` dinamico) +
  **DOMParser** nativo del browser. **Zero pacchetti npm nuovi** — JSZip era
  già dipendenza (`package.json:507`, licenza MIT).
- **Byte**: l'import è **dinamico** come l'export — il modulo vive in un chunk
  pigro, pagato al primo clic su «Apri PowerPoint», **non** nel primo
  caricamento dell'editor. Il budget gzip del primo carico è sotto tetto:
  **146.071 / 147.000 B (PASS)**. I FAIL raw che si vedono nel gate
  (411.781/409.000 ecc.) sono **pre-esistenti su main**, identici con e senza
  il ramo (il ramo non ha un byte di delta).

## 4. LA PROVA A MANO — round-trip con il motore dell'export

Ho costruito in Node un `.pptx` con **pptxgenjs — lo stesso motore di
`savePptx`** — con: titolo 36pt bold, sottotitolo corsivo, rect viola,
ellisse ambra e una tabella (l'elemento che l'import dichiara di scartare).
Poi l'ho passato a `importaPptx` del ramo. Esito:

```
slide: 960×720
- testo  "Titolo della prova"
- testo  "Sottotitolo di verifica"
- forma  rettangolo "#7c3aed"
- forma  ellisse "#f59e0b"
scarti/avvisi: ["1 elementi non supportati, ignorati"]
```

**Torna uguale**: testi (con posizione, corpo pt→px, stile e colore), forme
con riempimento, e la tabella è **scartata e contata** con l'avviso onesto
che il ramo prometteva. Perde: tabelle/grafici/gruppi (dichiarato), immagini
collegate a URL remoti, e il testo resta testo — che è il punto.

## 5. RACCOMANDAZIONE

**Chiudere la riga «reintegrare» nel registro**: il ramo è fuso, la voce 115
al criterio è **verde**, e il round-trip export→import è provato a mano con
un file vero. Cosa rimane fuori dal perimetro della voce (dichiarato nella
consegna 314 stessa): tabelle e grafici come oggetti modificabili — lavoro
nuovo, non recupero del ramo.

---

*Tranche 0 — zero righe di prodotto, zero merge. Il ramo porta solo questo
documento (e la prova a mano, script getto dopo l'uso).*
