# LETTERA 417 — LA PROVENIENZA NON MUORE (voce 127, il buco)
**Dati · ramo `gemello2/417-provenienza-storicizza` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
Il collaudo del ciclo completo della provenienza (voce 127, fuso il 16/9, blocchi «Cinque fusioni» di CONTINUA) ha trovato UN buco esatto, verificato riga per riga:

> **Cancellare lo stile sorgente porta via in cascata la pubblicazione RITIRATA** (FK `onDelete: cascade`) **e la radice di provenienza delle copie circolanti muore.**

Marco ha deciso il 18/9: **sì alla riparazione, per STORICIZZARE** — non si stacca e basta la cascata: ciò che era pubblico e poi ritirato resta una TRACCIA STORICA che tiene viva la radice di provenienza delle copie circolanti.

## COSA DEVI FARE
1. **PASSO 0 (misura)**: ripercorri la catena del collaudo 127 e nomina le tabelle e le FK esatte coinvolte (stile sorgente → pubblicazione → ritiro → copie → provenienza). Metti la mappa in testa alla ricevuta: è il terreno su cui si lavora.
2. **La riparazione per storicizzazione**: cancellare lo stile sorgente NON deve più cancellare a cascata ciò che serve alle copie circolanti a dimostrare da dove vengono. Le pubblicazioni ritirate diventano righe storiche (tombstone): chi guarda una copia in circolazione risale alla catena COMPLETA — sorgente (cancellato ma ricordato: id, nome al momento della cancellazione, data) → pubblicazione → ritiro → copia. Niente «provenienza sconosciuta».
3. **La migrazione** (0022, SQL puro come le ultime): lo schema nuovo + il riempimento delle tombstone per le righe già orfane SE esistono (PASSO 0 verifica: il buco ha già mangiato qualcosa in produzione o no — misura, non presumere).
4. **Le regole del registro (già legge in casa)**: ricevuta in `drizzle.__immaginia_migrations`, snapshot cumulativo, journal — la migrazione si scrive ma **non si applica**: l'applicazione in produzione è del migratore di ZCode (rit 194). In ricevuta dichiara: pendente, non applicata.
5. **Prove**: cancella sorgente con pubblicazione ritirata → la copia circolante ha la catena completa (id, nome storico, date); cancella sorgente senza pubblicazioni → nessuna tombstone inutile; il collaudo 127 esistente si estende e passa col passo nuovo del ciclo (cancella-sorgente incluso).

## TERRITORIO — puoi toccare SOLO
Lo schema (`schema.ts`) · la migrazione 0022 (+ snapshot/journal/meta secondo il rito scritto in `drizzle/README` o nell'ultima migrazione fusa) · il modulo di provenienza coinvolto dal PASSO 0 · il collaudo 127 e le prove nuove.

## DIVIETI SPECIFICI
- **Zero superfici UI nuove**: la tombstone si VEDrà in un secondo tempo (scheda provenienza); qui si costruisce il dato che non muore.
- Non toccare le pubblicazioni ATTIVE: il ciclo pubblico→ritira per i vivi resta com'è.
- La migrazione NON si applica da sola: niente script che corra su produzione.

## CONDIZIONI DI ARRESTO
- Se la cascata passa per una tabella di terzo livello che il PASSO 0 non si aspettava (categorie, like, gallery…) → fermati e disegna la mappa completa prima di scrivere SQL.

## RICEVUTA
La mappa PASSO 0 con file:riga, il SQL della 0022 commentato riga per riga, l'esito della misura «orfani già esistenti in produzione: sì/no/quanti», le prove con numeri.
