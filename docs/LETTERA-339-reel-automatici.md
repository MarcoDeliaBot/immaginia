# LETTERA 339 — Reel automatici: il generatore che decide il ritmo (voce 4)

Destinatario: **Gemello 2**, in coda dopo la 337 (la cui misura è la base di questa).

## Stato reale — dalla misura della 337, verificata dal Cantiere il 10/9

- **C'È**: il motore video completo — `src/features/video/timeline.tsx` (977 righe), `timeline-model.ts`, `transizioni.ts`, `keyframe.ts`, `clip-edit.ts`, `clip-speed.ts`, `catena-filtri.ts`, ffmpeg.wasm; le primitive dei testi con timing in `renderer.ts:23-143` (measure, drawTextOverlay, bakeOverlaysPng); il formato verticale `1080x1920: "Story / Reel"` (`admin-types.ts:235`); la condivisione del file in `video/share.ts`; «Anima una foto» (voce 22, `animate-sidebar.tsx`).
- **MANCA TUTTO IL GENERATORE**: zero righe di storyboard automatico in `src/features/video/` — niente che da «un testo o un gruppo di foto» decida scene, durate, dove cade il testo. È esattamente il difficile che la voce 4 nomina da quando esiste: **decidere il ritmo**.
- **La promessa è pubblica**: `roadmap/page.tsx:521` e `contenuti.ts:122/232` — chi arriva legge una funzione che non c'è. Marco ha detto **SÌ** il 10/9: la voce è aperta.

## Cosa chiedo

1. **Passo 0, obbligatorio**: verifica su main fresco che nessun ramo/PR di Gemello 2 stia già toccando `src/features/video/` (la 337 ha misurato l'area libera, ma controlla tu). Se trovi lavoro: continua da lì, non duplicare.
2. **Il generatore, due entrate**: (a) da **testo** → storyboard: il testo si spezza in scene (proposizioni/blocchi), ogni scena ha una durata con regole dichiarate, il testo cade a tempo; (b) da **gruppo di foto** → storyboard: ordine, durate, movimento (usa le primitive esistenti: transizioni, keyframe).
3. **Le regole di ritmo sono FUNZIONI PURHE e PROVATE**: dato l'input, lo storyboard atteso è verificabile in prove unitarie. Niente magia non ispezionabile: le regole (durata base, accorciamento, pausa, caduta del testo) si leggono in un file e si discutono.
4. **Flusso a un clic**: testo o foto → storyboard → montato nella timeline → cottura nel verticale 1080×1920 (preset esistente) → file scaricabile e condivisibile con `share.ts`. La persona DEVE poter rigenerare e modificare lo storyboard prima di cuocere: il generatore propone, non impone.
5. **Musica**: solo se la libreria esistente copre; se manca, consegna **in silenzio** e dichiara il vuoto — nessun asset nuovo senza Marco.

## Nota di territorio

`src/features/video/` è toccato dalla 337 solo in lettura. La voce 91 (timeline multi-traccia) NON è aperta: non farla partire per errore. La pubblicazione diretta sui social NON è in questa lettera (la promossa «e pubblicazione diretta» della pagina en è un'altra consegna: qui il deliverable è il FILE verticale).

## Territorio — tocca SOLO

- Un modulo generatore NUOVO in `src/features/video/` (es. `generatore-reel.ts` + `regole-ritmo.ts`)
- Un punto d'ingresso UI che chiama il generatore e riempie la timeline esistente
- Le prove nuove (unitarie per le regole, un percorso e2e per il flusso)

## Non toccare

- La timeline, il renderer e le primitive esistenti, salvo USO (se vedi un bug vero: fermati e dichiara)
- `animate-sidebar.tsx` (voce 22) e la voce 91
- Lo schema del database: **zero migrazioni**, zero tabelle nuove
- Le chiavi AI esistenti: il generatore di storyboard è REGOLE, non una chiamata AI (se credi che serva l'AI: fermati e proponi in ricevuta, non farlo)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Passo 0 con lavoro non raccontato qui: fermati, dichiara, continua da lì.
- Se le regole di ritmo su contenuti reali (testi italiani veri, foto vere) fanno storyboard insopportabili: NON cablare casi speciali — consegna le regole con le prove, dichiara i limiti e proponi come evolverle.
- Se il flusso a un clic richiede di toccare la timeline oltre l'uso previsto: fermati e dichiara il conflitto.

## Ricevuta attesa

- Esito del passo 0 (comando usato, cosa trovata).
- Diff completo.
- Le regole di ritmo come funzioni pure, con la tabella input → storyboard di almeno tre casi.
- TRE reel generati davvero da tre input veri (un testo lungo, un testo corto, sei foto): tempi, screenshot o fotogrammi chiave.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link alla Pull Request aperta.
