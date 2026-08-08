# LANCIO — solo le cose che devi fare TU

> Qui dentro ci sono **soltanto azioni tue**: se una cosa non è in questa
> pagina, è già fatta o la faccio io.
>
> Stato al **7/8/2026** · Il sito è **live**, e le persone possono già
> registrarsi con email e password **oppure entrare con Google o GitHub**.

> ⚠️ **Corretto il 4 agosto, e vale la pena dire perché.** Qui c'era scritto
> «non serve leggere altro» — e non era vero: **tre decisioni tue non erano su
> questa pagina**, fra cui una che costa soldi ogni giorno. Il difetto non era
> l'omissione, era quella frase: un'omissione da sola si scopre, un'omissione
> più l'invito a non cercare no. Le tre decisioni sono adesso nella **sezione 0**
> qui sotto, in cima perché due su tre non aspettano il lancio: sono aperte
> adesso.

---

## 0 · Le decisioni aperte — non aspettano il lancio

### 0a · 🔴🔴 I minuti di GitHub Actions, e ogni giorno che passa costa

**Questo è l'unico punto della pagina che sta consumando denaro mentre lo
leggi.** I 2.000 minuti inclusi sono finiti il 3 agosto, e da allora ogni corsa
si paga. Hai già messo un budget di 30 $, quindi la spesa è **limitata**, non
ferma.

I numeri, rimisurati il 4/8 dai job veri e non stimati:

| | |
|---|---|
| costo di una corsa di codice | **25–28 minuti** (i cinque job si sommano) |
| corse il 3 agosto | **29** — il picco assoluto del progetto |
| quindi il 3 agosto è costato | ≈ **725 minuti**, oltre un terzo del piano mensile **in un giorno** |

Ho già fatto quello che si poteva senza decidere niente: il build una volta sola
(−19%, misurato) e le corse sui commit di sola documentazione che saltano le
suite del browser. Non basta di un ordine di grandezza. **Le quattro strade
restano tue**, e le ripeto in due righe:

- [ ] **(b) un runner sulla macchina Linux di casa** — quella che fa già girare
      `n8n.primisugoogle.com`: **zero minuti fatturati**, tutto resta privato, è
      nello spirito della regola «solo strumenti gratuiti». **È la mia
      raccomandazione.** Serve tenerla accesa e installarci un servizio
- [ ] **(a) rendere pubblico il repository** — minuti gratis e illimitati,
      subito e per sempre; i segreti non sono nel repo (stanno su Vercel) e la
      licenza è già Apache/MIT. La più veloce, e la più impegnativa da decidere
- [ ] **(c) comprare i minuti** — a questo ritmo ~80-90 $/mese
- [ ] **(d) budget a 0 $** — non è una soluzione, è un freno d'emergenza: spegne
      la CI

> ⚠️ E una parte non è tecnica: **ventuno corse al giorno sono troppe, e metà
> sono mie.** Accorpare i commit vale più di ogni ottimizzazione: a dieci corse
> al giorno il conto passa da ~76 a ~29 $ al mese.

> ✅ **E sta funzionando, misurato il 7/8.** Le corse per giorno: **31 il 3
> agosto** (il picco), 16 il 4, 20 il 5, **7 il 6**, **1 il 7**. L'accorpamento
> dei commit ha fatto più di tutte le ottimizzazioni al flusso messe insieme —
> il che non toglie niente alla decisione qui sopra, ma cambia quanto è urgente:
> a questo ritmo il budget di 30 $ regge. ⛔ **Il contatore vero non lo so
> leggere**: GitHub risponde `404` alla richiesta del consumo con i permessi che
> ho. Il numero che conta lo vedi solo tu, su
> `https://github.com/settings/billing`.

### 0b · Il programma «Immaginia Creators» — una decisione di spesa

