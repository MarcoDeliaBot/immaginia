# RICERCA 294 — Genera da schizzo: il modello, poi ci si ferma (lettera 385)

**15 settembre 2026** · voce 294 (Cantiere), confermata da Marco («si fallo») ·
incarico 5. **Zero chiamate reali, zero righe di codice di produzione**: la
ricerca si ferma dove il blocco comanda — prima della scelta di Marco.

---

## 1 · La misura del 7/9, riverificata oggi su main fresco (`12c48a1b`)

- Il codice conferma i DUE soli usi di fal.ai: `fal-ai/flux-pro/v1/fill`
  (inpainting/outpainting — `fal-client.ts:3`, `FAL_OUTPAINT_MODEL`) e
  FLUX.1-schnell testo→immagine via lo space ufficiale
  (`lib/server/flux-space.ts`, voce 106).
- **La misura del 7/9 è oggi PARZIALMENTE SUPERATA dal catalogo fal**: il
  portale elenca adesso svariati modelli immagine-a-immagine/editing
  (kontext, nano-banana, GPT Image, Seedream, bria) e — ciò che serve alla
  voce — endpoint **ControlNet** con guida da mappa di contorni. Lo
  «schizzo-guidato» per nome non esiste; lo si ottiene con un ControlNet
  canny/edge a cui lo schizzo va consegnato **rasterizzato**.
- Fonti: [fal.ai/models](https://fal.ai/models) (elenco di oggi),
  [fal-ai/z-image/turbo/controlnet](https://fal.ai/models/fal-ai/z-image/turbo/controlnet),
  [fal-ai/flux-lora-canny](https://fal.ai/models/fal-ai/flux-lora-canny).

---

## 2 · I due candidati (nome esatto, licenza, costo, ingresso)

### Candidato A — `fal-ai/z-image/turbo/controlnet` ⭐ consigliato

| | |
|---|---|
| Modello (id esatto) | `fal-ai/z-image/turbo/controlnet` — Z-Image Turbo 6B (Tongyi-MAI) |
| **Costo** | **$0,0065 per megapixel** («153 megapixel per $1.00») — arrotondato al MP; un foglio A4 a 150 DPI ≈ 3,7 MP ≈ **$0,024** |
| **Licenza** | **Uso commerciale consentito** (badge sulla pagina modello); il modello è Apache-2.0 su Hugging Face **(da verificare il file LICENSE del repo prima dell'ordine)** |
| Ingresso | **Raster** (jpg/png/webp/avif/heic via URL) + prompt testuale; lo **schizzo vettoriale va rasterizzato** (canvas → PNG) prima della chiamata |
| Controllo | preprocess integrato: **canny / depth / pose** + `control scale` 0–1 (0,9 stretto → 0,3 libero), finestra start/end, passi 1–8 |
| Perché consigliato | il più economico dei due, uso commerciale dichiarato, il preprocess canny interno significa che lo schizzo va consegnato com'è |

### Candidato B — `fal-ai/flux-lora-canny`

| | |
|---|---|
| Modello (id esatto) | `fal-ai/flux-lora-canny` — FLUX.1 [dev] + ControlNet canny |
| **Costo** | **$0,035 per megapixel** (arrotondato all'MP superiore); A4/150 DPI ≈ 3,7 MP ≈ **$0,13** |
| **Licenza** | badge «Commercial use» sulla pagina; il modello base è FLUX.1 [dev] (**pesi non-commerciali, commerciale via hosting fal** — stesso precedento di FLUX Fill). ⚠️ **da verificare i termini precisi prima della scelta** |
| Ingresso | **Raster** (immagine di controllo) + prompt; nessun tracciato |
| Note | qualità FLUX, costo ~5× il candidato A |

### Scartati / fuori portata (col motivo)

| candidato | motivo |
|---|---|
| `fal-ai/turbo-sketch` | **404**: l'endpoint non esiste (più) |
| LivePortrait | pesi **non-commercial** (dipendenza InsightFace) |
| Stable Video Diffusion | Community License con tetto di ricavi — non «gratis» |
| ControlNet self-host (diffusers) | gratis ma serve GPU server: contro i vincoli del progetto (zero GPU nostre), come la voce 91 |
| dictionary-…-style GPL equivalents | niente GPL (regola vincolante n°2, già applicata ai dizionari) |

---

## 3 · La forma d'ingresso e il tracciato

Nessuno dei due candidati accetta un **tracciato**: l'ingresso è un'immagine
raster di controllo. Il flusso naturale da noi è quindi:

1. lo schizzo vive sulla tela come tracciati Fabric (vettoriale);
2. al momento della generazione si **rasterizza la tela dello schizzo**
   (canvas → PNG, gli stessi byte che esportiamo già);
3. la PNG va al ControlNet come immagine di controllo (candidato A o B) col
   prompt dell'utente.

Costo stimato per foglio A4 a 150 DPI: **~$0,024 (A)** o **~$0,13 (B)**.

---

## 4 · FERMATI QUI — la decisione che resta a Marco

- **Scelta del modello** (A consigliato per costo e licenza esplicita; B per
  qualità FLUX) e **tetto di spesa** (a consumo, come la voce 65).
- Conferma della licenza A sul repo del modello prima del primo ordine.
- Solo dopo: la rotta server (chiavi in env, stesso schema di
  `flux-pro/v1/fill`), il pannello AI (sovrapposizione dichiarata con
  l'incarico 6: stesso pannello — chi arriva secondo lo dichiara in ricevuta)
  e il flusso rasterizza→chiama.

---

## Fonti

- [fal-ai/z-image/turbo/controlnet — pagina modello e prezzo](https://fal.ai/models/fal-ai/z-image/turbo/controlnet)
- [fal-ai/flux-lora-canny — pagina modello e prezzo](https://fal.ai/models/fal-ai/flux-lora-canny)
- [fal.ai — elenco modelli](https://fal.ai/models) · [fal.ai/pricing](https://fal.ai/pricing)
- [fal-ai/turbo-sketch — 404, non esiste](https://fal.ai/models/fal-ai/turbo-sketch)
- Codice: `src/lib/server/fal-client.ts:3` (fill), `src/lib/server/flux-space.ts` (schnell)
