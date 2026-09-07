# PROPOSTA 321 — Un agente che pubblica sui social ogni giorno (voce 94)

**Misurata**: 5/9/2026, base `origin/main`@`53fb78aa`. **Zero file di produzione toccati** — un solo documento.

**Verdetto in una riga**: la voce 94 è la PROMOZIONE DI IMMAGINIA STESSA (non
una funzione per i clienti), e la sua architettura NON è da inventare: vive
fuori dal clone, in **`C:\content-os\`**, ed è già scritta — tre brand,
`BRAND.md` come voce vincolata, coda con cancello d'approvazione di Marco,
Postiz self-hosted come pubblicatore, n8n come fattorino. Quello che manca non
è codice in questo repository: sono i gesti operativi di Marco (aprire i canali,
installare Postiz, rivedere tre BRAND.md) — nessuno dei quali è un accordo
commerciale con le piattaforme, ma tutti fuori dalla portata di un Gemello.

## 1 · Cosa significa davvero la voce 94 (con la fonte)

`docs/DOVE-SIAMO.md:696-702` — §54 · 94 · «Un agente che pubblica sui social
ogni giorno, **per Immaginia**» · 🟡 PARZIALE · 🌍 **Io + esterno**:

> Marco: «dobbiamo creare un agente che ogni giorno crei post per Immaginia…
> dobbiamo pubblicare dei post regolarmente sui social». ⚠️ Da non confondere
> con la voce 78 (come ci facciamo conoscere), che è la strategia: **questa è
> la macchina**. Il pezzo vive fuori da questo clone, in **C:\content-os\** con
> n8n e Postiz. Da Marco: gli account social del marchio, che sono suoi.

Quindi: **promozione propria**, non servizio ai clienti. La lettura «funzione
offerta ai clienti» non c'è da nessuna parte; quella che pubblica UN video di
un utente su richiesta è la voce 71 (altro giro, altro territorio).

## 2 · Cosa fa già `social.ts` (misurato)

`src/app/api/[[...route]]/social.ts` (1073 righe) **non è pubblicazione sui
social esterni**: è la community INTERNA di Immaginia — galleria pubblica,
like, commenti, feed esplora (`esploraGalleria`), segnalazioni, guardie di
scrittura, moderazione (`statoModerazione`). Gli unici richiami ai social
esterni sono le **cache di anteprima per i link condivisi**
(`TAG_META_DESIGN`/`TAG_OG_DESIGN`, riga 17: le card OG quando qualcuno incolla
un link di Immaginia). Zero ponti verso le API di Instagram/TikTok/Facebook.
La sonda della lettera è confermata: nessun cron social, nessun autopost.

Il cron che l'app ha già è un ALTRO tipo di macchina: `/api/cron/cestino` e
`/api/cron/storage` (vercel.json, `CRON_SECRET`, fallire chiusi) fanno
manutenzione interna — non pubblicano niente verso l'esterno.

## 3 · L'architettura: esiste già, ed è in `C:\content-os\`

Il banco è SUL DISCO DI QUESTA MACCHINA e il suo README è il progetto della
voce. La macchina in sei righe:

| stadio | chi | note |
| --- | --- | --- |
| idee e keyword | Claude Code + skill SEO | |
| copy | Claude Code, **vincolato al `BRAND.md`** | «gli agenti non decidono la voce del brand: la leggono» |
| visual | **Immaginia** | «ogni funzione dell'editor è un post» — il prodotto è la materia prima |
| coda | `queue/<brand>/` | bozze in attesa |
| **approvazione** | **Marco, una volta al giorno** | «niente si pubblica da solo, all'inizio» |
| pubblicazione | **Postiz self-hosted** (server Linux) | n8n come fattorino verso le API |
| archivio | `published/<brand>/` | per non ripetersi |

Per il brand Immaginia: canali **Instagram + TikTok** («il tutorial breve è il
formato che converte per un tool di grafica»), cadenza **1/giorno** («sostenibile
perché il prodotto genera materia prima da sé»). Il `BRAND.md` di Immaginia è
già scritto e serio: beta si dice, divieti lessicali espliciti («mai
"rivoluzionario", "game changer"…»), la regola dei cinque minuti («se un post
non contiene una cosa da fare nei prossimi cinque minuti, non è un post»).

**Lo stato onesto del banco (checklist del README, tutte aperte)**:
`BRAND.md` × 3 da rivedere con Marco · Postiz da installare sul server Linux ·
**canali social da aprire: nessuno esiste ancora** · dominio ScrapbookItalia da
chiarire · liberatoria foto per Agenzia Domestici.

## 4 · Il gesto che manca è di Marco (dichiarazione richiesta)

La voce NON dipende da un accordo commerciale con le piattaforme nel senso
della voce 71 (lì si pubblicano i CONTENUTI DEGLI UTENTI: serve un canale
commerciale). Qui si pubblicano i contenuti del MARCHIO sui canali del marchio,
con Postiz self-hosted: servono le app per sviluppatori standard dei singoli
social, che sono **account e credenziali di Marco** — la sua proprietà, la sua
approvazione, il suo server. Il Gemello non apre canali social e non installa
server: per questo la proposta si ferma qui, completa di architettura.

## 5 · Cosa serve perché «ogni giorno» diventi vero (in ordine)

1. **Marco**: rivede e firma i tre `BRAND.md` (bozze già scritte); apre i due
   canali Immaginia (Instagram, TikTok) e le app developer collegate a Postiz;
   fa installare Postiz sul server Linux.
2. **Un giro di codice (fuori da questo clone, nel banco content-os)**: le
   pipeline n8n che leggono `BRAND.md`, generano la bozza del giorno
   (visual chiesto a Immaginia via export/template, copy da Claude), la mettono
   in `queue/immaginia/` e — dopo il via di Marco — la consegnano a Postiz.
3. **Il cancello che si apre piano**: prime 2-3 settimane con approvazione
   umana quotidiana, poi i canali a basso rischio passano in automatico — è
   scritto nel README, e «automatico» significa che il cron consegna a Postiz
   il post già approvato in coda, mai che l'agente pubblica senza coda.
4. **Nel repo Immaginia (questo clone): NIENTE.** L'app fornisce i visual e
   resta il prodotto da mostrare; se un giorno servisse un cron in-app per
   preparare la bozza del giorno, il modello è già lì (`/api/cron/cestino`:
   segreto, fail-closed, idempotente) — ma non è necessario per chiudere la voce.
