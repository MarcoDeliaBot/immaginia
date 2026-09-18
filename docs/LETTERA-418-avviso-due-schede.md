# LETTERA 418 — L'AVVISO MINIMO DELLE DUE SCHEDE (voce 120)
**Editor · ramo `gemello1/418-avviso-due-schede` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
Il collaudo di salva/riapri (voce 120, fuso il 16/9) trovò UN difetto di prodotto, dichiarato nei blocchi di CONTINUA:

> **Due schede sullo stesso progetto: vince l'ultima scrittura in silenzio.** Il server risponde 409, ma il retry automatico del client lo chiude e riscrive — chi lavorava nell'altra scheda non lo saprà MAI.

Marco ha deciso il 18/9: **sì all'avviso, versione MINIMA** — un avviso, non un sistema di sincronizzazione.

## COSA C'È OGGI
Il server GIÀ risponde 409 al salvataggio conflittuale (la difesa esiste ed è provata); è il client che lo chiude con il retry automatico. Trova il punto esatto (PASSO 0: dove sta il retry, file:riga) — è lì che l'avviso si innesta.

## COSA DEVI FARE
1. **Al 409, il retry silenzioso muore**: la seconda risposta conflittuale consecutiva (o la prima: decidi tu in base a com'è fatto il retry, e dichiaralo) smette di ritentare e apre l'avviso.
2. **L'avviso minimo** (un dialogo, due azioni, tre righe di testo):
   - «Questo progetto è stato modificato in un'altra scheda.»
   - **«Ricarica»** (consigliato) → ricarica il progetto dal server: quello che c'era in questa scheda si perde, detto chiaro.
   - **«Salva comunque»** → il retry riparte una volta, intenzionale: vince questa scheda.
   - Nessuna fusione, nessun diff, nessuna terza opzione: è l'avviso MINIMO chiesto da Marco.
3. **i18n**: le chiavi nuove ×36 con traduzioni vere (registro di casa).
4. **Prove**: due schede simulate (due client sullo stesso progetto): scheda A salva, scheda B salva → B vede l'avviso; «Ricarica» → B riporta il contenuto di A; «Salva comunque» → il progetto è di B e A al suo prossimo salvataggio vedrà a sua volta l'avviso; il vecchio percorso senza conflitto NON mostra nulla (nessun avviso fantasma); E2E del collaudo 120 aggiornato col passo nuovo.

## TERRITORIO — puoi toccare SOLO
Il modulo di salvataggio del client (dove sta il retry) · il componente avviso nuovo · le chiavi i18n nuove e i 36 dizionari · il collaudo 120 + prove nuove.

## DIVIETI SPECIFICI
- **Zero realtime, zero broadcast channel, zero sincronizzazione live**: è un AVVISO, la cura grande non è chiesta.
- Non toccare la risposta del server: il 409 è giusto com'è.
- Il contatore dei conflitti NON esce dai tentativi del singolo salvataggio (niente telemetry nuova).

## CONDIZIONI DI ARRESTO
- Se il 409 in produzione NON è chiuso dal retry ma da altro (un service worker, un interceptor condiviso che tocca altre rotte) → fermati e ridisegna il punto d'innesto prima di scrivere.

## RICEVUTA
Il punto del retry con file:riga, la matrice delle due azioni con le prove, il conto i18n (chiavi × 36), la conferma che il percorso senza conflitto è byte-identico a oggi.
