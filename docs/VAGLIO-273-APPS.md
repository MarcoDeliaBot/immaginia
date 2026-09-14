# VAGLIO 273 — Il secondo pacchetto di app: dieci idee, dieci schede

**Data:** 14 settembre 2026 · **Ramo:** `claude/vaglio-apps-t2` (base `12c48a1b` = origin/main)
**Natura:** tranche 0, zero codice. Il documento torna a Marco.
**Forma:** la stessa del censimento voce 246 (`docs/censimento-voce-246-app.md`) — licenza, piano gratuito e scartati col motivo. Chi viene scartato ha il motivo scritto.

---

## LE QUATTRO IDEE NUOVE

### 1 · Archivio intelligente

**Che cosa fa:** trovi qualsiasi foto, video o progetto del tuo account scrivendo una parola — «la foto del mare con la persona che corre» — e i file cancellati si possono riportare indietro.

**Copertura esistente:** la ricerca esiste solo per nome esatto del progetto (`src/app/(dashboard)/dashboard-client.tsx`, filtro su `name`); i progetti cancellati finiscono nel cestino (`cestino/page.tsx`) con pota a 30 giorni (`src/lib/server/cestino-pota.ts`), ma non c'è ricerca per contenuto né per tag.

**Cosa serve:** server (Meilisearch come motore di ricerca dedicato + indicizzazione dei metadati), client (Uppy per upload ripristinabili con protocollo tus), e una rotta di ricerca che interroga Meilisearch invece del `LIKE` SQL attuale. L'indicizzazione del contenuto visivo ( «foto del mare») richiede un modello di vision-language (aggiuntivo, non gratuito a volume).

**Servizio esterno:** Meilisearch — licenza MIT (aperta), self-hosted gratuito illimitato, cloud da €0 (community) a €275/mese. Fonte: meilisearch.com/pricing. Uppy — licenza MIT (open source),NESSUN costo. Fonte:uppy.io. tus — protocollo aperto, nessun costo.

**Stima:** 3–4 sessioni (rotta di ricerca, indicizzazione, pannello risultati, upload ripristinabili).

**Verdetto: SI FA DOPO.** Il valore è alto per un prodotto con centinaia di progetti per utente, ma oggi il cestino esiste e la ricerca per nome copre il caso più comune. La ricerca per significato (vision-language) è la parte costosa e richiede un fornitore esterno con costi a volume — serve una misura di Marco prima.

---

### 2 · Mockup 3D e AR

**Che cosa fa:** vedi il tuo design (una shirt, un packaging, un poster) su un modello tridimensionale che ruota, e lo proietti in realtà aumentata sul telefonino.

**Copertura esistente:** il mockup 2D esiste come sezione nella voce 296 (`src/features/editor/components/` — mockup con foto sovrapposta a sfondo). Nessun 3D, nessun AR.

**Cosa serve:** solo client-side (model-viewer web component + file glTF per i modelli tridimensionali), ma serve qualcuno che **crei i modelli glTF** (shirt, tazza, packaging, poster su cavalletto) — sono asset, non codice. L'AR richiede `model-viewer` con WebXR (incluso nel component, gratuito).

**Servizio esterno:** `@google/model-viewer` — licenza Apache-2.0. Nessun piano a pagamento: è un web component che gira nel browser. I modelli glTF vanno acquistati o creati (Sketchfab: gratuito per CC0, con abbonamento per qualità).

**Stima:** 2 sessioni per l'integrazione tecnica + costo di produzione o acquisto dei modelli glTF (da 0 a centinaia di euro l'uno a seconda della qualità).

**Verdetto: SI FA DOPO.** L'integrazione tecnica è leggera (un web component), ma senza modelli glTF di qualità non si vede niente. Il collo non è il codice, sono gli asset. Serve la direzione di Marco su quali mockup servono prima.

---

### 3 · Lavoro offline

**Che cosa fa:** apri l'editor senza connessione, lavori, e quando torna la rete tutto passa al server da solo — anche se nel frattempo un collega ha fatto modifiche.

**Copertura esistente:** l'autosalvataggio esiste (`src/app/editor/[projectId]/page.tsx` — coda salvataggi con debounce e retry), ma se la rete cade il lavoro si ferma: niente editor offline, niente sincronizzazione a ritorno connessione.

