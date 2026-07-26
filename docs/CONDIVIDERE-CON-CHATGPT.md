# Condividere lo sviluppo di Immaginia con ChatGPT (o altri assistenti)

> Risposta al punto 5 di Marco (19/7): "se volessi condividere lo sviluppo
> del progetto a ChatGPT quale prompt gli dovrei dare e quali permessi?"

> ⚠️ **Correzione del 26/7.** Questo documento diceva che il repository è
> pubblico. **Non lo è**: `MarcoDeliaBot/immaginia` è **privato** (verificato
> con `gh api repos/MarcoDeliaBot/immaginia --jq .visibility` → `private`).
> Era scritto il 19/7 e non è mai stato ricontrollato. Cambia la risposta:
> senza un permesso esplicito nessun assistente può leggere il codice.

## In breve
Il repository è **privato**. Nessun assistente esterno può leggerlo da solo:
o gli incolli tu i pezzi che servono, o gli concedi un accesso **in sola
lettura** limitato a questo repo. Quindi la risposta ha due parti:
(1) **quali permessi servono** — il minimo, e mai i segreti; (2) **quale
prompt** dare perché l'assistente capisca subito il progetto.

## 1. Permessi — cosa dare e cosa NON dare mai

**Non serve dare accesso in scrittura.** Per farti aiutare basta la lettura,
che sul repo pubblico è gratis. Tre scenari:

- **Modo semplice (consigliato):** incolli tu i file/pezzi di codice
  rilevanti nella chat. Attenzione: **il link a un file su GitHub non basta
  più**, perché il repo è privato e chi non ha accesso vede solo un 404.
- **Connettore GitHub / GPT personalizzato con accesso al repo:** se usi la
  funzione che collega ChatGPT a GitHub, concedi **solo LETTURA (read-only)**
  e **solo a questo repo**, non a tutto l'account. Mai accesso in scrittura:
  le modifiche le fai passare sempre da te (commit/PR), così nessun agente
  scrive sul `main` che va in produzione da solo.
- **Se un domani lo rendi pubblico:** allora il link a un file diventa
  sufficiente e non serve concedere nulla. Prima di farlo, però, ricordati che
  un repo pubblico espone anche la cronologia: va controllato che nessun
  commit passato contenga segreti.

**MAI condividere i segreti.** Non stanno su GitHub (sono nel `.env`, che è
git-ignored) e non devono finire in nessuna chat:
`DATABASE_URL` (Neon), `NEXTAUTH_SECRET`, le chiavi Hugging Face /
OpenRouter / Resend / UploadThing, e qualsiasi credenziale Vercel.
Se ti servisse mostrare la *forma* delle variabili, condividi un
`.env.example` con i nomi e valori finti, mai quelli veri.

## 2. Prompt-tipo da dare a ChatGPT

Incollagli questo come primo messaggio (adattando la richiesta finale):

```
Sei un ingegnere senior full-stack. Mi aiuti a sviluppare "Immaginia", un
editor grafico web gratuito (un clone di Canva) — repo pubblico:
github.com/MarcoDeliaBot/immaginia

Stack: Next.js 14 (App Router) + React 18 + TypeScript · Fabric.js 5.3 per
il canvas · API con Hono · Drizzle ORM + Neon Postgres · NextAuth ·
Tailwind/shadcn. Deploy: push su main → Vercel automatico.

Regole del progetto:
- Solo AI gratuite (Hugging Face FLUX per immagini, OpenRouter :free per testo).
- Solo codice con licenza MIT/Apache/BSD; GPL/AGPL/CC-NC solo come ispirazione.
- L'app è in inglese nativo con i18n (32 lingue); le stringhe nuove vanno in
  src/lib/i18n/en.ts + it.ts, mai hardcoded.
- Una modifica per volta, con verifica, testi UI grandi e leggibili.

Ti incollo i file rilevanti quando serve. Prima di proporre codice, se un
dettaglio non è chiaro, chiedimelo.

Richiesta di oggi: <qui descrivi cosa vuoi — es. "aggiungere una feature X",
"rivedere il file Y", "trovare un bug in Z">.
```

Perché funziona: gli dai **ruolo**, **contesto** (cos'è + stack), **vincoli**
(le regole non negoziabili), e gli dici di **chiedere prima di sbagliare**.
Poi, per ogni compito, incolli i 1–3 file davvero coinvolti: meglio pochi
file giusti che l'intero repo.

## Nota
ChatGPT non può clonare da solo un repo se non ha il connettore attivo: nel
dubbio, il metodo "incollo io i file" è sempre quello che funziona ovunque e
ti tiene il pieno controllo di cosa esce dal progetto.
