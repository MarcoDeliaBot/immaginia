# MISURA 112-tranche 0 — RITRATTO E CARTONE: misura e proposta (15/9/2026)

> Voce **112** (Cantiere), incarico 10 · tranche 0: misura e proposta.
> **Zero codice di prodotto.** Misurato su `origin/main`@`12c48a1b`.

---

## ⚠️ LEGGERE PER PRIMO — PRIVACY, E NON È UNA RIGA QUALUNQUE

**Due delle tre strade proposte mandano (o possono mandare) VOLTI di persone
a un fornitore esterno** (fal.ai, o altri servizi di ritratto AI). Non è un
dettaglio tecnico: tocca la privacy degli utenti di Immaginia, che caricano
foto di persone vere. **Questa scelta è di Marco, non dell'esecutore.**
La strada locale (strada 1) non invia nulla a nessuno e non ha questo
problema. Le strade remote stanno nel documento solo perché il confronto
serve: decidere SENZA il confronto sarebbe decidere a metà.

---

## 1 · COSA ESISTE GIÀ NEL PROGETTO (misurato, non a memoria)

| cosa | file:riga | perché conta |
|---|---|---|
| **10 effetti puri su ImageData** (posterize, halftone, dot pattern, glitch, cross-cut, **linocut**, **outliner**, liquid, shifter, pixelize) | `src/features/editor/utils/fx-core.ts:28-354` | il linocut è già mezzo cartone (quantizzazione + contorni); l'outliner è il tratto d'inchiostro. Manca il PEZZO CHE NON C'È: il livellamento del colore di contiguous regions (lo «sfumato da disegno») |
| La catena filtri per immagine (preset + regolazioni + FX in coda) | `editor-object-helpers.ts:145-176` (`costruisciCatenaFiltri`) | ogni immagine ha GIÀ brightness/contrast/saturation/hue/blur + FX: un effetto nuovo è un pezzo in coda, non un sistema nuovo |
| Preset applicati fuori dal thread (con confronto prima/dopo) | `effetto-preset.ts:20-62` (`applicaEffettoPreset`) + `filtri-fuori-thread` | l'infrastruttura dell'attesa, del confronto e del ripiego esiste: la tranche 1 non la costruisce, la usa |
| **Rimozione sfondo nel browser** (BiRefNet Lite 512, MIT, ONNX) | `remove-bg-sidebar.tsx:25` («GRATIS: lo scontorno gira NEL BROWSER. Niente server/chiavi») | il precedente del «modello ONNX nel browser»: esiste già una strada per modelli on-demand senza inviare nulla |
| Generatore immagini AI (per lo sfondo AI hero e gli altri) | `hero-sidebar.tsx:222` + `use-generate-image` | la strada remota esiste ed è governata (quota + freno): serve solo il prompt giusto |
| Composizioni/preset con `filterName` | `effetto-preset.ts:47` | il meccanismo per aggiungere UN preset nuovo è già in casa |

**In sintesi**: manca l'EFFETTO, non l'infrastruttura. Il progetto ha già
una fabbrica di effetti puri (fx-core), una catena filtri per oggetto, la
strada fuori-thread, il confronto prima/dopo e il precedente del modello
ONNX nel browser.

---

## 2 · LE TRE STRADE

### STRADA 1 — LOCALE, con la fabbrica che abbiamo (consigliata per la tranche 1)

