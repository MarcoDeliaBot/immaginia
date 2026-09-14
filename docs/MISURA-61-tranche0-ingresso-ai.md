# MISURA 61-tranche 0 — UN INGRESSO SOLO PER L'AI: censimento e proposta

**15 settembre 2026** · voce **61** del registro (Cantiere), incarico 8 ·
tranche 0: misura e proposta, **zero codice di prodotto**. Misurato su
`origin/main`@`12c48a1b` con `git grep` sui sorgenti; aggiornamento della
misura dell'incarico 182 (`docs/PROPOSTA-182-ingresso-ai.md`, 5/9, su main
`1f3daf37`): nove giorni di fusioni dopo, il censimento cambia.

---

## 1 · CENSIMENTO — i punti d'ingresso AI raggiungibili dall'utente, a file:riga

**Il pannello AI** (`ai-sidebar.tsx`): usa gli hook di `features/ai/api/*`
(`use-generate-image`, `use-write-text`, `use-magic-design`,
`use-generate-deck`, `use-translate-text`) più fetch diretti:
`/api/ai/translate` (`ai-sidebar.tsx:176`), `/api/outpaint` (`:311`),
`/api/ai/prompt-italiano` (`:442`). Cancelli: quota AI + freno condiviso
(dentro `/api/ai/*` e `/api/outpaint`) e tetto globale 162.

| # | punto d'ingresso (file:riga oggi) | rotta / motore | cancelli attraversati | tipo |
|---|---|---|---|---|
| 1 | `magic-layers-sidebar.tsx:404` | `POST /api/segmenta` → fal SAM 2 | quota AI + freno (lato rotta) | remota a costi |
| 2 | `remove-bg-sidebar.tsx` (BiRefNet Lite 512 **nel browser**, dichiarato a `:25`) | locale, **zero server/chiavi** | — | locale |
| 3 | `apps-sidebar.tsx` — scheda Upscale del catalogo App (icona Scaling, `apps-sidebar.tsx:42`) | strumento dedicato | propri dello strumento | locale |
| 4 | `floating-toolbar.tsx` + `use-vectorizza.ts` | vettoriale **locale** (imagetracerjs, nel browser) | — | locale |
| 5 | `properties-panel.tsx:23-24` | `useWriteText` + `useTranslateText` → `/api/ai/*` (OpenRouter) | quota AI + freno | remota |
| 6 | `diagram-sidebar.tsx` — **oggi NON è più AI**: le regole sono locali (`diagramma-da-testo.ts`, motivo enumerato, nessun `/api/ai/`) | — | — | **cambiata dal 5/9: de-acquisita** |
| 7 | `genera-client.tsx:339` (`/api/ai/prompt-italiano`) e `:642` (`/api/ai/generate-image/avvia`) + `ritira`/`conserva` — la pagina `/genera-immagini` | fase tripla a coda (Replicate/Space) | quota AI + tetto globale | remota a costi |
| 8 | `admin-blog-ai.tsx:47-67` | la stessa fase tripla per le immagini del blog | auth admin + quota | remota a costi |
| 9 | `video/page.tsx:2636` | sottotitoli → `POST /api/video-trascrivi` (faster-whisper self-host) | — | remota nostra |

**I punti NUOVI dal 5/9** (fusioni di stanotte e della settimana):

| # | punto (file:riga) | rotta / motore | cancelli | tipo |
|---|---|---|---|---|
| 10 | `hero-sidebar.tsx:222` (`generaSfondo`) | `useGenerateImage` → il generatore dell'editor (voce 232); prompt col divieto di scritte (`sfondo-hero.ts:17-18`) | quota AI + freno (lo stesso del generatore) | remota a costi |
| 11 | `musica-media.tsx` / `genera-musica.tsx` → `/api/musica` | musica AI (voce 65) | quota AI | remota a costi |
| 12 | `musica-libera-pannello.tsx` (+ `musica-media.tsx:28` Openverse) | `/api/musica-libera/ricerca` e `/scarica` (voce 238): Openverse CC0/CC-BY, cache, firma, SSRF chiuso | rate-limit per IP + firma | remota **senza costi** |
| 13 | `gruppo-aiuto-ai.tsx:123` (pannello proprietà, sezione Aiuto AI) | `POST /api/vettoriale` — vettoriale AI (voce 60/150, Recraft v3, 0,08 $/immagine) | Pro 403 → freno → quota → tetto → consumo a successo | remota a costi |
| 14 | pannello AI Canvas (voce 153): `pannello-assistente-tela.tsx` + rotta `/api/canvas-ai` (`route.ts:119`) | proposta **locale deterministica** (il nucleo `ai-canvas.ts`); la rotta esiste con i freni (387) | freno condiviso (stesso schema delle rotte AI) | locale oggi |
| 15 | `help-assistant.tsx` — l'assistente «Come funziona» | nessuna AI: guida statica | — | **non-AI** (fuori censimento AI, citato perché il suo FAB viola era il difetto della voce 299, tolto il 8/9 con `a856828b`) |

