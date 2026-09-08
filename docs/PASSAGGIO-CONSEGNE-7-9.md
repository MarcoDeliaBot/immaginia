# PASSAGGIO DI CONSEGNE — 7/9 sera, da ZCode al cervello che arriva

**P11 — prosecuzione del 9 settembre, blocco di sicurezza prima del push.**
La richiesta resta quella registrata l'8/9; non si apre o chiude una nuova
voce. Il secondo rito, `20260908T235940+0200-08decde3-emergency`, si e
fermato alle **00:00:19 locali del 9/9**, codice 1, nel controllo
`npm audit`, dopo typecheck e lint e prima delle prove unitarie e del push.
Semaforo spento. Log completo:
`/home/immaginia/.local/state/immaginia/runs/20260908T235940+0200-08decde3-emergency.log`.

Il nuovo rosso e Next `15.5.21`: **CVE-2026-75604 /
GHSA-p293-qw3h-jr36**, critica 9.0, per server con filesystem Windows;
intervallo diretto vulnerabile `>=13.4.0 <15.5.24`. Il grande intervallo
stampato dal cancello aggrega anche PostCSS, non e quello della sola CVE.
La release di sicurezza corregge inoltre l'ottimizzazione AVIF tramite
libheif. Cura scelta: **Next ed eslint-config-next `15.5.25`, override
Sharp `0.35.4`**, che include libheif `1.23.2`, prima versione corretta.
Next 15.5.25 controlla libheif durante l'esecuzione e riabilita
l'ottimizzazione AVIF con la libreria corretta; si mantiene il formato
senza passare a Next 16. Sharp richiede Node >=20.9, compatibile con Node 22.
Il residuo moderato PostCSS resta separato; nessuna eccezione aggiunta al
cancello per Next e nessun ampliamento del perimetro di questo rilascio.

