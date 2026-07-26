# Migrazione su ServerPlan — guida passo passo

> Scritta il **26/7/2026** su richiesta di Marco: «prepara una guida passo
> passo per la migrazione».
>
> `docs/CUTOVER-SERVERPLAN.md` spiega **perché** ogni scelta è quella. Questo
> documento spiega **cosa digitare**, un comando alla volta, e che cosa deve
> rispondere. Se una risposta non coincide con quella attesa, **fermati** e
> mandamela: ogni passo è pensato per essere interrompibile senza danni.
>
> **Niente di questo tocca la produzione** fino al passo 6. Fino a lì il sito
> resta su Vercel e nessuno si accorge di niente.

---

## Prima di cominciare: le due cose che servono

1. **Accesso SSH al VPS** — indirizzo IP, porta (di solito 22), nome utente.
2. **Il dominio dentro Cloudflare** (piano Free). Se non c'è ancora, lo aggiungi
   tu dal tuo account: serve il tuo login, non posso farlo io.

Se ti mancano, **fermati qui**: i passi 1–5 non si possono fare senza.

---

## Passo 0 · Verificare il backup (30 minuti, il più importante)

Un backup non verificato non è un backup, è una speranza. Questo passo non
tocca niente e va fatto **prima** di tutto il resto.

**0.1** Entra nel pannello ServerPlan e scarica l'ultimo backup del database
Neon (o del database che usi in produzione).

**0.2** Sul tuo computer, ripristinalo in un database **di prova**:

```bash
psql "postgresql://utente:password@host/nome_db_di_prova" < backup.sql
```

**0.3** Conta le righe delle tabelle che contano:

```bash
psql "postgresql://utente:password@host/nome_db_di_prova" -c "SELECT (SELECT count(*) FROM \"user\") AS utenti, (SELECT count(*) FROM \"project\") AS progetti, (SELECT count(*) FROM \"public_design\") AS pubblicati;"
```

**Deve rispondere** numeri diversi da zero e coerenti con quelli che vedi in
`/admin`. Annota **quanto tempo** ci è voluto in tutto: è il tempo di
ripristino reale, ed è il numero che conta il giorno in cui servirà davvero.

> Se il ripristino fallisce o i numeri non tornano, **fermati e dimmelo**. Non
> ha senso migrare finché non sappiamo di poter tornare indietro.

---

## Passo 1 · Preparare il VPS (20 minuti)

**1.1** Collegati:

```bash
ssh -p 22 utente@IP-DEL-VPS
```

**1.2** Aggiorna il sistema:

```bash
sudo apt update && sudo apt upgrade -y
```

