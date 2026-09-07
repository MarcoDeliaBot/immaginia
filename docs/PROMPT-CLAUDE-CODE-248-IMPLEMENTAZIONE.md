# VOCE 248 — LA CONDIVISIONE EDITABILE · lettera v2

**Per Claude Code (Opus 5), in background. Due rami, quattro tranche.**

| | ramo | cosa contiene | si fonde |
|---|---|---|---|
| **A** | `claude/tre-corse` | **la tranche 0**: le TRE corse sui soldi e sui permessi, curate insieme | **da solo, appena verde** |
| **B** | `claude/248-implementazione`, creato **dalla punta di A** | le tranche 1, 2, 3 | quando tutta la 248 e' verde |

**Perche' due rami e non uno.** Marco ha ordinato che le tre corse si curino **con la stessa mano, nella
stessa transazione, nella stessa sessione** — ed e' giusto: sono la stessa malattia e curarle in tre
momenti diversi e' il motivo per cui le abbiamo prese tre volte. Ma **la stessa mano non vuol dire lo stesso
ramo**: due delle tre corse (i premi della voce 289, lo sconto d'invito) **non c'entrano niente con la
condivisione** — vivono in `subscriptions.ts`. Se restano dentro il ramo della 248, **la cura del denaro
non puo' atterrare finche' tutta la 248 non e' verde**, cioe' resta ferma per giorni per aspettare una
funzione che non la riguarda. E' lo stesso errore per cui la regola dei contenuti Pro e' stata staccata
nella voce 293.

**Quindi: stessa sessione, stesso idioma, stessa testa — ma A si consegna e si fonde per conto suo, e B
nasce sopra.** Se la 248 si ferma per qualsiasi motivo, **i soldi sono gia' al sicuro.**

**Non fondere, non spingere su main.** Consegni i rami.
**Allegato obbligatorio:** `_REGOLE-CLAUDE-CODE.md` (le sei regole + le quattro righe di ricevuta).
**Da leggere prima di toccare qualsiasi cosa:** `docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md` (299 righe)
e `docs/AUDIT-248-ATTACCO-AL-DISEGNO.md` (ramo `claude/248-audit`, 29.421 B) — **il secondo contraddice
il primo in tre punti**, e dove si contraddicono vince l'audit, perché ha le misure.

---

## PERCHÉ QUESTA È LA v2, E COSA È CAMBIATO

La v1 esisteva ed è stata ritirata. **Tre cose la rendevano pericolosa**, e le dico perché una di queste
puoi ritrovartela in testa se hai letto la v1:

1. **Diceva che «la cura della voce 289 è in main». NON C'È.** Rimisurato stasera su `origin/main`: in
   `src/app/api/[[...route]]/subscriptions.ts` le parole `transaction`, `getDbTx` e `advisory_xact`
   compaiono **zero volte**, e il `catch` che ingoia la spesa non registrata è ancora lì. La 289 è stata
   **riprodotta** con una prova rossa, non curata. **Non andarla a cercare: perderesti ore e poi
   inventeresti un idioma tuo.** L'idioma vero è nominato qui sotto, e quello esiste.
2. **Autorizzava `--max-old-space-size=8192`.** Su questa macchina è aritmetica sbagliata: vedi la
   sezione «la macchina».
3. **Metteva la regola dei contenuti Pro nella stessa tranche.** È stata staccata: **voce 293**, ramo suo,
   dopo. Vedi «la finestra».

---

## LA MACCHINA — LEGGI PRIMA DI TUTTO

**Misurato il 2/9 a tarda sera, DOPO una pulizia fatta da Marco:**
RAM libera **12.624 MB** su 15.108 · swap **2.305/4.095 = 56%** · load 0,72 · **si può costruire**
(12.602 MB disponibili contro i ~2.000 che vuole una build).

Poche ore prima era: swap **100%**, RAM libera **1.454 MB**, e niente si poteva costruire. Cos'è cambiato:
c'erano **due banchi di prova finti dimenticati accesi** (`scripts/db-locale-finto.mjs`, porte **4499 e
4515**), su da giorni. Marco li ha spenti e **la swap è scesa da sola dal 93% al 56%**: era piena di
**residui**, non di lavoro. Le due porte sono ora libere e nessun `db-locale-finto` è vivo — verificato.

**Cosa vuol dire per te**: il cancello della swap **non è più chiuso**, e puoi lavorare. Marco farà comunque
`swapoff -a && swapon -a` per igiene, ma non è più bloccante.

