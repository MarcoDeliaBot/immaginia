# PROPOSTA VOCE 134 — collaborazione simultanea (tranche 0: solo architettura, zero codice)

*Gemello 1, 6/9/2026 — documento di sola lettura per la revisione. Unico contenuto del ramo `claude/309-collaborazione-simultanea`.*

## 1. CHE COSA FANNO DAVVERO I TRE MODULI OGGI (letti per intero)

La misura rovescia la premessa della lettera: **la voce non parte da zero — parte da metà**. Il disegno del 25/8 aveva già diviso la voce in due tappe («tappa A: sondaggio ogni 2-3 secondi… tappa B: un domani un WebSocket», scritto nero su bianco nelle intestazioni), e la tappa A è **costruita e provata**:

### `collaboration.ts` (1.251 righe) — C1–C3 **più un trasporto a polling già vivo**
Link/ruoli/commenti/versioni, sì — ma non solo: c'è già un **log di operazioni** (`projectOps` con `seq` crescente) e una **presenza** (`projectPresence`, finestra 10 s). Gli endpoint di lettura rispondono `{ ops, cursore, presenti, ruolo }` con **egress dopo cursore** («la lettura risponde SOLO le operazioni dopo il cursore») e ingresso **idempotente** (`ON CONFLICT DO NOTHING` sull'id dell'operazione). C'è anche la strada ospite (`review/:token/ops`, con rate limit e privacy: agli ospiti solo nomi visibili, mai identificativi). ⚠️ La presenza però è **nominativa** (`{userId, nome}`): le **coordinate del cursore non esistono** da nessuna parte.

### `progetto-collaborativo.ts` (364 righe) — il motore di fusione concorrente, GIÀ SCRITTO E PURO
È `libro-collaborativo.ts` (voce 151) generalizzato dal libro al canvas: operazioni con **clock logico**, registro **ultimo-vince per CAMPO** (chi sposta e chi colora lo stesso oggetto sopravvivono entrambi), ordine stabile `(clock, autore, id)` — mai una moneta in aria —, **permessi respinti alla fonte**, pagina dentro la chiave (`p::<pagina>::<oggetto>`, voce 229), `diffFoto` per trasformare i gesti in operazioni, sanatura dei fantasmi. Le «modifiche concorrenti» del criterio **sono già risolte**, a livello per-campo, con regole scritte e provate.

### `sondaggio-progetto.ts` (697 righe) — il cliente della tappa A
Ogni 2,5 s: fotografa il foglio → `diffFoto` → consegna le operazioni → chiede «cosa c'è dopo il mio cursore?» → applica ai vincitori calcolati dal nucleo. Riconnessione come strada normale (la coda resta, il cursore non avanza, il re-invio non duplica), consapevole delle pagine, caricato con import dinamico (chunk suo). L'intestazione dichiara l'obiettivo: **«che le operazioni arrivino da qui o un domani da un WebSocket non cambia una riga della fusione»**.

**Verdetto**: il criterio è rosso perché cerca `WebSocket|awareness|yjs|Y.Doc|liveblocks` — e quel trasporto manca davvero. Ma ciò che il criterio chiama «presenza, cursori e modifiche concorrenti» è fatto per ⅔: le modifiche concorrenti ci sono (kernel puro), la presenza c'è (nominativa, HTTP), mancano **il bus in tempo reale** e **i cursori-coordinate**.

## 2. ⚠️ SEGNALAZIONE SOVRAPPOSIZIONE CON LA VOCE 151 (come chiesto, precisa)

La sovrapposizione **non è un rischio: è già un fatto architetturale**. `progetto-collaborativo.ts` È `libro-collaborativo.ts` generalizzato (dichiarato nella sua intestazione); i due kernel convivono nello stesso folder. Le regole di fusione sono le stesse tre («(clock, autore) vince, per-campo, permessi alla fonte»). Di conseguenza la regola da fissare ORA per chi eseguirà: **il trasporto della tappa B va costruito UNO, al livello del log di operazioni del progetto**, e la voce 151 deve consumare QUELLO — il nucleo del libro è già nella forma giusta per riceverlo («che arrivino da qui o da un WebSocket non cambia una riga»). Due trasporti per lo stesso bisogno sarebbero il difetto esatto che la lettera teme; la proposta è scritta perché non possa succedere.

## 3. TRASPORTO IN TEMPO REALE — la proposta: un bus di notifica, NON una nuova autorità

**Il log REST resta l'autorità** (persistenza, idempotenza, cursore, permessi). Il bus in tempo reale fa solo **fan-out**: «ci sono operazioni dopo il cursore N» + battiti di presenza + coordinate cursore. Chi riceve la notifica **usa i lettori già esistenti** per prendere le ops dal proprio cursore — e se il bus cade, il sondaggio della tappa A è già il percorso di recupero: nessun codice nuovo per la resilienza, la resilienza c'è.

