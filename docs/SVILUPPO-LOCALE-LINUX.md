# Sviluppo locale Linux

Questo computer usa un ambiente dedicato per Immaginia. Il clone ufficiale e':

```text
/home/immaginia/workspace/immaginia
```

L'utente `immaginia` non e' amministratore e non appartiene ai gruppi `sudo` o
`docker`. I comandi Podman sono rootless, montano soltanto il clone e limitano
la porta browser a `127.0.0.1:3100`. Non avviare runner GitHub self-hosted su
questa macchina.

## Lavoro quotidiano

I commit restano locali durante la giornata. Per aprire una shell o eseguire un
comando con Node 22 e le dipendenze Playwright:

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-run bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-run npm run check
sudo -n -u immaginia /home/immaginia/bin/immaginia-staging
```

Lo staging equivale a `CI=true PORT=3100 npm run staging`: costruisce la
versione di produzione e lancia tutte le suite browser su localhost. Non usa il
database di produzione; le suite sostituiscono le API con risposte di prova.

## Pubblicazione controllata

Il comando giornaliero ammette al massimo un push al giorno:

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-publish-daily
```

Il comando separato per una necessita' urgente e':

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-publish-emergency
```

Entrambi verificano branch `main`, albero pulito, URL di `origin`, avanzamento
rispetto a `origin/main`, `npm run check`, staging e backup. Subito prima del
push mostrano i commit e richiedono esattamente `PUBBLICA MAIN`. Il comando
giornaliero registra la data soltanto dopo un push riuscito. Per provare tutto
il ciclo senza pubblicare:

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-publish-daily --verify-only
```

Ogni push su `main` avvia il deploy automatico Vercel. Prima del primo push
il via libera di Marco e' il comando **PRONTO** nel pannello Admin, registrato
sull'esatto commit Linux. Qualunque cambio di `HEAD`, branch o working tree lo
invalida; una pubblicazione riuscita lo cancella. Al 10 agosto 2026 il workflow
GitHub Actions `Quality` e' disabilitato a livello GitHub; la versione locale lo
limita al solo `workflow_dispatch`. Non riattivarlo automaticamente.

Il guard rail condiviso dai comandi giornaliero ed emergenza legge il workflow
dal `HEAD` che verrebbe pubblicato. Se Quality e' attivo, blocca la pubblicazione
quando trova `push` o `pull_request`; non la blocca quando l'unico trigger e'
`workflow_dispatch`. La modalita' `--verify-only` puo' essere ripetuta nello
stesso giorno, anche quando `HEAD` e' gia' sincronizzato con `origin/main`:
esegue comunque controlli e backup, ma non legge il limite giornaliero, non
chiede `PUBBLICA MAIN`, non aggiorna il relativo stato e non esegue push.

La fonte canonica dei comandi di pubblicazione e dell'agente e' in
`scripts/local-linux/`. Dopo una modifica, installarli come utente isolato e
verificare che sorgente e copia operativa coincidano:

```bash
sudo -n -u immaginia \
  /home/immaginia/workspace/immaginia/scripts/local-linux/install-publish-tools
sudo -n -u immaginia cmp \
  /home/immaginia/workspace/immaginia/scripts/local-linux/immaginia-publish \
  /home/immaginia/bin/immaginia-publish
sudo -n -u immaginia /home/immaginia/bin/immaginia-run \
  npm run test:local-publish
```

La suite usa solo fixture temporanee e comandi finti: non accede a GitHub e non
puo' scrivere il marker operativo o eseguire un push reale.

### Il passo [4/4]: spingere non e' pubblicare

Il 23 agosto 2026, alle 00:39, una spinta e' arrivata su GitHub — chiesto a
GitHub, non dedotto: `git ls-remote` rispondeva col commit nuovo. Vercel non ha
costruito niente: nessun deploy riuscito, nessuno fallito, nessuno in coda. Il
sito ha continuato a servire il codice di quattordici ore prima, e nessuno se
n'e' accorto. E' un avviso perso fra GitHub e Vercel: capita, e non lascia
traccia.

Il difetto pero' era nostro: `immaginia-publish` finiva a `git push` e
dichiarava vittoria. **Pubblicare e' quando il sito serve quel commit**, e ora
il numero lo deriva il comando invece di darlo per scontato. Dopo il push:

1. chiede a `https://www.immaginia.com/api/health` quale commit sta servendo —
   il campo si chiama `revision` e nasce da `VERCEL_GIT_COMMIT_SHA`, cioe' la
   build che ha risposto a quella richiesta;
2. se dopo sei minuti non e' ancora il nostro, chiama **una volta sola** il
   salvagente: l'indirizzo di deploy di Vercel, che avvia una costruzione da
   `main`;
3. se dopo altri sei minuti non lo e' ancora, **esce con codice diverso da zero
   e un riquadro a tutta larghezza**. Un'uscita `0` con scritto «attenzione» in
   mezzo al log e' silenzio, ed e' il silenzio ad aver causato il guasto.

A verifica riuscita il log porta `PUBBLICATO_ONLINE=<commit>`; il push e il
marker giornaliero restano fatti anche se la verifica fallisce, perche' il push
e' davvero avvenuto e fingere il contrario aprirebbe la porta a un secondo push.

