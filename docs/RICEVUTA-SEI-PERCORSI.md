# Ricevuta — sei percorsi guidati

**Aggiornamento del 7 settembre:** codice e documenti salvati su GitHub,
anteprima Vercel Ready. Leggere la [ricevuta aggiornata](CONSEGNA-7-SETTEMBRE-2026.md)
per i collaudi Linux, il collegamento online e il blocco del rilascio su www.

Le misure seguenti documentano la consegna originaria del **6 settembre 2026**.

Richiesta di Marco: «Tutte e sei, iniziando dalle prime due». Ramo:
`codex/six-product-workflows`, base `7f2705cd`. Il commit che contiene questa
ricevuta identifica la consegna; gli eventuali commit successivi vanno verificati
per le differenze che introducono.

## Risultato

| Percorso | Implementazione consegnata |
|---|---|
| Campagne | Collegamenti CSV tramite ID, confronto, conservazione delle eccezioni manuali, foto adattate al riquadro, applicazione protetta, annullamento, copia precedente scaricabile |
| Revisione cliente | Decisione legata alla revisione del progetto, controllo atomico, ricevute firmate e storico, rifiuto delle approvazioni superate |
| Foto prodotto | Nuove pagine con fondale da studio e ombra, prodotto originale conservato, anteprima e controllo umano |
| Annunci | 2–5 titoli con ipotesi, copie modificabili, ZIP con SHA-256 dei PNG, risultati CSV attribuiti alla versione esportata |
| Presentazioni | Scelta delle pagine per 3/5/10 minuti, essenziali e fonti conservate, TXT/JSON scaricabili, prova con cronometro |
| Ingresso gratuito | Download senza account, copia nel browser prima dell'iscrizione, recupero nell'account con tentativi idempotenti |

Guida completa: [Sei percorsi per lavorare con Immaginia](SEI-PERCORSI-GUIDATI.md).

## Verifiche eseguite

- Compilazione di produzione Next.js: riuscita, cartella isolata `.next-six-check`.
- TypeScript e lint: senza errori; nessuna soglia di qualità aumentata.
- Suite delle unità: verde; restano i casi già dichiarati come sospesi o da
  completare dalla suite generale. Le nuove prove non sono saltate.
- PostgreSQL locale/PGlite: rotte vere di revisione e creazione progetto.
  Approvazione, rifiuto della versione superata, idempotenza, revoca, ruolo,
  firma alterata, isolamento fra account e conservazione delle modifiche successive.
- Browser/Fabric reale: campagne, annullamento dopo cambio pagina, differenze
  manuali, nuova apertura, foto, ZIP e impronte dei PNG, risultati CSV, TXT/JSON,
  presentazione, selettore di file e recupero nell'account dopo un errore.
- Schermo da 390 px: controllo della finestra e dei comandi; strumenti flottanti
  sotto la finestra. Nessun errore JavaScript nelle nuove smoke.
- Revisione a due sessioni: area, risposta e approvazione della funzione esistente
  conservate. Revisione superata rifiutata anche nell'interfaccia.
- Prova gratuita: download reale, condivisione/salvataggio online ancora protetti,
  appunti e blocchi delle altre sessioni isolati. Stabilizzata la prova che leggeva
  il canvas prima della conclusione di annulla/ripristina: il nuovo controllo
  aspetta la conclusione effettiva, non un ritardo fisso.
- Traduzioni: alfabeto, segnaposto, ripieghi dichiarati e tono informale verificati.
- Registro delle prove, gruppi delle suite e coerenza roadmap: verificati;
  `lista` rigenerata dopo l'aggiornamento dei documenti.
- Controllo egress: verde. Riconosce ora il vero helper di autenticazione
  `protectServer`; una controprova sul sorgente della pagina amministrativa,
  privata del controllo d'accesso, viene correttamente bocciata. Non è stata
  aggiunta una cache pubblica a contenuti amministrativi.

