# Cutover su ServerPlan — guida operativa

> Scritto il 25 luglio 2026, riallineato il 2 agosto, **e il 7 agosto** con la
> parte che mancava: *che cosa si rompe, quanto costa, che cosa deve decidere
> Marco*. Preparato in anticipo, da eseguire quando avrò accesso al VPS.
> Decisione di riferimento: `docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`.
>
> **Se hai poco tempo, leggi solo la parte 0**: è quella per decidere. Le
> sezioni 1-5 sono il «come», e servono il giorno in cui si esegue.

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

# 0 · Il piano sulla carta (7 agosto) — per decidere, non per eseguire

> Marco, 7/8: «*prepara il cutover sulla carta*», dopo aver chiesto se le cose
> in corso andassero rifatte dopo lo spostamento. Questa parte risponde a
> quattro domande: **che cosa si rompe, quanto costa, che cosa devi decidere
> tu, e che cosa ci guadagniamo.** Il «come» tecnico è nelle sezioni 1-5.
>
> ⚠️ Distinzione tenuta per tutta la sezione: quello che ho **misurato** e
> quello che ho **stimato**. Non sono la stessa cosa e mescolarle è il modo di
> far prendere una decisione su un numero inventato.

## 0a · Che cosa si rompe — **misurato nel codice, non stimato**

