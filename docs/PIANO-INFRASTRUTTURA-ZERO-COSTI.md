# Piano infrastruttura a costo aggiuntivo zero

Aggiornato: 24 luglio 2026.

## Inventario confermato

- VPS ServerPlan: ospita circa 70–80 siti e utilizza normalmente circa il 20%
  della capacità. Prima di assegnare quote a Immaginia vanno misurati picchi,
  disco e traffico, non soltanto la media.
- SMTP ServerPlan: incluso nel contratto e disponibile.
- Backup ServerPlan: Marco ritiene attivo un backup continuativo da circa
  1.000 GB; stato, retention, posizione fisica e procedura di restore devono
  essere confermati nel pannello/contratto.
- Google Drive: 5 TB già posseduti, utilizzabili come destinazione off-site
  cifrata.
- n8n: macchina Linux separata in casa, endpoint
  `https://n8n.primisugoogle.com/`; non gira sul VPS ServerPlan.
- Espansione futura: secondo server dedicato, nuova macchina domestica o QNAP
  se il carico o la quantità di dati lo richiederanno.

## Decisione

Immaginia non acquisterà Vercel Pro, storage o altri servizi finché le risorse
già disponibili possono svolgere lo stesso lavoro con qualità professionale.
Il VPS ServerPlan esistente diventa la destinazione di produzione; Vercel
rimane soltanto un ponte temporaneo e, dopo il passaggio, può essere usato per
preview non commerciali o rimosso dal percorso pubblico.

“Gratuito” significa **zero nuovi canoni e zero consumo a pagamento**. Il VPS
ServerPlan è già sostenuto da Marco e viene quindi trattato come capacità
disponibile, non come un nuovo acquisto.

## Perché il cambio è necessario

- L’avviso Vercel mostra il 75% dei 10 GB di Fast Origin Transfer già usato.
- Al 100% il piano Hobby può sospendere i progetti fino al ripristino della
  quota.
- Vercel dichiara Hobby per progetti personali e non commerciali: non è la
  fondazione corretta per un prodotto professionale, anche se la beta è gratis.
- Il VPS ServerPlan esistente offre capacità ampiamente superiore alla beta;
  prima del deploy vanno comunque misurati carico reale, disco, processi e
  traffico incluso nel contratto.

## Architettura scelta

```text
Utente
  ↓
Cloudflare Free (DNS, TLS, CDN, protezione DDoS)
  ↓ tunnel cifrato, nessuna porta applicativa pubblica
VPS ServerPlan
  ├─ reverse proxy
  ├─ Immaginia Next.js in container
  ├─ storage S3 compatibile SeaweedFS
  ├─ PostgreSQL, dopo migrazione controllata da Neon
  └─ monitoraggio e backup

Macchina Linux in casa
  └─ n8n.primisugoogle.com (automazioni asincrone)
```

### Traffico e sicurezza

- **Cloudflare Free** davanti al dominio: CDN, TLS, regole cache e protezione
  DDoS senza nuovo canone.
- **Cloudflare Tunnel** come collegamento in uscita dal server: l’app ascolta
  soltanto sulla rete privata/localhost e non espone la porta Node né l’IP
  origin agli utenti.
- Asset versionati, font, immagini pubbliche e video compatibili vengono
  cacheati; dashboard, API, cookie, contenuti privati e risposte utente non
  vengono mai cacheati pubblicamente.
- Il limite Cloudflare Free di 100 MB per richiesta viene rispettato con upload
  chunked/resumable per i file grandi. I singoli oggetti cacheabili restano
  sotto 512 MB.

### Applicazione

- Build standard Next.js self-hosted, inizialmente a istanza singola con cache
  persistente: è la configurazione più semplice e coerente.
- Container immutabile, health check, avvio automatico e rollback alla
  precedente immagine.
- Reverse proxy davanti a Next.js con timeout, limiti upload, rate limit e
  streaming corretti.
- Nessuna dipendenza runtime esclusiva di Vercel; Analytics Vercel viene
  sostituito dalla telemetria prodotto già costruita.
- I container Immaginia ricevono quote iniziali conservative e vengono
  aumentati soltanto con misure reali. Questo protegge i 70–80 siti già
  ospitati sul VPS.

### Storage

- **SeaweedFS open source (Apache 2.0)** sul VPS, con endpoint S3 soltanto
  interno. Il provider `STORAGE_*` esistente è già S3-compatibile e richiede
  configurazione, non una riscrittura.
- Non si sceglie MinIO per una nuova installazione: il repository Community è
  stato archiviato nel 2026, mentre SeaweedFS è attivo e mantiene API S3.
- I contenuti pubblici possono essere distribuiti da un sottodominio CDN; le
  miniature e gli asset privati continuano a passare da endpoint autenticati.
- Cloudflare R2 resta soltanto un’eventuale destinazione off-site entro la
  quota gratuita, non un requisito di produzione e non un motivo per pagare.

### Database

1. Durante il primo passaggio Neon resta il database primario: si cambia una
   sola variabile infrastrutturale alla volta.
