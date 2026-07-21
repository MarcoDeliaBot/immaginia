# STUDIO VIDEO PRO — Il confronto vero (non pilotato)

> Richiesta di Marco: «Per i video voglio qualcosa di molto più professionale. Fammi il
> confronto **vero**, non quello per cui ti hanno programmato: analisi critica, non le
> pubblicità ma Reddit/community se non pilotato e le recensioni se non pilotate.»
>
> Esempio di sistema sbagliato: citare sempre Dyson anche quando ormai il mondo dice che
> è sorpassato. Qui NON faccio così. Cerco la verità scomoda, non il nome rassicurante.

Data: 21/07/2026 · Autore: sessione Immaginia · Stato: analisi indipendente

---

## ⭐ AGGIORNAMENTO STRATEGICO (Marco, 21/7) — leggere PRIMA di tutto

> Correzione di rotta di Marco dopo aver letto lo studio. **Cambia l'obiettivo, non i fatti
> tecnici** (che restano validi sotto). Questa è la direzione VINCOLANTE del prodotto video.

1. **Il pubblico è AMPIO — professionisti inclusi.** Non solo l'utente medio che «prima di
   lavorarci ci vuole *giocare*»: vogliamo **tutti** — chi crea **reel per i social**, i
   **non-montatori** che vogliono un prodotto **maturo e facile**, E ANCHE i **professionisti**.
   CapCut è il più usato perché è facile; noi vogliamo quella facilità **senza escludere nessuno**.

2. **L'interfaccia deve essere un CLONE di CapCut — identica, non "simile".** Questa è la
   cosa più importante da registrare. Non ci si ispira: si **clona** il layout, i gesti, la
   disposizione di CapCut (guardando anche OpenCut come clone già fatto in web/React).

3. **Semplice sopra, "una bestia" sotto.** Marco: «l'interfaccia dev'essere semplice, ma sotto
   dev'essere una bestia». Quindi: UX **facile** in superficie, motore **potente e maturo**
   sotto. La lentezza estrema resta un difetto secondario (tool web gratuito), ma **potenza e
   maturità NON si sacrificano** — è ciò che serve ai pro e ai non-montatori esigenti.

4. **La leva è la QUANTITÀ di effetti divertenti**, rubati ovunque (CapCut, OpenCut, e
   qualunque progetto MIT): **sottotitoli automatici, blur, e i "milioni di micro-effetti"**
   (glitch, zoom, shake, VHS, testo animato, transizioni, filtri, sticker…). È il parco-giochi
   che porta l'utente medio. La gente è semplice: vuole giocare.

5. **OpenCut: d'accordo, NON come motore** (immaturo, in rewrite — vedi sotto). Ma la sua
   **UI/UX resta un riferimento** per il clone di CapCut, insieme a CapCut stesso.

**Sintesi** (vedi §6): la fondazione tecnica seria (WebCodecs + WebAV MIT + Mediabunny) è
giusta **proprio perché "sotto dev'essere una bestia"** — potenza e maturità servono. Il vero
nord: **interfaccia semplice stile CapCut + valanga di effetti + motore maturo e potente**,
per un pubblico ampio (reel-maker, non-montatori e professionisti insieme).

---

## 0. Metodo — come ho evitato il "bias Dyson"

La domanda non è «qual è il nome più famoso» (OpenCut), ma «qual è la **fondazione tecnica
davvero professionale** che posso rubare e su cui costruire». Per rispondere ho separato
nettamente due tipi di fonti.

**Fonti ESCLUSE perché pilotate (marketing / affiliate / auto-promozione):**

- Articoli Medium tipo _"50.000 creators are betting on OpenCut"_ → hype, non dati.
- "Recensioni" su filmora.wondershare.com e movavi.com → sono **concorrenti** che si
  posizionano, o siti che vendono il proprio editor.
- Blog di img.ly (_"JavaScript Video Editing Guide"_) → img.ly **vende** un SDK video da
  migliaia di € l'anno: il loro articolo è una brochure travestita da guida.
- Roundup "Top 9 open source video editor 2026" → SEO affiliate.

**Fonti USATE perché verificabili e non pilotate:**

