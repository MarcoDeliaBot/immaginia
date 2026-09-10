# LETTERA D'INCARICO 217 — i numeri dei limiti AI entrano nel codice (voce 162, tranche 1; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: i numeri che hai deciso il 17/8 non sono nel codice: l'Ultra dice ancora
  1.500 (deciso 1.200) in 6 punti, e il tetto giornaliero (5 Free, 25 Pro, nessuno Ultra)
  non esiste da nessuna parte.
- **Cosa si fa**: i sei numeri in UN posto (`listino.ts`), ogni superficie li deriva; il
  conteggio per giorno accanto a quello per mese; il blocco al 5° e al 25° tentativo.
- **Chi**: Gemello 2, ramo `gemello2/217-numeri-limiti-ai`, 2-3 commit.
- **Fatto quando**: una prova rilegge i numeri dal codice e li confronta con la tabella qui
  sotto; «1.500» sparisce dai file che parlano di AI; il Free si ferma al 5° tentativo del
  giorno con un 429 che dice quando si sblocca.
- **Non si tocca**: nessun testo pubblico nuovo, nessun numero giornaliero in vetrina,
  nessuna chiave i18n, `check-roadmap-consistency.mjs`, `package.json`, `ROADMAP.md`.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. ROADMAP riga
> 1113 (voce 162): «I numeri, approvati da Marco il 17/8 e non più da discutere». Il ramo
> `claude/162-lucchetto` su origin è la LETTERA 162 (Segno Pro), non questa voce. Nessuna
> lettera in `docs/` copre la 162. Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git ls-remote --heads origin | grep -E "162|quota|limit"`: oggi solo `claude/162-lucchetto`
  (altra cosa), `claude/119-quota-fal`, `claude/166-ai-limiter-tetto` (fusi). Se compare un
  ramo `gemello2/217-*` o `*/162-numeri*`, fermati e scrivilo.
- Rileggi `src/features/prezzi/listino.ts:111-119`: se `aiMese` dell'Ultra è già 1_200 o
  esiste già `aiGiorno`, fermati: qualcuno è passato prima.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| i numeri decisi (Marco 17/8) | ROADMAP riga 1113 | Free **40**/mese e **5**/giorno; Pro **400**/mese e **25**/giorno («la leva che porta a Ultra»); Ultra **1.200**/mese, **nessun** tetto giornaliero; anti-raffica 15 min per utente e piano |
| il posto unico di oggi | `src/features/prezzi/listino.ts:110-119` (`QUOTE`) | `aiMese` 40 / 400 / **1_500** (`:118`). Nessun campo giornaliero |
| «1.500» che parla di AI | `listino.ts:97,340` (commenti), `src/features/prezzi/prezzi.ts:177`, `src/features/storage/capacita.ts:102`, `src/app/(marketing)/prezzi/page.tsx:541`, `tests/listino.test.ts:105` | 6 punti + `scripts/check-roadmap-consistency.mjs:4086` (intoccabile: si segnala) |
| la frase che cambia | `prezzi.ts:177` «1.500 operazioni AI al mese: quasi quattro volte il Pro» | con 1.200 diventa **tre volte** |
| chi deriva da `QUOTE` (già giusto) | `prezzi/page.tsx:867,874,882,946-948`, `capacita.ts:111-112`, `conferma-ordine.ts:181`, `quota.ts:61` | nessuna cifra a mano: cambiano da soli |
| il contratto delle quote | `src/lib/server/limiti-piani.ts:25-31` (`QuotePiano`), `:54-60` (`CAMPI`) | 5 campi, tutti interi positivi; nessun giornaliero |
| l'Admin che li sovrascrive | `src/app/api/[[...route]]/admin-limiti-piani.ts:26`, `src/app/admin/admin-limiti-section.tsx:19,27` | solo `aiMese` |
| il conteggio | `src/lib/server/consumo-ai.ts:38-45` (`consumoDelMese`), `:63-73` (`segnaConsumo`, upsert) | tabella `consumo_ai` chiave (`userId`,`mese`,`operazione`): **il giorno non c'è** |
| la tabella | `src/lib/server/admin-migrations.ts:1655-1671` (blocco `v45`), elenco `:85`, avviso sui numeri doppi `:1674-1680` | idioma `CREATE TABLE IF NOT EXISTS` |
| il blocco | `src/app/api/[[...route]]/ai.ts:94-140` (`quotaEsaurita`), 429 `{error:"quota-ai", usate, quota, piano}` | solo mese; `statoQuota` in `src/features/ai/quota.ts:85-108` |
| il mese è UTC | `quota.ts:112-120` (`meseDi`) | il giorno seguirà la stessa legge |
| la barra | `src/app/api/[[...route]]/quota-ai.ts:23-31` | `statoQuota(consumoDelMese)`: solo mese |
| le copie locali del blocco | `outpaint.ts:92`, `ingrandisci.ts:76`, `genera-da-schizzo.ts:88`, `ricostruisci.ts:87`, `segmenta.ts:80`, `vettoriale.ts:78`, `livelli.ts:121`, `voce.ts:101` | 8 rotte fal rifanno il conto del mese in casa |
| anti-raffica | `ai.ts:57-61` per **IP**, `RITMO_GENERAZIONE = {quante: 8, ogniMinuti: 15}` (`src/lib/image-prompt.ts:40`) | non per utente: **fuori da questa tranche** |
| prove esistenti | `tests/listino.test.ts` (14, `deepEqual` su `QUOTE` `:91-105`), `tests/quota-ai.test.ts` (7), `tests/limiti-piani.test.ts`, `tests/prezzi-verita.test.ts:121-129` | la verità già cerca la cifra nelle frasi della pagina |

## 2. La cura (in ordine, con i nomi dei file)
1. **I sei numeri in un posto.** `listino.ts:110-119`: `aiMese: 1_200` per l'Ultra; nuovo campo
   `aiGiorno` — gratis `5`, pro `25`, ultra `null` («nessun tetto»: `null`, non 0 né Infinity).
   Commenti `:97` («ultra 1.200 ≈ 6 €») e `:340` riscritti col numero vero. `capacita.ts:102`,
   `prezzi/page.tsx:541`: stessa cifra. `prezzi.ts:177` → «1.200 operazioni AI al mese: tre
   volte il Pro». Nessuna superficie pubblica scrive il giornaliero (Marco 17/8).
2. **Il contratto.** `limiti-piani.ts:25-31`: `aiGiorno: number | null`; `CAMPI:54-60` lo include;
   la validazione delle sovrascritture accetta per `aiGiorno` un intero positivo (D1: dal
   pannello non si può dire «nessun tetto» in questa tranche). `admin-limiti-piani.ts:26`:
   `aiGiorno: z.number().int().positive().optional()`. `admin-limiti-section.tsx:19,27`: il
   campo con etichetta «Immagini AI al giorno (interno, anti-abuso)».
3. **Il conteggio per giorno.** `quota.ts`: `giornoDi(quando)` accanto a `meseDi` (UTC,
   `2026-09-10`). La tabella nuova **non** entra in `admin-migrations.ts` (congelato dall'8/9,
   lettera 201): nasce come migrazione drizzle custom `drizzle/000N_consumo_ai_giorno.sql`
   (N = primo numero libero al ribase; idempotente come la `0007`: `CREATE TABLE IF NOT EXISTS
   "consumo_ai_giorno"` con `userId`, `giorno`, `operazione`, `n`, `aggiornatoIl`; PK sui primi
   tre; `CREATE INDEX IF NOT EXISTS` su `giorno`), più journal e snapshot copia, e la tabella
   dichiarata in `schema.ts`. La applica ZCode dal rito ([db] secco → applica).
   `consumo-ai.ts`: `segnaConsumo` fa i DUE upsert; `consumoDelGiorno(userId)` accanto a
   `consumoDelMese`. `musica.ts:86-89` non si tocca: la musica non è cara.
4. **Il blocco.** `quota.ts`: `quotaGiornaliera(piano)` e `statoQuotaGiorno(usateOggi, piano,
   override)` → `{usate, quota, restanti, esaurita, sbloccaAlle}`; con `quota === null` mai
   esaurita. `ai.ts:94-140`: dopo il mese, il giorno; il 429 porta `finestra: "mese"|"giorno"`
   e `sbloccaAlle` (ISO: mezzanotte UTC seguente, o il primo del mese) — D2: i campi che
   il messaggio della tranche 2 leggerà; il testo del blocco oggi NON cambia. Header
   `X-Quota-AI-Restanti-Oggi`. `quota-ai.ts:31`: `giorno: statoQuotaGiorno(...)` dentro `data`.
Fuori territorio: le 8 copie locali del blocco (tranche 2, con un helper condiviso — qui si
elencano nella ricevuta, non si toccano); anti-raffica per utente (#96); crediti e pesi
(tranche 3); ricarica, rollover, primo muro gratis (Stripe, dopo gli otto prezzi);
condizioni d'uso (#130); i messaggi in 36 lingue (tranche 2: Gemello 1 editor, Gemello 2
video); `scripts/check-roadmap-consistency.mjs:4086`; `ROADMAP.md`.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/limiti-ai-162.test.ts`: rilegge `QUOTE` e confronta con la tabella
   `{gratis: [40, 5], pro: [400, 25], ultra: [1_200, null]}`; `quotaMensile`/`quotaGiornaliera`
   coincidono; `statoQuotaGiorno` è esaurita a 5 (gratis) e 25 (pro), mai per ultra;
   `giornoDi("2026-09-10T23:30:00Z") === "2026-09-10"`. **Controllo positivo**: su `main`
   la prova è rossa (1_500, campo assente); sul ramo verde.