Fonti primarie verificate: [CVE Windows](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36),
[release di sicurezza](https://nextjs.org/blog/august-2026-security-release),
[Next 15.5.25 e controllo AVIF](https://github.com/vercel/next.js/pull/97954),
[Sharp 0.35.4](https://github.com/lovell/sharp/releases/tag/v0.35.4),
[libheif incluso](https://github.com/lovell/sharp-libvips/releases/tag/v1.3.3)
e [correzione libheif 1.23.2](https://github.com/strukturag/libheif/security/advisories/GHSA-g89c-p67h-r497).

**Aggiornamento dei pacchetti e prime prove conclusi.** Commit pacchetti
`030d32af6`, integrato nel canonico `df5432390`: npm ci nel contenitore
ufficiale concluso con codice 0. Caricamento reale con Node host verificato:
Next 15.5.25, Sharp 0.35.4, libheif 1.23.2. Prova del formato riuscita:
codifica AVIF 8x8 e decodifica PNG 8x8, con
`/tmp/codex-verifica-sharp-p11.mjs`. Audit dopo la cura verde, codice 0,
log `/tmp/codex-p11-audit-corretto.log`; il cancello non e stato indebolito.
Restano build e rito completo con le nuove dipendenze, poi il nuovo commit
servito da health e lo screenshot nel normale editor www. Le precedenti
prove del pulsante non sostituiscono questi controlli. **P11 non e
dichiarata online.**

**P11 — 8 settembre, pulsante viola flottante da togliere.** Marco ha
indicato con un cerchio rosso il pulsante con le stelline in basso a destra.
La rimozione riguarda `help-fab`: il pannello di aiuto rimane raggiungibile
dal menu `?` della colonna sinistra. Anche il focus dopo il tour torna a quel
comando. Le quattro prove gia presenti usano i clic sul menu. Richiesta
registrata come P11, voce274 e ricevuta182. Prova locale conclusa: build:tetto
verde, aiuto9/9, scorciatoie4/4, contrasto8/8 e tutorial17/17, primo tentativo.
La rimozione e stata vista sul banco; serve ancora la pubblicazione e uno
screenshot nuovo dal normale editor www.

**P11, correzione del banco mobile dopo la corsa233906.** La prima corsa
del commit33c9947e ha superato la fase1, poi mobile-recovery e risultato
204/205 due volte: pretendeva almeno un comando flottante, che P11 rimuove.
La corsa e stata fermata al primo rosso noto (fase2 codice143, semaforo
spento), senza push. Il controllo e stato corretto conservando geometria
banner/rail e assenza di coperture: lo stesso rilevatore deve ora vedere
un ostacolo aggiunto su un angolo di Rifiuta e tornare alla misura reale
dopo averlo tolto. Mobile206/206 al primo tentativo sul build P11 esistente.
Nessuna modifica aggiuntiva al prodotto e nessun segreto DB nelle prove.
Log conservati: runs/20260908T233906+0200-33c9947e-emergency.log e
/tmp/codex-p11-mobile-corretto.log. Riparte il rito completo; nuova ricevuta
www ancora da produrre.

**Il rilascio precedente P6/P10 E ONLINE:** commit
`f72e1940a8b6fcd9c526c4ad850760bae6bf0d50`, corsa223605 codice0 e31gruppi
verdi, health `f72e1940a8b6` alle23:16:50locali e screenshot reale
`immaginia-online-f72e1940.png`. Il DB e gia adottato: non rifare l'adozione.
Il pulsante richiesto in P11 e ancora visibile in quello screenshot: non
usarlo come ricevuta della nuova rimozione. Rapporto del rilascio precedente:
`/home/immaginia/.local/state/immaginia/ricevuta-live-8-settembre.md`.

**Di seguito lo storico delle fasi precedenti.**

**ADOZIONE P10 VERIFICATA — 8 settembre, 20:30 UTC.** Dal commit canonico
`93cb392e2d02d7d13f8d76e20be43d19107439c6` eseguito il comando distinto:
codice 0, commit confermato, tre DDL dei metadati e una sola ricevuta.
Rilettura: una baseline, zero migrazioni future, vecchio registro assente;
catalogo applicativo identico (96 tabelle, 753 colonne, 747 vincoli, 217
indici). Secco ordinario 0 e ripetizione 0 con zero scritture. Nessun vecchio
SQL applicato, nessuna tabella o riga applicativa modificata dal comando.
Il blocco DB e risolto; resta il rito completo e la verifica del nuovo commit
su www. La ricevuta tecnica e in
[ricevuta-p10-adozione-2026-09-08.json](migratore-194/ricevuta-p10-adozione-2026-09-08.json).

**Le fasi sotto sono lo storico; lo stato piu recente e quello qui sopra.**

**STATO CORRENTE — 8 settembre, P10: risolvere il blocco 194 e andare LIVE.**
Marco ha autorizzato esplicitamente il lavoro sul registro DB dopo la
richiesta di incarico distinto. Non si torna a chiedere quella presa in
carico: le precedenti attese di decisione sono storiche e superate da P10.
La baseline dichiarata e il seguito delle migrazioni sono implementati e
collaudati. Backup e ripristino separato sono verdi. **L'adozione reale
e la pubblicazione delle nuove cure devono ancora avvenire**: nessun
DEPLOY_OK o esito online viene anticipato. Stato dettagliato al §11.

**P9/P10: la ricevuta finale usa www.immaginia.com nel normale percorso
dell'utente. /demo NON vale come consegna.** Le vecchie istruzioni sulla
demo restano solo la storia delle verifiche precedenti.


**8 settembre, P8 — CORREZIONE DI MARCO, prevale sulle istruzioni precedenti.**
DATABASE_URL sta soltanto in /home/immaginia/.db-segreto, permessi 600.
NON ripristinarla in .env.local o in altri file di Next. Il solo passo [db]
usa Node sul Linux con --env-file=/home/immaginia/.db-segreto; il contenitore
di build e test non monta quel file. La prova a secco dal file raggiunge
produzione ma resta codice 4, zero scritture, per il registro assente.
Il problema di caricamento della chiave e risolto; P6 non e pubblicata.

Sei il nuovo cervello di fusioni (il ruolo che Marco chiama «ZCode»). Questo
documento ti porta al punto esatto in cui la giornata si è fermata: cosa è
vero, cosa è bloccato, cosa è promesso. Tutto il resto è nei registri, qui
trovi solo quello che serve per non rifare i passi già fatti.

---

## 1. LE REGOLE DI MARCO (non sono consigli, sono il mestiere)

- **Tutto in italiano, semplice**: come se ne avesse 10 anni. Niente gergo,
  niente elenchi di file al posto della spiegazione.
- **Ricevuta = commit spinto e verificabile online.** «Fatto» senza verifica
  con i tuoi occhi vale zero. Hai un browser e uno staging: usa quelli prima
  di dire che qualcosa funziona. Marco ha già preso lo scambio di bundle
  grosso modo per un giorno intero: non ripetere quello scorno.
- **Registrazione stessa-giornata**: ogni richiesta di Marco entra in
  `docs/RICHIESTE-DI-MARCO.md` (censimento, sezione 1 o 2) lo stesso giorno in
  cui arriva. Una riga senza numero di voce dopo due giorni è un rosso.
- **Le richieste perdute sono LA piaga di questo progetto**: il censimento
  nato il 7/9 esiste proprio per quella. Leggi la sezione 2 del censimento
  prima di dire «non è mai stato chiesto».
- Marco dà per scontato che tu conosca le sue 10 ripetizioni precedenti: sono
  nei registri come «regola permanente» (es. titoli ≥14px in `shape-sidebar`,
  la legenda grafica è **docs/07-brief-design.md**: angoli 10–14px, niente
  sbrodolature; i token si misurano su `/dev/tema`).

## 2. I POSTI

- Bridge: `ssh immaginia-linux`. Repo di pubblicazione:
  `/home/immaginia/workspace/immaginia` — TUTTE le operazioni git vanno fatte
  con `sudo -n -u immaginia ...` (niente publish come altro utente).
- Worktree di fusioni: `/home/immaginia/worktrees/zcode` (branch
  `zcode/menu-aiuto`): le fusioni dei rami degli esecutori avvengono lì, poi
  cherry-pick/merge nel workspace prima di pubblicare.
- **Il publish gira SEMPRE sul workspace** (sigilla il HEAD lì), mai dal
  worktree: `scripts/local-linux/immaginia-publish daily|emergency`.
- Bin vivo: `/home/immaginia/bin/immaginia-publish` — SINCRONIZZATO col repo
  il 7/9 (deduplicato: il passo `[db]` era applicato DUE volte, vedi §4).
- Registri: `ROADMAP.md` (coda canonica + dettagli + changelog), `docs/STATO.html`
  (i numeri derivati si aggiornano con `npm run lista`),
  `docs/DOVE-SIAMO.md` (derivato), `docs/RICHIESTE-DI-MARCO.md` (censimento),
  `docs/CONTINUA.md` (storico completo, 27k righe).
- Il gate dei registri: `node scripts/check-roadmap-consistency.mjs` — deve
  finire verde prima di ogni commit di registro.

## 3. LO STATO DI STASERA (7/9, ~23:00)

- **GitHub main = 9583ac0f7** («Fusione: il ? ...»). Tutto il lavoro del
  pomeriggio è **committato in locale e NON ancora spinto**: 16 commit circa,
  da 70dc575bf (voce 299) a 1643b914e (dedup passo [db]).
- **L'unica cosa che blocca la pubblicazione è `DATABASE_URL` sul Linux.**
  Il bin del publish, prima del push, lancia `scripts/migra-db.mjs --secco
  --produzione --conferma <nome>`: senza la variabile muove «serve URL valido»
  e muore. Marco DEVE dare la chiave (da Neon o da Vercel→Settings→Env Vars).
  `.env.local` oggi ha solo `BETA_OPEN_ACCESS` e `VERCEL_OIDC_TOKEN`.
  **Appena arriva**: scrivila in `.env.local` (`DATABASE_URL=...`, permessi 600,
  mai in chat mai in log), poi:
  `printf 'PUBBLICA MAIN\n<nome-database>\n' | sudo -n -u immaginia scripts/local-linux/immaginia-publish emergency`
  Il nome del database: conferma su Neon/Vercel prima (verosimilmente il nome
  del progetto Neon). Poi verifica: `curl https://www.immaginia.com/api/health`
  → il campo `revision` deve essere il commit nuovo.
- **Cosa entra con quella pubblicazione**: la tastiera tolta dalla barra in
  basso (la X di Marco, verificata con foto), il controllo del corpo del testo
  rifatto a pillola unica secondo la legenda, il pulsante «?», l'interruttore
  della barra pagine, le voci 299/300 nei registri, 13 cancelli riparati.
- Nota storica: l'ultima corsa verde PRIMA di oggi era il daily delle 9:46 del
  7/9, morto subito: la catena era ferma dal 2/9 e i cancelli sono emersi
  tutti in fila, uno per corsa.

## 4. I TRABOCCHETTI DEI CANCELLI (tutti scoperchiati oggi, non farli tornare)

1. **Tetti nel commit message**: un commit che muove un tetto di
   `check-quality-budgets.mjs` DEVE avere nel messaggio una riga che comincia
   per `tetto:` con la freccia e ENTRAMBE le misure della coppia raw/gzip
   (regola 2b, `tests/tetti-regola.test.ts`). Il commento accanto al tetto
   changed richiede `perché:` + voce o commit (regola 2a).
2. **Pubblicazione = workspace**: `immaginia-publish` legge il HEAD della
   directory in cui gira; dal worktree dirà «nessun commit locale».
3. **Lavori pubblici** (`lavori-testi.json`): ogni voce CHIUSA vuole il suo
   testo pubblico EN prima e IT dopo; le righe inCorso/prossimi citano solo
   voci ancora in quello stato; dopo ogni chiusura: `npm run lavori:pubblici`.
4. **Registro di cortesia** (`scripts/i18n-registro.mjs`): niente «lei/voi»
   fuori dai blocchi legali, in tutte le 36 lingue (di norma: tu informale).
5. **Guardia dei testid** (`tests/testid-vivi.test.ts`): un testid citato da
   una prova ma sparito da src va nell'elenco `TESTID_CONSENSITI` con la sua
   ragione (assert-assenza / condizionale).
6. **Ricevuta migratore-194**: se tocchi `scripts/local-linux/immaginia-publish`,
   rigenera `docs/migratore-194/mappa.json` con
   `node scripts/schema-mappa.mjs --out docs/migratore-194/mappa.json`.
7. **fast-uri e amici**: il gate audit esige l'aggiornamento appena esiste il
   rimedio; l'eccezione scritta decade da sola.
8. **Build**: SOLO `npm run build:tetto` (naked `next build` esce di memoria);
   a volte SIGSEGV per stanchezza della macchina: riprova. Unità: `node
   scripts/prove-unita.mjs` (mai `node --test` diretto: gli alias Moduli
   mancano). Staging con env giuste: `PORT=3100 npm run staging -- --no-build`
   (il `npm run start` nudo non idrata l'editor: `window.__ed` non arriva).
   Prima di `test:local-publish` ammazza i next-server residui: porte 3000/3100
   occupate = classificazione «macchina» e prova 13 rossa.
9. **Eredità via ssh**: gli heredoc oltre ~150 righe si troncano; scrivi in
   locale e passa con scp. Il quoting di apostrofi nei messaggi di commit via
   ssh rompe bash: togli gli apostrofi.
10. **Demo (voce 105)**: in demo i pannelli APRONO, il blocco sta all'uscita
    (`bloccaInDemo` + guardia in `downloadFile`). Non cambiare questo ordine.

## 5. LA CODA (in ordine di promessa)

1. **Pubblicare** appena arriva la chiave (§3) — prima cosa assoluta.
2. **Voce 297** (Pannello Scarica V2): schema Pro/gratis confermato da Marco.
   Pronta per la lettera; pattern `puoAprire`/`triggerPaywall` della voce 290.
3. **Voce 299**: la colonna Elementi in una pagina sola con l'ordine di
   automo.ai (pagina che scorre + «Vedi tutto», linguette sorgenti, chip).
   Il progetto GitHub NON esiste (automo = Desygner chiuso): si copia l'ordine.
4. **Voce 300 residuo**: la dieta del pacchetto editor per ri-stringere i tetti
   1.720.000/527.500 (l'impegno è scritto nel commento del tetto).
5. **Voce 295 parte B**: collegare fal vero allo schizzo (modello
   fast-sdxl-controlnet-canny, prompt fisso di casa — deciso da Marco).
6. **Fusione rami 147–151** (ordine 147→149→150, 151 separato — Cantiere l'ha
   verificata).
7. **Le cose che aspettano Marco** (ricordaglielo tu con garbo): fotografia del
   database (sblocca 128/129/293/117 — serve la STESSA chiave), accendere n8n
   (voci 9/33), scelte di design voce 132, i 15 minuti del pannello Vercel, il
   colore del Continua (voce 200).
8. **Pre-esistenti da non attribuirsi**: `test:i18n-registro` e il rosso 194
   sono stati SPEGNI oggi; se tornano, sono regressioni vere, non debito.

## 6. COME SI FA UNA FUSIONE (il mestiere di chi scrive)

1. Cantiere (l'altro cervello) verifica e scrive lettere; gli esecutori
   committano sui loro branch nel worktree. Tu fusi sul `zcode/*`, gate verde,
   poi porti nel workspace (cherry-pick o merge) e pubblichi.
2. Ogni chiusura nuova: CODA_CANONICA→CHIUSE nel gate, righe ROADMAP
   (ordine consecutivo 1..N controllato dal gate), contatore, changelog,
   STATO.html + `npm run lista`, censimento. La coppia raw/gzip dei tetti si
   muove solo con la riga `tetto:` nel messaggio (§4.1).
3. Ricevuta: push → `curl .../api/health` → revision = commit. Poi screenshot
   di ciò che Marco deve vedere.

— ZCode, 7/9 sera. La strada è tutta qui sopra: non ripeterla, percorrla.

## 7. AGGIUNTA DELLE 23:30 — l.altra sessione (six/codex)

La sessione gemella ha consegnato il suo lavoro su **PR #44** (ramo
«codex/six-workflows-release», 14 commit, recuperabile con
«git fetch origin pull/44/head:pr-44»). Attenzione a due cose dette nel suo
rapporto che NON corrispondono alla repo condivisa: il ramo non si chiama
«six/riparazioni-2026-09-07» e la sua main «ec6a48ed» non è la nostra main
(9583ac0f7): il ramo ha biforcato da 0c99d8c82, cioè PRIMA delle cure di oggi.
Ha saputamente NON pubblicato (ha letto §4–5 di questo documento) e ha visto i
17 commit locali. **Ordine giusto delle mosse**: (1) chiave DATABASE_URL da
Marco → (2) pubblica la catena VERDE esistente (17 commit, collaudata) →
(3) fusa pr-44 sul main nuovo e risolvi lo scontro noto in
«tests/versioni-rotte-148.test.ts» (toccato da entrambi: loro +21 righe, io ho
scoperto il blocco per la rotta lista) → (4) gate completo → (5) pubblicazione
loro. I loro rossi residui dichiarati (test-shortcuts 6/7, smoke-split2,
test-card-actions 21/22, smoke-subcategorie-144b, smoke-template-192) sono
nella LORO coda, non bloccano la mia.

## 8. AGGIUNTA DELLE 2:00 — la chiave c'è, resta lo staging

**VINTO: DATABASE_URL è installata e FUNZIONA.** Marco l'ha presa dalla console
Neon (progetto Immaginia, ramo production, database neondb) e ora sta in
.env.local — la riga è tra virgolette singole: senza, il «&» della query string
rompe l'assegnazione bash e la variabile resta vuota (il trabocchetto che ha
mangiato mezza serata). La lancetta: «bash /home/immaginia/pubblica-con-db.sh»
(carica le variabili e risponde «PUBBLICA MAIN» + «neondb»).

**Lo stato della pubblicazione**: la catena arriva ora fino allo STAGING (2/3).
L'ultimo giro ha dato **6 suite browser rosse**, le stesse che la gemella aveva
visto: test-navbar-publish, test-analisi-link-270, test-editor-plugins (rail),
test-caret-grafema (2,25 px), test-shortcuts (doppio dialogo), test-review-268,
test-foto-template-258 (timeout). Parte sono timeout da macchina carica, parte
sono regressioni delle fusioni di ieri/oggi — e la **PR #44 della gemella
contiene già le cure per alcune** («tredici prove riallineate»).

**Le due strade per chi arriva** (scegline UNA):
  A) Sistemare le 6 suite a mano, una per una, su macchina fredda, e ripubblicare.
  B) Fusione immediata di pr-44 nel main (occhio allo scontro in
     tests/versioni-rotte-148.test.ts), gate completo, e le loro cure tolgono
     parte dei rossi; poi triage del residuo.
In entrambi i casi: il passo [db] ora funziona (verificato: la secca risponde
«nessuna migrazione pendente» col database di produzione), quindi il push è
dietro l'angolo. ⚠️ NON usare heredoc con backtick via ssh per scrivere qui:
li esegue (successo della sera).

---

## 9. AGGIUNTA DELLE 8/9 MATTINA — la strada B è scelta (e perché)

Scelta: **STRADA B** — fondere pr-44 nel main PRIMA di ripubblicare, poi
triage del residuo. Motivi misurati, non gusti:

1. Il rapporto della corsa 00:37 (json allegato al log) dice:
   «classifica: macchina — la porta 3000 era occupata PRIMA di iniziare».
   I 10 rossi di quella corsa non sono affidabili: parte possono essere falsi
   rossi del next-server relitto. Sistemare a mano suite su una macchina
   sporca sarebbe lavoro buttato (trabocchetto 8, di nuovo).
2. La pr-44 porta le «tredici prove riallineate»: le cure entrano subito e
   accorciano il triage del residuo.
3. L ordine consigliato in §7 (prima pubblica la catena verde, fusa dopo)
   presupponeva una catena verde: non lo è più allo staging, quindi fondere
   prima riduce i giri di pubblicazione da fare.

Esecuzione: fusione e9072c4ad sul workspace, 25 scontri risolti — la parte
loro SOLO in tests/versioni-rotte-148.test.ts (helper più preciso, asserzioni
uguali), la parte nostra collaudata in tutto il resto. Dettaglio completo nel
blocco dell 8 settembre di CONTINUA.md. Prove fatte dopo la fusione:
versioni-rotte 4/4 verde, gate registri verde, ammazzati i next-server
relitto (porte 3000 e 3100 libere prima di ripubblicare).


Esito della pubblicazione (8/9 mattina): le prime due corse sono morte al
primo cancello per i doppioni dei gruppi suite tolti in 81ebdb0f9 e per il
conto STATO gonfiato (33 era 31 piu doppioni, corretto in ad9a9cfdb). La terza
corsa e morta al build con un SIGSEGV da macchina stanca (trabocchetto 8:
riprovato). La quarta corsa ha passato i controlli, e allo staging ha dato la
classifica VERITA: 8 suite rosse vere (la macchina era pulita). Il triage le
ha spente una per una (commit 8d2b4473d): banco di staging con suite singole,
diagnosi con sonde dedicate, cura, riverifica. I difetti veri trovati e
curati: il tasto ? apriva DUE pannelli sovrapposti e l X diventava
incliccabile; la rail del test non sapeva del bottone ? nuovo (17 -> 18 voci);
la vetrina della landing va in 404 sulla macchina di verifica perche le
chiavi STORAGE_* stanno solo nel pannello Vercel (su www le stesse immagini
rispondono 200: verificato con curl l 8/9) e la prova ora distingue
l ambiente dal difetto. Banco finale: 31 gruppi su 31 verdi.
Rilanciata la pubblicazione completa dal commit successivo a questo.


Chiusura della giornata (8/9 pomeriggio). Corse E, F, G: la G (commit
ea95b7bd) si ferma allo staging con 29 gruppi verdi e DUE gruppi rossi, e
sono gli ultimi due ostacoli — non difetti di prodotto ma stanchezza e
ambiente:
1. test:e2e:editor-color — il gruppo piu pesante (39 prove x 2 tentativi):
   caret-grafema, grid-guides, review-268 e foto-template-258 passano sul
   banco quieto (verificato) ma cadono sotto il carico della corsa piena:
   misure di caret e font che corrono contro il rendering, idratazioni che
   non bastano. Vicino: spezzare il gruppo o dare respiro fra le prove.
2. test:e2e:pages-44 — la scansione degli errori di pagina becca le tre
   miniature morte della vetrina (righe di produzione con thumbnailUrl che
   punta a file R2 scomparsi da agosto, ids: 1bb0fced, 8ce516dc, 51e38898,
   piu 3b52574b e b6ad8ddc sulla stessa strada). Servono LE CHIAVI
   STORAGE_* sulla macchina (stanno nel pannello Vercel: i 15 minuti che
   Marco deve ancora dare) per servire i file, oppure la resa a mano delle
   miniature e la cura per id di templates-semina. Su www le stesse
   immagini rispondono 200 (verificato con curl l 8/9): il danno visibile
   e solo su staging.
La catena completa (fusione PR 44 + triage + cure) e committata in locale
su main fino a ea95b7bd e registri fino a questo commit: aspetta SOLO un
publish con staging verde, che e questione dei due punti sopra.


## 10. RIPRESA VERIFICATA DEL 8/9 — Codex

Confermata la **strada B**, gia completata in e9072c4ad: nessuna nuova fusione della PR 44. Fetch: main locale fe5d54704, pulito, 46 commit avanti a origin/main. L ultimo rapporto (corsa 14:35, fe5d5470) corregge la sintesi precedente: **tre** gruppi rossi, social, editor-color e pages-44. La demo pubblica mostra ancora la tastiera. P6 e collegata alla voce **182** e resta IN CORSO fino alla ricevuta online. Diagnosi e cure in worktree dedicato; non si attribuiscono i rossi al carico senza misure. DATABASE_URL gia presente: nessuna chiave richiesta.

Diagnosi della ripresa: i rossi caret e foto258 non erano stanchezza. Il primo perde l aggancio nello split 888ef8e6a; quattro foto non erano mai state prodotte. Tre valori STORAGE sono segnaposti [Sensitive], non assenza di chiavi: bucket e regione ripristinati da CUTOVER-SERVERPLAN, endpoint in verifica. Il browser locale subiva anche upgrade HTTPS su porta HTTP. Cure e prove descritte nel primo blocco 8 settembre di CONTINUA.md.

Verifiche della ripresa: caret cinque giri consecutivi 24/24, senza retry,
massimo scarto 0,624px su soglia 1px; riapertura da 2,247px a circa zero.
Foto258: prima verifica 50/50 e render 5/5; completati gli slot mancanti con
due nuove foto FLUX e due riusi nostri documentati. Budget build nel
contenitore: apertura editor 1.696.779 B raw e 520.360 B gzip, tetti invariati
1.720.000/527.500. Le controprove CSP/build mirate sono 15/15.

L endpoint storage e stato recuperato autonomamente dalla diagnostica
autenticata /api/admin/storage-health sul sito: prova put/get/delete verde,
bucket e regione confermati. Nei due .env.local sono stati sostituiti SOLO i
tre segnaposti, conservate le chiavi e i permessi 600. Nessuna chiave chiesta
di nuovo. La domanda sul solo endpoint e superata: nessun intervento di Marco.

Alle 19:12 una verifica remota ha rilevato che **fe5d54704 e ora su GitHub e
online**, pubblicato fuori da questa sessione: health=fe5d54704ad8, screenshot
in browser della demo con tastiera assente e LayoutDashboard presente. Main
locale resta 99d632ca0 pulito, discendente di quel commit; nessuna fusione o
riscrittura necessaria. Le cure di questa ripresa attendono il proprio giro
completo di pubblicazione: la ricevuta precedente non prova queste cure.

Banco con endpoint riparato: landing strict **15/15**, miniature **11/11** davvero decodificate, pages44 **77/77**, nessun evento non spiegato; eliminato il salto per storage non configurato. Prove senza retry. Si integra e si lancia il pubblicatore completo; la 258 resta aperta per le candidate residue, la coda 299/300 non viene chiusa impropriamente.


### 8 settembre, ore 19:58 — ultimo rosso della corsa completa

Corsa 20260908T191954+0200-bfe544b7-emergency: controlli iniziali verdi,
staging 30 gruppi verdi su 31. Unico rosso definitivo: review268. La
diagnostica su browser, dopo lo spegnimento del semaforo e su porta libera,
ha confermato una strict-mode violation: il selettore trovava DUE article,
perche il commento radice contiene anche la risposta. La risposta era
visibile nello screenshot; il suo paragrafo era uno solo. Il test ora cerca
quel paragrafo diretto e conserva il vero errore nel log. Restano tutte le
verifiche a due sessioni, compreso il collegamento parentCommentId.

Nella corsa fallita il cursore ha passato 24/24 al primo tentativo, con
scarto massimo 0,878px sotto la soglia 1px; pages44 verde. La landing ha
richiesto il retry previsto: prima sei HTTP 503 dal contatore di lettura
SQL (5/11 immagini), poi 15/15 controlli e 11/11 immagini. La causa SQL
precisa non e conservata nel log, quindi non si attribuisce al carico.
Tre processi di coverage terminati con SIGSEGV sono stati recuperati dalla
guardia prevista: 39/39 controlli in serie. Le due righe sui 42 secondi
sono errori INTENZIONALI del banco-tempi, che termina 5/5 verde: il parser
del report le attribuisce impropriamente alla landing. Log completo e
report restano in /home/immaginia/.local/state/immaginia/runs/.

Si registra la cura verificata e si rilancia il pubblicatore completo.
La ricevuta definitiva richiede ancora DEPLOY_OK, revision online uguale
al commit spinto e screenshot della demo; nessuna voce prodotto viene
chiusa per anticipare questa prova.


### 8 settembre, sera — P6: staging verde, pubblicazione fermata dal registro DB

La strada resta B: PR 44 gia integrata, nessuna nuova fusione della PR.
La corsa 20260908T195852+0200-a8487806-emergency si e fermata nel build
con uscita 139; il log non dimostra un OOM. Dopo il controllo della macchina
e delle porte libere e stato ripetuto il pubblicatore, come da paragrafo 4.

La corsa 20260908T200906+0200-a8487806-emergency ha superato tutti i
controlli iniziali, build:tetto, 31/31 gruppi browser e backup. Landing
15/15 con 11/11 immagini, cursore 24/24 (massimo 0,878px), review e foto
50/50 al primo tentativo. Un solo retry in test-command-layer: la
diagnostica separata ha riprodotto la finestra in cui gli oggetti esistono
ma canUndo e ancora falso. La prova ora attende il segnale reale di Annulla
e poi Ripeti prima di controllare lo stato. Risultato 22/22; controprova
con Annulla reso inerte correttamente rossa. Nessuna soglia allargata.

Il passo finale DB e uscito con codice 2, prima del push: nel canonico
mancava la sola riga DATABASE_URL e Podman non eredita quella esportata
dalla shell. Recuperata la riga gia autorizzata dal worktree, conservando
le altre variabili e i permessi 600. Il pubblicatore versionato ora usa
node --env-file-if-exists=.env.local per entrambi i passi del migratore.
Regressione senza rete con credenziale inventata: test:local-publish
18/18, verifica sia secco sia applica e nessun segreto nel log.

Il secco reale raggiunge produzione e si ferma correttamente con codice
4: database popolato senza registro migrazioni. Sola lettura, ZERO
scritture e nessuna riga applicativa letta. Catalogo: 96 tabelle, 753
colonne, 747 vincoli, 217 indici. Endpoint locale e LIVE corrispondono
togliendo solo -pooler; non e un database diverso. La fotografia non
dimostra l'ordine storico delle migrazioni. I migliori profili hanno
quattro differenze limitate ai nomi di un vincolo UNIQUE e del suo indice,
ma nessun profilo ha zero differenze: il controllo non viene aggirato.

Diagnosi e piano separato: docs/migratore-194/DIAGNOSI-PUBBLICAZIONE-8-9.md.
La regola esplicita in PROMPT-PASSAGGIO-PUBBLICAZIONE-7-SETTEMBRE-2026.md
paragrafo 5 esclude l'adozione di un DB popolato senza registro dal solo
mandato di pubblicazione. Nessun DDL eseguito, nessuna ricevuta storica
inventata. P6 rimane IN CORSO in attesa della decisione sull'incarico 194;
nessuna voce prodotto chiusa e nessun testo pubblico di chiusura aggiunto.

Non c'e DEPLOY_OK delle nostre cure. LIVE resta da ricontrollare: l'ultima
revision osservata e fe5d54704ad8, arrivata da una pubblicazione esterna.
I log completi delle tre corse rimangono nello stato canonico runs/.
Prima di una futura nuova corsa completa, risolvere il blocco 194 con un
percorso approvato e verificato; poi ricevere revision e screenshot ONLINE.

## 11. 8 SETTEMBRE — P10, BASELINE DICHIARATA PRONTA PER IL COLLAUDO FINALE

Riferimenti: P10 nel censimento, voce 182/P6 e incarico 194. Marco ha
risposto «RISOLVI PICCOLO PROBLEMA TECNICO E ANDIAMO LIVE». Questa richiesta
esplicita supera l'esclusione del lavoro 194 dal solo precedente mandato
di pubblicazione; non autorizza scorciatoie nei controlli o ricevute false.

Il nuovo percorso resta dentro `scripts/migra-db.mjs`. Il normale comando
su un database popolato senza registro continua a fermarsi. L'adozione
richiede invece `--adotta-baseline`, `--produzione`, il nome `neondb` e
`--manifesto` con l'impronta esatta del manifesto versionato. La prova
`--secco-baseline` prepara il piano senza scrivere. Uso e limiti sono in
`docs/migratore-194/BASELINE-8-SETTEMBRE.md`.

La fotografia autorizzata congela 96 tabelle, 753 colonne, 747 vincoli e
217 indici. La ricetta A2+B+C, con il nome reale del vincolo ricostruito
soltanto sul banco, e una ricetta tecnica: non ricostruisce la storia
della produzione. I sette vecchi hash restano dichiarati **assorbiti,
non eseguiti**. Nessun vecchio DDL viene lanciato in produzione e nessuna
riga viene inserita in `drizzle.__drizzle_migrations`.

L'adozione prevista aggiunge soltanto lo schema metadati inizialmente
assente, le tabelle `drizzle.__immaginia_baseline` e
`drizzle.__immaginia_migrations`, e una sola ricevuta della baseline. Il
secondo registro e vuoto al primo atto: conterra soltanto SQL futuro
realmente eseguito dopo i sette file congelati. I nomi e i dati applicativi
restano identici. Nessuna rinomina del vincolo di produzione.

Prove helper persistite: `tests/migra-db-baseline-storage-194.test.ts`,
**11/11 verdi** in 16 secondi, log `/tmp/codex-baseline-storage-unit.log`.
Coprono adozione, identita/hash/conferme, dati intatti, registro storico
assente, piano cambiato, migrazione futura eseguita una volta, rollback
su errore, deriva dei metadati e ritorno senza CASCADE. Anche il flusso
completo e i cancelli di integrazione sono verdi: core 36/36, vecchio
migratore 18/18, ingressi 5/5, mappa 7/7 e coerenza 1015/1015. Non sono
ancora la ricevuta di pubblicazione. Impronta finale del manifesto:
`ea93e8f34fb84a12dd4b8ce7ca53d2c58472b7255a8cf3d58ee0f0ffa38521a6`.

Backup reale e prova di ripristino sono verdi, con sola lettura in
produzione. Il clone Postgres18 senza rete ha lo stesso catalogo e gli
stessi 96 conteggi di tabella, per 17.004 righe complessive. Ricevuta non
segreta, conservata con permessi 600:
`/home/immaginia/.local/state/immaginia/migra-db/backups/pre-adozione-194-2026-09-08T202205-041Z.ripristino.json`.
Il clone e i volumi temporanei sono stati rimossi dopo la verifica.

**Cosa resta prima della ricevuta:** creare il commit definitivo,
integrare nel workspace canonico, rileggere il piano con il
manifesto esatto, eseguire l'adozione controllata e rileggerne catalogo e
ricevuta. Poi il secco ordinario deve essere verde con zero pendenti; si
ripete il rito completo e si attende Vercel. Solo l'esatto commit servito
da `/api/health` e lo screenshot nel normale editor di **www**, con barra
inferiore pulita, chiudono la consegna. L'adozione non e ancora dichiarata
eseguita e le nuove cure non sono ancora dichiarate LIVE.

La chiave resta soltanto in `/home/immaginia/.db-segreto` (600). Non
rimetterla nei file Next, non passarla al contenitore di build/test e non
stamparla. Lo stato delle vecchie sezioni «chiave mancante» e «attesa
decisione194» non deve far ripetere lavoro gia risolto.

## 12. Ripresa dopo il controllo TypeScript — 8 settembre, 22:36

La corsa223211 del commit65d6122c e terminata prima dello staging per tipi
incompleti nei tre nuovi test194. Corretti i mock con batch vietato,
il risultato PGlite generico, il campo opzionale passato esplicitamente e
NODE_ENV nel solo ambiente finto. Nessuna asserzione indebolita e nessun
codice del migratore modificato. Typecheck completo e lint mirato verdi;
guardie5/5 e caso CLI verde. Si rilancia il rito; la baseline gia adottata
rimane verificata, non si esegue una nuova adozione.
