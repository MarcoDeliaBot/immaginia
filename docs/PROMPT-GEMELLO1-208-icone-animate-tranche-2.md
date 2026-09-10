# LETTERA D'INCARICO 208 — Adesivi animati: la matrice export diventa superficie (voce 140, quarta tranche — la «tranche 2» del mandato; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la riga 140 chiude con «la matrice export esiste come funzione e come prova ma
  non è ancora superficie del pannello». Misurato: la funzione vive SOLO nel file di prova
  (`tests/adesivi-animati.test.ts:208`), zero in `src`. Chi mette un adesivo animato non sa che
  in PNG, JPG e PDF esce fermo.
- **Cosa si fa**: la matrice passa in `src`; nella categoria «Animati» del pannello Sticker una
  riga dice PRIMA in quali export si muove (video, GIF) e in quali resta fermo.
- **Chi**: Gemello 1, ramo `claude/208-icone-animate-tranche-2`, 2 commit.
- **Fatto quando**: e2e su `/demo` legge la riga a 1440/390 nei due temi; 16 prove + 2 verdi; i18n 0.
- **Non si tocca**: catalogo, preset, export (`savers`), collezioni nuove.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La voce ha tre
> tranche in main: icone MIT animate (primo blocco), collezione «Animati» (`8a49bb53c` 28/8),
> preferiti/velocità/«riduci movimento» (`3cdd6a905` 29/8), più la toppa provenienza
> (`92057c38b` 2/9). Il mandato la chiama «tranche 2»: slug conservato, è la quarta della voce.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami: `gemella/lavoro` (`0283a19ca`) ha portato la terza tranche, già fusa (log 29/8);
  `claude/140-trova-sostituisci` è la LETTERA 140 (altra voce), non c'entra. Rifai
  `ls-remote --heads origin | grep -E "208|adesivi|matrice|sticker"`: se c'è, fermati e scrivi.
- Conferma con `git grep matriceExport origin/main -- src`: deve dare **0**. Se dà 1, qualcuno
  l'ha già spostata: leggi e riparti da lì.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| la riga della voce | `ROADMAP.md:1105` | «Restano: la matrice export esiste come funzione e come prova ma non è ancora superficie del pannello» |
| la matrice | `tests/adesivi-animati.test.ts:199-219` | `RigaMatriceExport {video,gif,pdf,staticFallback}` :199-204; `EXPORT_CON_MOVIMENTO = {video, gif}` :206; `matriceExport()` :208-219 — **nel file di prova, 0 in `src`** |
| la prova che la usa | stesso file :85-99 | «la matrice export mira esplicitamente agli export che conservano il movimento» |
| il pannello | `src/features/editor/components/sticker-sidebar.tsx` | 387 righe; categoria `animati` :107-117 e :128; badge «▶ 1×» :200-208 (dice loop e velocità, **non** gli export); riga velocità :300-320; «riduci movimento» :321-331 |
| il modello da imitare | stesso file :276-283 | nota licenze `role="note"` `data-testid="sticker-library-licenses"` (incarico 63) |
| i bottoni categoria | stesso file :284-298; `data/stickers.ts:19-21` | `STICKER_CATEGORIES`, valore `"animati"`; **nessun testid** sui bottoni |
| gli export | `components/pannello-scarica.tsx` | raster :142-149 `png, pngt, jpg, webp, svg, gif`; pdf :187; psd :201; pptx :218. Video: `animate-sidebar.tsx` («animate.export») |
| i testi | `src/lib/i18n/it.ts` | `stickers.cat.animati` :2713, `stickers.speed` :2719 (in 36 dizionari), `stickers.reducedMotion` :2720, `stickers.licenze` :2884 |
| il primo blocco (icone) | `shape-sidebar.tsx:531-561` | `icon-motion-picker`, `icon-motion-<valore>`; e2e `smoke-icone-libreria.mjs:158`; `tests/icone-animate.test.ts` 3 prove |
| le prove della voce | `tests/adesivi-animati.test.ts` | 12 (sei + sei della terza tranche) + 4 sulla provenienza = **16** |
| come si apre in e2e | `e2e/test-sticker-licenze-63.mjs:43-46` | `/demo` → click `sidebar-stickers` → attesa `sticker-library-licenses` |
| il peso | `ROADMAP.md:1105` (29/8) | editor gzip 501.735/507.400 B: c'è posto per una riga, non per una libreria |

