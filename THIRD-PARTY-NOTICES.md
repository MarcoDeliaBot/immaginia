# Third-party notices

## Davronov-Alimardon/canva-clone (Apache License 2.0)

I template built-in "Flash Sale", "Car Sale", "Travel" e "Coming Soon"
(`src/features/editor/data/templates/davronov-*.json` e relative anteprime
`public/templates/davronov-*.png`) derivano dai file `public/*.json` del
progetto open source:

- Repository: https://github.com/Davronov-Alimardon/canva-clone
- Copyright: Davronov Alimardon e contributori
- Licenza: Apache License 2.0 — http://www.apache.org/licenses/LICENSE-2.0

Modifiche apportate (17/7/2026): nel template "Car Sale" l'immagine di
sfondo, hostata su un bucket UploadThing privato dell'autore originale, è
stata sostituita con una cornice porta-foto nativa di Immaginia; alle
immagini remote è garantito `crossOrigin: "anonymous"`. I file JSON sono
serviti nel bundle dell'applicazione senza ulteriori modifiche.

Come richiesto dalla licenza, una copia integrale del testo Apache 2.0 è
disponibile all'indirizzo sopra; questo avviso adempie all'obbligo di
attribuzione e di indicazione delle modifiche (§4).

## ag-psd 31.0.2 (MIT)

L'importazione locale dei documenti Photoshop usa `ag-psd`, caricato nel
browser soltanto quando viene scelto un file PSD.

- Repository: https://github.com/Agamnentzar/ag-psd
- Copyright: Agamnentzar e contributori
- Licenza: MIT — il testo integrale è incluso in `node_modules/ag-psd/LICENSE`
- Dipendenze runtime transitive: `base64-js` (MIT) e `pako` (MIT/Zlib)

Immaginia non incorpora codice da vue-fabric-editor: quel progetto ha fornito
soltanto l'idea di prodotto. Il parser `ag-psd` viene usato tramite la sua API
pubblica; validazione di sicurezza, conversione in oggetti Fabric, UX e test
sono implementazioni originali di Immaginia.

## JsBarcode 3.12.3 (MIT)

Il generatore locale di codici a barre vettoriali usa `jsbarcode`, caricato
nel browser soltanto quando viene aperta la scheda Barcode.

- Repository: https://github.com/lindell/JsBarcode
- Copyright: Johan Lindell e contributori
- Licenza: MIT — il testo integrale è incluso in
  `node_modules/jsbarcode/MIT-LICENSE.txt`

La libreria non effettua chiamate di rete: Immaginia genera un elemento SVG
nel browser e lo converte in oggetti Fabric modificabili.

## Model Context Protocol TypeScript SDK 1.29.0 (MIT)

Il server MCP locale usa l’SDK TypeScript ufficiale del Model Context Protocol
per il trasporto `stdio`, la negoziazione del protocollo e la validazione degli
strumenti.

- Repository: https://github.com/modelcontextprotocol/typescript-sdk
- Copyright: Anthropic, PBC e contributori
- Licenza: MIT — il testo integrale è incluso in
  `node_modules/@modelcontextprotocol/sdk/LICENSE`

Il PAT Immaginia non viene gestito dall’SDK: resta una credenziale applicativa
locale usata dal bridge soltanto verso l’API HTTPS di Immaginia.

---

# Studio Video — inventario delle fonti (28/7/2026)

Questa sezione esiste **prima** che venga copiata la prima riga di codice
esterno nello Studio Video, non dopo. È la Fase 7 della richiesta di Marco del
28/7: «Crea un inventario delle parti eventualmente riutilizzate».

Ogni voce è verificata leggendo il file `LICENSE` del repository di origine
tramite l'API di GitHub, non il README: la riga di copyright riportata è quella
letterale. Per i due progetti Apache-2.0 è stato verificato che **non
esistano file `NOTICE`** da propagare — se un giorno comparissero, andrebbero
inclusi qui.

**Regola di ingaggio.** Immaginia è Apache-2.0. Sono riusabili MIT, Apache-2.0,
BSD e ISC citando l'attribuzione. GPL e AGPL sono ammesse **soltanto come
studio del comportamento**: nessuna riga copiata, nessuna dipendenza.

