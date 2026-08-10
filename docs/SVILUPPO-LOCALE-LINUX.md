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
mostrare commit, file, test e backup a Marco e ottenere la sua autorizzazione.
Al 10 agosto 2026 il workflow GitHub Actions `Quality` e' disabilitato a livello
GitHub; la versione locale lo limita al solo `workflow_dispatch`. Non
riattivarlo automaticamente.

Il guard rail condiviso dai comandi giornaliero ed emergenza legge il workflow
dal `HEAD` che verrebbe pubblicato. Se Quality e' attivo, blocca la pubblicazione
quando trova `push` o `pull_request`; non la blocca quando l'unico trigger e'
`workflow_dispatch`. La modalita' `--verify-only` puo' essere ripetuta nello
stesso giorno, anche quando `HEAD` e' gia' sincronizzato con `origin/main`:
esegue comunque controlli e backup, ma non legge il limite giornaliero, non
chiede `PUBBLICA MAIN`, non aggiorna il relativo stato e non esegue push.

La fonte canonica dei tre comandi di pubblicazione e' in
`scripts/local-linux/`. Dopo una modifica, installarla come utente isolato e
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
