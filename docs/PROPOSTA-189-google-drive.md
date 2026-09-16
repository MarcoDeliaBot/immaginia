# PROPOSTA 189 — Salvataggio su Google Drive: cosa servirebbe (voce 109)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37`, esecutore Gemello 2 (glm 5.3).
**Zero codice toccato, zero pacchetti installati, zero account/credenziali creati.**

**Verdetto in una riga**: confermato che non esiste NESSUN punto d'aggancio
(zero occorrenze funzionali di Drive in `src/`) — ma la metà del lavoro è già
stata inventata per Google Calendar nel Planner: OAuth a mano con PKCE, state
monouso, token cifrati AES-256-GCM, consenso separato. La voce 109 può
SPECCHIARE quel canone; il costo nuovo per Marco è solo la console Google
(30-60 minuti) e una variabile d'ambiente in più.

## 1 · La libreria

`googleapis` **esiste**: npm, versione `178.0.0`, «Google APIs Client Library
for Node.js» (verificato con `npm view` — non installato).

⚠️ **Raccomandazione onesta: NON usarla, almeno non al primo giro.** Il canone
del progetto per Google OAuth è **fetch manuale + REST**:
`src/lib/server/planner-calendar-google.ts` costruisce l'URL di consenso e
scambia il code con `fetch`, senza alcun SDK. Motivi:

- coerenza: un secondo modo di parlare con Google = due posti che divergono
  (la regola già scritta nei commenti del progetto: «la stessa cosa in due
  posti si separa, sempre»);
- peso: `googleapis` è una libreria enorme per usare 3 endpoint
  (`oauth2/token`, `drive/v3/files`, `drive/v3/about`);
- i test del progetto provano le rotte vere senza rete (gateway iniettato),
  che con fetch puro è più semplice.

La libreria resta l'alternativa dichiarata se un domani servissero molte API
Google insieme.

## 2 · Cosa deve preparare Marco PRIMA di una lettera di costruzione

Elenco ESATTO, in ordine. Nessun esecutore può fare questi passi.

1. **Progetto Google Cloud** (console.cloud.google.com → «Nuovo progetto»).
   Può essere LO STESSO progetto già promesso per Google Calendar (voce 123:
   `GOOGLE_CALENDAR_*` è ancora da configurare): un progetto, due client OAuth.
2. **Schermata consenso OAuth**: tipo «Esterna», nome app, email di supporto e
   di contatto, URL dell'informativa privacy sul dominio di produzione.
   ⚠️ Onestà sui tempi: in stato **Testing** funziona per fino a 100 account
   di prova senza verifica; se un domani si vuole aprire al pubblico, la
   verifica Google è un passaggio di Marco con i tempi di Google (giorni o
   settimane) — la lettera di costruzione non deve prometterla.
3. **OAuth client ID** — tipo «Applicazione web», con
   **URI di reindirizzamento autorizzati** ESATTI:
   - produzione: `https://<dominio>/api/planner-drive/callback`
   - banco locale: `http://localhost:3000/api/planner-drive/callback`
   (stesso schema del Calendar: `/api/planner-calendar-sources/google/callback`.)
4. **Le tre variabili d'ambiente** (nomi, canone `GOOGLE_CALENDAR_*`; VALORI
   solo nell'ambiente di produzione, mai nel repo):

   ```
   GOOGLE_DRIVE_CLIENT_ID=
   GOOGLE_DRIVE_CLIENT_SECRET=
   GOOGLE_DRIVE_REDIRECT_URI=
   ```

5. **NIENTE ALTRO**: la chiave di cifratura dei token esiste già
   (`PLANNER_CALENDAR_ENCRYPTION_KEY`, con fallback `AUTH_SECRET`,
   `planner-calendar-security.ts:20-23`) e viene derivata per scopo con HMAC —
   un modulo Drive riusa il meccanismo con un purpose proprio, zero chiavi
   nuove. La tabella delle connessioni segue il modello
   `planner_calendar_connections` (migrazione admin, IF NOT EXISTS).

### Lo scope OAuth

`https://www.googleapis.com/auth/drive.file` — come dice la lettera, è il
minimo invasivo: l'app vede e gestisce SOLO i file che ha creato lei (o che
l'utente le apre esplicitamente), non il Drive intero. Con `drive.file`:

- l'utente vede in Google Drive esattamente i file esportati da Immaginia;
- la disconnessione + revoca lascia i file all'utente e all'app niente;
- NON servono scope `drive.readonly`/`drive` (restricted, con verifica pesante):
  dichiararlo nel consent screen e non toccarlo mai più —
  `include_granted_scopes=false` come fa già il Calendar, così un consenso
  allargato non sbraita per strada.
- Non serve nemmeno `openid`/`email`: l'identità dell'utente Immaginia arriva
  dalla sessione (`auth-js`), non da Google — come per il Calendar.

## 3 · Il flusso proposto (export → Drive), ad alto livello

1. **Ingresso**: nel pannello di scaricamento/esportazione (dove oggi c'è il
   download diretto), un'azione «Salva su Google Drive».
2. **Connessione (una volta per utente)**: il server manda a Google con
   `response_type=code`, `scope=drive.file`, `access_type=offline`,
   `prompt=consent`, `include_granted_scopes=false`, PKCE S256 e uno **state
   monouso con scadenza** — la stessa coppia di tabelle/registro già costruita
   per il Calendar (`planner_calendar_oauth_states`: state consumato al ritorno,
   email/sessione non fidate ma legate allo state).
3. **Callback**: scambio `code` → token con `fetch`; il **refresh token viene
   CIFRATO** (AES-256-GCM, purpose dedicato) e salvato in una riga di
   connessione per utente (tabella nuova, sicura nello schema drizzle,
   migrazione admin `IF NOT EXISTS`). Risposta al browser con redirect
   all'app e esito leggibile (successo/consenso negato — pattern
   `callbackRedirect` del Calendar).
4. **Export**: il file È quello che il server già sa produrre (il PDF del
   Planner passa da `renderPlannerPdfOnServer`; gli export hanno già firma,
   policy e tetto di corpo). Nessuna nuova generazione: si riutilizza il buffer
   prodotto dall'export esistente.
5. **Upload**: una chiamata REST `files.create` (multipart) con nome leggibile
   (`<titolo> — Immaginia <data>.pdf`), dentro una cartella «Immaginia» creata
   al primo salvataggio se manca (con `drive.file` la cartella creata dall'app
   è gestibile dall'app). In risposta si prende `webViewLink` e lo si mostra
   all'utente («Apri su Drive»).
6. **Limiti e freni** (canoni esistenti): `consumeRateLimitCondiviso` sulle
   export per utente; il tetto di corpo delle rotte già copre il buffer; una
   connessione = un utente (niente condivisioni fra account); azione
   «Disconnetti Drive» = revoca del token verso Google + cancellazione della
   riga cifrata.
7. **Prove** (per la lettera di costruzione): rottevere con gateway finto come
   i test Calendar (state consumato una sola volta, consenso negato, token
   scambiato e cifrato, PKCE nel URL di consenso), più il render→upload con un
   finto endpoint Drive.

### Cosa NON è incluso (dichiarato)

- Cartelle/sincronizzazione automatica continua: la voce 109 promette
  «salvataggio su Drive», non backup periodici — un cron di sync è un altro
  lavoro e un'altra superficie di errore.
- Multi-file o interi progetti zip: primo giro = un export, un file.
- Verifica Google per il pubblico generale: dipende da Marco, tempi di Google.
