# LANCIO — solo le cose che devi fare TU

> Qui dentro ci sono **soltanto azioni tue**. Se una cosa non è in questa
> pagina, è già fatta o la faccio io. Non serve leggere altro.
>
> Stato al 31/7/2026 · Il sito è **live** e le persone possono già registrarsi
> con email e password.

---

## 1 · Sito di prova gemello ⭐ la più importante

**Perché:** finché non c'è, ogni prova si fa in produzione. Va fatto **prima**
di far entrare i beta tester.

**Costo:** zero.

- [ ] **Vercel** → progetto Immaginia → Settings → Git → aggiungi il ramo
      `staging` fra i Preview branch (le anteprime sono incluse nel piano gratuito)
- [ ] **Neon** → il tuo progetto → *Branches* → **New branch** dal ramo principale,
      chiamalo `staging`
- [ ] Copia la connection string del ramo nuovo
- [ ] **Vercel** → Settings → Environment Variables → ambiente **Preview** →
      `DATABASE_URL` = quella stringa

Poi dimmelo e collego il resto.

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
