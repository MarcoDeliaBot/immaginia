# Che cosa hanno gli altri e a noi manca — analisi del 26 luglio 2026

> Richiesta di Marco: «vai in giro a vedere i cloni di Immaginia e di Canva, fai
> un controllo profondo, un'analisi critica reale».
>
> ⚠️ **Questo documento NON è la roadmap.** È il materiale su cui decidere.
> Niente entra in roadmap finché Marco non lo approva.

## Come è stata fatta, e perché la prima versione non bastava

La prima stesura leggeva **articoli sui cloni**, non i cloni. Riassumeva bene e
non aggiungeva niente che Marco non potesse trovare da sé in dieci minuti.

Questa versione va a guardare le fonti primarie: i **repository** dei cloni
open-source (via API GitHub), la **documentazione tecnica** degli SDK
commerciali, le pagine funzioni dei prodotti. E per ogni voce che sembrava
mancarci ho **cercato nel nostro codice** prima di scriverla come mancante.

Limite dichiarato: non ho usato i prodotti a pagamento dall'interno. Dove non
ho potuto verificare, lo scrivo.

---

## Il ritrovamento che conta più di ogni funzione

**OpenPolotno — il clone open-source di Polotno — è stato rimosso da GitHub il
7 luglio 2026 con una richiesta DMCA di Polotno.**

```
gh api repos/therutvikp/OpenPolotno
→ {"message":"Repository access blocked",
   "block":{"reason":"dmca","created_at":"2026-07-08T18:18:46Z"}}
```

Diciannove giorni fa. Era il progetto che tutte le liste di «alternative
open-source a Canva» citavano per primo, e oggi non esiste più.

**Perché riguarda noi.** Immaginia non è un clone di Polotno e non ne usa il
codice: siamo nati da un template pubblico (`Davronov-Alimardon/canva-clone`,
503★, licenza aperta) e da lì abbiamo scritto un prodotto diverso. Ma la
lezione è concreta e vale la pena scriverla dove non si dimentica:

· **le funzioni si possono rifare, il codice no.** Guardare cosa fa un
  concorrente e implementarlo da zero è legittimo; ricopiarne il codice o
  presentarsi come «alternativa a X» compatibile con le sue API — che è quello
  che OpenPolotno faceva, dichiarando compatibilità con template e API di
  Polotno — è ciò che attira una DMCA;
· la nostra regola scritta in `CLAUDE.md` («MIT/Apache/BSD = codice riusabile;
  GPL/AGPL/CC-NC = solo ispirazione») ci protegge già. Va tenuta.

---

## Parte 1 — Quello che NON ci manca

Metà del lavoro è già fatta, e nessuna analisi di mercato te lo dice.

| Funzione che il mercato vende come propria | Da noi |
|---|---|
| Rimozione sfondo AI | ✅ BiRefNet **in locale**, l'immagine non esce dal browser |
| Generazione immagini AI | ✅ FLUX.1-schnell, con pagina dedicata |
| Gomma magica / riempimento generativo | ✅ |
| Bacchetta magica | ✅ (26/7) — e per un giorno è esistita **senza un pulsante che la aprisse** |
| Timbro clone | ✅ (26/7) — **non distruttivo**: il ritocco va su un livello separato, con anteprima a due cerchi in tempo reale e scarto che sopravvive fra un tratto e l'altro; verificato da una prova in browser che guarda i pixel, 15 controlli (`e2e/smoke-clone-stamp.mjs`) |
| Cornici porta-foto in stile Adobe | ✅ (26/7) — contenitore vuoto, la foto si sposta dentro, il ridimensionamento **taglia e non tira** |
| Maschere vere sui livelli (B1) | ✅ (26/7) — nuova o da una forma disegnata, si modifica, si rovescia, si toglie |
| Creazione in blocco da CSV (B2) | ✅ (26/7) — pagine oppure uno zip di PNG; il lettore regge il punto e virgola di Excel italiano |
| Sottotitoli automatici | ✅ Whisper **in locale**, l'audio non esce mai |
| Modalità presentatore | ✅ |
| Grafici sul canvas · Tabelle | ✅ |
| Testo su percorso, effetti testo | ✅ |
| Ingrandimento immagine (upscale) | ✅ |
| Voce sintetica sul video | ✅ |
| Traduzione dei contenuti | ✅ |
| Ridimensiona in un altro formato | ✅ |
| Import PSD / SVG / PDF | ✅ |
| Cronologia versioni | ✅ |
| **Brand kit** (logo, colori, caratteri, contatti riusabili) | ✅ **SÌ, dal 28/7** (rel. 40) — pagina `/brand-kit` e colori nel selettore dell'editor. *Storia della riga: il 26/7 era ✅ per errore, il 27/7 corretta in ⬜ perché non esisteva davvero, il 28/7 tornata ✅ perché è stata costruita. Resta fuori il multi-brand* |
| Revisione e approvazioni con ruoli | ✅ bacheca Kanban |
| QR e codici a barre · Collage · Diagrammi | ✅ |
| Export PNG / JPG / PDF / **SVG** | ✅ |
| Ombre, curve/livelli, effetto liquify | ✅ |
| Multipagina · App installabile · Offline minimo | ✅ |
| 32 lingue di interfaccia | ✅ |

