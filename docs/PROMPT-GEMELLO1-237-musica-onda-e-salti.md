# LETTERA D'INCARICO 237 — Musica: l'onda che si muove, la barra che comanda, i salti avanti e indietro (voce 278, disegno di Marco dell'11/9; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: nel pannello Musica dell'editor un brano parte e si ferma, e basta: niente barra, niente tempo, niente segno che «sta suonando».
- **Cosa si fa**: sotto il brano in ascolto compare un lettore come nella foto di Spotify: **onda animata**, **barra di progresso** trascinabile con tempo trascorso/totale, tasti **indietro veloce / play / avanti veloce** (salto di 10 secondi dentro lo stesso brano).
- **Chi**: Gemello 1, ramo `claude/237-musica-onda-e-salti` da `origin/main`, 2 commit.
- **Fatto quando**: prova in browser sui pixel a 1440 e 390 px, nei due temi; l'onda si muove solo mentre suona; +10 s sposta davvero il brano.
- **Non si tocca**: la ricerca Openverse, la rotta, il pannello Musica AI dello Studio Video, i registri, `package.json`.

> Scritta dal cervello di cantiere l'11/9/2026 su `origin/main` a ff3492c34. Voce 278, chiesta da
> Marco il 31/8 («una luce che gira… una barra di progressione per andare avanti o indietro»);
> l'11/9 Marco ha **precisato il disegno con due foto** (la barra laterale Spotify di
> github.com/Nazia-99/Spotify-Sidebar-UI): l'onda a barre al posto della luce che gira, la barra
> di progresso, e i tasti avanti/indietro **veloce dentro lo stesso brano**, non brano successivo.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Il ramo `gemello/278-musica-player` (b2a930ee8, 31/8, **non fuso**, 635 commit indietro) ha fatto
  la «luce che gira» (anello conico) + 1 chiave i18n + `tests/musica-tempo-278.test.ts` (33 righe).
  **Non si ribasa**: il disegno è cambiato (onda, non anello). Leggilo: se la prova del tempo o
  la funzione che formatta `m:ss` ti servono, le copi a mano nel tuo ramo e lo scrivi in ricevuta.
- Rifai: `git grep -n -E "musica-media|MusicaMedia" origin/main -- src` (oggi montato solo in
  `image-sidebar.tsx:602`, scheda `musica`) e `ls-remote --heads origin | grep -E "237|278|music"`.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| il pannello | `src/features/editor/components/musica-media.tsx` (153 righe) | ricerca Openverse (`media.search.music`), elenco `musica-media-risultati` (:120), righe `<li className="rounded-lg border border-border/70 p-2 text-[13px]">` (:122) |
| l'audio | `:35-36, :83-85` | **un solo** `HTMLAudioElement` in `audioRef` (creato al primo play), `inAscolto` = id della riga che suona; play/pausa alla riga :127-130 (`Play`/`Pause` di lucide) |
| cosa manca | tutto il file | nessun `timeupdate`, `currentTime`, `duration`, nessuna barra, nessun tempo, nessun `data-testid` sul lettore |
| dove è montato | `image-sidebar.tsx:27, :602` | `{tab === "musica" && <MusicaMedia />}`: il pannello vive nella colonna Media dell'editor |
| prove oggi | `tests/musica-libera*.test.ts`, `tests/musica-motore.test.ts`, `e2e/smoke-musica-ai.mjs` | ricerca e motore; la smoke è del pannello **Musica AI** (`music-panel`, `musica-genera-bottone`): un altro pannello, non si tocca |
| chiavi i18n | `it.ts` | nessuna chiave `musica.*` del lettore: ne servono tre (§2), in 36 dizionari |
| movimento | `globals.css`, `tailwind.config.ts` | cerca `prefers-reduced-motion` e le keyframes già in casa (`animate-`) prima di scriverne di nuove |

## 2. La cura (in ordine, con i nomi dei file)
1. **Il lettore della riga in ascolto**, in `musica-media.tsx`, sotto la `<li>` attiva (solo quella):
   `data-testid="musica-player"` con, dall'alto: (a) **onda** `musica-onda`: 7 barre verticali
   (`span` in un `div` flex, altezza 12-28 px, colore `bg-primary`), keyframes CSS con ritardi
   sfalsati, **in moto solo mentre `!audio.paused`** (classe `animate-…` tolta in pausa), e con
   `prefers-reduced-motion` le barre restano ferme a metà altezza; (b) **titolo · autore** come
   già nella riga; (c) **barra di progresso** `musica-progresso`: `<input type="range" min=0
   max={duration} step=0.1 value={currentTime}>` stilizzato con i token del tema (`accent-primary`,
   altezza 4 px, pomello 12 px), `onInput` → `audio.currentTime = valore`; ai lati il tempo
   `musica-tempo` «0:42 / 3:10» (`m:ss`, funzione pura `formattaTempo(secondi)` in
   `utils/musica-tempo.ts`); (d) i tre tasti: `musica-indietro` (icona `Rewind`/`SkipBack`
   di lucide, salto **−10 s**), play/pausa grande al centro (riusa `Play`/`Pause`), `musica-avanti`
   (**+10 s**). Il salto è una funzione pura `salta(currentTime, duration, delta)` che **non esce
   da [0, duration]** (stesso file `musica-tempo.ts`).