## 2. La cura (in ordine, con i nomi dei file)
1. `src/features/editor/data/adesivi-animati.ts`: sposta qui, esportati, `RigaMatriceExport`,
   `EXPORT_CON_MOVIMENTO` e `matriceExport` (dal test, righe 199-219, senza cambiarne una riga
   di logica) e aggiungi `EXPORT_FERMI = ["png", "jpg", "webp", "svg", "pdf"] as const` —
   l'elenco di `pannello-scarica.tsx:142-149` e :187, senza `gif`. Il test importa da `src`.
2. `sticker-sidebar.tsx`: quando `category === "animati"`, sotto la riga velocità (:320) una
   `<p role="note" data-testid="sticker-matrice-export" className=…text-[11px]…>` (stessa
   veste della nota licenze :277-283) con
   `t("stickers.matriceExport", { movimento, fermo })`, dove `movimento` e `fermo` sono le due
   liste **costruite dalle costanti** (maiuscole, separate da virgola), non scritte a mano.
   Aggiungi `data-testid={`sticker-cat-${c.value}`}` ai bottoni categoria (:286-297).
3. Chiave `stickers.matriceExport` in tutti i 36 dizionari `src/lib/i18n/*.ts`:
   it «Si muove quando scarichi in {movimento}; resta fermo in {fermo}». `en.ts` è in CRLF:
   controlla che la chiave stia su una riga sua.

Fuori territorio: la nota nel pannello Scarica (richiede di leggere il modello temporale degli
oggetti sul foglio, `utils/editor-animation.ts` — non misurato qui: è la tranche dopo),
collezioni nuove, preset, velocità, export, `staticFallback` (resta nel modello, non si mostra).

**D1 — da confermare da ZCode**: la riga sta nel pannello Sticker e non nel pannello Scarica:
chi sceglie l'adesivo decide lì, e la voce chiede una matrice «che dica prima». Una scelta sola.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria**, in `tests/adesivi-animati.test.ts`: (i) la prova :85-99 resta verde importando
   `matriceExport` da `src/features/editor/data/adesivi-animati`; (ii) nuova: `EXPORT_CON_MOVIMENTO`
   e `EXPORT_FERMI` sono disgiunti e la loro unione copre ogni `scarica-fmt-<id>` letto dal
   sorgente di `pannello-scarica.tsx` (`pngt` conta come `png`). **Controllo positivo**: metti
   `"gif"` in `EXPORT_FERMI` → rossa.
2. **In browser** `e2e/test-adesivi-matrice-140.mjs` (idioma `test-sticker-licenze-63.mjs`):
   `/demo` → `sidebar-stickers` → `sticker-cat-animati` → `sticker-matrice-export` visibile e il
   suo `textContent` (non `innerText`) contiene «GIF» e «PDF»; con `sticker-cat-tutti` la riga
   **non c'è**. A 1440 e 390, cookie tema giorno e notte: 4 schermate. **Controllo positivo**:
   togli la `<p>` → rossa.
3. **Non regressione**: `tests/adesivi-animati.test.ts` 16/16 + 1, `tests/icone-animate.test.ts`
   3/3, `e2e/test-sticker-licenze-63.mjs`, `e2e/smoke-icone-libreria.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 1 chiave nuova ×36
npm run test:budgets     # una riga nel pannello: tetti fermi, se un numero si muove lo dichiari
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (matrice in `src` + prova; riga nel pannello + chiave + e2e) con: righe cambiate,
esito delle prove col numero e i due controlli positivi, le 4 schermate, i cancelli con l'uscita,
il peso gzip dell'editor prima/dopo. **Condizioni di arresto**: `matriceExport` già in `src`;
il pannello Sticker non ha più la categoria `animati`; una riga equivalente esiste già
(cerca «GIF» in `sticker-sidebar.tsx`: oggi 0).
