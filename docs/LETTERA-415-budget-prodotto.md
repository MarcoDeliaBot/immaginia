# LETTERA 415 — LA VALVOLA DA 100 € (budget di prodotto)
**Codice · ramo `gemello2/415-budget-prodotto` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La misura è fusa (`docs/MISURA-411-budget-globale.md`, lettera 411). Marco ha DECISO il 18/9:
- **Il budget di prodotto è 100 € al mese.**
- Regola non negoziabile (già scritta nella misura): **il gratis ripiega sul motore gratuito, i paganti proseguono SEMPRE**. Il prodotto non si spegne mai: nessun 503, nessun muro totale.
- La cifra si cambia **dal pannello Admin senza deploy** (il documento `limiti-piani.ts`, CHIAVE_LIMITI `limiti.piani.v1`, già esiste e ha rotta Admin).

## COSA C'È OGGI
Misurato in `docs/MISURA-411-budget-globale.md`: la query del totale scritta per intero (SUM(n × euro) su `consumo_ai` con i pesi in join VALUES); il funnel passa TUTTO da `statoTetto` (`src/lib/server/tetto-ai.ts:92`) — 18 punti chiamanti + 9 `bloccoQuota`, zero rotte da toccare; `tettoGlobaleRaggiunto(userId)` è globale per persona, il prodotto non ha nessuna valvola.

## COSA DEVI FARE
1. **La valvola dentro `statoTetto`**: se il costo del prodotto nel mese corrente ≥ budget → i non-paganti prendono il ripiego gratuito con `motivo: "tetto-di-uso"` (il meccanismo esiste); i paganti proseguono col premium, identici a oggi. Il tetto personale resta la legge per ciascuno: se il tetto personale blocca prima, nulla cambia.
2. **Memoria breve**: il totale si misura lazy con TTL 60 secondi (la misura ha già scritto il rischio: sforo di un TTL per istanza — accettabile perché la valvola non ferma i paganti). Il clock è iniettabile: le prove non dormono.
3. **Il numero sta in `limiti-piani.ts`**: un campo unico di prodotto accanto agli override per piano, default `100` (euro), modificabile dalla rotta Admin esistente senza deploy. Leggi il documento dei limiti e segui la sua forma.
4. **Zero chiavi i18n nuove**: l'utente vede il ripiego che esiste già (`motivo: "tetto-di-uso"`). Se un giorno si vorrà distinguere «per economia di prodotto» dal «tuo tetto», è una decisione di marca separata — NON in questa lettera.
5. **Prove**: budget pieno → non-pagante ripiega, pagante passa (con frontiera: un utente Pro a tetto personale pieno NON salta il proprio tetto perché il budget è pieno — e viceversa); cache: due chiamate ravvicinate = una query (clock finto); budget alzato da Admin → la valvola si apre senza deploy; mese nuovo → la valvola riparte.

## TERRITORIO — puoi toccare SOLO
`tetto-ai.ts` · `limiti-piani.ts` (+ il suo tipo/validazione) · la rotta Admin dei limiti SOLO se serve esporre il campo nuovo · le prove (nuove + quelle di statoTetto da aggiornare).

## DIVIETI SPECIFICI
- **Mai bloccare i paganti.** Una riga che possa rispondere 429/503 a un pagante per motivo budget = arresto immediato.
- Zero migrazioni (il campo vive nel documento JSON dei limiti).
- Non toccare `interruttore-ai` (sta a monte, è emergenza, un altro mondo).

## CONDIZIONI DI ARRESTO
- Se `statoTetto` risulta attraversato anche da flussi NON AI (pagamenti, canzoni…) → fermati e dillo: la valvola andrebbe altrove.

## RICEVUTA
Le cinque righe del comportamento (copiate dalla misura) con il test che le fissa una per una; dove sta il campo e come Marco lo cambia dal pannello; i numeri delle prove; il conto byte se lo statoTetto cresce (il primo caricamento non deve pagare).
