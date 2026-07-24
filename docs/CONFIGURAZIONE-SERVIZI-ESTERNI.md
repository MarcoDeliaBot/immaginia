# Servizi esterni — cosa deve fare Marco, senza scrivere codice

Aggiornato: 24 luglio 2026.

Questa guida separa il lavoro tecnico, che Codex può completare, dalle azioni
che devono essere fatte dal proprietario degli account. Non inviare mai segreti
in chat e non inserirli nel repository: vanno salvati direttamente nel vault
o nelle variabili ambiente dell’hosting attivo.

## 1. ServerPlan — destinazione di produzione a zero costi aggiuntivi

Decisione aggiornata: non acquistare Vercel Pro né storage esterno. Il VPS
ServerPlan già disponibile diventa origine applicativa e storage. Cloudflare
Free fornisce DNS/CDN/tunnel; Vercel resta solo un ponte finché la migrazione
non è stata verificata.

### Cosa fai tu

1. Conferma nel pannello/contratto il backup continuativo indicato come circa
   1.000 GB: retention, isolamento dal VPS e procedura di restore.
2. Crea o autorizza un accesso temporaneo SSH/Plesk con privilegi limitati al
   deploy; non inviare password o chiavi in chat.
3. Autorizza la gestione DNS di `immaginia.com`, preferibilmente tramite un
   account Cloudflare Free intestato a te.
4. Autorizza i 5 TB Google Drive già posseduti come destinazione off-site per
   i backup cifrati.

### Cosa farà Codex dopo

- audit del VPS senza interrompere i circa 70–80 siti presenti; n8n è su una
  macchina Linux domestica separata;
- staging separato, container Next.js e rollback;
- Cloudflare Tunnel, TLS, cache e protezione origine;
- storage S3 self-hosted SeaweedFS, già compatibile con `STORAGE_*`;
- test put/get/delete, miniature reali ed export;
- CI/CD GitHub, monitoraggio e smoke esterno;
- passaggio DNS reversibile e verifica live;
- PostgreSQL sul VPS soltanto dopo backup e migrazione provata.

Piano completo:
[`PIANO-INFRASTRUTTURA-ZERO-COSTI.md`](./PIANO-INFRASTRUTTURA-ZERO-COSTI.md).

### Cloudflare R2

R2 non è più un blocco. Può restare come backup opzionale entro una quota
gratuita con limite rigido, ma Immaginia non dipenderà da una Secret R2 per
andare in produzione.

## 2. Accesso Google e GitHub (OAuth)

Il login email/password funziona già. OAuth è opzionale ma utile per ridurre
attrito in beta.

### Google

1. Crea/seleziona un progetto in Google Cloud Console.
2. Configura OAuth consent screen e crea un client **Web application**.
3. Inserisci come redirect autorizzato:
   `https://www.immaginia.com/api/auth/callback/google`.
4. In Vercel salva `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET`.

### GitHub

1. Crea una OAuth App nelle impostazioni sviluppatore GitHub.
2. Homepage: `https://www.immaginia.com`.
3. Callback:
   `https://www.immaginia.com/api/auth/callback/github`.
4. In Vercel salva `AUTH_GITHUB_ID` e `AUTH_GITHUB_SECRET`.

Poi Codex può eseguire regressioni login, account linking, logout, errori,
cookie e redirect canonico. Non servono password personali in chat.

