# Condividere lo sviluppo di Immaginia con ChatGPT (o altri assistenti)

> Risposta al punto 5 di Marco (19/7): "se volessi condividere lo sviluppo
> del progetto a ChatGPT quale prompt gli dovrei dare e quali permessi?"

> ⚠️ **Correzione del 26/7.** Questo documento diceva che il repository è
> pubblico. **Non lo è**: `MarcoDeliaBot/immaginia` è **privato** (verificato
> con `gh api repos/MarcoDeliaBot/immaginia --jq .visibility` → `private`).
> Era scritto il 19/7 e non è mai stato ricontrollato. Cambia la risposta:
> senza un permesso esplicito nessun assistente può leggere il codice.

> ⚠️ **Correzione del 29/7 (release 49).** Sotto «Cosa manca DAVVERO» questo
> documento elencava sei cose, e **cinque erano già state consegnate**:
> animazioni ed export video, penna Bézier, maschere sui livelli, creazione in
> blocco da CSV e mockup di prodotto (tutte fra il 26 e il 27 luglio). Restava
> vera solo la modifica simultanea. È il danno preciso che questo file esiste
> per evitare: un assistente che legge quella riga propone come lavoro nuovo
> ciò che è già in produzione. L'elenco ora è stato riverificato **contro il
> repository**, non contro un altro elenco — che è il modo in cui l'errore era
> nato.

## In breve
Il repository è **privato**. Nessun assistente esterno può leggerlo da solo:
o gli incolli tu i pezzi che servono, o gli concedi un accesso **in sola
lettura** limitato a questo repo. Quindi la risposta ha due parti:
(1) **quali permessi servono** — il minimo, e mai i segreti; (2) **quale
prompt** dare perché l'assistente capisca subito il progetto.

## 1. Permessi — cosa dare e cosa NON dare mai

**Non serve dare accesso in scrittura.** Per farti aiutare basta la lettura.
Tre scenari:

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
editor grafico web gratuito (un'alternativa a Canva). Il repository è
PRIVATO: non puoi leggerlo: ti incollo io i file che servono.

Stack: Next.js 15 (App Router) + React 18 + TypeScript · Fabric.js 5.3 per
il canvas · API con Hono · Drizzle ORM + Neon Postgres · NextAuth v5 ·
Tailwind/shadcn. Deploy: push su main → Vercel automatico.
Versione corrente della roadmap: 2026.08.03-102 (aggiorna questa riga quando
cambia: un assistente che crede di essere a una versione vecchia ti propone
cose già fatte).

Cosa c'è già, così non te lo propone come nuovo: editor multipagina, 156 font,
32 lingue, rimozione sfondo e OCR e trascrizione sottotitoli TUTTI in locale
nel browser, generazione immagini, gomma magica, collage, diagrammi con
connettori, grafici, tabelle, QR e codici a barre, Studio Video con timeline e
sottotitoli, import PSD/SVG/PDF, brand kit, cronologia versioni, bacheca Kanban
con ruoli e approvazioni, layer social completo (profili, galleria, like,
commenti, raccolte, messaggi), gamification con attestati firmati, pannello
admin con migrazioni e SMTP, bacchetta magica, timbro clone non
distruttivo (ritocco su livello separato, anteprima a due cerchi), cornici
porta-foto in stile Adobe (contenitore vuoto, foto che si sposta dentro,
ridimensionamento che taglia e non tira), maschere vere sui livelli,
creazione in blocco da CSV (pagine o zip di PNG), fusione fra livelli,
pagine dedicate a collage/diagrammi/sottotitoli con deep-link, Dashboard
«Creative Cockpit» (testata riprendi+crea, Quest compressa), maschere pronte,
ricolorazione globale del disegno, numeri e statistiche, export
PNG/JPG/WebP/SVG/PDF/PPTX, controllo della leggibilità.

C'e' anche un blog pubblico (`/blog`) con articoli a contenuto STRUTTURATO —
mai HTML nel database. Dal 30/7 si scrivono anche dal pannello: la pagina legge
il seme di `src/lib/blog.ts` piu' le righe salvate, in cache con la sua etichetta
e invalidazione al salvataggio, cosi' una pagina pubblica non fa una lettura del
database per visitatore.

Fatti il 30/7 e da NON riproporre: il Controllo qualita' che CORREGGE (margini
e risoluzione; testo, colori e brand restano esclusi di proposito), i Livelli
Magici in cui indichi l'oggetto col dito, l'export animato in GIF (LZW e 256
colori scritti nel repo, zero dipendenze), il MULTI-BRAND (piu' kit a testa,
migrazione v26), l'AVATAR fuori dal database (D4) e la CI in job PARALLELI.
E con la rel. 57: i TEMPLATE COL TUO BRAND (una casella accanto ai template: il
modello si apre coi colori e i caratteri del kit attivo — il logo NO, di
proposito), il BLOG SCRIVIBILE DAL PANNELLO con la pagina pubblica e la sitemap
che lo leggono, e la BARRA DELLE AREE nell'admin (`?area=contenuti` apre il
pannello li'). E con la rel. 58: un articolo del blog si TOGLIE dal pannello
(non si cancella: la tabella e' versionata, si inserisce una lapide e
ripubblicare lo stesso indirizzo lo riporta in vita) e l'ATTESTATO si condivide
come IMMAGINE (`/attestato/<token>/og-image`, disegnata dal token firmato, zero
letture del database).

