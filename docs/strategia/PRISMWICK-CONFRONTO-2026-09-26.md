# PrismWick e concorrenza: fotografia dello sviluppo

26 settembre 2026 · richiesta P76 · grafico mostrato nella conversazione.

Il confronto riguarda sei aree desktop: apri/zoom, livelli, ritocco, testo, vettori, salva/esporta. Non misura una percentuale di completamento, prestazioni o affidabilità. Una funzione presente in due programmi non implica la stessa profondità.

| Programma | Stato verificato | Apri/zoom | Livelli | Ritocco | Testo | Vettori | Salva/esporta |
|---|---|---|---|---|---|---|---|
| PrismWick | Pre-alpha, banco Windows | Componenti verificati | Previsto | Previsto | Previsto | Previsto | Previsto |
| Compositor 1.3.3 | App pubblica macOS | Presente | Presente | Presente | Presente | Forme semplici | Presente, progetto .comp e JPEG |
| Photoshop desktop | App pubblica Windows/macOS | Presente | Presente | Presente | Presente | Forme e tracciati, non suite dedicata | Presente |
| Affinity attuale | App unica Windows/macOS: Pixel, Vector, Layout | Presente | Presente | Presente | Presente | Ambiente dedicato | Presente |

## Che cosa significa per PrismWick

Le basi sono reali: banco native/Flutter aperto in passato, importatore PNG RGBA8, ponte, coordinatore, geometria, widget e comandi verificati. La pagina che unisce Apri e viewport è ancora in lavorazione P75. Non sono una alpha completa già consegnata. Il primo percorso da completare resta apri → pan/zoom → esporta → riapri. I moduli futuri di Compositor registrati nella roadmap non contano come codice nostro integrato.

Snapshot: main `fd34cd0079c51c06a6778715e103604534bf45d7`, ramo GLM `0802583735f1bc46ddaff37b3982a72d24ed67a4`, candidato qualificato `5a77ab8d2a74183bca2fff3fc1cd7fe65b346da0`; tre file nuovi P75 non tracciati sono lavoro attivo, non una consegna qualificata. Nessun nuovo test/build del prodotto eseguito per questo grafico.

## Fonti e limiti

- [Stato PrismWick P75](https://github.com/MarcoDeliaBot/immaginia-foto/blob/fd34cd0079c51c06a6778715e103604534bf45d7/docs/STATO.md) e [revisione del coordinatore](https://github.com/MarcoDeliaBot/immaginia-foto/blob/fd34cd0079c51c06a6778715e103604534bf45d7/docs/revisioni/COORDINATORE-APRI-P75.md): componenti e limiti qualificati, nessuna beta pubblica.
- [Compositor alla release 1.3.3](https://github.com/robbietilton/Compositor/tree/5888be2fe2ca4c0c35aef0258a9a38a0da4894cd) e [note di rilascio](https://github.com/robbietilton/Compositor/releases/tag/v1.3.3): funzioni documentate e codice letto. Forme elementari restano modificabili; SVG viene rasterizzato. Non è stata provata l'app su Mac.
- [Adobe: funzioni desktop](https://helpx.adobe.com/ca/photoshop/web/get-set-up/learn-the-basics/compare-photoshop-web-and-desktop-features.html) e [requisiti desktop](https://helpx.adobe.com/photoshop/desktop/get-started/technical-requirements-installation/adobe-photoshop-on-desktop-technical-requirements.html): livelli, ritocco, testo, forme/tracciati, formati e piattaforme. Classificare i vettori come limitati rispetto a una suite dedicata è una valutazione del perimetro, non una misura di qualità.
- [Affinity: prodotto e FAQ correnti](https://www.affinity.studio/get-affinity): nuova app unica con Pixel/Vector/Layout, livelli, ritocco, penna/nodi/booleane e formato .af. Il nuovo iPad risulta ancora annunciato; non gli vengono attribuite le disponibilità delle vecchie app V2.

Fonti consultate dal vivo il 26/9. Per Photoshop/Affinity sono verifiche documentali, non collaudi. Il grafico non confronta velocità di sviluppo, numero di bug, qualità delle immagini o dimensioni dei team: mancano misure omogenee. Nessuna decisione di architettura o priorità viene cambiata.
