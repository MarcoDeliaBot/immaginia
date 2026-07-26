# Che cosa hanno gli altri e a noi manca — analisi del 26 luglio 2026

> Richiesta di Marco: «vai in giro a vedere i cloni di Immaginia e di Canva, fai
> un controllo profondo, un'analisi critica reale».
>
> ⚠️ **Questo documento NON è la roadmap.** È il materiale su cui decidere. Ogni
> voce ha una stima di costo e una valutazione onesta di quanto serva *a noi* —
> che non è la stessa cosa di quanto sia diffusa nel mercato. Niente entra nella
> roadmap finché Marco non lo approva.

## Metodo, e i suoi limiti

Ho confrontato Immaginia con: **Canva** (Magic Studio 2026), **Adobe Express**,
**VistaCreate**, **Visme**, **Figma**, **Pixlr**, e i cloni open-source
**OpenPolotno**, **Polotno Studio**, **open-design** (Fabric.js + Hono, lo stack
più vicino al nostro).

Per ogni funzione che sembrava mancarci ho **cercato nel nostro codice** prima di
scriverla come mancante. Diverse cose che il mercato pubblicizza ce le abbiamo
già, e dirle mancanti avrebbe gonfiato la lista senza aiutare nessuno.

Limite dichiarato: non ho provato i prodotti dall'interno (servono account a
pagamento). L'analisi si basa sulla documentazione dei prodotti e sul codice dei
cloni aperti. Dove non ho potuto verificare, lo scrivo.

---

## Prima cosa: quello che NON ci manca

Utile saperlo, perché è metà del lavoro già fatto e nessuna analisi di mercato
te lo dice.

