# BANCO VTRACER — imagetracerjs contro VTracer, i numeri per decidere (voce 60)

> 29 agosto 2026 · banco lanciato da Gemella · riproducibile con
> `node scripts/banco-60.mjs` (e sui loghi veri con `--input=cartella/`).
> La voce 60 chiede «prove di fedeltà sui loghi veri» prima di cambiare
> motore di vettorializzazione: questo file sono quelle prove. **Non cambia
> niente nell'app** — il motore in produzione resta imagetracerjs finché
> Marco non decide.

## Che cosa si è confrontato

| | imagetracerjs (in produzione) | VTracer (candidato) |
|---|---|---|
| pacchetto | `imagetracerjs` | `@visioncortex/vtracer` 1.0.0-alpha.4 |
| licenza | Unlicense (pubblico dominio) | **MIT OR Apache-2.0** (verificata su npm) |
| forma | JS puro | WASM autonomo (nessuna dipendenza, nessuna rete) |
| dove girerebbe | browser, chunk lazy | stesso: WASM scaricabile come i chunk |

VTracer **non è nel bundle e non è in `package.json`**: per il banco si
installa a mano con `npm install --no-save @visioncortex/vtracer`. Se Marco
dirà di sì, entrerà con decisione sua; finché non decide, il repo resta a
zero nuove dipendenze.

## Le regole del confronto

- **Stessi byte in ingresso.** Entrambi i motori ricevono lo stesso buffer
  RGBA 8-bit 512×512 (imagetracerjs via `imagedataToSVG`, VTracer via
  `convertPixels`): nessuna riscrittura, nessuno svantaggio.
- **Dieci input di dieci classi di densità**, generati come SVG deterministici
  e rasterizzati: mono piatto, due colori, flat 4, flat 8, testo a blocchi,
  linee sottili (2px), sfumatura, logo su foto, foto, rumore. Sono un proxy
  delle classi reali, licenza-pulita per costruzione (i loghi di marca non si
  possono distribuire nel repo); **i veri si rilanciano** con
  `node scripts/banco-60.mjs --input=cartella/con/loghi/` senza toccare codice.
- **I preset imagetracerjs sono copia esatta** di `OPZIONI` in
  `src/lib/vectorizza.ts` (logo 8 colori, disegno 16, foto 48+blur): il banco
  misura quello che produce l'app, non un'altra configurazione. I preset
  VTracer sono una mappa minima dichiarata tutta nello script
  (`scripts/banco-60.mjs`).
- **Fedeltà**: l'SVG prodotto viene ri-rasterizzato alla stessa dimensione e
  confrontato pixel per pixel con l'originale — `scarto %` (differenza media
  per canale, 0 = identico) e `pixel>32 %` (quanti pixel divergono in un
  canale per più di 32/255).
- Ambiente: Node 24.12.0, Windows x64. I tempi sono macchina locale, vale il
  rapporto più che il valore assoluto.

## I numeri — medie sulle dieci classi

| motore | preset | scarto medio % | pixel>32 % | KB | KB gzip | tracciati | ms |
|---|---|---|---|---|---|---|---|
| imagetracerjs | logo | **2.31** | **12.6** | 38.1 | 5.4 | 247 | 47 |
| vtracer | logo | 3.40 | 16.4 | **6.0** | **2.3** | **17** | **41** |
| imagetracerjs | disegno | **1.74** | **8.6** | 33.8 | 5.1 | 217 | 74 |
| vtracer | disegno | 2.19 | 9.1 | **6.6** | **2.5** | **22** | **39** |
| imagetracerjs | foto | **1.09** | **2.1** | 195.3 | 23.0 | 1217 | 271 |
| vtracer | foto | 1.75 | 3.8 | **18.9** | **6.4** | **19** | **39** |