Il documento `docs/IMMAGINIA-CREATORS.md` quantifica **14.000–18.000 €** (250 €
× 12 creator × 3 mesi, più bonus, revisione editoriale e impostazione legale),
escluso lo sviluppo. Oggi l'incasso è **zero** — Stripe non è configurato, la
beta è aperta, tutti hanno il Pro gratis. Per riferimento: il pareggio è a **38
abbonati annuali**.

> ✅ **L'urgenza è rientrata, e non l'ho fatto io.** La sezione su `/roadmap`
> prometteva «brief pagati» e «compensi reali»: è stata riscritta il 3/8 e oggi
> dice «nessun compenso oggi, e questa pagina non ne promette nessuno».
> Verificato sulla pagina vera il 4/8. Quindi **non c'è niente da spegnere in
> fretta**: resta solo la decisione.

- [ ] Il programma s'ha da fare? E con che budget?

### 0c · Quattro rami vivi, otto già uniti, due pull request e cinque issue

Sono sul tuo profilo: chiuderli è un gesto pubblico, non un riordino. Il 4/8 li
ho aperti e misurati uno per uno, così la decisione non parte da zero — e il
**7/8 ho rimisurato le distanze**, che nel frattempo erano cresciute.

- [ ] **Issue #3 — ✅ il lavoro C'È: puoi chiuderla.** ⚠️ **Questa riga ti ha
      detto il contrario per un giorno, e il motivo è un orologio.** Il 7/8
      alle **21:05** qui è stato scritto «quattro criteri non sono
      soddisfatti», ed **era vero in quel momento**. Alle **22:18** — settanta-
      tré minuti dopo — il lavoro è stato fatto (commit `47af58b`, «voci 80 e
      81 chiuse, e la issue #3 completata»), e nessuno è tornato indietro a
      riscrivere questa pagina. Rimisurato l'8/8, criterio per criterio:
      · lo scope **`assets:write`**: c'è (in `mcp.ts`, `oauth/protocollo.ts`,
        `api-token.ts`);
      · **duplicare un progetto**: c'è, è la rotta `/projects/:id/duplica`;
      · **i retry non generano duplicati**: c'è, `lib/idempotenza.ts` con la
        migrazione `v40`;
      · **tutte le scritture sono registrate**: ci sono, **11** registrazioni;
      · **accessi senza permesso rifiutati** e **nessun token nei log**: ci
        sono, e le 38 prove del server MCP li verificano.
      Una sola differenza, e te la dico invece di nasconderla: la issue chiede
      che la risposta contenga `projectId` ed `editorUrl`, mentre contiene `id`
      e `url`. **La sostanza c'è** — l'assistente riceve l'identificativo e
      l'indirizzo per aprire l'editor — **il nome dei due campi no**.
      ⚠️ E c'è un'ultima cosa che nessun documento può misurare al posto tuo:
      il giro completo *due chiamate vere → un progetto solo* **non è mai stato
      eseguito** contro un database vero. È provato il ragionamento e la
      superficie. È lo stesso blocco della prova del cestino: serve il ramo
      Neon del punto 1
- [ ] **Issue #5** (sorveglianza giornaliera di CI e roadmap) — è la più utile
      delle quattro rimaste: se fosse stata viva, `main` non sarebbe rimasto
      rosso dodici ore **e i 2.000 minuti non sarebbero finiti in silenzio**
- [ ] **Issue #4** (Template Factory) e **#6** (otto template pilota) — aperte
      davvero: `immaginia_create_template` non esiste, e i modelli sono dieci
- [ ] **PR #8** (template Pomerania) — la più recuperabile: **145** commit
      indietro (erano 88 il 4/8) ma tocca solo file di template, e sarebbe
      l'**undicesimo** modello
- [ ] **Otto rami già uniti a `main` e mai cancellati** *(misurato il 7/8)*:
      `docs/roadmap-quattro-voci`, `fix/card-actions-focus-transition`,
      `fix/dashboard-navigation-aria-current`, `fix/mobile-navigation-more`,
      `fix/oauth-account-linking`, `fix/suite-group-windows`,
      `hotfix/consenso-rifiuta-cliccabile`, `reconcile/roadmap-pending`. Non
      fanno danno, ma nascondono i quattro `agent/*` che invece una decisione
      la vogliono. Cancellarli è un gesto sul tuo profilo: dimmi di sì e lo
      faccio in un minuto
