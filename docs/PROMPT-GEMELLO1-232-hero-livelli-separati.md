# LETTERA D'INCARICO 232 — Hero: lo sfondo lo fa l'AI, i testi restano oggetti (voce 12, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la voce 12 chiede un hero generato dall'AI **già a livelli**. Oggi il pannello Hero
  fa zone sicure, anteprima e SEO (voci 13/14/16); i generatori consegnano un bitmap piatto; la
  lettera 340 e `/api/livelli` **separano dopo** un'immagine che esiste: non è la voce 12.
- **Cosa si fa**: nel pannello Hero un bottone «Sfondo con l'AI»: il generatore di immagini che
  c'è già produce **solo lo sfondo** (prompt con divieto di scritte) e lo mette al posto del
  rettangolo di fondo dei tre hero della voce 15. Titolo, sottotitolo, pulsante restano Textbox.
- **Chi**: Gemello 1, ramo `claude/232-hero-sfondo-ai`, 2 commit.
- **Fatto quando**: su `hero-lancio` dopo la generazione i 5 Textbox sono ancora 5, c'è 1 immagine
  sopra il clip e sotto tutto, e la richiesta al server porta il divieto di testo. Pixel: 1440/390, due temi.
- **Non si tocca**: rotte, quota, listini, modelli nuovi — sono le 4 domande aperte a te (179).

> Scritta dalla squadra di riserva del cervello di cantiere il 10/9/2026 su `origin/main` a
> `05fcc4ce3`. ROADMAP riga 961 (voce 12): «Il divieto è più importante della funzione: titolo,
> sottotitolo, pulsante e logo **non si cuociono nell'immagine**. Se escono rasterizzati la funzione
> è da buttare». Riga 758: «Dopo la 15». La tranche 0 esiste ma NON è fusa: `claude/179-hero-ai-misura`
> (1bf6d570d, 5/9, solo `docs/PROPOSTA-179-hero-ai.md`, 99 righe). Questa lettera è la tranche 1
> di quella proposta e non risponde alle sue domande. Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami: `claude/179-hero-ai-misura` **non fuso** (1 avanti, 350 dietro): leggilo (`git show
  1bf6d570d:docs/PROPOSTA-179-hero-ai.md`), è la misura che qui non si ripete. Fusi: `180-hero-prof-misura`
  (57e9af634), `98-hero-coppia`, `340-livelli-magici-pro` (911dde1a0, PR #49 del 10/9).
- La 340 non copre la 12: `livelli.ts:16-19` «l'unione di TUTTE le maschere dei soggetti (SAM 2)
  va in FLUX Fill Pro e lo sfondo viene RICOSTRUITO» — parte da un'immagine, non ne genera una.
- Se trovi `sfondo-hero.ts`, una chiave `hero.sfondo*` o un bottone AI in `hero-sidebar.tsx`:
  fermati e scrivilo. Ordine al cervello: fondere il documento della 179 (è solo un `.md`).

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il pannello Hero non genera niente | `src/features/editor/components/hero-sidebar.tsx` (547 righe) | import r. 20-60: zone-sicure, anteprima, formati, i18n; nessun hook AI; r. 158 legge i textbox del foglio; r. 209/250 `immagineDataUrl` per l'export ZIP |
| il generatore d'immagini dell'editor | `src/features/ai/api/use-generate-image.ts:16-19` | `client.api.ai["generate-image"]["avvia"/"ritira"].$post` (due fasi) |
| come l'AI sidebar lo usa e inserisce | `src/features/editor/components/ai-sidebar.tsx:476-496` | `corsaConImmagine({ lavora: generate.mutateAsync({ prompt }) → res.data, inserisci: editor.addImage(src) })` |
| il divieto di scritte è già un idioma di casa | `ai-sidebar.tsx:332` | copertina deck: «No text, no letters, elegant shapes» |
| i tre hero sono a livelli veri | `src/features/editor/data/templates/hero-{lancio,conferenza,studio}.json` | textbox: **5 / 8 / 4**; oggetto 0 = `name:"clip"`; oggetto 1 = `rect` 1920×1080 (`hero-lancio.json:43-51`, fill `#0B1220`) = lo sfondo |
| la prova dei gusci | `tests/hero-templates.test.ts:31-43` | `vivi ≥ 8`, `testi ≥ 4` per ogni hero, `isPro: false` |
| l'API dell'editor per l'immagine | `src/features/editor/types.ts:495, 705` | `addImage(value): Promise<fabric.Image \| null>`, `sendToBack()` |
| e2e che finge la generazione | `e2e/smoke-barra-ai-due-fasi.mjs:150-161` | `page.route("**/api/ai/generate-image/avvia" …)` e `/ritira` |
| e2e che apre un hero vero | `e2e/smoke-hero-zone.mjs:24-45` | `apriEditorReale` di `editor-reale.mjs`, `**/api/auth/session**` finta |

Non misurato: il nome dell'`ActiveTool` che apre `HeroSidebar` (cercalo in `editor.tsx`).

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. `src/features/hero/sfondo-hero.ts` (puro): `SUFFISSO_SOLO_SFONDO = "Background only. No text, no
   letters, no words, no logos, no watermark, no UI."`; `promptSfondo(tema)` → `${tema.trim()}. ${SUFFISSO}`;
   `trovaSfondo(oggetti, foglio)` → l'indice del primo oggetto non-`clip` di tipo `rect` largo e alto
   come il foglio (`hero-lancio.json:43-51`), oppure `null`. **D2**: sfondo = quel rettangolo; se
   non c'è, il bottone è disabilitato con `hero.sfondoNiente` (nessuna magia su fogli qualsiasi).
2. `hero-sidebar.tsx`: sezione «Sfondo con l'AI» (textarea `data-testid="hero-sfondo-prompt"`,
   bottone `hero-sfondo-genera`). Al clic: `corsaConImmagine` come `ai-sidebar.tsx:476-496` con
   `generate.mutateAsync({ prompt: promptSfondo(tema) })`; in `inserisci`: `addImage(src)`, poi
   l'immagine prende `left/top/width/height` del rettangolo trovato (scala, non ritaglio), va
   `sendToBack()` e un passo sopra il `clip`; il rettangolo si rimuove. Un solo passo di Undo.
   `bloccaInDemo` come le altre azioni del pannello (r. 24).
