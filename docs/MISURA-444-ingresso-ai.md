# MISURA 444 — VOCE 61, TRANCHE 2: l'ingresso unico dell'AI — prima si guarda cosa c'è sui rami

**21 settembre 2026** · voce **61** del registro, lettera 444 · tranche 0 di
questa lettera: misura, **zero codice di prodotto**. Misurata su
`origin/main`@`09b20a3e` (CONTINUA del 18/9) nel worktree `misura-444`,
con i due rami fetchati: `claude/61-condotto-ai` e
`claude/61-ingresso-ai-tranche0`.

---

## 1 · LA NOTIZIA CHE CAMBIA LA LETTERA: le tranches 0 e 1 sono GIÀ IN main

La lettera chiede di guardare i rami prima di costruire la tranche 2.
Guardati. Risultato: **non c'è nulla da recuperare dai rami — è tutto
già fuso in `origin/main`.**

| ramo | tip | `merge-base --is-ancestor` contro origin/main | blob del lavoro |
|---|---|---|---|
| `claude/61-ingresso-ai-tranche0` | `bacc5d72` | **ANTENATO** — fuso per merge | `docs/MISURA-61-tranche0-ingresso-ai.md` = `1daf4f67`, identico byte per byte |
| `claude/61-condotto-ai` | `d49d239b` | **ANTENATO** — fuso per merge | `src/features/ai/ingresso.ts` = `266c37c8`, identico byte per byte |

Controprova di contenuto su main: `ai-sidebar.tsx` chiama `inviaAi`/`postaAi`
(3 occorrenze); i cinque file importano `@/features/ai/ingresso`
(genera-client, video, ai-sidebar, magic-layers-sidebar, gruppo-aiuto-ai —
le «6 chiamate, 5 file» della ricevuta del condotto). I commit di fusione
`bacc5d72` e `d49d239b` stanno nella storia di main.

**La trappola misurata e scartata**: il ref locale `main` di questo clone è
invecchiato (`ff3492c3`): contro QUEL ref entrambi i rami risultavano «non
antenati» con 407/358 commit avanti. Fetchato `origin` e confrontato con
`origin/main` vero (`09b20a3e`), il giudizio si rovescia: fusione completa,
zero commit unici. Regola confermata: si misura contro `origin/main`
fetchato, mai contro il ref locale.

## 2 · COSA HA CONSEGNATO LA TRANCHE 1 (il condotto, già al lavoro su main)

`src/features/ai/ingresso.ts` (153 righe): `postaAi` (:61), `inviaAi` (:83),
`interpretaPromptItaliano` (:137), il tipo `EsitoAi` (:23). Dentro: la POST
col corpo letto come TESTO, la tassonomia 403 paywall / 429 quota-ai coi
numeri / 429 freno col codice / resto guasto, l'header `X-Quota-AI-Restanti`,
la telemetria via `performance`. Le porte UI sono rimaste dove erano.

## 3 · LA TRANCHE 2 DEFINITA DAL CODICE (cosa resta fuori, a file:riga su main)

Tre famiglie di plumbing sopravvivono al condotto — le stesse tre del
censimento, ridotte ma non assorbite:

**A · La fase tripla `avvia → ritira → conserva`** — due porte con fetch
grezzi sulla rotta `/api/ai/generate-image/*`:

- `genera-client.tsx` (`/genera-immagini`): `/avvia` :631, `/ritira` :652,
  `/conserva` :750. (Il file importa il condotto per
  `interpretaPromptItaliano`, ma NON per la generazione.)
- `admin-blog-ai.tsx`: `/avvia` :47, `/ritira` :56, `/conserva` :67.

Le due porte condividono GIÀ le frasi (`src/lib/frasi-generazione.ts`, con
`use-generate-image.ts`) — condividono le PAROLE, non il PLUMBING.

