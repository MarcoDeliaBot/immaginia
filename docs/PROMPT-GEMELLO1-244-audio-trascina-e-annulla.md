# LETTERA D'INCARICO 244 — trascinamento preciso delle tracce audio e taglio annullabile (voce 165, tranche 2; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 211 (fusa l'11/9) ha dato la lista delle tracce e le forbici, e ha dichiarato
  due buchi: «trascinamento preciso rimandato a tranche 2» e «il taglio audio non è annullabile».
  Oggi la barra si aggancia a testina e stacchi delle clip, MAI ai bordi delle altre tracce; non
  si può spegnere la calamita; e Annulla ignora l'audio: dividi, sposta, taglia, volume.
- **Cosa si fa**: aggancio ai bordi delle altre tracce, Ctrl spegne la calamita, un'etichetta col
  tempo mentre trascini; ogni mossa sull'audio entra nella cronologia (Ctrl+Z la disfa).
- **Chi**: Gemello 1, ramo `claude/244-audio-trascina-e-annulla`, 3 commit.
- **Fatto quando**: unitaria della calamita pura verde; in browser una barra trascinata a 5 px
  dal bordo dell'altra si aggancia, con Ctrl no, e Annulla dopo le forbici torna a UNA barra.
- **Non si tocca**: `dividiTraccia`, `history.ts`, la corsia delle clip, `package.json`, i registri.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 165
> (`ROADMAP.md:1116`: «(2) trascinare l'audio sulla corsia con precisione»; Marco 17/8: «il punto
> interrogativo si toglie, è deciso»). Tranche 1 = LETTERA 211, fusa in `3ae870922` (11/9):
> «Dichiarato: il taglio audio non e annullabile (history non nomina audioTracks) — tranche
> futura»; la lettera 211 §1: «mancano il bypass e la lettura del tempo». Ricevuta = commit
> spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads`: `claude/211-audio-dividi` (fuso), `claude/178-timeline-misura` (lettera
  178, vecchia). Nessun ramo 244, nessuna lettera 244 in `docs/`. Ricontrolla.
- `git grep -n "puntiAudio\|commitAudio\|audioDaDocumento" origin/main -- src`: deve dare 0.
  Se trovi un `pushHistory` che parte da `patchTraccia`, fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| i punti della calamita | `src/features/video/timeline.tsx:232` | `punti = snapPoints(clips, playhead, total)`: zero, fine, testina, stacchi delle clip — **le tracce audio non ci sono** |
| `snapPoints`/`snapTime` | `src/features/video/timeline-model.ts:74-86, 94-113` | pure; soglia `SNAP_PX = 8` `:33` in pixel |
| il trascinamento della barra | `timeline.tsx:300-311` | assoluto, `snapTime(bersaglio, punti, pxPerSec)` `:307`, guida `setAggancio` `:308`, `onMoveAudioRef.current(id, s.time − a.start, true)` `:309` — **nessun bypass**; il terzo argomento (`coalesce`) è nel tipo `:103` |
| i bordi | `timeline.tsx:292-299` | delta incrementali, senza calamita |
| le frecce | `timeline.tsx:818-823` | 0,1 s / 1 s con Shift |
| la guida | `timeline.tsx:883-892` | `timeline-snap`, visibile solo mentre `aggancio !== null` |
| il tempo sulla barra | `timeline.tsx:797-874` | nessuna etichetta; le clip mostrano `toFixed(1)` `:599`; la pagina ha `fmtT` m:ss.d `page.tsx:2534-2536` |
| la pagina | `src/app/video/page.tsx:1750-1761` | `spostaAudio(id, delta)` **ignora** `coalesce`; `tagliaAudio` idem; entrambi → `patchTraccia` `:1660` → solo `setAudio` |
| le forbici | `page.tsx:1793-1826` | `setAudio` + `setSelAudioId(sx.id)`: nessun `pushHistory` |
| il documento | `page.tsx:1158-1160` | `docOf` mette già `audioTracks` nel documento: la cronologia **potrebbe** vederle |
| la cronologia delle clip | `page.tsx:1171-1184` | `commitClip(next, coalesceKey)`: ref, stato, `pushHistory` con la chiave del gesto |
| il ritorno | `page.tsx:1505-1535` | `doUndo`/`doRedo` rimettono overlays e clip (`clipDaDocumento` `:1193-1222` riattacca i byte per `assetId`), **non l'audio** |
| i byte | `page.tsx:357-363, 1727-1739` | `AudioVivo {traccia, file, url, durataSorgente}`; `removeMusic` revoca l'URL e `deleteAsset` `:1735-1736`: i byte muoiono |
| `pushHistory` | `src/features/video/history.ts:104-130` | fonde solo con la stessa `coalesceKey`; `undo` `:160-172` |
| prove | `tests/video-timeline.test.ts:100-125` | idioma della calamita; `e2e/smoke-audio-165.mjs`: WAV 4 s, testina via `video-scrub` `:115-116`, `video-split` `:124`, `SELETTORE_BARRE` `:53`, temi `:143-146`, `video-save` `:152`; `video-undo`/`video-redo` `page.tsx:2709, 2721` |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la calamita pura.** `timeline-model.ts`: `puntiAudio(tracce: {id, start,
   durata}[], escludiId): number[]` (inizio e fine di ogni ALTRA traccia; durata 0 → solo
   l'inizio); `snapPoints(clips, playhead, total, extra: number[] = [])` fonde, deduplica,
   ordina (firma compatibile: le chiamate di oggi non cambiano). `formattaIstante(s): "m:ss.d"`
   pura (la logica di `fmtT` `page.tsx:2534`, spostata qui e importata dalla pagina).
2. **Commit 2 — timeline.** In `:300-311` i punti della barra diventano
   `snapPoints(clips, playhead, total, puntiAudio(audioRef.current, drag.id))`; con `e.ctrlKey`
   o `e.metaKey` niente calamita (**D1**: Ctrl, lo stesso tasto che la 210 usa sul foglio per
   le guide; `aggancio` a `null`). Mentre `drag.tipo === "audio"` la barra mostra
   `tl-audio-tempo` con `formattaIstante(a.start)` (**D2**: l'inizio della traccia, che è la
   cosa che stai posando); sparisce al rilascio. I bordi (`:292-299`) restano a delta.
3. **Commit 3 — l'audio entra nella cronologia.** `page.tsx`: `commitAudio(next: AudioVivo[],
   coalesceKey?)` sul modello di `commitClip` `:1171-1184` — **leggi `docOf` PRIMA di toccare
   `audioStatoRef`** (la lezione di `:1225-1229`: `docOf` legge il ref `:1160`). `patchTraccia`
   `:1660` prende `coalesceKey?` e passa da `commitAudio`; `spostaAudio` usa `audio:<id>:start`
   quando `coalesce` è vero (oggi l'argomento cade `:1750`), `tagliaAudio` `audio:<id>:<bordo>`,
   volume/dissolvenze `audio:<id>:<campo>`, le forbici (`:1806`) e `applicaAudio` senza chiave.
   `doUndo`/`doRedo` (`:1505-1535`): `riattaccaAudio(r.project.audioTracks ?? [],
   audioStatoRef.current)` — pura in `src/features/durata/audio.ts`: per ogni traccia salvata
   cerca un vivo con lo stesso `assetId` (le metà di un taglio condividono i byte) e riusa
   `file/url/durataSorgente`; senza vivo la traccia cade. Poi `setAudio` + ref; se
   `selAudioId` non esiste più → `null` (idioma `:1516-1519`). **D3**: `removeMusic` NON è
   annullabile in questa tranche (i byte muoiono a `:1735-1736`; serve un cestino per
   `assetId`, tranche 3): lo dichiari in ricevuta, non lo curi.

Fuori territorio: calamita sui bordi, zoom della timeline, cestino dei byte (annulla di
`removeMusic`), più file insieme (tranche 3), loop/velocità/tono, la corsia delle clip.
Nessuna chiave i18n (l'etichetta è un numero).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/audio-snap-244.test.ts` (idioma `video-timeline.test.ts:100-125`):
   `puntiAudio([{a: 1, 3}, {b: 6, 2}], "a") = [6, 8]`; con durata 0 solo l'inizio;
   `snapPoints(clips, 99, 5, [6, 8])` contiene 6 e 8 ordinati senza doppioni;
   `snapTime(5.95, punti, 60).snapped = 6`; `formattaIstante(65.25) = "1:05.2"`, `(0) = "0:00.0"`.
   `riattaccaAudio`: due metà con lo stesso `assetId` riattaccano entrambe; una traccia senza
   vivo cade. **Controlli positivi**: senza `escludiId` la traccia si aggancia al proprio inizio
   (`puntiAudio` con "a" restituisce 1) → rosso; `riattaccaAudio` per `id` invece che per
   `assetId` → la metà destra (id nuovo) cade → rosso.
