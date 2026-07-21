# Modelli AI commerciali per il Pro — costi e scelta (#278)

> Richiesta di Marco: la lista dei costi e dei modelli AI commerciali da
> scegliere per il piano **Pro**. Prezzi reali 2026 (fonti in fondo).
> Regola invariata: **il piano FREE resta 100% gratuito e self-hosted**
> (MODNet scontorno, FLUX-schnell, Swin2SR upscale, PaddleOCR) → **costo 0**.
> Il Pro aggiunge modelli **commerciali migliori**, da prezzare in **profitto**.

---

## 0. Il conto che deve tornare

Pro = **9,90€/mese** (~$10,7). Early adopter 4,90€. Perché il Pro guadagni,
il **costo AI per utente/mese deve stare molto sotto** il prezzo. Con i numeri
sotto, un utente Pro "generoso" (es. 100 generazioni immagine di qualità/mese)
costa **~1,50–4€**: margine sano. La chiave è **scegliere il modello giusto**
(non il più caro) e mettere **tetti di uso equo** contro i pochi power-user che
brucerebbero il margine.

Infra: abbiamo **già** `replicate` e `@huggingface/inference` tra le dipendenze
→ chiamare questi modelli è in gran parte già cablato. Alternative di routing:
**fal.ai** (veloce, economico) o **Replicate** (già integrato).

---

## 1. Generazione immagini (la voce che pesa di più)

Prezzo per immagine 1024×1024 (2026):

| Modello | $/immagine | Forte in | Ruolo consigliato |
|---|---|---|---|
| **FLUX.1 schnell** | **$0.0005** | velocità, quasi gratis | **FREE** (già nostro) |
| FLUX.1 dev | $0.009 | qualità/prezzo | free/pro basso |
| **FLUX.2 pro** | **$0.015** | **miglior qualità/prezzo** | **⭐ default PRO** |
| **Ideogram v3 quality** | **$0.030** | **testo dentro l'immagine** (poster, loghi con scritte) | **PRO — poster/testo** |
| **Recraft v3** | **$0.040** | **grafica vettoriale, loghi, brand** | **PRO — loghi/vettoriale** |
| FLUX 1.1 pro | $0.040 | fotorealismo | pro alto |
| Google Imagen 4 Ultra | $0.040 | fotorealismo | alternativa |
| FLUX 1.1 pro ultra | $0.060 | 4MP, dettaglio | pro "premium" |
| FLUX.2 max | $0.073 | massimo dettaglio | solo on-demand |
| OpenAI GPT-Image-1 | $0.002 | economico, coerente | opzione economica |

**Scelta:** nel Pro, **FLUX.2 pro ($0,015)** come motore di default (qualità
alta, costo bassissimo). Più due specializzati che risolvono i nostri casi
tipici: **Ideogram v3 ($0,03)** quando serve **testo leggibile nell'immagine**
(la cosa che tutti i generatori sbagliano, e a noi serve per i poster), e
**Recraft v3 ($0,04)** per **loghi e vettoriale**. I "premium" (ultra/max) solo
come opzione a consumo dichiarato.

---

## 2. Scontorno sfondo (background removal)

| Provider | $/immagine | Note |
|---|---|---|
| **MODNet self-hosted (nostro)** | **$0** | già in produzione, buono |
| Clipdrop | $0.015 | buono, cambi di proprietà (stabilità?) |
| **PhotoRoom** | **$0.020** | ottimo su soggetti difficili; sfondi custom $0.10 |
| remove.bg | $0.105 | qualità top ma **caro** |
| FAPIhub | $0.001 | il più economico (verificare qualità) |

**Scelta:** lo **scontorno FREE resta il nostro MODNet ($0)** — funziona. Nel
Pro, un **fallback "qualità premium" con PhotoRoom ($0,02)** per i casi difficili
(capelli, pelo, trasparenze). Non serve pagare remove.bg a $0,10.

---

## 3. Upscaling (ingrandimento)

