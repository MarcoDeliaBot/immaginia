# POSTILLA DEL CERVELLO ALLA LETTERA 452: l'autore e i ruoli li decide il server
**Gemello 2 · va eseguita INSIEME alla LETTERA 452, nello stesso ramo `gemello2/452-libro-proprietario-invitati` · scritta il 29/9/2026**

Valgono tutte le regole della 452. Dove la 452 e questa postilla si toccano, vale la postilla.

## IL RISCHIO CHE LA 452 APRE

Oggi la POST del libro (`src/app/api/[[...route]]/libro-collaborativo.ts`) accetta **dal client** due cose che decidono chi scrive:
- l'**autore** di ogni operazione: `operazioneSchema`, `autore: z.string()` a `:37`;
- la mappa dei **ruoli**: `corpoSchema`, `ruoli: z.record(z.enum(["autore","editore","lettore"]))` a `:46`.

`riceviOperazioni` (`:176`) usa tutte e due per i filtri di ruolo del nucleo.

Finché scrive solo il proprietario non è un buco. **Con gli invitati sì**:
- un invitato può mandare `autore: <id del proprietario>` e **firmare come lui**;
- può mandarsi `ruoli: { <sé>: "autore" }`.

## LA REGOLA
1. **L'autore lo decide il server.** Un'operazione con `autore` diverso dall'utente della sessione → **403**, e nessuna scrittura: niente riscritture silenziose.
2. **I ruoli li decide il server.** Il modello è binario, dentro o fuori (Marco, 21/9): chi supera `autorizza` scrive, punto. La mappa `ruoli` mandata dal client **non conta più**. Toglila dallo schema, e il pannello del libro smette di mandarla.
3. **Le prove**, in aggiunta a quelle della 452:
   - l'invitato che manda `autore` uguale al proprietario → 403, e il deposito non cambia;
   - l'invitato che manda `ruoli` → rifiutati o ignorati, come dice lo schema nuovo;
   - le operazioni dell'invitato restano registrate col **suo** id;
   - le prove del tampone del 15/9 restano verdi, senza cambiarle.

## TERRITORIO
Lo stesso della 452: `libro-collaborativo.ts`, il pannello del libro, le prove.

## RICEVUTA
Aggiungi alla ricevuta della 452:
- il `file:riga` dove il server fissa l'autore e dove sparisce la mappa dei ruoli;
- le quattro prove nuove.
