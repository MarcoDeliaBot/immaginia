# Attivare l'accesso con Google e GitHub — guida esatta

**Perché ora non funziona:** il codice è già pronto e identico a quello dei
cloni che "funzionano". L'unica cosa che manca sono le **credenziali OAuth
reali**. Nel `.env` ci sono valori-segnaposto (`placeholder`), quindi
Immaginia — di proposito — non mostra nemmeno i bottoni Google/GitHub finché
non ci sono chiavi vere. Appena le incolli su Vercel, i bottoni compaiono da
soli e l'accesso funziona. **Nessun nuovo deploy di codice richiesto.**

Servono ~10 minuti e i tuoi account Google e GitHub. Solo tu puoi farlo:
le app OAuth sono legate alla tua identità.

---

## Le 4 chiavi che dobbiamo ottenere

| Variabile Vercel      | Da dove viene            |
|-----------------------|--------------------------|
| `AUTH_GOOGLE_ID`      | Google Cloud Console     |
| `AUTH_GOOGLE_SECRET`  | Google Cloud Console     |
| `AUTH_GITHUB_ID`      | GitHub Developer Settings|
| `AUTH_GITHUB_SECRET`  | GitHub Developer Settings|

E assicurati che su Vercel esistano già anche:
`AUTH_SECRET` (una stringa casuale lunga), `AUTH_TRUST_HOST=true` e
`NEXTAUTH_URL=https://immaginia.vercel.app` (o il dominio finale).

---

## 1) Google — 5 minuti

1. Vai su https://console.cloud.google.com/ → in alto crea/scegli un
   progetto (es. "Immaginia").
2. Menu → **API e servizi → Schermata consenso OAuth**.
   - Tipo utente: **Esterno** → Crea.
   - Nome app: `Immaginia`. Email di assistenza: la tua. Salva e continua
     fino in fondo (gli scope di default bastano).
   - In "Utenti di test" aggiungi la tua email finché l'app è in modalità
     test (poi potrai pubblicarla).
3. Menu → **API e servizi → Credenziali → Crea credenziali → ID client
   OAuth**.
   - Tipo di applicazione: **Applicazione web**.
   - **Origini JavaScript autorizzate:**
     ```
     https://immaginia.vercel.app
     http://localhost:3000
     ```
   - **URI di reindirizzamento autorizzati** (INCOLLA ESATTAMENTE questi —
     è il punto in cui quasi tutti sbagliano):
     ```
     https://immaginia.vercel.app/api/auth/callback/google
     http://localhost:3000/api/auth/callback/google
     ```
   - Crea. Copia **ID client** → sarà `AUTH_GOOGLE_ID`; **Client secret**
     → `AUTH_GOOGLE_SECRET`.

---

## 2) GitHub — 3 minuti

1. Vai su https://github.com/settings/developers → **OAuth Apps** →
   **New OAuth App**.
2. Compila:
   - **Application name:** `Immaginia`
   - **Homepage URL:** `https://immaginia.vercel.app`
   - **Authorization callback URL** (ESATTO):
     ```
     https://immaginia.vercel.app/api/auth/callback/github
     ```
     (GitHub accetta un solo callback per app: per provare in locale crea
     una seconda OAuth App con `http://localhost:3000/api/auth/callback/github`.)
3. **Register application.** Copia il **Client ID** → `AUTH_GITHUB_ID`.
   Poi **Generate a new client secret** → copia il valore →
   `AUTH_GITHUB_SECRET` (si vede una volta sola).

---

## 3) Incolla su Vercel — 2 minuti

1. https://vercel.com → progetto **immaginia** → **Settings → Environment
   Variables**.
2. Aggiungi le 4 variabili (ambiente: **Production** e, se vuoi provarlo
   nei preview, anche **Preview**):
   - `AUTH_GOOGLE_ID` = *(ID client Google)*
   - `AUTH_GOOGLE_SECRET` = *(secret Google)*
   - `AUTH_GITHUB_ID` = *(Client ID GitHub)*
   - `AUTH_GITHUB_SECRET` = *(secret GitHub)*
3. Verifica che ci siano anche `AUTH_SECRET`, `AUTH_TRUST_HOST=true`,
   `NEXTAUTH_URL=https://immaginia.vercel.app`.
4. **Deployments → l'ultimo → ⋯ → Redeploy** (serve un redeploy perché le
   nuove env entrino in vigore).

Fatto: su `/sign-in` compaiono "Continue with Google" e "Continue with
GitHub" e l'accesso funziona. Se un bottone non appare, quella chiave
manca o è ancora `placeholder`.

---

## Errori tipici (li conosco già, così non ci perdi tempo)

- **`redirect_uri_mismatch` (Google):** l'URI in Console non è
  IDENTICO a `https://immaginia.vercel.app/api/auth/callback/google`.
  Niente slash finale, `https` non `http`, dominio esatto.
- **`The redirect_uri is not associated…` (GitHub):** stessa cosa, il
  callback dell'OAuth App non combacia col dominio da cui accedi.
- **Bottone non compare:** la env non è su Production, oppure è rimasta
  `placeholder`, oppure manca il redeploy.
- **Dominio finale immaginia.com:** quando passi al dominio vero, aggiungi
  i corrispondenti redirect URI (`https://immaginia.com/api/auth/callback/...`)
  e aggiorna `NEXTAUTH_URL`.

Quando le hai create, mandami pure un "fatto": verifico il flusso completo
end-to-end con un test.