| Opzione | $/immagine (circa) | Note |
|---|---|---|
| **Swin2SR self-hosted (nostro)** | **$0** | già in produzione |
| Replicate clarity/real-ESRGAN | ~$0.002–0.02 | economico, buono |
| Topaz (via aggregatori/API) | ~$0.05–0.10 | qualità pro, caro |
| Magnific | premium | il più caro, "creativo" |

**Scelta:** upscale FREE = **Swin2SR nostro ($0)**. Pro = un **upscaler
Replicate ($0,002–0,02)** per il 4×/volti; Topaz solo se un cliente lo chiede.

---

## 4. Testo/copy AI (didascalie, riscrittura, "scrivi il testo")

- **FREE:** OpenRouter modelli `:free` (già previsto) — **$0**.
- **PRO:** un modello migliore (GPT-class/Claude-class) costa **~$0,001–0,01 a
  richiesta**: irrilevante sul margine. Utile per "genera la didascalia",
  "riscrivi più corto", "traduci il volantino".

---

## 5. Riepilogo scelta Pro + margine

**Cosa accendo nel Pro (e quanto costa a operazione):**

| Funzione Pro | Modello | Costo/op |
|---|---|---|
| Genera immagine (default) | **FLUX.2 pro** | $0.015 |
| Genera poster con testo | **Ideogram v3** | $0.030 |
| Genera logo/vettoriale | **Recraft v3** | $0.040 |
| Scontorno premium | **PhotoRoom** | $0.020 |
| Upscale premium | **Replicate upscaler** | ~$0.01 |
| Testo/copy | **OpenRouter/GPT-class** | ~$0.005 |

**Margine (esempio conservativo):** un Pro attivo che al mese fa 80 immagini
FLUX.2 pro + 20 Ideogram + 30 scontorni premium ≈ **$1,2 + $0,6 + $0,6 = ~$2,4**
di costo AI, contro **$10,7** di ricavo → **~78% di margine lordo** su quell'
utente (prima di Stripe ~2,9% e infra). Anche raddoppiando l'uso, il Pro resta
in forte utile.

**Regole per proteggere il margine:**
1. **Tetto di uso equo** (es. "AI illimitata ragionevole": soft cap mensile, poi
   coda/velocità ridotta) — blocca i pochi che brucerebbero il conto.
2. **Modello economico di default** (FLUX.2 pro), i premium (ultra/Topaz) **a
   consumo** o come "extra".
3. **FREE sempre self-hosted a $0** — il commerciale è *solo* leva Pro, mai un
   costo sul gratis di massa.
4. **Routing su Replicate/fal.ai** (già mezzo cablato) con un solo strato
   d'astrazione, così cambiare fornitore = una riga.

**In una frta:** default Pro **FLUX.2 pro** (qualità alta, $0,015), specializzati
**Ideogram** (testo) e **Recraft** (loghi), scontorno/upscale premium
**PhotoRoom/Replicate**; free intoccato a $0; tetti d'uso a difesa del margine.
Il Pro **guadagna comodamente** a 9,90€.

---

## 6. Aggiornamento dalle leaderboard (Design Arena + arena.ai, lug 2026)

Marco ha portato le classifiche a **voti reali** (arena.ai: 28M voti su image-edit,
5,7M su text-to-image; Design Arena: Immagini/Editing/Grafica/Logo). Cambiano
alcune scelte — le recepisco con onestà:

1. **Il re di qualità PER IL NOSTRO dominio è GPT Image 2 (OpenAI)** — **#1
   ovunque conti a noi**: generazione, **editing**, **Grafica**, **Logo**, su
   *entrambe* le arene, e con **molti voti** (affidabile, non "Preliminary").
   Costo ~**$0,03–0,06/img**.
2. **FLUX non è nella top** di queste classifiche di design. Resta imbattibile
   sul **prezzo** ($0,015) e ottimo come default economico, ma **non** è il
   leader di qualità per grafica/loghi. Onestà: sopra l'avevo definito "qualità
   alta" — le arene dicono che la qualità-top per il design sta altrove.
