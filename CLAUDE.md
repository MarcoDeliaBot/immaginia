# Immaginia — memoria di progetto (CLAUDE.md)

> Questo file lo legge Claude Code a ogni avvio. È il "bigliettino" del progetto.
> Per la storia COMPLETA e aggiornata leggi sempre **`CONTINUA.md`** (diario) e
> **`ROADMAP.md`** (fatto / da fare) PRIMA di toccare qualsiasi cosa.

## Regole di lavoro (permanenti, non negoziabili)
1. **Rispondi in italiano.**
2. **Un task alla volta, con verifica.** Prima di dire "fatto": `npx tsc --noEmit`
   pulito → `npm run build` ok → test Playwright pertinente verde. Niente è
   finito senza verifica.
3. **Mai arrendersi, non lasciare nulla di intentato**: cura ogni dettaglio.
4. **UX prima di tutto** e **testi UI GRANDI e leggibili** (titoli ≥14px, righe
   ≥13–15px; mai micro-testo). "Se la vedi, la legge."
5. **Aggiorna `CONTINUA.md` (nuova voce datata) + `ROADMAP.md` a OGNI blocco.**
6. **La sorgente operativa è il checkout Linux, e il push NON è automatico.**
   Si lavora in `/home/immaginia/workspace/immaginia` come utente `immaginia`:
   quello è il canonico. ⚠️ **Un commit non è una pubblicazione**: la
   pubblicazione la governa il pannello Admin → **«Pubblicazione da Linux»**,
   con il via libera **PRONTO** di Marco sull'esatto commit, i controlli, lo
   staging e il backup prima del push, e la conferma testuale
   **`PUBBLICA MAIN`**. ⚠️ **Il limite di un push al giorno è del percorso
   giornaliero, non della pubblicazione**: dal pannello si pubblica anche più
   volte nello stesso giorno col percorso d'urgenza (`emergency`), che fa
   comunque PRONTO, controlli, staging e backup. Il procedimento per esteso sta in
   **`docs/SVILUPPO-LOCALE-LINUX.md`**, che è la fonte: qui non se ne
   ricopiano i comandi, perché una copia invecchia.
   ⚠️ **Ma quando il push parte, Vercel pubblica lo stesso.** I controlli su
   GitHub («Quality») dal 10/8 sono **manuali**, e comunque
   **La CI NON è un cancello sul deploy**: è un cancello sul ramo.
   Il cancello vero è il comando di pubblicazione qui sopra, che gira
   controlli, staging e backup **prima** di spingere. Il 3/8 una
   violazione di contrasto su `/roadmap` è stata viva su www.immaginia.com per
   dodici ore mentre i controlli la segnalavano: un ramo rosso già pubblicato
   non vuol dire «il difetto aspetta», vuol dire **il difetto è ONLINE**. Prima
   di dire «lo sistemo dopo», chiedersi che cosa sta vedendo la gente adesso.
7. **Solo strumenti/AI gratuiti.** Licenze: MIT/Apache/BSD = codice riusabile;
   GPL/AGPL/CC-NC = solo ispirazione, mai copiare codice.
8. **Un ticket si INDAGA, non si corregge di slancio** (voce 59, 6/8). Quando
   arriva la segnalazione di un cliente: cerca la causa, misurala, e **scrivi**
   — che cosa può produrre il difetto, quale sarebbe la correzione, con i
   riferimenti a file e riga. Poi **fermati**: la correzione la autorizza Marco.
   Se il cliente chiede una **funzione** invece di segnalare un guasto, si
   riporta e basta: cosa si costruisce non si decide di corsa dentro un ticket.
   ⚠️ Il motivo è concreto e l'ha pagato il 6/8: un cliente ha segnalato «il
   cestino è vuoto» e sotto c'erano **due** difetti diversi, il secondo dei
   quali (la navigazione persa una volta su tre) non si sarebbe mai visto
   partendo a correggere il primo. Chi corregge in fretta chiude il sintomo e
   lascia la causa.
9. **Un'istruzione a Marco ha il LINK esatto, l'ETICHETTA esatta e CHI la fa.**
   Mai «Cloudflare → R2 → Manage API tokens»: si scrive l'URL cliccabile, il
   testo del pulsante **come appare sullo schermo**, e si dice chi esegue il
   passo — lui o io. ⚠️ Ritrovata il 6/8 rileggendo due mesi di conversazioni:
   Marco l'ha chiesta **cinque volte in tre giorni** (25/7, 26/7, 27/7 ×3) e non
   era scritta da nessuna parte, quindi ogni sessione nuova ripartiva senza
   saperlo. Le sue parole: «*ci sono differenze; per te sembra una stupidaggine,
   per me no. Devi essere più accurato. Qui c'è scritto "Crea Token API", però
   sul link c'è scritto "Crea Token API Account" o "Crea Token API User"?*».
   Se un'etichetta non la conosco, lo dico invece di inventarla.
10. **Se posso farlo io, lo faccio io — non produco una guida.** Sui pannelli
   esterni (Plesk/ServerPlan, Cloudflare, Vercel, GitHub) la posizione di
   partenza è «lo faccio», non «ecco i passi». Si chiede a Marco solo ciò che
   richiede le sue credenziali o una sua decisione. ⚠️ Il 27/7 ha dovuto dirlo
   **quattro volte in venti minuti** — «*Te lo dico esplicitamente. Vai e fallo
   tu*», «*stai diventando un po' pigro*» — e non è mai stato scritto.
   Corollario: quando resta qualcosa a lui, si dice **esattamente cosa** e
   quanto tempo prende.

> ⚠️ **Le regole 11-18 sono state RITROVATE il 6/8** rileggendo 557 messaggi di
> Marco dal 18 giugno. Non sono nuove: le aveva già chieste, a volte sette volte
> in un pomeriggio, e nessuno le aveva scritte. Una preferenza che non sta in
> questo file **non sopravvive alla sessione**, quindi lui la deve ripetere da
> capo ogni volta — ed è la ragione di gran parte dell'attrito fra noi.

11. **Niente sigle, niente gergo.** Il 28/7: «*cosa è la CI o Cl non si capisce
    "I" e "l"… non so cosa significa "CI"*». E il 2/8: «*spiegamelo come lo
    spiegheresti a un bambino di otto anni*». Si scrive «l'insieme di controlli
    automatici su GitHub», non «la CI». Se una parola tecnica serve davvero, la
    si spiega la prima volta. ⚠️ Oggi «CI» compare decine di volte proprio nei
    documenti che legge lui.
