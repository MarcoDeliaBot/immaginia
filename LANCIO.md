# LANCIO — solo le cose che devi fare TU

> Qui dentro ci sono **soltanto azioni tue**: se una cosa non è in questa
> pagina, è già fatta o la faccio io.
>
> Stato al **4/8/2026** · Il sito è **live** e le persone possono già
> registrarsi con email e password.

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

### 0c · Quattro rami, due pull request e cinque issue

Sono sul tuo profilo: chiuderli è un gesto pubblico, non un riordino. Il 4/8 li
ho aperti e misurati uno per uno, così la decisione non parte da zero.

- [ ] **Issue #3 — si chiude e basta, non è una decisione.** Chiede MCP remoto
      con OAuth e gli scopes `projects:read`/`projects:write`: **le release
      97-98 hanno consegnato esattamente quello**, verificato nel codice
- [ ] **Issue #5** (sorveglianza giornaliera di CI e roadmap) — è la più utile
      delle quattro rimaste: se fosse stata viva, `main` non sarebbe rimasto
      rosso dodici ore **e i 2.000 minuti non sarebbero finiti in silenzio**
- [ ] **Issue #4** (Template Factory) e **#6** (otto template pilota) — aperte
      davvero: `immaginia_create_template` non esiste, e i modelli sono dieci
- [ ] **PR #8** (template Pomerania) — la più recuperabile: 88 commit indietro
      ma tocca solo file di template, e sarebbe l'**undicesimo** modello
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

Il gemello è **fermo al 2 agosto**, e il divario cresce da solo: erano
quarantatré commit il 3/8, sono **cinquantasei** il 4/8 — tredici in un giorno.
Nessuno spinge `main` su `staging` e non c'è nessun automatismo che lo faccia.
Un gemello che non si aggiorna è una fotografia. Posso aggiungerlo io alla CI
quando vuoi — è una manciata di righe, ma tocca il deploy e preferisco che sia
una tua decisione.

---

## 2 · Login con Google

**Effetto:** sulla pagina di accesso compare «Continua con Google». **Da solo,
senza deploy**: il codice c'è già e il pulsante appare appena le chiavi ci sono.

### a. Schermata di consenso
**Google Cloud Console** → *API e servizi* → *Schermata consenso OAuth*

- [ ] Tipo utente: **Esterno**
- [ ] Nome app: `Immaginia` · Email di supporto: la tua
- [ ] Domini autorizzati: `immaginia.com`
- [ ] Privacy Policy URL: `https://www.immaginia.com/privacy`
- [ ] Termini di servizio URL: `https://www.immaginia.com/termini`
- [ ] Premi **Pubblica app**

> Le due pagine **esistono già e sono online**. Copia e incolla gli indirizzi.

### b. Credenziali
**Google Cloud Console** → *Credenziali* → *Crea credenziali* → *ID client OAuth*
→ tipo **Applicazione web**

- [ ] Origini JavaScript autorizzate: `https://www.immaginia.com`
- [ ] URI di reindirizzamento autorizzati — **esatto, senza barra finale**:
      `https://www.immaginia.com/api/auth/callback/google`
- [ ] Copia **ID client** e **Client secret**

### c. Su Vercel
Settings → Environment Variables → ambiente **Production**

- [ ] `AUTH_GOOGLE_ID` = ID client
- [ ] `AUTH_GOOGLE_SECRET` = Client secret

---

## 3 · Login con GitHub

Più veloce di Google: nessuna schermata di consenso da far approvare.

**GitHub** → Settings → Developer settings → OAuth Apps → **New OAuth App**

- [ ] Application name: `Immaginia`
- [ ] Homepage URL: `https://www.immaginia.com`
- [ ] Authorization callback URL — **esatto**:
      `https://www.immaginia.com/api/auth/callback/github`
- [ ] Genera un **Client secret**, copia anche il **Client ID**

**Su Vercel** (Production):

- [ ] `AUTH_GITHUB_ID` = Client ID
- [ ] `AUTH_GITHUB_SECRET` = Client secret

> Puoi accenderne **uno solo**: i due pulsanti compaiono in modo indipendente.

---

## 4 · Riavvia e controlla

- [ ] **Vercel** → Deployments → sull'ultimo, menu `⋯` → **Redeploy**
      (le variabili si applicano al riavvio: nessun codice da cambiare)
- [ ] Apri `https://www.immaginia.com/sign-in` → devono comparire i due pulsanti
- [ ] Prova un accesso con Google e uno con GitHub → devono portarti in Dashboard

---

## 5 · Certificato del server di posta *(facoltativo)*

**Effetto:** funzionano «Password dimenticata» e le email a `info@immaginia.com`.

**Il problema:** `mail.immaginia.com` risponde sulla 465, ma il certificato TLS
è quello **autofirmato di Plesk**, quindi l'invio viene rifiutato. Non ho
disattivato la verifica del certificato: è una scelta di sicurezza, e non è mia.

- [ ] **Plesk** → il dominio → *Certificati SSL/TLS* → emetti un **Let's Encrypt**
- [ ] Spunta **«Proteggi il server di posta»**
- [ ] Poi apri `/admin` → **Impostazioni email**, metti i dati e premi la prova
      di invio (riporta la risposta vera del server, non un «salvato» e basta)

---

## 6 · Prima di far pagare qualcuno *(non ora)*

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
