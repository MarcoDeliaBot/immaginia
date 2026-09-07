# PROPOSTA VOCE 72 — la fustella 3D si progetta e si stampa (tranche 0: misura, non costruisce)

*Gemello 1, 6/9/2026 — documento di sola lettura per la revisione. Zero codice di funzione, come da lettera. Unico contenuto del ramo `claude/308-fustella-3d`.*

## 1. LA VERIFICA SUGLI 8 FILE (punto 1) — estranei alla fustella, confermato

Ho letto (sola lettura) i punti esatti dove `mesh|glb|to-3d` matchano:

| File | Che cosa c'è davvero |
|---|---|
| `types.ts:358`, `properties-panel.tsx:79,567`, `editor-text-tools.ts:91-92`, `text-effects.ts:108-110` | `TextMesh` = `"bombata" \| "prospettiva"` (voce 62, 8/8): la DEFORMAZIONE VISIVA del testo («rilievo», etichetta «3D») — un effetto del pannello carattere, non un modello 3D |
| `serialization-keys.ts:41` | la chiave di serializzazione di quella stessa mesh di testo («mesh, voce 62») |
| `anteprime-effetti.ts`, `gruppo-aspetto.tsx`, `property-sections.tsx` | zero occorrenze dirette: matchavano solo per import/transito dei file sopra |

`glb` e `to-3d`: **zero occorrenze in tutto `src/`**. La sonda della lettera era giusta: sono effetti di testo, nessuno dei tocchi.

⚠️ **Scoperta da dichiarare al Cervello**: il criterio `voce-72.mjs` eseguito oggi esce **VERDE, ma è un verde falso** — il suo grep trova «fustella» solo in `src/app/(marketing)/roadmap/contenuti.ts` e `lavori-testi.json`, cioè nei **testi della roadmap pubblica** (che vive dentro `src/`), non in codice. Il criterio esclude `src/lib/i18n/` ma non la roadmap marketing. Nessun codice della fustella esiste; il filtro del criterio andrebbe esteso (decide chi ha il criterio in carico — io non tocco `criteri/`).

## 2. IL MODELLO fal.ai (punto 2)

Nel catalogo fal.ai **non esiste un modello per fustelle/dieline**: la categoria image-to-3D contiene generatori di mesh generiche. Un modello dedicato al taglio non c'è; quello che c'è basta per il primo passo (foto → mesh GLB). Candidati, con prezzo e fonte:

| Modello | Prezzo | Output | Note |
|---|---|---|---|
| **`fal-ai/trellis`** (raccomandato) | **$0,02/generazione** | mesh + **GLB** («Export to GLB format for universal compatibility»), `model_mesh` nello schema | tag «Commercial use»; input `image_url` (JPG/PNG/WebP…) — [fal.ai/models/fal-ai/trellis](https://fal.ai/models/fal-ai/trellis) |
| `fal-ai/hunyuan3d/v2` | $0,16 mesh bianca / $0,48 con texture | **GLB** (`white_mesh.glb`) | tag «Commercial use»; parametri fine (octree 1–1024, steps, guidance) — [fal.ai/models/fal-ai/hunyuan3d/v2](https://fal.ai/models/fal-ai/hunyuan3d/v2) |
| `fal-ai/tripo` (Tripo3D) | $0,05 | GLB | l'alternativa veloce citata dal confronto fal |

Licenza: entrambe le pagine marcano **«Commercial use»** permesso **attraverso fal** (la licenza del modello a monte, TRELLIS MIT / Hunyuan3D Tencent, va rispettata per i pattern di uso — fal la media). Fonte: le due pagine modello citate.

**Raccomandazione**: `fal-ai/trellis` come primo modello (il più economico di 8× rispetto a Hunyuan v2 a pari GLB; qualità state-of-the-art sui benchmark del catalogo), con la costante modello isolata in `fal-client.ts` come già si fa per outpaint/segmenta — cambiarla dopo costa una riga.

## 3. LA PROPOSTA (punto 3)

### La rotta: `POST /api/fustella-3d` — il calco di `segmenta.ts`

Stessa forma, stessa sequenza di cancelli (che in `segmenta.ts` sono già tutti e sono già provati):

1. `verifyAuth` → `hasPro` (la decisione «solo Pro» di Marco del 4/9 per segmenta si estende qui: la fustella è un'operazione da laboratorio, non da galleria);
2. tetto globale 162 + quota del mese 119 con un `OperazioneAi` nuovo (es. `"fustella-3d"`, il costo fal è basso: $0,02 — il numero del pannello admin si aggiusta senza codice);
3. rate limit a raffica + `bodyLimit` 16 MB, input `image` (data URL, ≤15 MB — fal.run accetta data URI in `image_url`, è già ciò che fa segmenta);
4. chiamata via `fal-client.ts` con costante `FAL_FUSTELLA_MODEL = "fal-ai/trellis"` e una `fustellaConFal` sottile come `segmentaConFal` (131 righe in tutto il client, il calco è pronto).

### Formato di output: GLB, scaricato — non archiviato

fal.run risponde con un URL del file **ospitato a tempo**; il primo giro **non** aggiunge storage: la rotta riporta l'URL e il client offre **scarica il GLB** (e anteprima con `<model-viewer>`/three in un pannello successivo). Mettere il GLB nel progetto (asset persistente) è un secondo passo che tocca lo storage, e va deciso lì.

### Il DXF (e lo STL): FUORI dal primo giro — e in parte non serve l'AI affatto

Da dichiarare nero su bianco, perché la voce si chiama «si progetta e si stampa»:

- **Stampa 3D**: chi stampa usa uno **STL**, non un GLB. La conversione GLB→STL è deterministica e si può fare lato client (stessa geometria, senza texture) — proposta come **tranche 2** (poco lavoro, zero costi fal).
- **Fustella da taglio (taglio laser/plotter)**: il **DXF** non viene da un modello AI. Una fustella vera è il **contorno vettoriale** della sagoma: si estrae dalla foto con una silhouette → tracciamento vettoriale, che è una pipeline **locale e deterministica** (nessun costo fal, niente NVIDIA). È un modulo puro candidabile a voce propria o alla 269 — e non va finto dentro il giro 3D.

**Quindi il primo giro è: foto → GLB (visualizza/scarica), rotta col calco di segmenta, $0,02 a generazione.** STL e DXF dichiarati come passi seguenti, ognuno suo.

### Stima

| Pezzo | Costo |
|---|---|
| Rotta + client fal + cancelli (calco segmenta) | 1–1,5 g |
| Pannello minimo (upload/anteprima/scarica GLB) | 1 g |
| STL client-side (tranche 2) | 0,5 g |

*Zero righe di codice di funzione sono state scritte in questo giro, come da lettera. `fal-client.ts` letto, non toccato.*