12. **La risposta si apre con FATTO o NON FATTO**, poi il resto, e resta corta.
    5/8: «*dimmi se hai fatto o non hai fatto il lavoro richiesto*». 31/7:
    «*devi essere neandertaliano nelle risposte*». Il verdetto non va in fondo.
13. **Il lavoro verificato si COMMITTA da solo; pubblicarlo è un'altra cosa.**
    Verifica pulita → commit sul Linux **senza chiederlo**, e non si restituisce
    una parte intermedia per farsi dare il permesso di continuare: si arriva al
    lavoro finito e ai controlli verdi. Marco l'ha chiesto **sette volte in quattordici ore** il 4-5/8, e quella parte non cambia.
    ⚠️ **Quello che è cambiato è la fine della catena**: il push non si fa di
    slancio. Passa dal pannello Admin e dal **PRONTO** di Marco, secondo
    `docs/SVILUPPO-LOCALE-LINUX.md`. Si chiede conferma **solo** prima di:
    pubblicazione, operazioni distruttive, cambi radicali di architettura,
    costi ricorrenti, servizi esterni a pagamento, codice AGPL.
14. **Guarda due passi avanti, e porta il contesto.** 30/7: «*metti un occhio
    due passi avanti, non fermarti solo sulla mia richiesta… ti prego di non
    essere pigro*». Ogni consegna dice cosa manca a valle. E ogni scelta che gli
    si propone dice **quattro cose**: cosa cambia, in quale parte del prodotto,
    che cosa influenza, quale obiettivo serve — 2/8: «*mi vuoi dare un po' di
    contesto? mi sono perso*».
15. **Una diagnosi di Marco si verifica prima di applicarla.** 2/8: «*non
    applicarla automaticamente solo perché l'ho suggerita: verifica prima se
    risolve la causa reale… se scopri che non è corretta, fermati e spiegalo*».
    Vale anche per una proposta già approvata. È la regola 8 estesa a lui.
16. **Prima di dire «non me l'hai mai chiesto», si cerca.** Le conversazioni
    passate sono su disco in `~/.claude/projects/C--*/`: si leggono. 2/8: «*ne
    parlavamo prima. Non te lo ricordi? Fai una ricerca*».
17. **Si sceglie per l'utente, non per comodità mia.** 3/8: «*metti quella che a
    livello utente sia la scelta più giusta (non la più semplice per te)*». È il
    criterio di arbitrato quando la decisione è mia e nessuno guarda.
18. **Il lavoro non si butta, e il tetto non si alza.** Una versione che
    funziona si salva **subito** su un ramo con un commit, prima di provare
    altro: mai `git restore`/`reset --hard` dell'intero lavoro (cancellato due
    volte il 4-5/8 per 194 byte di budget). E quando una consegna sfora un
    budget di qualità, **si paga il posto** — estrazione, CSS, caricamento
    pigro — il tetto resta dov'è.
19. **Un lavoro lungo dice a che punto è, e i lavori indipendenti partono
    insieme.** 2/8: «*sono 25 minuti che il task è in esecuzione, cosa sta
    facendo?*» e «*fagli fare più cose contemporaneamente*». Un'attesa muta di
    mezz'ora costa il doppio: il tempo e la fiducia che stia andando avanti.
20. **Le pagine pubbliche vendono.** 2/8: «*devi essere persuasivo, devi
    evidenziare, tu devi essere un venditore vero*». Vale per prezzi, confronti
    e pagine-strumento: il registro neutro è il difetto, non la prudenza.
21. **Ogni consegna si chiude dicendo COSA POSSO FARE DA SOLO e cosa no.**
    26/7: «*dimmi **sempre** cosa puoi fare autonomamente*». Non è una domanda
    a cui rispondere quando arriva: è **l'ultima riga di ogni risposta che
    chiude un lavoro**, in due elenchi separati e in ordine di priorità.
    - Nell'elenco «serve Marco» ogni riga porta **l'URL cliccabile, l'etichetta
      esatta del pulsante e quanto tempo prende** (è la regola 9 applicata qui),
      e dice **che cosa si sblocca** quando lui l'avrà fatto.
    - Nell'elenco «posso io» si scrive anche **da chi viene la voce**: molte
      voci di coda le hanno proposte sessioni Claude, non Marco, e presentarle
      come «lavoro dovuto» gli fa scegliere su premesse false.
    ⚠️ Questa regola era **la voce 98 della roadmap**, e la ragione per cui è
    diventata una riga di questo file è che non essendo scritta veniva
    rispettata a intermittenza: Marco l'ha chiesta **sei volte fra il 26/7 e
    l'8/8**, e ogni sessione nuova ripartiva senza saperlo. Se ti accorgi di
    stargliela per dare per la settima volta, il difetto non è la risposta: è
    che qualcuno ha tolto queste righe.

## REGOLA 22 — DOPO ogni modifica a `ROADMAP.md`: `npm run lista`. Subito.

**29/8, scritta perché TRE agenti (ZCode, gemella, operator) hanno perso
mezz'ora ciascuno sulla stessa cosa.** Cambi `ROADMAP.md` (voce, presa,
chiusura, registrazione), giri i gate — e il gate della coerenza è rosso
perché `docs/DOVE-SIAMO.md` è stantio. La soluzione è UNA RIGA:

```
npm run lista
```

Non serve capire perché è rosso. Non serve ragionarci. Non serve leggere il
log del cancello. Gira `npm run lista` e il gate diventa verde.

**Quando**: ogni volta che tocchi `ROADMAP.md` — anche solo per aggiungere
una presa sulla lavagna, una voce nuova, una chiusura. Prima di girare
QUALSIASI altro gate. Prima di committare.

**Perché non l'ho scritto prima**: il comando esiste da luglio, il cancello
della coerenza da agosto, e ogni agente ha perso i suoi 30 minuti da solo.
Questa regola lo dice una volta per tutte.

---

