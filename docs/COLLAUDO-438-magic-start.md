# COLLAUDO 438 — Magic Start dal vivo (voce 148)

**Collaudo utente, non costruzione.** Data: 22/9/2026, su `origin/main` @
`09b20a3e`. Ambiente: banco PGlite (`db-locale-finto`, migrazioni applicate) +
`next dev -p 3035` + sessione fabbricata per l'utente seminato `utente-438`
(idioma della smoke 292). **Zero chiamate AI a pagamento**: il flusso Magic
Start è locale e deterministico (il nucleo `magic-start.ts` compone la proposta
dal prompt, senza chiamare nessun modello).

**Esito: il giro funziona, dall'inizio alla fine. 10 passi percorsi,
0 difetti di prodotto trovati, 0 cure, 3 note (2 d'ambiente, 1 dichiarata).**

Le prove fotografiche stanno in `docs/prove/148/` (01 → 09 + 3b); il percorso
è riproducibile con `docs/prove/148/percorso-438.mjs`.

## Il percorso, passo per passo

| # | passo | esito | prova |
|---|---|---|---|
| 0 | sessione | la cookie fabbricata apre la dashboard loggata | 01-dashboard.png |
| 1 | crea progetto | il cockpit «Crea» (blank) crea il progetto e porta in editor | 02-crea-progetto.png |
| 2 | prima apertura | il **Tour Rapido** dà il benvenuto (1/4) | 03-editor-aperto.png |
| 2b | chiudi il tour | «Salta»: il foglio è libero | 03b-tour-chiuso.png |
| 3 | pannello AI | il «?» della barra apre il menu Aiuto → voce AI (**due clic**) | 04-pannello-ai.png |
| 4 | Magic Start | la schermata con l'intento, le **tre vesti** con anteprima vera e il contatore | 05-magic-start.png |
| 5 | intento | «Menu della pizzeria Da Gino con le specialità della casa» | 06-intento.png |
| 6 | generazione | `magic-start-vai` → la proposta compare **istantaneamente** sul foglio: titolo «Menu Pizzeria Gino Casa» in Caveat + slot foto | 07-risultato.png |
| 7 | feedback | toast + il misuratore d'accessibilità in pagina dice «Contrasto 17:1 — ottimo» | 07-risultato.png |
| 8 | Ctrl+S | salvataggio: nessun «Riprova», l'autosalvataggio prosegue | 08-salvato.png |
| 9 | riapertura (reload) | la proposta sopravvive: titolo, font e slot identici, miniatura aggiornata | 09-riaperto.png |

## Dove funziona

Tutto il giro. In particolare, le cure della tranche del 15/9 si vedono dal
vivo: il **riconoscimento dello scopo** e l'estrazione titolo/avanzo (il titolo
«Menu Pizzeria Gino Casa» è il primo pezzo dell'intento, non una parafrasi), il
**deposito di sessione** (il prompt resta se si cambia pannello), le **tre
vesti** con anteprima HTML dei font veri (Caveat tra loro).

## Dove si interrompe

**Da nessuna parte.** Il percorso si chiude: dopo la riapertura l'utente ha il
suo libro di partenza pronto da modificare.

## Note (non difetti)

1. **[ambiente] L'indicatore dev di Next copre la barra laterale in basso a
   sinistra** in `next dev` (elemento `nextjs-portal`): in produzione non
   esiste. Il percorso lo rimuove via script (dichiarato nello stesso script).
2. **[ambiente] `/api/quest` risponde 503 sul banco**: il servizio quest non è
   parte dell'ambiente locale; non tocca Magic Start.
3. **[dichiarato] Il rettangolo grigio accanto al titolo è lo slot foto
   (voce 258 in attesa)**: il contratto dello slot (`slot-foto-<ruolo>`) è
   dichiarato nella griglia di mercato; le foto vere sono la tranche dopo.
   Comportamento atteso, non un difetto.
4. **[osservazione] Un intento «menu» ricade in scopo `generale`**: la
   tassonomia degli scopi (invito, promozione, citazione, annuncio, generale)
   non ha una voce «menu», e il ripiego onesto è `generale` — il toast lo dice
   («Questo è un punto di partenza: sposta, cambia, cancella»,
   `ai.magicStart.sugg.generale`). Aggiungere uno scopo «menu» sarebbe una
   decisione di prodotto, non una cura.

## Cure

**Zero.** Nessun difetto di prodotto trovato: nessuna delle interruzioni
previste (pannello assente, bottone muto, proposta vuota, proposta persa al
reload) si è verificata. Le tre note sopra sono ambiente o tranche dichiarate.

## Registri

- Criterio `voce-146`: non rilevante qui. Il criterio `voce-148` resta rosso
  per il difetto noto del suo contatore (cieco ai percorsi Windows — la
  lettera stessa lo dichiara falso): i quattro importatori ci sono
  (`ai-sidebar.tsx`, `utils/ai-canvas.ts`, `magic-start-render.ts`,
  `magic-start-sessione.ts`) e questo collaudo prova che il giro **vive**.
- Prove unitarie della famiglia: `magic-start-*.test.ts` (le controprove del
  15/9) — non ritoccate.