> **Correzione del 27/7 — una spunta era falsa.** «Brand kit» stava in questa
> tabella con la ✅ accanto a «Cronologia versioni», e non esiste: nessun codice,
> nessuna chiave di traduzione, niente. Trovata cercandola nel repository invece
> di fidarsi della riga. Questo documento serve a dire al futuro quali funzioni
> esistono già: **una spunta sbagliata qui è peggio di una riga mancante**, perché
> fa cancellare dalla coda un lavoro che nessuno ha fatto. E la richiesta del
> 27/7 di Marco («Per il tuo brand»: template che usano logo, colori, caratteri e
> contatti) lo dà per esistente — quindi va costruito prima, non dopo.

**E su privacy siamo davanti a tutti.** Rimozione sfondo, OCR e trascrizione
girano **nel browser**. Canva, Adobe Express e VistaCreate mandano tutto a un
server. È l'unica cosa che non possono copiarci a costo zero: per loro è il
modello di business, non una scelta tecnica.

---

## Parte 2 — Quello che manca davvero

Dodici voci, verificate nel codice. Ordinate per **quanto servono a noi**.

> ### ⚠️ STATO AGGIORNATO AL 31/7 (release 73) — leggere questo prima dell'elenco
>
> **Riverificato il 31/7.** Una riga era ancora falsa: A1 diceva «resta la GIF»,
> e la GIF è arrivata il 30/7 con la rel. 55 — cioè questo riquadro, che esiste
> **apposta** per non far riproporre il fatto, lo stava riproponendo. Corretta.
> Le tre voci ⬜ (A2 tempo reale, B6 lavagna, B7 calendario editoriale) sono
> ancora aperte davvero: le prime due aspettano il nostro server, la terza ha il
> confine dichiarato. La coda dei lavori **non** vive qui: vive in
> `scripts/check-roadmap-consistency.mjs` (`CODA_CANONICA`).
>
> **Nove voci su dodici sono state consegnate** fra il 26 e il 28 luglio. Il
> testo qui sotto è quello originale del 26/7 e **resta com'era**, perché
> l'analisi vale anche a lavoro fatto: dice *perché* una cosa serviva e quanto
> si pensava costasse, che è l'unico modo per capire dopo se la stima era buona.
> **Lo stato vero è questa tabella, non il testo sotto:** se le due cose si
> contraddicono, vale la tabella.
>
> | | Voce | Stato |
> |---|---|---|
> | **A1** | Animazioni ed export animato | ✅ **completo.** Video MP4/WebM dal 27/7 (rel. 35); la **GIF** — che questa riga ha continuato a dare per mancante fino al 31/7 — è arrivata il **30/7 con la rel. 55**, con un codificatore LZW scritto da zero e una prova che fa **ridecodificare il file al browser** |
> | **A2** | Modifica simultanea in tempo reale | ⬜ **aperta.** Confine confermato: richiede il VPS |
> | **A3** | Modalità fusione (blend mode) | ✅ **fatto 26/7** (rel. 18) — otto modalità su ventisei, ognuna col nome italiano e la riga che dice a cosa serve |
> | **A4** | Penna / curve di Bézier | ✅ **fatto 27/7** (rel. 35) |
> | **B1** | Maschere vere sui livelli | ✅ **fatto 26/7** (rel. 18-19) |
> | **B2** | Creazione in blocco da CSV | ✅ **fatto 26/7** — pagine o zip di PNG, e il punto e virgola di Excel italiano |
> | **B3** | Export WebP | ✅ **fatto 26/7** — e nel farlo è saltato fuori che «Salva JPG» scaricava un PNG rinominato |
> | **B4** | Mockup di prodotto | ✅ **fatto 27/7** (rel. 35) — i prodotti li disegniamo noi in vettoriale, così il problema della licenza sparisce invece di essere gestito |
> | **B5** | Verifica accessibilità del **design** | ✅ **fatto** — leggibilità WCAG dal 26/7, motore completo dal 28/7 (rel. 42): testo relativo al foglio, contrasto sullo sfondo vero, risoluzione, elementi fuori foglio |
> | **B6** | Lavagna collaborativa | ⬜ **aperta**, e resta legata ad A2 |
> | **B7** | Calendario editoriale | ⬜ **aperta**, col confine dichiarato (la pubblicazione automatica non è codice) |
> | **C** | Export video con WebCodecs | 🟡 **deciso diversamente** (rel. 35): né WebCodecs né ffmpeg.wasm, ma `MediaRecorder` sul flusso del canvas — zero dipendenze nuove, stessa accelerazione hardware |
>
> **Perché questo riquadro esiste.** Questo documento «dice al futuro quali
> funzioni esistono già»: è scritto qui sotto, alla riga sulla spunta sbagliata
> del Brand Kit. Lasciarlo fermo al 26/7 vuol dire che la prossima analisi
> riparte da nove lavori fatti e li ripropone come mancanti — che è esattamente
> l'errore contro cui il documento mette in guardia, al contrario.