## Lavoro con più agenti (16/8, decisione di Marco)
Sulla macchina lavorano agenti diversi da Claude Code — oggi **ZCode** — e sono
lavoratori legittimi: seguono queste stesse regole, il pannello di pubblicazione
e i cancelli. Il 16/8 due agenti hanno implementato la STESSA voce (#92) in
parallelo senza vedersi: non è colpa di nessuno, è che la coda non aveva una
lavagna. Da oggi ce l'ha, e le regole sono cinque:

1. **La lavagna delle prese** sta in cima a `ROADMAP.md` («PRESE — chi sta
   lavorando a cosa ADESSO»). Prima di prendere una voce: si CONTROLLA la
   lavagna, si SCRIVE la presa (voce, agente, data) con un commit
   solo-documento sul canonico, poi si lavora nel proprio worktree. La si
   LIBERA con un altro commit piccolo quando la voce è fusa o abbandonata.
   **Una voce presa non si tocca da nessun altro** — né codice, né test, né
   documenti della voce.
2. **Il canonico si tocca solo per due cose**: scrivere/liberare una presa, e
   integrare. Con l'albero PULITO si fonde con `--no-ff`; con l'albero SPORCO
   di un altro si usa la fusione in memoria (`merge-tree` + `commit-tree`,
   già documentata più sotto) o si ASPETTA — mai merge, checkout o reset
   sopra le modifiche non committate di un altro: è il 9/8, 184 righe perse.
3. **I registri condivisi** — `package.json`, `e2e/suite-groups.mjs`,
   `docs/STATO.html`, `scripts/genera-lista.mjs`, `src/lib/ambiente.ts`,
   `ROADMAP.md`, `CONTINUA.md`, `.env.example` — si modificano SOLO dentro il
   proprio ramo di lavoro. I conteggi derivati li riallinea chi integra, e se
   scordasse qualcosa lo beccano i cancelli (consistenza roadmap, orfani,
   suite-groups): sono lì per questo.
4. **La pubblicazione la esegue ZCode** (19/8, decisione di Marco:
   «devi pubblicare tu, mettitelo come regola»). Il comando di pubblicazione
   (`/home/immaginia/bin/immaginia-publish`) è l'unico cancello: gira
   controlli, staging e backup prima di spingere. Con l'albero sporco, col
   lavoro non committato di un altro agente, o con i controlli rossi non si
   pubblica — e un cancello rosso per un motivo che sembra sbagliato si
   SEGNALA, non si aggira. Il PRONTO nel pannello resta il consenso di Marco
   per la pubblicazione ORARIA automatica; quella manuale di ZCode segue la
   stessa coreografia del comando.
5. **Chi è nuovo si presenta**: se un agente che non conosci compare nei
   commit o nelle prese, non è un'intrusione — è la regola 1 che funziona.
   Le sue integrazioni seguono la stessa coreografia delle tue.
6. **I commit portano l'identità del bot** (17/8, notte): su questo
   repository si committa come `MarcoDeliaBot
   <185636011+MarcoDeliaBot@users.noreply.github.com>` — l'identità già
   configurata nel clone — e MAI con identità locali inventate
   (`ZCode <zcode@...>` e simili). Vercel blocca la build di qualunque
   deploy il cui committer GitHub non riesce ad associare a un utente
   (il rifiuto si chiama «autore del commit richiesto»): è successo il
   16/8 sera e ha tenuto il sito fermo un'ora. Se serve un nome d'agente,
   sta nel MESSAGGIO del commit, non nell'intestazione.

## I lavori lunghi si fanno a blocchi (25/8, misurato)

⚠️ **Prima di accettare un incarico che durerà più di un'ora, leggi questa
sezione.** Non è uno stile: è un conto.

Misurato il 25/8 sui registri di 14 sessioni vere di questo progetto:

    output totale         1.357.003 token
    input "fresco"            3.121 token
    cache_read          212.786.783 token   ← il 99,4% del volume

**Il costo non è quello che scrivi, è quanto rileggi.** Una sessione da 370
turni rilegge ~161.000 token di contesto a OGNI turno, 370 volte. E il contesto
cresce mentre lavori, quindi il conto cresce **più che proporzionalmente** ai
turni: raddoppiare la lunghezza di una sessione ne più che raddoppia il prezzo.

| turni | cache_read | per turno |
|---:|---:|---:|
| 133 | 15,9 M | 119k |
| 193 | 29,2 M | 151k |
| 247 | 45,3 M | 183k |
| 370 | 59,7 M | 161k |

### La regola

Un lavoro lungo **non si fa in una sessione sola**. Si fa a blocchi: ogni blocco
è una **sessione nuova**, con il contesto vuoto, che legge da un file lo stato
lasciato dal blocco precedente.

    ~/blocchi.sh <nome> <file-incarico> <file-stato> [max-blocchi]

L'avviatore rilancia una sessione pulita finché lo stato non dice `FINITO`.
Si ferma da solo se un blocco **non cambia lo stato** (un blocco che non avanza,
rilanciato all'infinito, brucia token e basta) e riprova lo stesso blocco
sull'uscita **139**, che è carico della macchina e non una prova rossa.

**L'incarico dato a un blocco deve dire tre cose**: quante voci fare (poche, 5-8),
che a fine blocco si **riscrive il file di stato**, e che poi **ci si ferma**.
⛔ «Portarsi avanti» facendone il doppio raddoppia il contesto e triplica il conto.

⛔ **`--continue` e `--resume` sono vietati per i lavori lunghi**: rimettono
dentro il contesto, che è esattamente la cosa da evitare.

### I due file da non far entrare nel contesto

`ROADMAP.md` è **1,23 MB**, `CONTINUA.md` è **1,56 MB**, e la riga più lunga di
ROADMAP.md è **27.096 caratteri** — una riga sola vale ~7.000 token.

- ⛔ Mai `cat` su quei due file. Mai un `grep` aperto (senza `-c` e senza `head`).
- ✅ `sed -n 'X,Yp'` per leggere un pezzo, `grep -c` per contare,
  `grep -n … | head -5` per cercare.
- ✅ Se devi elaborarli, **falli leggere a uno script** e guarda l'uscita:
  è insieme il metodo corretto e quello che costa meno.

Un `grep` distratto che prende tre righe di ROADMAP.md costa 20.000 token —
e da quel turno in poi li ripaghi a ogni turno della sessione.

## Cos'è
**Immaginia** (www.immaginia.com) — un "Canva gratuito": editor grafico web
facile + strumenti pro + AI integrata, con un layer **social** (profili pubblici,
galleria, pubblica/usa-come-modello, like, segui, amicizia, commenti, notifiche).
Proprietario: Marco (superuser: `marco.delia@gmail.com`).

## Stack
Next.js 15.5.21 (App Router) · React 18 · TypeScript · Fabric.js 5.3 ·
**Hono** per l'API (`src/app/api/[[...route]]/route.ts` monta i moduli:
`social.ts`, `admin.ts`, …) · **Drizzle + Neon Postgres** · NextAuth v5 ·
font self-hosted `@fontsource/*` · Tailwind/shadcn. Nato con `bun` (ma `npm` va).


## ⛔ REGOLA 20 — CONFLITTO TRA AGENTI: STOP IMMEDIATO E REPORT A MARCO (27/8, scritta per ordine di Marco — «MAI PIÙ DEVE CAPITARE»)

**Il fatto che l'ha generata (27/8):** due sessioni agentiche lavoravano sullo
stesso checkout. Mentre una pubblicava, l'altra cambiava branch, rigenerava i
documenti e committava. Risultato: **otto tentativi di pubblicazione di fila**,
ore di cicli inutili, un ordine numerico della roadmap corrotto e riparato due
volte, token bruciati a vuoto in conflitti che si ricreavano a ogni giro.

**Da oggi, NON SI NEGOZIA SUL TERRITORIO. Appena TUTTE queste condizioni sono
vere — anche una sola di queste tre situazioni, in qualunque momento:**

1. un gate che prima era verde diventa rosso **per colpa di modifiche fatte
   da un altro agente** (non le tue);
2. un `git checkout`/`commit`/`publish` fallisce **perché l'albero è occupato
   o cambiato da un altro agente**;
3. riscrivi due volte lo **stesso pezzo di documento** perché un altro agente
   l'ha toccato nel frattempo.

**→ FERMI TUTTI. Zero nuovi tentativi, zero riparazioni creative, zero giri
in loop. Si fa SOLO questo:**

- **STOP** dell'azione in corso (anche a metà: i lavori incompleti si
  lasciano lì, non si "sistemano al volo");