3. **Ideogram 4.0 confermato per LOGHI/testo** (top-4/6 in Logo e Grafica su
   Design Arena). Si tiene.
4. **Recraft va DECLASSATO**: nelle classifiche è a metà gruppo (Grafica 1226,
   Logo 1240) e Recraft V3 Edit è **#38** in editing. **Lo tolgo dai
   consigliati** — Ideogram fa meglio quel lavoro.
5. **Gemini 3.1 Flash Image** (nano-banana) ranka bene (top 5-9) ma **non è
   economico** ($0,045+ e sale col 2K/4K): buona alternativa di qualità, non un
   "flash low-cost".
6. **Il gap open-source è ENORME**: i migliori open (HiDream O1 **#65-67**,
   ~1020 Elo) stanno **in fondo**. Ottima notizia per noi: **giustifica lo
   split** free-self-hosted / Pro-commerciale — il salto di qualità del
   commerciale *è* la ragione per pagare il Pro.

**Scelta Pro REVISIONATA:**
- **"Qualità massima" (Pro) = GPT Image 2** (~$0,04) — leader grafica/loghi/editing.
- **"Veloce/economico" (default) = FLUX.2 pro $0,015** (o gpt-image-1.5) — buono, low-cost.
- **Loghi/testo = Ideogram 4.0** ($0,03).
- **Recraft: RIMOSSO.**
- Margine ancora sano: 100 gen GPT Image 2 = ~$4 su $10,7 → metti un
  **interruttore "Veloce / Qualità"** nel Pro: l'utente sceglie, tu controlli il costo.

**La deduzione più importante (operativa):** queste classifiche cambiano **ogni
mese** (date lug 2026, modelli nuovi in "Preliminary"). La regola vera NON è
"scegli il modello X", è **"costruisci uno strato AI agnostico e aggancia il #1
del mese"**. Chi hardcoda un modello perde; chi ha l'astrazione (già consigliata
sopra) cambia fornitore **con una riga** e resta sempre sul migliore.

**Caveat critici (non farsi ingannare):** i modelli **"Preliminary"** con pochi
voti (es. reve-2.1 #2 in text-to-image con soli 2.432 voti) sono
**statisticamente instabili** → fidarsi di quelli con MOLTI voti; differenze di
pochi punti Elo **non contano**; e le arene misurano il **gradimento**, non il
**costo** né il nostro caso d'uso esatto: il #1 di qualità può non essere il
default giusto se costa troppo.

---

### Fonti
- [Price Per Token — AI image model API pricing 2026 (FLUX, Ideogram, Recraft, OpenAI, Imagen)](https://pricepertoken.com/image)
- [FLUX API Pricing — Black Forest Labs](https://bfl.ai/pricing)
- [Flux Image API 2026 (~$0.03/img, vs DALL·E) — TokenMix](https://tokenmix.ai/blog/flux-kontext-image-api)
- [Background Removal API Comparison 2026 (remove.bg / PhotoRoom / Clipdrop) — FAPIhub](https://fapihub.com/blog/background-removal-api-comparison-2026/)
- [Photoroom API pricing](https://www.photoroom.com/api/pricing)
- [remove.bg pricing](https://www.remove.bg/pricing)
- [AI Image & Video API Pricing 2026 (upscaling from ~$0.003) — Teamday](https://www.teamday.ai/blog/ai-api-pricing-comparison-2026)
- [Topaz AI pricing 2026 — MyArchitectAI](https://www.myarchitectai.com/blog/topaz-ai-pricing)
- [OpenAI GPT Image 2 API pricing $0.03–$0.06/img (2026) — Unifically](https://unifically.com/blogs/gpt-image-2)
- [Gemini 3.1 Flash Image pricing $0.045–$0.151/img (2026) — AI Free API](https://www.aifreeapi.com/en/posts/gemini-flash-image-generation-pricing)
- Leaderboard fornite da Marco: arena.ai (Image Edit / Text-to-Image / Text-to-Video) e Design Arena by Intelligence (Immagini / Editing / Grafica / Logo / Video / Audio / Builder), lug 2026.
</content>
