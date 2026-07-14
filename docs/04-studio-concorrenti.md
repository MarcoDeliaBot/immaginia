# Studio dei concorrenti — Cosa rubare (legalmente) da ognuno

*Documento 4 · 14/07/2026 · Analisi di Adobe Express, Visme, VistaCreate, Snappa, Piktochart, Figma + verifica Vionra Creator*

Il principio: i prodotti closed source non si possono copiare nel codice, ma si possono studiare nelle **idee** — e per quasi ogni idea esiste un mattone open source con cui realizzarla. Qui: cosa fa meglio ognuno, cosa prendiamo, e con quale componente open lo costruiamo.

## 1. Adobe Express — la lezione delle "azioni rapide"

**Cosa fa meglio:** le *Quick Actions* — pagine dedicate a UNA sola azione (rimuovi sfondo, ridimensiona, converti, taglia video) senza dover aprire l'editor. Chi cerca su Google "rimuovere sfondo foto" atterra lì, risolve in 10 secondi, e Adobe lo converte in utente. Più: Firefly integrato ovunque e font professionali.

**Cosa rubiamo:** la strategia delle **landing page per singola azione**. immaginia.com/rimuovi-sfondo, /ridimensiona, /comprimi, /upscale — ognuna gratuita, istantanea, indicizzata su Google. È il nostro motore di acquisizione utenti a costo zero (il modello che ha reso grande remove.bg). Ogni quick action finisce con "continua a modificare in Immaginia →".

**Mattoni open:** i nostri modelli AI già mappati (BiRefNet, Real-ESRGAN) + sharp/libvips (LGPL) per resize/convert lato server.

## 2. Visme — la lezione dei dati

**Cosa fa meglio:** grafici, infografiche e visualizzazione dati dentro l'editor: colleghi una tabella e ottieni grafici belli, anche animati e interattivi. È il motivo per cui le aziende pagano Visme invece di Canva.

**Cosa rubiamo:** un **widget "Grafico"** nel nostro editor: incolli dati (o carichi un CSV) → scegli il tipo → il grafico diventa un oggetto del canvas, modificabile e brandizzato.

**Mattoni open:** Apache ECharts (Apache 2.0) o Chart.js (MIT) renderizzati su canvas e convertiti in oggetto Fabric.js. Fase: Tappa 2, dopo l'MVP.

## 3. VistaCreate — la lezione della filiera

**Cosa fa meglio:** è di VistaPrint: il design che crei lo stampi con un clic nella loro tipografia. Filiera verticale design→stampa→spedizione. Più: libreria template enorme e animazioni/sticker per social.

**Cosa rubiamo:** conferma in pieno la nostra scelta print-on-demand (Printful/Gelato via API, Tappa 3). In più: **oggetti animati esportabili in MP4/GIF** per i social — differenziatore forte rispetto ai cloni open esistenti, nessuno lo fa.

**Mattoni open:** animazioni con la timeline API di Fabric.js + export via ffmpeg.wasm; sticker/asset da repository liberi (vedi punto 7).

## 4. Snappa — la lezione della velocità

**Cosa fa meglio:** essere l'anti-Canva: zero funzioni superflue, un solo schermo, preset dimensioni per ogni piattaforma sempre aggiornati, foto stock integrate, e in 60 secondi hai la grafica fatta. Amato dai non-designer proprio perché fa POCO.

**Cosa rubiamo:** la **modalità "veloce"**: quando crei un progetto scegli "Rapido" (schermo singolo, opzioni essenziali, 3 clic e via) o "Studio" (tutto il potere). Nessun concorrente ha entrambe le anime — noi sì, ed è coerente con la visione "bello E potente".

**Mattoni open:** è puro design dell'interfaccia — costa progettazione, non tecnologia.

## 5. Piktochart — la lezione dei verticali

**Cosa fa meglio:** possiede una nicchia: le infografiche. Template pensati per report, CV, timeline; AI che trasforma un testo o un report in bozza di infografica.