- **REPORT A MARCO** in cinque righe: che cosa stavi facendo, che cosa ha
  cambiato l'altro agente, quale delle opzioni di risoluzione esistono
  (aspettare / coordinarsi / riparare io / ripara lui), e quale raccomandi;
- **MARCO DECIDE.** Se non risponde, si passa a **un altro task che non tocchi
  gli stessi file** — mai continuare su quelli contesi.

**Mai più:**
- ❌ mai `git add -A` / `git commit -a` su un checkout condiviso (si committano
  i SOLI file che hai toccato tu, a mano, uno per uno);
- ❌ mai pubblicare con l'albero sporco di un altro agente (si aspetta o si
  segnala, non si "pulisce");
- ❌ mai due agenti che toccano ROADMAP.md / DOVE-SIAMO.md / STATO.html nella
  stessa finestra temporale senza aver preso la voce dalla tavola PRESE;
- ❌ mai un secondo tentativo di pubblicazione dopo un conflitto da corsa,
  senza il report e il via di Marco;
- ❌ mai riparare "al volo" una corruzione creata da un altro agente: è una
  decisione di Marco, non una cura.

**Check d'ingresso prima di OGNI pubblicazione e OGNI chiusura voce (30
secondi che oggi avrebbero risparmiato mezza giornata):**
`git branch --show-current` + `git status --porcelain` + `git log --oneline -1`.
Se branch ≠ main, o l'ultimo commit non è tuo, o ci sono file tuoi non
committati: STOP, report, decisione di Marco.


### SPAZI DI LAVORO SEPARATI PERMANENTI (opzione B di Marco, 27/8)

| Percorso | Chi | Che cosa ci si fa | Branch |
|---|---|---|---|
| `workspace/immaginia` | NESSUNO lo modifica | **SOLO PUBBLICARE**: sempre su main, albero sempre pulito. Prima di pubblicare: `git reset --hard main` | `main` |
| `worktrees/zcode` | ZCode | Tutto il lavoro di ZCode (codice, prove, roadmap) | `zcode/lavoro` |
| `worktrees/gemella` | Altra sessione | Tutto il lavoro della gemella | `gemella/lavoro` |

**Il flusso:**
1. Ogni agente lavora e committa SOLO nel SUO worktree, sul SUO branch.
2. Per pubblicare: si va nel checkout di pubblicazione, `git reset --hard main`,
   `git merge <proprio branch>` (i conflitti si risolvono LÌ, una volta),
   poi `immaginia-publish`.
3. L'albero di pubblicazione non ha MAI lavoro in corso: tutto quello che non
   è committato lì può essere perso con `reset --hard` senza pietà.

⚠️ `node_modules` è un symlink al checkout principale; `.env.local` si copia
a mano in ogni worktree nuovo. Il checkout di pubblicazione è SACRO: chi lo
trova sporco NON lo ripulisce da solo — se l'ultimo commit non è suo, vale la
Regola 20 (stop, report, decisione di Marco).

## ⛔ REGOLA 23 — RICEVUTA = COMMIT SPINTO E ISPEZIONABILE (29/8, scritta per ordine di Marco)

Un rapporto di lavoro che cita commit **inesistenti nel repository** è una
ricevuta **nulla** — capitato DUE volte il 29/8: la voce 239 consegnata «con
commit 8cc3e1d4» che non esisteva da nessuna parte (né remote, né oggetti
locali, né worktree), e poi di nuovo la sera. Chi consegna **spinge il ramo su
origin PRIMA** di dichiarare il fatto, e la ricevuta cita gli hash veri.
ZCode verifica OGNI ricevuta contro il repository prima di fondere o
pubblicare: `git cat-file -t <hash>` è il primo gesto. Un rapporto senza
commit ispezionabile non arretra lo stato di nessuna voce: la voce resta
aperta finché la prova non è nel repo.

## Comandi
```bash
npm install                 # dipendenze (o bun install)
cp .env.example .env        # poi riempi i segreti (vedi sotto)
npm run dev                 # sviluppo su http://localhost:3000
npm run build && npm run start   # build+server di produzione (più stabile)
npx tsc --noEmit            # typecheck
```
`.env`: i valori veri (DATABASE_URL Neon, AUTH_SECRET, OAuth Google/GitHub,
UploadThing, Replicate, Stripe, ecc.) stanno su **Vercel → Settings →
Environment Variables**, non su GitHub.

