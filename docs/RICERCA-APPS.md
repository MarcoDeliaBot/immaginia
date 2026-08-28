# RICERCA-APPS — il censimento tecnologico di Immaginia (voce 246)

**28 agosto 2026** · richiesta di Marco dopo il confronto con l'ecosistema app di
Canva: «sono tutte cose gratuite che si trovano su GitHub — dobbiamo fare una
ricerca anche noi». Questo documento è quella ricerca: per ogni funzione, i
progetti candidati, licenza, stato, costo, integrazione e il verdetto.

**Metodo**: per ogni categoria — cosa c'è di gratuito/open-source, se gira nel
nostro browser (fabric + ONNX/WebGPU/WASM), se serve chiave o server, quanto
vale per Immaginia rispetto allo sforzo. I progetti sono stati verificati su
GitHub (licenza, stelle, manutenzione) il 28/8/2026; i dati «stelle» sono
approssimati alla cifra secca.

**Ciò che abbiamo GIÀ e non si riscopre**: musica AI con quota mensile · Studio
Video completo (timeline, transizioni, velocità, sottotitoli, FX) · QR + link
corti con conteggio · export PDF multipagina · rimuovi-sfondo BiRefNet · 9
grafici con dati editabili · mockup · OCR (tesseract + paddle) · rimozione
oggetti con inpainting per diffusione · barcode artistici · programabilità MCP.

---

## BUCKET 1 — IMPLEMENTABILE SUBITO
*(browser, licenze permissive, zero chiavi, zero server)*

