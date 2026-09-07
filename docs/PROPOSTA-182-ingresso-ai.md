# PROPOSTA 182 — Un ingresso solo per l'AI: dove entra l'AI oggi

> Incarico 182 · voce **61** del registro («un ingresso solo per l'AI») ·
> misurato su `origin/main`@`1f3daf37` del 5/9. **Zero codice**, nessun file
> sotto `src/` toccato.

## 1 · MISURA — ogni punto che attiva AI, fuori e dentro `ai-sidebar.tsx`

Il pannello AI (`ai-sidebar.tsx`) usa gli hook di `src/features/ai/api/*`
(`use-generate-image`, `use-write-text`, `use-magic-design`,
`use-generate-deck`, `use-translate-text`) più tre fetch diretti
(`/api/ai/translate` riga 176, `/api/outpaint` riga 311,
`/api/ai/prompt-italiano` riga 442). **Fuori dal pannello**, l'AI entra da:

| # | punto | rotta/motore | che AI è |
|---|---|---|---|
| 1 | `magic-layers-sidebar.tsx:312` | `POST /api/segmenta` → fal sam2 | remota, a costi |
| 2 | `remove-bg-sidebar.tsx` | BiRefNet **locale** (rimozione sfondo) | locale |
| 3 | `apps-sidebar.tsx` (card `upscale`) | apre lo strumento (icona Scaling) | locale/remota |
| 4 | `floating-toolbar.tsx` + `use-vectorizza.ts` | vettoriale **locale** (imagetracer) | locale |
| 5 | `properties-panel.tsx:22-23` | `useWriteText` + `useTranslateText` (`/api/ai/*`, OpenRouter) | remota |
| 6 | `diagram-sidebar.tsx:140` | `POST /api/ai/diagramma` (OpenRouter) | remota |
| 7 | `genera-client.tsx` (pagina `/genera-immagini`) | `/api/ai/prompt-italiano`, `/immagini`, `/generate-image/avvia|ritira|conserva` (Replicate/Space) | remota, a costi |
| 8 | `admin-blog-ai.tsx:47-67` | la stessa fase tripla per le immagini del blog | remota, a costi |
| 9 | `src/app/video/page.tsx` | sottotitoli → `video-trascrivi` (faster-whisper self-hosted) | remota nostra |

E dentro il pannello: generate-image, write-text, magic-design,
generate-deck, translate, outpaint, prompt-italiano. OpenRouter è toccato da
`ai.ts`, `ai-sidebar.tsx` e `utils/deck.ts`. Nessun «reel» di AI in
`public/`: tutte le strade passano da rotte nostre.

## 2 · VERDETTO — sparso sì, ma per decisioni di prodotto; il difetto vero è altrove

**I punti sono 9 oltre il pannello, e NON è caos**: quasi tutti sono
decisioni di prodotto deliberate e registrate — la vettorizzazione sta in
barra flottante «fuori dal pannello delle proprietà» per il censimento
bucket 1 (il file lo dice); la rimozione sfondo e i livelli magici hanno
pannelli specializzati propri; il catalogo App apre strumenti; la pagina
`/genera-immagini` è una superficie a sé con la sua coda a due fasi.
**Togliere questi bottoni per chiudere tutto in `ai-sidebar` sarebbe un
INDIETRO di prodotto**, non una cura.

**Il difetto vero è il plumbing, e sono TRE pattern diversi che fanno la
stessa cosa**: (1) gli hook di `features/ai/api/*` per la famiglia
`/api/ai/*`; (2) fetch grezzi per `/api/outpaint` e `/api/segmenta`; (3) la
fase tripla `avvia`/`ritira`/`conserva` per le immagini a coda. Ognuno
reimplementa da sé quota, errori e attese: è lì che un giorno divergono
(l'uno mostra il messaggio di quota, l'altro un errore generico), e la voce
61 — letta così — è legittima e **non risolta**.

## 3 · PROPOSTA — un ingresso solo nel PLUMBING, le porte restano dove sono

**Un solo modulo client, `src/features/ai/ingresso.ts`**, con un'operazione
tipizzata per ciascuna AI (`segmenta`, `outpaint`, `scriviTesto`, `traduci`,
`diagramma`, `generaImmagine` — con la fase tripla DENTRO — `trascrivi`):
tutti i punti della tabella lo richiamano. Lì dentro, una volta sola:
controllo di quota consumata, mappa dei codici d'errore in messaggi
legibili, telemetria delle chiamate, gestione dell'attesa. Le porte UI
(pannelli, barra flottante, pagine) restano esattamente dove sono: cambia
CHI fa la chiamata, non DOVE si preme.

- **File toccati quando partirà**: il modulo nuovo + i ~9 punti elencati che
  ne importano le funzioni (sostituzione meccanica del corpo dei fetch, le
  UI non cambiano forma).
- **Sforzo**: 1–2 sessioni (gli hook di `features/ai/api` sono già metà del
  lavoro: il modulo li assorbe e aggiunge le tre famiglie mancanti).
- **Se invece la voce 61 va letta alla lettera** («una porta sola da cui
  passa ogni AI»): la forma onesta è che il modulo unico diventi l'UNICO
  posto che parla con le rotte AI, e ogni bottone resta dove è — che è
  esattamente la stessa proposta. La differenza la decide Marco: portelli
  visivi chiusi in un pannello (sconsigliato: spezzerebbe i flussi già
  collaudati) o un solo condotto tecnico (consigliato).

---
*Misura e proposta consegnate da Gemello 1 (incarico 182). Nessun file sotto
`src/` toccato; i punti citati sono misurati con `git grep` su
`origin/main`@`1f3daf37`, con file e riga.*