2. Si prepara PostgreSQL sul VPS, non esposto a Internet.
3. Si esegue dump, restore, verifica conteggi/checksum, breve finestra di
   sola-lettura e cambio della connessione.
4. Si conserva un rollback verificato prima di spegnere la dipendenza da Neon.

Neon Free è utile come ponte, ma il limite di storage gratuito non è sufficiente
come fondazione di crescita.

### Email, OAuth e mobile senza nuovi costi

- SMTP ServerPlan incluso è la prima scelta confermata. Non si installa un
  relay “artigianale” sul VPS senza
  verificare reputazione, SPF, DKIM e DMARC.
- Fallback gratuito: Brevo Free per le email transazionali entro la sua quota.
- OAuth Google e GitHub e Search Console non richiedono un piano a pagamento.
- Nessun account store nella fase attuale: la PWA installabile offre app su
  desktop, Android e iOS senza quota Apple/Google. Il wrapper Capacitor viene
  preparato, ma la pubblicazione negli store resta rinviata finché Marco non
  riterrà utile sostenerne il costo obbligatorio.

### CI/CD e monitoraggio

- GitHub Actions continua a eseguire la Quality completa: sul repository
  pubblico i runner standard sono gratuiti.
- Immagine OCI pubblica su GitHub Container Registry, anch’esso gratuito per
  pacchetti pubblici; il server scarica soltanto revisioni passate dalla CI.
- Deploy blue/green o con container precedente pronto al rollback.
- Uptime Kuma sul VPS per metriche interne e smoke GitHub schedulato da una
  rete esterna per rilevare anche il guasto completo del server.
- Log JSON con rotazione e limiti: nessun SaaS di observability a pagamento.

## Backup: il solo limite fisico da non nascondere

Un unico VPS non è un backup di sé stesso. Copie sullo stesso disco proteggono
dagli errori applicativi, non dal guasto del disco o dell’intero server.

Piano senza nuovo canone:

1. dump PostgreSQL giornaliero cifrato;
2. snapshot manifest/metadata e versione degli oggetti;
3. copia cifrata off-site sui 5 TB Google Drive già posseduti;
4. retention giornaliera/settimanale/mensile;
5. prova di ripristino automatica, non semplice “backup riuscito”.

Il backup ServerPlan da circa 1.000 GB diventa un ulteriore livello solo dopo
aver verificato retention, isolamento dal VPS e procedura di restore. Nessun
segreto o dump deve entrare nel repository.

## Ruolo del nodo domestico e di n8n

- n8n gestisce fabbrica template, moderazione, notifiche e lavori asincroni.
- Il sito non deve chiamare il nodo domestico in modo sincrono durante login,
  salvataggio, export o lettura dei progetti.
- I lavori vengono scritti in una coda persistente, ritentabili e idempotenti.
- Se Internet o la macchina di casa si fermano, la piattaforma continua a
  funzionare e le automazioni recuperano al ripristino.
- Una macchina più potente o un QNAP potranno diventare secondo nodo backup,
  worker video/AI o replica, ma non sono necessari per iniziare la beta.

## Migrazione senza interruzione

1. Audit in sola lettura del VPS: sistema, patch, CPU/RAM, disco, banda,
   firewall, Plesk/Apache, Docker e carichi n8n.
2. Creazione di un utente deploy limitato e directory/volumi dedicati.
3. Deploy di `staging.immaginia.com` senza toccare la produzione.
4. Installazione dello storage interno e round-trip put/get/delete.
5. Copia delle variabili ambiente direttamente sul server, mai in chat.
6. Quality, E2E, carico leggero, upload/export e test di ripristino.
7. Cloudflare Tunnel e cache rules su sottodominio di prova.
8. Cambio DNS con TTL ridotto, Vercel mantenuto come rollback temporaneo.
9. Osservazione di errori, latenza, CPU, RAM, disco e traffico.
10. Rimozione del dominio da Vercel soltanto dopo stabilità verificata.

## Cosa serve a Marco

Nessun acquisto. Servono soltanto autorizzazioni che devono appartenere al
proprietario:

- accesso temporaneo e limitato SSH/Plesk al VPS;
- accesso DNS del dominio o autorizzazione Cloudflare;
- conferma nel pannello dei circa 1.000 GB di backup ServerPlan, retention e
  modalità di restore;
- autorizzazione tecnica ai 5 TB Google Drive per i backup cifrati.

Tutto il resto — file di deploy, container, storage, proxy, CI/CD, test,
passaggio DNS, rollback, monitoraggio e aggiornamento roadmap — può essere
portato avanti da Codex.

## Riferimenti verificati

- [Vercel Hobby e uso non commerciale](https://vercel.com/docs/plans/hobby)
- [Vercel Fast Origin Transfer](https://vercel.com/docs/manage-cdn-usage)
- [Self-hosting Next.js](https://nextjs.org/docs/app/guides/self-hosting)
- [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/)
- [Cache Rules Cloudflare Free](https://developers.cloudflare.com/cache/how-to/cache-rules/)
- [Limiti cache/upload Cloudflare](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- [SeaweedFS open source](https://github.com/seaweedfs/seaweedfs)
- [GitHub Actions: runner pubblici gratuiti](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