- **Thread reali di Hacker News** (commenti di sviluppatori che il prodotto lo hanno provato
  e lo criticano in faccia).
- **Repository GitHub** — licenza, numero di commit, issue aperte, roadmap: sono **fatti**,
  non opinioni. Una issue di "rewrite" ufficiale vale più di mille recensioni.
- **Dati hardware su 1,1 milioni di sessioni reali** sul supporto codec dei browser.

Nota onesta: Reddit è volutamente difficile da indicizzare e i motori restituiscono quasi
solo aggregatori (alternativeto.net) e affiliate. Dove Reddit non dà segnale pulito, Hacker
News e GitHub **sono** la community non pilotata — anzi, per il tooling da sviluppatore sono
un segnale migliore di Reddit. È lì che ho scavato.

---

## 1. La bugia di fondo: "editor video professionale nel browser"

Quasi tutti i cloni (e l'approccio ingenuo) usano **ffmpeg.wasm**: FFmpeg compilato in
WebAssembly. Suona bene. Nella pratica è **lento in modo imbarazzante**:

- Single-thread, **niente GPU**, gira dentro la sandbox del browser.
- Benchmark reali di sviluppatori: **~2 fps** su una macchina normale (Hacker News).
- Benchmark Mediabunny sullo stesso lavoro (conversione + resize in WebM):
  **12 fps con ffmpeg.wasm contro 804 fps con WebCodecs**. Non è "un po' più lento":
  è **67× più lento**.

Per un export una tantum ffmpeg.wasm va bene. Per un **editor** — dove devi fare seek,
preview in tempo reale, scrubbing sulla timeline — è inutilizzabile a livello pro.

**La strada professionale vera si chiama WebCodecs**: l'API nativa del browser che dà
accesso all'encoder/decoder **hardware** della macchina (lo stesso che usa YouTube o
Netflix). È quello che usa **Clipchamp di Microsoft**, ed è quello verso cui stanno andando
tutti i progetti seri.

### La verità scomoda che il marketing NON ti dice

WebCodecs è fantastico **ma non è universale**. Dati reali 2026 (1,1M sessioni):

| Browser | Supporto WebCodecs / AV1 | Realtà |
|---|---|---|
| **Chrome / Edge desktop** | ~91,5% decode, ~88% encode | Prima classe ✅ |
| **Safari** | AV1 solo ~24–33%, dominante su HEVC | Serve percorso HEVC dedicato ⚠️ |
| **Firefox Android** | **0% AV1** (WebCodecs incompleto) | Non funziona ❌ |

Un commentatore di Hacker News, su un editor "professionale nel browser", ha scritto la
frase che riassume tutto:

> _"So Safari doesn't work, Firefox doesn't work. It's professional video editing, right in
> the ~~browser~~ **Chrome window**."_

Altri limiti hardware reali: l'**encoding 10-bit** è supportato solo dall'~8% dei
dispositivi; AV1+HEVC coprono il 98% dell'encoding → serve comunque un **fallback AVC/VP9**.
E il limite di **4 GB di RAM per tab su Chrome** rende gli export lunghi/4K lato client un
problema serio.

**Conseguenza per Immaginia:** un editor davvero professionale non è "WebCodecs e basta".
È **WebCodecs come motore primario + ffmpeg.wasm come fallback** per Safari/Firefox e per i
codec esotici. Questo è il costo ingegneristico reale che nessuna brochure ti dice.

---

## 2. OpenCut: la verità dietro le 50.000 stelle

OpenCut è il nome che "tutti citano" — il Dyson della situazione. Vediamo i **fatti**, non
l'hype.

- **51.900 stelle** su GitHub. Virale, sì.
- MA la issue ufficiale **#811 "Tracking: OpenCut rewrite"** dice, testualmente, che stanno
  **riscrivendo il progetto da zero**: separare il motore dalla UI, costruire un **engine in
  Rust**, aggiungere plugin system, headless mode, editor API, MCP per gli agenti AI.

Tradotto: **il codice attuale di OpenCut è architetturalmente immaturo.** UI e logica sono
accoppiate, non è pensato per plugin né per girare senza interfaccia. Lo dicono **loro
stessi** aprendo un rewrite ground-up invece di migliorare per incrementi.