**Cosa serve:** un service worker con strategia offline-first (workbox o manuale), un database locale (IndexedDB — già in uso per gli asset), e un motore di sincronizzazione CRDT che risolva le collisioni quando due persone hanno modificato lo stesso progetto offline. La parte CRDT è la più pesante: il sistema di collaborazione esistente (voce 134, sondaggio con `project_ops`) non è un CRDT — è un log sequenziale con cursore.

**Servizio esterno:** Automerge — licenza MIT, gratuito (libreria client-side). TinyBase — licenza MIT, gratuito. Nessun costo ricorrente. Fonte: github.com/automerge/automerge (MIT), tinybase.org.

**Stima:** 6–8 sessioni (service worker, migrazione dello stato a CRDT, risoluzione collisioni, prove a due sessioni offline). La stima è grossa perché il sistema di collaborazione esistente non è CRDT e la sostituzione tocca la voce 134.

**Verdetto: NON SI FA (ora).** Il costo in sessioni è il più alto del pacchetto e la dipendenza dal sistema di collaborazione (voce 134, che ha la sua roadmap) rende la stima volatile. Il lavoro offline è una funzione da prodotto maturo: si apre quando il prodotto ha utenti che lo chiedono, non prima. Il censimento voce 246 lo aveva già messo in coda lunga.

---

### 4 · Automazioni visuali a blocchi

**Che cosa fa:** colleghi dei blocchi visivi — «quando esporto un PNG, ridimensionalo anche a 1080×1080 e mettilo nella cartella Social» — senza scrivere codice, e i blocchi parlano con n8n.

**Copertura esistente:** n8n esiste come workflow esterno (voce 9, fabbrica modelli) ma non è collegato a blocchi visuali nell'editor. Nessuna UI di automazione esiste.

**Cosa serve:** client (XYFlow per il canvas a nodi, Rete.js per i collegamenti), server (endpoint che serializza il grafo e lo invia a n8n via webhook), e il workflow n8n che riceve e esegue. La UI a blocchi è la parte visibile; il collo è il vocabolario di blocchi disponibili (cosa può fare un blocco? «esporta», «ridimensiona», «aggiungi filigrana» — ogni blocco è un'API dell'editor esposta).

**Servizio esterno:** XYFlow (react-flow) — licenza MIT (free tier), Rete.js — licenza MIT. n8n — licenza fair-code (non MIT, uso interno gratuito). Fonte: xyflow.com (MIT, github.com/xyflow/xyflow), retejs.org (MIT), n8n.io/license.

**Stima:** 5–6 sessioni (UI a nodi, vocabolario blocchi, serializzazione, invio a n8n, prove). Ma è una stima per il MINIMO viable — un blocco solo (esportazione) — non per un sistema di automazione completo.

**Verdetto: NON SI FA (ora).** Il valore è alto ma il costo lo è altrettanto: ogni blocco è una feature dell'editor esposta come API, e il vocabolario cresce con il prodotto. La voce 9 (n8n) è il canale giusto per l'automazione — questa idea è l'interfaccia visiva sopra quel canale, e va fatta quando il canale ha traffico. Il censimento voce 246 lo aveva già messo in coda.

---

## LE CINQUE GIÀ NOSTRE (verifica di copertura)

### 5 · Sala approvazioni

**Che cosa fa:** il cliente guarda il lavoro, commenta e approva o chiede modifiche — senza account.

**Copertura esistente:** `src/app/(dashboard)/board/revisione/page.tsx` + `review/[token]/page.tsx` + `review-client.tsx`. La voce 268 (lettera 268) consegnò la sala con token protetto, storia delle revisioni e stati (in_review / approved / changes_requested).

**Verdetto: GIÀ COPERTA.** Nessun residuo.

---

### 6 · Generazione in serie (bulk)

**Che cosa fa:** crei un design e lo esporti in serie — un CSV di nomi diventa cento certificati personalizzati.

**Copertura esistente:** `generazione-serie-dialog.tsx` + `/api/generazione-serie` (voce 266, lettera 266): import CSV, template con campi segnaposto, esportazione in serie. La pagina `/genera-immagini` (`genera-client.tsx`) ha il flusso.

**Verdetto: GIÀ COPERTA.** Nessun residuo.

---