- **Modello/libreria**: nessuno nuovo. Un nuovo effetto `fxCartone` in
  `fx-core.ts` (puro su ImageData): quantizzazione dei colori (la tecnica
  del posterize, già in casa) + rilevamento bordi sottili (l'idioma
  dell'outliner, già in casa) + **livellamento della luminosità per
  regioni** (la parte nuova: appiattisce le sfumature dentro le aree
  chiuse, che è ciò che rende «cartone»). Più un nuovo preset
  «Ritratto morbido» che combina blur leggero + luminosità + calore
  (i tre filtri che l'editor ha già).
- **Licenza**: nessuna (algoritmi classici, codice nostro, come fx-core).
- **Costo**: **zero euro**, zero chiavi, zero invii.
- **Dove gira**: nel browser, fuori dal thread (l'infrastruttura
  fuori-thread esiste).
- **Byte**: zero sul primo schermo (fx-core è già nel modulo differito
  degli effetti); l'effetto nuovo aggiunge ~2-4 KB al modulo differito.
- **Cosa NON si riesce a fare**: lo smoothing tipo «skin retouch» di
  qualità (il livellamento per regioni non capisce la PELLE), e le
  proporzioni del volto (niente rilevamento volti). Il risultato è un
  bel cartone e un ritocco leggero, non la magia delle app di ritratto.

### STRADA 2 — LOCALE AI, segmentazione nel browser

- **Modello/libreria**: MediaPipe Selfie/Portrait segmentation o modelli
  matting leggeri **ONNX nel browser** (WebGPU/WASM).
- **Licenza**: Apache-2.0 (MediaPipe solutions) — ⚠️ **da verificare sul
  repo del modello scelto prima di partire**.
- **Costo**: zero euro, zero invii (gira nel browser).
- **Byte**: **3-8 MB di modello on-demand** alla prima apertura — da
  dichiarare e gestire come il BiRefNet della rimozione sfondo (che è
  già il precedente di casa).
- **Cosa dà**: la maschera della pelle → lo smoothing tocca SOLO la pelle
  (il ritocco ritratto vero); il resto dell'immagine resta nitido.
- **Cosa NON dà**: non è AI generativa — non «disegna» nulla.

### STRADA 3 — REMOTA, ritocco AI su fal

- **Modello/libreria**: `fal-ai/image-editing/retouch` — «Remove blemishes
  and improve the skin»; badge «Commercial use».
- **Costo con fonte**: **$0,04 per immagine** (pagina modello fal,
  consultata oggi: [fal-ai/image-editing/retouch](https://fal.ai/models/fal-ai/image-editing/retouch)).
  Per il cartone via AI: le strade sono le stesse dell'incarico 5
  (editing via kontext/GPT Image con prompt «cartone») — costi simili
  ($0,02-0,08) e **le stesse domande di licenza**.
- **⚠️ PRIVACY**: il VOLTO parte dal browser e arriva a fal.ai. È la
  riga da Grido in cima al documento: la decisione è di Marco.
- **Cosa NON dà**: il controllo locale immediato; la latenza e il costo
  per prova sono quelli di ogni chiamata remota.

---

## 3 · RACCOMANDAZIONE (motivata)

**Strada 1 come tranche 1** (una sessione): l'effetto `fxCartone` nella
fabbrica esistente + il preset «Ritratto morbido» — zero costi, zero
privacy, zero byte sul primo schermo, e il cartone dei poster viene
davvero. **Strada 2 come tranche 2** (il ritocco pelle con maschera
locale, on-demand come BiRefNet). **Strada 3 solo se Marco la vuole**:
il ritocco remoto a $0,04/immagine è di alta qualità ma mette i volti
in rete — e quella è una firma sua.

**Cosa NON si riesce a fare con ciascuna strada** (dichiarato):
- Strada 1: niente ritocco pelle mirato (il livellamento tocca tutta
  l'immagine o le regioni di colore, non «la pelle»); il cartone è
  stilizzato, non AI.
- Strada 2: serve un modello in più nel browser (MB on-demand) e la
  qualità dipende dalla maschera, non c'è trucco AI generativo.
- Strada 3: i volti escono dal browser (privacy: Marco); costo per
  immagine e dipendenza dal servizio.

## 4 · TRANCHE 1 — il primo pezzo in una sessione

1. `fx-core.ts`: `fxCartone(img, amount)` — quantizzazione (l'idioma
   posterize) + rinforzo dei bordi (l'idioma outliner, già in casa) +
   livellamento per regioni (le tre passate che trasformano una foto in
   «disegno»). Puro su ImageData, provabile senza canvas.
2. `fx-filters.ts` / `effetto-preset.ts`: il tipo `cartone` entra nella
   fabbrica e nei preset, come gli altri dieci.
3. La prova: `tests/fx-cartone-112.test.ts` — pixel noti dentro/fuori,
   amount al minimo/massimo, control positivo (senza effetto, nessuna
   modifica).
4. `docs/prove/112/`: prima/dopo su un ritratto di prova, due temi.
5. **Tranche 2 (proposta)**: «Ritratto morbido» con la maschera pelle
   locale (strada 2) — documentata, a Marco la scelta.