**Vincolo Vercel, verificato**: le funzioni serverless di Vercel non tengono WebSocket persistenti — il bus va fuori dalle funzioni. Opzioni con prezzo (fonti: [pusher.com/channels/pricing](https://pusher.com/channels/pricing/), [ably.com/pricing](https://ably.com/pricing/), [supabase.com/docs/guides/realtime/pricing](https://supabase.com/docs/guides/realtime/pricing)):

| Opzione | Gratuito | Poi | Nota |
|---|---|---|---|
| **Ably** (consigliata) | 200 connessioni di picco, 6M messaggi/mese | Standard **$29/mese** | presence built-in; canali per progetto |
| Pusher Channels | 100 connessioni, 200k messaggi/**giorno** | Startup **$49/mese** | presence channels; il free si esaurisce in fretta |
| Supabase Realtime (broadcast) | 200 connessioni | ~$25/mese + eccedenze $10/1.000 conn | porterebbe un secondo Postgres accanto a Neon |
| Cloudflare Durable Objects | no free vero | ~$5/mese (Workers Paid) | massimo controllo, ma un pezzo di server da scrivere e tenere vivo |
| Server Node proprio | il box c'è | un VPS ~$5/mese | un secondo processo in produzione da gestire |

**Consiglio**: Ably. È l'unico con il free tier che regge un pilota vero (200 connessioni), presence incluso, e l'integrazione è un endpoint di auth in `collaboration.ts` + un client sottile. La forma client resta quella che il sondaggio ha già: `attaccaBus` affianca `attaccaSondaggio`, che degrada a ritmo lento (5 s) quando il bus è vivo, veloce (1-2 s) quando è caduto.

## 4. PRESENZA E CURSORI IN UN EDITOR FABRIC

- **I cursori NON sono oggetti Fabric**: sono un **overlay HTML sopra il telaio del canvas** — stessa lezione del bleed della voce 267: ciò che è di un altro utente non può finire negli export né nel progetto. Puntatore + fiammifero col nome (i nomi effimeri della presenza esistono già).
- **Coordinate nello spazio del FOGLIO**: si convertono dalla coordinata schermo con la matrice del workspace (`calcTransformMatrix`), le stesse trasformazioni che il riflusso (voce 152) usa a inverse; così il cursore regge zoom, pan e autoZoom senza ricalcoli lato mittente.
- **Rete senza sommergerla**: invio **sotto throttling 15-20 Hz con coalescing** (un solo messaggio in volo: se ne arriva un gesto nuovo, si fonde col pendente — il mittente non coda), fuori dal bus ops; lato ricevente **interpolazione** (lerp) a frame per fluidità, e **decadimento**: chi non si muove per ~15 s o chiude il foglio sparisce. Un cursore fermo costa zero messaggi.
- **Selezione altrui**: quando un collaboratore seleziona un oggetto (evento già noto al client), l'overlay ne contorna la sagoma con il suo colore di presenza — la parte di Canva che costa meno di tutto e si capisce subito.
- La presenza nominativa esistente (10 s) si sposta sul canale presence del bus (heartbeat gestito dal provider); l'endpoint HTTP resta per il sondaggio di recupero.

## 5. MODIFICHE CONCORRENTI — tenere il kernel, non portare Yjs

**Proposta: tenere l'ultimo-vince-per-campo già scritto.** I compromessi, dichiarati:

- **Perde** solo l'ultima scrittura sullo STESSO campo dello STESSO oggetto in una finestra di conflitto (es. due spostano lo stesso testo nello stesso istante): lo storico resta nel log, e le tre risposte difficili (fusione deterministica, granularità per-campo, permessi alla fonte) sono già scritte e provate.
- **Yjs** darebbe convergenza carattere-per-carattere, ma qui servirebbe: un doppio modello (Y.Doc ↔ fabric) da tenere allineato, la migrazione del log `projectOps` esistente, la riscrittura di sondaggio e libro, e un meccanismo di undo che Fabric non conosce. Costo settimane, beneficio reale quasi nullo su un editor di blocchi (non di testo corridoio): i conflitti per-campo veri sono rari e già gestiti con grazia.
- Il bus notifica; **non decide nulla**: la convergenza resta tutta del nucleo, che è ciò che rende tappa A e tappa B una cosa sola.

## 6. STIME (per pezzo, come chiesto)

| Pezzo | Giorni | Note |
|---|---|---|
| Trasporto: bus realtime (auth endpoint + client + degrado sondaggio) | **2–3** | Ably o Pusher; il polling resta il recupero |
| Presenza avanzata + cursori (overlay, throttle, interpolazione, selezione altrui) | **2–3** | la presenza nominativa esiste; manca coordinate+overlay |
| Merge concorrente | **0,5–1** | già costruito (`progetto-collaborativo`): solo hardening e2e multi-client |
| **Totale voce** | **~5–7** | contro i 10–15 stimati altrove: la tappa A esiste |

Costo ricorrente: **$0 fino a ~200 connessioni contemporanee** (Ably free), poi $29/mese.

## 7. QUELLO CHE SPECTA A MARCO (decisioni, non a chi esegue)

1. Provider del bus: Ably (consigliato) vs Pusher vs Durable Objects.
2. Confermare che gli **ospiti** (link review, già serviti dal poll) viaggino anche loro sul bus.
3. Ritmo del sondaggio residuo quando il bus è vivo (proposta: 5 s) e finestra presenza (oggi 10 s).

*Zero righe di codice sono state scritte in questo giro, come da lettera. I tre moduli letti per intero, non toccati.*