**Cosa NON vuol dire**: che il tetto si può alzare.

> **L'heap resta quello di casa.** Non passi `--max-old-space-size`, né in un comando né in
> `NODE_OPTIONS`, né «solo per questa build». **Se un cancello muore per memoria, ti fermi e lo dichiari**
> con la firma dell'errore (`SIGSEGV`, `heap out of memory`, `Killed`) e la memoria al momento del crollo.
> **L'alzata di un tetto è una decisione di Marco, caso per caso.** Non è tua e non è mia.
> Con 12 GB liberi, una build che muore per memoria **non è un problema di tetto: è un difetto**, e vale
> la pena guardarlo invece di coprirlo.

E la lezione della voce 195, che qui vale: **si decide sulla FIRMA dell'errore, non sul codice d'uscita**.
`node --test` conta come *cancelled* una prova uccisa dal ciclo degli eventi: **`# fail` mente**. Fidati dei
nomi (`not ok`), mai del riepilogo.

**Misura la macchina all'inizio e alla fine, e incolla i due numeri in ricevuta.** Se la swap risale sopra
il 90%, **fermati e dillo**: e prima di dare la colpa alla macchina, **guarda se hai lasciato acceso
qualcosa tu** — è appena successo, per due volte, a due processi diversi.

## DOVE SI LAVORA, E LA BASE

Server Linux: `marco@192.168.1.104:/home/immaginia/workspace/immaginia`.
**MAI `C:/immaginia`**: quel clone è decine di commit indietro ed è la causa di cinque incarichi sprecati.

**La base si misura, non si pretende.** `main` si muove più volte al giorno — oggi si è mosso di 30 commit.
Prima di ogni altro comando:

```
git rev-parse --short=8 HEAD
git rev-parse --short=8 origin/main
git rev-list --left-right --count HEAD...origin/main
git status --porcelain
```

**Incolla i quattro esiti in ricevuta e procedi sulla base misurata, dichiarandola.** Non fermarti perché
non combacia con questa lettera: le lettere invecchiano in ore, e questa è la seconda versione in un giorno.
Il checkout condiviso lo usano altri: **worktree tuo**,
`git worktree add /home/immaginia/workspace/248-impl -b claude/248-implementazione`.

**Commit spinti sul tuo ramo a ogni tranche.** Fondere su main non è mai tuo: consegni il ramo.

---

# LA FINESTRA — la decisione di Marco del 2/9, ed è il vincolo che governa la tranche 0

La regola dei contenuti Pro («*gli elementi Pro restano Pro: un free non li modifica*») **è stata staccata
in una voce sua, la 293**, e arriverà dopo. Fra la fusione di queste tranche e la 293 ci sarebbe una
finestra in cui **un ospite free può modificare elementi Pro** — cioè il contrario esatto di quello che
Marco ha deciso.

**Marco ha scelto: si fonde, ma resta SPENTO.**

> **La condivisione modificabile nasce dietro un interruttore, e l'interruttore nasce spento.**
> Il codice entra in main e passa tutti i cancelli; la funzione **non è raggiungibile da nessun utente**
> finché non si accende. **L'accensione non è tua**: la fa Marco quando la voce 293 è verde.

Come lo costruisci — e qui la scelta conta, perché in questa casa c'è un precedente **negativo** da non
ripetere: il tetto AI è «costruito, fuso e spento» perché **nessuna rotta lo chiama**, e chi legge il
registro crede che sia acceso. Quello è un interruttore fantasma. **Il tuo dev'essere il contrario: un
interruttore vero, visibile, con un nome, che qualcuno può girare senza toccare il codice.**

- **Un solo punto di verità** (una costante/impostazione, non sparsa in dieci `if`), **sul server**.
- **Spento = la creazione di un link `editor` viene rifiutata dal server**, non nascosta nell'interfaccia.
  Un bottone nascosto non è un interruttore: è una speranza.
- **Nella ricevuta scrivi dov'è, come si accende, e cosa vede un utente a interruttore spento.**
- **Una prova che gira a interruttore spento** e verifica che la rotta rifiuti. È la prova che l'interruttore
  esiste davvero — senza, hai fatto come il tetto AI.

---

# TRANCHE 0 (ramo `claude/tre-corse`) — LE TRE CORSE, UNA CURA SOLA

