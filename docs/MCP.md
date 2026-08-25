# Immaginia MCP

Immaginia include un server MCP locale (`stdio`) e un endpoint remoto HTTPS che
collegano un assistente AI all’account del proprietario senza esporre cookie o
password. Entrambi usano un Personal Access Token (PAT) per le richieste HTTPS
all’API Immaginia.

> **Remoto.** L’endpoint Streamable HTTP è `https://www.immaginia.com/mcp`.
> È stateless, accetta JSON e usa lo stesso PAT Immaginia nell’header
> `Authorization: Bearer img_pat_...`. Non inserire mai il PAT nell’URL.

## Configurazione

1. In Immaginia apri il **pannello di controllo** (`/admin`) e usa il blocco
   **«Chiavi di accesso MCP»** — dal 24/8 la scheda è lì, non più in Account,
   e la vedono solo gli amministratori. Assegna un nome al token e crealo:
   gli ambiti li riceve dal tuo ruolo (vedi sotto). Copialo subito: il valore
   completo viene mostrato una sola volta.
2. Clona il repository e installa le dipendenze con `npm ci`.
3. Aggiungi il server alla configurazione del client MCP, sostituendo percorso e
   token.

**Client con configurazione JSON** (Claude Desktop e simili):

```json
{
  "mcpServers": {
    "immaginia": {
      "command": "node",
      "args": ["C:/percorso/immaginia/scripts/immaginia-mcp.mjs"],
      "env": {
        "IMMAGINIA_API_TOKEN": "img_pat_INSERISCI_IL_TOKEN"
      }
    }
  }
}
```

**Codex** (`~/.codex/config.toml`) — stessa cosa in TOML. Le barre normali vanno
bene su Windows e risparmiano i backslash raddoppiati, che è facile sbagliare:

```toml
[mcp_servers.immaginia]
command = "C:/Program Files/nodejs/node.exe"
args = ["C:/percorso/immaginia/scripts/immaginia-mcp.mjs"]
startup_timeout_sec = 60

[mcp_servers.immaginia.env]
IMMAGINIA_API_TOKEN = "img_pat_INSERISCI_IL_TOKEN"
```

Per sviluppo locale si può aggiungere
`"IMMAGINIA_URL": "http://localhost:3000"`. In ogni altro caso il bridge
accetta soltanto HTTPS e usa `https://www.immaginia.com` come origine.

In alternativa, dall’interno del repository si può avviare il server con
`npm run mcp` dopo avere definito `IMMAGINIA_API_TOKEN` nell’ambiente del
processo. Non inserire il PAT in `.env`, file versionati, prompt o screenshot.

**Il token è controllato all’avvio**: deve essere `img_pat_` seguito da 43
caratteri. Se manca o è malformato il server **esce subito** stampando
`IMMAGINIA_API_TOKEN is missing or invalid`, e il client mostra il server come
non partito. È voluto: un token sbagliato si vede una volta sola all’avvio,
invece di far fallire ogni singola chiamata più tardi.

**Dopo qualunque modifica alla configurazione, riavvia il client.** L’elenco
degli strumenti si legge all’avvio del processo: non esiste un aggiornamento a
caldo. Le release future invece si vedono da sole, perché ogni sessione rilegge
lo script dal clone.

## Strumenti

Tredici, tutti con il prefisso `immaginia_`. Accanto c’è l’**ambito** che il
token deve avere: senza, la rotta risponde `403 insufficient_scope`.

### Progetti

| Strumento | Ambito | Cosa fa |
|---|---|---|
| `immaginia_list_projects` | `projects:read` | elenca i progetti posseduti dall’account |
| `immaginia_create_project` | `projects:write` | crea un progetto vuoto (nome e misure) |
| `immaginia_create_complete_project` | `projects:write` | **strumento predefinito per una richiesta creativa, anche quando è soltanto una frase nominale**. Accetta il solo campo `brief`; il server deriva nome, formato 1080×1350, palette, testi e composizione e salva elementi separati e modificabili. **20 chiamate all’ora.** Il proprietario è sempre chi possiede il token |
| `immaginia_duplicate_project` | `projects:write` | **copia un progetto tuo** in uno nuovo, con contenuto, misure e livelli. La copia nasce sempre come progetto normale, **mai come modello pubblicato**: ereditare la pubblicazione metterebbe in vetrina una copia che nessuno ha ancora guardato. **50 all'ora.** Un id che non è tuo risponde `404` e non `403`, perché dire «non è tuo» confermerebbe che quell'id esiste |
| `immaginia_inspect_project` | `projects:read` | restituisce pagine e oggetti in forma limitata |

