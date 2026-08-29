# OUTPAINTING-SCELTA — voce 254, passo 0 (30/8/2026)

La scelta del modello di outpainting non la posso fare io: richiede un budget
e una visione di prodotto che appartengono a Marco. Questo documento istruisce
la scelta: i modelli disponibili sui fornitori che usiamo GIÀ (Replicate e
Hugging Face), il prezzo ufficiale, i limiti, e una raccomandazione motivata.
Niente codice, niente chiavi, niente chiamate a pagamento.

---

## FORNITORI CHE USIAMO GIÀ

- **Replicate** — già integration provider per FLUX.1-schnell (`replicate`
  nel mapping API di Hugging Face). Account esistente, fatturazione a consumo.
- **Hugging Face** — lo Space ufficiale FLUX.1-schnell è già il fornitore
  primario del prodotto (`fornitori-immagine.ts → SPACE`).

---

## MODELLI DI OUTPAINTING DISPONIBILI

### 1. FLUX.1 Fill [dev] — Replicate

| | |
|---|---|
| Modello | `black-forest-labs/flux-fill-dev` su Replicate |
| Prezzo | **$0,04 per immagine** (fonte: [replicate.com/black-forest-labs/flux-fill-dev](https://replicate.com/black-forest-labs/flux-fill-dev), letto 30/8/2026) |
| Qualità | 12B parametri, open-weight. Stessa famiglia di FLUX.1-schnell già in produzione: lo stile visivo è coerente con le immagini già generate dal prodotto |
| Limiti | Risoluzione massima ~2 MP. Open-weight: nessun vendor lock-in |
| Integrazione | La stessa infrastruttura di chiamata a Replicate già esiste per FLUX.1-schnell |
| Outpainting nativo | Sì — il modello è addestrato per fill (inpainting + outpainting) |

### 2. Ideogram V3 Reframe — Replicate

| | |
|---|---|
| Modello | Ideogram V3 Reframe (dedicato all'outpainting) |
| Prezzo | **~$0,15 per immagine** (fonte: [pricepertoken.com/image](https://pricepertoken.com/image), letto 30/8/2026) |
| Qualità | Purpose-built per outpainting: mantiene il soggetto, estende il contesto. Migliore gestione del testo nelle immagini |
| Limiti | Vendor lock-in Ideogram. Non open-weight |
| Integrazione | Serve una rotta nuova su Replicate (il modello è diverso da FLUX) |
| Outpainting nativo | Sì — "Reframe" È outpainting |

### 3. FLUX.1 Fill — Hugging Face Space (gratuito)

| | |
|---|---|
| Modello | Space `multimodalart/flux-fill-outpaint` su Hugging Face |
| Prezzo | **Gratis** (con quota GPU per utenti loggati; coda variabile) |
| Qualità | FLUX.1 Fill [dev] — stessi pesi della versione Replicate |
| Limiti | **Nessuno SLA**: lo Space può essere spento, in coda, o rate-limitato. Terzo-partito: può sparire senza preavviso |
| Integrazione | Serve un client Gradio nuovo (come lo Space FLUX.1-schnell già in uso) |
| Outpainting nativo | Sì |

---

## RACCOMANDAZIONE

**FLUX.1 Fill [dev] su Replicate** — $0,04 per immagine.

Tre motivi, in ordine:
1. **Stessa famiglia di modelli già in produzione** (FLUX.1): lo stile visivo
   delle immagini expandite è coerente con quelle già generate dal prodotto,
   e l'infrastruttura di chiamata a Replicate esiste.
2. **Open-weight**: nessun vendor lock-in. Se Replicate alza i prezzi o chiude,
   lo stesso modello gira altrove.
3. **Prezzo**: $0,04 per immagine è il secondo più basso dopo SDXL (che però
   richiede pipeline custom e non è nativo per outpainting).

---

## LE TRE DOMANDE PER MARCO

1. **Budget per immagine**: quanto siamo disposti a spendere per UNA espansione?
   $0,04 (Fill dev), $0,15 (Ideogram Reframe), o $0 (Space gratuito, senza SLA)?
2. **Formati da supportare**: solo l'immagine selezionata (outpainting della
   foto sul foglio) o anche l'intera pagina (outpainting del progetto)?
   Il primo è un'operazione su una immagine; il secondo richiede la
   composizione di tutta la pagina come immagine sorgente.
3. **Quota di piano**: l'outpainting è gratis per tutti, o è una funzione Pro
   (come il rimuovi-sfondo e l'upscale)? Ogni espansione costa soldi veri a
   Immaginia — il pricing del piano deve coprire il costo per immagine.

---

## FONTI

- [Replicate — FLUX.1 Fill dev](https://replicate.com/black-forest-labs/flux-fill-dev) — $0,04/image, letto 30/8/2026
- [BFL — FLUX.1 Fill pro docs](https://docs.bfl.ml/flux_1_fill) — letto 30/8/2026
- [pricepertoken.com/image](https://pricepertoken.com/image) — confronto 145 modelli, letto 30/8/2026
- [HF Space — flux-fill-outpaint](https://huggingface.co/spaces/multimodalart/flux-fill-outpaint) — gratuito, terzo-partito
- [BFL — FLUX Outpainting blog](https://bfl.ai/blog/outpainting-extend-any-image-in-any-direction)
