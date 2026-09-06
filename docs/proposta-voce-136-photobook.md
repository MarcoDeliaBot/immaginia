# PROPOSTA VOCE 136 — Immaginia PhotoBook (tranche 0: misura e propone, zero codice)

*Gemello 1, 6/9/2026 — documento di sola lettura per la revisione. Unico contenuto del ramo `claude/310-photobook`.*

## 1. DOVE SONO PROMESSE LE DIECI FAMIGLIE (con citazione esatta)

Non nelle pagine marketing: la promessa vive nel documento d'audit della voce, **`docs/AUDIT-PHOTOBOOK.md:117-118`** (13/8/2026), fase C:

> «Creare famiglie vere — **Minimal, Editorial, Wedding, Travel, Family, Baby, Luxury, Portfolio, Scrapbook e Polaroid** — con varianti coerenti di copertina, tipografia, griglia, spaziatura, colore e ritmo. "Una/due/tre foto" è una configurazione tecnica, non una famiglia estetica.»

L'audit (167 righe) è il precedente d'architettura: fasi A (fondazioni/formati/bleed), B (prima proposta intelligente: qualità, salienza, quasi-duplicati, ritmo), C (le famiglie), D (editor e stampa/preflight). Aggiunge il criterio di chiusura in 12 punti («se è potente ma mediocre da vedere, resta parziale») e lascia aperte le decisioni su partner di stampa e renderer PDF. Anteprime visive delle famiglie: **non esistono**. In `src/` il solo match «Polaroid» è un **effetto filtro** e uno **sticker** (`filtri-kernel.ts`, `stickers.ts`) — omonymi, non famiglie.

## 2. VERIFICA SU `modello-raccolte.ts` (voce 150) — separati di proposito, ma con una porta già disegnata

L'intestazione del modulo lo dice testualmente: *«il rendering dei ricordi in un libro bello resta della voce 136 (PhotoBook) e qui non si duplica»*. La Memories è un **contenitore** (raccolte private di RIFERIMENTI: `{id, titolo, creatoIl}` + condivisione revocabile), il PhotoBook è il **renderizzatore**. Non sono la stessa voce e non vanno fuse; però il PhotoBook ha nella Memories la sua sorgente naturale: **l'input «da una raccolta» deve essere una via prevista** (le foto arrivano come riferimenti, con i limiti di memoria della fase A dell'audit: nel progetto vanno i riferimenti, mai le copie).

«Photobook» in `src/` compare **solo** in quel commento: il criterio è ROSSO con la diagnosi giusta («è un commento, non un modulo»).

## 3. L'ALGORITMO DI AUTO-IMPAGINAZIONE (proposta)

Tre stadi, tutti deterministici e provabili — l'AI non serve per il primo giro (l'audit la chiede solo per salienza/volti nella fase B avanzata):

**a) Leggere le foto (locale, client, a costo zero).** Per ogni file: dimensioni e orientamento (EXIF), hash percettivo (dHash 8×8 → quasi-duplicati scartati o raggruppati), nitidezza (varianza del Laplaciano → foto mosse segnate, non eliminate).EXIF data → **capitoli**: gli scatti si raggruppano per evento (gap temporale o attraversamento del giorno), e il libro diventa una sequenza di capitoli, non un fiume di foto.

**b) Assegnare le foto alle pagine.** Dentro un capitolo: le foto pesano per qualità (nitidezza×risoluzione) e tipo (panoramica se larghezza>1,6×altezza); il **layout per pagina** si sceglie fra un set piccolo e onesto — 1 intera, 2 affiancate, 1 grande + 2, griglia 4, griglia 6 — con tre regole: la foto migliore del capitolo conquista una pagina intera o la cella grande; le panoramiche preferiscono pagine larghe; l'ultima pagina del capitolo riempie con i resti invece di lasciare una griglia a metà. **Qui si riusa il motore che esiste**: `collage.ts` ha già `CollageLayout`/`collageRects`/`COLLAGE_RATIOS`/`fitCollage` (le griglie della 56/109) — il set di layout libro sono voci nuove di quel catalogo, non un secondo motore di rettangoli.

