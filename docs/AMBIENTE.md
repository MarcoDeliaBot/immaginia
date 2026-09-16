# LE VARIABILI D'AMBIENTE — censimento e regole (incarico 158)
> Generato dall'incarico 158 (5/9/2026, base `039b2b50`) e tenuto allineato
> dal cancello `tests/ambiente-esempio-158.test.ts`: ogni `process.env.X` letto
> in `src/**` deve comparire in `.env.example` oppure in fondo a questo
> documento, fra le esclusioni di piattaforma. Chi aggiunge una variabile
> senza dichiararla vede il cancello arrossire col nome e con il file che la
> legge. I VALORI veri stanno in `.env` di Marco e nel pannello Vercel: qui
> solo nomi e regole.

## Per Marco: le obbligatorie in produzione
Sono **cinque**, e sono queste:
1. `DATABASE_URL` — senza, non c'è prodotto.
2. `AUTH_SECRET` — senza, nessuna sessione: login e admin giù.
3. `STRIPE_SECRET_KEY` — senza, l'uso di Stripe crasha.
4. `STRIPE_WEBHOOK_SECRET` — senza, il webhook rifiuta gli eventi.
5. `CRON_SECRET` — senza, il cestino notturno risponde 401 e non pulisce.
E la **decisa**: `BETA_OPEN_ACCESS=false` chiude la beta (assente = aperta).

## Le variabili dell'applicazione (58, lette in src/)

