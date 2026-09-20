# PROPOSTA 178 — Timeline video a più tracce: tranche 0 (misura e proposta)

> Incarico 178 · voce **91** del registro («la timeline video a più tracce»,
> mai iniziata) · misurato su `origin/main`@`a3efc7af` del 5/9. **Zero
> codice**: nessun file sotto `src/` toccato; tutto ciò che segue è letto.

## 1 · MISURA — com'è fatta la timeline oggi

### 1.1 Il modello dati (`src/features/video/types.ts`)
`VideoProject` (version 1) ha **tre famiglie di elementi a tempo**:
- **`clips: VideoClip[]` — UNA sola traccia video.** Array piatto sequenziale:
  ogni clip porta il proprio taglio sulla sorgente (`start`/`end`), la
  velocità, il volume, e la **`transition` sulla clip che entra** (non esiste
  un oggetto giunzione). La catena del tempo è lineare per costruzione.
- **`overlays: TextOverlay[]` — testi già a tempo assoluto.** Ogni testo ha
  il SUO `start`/`end` e posizione in frazioni di fotogramma: sono, di
  fatto, un secondo livello già indipendente dalla catena delle clip.
- **`audioTracks?: TracciaAudio[]` — multitraccia audio GIÀ NEL MODELLO**
  (voce 160, `src/features/durata/audio.ts`): lista con `start` assoluto,
  volume, dissolvenze; l'interfaccia oggi ne carica una sola. Il file lo
  dichiara: «una traccia dalla UI, molte dal modello… presentazioni (141) e
  reel (4) domani». **Due dei tre livelli di una timeline multitraccia
  esistono quindi già a tempo assoluto**; manca solo il video.
- Campi facoltativi (`speed`, `transition`, `inquadratura`, `keyframes`,
  `audioTracks`): la disciplina di casa è «un progetto vecchio si riapre,
  non si rifiuta» — la migrazione per le tracce deve seguirLa.