3. Chiavi (36 dizionari, tu informale, in `en-hero.ts` + tutti): `hero.sfondoTitolo` «Sfondo con
   l'AI», `hero.sfondoPrompt` «Descrivi la scena: solo lo sfondo, le scritte restano tue»,
   `hero.sfondoGenera` «Genera lo sfondo», `hero.sfondoNiente` «Questo foglio non ha un fondo da sostituire».

Fuori territorio (sono le domande 1-4 della PROPOSTA-179 a Marco): un modello a pagamento o una
quota nuova (qui si usa **la stessa rotta, la stessa quota** del generatore: **D1, da confermare
da ZCode**), gusci nuovi, una rotta di orchestrazione server, il titolo precompilato dal tema,
la separazione di un'immagine esistente (è la 340). Nessuna chiamata di rete nuova, zero SQL.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/sfondo-hero-232.test.ts`: `promptSfondo` termina col suffisso e non
   duplica il punto; `trovaSfondo` sui tre JSON di `BUILTIN_TEMPLATES` dà indice 1 per tutti e
   `null` su un foglio senza rettangolo pieno; il conteggio dei textbox dopo la sostituzione
   simulata resta 5/8/4. **Controllo positivo**: fai restituire l'indice di un textbox → rosso.
2. **In browser** `e2e/test-hero-sfondo-ai-232.mjs` (idiomi sopra): applica `builtin-hero-lancio`,
   finge `/avvia` e `/ritira` con un PNG 1920×1080 in data URL, scrive «apertura conferenza di
   fotografia», clic. Verifiche: `postData` di `/avvia` contiene il suffisso; sul foglio i textbox
   sono 5 e i loro `text` sono quelli del modello; c'è **1** oggetto `image` all'indice 1 e nessun
   `rect` 1920×1080 senza clip; Undo rimette il rettangolo. Schermate 1440 e 390, tema chiaro e
   scuro. **Controllo positivo**: togli il suffisso → la prima `check` arrossisce.
3. **Non regressione**: `tests/hero-templates.test.ts`, `tests/hero-zone-sicure.test.ts`,
   `e2e/smoke-hero-zone.mjs` (le guide e l'export ZIP non cambiano), `smoke-barra-ai-due-fasi.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 4 chiavi × 36
npm run test:budgets     # hero-sidebar cresce: se il tetto si muove, la sezione entra pigra
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (1 + prova; 2-3 + e2e) con: le righe cambiate, l'esito delle prove col numero e il
controllo positivo, i cancelli con l'uscita, le 4 schermate, e una riga che dica «stessa rotta e
quota del generatore, nessun costo nuovo (D1)». Condizioni di arresto: se `addImage` non permette
di fissare geometria e ordine in un solo passo di Undo; se lo sfondo dei tre hero non è
l'oggetto 1 in tutti e tre; se il generatore rifiuta 1920×1080 (la 179 misura 1216×688 nativi:
allora scala e dichiaralo) — fermati e scrivilo: l'arresto con la misura è una consegna.
