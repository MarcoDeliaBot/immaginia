# BANCO LIVELLI MAGICI V2 — F0 MISURA (voce 250, 29/8)

La diagnosi (consegnata da ZCode il 28/8): BiRefNet non è un rilevatore di
oggetti — trova il soggetto saliente. I Livelli Magici V2 richiedono instance
segmentation + amodal completion. Prima di scegliere l'architettura si MISURA.

## Il banco

- **Pagina**: `/dev/livelli-v2-banco` (solo sviluppo ed e2e; 404 in produzione).
- **Driver**: `LIVELLI_V2_BANCO=1 node e2e/livelli-v2-banco.mjs` (senza la
  variabile esce 0 in un secondo: il banco scarica modelli dal CDN e non è
  lavoro da staging). I numeri si leggono da `window.__bancoLivelli`.
- **Fixture**: `public/livelli-v2/tavolo.jpg` — foto REALE CC0 (StockSnap
  CSIKYFED44, trovata via Openverse), scrivania con 6 istanze annotate a mano:
  pianta, occhiali, tastiera, monitor, telefono, mouse (quest'ultimo parzialmente
  nascosto dietro la tastiera: è il caso di occlusione). La verità a terra è
  box annotata a mano: adatta a misurare la pipeline (IoU@0.5), non a
  certificare modelli.
- **Braccio browser**: OWLv2 (`Xenova/owlv2-base-patch16-ensemble`, q8,
  detection open-vocabulary con query libere) → per ogni box, SlimSAM
  (`Xenova/slimsam-77-uniform`) con prompt a box + punto centrale.
- **Braccio server** (Grounded-SAM2 + LaMa + pix2gestalt): richiede un endpoint
  GPU che oggi non esiste. Il protocollo è identico (stessa foto, stesse query,
  stesse metriche; endpoint da `NEXT_PUBLIC_BANCO_SAM_ENDPOINT`) — appena il
  pilot server esiste, gli stessi numeri si misurano senza toccare nulla.

## Due difetti trovati al vivo (già riparati nel banco)

1. **transformers v4.2.0, SamModel.forward con prompt a box sola**: legge
   `input_points.dims` PRIMA del ramo «solo box» e esplode su undefined
   («Cannot read properties of undefined (reading 'dims')»). Aggiramento:
   box + punto centrale (label 1) — prompt equivalente.
2. **CSP**: il backend WASM caricato fuori dallo shim `transformers-runtime.ts`
   viaggia via blob e viene bloccato («no available backend found»). Lo shim
   imposta `wasmPaths=/ort/`, un thread, niente proxy: si passa sempre da lui.

## I NUMERI (browser, WASM 1 thread, foto 960×540, 29/8)

| Metrica | Valore |
|---|---|
| Istance attese (GT) | 6 |
| **Istance trovate (IoU@0.5)** | **5 su 6** |
| **IoU medio sulle trovate** | **0,767** |
| IoU per istanza | pianta 0,86 · telefono 0,82 · tastiera 0,79 · occhiali 0,74 · monitor 0,62 |
| Mancate | mouse (piccolo, occluso dalla tastiera: la detection c'è a 0,47 ma la box non raggiunge IoU 0,5) |
| Falsi positivi grezzi (soglia 0,1) | 20 — molti doppiioni dello stesso oggetto: è ESATTAMENTE il lavoro dello stadio di consolidamento (separa-oggetti) |
| Sovrapposizioni fra maschere di oggetti diversi | 98 coppie ≥5% — il segnale per il grafo di occlusione c'è ed è abbondante |
| Tempi | rilevazione 25,6 s · segmentazione 91,6 s (6 box) · totale 118 s + primo download dei modelli |
| Byte modelli misurati | 0 (risposte cross-origin opache: transferSize non leggibile) — i pesi pubblicati sono ~90 MB (OWLv2 q8) + ~40 MB (SlimSAM) |

## LETTURA (per la decisione)

- **Il braccio browser misura e basta la detection+segmentazione**: 5/6 istanze
  con IoU 0,77 su una foto reale, senza armi da guerra. Il mancato (mouse
  piccolo e occluso) è il caso che la completion e il consolidamento devono
  comunque affrontare.
- **Il costo è il tempo, non la fattura**: ~118 s di calcolo locale a foto,
  single-thread WASM. WebGPU (già nel runtime ONNX) e batch dei box sono la
  prima leva di riduzione; resta il primo download di ~130 MB.
- **Il braccio server resta necessario SOLO per la completion vera**
  (pix2gestalt non esiste in browser): la misurazione sua richiede l'endpoint
  GPU. Finché non c'è, la pipeline V2 può nascere browser-first con completion
  degradata (inpaintMasked esistente) e completion vera come opzione Pro.
- **Consolidamento obbligatorio**: con soglia 0,1 il modello produce 20 box per
  6 oggetti; lo stadio 3 (riuso di `separa-oggetti.ts`) non è opzionale.

## PROSSIMI PASSI (dopo la decisione di Marco)

1. F1 — consolidamento + grafo occlusione sulle maschere del banco (puro, senza
   modelli nuovi).
2. F2 — assemblaggio livelli con z-order e sostituzione del flusso V1.
3. F3 — completion: browser-first degradata + pilot server (costi, coda, tetti)
   da approvare separatamente.
