# DISEGNO 248 — Condivisione editabile: la sicurezza prima del codice

**Stato: DISEGNO, nessuna riga di codice.** Scritto il 30/8 sul ramo
`claude/248-disegno`, da `origin/main` (`d05d800e`). La voce 248 apre la
scrittura a chi ha un link: questo documento decide *come* la si apre senza
farsi male, e cosa resta da decidere a Marco.

## Il principio che governa tutto

**Un ospite che scrive è una sorgente di operazioni in più, e non è fidato.**
La lezione delle voci 229/231 (una storia avvelenata ha cancellato per davvero
la pagina 1 di un progetto) dice che il registro delle operazioni è un canale
potente: chi ci scrive dentro può vincere fusioni future. Quindi ogni scelta
qui sotto risponde alla stessa domanda: *cosa può fare di peggio un ospite
ostile, e chi glielo impedisce?* La risposta buona sta **sempre sul server** —
il client dell'ospite è suo, non nostro.

Seconda regola: **imitare, non inventare.** Il progetto ha già i pezzi giusti:

| Pezzo esistente | Dove | Cosa ci insegna |
|---|---|---|
| `project_share_link` | `src/db/schema.ts` (~riga 237) | gettone casuale 32 byte base64url, in DB **solo lo sha256** (`tokenHash` unico), `role`, `expiresAt` (1–90 giorni, default 14), `revokedAt` **per singolo link** |
| `activeLink(token)` | `src/app/api/[[...route]]/collaboration.ts` (~riga 114) | il gettone si rivalida **a ogni richiesta**: hash + non revocato + non scaduto + non progetto demo. La revoca a caldo è già il pattern di casa |
| Rotte ospite `/review/:token` | `collaboration.ts` (~riga 517+) | ospite senza account, `guestName` scelto da lui (2–80 caratteri), rate-limit per `link.id`+IP, ruolo controllato sul server |
| Registro operazioni `/projects/:id/ops` | `collaboration.ts` (~riga 640+) | identità **alla fonte** (`autore` lo scrive il server, mai il corpo), permesso `can(ruolo,"edit")` alla fonte, id univoco (`ON CONFLICT DO NOTHING`), tetti: 200 op/batch, 50 KB/valore, 120 richieste/min |
| Matrice `can()` | `src/lib/project-workflow.ts` | ruoli `owner/approver/editor/commenter`; `editor` ha `view/comment/edit/submit` |
| Cancello del piano | `pianoDiAffidabile` + `pianoPagante()` (`src/lib/server/abbonamento.ts`, `features/subscriptions/piani.ts`) | **una sola fonte** per «paga davvero»; la storia di `haPro()` insegna a non crearne una seconda |
| Versioni | `projectVersions` + rotte in `collaboration.ts` | fotografie recuperabili del disegno, già con la rotta di ripristino |
| Link corti (voce 221) | `short-links.ts` | il corto reindirizza al lungo che porta il gettone: la revoca vive sul gettone, il corto non va toccato |

⚠️ **Niente crittografia nuova.** Il gettone editabile è lo stesso schema del
gettone di revisione e dei gettoni MCP: byte casuali, hash in tabella,
confronto sull'hash. Gli HMAC di `team-invite`/`verify-token`/`musica-libera`
servono a firmare *dati che viaggiano*; qui il dato non viaggia — sta in
tabella — e la firma non serve. Un gettone firmato ma senza riga in DB sarebbe
anzi **irrevocabile**, cioè il contrario del requisito.

---

## Domanda 1 — Il gettone di modifica, revocabile

### La scelta
**Un nuovo valore di ruolo, `editor`, nella tabella che c'è già.** Il gettone
editabile è una riga di `project_share_link` con `role = "editor"`: stesso
gettone casuale, stesso hash, stessa scadenza, stessa revoca. Cambiano solo:

- lo zod della rotta di creazione: `z.enum(["viewer","commenter","approver","editor"])`
  (la colonna è `text`, non serve migrazione);
- la creazione con `role: "editor"` passa dal **cancello Pro** (domanda 4);
- le rotte ospite nuove (`/review/:token/ops`, POST e GET) accettano solo
  `link.role === "editor"`.

### Revoca senza cambiare il link agli altri
È **già così per costruzione**: ogni link è una riga con il suo gettone e il
suo `revokedAt`. Revocare il link editabile di un cliente non tocca i link di
vista degli altri — sono righe diverse con gettoni diversi. Il vincolo della
voce è la ragione per cui la soluzione «un segreto per progetto» (sotto) è
scartata.

