# Analisi comparativa — Le basi open source per il "super editor" di Marco

*Fase 1 di 3 · 13 luglio 2026 · Analisi condotta clonando e ispezionando il codice sorgente di ogni progetto*

## Obiettivo

Trovare la base (o la combinazione di basi) migliore per costruire un editor grafico web che unisca: l'esperienza d'uso di Canva, le funzioni di fotoritocco di GIMP/Photoshop, un'AI integrata, un modello freemium e, in prospettiva, app mobile.

## Premessa fondamentale sulle licenze

Il progetto finale dovrà essere pubblico e monetizzabile. Questo rende le licenze il primo criterio di selezione, prima ancora della qualità del codice:

- **MIT / Apache 2.0** → puoi fare tutto: modificare, vendere il servizio, tenere parti private. ✅
- **GPLv3 (GIMP)** → se ne usi il codice, tutto il derivato deve restare GPL. Usabile solo come *fonte di ispirazione per le funzioni*, non come codice. ⚠️
- **Nessuna licenza** → legalmente NON puoi riutilizzare il codice. ❌
- **Clausole custom** → da leggere riga per riga (vedi kenvinlu sotto). ⚠️

---

## I candidati, uno per uno

### 1. Davronov-Alimardon/canva-clone — ⭐ LA BASE CONSIGLIATA

| | |
|---|---|
| Licenza | **Apache 2.0** ✅ (verificata nel file LICENSE) |
| Stack | Next.js 14, React 18, TypeScript, **Fabric.js**, TailwindCSS, Shadcn UI, Hono, Drizzle ORM (Postgres/Neon) |
| Stelle / attività | ~495 ★, aggiornato marzo 2026 |
| Codice | 120 file TS/TSX, ben organizzato in feature (`ai`, `auth`, `editor`, `images`, `projects`, `subscriptions`) |

**Cosa ha già, verificato nel codice:** editor drag-and-drop completo con sidebar per testo, forme, immagini, template, filtri, disegno a mano libera, opacità, colori/bordi; **AI già integrata** (generazione immagini + rimozione sfondo via Replicate); autenticazione multipla (Google, GitHub, email); progetti salvati; **abbonamenti Stripe già funzionanti**; immagini Unsplash; upload con UploadThing. Documentazione di setup eccellente (12 guide passo-passo).

**Verdetto:** è letteralmente il tuo progetto in miniatura — Canva-like + AI + freemium — con la licenza giusta. Manca "solo" la parte Photoshop e la rifinitura estetica.

### 2. sanidhyy/canva-clone — il gemello di riserva

Licenza MIT ✅, ~101 ★, aggiornato giugno 2026. Stesso progetto di base (entrambi derivano dal build di Code With Antonio): dipendenze quasi identiche (Fabric.js, Replicate, Stripe, Drizzle). Utile come riferimento incrociato quando qualcosa in Davronov non torna. Nessun motivo per preferirlo come base primaria, ma ottimo che esista: due implementazioni dello stesso design = più esempi da cui attingere.

### 3. kenvinlu/canva-editor — la UI più bella, ma licenza con trappola

| | |
|---|---|
| Licenza | **"MIT with No Resale Clause"** ⚠️ |
| Stack | Monorepo Nx: `apps/canva-web`, `canva-admin`, `mock-api`, `i18n` + libreria `libs/canva-editor`. React, TypeScript, Vite, Emotion |
| Stelle / attività | ~78 ★, aggiornato giugno 2026, 826 file TS/TSX (il più ricco di codice editor) |

La clausola letta nel LICENSE: puoi usarlo per **creare e vendere servizi** (quindi il tuo SaaS sarebbe permesso), ma **non puoi rivendere o sub-licenziare il software stesso** senza permesso scritto. Tradotto: se un domani volessi rilasciare il TUO codice come open source o venderne licenze, questa base ti bloccherebbe. È anche un monorepo con mock-api incluso: perfetto per demo immediate. **Verdetto: ottimo da studiare per la UI, rischioso come fondamenta.**