### 🔴 A · Si nota subito

#### A1 · Animazioni ed export animato
**Chi le ha:** Canva, Adobe Express, VistaCreate, **Polotno SDK**, ex-OpenPolotno.
**Da noi:** nulla. Verificato: nessuna animazione di design, nessun export GIF.

La documentazione di Polotno descrive esattamente il modello che manca a noi:
ogni elemento ha animazioni di **entrata, uscita e ciclo**; i gruppi hanno le
proprie, composte sopra quelle dei figli; ogni pagina ha una **durata in
millisecondi**; una **timeline globale** governa la riproduzione su tutte le
pagine. Non è «aggiungere una dissolvenza»: è un modello temporale sul
documento.

Un post social animato è oggi il formato più richiesto, e siamo l'unico
strumento della lista che non lo fa.
**Costo: alto** (3–4 giornate per il modello, non 2). Nessun confine esterno.

#### A2 · Modifica simultanea in tempo reale
**Chi la ha:** Figma, **Penpot** (57.376★, open-source), Canva.
**Da noi:** nulla. Verificato: **nessun** websocket, Yjs, Liveblocks o presenza.

Penpot dimostra che si può fare in open-source, e mostra anche il costo: è un
progetto con anni di lavoro e un backend Clojure dedicato.
**Costo: alto** (1–2 settimane). **Confine reale: richiede il VPS** — su Vercel
Hobby un websocket non si tiene.

#### A3 · Modalità fusione (blend mode) nell'editor
**Chi le ha:** tutti. In Polotno «ogni elemento supporta blend mode compatibili
CSS (Multiply, Screen, Overlay, Darken, Lighten…) dal selettore di opacità».
**Da noi:** le **leggiamo** dall'import PSD, non le esponiamo. Verificato:
`globalCompositeOperation` appare solo negli importatori, mai in un pannello.

Miglior rapporto costo/resa dell'intera lista: Fabric le supporta già.
**Costo: basso** (½ giornata).

#### A4 · Strumento penna / curve di Bézier · percorsi vettoriali
**Chi lo ha:** Figma, Penpot, Inkscape, **Photopea** («Paths» come strumento di
prima classe), LidoJS.
**Da noi:** nulla. Verificato: nessun `bezier`, nessun editor di nodi.

