# MISURA 299 — Il pulsante «Suggerimenti» non esiste più su main (14/9/2026)

**Incari­co 1 (voce 299 — difetto segnalato da Marco il 7/9)** · verificato su
`origin/main`@`12c48a1b`. **Zero righe di codice toccate**: la rimozione era
già consegnata e fusa. Questo documento è la misura che lo dimostra, con le
schermate prima/dopo richieste.

## 1 · Il Passo 0 doppio, risposto

**Il pulsante esiste ancora?** **NO.** Tre commit lo documentano e sono tutti
antenati di `origin/main` (verificato con `git merge-base --is-ancestor`):

| commit | cosa fa |
|---|---|
| `a856828b` (8/9, 23:38) | «Toglie il pulsante viola flottante richiesto da Marco» — rimosso `help-fab` in basso a destra |
| `dc02cfa8` | «Integra P11: rimuove il pulsante viola flottante dall editor» |
| `047aead7` | «P11: verifica il consenso mobile anche senza pulsante flottante» |

L'indizio P11 del registro era giusto — e la rimozione è andata oltre la
segnalazione: non solo annotata, eseguita.

**Quale candidato era, a `file:riga`**: il **secondo** — `help-fab` in
`src/features/editor/help/help-assistant.tsx` (voce 274). Il diff di
`a856828b` rimuove da lì (pre-rimozione: righe 108-120) il pulsante
`data-testid="help-fab"`, `fixed bottom-[calc(84px+env(safe-area-inset-bottom))] right-3`,
`rounded-full grad-magia`, icona `Sparkles` — esattamente il cerchio viola ✨
in basso a destra descritto da Marco. Il **primo candidato era un falso
indirizzo**: `pannello-assistente-tela.tsx` / `suggerisciPer` è il pannello AI
Canvas (voce 153), montato nella barra AI — non ha nessun pulsante flottante.

## 2 · L'ARRESTO non scatta: la funzione dietro resta viva

L'assistente «Come funziona» (`HelpAssistant`) è ancora montato
(`editor.tsx:59`) e si apre dal **menu Aiuto della colonna sinistra** (il «?»
— commento in `help-assistant.tsx:31`). Toglierne il trigger flottante non ha
seppellito nessuna funzione: la rimozione aveva già spostato l'accesso al
posto stabile («Aiuto dal menu della colonna sinistra e focus del tutorial
restituito allo stesso pulsante» — ricevuta di `a856828b`).

## 3 · Le schermate prima/dopo (progetto nuovo, nulla di selezionato)

In `docs/prove/299/`: 8 PNG, presi con Playwright su build di produzione.

| | 1440 | 390 |
|---|---|---|
| **PRIMA** (`a60c4ba1`, padre della rimozione) | `prima-giorno-1440.png` · `prima-notte-1440.png` | `prima-giorno-390.png` · `prima-notte-390.png` |
| **DOPO** (`12c48a1b`, main) | `dopo-giorno-1440.png` · `dopo-notte-1440.png` | `dopo-giorno-390.png` · `dopo-notte-390.png` |

Misura numerica del FAB (getBoundingClientRect sul vivo):
- **PRIMA**: presente in 4/4 — 1440: `x=1372, y=832, 51px`; 390: `x=326, y=709, 51px` (giorno e notte identici).
- **DOPO**: `data-testid="help-fab"` **assente** in 4/4 — nessun elemento.

## 4 · Cosa resta vivo, dichiarato

- `HelpAssistant` (voce 274) continua a esistere e ad aprirsi dal menu Aiuto.
- `pannello-assistente-tela.tsx` / `suggerisciPer` (voce 153) è un'altra cosa
  (il pannello AI Canvas nella barra AI): non era il pulsante di Marco e non è
  stato toccato.
- Nessun arresto: nessuna funzione è raggiungibile solo dal pulsante tolto.
