# 🚀 Blocco Lancio — aprire Immaginia al pubblico

> ⚠️ **Rivisto il 31/7 (rel. 73): questo file era fermo al 20 luglio, e due cose
> che diceva non erano più vere.**
>
> · Il §4 avvertiva che nel piè di pagina c'era ancora il segnaposto
>   `P.IVA IT0000000000`. **Non c'è più**: cercato nel codice il 31/7, zero
>   occorrenze — è stato sostituito con ragione sociale e partita IVA vere.
>   L'avviso resta valido solo per la parte che conta davvero: le pagine legali
>   sono **una bozza solida da far rivedere a un legale**.
> · Il §8 diceva «Stripe / pagamenti → RIMANDATO, il codice resta pronto».
>   Sottostimato: dalla **release 59** l'accesso segue davvero il pagamento (tre
>   giorni di tolleranza, blocco morbido, avviso per mail e dentro l'app), dalla
>   **67** il prezzo esiste e ha la sua pagina (7,90 €/mese, 79 €/anno, 5,90 per
>   i primi 500), e dalla **68** i premi del «porta un amico» arrivano in cassa.
>   Quello che manca restano **solo le chiavi Stripe**, come dice il §6.
>
> Il resto del file regge. **La riga da non dimenticare** non è qui dentro ma va
> ripetuta a ogni consegna: 🔴 su **Search Console** il flag «pagine ingannevoli»
> **non si spegne da solo** — la causa è chiusa dal 29/7 e riverificata il 31/7,
> ma finché nessuno preme «Richiedi esame» Chrome può mostrare l'interstiziale
> rosso sul sito.

> Verificato sul codice il 20/7. TL;DR: **il codice è già pronto.** Le persone
> possono **già** registrarsi con email+password e, grazie a `BETA_OPEN_ACCESS`,
> ricevono **tutto gratis** (nessun paywall). Login Google/GitHub è **scritto e
> pronto**: si accende da solo appena metti le chiavi su Vercel, **senza nessun
> deploy di codice**. Quello che manca è tutto e solo dalla tua parte (account e
> chiavi) — qui sotto gli step esatti, zero indovinelli.

---

## 1) Cosa è GIÀ pronto (niente da fare)

- **Registrazione email + password**: funziona (hash bcrypt cost 12). Le persone
  possono iscriversi e accedere subito.
- **Beta aperta = tutti Pro, gratis**: `/subscriptions/current` considera attivo
  ogni utente registrato finché `BETA_OPEN_ACCESS` non è `false`. Stripe resta
  pronto ma **spento** (nessun pagamento richiesto per lanciare).
- **Bottoni Google/GitHub “intelligenti”**: la pagina di accesso mostra i bottoni
  social **solo se il provider è davvero configurato** (interroga
  `/api/auth/providers`). Finché non metti le chiavi, si vede solo email+password
  — **nessun bottone morto**. Appena aggiungi le chiavi su Vercel, i bottoni
  **compaiono da soli**.
- **Recupero password / email**: il motore c’è (`send-email.ts`, SMTP di casa con
  fallback Resend). Si attiva mettendo le variabili SMTP (vedi §5).

---

## 2) 🔑 OAuth Google (accesso “Continua con Google”)

**a. Schermata consenso OAuth** (Google Cloud Console → *API e servizi* →
*Schermata consenso OAuth*):
- Tipo utente: **Esterno**.
- Nome app: **Immaginia** · Email di supporto: la tua · Logo (facoltativo).
- **Domini autorizzati**: `immaginia.com`.
- **Privacy Policy URL**: `https://www.immaginia.com/privacy`  ⟵ *serve la pagina (§4)*
- **Termini di servizio URL**: `https://www.immaginia.com/termini`  ⟵ *serve la pagina (§4)*
- In “Pubblicazione”: in stato **Testing** puoi far entrare fino a 100 utenti di
  test; per il pubblico vero premi **Pubblica app** (Google può mostrare un
  avviso “app non verificata” finché non completi la verifica — accettabile per
  un lancio soft; la verifica piena arriva dopo).

**b. Credenziali** (Google Cloud Console → *Credenziali* → *Crea credenziali* →
*ID client OAuth* → tipo **Applicazione web**):
- **Origini JavaScript autorizzate**: `https://www.immaginia.com`
- **URI di reindirizzamento autorizzati** (ESATTO):
  `https://www.immaginia.com/api/auth/callback/google`
  - (se usi anche il dominio Vercel: aggiungi
    `https://immaginia.vercel.app/api/auth/callback/google`)
- Copia **ID client** e **Client secret**.

**c. Su Vercel** (vedi §6): imposta
- `AUTH_GOOGLE_ID` = ID client
- `AUTH_GOOGLE_SECRET` = Client secret

---

## 3) 🔑 OAuth GitHub (accesso “Continua con GitHub”)