### Scadenza e rinnovo
- Scadenza **obbligatoria**, come oggi: 1–90 giorni. Per il ruolo `editor`
  propongo un default più corto di quello di revisione: **7 giorni** (contro
  14) — un permesso di scrittura non deve sopravvivere alla memoria di averlo
  dato. *(Il numero è da confermare con Marco, vedi «Non deciso».)*
- **Non si rinnova**: si crea un link nuovo. Rinnovare un gettone vecchio
  significa non sapere più chi ce l'ha; un link nuovo azzera la platea.
- **Scade mentre l'ospite scrive**: al giro di sondaggio successivo (≤3 s) il
  server risponde `404 expired`; il client passa a sola lettura, tiene la coda
  locale non spedita, e mostra il banner: «Il permesso di modifica è scaduto.
  Le modifiche non ancora inviate non sono state salvate — chiedi un nuovo
  link a chi ha condiviso il progetto.» Nessuna perdita silenziosa: si dice.

### Alternative scartate
| Alternativa | Perché no |
|---|---|
| Gettone firmato HMAC con scadenza dentro (stile `team-invite`) | irrevocabile senza una blacklist, cioè senza una tabella — che a quel punto è la tabella che abbiamo già. La revoca è IL requisito |
| Un segreto per progetto («chiave editabile del progetto») | revocarlo cambia il link a TUTTI: escluso testualmente dalla voce |
| Tabella nuova `project_edit_token` | duplicherebbe `project_share_link` colonna per colonna; due tabelle per lo stesso concetto è la storia di `haPro()` (due definizioni, e non lo sapeva nessuno) |
| Gettone senza scadenza, «tanto si revoca» | l'attacco «torna fra sei mesi» diventa reale: nessuno revoca ciò che ha dimenticato |

---

## Domanda 2 — L'attribuzione: chi ha cambiato cosa

### La scelta
Nel registro delle operazioni, l'ospite ha l'identità
**`ospite:<id del link>:<id di sessione>`**, costruita **dal server**:

- `<id del link>` è `project_share_link.id` (UUID): stabile, non falsificabile
  (deriva dal gettone verificato), e dice al proprietario *quale link* ha
  prodotto la modifica — che è ciò che serve per decidere *quale link
  revocare*;
