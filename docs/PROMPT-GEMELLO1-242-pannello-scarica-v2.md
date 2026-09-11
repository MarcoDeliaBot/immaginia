# LETTERA D'INCARICO 242 — Pannello Scarica V2: le quattro scelte residue (voce 297, tranche unica; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il pannello Scarica (voce 290) ha UN solo cancello Pro, il PSD. Lo schema che
  hai confermato il 7/9 («Si confermo») mette Pro su Qualità, Sfondo trasparente, SVG, Comprimi
  PDF e pagine separate; gratis Salva impostazioni e Seleziona pagine con le miniature.
- **Cosa si fa**: i tre cancelli sulle scelte che esistono già, le quattro scelte che mancano
  (Comprimi PDF, pagine separate, Salva impostazioni, griglia delle pagine) e la gemma Pro di casa.
- **Chi**: Gemello 1, ramo `claude/242-pannello-scarica-v2`, 3 commit.
- **Fatto quando**: da free ogni voce Pro mostra la gemma, non scarica e apre l'invito; da Pro
  scarica; le pagine si scelgono dalle miniature; l'e2e passa a 1440 e 390 nei due temi.
- **Non si tocca**: PSD e PPTX (stato attuale), `admin`, `package.json`, i registri, il paywall.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 297
> (`ROADMAP.md:1157`, indice `:940`): «il pannello esiste (voce 290, `989fdbdb`) e NON si
> sovrascrive: si estende riga per riga»; Marco 7/9: schema Pro/gratis confermato sugli screenshot
> di Canva; «Pattern Pro da riusare: `puoAprire`/`triggerPaywall` del pannello stesso, non se ne
> inventa uno nuovo». Ricevuta = commit spinto. Mai su main. Registri e `package.json` intatti.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since=2026-09-10 | grep 297`: zero commit. `ls-remote --heads`:
  `claude/106-pannello-scarica` e `claude/19-pannello-scarica` sono la voce 290, già fusa;
  nessun ramo 297/242, nessuna lettera 295/297 in `docs/`. Ricontrolla tutti e tre.
- La 208 (`60a046db9`) ha una prova che pretende che `EXPORT_CON_MOVIMENTO ∪ EXPORT_FERMI` copra
  OGNI `scarica-fmt-*` (`tests/adesivi-animati.test.ts`): **le scelte nuove sono `scarica-opz-*`**.
- Se trovi già una griglia di pagine o un `comprimi` negli esportatori: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| le props | `src/features/editor/components/pannello-scarica.tsx:47-62` | `aperto, onChiuso, savers, puoAprire, onUpgrade`; montato da `navbar.tsx:1908-1913` con `puoAprire={!bloccatoPsd}`, `onUpgrade={triggerPaywall}` (`:427-428`) |
| lo stato | `pannello-scarica.tsx:64-69` | scheda, dimensione, qualità 0,92, pagineTesto, segni, stampa; `localStorage`: 0 occorrenze |
| Qualità | `:131-140` | `<select data-testid="scarica-qualita">` — **senza cancello**; lo schema la vuole Pro |
| PNG trasparente | `:144` | `pngt → savers.savePngTransparent` — **senza cancello**; lo schema la vuole Pro |
| SVG | `:147` | `svg → savers.saveSvg(nome)` — **senza cancello**; `saveSvg` non ha opzioni (`editor-exporters.ts:231-251`): sfondo trasparente per SVG **non esiste** |
| pagine | `:177-183` | un `<input>` di testo `scarica-pagine` solo nella scheda Stampa; `pagineDi` `:38-43`; niente miniature, niente «Seleziona tutto» |
| PDF | `:185-198` | `savePdf(nome, stampa ? "stampa" : "standard", { segniTaglio, pagine })`: **niente Comprimi, niente file separati** |
| l'unico cancello | `:199-215` | PSD: `if (!puoAprire) { onUpgrade(); onChiuso(); return; }` e `★ Pro` a mano (`.text-yellow-600` `:214`) |
| la gemma di casa | `src/components/segno-pro.tsx:12` | `SegnoPro({ taglia })` (voce 161): il pannello non la usa |
| il motore PDF | `src/features/editor/utils/editor-pdf-export.ts:96-98, 161-168, 176` | pagine rasterizzate PNG qualità 1; jsPDF già `compress: true`; `addImage(…, "PNG", …, "FAST")` |
| `savePdf` | `editor-exporters.ts:319-371` | `filtraPagine(pagesRef.current, opzioni?.pagine)` `:352`, `buildEditorPagesPdf` `:355-363`, `pdf.save` `:366`; jsPDF in import dinamico `:349` |
| miniature | `src/features/editor/utils/pages.ts:288` | `renderPageThumbnail(json, w, h, 180)`: la usa `page-strip.tsx:155` — le miniature esistono già |
| zip | `package.json:499` | `jszip ^3.10.1` c'è già: niente dipendenze nuove |
| memoria vecchia | `navbar.tsx:446-462` | `immaginia.export.pdf` `{stampa, segni}` del menu vecchio: il pannello non la legge |
| prove | `e2e/test-pannello-scarica-106.mjs` (58 righe) | `contesto(puoAprire)` finge `/api/subscriptions/current` `:17`, conta i download `:13-14`, cerca la corona `.text-yellow-600` `:35`; una larghezza, un tema. `tests/pannello-scarica-106.test.ts`: `opzioniRasterDi`, `pagineDi` |
| chiavi | `src/lib/i18n/it.ts:2926-2931, 2754` | `scarica.digitale/stampa/dimensioni/qualita/pagine(.aiuto)`; `navbar.download.pro` «Funzione Pro» |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — i cancelli sulle scelte che esistono.** In `pannello-scarica.tsx` un solo
   aiutante `protetto(azione)` = l'idioma del PSD (`:203-207`): `!puoAprire → onUpgrade();
   onChiuso()`. Lo usano `pngt` (`:144`), `svg` (`:147`) e la Qualità (`:131-140`): da free il
   `<select>` è `disabled` sul default 0,92 e il clic sulla riga apre l'invito. Ogni voce Pro
   porta `<SegnoPro taglia="s" />` al posto del `★ Pro` a mano (`:214` compreso) e
   `title={t("navbar.download.pro")}`. Sfondo trasparente per SVG: casella
   `scarica-opz-trasparente` (Pro) sotto la scheda Digitale; `saveSvg(nome, { trasparente })`
   in `editor-exporters.ts:231` e `types.ts:255`: con `trasparente` il `fill` del foglio si
   toglie e si rimette attorno al `toSVG` (idioma di `savePngTransparent` `:258-265`); la
   casella vale anche per il PNG (`png` + trasparente = `savePngTransparent`).
2. **Commit 1 — Salva impostazioni (gratis).** Casella `scarica-opz-salva`; se accesa, lo stato
   (scheda, dimensione, qualità, stampa, segni, trasparente, comprimi, separati — **non** le
   pagine, che sono del documento) va in `localStorage["immaginia.export.pannello"]` e si
   rilegge alla riapertura. **D1**: chiave nuova, separata da `immaginia.export.pdf` del menu
   vecchio (`navbar.tsx:449`). Lettura e scrittura pure in `utils/scarica-impostazioni.ts`
   (`leggi(json)`, `scrivi(stato)`, ogni campo validato: un JSON rotto torna ai default).
3. **Commit 2 — Seleziona pagine con le miniature (gratis).** Scelta `scarica-pagine-modo`
   (Tutte · Pagina corrente · Personalizza, **D2**: le tre voci di Canva). Con Personalizza la
   griglia `scarica-pagine-griglia`: una miniatura per pagina (`renderPageThumbnail`,
   `editor.getPages()` `types.ts:435`, foglio da `getWorkspace()`), `aria-pressed`, selezione
   singola e multipla, pulsante `scarica-pagine-tutte` «Seleziona tutto»; l'`<input>`
   `scarica-pagine` resta, sincronizzato (`pagineDi` vive). Il pannello passa `pagine` a
   `savePdf` come oggi; per i formati a una pagina esporta la corrente (**D3**: i raster
   multipagina restano fuori). Pura: `pagineScelte(modo, corrente, scelte, totale): number[]`.
4. **Commit 3 — le due scelte Pro del PDF.** `scarica-opz-comprimi` (**D4**: pagine in JPEG a
   qualità 0,85 invece di PNG — `editor-pdf-export.ts:96-98` e `:176`; il `compress` di jsPDF
   è già acceso) e `scarica-opz-separati` (**D5**: uno ZIP `immaginia-pagine.zip` con
   `immaginia-1.pdf … -N.pdf`, `jszip` in import dinamico come jsPDF `:349`: N download
   separati fanno scattare il blocco «download multipli» del browser). Entrambe passano per
   `savePdf(nome, variante, { segniTaglio, pagine, comprimi, separati })`, per i due preset.
   I 5 toggle «avanzati» **non esistono nel motore** (solo `segniTaglio` `:343-344`): non li
   costruisci; lo dichiari in ricevuta, come vuole la voce.

Fuori territorio: PSD e PPTX (`:199-226`, la voce lo dice), i preset Canva, il cancello lato
server (voce 290 lettera c), la filigrana, i raster multipagina, i 5 toggle avanzati.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/pannello-scarica-297.test.ts`: `pagineScelte("tutte", 2, [], 3)=[]`
   (= tutte, il contratto di `filtraPagine` `:108`), `("corrente", 2, [], 3)=[2]`,
   `("personalizza", 2, [3,1], 3)=[1,3]`; `leggi("{}")` = default, `leggi("{\"qualita\":9}")`
   riporta 0,92; con spie al posto dei saver (idioma 106): da free `savePngTransparent` e
   `saveSvg` **non** vengono chiamati e `onUpgrade` sì; da Pro `savePdf` riceve `{ comprimi:
   true, separati: true }`. **Controllo positivo**: togli `protetto` dallo SVG → rosso da free.
