# Correzione pubblicata e verificata: selezione di «pippo»

6 settembre 2026, verifica del dominio alle 14:06 ora italiana.

- PR: https://github.com/MarcoDeliaBot/immaginia/pull/20 — fusa.
- Commit in produzione: `b51c6aab73324d4c751f7e4dcea7820d4bcaba00`.
- Vercel: stato **Ready**, compilazione 5 minuti e 1 secondo.
- Deployment: https://vercel.com/marcodeliabots-projects/immaginia/9i47UMuZhpfcm7xN5M62iCKV4Hzf
- Il dominio `https://www.immaginia.com/api/health` restituisce `status: ok`, `ambiente: produzione`, `revision: b51c6aab7332`. Risposta conservata in `health-pubblicato.json`. Nessuna interrogazione diretta del database.

## Prova sul progetto reale

https://www.immaginia.com/editor/26187619-fe62-4f99-9f95-6aba8e962e08

Aperto in una nuova scheda, pagina 3, senza ricaricare la scheda preesistente di Marco. Primo clic del mouse sulla scritta «pippo»: selezione riuscita, maniglie visibili e pannello delle proprietà aperto. Ripetuta la prova dopo la sincronizzazione: clic sul foglio vuoto, pannello chiuso; nuovo clic sul testo, pannello riaperto. Nessun errore nella console della pagina. Il contenuto del progetto non è stato modificato durante la prova.

Schermata di riscontro: `pippo-selezionato-online.png`.

## Cosa cambia

La scrittura non deve più trasformarsi in un blocco permanente della selezione. La serializzazione conserva le proprietà precedenti all'editing; il caricamento recupera prudentemente i testi autonomi con la firma del difetto e la sincronizzazione gestisce anche vecchie risposte contenenti quei valori.

Verificati editor reale con API simulate, controllo positivo sul Fabric grezzo, digitazione, clonazione, clic, spostamento, annulla/ripeti, cambio pagina e riapertura. Passano anche le prove del precedente difetto sulle immagini che tornavano indietro. 82 test unitari pertinenti passati; sull'integrazione con main ripetuti 44 test, compresi 4 relativi alle nuove anteprime. TypeScript, lint mirato, build locale e due anteprime Vercel verdi. L'ultima anteprima e la produzione hanno il medesimo albero di codice. Registro E2E aggiornato a 290 prove.

## Limiti dei controlli generali

Il controllo generale dei budget non è verde: la build locale della prima versione della correzione misura 1.694.812 byte raw / 520.778 gzip, oltre le soglie 1.690.000 / 520.000. La build separata di main `e55a5ae4`, senza la correzione ma con altri aggiornamenti di interfaccia, misura 1.694.343 raw / 519.984 gzip: non è un confronto del solo delta della patch. Il limite di righe di `use-editor` e il controllo del payload dell'elenco progetti sono già superati su main. Soglie lasciate intatte. Il controllo globale della sintassi E2E segnala inoltre tre chiamate diagnostiche a screenshot preesistenti e invariate: dettagli nella descrizione PR. Questi controlli non vengono dichiarati verdi.

La correzione funzionale richiesta è stata pubblicata su autorizzazione esplicita di Marco e verificata sul suo progetto.