| Funzione che il mercato vende come propria | Da noi |
|---|---|
| Rimozione sfondo AI | ✅ BiRefNet **in locale**, l'immagine non esce dal browser |
| Generazione immagini AI | ✅ FLUX.1-schnell, ora con pagina dedicata |
| Gomma magica / riempimento generativo | ✅ `magic-eraser` |
| Sottotitoli automatici | ✅ Whisper **in locale**, l'audio non esce mai |
| Modalità presentatore | ✅ `presenter-mode.tsx` |
| Grafici sul canvas | ✅ |
| Tabelle | ✅ |
| Testo su percorso, effetti testo | ✅ `text-effects.ts` |
| Ingrandimento immagine (upscale) | ✅ |
| Voce sintetica sul video | ✅ nello Studio Video |
| Traduzione dei contenuti | ✅ |
| Ridimensiona in un altro formato | ✅ `changeSizeMagic` |
| Import PSD / SVG / PDF | ✅ |
| Brand kit | ✅ |
| Cronologia versioni | ✅ |
| Revisione e approvazioni con ruoli | ✅ bacheca Kanban |
| QR e codici a barre | ✅ |
| Collage, diagrammi con connettori | ✅ |
| Multipagina | ✅ |
| App installabile, offline minimo | ✅ |
| 32 lingue | ✅ (Canva ne dichiara 150 nella traduzione dei design, non nell'interfaccia) |

**Su privacy siamo davanti a tutti**: rimozione sfondo, OCR e trascrizione
girano **nel browser**. Canva, Adobe Express e VistaCreate mandano tutto a un
server. È l'unica cosa che nessuno di loro può copiarci a costo zero, perché per
loro è un modello di business, non una scelta tecnica.

---

## Quello che manca davvero — verificato nel codice

Ordinate per **quanto ci servono**, non per quanto sono diffuse.

### 🔴 A. Mancanze che si notano subito

#### A1 · Animazioni ed export animato (GIF / MP4 di un design)
**Chi le ha:** Canva, Adobe Express, VistaCreate, **anche OpenPolotno**.
**Da noi:** nulla. Verificato: nessun riferimento ad animazioni di design né a
export GIF nell'editor.

Un post social animato è oggi il formato più richiesto in assoluto, e siamo
l'unico strumento della lista che non lo fa. Abbiamo già **ffmpeg.wasm nel
browser** per lo Studio Video: la strada tecnica esiste ed è nostra.

Costo stimato: **medio-alto** (2–3 giornate). Nessun confine esterno.

#### A2 · Modifica simultanea in tempo reale
**Chi la ha:** Figma (è il suo motivo di esistere), Canva, Adobe Express.
**Da noi:** nulla. Verificato: **nessun** websocket, Yjs, Liveblocks o presenza.
La nostra collaborazione è link di condivisione, commenti e versioni — che è
collaborazione *asincrona*.

È la differenza più citata quando qualcuno confronta uno strumento con Figma. Ma
è anche la più costosa: serve un CRDT, un server di presenza e la risoluzione
dei conflitti sul canvas. E sul piano Vercel Hobby non si tiene un websocket.

Costo stimato: **alto** (1–2 settimane). **Confine reale**: richiede il VPS, cioè
va dopo il cutover ServerPlan.

#### A3 · Modalità fusione (blend mode) nell'editor
**Chi le ha:** tutti, compreso OpenPolotno (Multiply, Screen, Overlay, Darken…).
**Da noi:** le **leggiamo** dall'import PSD, ma non le esponiamo. Verificato:
`globalCompositeOperation` appare solo in `psd-import.ts` e negli importatori,
mai in un pannello.

È la mancanza col miglior rapporto fra costo e resa: Fabric le supporta già,
manca solo un selettore nel pannello proprietà e la persistenza.

Costo stimato: **basso** (mezza giornata). Nessun confine.

#### A4 · Strumento penna / curve di Bézier
**Chi lo ha:** Figma, Inkscape, Adobe Express (limitato), Pixlr.
**Da noi:** nulla. Verificato: nessun `bezier`, nessun editor di percorsi.

Chi disegna un logo si ferma qui e va altrove. È l'unica cosa per cui un utente
deve necessariamente uscire da Immaginia.

Costo stimato: **alto** (3–4 giornate: l'editing dei nodi è delicato).

### 🟠 B. Mancanze che pesano sul lavoro, non sul primo sguardo

#### B1 · Creazione in blocco da CSV
**Chi la ha:** Canva (Bulk Create + Data Autofill), Visme.
**Da noi:** «Bulk» esiste solo come operazioni multiple sui progetti nella
dashboard. Verificato: **nessun** import CSV in tutto il progetto.

È la funzione che fa scegliere Canva alle aziende: un CSV di 200 prodotti
diventa 200 grafiche. Per un professionista vale più di dieci effetti.

Costo stimato: **medio** (1–2 giornate). Nessun confine.

#### B2 · Mockup di prodotto
**Chi li ha:** Canva (dispositivi, packaging, abbigliamento), Adobe Express.
**Da noi:** la parola compare solo nella landing. Nessuna implementazione.

Si fa senza AI: una foto di mockup con una zona di destinazione e una
trasformazione prospettica. Abbiamo già il riempimento con pattern e la
deformazione: il 70% del motore c'è.

Costo stimato: **medio** (1–2 giornate + reperire mockup con licenza libera).

#### B3 · Lavagna collaborativa (whiteboard)
**Chi la ha:** Canva (con Magic Switch da lavagna a presentazione), Figma
(FigJam), Miro.
**Da noi:** solo adesivi. Nessuna lavagna.

Onestamente: senza la modifica simultanea (A2) una lavagna serve a poco. Le due
cose vanno insieme o nessuna delle due.

Costo stimato: **medio**, ma **dipende da A2**.

#### B4 · Calendario editoriale e pubblicazione sui social
**Chi lo ha:** Canva (Content Planner), Adobe Express, VistaCreate.
**Da noi:** nulla. Verificato.

**Confine da dichiarare:** pubblicare su Instagram, TikTok e LinkedIn richiede
approvazioni delle piattaforme, revisioni delle app e in alcuni casi società
verificate. Posso costruire il calendario e l'esportazione; **la pubblicazione
automatica non è una cosa che si accende scrivendo codice**.

#### B5 · Verifica accessibilità del design
**Chi la ha:** Canva, Adobe Express (contrasto e testo alternativo).
**Da noi:** verifichiamo l'accessibilità **del nostro sito** (20 pagine a ogni
release), ma non quella dei design che l'utente crea. Verificato: nessun
controllo di contrasto sul canvas.

Piccola, poco richiesta, e coerente con come lavoriamo. Costo: **basso**.

### 🟡 C. Cose che hanno e che secondo me NON dobbiamo inseguire

Le scrivo perché una lista che dice solo «facciamo tutto» non aiuta a decidere.

| Funzione | Chi la ha | Perché no, secondo me |
|---|---|---|
| **Documenti** (tipo Google Docs) | Canva Docs | Prodotto diverso, mercato saturo, nulla a che vedere con la nostra identità |
| **Costruttore di siti** | Canva, Wix | Concorrenza durissima e già persa; noi facciamo grafica |
| **Stampa e spedizione** | Canva Print, VistaPrint | È logistica, non software: fornitori, resi, assistenza |
| **Avatar parlanti / video da testo** | Canva (D-ID), HeyGen | Solo servizi a pagamento; incompatibile con «solo strumenti gratuiti» |
| **Video AI 4K** | Canva Magic Media | Nessun provider gratuito lo regge |
| **Marketplace pubblico di plugin** | Canva Apps | Ha senso solo con un pubblico grande; prima serve il pubblico |
| **CMYK e profili colore** | Affinity, Illustrator | Serve alla tipografia, che non è il nostro utente |

---

## La mia lettura, in breve

Non ci manca *quantità*: ci manca **una cosa che si vede** (le animazioni) e
**una cosa che si sente quando si lavora in due** (la modifica simultanea).
Tutto il resto è rifinitura.

Se dovessi scegliere **tre** voci e fermarmi:

1. **A3 · Blend mode** — mezza giornata, resa immediata, Fabric le supporta già.
2. **A1 · Animazioni ed export GIF/MP4** — è il formato che il mercato chiede
   oggi, e ffmpeg.wasm ce l'abbiamo già in casa.
3. **B1 · Creazione in blocco da CSV** — è la funzione che fa scegliere Canva a
   chi lavora, e da noi non esiste proprio.

**A2 (tempo reale)** la metterei dopo il cutover ServerPlan, non per pigrizia:
su Vercel Hobby un websocket non si tiene, e costruirla ora significherebbe
costruirla due volte.

**A4 (penna Bézier)** è la più «vera» come mancanza di prodotto grafico, ma è
anche quella che serve alla minoranza di utenti che disegna da zero. La terrei
quarta.

---

## Da decidere insieme

| # | Voce | Costo | Confine | Attivare? |
|---|---|---|---|---|
| A3 | Blend mode nell'editor | basso | nessuno | ☐ |
| A1 | Animazioni + export GIF/MP4 | medio-alto | nessuno | ☐ |
| B1 | Creazione in blocco da CSV | medio | nessuno | ☐ |
| A4 | Strumento penna / Bézier | alto | nessuno | ☐ |
| B2 | Mockup di prodotto | medio | mockup con licenza libera | ☐ |
| B5 | Verifica accessibilità design | basso | nessuno | ☐ |
| A2 | Modifica in tempo reale | alto | **dopo il VPS** | ☐ |
| B3 | Lavagna collaborativa | medio | **dipende da A2** | ☐ |
| B4 | Calendario editoriale | medio | pubblicazione automatica **non** garantibile | ☐ |

## Fonti

- Canva Magic Studio 2026 — <https://aitoolsdevpro.com/ai-tools/canva-magic-studio-guide/>
- Confronto alternative a Canva — <https://similarlabs.com/blog/best-canva-alternatives>
- Alternative gratuite — <https://piktochart.com/blog/canva-alternatives/>
- OpenPolotno (clone aperto, elenco funzioni) — <https://github.com/therutvikp/OpenPolotno>
- open-design, stack più simile al nostro — <https://github.com/clawnify/open-design>
- Polotno, confronto dichiarato con Canva — <https://polotno.com/canva-alternative>