In tutto il repository ci sono **7 riferimenti a Vercel, su 6 file** (il settimo e' arrivato il 7/8: `vercel.json`). È il dato
più importante di questa pagina: l'applicazione è pochissimo legata alla
piattaforma, e quasi tutto quello che facciamo oggi si sposta senza toccarlo.

| Che cosa | Dove | Effetto se non si fa niente | Rimedio |
|---|---|---|---|
| La **revisione** mostrata | `api/health.ts:51`, `roadmap/page.tsx:644` (`VERCEL_GIT_COMMIT_SHA`) | `/api/health` e la roadmap pubblica dicono `null`: si perde il modo di sapere **quale codice sta girando** — che è come abbiamo verificato ogni consegna di oggi | Una variabile scritta dallo script di rilascio. Mezz'ora |
| **Vercel Analytics** | `layout.tsx:7` | Smette di raccogliere. ⚠️ Perdita **parziale**: Google Analytics è attivo dal 3/8 e resta | Togliere il pacchetto, oppure niente |
| Il **riconoscimento dell'ambiente** | `ambiente-esecuzione.ts:39`, `cartello-prova.tsx` (`VERCEL_ENV`) | Il cartello «sito di prova» non compare più: **il gemello smette di dichiararsi**, ed è la protezione contro il lavorare per sbaglio sul sito vero | Una variabile d'ambiente nostra. Un'ora |
| La **corsa notturna che svuota il cestino** *(7/8)* | `vercel.json` → `/api/cron/cestino` | ⚠️ **Il pezzo che si rompe in silenzio.** Fuori da Vercel nessuno chiama più quella rotta: il cestino smette di svuotarsi e **non lo dice a nessuno** — nessun errore, nessuna pagina rotta, solo una regola promessa agli utenti nei termini che non viene più rispettata. È l'unico guasto di questo elenco che non si vede guardando il sito | Un `cron` di sistema sul VPS che chiama la stessa rotta con la stessa chiave (`curl -H "Authorization: Bearer $CRON_SECRET"`). Dieci minuti — ma va messo **nella stessa giornata del cutover**, non dopo |

**Che cosa NON si rompe**, e vale la pena dirlo: il **database** (Neon resta,
invariato), il **codice dello storage** (già S3-compatibile: cambia
`STORAGE_ENDPOINT`), la **posta** (ServerPlan, invariata), e le **173 suite di
prove**, che girano contro un indirizzo qualunque.

## 0b · Che cosa cambia comportamento **senza rompersi** — la parte insidiosa

Queste non danno errore: cambiano prestazioni o consumi, e si scoprono dopo.

| | Misurato | Che cosa succede sul VPS |
|---|---|---|
| **Ottimizzatore immagini di Next** | **23 usi** di `next/image` | Su Vercel è un servizio esterno; sul VPS gira **in casa** con `sharp` e consuma CPU **della stessa macchina** che serve le pagine. È la voce che può sorprendere: una galleria molto visitata rallenta il sito |
| **ISR e cache** | **10 file** con `revalidate`/`unstable_cache` | Self-hosted usa il **disco**. Su una macchina sola funziona; con due istanze servirebbe una cache condivisa |
| **`after()`** | 1 uso (`ticket-avviso.ts:123`) | Su Vercel la piattaforma tiene vivo il lavoro dopo la risposta; self-hosted gira nel processo. Funziona, ma va verificato che un riavvio non lo tronchi |
| **Limite di frequenza** | in memoria, per istanza | Su una macchina sola va bene. È la **voce 10** della coda, e resta com'è |

## 0c · I rischi, in ordine di quanto fanno male

| | Rischio | Quanto è probabile | Che cosa lo contiene |
|---|---|---|---|
| 🔴 | **Il VPS non regge** l'applicazione più SeaweedFS più l'ottimizzatore immagini | ⚠️ **Non lo so: non conosco le specifiche del VPS.** È la prima cosa da sapere | Lo staging sul VPS (passo 1) lo dice **prima** di spostare il dominio |
| 🔴 | **Fermo del servizio** durante il cambio DNS | Bassa se il TTL è già a 300 | Ritorno indietro in 5 minuti rimettendo A e CNAME su Vercel |
| 🟡 | **I file su R2 non arrivano tutti** su SeaweedFS | Media: è una copia di molti oggetti | Copia **prima** del cutover, con conteggio a monte e a valle |
| 🟡 | **UploadThing dimenticato** | Alta se non si decide prima | È la decisione 1 qui sotto |
| 🟢 | Perdita di dati | Molto bassa: **il database non si tocca** | — |

## 0d · I tempi — ⚠️ **stime, non misure**

Non ho mai fatto questo cutover e non conosco la macchina: questi numeri
servono a dare un ordine di grandezza, non a prendere un impegno.

| Fase | Stima | Chi |
|---|---|---|
| Preparare il VPS (Node 22, SeaweedFS, Tunnel) | mezza giornata | io, con l'accesso |
| Staging sul VPS e le 173 prove verdi | mezza giornata | io |
| Copia dei file da R2 | ⚠️ dipende da quanti sono: **non l'ho misurato** | io |
| Le tre correzioni della sezione 0a | ~2 ore | io |
| Il cambio DNS e le verifiche | ~1 ora, di cui **pochi minuti** di rischio vero | io, tu guardi |
| Sorveglianza | 24-48 ore con Vercel ancora acceso | io |

## 0e · Che cosa devi decidere **prima**, non durante

1. **UploadThing resta o si sposta?** Lasciarlo dov'è costa zero e funziona
   (piano gratuito). Spostarlo vuol dire riscrivere `carica-asset.ts`.
   ⚠️ Se non si decide, il cutover copre metà dei caricamenti e l'altra metà
   continua a passare da un servizio esterno **senza che nessuno lo sappia**.
2. **Quanto fermo accetti?** Con il TTL a 300 e il ritorno indietro pronto,
   parliamo di minuti. Ma «minuti» va detto prima, non scoperto.
3. **Per quanto tempo Vercel resta acceso** come rete di sicurezza. Finché c'è,
   si torna indietro in cinque minuti.

## 0f · Che cosa non so, e che serve sapere prima di cominciare

- ⛔ **Le specifiche del VPS**: processori, memoria, disco. Determinano se
  applicazione, storage e ottimizzatore immagini stanno insieme. **È il primo
  numero da avere.**
- ⛔ **Quanto occupa oggi R2**: decide quanto dura la copia.
- ⛔ Se sul VPS c'è già **Node 22** (la versione che CI e produzione usano).

## 0g · Che cosa ci guadagniamo — tre voci aperte, una causa sola

Questo è il motivo per cui il cutover vale più di quanto sembri: **oggi tre
voci della lista stanno ferme in tre punti diversi e hanno la stessa causa.**

| | Voce | Perché il VPS la chiude |
|---|---|---|
| 💰 | **I minuti dei controlli** (~29-76 $/mese) | Il runner può stare **sulla stessa macchina**: zero minuti fatturati, per sempre |
| 🔬 | **Il gemello** | Un ambiente di prova vero, invece di un'anteprima Vercel protetta che dall'esterno **non si riesce nemmeno a leggere** |
| 📣 | **La modifica in tempo reale** | È una **promessa pubblica viva** e su Vercel Hobby non si può mantenere: un websocket lì non regge. A cascata anche la lavagna collaborativa |

⚠️ **E il rovescio, detto:** il gemello su Vercel Preview, se lo costruiamo
adesso, **si butta via** dopo il cutover. È l'unico lavoro in corso che
rischia di essere fatto due volte — tutto il resto (cestino, voce 58, le voci
verdi della coda) è codice dell'applicazione e si sposta com'è.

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
- ⚠️ **Gli indirizzi di ritorno di Google e GitHub — che sono ACCESI dal 5
  agosto.** Questa riga diceva «quando attiverai»: non è più vero, e la
  differenza non è di forma. Se il dominio cambia e quegli indirizzi restano
  quelli vecchi, **chi entra con Google o GitHub non entra più**. Vanno
  aggiornati su Google Cloud Console e su GitHub *lo stesso giorno*, e sono
  due pannelli tuoi — quindi è il quarto punto della lista «cosa serve da
  Marco» qui sotto, non una mia riga di rifinitura;
- `EMAIL_FROM` su `info@immaginia.com` con lo SMTP ServerPlan già incluso;
- le tre correzioni della sezione **0a** (revisione, analytics, ambiente);
- monitoraggio: `/api/health` interrogato dall'esterno con avviso se cade.

## Che cosa serve da Marco

⚠️ Questa sezione diceva «**soltanto** accesso SSH e autorizzazione
Cloudflare». Era incompleta, e l'incompletezza faceva sembrare il cutover una
faccenda tecnica quando metà è decisione. L'elenco vero:

**Accessi**
1. **SSH al VPS**, e le sue specifiche (processori, memoria, disco) — è il
   primo numero da avere, vedi **0f**;
2. **Autorizzazione Cloudflare** per il Tunnel e per i DNS.

**Decisioni** (vedi **0e**, con i costi di ciascuna)
3. UploadThing resta o si sposta; quanto fermo accetti; per quanto tempo
   Vercel resta acceso come rete di sicurezza.

**Un gesto tuo, il giorno stesso**
4. Aggiornare gli indirizzi di ritorno di **Google** e **GitHub** sul dominio
   nuovo. Sono i tuoi pannelli, e senza quello l'entrata sociale si spegne.

Tutto il resto — configurazione, migrazione, verifiche — è mio.