**B · I sette hook `src/features/ai/api/*`** — `use-generate-deck`,
`use-generate-image`, `use-magic-design`, `use-magic-eraser`,
`use-remove-bg`, `use-translate-text`, `use-write-text`. Trasporto: il
client RPC tipizzato di Hono (`client` da `@/lib/hono`), NON il condotto.
`use-generate-image` reimplementa da solo la fase `avvia`/`ritira`
(maxDuration 60, sveglia propria, frasi condivise). Montati da tre file:
`ai-sidebar.tsx`, `hero-sidebar.tsx` (generaSfondo, voce 232),
`properties-panel.tsx`.

**C · Fetch AI residui fuori da entrambi** — `diagram-sidebar.tsx:144`
(`POST /api/ai/diagramma`), `genera-musica.tsx` e
`musica-libera-pannello.tsx` (`/api/musica*`). (Falso positivo scartato:
`magic-punto.ts:21` cita `/api/segmenta` solo in un commento di contratto.)

**Il varco già chiuso**: il lato server non si tocca — 13 rotte `.post` in
`app/api/[[...route]]/ai.ts`, intatte dalla tranche 1. La tranche 2 è tutta
lato client.

## 4 · IL CRITERIO voce-61 MISURA UN'ALTRA COSA — resta ROSSO, e non è il rosso dei rami

Output del criterio (`criteri/voce-61.mjs`) sul main di oggi:

> esito: **rosso**
> prova: l'unico file dell'editor che parla a /api/mcp è
> `src/features/editor/hooks/use-mcp-command-bridge.ts` (riceve i batch degli
> assistenti ESTERNI, /api/mcp/tokens); 357 file scanditi: nessun componente
> manda testo dell'utente al motore — ai-sidebar.tsx chiama /api/ai/* (otto
> pulsanti), non il motore comandi

Verificato a mano sui rami: anche `d49d239b` non aggiunge NESSUN chiamante
di `/api/mcp` oltre al ponte — la voce 61 (censimento e condotto) riguarda
tutta la famiglia `/api/ai`; il motore comandi MCP non è fra i 14 punti
d'ingresso censiti. Il criterio pretende una QUINTA cosa mai costruita su
nessun ramo: **un componente dell'editor che MANDA testo libero dell'utente
al motore comandi di `/api/mcp`** (una barra linguaggio-naturale che scrive
comandi, non un'altra porta AI). Oggi l'editor parla a `/api/mcp` solo per
RICEVERE: tokens :121, claim :76, complete :59 del ponte.

**Decisione per Marco** (l'arresto della lettera non scatta — nessun codice
da scrivere prima della scelta): il criterio va (a) staccato dalla voce 61 e
registrato come voce propria, oppure (b) tenuto in 61 come tranche 3
dichiarata. Finché la scelta non c'è, il rosso del criterio NON è un difetto
delle tranches fuse.

## 5 · PROPOSTA TRANCHE 2 (dal codice, senza nuovi censimenti)

1. **Fase tripla nel condotto**: `generaImmagineConCoda` in `ingresso.ts`
   che assorbe avvia/ritira/conserva con le frasi già condivise; le due
   porte (`genera-client`, `admin-blog-ai`) la montano. L'hook
   `use-generate-image` può delegare le due fasi allo stesso condotto
   tenendo la sua sveglia.
2. **Gli hook restano, il trasporto cambia**: la superficie `use-*` è il
   contratto di tre file; dentro, invocazioni passate per `inviaAi` invece
   che per il client RPC — o si dichiara il client RPC come secondo
   trasporto legittimo e la famiglia B esce dal perimetro. È la decisione
   che la tranche 2 aspetta.
3. **Musica e diagramma**: due chiamate ciascuna, migrabili in mezza
   sessione.

Sforzo stimato: 1-2 sessioni, meccanico, col censimento 61-tranche0 come
check-list. Il criterio voce-61 resta rosso in ogni scenario (misura la
quinta cosa, §4).

---

*Misura a zero codice: nessun file di prodotto toccato. Criterio girato nel
worktree su `origin/main`@`09b20a3e`.*
