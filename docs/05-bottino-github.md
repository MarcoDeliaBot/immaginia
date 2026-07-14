# Il bottino GitHub — Analisi degli 8 link e nuove scoperte

*Documento 5 · 14/07/2026 · Verifica dei link segnalati da Marco + ciò che ne è emerso*

## Le due pepite d'oro (le scoperte più importanti dall'inizio del progetto)

Dal topic `design-editor` sono emersi due progetti che erano sfuggiti a TUTTE le analisi precedenti (mia e quelle esterne):

### vue-fabric-editor — 7.900 ★, MIT, attivamente mantenuto
Il più grande editor grafico open source basato su Fabric.js in circolazione. Ha già risolto problemi che noi avremmo affrontato tra mesi: **importazione PSD** (i file di Photoshop!), architettura a **plugin**, gradienti, font personalizzati, ritaglio, righelli e guide, gestione livelli, undo/redo, QR code, export PNG/SVG/JSON. È in Vue e noi siamo su React, quindi non si forka — ma la logica Fabric.js è identica al 90%: si **traducono i moduli**, uno per uno, a partire dal parser PSD e dal sistema plugin. La sua architettura a plugin è anche il modello per il nostro futuro marketplace di estensioni.

### yft-design — 1.600 ★, MIT, attivo
Vue3 + Fabric.js, interfaccia bellissima (il riferimento estetico open source che cercavamo), import/export **PDF, PSD e SVG**, filtri, ritaglio, multi-selezione, scorciatoie da tastiera. Stessa strategia: miniera di tecniche, non fork.

**Impatto sulla roadmap:** l'import PSD/PDF passa da "sogno lontano" a "fattibile in Tappa 2 traducendo codice MIT esistente". Nessun clone di Canva open ce l'ha: sarebbe un differenziatore enorme (chi migra da Photoshop porta con sé i suoi file).

