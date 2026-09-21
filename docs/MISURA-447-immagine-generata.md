# MISURA 447 — VOCE 117: la tabella delle immagini generate non sa cosa le ha generate

**21 settembre 2026** · voce **117** del registro, lettera 447 · tranche 0,
**zero codice** (l'unico file è questo). Misurata su `origin/main`@`09b20a3e`.
Il criterio, rilanciato:

> esito: **rosso**
> prova: admin-migrations.ts:1322 — "immagine_generata" conserva solo
> [chiave, userId, prompt, width, height, createdAt]: mancano modello,
> fornitore, esito, costo, stile, lingua (ne' un ALTER le aggiunge); e nessuna
> rotta Admin la legge (2 file in src/app/admin+api). Oggi di una generazione
> resta la chiave, 500 caratteri di prompt e le misure: il registro chiesto il
> 12/8 non esiste

**La notizia che la misura trova**: metà del registro ESISTE GIÀ, in un'altra
tabella. `generazione_ai` (v69, lettera 331) è la **cronologia** append-only
di ogni generazione cara — riuscita o fallita — con `operazione`, `modello`,
`esito`, `costoStimatoEuro`, `dettaglio` e `opzioni` jsonb (0015, lettera
268), già letta dalla console Admin (`admin-generazioni.ts` →
`leggiRegistroGenerazioni`). Ciò che manca è il **legame**: la cronologia non
porta la `chiave` dell'immagine, e la giacenza (`immagine_generata`) non porta
modello né costo. Una immagine conservata e la sua riga di costo sono
ingiuntabili oggi solo a occhio (userId + createdAt quasi uguali).

---

## 1 · LO SCHEMA DI OGGI

**DDL** (`admin-migrations.ts:1337-1355`, v39, voce 58 del 7/8):

| colonna | tipo | note |
|---|---|---|
| `chiave` | text PRIMARY KEY | il nome nello storage `generate/<userId>/…` |
| `userId` | text NOT NULL | |
| `prompt` | text NOT NULL DEFAULT '' | **troncato a 500 caratteri in scrittura** (`immagini-generate.ts:188`) |
| `width`, `height` | integer NOT NULL DEFAULT 0 | |
| `createdAt` | timestamp NOT NULL DEFAULT now() | |
| `rimossaIl` | timestamp NULL | aggiunte da `drizzle/0011_rimozione_raccolta.sql` (voce 135, lettera 227): NULL = in raccolta |
| `pesoByte` | integer NULL | il peso conteggiato fino alla rimozione |

Indice: `immagine_generata_user_idx ON (userId, createdAt DESC)` — le due sole
letture previste da v39. Drizzle: `schema.ts:1548-1561` (fuori snapshot per
scelta, com'era per 0011).

**Chi scrive** — un solo punto: `salvaImmagineGenerataConEsito`
(`immagini-generate.ts:146`, INSERT a `:185-191`, `ON CONFLICT DO NOTHING` =
idempotente per i retry). Lo chiama solo `tieni` (`ai.ts:131-165`), passato
come callback `conserva` alla pipeline di generazione (`ai.ts:189`) da ENTRAMBE
le strade (rotta sincrona e ritiro della coda). Nessun altro file scrive.

**Chi legge**:

| lettore | dove | che cosa chiede |
|---|---|---|
| la galleria «le tue immagini» | `elencaImmaginiGenerate` (`immagini-generate.ts:267`) | le ultime di questa persona |
| la potatura | `potaImmagini` (`immagini-generate.ts:242`) | chiave+data delle non rimosse |
| il servizio dei file | `api/files/[...chiave]/route.ts:74` | `rimossaIl` (rimossa → 404) |
| la riconciliazione storage | `storage-riconciliazione.ts:346` | tutte le chiavi, contro il bucket |
| la console Admin | `admin/generazioni/page.tsx:70-77` | giacenza JOIN user (chiave, prompt, misure, data, email, nome) + il registro `generazione_ai` via `leggiRegistroGenerazioni` |

## 2 · I QUATTRO CAMPI: DA DOVE VERREBBE IL VALORE

| campo | da dove viene al momento della generazione | file:riga |
|---|---|---|
| **modello** | **già calcolato e scritto nel registro**: `` `${SPACE.modello}${esito.da === "ripiego" ? " (ripiego)" : ""}` `` — oggi `black-forest-labs-flux-1-schnell.hf.space` | `ai.ts:496` (route) e `:769` (ritiro); la costante a `fornitori-immagine.ts:136` |
| **fornitore** | `SPACE.id` = `"space-flux-schnell"` — una strada sola oggi («una strada sola oggi, ma il ripiego si distingue», commento a `ai.ts:495`) | `fornitori-immagine.ts:135` |
| **esito** | **già noto nel writer stesso**: `EsitoTenuta` = `conservata \| spazio \| errore` + motivo (`immagini-generate.ts:127`, esiti a `:181/:194/:204/:208`). Ma attenzione: le righe della giacenza nascono SOLO quando l'esito è `conservata` — `spazio` ed `errore` tornano PRIMA dell'INSERT. L'esito dei fallimenti sta già nella cronologia (`ai.ts:497/:769`, `esito: ok\|errore`) | `immagini-generate.ts:127-215` |
| **costo** | `COSTI_STIMATI_EURO["generate-image"]` = 0,015 € — una costante già importabile lì. **Oggi generate-image NON scrive `costoStimatoEuro`**: le due `registraGenerazione` di ai.ts (`:492-508`, `:766-782`) non passano il campo → la colonna è NULL per l'operazione più frequente. L'unico che la passa è livelli (`livelli.ts:171`, 0,06 **riscritto a mano** — lo stesso numero di `COSTI_STIMATI_EURO["livelli"]`) | `features/ai/tetto.ts:37` |

Per gli altri due che il criterio chiede (la lettera ne elenca quattro):
`stile` è già noto nello stesso scope (`ai.ts:501`, opzioni.stile) e sta già
in `generazione_ai.opzioni`; `lingua` NON esiste come input del
generate-image di oggi — il flusso ha un prompt solo, nessun parametro lingua.

**Il punto cieco misurato**: `tieni`/`conserva` (`ai.ts:189`) ha firma
`(bytes, tipo, testo, misura)` — nessuno spazio per il modello. Il valore
c'è nello scope di chi chiama, ma non attraversa il confine della callback:
è QUESTO il difetto da colmare, qualunque strada si scelga al punto 3.

## 3 · LA MIGRAZIONE CHE DOVREBBBE ESSERCI (descritta, NON scritta — la applica il rito 194)

**Strada A — i quattro campi in giacenza (quello che la lettera immagina).**
`ALTER TABLE "immagine_generata" ADD COLUMN IF NOT EXISTS`: `modello text`,
`fornitore text`, `costoStimatoEuro double precision`, (`esito text` solo se
Marco vuole anche lì lo stato — vedi sopra che la giacenza contiene solo
conservate). Default per le righe vecchie: **NULL**, e due scelte per Marco:
(a) lasciare NULL per sempre — l'onestà di non ricostruire il passato; (b) un
UPDATE di retro-popolazione a `black-forest-labs-flux-1-schnell.hf.space` —
**storicamente vero** (la strada Space è unica dalla nascita della tabella,
v39 del 7/8) ma è il registro che si ricostruisce il passato: se si fa, va
detto nel commento della migrazione. Indici: NESSUNO nuovo serve alle letture
di oggi (filtro per userId+createdAt, esiste); un indice su `modello`
servirebbe solo a un Admin che aggrega per modello — da decidere col volume
vero (oggi `generazione_ai` ha solo `generazione_ai_created_idx`, le sue
aggregazioni sono full-scan e nessuno ne soffre).

**Strada B — il legame nella cronologia (quella che la misura RACCOMANDA far
scegliere a Marco).** Una sola colonna nuova: `generazione_ai.chiave text NULL`
(la chiave dell'immagine quando `esito = ok`), scritta dai due punti che
oggi già registrano (`ai.ts:492/:766` — la chiave torna dall'esito di
`conserva`). Il costo, il modello e l'esito restano nella LORO tabella
append-only, a una sola fonte del vero; la giacenza non si duplica; la
domanda «quanto mi è costata QUESTA immagine» diventa un JOIN. La colonna
`costoStimatoEuro` va popolata con `COSTI_STIMATI_EURO[operazione]` nei
call site che oggi non lo passano (generate-image compreso) — senza
riscriverlo a mano come il 0,06 dei livelli. Indice: `chiave` (lookup per
chiave dalla console).

In entrambe le strade la migrazione va nel migratore (`admin-migrations.ts`,
come v39/v69) e nel registro drizzle numerato (come 0011/0015), perché il
verde della coerenza legge entrambi.

## 4 · COSA DIVENTA RISPONDIBILE NELL'ADMIN

Oggi la console (`admin/generazioni`) mostra la giacenza **senza** provenienza
e il registro **senza** costo per generate-image (colonna NULL). Con A o B:

- **costo per modello / per fornitore**: `SUM(costoStimatoEuro) GROUP BY
  fornitore` — oggi il **bilancio previsionale** (lettera 440) stima i costi
  dai contatori di `consumo_ai` × listino (`MISURA-400`): le query qui
  diventerebbero il conto VERO per riga, fallimenti compresi (0 € ma GPU
  spesa: `dettaglio`/`esito` li contano);
- **tasso di fallimento per fornitore**: `COUNT(*) FILTER (esito='errore')
  GROUP BY fornitore` — oggi si può solo filtrare per esito, non per chi ha
  risposto male;
- **il costo dell'immagine singola**: dalla miniatura alla riga di costo
  (oggi ingiuntabile, punto 2);
- **le domande di `admin-consumi`** (`GET /api/admin/consumi`, totale/per-
  tipo/top-10 su `consumo_ai`) restano contatori di successi: il costo VERO
  per utente passa dalla cronologia, non dai contatori — le due letture si
  incrociano.

## 5 · PRIVACY: CONFERMATO

Il prompt è già salvato, con il motivo scritto nella migrazione
(`admin-migrations.ts:1326-1331`: «l'unico modo di RICONOSCERE un'immagine in
una griglia di cento miniature»), troncato a 500 caratteri in scrittura
(`immagini-generate.ts:188`) e a 2.000 nel registro (`ai.ts:506`). I quattro
campi nuovi sono: **due stringhe tecniche** (il nome del modello, l'id del
fornitore), **uno stato** enumerato e **un numero** (euro). Nessuno dei
quattro identifica una persona, nessuno è testo libero, nessuno amplia la
superficie esposta: la riga resta agganciata a `userId`, e l'unico accesso
con email (page.tsx:74, LEFT JOIN user) passa già dalla guardia dei ruoli
(`RUOLI_AMMESSI`, page.tsx:62-68). La misura conferma: **i quattro campi non
aggiungono dati personali**.

---

*Ricevuta — la tabella campo → fonte → file:riga è al punto 2. Zero codice,
zero migrazioni: questo documento è l'unico file.*