**1.3** Installa Docker (se non c'è già):

```bash
curl -fsSL https://get.docker.com | sudo sh
```

**1.4** Verifica:

```bash
docker --version && docker compose version
```

**Deve rispondere** due righe con i numeri di versione. Se `docker compose`
dice «command not found», installa il plugin:

```bash
sudo apt install -y docker-compose-plugin
```

**1.5** Permetti al tuo utente di usare Docker senza `sudo`:

```bash
sudo usermod -aG docker $USER
```

Poi **esci e rientra** (`exit`, poi di nuovo `ssh`), altrimenti il gruppo non
è attivo.

---

## Passo 2 · SeaweedFS (20 minuti)

**2.1** Crea la cartella:

```bash
mkdir -p ~/immaginia-storage && cd ~/immaginia-storage
```

**2.2** Crea il file di configurazione:

```bash
nano docker-compose.yml
```

Incolla dentro (la configurazione completa è in `docs/CUTOVER-SERVERPLAN.md`,
sezione 1). Poi salva con `Ctrl+O`, Invio, e chiudi con `Ctrl+X`.

> ⚠️ **La riga che conta:** l'endpoint S3 deve essere legato a
> `127.0.0.1:8333`, **non** a `0.0.0.0`. Un endpoint di storage aperto su
> internet è superficie d'attacco che non ci serve: l'applicazione gira sulla
> stessa macchina e lo raggiunge dal loopback.

**2.3** Avvia:

```bash
docker compose up -d
```

**2.4** Verifica che risponda:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8333
```

**Deve rispondere** un codice HTTP (di solito `403` o `200`) — **non**
`000`, che significa «non risponde nessuno».

**2.5** Crea il bucket:

```bash
docker compose exec seaweedfs weed shell -c "s3.bucket.create -name immaginia"
```

**2.6** Crea le credenziali di accesso e **annotale**: la chiave segreta la
vedrai una volta sola. Sono quelle che andranno in `STORAGE_ACCESS_KEY` e
`STORAGE_SECRET_KEY`.

---

## Passo 3 · Staging sul VPS (30 minuti)

Qui l'applicazione gira sul VPS ma **su un sottodominio di prova**: la
produzione non si accorge di niente.

**3.1** Sul VPS:

```bash
cd ~ && git clone https://github.com/MarcoDeliaBot/immaginia.git && cd immaginia
```

Ti chiederà le credenziali GitHub: il repository è **privato**.

**3.2** Installa le dipendenze:

```bash
npm ci
```

**3.3** Crea il file `.env` con un **database di prova** (non quello di
produzione) e le chiavi dello storage appena create:

```bash
nano .env
```

**3.4** Compila e verifica:

```bash
npm run staging
```

**Deve rispondere**, alla fine, `✓ staging: tutte le suite del browser sono
verdi`. Se qualcosa è rosso, **fermati e mandami l'output**: è esattamente il
momento in cui i problemi costano poco.

---

## Passo 4 · Migrare le miniature (tempo variabile)

Si fa **mentre la produzione è ancora su Vercel**: lo storage nuovo si riempie
senza che nessuno se ne accorga.

**4.1** Prima una prova a vuoto (non scrive niente):

```bash
node scripts/migrate-thumbnails.mjs
```

**Deve rispondere** quante miniature sposterebbe. Nessun file viene toccato:
la prova a vuoto è il comportamento predefinito, apposta.

**4.2** Se il numero ha senso, esegui davvero:

```bash
node scripts/migrate-thumbnails.mjs --apply
```

Lo script lavora a lotti con una pausa, **non cancella niente** e aggiorna la
riga del database solo **dopo** aver riletto l'oggetto dallo storage. Si può
interrompere con `Ctrl+C` e ripartire: riprende da dove era.

---

## Passo 5 · Abbassare il TTL dei DNS (5 minuti, poi si aspetta un'ora)

**Questo è il passo che rende reversibile tutto il resto.**

**5.1** Nel pannello Cloudflare, per i record `A` e `CNAME` del dominio,
imposta il **TTL a 300 secondi** (5 minuti).

**5.2** Aspetta **almeno un'ora** prima di continuare. Serve perché i server
DNS di mezzo mondo hanno ancora in memoria il valore vecchio.

**5.3** Verifica, da PowerShell sul tuo computer:

```bash
Resolve-DnsName -Type A www.immaginia.com
```

> Con TTL a 300 un errore dura cinque minuti. Con TTL a 3600 dura un'ora. È
> tutta qui la differenza fra un contrattempo e una giornata storta.

---

## Passo 6 · Il cambio vero (10 minuti)

**6.1** In Cloudflare, cambia i record `A` e `CNAME` per puntare al Tunnel
verso il VPS.

> ⚠️ **Non toccare `MX`, `SPF`, `DKIM`.** La posta non c'entra niente col
> cutover, e sono i record che, se sbagliati, si notano solo giorni dopo.

**6.2** Verifica i **cinque gesti** che coprono il prodotto:

```bash
curl -s https://www.immaginia.com/api/health
```

Poi, dal browser: **accedi**, **apri un progetto**, **carica un'immagine**,
**esporta un PNG**. Se tutti e cinque funzionano, il cutover è riuscito.

**6.3** Se qualcosa non va — **torna indietro subito**: rimetti i record A e
CNAME su Vercel. Con TTL a 300 la produzione torna su Vercel in cinque minuti.
Vercel resta configurato e funzionante, apposta.

---

## Passo 7 · Dopo 24 ore di stabilità

**7.1** Rialza il TTL a 3600 secondi.

**7.2** Dimmelo: tocca a me sistemare `NEXTAUTH_URL`, `AUTH_URL`, l'indirizzo
di partenza delle email e il monitoraggio esterno di `/api/health`.

**7.3** **Non spegnere Vercel** finché non avremo settimane di stabilità sul
VPS. Spegnerlo subito significherebbe restare senza rete di sicurezza.

---

## Riepilogo dei tempi

| Passo | Durata | Tocca la produzione? |
|---|---|---|
| 0 · Verifica backup | 30 min | No |
| 1 · Preparare il VPS | 20 min | No |
| 2 · SeaweedFS | 20 min | No |
| 3 · Staging sul VPS | 30 min | No |
| 4 · Miniature | variabile | No |
| 5 · TTL a 300s | 5 min + 1 ora d'attesa | Solo i DNS, reversibile |
| 6 · Cambio | 10 min | **Sì** — reversibile in 5 minuti |
| 7 · Consolidamento | 24 ore dopo | No |

I passi 0–4 si possono fare in giorni diversi, senza fretta e senza rischio.
Solo il passo 6 va fatto quando hai mezz'ora davanti e la testa libera.
