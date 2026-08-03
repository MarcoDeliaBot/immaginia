# LANCIO — solo le cose che devi fare TU

> Qui dentro ci sono **soltanto azioni tue**. Se una cosa non è in questa
> pagina, è già fatta o la faccio io. Non serve leggere altro.
>
> Stato al 31/7/2026 · Il sito è **live** e le persone possono già registrarsi
> con email e password.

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

Il gemello è **fermo al 2 agosto**, quarantatré commit dietro la produzione:
nessuno spinge `main` su `staging` e non c'è nessun automatismo che lo faccia.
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
