# COLLAUDO 439 — Le tabelle dell'editor, dal vivo (voce 154)

**Collaudo utente, non costruzione.** Data: 22/9/2026, su `origin/main` @
`09b20a3e`. Ambiente: banco PGlite (`db-locale-finto`, migrazioni applicate) +
`next dev -p 3036` + sessione fabbricata per l'utente seminato `utente-439`.
Zero chiamate AI (le tabelle non ne usano).

**Esito in una riga — il passo che conta**: **SALVA-RIAPRI: TUTTO TORNA** —
il JSON del canvas è di 19.001 byte identici prima e dopo il ricaricamento
(estrazione completa via `window.__ed.canvas.toJSON()`), e a vista la tabella
riappare con intestazione viola, i tre titoli e le righe scritte.

**Esito del giro completo: funziona dall'inizio alla fine. 12 passi percorsi,
0 difetti di prodotto, 0 cure, 4 note (2 d'ambiente, 2 di comportamento).**

Prove in `docs/prove/154/` (01 → 12, più `esportato.png`, `esportato.pdf`,
`canvas-prima.json`, `canvas-dopo.json`, `confronto-celle.json`); il percorso è
riproducibile con `docs/prove/154/percorso-439.mjs`.

## Il percorso, passo per passo

| # | passo | esito | prova |
|---|---|---|---|
| 0 | sessione + dashboard | la cookie fabbricata apre il cockpit loggato | 01-dashboard.png |
| 1 | crea progetto (blank) | l'editor apre su `/editor/<id>` | 02-editor.png |
| 2 | prima apertura | Tour Rapido chiuso con «Salta» (passo legittimo) | — |
| 3 | Elementi → «Tabelle» | la sezione con righe, colonne e il bottone d'inserimento | 03-vista-tabelle.png |
| 4 | inserisci 3×3 | `table-add` → tabella sul foglio, selezionata, **pannello di modifica aperto** | 04-tabella-inserita.png |
| 5 | scrivi 6 celle | la mappa `cella-r-c` seleziona e `cella-testo` scrive: Piatto/Prezzo/Margherita/5 €/Diavola/7 € | 05-celle-scritte.png |
| 6 | aggiungi riga | `table-riga-aggiungi` → quattro righe | 06-riga-aggiunta.png |
| 7 | estrazione canvas | 19.001 byte di JSON, presi come verità | 07-prima-del-salvataggio.png |
| 8 | Ctrl+S | salvataggio senza «Riprova» | 08-salvato.png |
| 9 | **riapri (reload)** | **canvas ri-estratto: 19.001 byte IDENTICI, 9 testi = 9 testi, zero perdite** | 09-riaperto.png |
| 10 | esporta pannello | l'«Esporta» della barra apre l'elenco (11 formati visibili) | 10-pannello-esporta.png |
| 11 | esporta PNG | download vero: `esportato.png`, PNG 1080×1080 RGBA | 11-export-png.png + file |
| 12 | esporta PDF | download vero: `esportato.pdf` (intestazione %PDF-1.3, 41 KB) | 12-export-pdf.png + file |

## Dove funziona

Tutto. In dettaglio: l'inserimento dalla vista Tabelle di Elementi
(`table-add` → `addTable`, asincrono con caricamento pigro di `table-render` —
il percorso attende 1,5 s e trova la tabella centrata); la selezione con clic
sul centro del foglio; il **pannello di modifica** si apre col bottone
«Modifica tabella» che la toolbar offre quando una tabella è selezionata
(`toolbar-table`, `toolbar.tsx:274`); la scrittura delle celle con la mappa
`cella-r-c` + `cella-testo`; l'aggiunta riga a caldo; il salvataggio e la
riapertura senza perdite; gli export PNG e PDF veri.

## Dove si interrompe

**Da nessuna parte.** Tutti i dodici passi passano al primo giro dopo la
calibrazione dei selettori del percorso.

## Note (non difetti)

1. **[ambiente] L'indicatore dev di Next (`nextjs-portal`) intercetta i clic**
   in `next dev` sul lato sinistro: rimosso via script dal percorso (in
   produzione non esiste).
2. **[ambiente] Il Tour Rapido apre alla prima sessione dell'editor**: passo
   legittimo del percorso nuovo-utente, chiuso con «Salta».
3. **[comportamento] Il pannello di esportazione si CHIUDE quando un export
   parte**: per esportare PNG e PDF di seguito si riapre due volte. Non è un
   difetto (il download è la conferma), ma un secondo formato costa due clic.
4. **[comportamento] Il pannello di modifica tabella richiede il bottone della
   toolbar**: la selezione da sola non basta, e non esiste un altro ingresso
   (il doppio clic è la strada per MODIFICARE LE CELLE sul foglio, diversa).
   Coerente col grafico (stessa regola), lo si registra.

## Cure

**Zero.** Nessun difetto di prodotto: nessuna interruzione del giro, nessuna
perdita di dati, export validi (PNG con firma verificata, PDF con intestazione
verificata).

## Registri

- Criterio `voce-154`: resta rosso per il contatore cieco ai percorsi Windows
  (stesso difetto dell'attrezzo citato dalla lettera stessa): i **sette
  importatori** di `tables-modello.ts` ci sono e questo collaudo prova che la
  funzione VIVE nell'editor, dall'inserimento all'export.
- Prove unitarie della famiglia (tables-*) non ritoccate.
