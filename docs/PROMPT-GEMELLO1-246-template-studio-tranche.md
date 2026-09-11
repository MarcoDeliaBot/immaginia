# LETTERA D'INCARICO 246 — Template Studio: ricerca, categorie e nome sempre visibile nel pannello Modelli (voce 141, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il pannello Modelli dell'editor è una griglia muta: 28 modelli built-in + 20 dal
  database, nessuna casella di ricerca, nessuna categoria, e il nome del modello compare solo al
  passaggio del mouse (da telefono mai). La voce 141 lo chiama «ricerca/categorie deboli».
- **Cosa si fa**: una casella di ricerca, quattro chip di categoria (le stesse di `/modelli`,
  dedotte dal formato con la funzione che c'è già), il conteggio, lo stato vuoto, e il nome sotto
  ogni anteprima. Tutto in locale sul catalogo già caricato: zero rotte nuove, zero costi.
- **Chi**: Gemello 1, ramo `claude/246-template-studio-ricerca`, 2 commit.
- **Fatto quando**: in browser, «menu» nella casella lascia solo i modelli col menu, il chip
  «Storie e reel» lascia solo i 1080×1920, e a 390 px il nome si legge senza mouse.
- **Non si tocca**: il registro `builtin-templates.ts`, la rotta `/api/projects/templates`,
  `deck.ts`, il generatore proposto dalla 311, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. ROADMAP.md:1107
> (voce 141): «Divario reale: catalogo piccolo, pochi layout riutilizzabili, ricerca/categorie
> deboli». Direzione di Marco 17/8: «i template yft si convertono in inglese, se entrano». La
> 311 (tranche 0, `122980c89`, fusa il 6/9) ha contato 28 modelli vs 200 e proposto un
> generatore senza costruirlo. Questa lettera prende il pezzo «ricerca/categorie», che è UI pura.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `claude/311-template-studio` (`122980c8`) è antenato di main: solo `docs/proposta-voce-141-
  template-studio.md`, zero codice. `gemello2/221`, `gemello2/275`, `claude/248-*` sono antenati
  e toccano rotte e admin, non il pannello. Ricontrolla con `ls-remote --heads` che non sia nato
  un ramo `*246*` o `*141*` dopo il 12/9.
- `git grep -n "template-search\|templates.search" origin/main -- src` deve dare 0: se compare,
  qualcuno ha fatto la ricerca — arresto con la misura.
- `grep -n "smoke-template-192" package.json`: se la smoke è cablata, le sezioni nuove entrano lì
  (§3.2); se non lo è, fermati e scrivilo prima di creare un file e2e orfano.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Il registro | `src/features/editor/data/builtin-templates.ts:84-96` | `BuiltinTemplate {id,name,json,width,height,isPro,thumbnailUrl}`: **nessun campo categoria o tag**; 28 voci (`grep -c "json: asJson("`), come contava la 311 |
| I file JSON | `data/templates/` | 48 file, di cui 20 `griglia-<argomento>-<formato>.json` FUORI registro (`scripts/griglia-246-specifiche.json`) |
| Le categorie esistono, pure | `src/features/templates/categorie.ts:52-97, 103-108` | 4 slug (`post-instagram`, `storie-e-reel`, `poster-e-volantini`, `presentazioni-e-banner`); `categorySlugOf(width, height)` deduce dal rapporto: ≥1,5 banner, ≥0,9 post, ≤0,62 storie, altrimenti poster. Importabile senza db (è uscita da `catalog.ts` apposta, voce 275) |
| Il pannello | `src/features/editor/components/template-sidebar.tsx` (420 righe) | `useGetTemplates({limit:"20", page:"1"})` 93-96; built-in differiti 104-123; lista = built-in + remoti senza doppioni 137-147; griglia `grid-cols-2` 282; card `data-testid="template-card"` 292 con `aspectRatio` 295 |
| Ricerca e categorie | stesso file | l'unico `<input` è la checkbox «non mostrare più» (246-252). Zero ricerca, zero filtri |
| Il nome | `template-sidebar.tsx:337-341` | `opacity-0 group-hover:opacity-100`: si legge solo col mouse sopra; a 390 px non c'è hover |
| La rotta | `src/app/api/[[...route]]/projects.ts:220-253` | `GET /templates` valida solo `page` e `limit` (225-226): nessuna ricerca lato server |
| L'idioma di ricerca in casa | `text-sidebar.tsx:196-220` | `data-testid="font-pairings-search"`, filtro in `useMemo` sul testo minuscolo, 24 visibili |
| La smoke del pannello | `e2e/smoke-template-192.mjs` (207 righe) | testid `sidebar-templates`, `templates-grid`, `template-card` |
| Le chiavi che ci sono | `src/lib/i18n/it.ts:431-434, 619, 859-861` | `templates.title/desc/empty/replaceWarning/loadError/dialog.*` — `templates.empty` è riusabile per lo stato vuoto |
| Il deck (l'altra metà della voce) | `src/features/editor/utils/deck.ts:16-27, 49-56` | 7 `SLIDE_TYPES`, 3 `STYLES`, 4 `PALETTES`; il prompt che chiede i tipi all'AI sta in `ai.ts:1035` (server, Gemello 2): per questo NON è la tranche di oggi |
| Tetto | `scripts/check-quality-budgets.mjs:1786` | JS iniziale VERO della rotta editor (raw) ≤ 436 000 B |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **Il filtro puro** `src/features/editor/utils/template-filtro.ts` (nuovo, ~40 righe):
   `filtraTemplate(lista, { q, categoria })` su oggetti `{id, name, width, height}`: confronto
   senza maiuscole e senza accenti (`normalize("NFD")` + rimozione dei segni), su `name` e sullo
   slug di `categorySlugOf(width, height)` (import da `@/features/templates/categorie`, puro);
   `categoria` = uno dei 4 slug o `"tutti"`. `contaPerCategoria(lista)` → `Record<slug, n>` per
   i chip. **D1**: la categoria si deduce dal formato con la funzione di `/modelli`, nessun campo
   nuovo nel registro né nel db (una sola regola per sito e editor). Da confermare da ZCode.
2. **Il pannello** `template-sidebar.tsx`: sopra la griglia una `<input data-testid=
   "template-search">` (idioma `text-sidebar.tsx:196-208`, `placeholder={t("templates.search")}`,
   testo ≥ 16 px a 390); una riga di chip `data-testid="template-cat-tutti"` e
   `template-cat-<slug>` (bottoni con `aria-pressed`, conteggio fra parentesi, i chip a 0 non
   si mostrano); un conteggio `data-testid="template-count"` con `t("templates.count", {n})`;
   a 0 risultati `t("templates.empty")` in `data-testid="template-empty"`. Il nome sotto la card
   diventa sempre visibile (`data-testid="template-name"`, una riga troncata, `text-min`): la
   striscia hover 337-341 se ne va. La lista filtrata passa per `filtraTemplate` in `useMemo`.
   `useGetTemplates` resta a 20/1: **D2** la ricerca è sul catalogo caricato (28 + 20), e il
   pannello lo dice nel conteggio; la ricerca server-side è Gemello 2 (`projects.ts:220`).
3. **Chiavi** in **36** dizionari con `scripts/i18n-add.mjs` (`en.ts` è in CRLF, l'inglese
   dell'editor sta in `en-editor.ts`): `templates.search` («Cerca un modello…»),
   `templates.count` («{n} modelli»), `templates.cat.tutti` («Tutti»),
   `templates.cat.postInstagram` («Post Instagram»), `templates.cat.storieReel» («Storie e reel»),
   `templates.cat.posterVolantini` («Poster e volantini»), `templates.cat.presentazioniBanner`
   («Presentazioni e banner»). I `title` di `categorie.ts` restano al sito (sono italiano fisso).

Fuori territorio: il generatore dei 200 modelli (311 §3, decisione di Marco in sospeso); i 20
JSON `griglia-*` fuori registro (chi li registra decide anche le miniature: non qui); la ricerca
nel db e la rotta (Gemello 2); i tipi di slide del deck e il prompt in `ai.ts` (Gemello 2 +
lettera propria); temi e Brand Kit; i template yft. Il registro non cambia di una riga.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/template-filtro-246.test.ts` (pura, senza browser): su una lista finta di
   6 voci con i 4 formati (1080², 1080×1920, 2480×3508, 1920×1080): `q: "MENÙ"` trova «Menu del
   giorno» (accenti e maiuscole), `categoria: "storie-e-reel"` lascia solo i 1080×1920,
   `contaPerCategoria` somma al totale; e sul registro vero (`BUILTIN_TEMPLATES`, 28) il filtro
   `"tutti"` restituisce 28. **Controllo positivo**: togli la `normalize` → la prova sugli accenti
   arrossisce (esito stampato nella ricevuta).
2. **In browser**, sezioni nuove in `e2e/smoke-template-192.mjs` (vedi Passo 0): `/demo?
   strumento=templates`; conta le card; scrivi «menu» → le card restanti hanno tutte
   `template-name` che contiene «menu» e `template-count` scende; chip `template-cat-storie-e-
   reel` → ogni card ha `aspectRatio` 1080/1920; chip «Tutti» → il conteggio torna quello iniziale
   (controllo positivo: scrivi «zzzz» → `template-empty` visibile, 0 card). A **1440 e 390 px,
   nei due temi**: la casella ha `font-size ≥ 16px`, i chip ≥ 44 px di altezza, `template-name`
   visibile senza hover (`getComputedStyle(...).opacity === "1"`).
3. **Non regressione**: `smoke-template-192.mjs` con gli stessi numeri di prima; `tests/template-
   builtin-differito.test.ts`, `tests/rotte-template-221.test.ts` verdi; il registro invariato
   (`git diff --stat origin/main -- src/features/editor/data` vuoto).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 7 chiavi nuove
npm run test:budgets     # JS iniziale editor raw: scrivi il numero prima/dopo (tetto 436 000)
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (filtro + prova; pannello + chiavi + smoke) con: le righe cambiate, l'esito delle prove
col numero e il controllo positivo, i cancelli con l'uscita, quattro schermate (1440/390 × chiaro/
scuro) del pannello con «menu» scritto e un chip acceso, il numero del tetto prima/dopo, e ciò che
non hai fatto. Condizioni di arresto: se i remoti non portano `width/height` (il chip non sa dove
metterli), o se il JS iniziale supera il tetto e il filtro non si estrae pigro, fermati e scrivi
la misura: l'arresto con la misura è una consegna.
