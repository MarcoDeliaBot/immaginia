# FREEFRAME — PIANO DI DEPLOY E VALUTAZIONE (voce 271, PASSO 1)

> 31 agosto 2026 · Gemella. Il capitolato (`docs/PROMPT-CLAUDE-CODE-271-FREEFRAME.md`)
> chiede di valutare PRIMA di installare: requisiti, salute del progetto,
> licenze di tutto, hosting con costo esatto, tetto 15 €/mese (se supera, STOP).
> Questo file è quella valutazione. **Il deploy (PASSO 2) parte quando c'è un
> server a cui accedere** — vedi «Che cosa serve per procedere» in fondo.

## 1. Che cos'è, e in che stato di salute è

[FreeFrame](https://github.com/Techiebutler/freeframe) è un Frame.io self-hosted:
carichi video/immagini/audio, i clienti commentano agganciati al minuto esatto,
approvano. Nato nel marzo 2026, attivo e vissuto.

**Misure del 31/8/2026, sull'API pubblica di GitHub (non sul sito del progetto):**

| | |
|---|---|
| licenza codice | **MIT** (`license.spdx_id: MIT`) |
| stelle / fork | 168 / 46 |
| issue aperte | 19 |
| ultima push | **2026-08-29** (ieri) |
| release | **v1.12.0** (29/8), v1.11.0 (29/8), v1.10.0 (21/8) |

Salute: un progetto giovane (sei mesi) ma vivo — release a ritmo di giorni,
issue aperte poche rispetto all'attività. È esattamente il profilo «ci sarà da
fare con le patch» descritto nel capitolato: riconosciuto, non nascosto.

**Stack dichiarato**: Next.js (frontend) · FastAPI (API) · PostgreSQL 15 ·
Redis + Celery (code, transcodifica) · FFmpeg · storage S3-compatibile (MinIO
in locale, oppure AWS S3 / Cloudflare R2 / Backblaze B2) · Traefik con HTTPS
automatico (Let's Encrypt, `DOMAIN` + `ACME_EMAIL`). Deploy di produzione con
`docker-compose.prod.yml`; canali di versione `stable` / `latest` / pin della
release (per la pilot si fissa la release esatta, non `latest`).

**Requisiti realistici del server**: Docker + Docker Compose; per la pilot
2 vCPU / 4 GB RAM / 40–80 GB disco bastano (la transcodifica FFmpeg è la parte
affamata: in pilot si accettano resenze lente, non si scala).

## 2. Licenze — verificate prima di adottare (il cancello di Marco)

| pezzo | licenza | verdetto |
|---|---|---|
| codice FreeFrame | **MIT** | ✅ ok |
| Next.js, React, FastAPI, Pydantic, SQLAlchemy, uvicorn | MIT / BSD | ✅ ok |
| PostgreSQL | PostgreSQL License (permissiva) | ✅ ok |
| FFmpeg | **LGPL-2.1+** con componenti opzionali GPL | ✅ ok per uso interno: noi NON distribuiamo FFmpeg, lo eseguiamo sul nostro server — né LGPL né GPL impongono nulla in quel caso |
| Redis 7.4+ | RSALv2 / SSPLv1 | ✅ ok self-hosted per uso interno: i vincoli colpiscono chi offre Redis *come servizio* a terzi, non chi lo usa dentro la propria applicazione |
| **MinIO** (storage S3 locale del compose) | **AGPL-3.0** | ⚠️ **il solo punto da decidere** — vedi sotto |
| pesi/modelli AI | **nessuno**: FreeFrame non usa modelli, solo FFmpeg | ✅ il rischio «pesi non commerciali» non esiste qui |

**Il caso MinIO (AGPL)** — il pezzo dove il nostro elenco dei vietati incontra
il compose di default. La lettura onesta: AGPL vincola chi *offre il software
in rete* o ne distribuisce versioni modificate. Noi useremmo MinIO **non
modificato** e la sua fonte è pubblica; gli obblighi si riducono a mantenere
la nota di licenza. Però: la regola di casa dice AGPL vietato, e la regola non
si aggira con un'interpretazione — si aggira **scegliendo altro**, che qui
costa zero perché lo storage è intercambiabile (S3-compatibile). Le due strade:

- **a)** pilot con MinIO, com'è nel compose, SENZA modificarlo, con la nota
  AGPL nel documento di deploy (il minimo attrito; la regola resta formalmente
  piegata con una motivazione scritta);
- **b)** storage esterno Cloudflare R2 (10 GB gratis, zero egress) o B2
  (~6 $/TB): zero AGPL, ma serve un account e una carta — decisione di Marco.