### `idempotencyKey`: ritentare senza creare doppioni (7/8)

I tre strumenti che **creano** — `create_project`, `create_complete_project` e
`duplicate_project` — accettano un campo facoltativo `idempotencyKey`: un id
scelto da chi chiama.

**A che serve.** Se una risposta si perde — rete lenta, timeout, processo
riavviato — la libreria del client **rifà la chiamata**: è il comportamento
normale, non l'eccezione. Senza chiave nasce un secondo progetto identico.
Con la chiave, la seconda chiamata **non crea niente** e restituisce la
risposta della prima, con l'intestazione `X-Idempotent-Replay: true`.

Se due chiamate con la stessa chiave partono insieme, la seconda riceve
**`409 idempotency-in-progress`** con `Retry-After`: vuol dire «la sto
servendo adesso», e basta riprovare fra un attimo.

⚠️ **Vale la pena soprattutto su `create_complete_project`**, che carica gli
asset *prima* di scrivere il progetto: lì un ritentativo senza chiave non
duplica solo una riga, ricarica anche tutte le immagini — e lo spazio si paga.

⚠️ **`create_complete_project` restituisce `saltati`: va sempre letto.** Se un
livello non è stato disegnato compare lì. Tacere e consegnare un progetto con
dentro meno di quello che era stato chiesto è il modo in cui un assistente crede
di aver finito e invece ha lasciato un buco. La **miniatura** non viene generata
qui — disegnare richiede un canvas — e nasce alla prima apertura nell’editor.

I **font** sono un elenco chiuso (`FONT_AMMESSI` in
`src/features/mcp/progetto-completo.ts`), non testo libero: Inter, Space
Grotesk, Fraunces, JetBrains Mono, Playfair Display, Montserrat, Lora, Oswald,
Raleway, Poppins, Bebas Neue, Arial, Georgia, Times New Roman. Un nome fuori
elenco viene **rifiutato dallo schema**, e la ragione è che altrimenti il
browser ripiegherebbe su un font di sistema *in silenzio* e la grafica uscirebbe
diversa da come l’assistente l’aveva pensata.

### Dove finiscono i file, e cosa serve perché ci arrivino

Gli asset di `create_complete_project` **non** vengono incollati dentro il
progetto: il file va su **UploadThing** e nel documento resta un indirizzo. È una
scelta di costo, non di stile — un `data:` URI dentro il JSON viaggia per intero
a *ogni* apertura e a *ogni* salvataggio automatico, e il tetto sul `json` è
3 MB.

Dall'1/8/2026 (release 91) la libreria è **uploadthing v7**, e questo comporta
due cose che conviene sapere prima di vederle:

- **Serve `UPLOADTHING_TOKEN` nell'ambiente del server.** La v7 legge solo
  quella: `UPLOADTHING_SECRET`, la variabile della v6, non viene più guardata
  affatto. Si imposta su Vercel (ambiente *Production*).
- **I file nuovi stanno su `<app>.ufs.sh`**, quelli caricati prima restano su
  `utfs.io`. Entrambi i domini sono autorizzati in `next.config.mjs` e nella
  lista di `fit-box`.

> ⚠️ **Sono due token diversi, e confonderli fa perdere un pomeriggio.**
> `IMMAGINIA_API_TOKEN` (`img_pat_…`) è **tuo**, lo metti nella configurazione
> del client MCP e serve a farti riconoscere da Immaginia.
> `UPLOADTHING_TOKEN` è **del server**, sta su Vercel, e l'assistente non lo
> vede né lo deve vedere. Se manca, non è un problema del tuo token.

### Quando un caricamento non riesce

`upload-fallito` da solo non fa fare niente a nessuno. La risposta porta anche
una `causa`, leggibile a macchina, e un `dettaglio` che contiene il messaggio
vero del servizio — ripulito da qualunque cosa somigli a una chiave e tagliato
a 300 caratteri.

