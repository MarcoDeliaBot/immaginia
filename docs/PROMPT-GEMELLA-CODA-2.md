# LA CODA 2 — 10 prompt iperdettagliati, tutti senza l'intervento di Marco

> Secondo giro, riscritto da ZCode il 30/8 allo standard pieno (il primo giro
> era una scaletta e Marco l'ha fatto notare). Regole fisse per OGNI prompt:
> worktree tuo e branch tuo (Regola 20), commit **MarcoDeliaBot**, push del
> branch PRIMA della ricevuta (Regola 23), MAI fondere o pushare su main —
> verifica e pubblicazione sono di ZCode. UI nuova = chiavi in 36 dizionari
> con traduzioni vere, `data-testid` su tutto, solo token del tema, zero
> dipendenze nuove senza motivo scritto, budget peso invariato. Se a metà
> serve una decisione, una chiave o una spesa di Marco: fermati e segnala.
> Una voce per volta, in quest'ordine. Ogni prompt si chiude con: typecheck 0,
> lint 0, i18n 0 difetti, test verdi, ricevuta in ROADMAP, `npm run lista`,
> gate coerenza verde.

---

## PROMPT 1 · VOCE 264 — Admin, stili di testo: anteprima live + collassabile
**IMPORTANTISSIMO.** Il prompt iperdettagliato è già scritto:
**`docs/PROMPT-GEMELLA-264-ADMIN-STILI.md`** — segui QUEL file. In sintesi:
`src/app/admin/admin-text-styles-section.tsx` — l'editor è un textarea JSON
nudo (~riga 182): aggiungi l'anteprima live (titolo e corpo resi coi veri font
self-hosted, aggiornata a ogni battitura, JSON rotto = messaggio discreto),
meglio ancora i campi strutturati (select font dalle 155 famiglie, pesi
dichiarati, color picker, allineamento) con il JSON come vista avanzata; e la
sezione «Stili di testo» diventa collassabile con lo stesso pattern delle
altre sezioni di Admin. Prove: `e2e/smoke-admin-stili-anteprima.mjs` (collassa,
modifica, anteprima segue, JSON rotto non crassa).

## PROMPT 2 · VOCE 265 — Il Blog si scrive con l'AI
**IMPORTANTISSIMO.** Il prompt iperdettagliato è già scritto:
**`docs/PROMPT-GEMELLA-265-BLOG-AI.md`** — segui QUEL file. In sintesi:
Admin → Blog → «Crea con l'AI»: argomento + titolo + tags → l'AI fa max 4
domande (parole, lingua, tono, keyword) → articolo SEO piramidale (UN solo H1,
H2/H3 senza salti, meta description ≤155, slug keyword-rich, FAQ opzionale) +
1-2 immagini dal NOSTRO generatore con alt, didascalia e tags → BOZZA nel blog
editor. L'AI non pubblica mai. Motore: la catena dell'assistente esistente
(nessuna chiave nuova), output JSON validato con zod, consumi sulla quota AI.

