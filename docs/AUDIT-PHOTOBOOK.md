# Immaginia PhotoBook — audit tecnico e direzione di prodotto

**Data:** 13 agosto 2026
**Stato:** prima fase dell'audit completata; architettura finale non ancora scelta

## Decisione provvisoria, non architettura definitiva

`Kubimeter/Photo-Book-Binder` **non va forkato né integrato integralmente** nello
stato attuale. È un prototipo utile per studiare alcune logiche, soprattutto
imposizione tipografica, crop, doppie pagine e cache delle immagini. Queste
logiche vanno isolate, provate e, se risultano corrette, riscritte in moduli
TypeScript compatibili con Immaginia.

La scelta definitiva fra riuso, riscrittura o scarto resta subordinata ai
prototipi e alle prove di stampa. Questa conclusione non autorizza ancora né
Konva, né `pdf-lib`, né un secondo editor parallelo.

## Che cosa è stato verificato

### PhotoBookBinder

- licenza del repository: **MIT**; l'avviso di copyright e la licenza devono
  accompagnare qualsiasi porzione riutilizzata;
- manutenzione e comunità: repository molto giovane, tre commit, nessuna
  release, nessun issue/PR e nessuna prova automatica;
- architettura: HTML, CSS e un unico `app.js` da circa 1.560 righe, stato
  globale mutabile e molti gestori inline; non è una base coerente con
  React/Fabric e con le regole di Immaginia;
- dipendenza PDF: jsPDF 2.5.1 caricato da CDN; non esistono lockfile, build,
  controllo di integrità del pacchetto o test di regressione;
- formati: solo A6 imposto su A4; niente vero sistema di prodotti, copertine,
  dorso, testi, font, profili colore o prestampa professionale;
- import: l'interfaccia accetta `image/*`, senza limite di numero/peso o
  controllo dei byte reali; un file immagine non decodificabile può arrivare
  al ridimensionamento senza una guardia valida;
- memoria: fotografie originali, data URL e copie ridimensionate restano in
  memoria; il progetto JSON incorpora le immagini e può diventare enorme;
- auto-fill: distribuisce le foto in sequenza dentro layout fissi. Non valuta
  qualità, volti, nitidezza, duplicati, cronologia, salienza, ritmo o varietà;
- PDF: rasterizza le pagine e le ricomprime in JPEG; alcuni errori di
  inserimento sono ignorati. Mancano PDF/X, CMYK/ICC, preflight, testo
  vettoriale, verifica delle fonti e una prova di stampa ripetibile;
- imposizione: una controprova indipendente conferma che con i valori previsti
  di 2, 4, 6 e 8 fogli ogni pagina compare una volta. Un progetto JSON
  alterato con 3 o 5 fogli genera invece posti duplicati: il controllo
  dell'interfaccia non basta, il caricamento deve validare e migrare lo schema;
- UX: dichiaratamente desktop, non ottimizzato per telefono; nessuna base
  accessibile sufficiente per il prodotto finale.

**Logiche da studiare, non da copiare alla cieca:** imposizione delle segnature,
trasformazioni di crop, doppia pagina, cache di anteprima e serializzazione del
progetto. Prima del riuso servono invarianti, casi limite, confronto con il PDF
stampato e attribuzione MIT.

### GraphicMeat/PhotoBooks

È un riferimento funzionale forte: prima bozza intelligente, curation,
deduplicazione, disposizione generativa con punteggio, layout senza crop,
copertina/dorso/retro, safe area, bleed, preflight e geometria condivisa fra
editor ed export.

Il repository però **non contiene una licenza open source** e dichiara “All
rights reserved”. Il codice non si copia, non si porta e non si traduce:
possiamo studiare soltanto comportamenti, casi d'uso e criteri di prova. È
inoltre un'app nativa SwiftUI per macOS/iOS, non un'architettura web riusabile.

### Benchmark di prodotto

- **Printbox** è il riferimento professionale: controllo qualità in ingresso,
  organizer, template, editing di molte pagine, drag & drop e output per la
  stampa. La Smart Creation ordina e seleziona anche per data, luogo e qualità,
  poi crea una prima proposta professionale modificabile.
- **PhotoBook Worldwide** è il riferimento consumer: ingresso semplice,
  template curati, captions, sfondi e complessità tipografica nascosta.