### 4. viliusle/miniPaint — il "Photoshop nel browser" da cui prendere le funzioni raster

| | |
|---|---|
| Licenza | **MIT** ✅ |
| Stack | JavaScript vanilla + jQuery, webpack. Nessun backend: gira tutto nel browser |
| Stelle / attività | **3.365 ★**, aggiornato aprile 2026, 206 file JS |

Verificato nel codice: ha davvero l'arsenale GIMP/Photoshop — livelli, **clone stamp**, magic eraser, blur/sharpen, brush, gradient, crop, selezioni, effetti (moduli `effects`, `image`, `layer`), animazioni, testo. Lo stack è datato (jQuery), quindi la strategia non è forkarlo ma **trapiantarne gli algoritmi** (sono MIT) dentro il nostro editor moderno, riscrivendoli come strumenti del canvas Fabric.js/WebGL. È la nostra "miniera GIMP" legalmente utilizzabile — a differenza di GIMP stesso che è GPL.

### 5. GraphiteEditor/Graphite — il futuro, ma non per noi (oggi)

Progetto serissimo (Rust + WASM, editor 2D procedurale node-based, raster+vettoriale, licenza Apache 2.0), citato ovunque come la vera alternativa open a Photoshop nel browser. Però: è un'applicazione monolitica in Rust con la sua UI, non una libreria da integrare in un SaaS React; ed è ancora in alpha. **Verdetto: da tenere d'occhio, magari integrabile in futuro via WASM per operazioni raster pesanti, ma non come base.**

### 6. Polotno Studio / polotno-project — bello ma con guinzaglio commerciale

Il frontend di Polotno Studio è open, ma il motore (`polotno` SDK) è **commerciale**: gratuito solo con limitazioni/watermark, a pagamento per uso serio. Costruirci sopra significa pagare per sempre una licenza a un'azienda terza — l'opposto della tua visione "prendere il meglio ed essere liberi". Stesso discorso per **lidojs/canva-clone**: nel repo **non c'è alcun file LICENSE** e dipende dai pacchetti proprietari `@lidojs/*`. E **imgly/canva-clone-react-cesdk** dipende da CE.SDK, commerciale. **Tutti e tre esclusi come base.**

### 7. clawnify/open-design — troppo giovane

MIT ✅, stack interessante (Fabric.js + Preact + Hono), ma solo 22 file di codice: è un embrione. Utile come esempio di architettura minimale, nulla più.

---

## Tabella riassuntiva

| Progetto | Licenza | Base OK? | Cosa prendiamo |
|---|---|---|---|
| **Davronov/canva-clone** | Apache 2.0 ✅ | **SÌ — base primaria** | Tutto: editor, AI, auth, Stripe, progetti |
| sanidhyy/canva-clone | MIT ✅ | riserva | Riferimento incrociato |
| kenvinlu/canva-editor | MIT no-resale ⚠️ | no | Idee UI/UX, architettura monorepo |
| **viliusle/miniPaint** | MIT ✅ | **SÌ — per le funzioni raster** | Algoritmi: clone stamp, livelli, effetti, magic eraser |
| Graphite | Apache 2.0 ✅ | non ora | Futuro motore WASM per raster pesante |
| Polotno / LidoJS / IMG.LY | commerciali/assenti ❌ | no | Nulla (ispirazione visiva) |
| GIMP | GPLv3 ⚠️ | no (codice) | Solo la lista delle funzioni da replicare |

## La ricetta

**Base:** fork di Davronov/canva-clone (Apache 2.0) → rebranding e redesign per renderlo "bellissimo".
**Muscoli Photoshop:** porting progressivo degli strumenti di miniPaint (MIT) come moduli del nostro editor.
**Cervello AI:** espandere il modulo `ai` già presente — da 2 funzioni (generazione, rimozione sfondo) a una suite completa con modelli open (dettagli nel piano di progetto, Fase 2).
**Mobile:** PWA subito, Capacitor poi.

*Le stelle e le date indicate sono quelle rilevate il 13/07/2026 da GitHub; licenze verificate direttamente nei file LICENSE dei repository clonati.*
