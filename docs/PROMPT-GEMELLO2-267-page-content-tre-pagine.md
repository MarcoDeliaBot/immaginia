# LETTERA D'INCARICO 267 — `page_content` per le tre pagine scoperte, e la tabella entra in `schema.ts` (voce 90, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: 11 pagine si modificano dal pannello e si leggono davvero (dal 14/8). Tre pagine-
  strumento no: `genera-immagini`, `converti-video-audio`, `integrazioni` non sono in `EDITABLE_PAGES`.
  E la tabella `page_content` non è dichiarata in `schema.ts`: la crea solo il bootstrap congelato.
- **Cosa si fa**: i tre slug entrano nell'elenco con un lettore vero ciascuno (forma «diretta»), la
  prova AST li verifica; `page_content` viene dichiarata e presa in carico dal migratore (0012
  idempotente: in produzione è un no-op). Misura di cosa fa muovere `generate`, con `mappa.json`.
- **Chi**: Gemello 2, ramo `gemello2/267-page-content-tre-pagine`, 2 commit.
- **Fatto quando**: `tests/pagine-collegate.test.ts` a 14 slug verde con controllo positivo; un blocco
  pubblicato dal pannello compare sulle tre pagine (schermate); `migra-db-194` con la 0012.
- **Non si tocca**: `admin-migrations.ts` (congelato), `/integrations` (inglese), registri, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. L'arresto 235
> (`docs/ARRESTO-235-editor-pagine-statiche.md`) ha misurato: la premessa della voce 90 (ROADMAP
> :1080, «solo la home») è falsa da 27 giorni (`534dfbcec`); il residuo vero è §2 (tre pagine) e §3
> (la tabella). Tabelle nuove solo come migrazioni drizzle custom (aggiunta del 12/9, §2).
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since=2026-09-10 --grep="voce 90"`: vuoto; l'arresto 235 non ha rami.
  Ricontrolla: `ls-remote --heads origin | grep -E "267|235|page-content|pagine"`.
- Il numero della migrazione si prende **al ribase**: oggi l'ultima è `drizzle/0011_rimozione_raccolta.sql`
  (journal `idx: 11`). Se al tuo Passo 0 esiste una 0012, la tua è 0013 e lo scrivi.
- La lettera 266 (stesso giro) tocca `prezzi`, `rimuovi-sfondo`, `beta`: **non toccarli**.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| l'elenco | `src/lib/page-content.ts:52-67` | 11 slug; `:161-181` `SEZIONI_PER_PAGINA: Record<EditablePage, …>` (un tipo chiuso: `tsc` pretende le voci nuove); `PAGINE_CON_TEMA = ["home"]` :141 |
| il lettore | `src/lib/server/contenuto-pagina.ts:32-35` | `contenutoPubblicatoDiPagina(page)`; `src/lib/page-content-react.tsx:57-65` `riscrittura`, `:105-125` `BlocchiPagina` → `<section className="sec container page-blocks">` |
| gli stili dei blocchi | `src/app/(marketing)/immaginia-landing.css:570-589` | `.page-blocks`, `.page-block*`; `.container` :135, `.sec` :313. Chi rende i blocchi importa quel CSS (`rimuovi-sfondo/page.tsx:15`) |
| la prova | `tests/pagine-collegate.test.ts:268-271, 295-307, 313-333, 399-411` | `SLUG_ATTESI` 11; mappa `CONSUMER`; forma «diretta» = `contenutoPubblicatoDiPagina("<slug>")` + `<BlocchiPagina contenuto={…}>` legato alla lettura; nessun file legge un'altra pagina |
| il pannello | `src/app/api/[[...route]]/admin-pagine.ts:56-58, 128, 147-157, 193` | elenco pagine da `Object.entries(EDITABLE_PAGES)` (:149) e sezioni da `SEZIONI_PER_PAGINA` (:157): le voci nuove compaiono da sole |
| `genera-immagini` | `(marketing)/genera-immagini/page.tsx` (90 righe) | `dynamic = "force-dynamic"` :29; `auth()` :46; `<main lang="it" … bg-[#0f1115]>` :49-53 (fondo scuro fisso, :1-3); nessun import CSS; `GeneraClient` :83; e2e `test-genera-immagini.mjs:105,109` (`genera-immagini`, `genera-limits`) |
| `converti-video-audio` | `converti-video-audio/page.tsx` (74 righe) | `<main className="min-h-[70vh] bg-background">` :38 senza `lang`; `vva-lead` :48, `vva-limiti` :58; `ConvertitoreAudio` :55; nessun import CSS; e2e `smoke-converti-audio.mjs:33-48` |
| `integrazioni` | `integrazioni/page.tsx` (145 righe) | importa `../immaginia-landing.css` :8 e `./page.css` :9; `alternates.languages {it, en}` :16-18; `TESTI` :31; rende `<IntegrazioniLanding t={TESTI} />`; `features/marketing/integrazioni-landing.tsx:95-96` `({ t })` → `<div lang={t.lang} data-testid="pagina-integrazioni">`, `<main id="content">` :120, **nessun `children`**; e2e: **0 file** la aprono; `integrations/page.tsx` è il gemello inglese sullo stesso componente |
| `TOOL_PAGES` | `features/marketing/tool-landing.tsx:48-55` | `/genera-immagini` e `/converti-video-audio` sono pagine-strumento nel menu, ma non modificabili |
| la tabella | `git grep page_content -- src/db` → **0**; `admin-migrations.ts:593-604` | `CREATE TABLE IF NOT EXISTS "page_content" (id text PK, page text NN, content text NN, "authorId" text, "createdAt" timestamp NN DEFAULT now())` + `CREATE INDEX IF NOT EXISTS page_content_latest_idx (page, createdAt)`; SQL grezzo in `page-content-core.ts:185-186, 200-201, 217-218, 239-242, 306-313` (`esegui` iniettabile :71): l'editor non ha bisogno del tipo drizzle |
| il migratore | `drizzle/0000…0011`, `meta/_journal.json` (`idx` 11, `when` +60.000 a passo) | `drizzle/0011_rimozione_raccolta.sql:1-14`: «Il CREATE TABLE è verbatim dal bootstrap … in produzione no-op», numero preso al ribase — il precedente esatto |
| gli snapshot | `drizzle/meta/0011_snapshot.json` | `quota_persona` 0, `immagine_generata` 0, `page_content` 0: gli snapshot sono **copie con id nuovo** (aggiunta §2), non descrivono le tabelle 0008-0011 |
| `generate` | `docs/migratore-194/mappa.json:4-16` | `futureStatements: 82` = ciò che `drizzle-kit generate` emetterebbe (tabelle in `schema.ts` fuori snapshot: 23 CREATE TABLE in `generate-futuro.sql`); `page_content` compare 128 volte (inventario DDL del bootstrap, padre «B», :3822-3826) |
| la guardia | `tests/schema-mappa-194.test.ts:28-37` | confronta le misure salvate in `mappa.json` con quelle ricalcolate: toccare `schema.ts` senza rigenerare la mappa è rosso |
| i conteggi congelati | `tests/migra-db-194.test.ts:111, 121, 123` | `pending.length 12`, `instructions 92`, `columns.length 272` su banco vuoto (solo `drizzle/*.sql`) |

**Risposta alla domanda del cervello**: dichiarare `page_content` in `schema.ts` fa muovere `generate`
**sì, di +2** (CREATE TABLE + CREATE INDEX: 82 → 84 attesi) — come ogni tabella da 0008 in qua,
perché gli snapshot non le portano; nessuno esegue `generate` (il rito è il migratore 194 su SQL a
mano) e la guardia lo misura, non lo vieta. Il numero vero lo stampa l'esecutore prima/dopo.

## 2. La cura (due commit, con i nomi dei file)
**Commit 1 — le tre pagine leggono davvero.**
1. `page-content.ts:52-67`: `"genera-immagini": { label: "Genera immagini", path: "/genera-immagini" }`,
   `"converti-video-audio": { label: "Converti video in audio", path: "/converti-video-audio" }`,
   `integrazioni: { label: "Integrazioni", path: "/integrazioni" }`; `SEZIONI_PER_PAGINA` :161-181 +
   tre voci `SEZIONI_APERTURA`. Il tema NO (`PAGINE_CON_TEMA` resta `["home"]`).
2. `genera-immagini/page.tsx`: `const contenuto = await contenutoPubblicatoDiPagina("genera-immagini")`;
   `riscrittura(contenuto, "hero", "heading"|"body")` su `<h1>`/lead (idioma `beta/page.tsx:57-66`);
   `<BlocchiPagina contenuto={contenuto} />` dopo la `<section>` del lead, **dentro il `<main>`**;
   `import "../immaginia-landing.css"` come `rimuovi-sfondo:15`. La pagina è a fondo scuro fisso:
   il testo dei blocchi si **misura** nei pixel (voce 199, contrasto ≥ 4,5), non si presume; se
   `.page-block` esce scuro su scuro, l'involucro dei blocchi porta il colore chiaro della pagina.
3. `converti-video-audio/page.tsx`: stessa forma, blocchi dopo `vva-limiti`, CSS importato.
4. `integrazioni-landing.tsx:95`: `({ t, children }: { t; children?: ReactNode })` e `{children}` in
   coda al `<main id="content">` (:120); `integrazioni/page.tsx`: `contenutoPubblicatoDiPagina("integrazioni")`
   e `<IntegrazioniLanding t={TESTI}><BlocchiPagina contenuto={contenuto} /></IntegrazioniLanding>`.
   `/integrations` **non legge**: un blocco scritto in italiano su una pagina inglese è un hreflang
   che mente (D1).
5. `tests/pagine-collegate.test.ts`: `SLUG_ATTESI` a 14, tre voci in `CONSUMER` con forma `diretta`,
   titolo «esattamente gli undici» → «quattordici». Se `e2e/test-pages-editor.mjs` o
   `tests/page-content.test.ts:142` contano 11, aggiorna e dichiaralo.
**Commit 2 — `page_content` presa in carico dal migratore (aggiunta §2, precedente 0011).**
6. `src/db/schema.ts`: `pageContent = pgTable("page_content", …)` con le cinque colonne e l'indice
   `page_content_latest_idx` esattamente come `admin-migrations.ts:593-604`. Nessun consumatore cambia:
   `page-content-core.ts` resta SQL grezzo.
7. `drizzle/0012_page_content.sql`: intestazione nello stile di `0011:1-14` (voce, lettera, «verbatim
   dal bootstrap, in produzione no-op, numero al ribase»), `CREATE TABLE IF NOT EXISTS` + `CREATE INDEX
   IF NOT EXISTS`, separati da `--> statement-breakpoint`. `meta/_journal.json`: `idx 12`, `tag
   "0012_page_content"`, `when` = precedente + 60.000. `meta/0012_snapshot.json`: copia della 0011 con
   `id` nuovo e `prevId` = `id` della 0011 (`c6ee72eb-…`).
8. `tests/migra-db-194.test.ts:111, 121, 123`: 12 → 13, 92 → 94, 272 → 277 (attesi: 2 istruzioni,
   5 colonne) — scrivi i numeri **misurati** dalla corsa, non questi.
9. `node scripts/schema-mappa.mjs --out docs/migratore-194/mappa.json` (idioma lettere 218/219):
   `futureStatements` prima/dopo in ricevuta (82 → atteso 84), `tests/schema-mappa-194.test.ts` verde.
   Nessuna scrittura in `admin-migrations.ts`, nessun `ensure*`, nessun `drizzle-kit push`.

Fuori territorio: la lingua dei blocchi (235 §4, materia della 183), il tema sulle landing, `/integrations`,
`video`/`gallery`/`font` (esclusi da `page-content.ts:46-50` o da classificare), il doppione
`integrazioni`/`integrations`, i tre file della 266. Nessuna chiave i18n (etichette del pannello
in italiano come le altre undici).

## 3. Le prove (prima rosse, poi verdi)
1. **AST** `tests/pagine-collegate.test.ts`: rossa finché le tre pagine non leggono (SLUG_ATTESI a 14
   senza consumer → rosso). **Controllo positivo**: `genera-immagini/page.tsx` legge
   `"converti-video-audio"` → rosso alle :313-333 e :399-411; rimetti.
2. **Sul prodotto**, su PGlite (`scripts/db-locale-finto.mjs`, idioma `tests/premi-corsa-289.mock-test.ts:96-105`):
   pubblica dal pannello (`admin-pagine.ts:176+`) un blocco per ciascuno dei tre slug e apri le tre
   pagine: il blocco c'è, con `data-od-id="page-blocks"`; su `/integrations` non c'è. Schermate a
   1440 e 390 px, due temi; per `genera-immagini` la luminanza del testo del blocco misurata.
3. **Migratore**: `npm run test:unit` con `migra-db-194` e `schema-mappa-194` aggiornati; la
   0012 applicata due volte sul banco vuoto = zero istruzioni la seconda (idempotenza, `:125+`).
4. Non regressione: `e2e/test-genera-immagini.mjs`, `e2e/smoke-converti-audio.mjs`,
   `tests/page-content.test.ts`, `npm run test:e2e:contrasto`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
npm run test:e2e:contrasto
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit con: le righe cambiate per file; l'esito AST col controllo positivo mostrato rosso; le
tre schermate col blocco pubblicato (e la luminanza su `genera-immagini`); il numero della 0012 preso
al ribase; `futureStatements` prima/dopo e i tre conteggi di `migra-db-194` misurati; i cancelli con
l'uscita. Arresto con la misura e spingi se: `.page-block` è illeggibile sul fondo scuro e la cura
supera due righe di CSS (allora consegni le altre due pagine e la misura); `schema-mappa.mjs` cambia
numeri che non sono i tuoi (dillo e non rigenerare); la 0012 non è idempotente sul banco.
L'arresto con la misura è una consegna.

## Nota del cervello di cantiere sul numero della migrazione (12/9)

Il numero `00NN` scritto in questa lettera è un **segnaposto**. La regola è una sola: la
migrazione prende il **primo numero libero al ribase**, subito prima del push. Oggi la 0012 è
riservata alla T3a (lettera 257): se la 257 non è ancora fusa, salta la 0012. Se un'altra lettera
ha preso il tuo numero nel frattempo, rinumera file, journal e snapshot e scrivilo in ricevuta.
GLM cervello le fonde una alla volta e dichiara i conti del migratore a ogni fusione.