- [ ] **PR #7** (un documento da 462 righe, nessun codice) — unirla non rischia
      niente; decidere se il documento vale, sì
- [ ] **Rami `agent/fix-styled-line-color` e `agent/stabilize-beta-security`** —
      del 20 luglio, **444 e 445 commit indietro**: non si uniscono più. Il
      secondo è di sicurezza (21 file, 2.451 righe) e quasi certamente superato
      dalle correzioni del 29/7 e del 3/8, ma vale un'occhiata prima di buttarlo

---

## 1 · Sito di prova gemello — ✅ **quasi tutto fatto** *(corretto il 3/8)*

> **Questa pagina ti dava per fare una cosa che avevi già fatto.** Te ne sei
> accorto tu, ed era vero: verificato interrogando Vercel, **l'anteprima del
> ramo `staging` esiste e risponde**. Anche il codice del gemello è pronto dal
> 2 agosto — cartello «sito di prova», riconoscimento dell'ambiente, e
> `/api/health` che pubblica un'impronta del database per confrontare i due.

- [x] **Vercel** → ramo `staging` fra i Preview branch — **fatto**, l'anteprima
      si costruisce
- [ ] **Neon** → ramo `staging` del database, e la sua connection string come
      `DATABASE_URL` dell'ambiente **Preview**

### L'unica cosa che devi fare tu: un controllo da trenta secondi

Non posso verificarlo io perché l'anteprima è protetta da Vercel
Authentication, e da fuori non si legge. Tu sei già collegato.

1. Apri
   `https://immaginia-git-staging-marcodeliabots-projects.vercel.app/api/health`
2. Guarda il valore di **`impronta`**
3. Confrontalo con quello di `https://www.immaginia.com/api/health`, che oggi è
   **`f00e0e51`**

**Se sono DIVERSE** → il database è separato, il gemello è completo e questa
voce si chiude.
**Se sono UGUALI** → ⚠️ l'anteprima sta scrivendo sui **dati di produzione**:
manca il passo Neon qui sopra, ed è il guasto silenzioso per cui quell'impronta
è stata costruita.

Dimmi il risultato e chiudo io il resto.

### E una cosa da sapere comunque

Il gemello è **fermo al 2 agosto**, e il divario cresce da solo: quarantatré
commit il 3/8, cinquantasei il 4/8, **centotredici il 7/8**. In tre giorni è
raddoppiato.
Nessuno spinge `main` su `staging` e non c'è nessun automatismo che lo faccia.
Un gemello che non si aggiorna è una fotografia. Posso aggiungerlo io alla CI
quando vuoi — è una manciata di righe, ma tocca il deploy e preferisco che sia
una tua decisione.

---

## 2 · Login con Google e GitHub — ✅ **FATTO, niente da fare**

> ⚠️ **Qui c'erano tre sezioni che ti chiedevano lavoro che avevi già fatto.**
> Le hai accese il 5 agosto; questa pagina ha continuato a chiedertele per due
> giorni. È il difetto peggiore che possa avere proprio questo documento: se la
> pagina che esiste per dirti «fai solo queste cose» ti fa rifare il fatto,
> smetti di fidarti anche delle righe vere che le stanno accanto — e le righe
> vere qui sotto costano soldi e utenti.

Verificato il 7 agosto sulla produzione, in tre modi indipendenti:

- l'elenco dei provider (`/api/auth/providers`) espone `credentials`, `github` e
  `google`;
- l'entrata vera reindirizza davvero ad `accounts.google.com` e a
  `github.com/login/oauth/authorize`, con gli ID client dentro;
- sulla pagina `/sign-in` **si vedono** «Continua con Google» e «Continua con
  GitHub».

