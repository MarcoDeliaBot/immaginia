# Far vivere Immaginia su immaginia.com — guida DNS (Plesk)

> Situazione: `immaginia.com` è su Plesk (registrar/hosting tuo), l'app è su
> Vercel (`immaginia.vercel.app`). Vogliamo che aprendo **immaginia.com** si
> veda l'app, **senza toccare la posta** che hai già su Plesk.

## ⚠️ Le due regole d'oro (per non rompere la mail)

1. **NON cambiare i nameserver** verso Vercel. Cambiando i NS sposteresti
   TUTTA la gestione DNS (inclusa la posta) su Vercel, e la tua email su
   Plesk smetterebbe di funzionare. Restiamo su Plesk e aggiungiamo solo
   due record.
2. **NON toccare i record MX** (e gli eventuali `mail`, `webmail`, `SPF`,
   `DKIM`, `autodiscover`). Quelli fanno funzionare la posta: si lasciano
   esattamente come sono.

## Passo 1 — Aggiungi il dominio su Vercel (2 minuti)

1. Vercel → progetto **immaginia** → **Settings** → **Domains** → **Add**.
2. Scrivi `immaginia.com` e conferma. Vercel proporrà anche `www.immaginia.com`:
   accetta (aggiunge il www che rimanda all'apex — comodo).
3. Vercel ti mostrerà **i valori ESATTI da copiare**. Tienili aperti: sono
   la fonte di verità. I valori qui sotto sono quelli standard 2026, ma **se
   Vercel te ne mostra di diversi, valgono i suoi**.

## Passo 2 — Aggiungi 2 record nel DNS di Plesk

Plesk → il dominio `immaginia.com` → riquadro **Hosting e DNS** → **DNS**
(l'icona col mappamondo nella tua schermata) → **Aggiungi record**.

### Record A — per immaginia.com "nudo" (apex)

| Campo | Valore |
|---|---|
| Tipo | **A** |
| Nome host | `immaginia.com.` (o lascia vuoto / `@` — è il dominio radice) |
| Indirizzo IP | **`76.76.21.21`** |

> `76.76.21.21` è l'IP anycast di Vercel per gli apex. Se in Plesk esiste
> già un record **A** per `immaginia.com` che punta altrove, **modificalo**
> con questo IP invece di crearne un secondo (due A in conflitto = sito che
> "balla").

### Record CNAME — per www.immaginia.com

| Campo | Valore |
|---|---|
| Tipo | **CNAME** |
| Nome host | `www.immaginia.com.` (cioè `www`) |
| Punta a | **il valore che ti mostra Vercel** (es. `xxxxxxxx.vercel-dns-017.com`) |

> ⚠️ Novità 2026: il target del CNAME **non è più** il vecchio
> `cname.vercel-dns.com`, ma un valore **specifico del tuo progetto** (una
> stringa tipo `d1d4fc829fe7bc7c.vercel-dns-017.com`). **Copia quello che
> vedi nella pagina Domains di Vercel**, non inventarlo.

## Passo 3 — Aspetta e verifica

- La propagazione DNS richiede da pochi minuti a qualche ora (di solito
  < 1 ora con Plesk).
- Nella pagina **Domains** di Vercel lo stato passerà a **Valid
  Configuration** con la spunta verde. Vercel emette in automatico il
  certificato **HTTPS** (Let's Encrypt): non devi fare nulla lato SSL.
- Prova: apri `https://immaginia.com` e `https://www.immaginia.com`.

## Passo 4 — Dopo che il dominio è verde (tocca a me)

Quando immaginia.com risponde, avvisami: aggiorno io nel codice/ambiente
- `NEXTAUTH_URL` → `https://immaginia.com` (login e sessioni sul dominio giusto);
- gli URL di redirect OAuth (Google/GitHub) quando attiverai quelle chiavi;
- il mittente email `EMAIL_FROM` su `info@immaginia.com` (col tuo SMTP).

## Riepilogo super-corto

| Cosa | Tipo | Nome | Valore |
|---|---|---|---|
| Sito (apex) | A | `@` / `immaginia.com` | `76.76.21.21` |
| Sito (www) | CNAME | `www` | *(quello che mostra Vercel)* |
| Posta | MX + SPF/DKIM | — | **NON TOCCARE** |

Nessun nameserver da cambiare. La posta resta intatta. 🎯
