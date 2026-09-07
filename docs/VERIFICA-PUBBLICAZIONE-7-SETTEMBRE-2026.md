# Verifica prima della pubblicazione — 7 settembre 2026

Marco ha chiesto di controllare gli errori e pubblicare le sei novità su
www.immaginia.com. L'autorizzazione a pubblicare è già presente. Questo rapporto
documenta il nuovo controllo; la precedente consegna online resta conservata
nel tag `consegna-marco-2026-09-07-sei-percorsi`.

## Correzioni e riscontri

| Problema | Intervento | Verifica |
| --- | --- | --- |
| La prova delle schede App cercava le traduzioni nel vecchio dizionario generale. | Legge il dizionario effettivamente caricato dal pannello, controllando tutte le chiavi del registro. | Prova corretta verde; suite unitaria completa verde. |
| La prova del limite di richieste pretendeva sei operazioni entro 50 ms e falliva sotto carico. | La fixture rende esplicitamente scaduta la finestra in PGlite. L'upsert vero deve prima negare il sesto consumo, poi ripartire dal primo. | Prova corretta verde; nessuna modifica al limite di produzione. |
| Le anteprime riservate di Analisi e Generazione in serie lanciavano `notFound()` durante l'importazione, anche nella build di collaudo. | Il controllo viene eseguito nel rendering e riconosce la modalità di collaudo già usata dalle altre anteprime. | Build normale: entrambe le richieste HTTP restituiscono 404, senza `unhandledRejection` all'avvio. Verifica browser in corso. |
| Il controllo dei dizionari ricostruiva per ogni frammento gli stessi testi e lo stesso grafo di import. | Calcola il grafo una sola volta; registratori, copertura e controprove restano specifici per ciascun dizionario. | Le 129 righe del rapporto sono identiche, comprese tutte le misure. Nuova esecuzione: 24,919 s; la precedente era ancora attiva dopo 3 min 44 s. |
| Nel frattempo main aveva ricevuto nuovi comandi per Note, Cronologia e barra pagine. | Integrato `0c99d8c8` nel ramo della consegna, con merge `931fbb78`. | Nessun conflitto. Il collaudo comprende la nuova disposizione. |

## Verifiche concluse

- `npm run check` completo su Linux, Node 22, terminato con codice 0.
- 5.933 prove unitarie: 5.924 passate, 9 TODO, nessuna fallita; anche il
  passaggio con raccolta della copertura è verde.
- TypeScript, lint, sicurezza delle dipendenze, coerenza della roadmap,
  traduzioni, controlli del rilascio e build: verdi.
- Il solo aggiornamento della cache del grafo è successivo all'avvio del
  controllo completo: verificato separatamente sulla stessa build, con rapporto
  identico. Non vengono cambiati i tetti o le eccezioni.
- Peso totale editor nella build normale: 1.689.865 byte non compressi su
  1.690.000; 518.403 byte compressi su 520.000. Il margine non compresso è di
  soli 135 byte: la prossima funzione dovrà guadagnare spazio prima di aggiungerne.
- Guardie delle due pagine di sviluppo: richieste HTTP reali, 404 per entrambe.
- `npm run staging` completo: avviato, esito ancora da registrare.

Le prove usano dati locali o risposte simulate. Non attestano la contesa fra
connessioni reali del database, né sostituiscono la verifica dopo il deploy.
Il warning noto di `@huggingface/transformers` rimane dichiarato. La build
normale del banco senza credenziali emette anche `MissingSecret`; il progetto
Vercel ha `AUTH_SECRET` configurata. Il collaudo usa una chiave locale fittizia.

## Configurazione che manca per il rilascio

Il file `.env.local` del checkout Linux non contiene `DATABASE_URL`.
Il comando `immaginia-run` non la passa al migratore. Su Vercel la variabile
esiste in Production come **Sensitive**: il valore non è recuperabile tramite
la normale lettura del pannello o della CLI. Non va cancellata né ricreata per
estrarla. [Documentazione ufficiale Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables).

È stato chiesto a Marco soltanto il percorso di una copia locale già disponibile,
senza incollare credenziali in chat. Va poi configurato l'accesso del solo
controllo di migrazione, allineata la copia installata del publisher e verificata
la fotografia dello schema. Il confronto delle modifiche rispetto a main non
mostra nuovi file in `drizzle/`, cambiamenti a `src/db` o al migratore eseguibile.

Questa verifica non ha interrogato né modificato Neon. Eventuali derive o
migrazioni pregresse non vanno adottate automaticamente per far passare il
rilascio. Il rito conserva controlli, staging, backup e verifica dell'esatto
commit servito da www. Lo stato di produzione si aggiornerà qui soltanto con
la ricevuta effettiva.

## Prove conservate

I log completi restano nella cartella di lavoro `immaginia-sei-novita`:
`release-review-check.log` (primo giro, due errori),
`release-review-repairs.log`, `release-review-check-fixed.log`,
`release-review-budgets-cached.log`, `release-review-dev-guards.log` e
`release-review-staging.log`. Il primo fallimento resta conservato.

Ingresso ai lavori e alle guide: [indice per Marco](INDICE-MARCO.md).
