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
| Indirizzo IP | **`216.198.79.1`** (valore attuale in produzione, verificato 24/7; il vecchio `76.76.21.21` resta valido ma non è quello in uso) |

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

## ⚠️ DOVE VIVE DAVVERO IL DNS (verificato il 24-25/7)

**Il DNS autoritativo di `immaginia.com` è su ServerPlan, NON su Plesk.**

I nameserver che il mondo interroga sono:

```
NS1.DNS4USERVER.COM · NS2.DNS4USERVER.COM · NS3.DNS4USERVER.COM
```

La zona DNS visibile in **Plesk dichiara altri nameserver**
(`ns1/ns2.v02mup-primosugoogl.sphostserver.com`): è una **copia locale non
autoritativa**. Ci si può scrivere qualunque cosa — **nessuno la legge**. È
esattamente ciò che dice l'avviso arancione di Plesk («il nome di dominio non
risolve o risolve a un indirizzo IP diverso»).

Verifica fatta il 24/7 interrogando 8.8.8.8 e 1.1.1.1: nella zona pubblica
**non esiste alcun record TXT** — né la verifica Google, né l'SPF, né il DKIM,
benché in Plesk ci siano tutti.

| Record | In Plesk | Nel DNS pubblico (ServerPlan) |
|---|---|---|
| A apex → Vercel | ✅ | ✅ `216.198.79.1` |
| CNAME www → Vercel | ✅ | ✅ `2e1a144b4912de90.vercel-dns-017.com` |
| MX → mail | ✅ | ✅ (`mail.immaginia.com` → `77.39.213.118`) |
| TXT verifica Google | ✅ | ❌ assente |
| TXT SPF | ✅ | ❌ **assente** |
| TXT DKIM | ✅ | ❌ **assente** |

### Dove si modifica per davvero

ServerPlan → **I tuoi prodotti → Mantenimento Dominio → `immaginia.com`** →
pulsante **`⚙ Pannello DNS`** in alto a destra.

> 🛑 **Non usare "Modifica i DNS"** nella scheda *Gestione DNS*: quel pulsante
> cambia i **nameserver**, cioè sposta l'intera zona altrove — spegne sito e
> posta insieme. Serve il **Pannello DNS**, che modifica i record dentro la
> zona esistente.

### Come si aggiunge un record nel Pannello DNS di ServerPlan

L'editor è in stile PowerDNS. In fondo alla pagina c'è il form **Name / Type /
Content / Priority / TTL**:

- **Name vuoto = dominio radice** (sotto il campo compare il suffisso
  `.immaginia.com`, che viene aggiunto in automatico). Se il pannello rifiuta
  il campo vuoto, scrivere `immaginia.com`.
- Premere **`Add record`**, verificare che la riga compaia nell'elenco sopra,
  poi **`Save changes`**: senza il salvataggio la modifica non viene applicata.
- Se il contenuto TXT viene rifiutato, racchiuderlo fra virgolette doppie.

Zona verificata il 25/7: SOA, 3×NS, `A immaginia.com → 216.198.79.1`,
`MX → mail.immaginia.com`, `A mail/webmail → 77.39.213.118`,
`CNAME www → 2e1a144b4912de90.vercel-dns-017.com`. **Nessun TXT.**
Proprietario della zona: WEB AGENCY S.R.L.S.

### SPF e DKIM mancano nella zona pubblica

Non è un dettaglio estetico: senza SPF e DKIM pubblicati, le email inviate da
`@immaginia.com` non hanno nulla che ne dimostri l'autenticità e Gmail/Outlook
le trattano con sospetto. Il server di posta funziona; è la reputazione che non
regge. Da copiare nel Pannello DNS di ServerPlan, prendendo i valori esatti da
Plesk:

```
TXT   (name vuoto)         v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com ~all
TXT   default._domainkey   v=DKIM1; p=… (il valore lungo, per intero)
```

> ⚠️ **`~all`, non `-all`.** Il valore in Plesk finisce con `-all`: significa
> «tutto ciò che non è in questa lista va **rifiutato**». Pubblicarlo su un
> dominio che finora non aveva SPF è il modo classico per far sparire la posta:
> basta un mittente legittimo dimenticato (o un futuro provider transazionale
> per Immaginia) e quei messaggi vengono buttati, non messi in spam. `~all`
> li segna come sospetti senza distruggerli. Si stringe a `-all` dopo qualche
> settimana, verificato che non si perde nulla.

## Passo 3-bis — Verifica Google Search Console (record TXT)

> Marco, 24/7. Search Console chiede di dimostrare che il dominio è tuo. Il
> metodo **TXT sul DNS** verifica l'INTERO dominio (property "Dominio"), quindi
> vale anche per i sottodomini: è il migliore dei metodi disponibili.

**Nel Pannello DNS di ServerPlan** (vedi sopra: in Plesk non servirebbe a nulla):

| Campo | Valore |
|---|---|
| Tipo | **TXT** |
| Nome host | `immaginia.com.` — cioè il dominio **radice** (in alcuni Plesk si lascia vuoto o `@`) |
| Valore / Testo | `google-site-verification=Zt-tf_1e7-1zikCubcanwkHgcy2nCuHxos-fJS6Pfx4` |

### Tre trappole, in ordine di quanto fanno male

1. **Se esiste già un TXT sul dominio radice (tipicamente l'SPF,
   `v=spf1 ...`), NON aggiungere il testo dentro quello.** Va creato un
   **secondo record TXT separato**. Più TXT sullo stesso nome sono legittimi e
   convivono; accorparli invece **rompe l'SPF e la posta comincia a finire in
   spam**.
2. **Il valore va copiato per intero**, compreso il pezzo
   `google-site-verification=`. Non è un'etichetta: fa parte del testo.
3. **Nome host = dominio radice**, non `www`. Su `www` la verifica non passa.

Poi torna su Search Console e premi **VERIFICA**. Se dice che non trova il
record, non è un errore: la propagazione può richiedere da minuti a qualche
ora. Si controlla da riga di comando con:

```bash
nslookup -type=TXT immaginia.com
```

Quando fra le risposte compare la stringa `google-site-verification=…`, la
verifica passerà.

**MX, SPF, DKIM e autodiscover restano intoccati.** Questo è un record in più,
non una modifica a quelli esistenti.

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