La prima corsa generale ha segnalato quattro problemi: due import da rendere
differiti, il conteggio delle due nuove proprietà persistenti, un selettore
inesistente nella prova e un test che confondeva lista e dettaglio delle versioni
(i due import erano un unico caso fallito). Sono stati corretti e ricollaudati;
i limiti di prestazioni sono rimasti identici.

## Prestazioni

Misura sui manifesti prodotti dalla compilazione, includendo il caricamento
differito dell'editor:

| Misura | Risultato | Limite esistente |
|---|---:|---:|
| JavaScript totale per aprire l'editor | 1.682.854 byte | 1.690.000 byte |
| Stesso codice compresso | 516.660 byte | 520.000 byte |
| Righe del motore principale dell'editor | 2.097 | 2.110 |

Il selettore JSON usa il controllo nativo del browser e riapre realmente la
copia scaricata. Le funzioni nuove, il motore delle campagne, la presentazione
e l'interfaccia di recupero vengono caricati quando servono.

Correzione successiva del 6 settembre: «Percorsi guidati» era soltanto il nome
accessibile e il titolo di un'icona. Ora è testo visibile nel pulsante, prima
di File. Verificati testo effettivamente mostrato, apertura della finestra,
TypeScript, lint del componente e nuova compilazione di produzione. Le misure
qui sopra includono questa correzione. Le schede di collaudo già aperte prima
della modifica vanno ricaricate per vedere il nuovo pulsante.

## Confini della prova

- Nessuna query, migrazione o scrittura su Neon. Nessun progetto reale usato
  come banco di prova. Nessun nuovo servizio a pagamento attivato.
- I test del browser sostituiscono le API; i test delle rotte interrogano solo
  PostgreSQL locale. La contesa fra connessioni Neon reali non è stata simulata
  da PGlite. Non è una ricevuta di collaudo dell'infrastruttura di produzione.
- La revisione riguarda l'anteprima mostrata della prima pagina. La firma
  protegge la ricevuta nel sistema; il nome del cliente è autodichiarato.
  Il download delle decisioni è un riepilogo leggibile, non una firma elettronica
  verificabile autonomamente fuori dal servizio.
- Il contenuto è identificato con SHA-256 sia nella lettura PostgreSQL sia
  nella scrittura; la verifica della revisione avviene sotto il blocco del
  progetto. Le ricevute usano il segreto di autenticazione già configurato:
  se quel segreto viene sostituito senza conservare le vecchie chiavi, le vecchie
  ricevute non vengono considerate valide e occorre una nuova revisione.
- Restano i limiti di prodotto spiegati nella guida: 30 pagine, fondali semplici,
  titoli e risultati forniti dall'utente, durata stimata senza riscrittura AI,
  recupero nel medesimo browser e limiti delle richieste per progetti grandi.
- Runtime locale: Windows, Node 24.19, Next 15.5.21, Chrome. Il repository
  dichiara Node 22 per l'ambiente canonico: il percorso di pubblicazione deve
  eseguire i propri controlli Linux sul commit che verrà effettivamente integrato.
- Resta il warning noto di `@huggingface/transformers` sull'accesso a `import.meta`.
  La compilazione termina correttamente; non è stata silenziata una diagnostica.

## Riprodurre i controlli

Usare una copia locale senza credenziali di produzione. Le nuove prove sono
incluse nelle suite già registrate. Per il collaudo mirato:

```text
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run test:budgets
npm run test:i18n
npm run test:i18n-registro
npm run test:e2e-orphans
npm run test:suite-groups
```

Le smoke `smoke-campaign-updates`, `smoke-review-receipts` e
`smoke-six-workflows` usano un server locale con `NEXT_PUBLIC_E2E=true` e
`BASE_URL` impostato su quel server. Per il recupero autenticato della demo,
la smoke usa `AUTH_SECRET=local-six-workflows-test-only`: quel valore appartiene
soltanto al banco locale. Le prove non vanno indirizzate alla produzione.

**Non eseguito il 6 settembre:** fusione su main, invio a Vercel, prova su utenti reali,
attivazione di connettori Shopify/Meta/Google o nuova generazione AI commerciale.
