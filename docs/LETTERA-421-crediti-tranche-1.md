# LETTERA 421 — I CREDITI DIVENTANO LEGGE (tranche 1)
**Codice · ramo `gemello2/421-crediti-tranche-1` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La misura è fusa (`docs/MISURA-410-crediti.md`, lettera 410). Marco ha DECISO il 18/9:
- **1 credito = 0,015 €** (la premessa della misura, confermata).
- **Minimo 1 credito** per ogni operazione che consuma (l'arrotondamento per eccesso è legge, non dettaglio).
- **Le operazioni a costo zero** (trascrivi-audio, traduzione-immagine, canvas-ai) **restano a 0 crediti ma con un freno: 500 al giorno per utente**. Oltre: il muro esistente (429), come per la quota mese.
- Le quote **non cambiano numero**: Free 40 / Pro 400 / Ultra 1200 — da oggi si leggono «crediti al mese».
- ⚠️ **Arresto della 410, regola assoluta**: il campo `usate` esiste anche per le canzoni (`src/app/api/[[...route]]/musica.ts:86`). **Il percorso canzoni NON si tocca**: niente `musica.ts`, `motore.ts`, `conferma-ordine.ts`.

## COSA C'È OGGI
Tutto misurato e scritto in `docs/MISURA-410-crediti.md` (fuso in main): la catena in 8 passi, i NOVE punti esatti con file:riga, i test che si rompono. Rileggi il documento: è il capitolato. `COSTI_STIMATI_EURO` sta in `src/features/ai/tetto.ts`; il confronto è `usate >= tetto` in `decidiTetto`; la lettura è `SUM(n)` in `consumo-ai.ts:38`; 5 chiavi i18n (ai.muro.mese, ai.muro.giorno, ai.expand.quotaEsaurita, ai.expand.restanti, video.voce.quota) e `quota-ai-card.tsx:43-65` ha italiano hard-coded FUORI i18n.

## COSA DEVI FARE
1. **`creditiDi(uso)`** al posto di `costoStimatoEuro` come unico peso: tabella dei crediti = ceil(euro/0,015): vettoriale 6, outpaint 4, livelli 4, voce 3, schizzo 2, remove-bg 2, generate-image 1, magic-eraser 1, ingrandisci 1, segmenta 1 (sovrastima ~19×, dichiarata nel commento), trascrivi-audio/traduzione-immagine/canvas-ai 0.
2. **Peso in LETTURA**: `consumoDelMese` passa da `SUM(n)` a `SUM(n × crediti(operazione))` — `segnaConsumo` NON cambia, nessuna migrazione, nessun schema toccato. Dichiara nel commento che cambiare i pesi ricalcola il mese corrente retroattivamente (voluta: il credito è una tariffa viva, non un registro storico).
3. **Freno 500/giorno** per le sole operazioni a 0 crediti: un contatore giorno per (userId, operazione∈zero-cost) — oltre 500, `bloccoQuota` con la chiave `ai.muro.giorno`. Il conteggio giorno esiste già in `consumo_ai` (upsert mese+giorno): usalo, non aggiungere tabelle.
4. **Le 5 chiavi i18n** vanno riscritte per parlare di crediti, ×36 con traduzioni vere (il tuo registro: `tests/i18n-registro`). Il testo hard-coded di `quota-ai-card.tsx` entra in i18n con le stesse.
5. **Admin**: dove oggi si mostra `aiMese`, si mostra «crediti/mese» (naming e etichette, non nuovo pannello).
6. **Prove**: aggiorna i dieci file di prova elencati dalla misura (stessa forma, numeri in crediti); prova nuova per il freno 500/giorno (499 ok, 500 ok, 501 → muro con la chiave giusta) e per il minimo-1 (nessuna operazione a consumo vale 0 crediti).

## TERRITORIO — puoi toccare SOLO
`tetto.ts` · `consumo-ai.ts` · `quota.ts` · `quota-persona.ts` · `tetto-ai.ts` · `blocco-quota.ts` · `quota-ai-card.tsx` · le chiavi i18n citate e i loro 36 dizionari · i file di prova elencati dalla misura + le prove nuove.

## DIVIETI SPECIFICI
- **Zero migrazioni.** Zero tabelle nuove.
- **Il percorso canzoni non esiste** per te: `musica.ts`, `motore.ts`, `conferma-ordine.ts` intatti (una riga di diff lì = arresto).
- Non cambiare i numeri 40/400/1200: sono di Marco.

## CONDIZIONI DI ARRESTO
- Se `usate`/il conteggio mese risulta usato da un TERZO sottosistema oltre ad AI e canzoni → fermati e dillo.

## RICEVUTA
I nove punti toccati con file:riga, la tavola crediti copiata, i numeri delle prove, il conto i18n (chiavi × 36), e la frase «il percorso canzoni non è stato sfiorato» con il comando che lo dimostra (git diff --stat sul ramo).