⚠️ **`revision` porta 12 caratteri, `git rev-parse HEAD` ne da' 40.** Il
confronto e' sulle prime 12 di entrambi; una prova esiste apposta per questo
caso, perche' un confronto fra stringhe intere direbbe «non e' arrivato» per
sempre, anche a pubblicazione perfettamente riuscita.

**Il salvagente e' un segreto e sta fuori dal repository.** Il file e' in
formato `git config`:

```bash
git config --file /home/immaginia/.immaginia-deploy-hook --get vercel.hook
```

Deve essere leggibile dall'utente **`immaginia`** (permessi `600`, proprietario
`immaginia`): il publisher gira come lui, e una copia in `/home/marco` con
permessi `600` di `marco` per lui non esiste. Se il file manca o e' vuoto la
verifica funziona lo stesso e si limita a gridare piu' forte: un salvagente
assente non deve mai impedire una pubblicazione. L'indirizzo non va scritto nel
codice, nel log, nel rapporto o in una conversazione.

Le prove del passo — sito che risponde subito, sito svegliato dal salvagente,
sito che non cambia mai, sito che non risponde affatto, file del salvagente
assente, e i 40 caratteri contro i 12 — fingono il sito con un server HTTP
locale e non chiamano mai Vercel:

```bash
npm run test:verifica-deploy
```

### Pannello Admin, anteprime e orario automatico

Il pannello **Pubblicazione da Linux** e' il punto di comando leggibile. Mostra
l'ultimo heartbeat, branch, pulizia, commit, distanza da `origin/main`, stato
Vercel e ultimo esito. Permette di:

- creare anteprime Vercel direttamente dal checkout Linux, senza GitHub e senza
  modificare il dominio pubblico;
- segnare PRONTO l'esatto commit corrente;
- pubblicare subito piu' volte nella stessa giornata, usando il percorso
  `emergency` con tutti i controlli, staging e backup;
- attivare l'esecuzione giornaliera e cambiarne l'ora italiana, a passi di
  cinque minuti.

Vercel non puo' iniziare una connessione verso la LAN. E' quindi l'agente
Linux, ogni cinque minuti, a inviare il proprio stato via HTTPS e a ritirare un
eventuale comando. Il token di collegamento e' salvato sul Linux con permessi
`600`; nel database resta soltanto il suo hash SHA-256. Il valore non va
inserito in `.env`, nei log o nel repository.

Prima configurazione, una sola volta e in una finestra protetta:

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-vercel-configure
sudo -n -u immaginia /home/immaginia/bin/immaginia-publish-agent-configure
```

Il primo comando esegue login e link Vercel; il secondo chiede senza eco il
codice generato nel pannello e installa, senza cancellare altre righe, il cron
locale ogni cinque minuti. La pianificazione resta disattivata finche' non
viene accesa esplicitamente nel pannello.

L'agente accetta un comando soltanto quando commit, branch e pulizia coincidono
con lo stato autorizzato. Per una pubblicazione pianificata usa `daily`; per il
pulsante **Pubblica adesso** usa `emergency`. In entrambi i casi fornisce
internamente la conferma letterale al publisher gia' esistente: non aggira
nessun controllo. Un tentativo pianificato viene eseguito al massimo una volta
al giorno; se fallisce, l'esito resta nel pannello e il nuovo tentativo e'
manuale, evitando suite pesanti ripetute ogni cinque minuti.

Il progetto usa gia' i due cron Vercel consentiti dal piano per manutenzione.
Questo flusso non aggiunge un terzo cron Vercel e non richiede nuove variabili
d'ambiente di produzione.

## Backup e ripristino

Il percorso scelto sul secondo filesystem e' salvato localmente in:

```text
/home/immaginia/.config/immaginia/backup-target
```

Il backup rifiuta il filesystem di sistema e le directory riservate ai servizi.
Ogni esecuzione crea una nuova cartella con data e ora, senza sovrascrivere le
precedenti, contenente:

- `repository.bundle`, clone Git completo di tutti i riferimenti;
- `worktree.tar.gz`, soli file di lavoro, senza `.git`, dipendenze, build,
  risultati di test, `.env`, chiavi o credenziali;
- `MANIFEST.txt` e `SHA256SUMS` per verifica e inventario.

Esecuzione manuale:

```bash
sudo -n -u immaginia /home/immaginia/bin/immaginia-backup
```

Verifica dalla directory dello snapshot (il controllo del bundle richiede un
repository Git di riferimento):

```bash
sha256sum -c SHA256SUMS
gzip -t worktree.tar.gz
git -C /home/immaginia/workspace/immaginia bundle verify "$PWD/repository.bundle"
```

Ripristino Git in una directory nuova:

```bash
git clone /percorso/dello/snapshot/repository.bundle immaginia-ripristinata
```

Il tar del worktree e' un secondo livello di recupero per file non versionati;
prima di estrarlo controllare `SHA256SUMS` e usare sempre una directory vuota.

## Vincoli dell'host

- Non esporre la porta 3100 in LAN o su Internet.
- Non montare socket Docker, home di altri utenti o directory di servizi nei
  container Immaginia.
- Non leggere o copiare file `.env`, token, chiavi private o credenziali.
- Non modificare produzione, Neon o configurazioni Vercel per eseguire i test.
- L'indirizzo LAN `192.168.1.104` e' assegnato via DHCP: predisporre una
  prenotazione sul router prima di considerare stabile l'accesso SSH LAN.