- `<id di sessione>` è un suffisso casuale corto emesso dal server alla prima
  richiesta e conservato in un **cookie httpOnly** legato al percorso di
  condivisione. Serve a due cose: distinguere due ospiti che usano lo stesso
  link (l'attacco della chat di gruppo), e non rompere gli spareggi del nucleo
  di fusione — due sessioni con lo stesso `autore` e clock uguali sarebbero
  indistinguibili per il LWW.

L'`autore` lo scrive **solo il server**, come oggi per gli utenti veri: il
corpo della richiesta non può dichiararlo (è il cancello «identità alla
fonte» della voce 134, che non si sposta a valle).

### Il nome scelto dall'ospite
Come nella revisione (`guestName`), l'ospite sceglie un nome (2–80 caratteri).
Ma con una differenza deliberata, per la privacy:

- il nome vive **solo nella presenza** (`project_presence.nome`), che è
  effimera (finestra di 10 secondi): serve a mostrare «Giulia sta
  modificando» durante la sessione;
- nel **registro permanente** delle operazioni resta solo `ospite:<link>:<sessione>`.

**Perché è il minimo che serve:** il registro non si cancella (è la memoria
della convergenza), quindi un nome scritto lì è un dato personale archiviato a
tempo indeterminato di una persona senza account, che non può tornare a
chiederne la rimozione. L'id del gettone dà al proprietario tutto ciò che gli
serve operativamente (quale link, quale sessione, revoca mirata); il nome gli
serve solo *dal vivo*, e dal vivo c'è.

### Cosa vede il proprietario
- **Dal vivo**: nella barra presenze, «<nome> (ospite)».
- **Dopo**: nell'elenco dei link, quale link è editabile, quando è stato usato
  l'ultima volta *(colonna facoltativa, vedi «Database»)*; nelle versioni,
  le fotografie con l'etichetta «modificato tramite link condiviso». Se Marco
  vorrà il nome anche nella storia, è una scelta di prodotto da fare a occhi
  aperti (vedi «Non deciso»), non un default.

### Alternative scartate
| Alternativa | Perché no |
|---|---|
| Nessuna identità (autore = "ospite") | il proprietario non sa quale link revocare; due ospiti sono indistinguibili; gli spareggi del nucleo si rompono |
| Il nome dell'ospite come autore nel registro | falsificabile (lo digita lui), collide («Marco» ospite vs Marco vero), e archivia un dato personale per sempre |
| Account-ombra creato al volo | peso enorme (righe utente fantasma nel database, pulizia, GDPR) per zero benefici rispetto all'id di link |

---

## Domanda 3 — Il ritiro a caldo

### Dove il divieto conta: il server
La regola è già scritta in `activeLink()`: **ogni** richiesta dell'ospite
rivalida il gettone contro la tabella. Le rotte nuove
`/review/:token/ops` (POST e GET) fanno lo stesso:

1. Il proprietario preme «revoca» → `UPDATE project_share_link SET
   "revokedAt" = now()` su quella riga (rotta DELETE già esistente, ~riga 282).
2. La **prima richiesta successiva** dell'ospite — che sia la consegna di
   operazioni o il giro di lettura — trova `revokedAt` valorizzato e riceve
   `404 expired`. Niente cache del permesso, niente sessione lunga: il
   permesso vive esattamente una richiesta.
3. Un batch di operazioni respinto è respinto **per intero**: o il gettone è
   valido e le operazioni entrano tutte nel registro, o non ne entra nessuna.
   Niente accettazioni parziali da spiegare.

Questo è il punto che rende il ritiro vero: anche un ospite che ha **buttato
via il nostro client** e manda `curl` a mano trova lo stesso muro, perché il
muro non è nel client.

### Come lo sa il client (cortesia, non sicurezza)
Il sondaggio gira ogni 2,5 s. Al primo `404 expired`:
- `solaLettura = true`: il ramo «i gesti locali diventano operazioni» del
  giro (già condizionato a `!solaLettura` in `sondaggio-progetto.ts`) smette
  di produrre e spedire;
- banner: «Il permesso di modifica è stato ritirato: da qui in poi solo
  lettura.» — l'editor resta aperto in vista, senza ricaricare;
- la coda locale non spedita **non** si spedisce e non si finge salvata.

Tempo massimo tra revoca e stop effettivo percepito: **un giro di sondaggio,
≤3 secondi**. Tempo tra revoca e stop *reale* (server): zero richieste.

### Le modifiche già in volo
- **Consegnate prima della revoca** (riga già nel registro): restano. Sono
  storia legittima di quando il permesso c'era; strapparle dal registro è
  esattamente il tipo di manomissione retroattiva che la voce 229 insegna a
  temere (operazioni che spariscono = sessioni che divergono). Se il
  proprietario non le vuole, ha le **versioni** per tornare indietro.
- **In transito al momento della revoca** (POST partito, `revokedAt` scritto
  prima dell'INSERT): respinte con il batch. La coda locale dell'ospite le
  conserva, il banner dice che non sono state salvate.
- **Solo locali**: mai spedite, muoiono con la scheda.

---

## Domanda 4 — Il cancello del piano

### Dove vive: in due punti, entrambi sul server
1. **Alla creazione del link** (`POST /projects/:id/share-links` con
   `role: "editor"`): `pianoPagante(await pianoDiAffidabile(me))` — la fonte
   unica della voce sull'abbonamento, quella che ha sostituito `haPro()`.
   Niente piano pagante → `403` con il messaggio che invita al Pro. Il client
   può nascondere l'opzione, ma il no vero è questo.
2. **A ogni scrittura dell'ospite** (`POST /review/:token/ops`): si
   controlla il piano di **`link.userId`** (il proprietario che ha creato il
   link — la colonna c'è già). Il costo è una lettura in più per batch;
   se pesasse, una cache di 60 s è tollerabile: il cancello del piano non ha
   bisogno della precisione al secondo *(mentre `activeLink` sì — la revoca
   non si cacha)*.

### Se il proprietario smette di pagare con link editabili in giro
I link **degradano, non muoiono**: al primo controllo fallito l'ospite riceve
lo stesso trattamento della revoca (niente scrittura, `404`/`403`), ma la
riga del link resta intatta, senza `revokedAt`. Se il proprietario torna Pro,
i link ripartono da soli. Vista e revisione (ruoli non-editor) non c'entrano
col cancello e continuano a funzionare.

**Alternativa scartata:** revocare d'ufficio tutti i link editabili al
degrado del piano — distruttiva (il ripensamento del cliente cancellerebbe i
link per sempre) e inutile: il controllo a ogni scrittura ottiene lo stesso
effetto in modo reversibile. **Altra scartata:** controllare solo alla
creazione — regalerebbe fino a 90 giorni di funzione Pro a chi disdice il
giorno dopo, cioè esattamente il buco che «cancello Pro sul server» vuole
chiudere.

---

## Gli attacchi, e le difese

| # | Attacco | Difesa | Dove sta |
|---|---|---|---|
| A1 | **Il gettone gira su una chat di gruppo**: N sconosciuti col permesso di scrivere | Il danno è limitato, visibile e amputabile: rate-limit per `link.id`+IP (i tetti di oggi: 120 req/min, 200 op/batch, 50 KB/valore); sessioni distinte nell'attribuzione (`ospite:<link>:<sessione>`); presenza visibile al proprietario; **revoca di quel solo link**. Proposto inoltre un tetto di sessioni ospite attive per link (default suggerito: 5) — oltre, `429` con messaggio chiaro | server (rate-limit, tetto sessioni), UI proprietario (presenza, revoca) |
| A2 | **L'ospite torna fra sei mesi** col gettone conservato | Scadenza obbligatoria (max 90 giorni, default proposto 7 per gli editabili): il gettone è morto da mesi. `activeLink` controlla `expiresAt` a ogni richiesta | server |
| A3 | **Due ospiti scrivono insieme sulla stessa pagina** | Nessun meccanismo nuovo: è il caso per cui esiste il nucleo di fusione (voce 134) — LWW per campo con orologio, id operazione univoci, chiavi con la pagina dentro (voce 229). Gli id di sessione distinti tengono sani gli spareggi. Va **provato**, non ri-progettato: collaudo C7 | nucleo esistente |
| A4 | **Operazioni fuori dal client** (`curl` a mano, client modificato) | Il server non si fida del client di nessuno, ospite incluso: gettone rivalidato a ogni richiesta, `autore` scritto dal server, zod sulla forma, tetti su numero e peso, rate-limit. La **semantica** però non è validabile: un ospite autorizzato può legittimamente mandare `elimina` su tutto ciò che vede — vedi A4-bis | server |
| A4-bis | **L'ospite autorizzato ma ostile**: svuota il progetto con operazioni formalmente valide | Non si può impedire senza rompere la collaborazione (anche un editor di squadra può farlo). Si rende **reversibile e attribuito**: (1) **versione automatica di sicurezza** alla prima scrittura di ogni sessione ospite — usa `projectVersions` e la rotta di ripristino che c'è già; (2) attribuzione per link/sessione nel registro; (3) revoca a caldo. Il proprietario perde al massimo il lavoro *tra* la versione automatica e la revoca, mai il progetto | server (versione auto), UI (ripristina + revoca) |
| A5 | **L'ospite carica un'immagine: quota di chi?** | **In v1 l'ospite non carica asset, punto.** Le rotte di caricamento restano dietro `verifyAuth()`: l'ospite manipola ciò che c'è, aggiunge testi e forme, ma non consuma un byte dello storage del proprietario né un centesimo di UploadThing. Un `crea` di immagine con URL esterno non tocca comunque la nostra quota (il registro porta URL, non byte — tetto 50 KB/valore). Aprire i caricamenti ospite è una decisione di costo per Marco, con tetto per link se mai | server (le rotte di upload non cambiano: è la loro autenticazione di oggi a difenderci) |
| A6 | **Progetto cancellato mentre l'ospite modifica** | Come la revoca: le rotte ospite risolvono il progetto a ogni richiesta (già oggi `/review/:token` risponde `404` se il progetto non c'è); al primo giro dopo la cancellazione l'ospite riceve `404`, il client passa a «progetto non più disponibile». Nessun residuo: i link puntano a un id che non risolve più | server |
| A7 | **Il gettone nell'URL**: cronologia del browser, log, referrer | È il pattern già accettato per la revisione (`/review/:token`), e il rischio è mitigato da scadenza corta + revoca + hash in DB (un dump del database non rivela i gettoni). Da non peggiorare: il gettone non va mai scritto nei log del server né mandato a servizi terzi. Nota per il futuro, non per questa voce: spostare il gettone in un cookie di sessione dopo il primo accesso ridurrebbe l'esposizione | convenzione (già rispettata dalle rotte esistenti) |
| A8 | **Il link editabile sul progetto demo** | Già chiuso: `activeLink` tratta come scaduto ogni link che punta al demo (voce 105). Vale automaticamente anche per `role: "editor"` | server, già esistente |

---

## Cosa tocca il database — solo descritto

**Il nucleo non richiede alcuna migrazione.** È il risultato più bello del
disegno, e non è un caso: è il premio per aver imitato.

- `project_share_link.role` è `text`: il valore nuovo `"editor"` entra senza
  DDL. Cambia solo la validazione zod nella rotta di creazione.
- `project_ops.autore` è `text`: `ospite:<link>:<sessione>` è una stringa
  come un'altra. Il prefisso `ospite:` non può collidere con gli id utente
  (UUID), quindi distingue senza schema.
- `project_presence.userId` è `text` con chiave `(projectId, userId)`:
  l'id ospite ci sta; `nome` porta il nome scelto.
- La versione automatica di sicurezza usa `project_versions` così com'è.

**Facoltativo, se Marco vuole più sorveglianza** (una migrazione additiva,
non necessaria al collaudo):
- `project_share_link.lastUsedAt timestamp` — «questo link è vivo?» a colpo
  d'occhio nell'elenco;
- `project_share_link.usiTotali integer default 0` — quanta strada ha fatto.

Colonne additive con default: migrazione banale nello stile di
`admin-migrations.ts`, nessun backfill. **Non scritta in questo ramo.**

---

## Il piano di collaudo a due sessioni

Come da voce: «due sessioni (proprietario + ospite), revoca a caldo». Sessione
A = proprietario con piano pagante, browser normale. Sessione B = ospite,
finestra anonima, **nessun account**. La prova del ritiro va fatta anche
**fuori dal client** (C5b), perché il divieto che conta è quello del server.

| # | Chi | Cosa fa | Cosa dimostra |
|---|---|---|---|
| C1 | A | crea un progetto con 2 pagine e qualche oggetto; crea un link **editabile**; verifica che senza piano pagante la stessa creazione riceva `403` | il cancello Pro alla creazione |
| C2 | B | apre il link in finestra anonima: entra nell'**editor**, non nella vista di revisione; sceglie un nome | l'ingresso ospite |
| C3 | B → A | B sposta un oggetto e aggiunge un testo sulla pagina 1 | entro ~3 s A vede le modifiche; nella presenza di A compare «<nome> (ospite)» |
| C4 | A → B | A modifica a sua volta | la convergenza è nei due sensi |
| C5 | A, con B **a editor aperto e mano sul mouse** | A revoca il link. B, senza ricaricare, prova subito a spostare un oggetto | **il ritiro a caldo**: entro un giro (≤3 s) B vede il banner e passa a sola lettura; l'oggetto che B ha provato a spostare NON compare mai da A |
| C5b | collaudatore | rigioca il gettone di B **con una chiamata a mano** (`curl` sul POST delle operazioni) dopo la revoca | il server risponde `404`: il divieto non abita nel client |
| C6 | A | guarda le versioni: esiste la **versione automatica** creata alla prima scrittura di B; la ripristina | la rete di sicurezza contro l'ospite ostile (A4-bis) |
| C7 | B + C (seconda finestra anonima, stesso link) | scrivono **insieme sulla stessa pagina** | convergono senza doppioni né sparizioni (A3); nel registro le due sessioni hanno autori distinti |
| C8 | pannello | si toglie il piano pagante ad A (pannello piani); B prova a scrivere | il degrado a sola lettura senza revoca; ridando il piano, B riscrive (domanda 4) |
| C9 | A | cancella il progetto con B a editor aperto | B riceve «progetto non più disponibile» al giro successivo (A6) |

Esito misurabile, non a occhio: per C5/C5b/C8 la prova è la **risposta HTTP
del server** (404/403), non il banner — il banner è cortesia.

---

## Come si comportano gli altri — Canva, Google, Microsoft, Figma (2/9)

Marco ha chiesto: «gli altri come si comportano?». Comportamenti noti e stabili
del mercato (non uno studio commissionato): servono a dire che le scelte qui
sopra non sono state inventate nel vuoto — e a nominare i tre punti in cui
**siamo volutamente più severi** del mercato.

| | Modifica senza account? | Il link scade? | Limite di persone? | L'ospite carica file? | Il piano conta? |
|---|---|---|---|---|---|
| **Canva** | Sì (ma spinge a registrarsi) | No, finché non lo revoci | No | Sì, nella sessione | Il posto no — MA gli elementi Pro dentro il progetto restano CHIUSI e marchiati per il non pagante: il lucchetto segue il contenuto, non il link |
| **Google Docs** | **Sì** — «chiunque col link può modificare» | No (la scadenza esiste solo nei panni a pagamento) | No (fino a 100 editor) | **Sì** | Gratis per gli ospiti: è il loro imbuto |
| **Microsoft 365** | Sì | Sì, ma solo nei piani aziendali | No | Sì | Gratis per gli ospiti |
| **Figma** | **No** — per modificare serve un posto a pagamento | — | I posti SONO il prezzo (il modello più odiato del settore) | Con account | Sì, a persona |
| **Immaginia (voce 248)** | **Sì, senza account** | **Sì — 7 giorni di default, 90 al massimo** | **5 sessioni per link** | **No, in v1** | **Gli ospiti no; creare il link editabile è Pro; i tetti sulle risorse sì** |

I tre punti in cui siamo **più severi del mercato**, e perché è voluto:

1. **La scadenza** (nessuno dei grandi la fa di default): «un permesso di
   scrittura non deve sopravvivere alla memoria di averlo dato». Il
   proprietario può allungare fino a 90 giorni.
2. **Il tetto di 5 sessioni per link** (nessuno limita le persone): è il
   paracadute contro la «folla da chat», non contro i clienti legittimi.
3. **Niente caricamenti dell'ospite in v1** (Canva, Google e Microsoft li
   permettono): lo spazio lo paghiamo noi a consumo. Si aprirà quando un
   cliente lo chiederà per nome, con un tetto per link.

E il punto in cui siamo **più generosi**: gli ospiti non consumano AI né
pagano, e il modello «limita le risorse, non le persone» è l'opposto del
prezzo-a-persona di Figma — che è la cosa che gli utenti gli rinfacciano di più.

---

## Cosa NON ho deciso — serve una parola di Marco

0. **L'ospite e i contenuti Pro dentro il progetto (portata in casa da Canva, 2/9)**: su Canva, chi non paga apre un progetto condiviso e trova gli elementi Pro VISIBILI MA CHIUSI — non li modifica, e all'export escono con l'acquerello. Il lucchetto segue il CONTENUTO, non il link. Noi non abbiamo bandierine Pro sugli oggetti: un template Pro applicato diventa contenuto normale. Tre strade, costo diverso: **(a)** l'ospite modifica ed esporta tutto (semplice, ma il contenuto Pro esce gratis tramite il link); **(b)** l'ospite vede gli oggetti nati da template Pro CON LA CORONA e non li può muovere né esportare (serve una bandierina Pro per oggetto: macchinario nuovo); **(c)** l'export dell'ospite porta l'acquerello sui contenuti Pro (servono due immagini per oggetto: anche questo è macchinario). Le tre sono decisioni di ricavo e di prodotto, non tecnica difficile. **Nota che aiuta la strada (a)**: chi riceve il link editabile lo riceve dal cliente che paga — è una scelta sua consegnare il progetto a qualcuno.

## Cosa NON ho deciso — serve una parola di Marco

1. **Durata di default del link editabile**: propongo 7 giorni (la revisione
   ne ha 14). Il massimo resta 90.
2. **Tetto di sessioni ospite per link** (attacco A1): propongo 5 simultanee.
   Zero tetto = una chat di gruppo può portare una folla.
3. **Caricamenti dell'ospite**: in v1 vietati (A5). Se un giorno servono
   («il cliente trascina il suo logo»), la strada è: quota del proprietario
   con tetto per link — ma è una decisione di costo, non tecnica.
4. **Il nome dell'ospite nella storia permanente**: propongo di NO (solo
   presenza effimera; nel registro l'id del gettone). Se Marco vuole vedere
   «Giulia ha cambiato il titolo» anche a distanza di mesi, il nome va
   archiviato, e va detto nell'informativa.
5. **Le colonne di sorveglianza facoltative** (`lastUsedAt`, `usiTotali`):
   utili, non necessarie. Con o senza, il collaudo passa.
6. **Versione automatica di sicurezza**: propongo di SÌ, una per sessione
   ospite alla prima scrittura (A4-bis). Costo: una riga di versione in più
   per sessione. Se Marco la ritiene troppo, l'alternativa minima è una
   versione al giorno per progetto con ospiti attivi.