**È la tranche più importante, va per prima, e da sola vale un ramo.** Non si costruisce la condivisione
sopra questa falla — e non si riaccendono i pagamenti sopra le altre due.

**Ordine di Marco del 2/9:** *«Le tre corse sui soldi sono la stessa identica malattia: si curano una volta
sola, con la stessa mano, nella stessa transazione, con una controprova per ognuna.»*

## LE TRE, IN QUEST'ORDINE

| # | dove | il difetto, misurato | quanto costa |
|---|---|---|---|
| **1** | `subscriptions.ts:246-268` legge → `:805-810` scrive | **Voce 289, i premi.** `statoPremi`→`mesiDisponibili`→`stripe.coupons.create` legge il saldo; `segnaSpeso` lo scrive **dopo un'altra richiesta HTTP e il viaggio dell'utente su Stripe**. La finestra non e' di millisecondi: e' **la vita della sessione di checkout, 24 ORE**. | **189,60 € a persona**, ripetibile per ogni cassa aperta |
| **2** | `subscriptions.ts:291` legge → `:779-780` scrive | **Lo sconto d'invito.** `scontiDelMese(uso.codice)` letto, `registraScontoInvito` scritto. Stessa forma. | denaro, non misurato |
| **3** | `collaboration.ts:711` legge → `:729` scrive | **I permessi della 248.** `projectRole`→`can` a :711-713, `db.insert(projectOps)` a :729: **diciotto righe in mezzo**, e in tutto il file `transaction` e `getDbTx` compaiono **ZERO volte**. | uno sconosciuto revocato scrive nel lavoro di un cliente, **e la riga resta** |

**L'ordine conta**: 1 e 2 stanno nello stesso file e si curano insieme; 3 è la fondazione del ramo B.
**Se finisci il tempo, quelle fatte devono essere COMPLETE** — prova rossa, cura, prova verde, controprova.
Meglio due chiuse bene che tre a metà.

## ⚠️ LA CURA DELLA 289 NON ESISTE — non andarla a cercare

Rimisurato stasera su `origin/main`: in `subscriptions.ts` le parole `transaction`, `getDbTx` e
`advisory_xact` compaiono **zero volte**, e il `catch` che ingoia la spesa non registrata (fa solo
`console.error("[premi] spesa NON registrata:")`) è ancora lì. La 289 è stata **riprodotta** con una prova
rossa (`tests/premi-corsa-289.mock-test.ts`, che esiste ed è utile), **mai curata**.

**Quel `catch` è parte della cura numero 1**: se la scrittura della spesa può fallire in silenzio dopo che
il buono è già partito, la transazione non serve a niente. **O tutto, o niente vuol dire anche questo.**

## Sulla numero 3, una cosa in più

Il disegno della 248 promette testualmente che «*le operazioni in transito sono respinte con il batch*».
**Oggi non è vero**, e la riga entra nel registro delle operazioni dove — per la lezione della voce 229 —
**resta**.

## L'idioma da imitare — questo esiste, l'ho verificato

`src/lib/server/contatti-store.ts`:
- **riga 301**: `scriviSottoIlTetto(` — la funzione
- **riga 432**: `scritta = await deps.scriviSottoIlTetto(` — come si usa
- **riga 492**: il commento che spiega **il perché** con `pg_advisory_xact_lock` — leggilo, in questo repo
  i commenti spiegano il perché e più volte il perché ha ribaltato la diagnosi
- e `getDbTx` da `src/db/drizzle-tx.ts`

La forma: **prendi il lucchetto, leggi, decidi, scrivi — tutto dentro la stessa transazione.** Il lucchetto
è per transazione, quindi si rilascia da solo.

## Cosa consegni

1. **UNA PROVA CHE FALLISCE PER OGNUNA DELLE TRE, PRIMA della cura.** Richieste **in parallelo** con
   `Promise.all`. Rossa prima. **Se è verde prima della cura, non stai provando il difetto — rifalla.**
   Questa è la parte più importante dell'intera tranche, ed è **tre volte**, non una.
   Per la numero 1 la prova rossa **esiste già**: `tests/premi-corsa-289.mock-test.ts` (si chiama
   `.mock-test.ts` apposta, perché `scripts/prove-unita.mjs:70` raccoglie ogni `.test.ts` e un rosso lì
   romperebbe `npm run check` a tutti — **rispetta quella scelta**). Verifica che sia ancora rossa e
   partì da lì.
   **Ti do già misurato dove NON appoggiarti:** `tests/collaborazione-simultanea-rotte.test.ts` **non
   contiene un solo `Promise.all`** — è tutta in fila. Si chiama «simultanea» e non prova niente di
   simultaneo. Puoi estenderla, ma **non fidarti del nome**.