2. **Il tempo che scorre**: `timeupdate` e `loadedmetadata` sull'`Audio` condiviso aggiornano
   `currentTime`/`duration` in stato locale (niente stato globale, niente `setInterval`); `ended`
   riporta `inAscolto` a `null`; cleanup alla smontatura (`pause()`, listener tolti, `src = ""`).
   Cambiare riga mette in pausa la precedente: già così (:85), resta così.
3. **Tre chiavi i18n** in **36 dizionari** (`en.ts` è in CRLF: usa `scripts/i18n-add.mjs` o
   controlla il fine riga): `musica.indietro10` («Indietro di 10 secondi»), `musica.avanti10`
   («Avanti di 10 secondi»), `musica.progresso` («Posizione nel brano»), tutte come `aria-label`;
   traduzione vera in ogni lingua, registro informale. `npm run test:i18n` a 0 difetti.

Fuori territorio: la ricerca e la rotta Openverse (voce 238, lettera 212), il pannello Musica AI
dello Studio Video, la timeline video (lettera 211), i registri, `package.json`. Niente libreria
nuova: onda e barra sono CSS + `<input type="range">`. Tetti fermi: il pannello è già nel pacco
dell'editor; se `test:budgets` si muove di più di 2 KB raw, lo dichiari e non alzi.

**D1 — decisa dal cervello, da confermare da GLM cervello**: il salto è di **10 secondi** (il
tasto lo dice nell'aria-label); il tasto tenuto premuto **non** accelera in questa tranche.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/musica-tempo-237.test.ts`: `formattaTempo(0)="0:00"`, `(65)="1:05"`,
   `(3599)="59:59"`, `NaN`→`"0:00"`; `salta(5, 200, -10)=0`, `salta(195, 200, 10)=200`,
   `salta(50, 200, 10)=60`. Prova strutturale: `musica-media.tsx` porta i sei testid e le tre
   chiavi, e usa `formattaTempo`/`salta` per percorso reale. **Controllo positivo**: togli il clamp
   in `salta` → rossa; togli un testid → rossa.
2. **In browser** `e2e/test-musica-lettore-237.mjs`: apri `/demo`, scheda Media → Musica; Openverse
   **finto** con `page.route` (idioma della lettera 212: due brani di fixture, WAV di 30 s generato
   in prova o preso da `e2e/fixtures`); cerca, premi play sulla prima riga: (a) `musica-player`
   compare sotto **quella** riga e non sotto le altre; (b) due screenshot dell'onda a 300 ms di
   distanza **differiscono** (barre in moto) e, dopo pausa, due screenshot **coincidono**;
   (c) `musica-avanti` → `audio.currentTime` (letto con `page.evaluate` sull'`<audio>`) cresce di
   10 ± 0,5 s; `musica-indietro` da 3 s → 0; (d) trascina `musica-progresso` a metà → `currentTime`
   ≈ `duration/2` e `musica-tempo` mostra il valore giusto; (e) **pixel** a 1440 e 390 px nei due
   temi (cookie `CHIAVE_TEMA` giorno/notte): la barra e i tasti stanno **dentro** il rettangolo
   del pannello Media, niente scorrimento orizzontale, contrasto dei tasti ≥ 3:1 sul fondo
   (sonda di `test-contrasto-interno.mjs`). 8 schermate in ricevuta. **Controllo positivo**: forza
   l'onda ferma durante il play → (b) rossa.
3. **Non regressione**: `tests/musica-libera*.test.ts`, `tests/musica-motore.test.ts`,
   `e2e/smoke-musica-ai.mjs` (il pannello AI non cambia), `npm run test:e2e:contrasto-interno`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # tre chiavi nuove, 36 dizionari, 0 difetti
npm run test:budgets     # tetti fermi
node e2e/run.mjs e2e/test-musica-lettore-237.mjs
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (lettore + prove) con: le righe cambiate, l'esito delle prove col numero e i controlli
positivi, le 8 schermate (1440/390 × giorno/notte × play/pausa), i cancelli con l'uscita, e ciò
che non hai fatto. **Condizioni di arresto**: `musica-media.tsx` su origin ha già una barra o un
`timeupdate` (qualcuno ha fuso il 278); l'`Audio` condiviso non espone `duration` per i brani
Openverse (stream senza `Content-Length`: scrivilo con l'URL di prova, e la barra resta
indeterminata); il pannello Media non ha spazio per tre tasti a 390 px (schermata, decide Marco).