### 1.2 Il tempo (`src/features/video/transizioni.ts`)
Modulo PURO, senza import dai tipi del progetto (scelta dichiarata: parla di
tempo, non di clip): `montaggio(clips) → VoceMontaggio[]` (start/end di ogni
clip con l'overlap della transizione), `durataMontaggio`, `posizioneA(t)`
(dove si trova la testa a un secondo dato), `passiXfade(clips)` (gli offset
che l'export userà). La durata di una transizione si «stringe da sola» al
massimo possibile. **Tutto presuppone UNA catena lineare.**

### 1.3 La UI (`src/features/video/timeline.tsx`, 977 righe)
**Tre righe fisse** — Video, Testi, Audio — «si mostrano sempre» (riga 14).
La riga Audio renderizza GIÀ N elementi da `audioTracks` (prop riga 99,
barre con `start` assoluto e maniglie); la riga Video posiziona le barre
dalla catena di montaggio; la riga Testi idem per gli overlay. Drag con
`pointermove` accorpati, teste di taglio, testa di lettura condivisa.

### 1.4 Rendering ed export
- **Anteprima/preview**: `renderer.ts` disegna i testi sul fotogramma
  (`drawOverlays`, `bakeOverlaysPng` per la cottura); il fotogramma della
  clip arriva dal seek dell'elemento video/immagine nella pagina. **Un solo
  livello visivo**: una clip sotto, i testi sopra. Nessuna composizione di
  due sorgenti video.
- **Export** (`src/app/video/page.tsx`, ffmpeg.wasm): tre strade — `concat`
  senza ricodifica (nessuna transizione), catena `xfade`/`acrossfade` con
  offset da `passiXfade` (righe 1990–2004), overlay per i testi cotti
  (l'unico `[0:v][1:v]overlay` a riga 1942 è il bake, non una seconda
  traccia video). L'audio esce con `-filter:a` (volume/dissolvenze).
  **Tutta la catena assume una sequenza lineare di sorgenti.**

## 2 · PROPOSTA — cosa cambierebbe per N tracce

### 2.1 Modello (cambio piccolo, migrazione onesta)
`VideoProject` v2: `tracce: { id: string; nome: string; clips: VideoClip[] }[]`
al posto dell'array piatto; `overlays` e `audioTracks` restano come sono.
**Migrazione**: v1 → `tracce = [{ clips }]` — un progetto a traccia singola
non cambia di comportamento di un byte, e `loadProjectDoc` migra in apertura
(stessa disciplina dei campi facoltativi). `projectDuration` diventa il
massimo delle durate delle tracce; il tempo di ogni traccia resta calcolato
da `transizioni.ts` **per traccia** — il modulo puro non si contamina (non
importa i tipi del progetto, e deve continuare a non farlo).

### 2.2 Il punto forte già acquisito
Testi e audio vivono GIÀ su tempo assoluto e su livelli propri: una traccia
video sovrapposta (b-roll, picture-in-picture, split) è il terzo livello
dello stesso disegno, non un nuovo sistema. La domanda vera è solo: come
si compone il video.

### 2.3 Renderer: da «clip + testi» a compositore per profondità
Oggi: fotogramma della clip corrente + `drawOverlays`. Con N tracce: le
tracce si ordinano per profondità (sotto → sopra), ognuna Contribuisce il
suo fotogramma con trasformazione (posizione/scale in frazioni, come i
testi), e i testi restano il livello più alto. Il disegno di un fotogramma
resta nel renderer condiviso: anteprima ed export non possono divergere.

### 2.4 Export: il rischio più grosso, con una via a rischio contenuto
Oggi la catena è lineare. Con N tracce video servirebbe un `filter_complex`
con più input e `overlay`/`scale`/`enable='between(t,start,end)'` per ogni
traccia sovrapposta — ffmpeg.wasm lo regge (filter_complex già in uso), ma
il tempo di cottura cresce e con lui la pressione su memoria e tetti.
**Tranche consigliata**: la traccia base resta ESATTAMENTE quella di oggi
(concat/xfade invariato); le tracce sovrapposte entrano come composizione
sopra la base, senza transizioni fra loro (compaiono e scompaiono per tempo,
`enable`). Le transizioni FRA tracce sono un'altra lettera.

### 2.5 UI: cosa si estende e cosa si riscrive
- **Si estende**: la riga Audio (già renderizza N elementi da lista) è il
  modello; la riga Testi resta.
- **Si riscrive**: la riga Video diventa N righe (una per traccia, ciascuna
  con il proprio montaggio), la barra di posizionamento legge `VoceMontaggio`
  della SUA traccia, e nasce la selezione di «quale traccia sto muovendo».
- **Il rischio vero della preview**: far giocare 2+ elementi
  `<video>`/`<img>` sincronizzati su play/pausa/seek senza sfarfallio — è un
  problema del browser, non del modello, e va provato a parte (una prova
  smoke in browser prima di scrivere la UI).

## 3 · STIMA (stima, non misura: dichiarato)

| tranche | contenuto | fascia giorni-agente |
|---|---|---|
| 0 | questa misura/proposta | fatta |
| 1 | modello v2 + migrazione + renderer compositore + prove pure | 2–3 |
| 2 | preview multi-sorgente (play/pausa/seek sincroni) + smoke browser | 2–3 |
| 3 | UI a N righe + selezione traccia | 2–3 |
| 4 | export `filter_complex` per tracce sovrapposte + prove cottura | 2–3 |
| **totale** | | **8–12 giorni-agente** |

Variante «tranche piccola» (solo tracce sovrapposte statiche/immagine, senza
transizioni fra tracce, export con `enable`): **4–6 giorni-agente** — ed è
quella che copre il caso d'uso dei reel (177) e delle presentazioni (141),
che sono i due chiamanti già previsti nei file.

---
*Misura e proposta consegnate da Gemello 1 (incarico 178). Nessun file sotto
`src/` toccato; i file citati sono letti da `origin/main`@`a3efc7af`.*
