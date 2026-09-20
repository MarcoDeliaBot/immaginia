# PROPOSTA 179 — Hero generata dall'AI con testi modificabili: tranche 0

> Incarico 179 · voce **12** del registro (hero = immagine di apertura
> generata dall'AI, con i testi che restano elementi modificabili) ·
> misurato su `origin/main`@`a3efc7af` del 5/9. **Zero codice**: nessun file
> sotto `src/` toccato.

## 1 · MISURA — i generatori esistenti e cosa producono

### 1.1 I tre generatori citati (letti per intero)
- **`src/lib/server/fal-client.ts`** — parla con `fal.run`; due modelli solo:
  `fal-ai/flux-pro/v1/fill` (outpaint, voce 254) e
  `fal-ai/sam2/auto-segment` (segmentazione). Fetcher iniettabile (le prove
  non chiamano mai fal vero). **Output: bitmap piatto** (`FalImage[]` — URL
  e misure, nessun layer).
- **`src/lib/server/genera-immagine.ts`** — l'orchestratore delle DUE strade
  (`principale` + `ripiego` Space) con l'invariante «ottenuti i byte, nessun
  errore può far partire un altro giro» (un ripiego = un secondo costo).
  **Output: bitmap piatto** (`ImmagineGrezza` = Buffer + type).
- **`src/lib/server/flux-space.ts`** — lo Space ufficiale di FLUX.1-schnell
  su Hugging Face: la strada **gratuita e diretta** (quota ZeroGPU;
  `HF_TOKEN` la sposta sulla quota dell'account, anonimo = quota per
  indirizzo che finisce presto). Misure native vere: 1216×688 e 688×1216.
  **Output: bitmap piatto.**
- **`src/lib/fornitori-immagine.ts`** — la tabella dei fornitori HF col
  contratto «il fornitore si NOMINA e la misura si scrive nella sua lingua»
  (niente «auto»: il 12/8 vs 13/8 la stessa chiamata aveva dato 1216×688 e
  1024×1024 perché era cambiato l'ordine dei fornitori sul sito di terzi).

### 1.2 Il verdetto della misura
**Nessun generatore separa sfondo da testo**: tutti consegnano un unico
bitmap (sam2 produce maschere, non layer; l'outpaint riempie, resta piatto).
Nessuno degli output attuali è composito. La separazione «sfondo generato»
vs «testo modificabile» non può arrivare dal generatore: deve arrivare dal
TEMPLATE. E qui la misura trova che **il progetto ha già il pattern, due
volte**:
- **I tre hero della voce 15** (`src/features/editor/data/builtin-templates.ts`:
  `hero-lancio`, `hero-conferenza`, `hero-studio` — 1920×1080): «costruiti
  con **livelli veri — testo, rettangoli, nessuna immagine piatta**»,
  verificati rendendoli nell'editor vero.
- **I modelli della ristorazione (voce 227)**: «**UNA foto sola per modello,
  tutto il resto è testo modificabile**» — la lezione registrata dopo il
  fallimento dei dieci slot foto.
Il JSON dei template è fabric «piatto» che `editor.loadJson()` normalizza;
la sostituzione dell'immagine di sfondo in un template esistente è un
operazione che l'editor già fa (gli oggetti immagine hanno sorgente propria).

## 2 · PROPOSTA — il flusso end-to-end

**Principio: l'AI genera SOLO lo sfondo; il testo non lo tocca mai.** La
separazione non è nel bitmap: è nel template che riceve il bitmap.

1. **Scelta del guscio**: l'utente sceglie un hero-template (i tre della
   voce 15, o nuovi disegnati col pattern ristorazione: sfondo vuoto + N
   oggetti testo) e il formato (1920×1080, o quello del progetto).
2. **Prompt guidato**: una descrizione del tema («apertura per una
   conferenza di fotografia») + vincoli scritti nel prompt server: **niente
   testo, niente lettere, niente loghi** nell'immagine — i motori sbagliano
   le scritte e qui non devono nemmeno provarci.
3. **Generazione**: si riusa la strada esistente di `/genera-immagini` —
   principale FLUX.1-schnell via Space (gratis, quota account) con il
   ripiego già orchestrato; la misura richiesta passa dal contratto di
   `fornitori-immagine` (nominata, nella lingua del fornitore).
4. **Composizione**: il bitmap torna e prende il posto dell'oggetto sfondo
   nel JSON del template; i testi restano oggetti Fabric modificabili, con
   il titolo precompilato dal tema chiesto (se il template lo prevede).
5. **Apertura in editor**: il JSON normalizzato apre come qualunque progetto
   (`loadJson`) — da lì l'utente riscrive i testi, sposta, esporta. Nessun
   «bitmap con dentro le scritte» in nessun momento del flusso.

**File toccati (quando partirà)**: una rotta server che orchestri
(generazione + composizione; estensione di `ai.ts` o rotta sua) · una
funzione pura «template + bitmap → progetto» con prove · il punto d'ingresso
UI. `fal-client.ts`, `flux-space.ts`, `genera-immagine.ts` si riusano così
come sono.

## 3 · DOMANDE APERTE PER MARCO

1. **Costo per generazione** — il listino misurato NEL progetto è
   `docs/OUTPAINTING-SCELTA.md` (voce 254): **FLUX.1 Fill [dev] via
   Replicate $0,04/immagine** · Ideogram V3 Reframe ~$0,15 · **Space
   FLUX.1-schnell gratuito** (no SLA). Per gli hero la strada gratis c'è
   già ed è la principale di `/genera-immagini`: **zero spesa nuova** se si
   sta lì. ⚠️ Per **fal.ai text-to-image NON esiste un listino misurato nel
   repository** (fal qui porta solo outpaint/segment): prima di accenderlo
   il listino va misurato su fal.ai — come fece la 254 per Replicate.
2. **Piano Pro?** La quota già esiste per le operazioni care
   (`src/features/ai/quota.ts`, «gratis ridotta, Pro/Ultra ampia» — stesso
   modello deciso per la 254): la proposta è incorniciare gli hero nella
   STESSA quota del generatore immagini, non una nuova. Confermi?
3. **Qualità vs costo**: FLUX.1-schnell (gratis) basta per gli sfondi
   senza testo, o si vuole il Fill/Pro pagato per la qualità?
4. **I gusci**: partiamo dai tre hero esistenti (voce 15) o se ne disegnano
   di nuovi col pattern «una sola immagine + testo»? Il giudizio estetico
   delle miniature resta tuo, come da voce 15.

---
*Misura e proposta consegnate da Gemello 1 (incarico 179). Nessun file sotto
`src/` toccato; i file citati sono letti da `origin/main`@`a3efc7af`.*
