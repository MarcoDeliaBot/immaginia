# LETTERA D'INCARICO 253 — Adesivi animati: si muove un sotto-gruppo, il resto sta fermo (voce 140, quinta tranche; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: un adesivo animato si muove tutto intero. I cinque SVG della collezione hanno da 49 a
  118 gruppi `<g>` dentro, ma il caricamento li appiattisce: non si può far pulsare la scintilla e
  lasciare fermo il razzo.
- **Cosa si fa**: una funzione pura che separa dal file il gruppo scelto, il caricamento che lo tiene
  come figlio con animazione propria (la regola della 239 fa il resto), un solo adesivo curato.
- **Chi**: Gemello 1, ramo `claude/253-svg-sottogruppo-animato`, 2 commit.
- **Fatto quando**: in browser il fuoco d'artificio ha un figlio che cambia scala in anteprima e un
  fratello che non cambia; finita l'anteprima tutto torna; 4 schermate; nessun asset nuovo.
- **Non si tocca**: catalogo (nessun file nuovo), preset, velocità, export, pannello Scarica.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La 208 (fusa l'11/9,
> `5e7294962`) ha chiuso l'ultimo «Restano» della riga 140. La frase «Restano gruppi SVG vettoriali e
> colorabili» (ROADMAP.md:1107) **descrive** il primo blocco, non un residuo: lo dice il commento in
> `creative-library-tools.ts:66-67`. Questa tranche è nuova e la propone il cervello (D0).
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin | grep -E "253|sottogruppo|gruppi|adesiv"`: oggi solo `claude/208-…` (fusa)
  e `claude/140-trova-sostituisci` (altra voce, fusa). Se c'è altro: fermati e scrivilo.
- `git grep -n "separaSottogruppo\|gruppoAnimato" origin/main -- src` deve dare **0**.
- Fusi da non rifare: 208 (matrice export), 239 (`animation-gruppi.ts`, `38d755dad` 29/8).

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| la collezione | `src/features/editor/data/adesivi-animati.ts` (170 righe) | 5 voci `ADESIVI_ANIMATI` :81-131, tutte `MIT_VIJAY_VERMA`; `AdesivoAnimato.preset` :29-35 (`loop, duration, speed`); guardia `adesiviConProvenienza` :71-79 |
| i file | `public/stickers/` | `day35-firework.svg` 63 `<g>` (18 con `id`), 89 `<path>`, 28.050 B · `day68-happy-cat` 55/8/90 · `day26-rainbow` 49/3/126 · `day81-ice-cream` 75/30/82 · `day89-christmas-gift` 118/70/121. Gli id sono `XMLID_nn_`: **non parlanti** |
| il caricamento | `utils/creative-library-tools.ts:54-84` | `addSvg`: `loadSVGFromString` → `groupSVGElements` → **un solo gruppo piatto**; con `animation` mette `objectId` (:73, `ensureAddedObjectId`) e `anim` sulla cima :75-84. Fabric `5.3.0-browser` (package.json:491): il parser scioglie i `<g>` |
| chi si anima | `utils/animation-gruppi.ts` (94 righe, voce 239) | `raccogliBersagli` :77: un figlio dentro un gruppo si anima **solo** se ha `objectId` e `anim` vera (`haAnimazioneVera` :52); ricorsivo via `getObjects` :56-66 |
| il player | `utils/editor-animation.ts:127-131, 210-212` | i bersagli vengono da `raccogliBersagli`; `_animBase` :20-31; `animatedCount` conta cima e figli |
| il pannello | `components/sticker-sidebar.tsx` (407 righe) | `presetEffettivo` → `addSvg(svg, { animation })` :152-155; testid `sticker-add-<file>` :184, `sticker-cat-<valore>` :291 |
| le prove | `tests/adesivi-animati.test.ts` 18 (ricevuta 208) · `tests/animazione-gruppi.test.ts` 8 `it` · `tests/icone-animate.test.ts` 3 · `e2e/test-adesivi-matrice-140.mjs` 7/7 | apertura e2e: `/demo` → `sidebar-stickers` → `sticker-cat-animati` (:36-43) |
| l'anteprima in e2e | `e2e/smoke-animate.mjs:8-12, 66-90` | «durante l'anteprima si muovono; finita, tornano ESATTAMENTE»; legge `window.__ed.canvas.getObjects()` e `__ed.animatedCount()` |
| Fabric senza browser | `tests/composizioni-86.test.ts` | stub di `getContext`: l'editor si prova in Node |
| il peso | ricevuta 208 | JS editor 405.670 B: `addSvg` è già differito (`creative-library-lazy.ts:43-55`), il codice nuovo entra lì |

## 2. La cura (in ordine, con i nomi dei file)
1. `src/features/editor/utils/svg-sottogruppo.ts` (**puro**, zero Fabric, zero DOM): `sottogruppiDi(svg)`
   → gli `id` dei `<g>`; `separaSottogruppo(svg, id)` → `{ resto, parte } | null`: due SVG completi con lo
   **stesso** `<svg …viewBox>` d'origine, `parte` = il solo `<g id>` scelto (coi suoi discendenti),
   `resto` = il file senza quel `<g>`. Si conta la profondità di `<g`/`</g>` (niente regex golose);
   id assente o tag sbilanciati → `null`.
2. `data/adesivi-animati.ts`: campo facoltativo `gruppoAnimato?: string` su `AdesivoAnimato` (l'id del
   `<g>` che si muove; assente = tutto l'adesivo, com'è oggi). Curato **un solo adesivo**:
   `anim-firework` — Gemello 1 sceglie a occhio l'id delle scintille rendendo i 18 candidati (D2).
   Stesso file, stessa licenza: la guardia `adesiviConProvenienza` non cambia.
3. `creative-library-tools.ts:54-84`: `svgOptions.animation.gruppo?: string`. Se c'è: `separaSottogruppo`,
   due `loadSVGFromString`, due `groupSVGElements`, `new fabric.Group([resto, parte])`; **la cima** ha
   `objectId` e nessuna `anim`; **`parte`** ha `objectId` (`newEditorObjectId`, `utils/object-id.ts`) e
   l'`anim` del preset. Se `separaSottogruppo` dà `null`: il percorso di oggi, e un `console.warn`.
   Il tipo in `types.ts:416` e in `creative-library-lazy.ts:43` segue.
4. `sticker-sidebar.tsx:152-155`: passa `gruppo: adesivo.gruppoAnimato` dentro `animation`.
5. Il salvataggio: la lista di proprietà del `toJSON(` dell'editor (cercala in `src/features/editor/hooks`)
   deve già portare `objectId` e `anim` **anche nei figli**; se non li porta, la prova 3 lo dice e si cura lì.

Fuori territorio: gli altri quattro adesivi; le icone di `shape-sidebar.tsx` (`icon-motion-*`); una
interfaccia per scegliere il gruppo; la nota nel pannello Scarica (residuo dichiarato dalla 208).
**D0 — da confermare da ZCode**: la tranche è una proposta del cervello, non una frase di Marco.
**D1**: un solo adesivo curato in questa tranche. **D2**: l'id del gruppo è un dato scelto a occhio.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/svg-sottogruppo-253.test.ts` su `public/stickers/day35-firework.svg` letto da disco:
   `sottogruppiDi` dà 18 id; `separaSottogruppo` dà due SVG con lo stesso `viewBox`; `<path` in
   `parte` + `resto` = 89; `parte` contiene il `<g id>` scelto una volta, `resto` zero volte.
   **Controllo positivo**: id inesistente → `null`; file con un `</g>` tolto → `null`.
2. **Fabric in Node** (idioma `composizioni-86`): `addSvg(svg, { animation: { loop: "pulsa", gruppo } })`
   → sul canvas 1 gruppo di cima con 2 figli; `raccogliBersagli` dà **1** bersaglio, `figlio: true`,
   con l'id di `parte`; `animatedCount() === 1`; `toJSON` → `loadFromJSON` → il figlio ha ancora `anim`.
   **Controllo positivo**: senza `gruppo` il bersaglio è la cima (`figlio: false`).
3. **In browser** `e2e/test-adesivo-sottogruppo-253.mjs` (idioma `test-adesivi-matrice-140.mjs`):
   `/demo` → `sidebar-stickers` → `sticker-cat-animati` → `sticker-add-day35-firework.svg`; il gruppo
   aggiunto ha 2 figli, uno con `anim`; avvia l'anteprima come `smoke-animate.mjs`; in un fotogramma il
   figlio animato ha `scaleX !== _animBase.scaleX`, il fratello **identico** a prima; finita, entrambi
   tornano. 1440 e 390, tema giorno e notte: 4 schermate. **Su main** la prova è rossa (un solo livello).
4. **Non regressione**: `adesivi-animati` 18/18, `animazione-gruppi` 8/8, `icone-animate` 3/3,
   `e2e/test-adesivi-matrice-140.mjs` 7/7, `e2e/test-sticker-licenze-63.mjs`, `smoke-animate.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # nessuna chiave i18n; se il gzip dell'editor si muove, lo dichiari
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (funzione pura + dato + prova 1-2; caricamento + pannello + e2e) con: righe cambiate,
esito delle prove col numero e i controlli positivi, l'id scelto e perché, le 4 schermate, i cancelli
con l'uscita, gzip dell'editor prima/dopo. **Condizioni di arresto**: il parser di Fabric 5 conserva
già i `<g>` (misuralo con la prova 2 su main: se `getObjects()` della cima ha gruppi dentro, fermati);
`anim` dei figli non sopravvive al `toJSON` e la cura sta fuori da questi file; ZCode respinge D0.