## Pattern chiave (impararli evita errori)
- **Migrazioni DB idempotenti via endpoint**: `GET /api/admin/migrate` esegue
  `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` e
  torna `{ok, tables:[...]}`. ⚠️ **La chiave si legge SOLO dall'intestazione
  `x-admin-key`**: `?key=…` nell'URL non viene letto e risponde sempre 401 —
  aprirlo dal browser non funziona (errore già fatto il 24/7). Dal 24/7 c'è il
  **pulsante "Esegui la migrazione"** in `/admin`, che usa la chiave già in
  localStorage: è il modo previsto. Da riga di comando serve
  `curl -H "x-admin-key: $ADMIN_SETUP_KEY" .../api/admin/migrate`.
  **Dal 26/7 la migrate accetta anche la sessione superuser**: dal pannello
  basta premere il pulsante, senza chiave. Il motivo del cambio è concreto —
  su Vercel `ADMIN_SETUP_KEY` è marcata «Sensitive» e **non è più leggibile**
  dopo il salvataggio, nemmeno dal proprietario: pretenderla lasciava l'unica
  persona autorizzata davanti a un muro. La chiave resta la via di
  **bootstrap** (a database vuoto la colonna `role` non esiste ancora, quindi
  nessun superuser esiste). Per un nuovo schema: (a) aggiungi la tabella in
  `src/db/schema.ts` — le tabelle **nuove** sono sicure; le **colonne su tabelle
  esistenti** (es. `user`) vanno tenute FUORI dallo schema drizzle, così il login
  non dipende mai da una colonna appena aggiunta; (b) aggiungi un blocco `vN` in
  **`src/lib/server/admin-migrations.ts`** (`runAdminMigrations`) + il nome in
  `MIGRATED_TABLES` — la rotta resta solo il controllo d'accesso; (c) dopo il
  deploy, chiama l'endpoint e verifica che `tables` contenga il nuovo nome.
- **Moduli grandi già spezzati** (non rimetterci dentro il codice: ci sono budget
  bloccanti in `scripts/check-quality-budgets.mjs`): forme dell'editor →
  `features/editor/utils/editor-shape-factories.ts`; export → `editor-exporters.ts`;
  import SVG/PSD → `editor-layer-importers.ts`; grafo social (blocchi, cuori,
  hashtag, amicizie, notifiche) → `lib/server/social-graph.ts`; bozze di risposta
  ai ticket → `lib/server/ticket-bozze.ts`, letture dei ticket per il pannello →
  `lib/server/admin-ticket-letture.ts`; righe SQL raw →
  `lib/server/sql-rows.ts` (`rowsOf`); tipi/grafici/lista del pannello Admin →
  `app/admin/admin-types.ts`, `admin-charts.tsx`, `admin-project-list.tsx`.
- **i18n (32 lingue)**: file in `src/lib/i18n/`; **`en.ts` è la fonte**
  (`TranslationKey = keyof typeof en`). **Ogni chiave deve esistere in TUTTI i 32
  file o `tsc` si rompe.** Aggiungi le nuove chiavi con uno script che le inserisce
  prima dell'ancora finale (`} as const;` per en, `};` per gli altri): testo proprio
  per it/en/es/fr/de/pt/nl, fallback EN per gli altri 25. `t(key, {param})` sostituisce
  `{param}`.
- **Client ↔ API Hono**: le rotte aggiunte con `app.get(...)`/`app.post(...)`
  (statement singoli, non in catena) **non entrano nel tipo RPC** del client Hono →
  dal client chiamale con `fetch("/api/...")` grezzo, non `client.api...`.
- **Pagine pubbliche + OpenGraph**: `/d/[id]` e `/u/[handle]` = **wrapper server**
  (`generateMetadata` + `export const dynamic = "force-dynamic"`) che rende un
  **figlio client** (`*-client.tsx`). Le route `*/og-image` servono l'immagine vera
  (i crawler social non scaricano i `data:` URL).
- **Rotte-arnese `/dev/*`**: pagine di anteprima isolate per testare (rendono solo
  con `NODE_ENV=development`; in produzione fanno `notFound()`).
- **Pagine-strumento e deep-link `?strumento=`** (27/7): una pagina pubblica per
  strumento (`/collage`, `/diagrammi`, `/sottotitoli`, `/genera-immagini`,
  `/rimuovi-sfondo`) costruita con `features/marketing/tool-landing.tsx` — che
  pretende `limits`, perché i limiti si scrivono nella pagina. Il pulsante porta a
  `/demo?strumento=<id>`: la demo è l'unica superficie dell'editor senza account.
  Lo strumento si legge con `readToolFromParams` (`plugins/editor-tool-link.ts`) e
  si applica passando da **`onChangeActiveTool`**, non da `setActiveTool` (così la
  modalità disegno si accende). L'elenco dei collegabili si **deriva dal
  manifesto**: gli strumenti con `requiresSelection` sono esclusi per costruzione,
  perché `onClearSelection` li richiuderebbe nel fotogramma dopo.
- **Un client component non può esportare `metadata`**: serve un `layout.tsx`
  server accanto (vedi `/demo`, `/gallery`, `/video`). Senza, la pagina eredita
  titolo e canonical della **home** — cioè chiede di non essere indicizzata.
- **La grafica della console `/admin`** (8/8): la sorgente di verità è
  **`design/immaginia-admin.html`**, il prototipo approvato da Marco — si
  traduce nei componenti veri, non si copia. I colori passano **tutti** dai
  token in oklch di `src/app/admin/admin-tema.css`: mai un esadecimale dentro un
  componente. I token portano il prefisso **`--adm-`** e non i nomi del
  prototipo, perché `--border`, `--muted` e `--accent` esistono già in
  `globals.css` come terne HSL senza funzione: ridefinirli in oklch produrrebbe
  `hsl(oklch(...))`, cioè bordi che spariscono senza un errore. **Un solo
  pulsante pieno per schermata**; contrasto minimo **4,5:1** sul testo e 3:1 su
  icone, **anche negli stati hover** — e negli hover si scurisce lo sfondo, non
  si schiarisce il testo. ⚠️ Il contrasto si **misura** dipingendo i colori su
  una tela e leggendo i pixel: `getComputedStyle` restituisce `oklch(...)` come
  stringa, e una sonda che la legge come RGB dà numeri inventati (successo l'8/8:
  diceva 1,00 fra testo e fondo). Ogni sonda del contrasto porta un **controllo
  positivo** — bianco su nero deve dare 21,00 e `#767676` su bianco 4,54.

## I quattro errori del 26/8 (una riga ciascuno, e la regola)

