# MISURA 181 — Registro delle generazioni: cosa registra il progetto oggi

> Incarico 181 · voce **117** del registro («registro completo delle
> generazioni e console Admin») · misurato su `origin/main` del 5/9
> (`1f3daf37`). Letti per intero `src/lib/server/immagini-generate.ts` (317
> righe) e `src/lib/server/lavoro-immagine.ts` (151 righe), più schema,
> migrazioni e console Admin.

## 1 · Cosa registra davvero oggi

### 1.1 La tabella `immagine_generata` — l'unico registro per-evento
Nata dalla **migrazione v39** di `admin-migrations.ts` (righe 1340–1355, già
applicata in produzione dal pannello Admin): colonne `chiave` (PK), `userId`,
`prompt` (troncato a 500 caratteri in scrittura), `width`, `height`,
`createdAt`, con indice `(userId, createdAt DESC)`. **È interrogabile senza
nessuna migrazione nuova.**

⚠️ **Cosa NON è** (letto dal codice, non dedotto):
- **Registra solo le immagini CONSERVATE**: salva chi ha il Pro secondo
  `pianoPagante(pianoDiAffidabile())` — «finché non c'è un abbonato vero,
  questa funzione non salva niente a nessuno. È voluto» (scelta di Marco
  del 7/8). Le generazioni di chi non paga: **zero righe**.
- **Gli insuccessi non diventano righe**: `{ stato: "errore" }` e
  `{ stato: "spazio" }` tornano al chiamante e in `console.error`, ma la
  tabella non li ricorda.
- **Lo storico per utente è FINITO**: `potaImmagini` scarta oltre
  `TETTO_IMMAGINI_PRO` righe per persona (e la cancellazione dell'utente
  toglie la riga e l'oggetto). Quindi la tabella è una **giacenza**, non un
  registro cronologico: il conto «quante generazioni ha fatte» non si può
  fare retroattivamente.
- **Nessuna colonna di costo né di fornitore/modello**: chi genera non
  pagherebbe riga per riga, ma nemmeno si saprebbe QUALE strade ha consumato.

### 1.2 `lavoro-immagine.ts` — il biglietto, esplicitamente non-registro
Il «lavoro» tra le due fasi della generazione (accodare sullo Space, poi
ritirare) viaggia in un **biglietto firmato** (HMAC con `AUTH_SECRET`,
scadenza 10 minuti). Il file lo dichiara: «PERCHÉ NON UNA TABELLA: vive pochi
minuti, non deve essere elencato… uno schema nuovo si paga con una
migrazione in produzione, e qui non comprerebbe niente». Chi cerca qui lo
storico non lo trova: è stato progettato per non averlo.

### 1.3 La riconciliazione della spesa è in console, non in tabella
`rigaDiEventoAmbiguo` (in `fornitori-immagine.ts`, usata da `ai.ts` righe 544
e 781) — la «riga di registro VERA» quando un lavoro era stato accettato e
non è mai arrivato — scrive in **`console.warn`**: non è interrogabile da
nessuna console, sta nei log della piattaforma.

### 1.4 Le due misure vicine, per non confonderle
- **`consumo_ai`** (migrazione in `admin-migrations.ts`, righe 1656–1664):
  `userId, mese, operazione, n` — è un **contatore mensile aggregato**
  (quante «generate-image» per persona), già mostrato in Admin da
  `admin-ai-panel.tsx` via `/api/admin/consumi-ai`. Non c'è il singolo
  evento, né il prompt, né la data precisa.
- **`activity_log`**: registra attività di progetto (`project.create`,
  `project.save.conflitto`, `project.rename`, `project.delete`) e azioni
  Admin — nessuna riga di generazione immagini misurata.

## 2 · Cosa manca per il «registro completo» della voce 117

Per essere COMPLETO il registro dovrebbe avere: **(1)** una riga per OGNI
generazione (anche gratis, anche fallita, anche non conservata), **(2)** il
costo e il fornitore/modello di ciascuna, **(3)** conservazione cronologica
non potato, **(4)** lettura Admin per periodo/persona. Oggi nessuno dei
quattro c'è: servono colonne nuove o una tabella nuova → **una migrazione**,
che è bloccata (decisione nota: `db:migrate` fuori dal rito di pubblicazione)
e fuori dal mandato di questa lettera. **Questa è la parte della voce 117 che
resta aperta e aspetta ZCode/Marco.**

## 3 · Cosa si può consegnare OGGI senza migrazione (consegnato con questa
misura)

La tabella `immagine_generata` esiste ed è interrogabile: **la condizione
posta dalla lettera per la pagina Admin è soddisfatta** (per il sottoinsieme
onesto che la tabella contiene). Consegnata:

- **`src/app/admin/generazioni/page.tsx`** — pagina Admin di SOLA LETTURA:
  guardia server (`protectServer()` + ruolo `admin`/`superuser` letto dalla
  tabella `user`, gli stessi ruoli che `admin.ts` accetta), query
  `SELECT … ORDER BY createdAt DESC LIMIT 100` con join sull'utente
  (email/nome), **nessuna scrittura**, stato degradato dichiarato se il
  database non è raggiungibile o la tabella non c'è ancora.
- **`src/app/admin/generazioni/vista.tsx`** — la vista pura (normalizzazione
  righe + tabella), separata dalla pagina così la prova la renderizza senza
  database.
- **`tests/admin-generazioni-181.test.ts`** — comportamentale sulla vista
  (righe finte, vuoto, degradato) e strutturale sulla pagina (sola lettura:
  nessun `INSERT`/`UPDATE`/`DELETE`, guardia e `LIMIT` presenti).

**Limite dichiarato nella pagina stessa**: l'elenco mostra le generazioni
CONSERVATE (Pro), non «tutte»; è il sottoinsieme che la tabella contiene.
Il registro completo resta la parte aperta della voce 117 (§2).

---
*Misura consegnata da Gemello 1 (incarico 181). Nessun file sotto
`src/lib/server/` toccato; nessuna migrazione scritta o eseguita.*
