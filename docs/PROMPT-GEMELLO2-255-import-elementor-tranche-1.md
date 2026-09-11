# LETTERA D'INCARICO 255 — Importare template da Elementor: il traduttore (voce 296, tranche 1; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la porta automatica c'è (`POST /api/templates/ingest`) ma accetta **solo** JSON Fabric:
  un export di Elementor oggi non entra. Nel repo la parola «elementor» compare in 0 file di `src`.
- **Cosa si fa**: un traduttore puro `export Elementor → JSON Fabric` (testi, immagini, colonne come
  gruppi), la rotta che lo chiama con `sorgente: "elementor"` e una **licenza obbligatoria** scritta
  nel registro attività. Tre fixture scritte a mano. Niente scaricato, niente scraping.
- **Chi**: Gemello 2, ramo `gemello2/255-import-elementor`, 2 commit.
- **Fatto quando**: 3 fixture → 3 template validi che Fabric riapre in Node; rotta 201 con licenza,
  422 senza; il contratto di n8n non cambia di un byte.
- **Non si tocca**: `n8n/template-factory.json`, il sorvegliante (tranche 2), nessuna colonna nuova.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce precisata da
> Marco il 7/9 («coatta» = forzata; «altre sorgenti» = tutte le repo passate; licenza delegata) e la
> stessa sera «gli import non si possono automatizzare? — SÌ». La riga 1157 vuole DUE pezzi: il
> **traduttore** (Elementor per primo) e il **sorvegliante**. Questa è la prima metà del primo pezzo.
> ⛔ Riga rossa della voce: cataloghi proprietari mai, nemmeno automatizzati.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin | grep -E "296|elementor|ingest|255"`: oggi **0** rami. Se c'è: fermati.
- `git grep -il elementor origin/main -- src tests e2e n8n`: oggi **0** (solo `docs/` e il cancello di
  coerenza). Se dà un file in `src`: leggi e riparti da lì.
- Lettere vicine, non sovrapposte: 221 (lettore unico dei template), 275 (template avanzata), 330
  (catalogo di mercato). Nessuna tocca l'ingest.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| la riga | `ROADMAP.md:1157` | «la porta automatica esiste già, mancano il traduttore e il sorvegliante»; «Elementor .json per primo, poi .yft, Gutenberg»; prova: «un file Elementor reale … diventa template modificabile» |
| la porta | `src/app/api/[[...route]]/templates.ts` (228 righe) | `IngestSchema` :44-53: `name, width, height (50-8000), json (stringa ≤ 3 MB), thumbnailUrl?, isPro?, ownerEmail?, upsertByName?`; **nessun `sorgente`, nessuna licenza** |
| chi entra | stesso file :24-42, :67-69 | `X-Admin-Key = ADMIN_SETUP_KEY` oppure sessione superuser; identità catturata dal `.use("*")` :56-65 |
| cosa scrive | stesso file :96-165 | `JSON.parse(body.json)` :97; upsert per nome :121-146; `insert(projects)` con `isTemplate: true` :148-165; 201 con `warning: no-thumbnail` |
| il produttore minimo | `n8n/template-factory.json`, nodo «Costruisci il corpo» | `fabricDelSeme`: `{ version: "5.3.0", background, objects: [textbox…] }`; **`styles: {}` su ogni textbox** («senza, Fabric non li rilegge»); corpo `{ name, width, height, json, upsertByName: true }` — nessun `sorgente`: il default deve restare Fabric |
| un template vero | `data/templates/storia-saldi-40.json` | 8 oggetti; textbox `{left, top, width, fontFamily, fontSize, fill, text}`; `image` con `src`, `objectId`, `clipPath` assoluto |
| il traduttore | `src/lib/templates`, `src/lib/server/*` | **non esiste**: `src/lib/templates` non c'è; in `lib/server` solo `template-sorgente.ts`, `templates-semina.ts`, `admin-templates.ts` |
| il registro | `src/lib/activity.ts:13-17` | `logActivity(userId, action, targetId?, meta?)`, `meta` tagliato a 300 |
| le prove di oggi | `e2e/test-ingest.mjs` (65 righe) | solo i percorsi pre-DB (401, 422) a server acceso con `ADMIN_SETUP_KEY=chiave-test-ingest`; **zero prove unitarie** sull'ingest |
| l'idioma delle rotte | `tests/rotte-template-221.test.ts:1-30` | handler vero di `route.ts`, sessione firmata, `DATABASE_URL` al ripiego locale; `mock.module`: `tests/template-sorgente-221.mock-test.ts` |
| Fabric senza browser | `tests/composizioni-86.test.ts` | stub di `getContext`: il JSON prodotto si riapre in Node |
| il formato Elementor | **non misurato** (0 file nel repo) | contratto dal loro Import/Export: `{ version, title, type, content: [ { elType: section|container, settings, elements: [ { elType: column, settings._column_size, elements: [ { elType: widget, widgetType, settings } ] } ] } ] }`; `heading.settings.title`, `text-editor.settings.editor` (HTML), `image.settings.image.url`, `button.settings.text` |

## 2. La cura (in ordine, con i nomi dei file)
1. `src/lib/server/importa-elementor.ts` — **puro**, nessun import dal db. Tipi minimi dell'export
   (`ElementoElementor` ricorsivo) e `traduciElementor(doc, { larghezza })` →
   `{ json, width, height, avvisi[] }`. Regole, in questo ordine:
   - le sezioni si impilano dall'alto; una colonna prende `larghezza × _column_size / 100`
     (senza `_column_size`: parti uguali); i widget si impilano nella colonna con passo 24 px,
     margine 48 px; l'altezza del foglio è la somma delle sezioni, tenuta in **[50, 8000]**;
   - `heading` → `textbox` (`text: title`, `fontSize` da `typography_font_size.size` o 48, `fontWeight`
     bold, `fill` da `title_color` o `#111111`, `textAlign` da `align`); `text-editor` → `textbox` dal
     HTML **spogliato** (`</p>`, `<br>` → a capo; entità `&amp; &lt; &gt; &quot; &#39; &nbsp;`), 20 px;
     `image` → `image` con `src` **solo se https**, altrimenti `rect` grigio `name: "segnaposto-immagine"`
     e una riga in `avvisi`; `button` → `rect` + `textbox`, `name: "bottone"`;
   - **colonna → `group`** (`originX/Y: "left"/"top"`, `objects` coi figli in coordinate **relative al
     centro del gruppo**: `left_rel = left_abs − (gruppo.left + gruppo.width/2)`, idem `top`);
   - `settings.background_color` di sezione → `rect` di fondo `name: "sfondo-sezione"`; il fondo pagina
     va in `background` come fa la fabbrica; **`styles: {}` su ogni textbox**; `version: "5.3.0"`;
   - un `widgetType` ignoto non lancia: entra in `avvisi` e si salta.
2. `templates.ts:44-53` — `IngestSchema` cresce di due campi: `sorgente: z.enum(["fabric","elementor"])`
   con default `"fabric"`, e `licenza: z.object({ spdx: z.enum(LICENZE_AMMESSE), fonte?, url? }).optional()`.
   `LICENZE_AMMESSE = ["MIT", "Apache-2.0", "CC0-1.0", "CC-BY-4.0", "propria"]` esportata dal file 1.
   Nel handler :67, **prima** di `JSON.parse(body.json)`: se `sorgente === "elementor"` → senza `licenza`
   422 `licenza-richiesta`; `JSON.parse` fallito o `traduciElementor` che lancia → 422
   `elementor-non-valido` con `motivo`; altrimenti `body.json/width/height` diventano quelli tradotti
   (`height` del corpo ignorata e detta in risposta: `altezzaCalcolata`), poi **lo stesso** percorso
   upsert/insert di oggi. Dopo la scrittura: `logActivity(ownerId, "template-ingest-elementor", id,
   "<spdx> <fonte> <url>")`. Con `sorgente` assente **nessuna riga cambia** per n8n.
3. `tests/fixtures/elementor/`: tre export **scritti a mano da Gemello 2** nel formato del punto 1
   (nostri, licenza del repo: niente scaricato): `sezione-titolo-testo.json` (1 sezione, 1 colonna,
   heading + text-editor), `due-colonne-immagine-bottone.json` (50/50, image https + button),
   `tre-sezioni-sfondi.json` (3 sezioni con `background_color`, un widget ignoto).

Fuori territorio: il sorvegliante (cartella/corsa programmata), `.yft` e Gutenberg, riospitare le
immagini, una colonna licenza sul db (migrazione), l'audit per lotto, interfaccia, scraping o repo.
**D1 — da confermare da ZCode**: la licenza vive nel registro attività, non in una colonna: zero
migrazioni in questa tranche. **D2**: le immagini restano per URL https; il riospitare è tranche 2.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/importa-elementor-255.test.ts` sulle 3 fixture: heading → textbox con lo stesso
   testo; HTML spogliato (`<p>a</p><p>b&amp;c</p>` → `a\nb&c`); colonne 50/50 → 2 `group` con
   `left` 0 e `larghezza/2`; ogni textbox ha `styles: {}`; `JSON.parse(json)` valido; `height` in
   [50, 8000]; widget ignoto → 1 riga in `avvisi`, nessuna eccezione; `http://` → segnaposto + avviso.
   **Controllo positivo**: togli `styles: {}` dal traduttore → rossa.
2. **Fabric in Node** (idioma `composizioni-86`): `loadFromJSON` del json tradotto → stesso numero di
   oggetti, i due gruppi delle colonne affiancati (`getBoundingRect` del secondo parte dove finisce il
   primo), i textbox dentro i gruppi conservano il testo. **Controllo positivo**: coordinate relative
   sbagliate di `+larghezza/2` → rossa.
3. **Rotta** `tests/rotte-ingest-elementor-255.mock-test.ts` (idioma 221 + `mock.module` col percorso
   **assoluto** di `src/db/drizzle.ts`, `ADMIN_SETUP_KEY` in env, header `x-admin-key`): elementor senza
   licenza → 422 `licenza-richiesta`; `spdx: "GPL-3.0"` → 422; export rotto → 422 `elementor-non-valido`;
   fixture 1 con `MIT` → 201, l'`insert` riceve il json **tradotto** e `isTemplate: true`, `logActivity`
   riceve `MIT`; corpo di oggi senza `sorgente` → identico a prima. **Controllo positivo**: togli il ramo
   `sorgente === "elementor"` → la 201 arrossisce (in tabella finirebbe l'export grezzo).
4. **Non regressione**: `tests/rotte-template-221.test.ts`, `tests/template-sorgente-221.mock-test.ts`,
   `tests/catalogo-semina.mock-test.ts`; `e2e/test-ingest.mjs` se il dev server gira (altrimenti dichiaralo).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # nessuna chiave i18n, nessun peso client: tetti fermi
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (traduttore + fixture + prove 1-2; rotta + prova 3) con: righe cambiate, esito delle prove
col numero e i tre controlli positivi, il json tradotto della fixture 2 allegato, i cancelli con
l'uscita. **Condizioni di arresto**: un traduttore già in `src`; `IngestSchema` cambiata da un altro
ramo; ZCode respinge D1; il formato Elementor che Marco consegna (il suo primo export) non combacia
col contratto del punto 1 — allora si ferma, si allega il file e si riscrive il contratto.
