# MISURA 22-tranche 0 — ANIMA UNA FOTO: da immagine ferma a video (15/9/2026)

> Voce **22** (Cantiere), incarico 11 · tranche 0: misura e proposta.
> **Zero chiamate reali, zero codice di prodotto.** Misurato su
> `origin/main`@`12c48a1b`.

---

## 1 · COSA ESISTE GIÀ E SI RIUSA (a file:riga)

**Il Ken Burns della casa è GIÀ SCRITTO** — è il motore del reel automatico
(voce 339, fusa e in cancelli):

| cosa | file:riga | che cosa fa |
|---|---|---|
| Il ritaglio 9:16 esatto | `generatore-reel.ts:44-58` (`ritaglioReel`) | il lato limitante comanda: niente stirature mai |
| I movimenti | `generatore-reel.ts:61-75+` (`keyframesReel`) | zoom-in / zoom-out / pan, due keyframe con easing «morbido» |
| L'alternanza | `regole-ritmo.ts:108-111` (`movimentoPer`) | le scene pari si allargano, le dispari si stringono |
| Lo storyboard DALLE FOTO | `reel-dialog.tsx:119` (`storyboardDaFoto`) | le foto diventano scene con movimento, a tempo |
| Il montaggio generico | `timeline-model.ts` (clip + keyframes) | la timeline legge clip immagine con movimenti |
| Il disegno dei fotogrammi | `renderer.ts` (testo e overlay sui frame) | l'export mp4 passa di qui (ffmpeg) |
| L'export | `video/page.tsx` (formato mp4, voce 158) | la pipeline che esiste |

**Cosa significa**: un movimento Ken Burns su una foto ferma — zoom,
panoramica, con il rapporto giusto e l'easing — **non è una funzione da
scrivere: è una funzione che il reel automatico usa in produzione**.
Alla tranche 1 manca solo l'INGRESSO per UNA foto singola (oggi il gesto
nasce dal dialogo del reel multi-scena).

## 2 · LE DUE COSE DIVERSE (il cuore della misura)

**(a) Il movimento finto, fatto in casa** — la foto resta ferma; a muoversi è
l'INQUADRATURA: zoom lento, panoramica, parallax. Zero crediti, zero AI,
zero attesa; la qualità è quella dei pixel originali (migliaia di pixel per
lato contro i 720p di un video AI); l'export usa la pipeline che c'è.

**(b) Il modello immagine-a-video** — una rete GENERA i fotogrammi: l'acqua
si muove, i capelli si increspano, il fumo sale. Costo a ogni chiamata,
attesa di minuti, e la qualità dei dettagli è quella che il modello
reinventa (non i pixel della foto).

La promessa pubblica («anima una foto») si mantiene in buona parte con la
(a): il movimento d'inquadratura è ciò che il reel fa già. La (b) serve solo
se si vogliono muovere i CONTENUTI (acqua, capelli, fumo) — un altro ordine
di costo.

## 3 · LA STRADA (b) — i modelli, con i prezzi di OGGI (fonte: pagine fal)

| modello (id esatto) | costo (oggi) | attesa tipica | ingresso | note |
|---|---|---|---|---|
| `fal-ai/kling-video/v1/standard/image-to-video` | **$0,045 al secondo** di video (era $0,056/s alla misura del 5/9: leggermente migliorato) | **~6 minuti** | immagine (raster URL) + prompt | Kling 1.0 standard; il 5s tipico ≈ $0,23 |
| `fal-ai/wan-i2v` | **$0,20 a video** 480p · $0,40 a 720p (>81 frame: ×1,25) | **~1 minuto** | immagine (URL/base64) + prompt | 81-100 frame, ≈5-6 s a 16 fps |
| licenze | Kling: proprietario, commerciale via hosting fal (**da verificare** i termini sul contratto fal); Wan: aperto lato codice, **da verificare** i pesi sul repo | | | |

Fonti: [Kling i2v](https://fal.ai/models/fal-ai/kling-video/v1/standard/image-to-video) ·
[Wan i2v](https://fal.ai/models/fal-ai/wan-i2v) · [fal.ai/pricing](https://fal.ai/pricing)

⚠️ Entrambi richiedono la **coda**: la generazione è sincrona aPOST e impiega
1-6 minuti — il pattern di attesa esiste già (`accodaSuSpace`/`ritiraDaSpace`
in `flux-space.ts`, idem la fase tripla delle immagini).

## 4 · RACCOMANDAZIONE — (a) prima, e dimostrata

**La (a) è già in produzione**: il reel automatico anima le foto con questi
movimenti in cancelli (smoke reel-automatico-339 nei gate). La tranche 1 di
questa voce è quindi un INGRESSO, non un motore:

**Tranche 1 (una sessione)**: sull'immagine selezionata nel montaggio (o
nel menu contestuale dell'editor), l'azione «Anima» crea un progetto video
con UNA clip immagine che porta i keyframe del reel (`keyframesReel`,
movimento alternato), pronta per l'export mp4 che esiste. Zero crediti,
zero attesa, zero modelli: la promessa «la foto si muove» resta vera per il
95% dei casi (zoom/pan è ciò che il pubblico chiama «video»).

**Tranche 2 (proposta, a Marco)**: la strada (b) per chi vuole i CONTENUTI
che si muovono — con la ricerca di cui sopra (Kling $0,045/s o Wan
$0,20/video, attesa 1-6 min, coda col pattern flux-space). La decisione del
modello e del tetto è di Marco; la licenza dei pesi va riverificata sul repo
prima del primo ordine.

**Cosa NON si riesce a fare**: con la (a), i contenuti non si muovono
(l'acqua resta ferma — è un'inquadratura, non una magia); con la (b), i
volti e i dettagli sono reinventati dal modello (privacy e fedeltà: stesso
discorso della voce 294) — e ogni clip costa.
