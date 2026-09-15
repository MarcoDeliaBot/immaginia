# SCHEDA COSTI — quanto può costare a noi un utente, al mese (TUTTO COMPRESO)

**Data: 15 settembre 2026 · Regola di Marco (15/9): ogni rapporto porta sempre
il costo massimo mensile per utente Pro e Ultra, tutto compreso.**
**Come si verifica: tutto ciò che sta qui deriva da TRE file del codice. Le
fonti sono citate in ogni tabella — ricontare è più affidabile che fidarsi.**

---

## 1. Quanto PAGA l'utente (oggi)

| Piano | Quanto paga |
|---|---|
| Free | 0 € |
| Pro | 0 € — **durante la beta non si compra niente** (decreto 29/7: «qui ci va la sola cosa vera oggi: durante la beta non si compra niente») |
| Ultra | 0 € — idem |

I prezzi esposti su /prezzi sono scritti ma **spenti**: il bottone d'acquisto
non esiste finché Marco non accende i pagamenti.

## 2. Quanto costa A NOI ogni azione (il listino dei costi)

**Fonte unica: `src/features/ai/tetto.ts` → COSTI_STIMATI_EURO.** Il consumo
si segna **solo a chiamata riuscita** — se la generazione fallisce, zero
costo. Due funzioni costano ZERO per costruzione: traduzione immagini e
canvas-ai (catena gratuita OpenRouter), e «Anima una foto» (voce 22: gira nel
browser, rete vietata dentro la prova).

| Azione | Costo per chiamata |
|---|---|
| Genera immagine (FLUX schnell) | 0,015 $ |
| Togli lo sfondo (remove-bg) | 0,02 $ |
| Gomma magica (magic-eraser) | 0,015 $ |
| Allarga la foto (outpaint) | 0,05 $ → **0,04 $ con Replicate** (appena la chiave è in ambiente) |
| Segmenta un soggetto (SAM 2) | 0,0008 $ |
| Ingrandisci una foto | 0,01 $ |
| Voce narrante | 0,04 $ |
| Vettorializza un'immagine (Recraft + stile) | 0,08 $ ← **l'operazione più costosa** |
| Genera da schizzo | 0,03 $ (stima provvisoria) |
| Livelli magici | 0,06 $ |
| Traduci un'immagine, Canvas AI, Anima una foto, Leggi un audio | **0 $** |

## 3. Quante azioni ha ogni piano (le quote)

**Fonte: `src/features/prezzi/listino.ts` righe 111-118 (aiMese) e
`src/features/ai/quota.ts` righe 133-137 (QUOTA_GIORNALIERA).**

| Piano | Azioni al MESE | Freno al GIORNO |
|---|---|---|
| Free (gratis) | 40 | 5 |
| Pro | 400 | 25 |
| Ultra | 1200 | nessuno |

## 4. I tetti video (approvati da Marco il 15/9)

Contatore SEPARATO dalle quote sopra — un video non consuma azioni immagine.

| Piano | Video al MESE | Freno al GIORNO | Costo massimo video/mese |
|---|---|---|---|
| Free | 0 (solo zoom/pan gratis) | — | 0 $ |
| Pro | 20 | 5 | 20 × 0,225 $ (Kling 5 s) = **4,50 $** (con Wan 480p: 20 × 0,20 = 4,00 $) |
| Ultra | 100 | 20 | 100 × 0,225 $ = **22,50 $** (Wan: 20,00 $) |

Prezzi di fonte (15/9): Kling 0,045 $/s — fal.ai/models/fal-ai/kling-video/v1/standard/image-to-video ·
Wan 0,20 $ (480p) / 0,40 $ (720p) a video — fal.ai/models/fal-ai/wan-i2v

## 5. IL CONTO FINALE: costo massimo a noi per utente al mese

**Come si calcola:** azioni al mese × l'operazione più costosa (vettoriale,
0,08 $) = il caso peggiore teorico. Il caso realistico usa il mix normale
(per lo più generate-image, 0,015 $).

| Piano | Massimo TEORICO (tutto sull'operazione più cara) | Massimo CON I VIDEO TUTTO COMPRESO | Realistico (uso misto normale) |
|---|---|---|---|
| **Free** | 40 × 0,08 = **3,20 $** | 3,20 $ (nessun video) | ~0,60 $ |
| **Pro** | 400 × 0,08 = **32 $** | 32 + 4,50 = **~36,50 $** | ~6 $ + video = ~10,50 $ |
| **Ultra** | 1200 × 0,08 = **96 $** | 96 + 22,50 = **~118,50 $** | ~18 $ + video = ~40,50 $ |

⚠️ Il teorico è il CASO LIMITE (utente che spende tutto sulla funzione più
costosa). Serve per sapere il pavimento del nostro rischio, non per
spaventarsi: il caso realistico è 3-4 volte più basso.

## 6. COME LO VERIFICA CLAUDE CODE (o chiunque)

1. Leggi `src/features/ai/tetto.ts` → COSTI_STIMATI_EURO (il listino dei
   costi per azione, tabella §2).
2. Leggi `src/features/prezzi/listino.ts` → aiMese (40/400/1200, tabella §3)
   e `src/features/ai/quota.ts` → QUOTA_GIORNALIERA (5/25/nessuno).
3. Leggi i tetti video approvati (tabella §4 — decisione di Marco 15/9,
   registrata in CONTINUA.md).
4. Ricalcola: azioni al mese × costo dell'operazione più cara = massimo
   teorico; aggiungi il tetto video = massimo tutto compreso.
5. Se il numero qui sopra non combacia col calcolo dai file → il documento
   mente: segnalalo.

⚠️ Cosa NON cambia questi numeri senza che si veda: il listino dei costi si
aggiorna SOLO quando si aggiunge/mbara una funzione AI (il file lo dice in
testa); le quote si cambiano dal pannello Admin (voce 133) — in quel caso
questa scheda va rigenerata.