GitHub → *Settings* → *Developer settings* → *OAuth Apps* → **New OAuth App**:
- **Application name**: Immaginia
- **Homepage URL**: `https://www.immaginia.com`
- **Authorization callback URL** (ESATTO):
  `https://www.immaginia.com/api/auth/callback/github`
- Genera un **Client secret**, copia **Client ID** + secret.

**Su Vercel**:
- `AUTH_GITHUB_ID` = Client ID
- `AUTH_GITHUB_SECRET` = Client secret

> Puoi accendere anche uno solo dei due provider: i bottoni compaiono in modo
> indipendente. GitHub è il più veloce da configurare (nessuna schermata di
> consenso da verificare).

---

## 4) 📄 Pagine legali (prerequisito per Google) — ✅ FATTE (20/7)

Google **non approva** lo schermo di consenso senza un URL Privacy Policy (e in
pratica serve anche Termini). Ora ci sono ed è **live**:
- `https://www.immaginia.com/privacy`
- `https://www.immaginia.com/termini`

Testo grande e leggibile, autoritativo in italiano + versione inglese, link nel
footer e consenso sul sign-up. ⚠️ Sono una **bozza solida da far rivedere a un
legale** e da completare con i dati del Titolare (nel footer c’è ancora il
segnaposto `P.IVA IT0000000000`). Usa direttamente questi due URL nello schermo
di consenso Google (§2).

---

## 5) ✉️ Email transazionali (facoltativo ma consigliato)

Servono per “Password dimenticata” e per ricevere i feedback su
`info@immaginia.com`. Senza, l’app funziona ma quelle email non partono.

> **Aggiornamento 26/7 — la via consigliata non è più Vercel.** Su Vercel
> `SMTP_PASS` è marcata «Sensitive» e **dopo il salvataggio non è più
> rileggibile nemmeno dal proprietario**: se un giorno non sai più che password
> avevi messo, non puoi controllarla, puoi solo riscriverla. Dal 26/7 il server
> di posta si configura da **`/admin` → Impostazioni email**: la password si
> salva cifrata, non torna mai indietro, e c’è una **prova di invio vera** che
> riporta la risposta del server invece di dire «salvato» e basta. Le variabili
> qui sotto continuano a funzionare e restano valide come alternativa.
>
> ⚠️ Resta una cosa **tua** perché tocca il server, non il codice: oggi
> `mail.immaginia.com` risponde sulla 465 ma il certificato TLS è quello
> **autofirmato di Plesk**, quindi l’invio viene rifiutato. Serve un Let’s
> Encrypt e «proteggi il server di posta» in Plesk. Non ho disattivato la
> verifica del certificato: è una scelta di sicurezza, e non è mia.

Variabili su Vercel (`send-email.ts`):
- `SMTP_HOST`, `SMTP_PORT` (465 = SSL, 587 = STARTTLS), `SMTP_USER`, `SMTP_PASS`
- `EMAIL_FROM` (es. `Immaginia <info@immaginia.com>`)
- In alternativa, solo `RESEND_API_KEY` (fallback Resend).

---

## 6) ⚙️ Vercel — dove mettere le variabili

Progetto → **Settings** → **Environment Variables** → aggiungi (ambiente
**Production**, meglio anche **Preview**):

| Variabile | Valore | Note |
|---|---|---|
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | da §2 | login Google |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | da §3 | login GitHub |
| `AUTH_SECRET` | (già impostata) | firma le sessioni — **non toccare** |
| `AUTH_URL` | `https://www.immaginia.com` | consigliata, per callback certi |
| `BETA_OPEN_ACCESS` | `true` | tutti Pro gratis (già così) |
| `SMTP_*` / `EMAIL_FROM` | da §5 | facoltativo |

Poi **Redeploy** dall’ultimo deployment (le variabili si applicano al riavvio;
**nessuna modifica di codice** necessaria). ⚠️ Non impostare mai `NEXT_PUBLIC_E2E`
su Vercel (è solo per i test della CI).

---

## 7) ✅ Verifica dopo l’attivazione

1. Apri `https://www.immaginia.com/sign-in` → devono comparire i bottoni
   “Continua con Google/GitHub”.
2. Prova un login Google e uno GitHub → deve reindirizzare a `/dashboard`.
3. Crea un account email+password nuovo → verifica l’accesso e l’editor.
4. (Se SMTP attivo) prova “Password dimenticata” → arriva l’email.

---

## 8) Stripe / pagamenti → RIMANDATO

In beta aperta non serve. Il codice Stripe resta pronto: quando vorrai chiudere
la beta, basterà `BETA_OPEN_ACCESS=false` + le chiavi Stripe, senza riscrivere
nulla.

---

### In sintesi
Il **lancio email+password è già possibile oggi**. Per il lancio “completo” con
login social servono: le **chiavi OAuth** (tue, §2–3), le **pagine legali** (le
faccio io, §4) e, opzionale, l’**SMTP** (§5). Dimmi da dove partire.