2. **In browser** `e2e/smoke-audio-244.mjs` da `smoke-audio-165.mjs` (WAV 4 s, testina a 2 s,
   forbici → 2 barre): (a) trascina la barra destra di +1 s (`mouse.down` al centro, `move` a
   passi, `up`), poi riportala a 5 px dopo il bordo destro della sinistra → `left` della destra
   = `right` della sinistra ±1 px e `timeline-snap` visibile durante il gesto; (b) lo stesso con
   Control premuto → nessun `timeline-snap`, posizione grezza ±1 px; (c) durante il gesto
   `tl-audio-tempo` visibile e conforme a `/^\d+:\d\d\.\d$/`, assente al rilascio; (d) dopo le
   forbici `video-undo` → 1 barra, `video-redo` → 2; dopo un trascinamento `video-undo` → la
   barra torna al `left` di prima; (e) `video-undo` poi `video-save` e ricarica → 1 barra.
   **Controllo positivo**: (a) su main è rossa (la barra non si aggancia all'altra): misuralo e
   scrivi il numero. Schermate 1440/390 × chiaro/scuro (idioma 165 `:143-146`).
3. **Non regressione**: `e2e/smoke-audio-165.mjs` 7/7, `e2e/smoke-audio-160.mjs` exit 0,
   `tests/dividi-traccia-165.test.ts` 10/0, `tests/video-timeline.test.ts`,
   `e2e/test-video-timeline.mjs` (le clip si agganciano come prima).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # page.tsx (3.759 righe) cresce: se un tetto si muove, riga e perché
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit (calamita pura; timeline; cronologia) con: le righe cambiate, l'esito col numero
e i controlli positivi, i cancelli con l'uscita, le quattro schermate, la frase «`removeMusic`
non è annullabile: i byte muoiono a `page.tsx:1735-1736`, tranche 3», D1-D3 da confermare da
ZCode. Condizioni di arresto: se `pushHistory` con l'audio nel documento supera
`HISTORY_BYTE_MAX` su un progetto normale (misura `peso`), o se l'anteprima a un `<audio>` per
traccia non regge il rimontaggio dopo Annulla: fermati con la misura. L'arresto è una consegna.