⚠️ Una cosa da sapere, se ti capita di provarlo a mano: aprire
`.../api/auth/signin/google` nella barra del browser risponde
**`?error=Configuration`** e sembra un guasto. Non lo è — lo stesso errore esce
anche per un provider inventato. È solo il modo sbagliato di chiamare
quell'indirizzo: l'entrata funziona dal pulsante.

---

## 3 · Certificato del server di posta — 🟢 **le mail partono. Niente da fare adesso**

> ⚠️ **QUI STAMATTINA AVEVO SCRITTO UN BOLLINO ROSSO, ED ERA SBAGLIATO.**
> Avevo scritto che «chi dimentica la password non ha nessun modo di
> rientrare». **Non è vero, e non l'avevo verificato**: avevo guardato il
> certificato di `mail.immaginia.com`, visto che è autofirmato, e **dedotto**
> che l'invio fallisse. Una deduzione non è una misura. Marco: «*le mail
> partono regolarmente, ricevo i ticket per email — prima di dare dei bollini
> rossi, fai dei test*». Aveva ragione.
>
> **Che cosa ho verificato dopo, e come.** (1) Il server SMTP risponde e parla:
> conversazione vera sulla 465, `220 … ESMTP Postfix`, `EHLO` accettato, `AUTH`
> disponibile. (2) Il certificato autofirmato **non è un blocco**: esiste un
> interruttore, `allowSelfSigned`, che abbassa la verifica quando lo si sceglie
> — nel pannello o via `SMTP_ALLOW_SELF_SIGNED`. (3) E soprattutto: l'avviso
> dei ticket e «Password dimenticata» passano dalla **stessa identica
> funzione** (`sendViaSmtp` in `lib/send-email.ts`), stesso trasporto e stessa
> configurazione. **Se arrivano i ticket, arriva anche il ripristino della
> password.** Non sono due strade: è una sola.

**Effetto:** funzionano «Password dimenticata» e le email a `info@immaginia.com`
— e funzionano già.

### L'unica cosa vera che resta, ed è piccola

Dall'esterno non posso distinguere **quale** delle due strade consegna: il
server di casa con la verifica del certificato abbassata, oppure il ripiego su
Resend. In entrambi i casi le mail arrivano. La differenza conta solo per un
motivo, e non è un'emergenza:

- se è il server di casa con `allowSelfSigned` acceso, la connessione **non è
  verificata contro un'autorità**, quindi la password SMTP viaggia su un canale
  cifrato ma non autenticato. Un certificato Let's Encrypt chiude quel margine.

Se un giorno vuoi togliere anche quello — **non c'è fretta e niente si rompe se
non lo fai**:

- [ ] **Plesk** → il dominio `immaginia.com` → *Certificati SSL/TLS* → **Ottieni
      un certificato SSL/TLS gratuito** (Let's Encrypt), spuntando **«Proteggi
      il server di posta»**. Poi si può rimettere a posto l'interruttore

**Per sapere in dieci secondi quale strada è attiva**, apri
`https://www.immaginia.com/admin` → **Impostazioni email** e premi la prova di
invio: riporta la risposta vera del server, non un «salvato» e basta.

---

## 4 · Prima di far pagare qualcuno *(non ora)*

Oggi la beta è **aperta**: tutti hanno il Pro gratis. Quando vorrai chiuderla:

- [ ] Chiavi **Stripe** (secret, price ID, webhook secret) su Vercel
- [ ] `BETA_OPEN_ACCESS` = `false`

Prezzo, pagina prezzi, coupon, premi «porta un amico» e blocco di chi non paga
sono **già costruiti e collegati**: mancano solo le chiavi.

---

### Cose che NON devi fare
Pagine privacy e termini (online dal 20/7) · registrazione con email · pagine
prezzi e checkout · dominio · qualunque modifica al codice.

**Unica cosa da far fare a un legale, quando vuoi:** far rivedere il testo di
privacy e termini. Sono una bozza solida, non una consulenza.

<!-- Storia, motivazioni e dettagli tecnici: git log di questo file + ROADMAP.md. -->