Dentro il pannello AI valgono le cinque famiglie già censite dal 5/9;
OpenRouter è toccato da `ai.ts`, `ai-sidebar.tsx` e `utils/deck.ts`.

## 2 · DUPLICATI e DISTINTI

**Duplicati (stessa funzione, più porte) — 3 famiglie:**

1. **Generazione immagini**: 4 porte (pannello AI, `/genera-immagini`,
   hero-sfondo `generaSfondo`, blog-ai admin) sulla stessa fase
   `avvia → ritira → conserva`. La funzione è una; le UI sono legittime
   (contesti diversi), il *plumbing* no: ogni porta reimplementa quota,
   attesa e messaggi.
2. **Riscrivi/traduci testi**: 2 porte (pannello AI e pannello proprietà)
   sugli stessi endpoint `/api/ai/*` con gli stessi hook.
3. **Vettoriale**: 2 metà divise per architettura — la vectorizzazione
   locale (imagetracer, barra flottante) e la vettoriale AI (Recraft, da
   `gruppo-aiuto-ai`) non si conoscono: la seconda propone, la prima
   rifinisce, ma nessun percorso le collega.

**Distinti davvero** (funzioni uniche, nessuna sovrapposizione): segmenta
(livelli), rimozione sfondo (locale), upscale (locale), musica AI, musica
libera, trascrizione video, AI canvas locale.

**Il cambiamento dal 5/9**: il punto 6 della vecchia misura (diagramma) è
uscito dall'AI (regole locali enumerate); entrano musica libera (12),
vettoriale AI (13) e AI canvas (14, locale deterministica). Il totale sale
da 10 a 14 punti d'ingresso, ma il numero giusto per la proposta è
**3 famiglie di plumbing**, non 14 porte da chiudere.

## 3 · PROPOSTA — tranche 0: un condotto unico, le porte restano

La misura del 5/9 regge e si raffina: **il difetto non è la dispersione
delle porte (sono decisioni di prodotto) ma il plumbing triplo**. Proposta:

- **Un solo modulo client, `src/features/ai/ingresso.ts`**, con
  un'operazione tipizzata per famiglia (segmenta, outpaint, scriviTesto,
  traduci, diagramma, generaImmagine-con-coda, musica, trascrivi,
  vettoriale): dentro, una volta sola, controllo quota consumata, mappa
  errori → messaggi leggibili, gestione dell'attesa, telemetria.
- **Le porte UI restano esattamente dove sono** (pannelli, barra flottante,
  pagine): cambia CHI chiama, non DOVE si preme.
- **Prove da adattare**: le smoke che stubbano le rotte a livello di rete
  (`smoke-quota-ai`, `smoke-consumi-ai`, `smoke-rimuovi-sfondo`,
  `test-hero-sfondo-ai-232`, `test-musica-lettore-237` e le immagini a coda)
  **non cambiano**: stubbano l'HTTP, non il client. Cambiano i test che
  montano il client diretto se il modulo assorbe `features/ai/api/*`:
  stimo **3-5 file di prove** da ritoccare (gli hook testati restano, il
  modulo li delega).
- **Costo in byte**: il modulo è un riordino (le funzioni esistono sparse):
  stima **±0** sul pacchetto iniziale dell'editor se il modulo viene
  importato dove già si importano gli hook; da confermare col solito
  `test:budgets` prima/dopo (il tetto non si alza: regola 18).
- **Sforzo**: 1-2 sessioni (il censimento è fatto; la sostituzione è
  meccanica e per famiglia).

## 4 · GIUDIZIO DI FILOSOFIA D'USO («potentissimo dentro, giocattolo fuori»)

- **Contro un pannello AI unico che assorbe tutte le porte**: il giocattolo
  fuori guadagna poco (la voce è Pro, quindi non è la porta di chi entra) e
  l'utente esperto perde i contesti (la vectorizzazione in barra flottante
  sta lì perché il gesto è lì). Il censimento del 5/9 l'aveva già detto e
  i fatti confermano.
- **A favore del condotto unico**: l'utente base non vede NESSUNA
  differenza (zero carico cognitivo in più); l'utente esperto guadagna
  messaggi d'errore e attese coerenti su tutte le AI — divulgazione
  progressiva fatta bene è coerenza interna, non meno superfici.
- **Il confine onesto**: la proposta non crea un menu «AI» che raccoglie
  tutto (sarebbe l'inverso della filosofia: metterei la macchina in faccia
  a chi non l'ha chiesta).

## ARRESTO rispettato

Zero codice di prodotto toccato. La proposta (condotto unico nel
plumbing, porte UI dove sono) torna a Marco: se approva, la tranche 1 è
1-2 sessioni di sostituzione meccanica col censimento di questo
documento come check-list.