| nome | dove si legge | obbligatoria in produzione? | effetto se manca | va su Vercel? | registrata in ambiente.ts? |
|---|---|---|---|---|---|
| `ADMIN_SETUP_KEY` | `src/app/api/[[...route]]/templates.ts:24` | no (chiave d'avvio) | senza: la rivendicazione del superuser via chiave resta chiusa (resta la sessione) | no | sì |
| `AUTH_GITHUB_ID` | `src/auth.ts:85` | no (funzione) | senza (id o segreto): il login con GitHub non viene offerto | sì | sì |
| `AUTH_GOOGLE_ID` | `src/auth.ts:88` | no (funzione) | senza (id o segreto): il login con Google non viene offerto | sì | sì |
| `AUTH_SECRET` | `src/app/api/[[...route]]/route.ts:85` | SÌ | senza: nessuna sessione — login, admin e webhook non funzionano | sì | sì |
| `AUTH_URL` | `src/app/api/[[...route]]/admin.ts:703` | no (fallback) | senza: l'URL canonico si deduce dalla richiesta | sì | sì |
| `BETA_OPEN_ACCESS` | `src/app/api/[[...route]]/subscriptions.ts:80` | decisione di Marco (default: beta aperta) | senza o diversa da "false": la beta resta aperta; «false» la chiude | sì | sì |
| `CRON_SECRET` | `src/app/api/cron/cestino/route.ts:54` | SÌ per il cron | senza: il cron del cestino risponde 401 e la pulizia notturna non gira | sì | sì |
| `DATABASE_URL` | `src/db/drizzle-tx.ts:54` | SÌ | senza: nessun database — tutto il prodotto è giù | sì | sì |
| `DB_LOCALE_FINTO` | `src/db/drizzle.ts:78` | no (solo banco locale) | senza: nulla cambia in produzione | no (locale) | sì |
| `DEPLOY_BUILT_AT` | `src/lib/server/deploy-receipt.ts:110` | no (ripiego «») | senza: la ricevuta di deploy mostra il campo vuoto | opzionale | sì |
| `DEPLOY_COMMIT` | `src/lib/server/deploy-receipt.ts:108` | no (ripiego «») | senza: idem | opzionale | sì |
| `DEPLOY_ENV` | `src/lib/server/deploy-receipt.ts:109` | no (ripiego «») | senza: idem | opzionale | sì |
| `EMAIL_FROM` | `src/lib/send-email.ts:128` | no (ripiego) | senza: le email partono col mittente predefinito «Immaginia <info@immaginia.com>» | opzionale | sì |
| `FAL_KEY` | `src/lib/server/fal-client.ts:79` | no (funzione) | senza: le operazioni fal (ingrandisci ecc.) rispondono «non configurato» | sì | sì |
| `GOOGLE_CALENDAR_CLIENT_ID` | `src/lib/server/planner-calendar-google.ts:36` | no (funzione) | senza: l'integrazione calendario di Google risponde non-configurata | sì | sì |
| `GOOGLE_CALENDAR_CLIENT_SECRET` | `src/lib/server/planner-calendar-google.ts:37` | no (funzione) | senza: idem | sì | sì |
| `GOOGLE_CALENDAR_REDIRECT_URI` | `src/lib/server/planner-calendar-google.ts:38` | no (funzione) | senza: idem | sì | sì |
| `HF_INPAINT_URL` | `src/app/api/[[...route]]/ai.ts:1065` | no (funzione) | senza: la gomma magica server risponde non-configurata | sì | sì |
| `HF_TOKEN` | `src/app/api/[[...route]]/ai.ts:416` | no (ripiego) | senza: i motori HuggingFace girano in anonimo (quota legata all'indirizzo di rete) | sì | sì |
| `HUGGINGFACE_API_KEY` | `src/app/api/[[...route]]/ai.ts:416` | no (alias di HF_TOKEN) | senza: idem — vale il primo dei due trovati | sì | sì |
| `MUSICA_PAGA` | `src/lib/server/musica.ts:248` | no (funzione) | senza: la musica a pagamento resta spenta | opzionale | sì |
| `NEXTAUTH_SECRET` | `src/features/images/providers.ts:25` | no (storico, in commento) | senza: nulla — non è più letto (è rimasto l'alias) | no | sì |
| `NEXTAUTH_URL` | `src/app/api/[[...route]]/admin.ts:704` | no (storico, in commento) | senza: nulla | no | sì |
| `NEXT_PUBLIC_APP_URL` | `src/app/api/[[...route]]/boards.ts:559` | no (ripiego www.immaginia.com) | senza: i link costruiti usano il dominio pubblico | sì (build) | sì |
| `NEXT_PUBLIC_BANCO_SAM_ENDPOINT` | `src/app/dev/livelli-v2-banco/page.tsx:280` | no (solo pagina /dev) | senza: il banco SAM usa il braccio browser | no (solo dev) | sì |
| `NEXT_PUBLIC_E2E` | `src/lib/upload-limits.ts:55` | no (SOLO prove e2e) | senza: nulla in produzione — «true» allenta i limiti di caricamento alle prove | NO — non mettere mai | no — dichiarata qui |
| `NEXT_PUBLIC_GA_ID` | `src/app/api/[[...route]]/misura.ts:51` | no (funzione) | senza: l'origine di Analytics resta «predefinito» | sì (build) | sì |
| `NEXT_PUBLIC_META_PIXEL_ID` | `src/features/marketing/consenso.tsx:34` | no (funzione) | senza: il pixel Meta non parte | sì (build) | sì |
| `NEXT_PUBLIC_UNSPLASH_ACCESS_KEY` | `src/app/api/[[...route]]/images.ts:27` | no (funzione) | senza: Unsplash non è tra i fornitori (galleria di riserva) | sì (build) | sì |
| `NODE_ENV` | `src/features/images/providers.ts:27` | piattaforma | fornita da Next/Vercel: non si dichiara né si imposta a mano | fornita | esclusa |
| `OPENROUTER_API_KEY` | `src/lib/server/openrouter.ts:27` | no (funzione) | senza: l'assistente AI risponde non-configurato | sì | sì |
| `OPENVERSE_API_KEY` | `src/app/api/[[...route]]/musica-libera.ts:140` | no (funzione) | senza: Openverse in anonimo (20 richieste al minuto) | opzionale | sì |
| `OWNER_EMAILS` | `src/app/api/[[...route]]/subscriptions.ts:85` | no (ripiego «») | senza: nessun proprietario della beta riconosciuto | sì | sì |
| `PEXELS_API_KEY` | `src/features/images/providers.ts:80` | no (funzione) | senza: Pexels resta spento | sì | sì |
| `PIXABAY_API_KEY` | `src/features/images/providers.ts:81` | no (funzione) | senza: Pixabay resta spento | sì | sì |
| `PLANNER_CALENDAR_ENCRYPTION_KEY` | `src/lib/server/planner-calendar-security.ts:20` | no (funzione) | senza: la cifratura dei token calendario non si attiva | sì | sì |
| `RATE_LIMIT_STORE` | `src/lib/rate-limit-condiviso.ts:29` | no (scelta) | senza: il freno a raffica resta in memoria per istanza; «postgres» attiva il conteggio condiviso | sì per «postgres» | sì |
| `REPLICATE_API_TOKEN` | `src/app/api/[[...route]]/ai.ts:318` | no (funzione) | senza: le rotte Replicate rispondono non-configurate | sì | sì |
| `RESEND_API_KEY` | `src/lib/send-email.ts:88` | no (fallback email) | senza: le email passano dallo SMTP configurato | opzionale | sì |
| `RILETTURA_CONTENUTI_PERCORSO` | `src/app/api/[[...route]]/rilettura-roadmap.ts` | no (solo prove) | senza: la rilettura usa il percorso del repository dei contenuti | sì | sì |
| `SMTP_ALLOW_SELF_SIGNED` | `src/lib/server/smtp-store.ts:78` | no (opzione) | senza: i certificati self-signed vengono rifiutati | opzionale | sì |
| `SMTP_HOST` | `src/lib/server/smtp-store.ts:50` | no (bootstrap) | senza: l'SMTP di bootstrap resta spento (prima la configurazione del pannello) | opzionale | sì |
| `SMTP_PASS` | `src/lib/server/smtp-store.ts:58` | no (bootstrap) | senza: idem | opzionale | sì |
| `SMTP_PORT` | `src/lib/server/smtp-store.ts:51` | no (ripiego 465) | senza: la porta resta 465 | opzionale | sì |
| `SMTP_USER` | `src/lib/server/smtp-store.ts:53` | no (bootstrap) | senza: idem | opzionale | sì |
| `STORAGE_ACCESS_KEY` | `src/lib/storage/index.ts:163` | no (funzione) | senza: lo storage R2 resta spento (gli asset restano nel database) | sì | sì |
| `STORAGE_BUCKET` | `src/lib/storage/index.ts:162` | no (funzione) | senza: idem | sì | sì |
| `STORAGE_ENDPOINT` | `src/lib/storage/index.ts:160` | no (funzione) | senza: idem | sì | sì |
| `STORAGE_PUBLIC_URL` | `src/app/api/fit-box/route.ts:62` | no (funzione) | senza: gli URL pubblici degli asset non si costruiscono | sì | sì |
| `STORAGE_REGION` | `src/lib/storage/index.ts:161` | no (funzione) | senza: idem | sì | sì |
| `STORAGE_SECRET_KEY` | `src/lib/storage/index.ts:164` | no (funzione) | senza: idem | sì | sì |
| `STRIPE_PRICE_ID` | `src/lib/ambiente.ts:257` | no (citata solo in commento) | senza: nulla — il codice usa i price id per piano (STRIPE_PRICE_*), non uno solo | no | sì |
| `STRIPE_SECRET_KEY` | `src/lib/stripe.ts:3` | SÌ per i pagamenti | senza: l'uso del client Stripe crasha (asserzione non-null) | sì | sì |
| `STRIPE_WEBHOOK_SECRET` | `src/app/api/[[...route]]/subscriptions.ts:649` | SÌ per il webhook | senza: il webhook non verifica e rifiuta gli eventi | sì | sì |
| `SUPERUSER_EMAIL` | `src/app/api/[[...route]]/admin.ts:247` | no (ripiego «») | senza: nessun superuser riconosciuto per email | sì | sì |
| `SUPPORT_ALERT_TO` | `src/app/api/[[...route]]/smtp.ts:171` | no (funzione) | senza: nessun alert di supporto via email | opzionale | sì |
| `VERCEL` | `src/app/layout.tsx:173` | piattaforma | fornita da Vercel: accende Analytics solo sul deploy vero | fornita | esclusa |
| `VERCEL_GIT_COMMIT_SHA` | `src/app/api/[[...route]]/health.ts:121` | piattaforma | fornita da Vercel: senza, /health riporta revision null | fornita | esclusa |
| `WHISPER_ENDPOINT` | `src/app/api/[[...route]]/video-trascrivi.ts:37` | no (funzione) | senza: la trascrizione risponde 503 «servizio-assente» (zero addebiti) | sì (self-hosted) | sì |

## Le variabili del rito e delle prove (69 nomi in scripts/ ed e2e/)

Solo l'elenco con la casa: qui l'analisi non serve — sono variabili di
lancio (porte, percorsi, ripetizioni, banchi) che non toccano la produzione.

| nome | rito o prove |
|---|---|
| `AUTH_SECRET` | prove (e2e/), rito (scripts/) |
| `BANCO_BASE` | rito (scripts/) |
| `BASE_URL` | prove (e2e/), rito (scripts/) |
| `CHROMIUM_PATH` | prove (e2e/), rito (scripts/) |
| `CI` | prove (e2e/) |
| `CONTEGGI_ROOT` | rito (scripts/) |
| `DATABASE_URL` | prove (e2e/), rito (scripts/) |
| `DATA_LISTA` | rito (scripts/) |
| `DB_LOCALE_FINTO` | rito (scripts/) |
| `DIMENSIONI` | prove (e2e/) |
| `DRIVER_44` | rito (scripts/) |
| `E2E_BASE_URL` | prove (e2e/), rito (scripts/) |
| `E2E_RETRIES` | prove (e2e/) |
| `E2E_SCREENSHOT` | prove (e2e/) |
| `E2E_TEST_TIMEOUT_MS` | prove (e2e/) |
| `FAKE_EVENTS` | rito (scripts/) |
| `I18N_DIR` | rito (scripts/) |
| `IMMAGINIA_API_TOKEN` | rito (scripts/) |
| `IMMAGINIA_DEPLOY_HEALTH_URL` | rito (scripts/) |
| `IMMAGINIA_DEPLOY_HOOK_FILE` | rito (scripts/) |
| `IMMAGINIA_PROVE_CARTELLA` | rito (scripts/) |
| `IMMAGINIA_PROVE_CONCORRENZA` | rito (scripts/) |
| `IMMAGINIA_PUBBLICAZIONE_PID` | rito (scripts/) |
| `IMMAGINIA_PUBLISH_AVVIATO_DA` | rito (scripts/) |
| `IMMAGINIA_PUBLISH_COMMAND_ID` | rito (scripts/) |
| `IMMAGINIA_PUBLISH_KIND` | rito (scripts/) |
| `IMMAGINIA_PUBLISH_MODE` | rito (scripts/) |
| `IMMAGINIA_PUBLISH_RUN_ID` | rito (scripts/) |
| `IMMAGINIA_REDACT_VALUES` | rito (scripts/) |
| `IMMAGINIA_REGISTRO_CROLLI` | rito (scripts/) |
| `IMMAGINIA_STATE_DIR` | rito (scripts/) |
| `IMMAGINIA_URL` | rito (scripts/) |
| `LIVELLI_V2_BANCO` | prove (e2e/) |
| `LIVELLI_V2_BANCO_OUT` | prove (e2e/) |
| `LOCALAPPDATA` | rito (scripts/) |
| `MATRICE_FILTRI` | prove (e2e/) |
| `NASCITA_CONFERMA` | rito (scripts/) |
| `NEXT_DIST_DIR` | rito (scripts/) |
| `NEXT_PUBLIC_APP_URL` | rito (scripts/) |
| `NODE_OPTIONS` | rito (scripts/) |
| `PARALLELE_TRE_CORSE` | prove (e2e/) |
| `PG125_URL` | prove (e2e/) |
| `PG125_WSPROXY` | prove (e2e/) |
| `PLANNER_DOCUMENT_ONLY` | prove (e2e/) |
| `PLAYWRIGHT_BROWSERS_PATH` | prove (e2e/), rito (scripts/) |
| `PORT` | rito (scripts/) |
| `REPS` | prove (e2e/) |
| `RITIRO_PORTA_APP` | prove (e2e/) |
| `RITIRO_PORTA_BANCO` | prove (e2e/) |
| `SCARTI_ROOT` | rito (scripts/) |
| `SERIE` | prove (e2e/) |
| `SOGLIA_STALLO_MS` | prove (e2e/) |
| `SONDA_BUCA` | prove (e2e/) |
| `SONDA_MAX_BUCHI` | prove (e2e/) |
| `SONDA_REGISTRO` | prove (e2e/) |
| `SONDA_SOLO` | prove (e2e/) |
| `SONDA_SOLO_DESKTOP` | prove (e2e/) |
| `SONDA_TENTATIVI` | prove (e2e/) |
| `STORAGE_ACCESS_KEY` | prove (e2e/) |
| `STORAGE_BUCKET` | prove (e2e/) |
| `STORAGE_ENDPOINT` | prove (e2e/) |
| `STORAGE_PUBLIC_URL` | prove (e2e/) |
| `STORAGE_SECRET_KEY` | prove (e2e/) |
| `TEMP` | prove (e2e/) |
| `TMP` | prove (e2e/) |
| `VERCEL_GIT_COMMIT_SHA` | rito (scripts/) |
| `WORKER_CHUNK` | prove (e2e/) |
| `X` | rito (scripts/) |
| `XDG_STATE_HOME` | rito (scripts/) |

## Escluse dal cancello (fornite dalla piattaforma)
- `NODE_ENV` — la imposta Next/Vercel (development/production): non si dichiara in .env.example.
- `VERCEL` — la imposta Vercel sui deploy: è il segnale «siamo sul deploy vero».
- `VERCEL_GIT_COMMIT_SHA` — la imposta Vercel a ogni build: è la revisione che /health riferisce.
