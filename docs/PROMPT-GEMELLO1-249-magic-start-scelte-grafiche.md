# LETTERA D'INCARICO 249 — Magic Start: tre vesti da scegliere, col Brand Kit e le coppie di caratteri (voce 148, tranche 3; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: Magic Start (fuso l'11/9) disegna la proposta con UNA palette fissa per scopo e
  SENZA carattere: i testi escono col font predefinito di Fabric. Il Brand Kit viene letto nel
  pannello ma non arriva alla proposta («mappatura tranche 3», ricevuta della 205).
- **Cosa si fa**: sotto il prompt compaiono tre vesti — la prima dal tuo Brand Kit (colori e
  caratteri) se ce l'hai, le altre dalle coppie tipografiche di casa — con anteprima in colori e
  caratteri veri; scegli con un clic o le frecce, il foglio nasce con quella. Contrasto
  titolo/sfondo garantito. Zero motori, zero costi, zero chiamate durante il gesto.
- **Chi**: Gemello 1, ramo `claude/249-magic-start-vesti`, 3 commit.
- **Fatto quando**: la smoke sceglie la seconda veste con le frecce e il titolo sul foglio ha il
  `fontFamily` di quella card; con un Brand Kit finto la prima card porta i suoi colori.
- **Non si tocca**: le 7 prove di `magic-start.test.ts`, Magic Design, i motori, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. ROADMAP.md:1109
> (voce 148): «restano l'ingresso nell'editor, le scelte grafiche e la prova in browser». La 205
> (`52a8a953b`, fusa l'11/9) ha chiuso ingresso e prova in browser e ha scritto: «Brand Kit in
> forma trovata (colori: string[] senza primario — mappatura tranche 3)»; nel suo «Fuori
> territorio»: «le scelte grafiche (stili, font, immagini vere dai motori con i tetti: tranche 3)».
> Confine di Marco: «ogni proposta deve nascere modificabile e piacevole». Questa lettera =
> palette, caratteri, tre varianti. Le immagini dai motori restano fuori (tetti di spesa).
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `claude/205-magic-start-ingresso` e `claude/303-magic-start` sono antenati di main. Ricontrolla
  `ls-remote --heads` per rami `*249*`/`*magic-start*` nati dopo il 12/9.
- `git grep -n "componiVesti\|magic-start-veste" origin/main -- src` deve dare 0.
- `grep -n "smoke-magic-start-205" package.json` dà 0 oggi: la smoke della 205 NON è cablata. Si
  lancia a mano (`node e2e/smoke-magic-start-205.mjs`); la riga npm si propone nella ricevuta.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Palette fissa per scopo | `src/features/editor/utils/magic-start.ts:49-55, 23, 104-107` | 5 palette; il Brand Kit atteso è `{primario, secondario, testo}` e vince sui colori |
| Niente carattere | `magic-start.ts:26-38`; `magic-start-render.ts:41-49` | `OggettoProposto` senza `fontFamily`/`fontWeight`; la `Textbox` nasce con `fontSize, fill, textAlign`: font predefinito di Fabric |
| Il kit non arriva | `src/features/editor/components/ai-sidebar.tsx:242, 499-520, 928-964` | `kit` letto con `useBrandKit`; `avviaMagicStart` chiama `componiProposta({prompt, formato})` senza kit (commento 502-504); la vista è textarea + bottone, nessuna scelta; `toast.success(proposta.suggerimento)` 518 = italiano fisso (`magic-start.ts:178-184`) in 36 lingue |
| Il Brand Kit vero | `src/features/brand/brand-kit.ts:36-45` | `colori: string[]` (≤ 8, `#rrggbb`), `fontTitoli`, `fontTesto` (`string \| null`) |
| L'idioma kit→disegno | `src/features/brand/brand-deck.ts:36-37, 47-59, 70-75` | `brandDeckApplicabile(kit)`; `colori[0]` → primary, `colori[1]` → accent; caratteri con ripiego |
| Le coppie di caratteri | `src/features/editor/utils/font-pairings.ts:15-40, 60-69` | `FontPairing {id, titleFont, bodyFont, titleWeight, bodyWeight, titleColor, bodyColor, accent, align}`; 12 base × 8 palette; font e pesi self-hosted (`tests/font-pairings.test.ts`) |
| Le coppie del database | `text-styles.ts:37-44`; `text-sidebar.tsx:48-76` | `font_pairing_db` esce da `GET /api/text-styles`; il pannello Testo le fonde con `unisciCataloghi` in un `useEffect` al montaggio |
| Contrasto, scelta, font | `contrast-check.ts:68-86`; `magic-design.ts:32-36`; `creative-library-tools.ts:115` | `luminance`/`contrastRatio` WCAG; `hash(prompt) % n` deterministico; `document.fonts.load(\`${peso} 16px "${font}"\`)` |
| Le prove di oggi | `tests/magic-start.test.ts` (7), `tests/magic-start-render-205.test.ts` (4, JSDOM+fabric 19-56), `e2e/smoke-magic-start-205.mjs` | 11 check; contatore API 55-72 acceso PRIMA del gesto; 1440/390 × 2 temi 97-118 |
| Tetto | `scripts/check-quality-budgets.mjs:1786` | JS iniziale VERO della rotta editor (raw) ≤ 436 000 B |

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. **Il modulo puro** `magic-start.ts` (solo aggiunte): `Veste { id, origine: "brand" \| "coppia",
   titleFont, bodyFont, titleWeight, bodyWeight, sfondo, titolo, corpo, accento }`.
   `componiVesti(scelte, coppie: FontPairing[], kit?: {colori, fontTitoli, fontTesto}): Veste[]`
   → **sempre 3**, deterministiche (`hash(prompt)`). Con kit applicabile (regola di
   `brandDeckApplicabile`): veste 0 = `brand`: `sfondo = colori[0]`; `titolo` = fra `colori[1..]`
   quello col `contrastRatio` massimo contro lo sfondo, e se nessuno arriva a **4,5** → `#111827`
   o `#ffffff` (il più contrastato); `corpo = titolo`; `accento = colori[1] ?? PALETTE[scopo]
   .accento`; caratteri `fontTitoli`/`fontTesto` con ripiego sulla coppia `h`. Le altre (2, o 3
   senza kit) = coppie `h`, `h+1`, `h+2` (mod n) coi colori di `PALETTE[scopo]` e caratteri/pesi
   della coppia. Ogni veste passa la guardia del contrasto (≥ 4,5 titolo/sfondo). **D1**: 4,5 è
   AA di WCAG, la soglia di `contrast-check.ts`; da confermare da ZCode.
   `componiProposta(scelte, veste?)`: con `veste`, i colori vengono da lei e ogni oggetto di testo
   porta `fontFamily`/`fontWeight` (titolo → title, sottotitolo e corpo → body). Senza `veste`,
   uscita **identica** a oggi: le 7 prove non cambiano.
2. **Il disegnatore** `magic-start-render.ts`: se l'oggetto porta `fontFamily`, la `Textbox` lo
   riceve con `fontWeight`; poi `document.fonts.load` per i due caratteri (idioma `creative-
   library-tools.ts:115`) e un `requestRenderAll` quando risolvono (guardia `typeof
   document.fonts?.load`: in Node non esiste).
3. **La vista** `ai-sidebar.tsx`: sotto la textarea, `role="radiogroup"` `data-testid="magic-
   start-vesti"` con 3 card `magic-start-veste-<0..2>` (`role="radio"`, `aria-checked`, frecce
   ←/→, la 0 preselezionata, `data-title-font` sulla card). Anteprima in HTML, non in canvas:
   fondo `sfondo`, «Aa» in `titleFont`/`titleWeight`/`titolo`, una riga in `bodyFont`/`corpo`,
   barra `accento`; etichetta `titleFont + bodyFont` (nomi di prodotto, come `text-sidebar.tsx:
   259`) e sulla brand `t("ai.magicStart.vesteBrand")`. Coppie = `FONT_PAIRINGS` + quelle del db
   con lo stesso `fetch("/api/text-styles")` di `text-sidebar.tsx:48-68`, **al montaggio della
   vista** (prima del gesto: il contatore della smoke resta a 0); al buio restano le statiche.
   Il kit è quello di 242. Al clic/Ctrl+Invio: `componiProposta(scelte, vesti[scelta])` →
   `disegnaProposta`; il toast diventa `t(\`ai.magicStart.sugg.${proposta.scopo}\`)`. **D2**:
   vesti ricalcolate a ogni tasto (puro), niente debounce; da confermare da ZCode.
4. **Chiavi** in **36** dizionari con `scripts/i18n-add.mjs` (`en.ts` in CRLF; l'inglese
   dell'editor in `en-editor.ts`): `ai.magicStart.scegliVeste` («Scegli la veste»),
   `ai.magicStart.vesteBrand` («Dal tuo Brand Kit»), `ai.magicStart.sugg.{invito,promozione,
   citazione,annuncio,generale}` coi testi di `magic-start.ts:178-184`.

Fuori territorio: le immagini dai motori (tetti di spesa: tranche 4, con Marco); l'ingresso nel
cockpit accanto a `cockpit-path-blank` (#138); il copy di `roadmap/contenuti.ts`; le `indicazione`
per oggetto (non si mostrano); il pannello Testo e `font-pairings.ts` non cambiano.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria pura** `tests/magic-start-vesti-249.test.ts`: 3 vesti con `id` distinti; stesso
   prompt → stesse vesti; kit `{colori:["#0f172a","#22d3ee"], fontTitoli:"Anton", fontTesto:null}`
   → `vesti[0].origine === "brand"`, `sfondo "#0f172a"`, `titleFont "Anton"`, `bodyFont` dalla
   coppia di ripiego; kit senza contrasto `["#777777","#7a7a7a"]` → titolo su `#ffffff`/`#111827`
   con `contrastRatio ≥ 4.5`; `componiProposta(s, veste)` → titolo con `fontFamily ===
   veste.titleFont`; `componiProposta(s)` → `deepEqual` con l'uscita di oggi. **Controllo
   positivo**: guardia a `>= 1` → la prova del kit senza contrasto arrossisce (esito stampato).
2. **JSDOM+fabric** `tests/magic-start-render-249.test.ts` (idioma della 205, 19-56): il titolo
   sulla tela ha `fontFamily`/`fontWeight` della veste; `toJSON` → `loadFromJSON` li conserva.
   **Controllo positivo**: togli `fontFamily` dal disegnatore → arrossisce.
3. **In browser**, check nuovi dentro `e2e/smoke-magic-start-205.mjs` (un file nuovo sarebbe
   orfano per `check-e2e-orphans`): 3 card visibili, la 0 `aria-checked`; `ArrowRight` → la 1;
   Ctrl+Invio → il `magic-start:titolo` ha `fontFamily === data-title-font` della card 1 e
   `fill` = `titolo` della veste; API durante il gesto **0** (contatore 55-72 invariato); con
   `pg.route` che finge `GET **/api/brand**` con `{colori:["#0f172a","#22d3ee"],
   fontTitoli:"Anton"}` (idioma `smoke-musica-libera-238.mjs`) la card 0 porta la scritta del
   Brand Kit e sfondo `#0f172a` (controllo positivo: senza la route non la porta). A **1440 e
   390 px, nei due temi**: card ≥ 44 px di altezza, testi ≥ 13 px, schermate come la 205.
4. **Non regressione**: `magic-start.test.ts` 7/7, `magic-start-render-205.test.ts` 4/4, gli 11
   check della smoke 205 verdi, `e2e/smoke-barra-ai-due-fasi.mjs` invariata.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 7 chiavi nuove
npm run test:budgets     # JS iniziale editor raw: numero prima/dopo (tetto 436 000)
node e2e/smoke-magic-start-205.mjs
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit (modulo puro + prova; disegnatore + prova JSDOM; vista + chiavi + smoke) con: le righe
cambiate, l'esito delle prove col numero e i tre controlli positivi, i cancelli con l'uscita,
quattro schermate (1440/390 × chiaro/scuro) delle tre card e del foglio con la veste 1, il tetto
prima/dopo, la riga npm proposta per la smoke, e ciò che non hai fatto. Condizioni di arresto: se
`FONT_PAIRINGS` nel pacchetto iniziale sfonda il tetto e non si estrae pigro (`import()` alla
vista, idioma `builtin-templates-lazy.ts`), o se `document.fonts.load` non risolve i font delle
coppie in demo, fermati e scrivi la misura: l'arresto con la misura è una consegna.