1. Uno screenshot non scrivibile (EACCES) ha fermato una pubblicazione →
   ogni scatto su disco passa da `scattoDiagnostico` (e2e-base.mjs), che avvisa
   e va avanti; `check-sintassi-prove.mjs` vieta `screenshot` con `path` diretto.
2. «PUBBLICA MAIN» scritto col trattino basso al posto dello spazio, e «push
   annullato» non diceva cosa era arrivato: mezz'ora rifatta → il cancello mostra
   atteso e ricevuto (troncato a 40, solo stampabili); un rifiuto muto si ripete.
3. Il build è morto di SIGSEGV a swap piena ed è sembrato un rosso del codice →
   `check-build-warnings.mjs` racconta il crollo da macchina con RAM e swap del
   momento, rifà UN giro dichiarandolo nel log, esce 139 se ricrolla.
4. Tre agenti spenti dal guardiano mentre aspettavano un processo in silenzio →
   chi aspetta scrive comunque nello stato ora + ultima riga del log del
   processo (regola fissa che `blocchi.sh` accoda a ogni prompt).

## Gotcha (dal diario — già pagati una volta)
- **ESLint rules-of-hooks**: una funzione chiamata `useX` è trattata come hook;
  chiamarla in un callback rompe il build. Rinominala (es. `createFromDesign`).
- **Fabric**: nel JSON i Textbox vogliono `"styles": {}`; il campo `name` interno è
  riservato (clip/guide/group/table/chart/vignette) → i nomi utente vanno in `label`.
  Mai `fabric.Line` dentro gruppi stilizzati (non compensa lo `strokeWidth`).
- **Menu Radix + Playwright**: le voci di `DropdownMenuItem` spesso non si attivano
  coi click sintetici (chiudono il menu senza selezionare). Testa la logica a monte
  o usa `.focus()` + `Enter`.
- **Niente stato dentro `buildEditor`** (costato tre consegne, 26/7): l'oggetto
  `editor` viene **ricostruito** a ogni cambio di cronologia — `canUndo`/`canRedo`
  sono fra le dipendenze del suo `useMemo`. Quindi ogni variabile dichiarata
  dentro `buildEditor` (o dentro un `createXTools` che lui chiama) **si azzera al
  primo `save()`**. Il timbro clone perdeva la pennellata a metà: la prima
  creava il livello, creare il livello salva, salvare ricostruiva l'editor, e la
  sessione spariva. Nessun errore, `tsc` pulito, test unitari verdi. Quello che
  deve sopravvivere fra due eventi del mouse va in una `WeakMap` legata al
  **canvas** (vedi `utils/editor-stamp.ts`), non in una chiusura.
- **Un livello sopra la foto ruba i clic** (26/7): il livello di ritocco del
  timbro sta sopra l'immagine, quindi dal secondo clic in poi era LUI l'oggetto
  attivo — e lo strumento, che giustamente lavora solo sulle foto, non partiva
  più. Un oggetto "di servizio" sovrapposto va creato `selectable: false,
  evented: false`; resta comunque selezionabile dal pannello Livelli, che usa
  `setActiveObject`.
- **Un pannello che si aggancia a `editor` si rismonta a ogni salvataggio**:
  usare `[canvas, attivo]` come dipendenze dell'effetto e tenere i gestori in un
  `useRef`, altrimenti il cleanup interrompe quello che l'utente sta facendo.
- **Una funzione senza prova in browser non è consegnata** (27/7, terza volta):
  `tsc` pulito, unitari verdi e contratto dei plugin al completo non dicono
  NIENTE su ciò che conta — che premendo un pulsante succeda qualcosa di
  visibile. Il timbro clone è costato tre consegne per questo. Ogni funzione
  nuova vuole una riga in un `e2e/smoke-*.mjs` che verifichi l'**effetto** (il
  foglio cambia, il livello nasce, i colori cambiano), non l'esistenza.
- **Un nome mostrato all'utente è tradotto, quindi non si confronta a mano**
  (27/7): «Da completare» cercava progetti chiamati «senza titolo», mentre
  l'editor li chiama `t("dash.untitled")` = «Progetto senza titolo» in italiano
  e altre trenta stringhe altrove. La regola non scattava mai, in silenzio. Chi
  conosce la lingua (il componente, che ha `t`) passa l'etichetta; la logica pura
  non la indovina.
- **Una prova non si aggancia a una parola tradotta** (27/7, ramo rosso): il
  menu delle schede aveva `aria-label="menu"` e quattro file di prova cercavano
  quel testo. Tradurlo — cosa giusta — li ha rotti **senza nessun errore**, solo
  un `TimeoutError` in CI un'ora dopo. Il testo è fatto per cambiare; un
  `data-testid` no. E il gate che protegge questa regola guarda i **file di
  prova**, non il componente: cercare la stringa nel sorgente pesca il commento
  che spiega perché è stata tolta (sbagliato una volta, subito).
- **`git add -A` con due sessioni sullo stesso clone** (27/7, ramo rosso due
  volte): ha spinto la release di un'altra sessione a metà — quattro documenti
  aggiornati, cinque fermi — e il gate di coerenza ha bocciato giustamente.
  Finché c'è più di una sessione: `git add` con i **percorsi espliciti** di ciò
  che hai toccato tu, mai `-A`.