Riferimento: [OAuth web server di Google](https://developers.google.com/identity/protocols/oauth2/web-server).

## 3. Email SMTP

Il codice preferisce il server SMTP di casa. La prima scelta confermata è
l’SMTP ServerPlan già incluso; il fallback gratuito consigliato è Brevo Free.
Servono i dati dell’amministratore mail:

- `SMTP_HOST`;
- `SMTP_PORT` (`465` SSL oppure `587` STARTTLS);
- `SMTP_USER`;
- `SMTP_PASS`;
- `EMAIL_FROM`, per esempio `Immaginia <info@immaginia.com>`.

Tu devi ottenere/creare la casella o credenziale SMTP e inserire quei valori in
Vercel. Codex può poi provare verifica email, reset password, ticket e
deliverability tecnica. Sul DNS vanno pubblicati SPF, DKIM e preferibilmente
DMARC secondo i valori forniti dal tuo mail server.

## 4. Google Search Console

1. Apri Search Console con l’account che deve possedere la proprietà.
2. Aggiungi la proprietà di tipo **Domain**: `immaginia.com`.
3. Copia il record TXT proposto da Google nel DNS del dominio.
4. Non rimuovere il TXT dopo la verifica.
5. Comunica soltanto “verificato”, non credenziali.

Dopo la verifica Codex può controllare sitemap, canonical, hreflang, robots,
indicizzazione e preparare il monitoraggio. La verifica Domain copre protocolli
e sottodomini.

Riferimento: [verifica proprietà Search Console](https://support.google.com/webmasters/answer/9008080).

## 5. App senza costi store

La scelta attuale è distribuire la PWA installabile direttamente dal browser:
nessuna quota Apple o Google. Codex può completare install prompt, offline,
icone, splash e guida d’installazione.

Gli account App Store e Google Play non sono gratuiti. Il wrapper Capacitor può
essere preparato, ma la pubblicazione negli store viene rinviata finché Marco
non deciderà che il costo obbligatorio porta un vantaggio misurabile.

### Account App Store e Google Play, solo in futuro

La tecnologia permette già una PWA e permette il wrapper mobile. Il prodotto
non è bloccato tecnicamente: prima degli store servono rifinitura hardware e
account intestati al proprietario.

### Apple

Tu devi iscriverti all’Apple Developer Program con Apple Account, 2FA e
verifica dell’identità. Se scegli un account individuale, il nome legale appare
come venditore; per un’organizzazione servono i requisiti societari richiesti
da Apple. Codex può preparare Capacitor, icone, splash, deep-link, privacy
manifest e build, ma accordi, certificati e pubblicazione finale restano sotto
il tuo account.

Riferimento: [iscrizione Apple Developer](https://developer.apple.com/help/account/membership/enrolling-in-the-app/).

### Google Play

Tu devi creare un account Play Console **Personal** oppure **Organization**,
completare identità/contatti e pagare la quota. Un account Organization
richiede normalmente un numero D‑U‑N‑S; gli account personali nuovi possono
avere requisiti di test prima della pubblicazione. Codex può preparare e
verificare l’Android App Bundle e la scheda tecnica; dichiarazioni e rilascio
restano sotto il tuo account.

Riferimenti: [avvio Play Console](https://support.google.com/googleplay/android-developer/answer/6112435),
[tipi di account](https://support.google.com/googleplay/android-developer/answer/13634885).

## 6. Licenza dei contenuti pubblici

La tua decisione di prodotto è già chiara: un progetto pubblicato deve poter
essere copiato e trasformato. Resta da scegliere la formulazione legale:

- **CC BY 4.0**: riuso, modifica e uso commerciale, con attribuzione;
- **CC0**: rinuncia più ampia possibile, senza obbligo di attribuzione.

MIT resta adatta al software, non è la scelta naturale per design e opere.
Prima di modificare i Termini serve una validazione legale su asset di terzi,
marchi, persone, privacy e diritto d’autore. Tu scegli l’opzione e il
professionista legale la convalida; Codex può poi implementare consenso di
pubblicazione, licenza sullo snapshot, attribution, lineage/remix e migrazione
dei contenuti già pubblici.

## Checklist minima da consegnare a Codex

Non occorrono istruzioni tecniche né segreti in chat. Basta comunicare:

- “Accesso ServerPlan/DNS autorizzato”;
- “backup ServerPlan verificato e Google Drive autorizzato”;
- “Google/GitHub OAuth configurato”;
- “SMTP configurato”;
- “Search Console verificata”;
- opzionale in futuro: “Account Apple/Google creati”;
- “Licenza scelta e validata: CC BY 4.0” oppure “CC0”.

Da quel punto Codex può riprendere autonomamente integrazione, test, deploy,
verifica live e aggiornamento delle roadmap.