### 7 · Foto→logo (vectorizza)

**Che cosa fa:** trasformi un logo disegnato a mano in un file vettoriale modificabile.

**Copertura esistente:** `src/features/editor/utils` ha la vectorizza (raster→path), e `imagetracerjs` è nel censimento voce 246 come candidato per migliorarla. Il pannello Vectorizza esiste nell'editor.

**Verdetto: GIÀ COPERTA.** Il miglioramento (imagetracerjs, census voce 246 riga 3) è della tranche successiva, non di questa.

---

### 8 · Grafici

**Che cosa fa:** inserisci un grafico (barre, linee, torta) nel foglio e ne modifichi i dati: il grafico si ridisegna.

**Copertura esistente:** `src/features/editor/components/chart-sidebar.tsx` + `src/features/editor/data/chart-data.ts` (voce 139). Il grafico entra come gruppo Fabric modificabile.

**Verdetto: GIÀ COPERTA.** Nessun residuo.

---

### 9 · Documenti (Planner)

**Che cosa fa:** colleghi i documenti del Planner (preventivi, programmi) ai progetti dell'editor, con versioni e export.

**Copertura esistente:** `src/features/planner/planner-document*.ts` (1489 righe totali) + `src/app/planner/live/[slug]/page.tsx` (voce 269/265). Il sistema ha versioni, live page e export PDF.

**Verdetto: GIÀ COPERTA.** Nessun residuo.

---

## DA MONITORARE

### 10 · Lottie (animazioni)

**Che cosa fa:** aggiungi animazioni vettoriali (Lottie) al foglio — non GIF pesanti, ma animazioni leggere che si adattano a qualunque misura.

**Copertura esistente:** nessuna. Gli adesivi animati (voce 140) usano GIF o sprite, non Lottie.

**Cosa serve:** la libreria `lottie-web` (licenza MIT, gratuita) + un catalogo di animazioni con licenza verificata per ognuna. Il problema non è tecnico — è la STESSA disciplina del catalogo icone (voce 275): ogni animazione ha la sua licenza e va dichiarata.

**Servizio esterno:** LottieFiles (lottiefiles.com) — gli animati gratuiti hanno licenze varie (CC, licenze proprietarie gratuite con attribuzione). Fonte: lottiefiles.com per ogni singolo file.

**Stima:** 1 sessione per l'integrazione tecnica (lottie-web è un import), + il censimento delle licenze per un catalogo iniziale — il censimento è il lavoro vero, non il codice.

**Verdetto: SI FA DOPO.** L'integrazione tecnica è un giorno; il catalogo con licenze verificate è la parte che richiede tempo e una direzione di Marco (quanti animati, da quali fonti, con quale qualità). Da monitorare: se il catalogo icone animato (voce 140) cresce e Marco chiede Lottie, la via è pronta.

---

## RIASSUNTO

| # | Idea | Verdetto | Motivo |
|---|---|---|---|
| 1 | Archivio intelligente | **Si fa dopo** | il valore è alto ma la ricerca per significato richiede un fornitore esterno con costi: serve misura di Marco |
| 2 | Mockup 3D e AR | **Si fa dopo** | il codice è leggero ma servono modelli glTF di qualità: gli asset sono il collo, non il codice |
| 3 | Lavoro offline | **Non si fa (ora)** | 6–8 sessioni e dipendenza dal sistema di collaborazione (voce 134): la stima è volatile |
| 4 | Automazioni visuali | **Non si fa (ora)** | ogni blocco è una feature esposta come API: il vocabolario cresce col prodotto, non con questa lettera |
| 5 | Sala approvazioni | **Già coperta** (268) | nessun residuo |
| 6 | Generazione in serie | **Già coperta** (266) | nessun residuo |
| 7 | Foto→logo | **Già coperta** (vectorizza) | il miglioramento imagetracerjs è della tranche successiva |
| 8 | Grafici | **Già coperta** (139) | nessun residuo |
| 9 | Documenti Planner | **Già coperta** (269/265) | nessun residuo |
| 10 | Lottie | **Si fa dopo** | il codice è un giorno; il catalogo con licenze è la parte che richiede tempo e direzione |

**Le quattro valide diventano voci proprie quando programmate** (come scritto nella voce 273). Nessuna idea persa, nessun doppione.