2. **In browser** `e2e/test-pannello-scarica-297.mjs` da `test-pannello-scarica-106.mjs`
   (stesso `contesto`, stesso contatore di download): free → gemme `[role=img][aria-label]` =
   **5** (Qualità, PNG trasparente, SVG, Comprimi, Separati), clic su ognuna → 0 download e
   invito (`paywall-periodo` o `[role=dialog]`, idioma `:41`); PDF semplice e PNG scaricano;
   Personalizza → 2 miniature su un progetto a 2 pagine, «Seleziona tutto» → 2 `aria-pressed`.
   Pro → SVG, PNG trasparente, Comprimi e Separati scaricano (Separati: 1 download `.zip`).
   Salva impostazioni: accendi, ricarica, la scheda Stampa è ancora scelta. **1440 e 390 ×
   chiaro e scuro** (idioma `smoke-barra-zoom-203.mjs:113-115`): nessun rettangolo fuori dal
   viewport, otto schermate. **Controllo positivo**: su main le gemme sono 0 e il download da
   free sul PNG trasparente è 1: scrivi i numeri.
3. **Non regressione**: `e2e/test-pannello-scarica-106.mjs` — la riga 35 cerca
   `.text-yellow-600`: **aggiornala** a `[role=img]` dentro `scarica-fmt-psd` e dichiaralo;
   `tests/pannello-scarica-106.test.ts`, `tests/adesivi-animati.test.ts` 18/0,
   `tests/exporters-opzioni-105.test.ts`, `e2e/smoke-export.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # scarica.trasparente/.comprimi/.separati/.salvaImpostazioni/.pagine.* ×36
npm run test:budgets     # pannello lazy (:17-18), jszip dinamico: se un numero si muove, dillo
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit con: le righe cambiate, l'esito delle prove col numero e i controlli positivi,
i cancelli con l'uscita, le otto schermate, la frase «i 5 toggle avanzati non esistono nel
motore e non li ho costruiti», D1-D5 da confermare da ZCode. Arresto: se `renderPageThumbnail`
non si può chiamare dal pannello (import circolare, tetto del chunk) o se `toSVG` non sa
togliere il fondo, fermati con la misura: l'arresto con la misura è una consegna.
