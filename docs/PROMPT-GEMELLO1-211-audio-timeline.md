# LETTERA D'INCARICO 211 — il taglio in mezzo dell'audio (voce 165, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 165 è aperta (la 160 è chiusa E pubblicata dal 17/8) ma non iniziata: la
  musica non si può tagliare in mezzo, e la pagina video tiene UNA traccia mentre il modello e
  la timeline ne reggono già una lista.
- **Cosa si fa**: la pagina passa alla lista; le forbici, con una barra audio selezionata,
  dividono la traccia al cursore in due che suonano e si esportano entrambe.
- **Chi**: Gemello 1, ramo `claude/211-audio-dividi`, 2-3 commit.
- **Fatto quando**: in browser, un WAV di 4 s diviso a 2 s dà due barre che sommano la
  durata di prima, sopravvivono al ricaricamento, e l'export mescola N tracce.
- **Non si tocca**: la voce 91 (clip che sopravvivono, corsie), il trascinamento preciso
  (tranche 2), il caricamento di più file (tranche 3), `package.json`, i registri.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Passo 0 fatto:
> ROADMAP.md:137 (changelog 160, 17/8): «fusa nel main (29126f7b) … PUBBLICATA il 17/8 (deploy
> 6b381b93): la voce è CHIUSA … La 165 (sorpasso) è ora APERTA». La riga di dettaglio 1115 dice
> ancora «⛔ NON SI APRE prima che la #160 sia chiusa E pubblicata»: la condizione è soddisfatta,
> la riga è stantia. Marco 17/8: «il punto interrogativo si toglie, è deciso». La 91
> (ROADMAP.md:1078) resta ferma. Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote`: `claude/338-voce-narrante-ui` (a49bc2bd, non leggibile dal box: refs stantie)
  aggiunge un WAV con `addMusic` — su main la voce narrante entra da `onVoceFile → addMusic([f])`
  (page.tsx:3128): la firma `addMusic(files)` NON cambia. `claude/178-timeline-misura`
  (2a778359) è la lettera 178, censita «già fatta» (ROADMAP.md:618). `gemello/278-musica-player`
  è il pannello Media dell'editor (voce 278), non lo Studio Video.
- Nessuna lettera 165/91 in `docs/`. Se trovi un ramo con `dividiTraccia`: fermati e scrivilo.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| il modello è una lista | `src/features/durata/audio.ts:17-21` | «Il modello è una LISTA; l'interfaccia di oggi ne mostra una»; :12-15 «il taglio in mezzo … stanno nella voce del sorpasso, non qui» |
| `TracciaAudio` | audio.ts:35-65 | id, assetId, name, start, trimIn, trimOut, volume, fadeIn, fadeOut, crediti?, licenza?; `MIN_DURATA_AUDIO` 0.2 (:25); `spostaTraccia` 101-108; `tagliaBordo` 119-149; `volumeA`, `filtroUscita` ~160-190 |
| la pagina tiene UNA traccia | `src/app/video/page.tsx` (3662 righe) | `AudioVivo` :355-361; `useState<AudioVivo \| null>` :395; `audioStatoRef` :396; `selAudioId` :398 |
| riapertura: solo la prima | page.tsx:1381 | `doc.audioTracks?.[0]`; prune con `[tracciaRiaperta]` :1407 |
| salvataggio | page.tsx:1149-1151 | `docOf` scrive `[audioStatoRef.current.traccia]`; `documento.ts:92,105` e `types.ts:190` reggono la lista |
| comandi | page.tsx | `patchTraccia` :1629; `addMusic` :1633-1643 (conferma di sostituzione, `audioInAttesa` :403); `applicaAudio` :1655-1680; `spostaAudio`/`tagliaAudio` :1703-1713 ignorano `_id` |
| anteprima: un `<audio>` | page.tsx:463, 942-961 | `musicRef` unico; `sincronizzaAudio` legge `audioStatoRef.current.traccia` |
| export: un ingresso | page.tsx:2192-2222 | `-i music`, `filtroUscita(traccia, 1)`, `[0:a][a<id>]amix=inputs=2`; `-metadata comment=` dai crediti :2205 |
| timeline: già lista | `src/features/video/timeline.tsx` | prop `audioTracks[]` :99, corsie `assignLanes` :239-241, drag con `snapTime` :300-310, frecce 0,1/1 s :818-824; props costruite come array di UNO :2741-2755 |
| forbici delle clip | page.tsx:1738-1773 | `splitInfo`/`splitAtPlayhead`, `SPLIT_MIN`; pulsante `video-split` :2698 (Scissors), `canSplit` :1775; chiavi `video.split`/`video.splitTip` it.ts:1287-1288 |
| e2e della 160 | `e2e/smoke-audio-160.mjs` | WAV di 4 s costruito :31-40; testid `music-add`, `music-name`, `tl-audio-<id>(-start/-end)`, `music-replace(-no)`, `video-save` |

Il taglio in mezzo produce DUE tracce: non esiste senza la lista nella pagina. Per questo la
tranche 1 è «lista + dividi». Il trascinamento preciso (D1) va in tranche 2: la calamita
(`snapTime` :307) e le frecce (:818-824) ci sono già; mancano il bypass e la lettura del tempo.

## 2. La cura (in ordine, con i nomi dei file)

1. `audio.ts`: `dividiTraccia(t, istante, durataSorgente = 0): [TracciaAudio, TracciaAudio] | null`
   pura. `null` se `istante` non sta in `(start + MIN, fine − MIN)`. Sinistra: stesso id,
   `trimOut = trimIn + (istante − start)`, `fadeOut = 0`. Destra: id nuovo, `start = istante`,
   `trimIn = taglio`, `trimOut = t.trimOut`, `fadeIn = 0`. Volume, assetId, name, crediti,
   licenza copiati in entrambe (D2: la dissolvenza d'entrata resta a sinistra, quella d'uscita
   va a destra). Aggiorna il commento :12-15: il taglio in mezzo è arrivato.
2. `audio.ts`: `argomentiMix(tracce, nomiFile): string[]` pura — gli argomenti ffmpeg di
   :2209-2216 generalizzati a N tracce: `-i` per ciascuna, `filtroUscita(t, k+1)` in catena,
   `[0:a][a<id1>]…[a<idN>]amix=inputs=N+1:duration=first:dropout_transition=0[a]`.
3. `page.tsx`: `audio: AudioVivo[]` (file/url/durataSorgente per traccia; le due metà di un
   taglio CONDIVIDONO file, url e assetId come `duplicateClip` :1720-1724). `audioStatoRef`,
   `docOf`, prune, riapertura (`doc.audioTracks ?? []`, un `getAsset` per assetId distinto),
   `patchTraccia(id, patch)`, `spostaAudio`/`tagliaAudio` per id, `removeMusic` sulla
   selezionata, cursori volume/fade :3062-3088 sulla selezionata (o la prima). `addMusic`:
   con tracce presenti chiede come oggi e «sì» sostituisce l'intera lista (D3: i più file sono
   la tranche 3). `addMusicaLibera` e `onVoceFile` invariati nella firma.
4. `page.tsx` anteprima: un `<audio>` per traccia (mappa id → elemento, elementi nascosti con
   `key=id`); `sincronizzaAudio` cicla la lista con gli stessi calcoli (`volumeA`, drift 300 ms).
5. `page.tsx` export: `argomentiMix` al posto delle righe :2209-2216; un `writeFile` per
   assetId distinto; i crediti nel `comment` restano quelli della prima traccia che ne ha.
6. Le forbici `video-split`: con `selAudioId` valorizzato dividono l'audio al cursore
   (`dividiTraccia`), altrimenti la clip come oggi; `canSplit` copre i due casi; la
   selezione passa alla metà sinistra. Chiave nuova `video.splitAudioTip` «Dividi la traccia
   audio al cursore» (×36, tu informale) per aria-label e title quando l'audio è selezionato.
   Timeline: nessuna modifica (le corsie reggono già N barre).

Fuori territorio: bypass della calamita, badge del tempo, zoom (tranche 2); più file caricati
insieme (tranche 3); loop/velocità/tono; la 91. Nessuna dipendenza nuova.

## 3. Le prove (prima rosse, poi verdi)

1. **Unitaria** `tests/dividi-traccia-165.test.ts`: le durate delle due metà sommano quella
   di prima; la destra comincia dove finisce la sinistra; fuori dai bordi (entro `MIN`) → null;
   fade ripartite; crediti/licenza in entrambe; `argomentiMix` con 2 tracce contiene
   `amix=inputs=3` e due `-i`, con 1 traccia coincide con gli argomenti di oggi (:2209-2216).
   **Controllo positivo**: se il taglio a destra parte da `trimIn` originale, la somma sbaglia.
2. **In browser** `e2e/smoke-audio-165.mjs` (da `smoke-audio-160.mjs`): clip immagine + WAV 4 s;
   porta il cursore a 2 s (usa il gesto che la 160 usa per il playhead: misuralo), seleziona
   la barra, clic `video-split`: DUE `tl-audio-*`, larghezze che sommano la barra di prima
   (±2 px), la seconda comincia dove finisce la prima; `video-save`, ricarica: ancora due
   barre. Con la clip selezionata le forbici dividono ancora la clip. Schermate 1440/390,
   due temi. L'MP4 non si esporta in e2e (ffmpeg.wasm non gira lì:
   `smoke-video-transizioni.mjs:25-28`): l'export a N tracce lo prova `argomentiMix`.
3. **Non regressione**: `e2e/smoke-audio-160.mjs` verde senza modifiche (una traccia = lista
   di uno; `music-replace` ancora chiede); `tests/musica-libera.test.ts`; `npm run test:unit`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # una chiave nuova ×36
npm run test:budgets     # page.tsx cresce: se un tetto di righe si muove, riga tetto: e perché
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Commit 1 (modello + prove pure), 2 (pagina: lista, anteprima, export), 3 (forbici + e2e).
Nella ricevuta: righe cambiate, esito col numero e controllo positivo, cancelli con l'uscita,
schermate, e come si comporta «Annulla» sul taglio (history.ts non nomina `audioTracks`: se
il dividi non è annullabile come non lo sono le mosse della 160, dichiaralo, non curarlo qui).
Arresto: se la riapertura di N tracce richiede una migrazione del documento salvato
(`types.ts:180-190`), fermati e scrivi la misura.