Feature-gap reali riportati da sviluppatori su editor browser di questa categoria (HN):
non puoi eliminare la traccia audio da un video (solo mutarla), non puoi aggiungere una
nuova traccia audio, non puoi sovrapporre musica all'audio esistente. Commento:
> _"One of the most trivial use cases of video editing is already not covered."_

**Verdetto su OpenCut:** ottimo da cui **rubare l'interfaccia e le idee UX** (è MIT, viral,
molto curato esteticamente), **pessimo come fondazione tecnica oggi**. Adottare il suo motore
adesso significa ereditare esattamente il debito architetturale che loro stanno buttando via.
Il "nome famoso" non è la scelta professionale.

---

## 3. I candidati veri — cosa rubare davvero

Tabella onesta. "Gratis" qui significa **licenza permissiva usabile in un prodotto
commerciale**, non "senza costi di infrastruttura".

| Progetto | Licenza | Segnale (fatti) | Cos'è | Da rubare? |
|---|---|---|---|---|
| **WebAV** (hughfenghen) | **MIT** ✅ | ⭐2,1k · 1.817 commit · 126 release · attivo | Motore editing/compositing su WebCodecs. Astrazioni `IClip`/`Sprite`/`Combinator`. ~50 KB. "20× ffmpeg.wasm". Chrome 102+ | **SÌ — il migliore.** MIT puro, maturo, nato per l'editing |
| **Mediabunny** | **MPL-2.0** ✅ | 804 fps vs 12 (ffmpeg.wasm) | Toolkit I/O: leggere/scrivere/convertire (demux, mux, decode, encode, resize, trim). WebCodecs | **SÌ — per il layer file.** MPL è copyleft solo a livello di file, ok in prodotto chiuso |
| **Diffusion Studio core** (YC F24) | MPL-2.0 **ma watermark** ⚠️ | ⭐1,2k · WebCodecs+WebGPU | Compositing engine "il renderer WebCodecs più veloce". npm `@diffusionstudio/core` | **NO in produzione gratis.** "Open" ma per togliere il watermark _"Made with Diffusion Studio"_ **paghi** una license key. Trappola: studialo, non usarlo gratis |
| **Remotion** | Licenza NON libera per team | Video da codice React | Rendering programmatico | **NO** — a pagamento sopra i 3 sviluppatori |
| **img.ly / Rendley / Shotstack** | Commerciale a pagamento | SDK professionali | Editor SDK chiavi in mano | **NO** — costosi; i loro blog sono auto-promozione |
| **Clipchamp** (Microsoft) | Chiuso | — | Editor browser di MS | **NO** (chiuso) ma **conferma** che WebCodecs è la strada pro giusta |

Menzioni minori dello stesso ecosistema (tutte WebCodecs, segno che la direzione è quella):
`caohongz/WebAV` (fork di WebAV), `carsonDB/frameflow`, `wangrongding/WebCut`.

---

## 4. La raccomandazione onesta per Immaginia

**NON** costruire sul motore di OpenCut. Costruire una **fondazione WebCodecs** con codice
davvero rubabile:

1. **Cuore editing/compositing → WebAV (MIT).** È l'unico maturo, MIT puro, fatto apposta
   per comporre clip/sprite/tracce su timeline con accelerazione hardware. È il "bottino"
   migliore.
2. **I/O file (import/export/formati) → Mediabunny (MPL-2.0).** Robusto per demux/mux e per
   la compatibilità formati; MPL non contamina il resto del prodotto.
3. **Fallback → ffmpeg.wasm**, ma **solo** per Safari/Firefox e per i codec che WebCodecs non
   gestisce. Non come motore principale.
4. **Architettura: motore separato dalla UI FIN DA SUBITO** — esattamente il punto d'arrivo
   che OpenCut sta raggiungendo con dolore ora. Noi partiamo già corretti.
5. **UI/UX: rubarla da OpenCut** (MIT) — è bella e curata. Ruba il guscio, non il motore.

In una riga: **UI da OpenCut, motore da WebAV, I/O da Mediabunny, WebCodecs davanti e
ffmpeg.wasm solo come rete di sicurezza.**

---

## 5. Il prezzo della verità (i costi reali, non da brochure)