Menzioni: **suika** (966★, editor stile Figma su canvas puro — riferimento per l'architettura di rendering), **Webster** (107★, stack Konva+NestJS — riferimento backend).

## I due starter kit ufficiali di Canva — il progetto della loro casa

- [canva-apps-sdk-starter-kit](https://github.com/canva-sdks/canva-apps-sdk-starter-kit) (288★) e [canva-connect-api-starter-kit](https://github.com/canva-sdks/canva-connect-api-starter-kit) (218★, **MIT**, con specifiche **OpenAPI** complete).

Non servono a clonare Canva — servono a costruire app SOPRA Canva. Ma il furto intelligente è triplo:
1. **La specifica OpenAPI del Connect API è il progetto architetturale, gratis, di come si disegna l'API pubblica di un design tool maturo**: autenticazione, gestione asset, brand template, lettura/scrittura dei design. Quando faremo l'API di Immaginia (Tappa 3), si parte copiando questa struttura, non da un foglio bianco.
2. **L'Apps SDK mostra il contratto plugin↔editor** (elementi, font, overlay di editing): il modello per il nostro sistema di estensioni, insieme all'architettura plugin di vue-fabric-editor.
3. **Canale strategico**: un giorno Immaginia può pubblicare una propria app dentro il marketplace di Canva (es. "importa in Immaginia") — pescare utenti direttamente in casa loro, legalmente.

## Le due discussioni GitHub — un buco di mercato confermato

Le discussioni [#54112](https://github.com/orgs/community/discussions/54112) e [#28136](https://github.com/orgs/community/discussions/28136) documentano che **Canva Pro è stato RIMOSSO dal GitHub Student Developer Pack**: studenti delusi, accessi revocati prima del previsto, supporto che rimbalza le colpe tra GitHub e Canva. Il furto qui è strategico: **c'è una massa di studenti nel mondo che vuole un design tool pro gratuito e non ce l'ha più.**

Azioni per Immaginia: (1) **piano Education gratuito** (Pro gratis con email universitaria — costo quasi zero per noi, fedeltà altissima: gli studenti di oggi sono i professionisti di domani); (2) quando il prodotto sarà maturo, **candidarsi al Student Developer Pack** — il canale di acquisizione che Canva ha abbandonato.

## GitHub Education Pack — bonus operativo

Il [pack](https://education.github.com/pack) regala agli studenti crediti veri (domini Namecheap, hosting DigitalOcean/Heroku, ecc.). Se hai titolo per accedervi (iscrizione a un corso di studi), sono centinaia di euro di infrastruttura gratis per Immaginia. Altrimenti esiste **GitHub for Startups** e i programmi startup di DigitalOcean/Vercel/Cloudflare — da candidarsi al momento del lancio.

## ⚠️ Le trappole — da cui NON rubare

- **Topic `canva-pro`**: analizzati i 20 repository — 16 sono spam: account craccati, "Canva Pro gratis a vita", installer sospetti ("Canva-Pro-Desktop-Installer" e simili sono i classici vettori di **malware**). Non scaricare MAI nulla da lì, nemmeno per curiosità. Niente di utile al progetto.
- **Topic `canva` (filtro CSS)**: quasi solo landing page clonate ed esercizi HTML/CSS — nulla di sostanzioso oltre a ciò che avevamo già catalogato.

## Aggiornamenti alla roadmap derivanti da questo documento

| Novità | Fonte | Tappa |
|---|---|---|
| Import PSD (traduzione moduli MIT da vue-fabric-editor) | vue-fabric-editor | 2 |
| Import PDF/SVG come progetti modificabili | yft-design | 2 |
| Architettura a plugin dell'editor | vue-fabric-editor + Apps SDK | 2–3 |
| API pubblica modellata su spec OpenAPI collaudata | Connect API kit | 3 |
| Piano Education gratuito | Discussioni GitHub | 1 (facile, alto ritorno) |
| Candidatura Student Pack + programmi startup | Education pack | 3 / al lancio |
| App-ponte dentro il marketplace Canva | Apps SDK | 3+ |

## Aggiornamento 14/07 — OpenCut: la base VIDEO ufficiale

Segnalato da Marco: [opencut-app/opencut](https://github.com/opencut-app/opencut) — verificato:

- **Licenza MIT** ✅ (usabile per prodotto commerciale)
- **50.500 ★**, attivissimo (v0.3.0, aprile 2026, ~1.560 commit)
- **Stack identico al nostro**: Next.js + TypeScript (+ Rust/WGSL per il rendering pesante)
- Editor video **web** (gira anche a localhost:3000, come noi), desktop e mobile
- Posizionamento: alternativa open a **CapCut** ("le funzioni base di CapCut sono ora a pagamento")

**Decisione:** OpenCut diventa la base video di Immaginia. Sostituisce il piano "WebCodecs + ffmpeg.wasm da zero" (doc 02, §4-bis riga Video). Essendo lo stesso stack, l'integrazione futura è naturale: o come modulo/route dedicata, o traducendone i pezzi chiave.

**Quando:** resta **Tappa 3** (post-1.0). Non si tocca ora — la disciplina della roadmap è ciò che tiene vivo il progetto (vedi pre-mortem, doc 06, causa di morte #1: "morta di larghezza"). Ma la ricerca è chiusa: alla Tappa 3 si parte da qui.

## Aggiornamento 14/07 — Strumento QR (multi-stile, l'utente sceglie)

Decisione: Immaginia avrà uno **strumento QR con selettore di stili** — chi crea il QR sceglie il look (come i template). Non un QR fisso.

**Motore (tecnologia, scelta da noi):**
- **qr-code-styling** ([kozakdenys](https://github.com/kozakdenys/qr-code-styling), MIT, 2.9k★) — base principale. Punti tondi/quadri, gradienti, logo al centro, sfondi. Gira nel browser (SVG/canvas), si integra con Fabric.js. 8 stili campione già validati nella palette Immaginia.
- **react-qrbtf** ([CPunisher](https://github.com/CPunisher/react-qrbtf), **MIT**) — aggiunge gli stili artistici parametrici di QRBTF. Legalmente usabile.

**⚠️ Trappola licenza — NON usare il codice di latentcat/qrbtf** (app completa dietro qrbtf.com): è **GPL-3.0**, renderebbe GPL tutto il nostro prodotto. Solo ispirazione, come GIMP. La parte "AI QR" la replicheremo per conto nostro via Replicate/ControlNet in Tappa 3.

**Piano:** strumento QR nella sidebar editor → URL/testo, scelta tra ≥8 stili (qr-code-styling) + stili QRBTF (react-qrbtf), colori/logo personalizzabili, QR come oggetto sul canvas. Quick win di Tappa 1.

## Aggiornamento 14/07 — Provider AI: gratis per partire (HF + OpenRouter)

Strategia AI a costo zero per il lancio, verificata:
- **Hugging Face** → AI delle **immagini**: rimozione sfondo (rembg/BiRefNet), generazione (FLUX), upscaling, inpainting. Free tier rate-limited, $0.
- **OpenRouter** → AI del **testo/LLM**: caption, titoli, "testo→layout", chat-to-design. 28+ modelli `:free` (DeepSeek R1, Llama 3.3, Gemini Flash), **API key senza carta**, 50 req/giorno (1.000 dopo top-up una tantum di 10$), 20 req/min.
- **Replicate** → in panchina: opzione per qualità/volumi maggiori quando ci sono utenti paganti (pay-per-use, richiede carta).

Onestà sui limiti: i free tier sono rate-limited (ok per lancio/test a basso volume). Si scala pagando solo quando servono i volumi. **Per andare online: 0€, nessuna carta.**

## Regola vincolante — OpenRouter SOLO modelli gratuiti
Richiesta esplicita di Marco (14/07): usare **esclusivamente** modelli OpenRouter `:free`.
- Nessuna carta sul conto OpenRouter → addebito impossibile per costruzione.
- Il codice, quando cablato, userà solo model id con suffisso `:free` (es. `meta-llama/llama-3.3-70b-instruct:free`, `deepseek/deepseek-r1:free`, `google/gemini-2.0-flash-exp:free`).
- Flag `OPENROUTER_FREE_ONLY=true` come promemoria/guardia in configurazione.

## Modelli OpenRouter free scelti (14/07)
Marco: "usa questi" (lista free su OpenRouter — tutti TEXT; Image 0 → immagini restano su Hugging Face).
- **Preferiti**: Google Gemma 4 31B `:free`, NVIDIA Nemotron 3 Ultra `:free` (1M contesto), buoni per l'italiano.
- **Fallback automatico** su altri `:free` (Hy3, Poolside Laguna, Gemma 4 26B…) se uno è rate-limited/down; la lista free cambia ogni mese, quindi il codice ordina per preferenza e ripiega.
- Vincolo assoluto: solo id con suffisso `:free`, nessuna carta sul conto → addebito impossibile.