- **Canva** resta il riferimento generale per gerarchia, progressive
  disclosure, drag & drop, microinterazioni, pulizia e qualità percepita; non è
  un modello da copiare.

## Direzione consigliata per Immaginia

1. **Core indipendente in TypeScript.** Libro, pagine, spread, foto, crop,
   template, zone sicure, bleed, dorso, regole di impaginazione e preflight non
   devono dipendere né da Fabric né dal renderer PDF.
2. **Riutilizzare React + Fabric nella prima fase.** Immaginia possiede già un
   editor Fabric maturo. Aggiungere Konva creerebbe due motori canvas, due
   modelli di selezione e due sistemi di serializzazione.
3. **Renderer PDF dietro un adapter.** Partire dall'infrastruttura jsPDF già
   presente, ma far decidere le prove di prestampa. `pdf-lib` o un renderer
   server entrano soltanto se una matrice misurata dimostra un limite reale.
4. **Una sola geometria.** Editor, anteprima e PDF devono leggere le stesse
   coordinate e gli stessi calcoli: nessuna ricostruzione “simile” in export.
5. **Prima proposta, mai foglio bianco.** Dopo il caricamento, il sistema cura
   e distribuisce le fotografie e presenta un libro già bello. L'utente parte
   da quella proposta e la personalizza.

## Fasi di lavoro verificabili

### A. Fondazioni e dati

- formati, rilegature, pagine/spread, copertina, dorso e retro;
- bleed, safe area, gutter e risoluzione minima per ogni cornice;
- import robusto con limiti, orientamento EXIF, hash, miniature e memoria
  controllata;
- progetto versionato, migrazioni e ripristino senza incorporare copie enormi
  delle immagini nel JSON.

### B. Prima proposta intelligente

- qualità, nitidezza, volti/salienza, quasi-duplicati e foto problematiche;
- gruppi temporali e, se consentito, posizione;
- selezione delle foto e ritmo narrativo;
- punteggio dei layout su crop, equilibrio, varietà, allineamenti e coerenza;
- spiegazione e possibilità di rigenerare senza perdere le correzioni manuali.

### C. Famiglie estetiche

Creare famiglie vere — **Minimal, Editorial, Wedding, Travel, Family, Baby,
Luxury, Portfolio, Scrapbook e Polaroid** — con varianti coerenti di copertina,
tipografia, griglia, spaziatura, colore e ritmo. “Una/due/tre foto” è una
configurazione tecnica, non una famiglia estetica.

### D. Editor e stampa

- drag & drop, scambio foto, crop, zoom, testo, sfondi, pagine e spread;
- avvisi leggibili per bassa risoluzione, crop rischioso e area non stampabile;
- anteprima del prodotto e proof PDF;
- PDF finale con misure, font, immagini, bleed e preflight verificati;
- campioni stampati prima di dichiarare l'export professionale.

## Criterio vincolante di chiusura

Un lavoro importante di Immaginia non è concluso soltanto perché compila o
perché il percorso felice funziona. Prima della chiusura si verificano:

1. funzionamento;
2. semplicità;
3. intuitività;
4. qualità estetica;
5. naturalezza del drag & drop;
6. gerarchia visiva;
7. assenza di complessità inutile;
8. qualità percepita premium;
9. coerenza con Immaginia;
10. confronto visivo dignitoso con prodotti come Canva;
11. comprensibilità per una persona comune;
12. prima impressione positiva.

Se è potente ma mediocre da vedere o faticoso da capire, resta **parziale**.

## Decisioni ancora aperte

- prodotti/formati iniziali e partner di stampa;
- livello di collaborazione e cloud della prima versione;
- soglie di qualità e prestazioni, da fissare dopo un benchmark ripetibile;
- renderer PDF definitivo, deciso dalle prove e non dalla preferenza tecnica;
- ricorso a designer, componenti o servizi esterni: da proporre con costo,
  licenza, sostituibilità e beneficio misurabile.

## Fonti esaminate

- <https://github.com/Kubimeter/Photo-Book-Binder>
- <https://www.getprintbox.com/features/photobook-software>
- <https://www.getprintbox.com/key-features/editors/smart>
- <https://www.photobookworldwide.com/photobook-designer>
- <https://github.com/GraphicMeat/PhotoBooks>
- <https://konvajs.org/docs/react/>
- <https://pdf-lib.js.org/>