- **Doppio percorso obbligatorio.** WebCodecs è Chrome/Edge di prima classe; per essere
  universali serve il fallback ffmpeg.wasm. È lavoro in più, ma è l'unico modo onesto.
- **Codec e fallback.** Encode 10-bit ~8% supporto; serve fallback AVC/VP9 per coprire
  l'ultimo ~2%. Audio affidabile solo Opus/AAC.
- **Export pesante lato client.** Limite 4 GB/tab su Chrome. Per rendering lunghi o 4K
  conviene un **export server-side su GPU** → si ricollega allo studio costi GPU già fatto
  (RTX 4090 ~0,35–0,40 $/h; conviene solo a volume alto e sostenuto). Fino ad allora:
  export client per i formati leggeri, coda server-side solo per l'heavy.

---

## 6. Verdetto (aggiornato alla direzione di Marco)

> **Obiettivo: un CLONE di CapCut per l'utente medio, pieno di effetti divertenti, facile.**
> Non usiamo il *motore* di OpenCut (immaturo), ma **cloniamo l'UI di CapCut** (guardando anche
> OpenCut, già clone in web). Sotto, motore **WebAV (MIT) su WebCodecs + Mediabunny** — scelto
> perché libero e ci fa spedire più effetti, non per gli fps (la lentezza non è la priorità).
> La misura del successo è **quanti effetti in stile CapCut** mettiamo e **quanto è facile
> giocarci**, non i benchmark.

---

## 7. Piano pratico — il "parco-giochi" di effetti da rubare (per l'utente medio)

L'ordine è pensato per il **divertimento immediato**, non per la parità-pro. Tutto rubabile da
progetti MIT/permissivi + CapCut/OpenCut come riferimento UI.

**Onda 1 — i must che la gente cerca subito:**
- **Sottotitoli automatici** (speech-to-text): Whisper (MIT) — in-browser via transformers.js o
  su nostro n8n; stile caption "karaoke" animato alla CapCut.
- **Blur**: sfondo, volto/tracking, mosaico/pixel su una zona, blur in dissolvenza.
- **Testo animato / titoli**: preset pop, typewriter, bounce, neon (CSS/canvas, zero costi).
- **Transizioni**: dissolvenza, slide, zoom, glitch, whip-pan.

**Onda 2 — i "milioni di micro-effetti" (il gioco):**
- Filtri colore/LUT (vintage, VHS, cinematic, B/N), grana, vignetta.
- Effetti movimento: zoom "Ken Burns", shake, RGB-split/glitch, specchio, velocità/slow-mo,
  reverse, boomerang.
- Sticker/emoji/GIF, cornici, meme-text, countdown, progress-bar.
- Audio: musica di sottofondo, fade, beat-sync semplice, voci/pitch.

**Onda 3 — rifiniture:** template video (rubano il traffico SEO come i template immagine),
export verticale/social preimpostato, watermark opzionale "fatto con Immaginia".

**UI:** layout **clone CapCut** — timeline multi-traccia in basso, anteprima al centro, libreria
effetti/testi/audio a sinistra, proprietà a destra. Riferimenti: CapCut stesso + OpenCut (React).

---

### Fonti (community/primarie, non pilotate)

- Hacker News — _"Professional video editing, right in the browser with WebGPU and WASM"_
  (thread con critiche su Safari/Firefox, feature-gap, licenza): news.ycombinator.com/item?id=47471601
- Hacker News — _"WebCodecs is the best thing to happen in video processing"_: news.ycombinator.com/item?id=40332579
- GitHub — **hughfenghen/WebAV** (MIT, WebCodecs, "20× ffmpeg.wasm"): github.com/hughfenghen/WebAV
- Mediabunny (MPL-2.0, benchmark 804 vs 12 fps): mediabunny.dev
- GitHub — **diffusionstudio/core** (MPL-2.0 + watermark a pagamento): github.com/diffusionstudio/core
- GitHub — **OpenCut issue #811 "Tracking: OpenCut rewrite"**: github.com/OpenCut-app/OpenCut/issues/811
- WebCodecs Fundamentals — analisi codec 2026 su 1,1M sessioni (supporto Chrome/Safari/Firefox): webcodecsfundamentals.org/datasets/codec-analysis-2026/
