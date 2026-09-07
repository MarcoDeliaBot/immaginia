# Consegna a Marco — 7 settembre 2026

## Dove sono i lavori

L'[indice unico](INDICE-MARCO.md) raccoglie la roadmap canonica, il cantiere,
il piano con 40 idee e dieci prompt, le sei funzioni realizzate, i documenti
storici e le ricevute. Sono salvati nel repository privato di Immaginia.
Gli originali locali sono rimasti intatti.

Il ramo `codex/six-product-workflows`, commit `2af3b9ed`, conserva la consegna
originaria. Il ramo `codex/six-workflows-release` integra anche il lavoro
successivo fino a `main` `9d222d7a`, compreso il nuovo dock Note/Cronologia.
La [PR #44](https://github.com/MarcoDeliaBot/immaginia/pull/44) mostra le differenze
da integrare. La PR è una bozza, non un'attestazione di rilascio in produzione.

## Cosa si può aprire online

L'[anteprima dell'editor](https://immaginia-ih9u3jwjd-marcodeliabots-projects.vercel.app/demo)
è il deployment del commit `05a068c9`. Vercel lo dichiara **Ready**, ambiente
**Preview**, verificato il 7 settembre; anche lo stato GitHub è `success`.
Il [riscontro Vercel](https://vercel.com/marcodeliabots-projects/immaginia/FEtmL22TBeVLya8HCHMKwZPy8Pbz)
lega URL, commit e risultato della compilazione. Può richiedere l'accesso
all'account Vercel autorizzato.

Verificato anche nel browser: la demo si apre, il pulsante **Percorsi guidati**
è testo visibile prima di **File**, e apre **Foto prodotto**, **Esperimenti
pubblicitari**, **Presentazioni**. Note e Cronologia sono nella barra delle
pagine. Le istruzioni complete e i CSV scaricabili sono nella
[guida di prova](SEI-PERCORSI-GUIDATI.md).

Il vecchio indirizzo `127.0.0.1:3317/collaudo` è un banco locale con dati
simulati. Non è il collegamento della consegna online e non è stato pubblicato.

## Perché il sito principale non è ancora aggiornato da questa consegna

Il comando ufficiale `immaginia-run`, richiamato dal rito di pubblicazione,
non passa `DATABASE_URL` al processo nel container. Verifica eseguita mostrando
soltanto il booleano: **`DATABASE_URL_CONFIGURATA=false`**. Il migratore legge
quella variabile da `process.env`; senza un URL valido rifiuta l'esecuzione
con codice 2, prima di aprire qualsiasi connessione. Un file `.env` presente
nel checkout, da solo, non viene caricato da questo comando Node.

Inoltre la copia installata del publisher non coincide con il sorgente del
repository. Non è stata sostituita mentre altre sessioni pubblicavano. Nel
sorgente c'erano due copie consecutive identiche del controllo schema: questa
consegna elimina la seconda e collauda che errori e conferma assente continuino
a impedire il push. Non rimuove il controllo del database.

La [decisione sul migratore](migratore-194/DECISO-ZCODE.md) conserva la fotografia
di produzione come passo separato, precedente alle tranche 2 e 3. Non è stata
eseguita qui. Nessuna query, migrazione o adozione automatica su Neon.

Per completare il rilascio occorre:

1. Verificare la fotografia del catalogo prevista da `schema-fotografia.mjs`
   e l'esito del confronto, con la configurazione di produzione corretta.
2. Allineare il comando installato al sorgente e passare al solo processo
   del migratore la configurazione approvata, senza stamparla né versionarla.
3. Integrare la PR sul `main` corrente, ricontrollare quell'esatto commit con
   il rito ufficiale, conservare il backup e superare il controllo schema.
4. Verificare il deployment di produzione e confrontare la revisione restituita
   da `/api/health` con quella effettivamente pubblicata.

La presenza di un'anteprima Ready non sostituisce questi passaggi.

## Stato dei collaudi

Le prove usano una copia Linux isolata, Node 22.23.2, API simulate e PGlite.
Nessuna credenziale di produzione è stata copiata nel banco.

- Base integrata `61565fae`: 5.933 prove unitarie, 5.924 passate, nove TODO,
  zero fallite, dopo la rigenerazione della mappa; controllo di copertura passato.
- Dopo le correzioni: controlli di anteprime, publisher, traduzioni, registro
  linguistico, lavori pubblici, ruoli dei colori, sintassi delle prove e lint
  tutti passati. Il controllo del publisher include i rifiuti del migratore.
- Commit `05a068c9`: TypeScript e build Linux passati;
  JavaScript per aprire l'editor **1.688.542 byte**, **518.074 byte gzip**,
  sotto i tetti esistenti **1.690.000 / 520.000**. Nessun tetto alzato.
- Il collaudo browser finale e il controllo complessivo dei budget sono in corso;
  il loro esito verrà riportato qui senza sostituire i limiti delle prove.

La roadmap pubblica deriva ora 103 consegne, con i testi mancanti di 19 voci.
La roadmap completa conserva 110 voci attive e 19 bloccate nella fotografia
salvata: questi numeri descrivono il registro, non una certificazione di ogni
singola funzione in produzione.
