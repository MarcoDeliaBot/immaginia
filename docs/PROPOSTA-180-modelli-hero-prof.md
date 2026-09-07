# PROPOSTA 180 — Modelli professionali per le hero: tranche 0

> Incarico 180 · voce **15** del registro (modelli professionali per le hero;
> distinta dalla voce 12 = generazione AI, coperta dalla proposta 179) ·
> misurato su `origin/main`@`a3efc7af` del 5/9. **Zero codice**: nessun file
> sotto `src/` o `public/templates/` toccato. La misura della 179
> (`docs/PROPOSTA-179-hero-ai.md`) è letta e qui si richiama invece di
> ripetersi.

## 1 · MISURA — il catalogo oggi

### 1.1 I numeri (contati sui file, non a memoria)
- **23 template built-in** nell'elenco canonico `BUILTIN_TEMPLATES`
  (`src/features/editor/data/builtin-templates.ts`) — da 17 voci al 26/8 a
  23 oggi. I JSON vivono in `src/features/editor/data/templates/` (48 file,
  di cui 23 sono le voci dell'elenco), le miniature in `public/templates/`
  (32 file).
- **4 template a 1920×1080**: i tre hero della voce 15 (`builtin-hero-lancio`,
  `builtin-hero-conferenza`, `builtin-hero-studio`) + uno orizzontale di
  fabbrica (id UUID, nato dall'ingest, non un hero).
- **La voce 56 (griglie stampabili) ha 3 modelli** — la misura di confronto
  chiesta dalla lettera: una categoria intera nata con 3 voci, «un solo
  oggetto per modello», gratis.
- Il catalogo pubblico `/modelli` legge il DB (`getAllTemplates()`), il
  pannello dell'editor legge i built-in (`loadBuiltinTemplates()`, lazy); la
  semina dei built-in nel DB è `seminaBuiltins`
  (`src/lib/server/templates-semina`) più l'ingest n8n (voce 9). Quante righe
  abbia il DB oggi è dato runtime: contarla vorrebbe dire toccare Neon, e
  questa lettera non chiama nessun database (0.8).

### 1.2 Le categorie: la misura che risponde alla lettera
`src/features/templates/categorie.ts` (reso puro dalla voce 275) dichiara
**4 categorie sole**, derivate dal SOLO rapporto d'aspetto
(`categorySlugOf`, righe 103–109):
`r ≥ 1.5 → presentazioni-e-banner` · `r ≥ 0.9 → post-instagram` ·
`r ≤ 0.62 → storie-e-reel` · altrimenti `poster-e-volantini`.

**Conseguenza misurata: la categoria «hero»/apertura-progetto NON esiste.**
I 1920×1080 finiscono in `presentazioni-e-banner` insieme ai banner. E il
`categorySlugOf` legge solo `width/height`: una categoria «hero» non può
nascere da una misura — richiederebbe o un criterio nuovo (un campo `uso`
sul template, che è una scelta di modello dati) o una rinuncia (gli hero
restano dove sono e si distinguono per qualità). È la prima decisione della
voce, prima ancora del numero di modelli.

## 2 · PROPOSTA — quanti e come

### 2.1 Quanti ne servono per un lancio credibile
Il confronto chiesto: la voce 56 ha aperto la sua categoria con **3**; la
voce 261 (catalogo a categorie di mercato, fusa) ha fissato la soglia di
«categoria non vuota» a **≥ 4 per categoria**. Coerente con entrambe e con
il fatto che la categoria va CREATA (quindi non deve nascere con meno voci
della soglia della 261): **6 hero in totale** — i 3 esistenti (già verificati
col render vero e riparati nelle miniature, `30196b63`) più **3 nuovi**, uno
per famiglia d'uso riconoscibile (lancio prodotto, evento/conferenza,
servizio/studio — le stesse tre famiglie dei primi, portate a profondità
diversa: scena con foto protagonista, scena a blocchi tipografici, scena
minimal con logo). Sotto 6, la categoria nuova nascerebbe subito sotto la
soglia della 261; sopra 9, il giudizio estetico di Marco — che è il collo di
bottiglia dichiarato dalla voce — diventa il lavoro principale.

### 2.2 Disegnati a mano o generati (il collegamento con la 179)
**Disegnati a mano, nell'editor vero.** È la lezione scritta nei commenti dei
template nati l'8/8 (voce 33): «costruiti DENTRO l'editor vero… un JSON
scritto a mano ha coordinate che nessuno ha mai visto rendere». È la via di
tutti i 23 esistenti, con miniature ritagliate dal render vero
(`scripts/renders-hero.mjs` — che esiste proprio per non ritagliarli storti,
come successe fino al 26/8).
**La 179 non sostituisce questo lavoro, lo completa**: gli hero AI generano
lo sfondo che si innesta nel guscio; i modelli professionali sono i gusci. Un
catalogo hero credibile a regime ha le due colonne: i gusci professionali
(this) e la variante «sfondo AI» per ciascuno (179). Per questo i gusci nuovi
vanno disegnati con lo sfondo **separabile** (rettangolo/immagine a piena
pagina + oggetti testo sopra), così che la 179 vi si innesti senza ritocchi.

### 2.3 La sequenza che propongo (per quando Marco dice via)
1. Marco valuta le 3 miniature esistenti (resto dichiarato dalla voce dal
   16/8) e decide se esiste la categoria (con criterio nuovo) o no.
2. Se sì: la categoria in `categorie.ts` + il criterio (campo `uso`) —
   una lettera di modello dati con prove pure.
3. 3 gusci nuovi disegnati nell'editor vero + miniature dal render
   (`renders-hero.mjs`) + le prove di catalogo (`tests/modelli-*`) estese.
4. (dopo la 179) la variante «sfondo AI» per i gusci scelti.

---
*Misura e proposta consegnate da Gemello 1 (incarico 180). Nessun file sotto
`src/` o `public/templates/` toccato; i file citati sono letti da
`origin/main`@`a3efc7af`.*