**Cosa rubiamo:** i **template verticali per caso d'uso** (non solo "post Instagram" ma "menu ristorante", "listino estetista", "locandina evento parrocchia"...) — per il mercato italiano questa è terra vergine. E l'idea AI "incolla il testo → ti propongo il layout": il nostro LLM che genera un progetto Fabric.js partendo da una descrizione.

**Mattoni open:** il formato JSON di Fabric.js è generabile da un LLM — è la stessa tecnica del modulo `ai` già presente nella nostra base, estesa dal singolo oggetto all'intero layout.

## 6. Figma — la lezione dell'ecosistema

**Cosa fa meglio:** tre cose che l'hanno resa un impero: collaborazione in tempo reale (più cursori sullo stesso file), componenti riutilizzabili/design system, e il **marketplace di plugin e template della community** — migliaia di sviluppatori che arricchiscono il prodotto gratis.

**Cosa rubiamo:** in ordine di realismo: (1) i **componenti riutilizzabili** ("salva come blocco" un gruppo di oggetti — fattibile presto); (2) il **marketplace di template della community** con revenue share ai creatori (Tappa 3 — è anche un motore di contenuti gratis); (3) la collaborazione realtime per ultima: è il fossato più costoso.

**Mattoni open:** per il realtime esiste la coppia collaudata **Yjs + Hocuspocus** (MIT) — la usano decine di editor collaborativi; per l'equivalente open di Figma il riferimento resta Penpot (da studiare, non da forkare).

## 7. Vionra Creator — verificato: ridimensioniamo l'entusiasmo

Ho analizzato [vionraholdings.com/creator](https://vionraholdings.com/creator/): è un **generatore di "news card"** (grafiche-notizia per pagine Facebook/Instagram) di una piccola operazione con sede nelle Filippine (contatto WhatsApp, informazioni societarie minime, prezzi premium non trasparenti). Non è "il nuovo Canva": è uno strumento di nicchia, con qualche segnale di poca maturità. **Però** tre sue idee valgono oro: (1) **generazione in blocco** — una grafica declinata su N pagine/formati in un colpo; (2) **programmazione e auto-pubblicazione** sui social direttamente dal tool; (3) AI per le caption integrata nel flusso. Sono tutte funzioni da "creator professionale" che i big trascurano.

**Mattoni open:** per programmazione/pubblicazione social esiste **Postiz** (open source, self-hostable) da integrare o imitare; la generazione in blocco è un ciclo sul nostro motore di render. Fase: Tappa 3.

## Sintesi operativa — cosa entra nella roadmap

| Idea rubata | Da chi | Tappa |
|---|---|---|
| Landing page per singola azione AI (motore SEO) | Adobe Express | **1 — MVP** (già con le 3 AI di lancio) |
| Modalità "Rapido" vs "Studio" | Snappa | 1–2 |
| Componenti riutilizzabili ("salva come blocco") | Figma | 2 |
| Widget grafici da dati/CSV | Visme | 2 |
| Template verticali per casi d'uso italiani | Piktochart | 2 (contenuti, continuo) |
| Testo → layout completo via AI | Piktochart | 2 |
| Animazioni + export MP4/GIF | VistaCreate | 3 |
| Generazione in blocco + programmazione social | Vionra | 3 |
| Marketplace template community | Figma | 3 |
| Collaborazione in tempo reale (Yjs) | Figma | 3+ (solo se il prodotto tira) |

La costante: **ogni idea ha il suo mattone open source** — ECharts, Yjs, ffmpeg.wasm, Postiz, sharp — nessuna richiede di reinventare la ruota. Il vantaggio competitivo di Immaginia non sarà inventare funzioni nuove: sarà **riunire in un solo prodotto, bello e onesto nel prezzo, il meglio che oggi è sparso in sette prodotti diversi.**