## PROMPT 3 · VOCE 263 — Nel toast di pubblicazione, il link veloce
**File**: `src/features/projects/api/use-publish-design.ts` (il toast è in
`onSuccess`: `toast.success(t("social.publish.done"), { description: "@handle" })`).
**Prima verifica**: la rotta `POST /api/social/publish/:projectId`
(`src/app/api/[[...route]]/social.ts`) — cosa torna in `json`? Se NON torna
l'id pubblico dello snapshot, estendi la risposta per includerlo (l'id della
riga `public_design`, quello che alimenta la pagina `/d/[id]`).
**Poi**: aggiungi all'azione del toast il collegamento diretto:
```ts
toast.success(t("social.publish.done"), {
  description: json?.handle ? `@${json.handle}` : undefined,
  action: json?.id ? {
    label: t("social.publish.open"),
    onClick: () => window.open(`${location.origin}/d/${json.id}`, "_blank"),
  } : undefined,
});
```
- Chiave nuova: `social.publish.open` («Apri il progetto pubblicato» / "Open the
  published project") in **36 dizionari**.
- `data-testid="toast-publish-open"` sull'azione.
- **Prove** (`e2e/smoke-toast-pubblicazione.mjs`, da agganciare alla catena
  smoke in package.json): imita la rotta di pubblicazione con `page.route` →
  pubblica → il toast compare con l'azione → clic → `page.waitForURL`
  `/d/...`. Controprova: senza `id` nella risposta il toast non ha l'azione ma
  non crassa.
**Finito** = pubblichi e dal toast apri il progetto in un tocco, telefono e
tastiera.

## PROMPT 4 · VOCE 144 — i difetti residui A e B (C, D, E, F sono fatti e fusi)
Il capitolato per esteso è nella riga della voce 144 in ROADMAP. I due restati:
- **A · Categoria «Blocchi»**: i blocchi di contenuto vivono nel pannello
  **Testi** (voce 176 li ha spostati lì) e chi cerca non li trova in Elementi.
  Aggiungi in Elementi la categoria «Blocchi» che rende QUELLI (stessa
  sorgente dati, nessuna copia dei contenuti), con conteggio reale. Non è un
  trasloco: è una porta in più, come l'ha chiamata la voce.
- **B · Persistenza delle sottocategorie**: il componente delle sottocategorie
  compare in coda a Forme, Frecce e altre viste anche quando non c'entra:
  rendi esplicita l'appartenenza alla vista (mappa vista→sottocategorie) e
  prova presenza/assenza per ogni vista.
- **Controprove rosse PRIMA** per ognuno (la voce lo pretende), poi cura
  minima. i18n per l'etichetta «Blocchi» ×36. `data-testid` sulle nuove
  categorie.

## PROMPT 5 · VOCE 188 — La libreria delle forme: da 8 a oltre 40
**File**: il catalogo forme del pannello Elementi vive in
`src/features/editor/components/shape-sidebar.tsx` (le 8 forme attuali sono
lì, dati in testa). 
1. Espandi a **40+ forme** in famiglie (base, frecce, stelle, corsie,
   callout, matematica): SVG scritti da noi o da set con licenza aperta —
   provenienza dichiarata nei dati, come per le icone.
2. Caricamento **pigro** come le icone (il catalogo parte da import dinamico
   alla prima apertura del pannello): il peso iniziale NON cresce — il gate
   budget lo pretende.
3. Ricerca per nome (riusa la mappa sinonimi italiana se utile), testid
   `shape-<nome>`, nomi in 36 lingue.
4. **Prove**: estendi la smoke di Elementi — conteggio reale dichiarato,
   inserimento di 3 forme campioni, modifica colore/scala, nessun form UNO
   senza nome. Ricevuta in voce.

**Finito** = 40+ forme cercabili, inseribili, modificabili; bundle invariato.

## PROMPT 6 · VOCE 170 — Notifiche sulle note nei progetti condivisi
**File**: `src/features/social/notifications.ts` (motore notifiche) e
`src/features/social/notification-bell.tsx` (la campanella).
1. Quando un collaboratore scrive una NOTA in un progetto condiviso, ogni
   altro partecipante riceve una notifica: «<nome> ha aggiunto una nota a
   <progetto>» che collega al progetto.
2. Server: all'inserimento della nota crea la/e notifica per gli ALTRI
   partecipanti (mai per l'autore); testo con nome e titolo progetto.
3. La campanella mostra il conteggio non letto e la lista; il clic porta al
   progetto. Nessuna email (è una decisione di Marco, fuori voce).
4. i18n ×36; `data-testid="notif-note"`.
5. **Prove**: e2e a due sessioni (la strada collab della voce 134): la nota di
   uno → la campanella dell'altro si accende con la riga giusta.

**Finito** = chi collabora sa quando qualcuno scrive, senza email e senza
andare a cercare.

## PROMPT 7 · VOCE 169 — Una foto sotto un gruppo di cornici
Oggi il riempimento foto-cornice (voce 61) funziona per la cornice singola.
Estendi al GRUPPO: trascinando UNA foto su un gruppo che contiene più cornici,
la foto si riparte sulle cornici del gruppo secondo la regola scritta nella
voce (leggi la riga 169: geometria, ordine z, cosa succede alle foto già
presenti).
1. La geometria è una **funzione pura** (`tests/`) — calcolo delle porzioni
   per ogni cornice a partire dal bounding box del gruppo, provata su layout
   2/3/4 cornici con zoom e spostamento.
2. La tela: velo di accensione sul gruppo (come la cella-accesa della voce
   225), trascinamento con DataTransfer.
3. **Prove**: e2e con foto vera → le cornici si riempiono, Annulla riporta
   indietro, il salvataggio/riapertura conserva.

**Finito** = una foto, un gruppo di cornici, riempito e provato.

## PROMPT 8 · VOCE 115 — Una diapositiva-immagine torna modificabile
**Prima riproduci il caso** come chiede la riga: la diapositiva entra come
IMMAGINE piatta e il contenuto non è più modificabile. Poi la cura minima:
1. All'import della diapositiva (stesso flusso di oggi), offri **«Rendi
   modificabile»**: il testo estratto torna oggetti Testo FabrIC modificabili
   sopra l'immagine di fondo (OCR esistente `ocr-engine.ts` + riconciliazione
   per posizione; le forme restano immagine).
2. Onestà: ciò che non è ricostruibile resta immagine e lo viene detto; nulla
   viene cancellato.
3. **Prove**: e2e su una diapositiva vera (titolo + bullet) → il titolo e i
   bullet tornano Testo modificabile, il fondo resta immagine; salvataggio e
   riapertura li conservano; i18n ×36.

**Finito** = una diapositiva importata si può di nuovo modificare.

## PROMPT 9 · VOCE 60 — VTracer: il banco sui loghi veri (poi decide Marco)
Il motore oggi è imagetracerjs (`src/lib/vectorizza.ts`). VTracer (MIT) è il
candidato per il salto qualità — ma lo scambio lo decide Marco CON I NUMERI.
1. Banco: 10 loghi veri a densità diverse (piatti, con testo, con curve
   sottili, con colori pieni).
2. Entrambi i motori sugli stessi input: misura **fedeltà** (differenza pixel
   del re-render SVG), **peso SVG**, **numero di nodi**, **tempo**.
3. Consegna `docs/VTRACER-BANCO.md` con la tabella dei numeri e la
   raccomandazione (candidato unico o teniamo imagetracerjs).
4. **Nessuno scambio di motore in questa voce**: il documento è il consegnato.
   Unit: le metriche pure provate.

**Finito** = Marco legge il documento e decide in cinque minuti.

## PROMPT 10 · VOCE 258 — Le foto dei template col nostro generatore
**Tetto autorizzato: 50 generazioni** (decisione di Marco) — al limite STOP e
report. Nessuna chiave nuova: il NOSTRO generatore.
1. Genera ~20 fotografie (archetipo **Fotografia**, proporzioni dello slot di
   ogni template: 16:9, 1:1, 4:5…). Vietati: testo nell'immagine, volti
   riconoscibili, loghi.
2. Aggancia le foto ai template piatti della voce 233 (uno slot = una foto) e
   semina come da pattern della 233 (UUID stabili, ON CONFLICT DO NOTHING).
3. Miniature rigenerate nell'editor vero (pattern `scripts/renders-*.mjs`,
   JPEG ~506px) + `riparaMiniatureSeed` come rete di sicurezza — obiettivo
   zero miniature rotte (voce 191).
4. **Prove**: /modelli con miniature vere, apertura template con foto dentro,
   salvataggio/riapertura, peso editor invariato.
5. Ricevuta voce 258 con il contatore **usate/50**.

**Finito** = il catalogo smette di mostrare tele grigie: i template nascono
con fotografie vere dentro.

---

## FUORI CODA (decisioni e gesti di Marco — non sono prompt)
- **250** Livelli Magici: aspetta il **tetto di spesa GPU** (pipeline già
  decisa: GSAM2 → Qwen-Image-Layered → Qwen-Image-Edit).
- **238**: resta solo l'**export sentito** (orecchio di Marco).
- **191**: il **curl di produzione** con la chiave admin (comando pronto).
- **246**: quale app attuare per prima (documento pronto).
- **Neon staging**: cancellare (consiglio già dato).
- **TTS clonazione** e **accensione pagamenti** (100/101/102): strategici.