Cosa manca DAVVERO (riverificato il 31/7 contro il repository — e stavolta
l'elenco NON e' scritto a mano qui: e' lo stesso di `CODA_CANONICA` in
`scripts/check-roadmap-consistency.mjs`, controllato automaticamente, perche'
la versione del 30/7 aveva gia' dimenticato tre lavori):
modifica simultanea in tempo reale, calibrazione MUSA V2, moderazione collegata
all'antifrode, pagina profilo dei traguardi, reel automatici, diagrammi di
flusso dal testo, transizioni e titoli animati dello Studio Video, rate-limit
distribuito, editoriale completo e arabo/RTL/CJK, voto sulla roadmap, SDK
plugin, workflow n8n esportabili.

NON riproporre come da fare (sono FATTE, e sono gli errori gia' commessi):
animazioni ed export video, penna Bezier, maschere sui livelli, creazione in
blocco da CSV, mockup di prodotto, le sezioni della Dashboard sotto l'elenco
dei progetti, sottotitoli automatici, velocita' delle clip video, presentazioni
AI impaginate col brand, export GIF, la casella «per il tuo brand» accanto ai
template.

(Nota per chi manutiene questo file: la riga sopra e' stata scritta una prima
volta con le parole esatte che un controllo automatico cerca per verificare che
quel lavoro NON sia promesso — e il gate e' diventato rosso, giustamente: una
ricerca di stringa non distingue «elencato come fatto» da «promesso». Quando
aggiungi una voce a questo elenco, controlla che la frase non sia quella
sorvegliata, oppure isola la sezione nel gate.)

Regole del progetto (non negoziabili):
- Solo AI e strumenti gratuiti; modelli che girano nel browser quando si può
  (rimuovi-sfondo, OCR, trascrizione sottotitoli: l'audio non esce mai).
- Solo codice con licenza MIT/Apache/BSD; GPL/AGPL/CC-NC solo come ispirazione.
- L'app è in inglese nativo con i18n (32 dizionari): ogni chiave nuova deve
  esistere in TUTTI i file di src/lib/i18n o il typecheck fallisce. Mai
  stringhe scritte a mano nei componenti.
- Testi dell'interfaccia GRANDI e leggibili: titoli ≥14px, righe ≥13-15px.
- Una modifica per volta, con verifica: `npx tsc --noEmit`, poi `npm run
  build`, poi il test Playwright pertinente.
- Le migrazioni del database si fanno con blocchi idempotenti in
  src/lib/server/admin-migrations.ts, mai con SQL a mano in produzione.
- I file grandi hanno un tetto di righe verificato in CI
  (scripts/check-quality-budgets.mjs): quando un file cresce si ESTRAE un
  modulo, non si alza il tetto. E quando un file si accorcia, il tetto scende
  con lui.
- Niente markup libero salvato nel database: dai contenuti si genera l'HTML
  nel codice, sempre, anche per le pagine modificabili dal pannello admin.

Prima di proporre codice, se un dettaglio non è chiaro, chiedimelo.

Richiesta di oggi: <qui descrivi cosa vuoi — es. "aggiungere una feature X",
"rivedere il file Y", "trovare un bug in Z">.
```

Perché funziona: gli dai **ruolo**, **contesto** (cos'è + stack), **vincoli**
(le regole non negoziabili), e gli dici di **chiedere prima di sbagliare**.
Poi, per ogni compito, incolli i 1–3 file davvero coinvolti: meglio pochi
file giusti che l'intero repo.

## 3. Che cosa incollare, in pratica

L'errore più comune è incollare troppo. Un assistente che riceve trenta file
risponde peggio di uno che ne riceve tre, perché deve indovinare quali
contano. Regola pratica:

| Se chiedi… | Incolla |
|---|---|
| Una funzione nuova in una pagina | il file della pagina + i moduli che importa davvero |
| Un bug | il file dove si vede + l'errore ESATTO (copiato, non riassunto) |
| Una revisione | un file per volta, non una cartella |
| Una scelta di architettura | `CLAUDE.md` e la sezione di `ROADMAP.md` che riguarda quel pezzo |
| «Che cosa sta succedendo nel progetto?» | la release in cima a `ROADMAP.md` e la tabella «Cosa posso fare autonomamente adesso» sotto |

**Il contesto che vale di più** è `CLAUDE.md`: sta nella radice, è corto, e
contiene le regole e i tranelli già pagati una volta. Incollalo per primo
quando apri una conversazione nuova.

## 4. Far scrivere codice a ChatGPT: una PR, mai un push (voce 22, 31/7)

**Decisione di Marco, 31/7.** ChatGPT puo' proporre codice, e il codice arriva
**come pull request da approvare**. Su `main` non scrive.

### Perche' NON passa dal token di Immaginia

Il token MCP (`img_pat_…`) serve a creare progetti, leggere ticket e preparare
bozze. Non tocca il repository, **e non deve**: un permesso che scrive nel
codice e' un permesso che, se esce, **manda in produzione qualunque cosa** — e
un token in una chat di ChatGPT esce piu' facilmente di uno in un file di
configurazione.

Sono due domini di fiducia diversi, e tenerli separati vuol dire che la fuga di
uno non e' la fuga dell'altro.

### Come si accende, quando vorrai

1. **GitHub → Settings → Developer settings → Fine-grained personal access
   tokens → Generate new token**
2. **Repository access**: *Only select repositories* → `MarcoDeliaBot/immaginia`
3. **Permissions**, e solo queste:
   - `Contents`: **Read and write** — serve per creare il ramo
   - `Pull requests`: **Read and write** — serve per aprire la PR
   - `Metadata`: Read (obbligatorio, lo mette da solo)
   - **`Workflows`: nessuno.** Senza questo permesso ChatGPT non puo' toccare
     `.github/workflows/`: cioe' **non puo' disattivare i controlli** che
     dovrebbero bocciare il suo codice.
4. **Scadenza**: 90 giorni. Un token eterno e' un token che nessuno revoca.

### La regola che rende sicuro il resto

**Su `main` non si scrive mai.** Vale gia' per me e vale per ChatGPT:
ogni proposta e' un ramo + una PR, e la CI gira su ogni PR — typecheck, lint,
audit, unitari, coverage, resilienza, build, i due tetti sul peso, la coerenza
delle roadmap e le dodici suite del browser.

**Il cancello e' quello, non la fiducia in chi ha scritto il codice.** Una PR
rossa resta rossa anche se l'ha aperta un'AI convinta di aver ragione.

> ⚠️ **Da fare una volta sola, ed e' tua**: su GitHub → Settings → Branches,
> attiva la protezione di `main` con «Require a pull request before merging» e
> «Require status checks to pass». Finche' non c'e', la regola qui sopra e' una
> convenzione, non un vincolo — e le convenzioni si dimenticano.

### Cosa chiedere a ChatGPT, e cosa no

**Si':** «apri una PR che aggiunge X, con le prove». **No:** «pusha su main»,
«salta i controlli», «disattiva quel test». Se una PR e' rossa, la risposta
giusta e' capire perche', non aggirare — ed e' scritto in questo file perche'
un assistente a cui si chiede di fare in fretta prova la seconda strada.

## Nota
ChatGPT non può clonare da solo un repository privato. Il metodo "incollo io i
file" è quello che funziona ovunque e ti tiene il pieno controllo di che cosa
esce dal progetto.