2. **La cura, LO STESSO IDIOMA TRE VOLTE**: lettura e scrittura **dentro la stessa transazione**, col
   lucchetto. O tutto, o niente. **Se una delle tre non si lascia curare con lo stesso idioma, fermati e
   dillo**: vuol dire che non era la stessa malattia, e allora la diagnosi è mia ed è sbagliata.
3. **La prova verde dopo, e la controprova, PER OGNUNA**: togli la transazione → la prova parallela
   **ridiventa rossa** → rimettila. Una prova che non hai visto arrossire non è una prova.
   **E per la numero 1, il conto che il registro chiede**: dopo la cura, **quanti premi al massimo** può
   ottenere un utente? Il numero va in ricevuta.
4. **Il cancello del piano alla creazione del link editabile.** Misurato: in `collaboration.ts`
   `pianoPagante` e `pianoDiAffidabile` compaiono **zero volte**. Non è un filo da collegare: è una stanza
   da costruire.
   ⚠️ **Caveat da verificare dove la usi**: `pianoPagante` è **sincrona** e restituisce un `Piano`, non un
   booleano (`src/features/subscriptions/piani.ts:236`); `pianoDiAffidabile` è `async`
   (`src/lib/server/abbonamento.ts:320`). `pianoPagante(await pianoDiAffidabile(me))` come **espressione**
   è giusta, ma **dentro un `if` così com'è potrebbe essere sempre vera**. Guarda il tipo `Piano` prima di
   scrivere la condizione, e **scrivi in ricevuta com'è andata**: se ho sbagliato io, dillo.
5. **Il piano ricontrollato a ogni scrittura dell'ospite**, sul piano di `link.userId`, con la cache che il
   disegno già tollera.
6. **L'interruttore della finestra** (sopra), con la sua prova a interruttore spento.

## La domanda dell'allegato, per iscritto

> *Se questa cura fosse sbagliata, chi se ne accorgerebbe, e quando?*

Ti do già la misura che rende la domanda urgente: **la revoca di un link non è coperta da nessuna prova.**
`activeLink` è nominato in un solo file di prova, `tests/demo-policy.test.ts`, che verifica tutt'altro. Se
domani `isNull(projectShareLinks.revokedAt)` sparisse da `collaboration.ts:121`, **tutti i cancelli
resterebbero verdi** e lo scoprirebbe un cliente. **La tua prova deve chiudere questo buco.**

---

# TRANCHE 1 — il link editabile e l'ospite

- **`role = "editor"`**: la colonna `project_share_link.role` è `text` (verificato in quattro posti:
  `schema.ts:242`, `ensure-product-tables.ts:161`, `admin-migrations.ts:470`,
  `drizzle/0003_fancy_blue_marvel.sql:13`), nessun `CHECK`, nessun enum. **Nessuna migrazione**: si allarga
  solo la validazione zod nella rotta di creazione.
- **Rotte ospite** `/review/:token/ops` (POST e GET): solo se `link.role === "editor"`; **gettone
  rivalidato a OGNI richiesta** (`activeLink`, `collaboration.ts:114`; il progetto demo resta bloccato).
- **Attribuzione**: `ospite:<link id>:<sessione>`, **costruita dal server**, mai accettata dal client.
  La sessione nasce dal server, cookie `httpOnly` legato al percorso.
  ⚠️ **Il prefisso `ospite:` non collide con gli id utente perché quelli sono UUID generati da
  `crypto.randomUUID()` (`schema.ts:19-21`) — ma la colonna è `text`, non `uuid`: la non-collisione la
  tiene il generatore, non lo schema.** Se scrivi un controllo, scrivilo sul prefisso, non sulla forma.
- **Il link non scade** (decisione di Marco). La sicurezza diventa il pannello del proprietario: **lista
  dei link sempre visibile** (chi, quando, bottone «spegni»), e `activeLink` che riverifica ogni volta.
- **`lastUsedAt`** su `project_share_link`: colonna **additiva con default**, nello stile di
  `admin-migrations.ts`, **nessun backfill**. Serve perché senza di lei il pannello mostra una lista di
  nomi **senza un solo dato per decidere cosa spegnere**, e il proprietario non spegne niente. Con lei il
  pannello può dire «non usato da 3 mesi». **È l'unica migrazione prevista in tutto l'incarico, ed è
  reversibile: dichiarala e scrivi come si torna indietro.**