**Raccomandazione**: (a) per la pilot di pochi giorni con la nota scritta,
(b) se la pilot diventa servizio. La decisione finale è di Marco; fino ad
allora il deploy parte con (a) e la nota nel `docs/FREEFRAME-DEPLOY.md`.

## 3. Hosting: costo, prima di installare (tetto 15 €/mese)

| opzione | perché no/sì | costo |
|---|---|---|
| **VPS Hetzner/netcup** (2 vCPU, 4 GB, 40–80 GB NVMe) | **SCELTA**: un server unico sempre acceso è esattamente la forma che il servizio vuole; i 6 container ci stanno | **≈ 4,30–6,30 €/mese netti** (CX22 o equivalente, IPv4 incluso; con backup +20% ≈ 5,20–7,60 € netti, **≈ 6–9 €/mese IVA incl.**) |
| Railway / Fly (PaaS) | 6 servizi distinti (app, api, worker, postgres, redis, storage) facturati uno per uno | **~20–40 $/mese**: oltre il tetto → ESCUSSI |
| server di Immaginia | non esiste: Immaginia è su Vercel, e FreeFrame NON gira su Vercel | — |

⚠️ Le cifre VPS sono le tabelle note all'agosto 2026; i portali prezzi caricano
i numeri via JavaScript e non sono leggibili da fuori. **Il controllo di Mario
vale comunque**: alla creazione dell'account il prezzo si vede PRIMA di pagare,
e la regola è «se il totale mensile (IVA e backup compresi) supera 15 €, STOP
e segnalo». Nello scenario peggiore stimato (9 €) c'è margine.

## 4. Piano di deploy (PASSO 2, quando c'è il server)

1. VPS con Ubuntu LTS, Docker + Compose, utente non-root con chiave SSH,
   firewall (solo 80/443 + SSH).
2. DNS: `review.immaginia.com` → IP del server (gestione DNS di Marco).
3. Clone della repo alla release fissata (`v1.12.0` o la stable del giorno),
   `docker-compose.prod.yml` con `DOMAIN=review.immaginia.com`,
   `ACME_EMAIL=info@immaginia.com` → HTTPS automatico Traefik.
4. **White-label**: nome Immaginia, logo, colori di marca nelle impostazioni
   del servizio (supportato da FreeFrame); verificato a schermo.
5. Utenti: il primo amministratore + due utenti di prova (client).
6. **Backup IL PRIMO GIORNO**: dump notturno di PostgreSQL + rsync dello
   storage, verso un disco/esterno separato; **ripristino VERIFICATO** lo
   stesso giorno (si ripristina in un contenitore di prova e si apre il
   progetto). Backup senza ripristino provato non è un backup.
7. Prove del capitolato: caricare un video → commento attaccato al minuto
   00:42 → apertura da telefono → approvazione → download; caricare
   un'immagine e disegnarci sopra; riavvio del server → niente perso.
8. Ogni difetto trovato: patch locale documentata in
   `docs/FREEFRAME-PATCHES.md` (perché + dove proporla upstream). Difetto da
   settimane di lavoro → STOP e segnalo.

## 5. Che cosa serve per procedere (STOP ATTUALE, non di giudizio)

Il PASSO 1 è consegnato; il PASSO 2 richiede due cose che da questa macchina
non esistono:

1. **Il server**: un VPS creato (o l'accesso SSH a uno esistente) — la spesa
   è autorizzata dal tetto, ma l'account è di Marco;
2. **Il DNS**: la voce `review.immaginia.com` sul gestore del dominio.

Con queste due, il deploy è un pomeriggio: il piano è il paragrafo 4, la
ricevuta finale andrà in `docs/FREEFRAME-DEPLOY.md` (URL, release con hash,
licenze verificate, costo mensile, utenti, backup verificato, patch).
