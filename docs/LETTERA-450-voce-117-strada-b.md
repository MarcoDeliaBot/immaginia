# LETTERA 450 — VOCE 117, STRADA B: il costo al momento
**Dati · ramo `gemello2/450-generazione-costo-al-momento` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La misura 447 (fusa) descriveva due strade per legare ogni immagine generata alla sua generazione e al suo costo. **Marco ha deciso il 21/9: strada B, CON il costo congelato al momento della generazione.**

- **Strada B**: una sola colonna di collegamento `generazione_ai.chiave` (il join invece del duplicato) — una sola fonte del vero.
- **«Costo al momento»**: il costo si SCRIVE nella generazione quando avviene (la riga di `generazione_ai` viene completata col costo dell'operazione come vale oggi) — non si ricalcola dopo con il listino vivo: la storia non si riscrive.

## COSA C'È OGGI
Tutto in `docs/MISURA-447-immagine-generata.md` (fusa): lo schema di `immagine_generata` (v39, admin-migrations.ts:1337-1355), l'unico scrittore `salvaImmagineGenerataConEsito` (immagini-generate.ts:146, INSERT a :185-191), il punto cieco (la callback conserva di ai.ts:189 ha firma senza spazio per il modello — il valore c'è nello scope, non attraversa il confine), e le fonti dei valori: modello ai.ts:496/:769, fornitore `space-flux-schnell` (fornitori-immagine.ts:135), esito `EsitoTenuta`, costo `COSTI_STIMATI_EURO["generate-image"] = 0,015` che oggi NON passa (tetto.ts:37 — NULL per l'operazione più frequente; solo livelli lo passa, 0,06).

## COSA DEVI FARE
1. **La migrazione** (numero libero — verifica in `drizzle/` quale sia al momento della fusione; la 0022 è già presa dalla 424-provenienza): `generazione_ai.chiave` (FK verso la giacenza, NULL per le righe vecchie) + `generazione_ai.costoEuro` (numeric, NULL per le righe vecchie: il passato non si inventa). Rito completo: SQL puro, journal, snapshot cumulativo, ricevuta in `drizzle.__immaginia_migrations`. **NON si applica**: l'applica ZCode col rito 194.
2. **La scrittura al momento**: la callback conserva (ai.ts:189) si allarga per portare chiave e costo; `generazione_ai` riceve le due colonne PIENE alla generazione (modello e fornitore ci sono già — la 447 li ha trovati in scope: ora attraversano il confine). Il costo viene da `COSTI_STIMATI_EURO[operazione]` al momento del fatto.
3. **Il retro-collegamento onesto**: le generazioni vecchie restano con chiave NULL (dichiarato); NESSUNA retro-popolazione per chiave (non è derivabile con certezza) e NESSUNA per costo (il costo di ieri non si riscrive).
4. **L'Admin diventa rispondibile** (pannello consumi, admin-consumi.ts): costo per modello (GROUP BY), tasso di fallimento per fornitore, il costo della singola immagine. Le domande della misura 447 §4, ora col dato.
5. **Prove**: generazione riuscita → chiave e costo scritti al momento; generazione fallita → riga con esito, costo zero o il suo costo vero; righe vecchie → NULL e il pannello le conta come «senza costo» senza rompersi; privacy: nessun dato personale nuovo (confermato dalla misura).

## TERRITORIO — puoi toccare SOLO
La migrazione nuova + il suo rito · `ai.ts` (la callback e le due chiamate citate) · `immagini-generate.ts` (scrittura) · `admin-consumi.ts` (le letture nuove) · `admin-migrations.ts` (la v nuova) · le prove.

## DIVIETI SPECIFICI
- **La migrazione NON si applica da sola**: niente script che corra fuori dal banco; in produzione applica ZCode.
- Zero retro-popolazioni. Zero colonne su `immagine_generata` (la strada A è scartata).

## CONDIZIONI DI ARRESTO
- Se `generazione_ai` e la giacenza vivono in depositi diversi (il join non è possibile) → fermati e ridisegna.

## RICEVUTA
La migrazione commentata riga per riga, il punto esatto della scrittura (file:riga prima/dopo), le prove con numeri, il conto «righe vecchie senza costo» del banco.
