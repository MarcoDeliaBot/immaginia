# LETTERA 454 — VOCE 89: LA REGISTRAZIONE DELLA CAMPAGNA E IL RIQUADRO «DA DOVE ARRIVANO»
**Dati · ramo `gemello2/454-campagna-registrazione` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La lettera 443 ha consegnato la CATTURA (campagna-cattura.ts, prove 8/8, cookie dichiarato al carattere) e si è fermata dove la legge comanda: la tabella user non ha un campo per ospitare i valori. **Marco ha deciso il 21/9: SÌ alla tabella `user_campagna`.** Ora si registra e si mostra.

## COSA C'È OGGI
`src/lib/server/campagna-cattura.ts` (la cattura, fusa), `tests/campagna-443.test.ts` (8/8), la proposta di schema dentro `docs/MISURA-443-parametri-di-campagna.md` (perché una tabella laterale e non jsonb: il riquadro Admin chiede un GROUP BY per sorgente sui 30 giorni — diretto sulla tabella), e gli agganci d'iscrizione dichiarati dalla 443: `users.ts:249` (signup con password) e il createUser dell'adapter OAuth in `auth.ts` (per chi entra con Google/GitHub).

## COSA DEVI FARE
1. **La migrazione** per `user_campagna` (userId PK/FK, sorgente, medio, campagna, riferimento, creatoIl) — numero libero, verifica in `drizzle/` (0022 è della 424; prendi il prossimo). Rito completo: SQL puro, journal, snapshot cumulativo, ricevuta. **NON si applica**: in produzione applica ZCode col rito 194.
2. **La registrazione all'iscrizione**: nei DUE punti citati (password e OAuth), best-effort come `betaStorico` — il cookie si legge, si pulisce con `campagna-cattura`, la riga si scrive; se il cookie non c'è, nessuna riga (iscrizione organica = nessuna campagna, è un DATO, non un buco). L'aggancio nel middleware dichiarato dalla 443 (una riga, alla prima visita) entra.
3. **Il riquadro Admin «Da dove arrivano»**: conteggio iscritti per sorgente, ultimi 30 giorni, sola lettura — la SELECT GROUP BY della proposta. Sotto `src/app/admin/`, con la guardia dei ruoli di casa.
4. **i18n**: le chiavi del riquadro ×36.
5. **Prove**: utm → cookie → iscrizione → riga con i valori puliti; iscrizione senza campagna → nessuna riga; il taglio a 200 in registrazione; il riquadro raggruppa e conta; un utente senza riga non rompe il riquadro; la guardia Admin respinge i non-ruoli.

## TERRITORIO — puoi toccare SOLO
La migrazione nuova + rito · `users.ts` (il punto d'iscrizione) · l'adapter OAuth in `auth.ts` (solo il createUser) · il middleware (la riga della cattura) · la sezione Admin nuova · le chiavi i18n · le prove.

## DIVIETI SPECIFICI
- Nessun servizio esterno, nessun tracciamento fra siti, il cookie resta quello dichiarato dalla 443 (stesso formato, stesso Max-Age).
- La migrazione NON si applica da sola: rito 194.
- Non toccare la cattura: è consegnata e provata; se ti manca qualcosa, fermati e dillo.

## CONDIZIONI DI ARRESTO
- Se uno dei due punti d'iscrizione non è agganciabile senza riscritture (firma diverse, flussi diversi) → fermati con la mappa: si registra solo dove è pulito, l'altro si dichiara.

## RICEVUTA
La migrazione, i due agganci (file:riga prima/dopo), il riquadro con la sua SELECT, le prove con numeri, il conto i18n ×36.