## Stato: nessun codice ancora importato

Alla data di questa voce **nessuna riga di questi progetti è dentro
Immaginia**. La tabella elenca ciò che è stato analizzato e ciò che è stato
autorizzato a essere copiato, con il file di destinazione previsto. Ogni volta
che una porzione entra davvero, la sua riga passa da «previsto» a «importato»
e il file di destinazione riceve un'intestazione di provenienza.

| Origine | Licenza | Copyright letterale | Cosa | Destinazione prevista | Stato |
|---|---|---|---|---|---|
| [OpenCut-AI](https://github.com/Ekaanth/OpenCut-AI) | MIT | `Copyright 2025 OpenCut-AI` | 20 shader di transizione WebGL (`apps/web/src/lib/transitions/shaders/*.frag.glsl`) | `src/features/video/transitions/` | previsto |
| [OpenCut-AI](https://github.com/Ekaanth/OpenCut-AI) | MIT | `Copyright 2025 OpenCut-AI` | 15 effetti WebGL, chroma key incluso (`apps/web/src/lib/effects/definitions/`) | `src/features/video/effects/` | previsto |
| [OpenCut-AI](https://github.com/Ekaanth/OpenCut-AI) | MIT | `Copyright 2025 OpenCut-AI` | Scene detection per istogramma (`apps/web/src/lib/scene-detection/frame-differ.ts`, 63 righe) | `src/features/video/scene-detect.ts` | previsto |
| [OpenCut-AI](https://github.com/Ekaanth/OpenCut-AI) | MIT | `Copyright 2025 OpenCut-AI` | Dati puri: template social, preset di export, stili sottotitolo | `src/features/video/presets/` | previsto |
| [OpenCut Classic](https://github.com/opencut-app/opencut-classic) | MIT | `Copyright 2025-2026 OpenCut` | Motore di snapping a sorgenti pluggabili (`apps/web/src/timeline/snapping/`) | `src/features/video/timeline-model.ts` | previsto |
| [OpenCut Classic](https://github.com/opencut-app/opencut-classic) | MIT | `Copyright 2025-2026 OpenCut` | Risoluzione del posizionamento delle clip (`apps/web/src/timeline/placement/`) | `src/features/video/placement.ts` | previsto |
| [manim](https://github.com/3b1b/manim) | MIT | `Copyright (c) 2020-2023 3Blue1Brown LLC` | Funzioni di easing, `squish_rate_func`, `lag_ratio` (`manimlib/utils/rate_functions.py`) — portate da Python a TypeScript | `src/features/video/easing.ts` | previsto |
| [MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo) | MIT | `Copyright (c) 2024 Harry` | Limiti di titolo/descrizione/hashtag per piattaforma (`app/services/llm.py:698-703`) | `src/features/video/presets/social.ts` | previsto |
| [VideoLingo](https://github.com/Huanshere/VideoLingo) | Apache-2.0 | (testo Apache standard, nessun copyright personalizzato, nessun `NOTICE`) | Prompt per sottotitoli e traduzione (`core/prompts.py`) | rimandato: serve prima la trascrizione | previsto |

## Studiati e SCARTATI, con il motivo

Elencati perché la prossima analisi non li riproponga.

- **[OpenCut](https://github.com/opencut-app/opencut) (MIT)** — la riscrittura.
  7.027 righe, **zero file contenenti «timeline» o «renderer»**: è boilerplate
  shadcn/ui più uno stub di API. Nulla da riusare oggi. Vale come riferimento
  di architettura futura (Editor API, plugin, headless).
- **`opencut-wasm`** — il compositor di OpenCut Classic è Rust/wgpu compilato
  in WebAssembly: 3,15 MB non compressi, **nessun fallback canvas-2D**, da un
  repository archiviato. E degrada in silenzio: senza GPU gli effetti non
  applicano nulla e non lo dicono. Scartato come dipendenza.
- **[video.js](https://github.com/videojs/video.js) (Apache-2.0)** —
  intersezione vuota con ciò che manca allo Studio Video: nessun canvas,
  nessun WebCodecs, nessuna codifica. Il codice che sembrava fornire il
  trascinamento (`slider.js`) contiene un `handleMouseMove(event) {}` **vuoto**.
  Per mostrare l'MP4 esportato basta `<video controls>`.
- **[yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense)** — la licenza è
  permissiva, il problema è l'**uso**: incorporare il download da YouTube o
  Instagram in un prodotto commerciale espone a una responsabilità che un
  programma anonimo da riga di comando non ha. Richiede inoltre un processo
  Python persistente, incompatibile con i tempi di esecuzione di Vercel.
- **[Immich](https://github.com/immich-app/immich) (AGPL-3.0)** — la
  **clausola 13** dell'AGPL fa scattare l'obbligo di rilasciare il derivato
  sotto AGPL per il solo fatto di esporre il servizio in rete. Incompatibile
  con Immaginia. Studio del comportamento consentito, codice no.
- **[VideoCaptioner](https://github.com/WEIFENG2333/VideoCaptioner)** e
  **[VideoLingo](https://github.com/Huanshere/VideoLingo)** come sistemi —
  applicazioni Python con GPU. Si prendono i prompt, non l'architettura.
- **Lo strato AI di [OpenCut-AI](https://github.com/Ekaanth/OpenCut-AI)** —
  otto container Python, Ollama, Postgres, Redis; il loro README stima
  150-250 $/mese. Incompatibile con il vincolo di costo zero. Nel merito, la
  verifica ha trovato che diverse funzioni dichiarate non esistono.
- **L'architettura di [manim](https://github.com/3b1b/manim)** — `.animate`
  intercetta chiamate a metodi su una copia profonda: non è serializzabile e
  **non consente il seek**, perché lo stato all'istante `t` si ottiene solo
  rieseguendo tutto da capo. Immaginia ha una testina che l'utente trascina e
  le serve una funzione pura `tempo → fotogramma`: copiare quel modello
  romperebbe la timeline. Si prende soltanto la matematica del tempo.

## Asset che NON vanno copiati, anche da progetti MIT

La licenza MIT di un repository copre il **codice**, non necessariamente ciò
che il repository contiene.

- `MoneyPrinterTurbo/resource/songs/*.mp3` — il README dichiara che provengono
  da video YouTube. La licenza MIT non le copre.
- `MoneyPrinterTurbo/resource/fonts/` — Microsoft YaHei e Apple STHeiti: font
  proprietari, redistribuzione a rischio.

## Iconify API (icone in streaming, censimento bucket 1 — 28/8/2026; allegato OFL voce 251 — 29/8/2026)

Il pannello Elementi cerca icone supplementari tramite l'API pubblica di
Iconify (https://api.iconify.design). La ricerca e l'inserimento sono limitati
a una lista chiusa di collezioni con licenza aperta (MIT, Apache-2.0, CC0-1.0,
ISC, Unlicense) più un allegato di sette collezioni OFL-1.1 (picon, Font Awesome 4,
Elusive Icons, Material Design Light, Weather Icons, Map Icons, Academicons), mantenuta con token SPDX in
`src/features/editor/utils/icone-iconify.ts`; collezioni con licenze copy-left (CC-BY-SA, GPL), non commerciali (CC-BY-NC) o senza
licenza dichiarata sono escluse a monte. Per le collezioni OFL-1.1: la licenza copre il
software del font di origine; le sezioni 1-2 dell'OFL escludono espressamente dall'ambito
della licenza i documenti creati usando il font, quindi le immagini esportate dagli utenti
di Immaginia non ereditano obblighi di attribuzione o ricomposizione — l'attribuzione verso
le collezioni resta dichiarata in questa pagina e nel pannello. Ogni icona inserita in un progetto
arriva in forma SVG originale, e l'oggetto conserva nel titolo prefisso, nome
della collezione e token SPDX. Le icone restano coperte dalle rispettive
licenze delle collezioni, consultabili su
https://api.iconify.design/collections; per i token SPDX della distribuzione
vale quanto sopra, senza accorpamenti tra licenze omonime.
