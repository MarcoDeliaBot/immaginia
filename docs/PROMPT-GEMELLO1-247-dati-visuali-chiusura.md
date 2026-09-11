# LETTERA D'INCARICO 247 — I grafici si modificano: la prova sui pixel che chiude la voce (voce 139, chiusura; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la modifica di un grafico già sul foglio è fatta dal 17/8 ed è su `origin/main`.
  La smoke che la sorveglia (954 righe) legge il MODELLO del gruppo — dati, colori dei figli,
  opzioni — mai i pixel disegnati. Un grafico che cambia dati ma non si ridisegna passerebbe.
- **Cosa si fa**: una sezione nuova nella stessa smoke: si fotografano i pixel del rettangolo
  del grafico prima e dopo (dati, legenda, colore) e si pretende che cambino; stessi dati
  riapplicati → pixel identici (controllo positivo). Zero codice di prodotto.
- **Chi**: Gemello 1, ramo `claude/247-grafici-pixel`, 1 commit.
- **Fatto quando**: la sezione è verde su `origin/main`, e arrossisce se si spegne il ridisegno.
- **Non si tocca**: `chart-sidebar.tsx`, `chart-render.ts`, `package.json` (la smoke è già
  cablata). La «verifica sul vivo» non è codice: la fa GLM cervello dopo il deploy.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. ROADMAP.md:146
> (indice): «un grafico già sul foglio si modifica (dati, assi, legenda, etichette, colori, testo
> alternativo) … ⚠️ La voce NON è chiusa: resta la pubblicazione e la verifica sul vivo».
> ROADMAP.md:1105 (dettaglio) dice ancora «Resta aperta: selezionare un grafico già inserito e
> modificarne dati…»: è indietro rispetto al codice, lo aggiorna GLM cervello. Ricevuta = commit
> spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `claude/139-colori-documento` (`a861838e`, antenato di main) è l'INCARICO 139 (colori recenti
  nel selettore), non la voce 139: omonimia, non sovrapposizione. Nessuna lettera 139/247 in
  `docs/`. Ricontrolla `ls-remote --heads` per rami `*247*` o `*grafic*` nati dopo il 12/9.
