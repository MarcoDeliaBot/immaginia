# INCARICO — ChatGPT (operatore): consumi Vercel, credito esaurito con anticipo — 31/8

> Presa scritta nella tavola PRESE del ROADMAP. Ricevuta = esportazioni/screenshot
> della console + il rapporto finale a Marco (Regola 23: vale ciò che si può
> ispezionare). Lavori SULLA CONSOLE Vercel: il CODICE non lo tocchi — ogni cura
> che richiede codice la proponi nel rapporto e la fa il processo normale
> (gemelli/ZCode).

## Il fatto (misurato oggi, 31/8)

Piano Pro, ciclo **14 ago → 14 set**. Il credito incluso di **$20 è FINITO il
31 agosto**: due settimane d'anticipo. Addebiti on-demand iniziati ($0.04).
Dai grafici: consumo medio ~$0,5-1/giorno ma **picchi da $3,7-4,3 nei giorni
28-31 agosto**, e **Fluid Active CPU a 39 ore ($5,07)** nella voce «Vercel
Functions». A questo ritmo il ciclo si chiude con **$25-35 di extra**: cioè le
~30€ che Marco non vuole pagare alla cieca.

## Obiettivo

1. Sapere **chi** consuma (prodotto, progetto, rotte).
2. Separare **lavoro legittimo** (traffico vero, i giorni di fusione con suite
   e2e e deploy) dagli **sprechi** (rotte API senza cache martellate dai bot,
   cron troppo frequenti, pagine SSR pesanti senza caching, funzioni che
   girano per niente).
3. Fermare gli sprechi dove si fa dalla CONSOLE, proteggere il budget, e
   proporre le cure da codice come proposte.

## PASSO 1 — Misura (prima di toccare QUALSIASI cosa)

Dalla console Vercel di `marcodeliabot's p...`:
1. **Usage → Current Billing Cycle → By Product**: esporta/screenshot del
   Consumption Breakdown (giornaliero). Salva tutto in una cartella di log
   condivisa, non in scatti sparsi.
2. **Usage → By Project**: quanto pesa ciascun progetto (se ce n'è più di uno).
3. **Tab Functions / Observability**: le rotte con più **Active CPU** (le ore
   si mangiano lì). Vuoi la TOP 10 rotte per CPU-tempo e per invocazioni.
4. **Cron Jobs** (in `vercel.json` e nella scheda Cron): quanti sono, ogni
   quanto girano, e cross-check con le ore di CPU: un cron ogni 5 minuti che
   fa lavoro pesante è un sospettato primario.
5. **Deployments**: quanti build nel ciclo (ogni push su main = build; le
   fusioni di questi giorni sono parte del picco — va documentato, non è
   spreco).
6. **Firewall/Bot protection**: è attivo? Quanto traffico bot arriva sulle
   rotte costose (157K Edge Requests: quanto è umano)?

## PASSO 2 — Diagnosi scritta

Un rapporto breve con le tre colonne: **consumo → chi l'ha causato → legittimo
o spreco**. Esempi di verdetto: «cron X ogni minuto = 12 ore CPU/ciclo →
spreco», «rotta /api/... chiamata 40K volte da bot senza cache → spreco»,
«i picchi 28-31/8 = giorni di fusione con suite e2e e 5 build/giorno →
legittimo, è il nostro lavoro». I numeri li prendi dalla console, non a
memoria.

## PASSO 3 — Cure dalla console (SÌ puoi farle tu)

1. **Spend Management**: imposta il tetto degli addebiti on-demand a **$10**
   per questo ciclo (è la protezione che impedisce la fattura a sorpresa;
   segna a Marco DOVE si cambia se vuole alzarlo/abbassarlo). Se la console
   pretende una conferma, è il gesto di Marco: fermati e chiedi.
2. **Bot protection / firewall**: se la diagnosi mostra bot su rotte costose,
   attiva la protezione bot e, se serve, una regola di rate-limit SOLO sulle
   rotte fatte apposta (mai su rotte di pagamento né su /api/auth).
3. **Cron**: se un cron è manifesto spreco (frequenza ingiustificata),puoi
   SOSPENDERLO dalla console SOLO se il suo scopo è ridondante (documento il
   perché); se è funzionale (es. sveglia del cestino, sonda consumi), NON lo
   tocchi e lo proponi nel rapporto.
4. Ogni modifica console la documenti: schermata PRIMA, schermata DOPO, e la
   riga «cosa ho cambiato e perché» nel rapporto.

## NON fare (nessuna eccezione)

- Niente modifiche a DNS/domini, niente rotazione di segreti, niente
  cancellazione di deployment storici.
- Niente modifiche al codice o a `vercel.json` (anche solo per aggiungere
  cache header): quello è lavoro da ramo, lo proponi.
- Niente spegnimento di integrazioni/webhook (Auth, Stripe, GitHub) senza
  ordine espresso di Marco.
- Se una tua azione produce un errore visibile sul sito: riporta SUBITO com'era
  prima (hai gli screenshot del PASSO 1) e annulla.

## Ricevuta attesa (a Marco)

Le esportazioni del PASSO 1 · il rapporto-diagnosi con i treVerdetti · la lista
delle cure applicate in console (prima/dopo) · la proiezione aggiornata del
costo a fine ciclo DOPO le cure · le cure da codice PROPOSTE (una riga ciascuna:
rotta, spreco, cura, guadagno stimato). Le proposte da codice poi le trasformo
io in voci e prompt.