| `causa` | Cosa vuol dire | Cosa fare |
|---|---|---|
| `configurazione` | manca `UPLOADTHING_TOKEN`, o c'è solo quella vecchia | è una cosa da sistemare su Vercel, non nella chiamata |
| `credenziale` | il token c'è ma il servizio lo rifiuta | rigenerarlo nella dashboard UploadThing e rimetterlo su Vercel |
| `tipo` | il file non è accettato | cambiare formato: png, jpg, jpeg, webp, svg |
| `limite` | dimensione o quota superata | file più piccoli, o meno file per chiamata |
| `provider` | il servizio rifiuta l'operazione | **non riprovare uguale.** Se dice *«Unsupported operation»* la libreria è troppo vecchia per l'API: è successo davvero, ed è la ragione della release 91 |
| `rete` | non ci siamo arrivati | riprovare ha senso |

`configurazione` e `credenziale` rispondono **500**, le altre **502**: un 502 è
«il servizio a valle ha detto no», e usarlo per una chiave nostra sbagliata
manderebbe a incolpare UploadThing di un errore che non è suo.

⚠️ **Se un caricamento fallisce, il progetto non viene creato affatto.** Il file
sale *prima* della scrittura, apposta: un progetto che punta a un'immagine mai
caricata lascerebbe in bacheca una grafica rotta che nessuno sa perché è rotta,
e il difetto si scoprirebbe aprendola — cioè tardi.

### Command layer

| Strumento | Ambito | Cosa fa |
|---|---|---|
| `immaginia_apply_commands` | `commands:write` | accoda un lotto atomico di massimo 50 comandi |
| `immaginia_command_status` | `projects:read` | conferma se il lotto è stato salvato o è fallito |
| `immaginia_command_reference` | *nessuno* | descrive i nove comandi V1 supportati; risponde in locale, non chiama l’API |

Per applicare un lotto, il progetto deve essere aperto nell’editor web entro 30
minuti. L’editor reclama il lavoro con la sessione dell’utente, esegue il command
layer locale, attende la conferma dell’autosave e solo allora risponde `applied`.
Se un comando fallisce, l’intero lotto viene ripristinato.

### Ticket di assistenza

| Strumento | Ambito | Cosa fa |
|---|---|---|
| `immaginia_list_tickets` | `tickets:read` | elenca i ticket aperti (mai indirizzi email in chiaro) |
| `immaginia_read_ticket` | `tickets:read` | legge una conversazione |
| `immaginia_draft_ticket_reply` | `tickets:draft` | **scrive una bozza, non invia**. Riscrivere una bozza sostituisce la precedente |

### Utenti e moderazione

| Strumento | Ambito | Cosa fa |
|---|---|---|
| `immaginia_list_users` | `users:read` | elenca gli account **senza gli indirizzi email** |
| `immaginia_propose_moderation` | `moderation:propose` | **propone** di limitare o sospendere un account: scrive una riga «in attesa» e si ferma |
| `immaginia_propose_user_change` | `users:propose` | **propone** un cambio di ruolo o un avviso all’utente: idem |

## Ambiti dei token

**Nove**, definiti in `src/lib/api-token.ts`. Si assegnano al momento della
creazione e **non si possono allargare dopo**: un token porta per sempre gli
ambiti che aveva il giorno in cui è nato.

`projects:read` · `projects:write` · `assets:write` · `commands:write` ·
`tickets:read` · `tickets:draft` · `users:read` · `users:propose` ·
`moderation:propose`

⚠️ **I token emessi prima del 31 luglio 2026 non hanno `projects:write`**: se
`immaginia_create_project` o `immaginia_create_complete_project` rispondono
`insufficient_scope`, il token va rifatto — non è un difetto del server.

⚠️ **`assets:write` è nato il 7 agosto 2026, e si pretende SOLO quando ci sono
davvero delle immagini da caricare.** Non è una mezza misura: è l'unico modo di
introdurre un permesso nuovo senza spegnere i token già emessi. Chi crea
progetti *senza* immagini continua a lavorare con un token vecchio; chi ne
carica riceve `403 scope-mancante` con scritto che va rigenerato. Separato da
`projects:write` perché sono due poteri diversi — creare un foglio non costa
niente, caricare file occupa spazio che si paga.

Tre cose che **nessun ambito permette**, e non è una dimenticanza:

- **inviare** una risposta a un ticket: esiste `tickets:draft`, non esiste la
  rotta che manda. La decisione è «prepara, io confermo»;