**c) Ritagliare onestamente.** Cover-fit nella cella col punto focale al centro (salienza AI rimandata), e **avvisi leggibili** come vuole l'audit: crop che scarta oltre ~40% dell'immagine, risoluzione sotto ~150 DPI nella misura di stampa, foto ripetute più di due volte nel libro. Ogni decisione si salva in una **ricetta** (la lista delle scelte: capitoli, layout per pagina, foto per cella, crop): «rigenera» riparte dalla ricetta e **le correzioni manuali fatte dopo restano** — è il requisito esplicito della fase B dell'audit.

## 4. LE DIECI FAMIGLIE: forma dati — stile, non logica

Una famiglia è un **oggetto di token di stile consumato dall'UNICO impaginatore**, nello spirito della frase dell'audit («"una/due/tre foto" è una configurazione tecnica, non una famiglia estetica»):

```ts
interface FamigliaPhotoBook {
  id: "minimal" | "editorial" | "wedding" | "travel" | "family" | "baby"
     | "luxury" | "portfolio" | "scrapbook" | "polaroid";
  palette:    { fondo: string; testo: string; accento: string };
  tipografia: { titolo: FontKey; didascalia: FontKey; corsivoDidascalie: boolean };
  aria:       { margine: number; gutter: number; biancoDominante: boolean };
  cornice:    "nessuna" | "sottile" | "bianca" | "polaroid" | "ombra";
  copertina:  { titolo: string; sotto?: string; layout: "pieno" | "centrato" | "banda" };
  ornamenti:  readonly OrnamentoId[];   // dal catalogo ESISTENTE di stickers/cornici
}
```

Esempi di differenza (stile, mai algoritmo): *Minimal* = bianco dominante, cornice nessuna, didascalie ridotte; *Editorial* = serif dei titoli, ritmo «aria», grandi capitoli numerati; *Wedding* = serif + accento tenue, cornice sottile, ornamentali floreali del catalogo; *Polaroid* = sfondo scuro, cornice bianca spessa con didascalia a mano (font del catalogo «scrittura»), una foto per pagina; *Scrapbook* = cornici bianche inclinate leggere, sticker di nastro, fondo carta. Le dieci sono **dati in un file**, non dieci rami di codice: la variante «copertina» è l'unico pezzo con disegno vero.

**Riuso del motore template**: i builtin (`data/builtin-templates` via `builtin-templates-lazy.ts`) sono progetti **statici** — le famiglie non ci stanno dentro (dipendono dalle foto). Riuso invece: il **formato payload** dei builtin (l'output del PhotoBook è un progetto normale, pagine fabric, modificabile subito), il **catalogo/categorie** di `src/features/templates/` per esporle, e i **layout collage** come detto sopra.

## 5. STIME E PERIMETRO

| Pezzo | Giorni |
|---|---|
| Lettura foto + capitoli + ricetta (stadio a) | 1,5–2 |
| Impaginatore sui layout collage + avvisi (stadi b, c) | 2 |
| Le dieci famiglie come dati + copertine (serve disegno) | 2–3 |
| Flusso «carica → proposta → rigenera → modifica» (inclusa la via da una Raccolta) | 2 |
| **Primo giro** | **7–9** |
| Fuori dal primo giro: PDF/preflight di stampa (fase D dell'audit: renderer da decidere **dalle prove**, CMYK/ICC, campioni stampati) | 3–5 |

*Riferimenti che l'audit già chiuse: Photo-Book-Binder (MIT, 3 commit, jsPDF da CDN) va studiato per le logiche, non forkato; Konva e un secondo editor parallelo non autorizzati. Zero righe di codice scritte in questo giro, come da lettera.*