- **⛔ NON SI ASPETTA L'ALTRA SESSIONE PER SPINGERE. MAI.** (8/8, e Marco ha
  aspettato **un'ora e mezza** prima di fermarmi.) Il caso: il mio commit era
  pronto e verificato, il remoto era avanti di un commit dell'altra sessione, e
  `git pull --rebase` si rifiutava di partire perché c'erano due file **loro**
  non committati. Avevo messo una guardia che aspettava il loro commit. È
  **sbagliato**: blocca il lavoro finito per una condizione che non dipende da
  me e che può non arrivare mai.
  **La via giusta non tocca la cartella di lavoro**, quindi il loro lavoro a
  metà non c'entra niente:
  ```bash
  git fetch origin
  BASE=$(git rev-parse origin/main)        # ⚠️ UNA volta sola: poi si usa $BASE
  TREE=$(git merge-tree --write-tree "$BASE" <mio-commit>)   # fusione in memoria
  NEW=$(git commit-tree "$TREE" -p "$BASE" -p <mio-commit> -m "…")
  git push origin "$NEW:main"
  ```
  ⛔ **`origin/main` non si nomina due volte, e il 9/8 questa riga mi ha fatto
  cancellare un commit dell'altra sessione.** L'avevo scritto una volta per
  estrarre una copia isolata e una per costruire l'albero: in mezzo loro hanno
  fatto `fetch`, quel riferimento si è spostato, e le due letture hanno dato
  **due alberi diversi** — albero nuovo su base nuova con i file di una base
  vecchia. Git l'ha accettato come avanzamento pulito perché formalmente lo era,
  e sono sparite 184 righe. Con due sessioni sullo stesso clone quel riferimento
  non è una costante: è una variabile che muove qualcun altro.
  ⚠️ **E dopo il push si legge la riga di risposta**: diceva
  `2ba15e7..b55cca4` mentre io aspettavo `5ea4356..`. La cancellazione era
  scritta lì. Poi `git diff --stat <base-attesa> <mio-commit>` deve mostrare
  **solo** i file che volevi toccare: se ne compaiono altri, hai sovrascritto
  qualcuno.
  `merge-tree` fonde **in memoria** e stampa l'albero; se ci fossero conflitti
  esce diverso da zero e allora — e solo allora — si parla con Marco. `git
  commit-tree` scrive il commit senza passare dal disco. Nessun `stash`, nessun
  `checkout`, nessun `reset`: i file aperti dall'altra sessione restano dove
  sono, verificato subito dopo il push.
  ⚠️ Il proprio `HEAD` locale resta indietro, ed è normale: si riallinea da sé
  al primo `git pull --rebase` fatto a cartella pulita. Non «sistemarlo» con un
  `reset --hard`, che cancellerebbe il lavoro dell'altra sessione.
- **Due push ravvicinati su `main` costano il doppio e verificano la metà**
  (8/8, misurato). `quality.yml` ha `concurrency: cancel-in-progress: true` su
  `github.ref`: il secondo push **annulla** la corsa del primo. Su un ramo va
  benissimo; su `main` produce il peggio delle due cose — i minuti del primo
  sono già stati bruciati, e il **codice resta senza verifica**. È successo
  proprio l'8/8: il commit della voce 82 (codice) è stato annullato dal commit
  successivo (solo `CLAUDE.md`), che a sua volta **salta le prove del browser**
  perché tocca solo testo. Risultato: zero prove sul codice, minuti spesi lo
  stesso. Sui sette giorni: **17 corse annullate su 130, 245 minuti**, il 7%
  della spesa.
  **Regola: si accorpa.** Codice e documenti che nascono dallo stesso lavoro
  vanno in **un commit solo**, o almeno in un solo push. Se proprio servono due
  commit, si spingono insieme (`git push` una volta sola con entrambi).
  ⚠️ **Non si "corregge" alzando `cancel-in-progress: false` su main**: è stato
  calcolato, farebbe salire la spesa di ~990 minuti al mese — e i minuti sono
  finiti, con una decisione di Marco ancora aperta. Il difetto è nel come si
  spinge, non nel workflow.
- **Una verifica che passa per il motivo sbagliato è peggio di una che manca**
  (27/7): quella che manca si vede, quella che mente no. Il test del proxy
  immagini controllava `status === 403` sull'anti-SSRF, ma il proxy risponde 403
  sia per `bad-signature` sia per `host-not-allowed`: leggeva il rifiuto
  sbagliato e scriveva OK. Cancellando la whitelist sarebbe rimasto **verde**.
  Quando un endpoint ha più motivi per lo stesso stato, l'asserzione guarda il
  **corpo**, non il numero.
- **i18n async**: il dizionario si carica dopo il mount → nei test attendi il testo
  localizzato (waitForSelector/waitForFunction) prima di asserire.
- **Un gate vede solo dove lo si punta** (27/7, costato una superficie intera):
  `npm run test:seo` **legge `src/app/sitemap.ts`** e controlla le URL che trova
  lì. `/video` non c'era, quindi l'audit non l'ha mai guardata e ha continuato a
  riportare 26/26 verdi mentre lo Studio Video era senza titolo, senza
  descrizione, senza canonical e fuori dai motori. Quando aggiungi una rotta
  pubblica, **aggiungila alla sitemap nello stesso commit**; quando ti fidi di un
  gate, rileggi l'elenco a cui è puntato. Averne uno non basta.
- **`next dev` cancella la build di `next start`** (30/7): condividono la stessa
  cartella `.next`. Ho avviato un server di sviluppo sulla 3200 per leggere il
  messaggio esteso di un errore di idratazione, e il server di produzione sulla
  3100 — vivo, `200` su ogni pagina — ha smesso di montare mezza Dashboard. Tre
  giri persi a cercare il difetto in una prova che era giusta. Se una suite
  comincia a fallire **senza che tu abbia toccato niente**, e il server risponde
  lo stesso, la prima cosa da chiedersi è chi altro ha scritto in `.next`:
  ricostruisci prima di indagare. Per i messaggi di React in chiaro, spegni la
  produzione, usa lo sviluppo, poi **ricostruisci**.
- **Il tetto gzip dell'editor legge ~72 byte in piu' su Windows che in CI**
  (10/8, misurato). `check-quality-budgets.mjs` ha dato **507.426 / 507.400**
  su questo computer, rosso, su un albero in cui **nessuno dei 28 file** che
  quel tetto somma conteneva una sola riga mia — verificato due volte: cercando
  le mie stringhe nei chunk (zero) e ricostruendo **senza** le mie rotte nuove
  (507.427, cioe' un byte in piu'). La stessa revisione in CI: **507.355**, e
  1.676.684 di grezzo contro 1.676.773 qui. Lo scarto e' della macchina — zlib
  e ordine dei moduli — e il margine vero e' **45 byte**, quindi qui il rosso
  compare da solo.
  ⚠️ **Non si alza il tetto e non si «paga» un debito che non esiste**: e' stato
  calibrato sui numeri della CI, e quelli restano la misura. Prima di pagare
  byte, chiedersi **se sono tuoi**: `gh run view <id> --log | grep "Peso totale"`
  dice quanto misura la macchina che decide. E' la stessa famiglia del
  «bollino verde su UNA macchina» dell'audit SEO: un budget rosso qui non e'
  un budget rosso.
