# LETTERA 452 — VOCE 151: IL LIBRO COLLABORATIVO È DI CHI LO possiede E DI CHI È INVITATO
**Autorizzazioni · ramo `gemello2/452-libro-proprietario-invitati` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
Il tampone del 15/9 (voce 151) ha chiuso il buco grosso: la rotta risponde SOLO al proprietario del progetto (l'estraneo riceve 404 senza sapere che il libro esiste). Ma il tampone è un muro, non una porta: **nessun altro può accedere, nemmeno chi DOVREBBE**. Marco ha deciso il 21/9 il modello vero:

> **Il libro collaborativo è del PROPRIETARIO + GLI INVITATI.**

Chi possiede il progetto vede e scrive; chi viene invitato esplicitamente dal proprietario vede e scrive; tutti gli altri, nemmeno l'esistenza.

## COSA C'È OGGI
Il tampone: la dipendenza `autorizza(libroId, userId)` in libro-collaborativo.ts con default che verifica `projects.userId` (prova dedicata: la scrittura dell'estraneo non tocca mai il deposito). La tabella user non ha campi liberi per inviti (l'arresto della 443 l'ha confermato per le campagne): **serve una tabella nuova** — invito_libro (libroId, userId invitato, invitatoDa, creatoIl; PK doppia) — e quindi una MIGRAZIONE (numero libero, verifica in drizzle/). La scrivi tu, **non la applichi**: in produzione applica ZCode col rito 194.

## COSA DEVI FARE
1. **La migrazione** per `invito_libro` (rito completo, SQL puro, journal, snapshot, ricevuta).
2. **Il modello nel codice**: `autorizza` diventa «proprietario OPPURE invitato» — la lettura della tabella inviti; il proprietario semper; l'estraneo sempre 404. Le rotte GET e POST passano tutte dallo stesso verdetto (il tampone ha UN solo punto: il modello si cambia lì).
3. **Il gesto dell'invito**: il proprietario invita per handle o email, nel pannello del libro (il minimo: input + lista degli invitati + revoca). Chi non è ancora utente non si invita (niente email esterne in questa lettera).
4. **i18n**: le chiavi nuove ×36 (invito, revoca, lista).
5. **Prove**: proprietario sì; invitato sì (legge e scrive); invitato revocato → 404 al giro dopo; estraneo → 404 (le prove del tampone restano verdi senza cambiarle); auto-invito impossibile; l'invitato vede solo i libri dove è invitato.

## TERRITORIO — puoi toccare SOLO
La migrazione nuova + rito · `libro-collaborativo.ts` (il punto del verdetto) · il pannello del libro (il gesto minimo) · la rotta d'invito · le chiavi i18n · le prove.

## DIVIETI SPECIFICI
- Niente ruoli a gradi (editore/lettore…): il modello è binario, dentro/fuori — Marco lo ha detto così.
- Niente inviti a chi non ha un account; niente link magici.
- La migrazione NON si applica da sola.

## CONDIZIONI DI ARRESTO
- Se il tampone attuale ha più di un punto di verdetto (la 404 si decide in due posti) → fermati e disegna: il modello si cambia in UN punto o non si cambia.

## RICEVUTA
La migrazione, il punto unico del verdetto (file:riga), la matrice proprietario/invitato/revocato/estraneo con le prove, il conto i18n ×36.