- **Nessun limite di persone** (decisione di Marco). ⚠️ **Ma non scriverlo come se un freno lo coprisse:**
  l'audit ha misurato che il rate-limit è per **link + IP** — dieci sconosciuti su dieci reti sono **dieci
  secchielli separati**. Non limita le persone: limita le reti. I freni veri che restano sono gli altri
  (200 op per lotto, 50 KB per valore, versioni automatiche, revoca a caldo).
- **La rotta di declassamento** (`PATCH` sul ruolo). Misurato: **oggi non esiste** — si crea (`:172`) e si
  revoca (`:283`), non si modifica. E «revoca e ricrea» **cambia il link a tutti**, che è esattamente ciò
  che la voce vieta in prima riga.

---

# TRANCHE 2 — la sorveglianza che si vede

- **Versione automatica di sicurezza** alla prima scrittura di ogni sessione ospite.
  ⚠️ **La tabella si chiama `project_version` — SINGOLARE** (`schema.ts:305`). `project_versions` al
  plurale **non compare in tutto `src/`**: un `grep` su quel nome esce vuoto e **sembra una conferma**.
  ⚠️ **`project_version.userId` è `NOT NULL`** e un ospite non ha id utente. **Decisione: ci scrivi la
  STESSA stringa dell'attribuzione, `ospite:<link>:<sessione>`** — un vocabolario solo, e la colonna è
  `text`, quindi nessuna migrazione. **Prima di scrivere, misura una cosa e riferiscila:** c'è qualcosa
  che collega `project_version.userId` a `users.id`? Se sì, per le righe degli ospiti quel collegamento
  **non trova nulla e non se ne lamenta** — ed è la forma di errore peggiore che esista.
- **Presenza col nome scelto dall'ospite** (2-80 caratteri) **solo nella presenza effimera**; nel registro
  permanente resta l'id tecnico.
- ⚠️ **DIFETTO DA CURARE QUI, trovato dall'audit:** `collaboration.ts:781-790` restituisce **`userId` e
  `nome` veri** di tutti i presenti. Con un ospite in ascolto, **uno sconosciuto impara l'id interno e il
  nome vero del proprietario**. Agli ospiti si mandano **solo i nomi visibili, mai gli identificativi
  interni**. Non è una decisione: è una falla, e si chiude.
- **Caricamenti dell'ospite** (decisione di Marco, che abroga il divieto A5 del disegno): i file vanno
  nello **spazio del proprietario**, consumano la **sua** quota, hanno un limite di peso per file, e
  muoiono col progetto.
  ⚠️ **Il pezzo che mancava: QUALI file.** Solo immagini, **lista bianca**, e **verificata sul server dal
  contenuto reale del file** (i primi byte / il tipo vero), **mai dall'estensione del nome né dal
  `Content-Type` che manda il client** — entrambi li sceglie chi carica. Un limite di megabyte copre il
  costo; non copre cosa c'è dentro.

---

# TRANCHE 3 — il collaudo a due sessioni

- **La prova a due sessioni esiste già**: `e2e/smoke-collab-due-sessioni.mjs`.
  ⚠️ **Ma l'audit ha misurato che ha un servitore finto** (lo dichiara alle sue righe 15-21). **Estenderla
  e basta significa collaudare la simulazione, non il prodotto.** Decidi con cognizione: se la estendi,
  **dichiara cosa stai davvero provando**; se serve una catena contro l'app vera, dillo e spiega perché.
- **La revoca a caldo**: con l'ospite che sta scrivendo **in quell'istante**, non fra due richieste
  tranquille.
- **La controprova avversaria**: un ospite revocato che continua a mandare scritture — **cosa riceve?**
  Il numero e il corpo della risposta vanno in ricevuta.
- **La prova a interruttore spento** (vedi «la finestra»).

---

## I CANCELLI, ALLA FINE DI OGNI TRANCHE

```
npm run typecheck
npm run lint
npm run test:i18n
npm run test:unit               # nessun rosso NUOVO
npm run test:budgets            # <- c'e' apposta: le rotte nuove pesano
npm run test:e2e:smoke
npm run test:roadmap-consistency
```