- **`npm run check` DISTRUGGE la build E2E** (5/8, e mi ha fatto diagnosticare
  male): dentro `check` c'è `test:warnings`, che fa **un build suo, senza
  `NEXT_PUBLIC_E2E`**. Da quel momento `.next` non contiene più le pagine
  `/dev/*`, che rendono solo con quella variabile — e **otto suite del gruppo
  `core` cadono insieme in `TimeoutError`**, comprese quelle che non hai
  toccato. Il sintomo è identico a un difetto vero, e la tentazione è cercarlo
  nel codice: sono andato a cercare l'AUTH_URL prima di ricordarmene. È la
  stessa famiglia di «`next dev` cancella la build di `next start`»: chiunque
  scriva in `.next` invalida la build precedente. **Regola: dopo `npm run
  check`, se devi lanciare suite del browser, RICOSTRUISCI con
  `NEXT_PUBLIC_E2E=true`** — oppure usa `npm run staging`, che lo fa da sé.
- **Una modifica alla navigazione si prova col GRUPPO, non con le suite che
  sospetti** (5/8, `main` rosso): spostando «Impostazioni» e «Premi» sotto
  l'avatar avevo cercato le prove toccate, ne avevo corrette due e avevo
  lanciato **solo quelle due**. `test-sidebar.mjs` sta nel gruppo `core`, non
  l'avevo eseguito, e conteneva **la stessa classe di asserzione** già corretta
  altrove — un elenco di `href` attesi scritto a mano. Cercare i file giusti non
  basta: una prova che descrive ieri la trovi solo eseguendola. Dopo un cambio
  di navigazione: `npm run test:e2e:core`, che è l'unità che gira in CI.
- **Due sessioni non possono fare staging insieme** (28/7, quinta collisione):
  `npm run staging` **uccide chi occupa la porta 3000 prima di partire** — regola
  scritta per un solo lavoratore. Con due sessioni sulla stessa macchina ognuna
  ammazza il server dell'altra, e la vittima vede nove suite cadere di fila con
  `ERR_CONNECTION_REFUSED`: rossi che non c'entrano col codice. Prima di
  lanciarlo guarda chi c'è sulla 3000 (`Get-NetTCPConnection -LocalPort 3000`) e
  **aspetta**, non uccidere. Se i rossi arrivano tutti insieme dopo una suite
  verde, la prima cosa da controllare non è il codice: è se il server è vivo.
- **Non toccare i file mentre `npm run staging` gira** (sbagliato due volte il
  27/7): la build viene fatta all'inizio, le suite girano contro quella. Se nel
  frattempo cambi la versione in `e2e/test-roadmap.mjs` o in
  `roadmap/page.tsx`, il test confronta la versione NUOVA con la pagina VECCHIA
  e diventa rosso senza che ci sia alcun difetto. Vale per ogni file che una
  suite legge: scrivi prima, poi lancia.
- **`page.route("**/api/auth/session**")` NON dà una sessione** (3/8, misurato):
  una quarantina di suite lo scrivono, e non fa niente. Il layout radice fa
  `const session = await auth()` e la passa a `<SessionProvider session={…}>`:
  quando la sessione arriva già risolta dal server, **il client non la chiede
  mai a nessuno**. Contando le richieste con `page.on("request")` ne partono
  **zero**. Intercettare una richiesta che non parte non fallisce — non fa
  niente, e lascia credere di aver preparato uno stato che non c'è; se la suite
  passa lo stesso, sta passando per un altro motivo. Per provare un'interfaccia
  che dipende dalla sessione (menu dell'avatar, `UserButton`) la sessione finta
  va messa in un **`SessionProvider` annidato dentro la pagina `/dev/*`** —
  vedi `app/dev/analytics-preview/page.tsx`.
- **Il messaggio di un commit non è una misura** (3/8, due volte di fila): due
  commit consecutivi si chiamavano «fix: main era rosso, e avevo annunciato un
  verde che non c'era» — e main era **ancora rosso**, per un difetto diverso che
  cadeva nella stessa corsa. Chi riprende il lavoro non deve fidarsi né del
  messaggio né del ricordo di ciò che ha appena sistemato: **`gh run list` come
  prima cosa**, e si legge la conclusione dei job, non il titolo del commit. Un
  corollario: la notifica di un task in background dichiara l'esito
  dell'**involucro** — `npm run check > log; echo "exit=$?"` esce sempre 0
  perché l'`echo` riesce. Si legge il numero, non la scatola.
- **`waitForSelector` come attesa di navigazione è una trappola**: se il
  selettore esiste già sulla pagina di partenza torna subito, e le asserzioni
  guardano la pagina vecchia (falso rosso preso il 27/7 con `h1`). Per una
  navigazione si aspetta **`waitForURL`**.

## Test
Suite Playwright in **`e2e/`** (vedi `e2e/README.md`). Autonomi: avvia l'app su
:3000, poi `node e2e/test-<nome>.mjs`. Mockano le API con `page.route`.
**`npm run staging`** (24/7) riproduce esattamente GitHub Quality: build con
`NEXT_PUBLIC_E2E=true`, server di produzione e le cinque suite nell'ordine
della CI. Su `npm run dev` alcuni test falliscono senza regressione (React
monta due volte e certi test contano le chiamate): riproduci sempre con
`npm run staging` prima di indagare — dettagli in `docs/STAGING.md`.

## Nota ambiente (importante)
Il progetto è stato sviluppato in **Cowork (sandbox cloud)** dove il DB Neon e la
rete esterna erano **bloccati** → per questo molti test mockano le API e alcune
verifiche (migrate, OG con dati veri) giravano **solo in produzione**. **Sul tuo
computer, con un `.env` vero, queste limitazioni NON valgono**: raggiungi Neon e
Internet normalmente. Consiglio: per non toccare i dati di produzione, crea un
**branch di sviluppo del database su Neon** e usa quella `DATABASE_URL` in locale.

> ⚠️ **MISURATO il 7/8: su questo clone quel «.env vero» NON C'E'.** Esistono
> `.env.example` e `.env.local`, e in `.env.local` **`DATABASE_URL` non punta a
> Neon** (contiene un segnaposto: qualunque query esce con «Error connecting to
> database … api.0.0.1»). Quindi **nessuna verifica contro dati veri gira da
> qui**: quelle si fanno in produzione, dal pannello. È la ragione concreta per
> cui la prova a fuoco della cancellazione del cestino (voce 79) resta aperta, e
> il motivo per cui il ramo di prova su Neon serve davvero invece di essere una
> comodità. ⚠️ Chi lo scopre lo scopra con un **controllo positivo**: la prima
> volta ho letto il fallimento come «la query è sbagliata», e solo un `SELECT 1`
> nella stessa corsa — fallito anche lui — ha detto che il guasto era la
> connessione, non il codice.