| Funzione | Progetto | Licenza | Stelle/Stato | Sforzo | Valore |
|---|---|---|---|---|---|
| **300.000 icone open source** nel pannello Icone | [Iconify](https://github.com/iconify/iconify) (rete: [icon-sets](https://github.com/iconify/icon-sets)) | Apache-2.0 + set MIT/OFL/CC | ~6k★ · aggiornato automaticamente più volte a settimana | **basso**: pacchetti npm per set o API SVG pubblica; il pannello Icone esiste già | **altissimo**: da qualche centinaio a 300.000 icone cercabili — gap chiuso in una funzione |
| **GIF animate** dall'Studio Video o da una sequenza | [gifenc](https://github.com/mattdesl/gifenc) | MIT | ~335★ · stabile | **basso**: encoder puro JS, esportazione in più nel pannello video | alto: formato social per eccellenza |
| **Upscale 2×/4×** delle immagini | [UpscalerJS](https://github.com/thekevinscott/upscalerjs) | MIT | ~2k★ · manutenzione lenta ma stabile | **medio-basso**: modelli on-demand per family (ESRGAN slim) | alto: qualità percepita sui progetti piccoli |
| **Vectorizza** una foto/logo → SVG | [imagetracerjs](https://github.com/jankovicsandras/imagetracerjs) | **Unlicense (pubblico dominio)** | ~1k★ · stabile (completo) | **medio-basso**: browser, nessun server; qualità da calibrare per soglia colori | medio-alto: loghi e disegni scalabili senza ripasso |
| **Forma d'onda audio** nello Studio Video | [wavesurfer.js](https://github.com/katspaugh/wavesurfer.js/) | BSD-3-Clause | **10.4k★** · attivo dal 2012 | **basso**: componente di visualizzazione + trim | medio: l'editing audio esiste, l'onda lo rende visibile |
| **Emoji come sticker** | [emoji-mart](https://github.com/missive/emoji-mart) | MIT | ~8k★ · attivo | **basso**: picker + fab.Image da SVG Twemoji (CC-BY 4.0) | medio: costi zero, richiestissimo dai social |
| **Palette da immagine** | canvas nativo / [colorthief](https://github.com/lokesh/colorthief) | MIT | ~12k★ · stabile | **minimo**: quantizzazione già in casa (noi usiamo quantizzatori per GIF) | medio: marca coerente in un clic |

**Nota licenze**: tutte compatibili con uso commerciale; i crediti richiesti
(Twemoji CC-BY) si mettono nei termini già esistenti.

## BUCKET 2 — IMPLEMENTABILE CON POCO LAVORO
*(serve una scelta di design o un componente in più, sempre senza costi)*

| Funzione | Progetto | Licenza | Note | Sforzo | Valore |
|---|---|---|---|---|---|
| **Grafici Mermaid** come blocco (diagrammi da testo) | [mermaid](https://github.com/mermaid-js/mermaid) | MIT | **70k+★** · attivissimo | medio: render a SVG in browser, poi fabric.Image | alto:(flowchart/org chart in un testo) |
| **Video stock Pexels** | API Pexels **con la chiave che abbiamo già** | API gratuita | stessa chiave delle foto | **basso**: pannello Media, tab Video | alto: clip pronte per lo Studio Video |
| **Illustrazioni open** (unDraw/Open Peeps) | [unDraw](https://undraw.co/) (licenza aperta), [Open Peeps](https://www.openpeeps.com/) (CC0) | aperte/CC0 | CDN + JSON | **basso**: stesso pattern del catalogo icone | medio: illustrazioni coerenti riusabili |
| **Disegno Libro bianco Excalidraw** importabile | [Excalidraw](https://github.com/excalidraw/excalidraw) | MIT | **90k+★** · attivissimo | medio: embed + import .excalidraw → fabric | medio: cattura utenti "whiteboard" |
| **Effetti di profondità** (bokeh, tilt, rilievo 3D) | [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2) (ONNX browser) | Apache-2.0 | attivo | **medio**: stima profondità ONNX on-demand + effetti | medio-alto: effetto "pro" con un modello |
| **Testo → lingua** (traduzione integrata) | [Argos Translate](https://github.com/argosopentech/Argos-Translate) / [LibreTranslate](https://github.com/LibreTranslate/LibreTranslate) | MIT (Argos) · AGPL (LibreTranslate self-host) | attivi | **medio**: self-host gratuito nel nostro server, o pacchetto traduzioni statico | medio: soltanto con un modello self-host (AGPL toccando il codice sorgente in falsità — usare Argos) |
| **Magia per gomma di qualità** (LaMa) | [LaMa](https://github.com/advimman/lama) + server self-host | Apache-2.0 | progetti attivi (IOPaint, **archiviato 8/2025** — usare LaMa diretto o fork attivi) | **medio**: endpoint server GPU/CPU + fallback alla nostra diffusione | alto: la qualità della gomma sale di classe |
| **Voce narrante (TTS)** | [Piper](https://github.com/rhasspy/piper) | MIT | attivo, voci italiane | **medio**: self-host su CPU, on-demand | alto: voce nei video senza costi ricorrenti |

## BUCKET 3 — RICHIEDE API ESTERNE
*(gratuite, ma servono chiavi/app che solo Marco può creare)*

| Funzione | Servizio/chiave | Costo | Note |
|---|---|---|---|
| **Import/export Google Drive** | Google OAuth client + Drive API | gratis entro quota | chiavi che Marco crea su console; librerie ufficiali |
| **Import Dropbox** | [dropbox.js](https://github.com/dropbox/dropbox-sdk-js) (MIT) | gratis con app | stesso modello OAuth |
| **Pubblicazione social diretta** (Instagram/YouTube/Facebook) | Meta Graph API · YouTube Data API | gratis con app + **revisione** | revisione account business: procedura di Marco |
| **Foto stock Unsplash** | API gratuita (50/h demo, più in produzione) | gratis | stesso pattern di Pexels |
| **Audio CC Freesound** | API key gratuita | gratis | voce 238 già copre Openverse senza chiave |

## BUCKET 4 — RICHIEDE COSTI/PARTNERSHIP
*(il codice ce l'abbiamo o è raggiungibile: la decisione è di business)*

| Funzione | Candidato | Costo | Nota |
|---|---|---|---|
| **Consegna stampa** | [Lulu Print API](https://www.lulu.com/sell/sell-on-your-site/print-api) (SDK ufficiali su GitHub), [Peecho](https://www.peecho.com/solutions/print-api), [Blurb/RPI](https://www.blurb.com/print-api-software) | API gratis; i costi sono di stampa e margine | il PDF multipagina nostro è pronto; serve il partner e il listino — decisione di Marco |
| **Animazione foto → video** (stile Krikey) | modelli generativi server (AnimateDiff e simili) | GPU per immagine | voce 91 già registrata e bloccata sui costi |
| **Text-to-video generativo** | come sopra | GPU per clip | idem voce 91 |
| **Inference server nostro** (tier qualità) | Grounded-SAM2 + LaMa + [pix2gestalt](https://github.com/gabriben/pix2gestalt) per Livelli Magici V2 | server GPU | scelta di architettura della diagnosi LM V2 |

## BUCKET 5 — NON CONVIENE IMPLEMENTARE
| Funzione | Perché no |
|---|---|
| **Marketplace di app di terze parti** | è un ecosistema di partnership, non una funzione: lo fa Canva con un team dedicato |
| **Editor vettoriale completo** (stile Illustrator) | fuori scala: mesi-lavori e un prodotto a sé |
| **Video editor broadcast multitraccia** | il nostro Studio Video copre il caso social/prototipo; il gap vero è altrove |
| **Riscrivere fabric.js** | è la nostra fondazione: funziona, ha le prove, si estende |
| **Modelli di generazione self-hosted su CPU** (immagini/video) | qualità insufficiente o tempi impossibili senza GPU |

---

## LA ROADMAP DI IMPLEMENTAZIONE (in ordine di valore/sforzo)

1. **Iconify** → il gap più visibile al costo di un pannello che esiste già (bucket 1)
2. **Video Pexels + GIF export** → lo Studio Video diventa social-ready (bucket 1)
3. **Upscale + Vectorizza + Palette** → trittico di qualità immagine nel browser (bucket 1)
4. **Waveform + Emoji** → rifiniture ad alto ritorno (bucket 1)
5. **Stili di testo a centinaia** → voce 244, già presa
6. **Google Drive (chiavi di Marco) + Unsplash** → integrazioni file (bucket 3)
7. **Magia LaMa + TTS Piper self-hosted** → qualità audio/gomma senza costi ricorrenti (bucket 2)
8. **Mermaid + Excalidraw + illustrazioni** → blocchi contenuti nuovi (bucket 1–2)
9. **Consegna stampa** → con il partner scelto da Marco (bucket 4)
10. **Livelli Magici V2** → diagnosi consegnata, F0 di misura al via

---

## Fonti principali
- [Iconify](https://github.com/iconify/iconify) · [icon-sets](https://github.com/iconify/icon-sets) · [icon-sets.iconify.design](https://icon-sets.iconify.design/)
- [UpscalerJS](https://github.com/thekevinscott/upscalerjs) · [IOPaint](https://github.com/Sanster/IOPaint) (archiviato 13/8/2025) · [LaMa](https://github.com/advimman/lama)
- [gifenc](https://github.com/mattdesl/gifenc) · [imagetracerjs](https://github.com/jankovicsandras/imagetracerjs) · [wavesurfer.js](https://github.com/katspaugh/wavesurfer.js/)
- [mermaid](https://github.com/mermaid-js/mermaid) · [Excalidraw](https://github.com/excalidraw/excalidraw) · [emoji-mart](https://github.com/missive/emoji-mart) · [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2)
- [Lulu Print API](https://www.lulu.com/sell/sell-on-your-site/print-api) · [Peecho](https://www.peecho.com/solutions/print-api) · [dropbox-sdk-js](https://github.com/dropbox/dropbox-sdk-js)