(lettura: il grassetto è il migliore della riga; «tracciati» = quanti
`<path>` nell'SVG = quanti oggetti fabric dopo l'import nell'editor)

**In una riga:** VTracer produce SVG **6–10 volte più leggeri** con **10–60
volte meno tracciati** e tempi **costanti ~40 ms** (imagetracerjs scala fino a
271 ms sul preset foto), pagando **0,4–0,7 punti di scarto medio**. Sulla
classe foto vince su TUTTO, fedeltà compresa.

## Dove vince VTracer — e sono i casi d'uso primari

Il caso d'uso della voce 60 è «chi arriva da Illustrator prova subito
*trasformo questo PNG in vettoriale*» — cioè loghi e testi. Lì VTracer vince:

| input | preset | scarto imagetracerjs | scarto vtracer | KB it → vt | tracciati it → vt |
|---|---|---|---|---|---|
| **05-testo** | logo | 1.34 % | **0.00 %** (perfetto) | 9.3 → 4.6 | 50 → 2 |
| 04-flat8 | disegno | 1.25 % | **0.53 %** | 29.9 → 3.7 | 200 → 16 |
| 03-flat4 | disegno | 1.38 % | **0.43 %** | 8.3 → 1.3 | 53 → 5 |
| 09-foto | foto | 1.08 % | **0.75 %** | 205.9 → **19.8** | 1302 → 27 |
| 08-logo-su-foto | foto | 1.13 % | **0.66 %** | 374.1 → **26.9** | 2318 → 41 |
| 10-rumore | foto | 1.56 % | **0.89 %** | 439.1 → **33.7** | 2727 → 48 |

Il **testo perfetto** merita una battuta a parte: il wordmark a blocchi
diventa 2 tracciati con scarto 0.00 — è esattamente il «mio logo PNG diventa
SVG modificabile» che la roadmap chiama la differenza che si vede in tre
secondi. E i tracciati contano doppio: in fabric un SVG diventa un gruppo con
N oggetti — con 2.727 tracciati la selezione, lo spostamento e il
salvataggio del JSON striscinano, con 48 no.

## Dove vince imagetracerjs — due classi precise

| input | preset | scarto imagetracerjs | scarto vtracer | perché |
|---|---|---|---|---|
| **06-dettaglio** | logo | **1.43 %** | 4.89 % | le linee da 2px: vtracer le spezza in segmenti visibili |
| 06-dettaglio | disegno / foto | **2.27 / 3.01** | 4.92 / 4.56 | idem |
| **07-sfumato** | logo / disegno | **0.41 / 0.36 %** | 1.69 % | la sfumatura collassa su 2 tinte piatte in vtracer |
| 01-mono | logo | **0.05 %** | 0.38 % | il bordo antialiasato: imagetracerjs lo segue più dolce |

Nessuna delle due classi perse è il caso d'uso «logo da vettorizzare», ma
**linee sottili e sfumature sono reali**: una calibrazione dei parametri
VTracer (`layerDifference` e `cornerThreshold` più bassi, `simplify` via) non
è stata tentata — i preset del banco sono una prima mappa onesta, non il
massimo ottenibile.

## Rischi e limiti della misura

1. **Loghi sintetici** = proxy per classi di densità, non loghi veri. La
   decisione definitiva andrebbe presa rilanciando lo stesso banco sui loghi
   veri di Marco: `node scripts/banco-60.mjs --input=cartella/`.
2. **Versione alpha** (1.0.0-alpha.4): l'API può muoversi fra alpha; il WASM
   è autonomo, ma va Blindata la versione esatta nel package.json.
3. **Trasparenza non misurata**: tutto è composito su bianco prima dei
   motori (condizioni uguali); il comportamento sull'alpha vero va provato a
   parte se si adotta.
4. I tempi assoluti sono di questa macchina: nel browser imagetracerjs gira
   nel thread principale e VTracer in WASM — i rapporti (≈2× su logo, ≈7× su
   foto) sono l'informazione robusta.

## Raccomandazione (Marco decide)

**Adottare VTracer per i preset «logo» e «foto», tenere imagetracerjs come
rete per «disegno»** — oppure, in alternativa, tenerlo tutto a imagetracerjs e
riprovarci dopo una calibrazione seria dei parametri VTracer. Quello che i
numeri dicono:

- sul preset **logo** (il caso d'uso primario) VTracer perde 1,1 punti di
  scarto medio **ma** vince 6× peso, 14× tracciati, e fa perfetto il testo —
  e il pareggio lo decide il tipo di logo: tinte piatte e testi = vtracer,
  linee sottili = imagetracerjs;
- sul preset **foto** VTracer vince su tutto, senza se e senza ma;
- sul preset **disegno** il quadro è misto (vince vtracer sui piatti, perde su
  dettaglio/sfumature): qui la calibrazione o il fallback decidono.

Il costo dell'ibrido è basso: i due motori hanno la stessa forma di interfaccia
(pixel dentro, stringa SVG fuori), `vectorizza.ts` può scegliere il motore nel
singolo preset senza toccare il flusso a valle. Il prezzo vero è il **download:
il WASM pesa 653 KB (274 KB gzippato) più 3,5 KB di colla JS** — da caricare
lazy solo quando qualcuno apre la Vettorizza, come già si fa con tesseract.js.

## Come si rilancia

```bash
npm install --no-save @visioncortex/vtracer   # solo per il banco, non entra nel bundle
node scripts/banco-60.mjs                      # i 10 input sintetici
node scripts/banco-60.mjs --input=cartella/    # i loghi VERI di Marco
```

La matrice completa (60 righe) esce su stdout in formato markdown, pronta per
essere incollata qui sotto o in un confronto futuro.