**Girali uno per uno, non in catena.** `npm run check` è una catena di 39 cancelli in `&&`: si ferma al
**primo** rosso e ti nasconde gli altri. Un censimento onesto si fa a cancelli separati.

Le prove che non sono tue (244, 277) **non si toccano**: se arrossiscono, **le nomini e vai avanti** — non
le aggiusti e non le disattivi. Il cancello del registro può arrossire su una **cifra derivata**: **quella
non la rigeneri**, la nomini. La rigenera il Cervello.

---

## DIVIETI

- **Nessun `--max-old-space-size`, nessun `NODE_OPTIONS` allargato**, per nessun motivo.
- **Nessun tetto alzato, nessun cancello saltato, nessuna attesa allungata.** Se è rosso, è rosso.
- **Nessuna migrazione oltre `lastUsedAt`**, che è additiva, con default, senza backfill, e dichiarata.
  **Se una cura ne richiede un'altra: arresto** (condizione 1).
- **Non costruire un secondo motore di collaborazione**: `collaboration.ts` è l'unico (verificato).
- **Niente AI per gli ospiti**: le rotte AI restano dietro il login.
- **Niente regola dei contenuti Pro**: è la voce 293, ramo suo, dopo. Se ti accorgi che una tranche la
  richiede per funzionare, **fermati e dillo** — significa che lo stacco era sbagliato, e lo stacco è mio.
- **Non toccare il registro** (`ROADMAP.md`, `docs/DOVE-SIAMO.md`, `docs/STATO.html`,
  `scripts/check-roadmap-consistency.mjs`, i testi pubblici): li scrive il Cervello alla fusione.
- **Non fondere, non spingere su main, non pubblicare.**

## CONDIZIONI DI ARRESTO

1. **Una cura richiede una migrazione che tocca dati esistenti** → arresto, consegna il piano. Il «nessuna
   migrazione» è la proprietà più preziosa di questa voce: è ciò che ti permette di tornare indietro senza
   cicatrici. **Non la si spende senza Marco.**
2. **Un cancello resta rosso dopo un `git reset`** → arresto: hai sporcato l'albero, e dirlo costa meno che
   nasconderlo.
3. **La swap risale sopra il 90%, o una build muore per memoria** → arresto e dichiarazione con la firma
   dell'errore e la memoria del momento. **Non alzare l'heap** (vedi «la macchina»). E controlla di non
   aver lasciato acceso un processo tuo: la macchina era ingolfata da due banchi finti dimenticati.
4. **Scopri una QUARTA corsa che tocca denaro o permessi**, oltre alle tre della tranche 0 → **elencala e
   non curarla qui**: è una voce sua, e la scrive il Cervello. Le tre conosciute le curi; una quarta la
   nomini.
5. **Una tranche supera le sei ore** → consegna quella e **dichiara dove hai tagliato**.

---

## LA RICEVUTA — a Marco, verbatim

La testa comune, **più** le quattro righe di `_REGOLE-CLAUDE-CODE.md` (cosa ho letto prima di decidere ·
i tre modi in cui proverei a romperlo · se questa cura fosse sbagliata chi se ne accorge e quando · le
domande che non ho deciso io), **più**:

| | |
|---|---|
| **la macchina all'inizio e alla fine** (swap, RAM libera) | |
| **la base misurata** (HEAD, origin/main, avanti/indietro, `status --porcelain`) | |
| **per ogni tranche**: cosa entra · lo sha del ramo · i cancelli col numero · le controprove | |
| **la prova parallela della tranche 0**: l'esito ROSSO prima, il VERDE dopo, e la controprova | |
| **l'interruttore della finestra**: dov'è, come si accende, cosa vede un utente a spento, la sua prova | |
| **il verdetto su `pianoPagante`** dentro un `if` — avevo ragione o no | |
| **il collegamento `project_version.userId` → `users.id`**: c'è o non c'è | |
| **la migrazione `lastUsedAt`** e come si torna indietro | |
| **cosa riceve un ospite revocato** che continua a scrivere: numero e corpo | |
| **le prove che ho estese e cosa provano DAVVERO** (il servitore finto della due-sessioni) | |
| **le fermate e le dichiarazioni**: ogni deviazione, **in cima, non in fondo** | |

**Una cosa sola in chiusura, e vale più del resto:** se devi deviare da una regola di questa lettera,
**dichiaralo in cima alla ricevuta.** L'ultimo esecutore l'ha fatto, e per questo il suo lavoro è stato
accettato invece che rifatto.