- **applicare** una moderazione, un cambio di ruolo o un avviso: gli ambiti si
  chiamano `propose` e non `write` proprio perché il nome è la cosa che qualcuno
  legge fra sei mesi. Un token scrive una riga in attesa; l’approvazione passa
  dal pannello;
- **cancellare** un account o assegnare il ruolo superuser.

## OAuth 2.1 — collegarsi da ChatGPT (2 agosto 2026)

Il PAT resta il modo previsto per il server locale, per Claude, per Cursor e per
tutto ciò che ha un file di configurazione. Accanto, dal 2/8, c'è OAuth 2.1.

**Perché esiste.** La schermata «Crea app» di ChatGPT non ha un posto dove
incollare un PAT: offre OAuth, «nessuna autenticazione» o mista. Senza OAuth il
server remoto non era collegabile, punto — non «scomodo».

### Gli endpoint

| A che serve | Dove |
|---|---|
| Metadati della risorsa protetta | `/.well-known/oauth-protected-resource/mcp` (anche senza `/mcp` in coda) |
| Metadati dell'authorization server | `/.well-known/oauth-authorization-server` |
| Registrazione dinamica (RFC 7591) | `POST /api/oauth/register` |
| Pagina di consenso | `GET /oauth/authorize` |
| Scambio e rinnovo | `POST /api/oauth/token` |
| Revoca (RFC 7009) | `POST /api/oauth/revoke` |

La scoperta parte da un 401 su `/mcp`, che porta
`WWW-Authenticate: Bearer …, scope="…", resource_metadata="…"`. È il primo
anello: senza, un client conforme legge «401» e si ferma, e da fuori sembra un
server che non parla OAuth.

### Gli ambiti, che qui sono due e non otto

Un client OAuth può ottenere **solo** `projects:read` e `projects:write`. Non
`tickets:read`, non `users:read`, non `moderation:propose`: quelli restano ai
PAT, che li crea una persona sapendo cosa sta creando. Un client OAuth invece si
registra da solo, e quello che può *chiedere* da solo è l'unica cosa che conta.

Si può chiedere anche `offline_access`. **Non concede niente**: è il nome
convenzionale per «voglio poter continuare quando non sei davanti allo schermo»,
cioè un refresh token — che qui si emette comunque. Compare nei metadati
dell'authorization server (senza, la documentazione OpenAI dice che ChatGPT
perde l'accesso alla scadenza) e **non** in quelli della risorsa protetta (la
specifica MCP dice di non metterlo lì). I due elenchi sono diversi apposta.

Se un tool risponde `insufficient_scope` da ChatGPT, di solito è corretto: sono
i tool dei ticket, degli utenti e della moderazione, e via OAuth non si aprono.

### Che cosa protegge il flusso

- codice di autorizzazione monouso, un minuto di vita, consumato con una sola
  `UPDATE`: se torna una seconda volta, tutto ciò che è nato da quel codice
  viene revocato;
- PKCE `S256` obbligatorio — `plain` è rifiutato, non tollerato;
- redirect URI confrontata **carattere per carattere** con quelle registrate,
  senza normalizzazioni: nemmeno una barra finale in più;
- access token e refresh token conservati **solo** come SHA-256, come i PAT;
- rotazione del refresh token: se ricompare quello vecchio, si spegne tutta la
  famiglia;
- nessun token in un URL, in un log o in un messaggio d'errore. L'unico segreto
  che passa da una query è il codice di autorizzazione, che è dove il protocollo
  lo mette.

### Limiti dichiarati

- **Il preflight del browser non è servito.** `src/app/api/[[...route]]/route.ts`
  non esporta `OPTIONS`. Non tocca ChatGPT, che chiama il token endpoint dal
  proprio server; toccherebbe una registrazione dinamica fatta da dentro una
  pagina.
- **Non c'è CIMD** (Client ID Metadata Documents), che la revisione MCP
  2026-07-28 raccomanda al posto della registrazione dinamica — dichiarata
  «deprecated». Per questo i metadati **non** annunciano
  `client_id_metadata_document_supported`: annunciarlo manderebbe ChatGPT su una
  strada che qui finisce contro un muro, e il ripiego sulla registrazione
  dinamica non scatterebbe.
### La seconda metà: perché il pulsante compaia

La documentazione OpenAI chiede **due metà**, e senza entrambe la schermata di
collegamento non appare — senza nessun errore, il che la rende difficilissima da
diagnosticare. La prima sono i metadati di scoperta. La seconda, fatta il 2/8:

- ogni strumento dichiara `securitySchemes` dentro il proprio `_meta`;
- un errore 401 o 403 di un tool porta `_meta["mcp/www_authenticate"]` con la
  sfida **inoltrata dal server**, non riscritta nel bridge.

⚠️ **`securitySchemes` non è nella specifica MCP.** Verificato sugli schemi
ufficiali di tutte le revisioni: zero occorrenze. Esiste come proposta SEP-1488,
non recepita. È un'estensione proprietaria di ChatGPT — chi la cercherà nella
specifica fra sei mesi non la troverà.

⚠️ **E va in `_meta`, non accanto a `description`.** La documentazione OpenAI la
mostra come campo di primo livello, e il loro server di riferimento la emette in
entrambi i posti — ma quello è Python, dove Pydantic accetta i campi extra.
L'SDK TypeScript costruisce `tools/list` con un elenco **chiuso** di campi: un
campo di primo livello sconosciuto sparisce in silenzio. Misurato leggendo il
pacchetto, e poi misurato di nuovo sulla rotta vera.

**Cinque strumenti si dichiarano OAuth**, quelli che lavorano sui progetti. Gli
altri sette chiedono ambiti che OAuth non concede e **non dichiarano niente**:
annunciare `{"type":"oauth2","scopes":["tickets:read"]}` sarebbe onesto e
romperebbe tutto — ChatGPT chiederebbe quell'ambito e il nostro authorize
risponderebbe `invalid_scope`, uccidendo il giro prima della pagina di consenso.
Per la stessa ragione il 403 di quegli strumenti **non annuncia** l'ambito
mancante: dice che serve un token personale.

## Sicurezza e privacy

- il database conserva solo SHA-256 del PAT e un prefisso non sensibile;
- ogni token scade dopo 90 giorni, è revocabile e ha scope minimi;
- revocare un token annulla anche i suoi lotti pendenti o reclamati;
- tutte le query verificano proprietario, token e progetto;
- richieste e risultati hanno limiti di dimensione, frequenza e durata;
- immagini, data URL, sorgenti remote e JSON Fabric grezzo sono esclusi dal
  riepilogo destinato all’assistente;
- il server MCP non scrive il token su `stdout` o `stderr`;
- i lotti scadono dopo 30 minuti e i claim interrotti sono recuperabili fino a
  tre tentativi.
- token inattivi e lotti terminali vengono eliminati dopo 30 giorni; gli eventi
  sintetici di attività restano separati per l’audit del prodotto.

Il trasporto remoto usa un PAT a scadenza, revocabile e con scope minimi. OAuth
2.1 resta il passo successivo per distribuzione pubblica e consenso delegato;
il PAT remoto serve al collegamento privato del proprietario.

## Sviluppo e verifica

```bash
npm run test:mcp-contract   # contratto di sicurezza degli strumenti
npm run test:e2e:mcp        # il server risponde e dichiara i suoi strumenti
npx tsx --test e2e/test-mcp-remote.ts # endpoint HTTP, autenticazione e catalogo
npm run test:mcp-grafici    # grafici e QR disegnati davvero, riletti dai pixel
# con il server Next E2E attivo:
node e2e/test-mcp-bridge.mjs
```

La migrazione delle tabelle è `drizzle/0005_messy_salo.sql`; il bootstrap
idempotente serverless resta disponibile per il rollout automatico.

<!--
⚠️ QUESTO ELENCO NON SI SCRIVE PIU' A MANO SENZA RETE (1/8/2026).
Fino a oggi la sezione «Strumenti» ne dichiarava CINQUE su tredici, e fra i
mancanti c'era `immaginia_create_complete_project` — cioe' proprio quello che
serviva a chi leggeva questa pagina per sapere se esisteva. Nessun controllo la
guardava, e un documento che dice al futuro cosa esiste, quando resta indietro,
fa cancellare dalla coda lavori mai fatti o cercare altrove funzioni che ci sono
gia'.
Dall'1/8 `scripts/check-roadmap-consistency.mjs` DERIVA l'elenco dai
`server.registerTool(...)` di `scripts/immaginia-mcp.mjs` e pretende che ogni
nome compaia qui. Aggiungere uno strumento senza nominarlo in questa pagina
rende il gate rosso.
-->