È l'unica cosa per cui un utente deve necessariamente uscire da Immaginia.
**Costo: alto** (3–4 giornate: l'editing dei nodi è delicato).

### 🟠 B · Pesano sul lavoro

#### B1 · Maschere vere sui livelli
**Chi le ha:** Photopea, LidoJS («layering, **masking**, painting, shapes,
frames»), Figma, Penpot.
**Da noi:** usiamo `clipPath` per gli angoli arrotondati e le cornici, ma
**non c'è una maschera che l'utente possa creare e modificare**. Verificato.

È il mattone che manca sotto molte altre cose: senza maschere non ci sono
ritagli non distruttivi né livelli di regolazione.
**Costo: medio** (1–2 giornate). **Nuova rispetto alla prima analisi.**

#### B2 · Creazione in blocco da CSV
**Chi la ha:** Canva (Bulk Create + Data Autofill), Visme.
**Da noi:** «bulk» esiste solo come operazioni multiple sui progetti.
Verificato: **nessun import CSV in tutto il progetto**.

È la funzione che fa scegliere Canva alle aziende: un CSV di 200 prodotti
diventa 200 grafiche.
**Costo: medio** (1–2 giornate).

#### B3 · Export WebP
**Chi lo ha:** LidoJS lo elenca esplicitamente (PDF, PNG, JPG, **SVG, WebP**),
Photopea, tutti.
**Da noi:** esportiamo PNG, JPG, PDF, SVG. **WebP no.** Verificato.

Peso dei file inferiore del 30% a parità di qualità, ed è il formato che i siti
vogliono oggi. È quasi gratis: il canvas del browser lo produce nativamente.
**Costo: molto basso** (un'ora). **Nuova rispetto alla prima analisi.**

#### B4 · Mockup di prodotto
**Chi li ha:** Canva (dispositivi, packaging, abbigliamento), Adobe Express.
**Da noi:** la parola compare solo nella landing.

Si fa senza AI: foto di mockup, zona di destinazione, trasformazione
prospettica. Il 70% del motore c'è già.
**Costo: medio** + reperire mockup con licenza libera.

#### B5 · Verifica accessibilità del design
**Chi la ha:** Canva, Adobe Express.
**Da noi:** verifichiamo l'accessibilità **del nostro sito** (20 pagine a ogni
release), non quella dei design dell'utente.
**Costo: basso.** Si fa nella stessa giornata di A3.

#### B6 · Lavagna collaborativa
**Chi la ha:** Canva, FigJam, Miro. **Da noi:** solo adesivi.
Senza A2 serve a poco: vanno insieme o nessuna delle due.

#### B7 · Calendario editoriale e pubblicazione social
**Chi lo ha:** Canva Content Planner, Adobe Express, VistaCreate.
**Confine da dichiarare:** posso costruire calendario ed esportazione; la
**pubblicazione automatica** su Instagram/TikTok/LinkedIn richiede approvazioni
delle piattaforme e in alcuni casi società verificate. **Non è codice.**

### 🟡 C · Tecnica: come esportano video, e perché ci riguarda

**OpenVideo Editor** (1.749★, il clone CapCut/Canva più seguito) esporta MP4
**nel browser con WebCodecs e PixiJS**, «zero server rendering costs».

Noi usiamo **ffmpeg.wasm**, che funziona ed è più lento di un ordine di
grandezza — WebCodecs usa l'accelerazione hardware, ffmpeg.wasm no.

Non è una funzione mancante: è una **scelta tecnica da rivedere** quando
toccheremo A1. Se costruiamo le animazioni sopra ffmpeg.wasm ci troveremo con
un export lento proprio nel formato che il mercato chiede.
**Da valutare insieme ad A1, non prima.**

---

## Parte 3 — Ce l'hanno e consiglio di NON inseguire

| Funzione | Chi | Perché no |
|---|---|---|
| **Livelli di regolazione, canali, Puppet Warp, Smart Object** | Photopea | Photopea è un clone di Photoshop, non di Canva. Sono anni di lavoro per un utente che non è il nostro |
| **Formati RAW, AI, INDD, CDR** (Photopea ne apre 40+) | Photopea | Ogni formato è un parser da mantenere per sempre |
| **Documenti** tipo Google Docs | Canva Docs | Prodotto diverso, mercato saturo |
| **Costruttore di siti** | Canva, Wix | Concorrenza già persa; noi facciamo grafica |
| **Stampa e spedizione** | Canva Print | È logistica: fornitori, resi, assistenza |
| **Avatar parlanti / video da testo** | Canva (D-ID), HeyGen | Solo servizi a pagamento: contro la regola «solo strumenti gratuiti» |
| **Video AI 4K** | Canva Magic Media | Nessun provider gratuito lo regge |
| **Marketplace pubblico di plugin** | Canva Apps | Serve prima il pubblico |
| **CMYK e profili colore** | Affinity, Illustrator | Serve alla tipografia, non al nostro utente |

---

## Parte 4 — La mia lettura

Non ci manca *quantità*. Ci mancano **tre cose in ordine di evidenza**:

1. una che **si vede** — le animazioni;
2. una che **si sente lavorando in due** — il tempo reale;
3. una che **blocca chi disegna sul serio** — penna e maschere.

Il resto è rifinitura, e una parte è quasi gratis.

### Se scegli il minimo che si nota (una giornata)

| | Voce | Costo |
|---|---|---|
| **B3** | Export WebP | ~1 ora |
| **A3** | Blend mode nell'editor | ½ giornata |
| **B5** | Verifica contrasto sui design | ½ giornata |

Tre voci, una giornata, tutte visibili. È il pacchetto che consiglio di
attivare subito.

### Se scegli la cosa che ci manca davvero (una settimana)

**A1 animazioni + export animato**, decidendo insieme se passare a WebCodecs.
È il formato che il mercato chiede oggi e l'unica assenza che un utente nota
prima di iscriversi.

### Dopo il cutover ServerPlan

**A2 tempo reale** e, a seguire, **B6 lavagna**. Farle su Vercel Hobby
significa farle due volte.

### Quando ci sarà tempo

**B1 maschere** → poi **A4 penna Bézier**: in quest'ordine, perché le maschere
sono il mattone che sta sotto.

---

## Da decidere insieme

| # | Voce | Costo | Confine | Attivare? |
|---|---|---|---|---|
| B3 | Export WebP | ~1 ora | nessuno | ☐ |
| A3 | Blend mode nell'editor | ½ gg | nessuno | ☐ |
| B5 | Verifica contrasto design | ½ gg | nessuno | ☐ |
| B2 | Creazione in blocco da CSV | 1–2 gg | nessuno | ☐ |
| B1 | Maschere sui livelli | 1–2 gg | nessuno | ☐ |
| B4 | Mockup di prodotto | 1–2 gg | mockup con licenza libera | ☐ |
| A1 | Animazioni + export animato | 3–4 gg | valutare WebCodecs | ☐ |
| A4 | Penna / Bézier | 3–4 gg | meglio dopo B1 | ☐ |
| A2 | Modifica in tempo reale | 1–2 sett. | **dopo il VPS** | ☐ |
| B6 | Lavagna collaborativa | medio | **dipende da A2** | ☐ |
| B7 | Calendario editoriale | medio | pubblicazione **non** garantibile | ☐ |
| C | Passaggio a WebCodecs | medio | da valutare **con** A1 | ☐ |


## Parte 5 — Sono open source? (verifica del 26/7, richiesta da Marco)

**No. Nessuno degli otto.** Sono tutti prodotti commerciali a servizio (SaaS):
niente codice pubblico, niente licenza open source, niente possibilità di
installarli su un proprio server. Per la regola 7 del progetto — solo strumenti
e AI gratuiti, e codice riusabile solo se MIT/Apache/BSD — significa una cosa
sola: **si possono guardare per capire cosa manca, non si può prenderne il
codice.** Nemmeno una riga.

| Strumento | Licenza | Nota utile |
|---|---|---|
| **Visme** | proprietario, SaaS | Nessun repository pubblico |
| **Adobe Spark** | proprietario, SaaS | **Non esiste più con questo nome**: è diventato *Adobe Express* nel dicembre 2021 |
| **Design Wizard** | proprietario, SaaS | — |
| **Easil** | proprietario, SaaS | — |
| **Snappa** | proprietario, SaaS | — |
| **Crello** | proprietario, SaaS | **Non esiste più con questo nome**: acquistato da Vista (Cimpress) nel 2021, rinominato *VistaCreate* nel 2022 |
| **Stencil** | proprietario, SaaS | — |
| **PicMonkey** | proprietario, SaaS | Di Shutterstock |

Due nomi su otto sono quindi **datati**: cercare «Adobe Spark» o «Crello» oggi
porta a pagine di confronto vecchie. Vanno guardati come *Adobe Express* e
*VistaCreate*.

### Le alternative che INVECE sono open source

Se la domanda dietro la domanda è «da dove possiamo prendere codice», la
risposta non sta in quella lista. Sta qui:

| Progetto | Licenza | Cosa se ne può prendere |
|---|---|---|
| **Penpot** | MPL 2.0 | Editor vettoriale completo, pensato per il web. La licenza è **debole-copyleft**: si può usare, ma le modifiche ai suoi file vanno ripubblicate |
| **Polotno** | **non** open source | Va detto perché viene spesso scambiato per tale: è una libreria commerciale con sorgente visibile |
| **Excalidraw** | MIT | Disegno a mano libera, lavagna, esportazione |
| **tldraw** | licenza propria (non OSI) | Da guardare, non da copiare: la licenza vieta l'uso commerciale senza accordo |
| **Fabric.js** | MIT | Lo usiamo già: è il motore del nostro canvas |

**Penpot ed Excalidraw** sono gli unici due da cui si possa realmente prendere
qualcosa restando dentro le regole. E anche lì conviene prendere *idee*: il loro
modello di dati è diverso dal nostro, e un innesto costa più di una
riscrittura.

## Parte 6 — Che cosa ci manca davvero, guardando Visme (26/7)

Le due schermate mandate da Marco — Visme e un pannello di maschere pronte —
mostrano cinque cose che noi non abbiamo. Prima quelle che **abbiamo già**, per
non rifare un lavoro fatto:

· **Coppie di font** → c'è, si chiama «Stili».
· **Grafici e diagrammi** → ci sono, coi connettori.
· **Griglia di foto** → c'è, è il collage.
· **Maschere** → ci sono da ieri, ma vedi il primo punto qui sotto.

### Quello che manca

| # | Cosa | Perché conta | Costo |
|---|---|---|---|
| ~~**C1**~~ ✅ 27/7 | ~~**Libreria di maschere pronte**~~ | Abbiamo il *meccanismo* delle maschere, ma per usarlo bisogna disegnarsi la forma. Visme e Design Wizard offrono una griglia di sagome pronte — croce, anello, arco, cuore, ellisse — e si clicca. È la differenza fra una funzione che esiste e una che si usa. Le nostre nove cornici sono già metà del lavoro | **basso**, mezza giornata |
| **C2** | **Blocchi di contenuto** | «Intestazione + testo», «Invito all'azione», «Statistica». Non modelli di pagina intera: **pezzi** mezzi disegnati da lasciar cadere nel foglio. È il modo in cui Visme fa comporre una pagina a chi non sa comporre | **medio**, 1–2 giornate |
| **C3** | **I miei blocchi** | Salvare un pezzo proprio — l'intestazione con il logo, il piè di pagina coi contatti — e ritrovarlo in ogni progetto. Per chi lavora tutti i giorni vale più di mille modelli | **medio**, 1 giornata |
| ~~**C4**~~ ✅ 27/7 | ~~**Numeri e statistiche animati**~~ | Contatori, anelli di percentuale, pittogrammi. Abbiamo i grafici, che sono un'altra cosa: un grafico confronta, una statistica **dichiara**. Sono l'elemento più copiato dalle infografiche | **medio**, 1 giornata |
| ~~**C5**~~ ✅ 27/7 | ~~**Ricolorare tutto il disegno in un clic**~~ | Visme lo chiama «Theme Colors»: si cambia la tavolozza e l'intero documento la segue. Da noi si ricolora un oggetto per volta. Su un disegno da venti elementi è la differenza fra un minuto e un quarto d'ora | **medio**, 1 giornata |

### Il consiglio

**C1 per primo.** Costa mezza giornata, si appoggia a due cose consegnate ieri
(maschere e cornici) e trasforma una funzione che c'è ma non si trova in una che
si usa al primo clic. È il miglior rapporto fra costo e differenza visibile di
tutta questa lista.

Poi **C5**, che è quella che si nota di più su un lavoro vero, e infine C2+C3
insieme — sono lo stesso meccanismo guardato da due lati, e farli separati
costerebbe di più.

## Fonti primarie consultate

- OpenPolotno — rimosso: `gh api repos/therutvikp/OpenPolotno` → DMCA 8/7/2026,
  <https://github.com/github/dmca/blob/master/2026/07/2026-07-07-polotno.md>
- LidoJS, elenco funzioni — <https://github.com/lidojs/canva-clone>
- OpenVideo Editor, export MP4 con WebCodecs — <https://github.com/openvideodev/react-video-editor>
- Penpot (57.376★) — <https://github.com/penpot/penpot>
- open-design (Fabric.js + Hono, lo stack più vicino al nostro) — <https://github.com/clawnify/open-design>
- Il template da cui siamo nati — <https://github.com/Davronov-Alimardon/canva-clone>
- Polotno SDK, animazioni e blend mode — <https://polotno.com/docs/animations-and-videos>
- Photopea, strumenti e formati — <https://www.photopea.com/>
- Canva Magic Studio 2026 — <https://aitoolsdevpro.com/ai-tools/canva-magic-studio-guide/>
