# Servizi esterni — cosa deve fare Marco, senza scrivere codice

Aggiornato: 24 luglio 2026.

Questa guida separa il lavoro tecnico, che Codex può completare, dalle azioni
che devono essere fatte dal proprietario degli account. Non inviare mai segreti
in chat e non inserirli nel repository: vanno salvati direttamente nelle
variabili ambiente di Vercel.

## 1. Cloudflare R2 — unico blocco tecnico immediato

Stato live rilevato: endpoint, regione, bucket e Access Key sono presenti;
manca `STORAGE_SECRET_KEY`. `STORAGE_PUBLIC_URL` è facoltativa.

### Cosa fai tu

1. Entra in Cloudflare → **Storage & databases → R2 → Overview**.
2. In **API Tokens**, scegli **Manage** e crea un token R2.
3. Concedi **Object Read & Write** soltanto al bucket `immaginia`.
4. Copia subito **Access Key ID** e **Secret Access Key**: Cloudflare non
   mostrerà di nuovo la secret.
5. In Vercel → progetto Immaginia → **Settings → Environment Variables**,
   imposta per Production (e Preview se vuoi provarla lì):
   - `STORAGE_ENDPOINT` = endpoint S3 R2 del tuo account;
   - `STORAGE_REGION` = `auto` oppure la regione già configurata;
   - `STORAGE_BUCKET` = `immaginia`;
   - `STORAGE_ACCESS_KEY` = Access Key ID;
   - `STORAGE_SECRET_KEY` = Secret Access Key;
   - `STORAGE_PUBLIC_URL` = opzionale; lasciala vuota finché non colleghiamo
     un dominio pubblico R2.
6. Avvia un nuovo deploy: Vercel applica le variabili nuove soltanto ai deploy
   successivi.

### Cosa farà Codex dopo

- controllerà `/api/storage-status`;
- eseguirà il round-trip protetto da Admin (put/get/delete);
- salverà una miniatura reale e verificherà l’oggetto;
- misurerà il calo di egress e migrerà progressivamente gli asset preesistenti;
- ruoterà la vecchia coppia di chiavi se è mai comparsa fuori dal vault.

Riferimenti ufficiali: [credenziali R2](https://developers.cloudflare.com/r2/api/tokens/),
[variabili Vercel](https://vercel.com/docs/environment-variables).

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

Il codice preferisce il server SMTP di casa e usa Resend soltanto come
fallback. Servono i dati dell’amministratore mail:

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

## 5. Account App Store e Google Play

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

- “R2 completato e nuovo deploy avviato”;
- “Google/GitHub OAuth configurato”;
- “SMTP configurato”;
- “Search Console verificata”;
- “Account Apple/Google creati”;
- “Licenza scelta e validata: CC BY 4.0” oppure “CC0”.

Da quel punto Codex può riprendere autonomamente integrazione, test, deploy,
verifica live e aggiornamento delle roadmap.