- `git grep -n "getImageData\|toDataURL" origin/main -- e2e/smoke-modifica-grafici.mjs` deve
  dare solo le righe 195 e 779 (la sonda del contrasto del pannello): se compare una lettura
  dei pixel del GRAFICO, qualcuno l'ha fatta — arresto con la misura.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| La modifica esiste | `src/features/editor/components/chart-sidebar.tsx:4` (767 righe) | «MODIFICARE UN GRAFICO GIA' SUL FOGLIO (#139, seconda tranche)»; 9 tipi 79-89; `useBrandColors` 268 |
| I ganci | stesso file | `chart-edit-panel` 481, `chart-edit-data` 508, `chart-edit-apply` 538, `chart-edit-types` 560, sezioni assi 585 / etichette 620 / colori 653, `chart-edit-palette-default` 660, `-palette-brand` 675, `-swatches` 696, `chart-edit-alt` 729, `chart-edit-done` 756 |
| È pubblicata | `git log origin/main -- chart-sidebar.tsx` | `2d37e3bdb` 17/8 feat(139) e `aed6e53ba` 17/8 fix(139) sono nella storia di `origin/main`: main è ciò che Vercel pubblica (il verde dell'ultimo deploy non l'ho misurato: lo legge GLM cervello con `gh run list`) |
| La smoke | `e2e/smoke-modifica-grafici.mjs` (954 righe), in `test:e2e:smoke` (`package.json:50`) | 11 sezioni: 1 pulsante 242, 2 dati 267, 3 errori riga/colonna 314, 3b interruttori 353, 4 aspetto 427, 5 annulla/ripeti 529, 6 export 637, 7 riapertura 680, 8 tastiera 745, 9 contrasto 778, 10 telefono 390 816, 11 notte 883 |
| Cosa legge | `smoke-modifica-grafici.mjs:136-160` `leggiGrafico` | `chartType`, `chartData.labels/values`, `chartOptions`, `altText`, `livelli`, `riempimenti` (fill dei figli con `chartRole === "bar"`), `testi`: **il modello, non il disegno** |
| Pixel nella smoke | righe 176-216, 779 | `getImageData(0,0,1,1)` su una tela di servizio per misurare il contrasto del PANNELLO: nessuna lettura della tela dell'editor |
| Come si scrivono i dati | `smoke-modifica-grafici.mjs:166-168, 254-260` | `scriviDati(pg, testo)` riempie `chart-edit-data`; il pannello si apre coi dati veri («Gen\t40», «Mar\t52») |
| L'idioma dei pixel in casa | `e2e/smoke-forme-testo.mjs:180`, `e2e/smoke-confronto.mjs:659-661` | `window.__ed.canvas.lowerCanvasEl` / `getElement()` + `obj.getBoundingRect()`; `e2e/smoke-video-inquadratura.mjs:138-146` legge un pixel e pretende rosso/blu |
| Le unitarie | `tests/grafici-{completi,modifica,identita-modifica,identita-lingua,omissioni,ui-validazione}.test.ts` | 6 file: il modello è coperto |

## 2. La cura (una sezione nella smoke, niente altro)
1. In `e2e/smoke-modifica-grafici.mjs`, subito dopo la sezione 4 (427-528, stesso editor a
   1440), una **sezione 4b · I PIXEL**. Un aiutante `fotografaGrafico(pg)` in `pg.evaluate`:
   `g = canvas.getObjects().find(o => o.chartType)`; `r = g.getBoundingRect(true, true)`;
   `s = canvas.getRetinaScaling()`; `ctx = canvas.lowerCanvasEl.getContext("2d")`;
   `d = ctx.getImageData(r.left*s, r.top*s, r.width*s, r.height*s).data`; torna
   `{ impronta: <FNV-1a a 32 bit sui byte>, nonVuoti: <pixel con alpha>0 e diversi dal fondo>,
   barra0: <[r,g,b] al centro del primo figlio con chartRole "bar"> }`. Il centro del figlio si
   prende dal suo `getBoundingRect(true, true)`, moltiplicato per `s`.
2. Le misure, ognuna con `check(...)` come le altre sezioni:
   - **identità** (controllo positivo della misura): `scriviDati` con gli stessi dati letti dal
     pannello + `chart-edit-apply` → `impronta` identica a prima (se cambiasse, la misura è
     rumore e tutto il resto non vale);
   - **dati**: dati diversi (un valore raddoppiato) + apply → `impronta` diversa e `nonVuoti`
     cambia;
   - **legenda**: l'interruttore della legenda (sezione 4, 427+) → `impronta` diversa; riacceso
     → torna quella di prima;
   - **colore**: il colore scelto nella sezione 4 (`chart-edit-color-0`, quello che oggi si
     legge solo nei `riempimenti`) → `barra0` è quel colore a ±2 per canale (la tolleranza
     dell'antialias; come `rosso()`/`blu()` nella smoke video).
3. Non si tocca una riga di prodotto: se per leggere `getRetinaScaling` o `lowerCanvasEl` ti
   manca qualcosa in `window.__ed`, usa `canvas.getElement()` (idioma `smoke-confronto.mjs:659`).

Fuori territorio: la verifica sul vivo (GLM cervello apre un grafico in produzione dopo il deploy
e ripete il gesto: non è codice); l'allineamento di ROADMAP.md:146/1105 (registri); il pannello e
il motore (`chart-sidebar.tsx`, `chart-render.ts`) non cambiano; nessuna chiave i18n.

## 3. Le prove (prima rosse, poi verdi)
1. **La sezione nasce rossa**: prima di scrivere le misure, lancia la sezione con
   `impronta` calcolata su un rettangolo vuoto (0×0): identità e dati devono ARROSSIRE (esito
   stampato). Poi il rettangolo vero: verde.
2. **Controllo positivo sul prodotto**, a mano, in consegna: in una copia di lavoro spegni il
   ridisegno dopo apply (il `requestRenderAll` del gruppo in `chart-sidebar.tsx`, o rimetti il
   `chartData` senza ricostruire i figli): la sezione «dati» arrossisce mentre la sezione 2 di
   oggi (modello) resta verde. Scrivi il numero delle rosse. Ripristina.
3. **Non regressione**: le 11 sezioni con gli stessi numeri; `npm run test:unit` sui 6 file
   `grafici-*` invariati.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
node e2e/run.mjs e2e/smoke-modifica-grafici.mjs     # la smoke intera, numero prima/dopo
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: le righe aggiunte (un file), il numero dei check prima/dopo, l'esito della nascita
rossa e del controllo positivo sul prodotto, i cancelli con l'uscita, e una riga per GLM cervello:
«pubblicata con main da `2d37e3bdb`; verifica sul vivo da fare». Condizioni di arresto: se
`getBoundingRect` del gruppo non copre i figli (gruppo con `scaleX` e figli fuori riquadro) o se
l'`impronta` cambia fra due letture senza gesto (rumore di rendering), fermati e scrivi la misura:
l'arresto con la misura è una consegna.