2. **Le stringhe**: la stessa prova legge i sorgenti di `listino.ts`, `prezzi.ts`, `capacita.ts`,
   `prezzi/page.tsx` con `includes("1.500")`/`includes("1_500")`/`includes("quattro volte")`
   → zero; e sulle stringhe esportate (`COSA_C_E_NEL*`, `PUNTI_*`) nessun numero seguito da
   «al giorno». Controllo positivo: rimetti «quasi quattro volte» → rossa.
3. **Il conteggio**: `tests/consumo-giorno-162.test.ts` su PGlite (idioma
   `tests/migra-db-194.test.ts`): il blocco nuovo crea la tabella; `segnaConsumo` ×3 →
   `consumoDelMese` 3 e `consumoDelGiorno` 3; un giorno dopo (data iniettata) il giorno
   torna 0 e il mese resta 3.
4. **La rotta**: `ai.ts` con il db intercettato (idiomi: `tests/quota-ai.test.ts`,
   `tests/tetto-collegato-120.test.ts`, letti prima): Free con 5 usate oggi e 5 nel mese →
   429 `finestra:"giorno"`, `sbloccaAlle` valido, **zero** chiamate al generatore; Pro con 25
   oggi → 429; Ultra con 999 oggi e 999 nel mese → passa. Aggiorna `tests/listino.test.ts:91-105`
   (`deepEqual` col campo nuovo) e `tests/limiti-piani.test.ts` (sovrascrittura `aiGiorno`).
5. Non regressione: `tests/prezzi-verita.test.ts` deve restare verde da solo (cerca 1.200
   nelle frasi); `tests/capacita.test.ts:77-80` idem.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # listino.ts entra nel pacchetto dell'editor via quota.ts: se un
                         # numero si muove lo dichiari, non lo alzi
```
Nessuna chiave i18n in questa tranche (`test:i18n` non serve). Sul box git si lancia come
utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
2-3 commit (1: i numeri e le stringhe; 2: tabella, conteggio, blocco, barra; 3: Admin) con:
le righe cambiate per file, l'esito delle prove col numero e i tre controlli positivi, i
cancelli con l'uscita, l'elenco delle 8 rotte fal che ancora contano solo il mese, e la riga
`check-roadmap-consistency.mjs:4086` lasciata a ZCode. Condizioni di arresto: `aiMese`
dell'Ultra già a 1_200 o `aiGiorno` già presente; `consumo_ai` con una chiave diversa da
quella misurata; un cancello che legga il numero 1.500 e diventi rosso — fermati e scrivilo.
L'arresto con la misura è una consegna.
