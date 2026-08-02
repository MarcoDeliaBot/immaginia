# Cutover su ServerPlan — guida operativa

> Scritto il 25 luglio 2026, **riallineato il 2 agosto**. Preparato in anticipo,
> da eseguire quando avrò accesso al VPS.
> Decisione di riferimento: `docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`.

> ### ⚠️ Che cosa è cambiato dal 25 luglio, e perché sta scritto qui
>
> Questo documento diceva due cose che il **27 luglio** hanno smesso di essere
> vere. Sono corrette qui sotto e lasciate visibili, perché un piano che
> descrive un'infrastruttura che non esiste più è peggio di un piano assente:
> quello mancante si vede, quello sbagliato si segue.
>
> 1. **«Cloudflare R2 non serve»** — falso dal 27/7. Neon aveva superato la
>    quota di trasferimento (HTTP 402 su ogni query, sito senza dati) perché le
>    miniature stavano **dentro Postgres** in base64 e viaggiavano a ogni
>    apertura e a ogni salvataggio. Sono state spostate su **R2** lo stesso
>    giorno, bucket `immaginia`. R2 non era previsto: è stato la risposta a un
>    disservizio.
> 2. **«Storage miniature: dentro il database»** — non più: la migrazione è
>    già stata fatta, e il passo 2 qui sotto è quindi **già eseguito**.
>
> E una terza cosa, che questo documento non diceva: la migrazione del
> **database** su ServerPlan è stata **scartata** il 27/7. Il Plesk del VPS ha
> solo **MySQL 8**, e PostgreSQL non è fra i componenti installabili: metterlo
> vorrebbe dire installarlo a mano fuori dal pannello, esporlo, e
> amministrarlo da soli. Un progetto, non un pomeriggio. Neon **resta**, e la
> riga «invariato in questa fase» qui sotto è quindi definitiva, non
> temporanea.

## Che cosa cambia e che cosa no

| | Oggi (2 agosto) | Dopo il cutover |
|---|---|---|
| Applicazione | Vercel (piano **Hobby**) | VPS ServerPlan (Cloudflare Tunnel davanti) |
| Miniature, avatar, `/api/upload` | **Cloudflare R2** (dal 27/7) | SeaweedFS (S3) sul VPS |
| Caricamenti dal browser e dall'assistente | **UploadThing v7** (dalla rel. 91) | da decidere: vedi sotto |
| Database | Neon (piano **Launch**, a consumo) | Neon, **invariato** — vedi il riquadro sopra |
| Posta | ServerPlan | ServerPlan (invariata) |
| DNS | ServerPlan (`dns4userver`) | ServerPlan, cambiano solo A e CNAME |

**Il codice non cambia** per il primo deposito: è già S3-compatibile, cambia
solo `STORAGE_ENDPOINT`. Le stesse sei variabili che oggi puntano a R2
punteranno a SeaweedFS.

### ⚠️ I depositi in uso sono DUE, e il piano ne prevedeva uno

Verificato in produzione il 2/8 (`/api/storage-status` → tutte e sei le
`STORAGE_*` impostate, e una creazione via MCP con un PNG andata a buon fine):

- **R2** serve miniature, avatar, `/api/upload`, `fit-box`, il pannello;
- **UploadThing** serve il pulsante di caricamento del browser e gli asset di
  `immaginia_create_complete_project`.

Il cutover copre solo il primo. **Il secondo va deciso prima di partire**, e le
opzioni sono due: lasciare UploadThing dov'è — funziona, è su piano gratuito e
non dà fastidio — oppure portare anche quel percorso su SeaweedFS, che vuol
dire riscrivere `carica-asset.ts` e il route handler. Non è un dettaglio da
scoprire durante il cutover: sono due strade con due costi diversi.

---

## 1 · SeaweedFS sul VPS

Scelto al posto di MinIO perché il repository Community di MinIO è stato
archiviato nel 2026, mentre SeaweedFS è attivo e mantiene l'API S3
(Apache-2.0, quindi riusabile senza vincoli).

**L'endpoint S3 resta interno.** Non va esposto su Internet: l'applicazione
gira sulla stessa macchina e lo raggiunge su `127.0.0.1`. Un endpoint S3
pubblico è una superficie d'attacco che non ci serve.

```bash
# docker-compose.yml (frammento)
services:
  seaweedfs:
    image: chrislusf/seaweedfs:latest
    command: >
      server -dir=/data -s3
      -s3.port=8333
      -master.volumeSizeLimitMB=1024
      -volume.max=100
    volumes:
      - /srv/immaginia/seaweed:/data
    ports:
      # SOLO loopback: l'endpoint non è raggiungibile da fuori
      - "127.0.0.1:8333:8333"
    restart: unless-stopped
```

Credenziali S3: file di configurazione con una sola identità, permessi
limitati al bucket `immaginia`. Poi:

```
STORAGE_ENDPOINT=http://127.0.0.1:8333
STORAGE_REGION=auto
STORAGE_BUCKET=immaginia
STORAGE_ACCESS_KEY=…
STORAGE_SECRET_KEY=…
# facoltativa: sottodominio CDN pubblico per servire gli oggetti
STORAGE_PUBLIC_URL=https://cdn.immaginia.com
```

**Verifica prima di andare avanti:** dal pannello `/admin` → *Diagnostica
storage* → «Esegui diagnosi». Fa una scrittura, una rilettura e una
cancellazione vere. Se non è verde, non si prosegue.

---

## 2 · Migrazione delle miniature — ✅ GIÀ FATTA il 27/7 (verso R2)

> Il passo resta scritto perché **andrà rifatto** verso SeaweedFS: lo script è
> lo stesso e le proprietà qui sotto valgono identiche. Quello che cambia è
> solo dove puntano le `STORAGE_*`.

```bash
node scripts/migrate-thumbnails.mjs            # prova a vuoto: non scrive
node scripts/migrate-thumbnails.mjs --apply    # esegue
```

Lo script è scritto per essere eseguito su dati veri senza ansia:

- **non cancella nulla**: aggiorna la riga solo dopo aver **riletto**
  l'oggetto dallo storage. Se il caricamento fallisce, il base64 resta;
- **prova a vuoto per difetto**: senza `--apply` mostra soltanto che cosa
  farebbe;
- **riprendibile**: elabora solo le righe ancora in base64, quindi si può
  interrompere e rilanciare;
- **a lotti con pausa**: non satura database né storage.

Rilancialo finché non dice «nessuna miniatura da migrare».

---

## 3 · Checklist di restore — **da provare PRIMA del cutover**

> Un backup non verificato non è un backup: è una speranza. Questa prova va
> fatta **prima** di spostare la produzione, non dopo.

- [ ] **Database.** Creare un branch di ripristino su Neon da uno snapshot di
      almeno 24 ore fa. Connettersi e verificare: numero di utenti, numero di
      progetti, un progetto aperto nell'editor che si carica davvero.
      *Criterio:* i conteggi combaciano e il canvas si apre.
- [ ] **Storage.** Copiare `/srv/immaginia/seaweed` su una macchina diversa,
      avviare un SeaweedFS vuoto, ripristinare, rileggere 10 miniature a caso.
      *Criterio:* tutte e 10 tornano byte per byte.
- [ ] **Tempo di ripristino misurato.** Cronometrare entrambe le prove e
      scriverlo qui sotto. Un ripristino che richiede sei ore è un'informazione
      da avere prima, non durante un disservizio.
- [ ] **Retention verificata nel pannello.** Confermare i ~1.000 GB di backup
      ServerPlan e per quanti giorni indietro si può tornare — dichiarato non
      basta, va visto.
- [ ] **Prova di perdita totale.** Su una macchina pulita, ricostruire da zero:
      repository + `.env` + restore database + restore storage. È l'unica prova
      che dice se manca un pezzo che nessuno aveva annotato.

| Prova | Data | Tempo | Esito |
|---|---|---|---|
| Restore database | | | |
| Restore storage | | | |
| Ricostruzione completa | | | |

---

## 4 · Sequenza del cutover (reversibile a ogni passo)

1. **Staging sul VPS**, stesso dominio ma sottodominio `staging.immaginia.com`,
   con il suo database di prova. Girare `npm run staging`: tutte le suite verdi.
2. **Migrare le miniature** mentre la produzione è ancora su Vercel: lo storage
   nuovo si riempie senza che nessuno se ne accorga.
3. **Abbassare il TTL dei DNS a 300 secondi** almeno un'ora prima. È ciò che
   rende il ritorno indietro veloce: con TTL a 3600 un errore dura un'ora.
4. **Cambiare A e CNAME** verso Cloudflare Tunnel. **Non toccare MX, SPF,
   DKIM**: la posta non c'entra col cutover.
5. **Verificare**: `/api/health` ok, login, apertura di un progetto, upload di
   un'immagine, export PNG. Sono i cinque gesti che coprono il prodotto.
6. **Rialzare il TTL** a 3600 dopo 24 ore di stabilità.

**Ritorno indietro:** rimettere A e CNAME su Vercel. Con TTL a 300 la
produzione torna su Vercel in cinque minuti. Vercel resta configurato e
funzionante finché non avremo settimane di stabilità sul VPS — spegnerlo
subito significherebbe restare senza rete di sicurezza.

---

## 5 · Dopo il cutover (tocca a me)

- `NEXTAUTH_URL` e `AUTH_URL` sul dominio definitivo;
- URL di redirect OAuth quando attiverai Google/GitHub;
- `EMAIL_FROM` su `info@immaginia.com` con lo SMTP ServerPlan già incluso;
- monitoraggio: `/api/health` interrogato dall'esterno con avviso se cade.

## Che cosa serve da Marco

Soltanto **accesso SSH al VPS e autorizzazione Cloudflare**. Tutto il resto —
configurazione, migrazione, verifiche — è già scritto qui e nei due script.
